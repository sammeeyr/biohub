/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle,
  Copy,
  Download,
  Eye,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, USER_CONSTRAINTS } from './firebase';
import {
  CURRENCY_OPTIONS,
  CheckoutType,
  DEFAULT_PAYMENT_SETTINGS,
  ORDER_STATUS_LABELS,
  OrderCurrency,
  OrderRecord,
  OrderStatus,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_META,
  PAYMENT_STATUS_LABELS,
  PaymentMethodKey,
  PaymentSettings,
  PaymentStatus,
  formatMoney,
  generateOrderRef,
  mergePaymentSettings
} from './orderTypes';
import { downloadCsv, firestoreTimestampToDate, recordAuditLog } from './superAdminTypes';

type OrdersFilter =
  | 'all'
  | 'new'
  | 'processing'
  | 'delivered'
  | 'cancelled'
  | 'paid'
  | 'pending'
  | 'cod'
  | 'direct';

interface AdminOrdersViewProps {
  actorUid: string;
  actorEmail: string;
  onAuditAdded?: () => void;
  /** When set, scopes orders & payment settings to `userPages/{ownerUid}`. */
  ownerUid?: string;
}

const inputCls =
  'w-full px-3 py-2 rounded-lg bg-[#060609] border border-white/[0.11] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#5f5f6d]';

const labelCls = 'block text-xs font-medium text-[#b4b4c0] mb-1';

export default function AdminOrdersView({
  actorUid,
  actorEmail,
  onAuditAdded,
  ownerUid
}: AdminOrdersViewProps) {
  const isCreatorScoped = Boolean(ownerUid);
  const ordersPath = ownerUid ? `userPages/${ownerUid}/orders` : 'orders';
  const settingsPath = ownerUid
    ? `userPages/${ownerUid}/settings/payments`
    : 'paymentSettings/live';
  const ordersColRef = useMemo(
    () => (ownerUid ? collection(db, 'userPages', ownerUid, 'orders') : collection(db, 'orders')),
    [ownerUid]
  );
  const settingsDocRef = useMemo(
    () =>
      ownerUid
        ? doc(db, 'userPages', ownerUid, 'settings', 'payments')
        : doc(db, 'paymentSettings', 'live'),
    [ownerUid]
  );
  const [subTab, setSubTab] = useState<'orders' | 'payments'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; msg: string } | null>(null);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<OrdersFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Detail & Create & Delete modals
  const [selected, setSelected] = useState<OrderRecord | null>(null);
  const [detailAdminNotes, setDetailAdminNotes] = useState('');
  const [detailPaymentRef, setDetailPaymentRef] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cAddress, setCAddress] = useState('');
  const [cItem, setCItem] = useState('');
  const [cQty, setCQty] = useState('1');
  const [cUnitPrice, setCUnitPrice] = useState('0');
  const [cDeliveryFee, setCDeliveryFee] = useState('0');
  const [cType, setCType] = useState<CheckoutType>('direct');
  const [cMethod, setCMethod] = useState<PaymentMethodKey>('paystack');
  const [cRef, setCRef] = useState('');
  const [cPayStatus, setCPayStatus] = useState<PaymentStatus>('pending');
  const [cOrderStatus, setCOrderStatus] = useState<OrderStatus>('new');
  const [cCreating, setCCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<OrderRecord | null>(null);

  const notify = useCallback((type: 'ok' | 'error', msg: string) => {
    setNotice({ type, msg });
    window.setTimeout(() => {
      setNotice(curr => (curr?.msg === msg ? null : curr));
    }, 3500);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersSnap, settingsSnap] = await Promise.all([
        getDocs(query(ordersColRef, orderBy('createdAt', 'desc'), limit(150))),
        getDoc(settingsDocRef)
      ]);

      setOrders(
        ordersSnap.docs.map(d => {
          const data = d.data() as Record<string, unknown>;
          const currency = CURRENCY_OPTIONS.includes(data.currency as OrderCurrency)
            ? (data.currency as OrderCurrency)
            : 'USD';
          const method = PAYMENT_METHOD_META.some(m => m.key === data.paymentMethod)
            ? (data.paymentMethod as PaymentMethodKey)
            : 'bank_transfer';
          const pStatus = ([
            'pending',
            'awaiting_verification',
            'paid',
            'failed',
            'refunded'
          ].includes(String(data.paymentStatus))
            ? String(data.paymentStatus)
            : 'pending') as PaymentStatus;
          const oStatus = ([
            'new',
            'confirmed',
            'processing',
            'shipped',
            'delivered',
            'cancelled'
          ].includes(String(data.orderStatus))
            ? String(data.orderStatus)
            : 'new') as OrderStatus;
          return {
            id: d.id,
            orderRef: typeof data.orderRef === 'string' ? data.orderRef : d.id.slice(0, 8),
            customerName: typeof data.customerName === 'string' ? data.customerName : '',
            customerEmail: typeof data.customerEmail === 'string' ? data.customerEmail : '',
            customerPhone: typeof data.customerPhone === 'string' ? data.customerPhone : '',
            shippingAddress: typeof data.shippingAddress === 'string' ? data.shippingAddress : '',
            itemTitle: typeof data.itemTitle === 'string' ? data.itemTitle : 'Order',
            quantity: typeof data.quantity === 'number' ? data.quantity : 1,
            unitPrice: typeof data.unitPrice === 'number' ? data.unitPrice : 0,
            deliveryFee: typeof data.deliveryFee === 'number' ? data.deliveryFee : 0,
            totalAmount: typeof data.totalAmount === 'number' ? data.totalAmount : 0,
            currency,
            checkoutType: data.checkoutType === 'cod' ? 'cod' : 'direct',
            paymentMethod: method,
            paymentReference:
              typeof data.paymentReference === 'string' ? data.paymentReference : '',
            paymentStatus: pStatus,
            orderStatus: oStatus,
            notes: typeof data.notes === 'string' ? data.notes : '',
            adminNotes: typeof data.adminNotes === 'string' ? data.adminNotes : '',
            createdAt: firestoreTimestampToDate(data.createdAt),
            updatedAt: firestoreTimestampToDate(data.updatedAt)
          };
        })
      );

      if (settingsSnap.exists()) {
        setSettings(mergePaymentSettings(settingsSnap.data() as Partial<PaymentSettings>));
      } else {
        setSettings(DEFAULT_PAYMENT_SETTINGS);
      }
    } catch (err) {
      notify('error', 'Could not load orders. Verify your admin access and connection.');
      try {
        handleFirestoreError(err, OperationType.LIST, ordersPath);
      } catch {
        // Logged
      }
    } finally {
      setLoading(false);
    }
  }, [notify, ordersColRef, settingsDocRef, ordersPath]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    let gross = 0;
    let paid = 0;
    let pending = 0;
    let cod = 0;
    orders.forEach(o => {
      if (o.orderStatus !== 'cancelled') gross += o.totalAmount || 0;
      if (o.paymentStatus === 'paid') paid += o.totalAmount || 0;
      if (o.paymentStatus === 'pending' || o.paymentStatus === 'awaiting_verification') pending += 1;
      if (o.checkoutType === 'cod') cod += 1;
    });
    return { total: orders.length, gross, paid, pending, cod };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter(o => {
      if (filter === 'new' && o.orderStatus !== 'new') return false;
      if (filter === 'processing' && !['confirmed', 'processing', 'shipped'].includes(o.orderStatus))
        return false;
      if (filter === 'delivered' && o.orderStatus !== 'delivered') return false;
      if (filter === 'cancelled' && o.orderStatus !== 'cancelled') return false;
      if (filter === 'paid' && o.paymentStatus !== 'paid') return false;
      if (
        filter === 'pending' &&
        !['pending', 'awaiting_verification'].includes(o.paymentStatus)
      )
        return false;
      if (filter === 'cod' && o.checkoutType !== 'cod') return false;
      if (filter === 'direct' && o.checkoutType !== 'direct') return false;
      if (!q) return true;
      return (
        o.orderRef.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.paymentReference.toLowerCase().includes(q) ||
        o.itemTitle.toLowerCase().includes(q)
      );
    });
  }, [orders, filter, search]);

  const handlePatchOrder = async (
    order: OrderRecord,
    patch: Partial<Pick<OrderRecord, 'orderStatus' | 'paymentStatus' | 'adminNotes' | 'paymentReference'>>
  ) => {
    setBusyId(order.id);
    try {
      await updateDoc(doc(ordersColRef, order.id), {
        ...patch,
        updatedAt: serverTimestamp()
      });
      setOrders(prev =>
        prev.map(item =>
          item.id === order.id ? { ...item, ...patch, updatedAt: new Date() } : item
        )
      );
      if (selected?.id === order.id) {
        setSelected(prev => (prev ? { ...prev, ...patch, updatedAt: new Date() } : null));
      }
      if (!isCreatorScoped) {
        await recordAuditLog({
          actorUid,
          actorEmail,
          action: 'order.updated',
          targetType: 'order',
          targetId: order.id,
          summary: `Updated ${order.orderRef} (${patch.orderStatus ?? order.orderStatus} / ${
            patch.paymentStatus ?? order.paymentStatus
          })`
        });
      }
      onAuditAdded?.();
      notify('ok', `Updated ${order.orderRef}.`);
    } catch (err) {
      notify('error', `Could not update ${order.orderRef}.`);
      try {
        handleFirestoreError(err, OperationType.UPDATE, `${ordersPath}/${order.id}`);
      } catch {
        // Logged
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = cName.trim().slice(0, 100);
    const cleanEmail = cEmail.trim().toLowerCase().slice(0, 160);
    const cleanItem = cItem.trim().slice(0, 120);
    if (!cleanName || !cleanItem || !USER_CONSTRAINTS.emailPattern.test(cleanEmail)) {
      notify('error', 'Enter customer name, valid email, and item title.');
      return;
    }
    const qty = Math.min(999, Math.max(1, Math.round(Number(cQty) || 1)));
    const unit = Math.min(1000000, Math.max(0, Number(cUnitPrice) || 0));
    const fee = Math.min(100000, Math.max(0, Number(cDeliveryFee) || 0));
    const total = qty * unit + fee;
    const orderRef = generateOrderRef();

    setCCreating(true);
    try {
      const ref = await addDoc(ordersColRef, {
        orderRef,
        customerName: cleanName,
        customerEmail: cleanEmail,
        customerPhone: cPhone.trim().slice(0, 40),
        shippingAddress: cAddress.trim().slice(0, 300),
        itemTitle: cleanItem,
        quantity: qty,
        unitPrice: unit,
        deliveryFee: fee,
        totalAmount: total,
        currency: settings.currency,
        checkoutType: cType,
        paymentMethod: cType === 'cod' ? 'cod' : cMethod,
        paymentReference: cRef.trim().slice(0, 120),
        paymentStatus: cPayStatus,
        orderStatus: cOrderStatus,
        notes: '',
        adminNotes: 'Created manually',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      const created: OrderRecord = {
        id: ref.id,
        orderRef,
        customerName: cleanName,
        customerEmail: cleanEmail,
        customerPhone: cPhone.trim().slice(0, 40),
        shippingAddress: cAddress.trim().slice(0, 300),
        itemTitle: cleanItem,
        quantity: qty,
        unitPrice: unit,
        deliveryFee: fee,
        totalAmount: total,
        currency: settings.currency,
        checkoutType: cType,
        paymentMethod: cType === 'cod' ? 'cod' : cMethod,
        paymentReference: cRef.trim().slice(0, 120),
        paymentStatus: cPayStatus,
        orderStatus: cOrderStatus,
        notes: '',
        adminNotes: 'Created manually',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      setOrders(prev => [created, ...prev]);
      if (!isCreatorScoped) {
        await recordAuditLog({
          actorUid,
          actorEmail,
          action: 'order.created',
          targetType: 'order',
          targetId: ref.id,
          summary: `Created order ${orderRef} for ${cleanName} (${formatMoney(total, settings.currency)})`
        });
      }
      onAuditAdded?.();
      notify('ok', `Created order ${orderRef}.`);
      setCreateOpen(false);
      setCName('');
      setCEmail('');
      setCPhone('');
      setCAddress('');
      setCItem('');
      setCRef('');
      setCUnitPrice('0');
      setCDeliveryFee('0');
    } catch (err) {
      notify('error', 'Could not create order.');
      try {
        handleFirestoreError(err, OperationType.CREATE, ordersPath);
      } catch {
        // Logged
      }
    } finally {
      setCCreating(false);
    }
  };

  const handleDeleteOrder = async (order: OrderRecord) => {
    setBusyId(order.id);
    try {
      await deleteDoc(doc(ordersColRef, order.id));
      setOrders(prev => prev.filter(o => o.id !== order.id));
      if (selected?.id === order.id) setSelected(null);
      if (!isCreatorScoped) {
        await recordAuditLog({
          actorUid,
          actorEmail,
          action: 'order.deleted',
          targetType: 'order',
          targetId: order.id,
          summary: `Deleted order ${order.orderRef}`
        });
      }
      onAuditAdded?.();
      notify('ok', `Deleted ${order.orderRef}.`);
      setDeleteTarget(null);
    } catch (err) {
      notify('error', `Could not delete ${order.orderRef}.`);
      try {
        handleFirestoreError(err, OperationType.DELETE, `${ordersPath}/${order.id}`);
      } catch {
        // Logged
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const clean = mergePaymentSettings(settings);
      await setDoc(settingsDocRef, {
        currency: clean.currency,
        codFee: clean.codFee,
        methods: clean.methods,
        updatedAt: serverTimestamp(),
        updatedBy: actorUid
      });
      setSettings(clean);
      if (!isCreatorScoped) {
        await recordAuditLog({
          actorUid,
          actorEmail,
          action: 'payment_settings.updated',
          targetType: 'settings',
          targetId: settingsPath,
          summary: `Saved payment rails (currency=${clean.currency}, COD fee=${clean.codFee})`
        });
      }
      onAuditAdded?.();
      notify('ok', 'Payment methods & checkout settings saved.');
    } catch (err) {
      notify('error', 'Could not save payment settings.');
      try {
        handleFirestoreError(err, OperationType.WRITE, settingsPath);
      } catch {
        // Logged
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const updateMethodField = (
    key: PaymentMethodKey,
    field: 'enabled' | 'label' | 'checkoutUrl' | 'instructions' | 'accountDetails',
    value: string | boolean
  ) => {
    setSettings(prev => ({
      ...prev,
      methods: {
        ...prev.methods,
        [key]: {
          ...prev.methods[key],
          [field]: value
        }
      }
    }));
  };

  const openDetail = (o: OrderRecord) => {
    setSelected(o);
    setDetailAdminNotes(o.adminNotes);
    setDetailPaymentRef(o.paymentReference);
  };

  const copyReceipt = async (o: OrderRecord) => {
    const text = [
      `Order: ${o.orderRef}`,
      `Item: ${o.itemTitle} x${o.quantity}`,
      `Total: ${formatMoney(o.totalAmount, o.currency)}`,
      `Payment: ${PAYMENT_METHOD_LABELS[o.paymentMethod]} (${PAYMENT_STATUS_LABELS[o.paymentStatus]})`,
      `Status: ${ORDER_STATUS_LABELS[o.orderStatus]}`,
      o.paymentReference ? `Ref/MTCN: ${o.paymentReference}` : ''
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    }
  };

  const paymentTone = (status: PaymentStatus) => {
    if (status === 'paid') return 'text-emerald-400';
    if (status === 'awaiting_verification') return 'text-amber-300';
    if (status === 'failed' || status === 'refunded') return 'text-red-400';
    return 'text-[#c4c4d0]';
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
            Orders &amp; payments
          </h2>
          <p className="text-xs sm:text-sm text-[#9a9aa6] mt-0.5">
            Process direct checkout and COD orders across Paystack, Flutterwave, Stripe, PayPal, Bank Transfer, Mukuru &amp; Western Union.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-[#0c0c12] border border-white/[0.09]">
            <button
              type="button"
              onClick={() => setSubTab('orders')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                subTab === 'orders' ? 'bg-white text-[#0a0a0f]' : 'text-[#9a9aa6] hover:text-white'
              }`}
            >
              Orders
            </button>
            <button
              type="button"
              onClick={() => setSubTab('payments')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                subTab === 'payments' ? 'bg-white text-[#0a0a0f]' : 'text-[#9a9aa6] hover:text-white'
              }`}
            >
              Payment Methods
            </button>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            aria-label="Refresh orders"
            className="p-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-white cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs sm:text-sm border ${
            notice.type === 'ok'
              ? 'border-emerald-500/40 bg-[#0d1f16] text-emerald-200'
              : 'border-red-500/40 bg-[#210d0f] text-red-200'
          }`}
        >
          {notice.type === 'ok' ? (
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{notice.msg}</span>
        </div>
      )}

      {subTab === 'orders' ? (
        <>
          {/* Compact KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-xl bg-[#0c0c12] border border-white/[0.08] p-4 space-y-1">
              <div className="text-[11px] text-[#9a9aa6]">Total orders</div>
              <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white tabular-nums">
                {loading ? '—' : stats.total}
              </div>
            </div>
            <div className="rounded-xl bg-[#0c0c12] border border-white/[0.08] p-4 space-y-1">
              <div className="text-[11px] text-[#9a9aa6]">Gross sales</div>
              <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white tabular-nums">
                {loading ? '—' : formatMoney(stats.gross, settings.currency)}
              </div>
            </div>
            <div className="rounded-xl bg-[#0c0c12] border border-white/[0.08] p-4 space-y-1">
              <div className="text-[11px] text-[#9a9aa6]">Paid revenue</div>
              <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-emerald-400 tabular-nums">
                {loading ? '—' : formatMoney(stats.paid, settings.currency)}
              </div>
            </div>
            <div className="rounded-xl bg-[#0c0c12] border border-white/[0.08] p-4 space-y-1">
              <div className="text-[11px] text-[#9a9aa6]">Pending / COD</div>
              <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-[#ffcc00] tabular-nums">
                {loading ? '—' : `${stats.pending} / ${stats.cod}`}
              </div>
            </div>
          </div>

          {/* Search, Filters & Table */}
          <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] overflow-hidden">
            <div className="p-4 border-b border-white/[0.07] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="relative flex-1 max-w-sm">
                  <Search className="pointer-events-none w-4 h-4 text-[#7c7c89] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search ref, customer, phone, MTCN…"
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#060609] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#5f5f6d]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={filtered.length === 0}
                    onClick={() =>
                      downloadCsv(
                        `lynk-orders-${new Date().toISOString().slice(0, 10)}.csv`,
                        [
                          'Ref',
                          'Customer',
                          'Email',
                          'Phone',
                          'Item',
                          'Qty',
                          'Total',
                          'Currency',
                          'Type',
                          'Method',
                          'Payment Ref',
                          'Payment Status',
                          'Order Status',
                          'Address',
                          'Date'
                        ],
                        filtered.map(o => [
                          o.orderRef,
                          o.customerName,
                          o.customerEmail,
                          o.customerPhone,
                          o.itemTitle,
                          o.quantity,
                          o.totalAmount,
                          o.currency,
                          o.checkoutType,
                          PAYMENT_METHOD_LABELS[o.paymentMethod],
                          o.paymentReference,
                          o.paymentStatus,
                          o.orderStatus,
                          o.shippingAddress,
                          o.createdAt ? o.createdAt.toISOString() : ''
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New order</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', 'All'],
                    ['new', 'New'],
                    ['processing', 'Processing'],
                    ['delivered', 'Delivered'],
                    ['paid', 'Paid'],
                    ['pending', 'Pending'],
                    ['cod', 'COD'],
                    ['direct', 'Direct'],
                    ['cancelled', 'Cancelled']
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilter(k)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                      filter === k
                        ? 'bg-white text-[#0a0a0f]'
                        : 'bg-white/[0.04] text-[#9a9aa6] hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="p-5 space-y-2.5">
                {[0, 1, 2].map(i => (
                  <div key={i} className="h-12 rounded-lg bg-white/[0.04] animate-pulse" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-14 px-6 text-center space-y-1.5">
                <p className="text-sm font-semibold text-white">
                  {orders.length === 0 ? 'No orders yet' : 'No matching orders'}
                </p>
                <p className="text-xs text-[#8a8a96]">
                  {orders.length === 0
                    ? 'Orders placed from your Offers checkout or added manually appear here.'
                    : 'Clear your search or try another filter.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="border-b border-white/[0.07] text-[11px] font-medium uppercase tracking-wider text-[#8a8a96]">
                      <th className="py-3 px-4">Order</th>
                      <th className="py-3 px-3">Customer</th>
                      <th className="py-3 px-3">Method</th>
                      <th className="py-3 px-3 text-right">Total</th>
                      <th className="py-3 px-3">Payment</th>
                      <th className="py-3 px-3">Fulfillment</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-xs">
                    {filtered.map(o => {
                      const busy = busyId === o.id;
                      return (
                        <tr key={o.id} className="hover:bg-white/[0.025] transition-colors">
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-semibold text-white tabular-nums">{o.orderRef}</div>
                            <div className="text-[11px] text-[#8a8a96] truncate max-w-[160px]">
                              {o.itemTitle} ×{o.quantity}
                            </div>
                          </td>
                          <td className="py-3 px-3 max-w-[200px]">
                            <div className="font-medium text-white truncate">{o.customerName}</div>
                            <div className="text-[11px] text-[#8a8a96] truncate">
                              {o.customerEmail}
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="text-[#e4e4ec] font-medium">
                              {PAYMENT_METHOD_LABELS[o.paymentMethod]}
                            </div>
                            <div className="text-[11px] text-[#7d7d8b] uppercase">
                              {o.checkoutType}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-semibold text-white tabular-nums whitespace-nowrap">
                            {formatMoney(o.totalAmount, o.currency)}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <select
                              aria-label={`Payment status for ${o.orderRef}`}
                              disabled={busy}
                              value={o.paymentStatus}
                              onChange={e =>
                                void handlePatchOrder(o, {
                                  paymentStatus: e.target.value as PaymentStatus
                                })
                              }
                              className={`bg-[#060609] border border-white/[0.1] rounded-md px-2 py-1 text-xs font-medium focus:border-[#ff1717] focus:outline-none cursor-pointer disabled:opacity-50 ${paymentTone(
                                o.paymentStatus
                              )}`}
                            >
                              {Object.entries(PAYMENT_STATUS_LABELS).map(([k, lbl]) => (
                                <option key={k} value={k}>
                                  {lbl}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <select
                              aria-label={`Order status for ${o.orderRef}`}
                              disabled={busy}
                              value={o.orderStatus}
                              onChange={e =>
                                void handlePatchOrder(o, {
                                  orderStatus: e.target.value as OrderStatus
                                })
                              }
                              className="bg-[#060609] border border-white/[0.1] rounded-md px-2 py-1 text-xs text-white focus:border-[#ff1717] focus:outline-none cursor-pointer disabled:opacity-50"
                            >
                              {Object.entries(ORDER_STATUS_LABELS).map(([k, lbl]) => (
                                <option key={k} value={k}>
                                  {lbl}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openDetail(o)}
                                aria-label={`Inspect ${o.orderRef}`}
                                className="p-1.5 rounded-lg text-[#a1a1ad] hover:text-white hover:bg-white/[0.08] cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(o)}
                                aria-label={`Delete ${o.orderRef}`}
                                className="p-1.5 rounded-lg text-[#a1a1ad] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        /* ==================== PAYMENT RAILS CONFIG ==================== */
        <form onSubmit={e => void handleSavePaymentSettings(e)} className="space-y-5">
          <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Storefront currency</label>
              <select
                value={settings.currency}
                onChange={e =>
                  setSettings(prev => ({ ...prev, currency: e.target.value as OrderCurrency }))
                }
                className={inputCls}
              >
                {CURRENCY_OPTIONS.map(c => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Cash on Delivery fee ({settings.currency})</label>
              <input
                type="number"
                min={0}
                max={100000}
                value={settings.codFee}
                onChange={e =>
                  setSettings(prev => ({
                    ...prev,
                    codFee: Math.max(0, Number(e.target.value) || 0)
                  }))
                }
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PAYMENT_METHOD_META.map(meta => {
              const cfg = settings.methods[meta.key];
              return (
                <div
                  key={meta.key}
                  className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-white">{meta.label}</div>
                      <div className="text-[11px] text-[#8a8a96]">{meta.shortNote}</div>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs text-[#d4d4df] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cfg.enabled}
                        onChange={e => updateMethodField(meta.key, 'enabled', e.target.checked)}
                        className="accent-[#ff1717]"
                      />
                      <span>{cfg.enabled ? 'On' : 'Off'}</span>
                    </label>
                  </div>

                  {meta.group === 'instant' && (
                    <div>
                      <label className={labelCls}>Public checkout / payment link URL</label>
                      <input
                        value={cfg.checkoutUrl}
                        onChange={e => updateMethodField(meta.key, 'checkoutUrl', e.target.value)}
                        placeholder={`https://... (${meta.label} payment link)`}
                        className={inputCls}
                      />
                    </div>
                  )}

                  <div>
                    <label className={labelCls}>Customer instructions</label>
                    <input
                      maxLength={260}
                      value={cfg.instructions}
                      onChange={e => updateMethodField(meta.key, 'instructions', e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>
                      {meta.key === 'bank_transfer'
                        ? 'Bank name, account name & number / SWIFT'
                        : meta.key === 'mukuru' || meta.key === 'western_union'
                        ? 'Recipient name, country, city & phone'
                        : 'Extra details (shown on receipt)'}
                    </label>
                    <textarea
                      rows={2}
                      maxLength={260}
                      value={cfg.accountDetails}
                      onChange={e => updateMethodField(meta.key, 'accountDetails', e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-[#8a8a96] max-w-xl">
              Use public payment links and transfer instructions only. Never paste private API secret keys into client settings.
            </p>
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs sm:text-sm font-semibold text-white cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Saving…' : 'Save payment methods'}</span>
            </button>
          </div>
        </form>
      )}

      {/* ==================== ORDER DETAIL MODAL ==================== */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0e0e14] border border-white/[0.12] p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-white tabular-nums">
                  {selected.orderRef}
                </h3>
                <p className="text-xs text-[#8a8a96]">
                  {selected.itemTitle} ×{selected.quantity} ·{' '}
                  {formatMoney(selected.totalAmount, selected.currency)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close order details"
                className="p-1 text-[#8a8a96] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl bg-[#07070b] border border-white/[0.08] p-3.5 text-xs space-y-1.5">
              <div className="font-semibold text-white">{selected.customerName}</div>
              <div className="text-[#a1a1ad]">{selected.customerEmail}</div>
              {selected.customerPhone && (
                <div className="text-[#a1a1ad]">{selected.customerPhone}</div>
              )}
              {selected.shippingAddress && (
                <div className="text-[#d4d4df] pt-1 border-t border-white/[0.07]">
                  {selected.shippingAddress}
                </div>
              )}
              {selected.notes && (
                <div className="text-[#ffcc00] pt-1 border-t border-white/[0.07]">
                  Customer note: {selected.notes}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className={labelCls}>Payment / MTCN reference</label>
                <input
                  maxLength={120}
                  value={detailPaymentRef}
                  onChange={e => setDetailPaymentRef(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Internal fulfillment notes</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={detailAdminNotes}
                  onChange={e => setDetailAdminNotes(e.target.value)}
                  placeholder="Courier tracking, verification status…"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => void copyReceipt(selected)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-white cursor-pointer"
              >
                {copiedRef ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedRef ? 'Copied' : 'Copy receipt'}</span>
              </button>

              <button
                type="button"
                disabled={busyId === selected.id}
                onClick={() =>
                  void handlePatchOrder(selected, {
                    paymentReference: detailPaymentRef.trim().slice(0, 120),
                    adminNotes: detailAdminNotes.trim().slice(0, 500)
                  })
                }
                className="px-4 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                Save notes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CREATE MANUAL ORDER MODAL ==================== */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0e0e14] border border-white/[0.12] p-5 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-white">
                Create manual order
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close new order dialog"
                className="p-1 text-[#8a8a96] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={e => void handleCreateOrder(e)} className="space-y-3">
              <input
                required
                maxLength={100}
                value={cName}
                onChange={e => setCName(e.target.value)}
                placeholder="Customer full name *"
                className={inputCls}
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  type="email"
                  maxLength={160}
                  value={cEmail}
                  onChange={e => setCEmail(e.target.value)}
                  placeholder="Email *"
                  className={inputCls}
                />
                <input
                  maxLength={40}
                  value={cPhone}
                  onChange={e => setCPhone(e.target.value)}
                  placeholder="Phone"
                  className={inputCls}
                />
              </div>
              <input
                required
                maxLength={120}
                value={cItem}
                onChange={e => setCItem(e.target.value)}
                placeholder="Product / offer title *"
                className={inputCls}
              />
              <div className="grid grid-cols-3 gap-2.5">
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={cQty}
                  onChange={e => setCQty(e.target.value)}
                  placeholder="Qty"
                  className={inputCls}
                />
                <input
                  type="number"
                  min={0}
                  value={cUnitPrice}
                  onChange={e => setCUnitPrice(e.target.value)}
                  placeholder="Unit $"
                  className={inputCls}
                />
                <input
                  type="number"
                  min={0}
                  value={cDeliveryFee}
                  onChange={e => setCDeliveryFee(e.target.value)}
                  placeholder="Fee $"
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={cType}
                  onChange={e => setCType(e.target.value as CheckoutType)}
                  className={inputCls}
                >
                  <option value="direct">Direct Checkout</option>
                  <option value="cod">Cash on Delivery</option>
                </select>
                <select
                  disabled={cType === 'cod'}
                  value={cType === 'cod' ? 'cod' : cMethod}
                  onChange={e => setCMethod(e.target.value as PaymentMethodKey)}
                  className={inputCls}
                >
                  {PAYMENT_METHOD_META.filter(m => m.key !== 'cod').map(m => (
                    <option key={m.key} value={m.key}>
                      {m.label}
                    </option>
                  ))}
                  {cType === 'cod' && <option value="cod">Cash on Delivery</option>}
                </select>
              </div>
              <input
                maxLength={120}
                value={cRef}
                onChange={e => setCRef(e.target.value)}
                placeholder="Transaction ref / MTCN (optional)"
                className={inputCls}
              />
              <input
                maxLength={300}
                value={cAddress}
                onChange={e => setCAddress(e.target.value)}
                placeholder="Delivery address (optional)"
                className={inputCls}
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={cPayStatus}
                  onChange={e => setCPayStatus(e.target.value as PaymentStatus)}
                  className={inputCls}
                >
                  {Object.entries(PAYMENT_STATUS_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
                <select
                  value={cOrderStatus}
                  onChange={e => setCOrderStatus(e.target.value as OrderStatus)}
                  className={inputCls}
                >
                  {Object.entries(ORDER_STATUS_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 text-xs text-[#b4b4c0] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={cCreating}
                  className="px-5 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {cCreating ? 'Creating…' : 'Create order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== DELETE CONFIRMATION ==================== */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0e0e14] border border-red-500/35 p-5 space-y-4">
            <h3 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-white">
              Delete {deleteTarget.orderRef}?
            </h3>
            <p className="text-sm text-[#a1a1ad]">
              This permanently removes the order record for {deleteTarget.customerName}.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs text-[#b4b4c0] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={() => void handleDeleteOrder(deleteTarget)}
                className="px-4 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
