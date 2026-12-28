/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Calendar,
  Check,
  CheckCircle,
  Copy,
  Crop,
  Crown,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Settings,
  Shield,
  ShoppingBag,
  Store,
  Trash2,
  Upload,
  User as UserIcon,
  X
} from 'lucide-react';
import {
  User,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  updateProfile
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import { auth, db, USER_CONSTRAINTS } from './firebase';
import { BioLinkItem, DEFAULT_SITE_CONFIG, SiteConfig } from './siteConfig';
import {
  BIO_TEMPLATES,
  BioOrganicTheme,
  BioTemplateId,
  HUB_CATEGORIES,
  HubCategory,
  ORGANIC_CORNER_OPTIONS,
  ORGANIC_FONT_OPTIONS,
  ORGANIC_THEME_PRESETS,
  normalizeBioOrganicTheme
} from './bioTemplates';
import BioCardRenderer from './BioCardRenderer';
import BioBannerControls from './BioBannerControls';
import AvatarCropModal, {
  isAuthSafePhotoUrl,
  isSafeAvatarUrl,
  readFileAsDataUrl,
  uploadOrCompressAvatar
} from './AvatarCropModal';
import AdminStorefrontSection from './AdminStorefrontSection';
import AdminOrdersView from './AdminOrdersView';
import AdminQRCodeSection from './AdminQRCodeSection';
import BackOfficeBookingsSection from './BackOfficeBookingsSection';
import { BioHubWordmark } from './BioHubLogo';
import {
  PUBLIC_HANDLE_DOMAIN,
  buildDefaultUserBio,
  checkHandleAvailability,
  getLiveHandleUrl,
  getPreviewHandleLabel,
  mergeUserBio,
  normalizeHandle,
  saveUserPageWithHandle
} from './handleUtils';
import OnboardingWizard, { WizardStep } from './OnboardingWizard';
import {
  GOAL_OPTIONS,
  OnboardingGoalId,
  applyCleanTemplateToBio,
  clearPendingRegistration,
  getGoalOption,
  loadPendingRegistration,
  loadUserOnboardingState,
  saveUserOnboardingState
} from './onboardingUtils';

export type BackOfficeTab =
  | 'overview'
  | 'page'
  | 'storefront'
  | 'bookings'
  | 'orders'
  | 'qrcode'
  | 'account';

interface UserPageStudioProps {
  user: User;
  initialHandle?: string;
  initialTab?: BackOfficeTab;
  isPaidUser?: boolean;
  isAdmin?: boolean;
  userPlan?: string;
  socialIcons: {
    tiktok: React.ReactNode;
    instagram: React.ReactNode;
    whatsapp: React.ReactNode;
    whatsappLarge: React.ReactNode;
    github: React.ReactNode;
  };
  onRequestUpgrade?: () => void;
  onOpenLiveHandle: (handle: string) => void;
  onOpenSiteAdmin?: () => void;
  onOpenSuperAdmin?: () => void;
  onUserUpdated?: () => void;
  onSignedOut?: () => void;
  onBack: () => void;
}

const cardCls = 'rounded-2xl bg-[#0e0e14] border border-white/[0.08] p-5 space-y-4';
const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-[#07070b] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#5f5f6d] transition-colors';
const labelCls = 'block text-xs font-medium text-[#b4b4c0] mb-1.5';

export default function UserPageStudio({
  user,
  initialHandle = '',
  initialTab = 'overview',
  isPaidUser = false,
  isAdmin = false,
  userPlan = 'free',
  socialIcons,
  onRequestUpgrade,
  onOpenLiveHandle,
  onOpenSiteAdmin,
  onOpenSuperAdmin,
  onUserUpdated,
  onSignedOut,
  onBack
}: UserPageStudioProps) {
  const [loading, setLoading] = useState(true);
  const [studioTab, setStudioTab] = useState<BackOfficeTab>(initialTab);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [savedHandle, setSavedHandle] = useState('');
  const [handleInput, setHandleInput] = useState(
    () =>
      normalizeHandle(
        initialHandle ||
          loadUserOnboardingState(user.uid)?.handle ||
          loadPendingRegistration()?.handle ||
          ''
      )
  );
  const [published, setPublished] = useState(true);
  const [storeEnabled, setStoreEnabled] = useState(false);
  const [bookingEnabled, setBookingEnabled] = useState(false);
  const [storeTitle, setStoreTitle] = useState('Shop');
  const [storeSubtitle, setStoreSubtitle] = useState('');
  const [bio, setBio] = useState<SiteConfig['bio']>(() => {
    const uState = loadUserOnboardingState(user.uid);
    const pending = loadPendingRegistration();
    const fallbackName =
      user.displayName?.trim() || uState?.fullName?.trim() || pending?.fullName?.trim() || '';
    const fallbackHandle = normalizeHandle(initialHandle || uState?.handle || pending?.handle || '');
    return buildDefaultUserBio(fallbackName, fallbackHandle);
  });
  const [templateFilter, setTemplateFilter] = useState<'all' | HubCategory>('all');
  const [selectedGoal, setSelectedGoal] = useState<OnboardingGoalId>(
    () => loadUserOnboardingState(user.uid)?.goal || loadPendingRegistration()?.goal || 'creator'
  );
  const [wizardStep, setWizardStep] = useState<WizardStep>(() => {
    const saved = loadUserOnboardingState(user.uid)?.wizardStep ?? 0;
    return Math.min(3, Math.max(0, saved)) as WizardStep;
  });
  const [wizardOpen, setWizardOpen] = useState(false);

  // Overview summary counts (bounded one-time reads, never real-time loops)
  const [productCount, setProductCount] = useState<number>(0);
  const [orderStats, setOrderStats] = useState<{ total: number; pending: number; paid: number }>({
    total: 0,
    pending: 0,
    paid: 0
  });
  const [statsLoaded, setStatsLoaded] = useState(false);

  const [availability, setAvailability] = useState<{
    status: 'idle' | 'checking' | 'available' | 'yours' | 'taken' | 'invalid';
    message: string;
  }>({ status: 'idle', message: '' });

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Email verification state
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [checkingVerify, setCheckingVerify] = useState(false);

  // Account & Plan form state
  const avatarFileRef = useRef<HTMLInputElement>(null);
  const bioAvatarFileRef = useRef<HTMLInputElement>(null);
  const [acctDisplayName, setAcctDisplayName] = useState(user.displayName ?? '');
  const [acctPhotoUrl, setAcctPhotoUrl] = useState(user.photoURL ?? '');
  const [cropState, setCropState] = useState<{
    open: boolean;
    source: string | null;
    target: 'account' | 'bio';
  }>({ open: false, source: null, target: 'account' });
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [requestingPro, setRequestingPro] = useState(false);
  const [proRequested, setProRequested] = useState(false);
  const [acctNotice, setAcctNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setAcctDisplayName(user.displayName ?? '');
  }, [user.uid, user.displayName]);

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  // Load existing user page + handle if already created; preserve registration info for new users
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [pageSnap, uSnap] = await Promise.all([
          getDoc(doc(db, 'userPages', user.uid)),
          user.emailVerified ? getDoc(doc(db, 'users', user.uid)) : Promise.resolve(null)
        ]);
        if (!active) return;

        const uData =
          uSnap && uSnap.exists()
            ? (uSnap.data() as { handle?: unknown; photoUrl?: unknown; displayName?: unknown })
            : null;
        const uState = loadUserOnboardingState(user.uid);
        const pending = loadPendingRegistration();

        const resolvedPhoto =
          (uData && typeof uData.photoUrl === 'string' && uData.photoUrl.trim()) ||
          user.photoURL ||
          '';
        if (resolvedPhoto) {
          setAcctPhotoUrl(resolvedPhoto);
        }

        const resolvedName =
          user.displayName?.trim() ||
          (uData && typeof uData.displayName === 'string' ? uData.displayName.trim() : '') ||
          uState?.fullName?.trim() ||
          pending?.fullName?.trim() ||
          '';

        if (resolvedName && !acctDisplayName.trim()) {
          setAcctDisplayName(resolvedName);
        }

        if (pageSnap.exists()) {
          const data = pageSnap.data() as Record<string, unknown>;
          const h = typeof data.handle === 'string' ? data.handle : '';
          setSavedHandle(h);
          setHandleInput(h);
          setPublished(data.published !== false);
          setStoreEnabled(Boolean(data.storeEnabled));
          setBookingEnabled(Boolean(data.bookingEnabled));
          setStoreTitle(
            typeof data.storeTitle === 'string' && data.storeTitle.trim() ? data.storeTitle : 'Shop'
          );
          setStoreSubtitle(typeof data.storeSubtitle === 'string' ? data.storeSubtitle : '');
          setBio(mergeUserBio(data.bio as Partial<SiteConfig['bio']>, resolvedName || h));
          setWizardOpen(false);
        } else {
          const targetHandle = normalizeHandle(
            (uData && typeof uData.handle === 'string' ? uData.handle : '') ||
              uState?.handle ||
              pending?.handle ||
              initialHandle
          );
          if (targetHandle) setHandleInput(targetHandle);

          const targetGoal: OnboardingGoalId = uState?.goal || pending?.goal || 'creator';
          setSelectedGoal(targetGoal);
          const goalOpt = getGoalOption(targetGoal) || GOAL_OPTIONS[1];

          const nextStore =
            uState?.storeEnabled !== undefined ? uState.storeEnabled : goalOpt.suggestStore;
          const nextBooking =
            uState?.bookingEnabled !== undefined ? uState.bookingEnabled : goalOpt.suggestBooking;
          setStoreEnabled(nextStore);
          setBookingEnabled(nextBooking);

          const baseBio = buildDefaultUserBio(resolvedName, targetHandle);
          const preferredTemplate = uState?.templateId || pending?.templateId || goalOpt.defaultTemplateId;
          const hydratedBio = applyCleanTemplateToBio(
            {
              ...baseBio,
              displayName: resolvedName || baseBio.displayName,
              avatarUrl: resolvedPhoto && isSafeAvatarUrl(resolvedPhoto) ? resolvedPhoto : '',
              roles: uState?.roles ?? pending?.roles ?? baseBio.roles,
              tagline: uState?.tagline ?? pending?.tagline ?? baseBio.tagline,
              whatsappUrl: uState?.whatsappUrl ?? pending?.whatsappUrl ?? ''
            },
            preferredTemplate,
            {
              goalId: targetGoal,
              replaceStarterCopy: !(uState?.roles || pending?.roles || uState?.tagline || pending?.tagline),
              replaceStarterLinks: true,
              organicPaletteId: goalOpt.defaultOrganicPalette,
              forceCleanBanner: true
            }
          );
          setBio(hydratedBio);

          const savedStep = uState?.wizardStep ?? 0;
          setWizardStep(Math.min(3, Math.max(0, savedStep)) as WizardStep);
          setWizardOpen(!uState?.wizardDismissed);
        }
      } catch {
        // Keep clean defaults
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [user.uid, user.displayName, user.emailVerified, user.photoURL, initialHandle]);

  // Load bounded overview stats once handle exists & user email is verified
  useEffect(() => {
    if (!savedHandle || !user.emailVerified || studioTab !== 'overview') return;
    let active = true;
    const loadStats = async () => {
      try {
        const [prodSnap, ordSnap] = await Promise.all([
          getDocs(query(collection(db, 'userPages', user.uid, 'products'), limit(100))),
          getDocs(query(collection(db, 'userPages', user.uid, 'orders'), limit(100)))
        ]);
        if (!active) return;
        setProductCount(prodSnap.size);
        let pending = 0;
        let paid = 0;
        ordSnap.forEach(d => {
          const data = d.data() as { paymentStatus?: string; orderStatus?: string };
          if (data.paymentStatus === 'paid') paid += 1;
          else if (data.orderStatus !== 'cancelled') pending += 1;
        });
        setOrderStats({ total: ordSnap.size, pending, paid });
        setStatsLoaded(true);
      } catch {
        if (active) setStatsLoaded(true);
      }
    };
    void loadStats();
    return () => {
      active = false;
    };
  }, [savedHandle, user.uid, user.emailVerified, studioTab]);

  // Debounced live handle availability check
  useEffect(() => {
    const clean = normalizeHandle(handleInput);
    if (!clean) {
      setAvailability({ status: 'idle', message: '' });
      return;
    }
    setAvailability({ status: 'checking', message: 'Checking availability…' });
    const timer = window.setTimeout(() => {
      checkHandleAvailability(clean, user.uid)
        .then(res => setAvailability({ status: res.status, message: res.message }))
        .catch(() => setAvailability({ status: 'idle', message: '' }));
    }, 320);
    return () => window.clearTimeout(timer);
  }, [handleInput, user.uid]);

  const persistPage = async (): Promise<boolean> => {
    setStatusMsg(null);
    if (!user.emailVerified) {
      setStatusMsg({
        type: 'err',
        text: 'Please verify your email address before claiming your LynK handle.'
      });
      return false;
    }
    setSaving(true);
    try {
      const result = await saveUserPageWithHandle({
        uid: user.uid,
        displayName: bio.displayName || user.displayName || handleInput,
        nextHandle: handleInput,
        previousHandle: savedHandle,
        published,
        storeEnabled,
        bookingEnabled,
        storeTitle,
        storeSubtitle,
        bio
      });
      setSavedHandle(result.handle);
      setHandleInput(result.handle);
      setBio(result.bio);
      clearPendingRegistration();
      saveUserOnboardingState(user.uid, {
        handle: result.handle,
        fullName: bio.displayName || user.displayName || undefined,
        wizardDismissed: true
      });
      setAvailability({
        status: 'yours',
        message: `You own ${getPreviewHandleLabel(result.handle)}.`
      });
      setStatusMsg({
        type: 'ok',
        text: published
          ? `Live! Share ${getLiveHandleUrl(result.handle)} anywhere.`
          : 'Saved as draft. Toggle Published when ready to go live.'
      });
      return true;
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not save your LynK page.'
      });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistPage();
  };

  const handleToggleBookingEnabled = async (next: boolean) => {
    setBookingEnabled(next);
    if (!savedHandle || !user.emailVerified) return;
    setSaving(true);
    try {
      await saveUserPageWithHandle({
        uid: user.uid,
        displayName: bio.displayName || user.displayName || savedHandle,
        nextHandle: savedHandle,
        previousHandle: savedHandle,
        published,
        storeEnabled,
        bookingEnabled: next,
        storeTitle,
        storeSubtitle,
        bio
      });
      setStatusMsg({
        type: 'ok',
        text: next
          ? `Booking page enabled on ${getPreviewHandleLabel(savedHandle)}.`
          : 'Booking tab hidden from your public page.'
      });
    } catch (err) {
      setBookingEnabled(!next);
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not update booking visibility.'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = async () => {
    const target = savedHandle || normalizeHandle(handleInput);
    if (!target) return;
    try {
      await navigator.clipboard.writeText(getLiveHandleUrl(target));
    } catch {
      // Ignore
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleResendVerification = async () => {
    setVerifyMsg(null);
    setVerifyError(null);
    try {
      await sendEmailVerification(user);
      setVerifyMsg('Verification link sent. Check your inbox and spam folder.');
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'Could not send verification email.');
    }
  };

  const handleRefreshVerification = async () => {
    setCheckingVerify(true);
    setVerifyMsg(null);
    setVerifyError(null);
    try {
      await reload(user);
      await user.getIdToken(true);
      onUserUpdated?.();
      if (auth.currentUser?.emailVerified) {
        const verifiedUser = auth.currentUser;
        const userRef = doc(db, 'users', verifiedUser.uid);
        const existingSnap = await getDoc(userRef);
        if (!existingSnap.exists() && verifiedUser.email) {
          const providerId = verifiedUser.providerData[0]?.providerId;
          const cleanName = (
            bio.displayName ||
            verifiedUser.displayName ||
            loadPendingRegistration()?.fullName ||
            verifiedUser.email.split('@')[0] ||
            'Member'
          )
            .trim()
            .slice(0, USER_CONSTRAINTS.displayNameMax);
          await setDoc(userRef, {
            uid: verifiedUser.uid,
            displayName: cleanName,
            email: verifiedUser.email.trim().slice(0, USER_CONSTRAINTS.emailMax),
            authProvider: providerId === 'google.com' ? 'google' : 'password',
            plan: 'free',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }
        setVerifyMsg('Email verified! All back office features are unlocked.');
      } else {
        setVerifyMsg('Still waiting on verification. Click the email link, then retry.');
      }
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'Could not refresh session.');
    } finally {
      setCheckingVerify(false);
    }
  };

  const handleSelectAvatarFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'account' | 'bio'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      const msg = 'Select a PNG, JPG, WebP, or GIF image.';
      if (target === 'account') setAcctNotice({ type: 'err', text: msg });
      else setStatusMsg({ type: 'err', text: msg });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      const msg = 'Please choose an image smaller than 8 MB.';
      if (target === 'account') setAcctNotice({ type: 'err', text: msg });
      else setStatusMsg({ type: 'err', text: msg });
      return;
    }
    try {
      const src = await readFileAsDataUrl(file);
      setCropState({ open: true, source: src, target });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not open that image.';
      if (target === 'account') setAcctNotice({ type: 'err', text: msg });
      else setStatusMsg({ type: 'err', text: msg });
    }
  };

  const handleConfirmAvatarCrop = async ({ blob, dataUrl }: { blob: Blob; dataUrl: string }) => {
    const targetKind = cropState.target;
    setUploadingAvatar(true);
    try {
      const path = `avatars/${user.uid}/${targetKind}_${Date.now()}.jpg`;
      const { url, usedFallback } = await uploadOrCompressAvatar(blob, dataUrl, path);
      setCropState({ open: false, source: null, target: targetKind });
      if (targetKind === 'account') {
        setAcctPhotoUrl(url);
        setAcctNotice({
          type: 'ok',
          text: usedFallback
            ? 'Cropped photo ready! Click Save account profile to persist it.'
            : 'Cropped photo uploaded! Click Save account profile to apply.'
        });
      } else {
        setBio(prev => ({ ...prev, avatarUrl: url }));
        setStatusMsg({
          type: 'ok',
          text: usedFallback
            ? 'Cropped avatar ready! Click Save to update your live page.'
            : 'Cropped avatar uploaded! Click Save to update your live page.'
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save cropped photo.';
      if (targetKind === 'account') setAcctNotice({ type: 'err', text: msg });
      else setStatusMsg({ type: 'err', text: msg });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveAccountProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = acctDisplayName.trim().slice(0, USER_CONSTRAINTS.displayNameMax);
    if (!trimmedName) {
      setAcctNotice({ type: 'err', text: 'Display name cannot be empty.' });
      return;
    }
    const rawPhoto = acctPhotoUrl.trim();
    if (rawPhoto && !isSafeAvatarUrl(rawPhoto)) {
      setAcctNotice({
        type: 'err',
        text: 'Avatar must be a valid HTTPS image URL or a cropped uploaded photo.'
      });
      return;
    }
    setSavingAccount(true);
    setAcctNotice(null);
    try {
      // Only send short HTTP/HTTPS URLs to Firebase Auth updateProfile (Auth rejects large data URLs)
      if (isAuthSafePhotoUrl(rawPhoto)) {
        await updateProfile(user, { displayName: trimmedName, photoURL: rawPhoto });
      } else if (!rawPhoto) {
        await updateProfile(user, { displayName: trimmedName, photoURL: null });
      } else {
        await updateProfile(user, { displayName: trimmedName });
      }

      if (user.email && user.emailVerified) {
        const ref = doc(db, 'users', user.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            displayName: trimmedName,
            photoUrl: rawPhoto,
            updatedAt: serverTimestamp()
          });
        } else {
          const authProvider = user.providerData.some(p => p.providerId === 'google.com')
            ? 'google'
            : 'password';
          await setDoc(ref, {
            uid: user.uid,
            displayName: trimmedName,
            email: user.email,
            photoUrl: rawPhoto,
            authProvider,
            plan: 'free',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }
      }
      onUserUpdated?.();
      setAcctNotice({ type: 'ok', text: 'Account profile saved.' });
    } catch (err) {
      setAcctNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not save account profile.'
      });
    } finally {
      setSavingAccount(false);
    }
  };

  const handleAccountPasswordReset = async () => {
    if (!user.email) return;
    setSendingReset(true);
    setAcctNotice(null);
    try {
      await sendPasswordResetEmail(auth, user.email);
      setAcctNotice({ type: 'ok', text: `Password reset link sent to ${user.email}.` });
    } catch (err) {
      setAcctNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not send password reset email.'
      });
    } finally {
      setSendingReset(false);
    }
  };

  const handleRequestProUpgrade = async () => {
    if (!user.email || !user.emailVerified) return;
    setRequestingPro(true);
    setAcctNotice(null);
    try {
      const cleanName = (acctDisplayName || user.displayName || user.email.split('@')[0] || 'User')
        .trim()
        .slice(0, 100);
      await addDoc(collection(db, 'leadSubmissions'), {
        name: cleanName,
        email: user.email.trim().slice(0, 160),
        message: `Pro account upgrade request for UID ${user.uid}. Please enable Pro access after payment confirmation.`,
        sourceBlockId: 'account-pro-upgrade',
        createdAt: serverTimestamp()
      });
      setProRequested(true);
      setAcctNotice({
        type: 'ok',
        text: 'Upgrade request sent! We will activate Pro once payment is confirmed.'
      });
    } catch {
      setAcctNotice({
        type: 'err',
        text: 'Could not submit your upgrade request right now. Please try again.'
      });
    } finally {
      setRequestingPro(false);
    }
  };

  const handleSignOut = async () => {
    clearPendingRegistration();
    await signOut(auth);
    if (onSignedOut) onSignedOut();
    else onBack();
  };

  const updateLink = (idx: number, patch: Partial<BioLinkItem>) => {
    setBio(prev => ({
      ...prev,
      links: prev.links.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    }));
  };

  const moveLink = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    setBio(prev => {
      if (nextIdx < 0 || nextIdx >= prev.links.length) return prev;
      const next = [...prev.links];
      const [item] = next.splice(idx, 1);
      next.splice(nextIdx, 0, item);
      return { ...prev, links: next };
    });
  };

  const addLink = () => {
    if (bio.links.length >= 12) return;
    setBio(prev => ({
      ...prev,
      links: [
        ...prev.links,
        {
          id: `link-${Date.now()}`,
          title: 'New Link',
          subtitle: '',
          targetType: 'url',
          targetValue: ''
        }
      ]
    }));
  };

  const removeLink = (idx: number) => {
    setBio(prev => ({
      ...prev,
      links: prev.links.filter((_, i) => i !== idx)
    }));
  };

  const roleParts = (bio.roles || '')
    .split(/[·•|]/)
    .map(s => s.trim())
    .filter(Boolean);

  const hasPasswordProvider = user.providerData.some(p => p.providerId === 'password');
  const providerLabels =
    user.providerData
      .map(p =>
        p.providerId === 'google.com'
          ? 'Google'
          : p.providerId === 'password'
          ? 'Email & Password'
          : p.providerId
      )
      .join(', ') || 'Standard';

  const initials = (acctDisplayName || user.displayName || user.email || 'L')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() ?? '')
    .join('');

  const effectivePlanLabel = isAdmin
    ? 'Admin · Pro'
    : userPlan === 'agency'
    ? 'Agency'
    : isPaidUser || userPlan === 'pro'
    ? 'Pro'
    : 'Free';

  const navGroups: {
    heading: string;
    items: { id: BackOfficeTab; label: string; icon: React.ComponentType<{ className?: string }> }[];
  }[] = [
    {
      heading: 'Workspace',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'page', label: 'Page & Handle', icon: Link2 },
        { id: 'storefront', label: 'Storefront', icon: Store },
        { id: 'bookings', label: 'Bookings', icon: Calendar },
        { id: 'orders', label: 'Orders & Payments', icon: Package },
        { id: 'qrcode', label: 'QR Code', icon: QrCode }
      ]
    },
    {
      heading: 'Account',
      items: [{ id: 'account', label: 'Account & Plan', icon: Settings }]
    }
  ];

  const allNavItems = navGroups.flatMap(g => g.items);
  const activeNavLabel = allNavItems.find(i => i.id === studioTab)?.label ?? 'Back Office';

  const selectTab = (next: BackOfficeTab) => {
    setStudioTab(next);
    setMobileMenuOpen(false);
  };

  const checklist = [
    {
      done: Boolean(savedHandle),
      label: 'Claim your unique LynK handle',
      hint: savedHandle ? getPreviewHandleLabel(savedHandle) : 'Pick your public link URL',
      actionLabel: savedHandle ? 'Edit handle' : 'Claim handle',
      target: 'page' as BackOfficeTab
    },
    {
      done: bio.links.some(l => Boolean(l.targetValue?.trim())),
      label: 'Add your first live link',
      hint: `${bio.links.length}/12 links configured`,
      actionLabel: 'Manage links',
      target: 'page' as BackOfficeTab
    },
    {
      done: Boolean(savedHandle && published),
      label: 'Publish your page & grab your QR code',
      hint: published ? 'Visible to anyone with your link' : 'Currently saved as draft',
      actionLabel: 'Open QR Code',
      target: 'qrcode' as BackOfficeTab
    },
    {
      done: storeEnabled && productCount > 0,
      label: 'Optional: Launch your storefront',
      hint: storeEnabled ? `${productCount} product(s) listed` : 'Sell products or enable COD',
      actionLabel: 'Open Storefront',
      target: 'storefront' as BackOfficeTab
    }
  ];

  const renderSidebarBody = (mobile = false) => {
    const collapsed = !mobile && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full">
        {/* Brand */}
        <div
          className={`h-16 px-4 flex items-center justify-between border-b border-white/[0.08] shrink-0 ${
            collapsed ? 'justify-center px-2' : ''
          }`}
        >
          {!collapsed ? (
            <div className="flex items-center gap-2 min-w-0">
              <BioHubWordmark size="xs" withIcon forceDefault />
              <span className="text-[11px] font-semibold text-[#8a8a96] truncate">
                Back Office
              </span>
            </div>
          ) : (
            <span className="w-8 h-8 rounded-lg bg-[#ff1717] text-white font-bold text-xs flex items-center justify-center">
              L
            </span>
          )}
          {mobile && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded-lg text-[#9a9aa6] hover:text-white cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Account Back Office">
          {navGroups.map(group => (
            <div key={group.heading} className="space-y-1">
              {!collapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#747482]">
                  {group.heading}
                </div>
              )}
              {group.items.map(item => {
                const Icon = item.icon;
                const active = studioTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={collapsed ? item.label : undefined}
                    onClick={() => selectTab(item.id)}
                    className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      collapsed ? 'justify-center px-0' : ''
                    } ${
                      active
                        ? 'bg-white text-[#0a0a0f]'
                        : 'text-[#a8a8b5] hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}

          {/* Site Owner Shortcuts (only visible to verified global admins) */}
          {isAdmin && (onOpenSiteAdmin || onOpenSuperAdmin) && (
            <div className="space-y-1 pt-3 border-t border-white/[0.07]">
              {!collapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#ffcc00]/80">
                  Platform Admin
                </div>
              )}
              {onOpenSiteAdmin && (
                <button
                  type="button"
                  title={collapsed ? 'Global Site Admin' : undefined}
                  onClick={onOpenSiteAdmin}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#d4d4df] hover:bg-white/[0.06] hover:text-white cursor-pointer ${
                    collapsed ? 'justify-center px-0' : ''
                  }`}
                >
                  <Shield className="w-4 h-4 shrink-0 text-[#ff3b3b]" />
                  {!collapsed && <span className="truncate">Global Site Admin</span>}
                </button>
              )}
              {onOpenSuperAdmin && (
                <button
                  type="button"
                  title={collapsed ? 'Super Admin Panel' : undefined}
                  onClick={onOpenSuperAdmin}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#ffcc00] hover:bg-white/[0.06] cursor-pointer ${
                    collapsed ? 'justify-center px-0' : ''
                  }`}
                >
                  <Crown className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">Super Admin</span>}
                </button>
              )}
            </div>
          )}
        </nav>

        {/* Bottom User Card + Collapse */}
        <div className="p-3 border-t border-white/[0.08] space-y-2 shrink-0">
          {!collapsed && (
            <button
              type="button"
              onClick={() => selectTab('account')}
              className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-[#1a1a24] border border-white/[0.1] overflow-hidden flex items-center justify-center shrink-0">
                {(acctPhotoUrl || user.photoURL || '').trim() ? (
                  <img
                    src={(acctPhotoUrl || user.photoURL || '').trim()}
                    alt={acctDisplayName || user.displayName || 'Account'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-bold text-white">{initials}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-white truncate">
                  {user.displayName || user.email?.split('@')[0] || 'Account'}
                </div>
                <div className="text-[10px] text-[#9a9aa6] truncate">{effectivePlanLabel}</div>
              </div>
            </button>
          )}

          <div className={`flex items-center gap-1.5 ${collapsed ? 'flex-col' : ''}`}>
            <button
              type="button"
              onClick={onBack}
              title="Back to site"
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] text-xs font-medium text-[#b8b8c4] hover:text-white cursor-pointer ${
                collapsed ? 'w-full' : 'flex-1'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              {!collapsed && <span>Back to site</span>}
            </button>
            {!mobile && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(v => !v)}
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] text-[#9a9aa6] hover:text-white cursor-pointer shrink-0"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {collapsed ? (
                  <PanelLeftOpen className="w-3.5 h-3.5" />
                ) : (
                  <PanelLeftClose className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderNeedHandleCard = (purpose: string) => (
    <div className={`${cardCls} max-w-xl`}>
      <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
        Claim your handle first
      </h2>
      <p className="text-xs text-[#9a9aa6] leading-relaxed">
        Save your personalized handle on <strong className="text-white">Page &amp; Handle</strong> first to unlock {purpose}.
      </p>
      <button
        type="button"
        onClick={() => selectTab('page')}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer"
      >
        <span>Go to Page &amp; Handle</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#06060a] text-white font-['Inter',system-ui,sans-serif] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-[#09090f] border-r border-white/[0.08] transition-all duration-200 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[248px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close menu backdrop"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />
          <aside className="relative w-[264px] max-w-[82vw] h-full bg-[#09090f] border-r border-white/[0.1] shadow-2xl z-10">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#07070c]/92 backdrop-blur-xl border-b border-white/[0.08]">
          <div className="px-4 sm:px-6 h-full flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-lg text-[#b4b4c0] hover:text-white hover:bg-white/[0.06] cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-['Bricolage_Grotesque',sans-serif] text-base sm:text-lg font-bold text-white truncate">
                  {activeNavLabel}
                </h1>
                <p className="hidden sm:block text-[11px] text-[#8a8a96] truncate">
                  {savedHandle ? getPreviewHandleLabel(savedHandle) : user.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {savedHandle && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleCopyLink()}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-white cursor-pointer"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copied ? 'Copied' : 'Copy link'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLiveHandle(savedHandle)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">View live</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-20 space-y-6">
          {/* Email Verification Gate Banner (Email/Password unverified users) */}
          {!user.emailVerified && (
            <div className="rounded-2xl bg-[#181307] border border-[#ffcc00]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#ffcc00]">
                  Verify your email to save changes
                </p>
                <p className="text-xs text-[#d4d4dc] leading-relaxed">
                  We sent a confirmation link to <strong className="text-white">{user.email}</strong>. Verify your inbox to claim your handle, publish pages, and manage orders.
                </p>
                {verifyMsg && <p className="text-xs text-emerald-300">{verifyMsg}</p>}
                {verifyError && <p className="text-xs text-red-300">{verifyError}</p>}
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleResendVerification()}
                  className="px-3.5 py-2 rounded-lg border border-[#ffcc00]/50 text-xs font-semibold text-[#ffcc00] hover:bg-[#ffcc00]/10 cursor-pointer"
                >
                  Resend link
                </button>
                <button
                  type="button"
                  disabled={checkingVerify}
                  onClick={() => void handleRefreshVerification()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.1] hover:bg-white/[0.16] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${checkingVerify ? 'animate-spin' : ''}`} />
                  <span>I&apos;ve verified</span>
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="py-20 text-center text-sm text-[#9a9aa6]">
              Loading your LynK Back Office…
            </div>
          ) : studioTab === 'overview' ? (
            !savedHandle && wizardOpen ? (
              <OnboardingWizard
                user={user}
                handleInput={handleInput}
                onHandleChange={next => {
                  setHandleInput(next);
                  saveUserOnboardingState(user.uid, { handle: next });
                }}
                availability={availability}
                savedHandle={savedHandle}
                published={published}
                onPublishedChange={setPublished}
                storeEnabled={storeEnabled}
                onStoreEnabledChange={next => {
                  setStoreEnabled(next);
                  saveUserOnboardingState(user.uid, { storeEnabled: next });
                }}
                bookingEnabled={bookingEnabled}
                onBookingEnabledChange={next => {
                  setBookingEnabled(next);
                  saveUserOnboardingState(user.uid, { bookingEnabled: next });
                }}
                bio={bio}
                onBioChange={updater => {
                  setBio(prev => {
                    const next = typeof updater === 'function' ? updater(prev) : updater;
                    saveUserOnboardingState(user.uid, {
                      fullName: next.displayName,
                      templateId: next.templateId,
                      roles: next.roles,
                      tagline: next.tagline,
                      whatsappUrl: next.whatsappUrl
                    });
                    return next;
                  });
                }}
                selectedGoal={selectedGoal}
                onGoalChange={next => {
                  setSelectedGoal(next);
                  saveUserOnboardingState(user.uid, { goal: next });
                }}
                initialStep={wizardStep}
                onStepChange={next => {
                  setWizardStep(next);
                  saveUserOnboardingState(user.uid, { wizardStep: next });
                }}
                saving={saving}
                statusMsg={statusMsg}
                onPublish={persistPage}
                onSkip={() => {
                  setWizardOpen(false);
                  saveUserOnboardingState(user.uid, { wizardDismissed: true });
                }}
                onPickAvatarFile={() => bioAvatarFileRef.current?.click()}
                onCropExistingAvatar={() => {
                  if (bio.avatarUrl) {
                    setCropState({ open: true, source: bio.avatarUrl, target: 'bio' });
                  }
                }}
                onResendVerification={handleResendVerification}
                onRefreshVerification={handleRefreshVerification}
                checkingVerify={checkingVerify}
                verifyMsg={verifyMsg}
                verifyError={verifyError}
                socialIcons={socialIcons}
                onOpenLiveHandle={onOpenLiveHandle}
                onNavigateBackOfficeTab={target => {
                  setWizardOpen(false);
                  selectTab(target);
                }}
              />
            ) : (
            <div className="space-y-6">
              {/* Welcome & Share Bar */}
              <div className="rounded-2xl bg-[#0e0e14] border border-white/[0.08] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-white">
                    {savedHandle
                      ? `Welcome back, ${bio.displayName || user.displayName || user.email?.split('@')[0] || 'Creator'}`
                      : `Welcome, ${bio.displayName || user.displayName || user.email?.split('@')[0] || 'Creator'} — let's launch your page`}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#9a9aa6]">
                    {savedHandle
                      ? 'Manage your LynK page, storefront, bookings, orders, QR code, and account settings in one place.'
                      : 'Start with a clean slate. Use the guided setup wizard, pick a template, or jump right into any quick action below.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  {savedHandle ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleCopyLink()}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white cursor-pointer"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Link copied' : 'Copy live link'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenLiveHandle(savedHandle)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open /{savedHandle}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          saveUserOnboardingState(user.uid, { wizardDismissed: false });
                          setWizardOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Launch setup wizard</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => selectTab('page')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white cursor-pointer"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Claim handle manually</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-2xl bg-[#0e0e14] border border-white/[0.08] p-4 space-y-1.5">
                  <div className="text-[11px] font-medium text-[#8a8a96]">Page status</div>
                  <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
                    {!savedHandle ? 'Unclaimed' : published ? 'Live' : 'Draft'}
                  </div>
                  <div className="text-[11px] text-[#9a9aa6] truncate">
                    {savedHandle ? `/${savedHandle}` : handleInput ? `Draft: /${handleInput}` : 'No handle yet'}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0e0e14] border border-white/[0.08] p-4 space-y-1.5">
                  <div className="text-[11px] font-medium text-[#8a8a96]">Bio links</div>
                  <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white tabular-nums">
                    {bio.links.length}
                  </div>
                  <div className="text-[11px] text-[#9a9aa6]">Up to 12 links</div>
                </div>
                <div className="rounded-2xl bg-[#0e0e14] border border-white/[0.08] p-4 space-y-1.5">
                  <div className="text-[11px] font-medium text-[#8a8a96]">Store products</div>
                  <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white tabular-nums">
                    {savedHandle && statsLoaded ? productCount : '—'}
                  </div>
                  <div className="text-[11px] text-[#9a9aa6]">
                    {storeEnabled ? 'Shop visible' : 'Shop hidden'}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#0e0e14] border border-white/[0.08] p-4 space-y-1.5">
                  <div className="text-[11px] font-medium text-[#8a8a96]">Orders</div>
                  <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white tabular-nums">
                    {savedHandle && statsLoaded ? orderStats.total : '—'}
                  </div>
                  <div className="text-[11px] text-[#9a9aa6]">
                    {savedHandle && statsLoaded
                      ? `${orderStats.paid} paid · ${orderStats.pending} open`
                      : 'Private inbox'}
                  </div>
                </div>
              </div>

              {/* Setup Checklist & Quick Jump */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-7 rounded-2xl bg-[#0e0e14] border border-white/[0.08] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                      Account setup checklist
                    </h3>
                    <span className="text-xs text-[#9a9aa6] tabular-nums">
                      {checklist.filter(c => c.done).length}/{checklist.length} complete
                    </span>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {checklist.map(item => (
                      <div key={item.label} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                              item.done
                                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                : 'bg-white/[0.03] border-white/[0.15] text-transparent'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </span>
                          <div className="min-w-0">
                            <div className={`text-xs sm:text-sm font-medium ${item.done ? 'text-[#d4d4df]' : 'text-white'}`}>
                              {item.label}
                            </div>
                            <div className="text-[11px] text-[#8a8a96] truncate">{item.hint}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => selectTab(item.target)}
                          className="shrink-0 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.11] text-[11px] font-semibold text-white cursor-pointer"
                        >
                          {item.actionLabel}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-[#0e0e14] border border-white/[0.08] p-5 space-y-3">
                  <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                    Quick actions
                  </h3>
                  <div className="grid grid-cols-1 gap-2">
                    {!savedHandle && (
                      <button
                        type="button"
                        onClick={() => {
                          saveUserOnboardingState(user.uid, { wizardDismissed: false });
                          setWizardOpen(true);
                        }}
                        className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#ff1717]/12 hover:bg-[#ff1717]/18 border border-[#ff1717]/40 text-left transition-colors cursor-pointer"
                      >
                        <span className="w-9 h-9 rounded-lg bg-[#ff1717]/20 flex items-center justify-center shrink-0">
                          <CheckCircle className="w-4 h-4 text-[#ff4d4d]" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-semibold text-white">
                            Run guided setup wizard
                          </span>
                          <span className="block text-[11px] text-[#d4d4df] truncate">
                            Claim handle, pick a template &amp; launch in 2 minutes.
                          </span>
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-white shrink-0" />
                      </button>
                    )}
                    {[
                      {
                        tab: 'page' as BackOfficeTab,
                        icon: Link2,
                        title: savedHandle ? 'Customize Page & Handle' : 'Pick a Template & Claim Handle',
                        desc: 'Browse all 18 clean-slate designs, organic themes, and links.'
                      },
                      {
                        tab: 'bookings' as BackOfficeTab,
                        icon: Calendar,
                        title: 'Set Up Online Bookings',
                        desc: 'Add services, staff, and open hours for client appointments.'
                      },
                      {
                        tab: 'storefront' as BackOfficeTab,
                        icon: ShoppingBag,
                        title: 'Manage Storefront',
                        desc: 'Add products, images, and checkout options.'
                      },
                      {
                        tab: 'qrcode' as BackOfficeTab,
                        icon: QrCode,
                        title: 'Download QR Code',
                        desc: 'Export print-ready PNG or SVG for your link.'
                      },
                      {
                        tab: 'account' as BackOfficeTab,
                        icon: Settings,
                        title: 'Account & Plan',
                        desc: `Current plan: ${effectivePlanLabel}`
                      }
                    ].map(action => {
                      const Icon = action.icon;
                      return (
                        <button
                          key={action.tab}
                          type="button"
                          onClick={() => selectTab(action.tab)}
                          className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#07070b] hover:bg-white/[0.05] border border-white/[0.06] text-left transition-colors cursor-pointer"
                        >
                          <span className="w-9 h-9 rounded-lg bg-white/[0.05] flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4 text-[#ff3b3b]" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-semibold text-white">
                              {action.title}
                            </span>
                            <span className="block text-[11px] text-[#8a8a96] truncate">
                              {action.desc}
                            </span>
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#6f6f7d] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
            )
          ) : studioTab === 'storefront' ? (
            !savedHandle ? (
              renderNeedHandleCard('your personal storefront catalog')
            ) : (
              <div className="space-y-5">
                <div className={cardCls}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                        Personal storefront visibility
                      </h2>
                      <p className="text-xs text-[#9a9aa6] mt-0.5">
                        Show a <strong className="text-white">Shop</strong> tab on your public page ({PUBLIC_HANDLE_DOMAIN}/{savedHandle}).
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={storeEnabled}
                        onChange={e => setStoreEnabled(e.target.checked)}
                        className="w-4 h-4 accent-[#ff1717] rounded cursor-pointer"
                      />
                      <span>{storeEnabled ? 'Storefront enabled' : 'Storefront hidden'}</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/[0.07]">
                    <div>
                      <label className={labelCls}>Shop heading</label>
                      <input
                        maxLength={100}
                        value={storeTitle}
                        onChange={e => setStoreTitle(e.target.value)}
                        placeholder="Shop my essentials"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Shop subtitle</label>
                      <input
                        maxLength={200}
                        value={storeSubtitle}
                        onChange={e => setStoreSubtitle(e.target.value)}
                        placeholder="Direct checkout or cash on delivery where enabled."
                        className={inputCls}
                      />
                    </div>
                  </div>
                  {statusMsg && (
                    <p
                      className={`text-xs ${
                        statusMsg.type === 'ok' ? 'text-emerald-300' : 'text-red-300'
                      }`}
                    >
                      {statusMsg.text}
                    </p>
                  )}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={e => void handleSave(e as unknown as React.FormEvent)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#0a0a0f] hover:bg-white/90 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{saving ? 'Saving…' : 'Save shop settings'}</span>
                    </button>
                  </div>
                </div>

                <AdminStorefrontSection
                  websiteConfig={{
                    ...DEFAULT_SITE_CONFIG.website,
                    mode: 'storefront',
                    storefrontTitle: storeTitle,
                    storefrontSubtitle: storeSubtitle
                  }}
                  onChangeWebsite={() => {}}
                  actorUid={user.uid}
                  actorEmail={user.email || ''}
                  ownerUid={user.uid}
                />
              </div>
            )
          ) : studioTab === 'bookings' ? (
            !savedHandle ? (
              renderNeedHandleCard('your online appointment booking system')
            ) : (
              <BackOfficeBookingsSection
                ownerUid={user.uid}
                actorUid={user.uid}
                savedHandle={savedHandle}
                bookingEnabled={bookingEnabled}
                savingToggle={saving}
                onToggleBookingEnabled={next => void handleToggleBookingEnabled(next)}
                onPreviewLivePage={() => onOpenLiveHandle(savedHandle)}
              />
            )
          ) : studioTab === 'orders' ? (
            !savedHandle ? (
              renderNeedHandleCard('your private orders inbox and payment settings')
            ) : (
              <AdminOrdersView
                actorUid={user.uid}
                actorEmail={user.email || ''}
                ownerUid={user.uid}
              />
            )
          ) : studioTab === 'qrcode' ? (
            !savedHandle ? (
              renderNeedHandleCard('a custom QR code linked to your personal LynK URL')
            ) : (
              <AdminQRCodeSection
                displayName={bio.displayName || user.displayName || savedHandle}
                brandName="LynK"
                whatsappUrl={bio.whatsappUrl}
                defaultUrl={getLiveHandleUrl(savedHandle)}
              />
            )
          ) : studioTab === 'account' ? (
            <div className="space-y-5 max-w-3xl">
              {acctNotice && (
                <div
                  role={acctNotice.type === 'err' ? 'alert' : 'status'}
                  className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-center gap-2 ${
                    acctNotice.type === 'ok'
                      ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                      : 'bg-red-500/10 border-red-500/35 text-red-200'
                  }`}
                >
                  {acctNotice.type === 'ok' ? (
                    <CheckCircle className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{acctNotice.text}</span>
                </div>
              )}

              {/* Identity & Avatar */}
              <form onSubmit={e => void handleSaveAccountProfile(e)} className={cardCls}>
                <div className="border-b border-white/[0.06] pb-3">
                  <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                    Account profile
                  </h2>
                  <p className="text-xs text-[#9a9aa6] mt-0.5">
                    Update your login display name and avatar across your LynK account.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-[#161620] border border-white/[0.12] overflow-hidden flex items-center justify-center shrink-0">
                    {acctPhotoUrl.trim() ? (
                      <img
                        src={acctPhotoUrl.trim()}
                        alt={acctDisplayName || 'Avatar'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-bold text-lg text-white">
                        {initials || <UserIcon className="w-6 h-6 text-[#9a9aa6]" />}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex flex-wrap gap-2">
                      <input
                        ref={avatarFileRef}
                        type="file"
                        accept="image/*"
                        onChange={e => void handleSelectAvatarFile(e, 'account')}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={uploadingAvatar}
                        onClick={() => avatarFileRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingAvatar ? 'Saving…' : 'Upload & crop'}</span>
                      </button>
                      {acctPhotoUrl && (
                        <>
                          <button
                            type="button"
                            disabled={uploadingAvatar}
                            onClick={() =>
                              setCropState({ open: true, source: acctPhotoUrl, target: 'account' })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                          >
                            <Crop className="w-3.5 h-3.5" />
                            <span>Crop &amp; zoom</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setAcctPhotoUrl('')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/[0.1] text-xs text-[#b4b4c0] hover:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </>
                      )}
                    </div>
                    <input
                      type="url"
                      value={acctPhotoUrl.startsWith('data:') ? '' : acctPhotoUrl}
                      onChange={e => setAcctPhotoUrl(e.target.value)}
                      placeholder={
                        acctPhotoUrl.startsWith('data:')
                          ? 'Cropped photo attached (or paste an https:// URL to replace)'
                          : 'Or paste an https:// image URL'
                      }
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelCls}>Display name</label>
                    <input
                      required
                      maxLength={USER_CONSTRAINTS.displayNameMax}
                      value={acctDisplayName}
                      onChange={e => setAcctDisplayName(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Email address</label>
                    <input
                      readOnly
                      value={user.email || ''}
                      className={`${inputCls} opacity-70 cursor-not-allowed`}
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingAccount}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#0a0a0f] hover:bg-white/90 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingAccount ? 'Saving…' : 'Save account profile'}</span>
                  </button>
                </div>
              </form>

              {/* Plan & Billing */}
              <div className={cardCls}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                      Subscription plan
                    </h2>
                    <p className="text-xs text-[#9a9aa6] mt-0.5">
                      {isPaidUser || userPlan === 'pro' || userPlan === 'agency'
                        ? 'Your account unlocks paid features including custom banner image settings with opacity and crop controls.'
                        : 'Free includes your LynK page, unique handle, QR code, storefront, and orders inbox. Upgrade to Pro for top banner customization and branding.'}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                      isPaidUser || userPlan === 'pro' || userPlan === 'agency'
                        ? 'text-[#ffcc00]'
                        : 'text-white'
                    }`}
                  >
                    {(isPaidUser || userPlan === 'pro' || userPlan === 'agency') && (
                      <Crown className="w-3.5 h-3.5" />
                    )}
                    <span>{effectivePlanLabel}</span>
                  </span>
                </div>

                {!isPaidUser && userPlan !== 'pro' && userPlan !== 'agency' && (
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {user.emailVerified && (
                      <button
                        type="button"
                        disabled={requestingPro || proRequested}
                        onClick={() => void handleRequestProUpgrade()}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#ffcc00] hover:bg-[#ffd633] text-[#111114] text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span>
                          {proRequested
                            ? 'Upgrade request sent'
                            : requestingPro
                            ? 'Sending…'
                            : 'Request Pro upgrade'}
                        </span>
                      </button>
                    )}
                    {onRequestUpgrade && (
                      <button
                        type="button"
                        onClick={onRequestUpgrade}
                        className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white cursor-pointer"
                      >
                        View plans &amp; pricing
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Security & Session */}
              <div className={cardCls}>
                <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                  Security &amp; sign-in
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-[#07070b] border border-white/[0.07] p-3">
                    <div className="text-[#8a8a96]">Sign-in method</div>
                    <div className="text-white font-semibold mt-0.5">{providerLabels}</div>
                  </div>
                  <div className="rounded-xl bg-[#07070b] border border-white/[0.07] p-3">
                    <div className="text-[#8a8a96]">Email verification</div>
                    <div
                      className={`font-semibold mt-0.5 ${
                        user.emailVerified ? 'text-emerald-300' : 'text-[#ffcc00]'
                      }`}
                    >
                      {user.emailVerified ? 'Verified' : 'Pending verification'}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {hasPasswordProvider && (
                    <button
                      type="button"
                      disabled={sendingReset}
                      onClick={() => void handleAccountPasswordReset()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{sendingReset ? 'Sending…' : 'Send password reset email'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-500/35 text-xs font-semibold text-red-200 hover:bg-red-500/10 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Page & Handle Editor */
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <form onSubmit={e => void handleSave(e)} className="xl:col-span-7 space-y-5">
                {/* Unique Handle Card */}
                <div className={cardCls}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                        Your personalized link
                      </h2>
                      <p className="text-xs text-[#9a9aa6] mt-0.5">
                        Claim a unique handle. Ready for{' '}
                        <span className="text-white">{PUBLIC_HANDLE_DOMAIN}/username</span> and works right now on this app URL.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPublished(v => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                        published
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-white/[0.05] border-white/[0.12] text-[#a8a8b5]'
                      }`}
                    >
                      {published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{published ? 'Published' : 'Draft'}</span>
                    </button>
                  </div>

                  <div>
                    <label className={labelCls}>Username handle</label>
                    <div className="flex items-center rounded-xl bg-[#07070b] border border-white/[0.12] focus-within:border-[#ff1717] overflow-hidden">
                      <span className="pl-3.5 pr-1 text-sm text-[#8a8a96] select-none whitespace-nowrap">
                        {PUBLIC_HANDLE_DOMAIN}/
                      </span>
                      <input
                        required
                        maxLength={30}
                        value={handleInput}
                        onChange={e => setHandleInput(normalizeHandle(e.target.value))}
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
                    {savedHandle && (
                      <p className="mt-2 text-[11px] text-[#9a9aa6] break-all">
                        Live link now:{' '}
                        <button
                          type="button"
                          onClick={() => onOpenLiveHandle(savedHandle)}
                          className="text-white underline underline-offset-2 hover:text-[#ff4d4d] cursor-pointer"
                        >
                          {getLiveHandleUrl(savedHandle)}
                        </button>
                      </p>
                    )}
                  </div>
                </div>

                {/* Template Picker (all 18 templates with Hub filter) */}
                <div className={cardCls}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                      Card template ({BIO_TEMPLATES.length})
                    </h2>
                    <span className="text-[11px] text-[#8a8a96]">
                      {BIO_TEMPLATES.find(t => t.id === bio.templateId)?.name || 'Select style'}
                    </span>
                  </div>
                  <div
                    role="tablist"
                    aria-label="Template categories"
                    className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={templateFilter === 'all'}
                      onClick={() => setTemplateFilter('all')}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                        templateFilter === 'all'
                          ? 'bg-white text-[#0a0a0f] border-white'
                          : 'bg-[#07070b] text-[#9a9aa6] border-white/[0.08] hover:text-white'
                      }`}
                    >
                      All
                    </button>
                    {HUB_CATEGORIES.map(hub => {
                      const active = templateFilter === hub.id;
                      return (
                        <button
                          key={hub.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setTemplateFilter(hub.id)}
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                            active
                              ? 'bg-white text-[#0a0a0f] border-white'
                              : 'bg-[#07070b] text-[#9a9aa6] border-white/[0.08] hover:text-white'
                          }`}
                        >
                          {hub.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {BIO_TEMPLATES.filter(
                      tpl => templateFilter === 'all' || tpl.hub === templateFilter
                    ).map(tpl => {
                      const active = bio.templateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() =>
                            setBio(prev =>
                              applyCleanTemplateToBio(prev, tpl.id as BioTemplateId, {
                                replaceStarterCopy: false,
                                replaceStarterLinks: false
                              })
                            )
                          }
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

                {/* Organic Theme Options */}
                {(() => {
                  const organic = normalizeBioOrganicTheme(bio.organicTheme);
                  const activeTpl = BIO_TEMPLATES.find(t => t.id === bio.templateId);
                  const isHealthTpl = activeTpl?.hub === 'HealthHub';
                  const updateOrganic = (patch: Partial<BioOrganicTheme>) => {
                    setBio(prev => ({
                      ...prev,
                      organicTheme: {
                        ...normalizeBioOrganicTheme(prev.organicTheme),
                        ...patch
                      }
                    }));
                  };
                  return (
                    <div className={cardCls}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                            Organic theme options
                          </h2>
                          <p className="text-xs text-[#9a9aa6] mt-0.5">
                            {isHealthTpl
                              ? 'Customize the palette, typography, corner geometry, and subtle plaster grain on your Health & Beauty card.'
                              : 'Applies to all 6 Health & Beauty templates (Spas, Clinics, Opticians, Herbal Health, Dental & Body Beauty).'}
                          </p>
                        </div>
                        {!isHealthTpl && (
                          <button
                            type="button"
                            onClick={() => {
                              setTemplateFilter('HealthHub');
                              setBio(prev => ({ ...prev, templateId: 'botanical-spa' }));
                            }}
                            className="px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-[11px] font-semibold text-white cursor-pointer shrink-0"
                          >
                            Try Health &amp; Beauty
                          </button>
                        )}
                      </div>

                      {/* Palette Swatches */}
                      <div className="space-y-2">
                        <div className={labelCls}>Color palette</div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <button
                            type="button"
                            aria-pressed={organic.paletteId === 'default'}
                            onClick={() => updateOrganic({ paletteId: 'default' })}
                            className={`rounded-xl p-2 border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                              organic.paletteId === 'default'
                                ? 'border-white bg-white/[0.09] text-white'
                                : 'border-white/[0.08] bg-[#07070b] text-[#a8a8b5] hover:border-white/25'
                            }`}
                          >
                            <span
                              className="w-5 h-5 rounded-full shrink-0 border border-white/20"
                              style={{
                                background:
                                  'conic-gradient(#f7f3ed 0 33%, #0f6a73 33% 66%, #7e464d 66% 100%)'
                              }}
                              aria-hidden="true"
                            />
                            <span className="text-[11px] font-semibold truncate">Default</span>
                          </button>
                          {ORGANIC_THEME_PRESETS.map(preset => {
                            const active = organic.paletteId === preset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                aria-pressed={active}
                                title={preset.vibe}
                                onClick={() => updateOrganic({ paletteId: preset.id })}
                                className={`rounded-xl p-2 border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                                  active
                                    ? 'border-white bg-white/[0.09] text-white'
                                    : 'border-white/[0.08] bg-[#07070b] text-[#a8a8b5] hover:border-white/25'
                                }`}
                              >
                                <span
                                  className="w-5 h-5 rounded-full shrink-0 border border-white/20"
                                  style={{
                                    background: `linear-gradient(135deg, ${preset.bg} 48%, ${preset.accent} 48%)`
                                  }}
                                  aria-hidden="true"
                                />
                                <span className="text-[11px] font-semibold truncate">
                                  {preset.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Typography & Corners */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <div className={labelCls}>Typography</div>
                          <div className="space-y-1.5">
                            {ORGANIC_FONT_OPTIONS.map(opt => {
                              const active = organic.fontStyle === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => updateOrganic({ fontStyle: opt.id })}
                                  className={`w-full rounded-xl px-3 py-2 border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                    active
                                      ? 'border-white bg-white/[0.09] text-white'
                                      : 'border-white/[0.08] bg-[#07070b] text-[#a8a8b5] hover:border-white/25'
                                  }`}
                                >
                                  <span className="text-xs font-semibold">{opt.label}</span>
                                  <span className="text-[10px] text-[#8a8a96] truncate">
                                    {opt.sample}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className={labelCls}>Corner geometry</div>
                          <div className="space-y-1.5">
                            {ORGANIC_CORNER_OPTIONS.map(opt => {
                              const active = organic.cornerStyle === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => updateOrganic({ cornerStyle: opt.id })}
                                  className={`w-full rounded-xl px-3 py-2 border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                    active
                                      ? 'border-white bg-white/[0.09] text-white'
                                      : 'border-white/[0.08] bg-[#07070b] text-[#a8a8b5] hover:border-white/25'
                                  }`}
                                >
                                  <span className="text-xs font-semibold">{opt.label}</span>
                                  <span
                                    className="w-5 h-3.5 border border-current opacity-60 shrink-0"
                                    style={{ borderRadius: opt.itemRadius }}
                                    aria-hidden="true"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Texture Toggle */}
                      <label className="inline-flex items-center gap-2.5 text-xs text-[#dfdfe8] cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={organic.texture}
                          onChange={e => updateOrganic({ texture: e.target.checked })}
                          className="w-4 h-4 accent-[#ff1717] rounded cursor-pointer"
                        />
                        <span>Subtle linen &amp; plaster paper grain texture</span>
                      </label>
                    </div>
                  );
                })()}

                {/* Paid Top Banner Image with Opacity & Crop */}
                <BioBannerControls
                  banner={bio.banner}
                  isPaidUser={isPaidUser}
                  isAdmin={isAdmin}
                  storagePrefix={`user-banners/${user.uid}`}
                  onChange={next => setBio(prev => ({ ...prev, banner: next }))}
                  onRequestUpgrade={onRequestUpgrade}
                />

                {/* Profile Details */}
                <div className={cardCls}>
                  <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                    Profile &amp; bio
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className={labelCls}>Display name</label>
                      <input
                        maxLength={80}
                        className={inputCls}
                        value={bio.displayName}
                        onChange={e => setBio(prev => ({ ...prev, displayName: e.target.value }))}
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Roles (separate with ·)</label>
                      <input
                        maxLength={120}
                        className={inputCls}
                        value={bio.roles}
                        onChange={e => setBio(prev => ({ ...prev, roles: e.target.value }))}
                        placeholder="Creator · Builder · Founder"
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Short bio</label>
                    <textarea
                      rows={2}
                      maxLength={220}
                      className={inputCls}
                      value={bio.tagline}
                      onChange={e => setBio(prev => ({ ...prev, tagline: e.target.value }))}
                      placeholder="What you do and how people can work with you."
                    />
                  </div>
                  <div className="space-y-2">
                    <label className={labelCls}>Profile picture</label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                      <div className="w-14 h-14 rounded-full bg-[#161620] border border-white/[0.12] overflow-hidden flex items-center justify-center shrink-0">
                        {bio.avatarUrl.trim() ? (
                          <img
                            src={bio.avatarUrl.trim()}
                            alt={bio.displayName || 'Profile picture'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <UserIcon className="w-5 h-5 text-[#7a7a88]" />
                        )}
                      </div>
                      <div className="flex-1 space-y-2 min-w-0">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={uploadingAvatar}
                            onClick={() => bioAvatarFileRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{uploadingAvatar ? 'Saving…' : 'Upload & crop'}</span>
                          </button>
                          {bio.avatarUrl && (
                            <>
                              <button
                                type="button"
                                disabled={uploadingAvatar}
                                onClick={() =>
                                  setCropState({ open: true, source: bio.avatarUrl, target: 'bio' })
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                              >
                                <Crop className="w-3.5 h-3.5" />
                                <span>Crop &amp; zoom</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setBio(prev => ({ ...prev, avatarUrl: '' }))}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/[0.1] text-xs text-[#b4b4c0] hover:text-red-300 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Remove</span>
                              </button>
                            </>
                          )}
                        </div>
                        <input
                          maxLength={2000}
                          className={inputCls}
                          value={bio.avatarUrl.startsWith('data:') ? '' : bio.avatarUrl}
                          onChange={e => setBio(prev => ({ ...prev, avatarUrl: e.target.value }))}
                          placeholder={
                            bio.avatarUrl.startsWith('data:')
                              ? 'Cropped photo attached (or paste an https:// URL to replace)'
                              : 'https://...'
                          }
                        />
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className={labelCls}>Primary button label</label>
                      <input
                        maxLength={60}
                        className={inputCls}
                        value={bio.whatsappLabel}
                        onChange={e => setBio(prev => ({ ...prev, whatsappLabel: e.target.value }))}
                        placeholder="Chat on WhatsApp"
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Primary button URL</label>
                      <input
                        maxLength={500}
                        className={inputCls}
                        value={bio.whatsappUrl}
                        onChange={e => setBio(prev => ({ ...prev, whatsappUrl: e.target.value }))}
                        placeholder="https://wa.me/..."
                      />
                    </div>
                  </div>
                </div>

                {/* Social Links */}
                <div className={cardCls}>
                  <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                    Social links
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {(['instagram', 'tiktok', 'whatsapp', 'github'] as const).map(key => (
                      <div key={key}>
                        <label className={`${labelCls} capitalize`}>{key}</label>
                        <input
                          maxLength={400}
                          className={inputCls}
                          value={bio.socials[key]}
                          onChange={e =>
                            setBio(prev => ({
                              ...prev,
                              socials: { ...prev.socials, [key]: e.target.value }
                            }))
                          }
                          placeholder={`https://${key === 'whatsapp' ? 'wa.me/...' : `${key}.com/...`}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Links */}
                <div className={cardCls}>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                      Links ({bio.links.length}/12)
                    </h2>
                    <button
                      type="button"
                      disabled={bio.links.length >= 12}
                      onClick={addLink}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add link</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {bio.links.map((link, idx) => (
                      <div
                        key={link.id || idx}
                        className="rounded-xl bg-[#07070b] border border-white/[0.08] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-[#8a8a96]">
                            Link {idx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveLink(idx, -1)}
                              className="p-1 rounded text-[#9a9aa6] hover:text-white cursor-pointer disabled:opacity-30"
                              aria-label="Move up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === bio.links.length - 1}
                              onClick={() => moveLink(idx, 1)}
                              className="p-1 rounded text-[#9a9aa6] hover:text-white cursor-pointer disabled:opacity-30"
                              aria-label="Move down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeLink(idx)}
                              className="p-1 rounded text-[#9a9aa6] hover:text-red-400 cursor-pointer"
                              aria-label="Remove link"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            maxLength={80}
                            className={`${inputCls} py-2 text-xs`}
                            value={link.title}
                            onChange={e => updateLink(idx, { title: e.target.value })}
                            placeholder="Title"
                          />
                          <input
                            maxLength={120}
                            className={`${inputCls} py-2 text-xs`}
                            value={link.subtitle}
                            onChange={e => updateLink(idx, { subtitle: e.target.value })}
                            placeholder="Short subtitle (optional)"
                          />
                        </div>
                        <input
                          maxLength={600}
                          className={`${inputCls} py-2 text-xs`}
                          value={link.targetValue}
                          onChange={e =>
                            updateLink(idx, { targetType: 'url', targetValue: e.target.value })
                          }
                          placeholder="https://example.com"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {statusMsg && (
                  <div
                    role={statusMsg.type === 'err' ? 'alert' : 'status'}
                    className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-center gap-2 ${
                      statusMsg.type === 'ok'
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                        : 'bg-red-500/10 border-red-500/35 text-red-200'
                    }`}
                  >
                    {statusMsg.type === 'ok' && <CheckCircle className="w-4 h-4 shrink-0" />}
                    <span>{statusMsg.text}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving || availability.status === 'taken' || availability.status === 'invalid'}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-sm font-bold text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {saving
                      ? 'Saving page…'
                      : savedHandle
                      ? 'Save & update live page'
                      : 'Claim handle & publish page'}
                  </span>
                </button>
              </form>

              {/* Live Preview */}
              <aside className="xl:col-span-5 xl:sticky xl:top-24 flex flex-col items-center gap-3">
                <div className="text-xs text-[#9a9aa6]">
                  Live preview · <span className="text-white">{getPreviewHandleLabel(handleInput)}</span>
                </div>
                <div className="w-full flex justify-center rounded-3xl bg-[#040406] border border-white/[0.08] p-4 sm:p-6">
                  <BioCardRenderer
                    bio={bio}
                    isSignedIn
                    copiedLink={false}
                    roleParts={roleParts}
                    socialIcons={socialIcons}
                    onOpenAccount={() => {}}
                    onShare={() => void handleCopyLink()}
                    onLinkClick={() => {}}
                    onOpenFeatured={() => {}}
                    getLinkIcon={() => <Link2 className="w-[17px] h-[17px] text-white" />}
                  />
                </div>
              </aside>
            </div>
          )}
        </main>
      </div>

      <input
        ref={bioAvatarFileRef}
        type="file"
        accept="image/*"
        onChange={e => void handleSelectAvatarFile(e, 'bio')}
        className="hidden"
      />

      <AvatarCropModal
        open={cropState.open}
        source={cropState.source}
        title={
          cropState.target === 'account'
            ? 'Crop & zoom account picture'
            : 'Crop & zoom profile picture'
        }
        busy={uploadingAvatar}
        onCancel={() => setCropState(prev => ({ ...prev, open: false, source: null }))}
        onConfirm={handleConfirmAvatarCrop}
      />
    </div>
  );
}
