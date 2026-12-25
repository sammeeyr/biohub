/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type OrderCurrency = 'USD' | 'NGN' | 'ZAR' | 'GHS' | 'KES' | 'GBP' | 'EUR';
export type CheckoutType = 'direct' | 'cod';
export type PaymentMethodKey =
  | 'paystack'
  | 'flutterwave'
  | 'stripe'
  | 'paypal'
  | 'bank_transfer'
  | 'mukuru'
  | 'western_union'
  | 'cod';

export type PaymentStatus =
  | 'pending'
  | 'awaiting_verification'
  | 'paid'
  | 'failed'
  | 'refunded';

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface PaymentMethodConfig {
  enabled: boolean;
  label: string;
  checkoutUrl: string;
  instructions: string;
  accountDetails: string;
}

export interface PaymentSettings {
  currency: OrderCurrency;
  codFee: number;
  methods: Record<PaymentMethodKey, PaymentMethodConfig>;
}

export interface OrderRecord {
  id: string;
  orderRef: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  itemTitle: string;
  quantity: number;
  unitPrice: number;
  deliveryFee: number;
  totalAmount: number;
  currency: OrderCurrency;
  checkoutType: CheckoutType;
  paymentMethod: PaymentMethodKey;
  paymentReference: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  notes: string;
  adminNotes: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export const CURRENCY_OPTIONS: OrderCurrency[] = ['USD', 'NGN', 'ZAR', 'GHS', 'KES', 'GBP', 'EUR'];

export const CURRENCY_SYMBOLS: Record<OrderCurrency, string> = {
  USD: '$',
  NGN: '₦',
  ZAR: 'R',
  GHS: '₵',
  KES: 'KSh ',
  GBP: '£',
  EUR: '€'
};

export const PAYMENT_METHOD_META: Array<{
  key: PaymentMethodKey;
  label: string;
  group: 'instant' | 'transfer' | 'cod';
  shortNote: string;
  referenceHint: string;
}> = [
  {
    key: 'paystack',
    label: 'Paystack',
    group: 'instant',
    shortNote: 'Card, bank, USSD & mobile money',
    referenceHint: 'Paystack transaction reference (optional)'
  },
  {
    key: 'flutterwave',
    label: 'Flutterwave',
    group: 'instant',
    shortNote: 'Cards, M-Pesa, bank & mobile wallets',
    referenceHint: 'Flutterwave tx_ref (optional)'
  },
  {
    key: 'stripe',
    label: 'Stripe',
    group: 'instant',
    shortNote: 'Global Visa, Mastercard & Apple Pay',
    referenceHint: 'Stripe receipt/session ID (optional)'
  },
  {
    key: 'paypal',
    label: 'PayPal',
    group: 'instant',
    shortNote: 'PayPal balance or linked cards',
    referenceHint: 'PayPal transaction ID (optional)'
  },
  {
    key: 'bank_transfer',
    label: 'Bank Transfer',
    group: 'transfer',
    shortNote: 'Direct EFT / wire / local transfer',
    referenceHint: 'Bank transfer reference / sender name'
  },
  {
    key: 'mukuru',
    label: 'Mukuru',
    group: 'transfer',
    shortNote: 'Regional mobile remittance',
    referenceHint: 'Mukuru transfer reference / PIN'
  },
  {
    key: 'western_union',
    label: 'Western Union',
    group: 'transfer',
    shortNote: 'Global cash & remittance pickup',
    referenceHint: '10-digit MTCN number'
  },
  {
    key: 'cod',
    label: 'Cash on Delivery',
    group: 'cod',
    shortNote: 'Pay cash or card when delivered',
    referenceHint: 'Delivery instructions (optional)'
  }
];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodKey, string> = {
  paystack: 'Paystack',
  flutterwave: 'Flutterwave',
  stripe: 'Stripe',
  paypal: 'PayPal',
  bank_transfer: 'Bank Transfer',
  mukuru: 'Mukuru',
  western_union: 'Western Union',
  cod: 'Cash on Delivery'
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'New',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled'
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Pending',
  awaiting_verification: 'Awaiting review',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded'
};

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  currency: 'USD',
  codFee: 0,
  methods: {
    paystack: {
      enabled: true,
      label: 'Paystack',
      checkoutUrl: '',
      instructions: 'Pay securely with card, bank transfer, or USSD via Paystack.',
      accountDetails: ''
    },
    flutterwave: {
      enabled: true,
      label: 'Flutterwave',
      checkoutUrl: '',
      instructions: 'Complete payment with card, bank, or mobile money via Flutterwave.',
      accountDetails: ''
    },
    stripe: {
      enabled: true,
      label: 'Stripe',
      checkoutUrl: '',
      instructions: 'Complete instant card checkout through our Stripe payment link.',
      accountDetails: ''
    },
    paypal: {
      enabled: true,
      label: 'PayPal',
      checkoutUrl: '',
      instructions: 'Send payment using your PayPal account or debit/credit card.',
      accountDetails: ''
    },
    bank_transfer: {
      enabled: true,
      label: 'Bank Transfer',
      checkoutUrl: '',
      instructions: 'Transfer the exact total and include your order reference in the narration.',
      accountDetails: 'Bank details will be confirmed after order placement.'
    },
    mukuru: {
      enabled: true,
      label: 'Mukuru',
      checkoutUrl: '',
      instructions: 'Send via Mukuru and enter your transfer reference below so we can verify quickly.',
      accountDetails: 'Recipient details confirmed upon checkout.'
    },
    western_union: {
      enabled: true,
      label: 'Western Union',
      checkoutUrl: '',
      instructions: 'Send via Western Union and share your 10-digit MTCN after payment.',
      accountDetails: 'Recipient name & city confirmed upon checkout.'
    },
    cod: {
      enabled: true,
      label: 'Cash on Delivery',
      checkoutUrl: '',
      instructions: 'Pay in cash or instant transfer upon delivery to your address.',
      accountDetails: 'Available in eligible delivery areas.'
    }
  }
};

export function mergePaymentSettings(raw: Partial<PaymentSettings> | null | undefined): PaymentSettings {
  if (!raw) return DEFAULT_PAYMENT_SETTINGS;
  const currency = CURRENCY_OPTIONS.includes(raw.currency as OrderCurrency)
    ? (raw.currency as OrderCurrency)
    : 'USD';
  const codFee =
    typeof raw.codFee === 'number' && Number.isFinite(raw.codFee) && raw.codFee >= 0
      ? raw.codFee
      : 0;

  const methods = { ...DEFAULT_PAYMENT_SETTINGS.methods };
  if (raw.methods && typeof raw.methods === 'object') {
    for (const meta of PAYMENT_METHOD_META) {
      const incoming = raw.methods[meta.key];
      if (incoming && typeof incoming === 'object') {
        methods[meta.key] = {
          enabled: typeof incoming.enabled === 'boolean' ? incoming.enabled : methods[meta.key].enabled,
          label: typeof incoming.label === 'string' && incoming.label.trim() ? incoming.label.trim().slice(0, 40) : meta.label,
          checkoutUrl: typeof incoming.checkoutUrl === 'string' ? incoming.checkoutUrl.trim().slice(0, 400) : '',
          instructions: typeof incoming.instructions === 'string' ? incoming.instructions.trim().slice(0, 260) : methods[meta.key].instructions,
          accountDetails: typeof incoming.accountDetails === 'string' ? incoming.accountDetails.trim().slice(0, 260) : methods[meta.key].accountDetails
        };
      }
    }
  }

  return { currency, codFee, methods };
}

export function formatMoney(amount: number, currency: OrderCurrency): string {
  const sym = CURRENCY_SYMBOLS[currency] || '$';
  const clean = Number.isFinite(amount) ? amount : 0;
  return `${sym}${clean.toLocaleString(undefined, {
    minimumFractionDigits: clean % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  })}`;
}

export function parsePriceNumber(priceLabel: string): number {
  const stripped = String(priceLabel || '').replace(/,/g, '');
  const match = stripped.match(/(\d+(?:\.\d{1,2})?)/);
  if (!match) return 0;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function generateOrderRef(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `LYNK-${suffix}`;
}

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeOrderDoc(
  docId: string,
  data: Record<string, unknown> | undefined
): OrderRecord {
  const d = data || {};
  const toDate = (v: unknown): Date | null => {
    if (!v || typeof v !== 'object') return null;
    if ('toDate' in v && typeof (v as { toDate?: () => Date }).toDate === 'function') {
      const dt = (v as { toDate: () => Date }).toDate();
      return Number.isNaN(dt.getTime()) ? null : dt;
    }
    return null;
  };
  const rawCurrency = String(d.currency || 'USD');
  const rawCheckout = String(d.checkoutType || 'direct');
  const rawMethod = String(d.paymentMethod || 'paystack');
  const rawPayStatus = String(d.paymentStatus || 'pending');
  const rawOrderStatus = String(d.orderStatus || 'new');
  const validMethods: PaymentMethodKey[] = [
    'paystack',
    'flutterwave',
    'stripe',
    'paypal',
    'bank_transfer',
    'mukuru',
    'western_union',
    'cod'
  ];
  const validPayStatuses: PaymentStatus[] = [
    'pending',
    'awaiting_verification',
    'paid',
    'failed',
    'refunded'
  ];
  const validOrderStatuses: OrderStatus[] = [
    'new',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled'
  ];

  return {
    id: docId,
    orderRef: typeof d.orderRef === 'string' && d.orderRef.trim() ? d.orderRef : docId.slice(0, 10),
    customerName: typeof d.customerName === 'string' ? d.customerName : 'Customer',
    customerEmail: typeof d.customerEmail === 'string' ? d.customerEmail : '',
    customerPhone: typeof d.customerPhone === 'string' ? d.customerPhone : '',
    shippingAddress: typeof d.shippingAddress === 'string' ? d.shippingAddress : '',
    itemTitle: typeof d.itemTitle === 'string' ? d.itemTitle : 'Order item',
    quantity: typeof d.quantity === 'number' && Number.isFinite(d.quantity) ? d.quantity : 1,
    unitPrice: typeof d.unitPrice === 'number' && Number.isFinite(d.unitPrice) ? d.unitPrice : 0,
    deliveryFee: typeof d.deliveryFee === 'number' && Number.isFinite(d.deliveryFee) ? d.deliveryFee : 0,
    totalAmount: typeof d.totalAmount === 'number' && Number.isFinite(d.totalAmount) ? d.totalAmount : 0,
    currency: CURRENCY_OPTIONS.includes(rawCurrency as OrderCurrency)
      ? (rawCurrency as OrderCurrency)
      : 'USD',
    checkoutType: rawCheckout === 'cod' ? 'cod' : 'direct',
    paymentMethod: validMethods.includes(rawMethod as PaymentMethodKey)
      ? (rawMethod as PaymentMethodKey)
      : 'paystack',
    paymentReference: typeof d.paymentReference === 'string' ? d.paymentReference : '',
    paymentStatus: validPayStatuses.includes(rawPayStatus as PaymentStatus)
      ? (rawPayStatus as PaymentStatus)
      : 'pending',
    orderStatus: validOrderStatuses.includes(rawOrderStatus as OrderStatus)
      ? (rawOrderStatus as OrderStatus)
      : 'new',
    notes: typeof d.notes === 'string' ? d.notes : '',
    adminNotes: typeof d.adminNotes === 'string' ? d.adminNotes : '',
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt)
  };
}

