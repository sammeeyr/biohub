/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { DEFAULT_BIO_BANNER, DEFAULT_SITE_CONFIG, SiteConfig, normalizeBioBanner } from './siteConfig';
import { DEFAULT_ORGANIC_THEME, normalizeBioOrganicTheme } from './bioTemplates';

export const PUBLIC_HANDLE_DOMAIN = 'lynk.com';
export const HANDLE_PATTERN = /^[a-z0-9][a-z0-9_-]{2,29}$/;

export const RESERVED_HANDLES = new Set<string>([
  'admin',
  'administrator',
  'superadmin',
  'saas-admin',
  'dashboard',
  'back-office',
  'backoffice',
  'sales',
  'pricing',
  'why-lynk',
  'home',
  'features',
  'how-it-works',
  'faq',
  'owner',
  'bio',
  'links',
  'offers',
  'website',
  'login',
  'signin',
  'signup',
  'register',
  'reset',
  'account',
  'settings',
  'profile',
  'my-page',
  'mypage',
  'api',
  'app',
  'assets',
  'public',
  'static',
  'store',
  'storefront',
  'shop',
  'orders',
  'checkout',
  'cart',
  'book',
  'booking',
  'bookings',
  'help',
  'support',
  'terms',
  'privacy',
  'about',
  'contact',
  'blog',
  'docs',
  'status',
  'www',
  'mail',
  'lynk',
  'biohub',
  'root',
  'null',
  'undefined',
  'favicon',
  'robots',
  'sitemap',
  'manifest'
]);

export interface UserPageRecord {
  ownerUid: string;
  handle: string;
  published: boolean;
  storeEnabled?: boolean;
  bookingEnabled?: boolean;
  storeTitle?: string;
  storeSubtitle?: string;
  bio: SiteConfig['bio'];
  updatedAt: Date | null;
}

export function normalizeHandle(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_-]+/g, '')
    .replace(/^[_-]+/, '')
    .slice(0, 30);
}

export function validateHandle(raw: string): { valid: boolean; handle: string; error?: string } {
  const handle = normalizeHandle(raw);
  if (handle.length < 3) {
    return { valid: false, handle, error: 'Handle must be at least 3 characters.' };
  }
  if (handle.length > 30) {
    return { valid: false, handle, error: 'Handle must be 30 characters or fewer.' };
  }
  if (!HANDLE_PATTERN.test(handle)) {
    return {
      valid: false,
      handle,
      error: 'Start with a letter or number. Use only lowercase letters, numbers, - or _.'
    };
  }
  if (RESERVED_HANDLES.has(handle)) {
    return { valid: false, handle, error: `"${handle}" is reserved. Pick a different username.` };
  }
  return { valid: true, handle };
}

/**
 * Extracts a potential handle from window.location.pathname.
 * Supports both `/username` and `/@username`.
 * Returns null for `/`, static assets, multi-segment routes, or reserved paths.
 */
export function parseHandleFromPathname(pathname: string): string | null {
  const cleaned = pathname.replace(/\/+$/, '');
  if (!cleaned || cleaned === '/') return null;
  const segments = cleaned.split('/').filter(Boolean);
  if (segments.length !== 1) return null;
  const raw = decodeURIComponent(segments[0]);
  if (raw.includes('.')) return null; // skip static files (e.g., favicon.ico)
  const handle = raw.replace(/^@/, '').toLowerCase();
  if (!HANDLE_PATTERN.test(handle)) return null;
  if (RESERVED_HANDLES.has(handle)) return null;
  return handle;
}

export function getLiveHandleUrl(handle: string): string {
  if (typeof window === 'undefined') return `https://${PUBLIC_HANDLE_DOMAIN}/${handle}`;
  return `${window.location.origin}/${handle}`;
}

export function getPreviewHandleLabel(handle: string): string {
  return `${PUBLIC_HANDLE_DOMAIN}/${handle || 'yourname'}`;
}

export function buildDefaultUserBio(displayName: string, handle: string): SiteConfig['bio'] {
  const cleanName = displayName.trim() || handle || 'Creator';
  return {
    templateId: 'obsidian-pro',
    displayName: cleanName,
    roles: 'Creator · Founder',
    tagline: 'Welcome to my LynK page. Explore my links and connect below.',
    avatarUrl: '',
    banner: { ...DEFAULT_BIO_BANNER },
    whatsappLabel: 'Chat on WhatsApp',
    whatsappUrl: '',
    socials: {
      tiktok: '',
      instagram: '',
      whatsapp: '',
      github: ''
    },
    links: [
      {
        id: 'primary-link',
        title: 'My Website',
        subtitle: 'Check out my latest work',
        targetType: 'url',
        targetValue: ''
      }
    ],
    featured: {
      visible: false,
      label: 'Featured',
      title: '',
      imageUrl: '',
      targetSection: 'offers'
    },
    showcase: {
      visible: false,
      taglineLead: 'Your entire digital world.',
      taglineAccent: 'One link.',
      ctaLabel: 'Create your free LynK'
    }
  };
}

export function mergeUserBio(raw: Partial<SiteConfig['bio']> | undefined, fallbackName: string): SiteConfig['bio'] {
  const base = buildDefaultUserBio(fallbackName, '');
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...DEFAULT_SITE_CONFIG.bio,
    ...base,
    ...raw,
    banner: normalizeBioBanner(raw.banner),
    organicTheme: raw.organicTheme ? normalizeBioOrganicTheme(raw.organicTheme) : { ...DEFAULT_ORGANIC_THEME },
    socials: {
      ...base.socials,
      ...(raw.socials || {})
    },
    featured: {
      ...base.featured,
      ...(raw.featured || {})
    },
    showcase: {
      ...base.showcase,
      ...(raw.showcase || {})
    },
    links: Array.isArray(raw.links) ? raw.links.slice(0, 12) : base.links
  };
}

export function sanitizeBioForPage(bio: SiteConfig['bio']): SiteConfig['bio'] {
  return {
    templateId: bio.templateId || 'obsidian-pro',
    displayName: (bio.displayName || '').trim().slice(0, 80) || 'Creator',
    roles: (bio.roles || '').trim().slice(0, 120),
    tagline: (bio.tagline || '').trim().slice(0, 220),
    avatarUrl: (() => {
      const raw = (bio.avatarUrl || '').trim();
      if (/^data:image\/(png|jpeg|webp|gif);base64,/i.test(raw)) {
        return raw.length <= 90000 ? raw : '';
      }
      return raw.slice(0, 2000);
    })(),
    banner: normalizeBioBanner(bio.banner),
    ...(bio.organicTheme ? { organicTheme: normalizeBioOrganicTheme(bio.organicTheme) } : {}),
    whatsappLabel: (bio.whatsappLabel || 'Chat on WhatsApp').trim().slice(0, 60),
    whatsappUrl: (bio.whatsappUrl || '').trim().slice(0, 500),
    socials: {
      tiktok: (bio.socials?.tiktok || '').trim().slice(0, 400),
      instagram: (bio.socials?.instagram || '').trim().slice(0, 400),
      whatsapp: (bio.socials?.whatsapp || '').trim().slice(0, 400),
      github: (bio.socials?.github || '').trim().slice(0, 400)
    },
    links: (Array.isArray(bio.links) ? bio.links : []).slice(0, 12).map((link, idx) => ({
      id: (link.id || `link-${idx + 1}`).trim().slice(0, 48),
      title: (link.title || '').trim().slice(0, 80),
      subtitle: (link.subtitle || '').trim().slice(0, 120),
      targetType: link.targetType === 'url' ? 'url' : 'url',
      targetValue: (link.targetValue || '').trim().slice(0, 600)
    })),
    featured: {
      visible: Boolean(bio.featured?.visible),
      label: (bio.featured?.label || '').trim().slice(0, 40),
      title: (bio.featured?.title || '').trim().slice(0, 100),
      imageUrl: (bio.featured?.imageUrl || '').trim().slice(0, 2000),
      targetSection: (bio.featured?.targetSection || 'offers').trim().slice(0, 40)
    },
    showcase: {
      visible: false,
      taglineLead: (bio.showcase?.taglineLead || 'Your entire digital world.').trim().slice(0, 80),
      taglineAccent: (bio.showcase?.taglineAccent || 'One link.').trim().slice(0, 40),
      ctaLabel: (bio.showcase?.ctaLabel || 'Create your free LynK').trim().slice(0, 60)
    }
  };
}

export async function checkHandleAvailability(
  rawHandle: string,
  currentUserUid?: string | null
): Promise<{ status: 'available' | 'yours' | 'taken' | 'invalid'; handle: string; message: string }> {
  const check = validateHandle(rawHandle);
  if (!check.valid) {
    return { status: 'invalid', handle: check.handle, message: check.error || 'Invalid handle.' };
  }
  const snap = await getDoc(doc(db, 'handles', check.handle));
  if (!snap.exists()) {
    return {
      status: 'available',
      handle: check.handle,
      message: `${getPreviewHandleLabel(check.handle)} is available!`
    };
  }
  const data = snap.data() as { ownerUid?: string };
  if (currentUserUid && data.ownerUid === currentUserUid) {
    return {
      status: 'yours',
      handle: check.handle,
      message: `You already own ${getPreviewHandleLabel(check.handle)}.`
    };
  }
  return {
    status: 'taken',
    handle: check.handle,
    message: `${getPreviewHandleLabel(check.handle)} is already claimed.`
  };
}

export async function saveUserPageWithHandle(params: {
  uid: string;
  displayName: string;
  nextHandle: string;
  previousHandle: string;
  published: boolean;
  storeEnabled?: boolean;
  bookingEnabled?: boolean;
  storeTitle?: string;
  storeSubtitle?: string;
  bio: SiteConfig['bio'];
}): Promise<{ handle: string; bio: SiteConfig['bio'] }> {
  const check = validateHandle(params.nextHandle);
  if (!check.valid) {
    throw new Error(check.error || 'Enter a valid handle.');
  }

  const cleanHandle = check.handle;
  const prevHandle = normalizeHandle(params.previousHandle);
  const cleanBio = sanitizeBioForPage(params.bio);

  // Confirm ownership/availability before committing batch
  const existingHandleSnap = await getDoc(doc(db, 'handles', cleanHandle));
  if (existingHandleSnap.exists()) {
    const ownerUid = (existingHandleSnap.data() as { ownerUid?: string }).ownerUid;
    if (ownerUid !== params.uid) {
      throw new Error(`"${cleanHandle}" was just claimed by another account. Try another handle.`);
    }
  }

  const batch = writeBatch(db);

  if (prevHandle && prevHandle !== cleanHandle) {
    const prevSnap = await getDoc(doc(db, 'handles', prevHandle));
    if (prevSnap.exists() && (prevSnap.data() as { ownerUid?: string }).ownerUid === params.uid) {
      batch.delete(doc(db, 'handles', prevHandle));
    }
  }

  if (!existingHandleSnap.exists()) {
    batch.set(doc(db, 'handles', cleanHandle), {
      handle: cleanHandle,
      ownerUid: params.uid,
      createdAt: serverTimestamp()
    });
  }

  batch.set(doc(db, 'userPages', params.uid), {
    ownerUid: params.uid,
    handle: cleanHandle,
    published: Boolean(params.published),
    storeEnabled: Boolean(params.storeEnabled),
    bookingEnabled: Boolean(params.bookingEnabled),
    storeTitle: (params.storeTitle || 'Shop').trim().slice(0, 100),
    storeSubtitle: (params.storeSubtitle || '').trim().slice(0, 200),
    bio: cleanBio,
    updatedAt: serverTimestamp()
  });

  // Keep private /users/{uid} record in sync so Super Admin table reflects claimed handle
  const userDocRef = doc(db, 'users', params.uid);
  const userDocSnap = await getDoc(userDocRef);
  if (userDocSnap.exists()) {
    batch.update(userDocRef, {
      displayName: params.displayName.trim().slice(0, 80) || cleanBio.displayName,
      handle: cleanHandle,
      updatedAt: serverTimestamp()
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userPages/${params.uid}`);
  }

  return { handle: cleanHandle, bio: cleanBio };
}
