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
  const redGradId = `lk-red-${uid}`;
  const goldGradId = `lk-gold-${uid}`;
  const darkGradId = `lk-dark-${uid}`;

  if (customLogoUrl?.trim() && !forceDefault) {
    return (
      <img
        src={customLogoUrl.trim()}
        alt="Brand logo"
        className={`${className} object-contain shrink-0`}
        referrerPolicy="no-referrer"
      />
    );
  }

  const primaryFill = variant === 'mono' ? '#ffffff' : `url(#${redGradId})`;
  const secondaryFill =
    variant === 'mono'
      ? '#ffffff'
      : variant === 'light'
      ? `url(#${darkGradId})`
      : `url(#${goldGradId})`;

  const linkCutout =
    cutoutColor ?? (variant === 'light' ? '#fffdf7' : variant === 'mono' ? '#0b0b0e' : '#08080b');
  const linkStroke = '#ffffff';

  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={redGradId} x1="10" y1="6" x2="54" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff2e2e" />
          <stop offset="100%" stopColor="#d90416" />
        </linearGradient>
        <linearGradient id={goldGradId} x1="12" y1="30" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffe135" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id={darkGradId} x1="12" y1="30" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#26262f" />
          <stop offset="100%" stopColor="#09090d" />
        </linearGradient>
      </defs>

      {/* Bold geometric rounded badge framing the LynK L + chain mark */}
      <rect x="6" y="6" width="52" height="52" rx="16" fill={primaryFill} />

      {/* Lower-right accent diagonal fold for depth & L silhouette */}
      <path
        d="M28 58H42C50.8366 58 58 50.8366 58 42V28L28 58Z"
        fill={secondaryFill}
        fillOpacity={variant === 'mono' ? 0.25 : 0.92}
      />

      {/* Crisp interlocking chain-link emblem rotated diagonally */}
      <g transform="rotate(-40 32 32)">
        <rect
          x="13"
          y="23"
          width="23"
          height="18"
          rx="9"
          stroke={linkCutout}
          strokeWidth="7"
          strokeOpacity={variant === 'mono' ? 0.9 : 0.35}
        />
        <rect
          x="28"
          y="23"
          width="23"
          height="18"
          rx="9"
          stroke={linkCutout}
          strokeWidth="7"
          strokeOpacity={variant === 'mono' ? 0.9 : 0.35}
        />
        <rect
          x="14.5"
          y="24.5"
          width="20"
          height="15"
          rx="7.5"
          stroke={linkStroke}
          strokeWidth="4.2"
        />
        <rect
          x="29.5"
          y="24.5"
          width="20"
          height="15"
          rx="7.5"
          stroke={linkStroke}
          strokeWidth="4.2"
        />
        <path
          d="M25.5 32H38.5"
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
    xs: { icon: 'w-6 h-6', text: 'text-[17px]', gap: 'gap-2', swooshW: 'w-8 -left-2.5', imgH: 'h-6 max-w-[128px]' },
    sm: { icon: 'w-8 h-8', text: 'text-[22px]', gap: 'gap-2', swooshW: 'w-10 -left-3', imgH: 'h-8 max-w-[164px]' },
    md: { icon: 'w-9 h-9', text: 'text-[26px]', gap: 'gap-2.5', swooshW: 'w-12 -left-3.5', imgH: 'h-10 max-w-[196px]' },
    lg: { icon: 'w-12 h-12', text: 'text-[36px]', gap: 'gap-3', swooshW: 'w-16 -left-4', imgH: 'h-12 max-w-[240px]' },
    xl: {
      icon: 'w-14 h-14 sm:w-16 sm:h-16',
      text: 'text-[52px] sm:text-[68px] lg:text-[78px]',
      gap: 'gap-3.5',
      swooshW: 'w-[76px] sm:w-[96px] -left-5 sm:-left-7',
      imgH: 'h-16 sm:h-20 max-w-[280px] sm:max-w-[340px]'
    }
  }[size];

  if (customLogoUrl?.trim() && !forceDefault) {
    return (
      <span className={`inline-flex items-center select-none whitespace-nowrap shrink-0 ${className}`}>
        <img
          src={customLogoUrl.trim()}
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
          <path
            d="M14 58C16 24 52 8 92 22C66 15 34 26 24 56C22 61 20 67 20 72C15 68 13.5 63 14 58Z"
            fill={`url(#${swooshRed})`}
          />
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
              : 'drop-shadow-[0_0_12px_rgba(255,23,23,0.3)]'
          }`}
        />
      )}

      <span
        className={`relative z-10 font-['Bricolage_Grotesque',sans-serif] font-extrabold tracking-[-0.04em] leading-none ${config.text} ${
          withSwoosh ? 'pl-2 sm:pl-3' : ''
        }`}
      >
        <span className={variant === 'light' ? 'text-[#111114]' : 'text-white'}>Lyn</span>
        <span className={variant === 'mono' ? 'text-white' : 'text-[#ff1717]'}>K</span>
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
      <path d="M24 4L7 14V24L13 27.5V17.5L24 11V4Z" fill="#ff1717" />
      <path d="M24 4L41 14L35 17.5L24 11V4Z" fill="#ff3b3b" />
      <path d="M24 15L16 19.6V24.6L24 20L32 24.6V19.6L24 15Z" fill="#ff1717" />
      <path d="M7 26.5V34L24 44V36.5L13 30V26.5H7Z" fill="#ffffff" />
      <path d="M41 17.5L35 21V30L24 36.5V44L41 34V17.5Z" fill="#ffffff" />
    </svg>
  );
}
