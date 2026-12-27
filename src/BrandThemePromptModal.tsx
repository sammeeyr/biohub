/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Check, Palette, Shield, X } from 'lucide-react';
import {
  DEFAULT_BRAND_THEME,
  ExtractedLogoPalette,
  getContrastText,
  normalizeHex
} from './brandTheme';

interface BrandThemePromptModalProps {
  open: boolean;
  logoUrl: string;
  palette: ExtractedLogoPalette | null;
  analyzing: boolean;
  onApplyWithTheme: (primaryColor: string, secondaryColor: string) => void;
  onApplyLogoOnly: () => void;
  onClose: () => void;
}

export default function BrandThemePromptModal({
  open,
  logoUrl,
  palette,
  analyzing,
  onApplyWithTheme,
  onApplyLogoOnly,
  onClose
}: BrandThemePromptModalProps) {
  const [primary, setPrimary] = useState<string>(DEFAULT_BRAND_THEME.primaryColor);
  const [secondary, setSecondary] = useState<string>(DEFAULT_BRAND_THEME.secondaryColor);

  useEffect(() => {
    if (palette) {
      setPrimary(normalizeHex(palette.primary, DEFAULT_BRAND_THEME.primaryColor));
      setSecondary(normalizeHex(palette.secondary, DEFAULT_BRAND_THEME.secondaryColor));
    }
  }, [palette]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const swatches = palette?.swatches?.length
    ? palette.swatches
    : [primary, secondary, DEFAULT_BRAND_THEME.primaryColor, DEFAULT_BRAND_THEME.secondaryColor];
  const primaryText = getContrastText(primary);

  return (
    <div
      className="modal-backdrop-in fixed inset-0 z-[80] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="logo-theme-prompt-title"
        onClick={e => e.stopPropagation()}
        className="modal-panel-in relative w-full max-w-xl rounded-3xl bg-[#0e0e14] border border-white/[0.12] text-white shadow-[0_32px_90px_rgba(0,0,0,0.85)] overflow-hidden"
      >
        {/* Top gradient bar reflecting active extracted colors */}
        <div
          className="h-1 w-full"
          style={{
            background: `linear-gradient(90deg, ${primary} 0%, ${secondary} 100%)`
          }}
        />

        <div className="p-6 sm:p-7 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <h2
                id="logo-theme-prompt-title"
                className="font-['Space_Grotesk'] text-xl sm:text-2xl font-bold tracking-tight text-white"
              >
                Use logo colors as your theme?
              </h2>
              <p className="text-xs sm:text-sm text-[#a1a1ad] leading-relaxed">
                Applies to your Website and Offers pages only. Your LynK Link in Bio page always keeps the default LynK logo and theme.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close logo theme dialog"
              className="p-2 rounded-full bg-white/[0.05] hover:bg-white/[0.12] text-[#b4b4c0] hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Side-by-Side Live Surface Preview */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#fffdf7] border border-[#e8e4dc] p-4 flex flex-col items-center justify-center gap-2 min-h-[104px]">
              {logoUrl?.trim() ? (
                <img
                  src={logoUrl.trim()}
                  alt="Custom logo on light surface"
                  referrerPolicy="no-referrer"
                  className="h-10 max-w-[160px] object-contain"
                />
              ) : null}
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#66636b]">
                Website (Light)
              </span>
            </div>
            <div className="rounded-2xl bg-[#07070b] border border-white/[0.1] p-4 flex flex-col items-center justify-center gap-2 min-h-[104px]">
              {logoUrl?.trim() ? (
                <img
                  src={logoUrl.trim()}
                  alt="Custom logo on dark surface"
                  referrerPolicy="no-referrer"
                  className="h-10 max-w-[160px] object-contain"
                />
              ) : null}
              <span className="text-[11px] font-medium text-[#9a9aa6]">
                Offers (Dark)
              </span>
            </div>
          </div>

          {/* Extracted Palette Controls */}
          <div className="rounded-2xl bg-[#07070c] border border-white/[0.08] p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-white inline-flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#ffcc00]" />
                {analyzing ? 'Extracting colors from logo…' : 'Detected logo palette'}
              </span>
              {!analyzing && palette && !palette.extracted && (
                <span className="text-[10px] text-[#9a9aa6]">
                  External URL blocked scan—pick manually below
                </span>
              )}
            </div>

            {analyzing ? (
              <div className="flex items-center gap-2 py-2">
                <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-[#ffcc00] animate-spin" />
                <span className="text-xs text-[#a1a1ad]">Sampling dominant hues…</span>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  {swatches.map(hex => {
                    const isPrimary = hex.toLowerCase() === primary.toLowerCase();
                    const isSecondary = hex.toLowerCase() === secondary.toLowerCase();
                    return (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setPrimary(hex)}
                        title={`Use ${hex} as primary accent`}
                        className={`group flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border text-[11px] font-mono transition-colors cursor-pointer ${
                          isPrimary
                            ? 'border-white text-white bg-white/[0.08]'
                            : isSecondary
                            ? 'border-[#ffcc00]/60 text-[#f4f4f6] bg-white/[0.04]'
                            : 'border-white/[0.1] text-[#b4b4c0] hover:border-white/30'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-white/20 flex items-center justify-center"
                          style={{ backgroundColor: hex }}
                        >
                          {isPrimary && (
                            <Check
                              className="w-2.5 h-2.5"
                              style={{ color: getContrastText(hex) }}
                            />
                          )}
                        </span>
                        <span>{hex.toUpperCase()}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/[0.06]">
                  <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.08] cursor-pointer">
                    <span className="text-[11px] font-medium text-[#b4b4c0]">Primary</span>
                    <span className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-white">
                        {primary.toUpperCase()}
                      </span>
                      <input
                        type="color"
                        value={primary}
                        onChange={e => setPrimary(e.target.value)}
                        aria-label="Primary theme color"
                        className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer p-0"
                      />
                    </span>
                  </label>
                  <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.08] cursor-pointer">
                    <span className="text-[11px] font-medium text-[#b4b4c0]">Secondary</span>
                    <span className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-white">
                        {secondary.toUpperCase()}
                      </span>
                      <input
                        type="color"
                        value={secondary}
                        onChange={e => setSecondary(e.target.value)}
                        aria-label="Secondary theme color"
                        className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer p-0"
                      />
                    </span>
                  </label>
                </div>
              </>
            )}
          </div>

          {/* Two Clear Choices */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={analyzing}
              onClick={() => onApplyWithTheme(primary, secondary)}
              className="group rounded-2xl p-4 text-left border border-transparent transition-all cursor-pointer disabled:opacity-50 shadow-lg space-y-2"
              style={{
                backgroundColor: primary,
                color: primaryText
              }}
            >
              <div className="flex items-center justify-between">
                <Palette className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold leading-tight">
                  Apply logo &amp; theme colors
                </div>
                <p className="text-[11px] opacity-85 mt-1 leading-snug">
                  Updates Website and Offers logo, buttons, links, and accents to match.
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={analyzing}
              onClick={onApplyLogoOnly}
              className="rounded-2xl p-4 text-left bg-[#16161d] hover:bg-[#1e1e27] border border-white/[0.12] hover:border-white/25 text-white transition-all cursor-pointer disabled:opacity-50 space-y-2"
            >
              <div className="flex items-center justify-between">
                <Shield className="w-4 h-4 text-[#ff3b3b]" />
                <span className="flex items-center gap-1">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: DEFAULT_BRAND_THEME.primaryColor }}
                  />
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: DEFAULT_BRAND_THEME.secondaryColor }}
                  />
                </span>
              </div>
              <div>
                <div className="text-sm font-bold leading-tight">
                  Update Logo Only
                </div>
                <p className="text-[11px] text-[#a1a1ad] mt-1 leading-snug">
                  Replaces the logo while maintaining the default LynK theme.
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
