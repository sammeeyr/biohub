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
  Image as ImageIcon,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload
} from 'lucide-react';
import { User } from 'firebase/auth';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';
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
import { BioHubWordmark } from './BioHubLogo';

type AdminSection = 'tabs' | 'bio' | 'masterkit' | 'website';

interface AdminPanelProps {
  config: SiteConfig;
  hasLiveDoc: boolean;
  lastSyncedAt: Date | null;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  onPublish: (next: SiteConfig) => Promise<void>;
  onOpenAuth: (mode: 'login' | 'signup') => void;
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
  onPublish,
  onOpenAuth,
  onClose
}: AdminPanelProps) {
  const [section, setSection] = useState<AdminSection>('tabs');
  const [draft, setDraft] = useState<SiteConfig>(() => cloneConfig(config));
  const [dirty, setDirty] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    if (!dirty) {
      setDraft(cloneConfig(config));
    }
  }, [config, dirty]);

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
              : 'Sign in with a verified admin account to open the BioHub back office.'}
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

  const navItems: { key: AdminSection; label: string }[] = [
    { key: 'tabs', label: 'Tabs & Footer' },
    { key: 'bio', label: 'BioHub' },
    { key: 'masterkit', label: 'Masterkit' },
    { key: 'website', label: 'Website' }
  ];

  const tabMeta: { key: TabKey; label: string; desc: string }[] = [
    { key: 'bio', label: 'Links (BioHub)', desc: 'Profile card, quick links & brand showcase.' },
    { key: 'main', label: 'Masterkit', desc: 'Security audit score, offers & FAQ page.' },
    { key: 'website', label: 'Website', desc: 'Services, live project snapshots & testimonials.' }
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] pb-20 animate-view-morph">
      {/* Compact Sticky Back-Office Action Bar */}
      <div className="sticky top-16 z-40 bg-[#07070a]/95 backdrop-blur-xl border-b border-white/[0.08]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#b8b8c2] hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Site</span>
            </button>
            <span className="h-4 w-px bg-white/15" aria-hidden="true" />
            <BioHubWordmark size="xs" withIcon />
            <span className="text-xs font-bold uppercase tracking-wider text-white/90">
              Admin
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                dirty
                  ? 'bg-[#ffcc00]/15 border-[#ffcc00]/50 text-[#ffcc00]'
                  : 'bg-[#22c55e]/15 border-[#22c55e]/40 text-[#86efac]'
              }`}
            >
              {dirty ? 'Unsaved draft' : hasLiveDoc ? 'Live' : 'Defaults'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {dirty && (
              <button
                type="button"
                onClick={handleDiscard}
                disabled={publishing}
                className="px-3 py-1.5 rounded-full border border-white/[0.12] text-xs font-semibold text-[#b8b8c2] hover:text-white cursor-pointer disabled:opacity-50"
              >
                Discard
              </button>
            )}
            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing || !dirty}
              className="biohub-cta-glow inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold text-white cursor-pointer disabled:opacity-45 disabled:shadow-none"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{publishing ? 'Publishing…' : 'Publish Live'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
        {/* Inline Status Banner */}
        {status && (
          <div
            role={status.type === 'error' ? 'alert' : 'status'}
            className={`rounded-xl border px-4 py-3 flex items-center gap-2.5 text-xs ${
              status.type === 'ok'
                ? 'bg-[#22c55e]/10 border-[#22c55e]/40 text-[#bbf7d0]'
                : 'bg-[#ff1717]/10 border-[#ff1717]/45 text-[#ffd2d2]'
            }`}
          >
            {status.type === 'ok' ? (
              <CheckCircle className="w-4 h-4 text-[#22c55e] shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-[#ff3b3b] shrink-0" />
            )}
            <span>{status.msg}</span>
          </div>
        )}

        {/* Section Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
            {navItems.map(item => (
              <button
                key={item.key}
                type="button"
                onClick={() => setSection(item.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  section === item.key
                    ? 'bg-[#ff1717] text-white shadow-[0_0_16px_rgba(255,23,23,0.4)]'
                    : 'text-[#a8a8b3] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[#8a8a96]">
            {lastSyncedAt && (
              <span>Synced {lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            )}
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1 text-[#b8b8c2] hover:text-[#ffcc00] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset defaults</span>
            </button>
          </div>
        </div>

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
                        <option value="section">Masterkit Section (offers/score)</option>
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

        {/* ===================== MASTERKIT ===================== */}
        {section === 'masterkit' && (
          <div className="space-y-5">
            <div className={cardCls}>
              <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
                Masterkit Hero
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
      </div>
    </div>
  );
}
