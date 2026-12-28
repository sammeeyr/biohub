/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle,
  Copy,
  Crop,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  Plus,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Store,
  Trash2,
  Upload,
  User as UserIcon,
  X
} from 'lucide-react';
import { User } from 'firebase/auth';
import { BioLinkItem, SiteConfig } from './siteConfig';
import {
  BIO_TEMPLATES,
  BioOrganicTheme,
  BioTemplateId,
  HUB_CATEGORIES,
  HubCategory,
  ORGANIC_THEME_PRESETS,
  normalizeBioOrganicTheme
} from './bioTemplates';
import BioCardRenderer from './BioCardRenderer';
import { isSafeAvatarUrl } from './AvatarCropModal';
import {
  PUBLIC_HANDLE_DOMAIN,
  getLiveHandleUrl,
  getPreviewHandleLabel,
  normalizeHandle,
  validateHandle
} from './handleUtils';
import {
  GOAL_OPTIONS,
  OnboardingGoalId,
  applyCleanTemplateToBio,
  getGoalOption
} from './onboardingUtils';

export type WizardStep = 0 | 1 | 2 | 3;

interface AvailabilityState {
  status: 'idle' | 'checking' | 'available' | 'yours' | 'taken' | 'invalid';
  message: string;
}

interface OnboardingWizardProps {
  user: User;
  handleInput: string;
  onHandleChange: (next: string) => void;
  availability: AvailabilityState;
  savedHandle: string;
  published: boolean;
  onPublishedChange: (next: boolean) => void;
  storeEnabled: boolean;
  onStoreEnabledChange: (next: boolean) => void;
  bookingEnabled: boolean;
  onBookingEnabledChange: (next: boolean) => void;
  bio: SiteConfig['bio'];
  onBioChange: React.Dispatch<React.SetStateAction<SiteConfig['bio']>>;
  selectedGoal: OnboardingGoalId;
  onGoalChange: (goal: OnboardingGoalId) => void;
  initialStep?: number;
  onStepChange: (step: WizardStep) => void;
  saving: boolean;
  statusMsg: { type: 'ok' | 'err'; text: string } | null;
  onPublish: () => Promise<boolean>;
  onSkip: () => void;
  onPickAvatarFile: () => void;
  onCropExistingAvatar: () => void;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<void>;
  checkingVerify: boolean;
  verifyMsg: string | null;
  verifyError: string | null;
  socialIcons: {
    tiktok: React.ReactNode;
    instagram: React.ReactNode;
    whatsapp: React.ReactNode;
    whatsappLarge: React.ReactNode;
    github: React.ReactNode;
  };
  onOpenLiveHandle: (handle: string) => void;
  onNavigateBackOfficeTab: (tab: 'overview' | 'page' | 'storefront' | 'bookings' | 'qrcode') => void;
}

const STEPS: { title: string; subtitle: string }[] = [
  { title: 'Profile & Handle', subtitle: 'Confirm your details and claim your URL' },
  { title: 'Goal & Template', subtitle: 'Pick a clean-slate design tailored to you' },
  { title: 'Links & Tools', subtitle: 'Add starter links, socials, booking or shop' },
  { title: 'Review & Launch', subtitle: 'Publish your page and share it anywhere' }
];

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-[#07070b] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#5f5f6d] transition-colors';
const labelCls = 'block text-xs font-medium text-[#b4b4c0] mb-1.5';

export default function OnboardingWizard({
  user,
  handleInput,
  onHandleChange,
  availability,
  savedHandle,
  published,
  onPublishedChange,
  storeEnabled,
  onStoreEnabledChange,
  bookingEnabled,
  onBookingEnabledChange,
  bio,
  onBioChange,
  selectedGoal,
  onGoalChange,
  initialStep = 0,
  onStepChange,
  saving,
  statusMsg,
  onPublish,
  onSkip,
  onPickAvatarFile,
  onCropExistingAvatar,
  onResendVerification,
  onRefreshVerification,
  checkingVerify,
  verifyMsg,
  verifyError,
  socialIcons,
  onOpenLiveHandle,
  onNavigateBackOfficeTab
}: OnboardingWizardProps) {
  const safeInitial = Math.min(3, Math.max(0, initialStep)) as WizardStep;
  const [step, setStep] = useState<WizardStep>(safeInitial);
  const [templateHubFilter, setTemplateHubFilter] = useState<'recommended' | 'all' | HubCategory>(
    'recommended'
  );
  const [launchedHandle, setLaunchedHandle] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  const activeGoal = useMemo(
    () => getGoalOption(selectedGoal) || GOAL_OPTIONS[1],
    [selectedGoal]
  );

  const visibleTemplates = useMemo(() => {
    if (templateHubFilter === 'all') return BIO_TEMPLATES;
    if (templateHubFilter === 'recommended') {
      const matching = BIO_TEMPLATES.filter(t => t.hub === activeGoal.hub);
      return matching.length > 0 ? matching : BIO_TEMPLATES.slice(0, 6);
    }
    return BIO_TEMPLATES.filter(t => t.hub === templateHubFilter);
  }, [templateHubFilter, activeGoal.hub]);

  const activeTemplate = useMemo(
    () => BIO_TEMPLATES.find(t => t.id === bio.templateId) || BIO_TEMPLATES[0],
    [bio.templateId]
  );

  const roleParts = useMemo(
    () =>
      (bio.roles || '')
        .split(/[·•|]/)
        .map(s => s.trim())
        .filter(Boolean),
    [bio.roles]
  );

  const goToStep = (next: WizardStep) => {
    setStepError(null);
    setStep(next);
    onStepChange(next);
  };

  const handleSelectGoal = (goalId: OnboardingGoalId) => {
    const goal = getGoalOption(goalId);
    if (!goal) return;
    onGoalChange(goalId);
    setTemplateHubFilter('recommended');
    onStoreEnabledChange(goal.suggestStore);
    onBookingEnabledChange(goal.suggestBooking);
    onBioChange(prev =>
      applyCleanTemplateToBio(prev, goal.defaultTemplateId, {
        goalId: goal.id,
        replaceStarterCopy: true,
        replaceStarterLinks: true,
        organicPaletteId: goal.defaultOrganicPalette,
        forceCleanBanner: true
      })
    );
  };

  const handleSelectTemplate = (templateId: BioTemplateId) => {
    onBioChange(prev =>
      applyCleanTemplateToBio(prev, templateId, {
        goalId: selectedGoal,
        replaceStarterCopy: false,
        replaceStarterLinks: false
      })
    );
  };

  const updateOrganicTheme = (patch: Partial<BioOrganicTheme>) => {
    onBioChange(prev => ({
      ...prev,
      organicTheme: {
        ...normalizeBioOrganicTheme(prev.organicTheme),
        ...patch
      }
    }));
  };

  const updateLink = (idx: number, patch: Partial<BioLinkItem>) => {
    onBioChange(prev => ({
      ...prev,
      links: prev.links.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    }));
  };

  const addLink = () => {
    if (bio.links.length >= 12) return;
    onBioChange(prev => ({
      ...prev,
      links: [
        ...prev.links,
        {
          id: `link-${Date.now()}`,
          title: '',
          subtitle: '',
          targetType: 'url',
          targetValue: ''
        }
      ]
    }));
  };

  const removeLink = (idx: number) => {
    onBioChange(prev => ({
      ...prev,
      links: prev.links.filter((_, i) => i !== idx)
    }));
  };

  const handleNext = () => {
    setStepError(null);
    if (step === 0) {
      const nameClean = (bio.displayName || '').trim();
      if (nameClean.length < 2) {
        setStepError('Enter your name or brand name to continue.');
        return;
      }
      const hCheck = validateHandle(handleInput);
      if (!hCheck.valid) {
        setStepError(hCheck.error || 'Choose a valid handle (3–30 letters, numbers, - or _).');
        return;
      }
      if (availability.status === 'taken') {
        setStepError('That handle is already claimed. Pick an available username.');
        return;
      }
      goToStep(1);
      return;
    }
    if (step < 3) {
      goToStep((step + 1) as WizardStep);
    }
  };

  const handleLaunchClick = async () => {
    setStepError(null);
    const hCheck = validateHandle(handleInput);
    if (!hCheck.valid) {
      goToStep(0);
      setStepError(hCheck.error || 'Pick a valid handle first.');
      return;
    }
    if (availability.status === 'taken') {
      goToStep(0);
      setStepError('That handle is already taken. Try a different username.');
      return;
    }
    const ok = await onPublish();
    if (ok) {
      setLaunchedHandle(hCheck.handle);
    }
  };

  const handleCopyLaunchedUrl = async () => {
    const target = launchedHandle || savedHandle || normalizeHandle(handleInput);
    if (!target) return;
    try {
      await navigator.clipboard.writeText(getLiveHandleUrl(target));
    } catch {
      // Ignore clipboard failures
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const filledLinksCount = bio.links.filter(l => Boolean(l.targetValue?.trim())).length;
  const activeAvatar = (bio.avatarUrl || '').trim();

  // Completion Screen
  if (launchedHandle) {
    const liveUrl = getLiveHandleUrl(launchedHandle);
    return (
      <section className="rounded-2xl bg-[#0e0e14] border border-white/[0.08] p-6 sm:p-8 space-y-7">
        <div className="max-w-2xl space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-300">
            <CheckCircle className="w-6 h-6" />
          </div>
          <h2 className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {published ? 'Your LynK page is live' : 'Your LynK page draft is saved'}
          </h2>
          <p className="text-sm text-[#a8a8b5] leading-relaxed">
            {published
              ? 'Everything is ready to share. Copy your link below or jump straight into adding bookings, products, or extra links.'
              : 'Your handle is reserved and your setup is saved. Publish whenever you are ready from Page & Handle.'}
          </p>
        </div>

        {/* Share bar */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 rounded-xl bg-[#07070b] border border-white/[0.09]">
          <div className="flex-1 min-w-0">
            <div className="text-[11px] text-[#8a8a96]">Your personal URL</div>
            <div className="text-sm font-semibold text-white truncate">{liveUrl}</div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopyLaunchedUrl()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy link'}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenLiveHandle(launchedHandle)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open live page</span>
            </button>
          </div>
        </div>

        {/* Next Quick Actions */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-[#b4b4c0]">Recommended next steps</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                tab: 'page' as const,
                icon: Link2,
                title: 'Refine links & design',
                desc: 'Add more links, socials, or customize copy.'
              },
              {
                tab: 'bookings' as const,
                icon: Calendar,
                title: 'Set up bookings',
                desc: 'Add services, staff, and open hours.'
              },
              {
                tab: 'storefront' as const,
                icon: ShoppingBag,
                title: 'Add storefront items',
                desc: 'List digital or physical products.'
              },
              {
                tab: 'qrcode' as const,
                icon: QrCode,
                title: 'Download QR code',
                desc: 'Print or share your scannable code.'
              }
            ].map(action => {
              const Icon = action.icon;
              return (
                <button
                  key={action.tab}
                  type="button"
                  onClick={() => onNavigateBackOfficeTab(action.tab)}
                  className="p-4 rounded-xl bg-[#07070b] hover:bg-white/[0.05] border border-white/[0.08] text-left transition-colors cursor-pointer space-y-2"
                >
                  <span className="w-9 h-9 rounded-lg bg-white/[0.06] flex items-center justify-center">
                    <Icon className="w-4 h-4 text-[#ff3b3b]" />
                  </span>
                  <div className="text-sm font-semibold text-white">{action.title}</div>
                  <div className="text-xs text-[#8a8a96] leading-relaxed">{action.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-white/[0.07] flex justify-end">
          <button
            type="button"
            onClick={() => onNavigateBackOfficeTab('overview')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#0a0a0f] hover:bg-white/90 text-xs font-bold cursor-pointer"
          >
            <span>Go to Back Office overview</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="New account setup wizard"
      className="rounded-2xl bg-[#0e0e14] border border-white/[0.08] overflow-hidden"
    >
      {/* Top Wizard Header */}
      <div className="px-5 sm:px-6 py-4 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <h2 className="font-['Bricolage_Grotesque',sans-serif] text-lg sm:text-xl font-bold text-white">
            Set up your LynK page
          </h2>
          <p className="text-xs text-[#9a9aa6]">
            Step {step + 1} of {STEPS.length} — {STEPS[step].subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="inline-flex items-center gap-1.5 self-start sm:self-center px-3 py-1.5 rounded-lg text-xs font-medium text-[#9a9aa6] hover:text-white hover:bg-white/[0.06] cursor-pointer"
        >
          <span>Skip to Back Office</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Stepper Bar */}
      <div className="px-5 sm:px-6 py-3 bg-[#09090f] border-b border-white/[0.06] overflow-x-auto [scrollbar-width:none]">
        <div className="flex items-center gap-2 min-w-max">
          {STEPS.map((item, idx) => {
            const isActive = step === idx;
            const isDone = idx < step;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => {
                  if (idx <= step || idx === step + 1) {
                    if (idx > step && step === 0) {
                      handleNext();
                    } else {
                      goToStep(idx as WizardStep);
                    }
                  }
                }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#0a0a0f]'
                    : isDone
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-[#8a8a96] hover:text-white'
                }`}
              >
                <span className="tabular-nums">
                  {isDone ? <Check className="w-3.5 h-3.5" /> : `${idx + 1}.`}
                </span>
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Body Grid */}
      <div className="p-5 sm:p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-5">
          {step === 0 && (
            <div className="space-y-5">
              {/* Avatar Row */}
              <div className="flex flex-wrap items-center gap-4 p-4 rounded-xl bg-[#07070b] border border-white/[0.07]">
                <div className="w-16 h-16 rounded-2xl bg-[#16161f] border border-white/[0.1] overflow-hidden flex items-center justify-center shrink-0">
                  {activeAvatar && isSafeAvatarUrl(activeAvatar) ? (
                    <img
                      src={activeAvatar}
                      alt={bio.displayName || 'Profile preview'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserIcon className="w-6 h-6 text-[#6f6f7d]" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="text-xs font-semibold text-white">Profile photo or logo</div>
                  <p className="text-[11px] text-[#8a8a96]">
                    Optional. Upload a clear photo or brand mark to personalize your page.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={onPickAvatarFile}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-[11px] font-semibold text-white cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload photo</span>
                    </button>
                    {activeAvatar && (
                      <>
                        <button
                          type="button"
                          onClick={onCropExistingAvatar}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.11] text-[11px] font-semibold text-[#d4d4df] cursor-pointer"
                        >
                          <Crop className="w-3.5 h-3.5" />
                          <span>Crop</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onBioChange(prev => ({ ...prev, avatarUrl: '' }))}
                          className="px-3 py-1.5 rounded-lg text-[11px] font-medium text-[#9a9aa6] hover:text-red-300 cursor-pointer"
                        >
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Handle Field */}
              <div>
                <label className={labelCls}>Your LynK handle</label>
                <div className="flex items-center rounded-xl bg-[#07070b] border border-white/[0.12] focus-within:border-[#ff1717] overflow-hidden">
                  <span className="pl-3.5 pr-1 text-sm text-[#8a8a96] select-none whitespace-nowrap">
                    {PUBLIC_HANDLE_DOMAIN}/
                  </span>
                  <input
                    maxLength={30}
                    value={handleInput}
                    onChange={e => onHandleChange(normalizeHandle(e.target.value))}
                    placeholder="yourname"
                    className="flex-1 py-2.5 pr-3.5 bg-transparent text-sm text-white font-medium focus:outline-none placeholder:text-[#555562]"
                  />
                </div>
                {availability.message && (
                  <p
                    className={`mt-1.5 text-xs ${
                      availability.status === 'available' || availability.status === 'yours'
                        ? 'text-emerald-400'
                        : availability.status === 'checking'
                        ? 'text-[#9a9aa6]'
                        : 'text-red-400'
                    }`}
                  >
                    {availability.message}
                  </p>
                )}
              </div>

              {/* Name & Roles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Display name or brand</label>
                  <input
                    maxLength={80}
                    value={bio.displayName}
                    onChange={e => onBioChange(prev => ({ ...prev, displayName: e.target.value }))}
                    placeholder="e.g. Maya Studio"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Role or headline</label>
                  <input
                    maxLength={120}
                    value={bio.roles}
                    onChange={e => onBioChange(prev => ({ ...prev, roles: e.target.value }))}
                    placeholder="e.g. Spa · Skincare · Wellness"
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Short bio</label>
                <textarea
                  rows={2}
                  maxLength={220}
                  value={bio.tagline}
                  onChange={e => onBioChange(prev => ({ ...prev, tagline: e.target.value }))}
                  placeholder="Tell visitors what you offer in one or two sentences."
                  className={inputCls}
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              {/* Goal Selection */}
              <div className="space-y-2.5">
                <div className={labelCls}>What best describes your page?</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {GOAL_OPTIONS.map(goal => {
                    const active = selectedGoal === goal.id;
                    return (
                      <button
                        key={goal.id}
                        type="button"
                        onClick={() => handleSelectGoal(goal.id)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#ff1717]/12 border-[#ff1717] text-white'
                            : 'bg-[#07070b] border-white/[0.08] text-[#b4b4c0] hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold">{goal.label}</span>
                          {active && <Check className="w-3.5 h-3.5 text-[#ff3b3b] shrink-0" />}
                        </div>
                        <div className="text-[11px] text-[#8a8a96] mt-0.5 leading-snug">
                          {goal.shortDesc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clean-Slate Template Picker */}
              <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-white">
                    Choose a template ({visibleTemplates.length})
                  </div>
                  <span className="text-[11px] text-[#8a8a96]">{activeTemplate.name}</span>
                </div>

                <div
                  role="tablist"
                  aria-label="Onboarding template categories"
                  className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={templateHubFilter === 'recommended'}
                    onClick={() => setTemplateHubFilter('recommended')}
                    className={`px-3 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      templateHubFilter === 'recommended'
                        ? 'bg-white text-[#0a0a0f] border-white'
                        : 'bg-[#07070b] text-[#9a9aa6] border-white/[0.08] hover:text-white'
                    }`}
                  >
                    Recommended
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={templateHubFilter === 'all'}
                    onClick={() => setTemplateHubFilter('all')}
                    className={`px-3 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      templateHubFilter === 'all'
                        ? 'bg-white text-[#0a0a0f] border-white'
                        : 'bg-[#07070b] text-[#9a9aa6] border-white/[0.08] hover:text-white'
                    }`}
                  >
                    All ({BIO_TEMPLATES.length})
                  </button>
                  {HUB_CATEGORIES.map(hub => (
                    <button
                      key={hub.id}
                      type="button"
                      role="tab"
                      aria-selected={templateHubFilter === hub.id}
                      onClick={() => setTemplateHubFilter(hub.id)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                        templateHubFilter === hub.id
                          ? 'bg-white text-[#0a0a0f] border-white'
                          : 'bg-[#07070b] text-[#9a9aa6] border-white/[0.08] hover:text-white'
                      }`}
                    >
                      {hub.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {visibleTemplates.map(tpl => {
                    const active = bio.templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectTemplate(tpl.id)}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#ff1717]/15 border-[#ff1717] text-white'
                            : 'bg-[#07070b] border-white/[0.08] text-[#b4b4c0] hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-3 h-3 rounded-full shrink-0 border border-white/20"
                            style={{
                              background: `linear-gradient(135deg, ${tpl.preview.bg} 48%, ${tpl.preview.accent} 48%)`
                            }}
                            aria-hidden="true"
                          />
                          <span className="text-xs font-semibold truncate">{tpl.name}</span>
                        </div>
                        <div className="text-[10px] text-[#8a8a96] truncate mt-0.5 pl-4">
                          {tpl.category}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Organic Palette Swatches when Health & Beauty template is active */}
              {activeTemplate.hub === 'HealthHub' && (
                <div className="space-y-2 pt-2 border-t border-white/[0.07]">
                  <div className={labelCls}>Organic color palette</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {ORGANIC_THEME_PRESETS.map(preset => {
                      const organic = normalizeBioOrganicTheme(bio.organicTheme);
                      const active = organic.paletteId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => updateOrganicTheme({ paletteId: preset.id })}
                          className={`rounded-xl p-2 border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                            active
                              ? 'border-white bg-white/[0.09] text-white'
                              : 'border-white/[0.08] bg-[#07070b] text-[#a8a8b5] hover:border-white/25'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full shrink-0 border border-white/20"
                            style={{
                              background: `linear-gradient(135deg, ${preset.bg} 48%, ${preset.accent} 48%)`
                            }}
                            aria-hidden="true"
                          />
                          <span className="text-[11px] font-semibold truncate">{preset.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              {/* Starter Links */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-white">
                      Starter links ({bio.links.length}/12)
                    </div>
                    <p className="text-[11px] text-[#8a8a96]">
                      Add URLs now or leave blank to finish later inside Back Office.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={bio.links.length >= 12}
                    onClick={addLink}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-[11px] font-semibold text-white cursor-pointer disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add link</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {bio.links.map((link, idx) => (
                    <div
                      key={link.id || idx}
                      className="rounded-xl bg-[#07070b] border border-white/[0.08] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#8a8a96]">
                          Link {idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeLink(idx)}
                          className="p-1 rounded text-[#8a8a96] hover:text-red-400 cursor-pointer"
                          aria-label={`Remove link ${idx + 1}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          maxLength={80}
                          value={link.title}
                          onChange={e => updateLink(idx, { title: e.target.value })}
                          placeholder="Button title"
                          className={`${inputCls} py-2 text-xs`}
                        />
                        <input
                          maxLength={120}
                          value={link.subtitle}
                          onChange={e => updateLink(idx, { subtitle: e.target.value })}
                          placeholder="Short description (optional)"
                          className={`${inputCls} py-2 text-xs`}
                        />
                      </div>
                      <input
                        maxLength={600}
                        value={link.targetValue}
                        onChange={e =>
                          updateLink(idx, { targetType: 'url', targetValue: e.target.value })
                        }
                        placeholder="https://your-link.com (optional now)"
                        className={`${inputCls} py-2 text-xs`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Optional WhatsApp & Socials */}
              <div className="space-y-3 pt-2 border-t border-white/[0.07]">
                <div className="text-xs font-semibold text-white">Direct contact (optional)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>WhatsApp link</label>
                    <input
                      maxLength={500}
                      value={bio.whatsappUrl}
                      onChange={e => onBioChange(prev => ({ ...prev, whatsappUrl: e.target.value }))}
                      placeholder="https://wa.me/yournumber"
                      className={`${inputCls} py-2 text-xs`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Instagram</label>
                    <input
                      maxLength={400}
                      value={bio.socials.instagram}
                      onChange={e =>
                        onBioChange(prev => ({
                          ...prev,
                          socials: { ...prev.socials, instagram: e.target.value }
                        }))
                      }
                      placeholder="https://instagram.com/yourhandle"
                      className={`${inputCls} py-2 text-xs`}
                    />
                  </div>
                </div>
              </div>

              {/* Built-in Tools Toggles */}
              <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
                <div className="text-xs font-semibold text-white">Optional built-in tabs</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    aria-pressed={bookingEnabled}
                    onClick={() => onBookingEnabledChange(!bookingEnabled)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                      bookingEnabled
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-white'
                        : 'bg-[#07070b] border-white/[0.08] text-[#b4b4c0] hover:border-white/25'
                    }`}
                  >
                    <Calendar className="w-4 h-4 mt-0.5 shrink-0 text-emerald-300" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">
                        Online Booking {bookingEnabled ? '· On' : '· Off'}
                      </div>
                      <div className="text-[11px] text-[#8a8a96] mt-0.5">
                        Let clients pick services, staff &amp; time slots.
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-pressed={storeEnabled}
                    onClick={() => onStoreEnabledChange(!storeEnabled)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                      storeEnabled
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-white'
                        : 'bg-[#07070b] border-white/[0.08] text-[#b4b4c0] hover:border-white/25'
                    }`}
                  >
                    <Store className="w-4 h-4 mt-0.5 shrink-0 text-[#ffcc00]" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">
                        Storefront Tab {storeEnabled ? '· On' : '· Off'}
                      </div>
                      <div className="text-[11px] text-[#8a8a96] mt-0.5">
                        Sell products or digital downloads from your page.
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              {/* Summary List */}
              <div className="rounded-xl bg-[#07070b] border border-white/[0.08] divide-y divide-white/[0.06]">
                {[
                  { label: 'Display name', value: bio.displayName || 'Not set' },
                  { label: 'Handle URL', value: getPreviewHandleLabel(handleInput) },
                  { label: 'Template', value: `${activeTemplate.name} (${activeGoal.label})` },
                  {
                    label: 'Starter links',
                    value: `${bio.links.length} listed (${filledLinksCount} with URL)`
                  },
                  {
                    label: 'Built-in tabs',
                    value:
                      [bookingEnabled ? 'Bookings' : '', storeEnabled ? 'Storefront' : '']
                        .filter(Boolean)
                        .join(' · ') || 'Links only (can turn on anytime)'
                  }
                ].map(row => (
                  <div key={row.label} className="px-4 py-3 flex items-center justify-between gap-4 text-xs">
                    <span className="text-[#8a8a96]">{row.label}</span>
                    <span className="text-white font-medium text-right truncate">{row.value}</span>
                  </div>
                ))}
              </div>

              {/* Publish Mode Toggle */}
              <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#07070b] border border-white/[0.08]">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-white">Visibility on launch</div>
                  <div className="text-[11px] text-[#8a8a96]">
                    {published
                      ? 'Anyone with your link can view your page immediately.'
                      : 'Reserve your handle privately as a draft first.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onPublishedChange(!published)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer shrink-0 ${
                    published
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-white/[0.05] border-white/[0.12] text-[#a8a8b5]'
                  }`}
                >
                  {published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{published ? 'Publish now' : 'Save as draft'}</span>
                </button>
              </div>

              {/* Email Verification Gate */}
              {!user.emailVerified && (
                <div className="rounded-xl bg-[#181307] border border-[#ffcc00]/40 p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-[#ffcc00]">
                    Verify your email to claim your handle
                  </div>
                  <p className="text-xs text-[#d4d4dc] leading-relaxed">
                    Your setup choices are saved safely. Confirm the link sent to{' '}
                    <strong className="text-white">{user.email}</strong>, then click &ldquo;I&apos;ve
                    verified&rdquo; to launch immediately.
                  </p>
                  {verifyMsg && <p className="text-xs text-emerald-300">{verifyMsg}</p>}
                  {verifyError && <p className="text-xs text-red-300">{verifyError}</p>}
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => void onResendVerification()}
                      className="px-3 py-1.5 rounded-lg border border-[#ffcc00]/50 text-xs font-semibold text-[#ffcc00] hover:bg-[#ffcc00]/10 cursor-pointer"
                    >
                      Resend email
                    </button>
                    <button
                      type="button"
                      disabled={checkingVerify}
                      onClick={() => void onRefreshVerification()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.12] hover:bg-white/[0.18] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${checkingVerify ? 'animate-spin' : ''}`} />
                      <span>I&apos;ve verified</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Error / Save Feedback */}
          {(stepError || statusMsg) && (
            <div
              role="alert"
              className={`rounded-xl border px-4 py-2.5 text-xs ${
                !stepError && statusMsg?.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                  : 'bg-red-500/10 border-red-500/35 text-red-200'
              }`}
            >
              {stepError || statusMsg?.text}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => goToStep((step - 1) as WizardStep)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-white cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-xs font-bold text-white cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving || !user.emailVerified}
                onClick={() => void handleLaunchClick()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-xs font-bold text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <CheckCircle className="w-4 h-4" />
                <span>
                  {saving
                    ? 'Launching…'
                    : published
                    ? 'Claim handle & launch page'
                    : 'Claim handle & save draft'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Live Preview Column */}
        <aside className="xl:col-span-5 xl:sticky xl:top-24 flex flex-col items-center gap-3">
          <div className="text-xs text-[#9a9aa6]">
            Live preview ·{' '}
            <span className="text-white">{getPreviewHandleLabel(handleInput)}</span>
          </div>
          <div className="w-full flex justify-center rounded-2xl bg-[#040406] border border-white/[0.08] p-4 sm:p-5">
            <BioCardRenderer
              bio={bio}
              isSignedIn
              copiedLink={false}
              roleParts={roleParts}
              socialIcons={socialIcons}
              onOpenAccount={() => {}}
              onShare={() => {}}
              onLinkClick={() => {}}
              onOpenFeatured={() => {}}
              getLinkIcon={() => <Link2 className="w-[17px] h-[17px] text-white" />}
            />
          </div>
        </aside>
      </div>
    </section>
  );
}
