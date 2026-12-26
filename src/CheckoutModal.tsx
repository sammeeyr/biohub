/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  Building2,
  Check,
  CheckCircle,
  Copy,
  CreditCard,
  ExternalLink,
  Truck,
  X
} from 'lucide-react';
import { addDoc, collection, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, USER_CONSTRAINTS } from './firebase';
import {
  CheckoutType,
  DEFAULT_PAYMENT_SETTINGS,
  PAYMENT_METHOD_META,
  PaymentMethodKey,
  PaymentSettings,
  formatMoney,
  generateOrderRef,
  isSafeHttpUrl,
  mergePaymentSettings
} from './orderTypes';

export interface CheckoutItemPayload {
  title: string;
  unitPrice: number;
  fallbackUrl?: string;
  codAvailable?: boolean;
}

interface CheckoutModalProps {
  open: boolean;
  item: CheckoutItemPayload | null;
  onClose: () => void;
  /** When set, loads settings and writes orders under `userPages/{ownerUid}`. */
  ownerUid?: string;
}

const inputCls =
  'w-full px-3 py-2 rounded-lg bg-[#07070b] border border-white/[0.12] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#5f5f6d]';

export default function CheckoutModal({ open, item, onClose, ownerUid }: CheckoutModalProps) {
  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [liveCaps, setLiveCaps] = useState<Record<string, boolean>>({});
  const [checkoutType, setCheckoutType] = useState<CheckoutType>('direct');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>('paystack');

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [paymentReference, setPaymentReference] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState<{ paid: boolean; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedDetails, setCopiedDetails] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<{
    orderRef: string;
    reference: string;
    total: number;
    method: PaymentMethodKey;
    checkoutUrl: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setPlacedOrder(null);
    setVerifyMessage(null);
    setError(null);
    setQuantity(1);
    setPaymentReference('');
    setNotes('');
    let active = true;

    const settingsRef = ownerUid
      ? doc(db, 'userPages', ownerUid, 'settings', 'payments')
      : doc(db, 'paymentSettings', 'live');

    getDoc(settingsRef)
      .then(snap => {
        if (!active) return;
        const merged = snap.exists()
          ? mergePaymentSettings(snap.data() as Partial<PaymentSettings>)
          : DEFAULT_PAYMENT_SETTINGS;
        setSettings(merged);
        const itemAllowsCod = item?.codAvailable !== false;
        const firstDirect = PAYMENT_METHOD_META.find(
          m => m.key !== 'cod' && merged.methods[m.key].enabled
        );
        if (firstDirect) {
          setCheckoutType('direct');
          setPaymentMethod(firstDirect.key);
        } else if (merged.methods.cod.enabled && itemAllowsCod) {
          setCheckoutType('cod');
          setPaymentMethod('cod');
        }
      })
      .catch(() => {
        if (active) setSettings(DEFAULT_PAYMENT_SETTINGS);
      });

    fetch('/api/payments/capabilities')
      .then(r => (r.ok ? r.json() : {}))
      .then(caps => {
        if (active && caps && typeof caps === 'object') {
          setLiveCaps(caps as Record<string, boolean>);
        }
      })
      .catch(() => {
        // Offline or static preview
      });

    return () => {
      active = false;
    };
  }, [open, item?.codAvailable, ownerUid]);

  const directMethods = useMemo(
    () => PAYMENT_METHOD_META.filter(m => m.key !== 'cod' && settings.methods[m.key].enabled),
    [settings]
  );

  const itemAllowsCod = item?.codAvailable !== false;
  const codEnabled = settings.methods.cod.enabled && itemAllowsCod;
  const activeMeta =
    PAYMENT_METHOD_META.find(m => m.key === paymentMethod) || PAYMENT_METHOD_META[0];
  const activeConfig = settings.methods[paymentMethod];

  const unitPrice = item?.unitPrice ?? 0;
  const deliveryFee = checkoutType === 'cod' ? settings.codFee : 0;
  const subtotal = unitPrice * quantity;
  const totalAmount = subtotal + deliveryFee;

  if (!open || !item) return null;

  const switchType = (next: CheckoutType) => {
    if (next === 'cod' && !codEnabled) return;
    setCheckoutType(next);
    if (next === 'cod') {
      setPaymentMethod('cod');
    } else if (paymentMethod === 'cod' && directMethods.length > 0) {
      setPaymentMethod(directMethods[0].key);
    }
  };

  const handleCopyAccount = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDetails(true);
      setTimeout(() => setCopiedDetails(false), 1800);
    } catch {
      setCopiedDetails(true);
      setTimeout(() => setCopiedDetails(false), 1800);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = customerName.trim().slice(0, 100);
    const cleanEmail = customerEmail.trim().toLowerCase().slice(0, 160);
    const cleanPhone = customerPhone.trim().slice(0, 40);
    const cleanAddress = shippingAddress.trim().slice(0, 300);

    if (!cleanName || !USER_CONSTRAINTS.emailPattern.test(cleanEmail)) {
      setError('Enter your full name and a valid email address.');
      return;
    }
    if (checkoutType === 'cod' && !cleanAddress) {
      setError('Enter your delivery address for Cash on Delivery.');
      return;
    }

    const orderRef = generateOrderRef();
    const isTransferRail =
      paymentMethod === 'bank_transfer' ||
      paymentMethod === 'mukuru' ||
      paymentMethod === 'western_union';
    const cleanRef = paymentReference.trim().slice(0, 120);
    const paymentStatus =
      isTransferRail && cleanRef ? 'awaiting_verification' : 'pending';

    const ordersPath = ownerUid ? `userPages/${ownerUid}/orders` : 'orders';
    const ordersColRef = ownerUid
      ? collection(db, 'userPages', ownerUid, 'orders')
      : collection(db, 'orders');

    setSubmitting(true);
    try {
      await addDoc(ordersColRef, {
        orderRef,
        customerName: cleanName,
        customerEmail: cleanEmail,
        customerPhone: cleanPhone,
        shippingAddress: cleanAddress,
        itemTitle: item.title.trim().slice(0, 120),
        quantity,
        unitPrice,
        deliveryFee,
        totalAmount,
        currency: settings.currency,
        checkoutType,
        paymentMethod,
        paymentReference: cleanRef,
        paymentStatus,
        orderStatus: 'new',
        notes: notes.trim().slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      const configuredUrl = activeConfig.checkoutUrl.trim();
      let targetUrl = isSafeHttpUrl(configuredUrl)
        ? configuredUrl
        : checkoutType === 'direct' && item.fallbackUrl && isSafeHttpUrl(item.fallbackUrl)
        ? item.fallbackUrl
        : '';
      let gatewayRef = cleanRef || orderRef;

      const isGateway =
        paymentMethod === 'paystack' ||
        paymentMethod === 'flutterwave' ||
        paymentMethod === 'stripe' ||
        paymentMethod === 'paypal';

      if (isGateway && liveCaps[paymentMethod]) {
        try {
          const payRes = await fetch('/api/payments/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              provider: paymentMethod,
              orderRef,
              ...(ownerUid ? { ownerUid } : {}),
              customerName: cleanName,
              customerEmail: cleanEmail,
              itemTitle: item.title.trim().slice(0, 120),
              amount: totalAmount,
              currency: settings.currency
            })
          });
          if (payRes.ok) {
            const data = (await payRes.json()) as { checkoutUrl?: string; reference?: string };
            if (data.checkoutUrl && isSafeHttpUrl(data.checkoutUrl)) {
              targetUrl = data.checkoutUrl;
            }
            if (data.reference) {
              gatewayRef = data.reference;
            }
          }
        } catch {
          // Gracefully fall back to configured URL / manual reference flow
        }
      }

      // Fire-and-forget email receipt (server sends if RESEND_API_KEY is configured)
      void fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'order',
          orderRef,
          customerName: cleanName,
          customerEmail: cleanEmail,
          itemTitle: item.title.trim().slice(0, 120),
          totalFormatted: formatMoney(totalAmount, settings.currency),
          paymentMethodLabel: settings.methods[paymentMethod].label
        })
      }).catch(() => {});

      setPlacedOrder({
        orderRef,
        reference: gatewayRef,
        total: totalAmount,
        method: paymentMethod,
        checkoutUrl: targetUrl
      });
    } catch (err) {
      setError('Could not place your order right now. Please check your details and try again.');
      try {
        handleFirestoreError(err, OperationType.CREATE, ordersPath);
      } catch {
        // Logged
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyPayment = async () => {
    if (!placedOrder) return;
    setVerifying(true);
    setVerifyMessage(null);
    try {
      const qs = new URLSearchParams({
        provider: placedOrder.method,
        reference: placedOrder.reference,
        orderRef: placedOrder.orderRef,
        ...(ownerUid ? { ownerUid } : {})
      });
      const res = await fetch(`/api/payments/verify?${qs.toString()}`);
      const data = (await res.json()) as { verified?: boolean; status?: string };
      if (data.verified) {
        setVerifyMessage({
          paid: true,
          text: 'Payment confirmed automatically by the gateway.'
        });
      } else {
        setVerifyMessage({
          paid: false,
          text: `Payment status: ${data.status || 'pending'}. Complete payment and check again.`
        });
      }
    } catch {
      setVerifyMessage({
        paid: false,
        text: 'Could not reach payment verification right now.'
      });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#0e0e14] border border-white/[0.12] shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#0e0e14]/95 backdrop-blur-md border-b border-white/[0.08]">
          <div className="min-w-0">
            <h2 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-white truncate">
              {placedOrder ? 'Order confirmed' : 'Checkout'}
            </h2>
            <p className="text-xs text-[#9a9aa6] truncate">{item.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="p-1.5 rounded-lg text-[#9a9aa6] hover:text-white hover:bg-white/[0.07] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {placedOrder ? (
            <div className="space-y-5 text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#9a9aa6]">
                  Order Reference
                </div>
                <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-extrabold text-white tracking-wide tabular-nums">
                  {placedOrder.orderRef}
                </div>
                <p className="text-xs sm:text-sm text-[#a1a1ad] max-w-sm mx-auto leading-relaxed">
                  Total:{' '}
                  <strong className="text-white tabular-nums">
                    {formatMoney(placedOrder.total, settings.currency)}
                  </strong>{' '}
                  via <strong className="text-white">{settings.methods[placedOrder.method].label}</strong>.
                  {placedOrder.method === 'cod'
                    ? ' We will confirm delivery details shortly.'
                    : ' Keep your order reference handy until payment is verified.'}
                </p>
              </div>

              {activeConfig.accountDetails && placedOrder.method !== 'cod' && (
                <div className="rounded-xl bg-[#07070b] border border-white/[0.1] p-3.5 text-left space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#9a9aa6]">
                    <span>Payment instructions</span>
                    <button
                      type="button"
                      onClick={() => void handleCopyAccount(activeConfig.accountDetails)}
                      className="inline-flex items-center gap-1 text-[#ff4d4d] hover:text-white cursor-pointer"
                    >
                      {copiedDetails ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedDetails ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="text-xs text-[#e4e4ec] whitespace-pre-line leading-relaxed">
                    {activeConfig.accountDetails}
                  </p>
                </div>
              )}

              {(placedOrder.method === 'paystack' ||
                placedOrder.method === 'flutterwave' ||
                placedOrder.method === 'stripe' ||
                placedOrder.method === 'paypal') && (
                <div className="space-y-2">
                  {verifyMessage && (
                    <p
                      className={`text-xs rounded-lg border px-3 py-2 ${
                        verifyMessage.paid
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                          : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                      }`}
                    >
                      {verifyMessage.text}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={verifying}
                    onClick={() => void handleVerifyPayment()}
                    className="w-full py-2 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                  >
                    {verifying ? 'Checking payment status…' : 'Verify payment status'}
                  </button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                {placedOrder.checkoutUrl && placedOrder.method !== 'cod' && (
                  <a
                    href={placedOrder.checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-sm font-semibold text-white transition-colors"
                  >
                    <span>Pay with {settings.methods[placedOrder.method].label}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className={`${
                    placedOrder.checkoutUrl && placedOrder.method !== 'cod'
                      ? 'sm:w-auto px-5 border border-white/[0.14]'
                      : 'flex-1 bg-[#ff1717] hover:bg-[#e01212]'
                  } py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer`}
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={e => void handleSubmit(e)} className="space-y-4">
              {/* Checkout Mode Switcher: Direct Checkout vs COD */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#07070b] border border-white/[0.09]">
                <button
                  type="button"
                  disabled={directMethods.length === 0}
                  onClick={() => switchType('direct')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 ${
                    checkoutType === 'direct'
                      ? 'bg-[#ff1717] text-white'
                      : 'text-[#a1a1ad] hover:text-white'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Direct Checkout</span>
                </button>
                <button
                  type="button"
                  disabled={!codEnabled}
                  onClick={() => switchType('cod')}
                  title={!itemAllowsCod ? 'Cash on Delivery is not available for this product' : undefined}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    checkoutType === 'cod'
                      ? 'bg-[#ff1717] text-white'
                      : 'text-[#a1a1ad] hover:text-white'
                  }`}
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>{!itemAllowsCod ? 'COD unavailable' : 'Cash on Delivery'}</span>
                </button>
              </div>
              {!itemAllowsCod && settings.methods.cod.enabled && (
                <p className="text-[11px] text-[#9a9aa6] -mt-2 px-1">
                  This product is available via prepaid direct checkout only.
                </p>
              )}

              {/* Payment Method Grid (Direct Checkout) */}
              {checkoutType === 'direct' && (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#b4b4c0]">Payment method</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {directMethods.map(m => {
                      const active = paymentMethod === m.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => setPaymentMethod(m.key)}
                          className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#ff1717]/15 border-[#ff1717] text-white'
                              : 'bg-[#07070b] border-white/[0.09] text-[#b4b4c0] hover:border-white/25 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-semibold truncate">
                            {m.group === 'transfer' ? (
                              <Building2 className="w-3.5 h-3.5 shrink-0 text-[#ffcc00]" />
                            ) : (
                              <Banknote className="w-3.5 h-3.5 shrink-0 text-[#ff4d4d]" />
                            )}
                            <span className="truncate">{settings.methods[m.key].label}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Selected Method Instructions */}
              <div className="rounded-xl bg-[#07070b] border border-white/[0.08] p-3 text-xs text-[#b4b4c0] space-y-1.5">
                <div className="font-semibold text-white">{activeConfig.label}</div>
                <p className="leading-relaxed">{activeConfig.instructions}</p>
                {activeConfig.accountDetails && (
                  <p className="text-[#e4e4ec] whitespace-pre-line pt-1 border-t border-white/[0.07]">
                    {activeConfig.accountDetails}
                  </p>
                )}
              </div>

              {/* Customer Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  maxLength={100}
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  placeholder="Full name *"
                  className={inputCls}
                />
                <input
                  required
                  type="email"
                  maxLength={160}
                  value={customerEmail}
                  onChange={e => setCustomerEmail(e.target.value)}
                  placeholder="Email address *"
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <input
                  maxLength={40}
                  value={customerPhone}
                  onChange={e => setCustomerPhone(e.target.value)}
                  placeholder="Phone / WhatsApp"
                  className={`${inputCls} col-span-2`}
                />
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={quantity}
                  onChange={e => setQuantity(Math.min(999, Math.max(1, Number(e.target.value) || 1)))}
                  aria-label="Quantity"
                  className={`${inputCls} text-center tabular-nums`}
                />
              </div>

              <input
                required={checkoutType === 'cod'}
                maxLength={300}
                value={shippingAddress}
                onChange={e => setShippingAddress(e.target.value)}
                placeholder={
                  checkoutType === 'cod'
                    ? 'Delivery address (required for COD) *'
                    : 'Delivery address / city (optional)'
                }
                className={inputCls}
              />

              <input
                maxLength={120}
                value={paymentReference}
                onChange={e => setPaymentReference(e.target.value)}
                placeholder={activeMeta.referenceHint}
                className={inputCls}
              />

              <input
                maxLength={500}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Order note (optional)"
                className={inputCls}
              />

              {/* Summary */}
              <div className="rounded-xl bg-[#07070b] border border-white/[0.08] p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between text-[#a1a1ad]">
                  <span>
                    {item.title} × {quantity}
                  </span>
                  <span className="tabular-nums">{formatMoney(subtotal, settings.currency)}</span>
                </div>
                {deliveryFee > 0 && (
                  <div className="flex justify-between text-[#a1a1ad]">
                    <span>COD delivery fee</span>
                    <span className="tabular-nums">
                      {formatMoney(deliveryFee, settings.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-white pt-1.5 border-t border-white/[0.08]">
                  <span>Total</span>
                  <span className="tabular-nums">
                    {formatMoney(totalAmount, settings.currency)}
                  </span>
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <span>
                  {submitting
                    ? 'Placing order…'
                    : checkoutType === 'cod'
                    ? `Place COD order · ${formatMoney(totalAmount, settings.currency)}`
                    : `Continue · ${formatMoney(totalAmount, settings.currency)}`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
