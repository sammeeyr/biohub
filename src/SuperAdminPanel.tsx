/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  CreditCard,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
  X
} from 'lucide-react';
import { User, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query
} from 'firebase/firestore';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { BioHubIcon, BioHubWordmark } from './BioHubLogo';
import SuperAdminUsersView from './SuperAdminUsersView';
import AdminOrdersView from './AdminOrdersView';
import {
  SuperAdminAuditView,
  SuperAdminInboxView,
  SuperAdminPlansView,
  SuperAdminSettingsView
} from './SuperAdminModules';
import {
  AuditLogRecord,
  AuditTargetType,
  DEFAULT_SAAS_SETTINGS,
  SaasPlanRecord,
  SaasPlanTier,
  SaasSettingsRecord,
  SaasSubmissionItem,
  SaasUserRecord,
  SaasUserStatus,
  firestoreTimestampToDate
} from './superAdminTypes';

type SuperAdminSection = 'overview' | 'users' | 'orders' | 'plans' | 'inbox' | 'audit' | 'settings';

interface SuperAdminPanelProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onOpenSiteEditor: () => void;
  onClose: () => void;
}

const MAX_LIST = 150;

export default function SuperAdminPanel({
  user,
  authReady,
  isAdmin,
  onOpenAuth,
  onOpenSiteEditor,
  onClose
}: SuperAdminPanelProps) {
  const [section, setSection] = useState<SuperAdminSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [createUserOpen, setCreateUserOpen] = useState(false);

  const [users, setUsers] = useState<SaasUserRecord[]>([]);
  const [plans, setPlans] = useState<SaasPlanRecord[]>([]);
  const [submissions, setSubmissions] = useState<SaasSubmissionItem[]>([]);
  const [orderSummary, setOrderSummary] = useState({ total: 0, pending: 0, paidRevenue: 0 });
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [settings, setSettings] = useState<SaasSettingsRecord>(DEFAULT_SAAS_SETTINGS);

  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; msg: string } | null>(null);

  const notify = useCallback((type: 'ok' | 'error', msg: string) => {
    setNotice({ type, msg });
    window.setTimeout(() => {
      setNotice(curr => (curr?.msg === msg ? null : curr));
    }, 3500);
  }, []);

  const loadAuditLogs = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const q = query(
        collection(db, 'adminAuditLogs'),
        orderBy('createdAt', 'desc'),
        limit(100)
      );
      const snap = await getDocs(q);
      setAuditLogs(
        snap.docs.map(d => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            actorUid: typeof data.actorUid === 'string' ? data.actorUid : '',
            actorEmail: typeof data.actorEmail === 'string' ? data.actorEmail : '',
            action: typeof data.action === 'string' ? data.action : '',
            targetType: (['user', 'plan', 'settings', 'submission'].includes(
              String(data.targetType)
            )
              ? String(data.targetType)
              : 'user') as AuditTargetType,
            targetId: typeof data.targetId === 'string' ? data.targetId : '',
            summary: typeof data.summary === 'string' ? data.summary : '',
            createdAt: firestoreTimestampToDate(data.createdAt)
          };
        })
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'adminAuditLogs');
      } catch {
        // Logged
      }
    }
  }, [isAdmin]);

  const loadAll = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [usersSnap, plansSnap, leadsSnap, bookingsSnap, newsSnap, settingsSnap, ordersSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(MAX_LIST))),
          getDocs(query(collection(db, 'saasPlans'), limit(20))),
          getDocs(
            query(collection(db, 'leadSubmissions'), orderBy('createdAt', 'desc'), limit(80))
          ),
          getDocs(
            query(collection(db, 'bookingRequests'), orderBy('createdAt', 'desc'), limit(80))
          ),
          getDocs(
            query(
              collection(db, 'newsletterSubscribers'),
              orderBy('createdAt', 'desc'),
              limit(80)
            )
          ),
          getDoc(doc(db, 'saasSettings', 'platform')),
          getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(200)))
        ]);

      let ordPending = 0;
      let ordPaidRevenue = 0;
      ordersSnap.docs.forEach(d => {
        const data = d.data() as Record<string, unknown>;
        const payStatus = String(data.paymentStatus || 'pending');
        const ordStatus = String(data.orderStatus || 'new');
        const amt = typeof data.totalAmount === 'number' && Number.isFinite(data.totalAmount) ? data.totalAmount : 0;
        if (payStatus === 'paid') ordPaidRevenue += amt;
        if ((payStatus === 'pending' || payStatus === 'awaiting_verification') && ordStatus !== 'cancelled') {
          ordPending += 1;
        }
      });
      setOrderSummary({
        total: ordersSnap.docs.length,
        pending: ordPending,
        paidRevenue: ordPaidRevenue
      });

      setUsers(
        usersSnap.docs.map(d => {
          const data = d.data() as Record<string, unknown>;
          const planRaw = String(data.plan || 'free');
          const statusRaw = String(data.status || 'active');
          const providerRaw = String(data.authProvider || 'password');
          return {
            uid: typeof data.uid === 'string' ? data.uid : d.id,
            displayName: typeof data.displayName === 'string' ? data.displayName : 'Member',
            email: typeof data.email === 'string' ? data.email : '',
            authProvider:
              providerRaw === 'google' || providerRaw === 'manual' ? providerRaw : 'password',
            plan: (['free', 'pro', 'agency'].includes(planRaw) ? planRaw : 'free') as SaasPlanTier,
            status: (['active', 'trial', 'suspended'].includes(statusRaw)
              ? statusRaw
              : 'active') as SaasUserStatus,
            handle: typeof data.handle === 'string' ? data.handle : '',
            mrr: typeof data.mrr === 'number' && Number.isFinite(data.mrr) ? data.mrr : 0,
            notes: typeof data.notes === 'string' ? data.notes : '',
            createdAt: firestoreTimestampToDate(data.createdAt),
            updatedAt: firestoreTimestampToDate(data.updatedAt)
          };
        })
      );

      setPlans(
        plansSnap.docs
          .map(d => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: typeof data.id === 'string' ? data.id : d.id,
              name: typeof data.name === 'string' ? data.name : d.id,
              slug: typeof data.slug === 'string' ? data.slug : d.id,
              description: typeof data.description === 'string' ? data.description : '',
              priceMonthly: typeof data.priceMonthly === 'number' ? data.priceMonthly : 0,
              priceYearly: typeof data.priceYearly === 'number' ? data.priceYearly : 0,
              maxLinks: typeof data.maxLinks === 'number' ? data.maxLinks : 12,
              customBranding: Boolean(data.customBranding),
              qrExports: data.qrExports !== false,
              active: data.active !== false,
              features: Array.isArray(data.features)
                ? data.features.filter((x): x is string => typeof x === 'string')
                : [],
              updatedAt: firestoreTimestampToDate(data.updatedAt),
              updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : ''
            };
          })
          .sort((a, b) => a.priceMonthly - b.priceMonthly)
      );

      const mergedInbox: SaasSubmissionItem[] = [
        ...leadsSnap.docs.map(d => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            kind: 'lead' as const,
            name: typeof data.name === 'string' ? data.name : '',
            email: typeof data.email === 'string' ? data.email : '',
            detail: typeof data.message === 'string' ? data.message : '',
            meta: '',
            sourceBlockId: typeof data.sourceBlockId === 'string' ? data.sourceBlockId : '',
            createdAt: firestoreTimestampToDate(data.createdAt)
          };
        }),
        ...bookingsSnap.docs.map(d => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            kind: 'booking' as const,
            name: typeof data.name === 'string' ? data.name : '',
            email: typeof data.email === 'string' ? data.email : '',
            detail: typeof data.notes === 'string' ? data.notes : '',
            meta: `${String(data.date || '')} · ${String(data.slot || '')}`,
            sourceBlockId: typeof data.sourceBlockId === 'string' ? data.sourceBlockId : '',
            createdAt: firestoreTimestampToDate(data.createdAt)
          };
        }),
        ...newsSnap.docs.map(d => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            kind: 'newsletter' as const,
            name: '',
            email: typeof data.email === 'string' ? data.email : '',
            detail: 'Newsletter subscription',
            meta: '',
            sourceBlockId: typeof data.sourceBlockId === 'string' ? data.sourceBlockId : '',
            createdAt: firestoreTimestampToDate(data.createdAt)
          };
        })
      ].sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));

      setSubmissions(mergedInbox);

      if (settingsSnap.exists()) {
        const s = settingsSnap.data() as Record<string, unknown>;
        const dp = String(s.defaultPlan || 'free');
        setSettings({
          allowSignups: s.allowSignups !== false,
          maintenanceMode: Boolean(s.maintenanceMode),
          defaultPlan: (['free', 'pro', 'agency'].includes(dp) ? dp : 'free') as SaasPlanTier,
          trialDays: typeof s.trialDays === 'number' ? s.trialDays : 14,
          supportEmail: typeof s.supportEmail === 'string' ? s.supportEmail : 'support@lynk.bio',
          announcement: typeof s.announcement === 'string' ? s.announcement : '',
          updatedAt: firestoreTimestampToDate(s.updatedAt),
          updatedBy: typeof s.updatedBy === 'string' ? s.updatedBy : ''
        });
      }

      await loadAuditLogs();
    } catch (err) {
      notify('error', 'Failed to load SaaS data. Confirm your verified Super Admin access.');
      try {
        handleFirestoreError(err, OperationType.LIST, 'superadmin-load');
      } catch {
        // Logged
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin, loadAuditLogs, notify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleDeleteAuditLog = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'adminAuditLogs', id));
      setAuditLogs(prev => prev.filter(l => l.id !== id));
      notify('ok', 'Removed audit log entry.');
    } catch (err) {
      notify('error', 'Could not delete audit log entry.');
      try {
        handleFirestoreError(err, OperationType.DELETE, `adminAuditLogs/${id}`);
      } catch {
        // Logged
      }
    }
  };

  // Real computed SaaS metrics
  const metrics = useMemo(() => {
    let free = 0;
    let pro = 0;
    let agency = 0;
    let active = 0;
    let suspended = 0;
    let totalMrr = 0;

    users.forEach(u => {
      if (u.plan === 'agency') agency += 1;
      else if (u.plan === 'pro') pro += 1;
      else free += 1;

      if (u.status === 'suspended') suspended += 1;
      else {
        active += 1;
        totalMrr += u.mrr || 0;
      }
    });

    const planChart = [
      { plan: 'Free', count: free },
      { plan: 'Pro', count: pro },
      { plan: 'Agency', count: agency }
    ];

    // Group signups by month over the last 6 months
    const now = new Date();
    const months: { key: string; label: string; signups: number }[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString(undefined, { month: 'short' });
      months.push({ key, label, signups: 0 });
    }
    users.forEach(u => {
      if (!u.createdAt) return;
      const key = `${u.createdAt.getFullYear()}-${String(u.createdAt.getMonth() + 1).padStart(2, '0')}`;
      const bucket = months.find(m => m.key === key);
      if (bucket) bucket.signups += 1;
    });

    return {
      total: users.length,
      paid: pro + agency,
      active,
      suspended,
      totalMrr,
      arr: totalMrr * 12,
      inboxCount: submissions.length,
      planChart,
      signupChart: months
    };
  }, [users, submissions]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#060609] flex items-center justify-center text-sm text-[#9a9aa6]">
        Checking access…
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#060609] text-white flex items-center justify-center p-6 font-['Instrument_Sans',system-ui,sans-serif]">
        <div className="max-w-md w-full rounded-2xl bg-[#0c0c12] border border-white/[0.1] p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-[#ff1717]/15 border border-[#ff1717]/40 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-[#ff3b3b]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
              Restricted Control Panel
            </h1>
            <p className="text-sm text-[#a1a1ad] leading-relaxed">
              {user
                ? 'This account does not have permission to open the management console.'
                : 'Sign in with an authorized account to continue.'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-5 py-2.5 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs sm:text-sm font-semibold text-white cursor-pointer"
            >
              {user ? 'Switch account' : 'Sign in'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-lg border border-white/[0.12] text-xs sm:text-sm font-medium text-[#d4d4df] hover:text-white cursor-pointer"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: {
    key: SuperAdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'users', label: 'Users', icon: Users, badge: metrics.total },
    { key: 'orders', label: 'Orders', icon: ShoppingBag, badge: orderSummary.total },
    { key: 'plans', label: 'Plans & Billing', icon: CreditCard },
    { key: 'inbox', label: 'Leads & Inbox', icon: Inbox, badge: metrics.inboxCount },
    { key: 'audit', label: 'Audit Log', icon: Activity },
    { key: 'settings', label: 'Platform Settings', icon: Settings }
  ];

  const actorUid = user.uid;
  const actorEmail = user.email || '';

  const openSection = (key: SuperAdminSection) => {
    setSection(key);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSidebar = (collapsed: boolean, mobile = false) => (
    <div className="flex flex-col h-full bg-[#09090d] border-r border-white/[0.07]">
      <div
        className={`h-16 px-4 flex items-center border-b border-white/[0.07] shrink-0 ${
          collapsed ? 'justify-center' : 'justify-between gap-2'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {collapsed ? (
            <BioHubIcon variant="color" forceDefault className="w-7 h-7 shrink-0" />
          ) : (
            <div className="flex items-center gap-2.5 min-w-0">
              <BioHubWordmark size="xs" withIcon forceDefault />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#ff4d4d] border-l border-white/[0.15] pl-2 whitespace-nowrap">
                SaaS
              </span>
            </div>
          )}
        </div>

        {mobile ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close sidebar"
            className="p-1.5 rounded-lg text-[#8a8a96] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        ) : !collapsed ? (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            aria-label="Collapse sidebar"
            className="p-1.5 rounded-lg text-[#8a8a96] hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        ) : null}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map(item => {
          const Icon = item.icon;
          const active = section === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => openSection(item.key)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                collapsed ? 'justify-center' : 'justify-between'
              } ${
                active
                  ? 'bg-[#ff1717]/15 text-white'
                  : 'text-[#9a9aa6] hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#ff3b3b]' : ''}`} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && typeof item.badge === 'number' && item.badge > 0 && (
                <span className="text-[11px] font-semibold tabular-nums text-[#a1a1ad]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {collapsed && !mobile && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            aria-label="Expand sidebar"
            className="w-full flex justify-center p-2.5 rounded-lg text-[#8a8a96] hover:text-white hover:bg-white/[0.06] cursor-pointer mt-2"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}
      </nav>

      <div className="p-3 border-t border-white/[0.07] space-y-1">
        <button
          type="button"
          onClick={onOpenSiteEditor}
          title={collapsed ? 'Site Editor' : undefined}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#b4b4c0] hover:text-white hover:bg-white/[0.05] cursor-pointer ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Site Editor</span>}
        </button>
        <button
          type="button"
          onClick={() => {
            void signOut(auth).then(() => onClose());
          }}
          title={collapsed ? 'Sign out' : undefined}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#9a9aa6] hover:text-red-300 hover:bg-red-500/10 cursor-pointer ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#060609] text-white font-['Instrument_Sans',system-ui,sans-serif] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[244px]'
        }`}
      >
        {renderSidebar(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-[260px] max-w-[82vw] h-full">{renderSidebar(false, true)}</div>
          <div
            className="flex-1 bg-black/65"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-[#060609]/90 backdrop-blur-xl border-b border-white/[0.07] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg text-[#a1a1ad] hover:text-white hover:bg-white/[0.06] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-['Bricolage_Grotesque',sans-serif] text-base sm:text-lg font-bold text-white truncate">
                Super Admin Control Panel
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              aria-label="Refresh SaaS data"
              className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-[#d4d4df] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                setSection('users');
                setCreateUserOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New user</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/[0.12] hover:border-white/25 text-xs font-medium text-[#d4d4df] hover:text-white cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </header>

        {/* Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto space-y-6">
          {notice && (
            <div
              role={notice.type === 'error' ? 'alert' : 'status'}
              className={`rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm border ${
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

          {section === 'overview' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
                  SaaS overview
                </h2>
                <p className="text-xs sm:text-sm text-[#9a9aa6] mt-0.5">
                  Live account counts, revenue rollups, and platform activity from Firestore.
                </p>
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-5 space-y-1.5">
                  <div className="text-xs text-[#9a9aa6]">Total registered users</div>
                  <div className="font-['Bricolage_Grotesque',sans-serif] text-3xl font-bold text-white tabular-nums">
                    {loading ? '—' : metrics.total}
                  </div>
                  <div className="text-[11px] text-[#7d7d8b] tabular-nums">
                    {metrics.active} active · {metrics.suspended} suspended
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-5 space-y-1.5">
                  <div className="text-xs text-[#9a9aa6]">Paid subscribers</div>
                  <div className="font-['Bricolage_Grotesque',sans-serif] text-3xl font-bold text-[#ffcc00] tabular-nums">
                    {loading ? '—' : metrics.paid}
                  </div>
                  <div className="text-[11px] text-[#7d7d8b] tabular-nums">
                    Pro &amp; Agency tiers
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-5 space-y-1.5">
                  <div className="text-xs text-[#9a9aa6]">Monthly revenue (MRR)</div>
                  <div className="font-['Bricolage_Grotesque',sans-serif] text-3xl font-bold text-white tabular-nums">
                    {loading ? '—' : `$${metrics.totalMrr.toLocaleString()}`}
                  </div>
                  <div className="text-[11px] text-[#7d7d8b] tabular-nums">
                    ${metrics.arr.toLocaleString()} est. ARR
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openSection('orders')}
                  className="text-left rounded-2xl bg-[#0c0c12] hover:bg-[#14141e] border border-white/[0.08] hover:border-white/[0.18] p-5 space-y-1.5 transition-colors cursor-pointer"
                >
                  <div className="text-xs text-[#9a9aa6]">Orders &amp; sales</div>
                  <div className="font-['Bricolage_Grotesque',sans-serif] text-3xl font-bold text-emerald-300 tabular-nums">
                    {loading ? '—' : orderSummary.total}
                  </div>
                  <div className="text-[11px] text-[#7d7d8b] tabular-nums">
                    {orderSummary.pending} pending · ${orderSummary.paidRevenue.toLocaleString()} paid
                  </div>
                </button>

                <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-5 space-y-1.5">
                  <div className="text-xs text-[#9a9aa6]">Inbox submissions</div>
                  <div className="font-['Bricolage_Grotesque',sans-serif] text-3xl font-bold text-white tabular-nums">
                    {loading ? '—' : metrics.inboxCount}
                  </div>
                  <div className="text-[11px] text-[#7d7d8b]">
                    Leads, bookings &amp; opt-ins
                  </div>
                </div>
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                      Sign-ups (last 6 months)
                    </h3>
                  </div>
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={metrics.signupChart}>
                        <defs>
                          <linearGradient id="saRedFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ff1717" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#ff1717" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="label" stroke="#7d7d8b" fontSize={12} />
                        <YAxis allowDecimals={false} stroke="#7d7d8b" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#111118',
                            borderColor: 'rgba(255,255,255,0.12)',
                            borderRadius: 10,
                            fontSize: 12
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="signups"
                          stroke="#ff1717"
                          strokeWidth={2}
                          fill="url(#saRedFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-5 space-y-4">
                  <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                    Users by plan
                  </h3>
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={metrics.planChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="plan" stroke="#7d7d8b" fontSize={12} />
                        <YAxis allowDecimals={false} stroke="#7d7d8b" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#111118',
                            borderColor: 'rgba(255,255,255,0.12)',
                            borderRadius: 10,
                            fontSize: 12
                          }}
                        />
                        <Bar dataKey="count" fill="#ff1717" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Recent Users & Recent Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                      Recent users
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSection('users')}
                      className="text-xs font-medium text-[#ff4d4d] hover:text-white cursor-pointer"
                    >
                      Manage all
                    </button>
                  </div>
                  {users.length === 0 ? (
                    <p className="text-xs text-[#8a8a96] py-6">No registered users yet.</p>
                  ) : (
                    <div className="divide-y divide-white/[0.06]">
                      {users.slice(0, 5).map(u => (
                        <div key={u.uid} className="py-2.5 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-white truncate">
                              {u.displayName}
                            </div>
                            <div className="text-xs text-[#8a8a96] truncate">{u.email}</div>
                          </div>
                          <div className="text-xs font-semibold capitalize shrink-0 text-[#ffcc00]">
                            {u.plan}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                      Recent actions
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSection('audit')}
                      className="text-xs font-medium text-[#ff4d4d] hover:text-white cursor-pointer"
                    >
                      View log
                    </button>
                  </div>
                  {auditLogs.length === 0 ? (
                    <p className="text-xs text-[#8a8a96] py-6">
                      Changes made inside this console are logged here.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/[0.06]">
                      {auditLogs.slice(0, 5).map(log => (
                        <div key={log.id} className="py-2.5 space-y-0.5">
                          <div className="text-xs sm:text-sm text-white truncate">
                            {log.summary}
                          </div>
                          <div className="text-[11px] text-[#8a8a96]">
                            {log.action} · {log.createdAt ? log.createdAt.toLocaleDateString() : '—'}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {section === 'users' && (
            <SuperAdminUsersView
              users={users}
              loading={loading}
              actorUid={actorUid}
              actorEmail={actorEmail}
              createModalOpen={createUserOpen}
              onCloseCreateModal={() => setCreateUserOpen(false)}
              onOpenCreateModal={() => setCreateUserOpen(true)}
              onUsersChanged={setUsers}
              onAuditAdded={() => void loadAuditLogs()}
              onNotify={notify}
            />
          )}

          {section === 'orders' && (
            <AdminOrdersView
              actorUid={actorUid}
              actorEmail={actorEmail}
              onAuditAdded={() => void loadAuditLogs()}
            />
          )}

          {section === 'plans' && (
            <SuperAdminPlansView
              plans={plans}
              users={users}
              actorUid={actorUid}
              actorEmail={actorEmail}
              onPlansChanged={setPlans}
              onAuditAdded={() => void loadAuditLogs()}
              onNotify={notify}
            />
          )}

          {section === 'inbox' && (
            <SuperAdminInboxView
              items={submissions}
              actorUid={actorUid}
              actorEmail={actorEmail}
              onItemsChanged={setSubmissions}
              onAuditAdded={() => void loadAuditLogs()}
              onNotify={notify}
            />
          )}

          {section === 'audit' && (
            <SuperAdminAuditView
              logs={auditLogs}
              onDeleteLog={id => void handleDeleteAuditLog(id)}
            />
          )}

          {section === 'settings' && (
            <SuperAdminSettingsView
              settings={settings}
              actorUid={actorUid}
              actorEmail={actorEmail}
              onSettingsSaved={setSettings}
              onAuditAdded={() => void loadAuditLogs()}
              onNotify={notify}
            />
          )}
        </main>
      </div>
    </div>
  );
}
