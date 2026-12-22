/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface BrandingConfig {
  customLogoUrl: string;
  inheritTheme: boolean;
  primaryColor: string;
  secondaryColor: string;
}

export const DEFAULT_BRAND_THEME = {
  primaryColor: '#ff1717',
  secondaryColor: '#ffcc00'
} as const;

export const DEFAULT_BRANDING: BrandingConfig = {
  customLogoUrl: '',
  inheritTheme: false,
  primaryColor: DEFAULT_BRAND_THEME.primaryColor,
  secondaryColor: DEFAULT_BRAND_THEME.secondaryColor
};

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function isValidHex(value: unknown): value is string {
  return typeof value === 'string' && HEX_PATTERN.test(value.trim());
}

export function normalizeHex(value: unknown, fallback: string): string {
  if (typeof value === 'string' && HEX_PATTERN.test(value.trim())) {
    return value.trim().toLowerCase();
  }
  return fallback;
}

export function isSafeLogoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return true;
  if (
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/webp;base64,') ||
    trimmed.startsWith('data:image/gif;base64,') ||
    trimmed.startsWith('data:image/svg+xml;')
  ) {
    return true;
  }
  return false;
}

export function mergeBranding(raw: Partial<BrandingConfig> | null | undefined): BrandingConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_BRANDING };
  const url = typeof raw.customLogoUrl === 'string' ? raw.customLogoUrl.trim() : '';
  return {
    customLogoUrl: isSafeLogoUrl(url) ? url : '',
    inheritTheme: Boolean(raw.inheritTheme),
    primaryColor: normalizeHex(raw.primaryColor, DEFAULT_BRAND_THEME.primaryColor),
    secondaryColor: normalizeHex(raw.secondaryColor, DEFAULT_BRAND_THEME.secondaryColor)
  };
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = normalizeHex(hex, DEFAULT_BRAND_THEME.primaryColor).slice(1);
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map(n => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }
  return [h, s, l];
}

function hueDistance(h1: number, h2: number): number {
  const d = Math.abs(h1 - h2);
  return Math.min(d, 360 - d);
}

export function darkenHex(hex: string, ratio = 0.14): string {
  const [r, g, b] = hexToRgb(hex);
  const f = 1 - Math.max(0, Math.min(0.8, ratio));
  return rgbToHex(r * f, g * f, b * f);
}

export function lightenHex(hex: string, ratio = 0.28): string {
  const [r, g, b] = hexToRgb(hex);
  const f = Math.max(0, Math.min(0.9, ratio));
  return rgbToHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f);
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastText(hex: string): '#ffffff' | '#111114' {
  return getRelativeLuminance(hex) > 0.56 ? '#111114' : '#ffffff';
}

/**
 * Applies the active brand color tokens directly to document root CSS variables.
 * When inheritTheme is false, restores the default BioHub crimson & gold tokens.
 */
export function applyBrandThemeToDocument(branding: BrandingConfig | null | undefined): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const active = Boolean(branding?.inheritTheme && branding?.customLogoUrl);
  const primary = active
    ? normalizeHex(branding?.primaryColor, DEFAULT_BRAND_THEME.primaryColor)
    : DEFAULT_BRAND_THEME.primaryColor;
  const secondary = active
    ? normalizeHex(branding?.secondaryColor, DEFAULT_BRAND_THEME.secondaryColor)
    : DEFAULT_BRAND_THEME.secondaryColor;

  const secondaryLum = getRelativeLuminance(secondary);
  const secondaryInk = secondaryLum > 0.45 ? darkenHex(secondary, 0.28) : secondary;

  root.style.setProperty('--brand-primary', primary);
  root.style.setProperty('--brand-primary-hover', darkenHex(primary, 0.14));
  root.style.setProperty('--brand-primary-soft', hexToRgba(primary, 0.09));
  root.style.setProperty('--brand-primary-soft-strong', hexToRgba(primary, 0.18));
  root.style.setProperty('--brand-primary-glow', hexToRgba(primary, 0.32));
  root.style.setProperty('--brand-on-primary', getContrastText(primary));
  root.style.setProperty('--brand-secondary', secondary);
  root.style.setProperty('--brand-secondary-ink', secondaryInk);
  root.dataset.brandTheme = active ? 'custom' : 'default';
}

export interface ExtractedLogoPalette {
  primary: string;
  secondary: string;
  swatches: string[];
  extracted: boolean;
}

interface ColorBucket {
  count: number;
  rSum: number;
  gSum: number;
  bSum: number;
  satSum: number;
  lumSum: number;
  hue: number;
}

/**
 * Extracts dominant brand colors from an uploaded or CORS-enabled logo image.
 * Skips transparent, near-white, near-black, and flat gray background pixels.
 */
export async function extractLogoPalette(src: string): Promise<ExtractedLogoPalette> {
  if (typeof document === 'undefined' || !src) {
    return {
      primary: DEFAULT_BRAND_THEME.primaryColor,
      secondary: DEFAULT_BRAND_THEME.secondaryColor,
      swatches: [DEFAULT_BRAND_THEME.primaryColor, DEFAULT_BRAND_THEME.secondaryColor],
      extracted: false
    };
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      if (!src.startsWith('data:')) {
        image.crossOrigin = 'anonymous';
      }
      const timer = window.setTimeout(() => reject(new Error('Image load timeout')), 6000);
      image.onload = () => {
        window.clearTimeout(timer);
        resolve(image);
      };
      image.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error('Could not decode image'));
      };
      image.src = src;
    });

    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No 2d context');

    // Fit image inside 64x64 while preserving aspect ratio
    const natW = img.naturalWidth || size;
    const natH = img.naturalHeight || size;
    const scale = Math.min(size / natW, size / natH);
    const drawW = Math.max(1, Math.round(natW * scale));
    const drawH = Math.max(1, Math.round(natH * scale));
    const dx = Math.round((size - drawW) / 2);
    const dy = Math.round((size - drawH) / 2);
    ctx.drawImage(img, dx, dy, drawW, drawH);

    const data = ctx.getImageData(0, 0, size, size).data;
    const buckets = new Map<string, ColorBucket>();

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 140) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const [h, s, l] = rgbToHsl(r, g, b);

      // Ignore white, near-black, and dull neutral backgrounds
      if (l > 0.92 || l < 0.08 || s < 0.14) continue;

      // Quantize by 20-deg hue bucket + coarse lightness band
      const hBin = Math.floor(h / 20);
      const lBin = Math.floor(l * 4);
      const key = `${hBin}-${lBin}`;
      const existing = buckets.get(key);
      if (existing) {
        existing.count += 1;
        existing.rSum += r;
        existing.gSum += g;
        existing.bSum += b;
        existing.satSum += s;
        existing.lumSum += l;
      } else {
        buckets.set(key, {
          count: 1,
          rSum: r,
          gSum: g,
          bSum: b,
          satSum: s,
          lumSum: l,
          hue: h
        });
      }
    }

    if (buckets.size === 0) {
      // Fallback for monochrome logos: pick dominant non-transparent ink tone
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let count = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 140) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const [, , l] = rgbToHsl(r, g, b);
        if (l > 0.93) continue;
        rSum += r;
        gSum += g;
        bSum += b;
        count += 1;
      }
      if (count > 0) {
        const monoPrimary = rgbToHex(rSum / count, gSum / count, bSum / count);
        const safePrimary = getRelativeLuminance(monoPrimary) > 0.8 ? '#111114' : monoPrimary;
        const monoSecondary = lightenHex(safePrimary, 0.38);
        return {
          primary: safePrimary,
          secondary: monoSecondary,
          swatches: [safePrimary, monoSecondary, '#111114', '#ffcc00'],
          extracted: true
        };
      }
      throw new Error('No opaque pixels');
    }

    // Rank clusters favoring frequency AND vibrant brand saturation
    const ranked = Array.from(buckets.values())
      .map(bucket => {
        const avgR = bucket.rSum / bucket.count;
        const avgG = bucket.gSum / bucket.count;
        const avgB = bucket.bSum / bucket.count;
        const avgSat = bucket.satSum / bucket.count;
        const score = bucket.count * (0.65 + avgSat * 0.9);
        return {
          hex: rgbToHex(avgR, avgG, avgB),
          hue: bucket.hue,
          count: bucket.count,
          score
        };
      })
      .sort((a, b) => b.score - a.score);

    const distinct: typeof ranked = [];
    for (const candidate of ranked) {
      if (distinct.every(item => hueDistance(item.hue, candidate.hue) >= 24)) {
        distinct.push(candidate);
      }
      if (distinct.length >= 5) break;
    }

    const primary = distinct[0]?.hex || ranked[0].hex;
    const primaryHue = distinct[0]?.hue ?? ranked[0].hue;
    const secondaryCandidate = distinct.find(item => hueDistance(item.hue, primaryHue) >= 35);
    const secondary = secondaryCandidate?.hex || lightenHex(primary, 0.32);

    const swatches = Array.from(
      new Set([primary, secondary, ...distinct.map(item => item.hex)])
    ).slice(0, 5);

    return {
      primary,
      secondary,
      swatches,
      extracted: true
    };
  } catch {
    return {
      primary: DEFAULT_BRAND_THEME.primaryColor,
      secondary: DEFAULT_BRAND_THEME.secondaryColor,
      swatches: [
        DEFAULT_BRAND_THEME.primaryColor,
        DEFAULT_BRAND_THEME.secondaryColor,
        '#2563eb',
        '#10b981',
        '#7c3aed'
      ],
      extracted: false
    };
  }
}

/**
 * Reads an image File into a compact data URL suitable both for instant canvas
 * color extraction and as a resilient Firestore fallback when Storage rules block uploads.
 */
export function readAndResizeLogoFile(file: File, maxDim = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty file'));
        return;
      }
      // Keep small SVGs directly so vector crispness is preserved
      if (file.type === 'image/svg+xml' && result.length <= 64000) {
        resolve(result);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const natW = img.naturalWidth || maxDim;
        const natH = img.naturalHeight || maxDim;
        const scale = Math.min(1, maxDim / Math.max(natW, natH));
        const targetW = Math.max(1, Math.round(natW * scale));
        const targetH = Math.max(1, Math.round(natH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        // Prefer WebP for compact size with transparency, fall back to PNG
        let encoded = canvas.toDataURL('image/webp', 0.9);
        if (!encoded.startsWith('data:image/webp') || encoded.length > 100000) {
          encoded = canvas.toDataURL('image/png');
        }
        resolve(encoded);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
