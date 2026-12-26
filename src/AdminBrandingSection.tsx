/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Lock,
  Palette,
  RefreshCw,
  RotateCcw,
  Upload
} from 'lucide-react';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';
import { uploadImageToR2 } from './r2Upload';
import {
  BrandingConfig,
  DEFAULT_BRAND_THEME,
  DEFAULT_BRANDING,
  ExtractedLogoPalette,
  extractLogoPalette,
  isSafeLogoUrl,
  readAndResizeLogoFile
} from './brandTheme';
import { BioHubWordmark } from './BioHubLogo';
import BrandThemePromptModal from './BrandThemePromptModal';

interface AdminBrandingSectionProps {
  branding: BrandingConfig;
  isPaidUser: boolean;
  isAdmin: boolean;
  onChangeBranding: (next: BrandingConfig) => void;
  onRequestUpgrade: () => void;
}

export default function AdminBrandingSection({
  branding,
  isPaidUser,
  isAdmin,
  onChangeBranding,
  onRequestUpgrade
}: AdminBrandingSectionProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState(branding.customLogoUrl);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // Admin-only preview toggle so site owners can inspect the Free locked experience
  const [previewFreeLock, setPreviewFreeLock] = useState(false);

  // Auto-popup state after uploading a custom logo
  const [promptOpen, setPromptOpen] = useState(false);
  const [pendingLogoUrl, setPendingLogoUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [extractedPalette, setExtractedPalette] = useState<ExtractedLogoPalette | null>(null);

  const unlocked = isPaidUser && !previewFreeLock;

  const launchThemePrompt = async (finalUrl: string, sampleSource?: string) => {
    setPendingLogoUrl(finalUrl);
    setAnalyzing(true);
    setPromptOpen(true);
    const palette = await extractLogoPalette(sampleSource || finalUrl);
    setExtractedPalette(palette);
    setAnalyzing(false);
  };

  const processFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadError('Please upload a PNG, JPG, WebP, GIF, or SVG logo.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Logo file must be under 5 MB.');
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      // Read compact local data URL first for guaranteed CORS-free color sampling
      const dataUrl = await readAndResizeLogoFile(file, 360);
      let persistedUrl = dataUrl;

      // Try Cloudflare R2 first, then Firebase Storage, then compact resized data URL
      const r2Url = await uploadImageToR2(file, 'logo');
      if (r2Url) {
        persistedUrl = r2Url;
      } else {
        try {
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64);
          const path = `site-media/logo_${Date.now()}_${safeName}`;
          const target = storageRef(storage, path);
          await uploadBytes(target, file, { contentType: file.type });
          persistedUrl = await getDownloadURL(target);
        } catch {
          // Fallback to compact resized data URL when Storage rules are not yet configured
          if (dataUrl.length > 135000) {
            setUploadError(
              'Logo is too large to embed without cloud storage. Please use a smaller PNG/WebP or paste an HTTPS URL.'
            );
            setUploading(false);
            return;
          }
        }
      }

      setUrlInput(persistedUrl);
      setUploading(false);
      await launchThemePrompt(persistedUrl, dataUrl);
    } catch {
      setUploadError('Could not read that logo file. Try another image.');
      setUploading(false);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void processFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (!unlocked) return;
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const handleUseUrl = async () => {
    const clean = urlInput.trim();
    if (!clean) {
      setUploadError('Paste a direct logo image URL or upload a file.');
      return;
    }
    if (!isSafeLogoUrl(clean)) {
      setUploadError('Logo URL must start with https://, http://, /, or be a valid image.');
      return;
    }
    setUploadError(null);
    await launchThemePrompt(clean);
  };

  const handleApplyWithTheme = (primaryColor: string, secondaryColor: string) => {
    onChangeBranding({
      customLogoUrl: pendingLogoUrl,
      inheritTheme: true,
      primaryColor,
      secondaryColor
    });
    setPromptOpen(false);
  };

  const handleApplyLogoOnly = () => {
    onChangeBranding({
      customLogoUrl: pendingLogoUrl,
      inheritTheme: false,
      primaryColor: DEFAULT_BRAND_THEME.primaryColor,
      secondaryColor: DEFAULT_BRAND_THEME.secondaryColor
    });
    setPromptOpen(false);
  };

  const handleResetDefault = () => {
    setUrlInput('');
    setUploadError(null);
    onChangeBranding({ ...DEFAULT_BRANDING });
  };

  const hasCustomLogo = Boolean(branding.customLogoUrl);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="font-['Space_Grotesk'] text-xl sm:text-2xl font-bold text-white">
              Custom Logo &amp; Brand Theme
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ffcc00]/15 border border-[#ffcc00]/40 text-[10px] font-bold uppercase tracking-wider text-[#ffcc00]">
              <Crown className="w-3 h-3" />
              <span>Pro</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#9a9aa6]">
            Applies to your Website and Offers pages only. Your LynK Link in Bio page always keeps the default LynK logo and theme.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setPreviewFreeLock(prev => !prev)}
            className="self-start sm:self-auto px-3 py-1.5 rounded-lg border border-white/[0.12] bg-white/[0.03] hover:bg-white/[0.07] text-[11px] font-medium text-[#c4c4d0] cursor-pointer whitespace-nowrap"
          >
            {previewFreeLock ? 'Back to Pro view' : 'Preview Free lock'}
          </button>
        )}
      </div>

      {/* Live Preview of Current Active Logo Across Website & Offers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#fffdf7] border border-[#e8e4dc] p-6 flex flex-col items-center justify-center gap-3 min-h-[120px]">
          <BioHubWordmark size="md" withIcon variant="light" cutoutColor="#fffdf7" />
          <span className="text-[11px] font-medium text-[#66636b]">
            Website pages (Light)
          </span>
        </div>
        <div className="rounded-2xl bg-[#07070b] border border-white/[0.1] p-6 flex flex-col items-center justify-center gap-3 min-h-[120px]">
          <BioHubWordmark size="md" withIcon variant="color" />
          <span className="text-[11px] font-medium text-[#9a9aa6]">
            Offers page (Dark)
          </span>
        </div>
      </div>

      {!unlocked ? (
        /* ==================== PRO-EXCLUSIVE PAYWALL CARD ==================== */
        <div className="relative rounded-3xl bg-gradient-to-br from-[#141118] via-[#0e0e13] to-[#17120a] border border-[#ffcc00]/30 p-6 sm:p-8 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 w-56 h-56 rounded-full bg-[#ffcc00]/15 blur-3xl"
          />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-4 max-w-xl">
              <div className="inline-flex items-center gap-2 text-[#ffcc00] text-xs font-semibold">
                <Lock className="w-3.5 h-3.5" />
                <span>Paid plans only</span>
              </div>
              <h3 className="font-['Space_Grotesk'] text-2xl font-bold text-white">
                Custom branding for Website &amp; Offers
              </h3>
              <p className="text-sm text-[#b4b4c0] leading-relaxed">
                Free accounts use the default logo and crimson &amp; gold palette. Upgrade to upload a custom logo and match Website and Offers colors to your brand. Your LynK Link in Bio page stays default.
              </p>
              <ul className="space-y-2 text-xs sm:text-sm text-[#e0e0e8]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#ffcc00] shrink-0" />
                  <span>Upload your custom PNG, WebP, JPG, or SVG logo globally</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#ffcc00] shrink-0" />
                  <span>Automatic popup extracts logo colors &amp; applies them site-wide</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#ffcc00] shrink-0" />
                  <span>Switch anytime between logo-matched colors and the default theme</span>
                </li>
              </ul>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={onRequestUpgrade}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#ffcc00] hover:bg-[#ffd633] text-[#111114] text-sm font-bold shadow-[0_12px_30px_rgba(255,204,0,0.25)] transition-colors cursor-pointer"
              >
                <Crown className="w-4 h-4" />
                <span>Upgrade to Pro</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ==================== PRO CUSTOM LOGO STUDIO ==================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Upload & URL Card */}
          <div className="lg:col-span-7 rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-['Space_Grotesk'] text-base font-semibold text-white">
                Upload custom logo
              </h3>
              {hasCustomLogo && (
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#ff6b6b] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to LynK default</span>
                </button>
              )}
            </div>

            <div
              onDragOver={e => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                dragOver
                  ? 'border-[#ffcc00] bg-[#ffcc00]/10'
                  : 'border-white/[0.14] bg-[#07070c] hover:border-white/30'
              }`}
            >
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                onChange={handleFileInput}
                className="hidden"
              />
              <div className="w-11 h-11 rounded-2xl bg-white/[0.06] border border-white/[0.1] flex items-center justify-center mx-auto mb-3">
                <Upload className="w-5 h-5 text-[#ffcc00]" />
              </div>
              <p className="text-sm font-semibold text-white">
                {uploading ? 'Processing your logo…' : 'Drop your logo here or browse'}
              </p>
              <p className="text-xs text-[#8a8a96] mt-1">
                PNG, WebP, SVG, or JPG · We&apos;ll automatically ask if you want to inherit its colors as your theme.
              </p>
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#ff1717] hover:bg-[#dc1212] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading…' : hasCustomLogo ? 'Replace Logo' : 'Upload Logo'}</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#9a9aa6]">
                Or paste a direct logo URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={urlInput}
                  onChange={e => setUrlInput(e.target.value)}
                  placeholder="https://example.com/logo.png"
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#666673]"
                />
                <button
                  type="button"
                  onClick={() => void handleUseUrl()}
                  className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-xs font-semibold text-white cursor-pointer"
                >
                  <span>Apply URL</span>
                </button>
              </div>
            </div>

            {uploadError && (
              <p className="text-xs text-[#ffb3b3] bg-[#ff1717]/10 border border-[#ff1717]/30 rounded-lg px-3 py-2">
                {uploadError}
              </p>
            )}
          </div>

          {/* Active Theme Mode Card */}
          <div className="lg:col-span-5 rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-5 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#ffcc00]" />
                <h3 className="font-['Space_Grotesk'] text-base font-semibold text-white">
                  Theme color mode
                </h3>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={!hasCustomLogo}
                  onClick={() =>
                    onChangeBranding({
                      ...branding,
                      inheritTheme: true
                    })
                  }
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    branding.inheritTheme && hasCustomLogo
                      ? 'bg-white/[0.08] border-[#ffcc00]/60'
                      : 'bg-[#07070c] border-white/[0.08] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-white">
                      Inherit logo colors
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-4 h-4 rounded-full border border-white/20"
                        style={{ backgroundColor: branding.primaryColor }}
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-white/20"
                        style={{ backgroundColor: branding.secondaryColor }}
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-[#9a9aa6] mt-1">
                    {hasCustomLogo
                      ? 'Matches buttons, links, underlines, and glows to your logo palette.'
                      : 'Upload a custom logo first to extract and inherit its palette.'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onChangeBranding({
                      ...branding,
                      inheritTheme: false
                    })
                  }
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    !branding.inheritTheme || !hasCustomLogo
                      ? 'bg-white/[0.08] border-[#ff1717]/60'
                      : 'bg-[#07070c] border-white/[0.08] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-white">
                      Default LynK theme
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full border border-white/20 bg-[#ff1717]" />
                      <span className="w-4 h-4 rounded-full border border-white/20 bg-[#ffcc00]" />
                    </div>
                  </div>
                  <p className="text-[11px] text-[#9a9aa6] mt-1">
                    Keep signature crimson &amp; gold accents across all pages.
                  </p>
                </button>
              </div>
            </div>

            {hasCustomLogo && (
              <button
                type="button"
                onClick={() => void launchThemePrompt(branding.customLogoUrl)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Re-open logo color theme picker</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Automatic Popup Modal After Custom Logo Upload */}
      <BrandThemePromptModal
        open={promptOpen}
        logoUrl={pendingLogoUrl}
        palette={extractedPalette}
        analyzing={analyzing}
        onApplyWithTheme={handleApplyWithTheme}
        onApplyLogoOnly={handleApplyLogoOnly}
        onClose={() => setPromptOpen(false)}
      />
    </div>
  );
}
