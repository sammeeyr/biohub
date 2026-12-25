/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Share2
} from 'lucide-react';

type ErrorLevel = 'M' | 'Q' | 'H';
type ExportSize = 512 | 1024 | 2048;
type FrameMode = 'plain' | 'card';
type PresetKey = 'classic' | 'biohub' | 'midnight' | 'warm';
type TargetKey = 'biohub' | 'whatsapp' | 'custom';

interface StylePreset {
  key: PresetKey;
  label: string;
  fg: string;
  bg: string;
  text: string;
  muted: string;
  border: string;
}

const STYLE_PRESETS: StylePreset[] = [
  {
    key: 'classic',
    label: 'Classic',
    fg: '#09090d',
    bg: '#ffffff',
    text: '#111114',
    muted: '#5c5c66',
    border: 'rgba(17,17,20,0.1)'
  },
  {
    key: 'biohub',
    label: 'BioHub Red',
    fg: '#d90416',
    bg: '#ffffff',
    text: '#111114',
    muted: '#6b6b76',
    border: 'rgba(217,4,22,0.16)'
  },
  {
    key: 'midnight',
    label: 'Midnight',
    fg: '#ffffff',
    bg: '#0c0c12',
    text: '#ffffff',
    muted: '#9a9aa8',
    border: 'rgba(255,255,255,0.12)'
  },
  {
    key: 'warm',
    label: 'Paper',
    fg: '#111114',
    bg: '#f7f4ee',
    text: '#111114',
    muted: '#645f57',
    border: 'rgba(17,17,20,0.1)'
  }
];

const EXPORT_SIZES: ExportSize[] = [512, 1024, 2048];
const ERROR_LEVELS: { key: ErrorLevel; label: string }[] = [
  { key: 'M', label: 'M (15%)' },
  { key: 'Q', label: 'Q (25%)' },
  { key: 'H', label: 'H (30%)' }
];

// Always uses the canonical default BioHub mark (independent of Website/Offers custom logo)
function buildBioHubMarkSvg(cutoutColor: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <defs>
      <linearGradient id="bhqr-r" x1="8" y1="6" x2="48" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#ff2e2e"/>
        <stop offset="100%" stop-color="#d90416"/>
      </linearGradient>
      <linearGradient id="bhqr-g" x1="12" y1="30" x2="56" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#ffe135"/>
        <stop offset="100%" stop-color="#f59e0b"/>
      </linearGradient>
    </defs>
    <path d="M12 10C12 7.79086 13.7909 6 16 6H35.5C45.165 6 52 11.7909 52 19.75C52 26.85 46.85 31.4 39.2 32.35C36.6 32.68 33.8 32.8 30.8 32.8H14C12.8954 32.8 12 31.9046 12 30.8V10Z" fill="url(#bhqr-r)"/>
    <path d="M12 33.5C12 32.3954 12.8954 31.5 14 31.5H36.5C48.1 31.5 56 36.8 56 45.2C56 53.55 48.2 58 36.2 58H16C13.7909 58 12 56.2091 12 54V33.5Z" fill="url(#bhqr-g)"/>
    <g transform="rotate(-38 33 32)">
      <rect x="13" y="23" width="24" height="18" rx="9" stroke="${cutoutColor}" stroke-width="8.5"/>
      <rect x="29" y="23" width="24" height="18" rx="9" stroke="${cutoutColor}" stroke-width="8.5"/>
      <rect x="14.5" y="24.5" width="21" height="15" rx="7.5" stroke="#ffffff" stroke-width="4.2"/>
      <rect x="30.5" y="24.5" width="21" height="15" rx="7.5" stroke="#ffffff" stroke-width="4.2"/>
      <path d="M26 32H40" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
    </g>
  </svg>`;
}

function normalizeHex(value: string, fallback: string): string {
  const cleaned = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(cleaned)) {
    const [, r, g, b] = cleaned;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

function relativeLuminance(hex: string): number {
  const clean = normalizeHex(hex, '#000000').slice(1);
  const channels = [0, 2, 4].map(idx => {
    const c = parseInt(clean.slice(idx, idx + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(a: string, b: string): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function isLightColor(hex: string): boolean {
  return relativeLuminance(hex) > 0.45;
}

function isValidUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatDisplayUrl(value: string): string {
  try {
    const u = new URL(value.trim());
    const path = u.pathname === '/' ? '' : u.pathname.replace(/\/$/, '');
    const full = `${u.host}${path}`;
    return full.length > 42 ? `${full.slice(0, 39)}…` : full;
  } catch {
    return value.trim().slice(0, 42);
  }
}

function safeSlug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'biohub'
  );
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to create PNG image'));
    }, 'image/png');
  });
}

interface RenderOptions {
  url: string;
  size: number;
  fg: string;
  bg: string;
  errorLevel: ErrorLevel;
  includeLogo: boolean;
  frame: FrameMode;
  displayName: string;
}

async function renderQrToCanvas(canvas: HTMLCanvasElement, opts: RenderOptions): Promise<void> {
  const { url, size, fg, bg, errorLevel, includeLogo, frame, displayName } = opts;
  const effectiveLevel: ErrorLevel = includeLogo ? 'H' : errorLevel;

  const isCard = frame === 'card';
  const pad = isCard ? Math.round(size * 0.085) : 0;
  const footerH = isCard ? Math.round(size * 0.165) : 0;
  const qrSize = isCard ? size - pad * 2 : size;
  const canvasH = isCard ? size + footerH - pad * 0.35 : size;

  canvas.width = size;
  canvas.height = Math.round(canvasH);

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Background
  ctx.fillStyle = bg;
  if (isCard) {
    drawRoundedRect(ctx, 0, 0, size, canvas.height, Math.round(size * 0.055));
    ctx.fill();
    ctx.strokeStyle = isLightColor(bg) ? 'rgba(17,17,20,0.08)' : 'rgba(255,255,255,0.1)';
    ctx.lineWidth = Math.max(2, Math.round(size * 0.0025));
    ctx.stroke();
  } else {
    ctx.fillRect(0, 0, size, canvas.height);
  }

  // Generate raw QR code on an offscreen canvas with proper quiet zone
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, url, {
    width: qrSize,
    margin: isCard ? 2 : 3,
    errorCorrectionLevel: effectiveLevel,
    color: {
      dark: fg,
      light: bg
    }
  });

  ctx.drawImage(qrCanvas, pad, pad, qrSize, qrSize);

  // Optional canonical BioHub icon centered inside a clean padded cutout
  if (includeLogo) {
    const badgeSize = Math.round(qrSize * 0.21);
    const badgeX = pad + (qrSize - badgeSize) / 2;
    const badgeY = pad + (qrSize - badgeSize) / 2;
    const cutoutRadius = Math.round(badgeSize * 0.24);

    ctx.fillStyle = bg;
    drawRoundedRect(ctx, badgeX, badgeY, badgeSize, badgeSize, cutoutRadius);
    ctx.fill();

    const innerPad = Math.round(badgeSize * 0.14);
    const iconSize = badgeSize - innerPad * 2;
    const svgMarkup = buildBioHubMarkSvg(bg);
    const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
    try {
      const iconImg = await loadImage(svgUrl);
      ctx.drawImage(iconImg, badgeX + innerPad, badgeY + innerPad, iconSize, iconSize);
    } catch {
      // If SVG image load fails in an unusual browser context, QR remains completely valid
    }
  }

  // Branded caption underneath the QR matrix
  if (isCard) {
    const textPrimary = isLightColor(bg) ? '#111114' : '#ffffff';
    const textMuted = isLightColor(bg) ? '#5e5e69' : '#a1a1b0';
    const centerX = size / 2;
    const topOfFooter = pad + qrSize + Math.round(size * 0.025);

    const titleText = displayName.trim() || 'BioHub';
    ctx.fillStyle = textPrimary;
    ctx.font = `700 ${Math.round(size * 0.044)}px "Bricolage Grotesque", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(titleText, centerX, topOfFooter, size - pad * 2);

    ctx.fillStyle = textMuted;
    ctx.font = `500 ${Math.round(size * 0.026)}px "Instrument Sans", system-ui, sans-serif`;
    ctx.fillText(
      formatDisplayUrl(url),
      centerX,
      topOfFooter + Math.round(size * 0.06),
      size - pad * 2
    );
  }
}

async function buildQrSvg(opts: RenderOptions): Promise<string> {
  const { url, size, fg, bg, errorLevel, includeLogo, frame, displayName } = opts;
  const effectiveLevel: ErrorLevel = includeLogo ? 'H' : errorLevel;
  const isCard = frame === 'card';
  const rawSvg = await QRCode.toString(url, {
    type: 'svg',
    width: size,
    margin: isCard ? 2 : 3,
    errorCorrectionLevel: effectiveLevel,
    color: {
      dark: fg,
      light: bg
    }
  });

  const pad = isCard ? Math.round(size * 0.085) : 0;
  const qrSize = isCard ? size - pad * 2 : size;
  const footerH = isCard ? Math.round(size * 0.165) : 0;
  const totalH = isCard ? Math.round(size + footerH - pad * 0.35) : size;
  const rx = isCard ? Math.round(size * 0.055) : 0;
  const borderColor = isLightColor(bg) ? 'rgba(17,17,20,0.08)' : 'rgba(255,255,255,0.1)';
  const textPrimary = isLightColor(bg) ? '#111114' : '#ffffff';
  const textMuted = isLightColor(bg) ? '#5e5e69' : '#a1a1b0';

  const innerContent = rawSvg
    .replace(/^[\s\S]*?<svg[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '');

  const viewBoxMatch = rawSvg.match(/viewBox="([^"]+)"/i);
  const innerViewBox = viewBoxMatch ? viewBoxMatch[1] : `0 0 ${qrSize} ${qrSize}`;

  const badgeSize = Math.round(qrSize * 0.21);
  const badgeX = pad + (qrSize - badgeSize) / 2;
  const badgeY = pad + (qrSize - badgeSize) / 2;
  const innerPad = Math.round(badgeSize * 0.14);
  const iconSize = badgeSize - innerPad * 2;
  const logoOverlay = includeLogo
    ? `<rect x="${badgeX}" y="${badgeY}" width="${badgeSize}" height="${badgeSize}" rx="${Math.round(
        badgeSize * 0.24
      )}" fill="${bg}"/>
       <svg x="${badgeX + innerPad}" y="${badgeY + innerPad}" width="${iconSize}" height="${iconSize}" viewBox="0 0 64 64">${buildBioHubMarkSvg(
         bg
       )
         .replace(/^<svg[^>]*>/, '')
         .replace(/<\/svg>$/, '')}</svg>`
    : '';

  const captionOverlay = isCard
    ? `<text x="${size / 2}" y="${
        pad + qrSize + Math.round(size * 0.068)
      }" text-anchor="middle" font-family="Bricolage Grotesque, system-ui, sans-serif" font-weight="700" font-size="${Math.round(
        size * 0.044
      )}" fill="${textPrimary}">${escapeXml(displayName.trim() || 'BioHub')}</text>
       <text x="${size / 2}" y="${
         pad + qrSize + Math.round(size * 0.112)
       }" text-anchor="middle" font-family="Instrument Sans, system-ui, sans-serif" font-weight="500" font-size="${Math.round(
         size * 0.026
       )}" fill="${textMuted}">${escapeXml(formatDisplayUrl(url))}</text>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${totalH}" viewBox="0 0 ${size} ${totalH}">
  <rect x="0" y="0" width="${size}" height="${totalH}" rx="${rx}" fill="${bg}"${
    isCard ? ` stroke="${borderColor}" stroke-width="${Math.max(2, Math.round(size * 0.0025))}"` : ''
  }/>
  <svg x="${pad}" y="${pad}" width="${qrSize}" height="${qrSize}" viewBox="${innerViewBox}">
    ${innerContent}
  </svg>
  ${logoOverlay}
  ${captionOverlay}
</svg>`;
}

interface AdminQRCodeSectionProps {
  displayName: string;
  brandName: string;
  whatsappUrl?: string;
}

export default function AdminQRCodeSection({
  displayName,
  brandName,
  whatsappUrl
}: AdminQRCodeSectionProps) {
  const defaultBioUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://biohub.app';
    return `${window.location.origin}${window.location.pathname}`;
  }, []);

  const hasWhatsApp = Boolean(whatsappUrl && isValidUrl(whatsappUrl));

  const [target, setTarget] = useState<TargetKey>('biohub');
  const [customUrl, setCustomUrl] = useState(defaultBioUrl);
  const [preset, setPreset] = useState<PresetKey>('classic');
  const [fgColor, setFgColor] = useState('#09090d');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [frame, setFrame] = useState<FrameMode>('card');
  const [exportSize, setExportSize] = useState<ExportSize>(1024);
  const [errorLevel, setErrorLevel] = useState<ErrorLevel>('H');
  const [includeLogo, setIncludeLogo] = useState(true);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<'png' | 'svg' | 'copy-img' | 'share' | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const activeUrl =
    target === 'biohub'
      ? defaultBioUrl
      : target === 'whatsapp' && hasWhatsApp
      ? whatsappUrl!.trim()
      : customUrl.trim();

  const urlValid = isValidUrl(activeUrl);
  const ratio = contrastRatio(fgColor, bgColor);
  const lowContrast = ratio < 3.5;
  const effectiveLevel: ErrorLevel = includeLogo ? 'H' : errorLevel;

  const captionLabel =
    target === 'whatsapp' ? `WhatsApp · ${displayName || brandName}` : displayName || brandName;

  const showNotice = useCallback((msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback(curr => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  useEffect(() => {
    if (!urlValid || !previewCanvasRef.current) return;
    let cancelled = false;
    setRenderError(null);
    void renderQrToCanvas(previewCanvasRef.current, {
      url: activeUrl,
      size: 640,
      fg: normalizeHex(fgColor, '#09090d'),
      bg: normalizeHex(bgColor, '#ffffff'),
      errorLevel: effectiveLevel,
      includeLogo,
      frame,
      displayName: captionLabel
    }).catch(() => {
      if (!cancelled) setRenderError('Could not generate QR preview for this URL.');
    });
    return () => {
      cancelled = true;
    };
  }, [activeUrl, urlValid, fgColor, bgColor, effectiveLevel, includeLogo, frame, captionLabel]);

  const applyPreset = (p: StylePreset) => {
    setPreset(p.key);
    setFgColor(p.fg);
    setBgColor(p.bg);
  };

  const handleSelectTarget = (next: TargetKey) => {
    setTarget(next);
    if (next === 'custom' && !isValidUrl(customUrl)) {
      setCustomUrl(defaultBioUrl);
    }
  };

  const buildExportCanvas = async (): Promise<HTMLCanvasElement> => {
    const offscreen = document.createElement('canvas');
    await renderQrToCanvas(offscreen, {
      url: activeUrl,
      size: exportSize,
      fg: normalizeHex(fgColor, '#09090d'),
      bg: normalizeHex(bgColor, '#ffffff'),
      errorLevel: effectiveLevel,
      includeLogo,
      frame,
      displayName: captionLabel
    });
    return offscreen;
  };

  const fileStem = `${safeSlug(target === 'whatsapp' ? `${captionLabel}-whatsapp` : captionLabel)}-qr`;

  const handleDownloadPng = async () => {
    if (!urlValid) return;
    setBusyAction('png');
    try {
      const canvas = await buildExportCanvas();
      const blob = await canvasToBlob(canvas);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileStem}-${exportSize}px.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotice(`Downloaded ${exportSize}px PNG.`);
    } catch {
      setRenderError('PNG export failed. Try downloading SVG instead.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadSvg = async () => {
    if (!urlValid) return;
    setBusyAction('svg');
    try {
      const svg = await buildQrSvg({
        url: activeUrl,
        size: exportSize,
        fg: normalizeHex(fgColor, '#09090d'),
        bg: normalizeHex(bgColor, '#ffffff'),
        errorLevel: effectiveLevel,
        includeLogo,
        frame,
        displayName: captionLabel
      });
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileStem}.svg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotice('Downloaded vector SVG.');
    } catch {
      setRenderError('SVG export failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyImage = async () => {
    if (!urlValid) return;
    setBusyAction('copy-img');
    try {
      if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
        await navigator.clipboard.writeText(activeUrl);
        showNotice('Image copy unavailable here — link copied instead.');
        return;
      }
      const canvas = await buildExportCanvas();
      const blob = await canvasToBlob(canvas);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showNotice('QR image copied to clipboard.');
    } catch {
      try {
        await navigator.clipboard.writeText(activeUrl);
        showNotice('Link copied to clipboard.');
      } catch {
        setRenderError('Clipboard access was blocked by your browser.');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyLink = async () => {
    if (!urlValid) return;
    try {
      await navigator.clipboard.writeText(activeUrl);
      setCopiedLink(true);
      showNotice('BioHub link copied.');
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setRenderError('Could not copy link. Select the URL field and copy manually.');
    }
  };

  const handleShare = async () => {
    if (!urlValid) return;
    setBusyAction('share');
    try {
      if (typeof navigator.share === 'function') {
        const canvas = await buildExportCanvas();
        const blob = await canvasToBlob(canvas);
        const file = new File([blob], `${fileStem}.png`, { type: 'image/png' });
        const shareData: ShareData = {
          title: captionLabel,
          text: `Scan or open ${captionLabel}`,
          url: activeUrl
        };
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({ ...shareData, files: [file] });
        } else {
          await navigator.share(shareData);
        }
        return;
      }
      await handleCopyLink();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      await handleCopyLink();
    } finally {
      setBusyAction(null);
    }
  };

  const inputCls =
    'w-full px-3.5 py-2.5 rounded-lg bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#666673]';

  const labelCls = 'block text-xs font-medium text-[#b4b4c0] mb-1.5';

  return (
    <div className="space-y-6">
      {/* Section Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-white/[0.07] pb-4">
        <div className="space-y-1">
          <h2 className="font-['Space_Grotesk'] text-xl sm:text-2xl font-bold text-white tracking-tight">
            Share &amp; download QR code
          </h2>
          <p className="text-xs sm:text-sm text-[#9a9aa6]">
            Generate print-ready PNG and SVG codes for your BioHub page and share them in one click.
          </p>
        </div>
        {feedback && (
          <div
            role="status"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 shrink-0"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      {renderError && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-[#210d0f] px-4 py-3 flex items-center gap-2 text-xs sm:text-sm text-red-200"
        >
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{renderError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ==================== LEFT: LIVE PREVIEW & INSTANT SHARE ==================== */}
        <div className="lg:col-span-5 rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-5 sm:p-6 space-y-5">
          {/* Preview Stage */}
          <div className="rounded-xl bg-[#07070b] border border-white/[0.06] p-6 sm:p-7 flex items-center justify-center min-h-[300px]">
            {urlValid ? (
              <canvas
                ref={previewCanvasRef}
                aria-label={`QR code for ${activeUrl}`}
                className="w-full max-w-[270px] h-auto rounded-lg shadow-[0_18px_46px_rgba(0,0,0,0.48)]"
              />
            ) : (
              <div className="text-center space-y-1.5 max-w-[220px]">
                <p className="text-sm font-semibold text-white">Enter a valid URL</p>
                <p className="text-xs text-[#8a8a96] leading-relaxed">
                  Paste a full link starting with https:// to preview and download your QR code.
                </p>
              </div>
            )}
          </div>

          {/* Quiet Metadata Line (Zero-Pill Discipline) */}
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-[#8e8e9c] tabular-nums">
            <span>{exportSize} × {exportSize} px</span>
            <span aria-hidden="true">·</span>
            <span>Level {effectiveLevel} correction</span>
            <span aria-hidden="true">·</span>
            <span>{frame === 'card' ? 'Branded card' : 'Plain matrix'}</span>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={!urlValid || busyAction !== null}
              onClick={() => void handleDownloadPng()}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-40"
            >
              <Download className="w-4 h-4" />
              <span>{busyAction === 'png' ? 'Exporting PNG…' : 'Download PNG'}</span>
            </button>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={!urlValid || busyAction !== null}
                onClick={() => void handleDownloadSvg()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>SVG</span>
              </button>

              <button
                type="button"
                disabled={!urlValid || busyAction !== null}
                onClick={() => void handleCopyImage()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40"
              >
                <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Copy</span>
              </button>

              <button
                type="button"
                disabled={!urlValid || busyAction !== null}
                onClick={() => void handleShare()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>Share</span>
              </button>
            </div>
          </div>
        </div>

        {/* ==================== RIGHT: LINK & STYLE CONTROLS ==================== */}
        <div className="lg:col-span-7 space-y-5">
          {/* Destination Card */}
          <div className="rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-['Space_Grotesk'] text-base font-semibold text-white">
                Destination link
              </h3>
              <div
                role="tablist"
                aria-label="QR code destination"
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#060608] border border-white/[0.08]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={target === 'biohub'}
                  onClick={() => handleSelectTarget('biohub')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    target === 'biohub'
                      ? 'bg-white/[0.12] text-white'
                      : 'text-[#8e8e9c] hover:text-white'
                  }`}
                >
                  BioHub link
                </button>
                {hasWhatsApp && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={target === 'whatsapp'}
                    onClick={() => handleSelectTarget('whatsapp')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      target === 'whatsapp'
                        ? 'bg-white/[0.12] text-white'
                        : 'text-[#8e8e9c] hover:text-white'
                    }`}
                  >
                    WhatsApp
                  </button>
                )}
                <button
                  type="button"
                  role="tab"
                  aria-selected={target === 'custom'}
                  onClick={() => handleSelectTarget('custom')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    target === 'custom'
                      ? 'bg-white/[0.12] text-white'
                      : 'text-[#8e8e9c] hover:text-white'
                  }`}
                >
                  Custom URL
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="qr-destination-url" className={labelCls}>
                Encoded URL
              </label>
              <div className="flex gap-2">
                <input
                  id="qr-destination-url"
                  type="url"
                  value={activeUrl}
                  readOnly={target !== 'custom'}
                  onChange={e => setCustomUrl(e.target.value)}
                  placeholder="https://yourdomain.com"
                  className={`${inputCls} flex-1 min-w-0 tabular-nums ${
                    target !== 'custom' ? 'text-[#d4d4df]' : ''
                  }`}
                />
                <button
                  type="button"
                  disabled={!urlValid}
                  onClick={() => void handleCopyLink()}
                  aria-label="Copy link"
                  className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy link</span>
                    </>
                  )}
                </button>
              </div>
              {target === 'custom' && !urlValid && customUrl.trim().length > 0 && (
                <p className="text-xs text-red-300">
                  Include https:// or http:// so phones open the link directly.
                </p>
              )}
              {target === 'biohub' && (
                <p className="text-xs text-[#8a8a96]">
                  Points directly to your live BioHub Link in Bio page.
                </p>
              )}
            </div>
          </div>

          {/* Appearance & Export Card */}
          <div className="rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-5 space-y-5">
            <h3 className="font-['Space_Grotesk'] text-base font-semibold text-white">
              Style &amp; export
            </h3>

            {/* Presets */}
            <div className="space-y-2">
              <span className={labelCls}>Color preset</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STYLE_PRESETS.map(p => {
                  const selected =
                    preset === p.key &&
                    normalizeHex(fgColor, '') === p.fg &&
                    normalizeHex(bgColor, '') === p.bg;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => applyPreset(p)}
                      aria-pressed={selected}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-white/[0.1] border-[#ff1717]/70 text-white'
                          : 'bg-[#07070b] border-white/[0.08] text-[#b4b4c0] hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-5 h-5 rounded-md border border-white/20 shrink-0 flex items-center justify-center"
                        style={{ backgroundColor: p.bg }}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-[2px]"
                          style={{ backgroundColor: p.fg }}
                        />
                      </span>
                      <span className="text-xs font-medium whitespace-nowrap truncate">{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Color Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="qr-fg-color" className={labelCls}>
                  Foreground color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="qr-fg-color"
                    type="color"
                    value={normalizeHex(fgColor, '#09090d')}
                    onChange={e => setFgColor(e.target.value)}
                    className="w-10 h-10 rounded-lg bg-[#060608] border border-white/[0.12] p-1 cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={fgColor}
                    onChange={e => setFgColor(e.target.value)}
                    aria-label="Foreground hex color"
                    className={`${inputCls} font-mono uppercase`}
                    maxLength={7}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="qr-bg-color" className={labelCls}>
                  Background color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="qr-bg-color"
                    type="color"
                    value={normalizeHex(bgColor, '#ffffff')}
                    onChange={e => setBgColor(e.target.value)}
                    className="w-10 h-10 rounded-lg bg-[#060608] border border-white/[0.12] p-1 cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={bgColor}
                    onChange={e => setBgColor(e.target.value)}
                    aria-label="Background hex color"
                    className={`${inputCls} font-mono uppercase`}
                    maxLength={7}
                  />
                </div>
              </div>
            </div>

            {lowContrast && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
              >
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Contrast ratio is {ratio.toFixed(1)}:1. Choose darker dots or a lighter background for reliable phone scanning.
                </span>
              </div>
            )}

            {/* Format, Resolution & Correction */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 border-t border-white/[0.06]">
              <div>
                <span className={labelCls}>Layout</span>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#060608] border border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setFrame('card')}
                    aria-pressed={frame === 'card'}
                    className={`py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                      frame === 'card'
                        ? 'bg-white/[0.12] text-white'
                        : 'text-[#8e8e9c] hover:text-white'
                    }`}
                  >
                    Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setFrame('plain')}
                    aria-pressed={frame === 'plain'}
                    className={`py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                      frame === 'plain'
                        ? 'bg-white/[0.12] text-white'
                        : 'text-[#8e8e9c] hover:text-white'
                    }`}
                  >
                    Plain
                  </button>
                </div>
              </div>

              <div>
                <span className={labelCls}>PNG size</span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#060608] border border-white/[0.08]">
                  {EXPORT_SIZES.map(sz => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setExportSize(sz)}
                      aria-pressed={exportSize === sz}
                      className={`py-1.5 rounded-md text-xs font-medium tabular-nums cursor-pointer transition-colors ${
                        exportSize === sz
                          ? 'bg-white/[0.12] text-white'
                          : 'text-[#8e8e9c] hover:text-white'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className={labelCls}>Error correction</span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#060608] border border-white/[0.08]">
                  {ERROR_LEVELS.map(lvl => {
                    const active = effectiveLevel === lvl.key;
                    const locked = includeLogo && lvl.key !== 'H';
                    return (
                      <button
                        key={lvl.key}
                        type="button"
                        disabled={locked}
                        onClick={() => setErrorLevel(lvl.key)}
                        aria-pressed={active}
                        title={lvl.label}
                        className={`py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
                          active
                            ? 'bg-white/[0.12] text-white'
                            : 'text-[#8e8e9c] hover:text-white'
                        }`}
                      >
                        {lvl.key}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Center BioHub Icon Toggle */}
            <label className="flex items-center justify-between gap-4 pt-3 border-t border-white/[0.06] cursor-pointer">
              <div>
                <div className="text-sm font-medium text-white">Include BioHub icon</div>
                <p className="text-xs text-[#8a8a96]">
                  Places the default BioHub mark in the center with level H error correction.
                </p>
              </div>
              <input
                type="checkbox"
                checked={includeLogo}
                onChange={e => setIncludeLogo(e.target.checked)}
                className="w-4 h-4 accent-[#ff1717] cursor-pointer shrink-0"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
