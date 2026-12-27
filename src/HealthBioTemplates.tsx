/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, ChevronRight, Share2 } from 'lucide-react';
import {
  BioBannerConfig,
  BioLinkItem,
  SiteConfig,
  isSafeBannerUrl
} from './siteConfig';
import {
  BioTemplateId,
  ORGANIC_CORNER_OPTIONS,
  ORGANIC_FONT_OPTIONS,
  OrganicPaletteId,
  getOrganicPalette,
  normalizeBioOrganicTheme
} from './bioTemplates';

export const HEALTH_TEMPLATE_IDS: BioTemplateId[] = [
  'botanical-spa',
  'clinical-care',
  'optometry-studio',
  'herbal-apothecary',
  'dental-studio',
  'body-beauty'
];

export function isHealthTemplateId(id: string | undefined): boolean {
  return Boolean(id && HEALTH_TEMPLATE_IDS.includes(id as BioTemplateId));
}

const TEMPLATE_DEFAULT_PALETTE: Record<string, Exclude<OrganicPaletteId, 'default'>> = {
  'botanical-spa': 'linen',
  'clinical-care': 'mineral',
  'optometry-studio': 'tortoise',
  'herbal-apothecary': 'moss',
  'dental-studio': 'ceramic',
  'body-beauty': 'clay'
};

const ROMAN_NUMERALS = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'];

interface SocialIcons {
  tiktok: React.ReactNode;
  instagram: React.ReactNode;
  whatsapp: React.ReactNode;
  whatsappLarge: React.ReactNode;
  github: React.ReactNode;
}

interface HealthBioCardProps {
  templateId: BioTemplateId;
  bio: SiteConfig['bio'];
  banner: BioBannerConfig;
  hasBanner: boolean;
  isSignedIn: boolean;
  copiedLink: boolean;
  roleParts: string[];
  socialIcons: SocialIcons;
  onOpenAccount: () => void;
  onShare: () => void;
  onLinkClick: (item: BioLinkItem) => void;
  onOpenFeatured: (targetSection: string) => void;
}

function SafeOrganicPortrait({
  src,
  alt,
  displayName,
  accent,
  surface,
  className = ''
}: {
  src: string;
  alt: string;
  displayName: string;
  accent: string;
  surface: string;
  className?: string;
}) {
  const cleanSrc = (src ?? '').trim();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [cleanSrc]);

  if (!cleanSrc || failed) {
    const initials = (displayName || 'L')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(s => s[0]?.toUpperCase() || '')
      .join('');
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full flex items-center justify-center font-semibold text-3xl tracking-tight ${className}`}
        style={{ backgroundColor: surface, color: accent }}
      >
        {initials || 'L'}
      </div>
    );
  }

  return (
    <img
      src={cleanSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover object-top ${className}`}
    />
  );
}

function BotanicalSprig({ color, className = '' }: { color: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 80 28"
      fill="none"
      className={className}
    >
      <path
        d="M6 21C22 14 48 12 74 14"
        stroke={color}
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M28 15C24 8 18 5 13 7C16 12 22 15 28 15Z"
        stroke={color}
        strokeWidth="1"
        fill={color}
        fillOpacity="0.14"
      />
      <path
        d="M46 13.5C44 6 50 2 56 3.5C54 9 50 13 46 13.5Z"
        stroke={color}
        strokeWidth="1"
        fill={color}
        fillOpacity="0.14"
      />
      <path
        d="M39 14C37 20 33 23 28 22.5C30 18 35 15 39 14Z"
        stroke={color}
        strokeWidth="1"
        fill={color}
        fillOpacity="0.1"
      />
    </svg>
  );
}

export default function HealthBioCard({
  templateId,
  bio,
  banner,
  hasBanner,
  isSignedIn,
  copiedLink,
  roleParts,
  socialIcons,
  onOpenAccount,
  onShare,
  onLinkClick,
  onOpenFeatured
}: HealthBioCardProps) {
  const organicTheme = normalizeBioOrganicTheme(bio.organicTheme);
  const palette = getOrganicPalette(
    organicTheme.paletteId,
    TEMPLATE_DEFAULT_PALETTE[templateId] || 'linen'
  );
  const fontSpec =
    ORGANIC_FONT_OPTIONS.find(f => f.id === organicTheme.fontStyle) ?? ORGANIC_FONT_OPTIONS[0];
  const cornerSpec =
    ORGANIC_CORNER_OPTIONS.find(c => c.id === organicTheme.cornerStyle) ?? ORGANIC_CORNER_OPTIONS[0];

  const isBotanicalSpa = templateId === 'botanical-spa';
  const isClinical = templateId === 'clinical-care';
  const isOptical = templateId === 'optometry-studio';
  const isHerbal = templateId === 'herbal-apothecary';
  const isDental = templateId === 'dental-studio';
  const isBodyBeauty = templateId === 'body-beauty';

  const bannerHeightClass =
    banner.height === 'compact' ? 'h-32' : banner.height === 'tall' ? 'h-56' : 'h-44';

  const textureOverlayStyle: React.CSSProperties | undefined = organicTheme.texture
    ? {
        backgroundImage: palette.isLight
          ? 'radial-gradient(rgba(38,45,36,0.045) 0.7px, transparent 0.7px), radial-gradient(ellipse 80% 50% at 50% 0%, rgba(255,255,255,0.55), transparent 70%)'
          : 'radial-gradient(rgba(243,238,228,0.05) 0.7px, transparent 0.7px), radial-gradient(ellipse 85% 55% at 50% 0%, rgba(111,143,114,0.16), transparent 72%)',
        backgroundSize: '14px 14px, 100% 100%'
      }
    : undefined;

  const hasSocials =
    Boolean(bio.socials.tiktok) ||
    Boolean(bio.socials.instagram) ||
    Boolean(bio.socials.whatsapp) ||
    Boolean(bio.socials.github);

  // Distinct portrait frame geometry per specialty
  const renderPortrait = () => {
    if (isBotanicalSpa) {
      return (
        <div className="relative mx-auto w-[166px] h-[202px] mb-4">
          <div
            aria-hidden="true"
            className="absolute -inset-2 rounded-t-[999px] rounded-b-[24px] pointer-events-none"
            style={{ border: `1px solid ${palette.border}` }}
          />
          <div
            className="w-full h-full overflow-hidden rounded-t-[999px] rounded-b-[18px] shadow-sm"
            style={{
              backgroundColor: palette.surface,
              border: `1.5px solid ${palette.border}`
            }}
          >
            <SafeOrganicPortrait
              src={bio.avatarUrl}
              alt={bio.displayName}
              displayName={bio.displayName}
              accent={palette.accent}
              surface={palette.surface}
            />
          </div>
        </div>
      );
    }

    if (isHerbal) {
      return (
        <div className="relative mx-auto w-[160px] h-[196px] mb-4">
          <div
            aria-hidden="true"
            className="absolute -inset-2.5 rounded-t-[999px] rounded-b-[16px] pointer-events-none opacity-65"
            style={{ border: `1px dashed ${palette.accent}` }}
          />
          <div
            className="w-full h-full overflow-hidden rounded-t-[999px] rounded-b-[12px]"
            style={{
              backgroundColor: palette.surface,
              border: `1.5px solid ${palette.accent}`
            }}
          >
            <SafeOrganicPortrait
              src={bio.avatarUrl}
              alt={bio.displayName}
              displayName={bio.displayName}
              accent={palette.accent}
              surface={palette.surface}
            />
          </div>
        </div>
      );
    }

    if (isOptical) {
      return (
        <div className="relative mx-auto w-[176px] h-[176px] mb-4 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{ border: `1px solid ${palette.border}` }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-2 rounded-full pointer-events-none opacity-55"
            style={{ border: `1px solid ${palette.accent}` }}
          />
          <span
            aria-hidden="true"
            className="absolute top-1/2 -left-1.5 w-3 h-px"
            style={{ backgroundColor: palette.accent }}
          />
          <span
            aria-hidden="true"
            className="absolute top-1/2 -right-1.5 w-3 h-px"
            style={{ backgroundColor: palette.accent }}
          />
          <div
            className="w-[144px] h-[144px] rounded-full overflow-hidden shadow-sm"
            style={{
              backgroundColor: palette.surface,
              border: `1.5px solid ${palette.accent}`
            }}
          >
            <SafeOrganicPortrait
              src={bio.avatarUrl}
              alt={bio.displayName}
              displayName={bio.displayName}
              accent={palette.accent}
              surface={palette.surface}
            />
          </div>
        </div>
      );
    }

    if (isClinical) {
      return (
        <div className="relative mx-auto w-[160px] h-[160px] mb-4">
          <div
            className="w-full h-full overflow-hidden rounded-[26px] shadow-sm"
            style={{
              backgroundColor: palette.surface,
              border: `2px solid ${palette.border}`
            }}
          >
            <SafeOrganicPortrait
              src={bio.avatarUrl}
              alt={bio.displayName}
              displayName={bio.displayName}
              accent={palette.accent}
              surface={palette.surface}
            />
          </div>
        </div>
      );
    }

    if (isBodyBeauty) {
      return (
        <div className="relative mx-auto w-[158px] h-[196px] mb-4">
          <div
            aria-hidden="true"
            className="absolute -inset-2 rounded-[999px] pointer-events-none opacity-65"
            style={{ border: `1px solid ${palette.accent}` }}
          />
          <div
            className="w-full h-full overflow-hidden rounded-[999px] shadow-sm"
            style={{
              backgroundColor: palette.surface,
              border: `1.5px solid ${palette.border}`
            }}
          >
            <SafeOrganicPortrait
              src={bio.avatarUrl}
              alt={bio.displayName}
              displayName={bio.displayName}
              accent={palette.accent}
              surface={palette.surface}
            />
          </div>
        </div>
      );
    }

    // dental-studio: calm ceramic circle with double ring
    return (
      <div className="relative mx-auto w-[164px] h-[164px] mb-4">
        <div
          aria-hidden="true"
          className="absolute -inset-2 rounded-full pointer-events-none"
          style={{ border: `1px solid ${palette.border}` }}
        />
        <div
          className="w-full h-full overflow-hidden rounded-full shadow-sm"
          style={{
            backgroundColor: palette.surface,
            border: `2px solid ${palette.surface}`
          }}
        >
          <SafeOrganicPortrait
            src={bio.avatarUrl}
            alt={bio.displayName}
            displayName={bio.displayName}
            accent={palette.accent}
            surface={palette.surface}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full max-w-[390px]">
      <div
        className="relative overflow-hidden px-6 pt-5 pb-6 shadow-[0_24px_64px_rgba(0,0,0,0.42)] transition-colors duration-300"
        style={{
          backgroundColor: palette.bg,
          color: palette.text,
          borderRadius: cornerSpec.cardRadius,
          border: `1px solid ${palette.border}`,
          ...textureOverlayStyle
        }}
      >
        {/* Optional Top Banner */}
        {hasBanner && banner.imageUrl && isSafeBannerUrl(banner.imageUrl) && (
          <div
            aria-hidden="true"
            className={`pointer-events-none overflow-hidden absolute inset-x-0 top-0 ${bannerHeightClass} z-0`}
          >
            <img
              src={banner.imageUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              style={{
                opacity: banner.opacity / 100,
                objectPosition: `${banner.cropX}% ${banner.cropY}%`,
                transform: `scale(${banner.zoom})`,
                transformOrigin: `${banner.cropX}% ${banner.cropY}%`
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to top, ${palette.bg} 0%, ${palette.bg}cc 38%, transparent 100%)`
              }}
            />
          </div>
        )}

        {/* Quiet Header */}
        <div className="relative z-10 flex items-center justify-between gap-2 mb-5">
          <span
            className="text-xs font-semibold tracking-tight whitespace-nowrap"
            style={{
              color: hasBanner && palette.isLight ? '#ffffff' : palette.muted,
              fontFamily: fontSpec.family
            }}
          >
            {isHerbal
              ? 'Apothecary'
              : isOptical
              ? 'Optical Studio'
              : isClinical
              ? 'Care Clinic'
              : isDental
              ? 'Dental Care'
              : isBodyBeauty
              ? 'Beauty Studio'
              : 'Sanctuary'}
          </span>
          <button
            type="button"
            onClick={onShare}
            aria-label="Copy LynK link"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap"
            style={{
              borderRadius: cornerSpec.itemRadius,
              backgroundColor: palette.isLight ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.08)',
              border: `1px solid ${palette.border}`,
              color: hasBanner && palette.isLight ? '#ffffff' : palette.text
            }}
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Share</span>
              </>
            )}
          </button>
        </div>

        {/* Portrait & Identity */}
        <div className="relative z-10 text-center pb-5">
          {renderPortrait()}

          {(isBotanicalSpa || isHerbal || isBodyBeauty) && (
            <BotanicalSprig color={palette.accent} className="w-16 h-6 mx-auto mb-1.5" />
          )}

          <h1
            className="text-[26px] leading-[1.12] font-semibold tracking-[-0.02em] text-balance"
            style={{
              color: palette.text,
              fontFamily: fontSpec.family
            }}
          >
            {bio.displayName}
          </h1>

          {roleParts.length > 0 && (
            <p
              className="mt-1.5 text-xs font-medium leading-relaxed"
              style={{ color: palette.accent }}
            >
              {roleParts.join(' · ')}
            </p>
          )}

          <p
            className="mt-2.5 text-[13px] leading-relaxed max-w-[290px] mx-auto"
            style={{ color: palette.muted }}
          >
            {bio.tagline}
          </p>

          {isClinical && (
            <div
              className="mt-3 pt-3 flex items-center justify-center gap-3 text-[11px]"
              style={{
                borderTop: `1px solid ${palette.border}`,
                color: palette.muted
              }}
            >
              <span>In-clinic visits</span>
              <span aria-hidden="true">·</span>
              <span>Telehealth available</span>
            </div>
          )}
        </div>

        {/* Primary Action Button */}
        <a
          href={bio.whatsappUrl || '#'}
          target="_blank"
          rel="noopener noreferrer"
          className="relative z-10 w-full px-5 py-3.5 font-semibold text-sm flex items-center justify-between transition-opacity hover:opacity-92 mb-4"
          style={{
            backgroundColor: palette.accent,
            color: palette.accentText,
            borderRadius: cornerSpec.itemRadius
          }}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            {socialIcons.whatsapp}
            <span className="truncate">{bio.whatsappLabel}</span>
          </span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </a>

        {/* Specialty Link List */}
        {isHerbal || isBotanicalSpa || isOptical ? (
          <div
            className="relative z-10 divide-y"
            style={{
              borderTop: `1px solid ${palette.border}`,
              borderBottom: `1px solid ${palette.border}`,
              borderColor: palette.border
            }}
          >
            {bio.links.map((link, index) => (
              <button
                key={link.id}
                type="button"
                onClick={() => onLinkClick(link)}
                className="w-full py-3.5 group flex items-center justify-between gap-3 text-left transition-opacity hover:opacity-80 cursor-pointer"
                style={{ borderColor: palette.border }}
              >
                <div className="flex items-baseline gap-3 min-w-0">
                  <span
                    className="text-xs italic tabular-nums shrink-0 w-5"
                    style={{ color: palette.accent, fontFamily: fontSpec.family }}
                  >
                    {isHerbal
                      ? `${ROMAN_NUMERALS[index] || index + 1}.`
                      : String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <div
                      className="text-[14px] font-semibold leading-snug truncate"
                      style={{ color: palette.text }}
                    >
                      {link.title}
                    </div>
                    {link.subtitle && (
                      <div
                        className="text-[11.5px] truncate mt-0.5"
                        style={{ color: palette.muted }}
                      >
                        {link.subtitle}
                      </div>
                    )}
                  </div>
                </div>
                <ArrowUpRight
                  className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  style={{ color: palette.accent }}
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        ) : (
          <div className="relative z-10 space-y-2.5">
            {bio.links.map(link => (
              <button
                key={link.id}
                type="button"
                onClick={() => onLinkClick(link)}
                className="w-full group px-4 py-3 flex items-center justify-between gap-3 text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                  borderRadius:
                    cornerSpec.itemRadius === '999px' ? '18px' : cornerSpec.itemRadius
                }}
              >
                <div className="min-w-0">
                  <div
                    className="text-[13.5px] font-semibold leading-snug truncate"
                    style={{ color: palette.text }}
                  >
                    {link.title}
                  </div>
                  {link.subtitle && (
                    <div
                      className="text-[11.5px] truncate mt-0.5"
                      style={{ color: palette.muted }}
                    >
                      {link.subtitle}
                    </div>
                  )}
                </div>
                <ChevronRight
                  className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                  style={{ color: palette.accent }}
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        )}

        {/* Featured Block */}
        {bio.featured.visible && (
          <button
            type="button"
            onClick={() => onOpenFeatured(bio.featured.targetSection || 'offers')}
            className="relative z-10 mt-4 w-full p-3 flex items-center gap-3 text-left transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: palette.surface,
              border: `1px solid ${palette.border}`,
              borderRadius: cornerSpec.itemRadius === '999px' ? '20px' : cornerSpec.itemRadius
            }}
          >
            {bio.featured.imageUrl ? (
              <div
                className="w-16 h-14 overflow-hidden shrink-0"
                style={{
                  borderRadius:
                    cornerSpec.itemRadius === '999px' ? '12px' : '6px',
                  backgroundColor: palette.bg
                }}
              >
                <SafeOrganicPortrait
                  src={bio.featured.imageUrl}
                  alt={bio.featured.title}
                  displayName={bio.featured.title}
                  accent={palette.accent}
                  surface={palette.bg}
                />
              </div>
            ) : null}
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium truncate" style={{ color: palette.accent }}>
                {bio.featured.label}
              </div>
              <div
                className="text-[13px] font-semibold truncate mt-0.5"
                style={{ color: palette.text, fontFamily: fontSpec.family }}
              >
                {bio.featured.title}
              </div>
            </div>
            <ArrowRight className="w-4 h-4 shrink-0" style={{ color: palette.accent }} aria-hidden="true" />
          </button>
        )}

        {/* Social Links */}
        {hasSocials && (
          <div className="relative z-10 flex items-center justify-center gap-2.5 mt-5">
            {bio.socials.tiktok && (
              <a
                href={bio.socials.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                className="w-9 h-9 rounded-full flex items-center justify-center transition-transform hover:-translate-y-0.5"
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                  color: palette.text
                }}
              >
                {socialIcons.tiktok}
              </a>
            )}
            {bio.socials.instagram && (
              <a
                href={bio.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-full flex items-center justify-center transition-transform hover:-translate-y-0.5"
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                  color: palette.text
                }}
              >
                {socialIcons.instagram}
              </a>
            )}
            {bio.socials.whatsapp && (
              <a
                href={bio.socials.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="w-9 h-9 rounded-full flex items-center justify-center transition-transform hover:-translate-y-0.5"
                style={{
                  backgroundColor: palette.accent,
                  color: palette.accentText
                }}
              >
                {socialIcons.whatsapp}
              </a>
            )}
            {bio.socials.github && (
              <a
                href={bio.socials.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Website or Archive"
                className="w-9 h-9 rounded-full flex items-center justify-center transition-transform hover:-translate-y-0.5"
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                  color: palette.text
                }}
              >
                {socialIcons.github}
              </a>
            )}
          </div>
        )}

        {/* Quiet Account Footer */}
        <div
          className="relative z-10 mt-5 pt-4 flex items-center justify-between gap-2 text-[11px]"
          style={{
            borderTop: `1px solid ${palette.border}`,
            color: palette.muted
          }}
        >
          <span>Powered by LynK</span>
          <button
            type="button"
            onClick={onOpenAccount}
            className="font-medium underline underline-offset-2 hover:opacity-80 cursor-pointer"
            style={{ color: palette.text }}
          >
            {isSignedIn ? 'My account' : 'Sign in'}
          </button>
        </div>
      </div>
    </div>
  );
}
