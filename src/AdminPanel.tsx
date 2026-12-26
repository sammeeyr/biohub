/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  Globe,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  Lock,
  LogOut,
  Menu,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  QrCode,
  RotateCcw,
  Save,
  Settings,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  Trash2,
  Upload,
  User as UserIcon,
  Users,
  X
} from 'lucide-react';
import { User, signOut } from 'firebase/auth';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { auth, storage } from './firebase';
import {
  BUILTIN_ASSETS,
  BioLinkItem,
  DEFAULT_SITE_CONFIG,
  FaqItem,
  LinkTargetType,
  OfferItem,
  ProjectCategory,
  ProjectItemConfig,
  ServiceItem,
  SiteConfig,
  TabKey,
  TestimonialItem
} from './siteConfig';
import { SITE_CONFIG_BOUNDS } from './useSiteConfig';
import { BioHubIcon, BioHubWordmark, BrandLogoProvider } from './BioHubLogo';
import AdminBrandingSection from './AdminBrandingSection';
import AdminQRCodeSection from './AdminQRCodeSection';
import AdminOrdersView from './AdminOrdersView';
import AdminStorefrontSection from './AdminStorefrontSection';
import AdminCustomersSection from './AdminCustomersSection';
import BlocksBuilder from './BlocksBuilder';
import SubmissionsInbox from './SubmissionsInbox';
import BioTemplateGallery from './BioTemplateGallery';
import BioBannerControls from './BioBannerControls';
import {
  BioTemplateId,
  BioTemplateSpec,
  OFFER_TYPE_OPTIONS,
  OfferType
} from './bioTemplates';
import ProfileSettings, {
  AdminPreferences,
  loadAdminPreferences,
  saveAdminPreferences
} from './ProfileSettings';
import { PWAInstallButton } from './PWAControls';
import AdminDashboardOverview from './AdminDashboardOverview';

type AdminSection =
  | 'overview'
  | 'qrcode'
  | 'branding'
  | 'tabs'
  | 'blocks'
  | 'bio'
  | 'masterkit'
  | 'website'
  | 'storefront'
  | 'inbox'
  | 'orders'
  | 'customers'
  | 'profile';

interface AdminPanelProps {
  config: SiteConfig;
  hasLiveDoc: boolean;
  lastSyncedAt: Date | null;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isPaidUser: boolean;
  onPublish: (next: SiteConfig) => Promise<void>;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onOpenSuperAdmin?: () => void;
  onUserUpdated?: () => void;
  onClose: () => void;
}

const inputCls =
  'w-full px-3 py-2 rounded-lg bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#666673]';

const labelCls = 'block text-[11px] font-semibold uppercase tracking-wider text-[#9a9aa6] mb-1';

const cardCls =
  'rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-4 sm:p-5 space-y-4';

function cloneConfig(source: SiteConfig): SiteConfig {
  return JSON.parse(JSON.stringify(source)) as SiteConfig;
}

function ImageField({
  label,
  value,
  onChange,
  compact = false
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  compact?: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Select an image file (PNG, JPG, WebP, or GIF).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image must be under 5 MB.');
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64);
      const path = `site-media/${Date.now()}_${safeName}`;
      const target = storageRef(storage, path);
      await uploadBytes(target, file, { contentType: file.type });
      const url = await getDownloadURL(target);
      onChange(url);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'storage/unauthorized') {
        setUploadError(
          'Storage upload denied. Enable Firebase Storage rules for admins, or paste an image URL / pick a built-in asset.'
        );
      } else {
        setUploadError('Could not upload image. Check Storage setup or paste a direct URL.');
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className={labelCls}>{label}</label>
      <div className={`flex ${compact ? 'flex-col sm:flex-row' : 'flex-row'} gap-3 items-start`}>
        <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#060608] border border-white/[0.1] shrink-0 flex items-center justify-center">
          {value ? (
            <img src={value} alt={label} className="w-full h-full object-cover object-top" />
          ) : (
            <ImageIcon className="w-5 h-5 text-[#666673]" />
          )}
        </div>
        <div className="flex-1 min-w-0 w-full space-y-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={value}
              onChange={e => onChange(e.target.value)}
              placeholder="/assets/... or https://..."
              className={`${inputCls} flex-1 min-w-0`}
            />
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.06] border border-white/[0.12] hover:border-[#ffcc00]/60 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading…' : 'Upload'}</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {BUILTIN_ASSETS.map(asset => (
              <button
                key={asset.url}
                type="button"
                onClick={() => onChange(asset.url)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-medium border transition-colors cursor-pointer ${
                  value === asset.url
                    ? 'bg-[#ff1717]/20 border-[#ff1717] text-white'
                    : 'bg-white/[0.03] border-white/[0.08] text-[#a1a1ad] hover:text-white'
                }`}
              >
                {asset.label}
              </button>
            ))}
          </div>
          {uploadError && (
            <p className="text-[11px] text-[#ffb3b3] leading-snug">{uploadError}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminPanel({
  config,
  hasLiveDoc,
  lastSyncedAt,
  user,
  authReady,
  isAdmin,
  isPaidUser,
  onPublish,
  onOpenAuth,
  onOpenSuperAdmin,
  onUserUpdated,
  onClose
}: AdminPanelProps) {
  const [prefs, setPrefs] = useState<AdminPreferences>(() => loadAdminPreferences());
  const [section, setSection] = useState<AdminSection>(() => loadAdminPreferences().defaultSection);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    () => loadAdminPreferences().sidebarCollapsed
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [draft, setDraft] = useState<SiteConfig>(() => cloneConfig(config));
  const [dirty, setDirty] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'error'; msg: string } | null>(null);

  const handleUpdatePrefs = (next: AdminPreferences) => {
    setPrefs(next);
    saveAdminPreferences(next);
  };

  useEffect(() => {
    if (!dirty) {
      setDraft(cloneConfig(config));
    }
  }, [config, dirty]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const mutate = (updater: (prev: SiteConfig) => SiteConfig) => {
    setDraft(prev => updater(prev));
    setDirty(true);
    setStatus(null);
  };

  const handlePublish = async () => {
    setPublishing(true);
    setStatus(null);
    try {
      await onPublish(draft);
      setDirty(false);
      setStatus({ type: 'ok', msg: 'Published live to all visitors.' });
    } catch (err) {
      const text = err instanceof Error ? err.message : 'Failed to publish changes.';
      setStatus({
        type: 'error',
        msg: text.startsWith('{')
          ? 'Permission denied while publishing. Confirm you are signed in with a verified admin account.'
          : text
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleDiscard = () => {
    setDraft(cloneConfig(config));
    setDirty(false);
    setStatus(null);
  };

  const handleResetDefaults = () => {
    setDraft(cloneConfig(DEFAULT_SITE_CONFIG));
    setDirty(true);
    setStatus({
      type: 'ok',
      msg: 'Defaults loaded into draft. Click Publish to apply live.'
    });
  };

  const toggleTab = (key: TabKey) => {
    const enabledCount = (Object.values(draft.tabs) as boolean[]).filter(Boolean).length;
    if (draft.tabs[key] && enabledCount <= 1) {
      setStatus({ type: 'error', msg: 'At least one navigation tab must stay enabled.' });
      return;
    }
    mutate(prev => ({
      ...prev,
      tabs: { ...prev.tabs, [key]: !prev.tabs[key] }
    }));
  };

  const moveBioLink = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= draft.bio.links.length) return;
    mutate(prev => {
      const nextLinks = [...prev.bio.links];
      const [moved] = nextLinks.splice(index, 1);
      nextLinks.splice(target, 0, moved);
      return { ...prev, bio: { ...prev.bio, links: nextLinks } };
    });
  };

  const updateBioLink = (index: number, patch: Partial<BioLinkItem>) => {
    mutate(prev => ({
      ...prev,
      bio: {
        ...prev.bio,
        links: prev.bio.links.map((item, i) => (i === index ? { ...item, ...patch } : item))
      }
    }));
  };

  const updateOffer = (index: number, patch: Partial<OfferItem>) => {
    mutate(prev => ({
      ...prev,
      masterkit: {
        ...prev.masterkit,
        offers: prev.masterkit.offers.map((item, i) => (i === index ? { ...item, ...patch } : item))
      }
    }));
  };

  const updateFaq = (index: number, patch: Partial<FaqItem>) => {
    mutate(prev => ({
      ...prev,
      masterkit: {
        ...prev.masterkit,
        faqs: prev.masterkit.faqs.map((item, i) => (i === index ? { ...item, ...patch } : item))
      }
    }));
  };

  const updateService = (index: number, patch: Partial<ServiceItem>) => {
    mutate(prev => ({
      ...prev,
      website: {
        ...prev.website,
        services: prev.website.services.map((item, i) =>
          i === index ? { ...item, ...patch } : item
        )
      }
    }));
  };

  const updateProject = (index: number, patch: Partial<ProjectItemConfig>) => {
    mutate(prev => ({
      ...prev,
      website: {
        ...prev.website,
        projects: prev.website.projects.map((item, i) =>
          i === index ? { ...item, ...patch } : item
        )
      }
    }));
  };

  const updateTestimonial = (index: number, patch: Partial<TestimonialItem>) => {
    mutate(prev => ({
      ...prev,
      website: {
        ...prev.website,
        testimonials: prev.website.testimonials.map((item, i) =>
          i === index ? { ...item, ...patch } : item
        )
      }
    }));
  };

  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="w-6 h-6 rounded-full border-2 border-white/20 border-t-[#ff1717] animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-[70vh] px-4 py-16 flex items-center justify-center animate-view-morph">
        <div className="w-full max-w-md rounded-3xl bg-[#0e0e12] border border-white/[0.1] p-7 text-center space-y-4 shadow-[0_24px_70px_rgba(0,0,0,0.8)]">
          <div className="w-12 h-12 rounded-2xl bg-[#ff1717]/15 border border-[#ff1717]/40 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-[#ff3b3b]" />
          </div>
          <h1 className="font-['Space_Grotesk'] text-xl font-bold text-white">
            Admin Access Required
          </h1>
          <p className="text-xs sm:text-sm text-[#a1a1ad] leading-relaxed">
            {user
              ? `Signed in as ${user.email}${
                  user.emailVerified ? '' : ' (email not verified)'
                }. Use a verified admin account to manage site content.`
              : 'Sign in with a verified admin account to open the LynK back office.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="biohub-cta-glow px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white cursor-pointer"
            >
              {user ? 'Switch Account' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-white/[0.12] text-xs sm:text-sm font-semibold text-[#d4d4dc] hover:text-white cursor-pointer"
            >
              Back to site
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navGroups: {
    heading: string;
    items: { key: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }[];
  }[] = [
    {
      heading: 'Workspace',
      items: [
        { key: 'overview', label: 'Overview', icon: LayoutDashboard },
        { key: 'orders', label: 'Orders', icon: ShoppingBag },
        { key: 'storefront', label: 'Storefront', icon: Store },
        { key: 'inbox', label: 'Inbox', icon: Inbox },
        { key: 'customers', label: 'Customers', icon: Users },
        { key: 'qrcode', label: 'QR Code', icon: QrCode },
        { key: 'branding', label: 'Branding', icon: Palette },
        { key: 'tabs', label: 'Tabs & Footer', icon: SlidersHorizontal },
        { key: 'blocks', label: 'Blocks (25)', icon: LayoutGrid }
      ]
    },
    {
      heading: 'Site pages',
      items: [
        { key: 'bio', label: 'LynK Page', icon: Link2 },
        { key: 'masterkit', label: 'Offers', icon: Shield },
        { key: 'website', label: 'Website', icon: Globe }
      ]
    },
    {
      heading: 'Account',
      items: [{ key: 'profile', label: 'Profile settings', icon: Settings }]
    }
  ];

  const allNavItems = navGroups.flatMap(g => g.items);
  const activeNavItem = allNavItems.find(item => item.key === section) ?? allNavItems[0];

  const thirdTabIsStorefront = draft.website.mode === 'storefront';
  const tabMeta: { key: TabKey; label: string; desc: string }[] = [
    { key: 'bio', label: 'Links (LynK)', desc: 'Profile card, templates, quick links & showcase.' },
    { key: 'main', label: draft.masterkit.tabLabel || 'Offers', desc: 'Offer type, deals, interactive score & FAQ page.' },
    {
      key: 'website',
      label: thirdTabIsStorefront ? 'Storefront' : 'Website',
      desc: thirdTabIsStorefront
        ? 'Minimal product storefront with per-item COD checkout.'
        : 'Services, live project snapshots & testimonials.'
    }
  ];

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Admin';
  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() ?? '')
    .join('');

  const selectSection = (key: AdminSection) => {
    setSection(key);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSidebarContent = (collapsed: boolean, isMobileDrawer = false) => (
    <div className="flex flex-col h-full select-none">
      {/* Sidebar Brand Header */}
      <div
        className={`h-16 px-4 flex items-center border-b border-white/[0.07] shrink-0 ${
          collapsed ? 'justify-center' : 'justify-between gap-2'
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          title="Back to LynK site"
          className="flex items-center gap-2.5 min-w-0 cursor-pointer focus:outline-none"
        >
          {collapsed ? (
            <BioHubIcon className="w-8 h-8 shrink-0" />
          ) : (
            <BioHubWordmark size="xs" withIcon />
          )}
        </button>

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="p-2 rounded-lg text-[#9a9aa6] hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        ) : !collapsed ? (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="p-1.5 rounded-lg text-[#9a9aa6] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        ) : null}
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map(group => (
          <div key={group.heading} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-medium text-[#757582]">
                {group.heading}
              </div>
            )}
            {group.items.map(item => {
              const Icon = item.icon;
              const isActive = section === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectSection(item.key)}
                  title={collapsed ? item.label : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative w-full flex items-center rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer ${
                    collapsed ? 'justify-center h-10 px-0' : 'gap-2.5 px-2.5 py-2'
                  } ${
                    isActive
                      ? 'bg-[#ff1717]/15 text-white'
                      : 'text-[#a8a8b5] hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                      isActive ? 'text-[#ff3b3b]' : 'text-[#8e8e9c] group-hover:text-white'
                    }`}
                  />
                  {!collapsed && (
                    <span className="flex items-center justify-between gap-2 flex-1 min-w-0">
                      <span className="truncate whitespace-nowrap">{item.label}</span>
                      {item.key === 'branding' && (
                        <span className="px-1.5 py-0.5 rounded bg-[#ffcc00]/15 border border-[#ffcc00]/35 text-[9px] font-bold uppercase tracking-wider text-[#ffcc00] shrink-0">
                          Pro
                        </span>
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
        {onOpenSuperAdmin && (
          <div className="pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSuperAdmin();
              }}
              title={collapsed ? 'Super Admin Panel' : undefined}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#ffcc00] bg-[#ffcc00]/[0.08] hover:bg-[#ffcc00]/[0.15] border border-[#ffcc00]/25 transition-colors cursor-pointer ${
                collapsed ? 'justify-center' : ''
              }`}
            >
              <Shield className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate">Super Admin Panel</span>}
            </button>
          </div>
        )}
      </nav>

      {/* Expand Toggle (when collapsed on desktop) + Utility Links */}
      <div className="p-3 border-t border-white/[0.07] space-y-2 shrink-0">
        {!isMobileDrawer && collapsed && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="w-full h-9 flex items-center justify-center rounded-lg text-[#9a9aa6] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}

        <div className={collapsed ? 'flex justify-center' : ''}>
          <PWAInstallButton compact={collapsed} className={collapsed ? '' : 'w-full'} />
        </div>

        <button
          type="button"
          onClick={onClose}
          title={collapsed ? 'View live site' : undefined}
          className={`w-full flex items-center rounded-lg text-xs font-medium text-[#b4b4c0] hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer ${
            collapsed ? 'justify-center h-9 px-0' : 'gap-2 px-2.5 py-2'
          }`}
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="whitespace-nowrap">View live site</span>}
        </button>

        {/* Admin User Footer */}
        <div
          className={`pt-2 border-t border-white/[0.07] flex items-center ${
            collapsed ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          <button
            type="button"
            onClick={() => selectSection('profile')}
            title={collapsed ? `${displayName} · Profile settings` : 'Open profile settings'}
            className={`flex items-center min-w-0 rounded-lg p-1 -m-1 hover:bg-white/[0.05] transition-colors cursor-pointer ${
              collapsed ? '' : 'gap-2.5 flex-1 text-left'
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-[#1c1c25] border border-white/[0.1] overflow-hidden flex items-center justify-center shrink-0">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[11px] font-semibold text-white">
                  {initials || <UserIcon className="w-3.5 h-3.5" />}
                </span>
              )}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-white truncate">{displayName}</div>
                <div className="text-[11px] text-[#8a8a96] truncate">{user?.email}</div>
              </div>
            )}
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={async () => {
                await signOut(auth);
                onClose();
              }}
              aria-label="Sign out"
              title="Sign out"
              className="p-1.5 rounded-lg text-[#8a8a96] hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#060609] text-white">
      {/* Desktop Animated Collapsible Sidebar */}
      <aside
        className={`admin-sidebar hidden lg:block sticky top-0 h-screen bg-[#0a0a0f] border-r border-white/[0.07] shrink-0 overflow-hidden ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[252px]'
        }`}
      >
        {renderSidebarContent(sidebarCollapsed, false)}
      </aside>

      {/* Mobile Drawer Backdrop */}
      <div
        data-open={mobileMenuOpen ? 'true' : 'false'}
        onClick={() => setMobileMenuOpen(false)}
        className="admin-drawer-backdrop fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden"
        aria-hidden="true"
      />

      {/* Mobile Animated Slide-In Sidebar */}
      <aside
        data-open={mobileMenuOpen ? 'true' : 'false'}
        aria-label="Mobile admin menu"
        className="admin-drawer fixed inset-y-0 left-0 z-[60] w-[264px] max-w-[85vw] bg-[#0a0a0f] border-r border-white/[0.09] shadow-2xl lg:hidden"
      >
        {renderSidebarContent(false, true)}
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Single-Row Top Bar */}
        <header className="sticky top-0 z-40 h-16 bg-[#07070c]/92 backdrop-blur-xl border-b border-white/[0.07] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#b4b4c0] hover:text-white hover:bg-white/[0.06] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#8a8a96] whitespace-nowrap">Admin</span>
              <span className="hidden sm:inline text-white/20" aria-hidden="true">/</span>
              <h1 className="font-['Space_Grotesk'] font-semibold text-white truncate whitespace-nowrap">
                {activeNavItem.label}
              </h1>
            </div>
            <span className="hidden md:inline text-white/15" aria-hidden="true">·</span>
            <span
              className={`hidden md:inline text-xs whitespace-nowrap ${
                dirty ? 'text-[#ffcc00]' : hasLiveDoc ? 'text-emerald-300' : 'text-[#9a9aa6]'
              }`}
            >
              {dirty ? 'Unsaved draft' : hasLiveDoc ? 'Live' : 'Defaults'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(section === 'overview'
              ? dirty
              : section !== 'profile' &&
                section !== 'inbox' &&
                section !== 'orders' &&
                section !== 'customers' &&
                section !== 'qrcode') && (
              <>
                {dirty && (
                  <button
                    type="button"
                    onClick={handleDiscard}
                    disabled={publishing}
                    className="px-3 py-2 rounded-lg border border-white/[0.12] text-xs font-medium text-[#b8b8c2] hover:text-white cursor-pointer whitespace-nowrap disabled:opacity-50"
                  >
                    Discard
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePublish}
                  disabled={publishing || !dirty}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{publishing ? 'Publishing…' : 'Publish live'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => selectSection('profile')}
              aria-label="Open profile settings"
              title="Profile settings"
              className="w-8 h-8 rounded-full bg-[#1c1c25] border border-white/[0.12] overflow-hidden flex items-center justify-center shrink-0 cursor-pointer hover:border-white/30 transition-colors"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[11px] font-semibold text-white">
                  {initials || <UserIcon className="w-3.5 h-3.5" />}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <div
          className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20 space-y-5 ${
            section === 'blocks' || section === 'overview' ? 'max-w-[1440px]' : 'max-w-5xl'
          }`}
        >
          {/* Inline Status Banner */}
          {status && (
            <div
              role={status.type === 'error' ? 'alert' : 'status'}
              className={`rounded-xl border px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm ${
                status.type === 'ok'
                  ? 'bg-[#102016] border-emerald-500/40 text-emerald-200'
                  : 'bg-[#210d0f] border-red-500/45 text-red-200'
              }`}
            >
              {status.type === 'ok' ? (
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              )}
              <span>{status.msg}</span>
            </div>
          )}

          {/* Subtle Metadata Strip for Editable Content Sections */}
          {section !== 'overview' &&
            section !== 'profile' &&
            section !== 'inbox' &&
            section !== 'orders' &&
            section !== 'customers' &&
            section !== 'qrcode' && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8a8a96]">
              <div className="flex flex-wrap items-center gap-2 tabular-nums">
                <span>{dirty ? 'Unpublished changes' : hasLiveDoc ? 'Published live' : 'Using defaults'}</span>
                {lastSyncedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      Synced {lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1.5 text-[#a8a8b5] hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset defaults</span>
              </button>
            </div>
          )}

        {/* ===================== DASHBOARD OVERVIEW ===================== */}
        {section === 'overview' && (
          <AdminDashboardOverview
            config={draft}
            hasLiveDoc={hasLiveDoc}
            dirty={dirty}
            lastSyncedAt={lastSyncedAt}
            displayName={displayName}
            onNavigate={selectSection}
          />
        )}

        {/* ===================== TABS & FOOTER ===================== */}
        {section === 'tabs' && (
          <div className="space-y-5">
            <div className={cardCls}>
              <div>
                <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                  Navigation Tabs
                </h2>
                <p className="text-xs text-[#9a9aa6]">
                  Enable or hide top-level pages in real time. At least one tab stays active.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {tabMeta.map(tab => {
                  const enabled = draft.tabs[tab.key];
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => toggleTab(tab.key)}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                        enabled
                          ? 'bg-[#150909] border-[#ff1717]/60'
                          : 'bg-[#060608] border-white/[0.08] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white">{tab.label}</span>
                        {enabled ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#86efac]">
                            <Eye className="w-3.5 h-3.5" /> Visible
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#9a9aa6]">
                            <EyeOff className="w-3.5 h-3.5" /> Hidden
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#9a9aa6] leading-snug">{tab.desc}</p>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">Third tab mode</h3>
                  <p className="text-xs text-[#9a9aa6]">
                    Switch your third tab between a minimal product Storefront and your full Website.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#07070b] border border-white/[0.09] shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      mutate(prev => ({
                        ...prev,
                        website: { ...prev.website, mode: 'website' }
                      }))
                    }
                    className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      !thirdTabIsStorefront
                        ? 'bg-[#ff1717] text-white'
                        : 'text-[#a1a1ad] hover:text-white'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Website</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      mutate(prev => ({
                        ...prev,
                        website: { ...prev.website, mode: 'storefront' }
                      }))
                    }
                    className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      thirdTabIsStorefront
                        ? 'bg-[#ff1717] text-white'
                        : 'text-[#a1a1ad] hover:text-white'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>Storefront</span>
                  </button>
                </div>
              </div>
            </div>

            <div className={cardCls}>
              <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                Footer Content
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelCls}>Credit Name</label>
                  <input
                    className={inputCls}
                    value={draft.footer.creditName}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        footer: { ...prev.footer, creditName: e.target.value }
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Copyright Brand</label>
                  <input
                    className={inputCls}
                    value={draft.footer.copyrightName}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        footer: { ...prev.footer, copyrightName: e.target.value }
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Powered By Line</label>
                  <input
                    className={inputCls}
                    value={draft.footer.poweredBy}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        footer: { ...prev.footer, poweredBy: e.target.value }
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Tagline</label>
                  <input
                    className={inputCls}
                    value={draft.footer.tagline}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        footer: { ...prev.footer, tagline: e.target.value }
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================== BIOHUB ===================== */}
        {section === 'bio' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0e0e12] border border-white/[0.08] px-5 py-4">
              <div>
                <h2 className="font-['Space_Grotesk'] text-sm sm:text-base font-semibold text-white">
                  Share your LynK link
                </h2>
                <p className="text-xs text-[#9a9aa6]">
                  Download a print-ready PNG or SVG QR code for flyers, cards, or social posts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => selectSection('qrcode')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-[#ff1717] border border-white/[0.12] hover:border-[#ff1717] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Open QR generator</span>
              </button>
            </div>

            <BioTemplateGallery
              activeTemplateId={draft.bio.templateId || 'obsidian-pro'}
              onApplyLayout={(templateId: BioTemplateId) => {
                mutate(prev => ({
                  ...prev,
                  bio: { ...prev.bio, templateId }
                }));
                setStatus({
                  type: 'ok',
                  msg: 'Template layout applied to draft while keeping your existing links. Click Publish live to update.'
                });
              }}
              onApplyPreset={(spec: BioTemplateSpec) => {
                mutate(prev => ({
                  ...prev,
                  bio: {
                    ...prev.bio,
                    templateId: spec.id,
                    roles: spec.preset.roles,
                    tagline: spec.preset.tagline,
                    whatsappLabel: spec.preset.whatsappLabel,
                    links: spec.preset.links.map(l => ({ ...l })),
                    featured: {
                      ...prev.bio.featured,
                      ...spec.preset.featured
                    },
                    showcase: {
                      ...prev.bio.showcase,
                      ...spec.preset.showcase
                    }
                  }
                }));
                setStatus({
                  type: 'ok',
                  msg: `Loaded "${spec.name}" template into draft. Customize it or click Publish live to apply.`
                });
              }}
            />

            <div className={cardCls}>
              <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                Profile Card
              </h2>
              <ImageField
                label="Profile Avatar"
                value={draft.bio.avatarUrl}
                onChange={url =>
                  mutate(prev => ({ ...prev, bio: { ...prev.bio, avatarUrl: url } }))
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelCls}>Display Name</label>
                  <input
                    className={inputCls}
                    value={draft.bio.displayName}
                    onChange={e =>
                      mutate(prev => ({ ...prev, bio: { ...prev.bio, displayName: e.target.value } }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Roles (separate with ·)</label>
                  <input
                    className={inputCls}
                    value={draft.bio.roles}
                    onChange={e =>
                      mutate(prev => ({ ...prev, bio: { ...prev.bio, roles: e.target.value } }))
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Tagline</label>
                  <input
                    className={inputCls}
                    value={draft.bio.tagline}
                    onChange={e =>
                      mutate(prev => ({ ...prev, bio: { ...prev.bio, tagline: e.target.value } }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Primary CTA Label</label>
                  <input
                    className={inputCls}
                    value={draft.bio.whatsappLabel}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        bio: { ...prev.bio, whatsappLabel: e.target.value }
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Primary CTA URL</label>
                  <input
                    className={inputCls}
                    value={draft.bio.whatsappUrl}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        bio: { ...prev.bio, whatsappUrl: e.target.value }
                      }))
                    }
                  />
                </div>
              </div>
              <div className="pt-2 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {(['tiktok', 'instagram', 'whatsapp', 'github'] as const).map(key => (
                  <div key={key}>
                    <label className={labelCls}>{key} URL</label>
                    <input
                      className={inputCls}
                      value={draft.bio.socials[key]}
                      onChange={e =>
                        mutate(prev => ({
                          ...prev,
                          bio: {
                            ...prev.bio,
                            socials: { ...prev.bio.socials, [key]: e.target.value }
                          }
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            <BioBannerControls
              banner={draft.bio.banner}
              isPaidUser={isPaidUser}
              isAdmin={isAdmin}
              storagePrefix="site-media"
              onChange={next =>
                mutate(prev => ({ ...prev, bio: { ...prev.bio, banner: next } }))
              }
              onRequestUpgrade={() => selectSection('masterkit')}
            />

            {/* Links List */}
            <div className={cardCls}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                    Action Links ({draft.bio.links.length}/{SITE_CONFIG_BOUNDS.bioLinks})
                  </h2>
                  <p className="text-xs text-[#9a9aa6]">Reorder, edit, or add pill buttons.</p>
                </div>
                <button
                  type="button"
                  disabled={draft.bio.links.length >= SITE_CONFIG_BOUNDS.bioLinks}
                  onClick={() =>
                    mutate(prev => ({
                      ...prev,
                      bio: {
                        ...prev.bio,
                        links: [
                          ...prev.bio.links,
                          {
                            id: `link-${Date.now()}`,
                            title: 'New Link',
                            subtitle: 'Short description',
                            targetType: 'url',
                            targetValue: 'https://'
                          }
                        ]
                      }
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12] hover:border-[#ff1717] text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" /> Add link
                </button>
              </div>
              <div className="space-y-3">
                {draft.bio.links.map((link, idx) => (
                  <div
                    key={link.id}
                    className="rounded-xl bg-[#09090d] border border-white/[0.08] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#ffcc00]">
                        #{idx + 1} · {link.title || 'Untitled'}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveBioLink(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move up"
                          className="p-1 rounded hover:bg-white/10 text-[#b8b8c2] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveBioLink(idx, 1)}
                          disabled={idx === draft.bio.links.length - 1}
                          aria-label="Move down"
                          className="p-1 rounded hover:bg-white/10 text-[#b8b8c2] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            mutate(prev => ({
                              ...prev,
                              bio: {
                                ...prev.bio,
                                links: prev.bio.links.filter((_, i) => i !== idx)
                              }
                            }))
                          }
                          aria-label="Remove link"
                          className="p-1 rounded hover:bg-[#ff1717]/20 text-[#ff6b6b] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        className={inputCls}
                        placeholder="Title"
                        value={link.title}
                        onChange={e => updateBioLink(idx, { title: e.target.value })}
                      />
                      <input
                        className={inputCls}
                        placeholder="Subtitle"
                        value={link.subtitle}
                        onChange={e => updateBioLink(idx, { subtitle: e.target.value })}
                      />
                      <select
                        className={inputCls}
                        value={link.targetType}
                        onChange={e =>
                          updateBioLink(idx, { targetType: e.target.value as LinkTargetType })
                        }
                      >
                        <option value="url">External URL</option>
                        <option value="tab">Switch Tab (bio/main/website)</option>
                        <option value="section">Offers Section (offers/score)</option>
                        <option value="modal">Booking Modal Title</option>
                      </select>
                      <input
                        className={inputCls}
                        placeholder="URL, tab, section ID, or modal title"
                        value={link.targetValue}
                        onChange={e => updateBioLink(idx, { targetValue: e.target.value })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Featured Card & Brand Showcase */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className={cardCls}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                    Featured Product Card
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      mutate(prev => ({
                        ...prev,
                        bio: {
                          ...prev.bio,
                          featured: {
                            ...prev.bio.featured,
                            visible: !prev.bio.featured.visible
                          }
                        }
                      }))
                    }
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                      draft.bio.featured.visible
                        ? 'bg-[#22c55e]/15 border-[#22c55e]/40 text-[#86efac]'
                        : 'bg-white/[0.04] border-white/[0.1] text-[#9a9aa6]'
                    }`}
                  >
                    {draft.bio.featured.visible ? 'Visible' : 'Hidden'}
                  </button>
                </div>
                <ImageField
                  compact
                  label="Thumbnail"
                  value={draft.bio.featured.imageUrl}
                  onChange={url =>
                    mutate(prev => ({
                      ...prev,
                      bio: { ...prev.bio, featured: { ...prev.bio.featured, imageUrl: url } }
                    }))
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelCls}>Eyebrow</label>
                    <input
                      className={inputCls}
                      value={draft.bio.featured.label}
                      onChange={e =>
                        mutate(prev => ({
                          ...prev,
                          bio: {
                            ...prev.bio,
                            featured: { ...prev.bio.featured, label: e.target.value }
                          }
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Target Section</label>
                    <input
                      className={inputCls}
                      value={draft.bio.featured.targetSection}
                      onChange={e =>
                        mutate(prev => ({
                          ...prev,
                          bio: {
                            ...prev.bio,
                            featured: { ...prev.bio.featured, targetSection: e.target.value }
                          }
                        }))
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Product Title</label>
                  <input
                    className={inputCls}
                    value={draft.bio.featured.title}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        bio: {
                          ...prev.bio,
                          featured: { ...prev.bio.featured, title: e.target.value }
                        }
                      }))
                    }
                  />
                </div>
              </div>

              <div className={cardCls}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                    Hero Showcase Panel
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      mutate(prev => ({
                        ...prev,
                        bio: {
                          ...prev.bio,
                          showcase: {
                            ...prev.bio.showcase,
                            visible: !prev.bio.showcase.visible
                          }
                        }
                      }))
                    }
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                      draft.bio.showcase.visible
                        ? 'bg-[#22c55e]/15 border-[#22c55e]/40 text-[#86efac]'
                        : 'bg-white/[0.04] border-white/[0.1] text-[#9a9aa6]'
                    }`}
                  >
                    {draft.bio.showcase.visible ? 'Visible' : 'Hidden'}
                  </button>
                </div>
                <div>
                  <label className={labelCls}>Tagline Lead</label>
                  <input
                    className={inputCls}
                    value={draft.bio.showcase.taglineLead}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        bio: {
                          ...prev.bio,
                          showcase: { ...prev.bio.showcase, taglineLead: e.target.value }
                        }
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Gold Accent Phrase</label>
                  <input
                    className={inputCls}
                    value={draft.bio.showcase.taglineAccent}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        bio: {
                          ...prev.bio,
                          showcase: { ...prev.bio.showcase, taglineAccent: e.target.value }
                        }
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Primary Button Label</label>
                  <input
                    className={inputCls}
                    value={draft.bio.showcase.ctaLabel}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        bio: {
                          ...prev.bio,
                          showcase: { ...prev.bio.showcase, ctaLabel: e.target.value }
                        }
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================== OFFERS ===================== */}
        {section === 'masterkit' && (
          <div className="space-y-5">
            <div className={cardCls}>
              <div>
                <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                  Offer type &amp; tab label
                </h2>
                <p className="text-xs text-[#9a9aa6] mt-0.5">
                  Define what type of offer this tab showcases and customize its navigation label.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelCls}>Navigation tab label</label>
                  <input
                    className={inputCls}
                    maxLength={24}
                    placeholder="Offers"
                    value={draft.masterkit.tabLabel}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        masterkit: { ...prev.masterkit, tabLabel: e.target.value }
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Offer type</label>
                  <select
                    className={inputCls}
                    value={draft.masterkit.offerType}
                    onChange={e => {
                      const nextType = e.target.value as OfferType;
                      const option = OFFER_TYPE_OPTIONS.find(o => o.id === nextType);
                      mutate(prev => ({
                        ...prev,
                        masterkit: {
                          ...prev.masterkit,
                          offerType: nextType,
                          kicker: option && nextType !== 'custom' ? option.defaultKicker : prev.masterkit.kicker
                        }
                      }));
                    }}
                  >
                    {OFFER_TYPE_OPTIONS.map(option => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="text-xs text-[#8a8a96]">
                {OFFER_TYPE_OPTIONS.find(o => o.id === draft.masterkit.offerType)?.description}
              </p>
            </div>

            <div className={cardCls}>
              <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                Offers Hero
              </h2>
              <ImageField
                label="Hero Poster Image"
                value={draft.masterkit.posterUrl}
                onChange={url =>
                  mutate(prev => ({
                    ...prev,
                    masterkit: { ...prev.masterkit, posterUrl: url }
                  }))
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelCls}>Kicker</label>
                  <input
                    className={inputCls}
                    value={draft.masterkit.kicker}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        masterkit: { ...prev.masterkit, kicker: e.target.value }
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Headline Accent (red)</label>
                  <input
                    className={inputCls}
                    value={draft.masterkit.headlineAccent}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        masterkit: { ...prev.masterkit, headlineAccent: e.target.value }
                      }))
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Headline</label>
                  <input
                    className={inputCls}
                    value={draft.masterkit.headline}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        masterkit: { ...prev.masterkit, headline: e.target.value }
                      }))
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Description</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={draft.masterkit.description}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        masterkit: { ...prev.masterkit, description: e.target.value }
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Primary Button</label>
                  <input
                    className={inputCls}
                    value={draft.masterkit.primaryCta}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        masterkit: { ...prev.masterkit, primaryCta: e.target.value }
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Secondary Button</label>
                  <input
                    className={inputCls}
                    value={draft.masterkit.secondaryCta}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        masterkit: { ...prev.masterkit, secondaryCta: e.target.value }
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <div className={cardCls}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                  Pricing Offers ({draft.masterkit.offers.length}/{SITE_CONFIG_BOUNDS.offers})
                </h2>
                <button
                  type="button"
                  disabled={draft.masterkit.offers.length >= SITE_CONFIG_BOUNDS.offers}
                  onClick={() =>
                    mutate(prev => ({
                      ...prev,
                      masterkit: {
                        ...prev.masterkit,
                        offers: [
                          ...prev.masterkit.offers,
                          {
                            id: `offer-${Date.now()}`,
                            title: 'New Offer',
                            price: '$49',
                            oldPrice: '',
                            description: 'Short offer summary.',
                            ctaLabel: 'Get Started',
                            url: 'https://selar.com',
                            featured: false
                          }
                        ]
                      }
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12] hover:border-[#ff1717] text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" /> Add offer
                </button>
              </div>
              <div className="space-y-3">
                {draft.masterkit.offers.map((offer, idx) => (
                  <div
                    key={offer.id}
                    className="rounded-xl bg-[#09090d] border border-white/[0.08] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs text-[#ffcc00] font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={offer.featured}
                          onChange={e => updateOffer(idx, { featured: e.target.checked })}
                        />
                        Best value highlight
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          mutate(prev => ({
                            ...prev,
                            masterkit: {
                              ...prev.masterkit,
                              offers: prev.masterkit.offers.filter((_, i) => i !== idx)
                            }
                          }))
                        }
                        className="p-1 rounded hover:bg-[#ff1717]/20 text-[#ff6b6b] cursor-pointer"
                        aria-label="Remove offer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        className={`${inputCls} sm:col-span-1`}
                        placeholder="Title"
                        value={offer.title}
                        onChange={e => updateOffer(idx, { title: e.target.value })}
                      />
                      <input
                        className={inputCls}
                        placeholder="Price (e.g. $49)"
                        value={offer.price}
                        onChange={e => updateOffer(idx, { price: e.target.value })}
                      />
                      <input
                        className={inputCls}
                        placeholder="Old price (optional)"
                        value={offer.oldPrice}
                        onChange={e => updateOffer(idx, { oldPrice: e.target.value })}
                      />
                      <textarea
                        rows={2}
                        className={`${inputCls} sm:col-span-3`}
                        placeholder="Description"
                        value={offer.description}
                        onChange={e => updateOffer(idx, { description: e.target.value })}
                      />
                      <input
                        className={inputCls}
                        placeholder="Button label"
                        value={offer.ctaLabel}
                        onChange={e => updateOffer(idx, { ctaLabel: e.target.value })}
                      />
                      <input
                        className={`${inputCls} sm:col-span-2`}
                        placeholder="Checkout URL"
                        value={offer.url}
                        onChange={e => updateOffer(idx, { url: e.target.value })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={cardCls}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                  FAQs ({draft.masterkit.faqs.length}/{SITE_CONFIG_BOUNDS.faqs})
                </h2>
                <button
                  type="button"
                  disabled={draft.masterkit.faqs.length >= SITE_CONFIG_BOUNDS.faqs}
                  onClick={() =>
                    mutate(prev => ({
                      ...prev,
                      masterkit: {
                        ...prev.masterkit,
                        faqs: [...prev.masterkit.faqs, { q: 'New question?', a: 'Answer here.' }]
                      }
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12] hover:border-[#ff1717] text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" /> Add FAQ
                </button>
              </div>
              <div className="space-y-3">
                {draft.masterkit.faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#09090d] border border-white/[0.08] p-3.5 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        className={inputCls}
                        placeholder="Question"
                        value={faq.q}
                        onChange={e => updateFaq(idx, { q: e.target.value })}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          mutate(prev => ({
                            ...prev,
                            masterkit: {
                              ...prev.masterkit,
                              faqs: prev.masterkit.faqs.filter((_, i) => i !== idx)
                            }
                          }))
                        }
                        className="p-2 rounded hover:bg-[#ff1717]/20 text-[#ff6b6b] cursor-pointer shrink-0"
                        aria-label="Remove FAQ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      className={inputCls}
                      placeholder="Answer"
                      value={faq.a}
                      onChange={e => updateFaq(idx, { a: e.target.value })}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ===================== WEBSITE ===================== */}
        {section === 'website' && (
          <div className="space-y-5">
            <div className={cardCls}>
              <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                Website Hero
              </h2>
              <ImageField
                label="Hero Poster Image"
                value={draft.website.posterUrl}
                onChange={url =>
                  mutate(prev => ({
                    ...prev,
                    website: { ...prev.website, posterUrl: url }
                  }))
                }
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className={labelCls}>Availability Pill</label>
                  <input
                    className={inputCls}
                    value={draft.website.availability}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        website: { ...prev.website, availability: e.target.value }
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Headline</label>
                  <input
                    className={inputCls}
                    value={draft.website.headline}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        website: { ...prev.website, headline: e.target.value }
                      }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Headline Accent (red)</label>
                  <input
                    className={inputCls}
                    value={draft.website.headlineAccent}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        website: { ...prev.website, headlineAccent: e.target.value }
                      }))
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Intro Paragraph</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={draft.website.intro}
                    onChange={e =>
                      mutate(prev => ({
                        ...prev,
                        website: { ...prev.website, intro: e.target.value }
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            {/* Services */}
            <div className={cardCls}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                  Services ({draft.website.services.length}/{SITE_CONFIG_BOUNDS.services})
                </h2>
                <button
                  type="button"
                  disabled={draft.website.services.length >= SITE_CONFIG_BOUNDS.services}
                  onClick={() =>
                    mutate(prev => ({
                      ...prev,
                      website: {
                        ...prev.website,
                        services: [
                          ...prev.website.services,
                          { title: 'New Service', desc: 'Short description.' }
                        ]
                      }
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12] hover:border-[#ff1717] text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" /> Add service
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {draft.website.services.map((service, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#09090d] border border-white/[0.08] p-3.5 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        className={inputCls}
                        value={service.title}
                        onChange={e => updateService(idx, { title: e.target.value })}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          mutate(prev => ({
                            ...prev,
                            website: {
                              ...prev.website,
                              services: prev.website.services.filter((_, i) => i !== idx)
                            }
                          }))
                        }
                        className="p-2 rounded hover:bg-[#ff1717]/20 text-[#ff6b6b] cursor-pointer shrink-0"
                        aria-label="Remove service"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={service.desc}
                      onChange={e => updateService(idx, { desc: e.target.value })}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Projects */}
            <div className={cardCls}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                  Selected Work ({draft.website.projects.length}/{SITE_CONFIG_BOUNDS.projects})
                </h2>
                <button
                  type="button"
                  disabled={draft.website.projects.length >= SITE_CONFIG_BOUNDS.projects}
                  onClick={() =>
                    mutate(prev => ({
                      ...prev,
                      website: {
                        ...prev.website,
                        projects: [
                          ...prev.website.projects,
                          {
                            title: 'New Project',
                            category: 'Web Apps',
                            tag: 'Web App',
                            summary: 'Short project summary.',
                            outcome: 'Live product',
                            stack: ['React'],
                            url: 'https://',
                            domain: 'example.com',
                            image: '/assets/portfolio/linkhub.png',
                            imageAlt: 'Project preview'
                          }
                        ]
                      }
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12] hover:border-[#ff1717] text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" /> Add project
                </button>
              </div>
              <div className="space-y-3.5">
                {draft.website.projects.map((project, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#09090d] border border-white/[0.08] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#ffcc00]">
                        {project.title || `Project #${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          mutate(prev => ({
                            ...prev,
                            website: {
                              ...prev.website,
                              projects: prev.website.projects.filter((_, i) => i !== idx)
                            }
                          }))
                        }
                        className="p-1 rounded hover:bg-[#ff1717]/20 text-[#ff6b6b] cursor-pointer"
                        aria-label="Remove project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <ImageField
                      compact
                      label="Snapshot Image"
                      value={project.image}
                      onChange={url => updateProject(idx, { image: url })}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        className={inputCls}
                        placeholder="Title"
                        value={project.title}
                        onChange={e => updateProject(idx, { title: e.target.value })}
                      />
                      <select
                        className={inputCls}
                        value={project.category}
                        onChange={e =>
                          updateProject(idx, { category: e.target.value as ProjectCategory })
                        }
                      >
                        <option value="SaaS & OS">SaaS &amp; OS</option>
                        <option value="Web Apps">Web Apps</option>
                      </select>
                      <input
                        className={inputCls}
                        placeholder="Tag (e.g. E-Commerce OS)"
                        value={project.tag}
                        onChange={e => updateProject(idx, { tag: e.target.value })}
                      />
                      <input
                        className={inputCls}
                        placeholder="Live URL"
                        value={project.url}
                        onChange={e => updateProject(idx, { url: e.target.value })}
                      />
                      <input
                        className={inputCls}
                        placeholder="Display domain"
                        value={project.domain}
                        onChange={e => updateProject(idx, { domain: e.target.value })}
                      />
                      <input
                        className={inputCls}
                        placeholder="Outcome badge"
                        value={project.outcome}
                        onChange={e => updateProject(idx, { outcome: e.target.value })}
                      />
                      <input
                        className={`${inputCls} sm:col-span-3`}
                        placeholder="Stack tags (comma separated)"
                        value={project.stack.join(', ')}
                        onChange={e =>
                          updateProject(idx, {
                            stack: e.target.value
                              .split(',')
                              .map(s => s.trim())
                              .filter(Boolean)
                          })
                        }
                      />
                      <textarea
                        rows={2}
                        className={`${inputCls} sm:col-span-3`}
                        placeholder="Summary"
                        value={project.summary}
                        onChange={e => updateProject(idx, { summary: e.target.value })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Testimonials */}
            <div className={cardCls}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                  Testimonials ({draft.website.testimonials.length}/{SITE_CONFIG_BOUNDS.testimonials})
                </h2>
                <button
                  type="button"
                  disabled={draft.website.testimonials.length >= SITE_CONFIG_BOUNDS.testimonials}
                  onClick={() =>
                    mutate(prev => ({
                      ...prev,
                      website: {
                        ...prev.website,
                        testimonials: [
                          ...prev.website.testimonials,
                          { quote: 'Great experience.', author: 'Client Name', role: 'Founder' }
                        ]
                      }
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12] hover:border-[#ff1717] text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" /> Add testimonial
                </button>
              </div>
              <div className="space-y-3">
                {draft.website.testimonials.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#09090d] border border-white/[0.08] p-3.5 space-y-2.5"
                  >
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          mutate(prev => ({
                            ...prev,
                            website: {
                              ...prev.website,
                              testimonials: prev.website.testimonials.filter((_, i) => i !== idx)
                            }
                          }))
                        }
                        className="p-1 rounded hover:bg-[#ff1717]/20 text-[#ff6b6b] cursor-pointer"
                        aria-label="Remove testimonial"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      className={inputCls}
                      placeholder="Quote"
                      value={item.quote}
                      onChange={e => updateTestimonial(idx, { quote: e.target.value })}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        className={inputCls}
                        placeholder="Author"
                        value={item.author}
                        onChange={e => updateTestimonial(idx, { author: e.target.value })}
                      />
                      <input
                        className={inputCls}
                        placeholder="Role & City"
                        value={item.role}
                        onChange={e => updateTestimonial(idx, { role: e.target.value })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'branding' && (
          <BrandLogoProvider customLogoUrl={draft.branding.customLogoUrl}>
            <AdminBrandingSection
              branding={draft.branding}
              isPaidUser={isPaidUser}
              isAdmin={isAdmin}
              onChangeBranding={next => {
                mutate(prev => ({ ...prev, branding: next }));
                setStatus({
                  type: 'ok',
                  msg: next.inheritTheme
                    ? 'Custom logo & theme colors staged for Website and Offers. LynK Link in Bio stays default.'
                    : next.customLogoUrl
                    ? 'Custom logo staged for Website and Offers (default theme kept). Click Publish live to save.'
                    : 'Default LynK logo & theme restored in draft. Click Publish live to save.'
                });
              }}
              onRequestUpgrade={() => selectSection('masterkit')}
            />
          </BrandLogoProvider>
        )}

        {section === 'blocks' && (
          <BlocksBuilder
            blocks={draft.blocks}
            permissions={draft.permissions}
            onChangeBlocks={next => mutate(prev => ({ ...prev, blocks: next }))}
            onChangePermissions={next => mutate(prev => ({ ...prev, permissions: next }))}
            renderImagePicker={(label, value, onChange) => (
              <ImageField compact label={label} value={value} onChange={onChange} />
            )}
          />
        )}

        {section === 'qrcode' && (
          <AdminQRCodeSection
            displayName={draft.bio.displayName}
            brandName={draft.footer.copyrightName || draft.footer.creditName || 'LynK'}
            whatsappUrl={draft.bio.whatsappUrl}
          />
        )}

        {section === 'inbox' && <SubmissionsInbox />}

        {section === 'storefront' && user && (
          <AdminStorefrontSection
            websiteConfig={draft.website}
            onChangeWebsite={nextWebsite =>
              mutate(prev => ({ ...prev, website: nextWebsite }))
            }
            actorUid={user.uid}
            actorEmail={user.email || ''}
          />
        )}

        {section === 'orders' && user && (
          <AdminOrdersView actorUid={user.uid} actorEmail={user.email || ''} />
        )}
        {section === 'customers' && <AdminCustomersSection currentAdminUid={user?.uid} />}

        {section === 'profile' && user && (
          <ProfileSettings
            user={user}
            preferences={prefs}
            onChangePreferences={handleUpdatePrefs}
            onUserUpdated={() => onUserUpdated?.()}
            onSignedOut={onClose}
          />
        )}
        </div>
      </div>
    </div>
  );
}
