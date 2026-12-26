/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Link2, Lock, ShoppingBag, Sparkles } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { BioLinkItem, DEFAULT_SITE_CONFIG, SiteConfig } from './siteConfig';
import BioCardRenderer from './BioCardRenderer';
import StorefrontView from './StorefrontView';
import CheckoutModal, { CheckoutItemPayload } from './CheckoutModal';
import { BioHubWordmark } from './BioHubLogo';
import {
  PUBLIC_HANDLE_DOMAIN,
  UserPageRecord,
  mergeUserBio,
  normalizeHandle
} from './handleUtils';

interface PublicUserPageProps {
  handle: string;
  currentUserUid: string | null;
  socialIcons: {
    tiktok: React.ReactNode;
    instagram: React.ReactNode;
    whatsapp: React.ReactNode;
    whatsappLarge: React.ReactNode;
    github: React.ReactNode;
  };
  onClaimHandle: (handle: string) => void;
  onOpenAccount: () => void;
  onEditOwnPage: () => void;
  onGoHome: () => void;
}

type LoadState =
  | { status: 'loading' }
  | { status: 'available' }
  | { status: 'unpublished'; ownerUid: string }
  | { status: 'found'; page: UserPageRecord };

export default function PublicUserPage({
  handle,
  currentUserUid,
  socialIcons,
  onClaimHandle,
  onOpenAccount,
  onEditOwnPage,
  onGoHome
}: PublicUserPageProps) {
  const cleanHandle = normalizeHandle(handle);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState<'links' | 'shop'>('links');
  const [checkoutItem, setCheckoutItem] = useState<CheckoutItemPayload | null>(null);

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });

    const load = async () => {
      try {
        const handleSnap = await getDoc(doc(db, 'handles', cleanHandle));
        if (!active) return;
        if (!handleSnap.exists()) {
          setState({ status: 'available' });
          return;
        }
        const ownerUid = String((handleSnap.data() as { ownerUid?: string }).ownerUid || '');
        if (!ownerUid) {
          setState({ status: 'available' });
          return;
        }
        try {
          const pageSnap = await getDoc(doc(db, 'userPages', ownerUid));
          if (!active) return;
          if (!pageSnap.exists()) {
            setState({ status: 'unpublished', ownerUid });
            return;
          }
          const data = pageSnap.data() as Record<string, unknown>;
          const ts = data.updatedAt as { toDate?: () => Date } | undefined;
          const published = Boolean(data.published);
          if (!published && currentUserUid !== ownerUid) {
            setState({ status: 'unpublished', ownerUid });
            return;
          }
          setState({
            status: 'found',
            page: {
              ownerUid,
              handle: typeof data.handle === 'string' ? data.handle : cleanHandle,
              published,
              storeEnabled: Boolean(data.storeEnabled),
              storeTitle: typeof data.storeTitle === 'string' ? data.storeTitle : 'Shop',
              storeSubtitle: typeof data.storeSubtitle === 'string' ? data.storeSubtitle : '',
              bio: mergeUserBio(data.bio as Partial<SiteConfig['bio']>, cleanHandle),
              updatedAt: ts && typeof ts.toDate === 'function' ? ts.toDate() : null
            }
          });
        } catch {
          if (active) setState({ status: 'unpublished', ownerUid });
        }
      } catch {
        if (active) setState({ status: 'available' });
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [cleanHandle, currentUserUid]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Ignore clipboard failures
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleLinkClick = (item: BioLinkItem) => {
    const url = (item.targetValue || '').trim();
    if (!url) return;
    if (/^https?:\/\//i.test(url) || /^mailto:/i.test(url) || /^tel:/i.test(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      window.open(`https://${url}`, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="min-h-screen bg-[#040406] text-white font-['Inter',system-ui,sans-serif] relative overflow-x-clip flex flex-col">
      {/* Animated Mesh Canvas */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute inset-0 bg-[linear-gradient(160deg,#040406_0%,#090609_48%,#05070e_100%)]" />
        <div className="bio-mesh-a absolute -top-28 -left-24 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,rgba(255,23,23,0.26)_0%,rgba(140,8,18,0.1)_45%,transparent_72%)] blur-3xl" />
        <div className="bio-mesh-b absolute top-1/4 -right-32 w-[480px] h-[480px] rounded-full bg-[radial-gradient(circle,rgba(255,204,0,0.14)_0%,rgba(255,23,23,0.1)_48%,transparent_74%)] blur-3xl" />
        <div className="bio-grid absolute inset-0" />
        <div className="bio-grain absolute inset-0" />
      </div>

      {/* Minimal Top Bar */}
      <header className="relative z-10 max-w-4xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2 cursor-pointer focus:outline-none active:scale-95 transition-transform"
          aria-label="LynK home"
        >
          <BioHubWordmark size="sm" withIcon forceDefault />
        </button>

        {state.status === 'found' && currentUserUid === state.page.ownerUid ? (
          <button
            type="button"
            onClick={onEditOwnPage}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-xs font-semibold text-white cursor-pointer"
          >
            <span>Edit my page</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a8a8b5] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </button>
        )}
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12">
        {state.status === 'loading' && (
          <div className="flex flex-col items-center gap-3 text-xs text-[#9a9aa6]">
            <div className="w-7 h-7 rounded-full border-2 border-white/15 border-t-[#ff1717] animate-spin" />
            <span>Loading {PUBLIC_HANDLE_DOMAIN}/{cleanHandle}…</span>
          </div>
        )}

        {state.status === 'available' && (
          <div className="w-full max-w-md rounded-3xl bg-[#0b0b10]/90 backdrop-blur-xl border border-white/[0.1] p-7 sm:p-8 text-center space-y-5 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-[#ff1717]/15 border border-[#ff1717]/40 text-[#ff4d4d] flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h1 className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {PUBLIC_HANDLE_DOMAIN}/{cleanHandle}
              </h1>
              <p className="text-sm text-[#a8a8b5] leading-relaxed">
                This username hasn&apos;t been claimed yet. Reserve it now and launch your personal LynK page in minutes.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onClaimHandle(cleanHandle)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-[#ff1717] hover:bg-[#e01212] text-sm font-bold text-white transition-colors cursor-pointer"
              >
                <span>Claim {PUBLIC_HANDLE_DOMAIN}/{cleanHandle}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="w-full py-2.5 px-5 rounded-full border border-white/[0.12] text-xs font-semibold text-[#c8c8d4] hover:text-white cursor-pointer"
              >
                Back to home
              </button>
            </div>
          </div>
        )}

        {state.status === 'unpublished' && (
          <div className="w-full max-w-md rounded-3xl bg-[#0b0b10]/90 backdrop-blur-xl border border-white/[0.1] p-7 sm:p-8 text-center space-y-5 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/[0.12] text-[#b4b4c0] flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <h1 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
                Page not published yet
              </h1>
              <p className="text-sm text-[#a8a8b5] leading-relaxed">
                <strong className="text-white">{PUBLIC_HANDLE_DOMAIN}/{cleanHandle}</strong> is reserved, and the owner hasn&apos;t published it yet.
              </p>
            </div>
            {currentUserUid === state.ownerUid ? (
              <button
                type="button"
                onClick={onEditOwnPage}
                className="w-full py-3 rounded-full bg-[#ff1717] hover:bg-[#e01212] text-sm font-bold text-white cursor-pointer"
              >
                Open My LynK Page Studio
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoHome}
                className="w-full py-2.5 rounded-full border border-white/[0.12] text-xs font-semibold text-[#c8c8d4] hover:text-white cursor-pointer"
              >
                Back to LynK
              </button>
            )}
          </div>
        )}

        {state.status === 'found' && (
          <div className="w-full flex flex-col items-center gap-6">
            {!state.page.published && (
              <div className="rounded-xl bg-amber-500/15 border border-amber-500/35 px-4 py-2 text-xs text-amber-200">
                Draft preview — only you can see this until you switch it to Published.
              </div>
            )}

            {state.page.storeEnabled && (
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.06] border border-white/[0.12] backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setActiveTab('links')}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'links' ? 'bg-white text-[#0a0a0f]' : 'text-[#b8b8c4] hover:text-white'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Links</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('shop')}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'shop' ? 'bg-white text-[#0a0a0f]' : 'text-[#b8b8c4] hover:text-white'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Shop</span>
                </button>
              </div>
            )}

            {state.page.storeEnabled && activeTab === 'shop' ? (
              <StorefrontView
                ownerUid={state.page.ownerUid}
                embedded
                config={{
                  ...DEFAULT_SITE_CONFIG.website,
                  mode: 'storefront',
                  storefrontTitle:
                    state.page.storeTitle?.trim() || `${state.page.bio.displayName}'s Shop`,
                  storefrontSubtitle: state.page.storeSubtitle || ''
                }}
                enabledTabs={['website']}
                onSelectTab={() => {}}
                onSelectProduct={item => setCheckoutItem(item)}
              />
            ) : (
              <BioCardRenderer
                bio={state.page.bio}
                isSignedIn={Boolean(currentUserUid)}
                copiedLink={copiedLink}
                roleParts={(state.page.bio.roles || '')
                  .split(/[·•|]/)
                  .map(s => s.trim())
                  .filter(Boolean)}
                socialIcons={socialIcons}
                onOpenAccount={onOpenAccount}
                onShare={() => void handleShare()}
                onLinkClick={handleLinkClick}
                onOpenFeatured={() => {}}
                getLinkIcon={() => <Link2 className="w-[17px] h-[17px] text-white" />}
              />
            )}

            <button
              type="button"
              onClick={() => onClaimHandle('')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-[#d4d4de] hover:text-white transition-colors cursor-pointer"
            >
              <span>Create your free LynK</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </main>

      {state.status === 'found' && (
        <CheckoutModal
          open={Boolean(checkoutItem)}
          item={checkoutItem}
          ownerUid={state.page.ownerUid}
          onClose={() => setCheckoutItem(null)}
        />
      )}
    </div>
  );
}
