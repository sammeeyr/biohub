/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Share2,
  Sparkles,
  User as UserIcon
} from 'lucide-react';
import {
  BioBannerConfig,
  BioLinkItem,
  SiteConfig,
  isSafeBannerUrl,
  normalizeBioBanner
} from './siteConfig';
import { getBioTemplate } from './bioTemplates';
import { BioHubWordmark } from './BioHubLogo';
import HealthBioCard, { isHealthTemplateId } from './HealthBioTemplates';

interface SocialIcons {
  tiktok: React.ReactNode;
  instagram: React.ReactNode;
  whatsapp: React.ReactNode;
  whatsappLarge: React.ReactNode;
  github: React.ReactNode;
}

interface BioCardRendererProps {
  bio: SiteConfig['bio'];
  isSignedIn: boolean;
  copiedLink: boolean;
  roleParts: string[];
  socialIcons: SocialIcons;
  onOpenAccount: () => void;
  onShare: () => void;
  onLinkClick: (item: BioLinkItem) => void;
  onOpenFeatured: (targetSection: string) => void;
  getLinkIcon: (item: BioLinkItem) => React.ReactNode;
}

const BANNER_HEIGHT_CLASS: Record<BioBannerConfig['height'], string> = {
  compact: 'h-32',
  medium: 'h-44',
  tall: 'h-56'
};

function BioTopBanner({
  banner,
  fadeColor,
  fillParent = false,
  className = ''
}: {
  banner: BioBannerConfig;
  fadeColor: string;
  fillParent?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [banner.imageUrl]);

  const bannerUrl = (banner.imageUrl ?? '').trim();
  if (!bannerUrl || !isSafeBannerUrl(bannerUrl) || failed) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none overflow-hidden ${
        fillParent ? 'absolute inset-0' : `absolute inset-x-0 top-0 ${BANNER_HEIGHT_CLASS[banner.height]}`
      } ${className}`}
    >
      <img
        src={bannerUrl}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
        style={{
          opacity: banner.opacity / 100,
          objectPosition: `${banner.cropX}% ${banner.cropY}%`,
          transform: `scale(${banner.zoom})`,
          transformOrigin: `${banner.cropX}% ${banner.cropY}%`
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-transparent" />
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to top, ${fadeColor} 0%, ${fadeColor}b3 32%, transparent 100%)`
        }}
      />
    </div>
  );
}

function getDisplayInitials(name: string): string {
  const initials = (name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() || '')
    .join('');
  return initials || 'L';
}

function SafeCardImg({
  src,
  alt,
  className = '',
  fallback
}: {
  src?: string | null;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
}) {
  const cleanSrc = (src ?? '').trim();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [cleanSrc]);

  if (!cleanSrc || failed) {
    return fallback ? <>{fallback}</> : null;
  }

  return (
    <img
      src={cleanSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export default function BioCardRenderer({
  bio,
  isSignedIn,
  copiedLink,
  roleParts,
  socialIcons,
  onOpenAccount,
  onShare,
  onLinkClick,
  onOpenFeatured,
  getLinkIcon
}: BioCardRendererProps) {
  const template = getBioTemplate(bio.templateId);
  const id = template.id;
  const banner = normalizeBioBanner(bio.banner);
  const hasBanner = Boolean((banner.imageUrl ?? '').trim() && isSafeBannerUrl((banner.imageUrl ?? '').trim()));
  const initials = getDisplayInitials(bio.displayName);

  if (isHealthTemplateId(id)) {
    return (
      <HealthBioCard
        templateId={id}
        bio={bio}
        banner={banner}
        hasBanner={hasBanner}
        isSignedIn={isSignedIn}
        copiedLink={copiedLink}
        roleParts={roleParts}
        socialIcons={socialIcons}
        onOpenAccount={onOpenAccount}
        onShare={onShare}
        onLinkClick={onLinkClick}
        onOpenFeatured={onOpenFeatured}
      />
    );
  }

  const renderSocialRow = (
    tone: 'dark' | 'light' | 'cobalt' | 'champagne' | 'gold' | 'crimson' | 'studio'
  ) => {
    const baseBtn =
      tone === 'light'
        ? 'w-9 h-9 rounded-full bg-[#141416]/[0.06] text-[#141416] border border-[#141416]/[0.12] hover:bg-[#141416] hover:text-white flex items-center justify-center hover:-translate-y-0.5 active:scale-95 transition-all'
        : tone === 'cobalt'
        ? 'w-9 h-9 rounded-full bg-blue-500/15 text-blue-100 border border-blue-400/25 hover:bg-blue-500 hover:text-white flex items-center justify-center hover:-translate-y-0.5 active:scale-95 transition-all'
        : tone === 'champagne'
        ? 'w-9 h-9 rounded-full bg-[#1b1916] text-[#dac5a7] border border-[#dac5a7]/20 hover:bg-[#dac5a7] hover:text-[#0e0e0e] flex items-center justify-center hover:-translate-y-0.5 active:scale-95 transition-all'
        : tone === 'gold'
        ? 'w-9 h-9 rounded-full bg-[#151518] text-[#eab308] border border-[#eab308]/25 hover:bg-[#eab308] hover:text-[#080808] flex items-center justify-center hover:-translate-y-0.5 active:scale-95 transition-all'
        : tone === 'crimson'
        ? 'w-9 h-9 rounded-lg bg-[#1d1f26] text-zinc-200 border border-white/[0.1] hover:border-[#ef3e36] hover:text-white flex items-center justify-center hover:-translate-y-0.5 active:scale-95 transition-all'
        : tone === 'studio'
        ? 'w-9 h-9 rounded-xl bg-white/[0.06] text-zinc-200 border border-white/[0.12] hover:border-[#ff2e2e] hover:bg-[#ff2e2e] hover:text-white flex items-center justify-center hover:-translate-y-0.5 active:scale-95 transition-all'
        : 'w-9 h-9 rounded-full bg-white/[0.06] text-white border border-white/[0.12] hover:border-[#ff1717] hover:bg-[#ff1717] flex items-center justify-center hover:-translate-y-0.5 active:scale-95 transition-all';

    const waBtn =
      tone === 'light'
        ? 'w-9 h-9 rounded-full bg-[#141416] text-white border border-[#141416] hover:bg-[#dc2626] hover:border-[#dc2626] flex items-center justify-center hover:-translate-y-0.5 active:scale-95 transition-all'
        : tone === 'cobalt'
        ? 'w-9 h-9 rounded-full bg-blue-600 text-white border border-cyan-300/50 hover:bg-blue-500 flex items-center justify-center hover:-translate-y-0.5 active:scale-95 transition-all'
        : tone === 'champagne'
        ? 'w-9 h-9 rounded-full bg-[#dac5a7] text-[#0e0e0e] border border-[#dac5a7] hover:bg-[#ead9be] flex items-center justify-center hover:-translate-y-0.5 active:scale-95 transition-all'
        : tone === 'gold'
        ? 'w-9 h-9 rounded-full bg-[#10b981] text-white border border-[#34d399]/60 hover:bg-[#059669] flex items-center justify-center hover:-translate-y-0.5 active:scale-95 transition-all'
        : tone === 'crimson'
        ? 'w-9 h-9 rounded-lg bg-[#ef3e36] text-white border border-[#ef3e36] hover:bg-[#dc2626] flex items-center justify-center hover:-translate-y-0.5 active:scale-95 transition-all'
        : tone === 'studio'
        ? 'w-9 h-9 rounded-xl bg-[#ff2e2e] text-white border border-[#fbbf24]/50 hover:bg-[#dc2626] flex items-center justify-center hover:-translate-y-0.5 active:scale-95 transition-all'
        : 'w-9 h-9 rounded-full bg-[#ff1717] text-white border border-[#ffcc00]/55 hover:bg-[#e50914] flex items-center justify-center shadow-[0_0_14px_rgba(255,23,23,0.45)] hover:-translate-y-0.5 active:scale-95 transition-all';

    return (
      <div
        className="bio-stagger flex items-center justify-center gap-2.5 mt-4"
        style={{ '--delay': '185ms' } as React.CSSProperties}
      >
        {bio.socials.tiktok && (
          <a href={bio.socials.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok" title="TikTok" className={baseBtn}>
            {socialIcons.tiktok}
          </a>
        )}
        {bio.socials.instagram && (
          <a href={bio.socials.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram" className={baseBtn}>
            {socialIcons.instagram}
          </a>
        )}
        {bio.socials.whatsapp && (
          <a href={bio.socials.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp" className={waBtn}>
            {socialIcons.whatsapp}
          </a>
        )}
        {bio.socials.github && (
          <a href={bio.socials.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" title="GitHub" className={baseBtn}>
            {socialIcons.github}
          </a>
        )}
      </div>
    );
  };

  const renderTopControls = (light = false) => {
    const overDarkBanner = hasBanner && light;
    const useDarkPill = overDarkBanner;
    return (
      <div className="relative z-10 flex items-center justify-between gap-2 mb-5">
        {light && !overDarkBanner ? (
          <span className="font-['Space_Grotesk'] text-sm font-bold tracking-tight text-[#141416]">
            LynK
          </span>
        ) : (
          <BioHubWordmark size="xs" withIcon forceDefault />
        )}
        <button
          type="button"
          onClick={onShare}
          aria-label="Copy LynK link"
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
            useDarkPill
              ? 'bg-black/45 backdrop-blur-md border-white/20 text-white hover:bg-black/65'
              : light
              ? 'bg-[#141416]/[0.05] border-[#141416]/[0.12] text-[#141416] hover:bg-[#141416] hover:text-white'
              : 'bg-white/[0.08] backdrop-blur-md border-white/[0.14] text-[#f0f0f5] hover:border-white/35'
          }`}
        >
          {copiedLink ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </>
          )}
        </button>
      </div>
    );
  };

  const renderAccountFooter = (
    tone: 'dark' | 'light' | 'cobalt' | 'champagne' | 'gold' | 'crimson' | 'studio'
  ) => {
    const borderClass =
      tone === 'light'
        ? 'border-[#141416]/[0.1]'
        : tone === 'cobalt'
        ? 'border-blue-300/15'
        : tone === 'champagne'
        ? 'border-[#dac5a7]/15'
        : tone === 'gold'
        ? 'border-[#eab308]/20'
        : 'border-white/[0.08]';

    const btnClass =
      tone === 'light'
        ? 'bg-[#141416]/[0.05] hover:bg-[#141416] text-[#141416] hover:text-white border-[#141416]/[0.12]'
        : tone === 'cobalt'
        ? 'bg-blue-500/10 hover:bg-blue-500/25 text-blue-100 border-blue-300/25 hover:border-cyan-300/45'
        : tone === 'champagne'
        ? 'bg-[#1b1916] hover:bg-[#dac5a7] text-[#dac5a7] hover:text-[#0e0e0e] border-[#dac5a7]/20'
        : tone === 'gold'
        ? 'bg-[#141417] hover:bg-[#eab308] text-[#eab308] hover:text-[#080808] border-[#eab308]/30'
        : tone === 'crimson'
        ? 'bg-[#181a21] hover:bg-[#ef3e36] text-zinc-200 hover:text-white border-white/[0.1] hover:border-[#ef3e36]'
        : tone === 'studio'
        ? 'bg-white/[0.05] hover:bg-[#ff2e2e] text-zinc-200 hover:text-white border-white/[0.12] hover:border-[#ff2e2e]'
        : 'bg-white/[0.05] hover:bg-white/[0.12] text-[#f0f0f5] border-white/[0.12] hover:border-white/30';

    return (
      <div className={`relative z-10 mt-5 pt-3.5 border-t ${borderClass} flex items-center justify-center`}>
        <button
          type="button"
          onClick={onOpenAccount}
          aria-label={isSignedIn ? 'Open account' : 'Sign in'}
          className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer ${btnClass}`}
        >
          <UserIcon className="w-3.5 h-3.5" />
          <span>{isSignedIn ? 'Account' : 'Sign in'}</span>
        </button>
      </div>
    );
  };

  // ---------------- REFERENCE #1: PORTFOLIOHUB NOIR ("arik." editorial) ----------------
  if (id === 'portfolio-hub') {
    const shortBrand = (bio.displayName.split(' ')[0] || 'studio').toLowerCase();
    const leadRole = roleParts[0] || 'Web Designer';
    const accentRole =
      roleParts.length > 1 ? `& ${roleParts[1]}` : '& Developer';

    return (
      <div className="relative w-full max-w-[390px]">
        <div className="relative rounded-[28px] bg-[#0e0e0e] text-[#dac5a7] border border-[#272522] overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.88)]">
          {/* Floating Editorial Pill Nav */}
          <div className="relative z-20 px-4 pt-4">
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-sm bg-[#161513]/90 border border-[#dac5a7]/15 backdrop-blur-md">
              <span className="font-['Playfair_Display'] text-[15px] tracking-tight text-[#dac5a7] truncate">
                {shortBrand}.
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onShare}
                  aria-label="Copy LynK link"
                  className="w-7 h-7 rounded-sm border border-[#dac5a7]/15 text-[#dac5a7]/80 hover:text-[#dac5a7] hover:border-[#dac5a7]/40 flex items-center justify-center transition-colors cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                </button>
                <a
                  href={bio.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-[2px] bg-[#dac5a7] hover:bg-[#e8d7be] text-[#0e0e0e] text-[10px] font-semibold tracking-[0.08em] uppercase transition-colors whitespace-nowrap"
                >
                  {bio.whatsappLabel || "Let's Talk"}
                </a>
              </div>
            </div>
          </div>

          {/* Moody B&W Portrait (or Paid Banner) dissolving into #0e0e0e */}
          <div className={`relative ${hasBanner ? BANNER_HEIGHT_CLASS[banner.height] : 'h-64'} w-full -mt-2 overflow-hidden`}>
            {hasBanner ? (
              <BioTopBanner banner={banner} fadeColor="#0e0e0e" fillParent />
            ) : (
              <SafeCardImg
                src={bio.avatarUrl}
                alt={bio.displayName}
                className="w-full h-full object-cover object-[50%_18%] grayscale contrast-[1.12] brightness-[0.86]"
                fallback={
                  <div
                    role="img"
                    aria-label={bio.displayName}
                    className="w-full h-full flex items-center justify-center bg-[radial-gradient(circle_at_50%_30%,#27241f_0%,#0e0e0e_78%)] font-['Playfair_Display'] text-5xl text-[#dac5a7]/70 select-none"
                  >
                    {initials}
                  </div>
                }
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_28%,#0e0e0e_85%)]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0e0e0e] via-[#0e0e0e]/45 to-transparent"
            />
          </div>

          {/* Centered Champagne Serif Headline */}
          <div className="relative z-10 px-6 -mt-16 text-center">
            <h1 className="font-['Playfair_Display'] text-[38px] leading-[1.02] tracking-tight text-[#dac5a7] font-normal">
              <span className="block">{leadRole}</span>
              <span className="block italic text-[#e4d2b8]">{accentRole}</span>
            </h1>
            <p className="mt-3 text-xs text-[#9c9283] leading-relaxed max-w-[270px] mx-auto">
              {bio.tagline}
            </p>
            <div className="mt-4 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#b4a690]">
              <span className="w-7 h-7 rounded-full border border-[#dac5a7]/25 bg-[#161513] flex items-center justify-center">
                <ArrowDown className="w-3 h-3 text-[#dac5a7]" />
              </span>
              <span>Selected Services</span>
            </div>
          </div>

          {/* Minimal Discipline / Role Strip */}
          <div className="px-5 mt-6 mb-4 flex items-center justify-center gap-4 border-y border-[#dac5a7]/10 py-2.5 text-[10px] tracking-[0.16em] uppercase text-[#a39785] overflow-hidden">
            <span className="font-semibold text-[#dac5a7]/80 truncate">{bio.displayName}</span>
            {roleParts.slice(0, 2).map((part, i) => (
              <span key={`${part}-${i}`} className="opacity-70 truncate">
                {part}
              </span>
            ))}
          </div>

          {/* Numbered Editorial Cards (01 / 02 / 03) */}
          <div className="px-5 pb-5 space-y-2.5">
            {bio.links.map((link, index) => (
              <button
                key={link.id}
                type="button"
                onClick={() => onLinkClick(link)}
                className="w-full group rounded-[2px] bg-[#141311] hover:bg-[#1a1815] border border-[#272522] hover:border-[#dac5a7]/45 p-4 text-left transition-colors cursor-pointer"
              >
                <div className="text-[10px] font-mono text-[#7c7468] tracking-widest tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </div>
                <div className="mt-1 text-[13px] font-medium uppercase tracking-[0.06em] text-[#f0e6d6]">
                  {link.title}
                </div>
                <p className="mt-1 text-[11.5px] text-[#8f8679] leading-relaxed line-clamp-2">
                  {link.subtitle}
                </p>
                <div className="mt-3 flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-[#dac5a7]/85 group-hover:text-[#dac5a7]">
                  <span className="w-6 h-6 rounded-full border border-[#dac5a7]/25 bg-[#1d1b18] group-hover:bg-[#dac5a7] group-hover:text-[#0e0e0e] flex items-center justify-center transition-colors">
                    <ArrowUpRight className="w-3 h-3" />
                  </span>
                  <span>Explore</span>
                </div>
              </button>
            ))}

            {bio.featured.visible && (
              <button
                type="button"
                onClick={() => onOpenFeatured(bio.featured.targetSection || 'website')}
                className="w-full mt-2 rounded-[2px] bg-[#171512] border border-[#dac5a7]/25 hover:border-[#dac5a7]/60 p-3 flex items-center gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="w-16 h-14 rounded-[2px] overflow-hidden shrink-0 bg-[#0e0e0e] border border-[#dac5a7]/15">
                  <SafeCardImg
                    src={bio.featured.imageUrl}
                    alt={bio.featured.title}
                    className="w-full h-full object-cover object-top grayscale hover:grayscale-0 transition-all"
                    fallback={
                      <div className="w-full h-full flex items-center justify-center text-[#dac5a7]/55">
                        <Sparkles className="w-4 h-4" />
                      </div>
                    }
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] uppercase tracking-[0.14em] text-[#dac5a7]/80 truncate">
                    {bio.featured.label}
                  </div>
                  <div className="font-['Playfair_Display'] italic text-sm text-[#f5efe6] truncate">
                    {bio.featured.title}
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#dac5a7] shrink-0" />
              </button>
            )}

            {renderSocialRow('champagne')}
            {renderAccountFooter('champagne')}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- REFERENCE #2: BUSINESSHUB GOLD (Executive Onyx) ----------------
  if (id === 'business-hub') {
    const headlineLead = bio.showcase.taglineLead || 'Build Authority.';
    const headlineAccent = bio.showcase.taglineAccent || 'Grow Smarter.';
    const communityUrl = bio.socials.whatsapp || bio.whatsappUrl;

    return (
      <div className="relative w-full max-w-[390px]">
        <div
          aria-hidden="true"
          className="absolute -inset-2 rounded-[36px] bg-[radial-gradient(circle_at_25%_20%,rgba(234,179,8,0.18),rgba(16,185,129,0.08),transparent_72%)] blur-2xl"
        />
        <div
          className="relative rounded-[28px] bg-[#080808] text-white border border-[#eab308]/25 overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.9)]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
            backgroundSize: '28px 28px'
          }}
        >
          {/* Warm corner aura */}
          <BioTopBanner banner={banner} fadeColor="#080808" className="z-0" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -left-12 w-56 h-56 rounded-full bg-[#eab308]/12 blur-3xl"
          />

          <div className="relative z-10 px-5 pt-4 pb-6">
            {/* Compact Top Bar */}
            <div className="flex items-center justify-between gap-2 mb-4">
              <span className="inline-flex items-center gap-2">
                <span className="w-7 h-7 rounded-sm bg-[#eab308] text-[#080808] font-['Playfair_Display'] font-bold text-sm flex items-center justify-center">
                  {(bio.displayName[0] || 'B').toUpperCase()}
                </span>
                <span className="text-[11px] font-semibold tracking-wide text-[#f3f4f6] truncate max-w-[140px]">
                  {bio.displayName}
                </span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onShare}
                  aria-label="Copy LynK link"
                  className="w-8 h-8 rounded-lg bg-[#141417] border border-white/[0.1] text-zinc-200 hover:border-[#eab308]/60 flex items-center justify-center transition-colors cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Subtle Authority Line */}
            <p className="text-[11px] text-[#eab308] font-medium tracking-wide mb-2">
              {roleParts[0] || 'BusinessHub Executive'}
            </p>

            {/* Bold White + Gold Serif Headline */}
            <h1 className="font-['Playfair_Display'] text-[31px] leading-[1.08] font-bold tracking-tight">
              <span className="text-white">{headlineLead} </span>
              <span className="text-[#eab308]">{headlineAccent}</span>
            </h1>

            <p className="mt-2.5 text-xs text-zinc-400 leading-relaxed">{bio.tagline}</p>

            {/* Dual CTA Row: Solid Gold + Gold Outlined */}
            <div className="mt-4 grid grid-cols-1 gap-2">
              <a
                href={bio.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-4 py-3 rounded-lg bg-[#eab308] hover:bg-[#facc15] text-[#0a0a0a] font-bold text-xs flex items-center justify-between transition-colors shadow-[0_6px_22px_rgba(234,179,8,0.28)]"
              >
                <span>{bio.whatsappLabel || 'Book a Consultation'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </a>

              {bio.featured.visible && (
                <button
                  type="button"
                  onClick={() => onOpenFeatured(bio.featured.targetSection || 'offers')}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#0f0f12] hover:bg-[#17171c] border border-[#eab308]/55 text-[#eab308] font-semibold text-xs flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="truncate">{bio.featured.label || 'Watch The Show'}</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                </button>
              )}
            </div>

            {/* Emerald WhatsApp Community Pill */}
            <a
              href={communityUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 w-full px-3 py-2.5 rounded-full bg-[linear-gradient(90deg,#22c55e_0%,#10b981_60%,#059669_100%)] hover:brightness-105 text-white flex items-center justify-between gap-2.5 shadow-[0_10px_28px_rgba(16,185,129,0.28)] transition-all"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-white text-[#10b981] flex items-center justify-center shrink-0">
                  {socialIcons.whatsapp}
                </span>
                <span className="min-w-0 text-left">
                  <span className="block text-[9px] uppercase tracking-[0.12em] text-emerald-50/90 font-semibold leading-none">
                    Join Free Community
                  </span>
                  <span className="block text-xs font-bold leading-tight truncate mt-0.5">
                    {bio.displayName} Circle
                  </span>
                </span>
              </span>
              <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </a>

            {/* Portrait Card with Bottom Dark Nameplate Overlay */}
            <div className="mt-5 relative rounded-2xl overflow-hidden border border-white/[0.12] bg-[#16161a] h-64">
              <SafeCardImg
                src={bio.avatarUrl}
                alt={bio.displayName}
                className="w-full h-full object-cover object-top"
                fallback={
                  <div
                    role="img"
                    aria-label={bio.displayName}
                    className="w-full h-full flex items-center justify-center bg-[radial-gradient(circle_at_50%_30%,#272214_0%,#111114_80%)] font-['Playfair_Display'] text-5xl font-bold text-[#eab308]/80 select-none"
                  >
                    {initials}
                  </div>
                }
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent"
              />
              <div className="absolute inset-x-3 bottom-3 rounded-xl bg-black/72 border border-white/[0.12] backdrop-blur-md px-3.5 py-2.5">
                <div className="text-[10px] font-medium text-[#eab308] truncate">
                  {roleParts[0] || 'Founder & Advisor'}
                </div>
                <div className="font-['Playfair_Display'] text-base font-bold text-white leading-tight truncate">
                  {bio.displayName}
                </div>
                <div className="text-[10.5px] text-zinc-300 truncate mt-0.5">
                  {roleParts.join(' • ')}
                </div>
              </div>
            </div>

            {/* Links List */}
            <div className="mt-4 space-y-2">
              {bio.links.map(link => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onLinkClick(link)}
                  className="w-full group px-3.5 py-3 rounded-xl bg-[#111114] hover:bg-[#17171b] border border-white/[0.08] hover:border-[#eab308]/50 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[#eab308]/12 border border-[#eab308]/25 flex items-center justify-center shrink-0">
                      {getLinkIcon(link)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-white truncate">{link.title}</div>
                      <div className="text-[11px] text-zinc-400 truncate">{link.subtitle}</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-[#eab308] shrink-0" />
                </button>
              ))}
            </div>

            {/* Clean Bottom Summary Strip (real counts from profile) */}
            <div className="mt-5 pt-4 border-t border-white/[0.08] grid grid-cols-2 gap-4">
              <div>
                <div className="font-['Playfair_Display'] text-xl font-bold text-[#eab308] tabular-nums">
                  {bio.links.length}
                </div>
                <div className="text-[10.5px] text-zinc-400">Direct Links</div>
              </div>
              <div>
                <div className="font-['Playfair_Display'] text-xl font-bold text-[#eab308] tabular-nums">
                  {Math.max(1, roleParts.length)}
                </div>
                <div className="text-[10.5px] text-zinc-400">Core Focus Areas</div>
              </div>
            </div>

            {renderSocialRow('gold')}
            {renderAccountFooter('gold')}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- REFERENCE #3: STOREHUB HAVEN ("REXO — DIGITAL HAVEN") ----------------
  if (id === 'store-hub') {
    const words = bio.displayName.trim().split(/\s+/);
    const displayLine1 = (words[0] || 'DIGITAL').toUpperCase();
    const displayLine2 = (words.slice(1).join(' ') || 'HAVEN').toUpperCase();

    return (
      <div className="relative w-full max-w-[390px]">
        <div className="relative rounded-[28px] bg-[#101114] text-white border border-white/[0.1] overflow-hidden p-3 shadow-[0_28px_80px_rgba(0,0,0,0.9)] space-y-2.5">
          {/* HERO BENTO TILE */}
          <div className="relative rounded-2xl bg-[linear-gradient(135deg,#2b2c30_0%,#141519_62%,#0d0e11_100%)] border border-white/[0.08] overflow-hidden min-h-[245px] p-4 flex flex-col justify-between">
            {hasBanner ? (
              <BioTopBanner banner={banner} fadeColor="#141519" fillParent className="z-0" />
            ) : (
              <SafeCardImg
                src={bio.avatarUrl}
                alt={bio.displayName}
                className="pointer-events-none absolute right-0 bottom-0 h-full w-[62%] object-cover object-top opacity-55"
              />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#1c1d22_28%,rgba(20,21,25,0.65)_62%,rgba(16,17,20,0.35)_100%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 right-6 w-40 h-28 rounded-full bg-[#ef3e36]/30 blur-3xl"
            />

            {/* Top Nav inside Hero Tile */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-4 h-4 text-[#ef3e36] shrink-0" />
                <span className="font-['Space_Grotesk'] text-xs font-bold tracking-[0.14em] uppercase truncate">
                  {displayLine1}
                </span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onShare}
                  aria-label="Copy LynK link"
                  className="w-7 h-7 rounded-lg bg-black/35 border border-white/[0.12] text-zinc-200 hover:border-[#ef3e36] flex items-center justify-center transition-colors cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Hero Kicker + Red CTA + Bold Display Headline */}
            <div className="relative z-10 mt-6 space-y-2.5 max-w-[78%]">
              <div className="text-[10px] uppercase tracking-[0.12em] text-zinc-300 truncate">
                {roleParts[0] || 'Digital Storefront'}
              </div>
              <a
                href={bio.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#ef3e36] hover:bg-[#dc2626] text-white text-[11px] font-semibold transition-colors shadow-[0_8px_20px_rgba(239,62,54,0.35)]"
              >
                <span>{bio.whatsappLabel || 'Explore Products'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
              <h1 className="font-['Space_Grotesk'] leading-[0.94] pt-1">
                <span className="block text-sm font-medium tracking-[0.06em] text-zinc-200">
                  {displayLine1}
                </span>
                <span className="block text-[34px] font-bold tracking-tight bg-[linear-gradient(90deg,#ffffff_0%,#a1a1aa_100%)] bg-clip-text text-transparent">
                  {displayLine2}
                </span>
              </h1>
            </div>
          </div>

          {/* FEATURED PRODUCT SPOTLIGHT CARD */}
          {bio.featured.visible && (
            <button
              type="button"
              onClick={() => onOpenFeatured(bio.featured.targetSection || 'offers')}
              className="w-full rounded-2xl bg-[#181920] border border-white/[0.08] hover:border-[#ef3e36]/55 overflow-hidden text-left transition-colors cursor-pointer group"
            >
              <div className="relative h-36 w-full bg-[#0d0d10]">
                <SafeCardImg
                  src={bio.featured.imageUrl}
                  alt={bio.featured.title}
                  className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
                  fallback={
                    <div className="w-full h-full flex items-center justify-center bg-[linear-gradient(135deg,#252730_0%,#121318_100%)] text-[#ef3e36]/75">
                      <Sparkles className="w-7 h-7" />
                    </div>
                  }
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#1d1f26] via-transparent to-black/25"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#ef3e36] text-white text-[10px] font-bold tracking-wide">
                  {bio.featured.label || '20% Off'}
                </span>
              </div>
              <div className="bg-[#232631] px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-['Space_Grotesk'] text-sm font-semibold text-white truncate">
                    {bio.featured.title}
                  </div>
                  <div className="text-[11px] font-semibold text-[#ef3e36] mt-0.5">
                    Tap to view offer
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#ef3e36] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          )}

          {/* BOTTOM ASYMMETRIC BENTO ROW (Red Arrow Square + Dark Promo Block) */}
          <div className="grid grid-cols-[106px_1fr] gap-2.5">
            <button
              type="button"
              onClick={() => onOpenFeatured('offers')}
              className="rounded-2xl bg-[#16171d] border border-white/[0.08] hover:border-[#ef3e36]/55 p-2.5 flex flex-col justify-between gap-2 text-left transition-colors cursor-pointer"
            >
              <span className="w-full h-11 rounded-xl bg-[#ef3e36] hover:bg-[#dc2626] text-white flex items-center justify-center transition-colors">
                <ArrowRight className="w-4 h-4" />
              </span>
              <div>
                <div className="font-['Space_Grotesk'] text-2xl font-bold leading-none text-white tabular-nums">
                  {bio.links.length}
                </div>
                <div className="text-[10px] text-zinc-400 mt-1 leading-tight">
                  Store Offers &amp; Links
                </div>
              </div>
            </button>

            <div className="rounded-2xl bg-[#272a36] border border-white/[0.08] p-3.5 flex justify-between gap-2">
              <div className="min-w-0 flex flex-col justify-between gap-2">
                <p className="text-[12px] text-zinc-200 font-medium leading-snug line-clamp-3">
                  {bio.tagline}
                </p>
                <div className="text-[10px] uppercase tracking-[0.12em] text-zinc-400">
                  Instant Access
                </div>
              </div>
              <div
                aria-hidden="true"
                className="flex items-center justify-center border-l border-white/[0.08] pl-2 shrink-0"
              >
                <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-zinc-400 [writing-mode:vertical-rl] rotate-180">
                  STOREHUB
                </span>
              </div>
            </div>
          </div>

          {/* STORE LINKS */}
          <div className="space-y-2 pt-0.5">
            {bio.links.map(link => (
              <button
                key={link.id}
                type="button"
                onClick={() => onLinkClick(link)}
                className="w-full group px-3.5 py-2.5 rounded-xl bg-[#181a21] hover:bg-[#20232c] border border-white/[0.08] hover:border-[#ef3e36]/50 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-[#101114] border border-white/[0.08] flex items-center justify-center shrink-0">
                    {getLinkIcon(link)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-white truncate">{link.title}</div>
                    <div className="text-[11px] text-zinc-400 truncate">{link.subtitle}</div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-500 group-hover:text-[#ef3e36] shrink-0" />
              </button>
            ))}
          </div>

          {renderSocialRow('crimson')}
          {renderAccountFooter('crimson')}
        </div>
      </div>
    );
  }

  // ---------------- CREATORHUB SPOTLIGHT (Banner + 2-Col Bento) ----------------
  if (id === 'creator-studio') {
    return (
      <div className="relative w-full max-w-[390px]">
        <div className="relative rounded-[30px] bg-[#0c0d11] border border-white/[0.1] overflow-hidden shadow-[0_28px_72px_rgba(0,0,0,0.82)]">
          {/* Atmospheric Banner Header */}
          <div
            className={`${
              hasBanner ? `${BANNER_HEIGHT_CLASS[banner.height]} min-h-36` : 'h-32'
            } w-full relative overflow-hidden bg-[linear-gradient(125deg,#1f0d10_0%,#11131a_55%,#271b0d_100%)] px-5 pt-4`}
          >
            <BioTopBanner banner={banner} fadeColor="#0c0d11" fillParent />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 right-0 w-44 h-44 rounded-full bg-[#ff2e2e]/20 blur-3xl"
            />
            {renderTopControls(false)}
          </div>

          <div className="px-5 pb-6 -mt-14 relative z-10">
            <div className="flex flex-col items-center text-center gap-3 mb-3.5">
              <div className="w-36 h-36 rounded-2xl overflow-hidden bg-[#161820] ring-4 ring-[#0c0d11] shrink-0 border border-white/[0.12] shadow-xl">
                <SafeCardImg
                  src={bio.avatarUrl}
                  alt={bio.displayName}
                  className="w-full h-full object-cover object-top"
                  fallback={
                    <div
                      role="img"
                      aria-label={bio.displayName}
                      className="w-full h-full flex items-center justify-center bg-[#1c1f29] font-['Space_Grotesk'] text-3xl font-bold text-[#fbbf24] select-none"
                    >
                      {initials}
                    </div>
                  }
                />
              </div>
              <div className="min-w-0">
                <h1 className="font-['Space_Grotesk'] text-lg font-bold text-white truncate">
                  {bio.displayName}
                </h1>
                <p className="text-[11px] text-[#fbbf24] truncate">{roleParts.join(' · ')}</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">{bio.tagline}</p>

            {/* Primary Action */}
            <a
              href={bio.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full px-4 py-3 rounded-xl bg-[#ff2e2e] hover:bg-[#dc2626] text-white font-bold text-sm flex items-center justify-between transition-colors mb-3.5 shadow-[0_8px_24px_rgba(255,46,46,0.28)]"
            >
              <span className="flex items-center gap-2.5">
                {socialIcons.whatsapp}
                <span>{bio.whatsappLabel}</span>
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </a>

            {/* 2-Column Bento Quick Links */}
            <div className="grid grid-cols-2 gap-2.5">
              {bio.links.map(link => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onLinkClick(link)}
                  className="group rounded-2xl bg-[#161820] hover:bg-[#1d202b] border border-white/[0.08] hover:border-[#ff2e2e]/50 p-3.5 flex flex-col justify-between gap-2.5 text-left transition-all cursor-pointer min-h-[104px]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="w-8 h-8 rounded-xl bg-[#0c0d11] border border-white/[0.1] flex items-center justify-center shrink-0">
                      {getLinkIcon(link)}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#fbbf24] transition-colors shrink-0" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white leading-snug line-clamp-2">
                      {link.title}
                    </div>
                    <div className="text-[10.5px] text-slate-400 truncate mt-0.5">
                      {link.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {bio.featured.visible && (
              <button
                type="button"
                onClick={() => onOpenFeatured(bio.featured.targetSection || 'offers')}
                className="mt-3.5 w-full rounded-2xl bg-[#161820] border border-[#fbbf24]/28 hover:border-[#fbbf24]/60 p-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="w-16 h-14 rounded-xl overflow-hidden bg-slate-900 shrink-0">
                  <SafeCardImg
                    src={bio.featured.imageUrl}
                    alt={bio.featured.title}
                    className="w-full h-full object-cover object-top"
                    fallback={
                      <div className="w-full h-full flex items-center justify-center text-[#fbbf24]/70">
                        <Sparkles className="w-4 h-4" />
                      </div>
                    }
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-medium text-[#fbbf24] truncate">{bio.featured.label}</div>
                  <div className="text-xs font-bold text-white truncate">{bio.featured.title}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#fbbf24] shrink-0" />
              </button>
            )}

            {renderSocialRow('studio')}
            {renderAccountFooter('studio')}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- SERVICEHUB ATELIER (Espresso + Champagne Booking) ----------------
  if (id === 'service-hub') {
    return (
      <div className="relative w-full max-w-[390px]">
        <div className="relative rounded-[30px] bg-[#110f0d] text-[#f8f4ee] border border-[#d4b483]/22 overflow-hidden shadow-[0_28px_72px_rgba(0,0,0,0.86)]">
          {/* Portrait Hero with Warm Espresso Scrim */}
          <div className={`relative ${hasBanner ? BANNER_HEIGHT_CLASS[banner.height] : 'h-56'} w-full bg-[#1b1815]`}>
            {hasBanner ? (
              <BioTopBanner banner={banner} fadeColor="#110f0d" fillParent />
            ) : (
              <SafeCardImg
                src={bio.avatarUrl}
                alt={bio.displayName}
                className="w-full h-full object-cover object-[50%_20%]"
                fallback={
                  <div
                    role="img"
                    aria-label={bio.displayName}
                    className="w-full h-full flex items-center justify-center bg-[radial-gradient(circle_at_50%_30%,#2a241d_0%,#110f0d_82%)] font-['Playfair_Display'] text-5xl text-[#d4b483]/75 select-none"
                  >
                    {initials}
                  </div>
                }
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#110f0d] via-[#110f0d]/45 to-black/35"
            />
            <div className="absolute inset-x-0 top-0 px-5 pt-4">{renderTopControls(false)}</div>
            <div className="absolute inset-x-0 bottom-0 px-5 pb-4">
              <p className="text-[10.5px] uppercase tracking-[0.16em] text-[#d4b483]">
                {roleParts[0] || 'Appointments & Services'}
              </p>
              <h1 className="font-['Playfair_Display'] text-[28px] leading-tight text-[#f8f4ee] mt-0.5">
                {bio.displayName}
              </h1>
            </div>
          </div>

          <div className="px-5 pt-1 pb-6 space-y-3.5">
            <p className="text-xs text-[#b7aea2] leading-relaxed">{bio.tagline}</p>

            <a
              href={bio.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full px-4 py-3 rounded-lg bg-[#d4b483] hover:bg-[#e1c69c] text-[#110f0d] font-bold text-xs uppercase tracking-[0.08em] flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-2">
                {socialIcons.whatsapp}
                <span>{bio.whatsappLabel || 'Book an Appointment'}</span>
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </a>

            {/* Numbered Service Menu */}
            <div className="divide-y divide-[#d4b483]/15 border-y border-[#d4b483]/15">
              {bio.links.map((link, idx) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onLinkClick(link)}
                  className="w-full py-3.5 group flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="font-mono text-[11px] text-[#d4b483]/80 tabular-nums shrink-0">
                      0{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium text-[#f8f4ee] truncate">
                        {link.title}
                      </div>
                      <div className="text-[11px] text-[#9e9589] truncate mt-0.5">
                        {link.subtitle}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#d4b483]/75 group-hover:text-[#d4b483] shrink-0" />
                </button>
              ))}
            </div>

            {bio.featured.visible && (
              <button
                type="button"
                onClick={() => onOpenFeatured(bio.featured.targetSection || 'offers')}
                className="w-full rounded-xl bg-[#1b1815] border border-[#d4b483]/25 hover:border-[#d4b483]/55 p-3 flex items-center gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-[#110f0d]">
                  <SafeCardImg
                    src={bio.featured.imageUrl}
                    alt={bio.featured.title}
                    className="w-full h-full object-cover object-top"
                    fallback={
                      <div className="w-full h-full flex items-center justify-center text-[#d4b483]/70">
                        <Sparkles className="w-4 h-4" />
                      </div>
                    }
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10.5px] uppercase tracking-[0.1em] text-[#d4b483] truncate">
                    {bio.featured.label}
                  </div>
                  <div className="text-xs font-semibold text-[#f8f4ee] truncate mt-0.5">
                    {bio.featured.title}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#d4b483] shrink-0" />
              </button>
            )}

            {renderSocialRow('champagne')}
            {renderAccountFooter('champagne')}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- ARTISTHUB STAGE (Midnight Noir Poster) ----------------
  if (id === 'artist-hub') {
    return (
      <div className="relative w-full max-w-[390px]">
        <div className="relative rounded-[28px] bg-[#09090b] text-white border border-white/[0.12] overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.92)]">
          {/* Full-Bleed Stage Cover Hero */}
          <div
            className={`relative ${
              hasBanner ? `${BANNER_HEIGHT_CLASS[banner.height]} min-h-[210px]` : 'h-60'
            } w-full bg-[#141418]`}
          >
            {hasBanner ? (
              <BioTopBanner banner={banner} fadeColor="#09090b" fillParent />
            ) : (
              <SafeCardImg
                src={bio.featured.imageUrl || bio.avatarUrl}
                alt={bio.displayName}
                className="w-full h-full object-cover object-center contrast-[1.08]"
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/50 to-black/35"
            />
            <div className="absolute inset-x-0 top-0 px-5 pt-4">{renderTopControls(false)}</div>
            <div className="absolute inset-x-5 bottom-4 flex items-end gap-3.5">
              <div className="w-28 h-28 rounded-2xl overflow-hidden border border-[#e4d5be]/35 bg-[#09090b] shrink-0 shadow-xl">
                <SafeCardImg
                  src={bio.avatarUrl}
                  alt={bio.displayName}
                  className="w-full h-full object-cover object-top"
                  fallback={
                    <div
                      role="img"
                      aria-label={bio.displayName}
                      className="w-full h-full flex items-center justify-center bg-[#18181f] font-['Playfair_Display'] italic text-3xl text-[#e4d5be] select-none"
                    >
                      {initials}
                    </div>
                  }
                />
              </div>
              <div className="min-w-0 pb-1">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#ef3e36] font-semibold truncate">
                  {roleParts.join(' · ')}
                </p>
                <h1 className="font-['Playfair_Display'] italic text-[26px] leading-none text-[#e4d5be] truncate mt-1">
                  {bio.displayName}
                </h1>
              </div>
            </div>
          </div>

          <div className="px-5 pb-6 pt-2 space-y-3.5">
            <p className="text-xs text-zinc-400 leading-relaxed">{bio.tagline}</p>

            {/* Featured Release Block */}
            {bio.featured.visible && (
              <button
                type="button"
                onClick={() => onOpenFeatured(bio.featured.targetSection || 'offers')}
                className="w-full rounded-xl bg-[#141418] border border-[#ef3e36]/35 hover:border-[#ef3e36] p-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[#ef3e36] font-semibold">
                    {bio.featured.label || 'Out Now'}
                  </div>
                  <div className="font-['Space_Grotesk'] text-sm font-bold text-[#e4d5be] truncate mt-0.5">
                    {bio.featured.title}
                  </div>
                </div>
                <span className="w-8 h-8 rounded-full bg-[#ef3e36] text-white flex items-center justify-center shrink-0">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </button>
            )}

            {/* Tracklist / Release Rows */}
            <div className="space-y-2">
              {bio.links.map((link, idx) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onLinkClick(link)}
                  className="w-full group px-3.5 py-3 rounded-xl bg-[#111115] hover:bg-[#191920] border border-white/[0.08] hover:border-[#e4d5be]/40 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-[11px] font-bold text-[#ef3e36] tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-white truncate">{link.title}</div>
                      <div className="text-[11px] text-zinc-400 truncate">{link.subtitle}</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-[#e4d5be] shrink-0" />
                </button>
              ))}
            </div>

            <a
              href={bio.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full px-4 py-3 rounded-xl bg-[#e4d5be] hover:bg-white text-[#09090b] font-bold text-xs uppercase tracking-[0.08em] flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-2">
                {socialIcons.whatsapp}
                <span>{bio.whatsappLabel || 'Book a Performance'}</span>
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </a>

            {renderSocialRow('crimson')}
            {renderAccountFooter('crimson')}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- TEMPLATE: STUDIO EDITORIAL (LIGHT) ----------------
  if (id === 'editorial-light') {
    return (
      <div className="relative w-full max-w-[390px]">
        <div className="relative overflow-hidden rounded-[30px] bg-[#f5f3ee] text-[#141416] border border-[#141416]/15 px-6 pt-5 pb-6 shadow-[0_28px_72px_rgba(0,0,0,0.55)]">
          <BioTopBanner banner={banner} fadeColor="#f5f3ee" className="z-0" />
          {renderTopControls(true)}

          <div className="relative z-10 flex flex-col items-center text-center gap-3.5 pb-5 border-b border-[#141416]/12">
            <div className="w-[148px] h-[148px] rounded-2xl overflow-hidden bg-[#e5e2d9] shrink-0 border border-[#141416]/10 shadow-md">
              <SafeCardImg
                src={bio.avatarUrl}
                alt={bio.displayName}
                className="w-full h-full object-cover object-top"
                fallback={
                  <div
                    role="img"
                    aria-label={bio.displayName}
                    className="w-full h-full flex items-center justify-center bg-[#e5e2d9] font-['Space_Grotesk'] text-3xl font-bold text-[#141416] select-none"
                  >
                    {initials}
                  </div>
                }
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-['Space_Grotesk'] text-[22px] font-bold tracking-tight text-[#141416] leading-tight">
                {bio.displayName}
              </h1>
              <p className="mt-1 text-[11px] font-medium text-[#71717a]">{roleParts.join(' · ')}</p>
              <p className="mt-2 text-xs text-[#3f3f46] leading-relaxed max-w-[290px] mx-auto">{bio.tagline}</p>
            </div>
          </div>

          <div className="pt-4">
            <a
              href={bio.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full px-4 py-3 rounded-lg bg-[#141416] hover:bg-[#b45309] text-white font-semibold text-sm flex items-center justify-between transition-colors"
            >
              <span className="flex items-center gap-2.5">
                {socialIcons.whatsapp}
                <span>{bio.whatsappLabel}</span>
              </span>
              <ArrowUpRight className="w-4 h-4 shrink-0" />
            </a>
          </div>

          <div className="mt-4 divide-y divide-[#141416]/12 border-y border-[#141416]/12">
            {bio.links.map((link, index) => (
              <button
                key={link.id}
                type="button"
                onClick={() => onLinkClick(link)}
                className="w-full py-3.5 group flex items-center justify-between gap-3 text-left hover:bg-[#141416]/[0.03] transition-colors cursor-pointer"
              >
                <div className="flex items-baseline gap-3 min-w-0">
                  <span className="font-mono text-[11px] text-[#8a8a93] tabular-nums shrink-0">
                    0{index + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#141416] leading-tight truncate">
                      {link.title}
                    </div>
                    <div className="text-[11px] text-[#6b6b73] truncate mt-0.5">
                      {link.subtitle}
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#71717a] group-hover:text-[#141416] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </button>
            ))}
          </div>

          {bio.featured.visible && (
            <button
              type="button"
              onClick={() => onOpenFeatured(bio.featured.targetSection || 'offers')}
              className="mt-4 w-full rounded-xl bg-white border border-[#141416]/12 hover:border-[#141416]/40 p-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer"
            >
              <div className="w-16 h-14 rounded-lg overflow-hidden bg-[#e5e2d9] shrink-0">
                <SafeCardImg
                  src={bio.featured.imageUrl}
                  alt={bio.featured.title}
                  className="w-full h-full object-cover object-top"
                  fallback={
                    <div className="w-full h-full flex items-center justify-center text-[#b45309]/70">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  }
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-[#b45309] truncate">{bio.featured.label}</div>
                <div className="text-xs font-bold text-[#141416] truncate">{bio.featured.title}</div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#141416] shrink-0" />
            </button>
          )}

          {renderSocialRow('light')}
          {renderAccountFooter('light')}
        </div>
      </div>
    );
  }

  // ---------------- TEMPLATE: COBALT ADVISORY ----------------
  if (id === 'cobalt-glass') {
    return (
      <div className="relative w-full max-w-[390px]">
        <div
          aria-hidden="true"
          className="absolute -inset-2 rounded-[38px] bg-[radial-gradient(circle_at_25%_15%,rgba(59,130,246,0.4),rgba(34,211,238,0.16),transparent_72%)] blur-2xl"
        />
        <div className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(165deg,#0c1c3e_0%,#071022_55%,#091326_100%)] border border-blue-400/25 px-5 pt-4 pb-6 shadow-[0_28px_72px_rgba(0,0,0,0.8)]">
          <BioTopBanner banner={banner} fadeColor="#0a1630" className="z-0" />
          {renderTopControls(false)}

          <div className="relative z-10 text-center mb-5">
            <div className="relative inline-flex items-center justify-center mb-4">
              <div className="w-44 h-44 rounded-full overflow-hidden ring-2 ring-cyan-300/60 shadow-[0_0_28px_rgba(59,130,246,0.45)] bg-slate-900">
                <SafeCardImg
                  src={bio.avatarUrl}
                  alt={bio.displayName}
                  className="w-full h-full object-cover object-top"
                  fallback={
                    <div
                      role="img"
                      aria-label={bio.displayName}
                      className="w-full h-full flex items-center justify-center bg-[#0f234b] font-['Space_Grotesk'] text-4xl font-bold text-cyan-200 select-none"
                    >
                      {initials}
                    </div>
                  }
                />
              </div>
            </div>
            <h1 className="font-['Space_Grotesk'] text-[22px] font-bold text-white tracking-tight">
              {bio.displayName}
            </h1>
            <p className="mt-1 text-xs text-cyan-200">{roleParts.join(' · ')}</p>
            <p className="mt-2 text-[13px] text-blue-100/80 leading-relaxed max-w-[290px] mx-auto">
              {bio.tagline}
            </p>
            {renderSocialRow('cobalt')}
          </div>

          <a
            href={bio.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full px-5 py-3.5 rounded-2xl bg-[linear-gradient(90deg,#2563eb_0%,#0ea5e9_100%)] hover:brightness-110 text-white font-bold text-sm flex items-center justify-between transition-all shadow-[0_10px_28px_rgba(37,99,235,0.4)] mb-3"
          >
            <span className="flex items-center gap-2.5">
              {socialIcons.whatsappLarge}
              <span>{bio.whatsappLabel}</span>
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </a>

          <div className="space-y-2.5">
            {bio.links.map(link => (
              <button
                key={link.id}
                type="button"
                onClick={() => onLinkClick(link)}
                className="w-full group px-4 py-3 rounded-2xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-300/20 hover:border-cyan-300/45 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer backdrop-blur-md"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-blue-950/80 border border-blue-400/25 flex items-center justify-center shrink-0">
                    {getLinkIcon(link)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-white truncate">{link.title}</div>
                    <div className="text-[11px] text-blue-200/75 truncate">{link.subtitle}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-blue-300/70 group-hover:text-cyan-200 shrink-0" />
              </button>
            ))}
          </div>

          {bio.featured.visible && (
            <button
              type="button"
              onClick={() => onOpenFeatured(bio.featured.targetSection || 'offers')}
              className="mt-4 w-full rounded-2xl bg-blue-950/70 border border-cyan-300/30 hover:border-cyan-300/60 p-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer"
            >
              <div className="w-16 h-14 rounded-xl overflow-hidden shrink-0 border border-blue-400/25 bg-slate-900">
                <SafeCardImg
                  src={bio.featured.imageUrl}
                  alt={bio.featured.title}
                  className="w-full h-full object-cover object-top"
                  fallback={
                    <div className="w-full h-full flex items-center justify-center text-cyan-300/70">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  }
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-cyan-300 truncate">{bio.featured.label}</div>
                <div className="text-xs font-bold text-white truncate">{bio.featured.title}</div>
              </div>
              <ArrowRight className="w-4 h-4 text-cyan-300 shrink-0" />
            </button>
          )}
          {renderAccountFooter('cobalt')}
        </div>
      </div>
    );
  }

  // ---------------- TEMPLATE: OFFER STOREFRONT (LIGHT) ----------------
  if (id === 'merchant-store') {
    return (
      <div className="relative w-full max-w-[390px]">
        <div className="relative overflow-hidden rounded-[30px] bg-white text-[#111114] border border-[#111114]/12 px-5 pt-4 pb-6 shadow-[0_28px_72px_rgba(0,0,0,0.55)]">
          <BioTopBanner banner={banner} fadeColor="#ffffff" className="z-0" />
          {renderTopControls(true)}

          <div className="relative z-10 text-center pb-5 border-b border-[#111114]/10">
            <div className="w-40 h-40 rounded-full overflow-hidden mx-auto mb-4 ring-2 ring-[#dc2626]/25 bg-neutral-100 shadow-md">
              <SafeCardImg
                src={bio.avatarUrl}
                alt={bio.displayName}
                className="w-full h-full object-cover object-top"
                fallback={
                  <div
                    role="img"
                    aria-label={bio.displayName}
                    className="w-full h-full flex items-center justify-center bg-neutral-100 font-['Space_Grotesk'] text-4xl font-bold text-[#111114] select-none"
                  >
                    {initials}
                  </div>
                }
              />
            </div>
            <h1 className="font-['Space_Grotesk'] text-xl font-bold text-[#111114]">
              {bio.displayName}
            </h1>
            <p className="text-xs text-[#64646f] mt-0.5">{roleParts.join(' · ')}</p>
            <p className="text-xs text-[#3f3f46] mt-2 leading-relaxed max-w-[280px] mx-auto">
              {bio.tagline}
            </p>
            {renderSocialRow('light')}
          </div>

          {bio.featured.visible && (
            <button
              type="button"
              onClick={() => onOpenFeatured(bio.featured.targetSection || 'offers')}
              className="mt-4 w-full rounded-2xl bg-[#111114] text-white p-3 flex items-center gap-3.5 text-left hover:bg-[#1f1f26] transition-colors cursor-pointer"
            >
              <div className="w-18 h-16 rounded-xl overflow-hidden shrink-0 bg-neutral-800">
                <SafeCardImg
                  src={bio.featured.imageUrl}
                  alt={bio.featured.title}
                  className="w-full h-full object-cover object-top"
                  fallback={
                    <div className="w-full h-full flex items-center justify-center text-amber-300/75">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  }
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-amber-300 truncate">{bio.featured.label}</div>
                <div className="text-sm font-bold text-white leading-snug truncate">{bio.featured.title}</div>
                <div className="mt-1 text-[11px] text-neutral-300 inline-flex items-center gap-1">
                  <span>View offer</span>
                  <ArrowRight className="w-3 h-3" />
                </div>
              </div>
            </button>
          )}

          <div className="mt-3.5 space-y-2">
            {bio.links.map(link => (
              <button
                key={link.id}
                type="button"
                onClick={() => onLinkClick(link)}
                className="w-full group px-4 py-3 rounded-xl bg-neutral-50 hover:bg-neutral-100 border border-[#111114]/10 hover:border-[#dc2626]/45 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold text-[#111114] truncate">{link.title}</div>
                  <div className="text-[11px] text-[#64646f] truncate">{link.subtitle}</div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#71717a] group-hover:text-[#dc2626] shrink-0" />
              </button>
            ))}
          </div>

          <a
            href={bio.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 w-full px-4 py-3.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            {socialIcons.whatsapp}
            <span>{bio.whatsappLabel}</span>
          </a>
          {renderAccountFooter('light')}
        </div>
      </div>
    );
  }

  // ---------------- TEMPLATE: SAGE & WELLNESS (LIGHT) ----------------
  if (id === 'emerald-wellness') {
    return (
      <div className="relative w-full max-w-[390px]">
        <div className="relative overflow-hidden rounded-[34px] bg-[#f0f5f1] text-[#14261c] border border-[#166534]/18 px-6 pt-5 pb-6 shadow-[0_28px_72px_rgba(0,0,0,0.5)]">
          <BioTopBanner banner={banner} fadeColor="#f0f5f1" className="z-0" />
          {renderTopControls(true)}

          <div className="relative z-10 text-center pb-5">
            <div className="w-44 h-44 rounded-[36px] overflow-hidden mx-auto mb-4 border-2 border-[#166534]/25 bg-[#dce7de] shadow-md">
              <SafeCardImg
                src={bio.avatarUrl}
                alt={bio.displayName}
                className="w-full h-full object-cover object-top"
                fallback={
                  <div
                    role="img"
                    aria-label={bio.displayName}
                    className="w-full h-full flex items-center justify-center bg-[#dce7de] font-['Space_Grotesk'] text-4xl font-semibold text-[#166534] select-none"
                  >
                    {initials}
                  </div>
                }
              />
            </div>
            <h1 className="font-['Space_Grotesk'] text-[22px] font-semibold text-[#14261c] tracking-tight">
              {bio.displayName}
            </h1>
            <p className="text-xs text-[#166534] font-medium mt-0.5">{roleParts.join(' · ')}</p>
            <p className="text-xs text-[#4b6355] mt-2.5 leading-relaxed max-w-[280px] mx-auto">
              {bio.tagline}
            </p>
          </div>

          <a
            href={bio.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full px-5 py-3.5 rounded-full bg-[#166534] hover:bg-[#14532d] text-white font-semibold text-sm flex items-center justify-between transition-colors mb-3.5"
          >
            <span className="flex items-center gap-2.5">
              {socialIcons.whatsapp}
              <span>{bio.whatsappLabel}</span>
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </a>

          <div className="space-y-2.5">
            {bio.links.map(link => (
              <button
                key={link.id}
                type="button"
                onClick={() => onLinkClick(link)}
                className="w-full group px-4 py-3 rounded-2xl bg-white hover:bg-[#e7f0e9] border border-[#166534]/14 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold text-[#14261c] truncate">{link.title}</div>
                  <div className="text-[11px] text-[#557061] truncate">{link.subtitle}</div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#4b6355] group-hover:text-[#166534] shrink-0" />
              </button>
            ))}
          </div>

          {bio.featured.visible && (
            <button
              type="button"
              onClick={() => onOpenFeatured(bio.featured.targetSection || 'offers')}
              className="mt-4 w-full rounded-2xl bg-[#e3ede5] border border-[#166534]/20 p-3 flex items-center gap-3 text-left hover:border-[#166534]/45 transition-colors cursor-pointer"
            >
              <div className="w-15 h-14 rounded-xl overflow-hidden shrink-0 bg-[#cbd9ce]">
                <SafeCardImg
                  src={bio.featured.imageUrl}
                  alt={bio.featured.title}
                  className="w-full h-full object-cover object-top"
                  fallback={
                    <div className="w-full h-full flex items-center justify-center text-[#166534]/70">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  }
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-[#166534] truncate">{bio.featured.label}</div>
                <div className="text-xs font-bold text-[#14261c] truncate">{bio.featured.title}</div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#166534] shrink-0" />
            </button>
          )}

          {renderSocialRow('light')}
          {renderAccountFooter('light')}
        </div>
      </div>
    );
  }

  // ---------------- TEMPLATE: STUDIO AUDIO ----------------
  if (id === 'synth-media') {
    return (
      <div className="relative w-full max-w-[390px]">
        <div
          aria-hidden="true"
          className="absolute -inset-2 rounded-[38px] bg-[radial-gradient(circle_at_70%_15%,rgba(168,85,247,0.38),rgba(236,72,153,0.16),transparent_72%)] blur-2xl"
        />
        <div className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(170deg,#1a1030_0%,#120d1d_55%,#0d0a16_100%)] border border-purple-400/25 px-5 pt-4 pb-6 shadow-[0_28px_72px_rgba(0,0,0,0.85)]">
          <BioTopBanner banner={banner} fadeColor="#150e25" className="z-0" />
          {renderTopControls(false)}

          <div className="relative z-10 flex flex-col items-center text-center gap-3 mb-4">
            <div className="w-36 h-36 rounded-2xl overflow-hidden ring-2 ring-purple-400/55 shrink-0 bg-[#1d152e] shadow-xl">
              <SafeCardImg
                src={bio.avatarUrl}
                alt={bio.displayName}
                className="w-full h-full object-cover object-top"
                fallback={
                  <div
                    role="img"
                    aria-label={bio.displayName}
                    className="w-full h-full flex items-center justify-center bg-[#25193d] font-['Space_Grotesk'] text-3xl font-bold text-purple-200 select-none"
                  >
                    {initials}
                  </div>
                }
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-['Space_Grotesk'] text-xl font-bold text-white truncate">
                {bio.displayName}
              </h1>
              <p className="text-xs text-purple-300 mt-0.5 truncate">{roleParts.join(' · ')}</p>
            </div>
          </div>

          <p className="text-xs text-purple-100/80 leading-relaxed mb-4">{bio.tagline}</p>

          {bio.featured.visible && (
            <button
              type="button"
              onClick={() => onOpenFeatured(bio.featured.targetSection || 'offers')}
              className="mb-3.5 w-full rounded-2xl bg-[linear-gradient(110deg,rgba(168,85,247,0.28),rgba(236,72,153,0.22))] border border-purple-300/35 p-3 flex items-center gap-3 text-left hover:border-pink-300/60 transition-colors cursor-pointer"
            >
              <div className="w-16 h-14 rounded-xl overflow-hidden shrink-0 bg-purple-950">
                <SafeCardImg
                  src={bio.featured.imageUrl}
                  alt={bio.featured.title}
                  className="w-full h-full object-cover object-top"
                  fallback={
                    <div className="w-full h-full flex items-center justify-center text-pink-200/75">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  }
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-pink-200 truncate">{bio.featured.label}</div>
                <div className="text-sm font-bold text-white truncate">{bio.featured.title}</div>
              </div>
              <ArrowRight className="w-4 h-4 text-pink-200 shrink-0" />
            </button>
          )}

          <div className="space-y-2.5">
            {bio.links.map(link => (
              <button
                key={link.id}
                type="button"
                onClick={() => onLinkClick(link)}
                className="w-full group px-4 py-3 rounded-xl bg-[#1d152e] hover:bg-[#281d40] border border-purple-400/20 hover:border-purple-300/50 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-purple-950 border border-purple-400/25 flex items-center justify-center shrink-0">
                    {getLinkIcon(link)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-white truncate">{link.title}</div>
                    <div className="text-[11px] text-purple-200/75 truncate">{link.subtitle}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-purple-300/70 group-hover:text-pink-200 shrink-0" />
              </button>
            ))}
          </div>

          <a
            href={bio.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 w-full px-5 py-3.5 rounded-xl bg-[linear-gradient(90deg,#a855f7_0%,#ec4899_100%)] hover:brightness-110 text-white font-bold text-sm flex items-center justify-between transition-all"
          >
            <span className="flex items-center gap-2.5">
              {socialIcons.whatsappLarge}
              <span>{bio.whatsappLabel}</span>
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </a>

          {renderSocialRow('dark')}
          {renderAccountFooter('dark')}
        </div>
      </div>
    );
  }

  // ---------------- DEFAULT TEMPLATE: BIOHUB OBSIDIAN ----------------
  return (
    <div className="relative w-full max-w-[390px]">
      <div
        aria-hidden="true"
        className="glow-pulse absolute -inset-2 rounded-[42px] bg-[conic-gradient(from_160deg,rgba(255,23,23,0.42),rgba(255,204,0,0.22),rgba(255,23,23,0.08),rgba(255,23,23,0.42))] blur-2xl"
      />
      <div className="relative rounded-[36px] bg-gradient-to-b from-[#16161b] via-[#09090c] to-[#060608] p-[1.5px] shadow-[0_28px_72px_rgba(0,0,0,0.85)] ring-1 ring-white/[0.08]">
        <div className="rounded-[34.5px] bg-[#070709] px-5 pt-4 pb-5 overflow-hidden relative">
          <BioTopBanner banner={banner} fadeColor="#070709" className="z-0" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-72 h-44 rounded-full bg-[radial-gradient(circle,rgba(255,23,23,0.26)_0%,rgba(255,204,0,0.08)_45%,transparent_72%)] blur-2xl"
          />
          {renderTopControls(false)}

          <div className="relative z-10 text-center mb-6">
            <div className="bio-avatar-in relative inline-flex items-center justify-center mb-4">
              <div
                aria-hidden="true"
                className="avatar-morph-halo absolute -inset-2 bg-[conic-gradient(from_140deg,#ff1717,#ffcc00,#ff3b3b,rgba(255,23,23,0.2),#ff1717)] opacity-75 blur-[6px]"
              />
              <div
                aria-hidden="true"
                className="avatar-morph-halo absolute -inset-[3px] bg-[conic-gradient(from_140deg,#ff1717,#ffcc00,#ff1717)] opacity-95"
              />
              <div className="relative w-48 h-48 rounded-full overflow-hidden bg-[#0a0a0c] ring-2 ring-[#070709] shadow-2xl">
                <SafeCardImg
                  src={bio.avatarUrl}
                  alt={bio.displayName}
                  className="w-full h-full object-cover object-[50%_22%] scale-[1.5] origin-[10%_45%]"
                  fallback={
                    <div
                      role="img"
                      aria-label={bio.displayName}
                      className="w-full h-full flex items-center justify-center bg-[#141418] font-['Space_Grotesk'] text-5xl font-bold text-white/85 select-none"
                    >
                      {initials}
                    </div>
                  }
                />
              </div>
            </div>

            <h1
              className="bio-stagger font-['Space_Grotesk'] text-[22px] font-bold tracking-tight text-white"
              style={{ '--delay': '70ms' } as React.CSSProperties}
            >
              {bio.displayName}
            </h1>

            <p
              className="bio-stagger mt-1 text-xs font-medium text-[#b8b8c2]"
              style={{ '--delay': '115ms' } as React.CSSProperties}
            >
              {roleParts.map((part, idx) => (
                <React.Fragment key={`${part}-${idx}`}>
                  {idx > 0 && <span className="text-[#ffcc00] mx-1">·</span>}
                  {part}
                </React.Fragment>
              ))}
            </p>

            <p
              className="bio-stagger mt-2.5 text-[13px] text-[#d4d4dc] leading-relaxed max-w-[290px] mx-auto"
              style={{ '--delay': '160ms' } as React.CSSProperties}
            >
              {bio.tagline}
            </p>

            {renderSocialRow('dark')}
          </div>

          <div
            className="bio-stagger relative z-10 mb-3"
            style={{ '--delay': '245ms' } as React.CSSProperties}
          >
            <a
              href={bio.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="biohub-cta-glow link-card-morph w-full group px-5 py-3.5 rounded-full flex items-center justify-between text-white font-bold text-[15px]"
            >
              <span className="relative z-10 flex items-center gap-3">
                {socialIcons.whatsappLarge}
                <span>{bio.whatsappLabel}</span>
              </span>
              <ArrowRight className="relative z-10 w-4 h-4 shrink-0 group-hover:translate-x-1 transition-transform" />
            </a>
          </div>

          <div className="relative z-10 space-y-2.5">
            {bio.links.map((link, index) => (
              <button
                key={link.id}
                type="button"
                style={{ '--delay': `${285 + index * 45}ms` } as React.CSSProperties}
                onClick={() => onLinkClick(link)}
                className="bio-stagger link-card-morph w-full group px-4 py-2.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] hover:border-[#ff1717]/60 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0 relative z-10">
                  <span className="w-8 h-8 rounded-full bg-white/[0.06] border border-white/[0.08] group-hover:border-[#ffcc00]/50 flex items-center justify-center shrink-0 transition-colors">
                    {getLinkIcon(link)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-white leading-tight truncate">
                      {link.title}
                    </div>
                    <div className="text-[11px] text-[#9898a6] truncate">{link.subtitle}</div>
                  </div>
                </div>
                <ChevronRight className="relative z-10 w-4 h-4 shrink-0 text-[#7d7d8a] group-hover:translate-x-0.5 group-hover:text-[#ffcc00] transition-all" />
              </button>
            ))}
          </div>

          {bio.featured.visible && (
            <button
              type="button"
              onClick={() => onOpenFeatured(bio.featured.targetSection || 'offers')}
              style={{ '--delay': '560ms' } as React.CSSProperties}
              className="bio-stagger link-card-morph relative z-10 mt-4 w-full group rounded-2xl bg-[#0e0e13] border border-white/[0.1] hover:border-[#ffcc00]/55 p-2.5 flex items-center gap-3.5 text-left cursor-pointer"
            >
              <div className="relative z-10 w-20 h-16 rounded-xl overflow-hidden shrink-0 border border-white/[0.1] bg-[#060608]">
                <SafeCardImg
                  src={bio.featured.imageUrl}
                  alt={bio.featured.title}
                  className="w-full h-full object-cover object-top"
                  fallback={
                    <div className="w-full h-full flex items-center justify-center text-[#ffcc00]/75">
                      <Sparkles className="w-5 h-5" />
                    </div>
                  }
                />
              </div>
              <div className="relative z-10 min-w-0 flex-1">
                <div className="text-xs font-bold text-white leading-snug truncate">
                  {bio.featured.label}
                </div>
                <div className="text-[11px] text-[#a8a8b3] truncate">{bio.featured.title}</div>
                <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#ffcc00]">
                  <span className="italic">Discover</span>
                  <span className="text-white/90 font-normal">more</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>
          )}
          {renderAccountFooter('dark')}
        </div>
      </div>
    </div>
  );
}
