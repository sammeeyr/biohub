/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useId } from 'react';
import { isSafeLogoUrl } from './brandTheme';

const BrandLogoContext = createContext<string>('');

export function BrandLogoProvider({
  customLogoUrl,
  children
}: {
  customLogoUrl?: string | null;
  children: React.ReactNode;
}) {
  const safe = isSafeLogoUrl(customLogoUrl) ? (customLogoUrl || '').trim() : '';
  return <BrandLogoContext.Provider value={safe}>{children}</BrandLogoContext.Provider>;
}

export function useCustomBrandLogo(): string {
  return useContext(BrandLogoContext);
}

export function BioHubIcon({
  variant = 'color',
  cutoutColor,
  forceDefault = false,
  className = 'w-10 h-10'
}: {
  variant?: 'color' | 'light' | 'mono';
  cutoutColor?: string;
  forceDefault?: boolean;
  className?: string;
}) {
  const customLogoUrl = useCustomBrandLogo();
  const uid = useId().replace(/:/g, '');
  const redGradId = `bh-red-${uid}`;
  const goldGradId = `bh-gold-${uid}`;
  const darkGradId = `bh-dark-${uid}`;

  if (customLogoUrl && !forceDefault) {
    return (
      <img
        src={customLogoUrl}
        alt="Brand logo"
        className={`${className} object-contain shrink-0`}
        referrerPolicy="no-referrer"
      />
    );
  }

  const topFill = variant === 'mono' ? '#ffffff' : `url(#${redGradId})`;
  const bottomFill =
    variant === 'mono'
      ? '#ffffff'
      : variant === 'light'
      ? `url(#${darkGradId})`
      : `url(#${goldGradId})`;

  // Cutout gap color matches the surface behind the icon so the chain link reads sharply
  const linkCutout =
    cutoutColor ?? (variant === 'light' ? '#ffffff' : variant === 'mono' ? '#0b0b0e' : '#08080b');
  const linkStroke = '#ffffff';
  const linkInnerAccent = variant === 'light' ? '#ffcc00' : null;

  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={redGradId} x1="8" y1="6" x2="48" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff2e2e" />
          <stop offset="100%" stopColor="#d90416" />
        </linearGradient>
        <linearGradient id={goldGradId} x1="12" y1="30" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffe135" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id={darkGradId} x1="12" y1="30" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e1e24" />
          <stop offset="100%" stopColor="#050507" />
        </linearGradient>
      </defs>

      {/* Upper bold lobe of the B */}
      <path
        d="M12 10C12 7.79086 13.7909 6 16 6H35.5C45.165 6 52 11.7909 52 19.75C52 26.85 46.85 31.4 39.2 32.35C36.6 32.68 33.8 32.8 30.8 32.8H14C12.8954 32.8 12 31.9046 12 30.8V10Z"
        fill={topFill}
      />

      {/* Lower bold lobe of the B */}
      <path
        d="M12 33.5C12 32.3954 12.8954 31.5 14 31.5H36.5C48.1 31.5 56 36.8 56 45.2C56 53.55 48.2 58 36.2 58H16C13.7909 58 12 56.2091 12 54V33.5Z"
        fill={bottomFill}
      />

      {/* Subtle gold inner slash on the light icon variant (echoes reference mark) */}
      {linkInnerAccent && (
        <path
          d="M27 37L37 31.5"
          stroke={linkInnerAccent}
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}

      {/* Diagonal interlocking chain link */}
      <g transform="rotate(-38 33 32)">
        {/* Dark cutout silhouette */}
        <rect
          x="13"
          y="23"
          width="24"
          height="18"
          rx="9"
          stroke={linkCutout}
          strokeWidth="8.5"
        />
        <rect
          x="29"
          y="23"
          width="24"
          height="18"
          rx="9"
          stroke={linkCutout}
          strokeWidth="8.5"
        />

        {/* Crisp white outer links */}
        <rect
          x="14.5"
          y="24.5"
          width="21"
          height="15"
          rx="7.5"
          stroke={linkStroke}
          strokeWidth="4.2"
        />
        <rect
          x="30.5"
          y="24.5"
          width="21"
          height="15"
          rx="7.5"
          stroke={linkStroke}
          strokeWidth="4.2"
        />

        {/* Clean diagonal bar completing the interlocking illusion */}
        <path
          d="M26 32H40"
          stroke={linkStroke}
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function BioHubWordmark({
  size = 'md',
  variant = 'color',
  withIcon = false,
  withSwoosh = false,
  cutoutColor,
  forceDefault = false,
  className = ''
}: {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'color' | 'light' | 'mono';
  withIcon?: boolean;
  withSwoosh?: boolean;
  cutoutColor?: string;
  forceDefault?: boolean;
  className?: string;
}) {
  const customLogoUrl = useCustomBrandLogo();
  const uid = useId().replace(/:/g, '');
  const swooshRed = `sw-red-${uid}`;
  const swooshGold = `sw-gold-${uid}`;

  const config = {
    xs: { icon: 'w-6 h-6', text: 'text-[17px]', gap: 'gap-1.5', swooshW: 'w-8 -left-2.5', imgH: 'h-6 max-w-[128px]' },
    sm: { icon: 'w-8 h-8', text: 'text-[22px]', gap: 'gap-2', swooshW: 'w-10 -left-3', imgH: 'h-8 max-w-[164px]' },
    md: { icon: 'w-9 h-9', text: 'text-[26px]', gap: 'gap-2', swooshW: 'w-12 -left-3.5', imgH: 'h-10 max-w-[196px]' },
    lg: { icon: 'w-12 h-12', text: 'text-[36px]', gap: 'gap-2.5', swooshW: 'w-16 -left-4', imgH: 'h-12 max-w-[240px]' },
    xl: {
      icon: 'w-14 h-14 sm:w-16 sm:h-16',
      text: 'text-[52px] sm:text-[68px] lg:text-[78px]',
      gap: 'gap-3',
      swooshW: 'w-[76px] sm:w-[96px] -left-5 sm:-left-7',
      imgH: 'h-16 sm:h-20 max-w-[280px] sm:max-w-[340px]'
    }
  }[size];

  if (customLogoUrl && !forceDefault) {
    return (
      <span className={`inline-flex items-center select-none whitespace-nowrap shrink-0 ${className}`}>
        <img
          src={customLogoUrl}
          alt="Brand logo"
          referrerPolicy="no-referrer"
          className={`${config.imgH} w-auto object-contain shrink-0`}
        />
      </span>
    );
  }

  return (
    <span className={`relative inline-flex items-center select-none whitespace-nowrap shrink-0 ${config.gap} ${className}`}>
      {withSwoosh && (
        <svg
          aria-hidden="true"
          viewBox="0 0 110 110"
          fill="none"
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 ${config.swooshW} h-[125%]`}
        >
          <defs>
            <linearGradient id={swooshRed} x1="15" y1="88" x2="92" y2="12" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ff1717" />
              <stop offset="70%" stopColor="#ff1717" />
              <stop offset="100%" stopColor="#ffcc00" stopOpacity="0.9" />
            </linearGradient>
            <linearGradient id={swooshGold} x1="18" y1="54" x2="88" y2="96" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffd21a" />
              <stop offset="100%" stopColor="#ff7b00" stopOpacity="0.85" />
            </linearGradient>
          </defs>
          {/* Upper sweeping red arc */}
          <path
            d="M14 58C16 24 52 8 92 22C66 15 34 26 24 56C22 61 20 67 20 72C15 68 13.5 63 14 58Z"
            fill={`url(#${swooshRed})`}
          />
          {/* Lower sweeping gold arc */}
          <path
            d="M21 56C24 84 56 96 90 84C64 90 36 82 28 58C26 52 25 46 26 41C21.5 45 20.5 50 21 56Z"
            fill={`url(#${swooshGold})`}
          />
        </svg>
      )}

      {withIcon && (
        <BioHubIcon
          variant={variant === 'mono' ? 'mono' : 'color'}
          cutoutColor={cutoutColor ?? (variant === 'light' ? '#fffdf7' : undefined)}
          forceDefault={forceDefault}
          className={`${config.icon} shrink-0 ${
            variant === 'light'
              ? 'drop-shadow-[0_2px_10px_rgba(255,23,23,0.18)]'
              : 'drop-shadow-[0_0_12px_rgba(255,23,23,0.35)]'
          }`}
        />
      )}

      <span
        className={`relative z-10 font-['Space_Grotesk'] italic font-bold tracking-[-0.045em] leading-none ${config.text} ${
          withSwoosh ? 'pl-2 sm:pl-3' : ''
        }`}
      >
        <span className={variant === 'light' ? 'text-[#111114]' : 'text-white'}>Bio</span>
        <span className={variant === 'mono' ? 'text-white' : 'text-[#ff1717]'}>Hub</span>
      </span>
    </span>
  );
}

export function CubeTechMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Top left red isometric face */}
      <path d="M24 4L7 14V24L13 27.5V17.5L24 11V4Z" fill="#ff1717" />
      {/* Top right crimson highlight */}
      <path d="M24 4L41 14L35 17.5L24 11V4Z" fill="#ff3b3b" />
      {/* Center red inner diamond */}
      <path d="M24 15L16 19.6V24.6L24 20L32 24.6V19.6L24 15Z" fill="#ff1717" />
      {/* Left white lower ribbon */}
      <path d="M7 26.5V34L24 44V36.5L13 30V26.5H7Z" fill="#ffffff" />
      {/* Right white outer chevron */}
      <path d="M41 17.5L35 21V30L24 36.5V44L41 34V17.5Z" fill="#ffffff" />
    </svg>
  );
}

