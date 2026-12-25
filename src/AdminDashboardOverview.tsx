/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  Globe,
  Inbox,
  Layers,
  LayoutGrid,
  Link2,
  Mail,
  MessageSquare,
  RefreshCw,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  Truck,
  UserCheck
} from 'lucide-react';
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query
} from 'firebase/firestore';
import { db } from './firebase';
import type { SiteConfig } from './siteConfig';
import { BLOCK_CATALOG, BLOCK_CATEGORIES } from './blocks';
import { getBioTemplate, getOfferTypeLabel } from './bioTemplates';
import {
  DEFAULT_PAYMENT_SETTINGS,
  OrderCurrency,
  OrderRecord,
  PAYMENT_METHOD_META,
  PaymentSettings,
  formatMoney,
  mergePaymentSettings,
  normalizeOrderDoc
} from './orderTypes';

export type OverviewTargetSection =
  | 'tabs'
  | 'blocks'
  | 'bio'
  | 'masterkit'
  | 'website'
  | 'storefront'
  | 'orders'
  | 'inbox'
  | 'profile';

interface AdminDashboardOverviewProps {
  config: SiteConfig;
  hasLiveDoc: boolean;
  dirty: boolean;
  lastSyncedAt: Date | null;
  displayName: string;
  onNavigate: (section: OverviewTargetSection) => void;
}

type RangeKey = '7d' | '14d' | '30d';

interface RawSubmission {
  id: string;
  kind: 'lead' | 'newsletter' | 'booking';
  name?: string;
  email?: string;
  message?: string;
  date?: string;
  slot?: string;
  notes?: string;
  sourceBlockId?: string;
  createdAtDate: Date | null;
}

interface AnalyticsState {
  counts: {
    leads: number;
    newsletter: number;
    bookings: number;
    orders: number;
  };
  currency: OrderCurrency;
  orders: OrderRecord[];
  submissions: RawSubmission[];
  loadedAt: Date | null;
  error: string | null;
}

const RANGE_DAYS: Record<RangeKey, number> = {
  '7d': 7,
  '14d': 14,
  '30d': 30
};

const SERIES_COLORS = {
  leads: '#ff3b3b',
  newsletter: '#38bdf8',
  bookings: '#eab308',
  orders: '#10b981'
};

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shortDayLabel(d: Date): string {
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatRelative(d: Date | null): string {
  if (!d) return 'Just now';
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function parseTimestamp(value: unknown): Date | null {
  if (!value || typeof value !== 'object') return null;
  if ('toDate' in value && typeof (value as { toDate?: () => Date }).toDate === 'function') {
    const dt = (value as { toDate: () => Date }).toDate();
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  return null;
}

export default function AdminDashboardOverview({
  config,
  hasLiveDoc,
  dirty,
  lastSyncedAt,
  displayName,
  onNavigate
}: AdminDashboardOverviewProps) {
  const [range, setRange] = useState<RangeKey>('14d');
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<AnalyticsState>({
    counts: { leads: 0, newsletter: 0, bookings: 0, orders: 0 },
    currency: DEFAULT_PAYMENT_SETTINGS.currency,
    orders: [],
    submissions: [],
    loadedAt: null,
    error: null
  });

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setAnalytics(prev => ({ ...prev, error: null }));
    try {
      const leadsCol = collection(db, 'leadSubmissions');
      const newsletterCol = collection(db, 'newsletterSubscribers');
      const bookingsCol = collection(db, 'bookingRequests');
      const ordersCol = collection(db, 'orders');

      const [
        leadsCountSnap,
        newsletterCountSnap,
        bookingsCountSnap,
        ordersCountSnap,
        leadsDocsSnap,
        newsletterDocsSnap,
        bookingsDocsSnap,
        ordersDocsSnap,
        paymentSnap
      ] = await Promise.all([
        getCountFromServer(leadsCol),
        getCountFromServer(newsletterCol),
        getCountFromServer(bookingsCol),
        getCountFromServer(ordersCol),
        getDocs(query(leadsCol, orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(newsletterCol, orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(bookingsCol, orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(ordersCol, orderBy('createdAt', 'desc'), limit(200))),
        getDoc(doc(db, 'paymentSettings', 'live')).catch(() => null)
      ]);

      const merged: RawSubmission[] = [];

      leadsDocsSnap.docs.forEach(d => {
        const data = d.data();
        merged.push({
          id: `lead-${d.id}`,
          kind: 'lead',
          name: typeof data.name === 'string' ? data.name : undefined,
          email: typeof data.email === 'string' ? data.email : undefined,
          message: typeof data.message === 'string' ? data.message : undefined,
          sourceBlockId: typeof data.sourceBlockId === 'string' ? data.sourceBlockId : undefined,
          createdAtDate: parseTimestamp(data.createdAt)
        });
      });

      newsletterDocsSnap.docs.forEach(d => {
        const data = d.data();
        merged.push({
          id: `news-${d.id}`,
          kind: 'newsletter',
          email: typeof data.email === 'string' ? data.email : undefined,
          sourceBlockId: typeof data.sourceBlockId === 'string' ? data.sourceBlockId : undefined,
          createdAtDate: parseTimestamp(data.createdAt)
        });
      });

      bookingsDocsSnap.docs.forEach(d => {
        const data = d.data();
        merged.push({
          id: `book-${d.id}`,
          kind: 'booking',
          name: typeof data.name === 'string' ? data.name : undefined,
          email: typeof data.email === 'string' ? data.email : undefined,
          date: typeof data.date === 'string' ? data.date : undefined,
          slot: typeof data.slot === 'string' ? data.slot : undefined,
          notes: typeof data.notes === 'string' ? data.notes : undefined,
          sourceBlockId: typeof data.sourceBlockId === 'string' ? data.sourceBlockId : undefined,
          createdAtDate: parseTimestamp(data.createdAt)
        });
      });

      merged.sort((a, b) => {
        const ta = a.createdAtDate?.getTime() ?? 0;
        const tb = b.createdAtDate?.getTime() ?? 0;
        return tb - ta;
      });

      const orderList = ordersDocsSnap.docs.map(d =>
        normalizeOrderDoc(d.id, d.data() as Record<string, unknown>)
      );

      const resolvedCurrency: OrderCurrency =
        paymentSnap && paymentSnap.exists()
          ? mergePaymentSettings(paymentSnap.data() as Partial<PaymentSettings>).currency
          : DEFAULT_PAYMENT_SETTINGS.currency;

      setAnalytics({
        counts: {
          leads: leadsCountSnap.data().count,
          newsletter: newsletterCountSnap.data().count,
          bookings: bookingsCountSnap.data().count,
          orders: ordersCountSnap.data().count
        },
        currency: resolvedCurrency,
        orders: orderList,
        submissions: merged,
        loadedAt: new Date(),
        error: null
      });
    } catch {
      setAnalytics(prev => ({
        ...prev,
        error: 'Live orders and submission counts could not be loaded. Showing current site configuration metrics.'
      }));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  // ---------- Computed Real Analytics ----------
  const totalSubmissions =
    analytics.counts.leads + analytics.counts.newsletter + analytics.counts.bookings;

  const { timeSeriesData, rangeTotals } = useMemo(() => {
    const days = RANGE_DAYS[range];
    const today = startOfLocalDay(new Date());
    const buckets = new Map<
      string,
      { label: string; leads: number; newsletter: number; bookings: number; total: number }
    >();

    for (let i = days - 1; i >= 0; i--) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - i);
      const key = dayKey(dt);
      buckets.set(key, {
        label: shortDayLabel(dt),
        leads: 0,
        newsletter: 0,
        bookings: 0,
        total: 0
      });
    }

    let rLeads = 0;
    let rNews = 0;
    let rBook = 0;

    analytics.submissions.forEach(item => {
      if (!item.createdAtDate) return;
      const key = dayKey(startOfLocalDay(item.createdAtDate));
      const bucket = buckets.get(key);
      if (!bucket) return;
      if (item.kind === 'lead') {
        bucket.leads += 1;
        rLeads += 1;
      } else if (item.kind === 'newsletter') {
        bucket.newsletter += 1;
        rNews += 1;
      } else {
        bucket.bookings += 1;
        rBook += 1;
      }
      bucket.total += 1;
    });

    return {
      timeSeriesData: Array.from(buckets.values()),
      rangeTotals: {
        leads: rLeads,
        newsletter: rNews,
        bookings: rBook,
        total: rLeads + rNews + rBook
      }
    };
  }, [analytics.submissions, range]);

  const submissionMixData = useMemo(
    () => [
      { name: 'Leads', value: analytics.counts.leads, color: SERIES_COLORS.leads },
      { name: 'Newsletter', value: analytics.counts.newsletter, color: SERIES_COLORS.newsletter },
      { name: 'Bookings', value: analytics.counts.bookings, color: SERIES_COLORS.bookings }
    ],
    [analytics.counts]
  );

  const upcomingBookingsCount = useMemo(() => {
    const todayIso = dayKey(new Date());
    return analytics.submissions.filter(
      s => s.kind === 'booking' && s.date && s.date >= todayIso
    ).length;
  }, [analytics.submissions]);

  const recentSubmissions = useMemo(
    () => analytics.submissions.slice(0, 7),
    [analytics.submissions]
  );

  // ---------- Orders Analytics ----------
  const orderStats = useMemo(() => {
    let paidRevenue = 0;
    let totalValue = 0;
    let pendingCount = 0;
    let codCount = 0;
    let fulfilledCount = 0;

    const methodCounts = new Map<string, number>();
    PAYMENT_METHOD_META.forEach(m => methodCounts.set(m.key, 0));

    analytics.orders.forEach(o => {
      if (o.orderStatus !== 'cancelled') {
        totalValue += o.totalAmount;
      }
      if (o.paymentStatus === 'paid') {
        paidRevenue += o.totalAmount;
      }
      if (
        (o.paymentStatus === 'pending' || o.paymentStatus === 'awaiting_verification') &&
        o.orderStatus !== 'cancelled'
      ) {
        pendingCount += 1;
      }
      if (o.checkoutType === 'cod' || o.paymentMethod === 'cod') {
        codCount += 1;
      }
      if (o.orderStatus === 'delivered') {
        fulfilledCount += 1;
      }
      methodCounts.set(o.paymentMethod, (methodCounts.get(o.paymentMethod) ?? 0) + 1);
    });

    const days = RANGE_DAYS[range];
    const today = startOfLocalDay(new Date());
    const buckets = new Map<string, { label: string; orders: number; revenue: number }>();
    for (let i = days - 1; i >= 0; i--) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - i);
      buckets.set(dayKey(dt), { label: shortDayLabel(dt), orders: 0, revenue: 0 });
    }
    let rangeOrders = 0;
    analytics.orders.forEach(o => {
      if (!o.createdAt) return;
      const bucket = buckets.get(dayKey(startOfLocalDay(o.createdAt)));
      if (!bucket) return;
      bucket.orders += 1;
      if (o.orderStatus !== 'cancelled') bucket.revenue += o.totalAmount;
      rangeOrders += 1;
    });

    const methodBreakdown = PAYMENT_METHOD_META.map(m => ({
      key: m.key,
      label: m.label,
      count: methodCounts.get(m.key) ?? 0
    }))
      .filter(m => m.count > 0)
      .sort((a, b) => b.count - a.count);

    return {
      paidRevenue,
      totalValue,
      pendingCount,
      codCount,
      fulfilledCount,
      rangeOrders,
      dailySeries: Array.from(buckets.values()),
      methodBreakdown,
      recentOrders: analytics.orders.slice(0, 6)
    };
  }, [analytics.orders, range]);

  // ---------- Site Configuration Analytics ----------
  const activeTemplate = getBioTemplate(config.bio.templateId);
  const offerTypeLabel = getOfferTypeLabel(config.masterkit.offerType);
  const enabledTabsCount = (Object.values(config.tabs) as boolean[]).filter(Boolean).length;
  const visibleBlocks = config.blocks.filter(b => b.visible);
  const hiddenBlocksCount = config.blocks.length - visibleBlocks.length;

  const configuredSocialsCount = Object.values(config.bio.socials).filter(
    v => typeof v === 'string' && v.trim().length > 0
  ).length;

  const blockCategoryData = useMemo(() => {
    const categoryByType = new Map<string, string>();
    BLOCK_CATALOG.forEach(entry => categoryByType.set(entry.type, entry.category));

    const counts = new Map<string, number>();
    BLOCK_CATEGORIES.forEach(cat => counts.set(cat, 0));

    config.blocks.forEach(block => {
      const cat = categoryByType.get(block.type) ?? 'Utilities';
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    });

    const palette = ['#ff3b3b', '#eab308', '#38bdf8', '#10b981', '#a78bfa', '#94a3b8'];

    return BLOCK_CATEGORIES.map((category, idx) => ({
      name: category.replace(' & ', '/'),
      fullCategory: category,
      count: counts.get(category) ?? 0,
      color: palette[idx % palette.length]
    }));
  }, [config.blocks]);

  const blockPlacementCounts = useMemo(
    () => ({
      bio: config.blocks.filter(b => b.placement === 'bio').length,
      main: config.blocks.filter(b => b.placement === 'main').length,
      website: config.blocks.filter(b => b.placement === 'website').length
    }),
    [config.blocks]
  );

  const linkTargetsBreakdown = useMemo(() => {
    const counts = { url: 0, section: 0, tab: 0, modal: 0 };
    config.bio.links.forEach(link => {
      counts[link.targetType] += 1;
    });
    return counts;
  }, [config.bio.links]);

  const projectCategoryCounts = useMemo(() => {
    let saas = 0;
    let webApps = 0;
    config.website.projects.forEach(p => {
      if (p.category === 'SaaS & OS') saas += 1;
      else webApps += 1;
    });
    return { saas, webApps };
  }, [config.website.projects]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const kpiCards = [
    {
      label: 'Total submissions',
      value: totalSubmissions,
      sub: `${rangeTotals.total} in last ${range}`,
      icon: Inbox,
      accent: 'text-white',
      iconBg: 'bg-white/[0.06] border-white/[0.1]',
      onClick: () => onNavigate('inbox')
    },
    {
      label: 'Lead inquiries',
      value: analytics.counts.leads,
      sub: `${rangeTotals.leads} in last ${range}`,
      icon: MessageSquare,
      accent: 'text-[#ff5e5e]',
      iconBg: 'bg-[#ff1717]/12 border-[#ff1717]/30',
      onClick: () => onNavigate('inbox')
    },
    {
      label: 'Newsletter signups',
      value: analytics.counts.newsletter,
      sub: `${rangeTotals.newsletter} in last ${range}`,
      icon: Mail,
      accent: 'text-sky-300',
      iconBg: 'bg-sky-500/12 border-sky-400/30',
      onClick: () => onNavigate('inbox')
    },
    {
      label: 'Booking requests',
      value: analytics.counts.bookings,
      sub: upcomingBookingsCount > 0 ? `${upcomingBookingsCount} upcoming` : `${rangeTotals.bookings} in last ${range}`,
      icon: CalendarCheck,
      accent: 'text-[#eab308]',
      iconBg: 'bg-[#eab308]/12 border-[#eab308]/30',
      onClick: () => onNavigate('inbox')
    }
  ];

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-['Space_Grotesk'] text-2xl font-bold tracking-tight text-white">
            {greeting}, {displayName}
          </h2>
          <p className="text-xs sm:text-sm text-[#9a9aa6]">
            Live overview of audience submissions, conversion channels, and published site architecture.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Activity date range"
            className="inline-flex items-center rounded-lg bg-[#0e0e13] border border-white/[0.08] p-0.5"
          >
            {(['7d', '14d', '30d'] as RangeKey[]).map(key => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer tabular-nums ${
                  range === key
                    ? 'bg-white/[0.12] text-white'
                    : 'text-[#9a9aa6] hover:text-white'
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadAnalytics()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0e0e13] hover:bg-white/[0.06] border border-white/[0.1] text-xs font-medium text-[#d4d4dc] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {analytics.error && (
        <div
          role="alert"
          className="rounded-xl bg-[#1e1213] border border-amber-500/35 px-4 py-3 flex items-center gap-2.5 text-xs text-amber-200"
        >
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{analytics.error}</span>
        </div>
      )}

      {/* Row 0: Orders & Revenue Analytics */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-['Space_Grotesk'] text-sm font-semibold text-white">
              Orders &amp; sales overview
            </h3>
            <p className="text-xs text-[#8a8a96]">
              Direct checkout and Cash on Delivery performance across all payment methods.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Open Orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {[
            {
              label: 'Total orders',
              value: loading ? '—' : analytics.counts.orders.toLocaleString(),
              sub: `${orderStats.rangeOrders} in last ${range}`,
              icon: ShoppingBag,
              accent: 'text-emerald-300',
              iconBg: 'bg-emerald-500/12 border-emerald-500/30'
            },
            {
              label: 'Paid revenue',
              value: loading ? '—' : formatMoney(orderStats.paidRevenue, analytics.currency),
              sub: `${formatMoney(orderStats.totalValue, analytics.currency)} gross order value`,
              icon: CheckCircle2,
              accent: 'text-white',
              iconBg: 'bg-white/[0.06] border-white/[0.12]'
            },
            {
              label: 'Pending / awaiting',
              value: loading ? '—' : orderStats.pendingCount.toLocaleString(),
              sub: 'Needs verification or confirmation',
              icon: AlertCircle,
              accent: 'text-[#ffcc00]',
              iconBg: 'bg-[#ffcc00]/12 border-[#ffcc00]/30'
            },
            {
              label: 'COD orders',
              value: loading ? '—' : orderStats.codCount.toLocaleString(),
              sub: `${orderStats.fulfilledCount} delivered overall`,
              icon: Truck,
              accent: 'text-[#ff5e5e]',
              iconBg: 'bg-[#ff1717]/12 border-[#ff1717]/30'
            }
          ].map(card => {
            const Icon = card.icon;
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => onNavigate('orders')}
                className="group text-left rounded-xl bg-[#0e0e13] hover:bg-[#13131a] border border-white/[0.08] hover:border-white/[0.16] p-4 sm:p-5 transition-colors cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[#9a9aa6]">{card.label}</span>
                  <span
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${card.iconBg}`}
                  >
                    <Icon className={`w-4 h-4 ${card.accent}`} />
                  </span>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <div className="font-['Space_Grotesk'] text-2xl sm:text-3xl font-bold tracking-tight text-white tabular-nums leading-none truncate">
                    {card.value}
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#6f6f7c] group-hover:text-white transition-colors shrink-0 mb-0.5" />
                </div>
                <div className="text-[11px] text-[#8a8a96] tabular-nums truncate">{card.sub}</div>
              </button>
            );
          })}
        </div>

        {/* Orders Trend + Payment Breakdown + Recent Orders */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-xl bg-[#0e0e13] border border-white/[0.08] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-['Space_Grotesk'] text-base font-semibold text-white">
                  Order volume ({range})
                </h3>
                <p className="text-xs text-[#8a8a96] mt-0.5">
                  Daily orders received across Direct Checkout and COD.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#b4b4c0] hover:text-white cursor-pointer whitespace-nowrap"
              >
                <span>Manage</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="relative h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={orderStats.dailySeries} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#8a8a96', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={22}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#8a8a96', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                    contentStyle={{
                      backgroundColor: '#121218',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 10,
                      fontSize: 12,
                      color: '#ffffff'
                    }}
                  />
                  <Bar
                    dataKey="orders"
                    name="Orders"
                    fill={SERIES_COLORS.orders}
                    radius={[5, 5, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>

              {!loading && orderStats.rangeOrders === 0 && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="rounded-lg bg-[#09090d]/90 border border-white/[0.08] px-4 py-2.5 text-center">
                    <p className="text-xs font-medium text-white">No orders in the last {RANGE_DAYS[range]} days</p>
                    <p className="text-[11px] text-[#8a8a96] mt-0.5">
                      Orders from your Storefront or Offers checkout will appear here automatically.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {orderStats.recentOrders.length > 0 && (
              <div className="pt-3 border-t border-white/[0.06] overflow-x-auto -mx-5 px-5">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="text-[#8a8a96]">
                      <th className="py-1.5 pr-3 font-medium">Order</th>
                      <th className="py-1.5 px-3 font-medium">Customer</th>
                      <th className="py-1.5 px-3 font-medium">Item</th>
                      <th className="py-1.5 px-3 font-medium text-right">Total</th>
                      <th className="py-1.5 pl-3 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {orderStats.recentOrders.map(ord => (
                      <tr
                        key={ord.id}
                        onClick={() => onNavigate('orders')}
                        className="hover:bg-white/[0.025] transition-colors cursor-pointer"
                      >
                        <td className="py-2 pr-3 font-mono text-[11px] text-white whitespace-nowrap">
                          {ord.orderRef}
                        </td>
                        <td className="py-2 px-3 text-[#d4d4de] truncate max-w-[130px]">
                          {ord.customerName}
                        </td>
                        <td className="py-2 px-3 text-[#9a9aa6] truncate max-w-[150px]">
                          {ord.itemTitle}
                        </td>
                        <td className="py-2 px-3 text-right text-white font-medium tabular-nums whitespace-nowrap">
                          {formatMoney(ord.totalAmount, ord.currency)}
                        </td>
                        <td className="py-2 pl-3 text-right capitalize text-[#b4b4c0] whitespace-nowrap">
                          {ord.orderStatus}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-xl bg-[#0e0e13] border border-white/[0.08] p-5 flex flex-col justify-between gap-4">
            <div>
              <h3 className="font-['Space_Grotesk'] text-base font-semibold text-white">
                Payment rails mix
              </h3>
              <p className="text-xs text-[#8a8a96] mt-0.5">
                Orders grouped by checkout method.
              </p>
            </div>

            {orderStats.methodBreakdown.length === 0 ? (
              <div className="flex-1 flex items-center justify-center rounded-lg bg-[#09090d] border border-white/[0.06] py-8 px-4 text-center">
                <p className="text-xs text-[#8a8a96]">
                  No orders recorded yet. Supports Paystack, Flutterwave, Stripe, PayPal, Bank Transfer, Mukuru, Western Union &amp; COD.
                </p>
              </div>
            ) : (
              <div className="space-y-3 flex-1">
                {orderStats.methodBreakdown.map(row => {
                  const pct =
                    analytics.orders.length > 0
                      ? Math.round((row.count / analytics.orders.length) * 100)
                      : 0;
                  return (
                    <div key={row.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#d4d4de] font-medium">{row.label}</span>
                        <span className="tabular-nums text-white font-semibold">
                          {row.count} <span className="text-[#8a8a96] font-normal">({pct}%)</span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-400"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <Store className="w-3.5 h-3.5" />
              <span>Manage Storefront</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 1: Submissions KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {kpiCards.map(card => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="group text-left rounded-xl bg-[#0e0e13] hover:bg-[#13131a] border border-white/[0.08] hover:border-white/[0.16] p-4 sm:p-5 transition-colors cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#9a9aa6]">{card.label}</span>
                <span
                  className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${card.iconBg}`}
                >
                  <Icon className={`w-4 h-4 ${card.accent}`} />
                </span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div className="font-['Space_Grotesk'] text-3xl font-bold tracking-tight text-white tabular-nums leading-none">
                  {loading ? '—' : card.value.toLocaleString()}
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#6f6f7c] group-hover:text-white transition-colors shrink-0 mb-0.5" />
              </div>
              <div className="text-[11px] text-[#8a8a96] tabular-nums">{card.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Row 2: Submission Activity Area Chart + Channel Mix Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Submission Activity Time Series */}
        <div className="lg:col-span-2 rounded-xl bg-[#0e0e13] border border-white/[0.08] p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-['Space_Grotesk'] text-base font-semibold text-white">
                Submission activity
              </h3>
              <p className="text-xs text-[#8a8a96] mt-0.5">
                Daily leads, newsletter signups, and booking requests across the last {RANGE_DAYS[range]} days.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#b4b4c0]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#ff3b3b]" />
                Leads
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#38bdf8]" />
                Newsletter
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#eab308]" />
                Bookings
              </span>
            </div>
          </div>

          <div className="relative h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeriesData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="ovLeads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={SERIES_COLORS.leads} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={SERIES_COLORS.leads} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ovNews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={SERIES_COLORS.newsletter} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={SERIES_COLORS.newsletter} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ovBook" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={SERIES_COLORS.bookings} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={SERIES_COLORS.bookings} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#8a8a96', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={22}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#8a8a96', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121218',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#ffffff'
                  }}
                  itemStyle={{ color: '#e4e4ec' }}
                  labelStyle={{ color: '#9a9aa6', marginBottom: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="leads"
                  name="Leads"
                  stroke={SERIES_COLORS.leads}
                  strokeWidth={2}
                  fill="url(#ovLeads)"
                />
                <Area
                  type="monotone"
                  dataKey="newsletter"
                  name="Newsletter"
                  stroke={SERIES_COLORS.newsletter}
                  strokeWidth={2}
                  fill="url(#ovNews)"
                />
                <Area
                  type="monotone"
                  dataKey="bookings"
                  name="Bookings"
                  stroke={SERIES_COLORS.bookings}
                  strokeWidth={2}
                  fill="url(#ovBook)"
                />
              </AreaChart>
            </ResponsiveContainer>

            {!loading && rangeTotals.total === 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="rounded-lg bg-[#09090d]/90 border border-white/[0.08] px-4 py-2.5 text-center">
                  <p className="text-xs font-medium text-white">No submissions in the last {RANGE_DAYS[range]} days</p>
                  <p className="text-[11px] text-[#8a8a96] mt-0.5">
                    Add Lead Form, Newsletter, or Booking blocks to capture activity here.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Submission Mix Donut */}
        <div className="rounded-xl bg-[#0e0e13] border border-white/[0.08] p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-['Space_Grotesk'] text-base font-semibold text-white">
              Channel mix
            </h3>
            <p className="text-xs text-[#8a8a96] mt-0.5">
              All-time distribution across submission forms.
            </p>
          </div>

          <div className="relative h-44 w-full">
            {totalSubmissions > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={submissionMixData.filter(d => d.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={54}
                    outerRadius={76}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {submissionMixData
                      .filter(d => d.value > 0)
                      .map(entry => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#121218',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 10,
                      fontSize: 12,
                      color: '#ffffff'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center">
                <div className="w-32 h-32 rounded-full border-[14px] border-white/[0.06] flex flex-col items-center justify-center text-center">
                  <span className="font-['Space_Grotesk'] text-2xl font-bold text-white tabular-nums">
                    0
                  </span>
                  <span className="text-[10px] text-[#8a8a96]">Total</span>
                </div>
              </div>
            )}
            {totalSubmissions > 0 && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-['Space_Grotesk'] text-2xl font-bold text-white tabular-nums leading-none">
                  {totalSubmissions.toLocaleString()}
                </span>
                <span className="text-[10px] text-[#8a8a96] mt-1">Total</span>
              </div>
            )}
          </div>

          <div className="space-y-2 border-t border-white/[0.06] pt-3">
            {submissionMixData.map(item => {
              const pct = totalSubmissions > 0 ? Math.round((item.value / totalSubmissions) * 100) : 0;
              return (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 text-[#c8c8d4]">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
                    {item.name}
                  </span>
                  <span className="tabular-nums text-white font-medium">
                    {item.value.toLocaleString()}{' '}
                    <span className="text-[#8a8a96] font-normal">({pct}%)</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 3: Content Blocks Breakdown + Site Architecture Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Content Blocks Distribution */}
        <div className="rounded-xl bg-[#0e0e13] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-['Space_Grotesk'] text-base font-semibold text-white">
                Content blocks distribution
              </h3>
              <p className="text-xs text-[#8a8a96] mt-0.5 tabular-nums">
                {config.blocks.length} configured · {visibleBlocks.length} visible · {hiddenBlocksCount} hidden
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('blocks')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#b4b4c0] hover:text-white cursor-pointer whitespace-nowrap"
            >
              <span>Manage</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={blockCategoryData}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid stroke="rgba(255,255,255,0.05)" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: '#8a8a96', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={106}
                  tick={{ fill: '#c8c8d4', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: '#121218',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#ffffff'
                  }}
                />
                <Bar dataKey="count" name="Blocks" radius={[0, 6, 6, 0]} barSize={16}>
                  {blockCategoryData.map(entry => (
                    <Cell key={entry.fullCategory} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-3 border-t border-white/[0.06] text-xs text-[#9a9aa6] tabular-nums">
            <span>
              LynK: <strong className="text-white font-semibold">{blockPlacementCounts.bio}</strong>
            </span>
            <span>
              {config.masterkit.tabLabel || 'Offers'}:{' '}
              <strong className="text-white font-semibold">{blockPlacementCounts.main}</strong>
            </span>
            <span>
              Website: <strong className="text-white font-semibold">{blockPlacementCounts.website}</strong>
            </span>
            <span className="ml-auto">
              Custom HTML:{' '}
              <strong
                className={
                  config.permissions.allowCustomHtml
                    ? 'text-amber-300 font-semibold'
                    : 'text-emerald-300 font-semibold'
                }
              >
                {config.permissions.allowCustomHtml ? 'Allowed' : 'Restricted'}
              </strong>
            </span>
          </div>
        </div>

        {/* Live Site Configuration Health */}
        <div className="rounded-xl bg-[#0e0e13] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-['Space_Grotesk'] text-base font-semibold text-white">
                Site inventory &amp; status
              </h3>
              <p className="text-xs text-[#8a8a96] mt-0.5">
                Current live settings across LynK, Offers, and Website.
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                dirty ? 'text-[#eab308]' : hasLiveDoc ? 'text-emerald-300' : 'text-[#9a9aa6]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {dirty ? 'Draft pending' : hasLiveDoc ? 'Published live' : 'Using defaults'}
            </span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            <button
              type="button"
              onClick={() => onNavigate('bio')}
              className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-white">Active LynK template</div>
                <div className="text-[11px] text-[#8a8a96] truncate mt-0.5">
                  {activeTemplate.hub} · {activeTemplate.category}
                </div>
              </div>
              <span className="text-xs font-semibold text-[#dac5a7] whitespace-nowrap shrink-0">
                {activeTemplate.name}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('bio')}
              className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-white">LynK links &amp; socials</div>
                <div className="text-[11px] text-[#8a8a96] tabular-nums mt-0.5">
                  {linkTargetsBreakdown.url} external · {linkTargetsBreakdown.section} section ·{' '}
                  {linkTargetsBreakdown.tab} tab · {linkTargetsBreakdown.modal} modal
                </div>
              </div>
              <span className="text-xs font-semibold text-white tabular-nums whitespace-nowrap shrink-0">
                {config.bio.links.length} links · {configuredSocialsCount}/4 socials
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('masterkit')}
              className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-white">
                  {config.masterkit.tabLabel || 'Offers'} catalog
                </div>
                <div className="text-[11px] text-[#8a8a96] mt-0.5">
                  Type: {offerTypeLabel} · {config.masterkit.faqs.length} FAQs
                </div>
              </div>
              <span className="text-xs font-semibold text-white tabular-nums whitespace-nowrap shrink-0">
                {config.masterkit.offers.length} offers
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('website')}
              className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-white">Website portfolio &amp; proof</div>
                <div className="text-[11px] text-[#8a8a96] tabular-nums mt-0.5">
                  {projectCategoryCounts.saas} SaaS &amp; OS · {projectCategoryCounts.webApps} Web Apps ·{' '}
                  {config.website.testimonials.length} testimonials
                </div>
              </div>
              <span className="text-xs font-semibold text-white tabular-nums whitespace-nowrap shrink-0">
                {config.website.projects.length} projects · {config.website.services.length} services
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('tabs')}
              className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-white">Navigation tabs &amp; sync</div>
                <div className="text-[11px] text-[#8a8a96] tabular-nums mt-0.5">
                  {lastSyncedAt
                    ? `Last synced ${lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : analytics.loadedAt
                    ? `Checked ${analytics.loadedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : 'Not synced yet'}
                </div>
              </div>
              <span className="text-xs font-semibold text-emerald-300 tabular-nums whitespace-nowrap shrink-0">
                {enabledTabsCount}/3 enabled
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 4: Recent Submissions Activity Table + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent Submissions */}
        <div className="lg:col-span-2 rounded-xl bg-[#0e0e13] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-['Space_Grotesk'] text-base font-semibold text-white">
                Recent submissions
              </h3>
              <p className="text-xs text-[#8a8a96] mt-0.5">
                Latest leads, newsletter subscribers, and bookings from your forms.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inbox')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#b4b4c0] hover:text-white cursor-pointer whitespace-nowrap"
            >
              <span>Open Inbox</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="py-10 flex justify-center">
              <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-[#ff1717] animate-spin" />
            </div>
          ) : recentSubmissions.length === 0 ? (
            <div className="rounded-lg bg-[#09090d] border border-white/[0.06] py-10 px-4 text-center space-y-1.5">
              <p className="text-sm font-medium text-white">No submissions yet</p>
              <p className="text-xs text-[#8a8a96]">
                When visitors submit a lead form, newsletter signup, or booking widget, it will appear here in real time.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto -mx-5 px-5">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[#8a8a96]">
                    <th className="py-2 pr-3 font-medium">Type</th>
                    <th className="py-2 px-3 font-medium">Contact</th>
                    <th className="py-2 px-3 font-medium">Details</th>
                    <th className="py-2 pl-3 font-medium text-right whitespace-nowrap">Received</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {recentSubmissions.map(item => (
                    <tr
                      key={item.id}
                      onClick={() => onNavigate('inbox')}
                      className="hover:bg-white/[0.025] transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${
                            item.kind === 'lead'
                              ? 'text-[#ff6b6b]'
                              : item.kind === 'newsletter'
                              ? 'text-sky-300'
                              : 'text-[#eab308]'
                          }`}
                        >
                          {item.kind === 'lead' ? (
                            <MessageSquare className="w-3.5 h-3.5" />
                          ) : item.kind === 'newsletter' ? (
                            <Mail className="w-3.5 h-3.5" />
                          ) : (
                            <CalendarCheck className="w-3.5 h-3.5" />
                          )}
                          <span className="capitalize">{item.kind}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-white truncate max-w-[160px]">
                          {item.name || item.email || 'Subscriber'}
                        </div>
                        {item.name && item.email && (
                          <div className="text-[11px] text-[#8a8a96] truncate max-w-[160px]">
                            {item.email}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-[#b4b4c0] max-w-[220px] truncate">
                        {item.kind === 'booking'
                          ? `${item.date ?? ''} ${item.slot ? `· ${item.slot}` : ''}`.trim() || 'Booking request'
                          : item.kind === 'newsletter'
                          ? 'Subscribed to updates'
                          : item.message || 'Inquiry'}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-[#8a8a96] whitespace-nowrap tabular-nums">
                        {formatRelative(item.createdAtDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="rounded-xl bg-[#0e0e13] border border-white/[0.08] p-5 space-y-3">
          <div>
            <h3 className="font-['Space_Grotesk'] text-base font-semibold text-white">
              Quick actions
            </h3>
            <p className="text-xs text-[#8a8a96] mt-0.5">
              Jump directly to any workspace editor.
            </p>
          </div>

          <div className="space-y-2 pt-1">
            {(
              [
                {
                  key: 'orders',
                  label: 'Orders & payments',
                  desc: `${analytics.counts.orders} orders · ${orderStats.pendingCount} pending`,
                  Icon: ShoppingBag
                },
                {
                  key: 'storefront',
                  label: 'Storefront products',
                  desc: `Tab mode: ${config.website.mode === 'storefront' ? 'Storefront' : 'Website'}`,
                  Icon: Store
                },
                {
                  key: 'bio',
                  label: 'LynK & Hub templates',
                  desc: `${config.bio.links.length} links · ${activeTemplate.hub}`,
                  Icon: Link2
                },
                {
                  key: 'masterkit',
                  label: `Manage ${config.masterkit.tabLabel || 'Offers'}`,
                  desc: `${config.masterkit.offers.length} offers · ${offerTypeLabel}`,
                  Icon: Shield
                },
                {
                  key: 'blocks',
                  label: 'Content blocks builder',
                  desc: `${config.blocks.length} active of 25 block types`,
                  Icon: LayoutGrid
                },
                {
                  key: 'website',
                  label: 'Website portfolio',
                  desc: `${config.website.projects.length} projects · ${config.website.services.length} services`,
                  Icon: Globe
                },
                {
                  key: 'tabs',
                  label: 'Tabs & footer controls',
                  desc: `${enabledTabsCount} of 3 top tabs enabled`,
                  Icon: SlidersHorizontal
                },
                {
                  key: 'profile',
                  label: 'Profile & workspace settings',
                  desc: 'Avatar, password reset & PWA',
                  Icon: UserCheck
                }
              ] as const
            ).map(({ key, label, desc, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => onNavigate(key)}
                className="w-full group rounded-lg bg-[#09090d] hover:bg-[#16161f] border border-white/[0.07] hover:border-white/[0.16] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[#b4b4c0] group-hover:text-white transition-colors" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{label}</div>
                    <div className="text-[11px] text-[#8a8a96] truncate">{desc}</div>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[#6f6f7c] group-hover:text-white shrink-0 transition-colors" />
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-white/[0.06] flex items-center gap-2 text-[11px] text-[#8a8a96]">
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Changes stay in draft until you click Publish live.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
