/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle,
  Crop,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  User as UserIcon
} from 'lucide-react';
import {
  User,
  reload,
  sendPasswordResetEmail,
  signOut,
  updateProfile
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, USER_CONSTRAINTS } from './firebase';
import { PWAInstallButton } from './PWAControls';
import { usePWAInstall } from './usePWAInstall';
import AvatarCropModal, {
  isAuthSafePhotoUrl,
  isSafeAvatarUrl,
  readFileAsDataUrl,
  uploadOrCompressAvatar
} from './AvatarCropModal';

export type AdminDefaultSection =
  | 'overview'
  | 'qrcode'
  | 'branding'
  | 'tabs'
  | 'blocks'
  | 'bio'
  | 'masterkit'
  | 'website'
  | 'inbox'
  | 'customers';

export interface AdminPreferences {
  defaultSection: AdminDefaultSection;
  sidebarCollapsed: boolean;
}

const PREFS_KEY = 'biohub_admin_prefs_v2';

export function loadAdminPreferences(): AdminPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { defaultSection: 'overview', sidebarCollapsed: false };
    const parsed = JSON.parse(raw) as Partial<AdminPreferences>;
    const validSections: AdminDefaultSection[] = [
      'overview',
      'qrcode',
      'branding',
      'tabs',
      'blocks',
      'bio',
      'masterkit',
      'website',
      'inbox',
      'customers'
    ];
    return {
      defaultSection:
        parsed.defaultSection && validSections.includes(parsed.defaultSection)
          ? parsed.defaultSection
          : 'overview',
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed)
    };
  } catch {
    return { defaultSection: 'overview', sidebarCollapsed: false };
  }
}

export function saveAdminPreferences(prefs: AdminPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

interface ProfileSettingsProps {
  user: User;
  preferences: AdminPreferences;
  onChangePreferences: (next: AdminPreferences) => void;
  onUserUpdated: () => void;
  onSignedOut: () => void;
}

const inputCls =
  'w-full px-3.5 py-2.5 rounded-lg bg-[#09090d] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#6e6e7a] transition-colors';

const labelCls = 'block text-xs font-medium text-[#b4b4c0] mb-1.5';

const sectionCls =
  'rounded-xl bg-[#0e0e13] border border-white/[0.08] p-5 sm:p-6 space-y-5';

export default function ProfileSettings({
  user,
  preferences,
  onChangePreferences,
  onUserUpdated,
  onSignedOut
}: ProfileSettingsProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { isInstalled, isInstallable, isIOS } = usePWAInstall();

  const [displayName, setDisplayName] = useState(user.displayName ?? '');
  const [photoURL, setPhotoURL] = useState(user.photoURL ?? '');
  const [cropOpen, setCropOpen] = useState(false);
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    if (!user.emailVerified) return;
    let active = true;
    getDoc(doc(db, 'users', user.uid))
      .then(snap => {
        if (!active || !snap.exists()) return;
        const storedPhoto = (snap.data() as { photoUrl?: unknown }).photoUrl;
        if (typeof storedPhoto === 'string' && storedPhoto.trim()) {
          setPhotoURL(storedPhoto);
        }
      })
      .catch(() => {
        // Keep Auth photoURL
      });
    return () => {
      active = false;
    };
  }, [user.uid, user.emailVerified]);

  const hasPasswordProvider = user.providerData.some(p => p.providerId === 'password');
  const providerLabels = user.providerData
    .map(p => (p.providerId === 'google.com' ? 'Google' : p.providerId === 'password' ? 'Email & Password' : p.providerId))
    .join(', ');

  const createdLabel = user.metadata.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    : 'Unavailable';

  const lastSignInLabel = user.metadata.lastSignInTime
    ? new Date(user.metadata.lastSignInTime).toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : 'Unavailable';

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', msg: 'Please choose a PNG, JPG, WebP, or GIF image.' });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setFeedback({ type: 'error', msg: 'Profile image must be 8 MB or smaller.' });
      return;
    }
    setFeedback(null);
    try {
      const src = await readFileAsDataUrl(file);
      setCropSource(src);
      setCropOpen(true);
    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err instanceof Error ? err.message : 'Could not open that image file.'
      });
    }
  };

  const handleConfirmAvatarCrop = async ({ blob, dataUrl }: { blob: Blob; dataUrl: string }) => {
    setUploadingAvatar(true);
    setFeedback(null);
    try {
      const path = `avatars/${user.uid}/avatar_${Date.now()}.jpg`;
      const { url, usedFallback } = await uploadOrCompressAvatar(blob, dataUrl, path);
      setPhotoURL(url);
      setCropOpen(false);
      setCropSource(null);
      setFeedback({
        type: 'ok',
        msg: usedFallback
          ? 'Cropped photo ready! Click Save profile to persist it to your account.'
          : 'Cropped photo uploaded! Click Save profile to apply it.'
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err instanceof Error ? err.message : 'Could not save cropped avatar image.'
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = displayName.trim().slice(0, USER_CONSTRAINTS.displayNameMax);
    if (!trimmedName) {
      setFeedback({ type: 'error', msg: 'Display name cannot be empty.' });
      return;
    }
    const rawPhoto = photoURL.trim();
    if (rawPhoto && !isSafeAvatarUrl(rawPhoto)) {
      setFeedback({
        type: 'error',
        msg: 'Avatar must be a valid HTTPS URL or a cropped uploaded photo.'
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      if (isAuthSafePhotoUrl(rawPhoto)) {
        await updateProfile(user, { displayName: trimmedName, photoURL: rawPhoto });
      } else if (!rawPhoto) {
        await updateProfile(user, { displayName: trimmedName, photoURL: null });
      } else {
        await updateProfile(user, { displayName: trimmedName });
      }

      // Keep Firestore profile document aligned with firestore.rules schema
      if (user.email && user.emailVerified) {
        const profileRef = doc(db, 'users', user.uid);
        const snap = await getDoc(profileRef);
        if (snap.exists()) {
          await updateDoc(profileRef, {
            displayName: trimmedName,
            photoUrl: rawPhoto,
            updatedAt: serverTimestamp()
          });
        } else {
          const authProvider = user.providerData.some(p => p.providerId === 'google.com')
            ? 'google'
            : 'password';
          await setDoc(profileRef, {
            uid: user.uid,
            displayName: trimmedName,
            email: user.email,
            photoUrl: rawPhoto,
            authProvider,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }
      }

      onUserUpdated();
      setFeedback({ type: 'ok', msg: 'Profile settings saved.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err instanceof Error ? err.message : 'Unable to save profile changes.'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!user.email) return;
    setSendingReset(true);
    setFeedback(null);
    try {
      await sendPasswordResetEmail(auth, user.email);
      setFeedback({
        type: 'ok',
        msg: `Password reset email sent to ${user.email}.`
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err instanceof Error ? err.message : 'Could not send password reset email.'
      });
    } finally {
      setSendingReset(false);
    }
  };

  const handleRefreshAccount = async () => {
    setRefreshing(true);
    setFeedback(null);
    try {
      await reload(user);
      onUserUpdated();
      setFeedback({ type: 'ok', msg: 'Account details refreshed.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err instanceof Error ? err.message : 'Could not refresh account.'
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut(auth);
      onSignedOut();
    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err instanceof Error ? err.message : 'Could not sign out.'
      });
      setSigningOut(false);
    }
  };

  const initials = (displayName || user.email || 'A')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="space-y-6 max-w-3xl">
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 flex items-center gap-2.5 text-sm ${
            feedback.type === 'ok'
              ? 'bg-[#102016] border-emerald-500/40 text-emerald-200'
              : 'bg-[#210d0f] border-red-500/45 text-red-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* Profile Identity Form */}
      <form onSubmit={handleSaveProfile} className={sectionCls}>
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] pb-4">
          <div>
            <h2 className="font-['Space_Grotesk'] text-base font-semibold text-white">
              Admin profile
            </h2>
            <p className="text-xs text-[#9a9aa6] mt-0.5">
              Update your display name and profile avatar shown across the admin workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefreshAccount}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.1] text-xs font-medium text-[#b8b8c2] hover:text-white hover:bg-white/[0.05] cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative w-20 h-20 rounded-2xl bg-[#181820] border border-white/[0.1] overflow-hidden flex items-center justify-center shrink-0">
            {photoURL ? (
              <img
                src={photoURL}
                alt={displayName || 'Admin avatar'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-['Space_Grotesk'] text-2xl font-semibold text-white/90">
                {initials || <UserIcon className="w-7 h-7 text-[#9a9aa6]" />}
              </span>
            )}
          </div>

          <div className="flex-1 space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploadingAvatar}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-white cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingAvatar ? 'Saving…' : 'Upload & crop'}</span>
              </button>
              {photoURL && (
                <>
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => {
                      setCropSource(photoURL);
                      setCropOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-white cursor-pointer disabled:opacity-50"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>Crop &amp; zoom</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoURL('')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/[0.08] text-xs font-medium text-[#b8b8c2] hover:text-red-300 hover:border-red-500/35 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </>
              )}
            </div>
            <input
              type="url"
              className={inputCls}
              placeholder={
                photoURL.startsWith('data:')
                  ? 'Cropped photo attached (or paste an https:// URL to replace)'
                  : 'Or paste an https:// image URL'
              }
              value={photoURL.startsWith('data:') ? '' : photoURL}
              onChange={e => setPhotoURL(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="admin-display-name" className={labelCls}>
              Display name
            </label>
            <input
              id="admin-display-name"
              type="text"
              maxLength={USER_CONSTRAINTS.displayNameMax}
              className={inputCls}
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder="Your name"
              required
            />
          </div>

          <div>
            <label htmlFor="admin-email-readonly" className={labelCls}>
              Email address
            </label>
            <input
              id="admin-email-readonly"
              type="email"
              readOnly
              value={user.email ?? ''}
              className={`${inputCls} opacity-75 cursor-not-allowed`}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9a9aa6] tabular-nums">
            <span>Role: Administrator</span>
            <span aria-hidden="true">·</span>
            <span>{user.emailVerified ? 'Email verified' : 'Verification pending'}</span>
            <span aria-hidden="true">·</span>
            <span>Provider: {providerLabels || 'Unknown'}</span>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>

      {/* Workspace & PWA Preferences */}
      <div className={sectionCls}>
        <div className="border-b border-white/[0.06] pb-4">
          <h2 className="font-['Space_Grotesk'] text-base font-semibold text-white">
            Workspace preferences
          </h2>
          <p className="text-xs text-[#9a9aa6] mt-0.5">
            Stored locally on this device for your admin session.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="admin-default-section" className={labelCls}>
              Default landing section
            </label>
            <select
              id="admin-default-section"
              value={preferences.defaultSection}
              onChange={e =>
                onChangePreferences({
                  ...preferences,
                  defaultSection: e.target.value as AdminDefaultSection
                })
              }
              className={inputCls}
            >
              <option value="overview">Overview</option>
              <option value="qrcode">QR Code</option>
              <option value="tabs">Tabs & Footer</option>
              <option value="blocks">Blocks (25)</option>
              <option value="bio">BioHub</option>
              <option value="masterkit">Offers</option>
              <option value="website">Website</option>
              <option value="inbox">Inbox</option>
              <option value="customers">Customers</option>
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#09090d] border border-white/[0.1] cursor-pointer">
              <span className="text-sm text-[#e4e4ec]">Collapse sidebar by default</span>
              <input
                type="checkbox"
                checked={preferences.sidebarCollapsed}
                onChange={e =>
                  onChangePreferences({
                    ...preferences,
                    sidebarCollapsed: e.target.checked
                  })
                }
                className="w-4 h-4 accent-[#ff1717] cursor-pointer"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
          <div>
            <div className="text-sm font-medium text-white">Desktop & mobile app</div>
            <p className="text-xs text-[#9a9aa6]">
              {isInstalled
                ? 'Installed as a standalone app on this device.'
                : isInstallable || isIOS
                ? 'Install LynK to launch your workspace straight from your home screen or dock.'
                : 'Add to home screen is available in Chrome, Edge, or Safari.'}
            </p>
          </div>
          <PWAInstallButton />
        </div>
      </div>

      {/* Security & Session */}
      <div className={sectionCls}>
        <div className="border-b border-white/[0.06] pb-4 flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#ff3b3b]" />
          <div>
            <h2 className="font-['Space_Grotesk'] text-base font-semibold text-white">
              Security & session
            </h2>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <dt className="text-[#9a9aa6]">Account created</dt>
            <dd className="text-sm text-white mt-0.5 tabular-nums">{createdLabel}</dd>
          </div>
          <div>
            <dt className="text-[#9a9aa6]">Last sign-in</dt>
            <dd className="text-sm text-white mt-0.5 tabular-nums">{lastSignInLabel}</dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/[0.06]">
          {hasPasswordProvider && (
            <button
              type="button"
              onClick={handleSendPasswordReset}
              disabled={sendingReset}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.09] text-xs font-medium text-white cursor-pointer disabled:opacity-50"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{sendingReset ? 'Sending…' : 'Send password reset email'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-500/35 bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-200 cursor-pointer disabled:opacity-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
          </button>
        </div>
      </div>

      <AvatarCropModal
        open={cropOpen}
        source={cropSource}
        title="Crop & zoom profile picture"
        busy={uploadingAvatar}
        onCancel={() => {
          setCropOpen(false);
          setCropSource(null);
        }}
        onConfirm={handleConfirmAvatarCrop}
      />
    </div>
  );
}
