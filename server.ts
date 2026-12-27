/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { App as AdminApp, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, Firestore } from 'firebase-admin/firestore';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

function initAdminServices(): { adminApp: AdminApp | null; adminDb: Firestore | null } {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return { adminApp: null, adminDb: null };
    const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig;
    if (!cfg.projectId || cfg.projectId === 'remixed-project-id') {
      return { adminApp: null, adminDb: null };
    }
    const adminApp = getApps().length ? getApp() : initializeApp({ projectId: cfg.projectId });
    const adminDb =
      cfg.firestoreDatabaseId && cfg.firestoreDatabaseId !== '(default)'
        ? getFirestore(adminApp, cfg.firestoreDatabaseId)
        : getFirestore(adminApp);
    return { adminApp, adminDb };
  } catch (err) {
    console.warn('Firebase Admin initialization skipped:', err instanceof Error ? err.message : String(err));
    return { adminApp: null, adminDb: null };
  }
}

const { adminApp, adminDb } = initAdminServices();

interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

interface VerifiedPaymentEntry {
  provider: string;
  reference: string;
  orderRef: string;
  ownerUid?: string;
  amount: number;
  currency: string;
  status: 'paid' | 'failed';
  verifiedAt: number;
}

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_CURRENCIES = new Set(['USD', 'NGN', 'ZAR', 'GHS', 'KES', 'GBP', 'EUR']);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ORDER_REF_PATTERN = /^[A-Za-z0-9_-]{4,32}$/;
const SAFE_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
const VERIFIED_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_VERIFIED_ENTRIES = 1000;

// Bounded in-memory cache of verified transactions & order-to-creator routing hints
const verifiedPayments = new Map<string, VerifiedPaymentEntry>();
const orderOwnerHints = new Map<string, string>();

async function markOrderPaidInFirestore(entry: VerifiedPaymentEntry): Promise<boolean> {
  if (!adminDb || entry.status !== 'paid') return false;
  const orderRef = (entry.orderRef || '').trim();
  if (!ORDER_REF_PATTERN.test(orderRef)) return false;

  const hintUid = (entry.ownerUid || orderOwnerHints.get(orderRef) || '').trim();
  try {
    let snap = hintUid && SAFE_ID_PATTERN.test(hintUid)
      ? await adminDb
          .collection('userPages')
          .doc(hintUid)
          .collection('orders')
          .where('orderRef', '==', orderRef)
          .limit(1)
          .get()
      : await adminDb.collection('orders').where('orderRef', '==', orderRef).limit(1).get();

    // If not found in the primary collection, check creator subcollections safely
    if (snap.empty && !hintUid) {
      snap = await adminDb.collectionGroup('orders').where('orderRef', '==', orderRef).limit(1).get();
    }
    if (snap.empty) return false;

    const orderDoc = snap.docs[0];
    const data = orderDoc.data() as {
      paymentStatus?: string;
      orderStatus?: string;
      totalAmount?: number;
      currency?: string;
    };

    // Never overwrite refunded orders; treat duplicate webhooks idempotently
    if (data.paymentStatus === 'refunded') return false;
    if (data.paymentStatus === 'paid') return true;

    const expectedAmount = Number(data.totalAmount ?? 0);
    const expectedCurrency = String(data.currency || '').toUpperCase();
    const paidCurrency = String(entry.currency || '').toUpperCase();

    if (expectedCurrency && paidCurrency && expectedCurrency !== paidCurrency) {
      console.warn(`Order ${orderRef} currency mismatch: expected ${expectedCurrency}, got ${paidCurrency}`);
      return false;
    }
    if (expectedAmount > 0 && entry.amount + 0.01 < expectedAmount) {
      console.warn(`Order ${orderRef} underpaid: expected ${expectedAmount}, got ${entry.amount}`);
      return false;
    }

    await orderDoc.ref.update({
      paymentStatus: 'paid',
      paymentReference: String(entry.reference || orderRef).slice(0, 120),
      orderStatus: data.orderStatus === 'new' ? 'confirmed' : data.orderStatus || 'confirmed',
      updatedAt: FieldValue.serverTimestamp()
    });
    return true;
  } catch (err) {
    console.warn(
      `Could not update order ${orderRef} in Firestore (verify IAM roles/datastore.user):`,
      err instanceof Error ? err.message : String(err)
    );
    return false;
  }
}

// Simple bounded per-IP rate limiter for public POST endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    if (rateBuckets.size > 5000) rateBuckets.clear();
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

function recordVerifiedPayment(entry: VerifiedPaymentEntry) {
  const now = Date.now();
  if (verifiedPayments.size >= MAX_VERIFIED_ENTRIES) {
    for (const [k, v] of verifiedPayments) {
      if (now - v.verifiedAt > VERIFIED_TTL_MS) verifiedPayments.delete(k);
    }
    if (verifiedPayments.size >= MAX_VERIFIED_ENTRIES) {
      const oldestKey = verifiedPayments.keys().next().value;
      if (oldestKey) verifiedPayments.delete(oldestKey);
    }
  }
  if (entry.reference) verifiedPayments.set(`${entry.provider}:${entry.reference}`, entry);
  if (entry.orderRef) verifiedPayments.set(`order:${entry.orderRef}`, entry);
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a.trim().toLowerCase(), 'utf8');
  const bufB = Buffer.from(b.trim().toLowerCase(), 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function safeEqualSecret(a: string, b: string): boolean {
  const bufA = Buffer.from(a.trim(), 'utf8');
  const bufB = Buffer.from(b.trim(), 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAppBaseUrl(req: Request): string {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && /^https?:\/\//i.test(envUrl)) return envUrl;
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`).split(',')[0].trim();
  return `${proto === 'https' ? 'https' : 'http'}://${host}`;
}

function getPayPalApiBase(): string {
  return (process.env.PAYPAL_MODE || 'sandbox').toLowerCase() === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';
}

async function getPayPalAccessToken(): Promise<string> {
  const clientId = (process.env.PAYPAL_CLIENT_ID || '').trim();
  const secret = (process.env.PAYPAL_CLIENT_SECRET || '').trim();
  if (!clientId || !secret) throw new Error('PayPal credentials are not configured.');
  const authHeader = Buffer.from(`${clientId}:${secret}`).toString('base64');
  const res = await fetch(`${getPayPalApiBase()}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });
  if (!res.ok) throw new Error('Could not authenticate with PayPal.');
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) throw new Error('PayPal did not return an access token.');
  return data.access_token;
}

async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<boolean> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const from = (process.env.NOTIFY_FROM_EMAIL || '').trim();
  if (!apiKey || !from || !EMAIL_PATTERN.test(params.to)) return false;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject.slice(0, 140),
      html: params.html,
      text: params.text
    })
  });
  return res.ok;
}

const R2_ACCOUNT_ID_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;
const R2_BUCKET_PATTERN = /^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/;
const R2_ACCESS_KEY_PATTERN = /^[A-Za-z0-9]{32}$/;
const R2_SECRET_KEY_PATTERN = /^[A-Za-z0-9+/=_-]{32,128}$/;
const UPLOAD_KIND_FOLDERS: Record<string, { folder: string; maxBytes: number }> = {
  avatar: { folder: 'avatars', maxBytes: 2 * 1024 * 1024 },
  banner: { folder: 'banners', maxBytes: 5 * 1024 * 1024 },
  logo: { folder: 'logos', maxBytes: 5 * 1024 * 1024 },
  product: { folder: 'products', maxBytes: 5 * 1024 * 1024 }
};

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicBaseUrl: string;
}

function cleanSecret(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  const unquoted = trimmed.replace(/^(['"])(.*)\1$/, '$2').trim();
  return unquoted;
}

let cachedR2Client: { key: string; client: S3Client } | null = null;

function getR2Config(): R2Config | null {
  const accountId = cleanSecret(process.env.R2_ACCOUNT_ID);
  const accessKeyId = cleanSecret(process.env.R2_ACCESS_KEY_ID);
  const secretAccessKey = cleanSecret(process.env.R2_SECRET_ACCESS_KEY);
  const bucketName = cleanSecret(process.env.R2_BUCKET_NAME);
  const publicBaseUrl = cleanSecret(process.env.R2_PUBLIC_BASE_URL).replace(/\/+$/, '');

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName || !publicBaseUrl) {
    return null;
  }
  if (!R2_ACCOUNT_ID_PATTERN.test(accountId) || !R2_BUCKET_PATTERN.test(bucketName)) {
    return null;
  }
  if (!R2_ACCESS_KEY_PATTERN.test(accessKeyId) || !R2_SECRET_KEY_PATTERN.test(secretAccessKey)) {
    return null;
  }
  try {
    const parsed = new URL(publicBaseUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  } catch {
    return null;
  }
  return { accountId, accessKeyId, secretAccessKey, bucketName, publicBaseUrl };
}

function getR2Client(cfg: R2Config): S3Client {
  const cacheKey = `${cfg.accountId}:${cfg.accessKeyId}:${cfg.bucketName}`;
  if (cachedR2Client && cachedR2Client.key === cacheKey) {
    return cachedR2Client.client;
  }
  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey
    }
  });
  cachedR2Client = { key: cacheKey, client };
  return client;
}

function detectRasterImage(buf: Buffer): { mime: string; ext: string } | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }
  // GIF: GIF87a or GIF89a
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return { mime: 'image/gif', ext: 'gif' };
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }
  return null;
}

function getCapabilities() {
  return {
    paystack: Boolean((process.env.PAYSTACK_SECRET_KEY || '').trim()),
    flutterwave: Boolean((process.env.FLUTTERWAVE_SECRET_KEY || '').trim()),
    stripe: Boolean((process.env.STRIPE_SECRET_KEY || '').trim()),
    paypal: Boolean(
      (process.env.PAYPAL_CLIENT_ID || '').trim() && (process.env.PAYPAL_CLIENT_SECRET || '').trim()
    ),
    email: Boolean(
      (process.env.RESEND_API_KEY || '').trim() && (process.env.NOTIFY_FROM_EMAIL || '').trim()
    ),
    r2: Boolean(getR2Config())
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Route-scoped larger JSON parser strictly for authenticated R2 image uploads
  app.post(
    '/api/uploads/r2',
    express.json({ limit: '8mb' }),
    async (req: Request, res: Response) => {
      const clientIp = req.ip || 'unknown';
      if (!checkRateLimit(`r2-ip:${clientIp}`, 35, 60_000)) {
        res.status(429).json({ error: 'Too many upload requests. Please wait a moment.' });
        return;
      }

      const r2 = getR2Config();
      if (!r2) {
        res.status(503).json({
          configured: false,
          error: 'Cloudflare R2 storage is not configured yet.'
        });
        return;
      }

      if (!adminApp) {
        res.status(503).json({
          configured: false,
          error: 'Authentication verification is unavailable on this server.'
        });
        return;
      }

      const authHeader = String(req.headers.authorization || '');
      const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (!idToken) {
        res.status(401).json({ error: 'Sign in required to upload images.' });
        return;
      }

      let uid = '';
      try {
        const decoded = await getAuth(adminApp).verifyIdToken(idToken);
        uid = decoded.uid;
      } catch {
        res.status(401).json({ error: 'Invalid or expired sign-in token.' });
        return;
      }

      if (!SAFE_ID_PATTERN.test(uid)) {
        res.status(401).json({ error: 'Invalid user identifier.' });
        return;
      }

      if (!checkRateLimit(`r2-uid:${uid}`, 25, 60_000)) {
        res.status(429).json({ error: 'Upload rate limit reached. Please wait a minute.' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const kind = String(body.kind || '').toLowerCase();
      const spec = UPLOAD_KIND_FOLDERS[kind];
      if (!spec) {
        res.status(400).json({ error: 'Invalid upload category.' });
        return;
      }

      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl.trim() : '';
      const match = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'Only PNG, JPEG, WebP, or GIF image uploads are allowed.' });
        return;
      }

      const buf = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
      if (buf.length === 0 || buf.length > spec.maxBytes) {
        const mb = Math.round(spec.maxBytes / (1024 * 1024));
        res.status(413).json({ error: `Image must be under ${mb} MB.` });
        return;
      }

      const detected = detectRasterImage(buf);
      if (!detected) {
        res.status(400).json({ error: 'File contents do not match a valid raster image.' });
        return;
      }

      const objectKey = `${spec.folder}/${uid}/${Date.now()}_${crypto.randomBytes(8).toString('hex')}.${detected.ext}`;
      try {
        const s3 = getR2Client(r2);
        await s3.send(
          new PutObjectCommand({
            Bucket: r2.bucketName,
            Key: objectKey,
            Body: buf,
            ContentType: detected.mime,
            CacheControl: 'public, max-age=31536000, immutable'
          })
        );
        res.status(201).json({
          configured: true,
          url: `${r2.publicBaseUrl}/${objectKey}`,
          key: objectKey,
          contentType: detected.mime,
          size: buf.length
        });
      } catch (err) {
        console.warn(
          'Cloudflare R2 upload failed:',
          err instanceof Error ? err.message : String(err)
        );
        res.status(502).json({ error: 'Could not upload image to Cloudflare R2 right now.' });
      }
    }
  );

  // Capture raw request bytes for webhook HMAC signature verification
  app.use(
    express.json({
      limit: '256kb',
      verify: (req, _res, buf) => {
        (req as RawBodyRequest).rawBody = Buffer.from(buf);
      }
    })
  );

  // 0. Public upload storage status (never exposes secrets, bucket name, or account ID)
  app.get('/api/uploads/status', (_req: Request, res: Response) => {
    res.json({ r2: Boolean(getR2Config()) });
  });

  // 1. Public capability flags (never exposes secret values)
  app.get('/api/payments/capabilities', (_req: Request, res: Response) => {
    res.json(getCapabilities());
  });

  // 2. Create live checkout session across Paystack, Flutterwave, Stripe, or PayPal
  app.post('/api/payments/create', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`pay:${clientIp}`, 25, 60_000)) {
      res.status(429).json({ error: 'Too many checkout requests. Please wait a moment.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const provider = String(body.provider || '').toLowerCase();
    const orderRef = String(body.orderRef || '').trim().slice(0, 32);
    const customerName = String(body.customerName || 'Customer').trim().slice(0, 100);
    const customerEmail = String(body.customerEmail || '').trim().toLowerCase().slice(0, 160);
    const itemTitle = String(body.itemTitle || 'LynK Order').trim().slice(0, 120);
    const currency = String(body.currency || 'USD').toUpperCase();
    const amount = Number(body.amount);
    const ownerUidRaw = String(body.ownerUid || '').trim();
    const ownerUid = SAFE_ID_PATTERN.test(ownerUidRaw) ? ownerUidRaw : '';

    if (!['paystack', 'flutterwave', 'stripe', 'paypal'].includes(provider)) {
      res.status(400).json({ error: 'Unsupported payment provider.' });
      return;
    }
    if (!orderRef || !ORDER_REF_PATTERN.test(orderRef)) {
      res.status(400).json({ error: 'Invalid order reference.' });
      return;
    }
    if (ownerUid) {
      if (orderOwnerHints.size >= MAX_VERIFIED_ENTRIES) orderOwnerHints.clear();
      orderOwnerHints.set(orderRef, ownerUid);
    }
    if (!EMAIL_PATTERN.test(customerEmail)) {
      res.status(400).json({ error: 'A valid customer email is required.' });
      return;
    }
    if (!ALLOWED_CURRENCIES.has(currency) || !Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
      res.status(400).json({ error: 'Invalid amount or currency.' });
      return;
    }

    const caps = getCapabilities();
    if (!caps[provider as keyof typeof caps]) {
      res.status(503).json({
        configured: false,
        error: `${provider} server credentials are not configured yet.`
      });
      return;
    }

    const baseUrl = getAppBaseUrl(req);
    const returnUrl = `${baseUrl}/?payment_verify=1&provider=${encodeURIComponent(
      provider
    )}&orderRef=${encodeURIComponent(orderRef)}`;
    const cancelUrl = `${baseUrl}/?payment_cancelled=1&orderRef=${encodeURIComponent(orderRef)}`;

    try {
      if (provider === 'paystack') {
        const secret = process.env.PAYSTACK_SECRET_KEY!.trim();
        const apiRes = await fetch('https://api.paystack.co/transaction/initialize', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${secret}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: customerEmail,
            amount: Math.round(amount * 100),
            currency,
            reference: orderRef,
            callback_url: returnUrl,
            metadata: { orderRef, itemTitle, customerName, ...(ownerUid ? { ownerUid } : {}) }
          })
        });
        const data = (await apiRes.json()) as {
          status?: boolean;
          message?: string;
          data?: { authorization_url?: string; reference?: string };
        };
        if (!apiRes.ok || !data.status || !data.data?.authorization_url) {
          res.status(502).json({ error: data.message || 'Paystack could not initialize checkout.' });
          return;
        }
        res.json({
          configured: true,
          provider: 'paystack',
          checkoutUrl: data.data.authorization_url,
          reference: data.data.reference || orderRef
        });
        return;
      }

      if (provider === 'flutterwave') {
        const secret = process.env.FLUTTERWAVE_SECRET_KEY!.trim();
        const apiRes = await fetch('https://api.flutterwave.com/v3/payments', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${secret}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            tx_ref: orderRef,
            amount,
            currency,
            redirect_url: returnUrl,
            customer: { email: customerEmail, name: customerName },
            customizations: { title: 'LynK Checkout', description: itemTitle },
            meta: { orderRef, ...(ownerUid ? { ownerUid } : {}) }
          })
        });
        const data = (await apiRes.json()) as {
          status?: string;
          message?: string;
          data?: { link?: string };
        };
        if (!apiRes.ok || data.status !== 'success' || !data.data?.link) {
          res.status(502).json({ error: data.message || 'Flutterwave could not initialize checkout.' });
          return;
        }
        res.json({
          configured: true,
          provider: 'flutterwave',
          checkoutUrl: data.data.link,
          reference: orderRef
        });
        return;
      }

      if (provider === 'stripe') {
        const secret = process.env.STRIPE_SECRET_KEY!.trim();
        const params = new URLSearchParams();
        params.set('mode', 'payment');
        params.set('customer_email', customerEmail);
        params.set('client_reference_id', orderRef);
        params.set('success_url', `${returnUrl}&session_id={CHECKOUT_SESSION_ID}`);
        params.set('cancel_url', cancelUrl);
        params.set('line_items[0][quantity]', '1');
        params.set('line_items[0][price_data][currency]', currency.toLowerCase());
        params.set('line_items[0][price_data][unit_amount]', String(Math.round(amount * 100)));
        params.set('line_items[0][price_data][product_data][name]', itemTitle);
        params.set('metadata[orderRef]', orderRef);
        if (ownerUid) params.set('metadata[ownerUid]', ownerUid);

        const apiRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${secret}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: params.toString()
        });
        const data = (await apiRes.json()) as {
          id?: string;
          url?: string;
          error?: { message?: string };
        };
        if (!apiRes.ok || !data.url || !data.id) {
          res.status(502).json({ error: data.error?.message || 'Stripe could not create checkout session.' });
          return;
        }
        res.json({
          configured: true,
          provider: 'stripe',
          checkoutUrl: data.url,
          reference: data.id
        });
        return;
      }

      if (provider === 'paypal') {
        const token = await getPayPalAccessToken();
        const apiRes = await fetch(`${getPayPalApiBase()}/v2/checkout/orders`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            intent: 'CAPTURE',
            purchase_units: [
              {
                reference_id: orderRef,
                custom_id: orderRef,
                description: itemTitle,
                amount: {
                  currency_code: currency,
                  value: amount.toFixed(2)
                }
              }
            ],
            application_context: {
              return_url: returnUrl,
              cancel_url: cancelUrl
            }
          })
        });
        const data = (await apiRes.json()) as {
          id?: string;
          links?: Array<{ rel?: string; href?: string }>;
          message?: string;
        };
        const approveLink = data.links?.find(l => l.rel === 'approve')?.href;
        if (!apiRes.ok || !data.id || !approveLink) {
          res.status(502).json({ error: data.message || 'PayPal could not create order.' });
          return;
        }
        res.json({
          configured: true,
          provider: 'paypal',
          checkoutUrl: approveLink,
          reference: data.id
        });
        return;
      }
    } catch {
      res.status(502).json({ error: 'Unable to reach payment gateway right now.' });
    }
  });

  // 3. Verify payment status server-side (checks webhook cache + live gateway API)
  app.get('/api/payments/verify', async (req: Request, res: Response) => {
    const provider = String(req.query.provider || '').toLowerCase();
    const reference = String(req.query.reference || '').trim().slice(0, 128);
    const orderRef = String(req.query.orderRef || '').trim().slice(0, 32);
    const ownerUidRaw = String(req.query.ownerUid || '').trim();
    const ownerUid = SAFE_ID_PATTERN.test(ownerUidRaw) ? ownerUidRaw : undefined;

    if (!['paystack', 'flutterwave', 'stripe', 'paypal'].includes(provider)) {
      res.status(400).json({ verified: false, error: 'Unsupported provider.' });
      return;
    }

    const cached =
      (reference ? verifiedPayments.get(`${provider}:${reference}`) : undefined) ||
      (orderRef ? verifiedPayments.get(`order:${orderRef}`) : undefined);
    if (cached) {
      const firestoreUpdated = cached.status === 'paid'
        ? await markOrderPaidInFirestore({ ...cached, ownerUid: cached.ownerUid || ownerUid })
        : false;
      res.json({ verified: cached.status === 'paid', firestoreUpdated, ...cached });
      return;
    }

    try {
      if (provider === 'paystack' && reference && process.env.PAYSTACK_SECRET_KEY) {
        const apiRes = await fetch(
          `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
          { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY.trim()}` } }
        );
        const json = (await apiRes.json()) as {
          status?: boolean;
          data?: { status?: string; amount?: number; currency?: string; reference?: string };
        };
        const paid = Boolean(json.status && json.data?.status === 'success');
        if (paid) {
          const entry: VerifiedPaymentEntry = {
            provider: 'paystack',
            reference: json.data?.reference || reference,
            orderRef,
            ownerUid,
            amount: (json.data?.amount || 0) / 100,
            currency: json.data?.currency || 'USD',
            status: 'paid',
            verifiedAt: Date.now()
          };
          recordVerifiedPayment(entry);
          const firestoreUpdated = await markOrderPaidInFirestore(entry);
          res.json({ verified: true, firestoreUpdated, ...entry });
          return;
        }
        res.json({ verified: false, status: json.data?.status || 'pending' });
        return;
      }

      if (provider === 'flutterwave' && reference && process.env.FLUTTERWAVE_SECRET_KEY) {
        const apiRes = await fetch(
          `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(
            reference
          )}`,
          { headers: { Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY.trim()}` } }
        );
        const json = (await apiRes.json()) as {
          status?: string;
          data?: { status?: string; amount?: number; currency?: string; tx_ref?: string };
        };
        const paid = json.status === 'success' && json.data?.status === 'successful';
        if (paid) {
          const entry: VerifiedPaymentEntry = {
            provider: 'flutterwave',
            reference: json.data?.tx_ref || reference,
            orderRef: orderRef || reference,
            ownerUid,
            amount: json.data?.amount || 0,
            currency: json.data?.currency || 'USD',
            status: 'paid',
            verifiedAt: Date.now()
          };
          recordVerifiedPayment(entry);
          const firestoreUpdated = await markOrderPaidInFirestore(entry);
          res.json({ verified: true, firestoreUpdated, ...entry });
          return;
        }
        res.json({ verified: false, status: json.data?.status || 'pending' });
        return;
      }

      if (provider === 'stripe' && reference && process.env.STRIPE_SECRET_KEY) {
        const apiRes = await fetch(
          `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(reference)}`,
          { headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY.trim()}` } }
        );
        const json = (await apiRes.json()) as {
          id?: string;
          payment_status?: string;
          amount_total?: number;
          currency?: string;
          client_reference_id?: string;
        };
        const paid = json.payment_status === 'paid';
        if (paid) {
          const entry: VerifiedPaymentEntry = {
            provider: 'stripe',
            reference: json.id || reference,
            orderRef: json.client_reference_id || orderRef,
            ownerUid,
            amount: (json.amount_total || 0) / 100,
            currency: (json.currency || 'usd').toUpperCase(),
            status: 'paid',
            verifiedAt: Date.now()
          };
          recordVerifiedPayment(entry);
          const firestoreUpdated = await markOrderPaidInFirestore(entry);
          res.json({ verified: true, firestoreUpdated, ...entry });
          return;
        }
        res.json({ verified: false, status: json.payment_status || 'pending' });
        return;
      }

      if (provider === 'paypal' && reference && process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET) {
        const token = await getPayPalAccessToken();
        const apiRes = await fetch(
          `${getPayPalApiBase()}/v2/checkout/orders/${encodeURIComponent(reference)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const json = (await apiRes.json()) as {
          id?: string;
          status?: string;
          purchase_units?: Array<{ custom_id?: string; amount?: { value?: string; currency_code?: string } }>;
        };
        const paid = json.status === 'COMPLETED';
        if (paid) {
          const unit = json.purchase_units?.[0];
          const entry: VerifiedPaymentEntry = {
            provider: 'paypal',
            reference: json.id || reference,
            orderRef: unit?.custom_id || orderRef,
            ownerUid,
            amount: Number(unit?.amount?.value || 0),
            currency: unit?.amount?.currency_code || 'USD',
            status: 'paid',
            verifiedAt: Date.now()
          };
          recordVerifiedPayment(entry);
          const firestoreUpdated = await markOrderPaidInFirestore(entry);
          res.json({ verified: true, firestoreUpdated, ...entry });
          return;
        }
        res.json({ verified: false, status: json.status || 'pending' });
        return;
      }

      res.json({ verified: false, status: 'pending' });
    } catch {
      res.status(502).json({ verified: false, error: 'Verification request failed.' });
    }
  });

  // 4. Signature-verified webhooks (automatically flip verified orders to paid in Firestore)
  app.post('/api/webhooks/paystack', async (req: RawBodyRequest, res: Response) => {
    const secret = (process.env.PAYSTACK_SECRET_KEY || '').trim();
    const signature = String(req.headers['x-paystack-signature'] || '');
    if (!secret || !req.rawBody || !signature) {
      res.status(401).json({ error: 'Invalid Paystack webhook signature.' });
      return;
    }
    const computed = crypto.createHmac('sha512', secret).update(req.rawBody).digest('hex');
    if (!safeEqualHex(computed, signature)) {
      res.status(401).json({ error: 'Signature mismatch.' });
      return;
    }
    const event = req.body as {
      event?: string;
      data?: {
        reference?: string;
        amount?: number;
        currency?: string;
        metadata?: { orderRef?: string; ownerUid?: string };
      };
    };
    if (event.event === 'charge.success' && event.data?.reference) {
      const entry: VerifiedPaymentEntry = {
        provider: 'paystack',
        reference: event.data.reference,
        orderRef: event.data.metadata?.orderRef || event.data.reference,
        ownerUid: event.data.metadata?.ownerUid,
        amount: (event.data.amount || 0) / 100,
        currency: event.data.currency || 'NGN',
        status: 'paid',
        verifiedAt: Date.now()
      };
      recordVerifiedPayment(entry);
      await markOrderPaidInFirestore(entry);
    }
    res.json({ received: true });
  });

  app.post('/api/webhooks/flutterwave', async (req: Request, res: Response) => {
    const expectedHash = (process.env.FLUTTERWAVE_WEBHOOK_HASH || '').trim();
    const incomingHash = String(req.headers['verif-hash'] || '');
    if (!expectedHash || !incomingHash || !safeEqualSecret(expectedHash, incomingHash)) {
      res.status(401).json({ error: 'Invalid Flutterwave webhook hash.' });
      return;
    }
    const payload = req.body as {
      event?: string;
      meta_data?: { ownerUid?: string };
      data?: {
        tx_ref?: string;
        amount?: number;
        currency?: string;
        status?: string;
        meta?: { ownerUid?: string };
      };
    };
    if (payload.event === 'charge.completed' && payload.data?.status === 'successful' && payload.data.tx_ref) {
      const entry: VerifiedPaymentEntry = {
        provider: 'flutterwave',
        reference: payload.data.tx_ref,
        orderRef: payload.data.tx_ref,
        ownerUid: payload.data.meta?.ownerUid || payload.meta_data?.ownerUid,
        amount: Number(payload.data.amount || 0),
        currency: payload.data.currency || 'USD',
        status: 'paid',
        verifiedAt: Date.now()
      };
      recordVerifiedPayment(entry);
      await markOrderPaidInFirestore(entry);
    }
    res.json({ received: true });
  });

  app.post('/api/webhooks/stripe', async (req: RawBodyRequest, res: Response) => {
    const secret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
    const header = String(req.headers['stripe-signature'] || '');
    if (!secret || !req.rawBody || !header) {
      res.status(401).json({ error: 'Invalid Stripe webhook signature.' });
      return;
    }
    const parts = Object.fromEntries(header.split(',').map(p => p.split('=')));
    const timestamp = parts.t;
    const v1 = parts.v1;
    if (!timestamp || !v1) {
      res.status(401).json({ error: 'Malformed Stripe signature.' });
      return;
    }
    const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
    if (!Number.isFinite(ageSeconds) || ageSeconds > 300) {
      res.status(401).json({ error: 'Stripe signature timestamp expired.' });
      return;
    }
    const signedPayload = `${timestamp}.${req.rawBody.toString('utf8')}`;
    const computed = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');
    if (!safeEqualHex(computed, v1)) {
      res.status(401).json({ error: 'Signature mismatch.' });
      return;
    }
    const event = req.body as {
      type?: string;
      data?: {
        object?: {
          id?: string;
          client_reference_id?: string;
          amount_total?: number;
          currency?: string;
          metadata?: { orderRef?: string; ownerUid?: string };
        };
      };
    };
    const obj = event.data?.object;
    if (event.type === 'checkout.session.completed' && obj?.id) {
      const entry: VerifiedPaymentEntry = {
        provider: 'stripe',
        reference: obj.id,
        orderRef: obj.metadata?.orderRef || obj.client_reference_id || '',
        ownerUid: obj.metadata?.ownerUid,
        amount: (obj.amount_total || 0) / 100,
        currency: (obj.currency || 'usd').toUpperCase(),
        status: 'paid',
        verifiedAt: Date.now()
      };
      recordVerifiedPayment(entry);
      await markOrderPaidInFirestore(entry);
    }
    res.json({ received: true });
  });

  app.post('/api/webhooks/paypal', async (req: Request, res: Response) => {
    const webhookId = (process.env.PAYPAL_WEBHOOK_ID || '').trim();
    if (!webhookId || !process.env.PAYPAL_CLIENT_ID || !process.env.PAYPAL_CLIENT_SECRET) {
      res.status(503).json({ error: 'PayPal webhook verification not configured.' });
      return;
    }
    try {
      const token = await getPayPalAccessToken();
      const verifyRes = await fetch(`${getPayPalApiBase()}/v1/notifications/verify-webhook-signature`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          auth_algo: req.headers['paypal-auth-algo'],
          cert_url: req.headers['paypal-cert-url'],
          transmission_id: req.headers['paypal-transmission-id'],
          transmission_sig: req.headers['paypal-transmission-sig'],
          transmission_time: req.headers['paypal-transmission-time'],
          webhook_id: webhookId,
          webhook_event: req.body
        })
      });
      const verifyJson = (await verifyRes.json()) as { verification_status?: string };
      if (!verifyRes.ok || verifyJson.verification_status !== 'SUCCESS') {
        res.status(401).json({ error: 'PayPal webhook verification failed.' });
        return;
      }
      const event = req.body as {
        event_type?: string;
        resource?: {
          id?: string;
          custom_id?: string;
          amount?: { value?: string; currency_code?: string };
        };
      };
      if (
        (event.event_type === 'PAYMENT.CAPTURE.COMPLETED' || event.event_type === 'CHECKOUT.ORDER.APPROVED') &&
        event.resource?.id
      ) {
        const entry: VerifiedPaymentEntry = {
          provider: 'paypal',
          reference: event.resource.id,
          orderRef: event.resource.custom_id || '',
          amount: Number(event.resource.amount?.value || 0),
          currency: event.resource.amount?.currency_code || 'USD',
          status: 'paid',
          verifiedAt: Date.now()
        };
        recordVerifiedPayment(entry);
        await markOrderPaidInFirestore(entry);
      }
      res.json({ received: true });
    } catch {
      res.status(502).json({ error: 'PayPal webhook processing failed.' });
    }
  });

  // 5. Email receipts & lead notifications via Resend
  app.post('/api/notifications/send', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`mail:${clientIp}`, 15, 60_000)) {
      res.status(429).json({ sent: false, error: 'Rate limit exceeded.' });
      return;
    }

    if (!getCapabilities().email) {
      res.status(200).json({ sent: false, configured: false });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const kind = String(body.kind || '');
    const adminEmail = (process.env.NOTIFY_ADMIN_EMAIL || '').trim();

    try {
      if (kind === 'order') {
        const orderRef = escapeHtml(String(body.orderRef || '').slice(0, 32));
        const customerName = escapeHtml(String(body.customerName || 'Customer').slice(0, 100));
        const customerEmail = String(body.customerEmail || '').trim().toLowerCase().slice(0, 160);
        const itemTitle = escapeHtml(String(body.itemTitle || 'Item').slice(0, 120));
        const total = escapeHtml(String(body.totalFormatted || '').slice(0, 40));
        const method = escapeHtml(String(body.paymentMethodLabel || '').slice(0, 60));

        if (!EMAIL_PATTERN.test(customerEmail) || !orderRef) {
          res.status(400).json({ sent: false, error: 'Invalid order receipt payload.' });
          return;
        }

        const customerHtml = `
          <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#0b0b10;color:#ffffff;border-radius:16px;">
            <h2 style="margin:0 0 8px;color:#ff2e2e;">Order Received — ${orderRef}</h2>
            <p style="color:#c8c8d4;">Hi ${customerName}, thank you for your order on LynK.</p>
            <div style="background:#14141d;padding:16px;border-radius:12px;margin:16px 0;">
              <p style="margin:4px 0;"><strong>Item:</strong> ${itemTitle}</p>
              <p style="margin:4px 0;"><strong>Total:</strong> ${total}</p>
              <p style="margin:4px 0;"><strong>Payment Method:</strong> ${method}</p>
              <p style="margin:4px 0;"><strong>Reference:</strong> ${orderRef}</p>
            </div>
            <p style="font-size:12px;color:#9a9aa6;">Keep this reference handy for payment confirmation or delivery updates.</p>
          </div>
        `;
        const sentCustomer = await sendResendEmail({
          to: customerEmail,
          subject: `Order confirmation · ${orderRef}`,
          html: customerHtml,
          text: `Hi ${customerName}, your order ${orderRef} for ${itemTitle} (${total}) via ${method} has been received.`
        });

        if (adminEmail && EMAIL_PATTERN.test(adminEmail)) {
          await sendResendEmail({
            to: adminEmail,
            subject: `New LynK order · ${orderRef} (${total})`,
            html: `<p>New order <strong>${orderRef}</strong> from ${customerName} (${escapeHtml(customerEmail)}) for <strong>${itemTitle}</strong> — ${total} via ${method}.</p>`,
            text: `New order ${orderRef} from ${customerName} (${customerEmail}) for ${itemTitle} - ${total} via ${method}.`
          });
        }

        res.json({ sent: sentCustomer, configured: true });
        return;
      }

      if (kind === 'lead') {
        const leadName = escapeHtml(String(body.name || 'Visitor').slice(0, 100));
        const leadEmail = String(body.email || '').trim().toLowerCase().slice(0, 160);
        const message = escapeHtml(String(body.message || '').slice(0, 1200));

        if (!adminEmail || !EMAIL_PATTERN.test(adminEmail) || !EMAIL_PATTERN.test(leadEmail)) {
          res.json({ sent: false, configured: Boolean(adminEmail) });
          return;
        }
        const sent = await sendResendEmail({
          to: adminEmail,
          subject: `New LynK lead from ${leadName}`,
          html: `<p><strong>Name:</strong> ${leadName}</p><p><strong>Email:</strong> ${escapeHtml(leadEmail)}</p><p><strong>Message:</strong><br/>${message}</p>`,
          text: `New lead from ${leadName} (${leadEmail}): ${message}`
        });
        res.json({ sent, configured: true });
        return;
      }

      res.status(400).json({ sent: false, error: 'Unsupported notification kind.' });
    } catch {
      res.status(502).json({ sent: false, error: 'Email delivery failed.' });
    }
  });

  // Vite middleware in dev; static dist + SPA fallback in production
  if (!IS_PROD) {
    const enableHmr = process.env.ENABLE_HMR === 'true' && process.env.DISABLE_HMR !== 'true';
    if (!enableHmr) {
      process.env.DISABLE_HMR = 'true';
      // In Vite 8 middlewareMode with HMR disabled, the default /@vite/client still opens
      // a WebSocket to port 24678 that fails behind preview proxies. Serve a minimal shim
      // preserving Vite's exact CSS/hot-context exports without any WebSocket connection.
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send([
          'export class ErrorOverlay extends HTMLElement {}',
          'export function createHotContext(){return {accept(){},acceptExports(){},dispose(){},prune(){},invalidate(){},on(){},off(){},send(){},data:{}}; }',
          'export function updateStyle(id,content){let el=document.querySelector(`style[data-vite-dev-id="${id}"]`);if(!el){el=document.createElement("style");el.setAttribute("data-vite-dev-id",id);document.head.appendChild(el);}el.textContent=content;}',
          'export function removeStyle(id){const el=document.querySelector(`style[data-vite-dev-id="${id}"]`);if(el)el.remove();}',
          'export function injectQuery(url){return url;}'
        ].join('\n'));
      });
    }
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: enableHmr ? undefined : false,
        hmr: enableHmr,
        watch: enableHmr ? {} : null
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LynK server running on http://localhost:${PORT}`);
  });
}

void startServer();
