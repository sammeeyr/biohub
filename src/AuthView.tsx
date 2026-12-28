/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  User as UserIcon,
  AlertCircle
} from 'lucide-react';
import {
  User,
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  USER_CONSTRAINTS
} from './firebase';
import { BioHubWordmark } from './BioHubLogo';
import { PUBLIC_HANDLE_DOMAIN, normalizeHandle } from './handleUtils';
import {
  clearPendingRegistration,
  loadPendingRegistration,
  savePendingRegistration,
  saveUserOnboardingState
} from './onboardingUtils';

export type AuthMode = 'login' | 'signup' | 'reset';

interface AuthViewProps {
  initialMode: AuthMode;
  user: User | null;
  authReady: boolean;
  isAdmin?: boolean;
  isPaidUser?: boolean;
  userPlan?: 'free' | 'pro';
  claimedHandle?: string;
  onAuthComplete?: (info: { isNewUser: boolean; handle: string; displayName: string }) => void;
  onOpenMyPage?: () => void;
  onOpenAdmin?: () => void;
  onOpenSuperAdmin?: () => void;
  onBack: () => void;
  onNavigateTab: (tab: 'bio' | 'main' | 'website') => void;
}

function GoogleGlyph({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
    </svg>
  );
}

function getFriendlyAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method (such as Email/Password). Sign in with that method instead.';
    case 'auth/weak-password':
      return 'Use a stronger password (at least 8 characters).';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in popup was opened. Close extra windows and try again.';
    case 'auth/popup-blocked':
      return 'Browser blocked the sign-in popup. Allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return `Domain "${host}" is not authorized for sign-in yet. Add it in Firebase Console → Authentication → Settings → Authorized domains. (${code})`;
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact support if you believe this is a mistake.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in Firebase Console (Authentication → Sign-in method).';
    case 'auth/network-request-failed':
      return 'Network issue while contacting authentication. Check your connection and retry.';
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
      return `Firebase authentication rejected this app configuration (${code}). Check API key restrictions and authorized domains in Google Cloud / Firebase Console.`;
    case 'auth/web-storage-unsupported':
      return 'Your browser blocked site storage required for sign-in. Disable strict privacy blocking or try another browser.';
    case 'auth/internal-error':
      return `Authentication service returned an internal error (${code}). Check OAuth consent screen status (Testing vs In production) and authorized origins in Google Cloud Console.`;
    default: {
      if (code) {
        return `Sign-in could not be completed (${code}). Please try again.`;
      }
      const rawMsg = error instanceof Error ? error.message.trim() : '';
      if (rawMsg && !rawMsg.startsWith('{') && rawMsg.length < 180) {
        return `Could not complete that request: ${rawMsg}`;
      }
      return 'Could not complete that request. Please check your browser console for details and try again.';
    }
  }
}

function sanitizeDisplayName(raw: string, fallbackEmail: string): string {
  const trimmed = raw.trim().slice(0, USER_CONSTRAINTS.displayNameMax);
  if (trimmed.length >= USER_CONSTRAINTS.displayNameMin) return trimmed;
  const fromEmail = fallbackEmail.split('@')[0]?.trim() || 'User';
  return fromEmail.slice(0, USER_CONSTRAINTS.displayNameMax);
}

async function ensureUserProfileDoc(currentUser: User): Promise<string> {
  if (!currentUser.emailVerified || !currentUser.email) {
    return currentUser.displayName || currentUser.email?.split('@')[0] || 'Member';
  }
  const uid = currentUser.uid;
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return typeof data.displayName === 'string' && data.displayName.length > 0
        ? data.displayName
        : sanitizeDisplayName(currentUser.displayName || '', currentUser.email);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  const pendingDraft = loadPendingRegistration();
  const providerId = currentUser.providerData[0]?.providerId;
  const authProvider: 'google' | 'password' =
    providerId === 'google.com' ? 'google' : 'password';
  const cleanName = sanitizeDisplayName(
    currentUser.displayName || pendingDraft?.fullName || '',
    currentUser.email
  );
  const cleanEmail = currentUser.email.trim().slice(0, USER_CONSTRAINTS.emailMax);

  try {
    await setDoc(ref, {
      uid,
      displayName: cleanName,
      email: cleanEmail,
      authProvider,
      plan: 'free',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return cleanName;
}

export default function AuthView({
  initialMode,
  user,
  authReady,
  isAdmin = false,
  isPaidUser = false,
  userPlan = 'free',
  claimedHandle = '',
  onAuthComplete,
  onOpenMyPage,
  onOpenAdmin,
  onOpenSuperAdmin,
  onBack,
  onNavigateTab
}: AuthViewProps) {
  const initialDraft = loadPendingRegistration();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  // Keep Full Name separate from the user's claimed username handle
  const [fullName, setFullName] = useState(initialDraft?.fullName || '');
  const [desiredHandle, setDesiredHandle] = useState(
    normalizeHandle(claimedHandle || initialDraft?.handle || '')
  );
  const [email, setEmail] = useState(initialDraft?.email || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Account profile editing state
  const [profileName, setProfileName] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [checkingVerify, setCheckingVerify] = useState(false);
  const [requestingPro, setRequestingPro] = useState(false);
  const [proRequested, setProRequested] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setErrorMsg(null);
    setInfoMsg(null);
  }, [initialMode]);

  useEffect(() => {
    const cleanProp = normalizeHandle(claimedHandle);
    if (cleanProp) {
      setDesiredHandle(cleanProp);
      savePendingRegistration({ handle: cleanProp });
    }
  }, [claimedHandle]);

  useEffect(() => {
    if (!authReady || !user) return;
    const draft = loadPendingRegistration();
    setProfileName(user.displayName || draft?.fullName || user.email?.split('@')[0] || '');
    if (user.emailVerified) {
      void ensureUserProfileDoc(user)
        .then(name => setProfileName(name))
        .catch(() => {
          // Structured error logged inside handleFirestoreError
        });
    }
  }, [authReady, user]);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    const effectiveHandle = normalizeHandle(
      desiredHandle || claimedHandle || loadPendingRegistration()?.handle || ''
    );
    const draftName = fullName.trim().slice(0, USER_CONSTRAINTS.displayNameMax);
    if (effectiveHandle || draftName) {
      savePendingRegistration({
        handle: effectiveHandle,
        fullName: draftName || undefined
      });
    }

    let signedInUser: User | null = null;
    let isNewUser = false;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      signedInUser = cred.user;
      isNewUser = Boolean(getAdditionalUserInfo(cred)?.isNewUser);
    } catch (err) {
      console.error('Google Sign-In failed:', err);
      setErrorMsg(getFriendlyAuthError(err));
      setSubmitting(false);
      return;
    }

    const resolvedName =
      signedInUser.displayName?.trim() || draftName || signedInUser.email?.split('@')[0] || '';
    if (signedInUser && (effectiveHandle || isNewUser)) {
      saveUserOnboardingState(signedInUser.uid, {
        fullName: resolvedName,
        handle: effectiveHandle || undefined,
        wizardDismissed: false
      });
    }

    // Separate post-auth Firestore profile sync so database errors never masquerade as sign-in failures
    if (signedInUser.emailVerified) {
      try {
        await ensureUserProfileDoc(signedInUser);
      } catch (profileErr) {
        console.error('Signed in, but profile sync failed:', profileErr);
        setInfoMsg(
          'Signed in with Google! Your profile record is still syncing — refresh or check your connection if changes do not appear yet.'
        );
      }
    }
    setSubmitting(false);
    if (onAuthComplete) {
      onAuthComplete({
        isNewUser,
        handle: effectiveHandle,
        displayName: resolvedName
      });
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim().slice(0, USER_CONSTRAINTS.emailMax);
    if (!USER_CONSTRAINTS.emailPattern.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await sendPasswordResetEmail(auth, trimmedEmail);
        setInfoMsg('Password reset link sent. Check your inbox and spam folder.');
      } catch (err) {
        setErrorMsg(getFriendlyAuthError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 8 && mode === 'signup') {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    if (mode === 'signup' && password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    const trimmedName = fullName.trim().slice(0, USER_CONSTRAINTS.displayNameMax);
    if (mode === 'signup' && trimmedName.length < USER_CONSTRAINTS.displayNameMin) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    const cleanTargetHandle = normalizeHandle(
      desiredHandle || claimedHandle || loadPendingRegistration()?.handle || ''
    );

    if (mode === 'signup') {
      savePendingRegistration({
        fullName: trimmedName,
        email: trimmedEmail,
        handle: cleanTargetHandle
      });
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await updateProfile(cred.user, { displayName: trimmedName });
        saveUserOnboardingState(cred.user.uid, {
          fullName: trimmedName,
          handle: cleanTargetHandle || undefined,
          wizardStep: 0,
          wizardDismissed: false
        });
        await sendEmailVerification(cred.user).catch(() => {
          // User can also resend inside the Back Office / Setup Wizard
        });
        setInfoMsg(
          'Account created! Verify your email to publish your page — your details are preserved.'
        );
        if (onAuthComplete) {
          onAuthComplete({
            isNewUser: true,
            handle: cleanTargetHandle,
            displayName: trimmedName
          });
        }
      } else {
        const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        const resolvedName =
          cred.user.displayName?.trim() || loadPendingRegistration()?.fullName || '';
        if (cleanTargetHandle) {
          saveUserOnboardingState(cred.user.uid, {
            fullName: resolvedName || undefined,
            handle: cleanTargetHandle
          });
        }
        if (cred.user.emailVerified) {
          try {
            await ensureUserProfileDoc(cred.user);
          } catch (profileErr) {
            console.error('Signed in, but profile sync failed:', profileErr);
            setInfoMsg('Signed in! Your profile record is still syncing.');
          }
        }
        if (onAuthComplete) {
          onAuthComplete({
            isNewUser: false,
            handle: cleanTargetHandle,
            displayName: resolvedName
          });
        }
      }
    } catch (err) {
      console.error('Email auth failed:', err);
      setErrorMsg(getFriendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setProfileSaved(false);

    const cleanName = profileName.trim().slice(0, USER_CONSTRAINTS.displayNameMax);
    if (cleanName.length < USER_CONSTRAINTS.displayNameMin) {
      setErrorMsg('Display name cannot be empty.');
      return;
    }

    setProfileSaving(true);
    const path = `users/${user.uid}`;
    try {
      await ensureUserProfileDoc(user);
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: cleanName,
        updatedAt: serverTimestamp()
      });
      await updateProfile(user, { displayName: cleanName });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2500);
    } catch (err) {
      setErrorMsg('Could not update your profile right now.');
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setProfileSaving(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await sendEmailVerification(user);
      setInfoMsg('Verification email sent. Check your inbox and spam folder.');
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err));
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    setCheckingVerify(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await reload(user);
      await user.getIdToken(true);
      if (auth.currentUser?.emailVerified) {
        await ensureUserProfileDoc(auth.currentUser);
        setInfoMsg('Email verified! Your profile is now synced.');
      } else {
        setInfoMsg('Not verified yet. Click the link in your inbox, then try again.');
      }
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err));
    } finally {
      setCheckingVerify(false);
    }
  };

  const handleRequestProUpgrade = async () => {
    if (!user || !user.email || !user.emailVerified) return;
    setRequestingPro(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const cleanName = sanitizeDisplayName(profileName || user.displayName || '', user.email);
      await addDoc(collection(db, 'leadSubmissions'), {
        name: cleanName.slice(0, 100),
        email: user.email.trim().slice(0, 160),
        message: `Pro account upgrade request for UID ${user.uid}. Please enable Pro access after payment confirmation.`,
        sourceBlockId: 'account-pro-upgrade',
        createdAt: serverTimestamp()
      });
      setProRequested(true);
      setInfoMsg('Upgrade request sent. We received your request and will activate Pro once approved.');
    } catch {
      setErrorMsg('Could not submit your upgrade request right now. Please try again.');
    } finally {
      setRequestingPro(false);
    }
  };

  const handleAccountPasswordReset = async () => {
    if (!user?.email) return;
    setSendingReset(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await sendPasswordResetEmail(auth, user.email);
      setInfoMsg(`Password reset email sent to ${user.email}.`);
    } catch (err) {
      setErrorMsg(getFriendlyAuthError(err));
    } finally {
      setSendingReset(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMsg(null);
    clearPendingRegistration();
    await signOut(auth);
    setPassword('');
    setConfirmPassword('');
    setProRequested(false);
    setMode('login');
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg(null);
    setInfoMsg(null);
    if (window.location.hash !== `#${next}`) {
      window.history.replaceState(null, '', `#${next}`);
    }
  };

  return (
    <div key="auth" className="min-h-[calc(100vh-11rem)] px-4 sm:px-6 py-10 sm:py-16 flex flex-col items-center justify-center animate-view-morph">
      <div className="w-full max-w-[440px] space-y-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#b8b8c2] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to site</span>
        </button>

        <div className="relative rounded-3xl bg-[#0e0e12]/95 backdrop-blur-xl border border-white/[0.1] p-6 sm:p-8 shadow-[0_28px_72px_rgba(0,0,0,0.85)] overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#ffcc00] via-[#ff1717] to-[#e50914]"
          />

          <div className="flex flex-col items-center text-center mb-6 pt-1">
            <BioHubWordmark size="md" withIcon />
            {!authReady ? (
              <p className="mt-4 text-sm text-[#a1a1ad]">Checking session…</p>
            ) : user ? (
              <>
                <h1 className="mt-4 font-['Space_Grotesk'] text-2xl font-bold text-white">
                  Your Account
                </h1>
                <p className="mt-1 text-xs text-[#a1a1ad] truncate max-w-full">
                  {user.email}
                </p>
              </>
            ) : (
              <>
                <h1 className="mt-4 font-['Space_Grotesk'] text-2xl font-bold text-white">
                  {mode === 'signup'
                    ? 'Create your account'
                    : mode === 'reset'
                    ? 'Reset your password'
                    : 'Welcome back'}
                </h1>
                <p className="mt-1.5 text-sm text-[#a1a1ad]">
                  {mode === 'signup'
                    ? claimedHandle
                      ? `Setting up your LynK account for lynk.com/${claimedHandle}`
                      : 'New here? Set up your LynK account in seconds.'
                    : mode === 'reset'
                    ? "Enter your account email and we'll send a reset link."
                    : 'Sign in to access your LynK account.'}
                </p>
              </>
            )}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-xl bg-[#ff1717]/10 border border-[#ff1717]/45 p-3.5 flex items-start gap-2.5 text-xs text-[#ffd2d2] leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 text-[#ff3b3b] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 rounded-xl bg-[#ffcc00]/10 border border-[#ffcc00]/45 p-3.5 flex items-start gap-2.5 text-xs text-[#fff1b3] leading-relaxed">
              <CheckCircle className="w-4 h-4 text-[#ffcc00] shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {!authReady ? (
            <div className="py-10 flex justify-center">
              <div className="w-6 h-6 rounded-full border-2 border-white/20 border-t-[#ff1717] animate-spin" />
            </div>
          ) : user ? (
            <div className="space-y-5">
              {!user.emailVerified && (
                <div className="rounded-2xl bg-[#161206] border border-[#ffcc00]/40 p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#ffcc00]">
                    Email verification required
                  </p>
                  <p className="text-xs text-[#d4d4dc] leading-relaxed">
                    Confirm your email address using the link sent to {user.email} to enable profile sync.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      className="px-3.5 py-2 rounded-full border border-[#ffcc00]/50 text-xs font-semibold text-[#ffcc00] hover:bg-[#ffcc00]/10 cursor-pointer"
                    >
                      Resend link
                    </button>
                    <button
                      type="button"
                      onClick={handleRefreshVerification}
                      disabled={checkingVerify}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/[0.08] text-xs font-semibold text-white hover:bg-white/[0.14] cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${checkingVerify ? 'animate-spin' : ''}`} />
                      <span>I&apos;ve verified</span>
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#b8b8c2] mb-1.5">
                    Display Name
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-[#7d7d8a] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      maxLength={USER_CONSTRAINTS.displayNameMax}
                      value={profileName}
                      onChange={e => setProfileName(e.target.value)}
                      disabled={!user.emailVerified || profileSaving}
                      placeholder="Your name"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#666673] disabled:opacity-60"
                    />
                  </div>
                </div>

                {user.emailVerified && (
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="biohub-cta-glow w-full py-3 rounded-full text-sm font-bold text-white cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
                  >
                    {profileSaved ? (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        <span>Saved</span>
                      </>
                    ) : (
                      <span>{profileSaving ? 'Saving…' : 'Save Changes'}</span>
                    )}
                  </button>
                )}
              </form>

              {/* Account Plan Summary */}
              <div className="rounded-2xl bg-[#07070c] border border-white/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs text-[#9a9aa6]">Current plan</div>
                  {isPaidUser || userPlan === 'pro' ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffcc00]">
                      <Crown className="w-3.5 h-3.5" />
                      <span>{isAdmin ? 'Admin · Pro' : 'Pro'}</span>
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-white">Free</span>
                  )}
                </div>

                <p className="text-xs text-[#a1a1ad] leading-relaxed">
                  {isPaidUser || userPlan === 'pro'
                    ? 'You have full Pro access including custom Website & Offers logo branding and automatic logo-matched themes.'
                    : 'Free includes your account profile and full site access. Upgrade to Pro to unlock custom branding and theme extraction.'}
                </p>

                {!isPaidUser && userPlan !== 'pro' && user.emailVerified && (
                  <button
                    type="button"
                    disabled={requestingPro || proRequested}
                    onClick={() => void handleRequestProUpgrade()}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#ffcc00] hover:bg-[#ffd633] text-[#111114] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span>
                      {proRequested
                        ? 'Upgrade request sent'
                        : requestingPro
                        ? 'Sending request…'
                        : 'Request Pro upgrade'}
                    </span>
                  </button>
                )}
              </div>

              <div className="pt-4 border-t border-white/[0.08] space-y-2.5">
                {onOpenMyPage && (
                  <button
                    type="button"
                    onClick={onOpenMyPage}
                    className="w-full py-2.5 rounded-full bg-[#ff1717] hover:bg-[#e01212] text-xs font-bold text-white transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Open Account Back Office</span>
                  </button>
                )}
                {isAdmin && onOpenAdmin && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="w-full py-2.5 rounded-full bg-[#ff1717]/15 border border-[#ff1717]/55 text-xs font-bold text-white hover:bg-[#ff1717] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Global Site Admin Panel</span>
                  </button>
                )}
                {isAdmin && onOpenSuperAdmin && (
                  <button
                    type="button"
                    onClick={onOpenSuperAdmin}
                    className="w-full py-2.5 rounded-full bg-white/[0.06] border border-white/[0.15] text-xs font-bold text-[#ffcc00] hover:bg-white/[0.12] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span>Open Super Admin Panel</span>
                  </button>
                )}

                {user.providerData.some(p => p.providerId === 'password') && (
                  <button
                    type="button"
                    disabled={sendingReset}
                    onClick={() => void handleAccountPasswordReset()}
                    className="w-full py-2.5 rounded-full bg-white/[0.05] border border-white/[0.1] text-xs font-semibold text-[#e4e4ec] hover:border-white/25 inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{sendingReset ? 'Sending reset link…' : 'Send password reset email'}</span>
                  </button>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('bio')}
                    className="py-2 rounded-full bg-white/[0.05] border border-white/[0.1] text-xs font-semibold text-white hover:border-[#ff1717]/60 cursor-pointer"
                  >
                    Links
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('main')}
                    className="py-2 rounded-full bg-white/[0.05] border border-white/[0.1] text-xs font-semibold text-white hover:border-[#ff1717]/60 cursor-pointer"
                  >
                    Offers
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('website')}
                    className="py-2 rounded-full bg-white/[0.05] border border-white/[0.1] text-xs font-semibold text-white hover:border-[#ff1717]/60 cursor-pointer"
                  >
                    Website
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full py-2.5 rounded-full border border-white/[0.12] text-xs font-semibold text-[#d4d4dc] hover:text-white hover:border-[#ff1717]/60 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Toggle between existing/new users */}
              {mode !== 'reset' && (
                <div className="grid grid-cols-2 p-1 rounded-full bg-white/[0.05] border border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      mode === 'login'
                        ? 'bg-[#ff1717] text-white shadow-[0_0_16px_rgba(255,23,23,0.4)]'
                        : 'text-[#a8a8b3] hover:text-white'
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className={`py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-[#ff1717] text-white shadow-[0_0_16px_rgba(255,23,23,0.4)]'
                        : 'text-[#a8a8b3] hover:text-white'
                    }`}
                  >
                    Create account
                  </button>
                </div>
              )}

              {/* Google Sign-In (instant, pre-configured) */}
              {mode !== 'reset' && (
                <>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleGoogleSignIn}
                    className="w-full py-3 px-4 rounded-full bg-white text-[#0b0b0e] hover:bg-[#f2f2f4] font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <GoogleGlyph className="w-4 h-4 shrink-0" />
                    <span>Continue with Google</span>
                  </button>

                  <div className="flex items-center gap-3 text-[11px] text-[#7d7d8a]">
                    <span className="h-px flex-1 bg-white/[0.1]" />
                    <span>or with email</span>
                    <span className="h-px flex-1 bg-white/[0.1]" />
                  </div>
                </>
              )}

              <form onSubmit={handleEmailAuth} className="space-y-3.5">
                {mode === 'signup' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#b8b8c2] mb-1.5">
                        Full Name
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-[#7d7d8a] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          autoComplete="name"
                          maxLength={USER_CONSTRAINTS.displayNameMax}
                          value={fullName}
                          onChange={e => {
                            const next = e.target.value;
                            setFullName(next);
                            savePendingRegistration({ fullName: next });
                          }}
                          placeholder="Your full name or brand"
                          className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#666673]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#b8b8c2] mb-1.5">
                        Your LynK handle <span className="font-normal text-[#7d7d8a]">(optional)</span>
                      </label>
                      <div className="flex items-center rounded-xl bg-[#060608] border border-white/[0.1] focus-within:border-[#ff1717] overflow-hidden">
                        <span className="pl-3.5 pr-1 text-xs text-[#8a8a96] select-none whitespace-nowrap">
                          {PUBLIC_HANDLE_DOMAIN}/
                        </span>
                        <input
                          type="text"
                          maxLength={30}
                          value={desiredHandle}
                          onChange={e => {
                            const next = normalizeHandle(e.target.value);
                            setDesiredHandle(next);
                            savePendingRegistration({ handle: next });
                          }}
                          placeholder="yourname"
                          className="flex-1 py-3 pr-3.5 bg-transparent text-sm text-white font-medium focus:outline-none placeholder:text-[#666673]"
                        />
                      </div>
                      {desiredHandle && (
                        <p className="mt-1 text-[11px] text-[#9a9aa6]">
                          We&apos;ll carry <span className="text-white">{PUBLIC_HANDLE_DOMAIN}/{desiredHandle}</span> straight into your setup wizard.
                        </p>
                      )}
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#b8b8c2] mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#7d7d8a] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      maxLength={USER_CONSTRAINTS.emailMax}
                      value={email}
                      onChange={e => {
                        const next = e.target.value;
                        setEmail(next);
                        if (mode === 'signup') {
                          savePendingRegistration({ email: next });
                        }
                      }}
                      placeholder="you@example.com"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#666673]"
                    />
                  </div>
                </div>

                {mode !== 'reset' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-[#b8b8c2]">
                        Password
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => switchMode('reset')}
                          className="text-xs text-[#ffcc00] hover:underline cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#7d7d8a] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter password'}
                        className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#666673]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(prev => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#8a8a96] hover:text-white cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#b8b8c2] mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#7d7d8a] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#666673]"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="biohub-cta-glow link-card-morph group w-full py-3.5 rounded-full text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-1"
                >
                  <span className="relative z-10">
                    {submitting
                      ? 'Please wait…'
                      : mode === 'signup'
                      ? 'Create Account'
                      : mode === 'reset'
                      ? 'Send Reset Link'
                      : 'Sign In'}
                  </span>
                  {!submitting && (
                    <ArrowRight className="relative z-10 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  )}
                </button>
              </form>

              <p className="text-center text-xs text-[#9a9aa6]">
                {mode === 'signup' ? (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="text-white font-semibold hover:text-[#ffcc00] cursor-pointer"
                    >
                      Sign in
                    </button>
                  </>
                ) : mode === 'reset' ? (
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="text-white font-semibold hover:text-[#ffcc00] cursor-pointer"
                  >
                    Back to sign in
                  </button>
                ) : (
                  <>
                    New user?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="text-white font-semibold hover:text-[#ffcc00] cursor-pointer"
                    >
                      Create an account
                    </button>
                  </>
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
