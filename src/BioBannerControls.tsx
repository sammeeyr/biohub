/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Crop,
  Crown,
  Image as ImageIcon,
  Lock,
  Move,
  RotateCcw,
  Trash2,
  Upload
} from 'lucide-react';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';
import { uploadImageToR2 } from './r2Upload';
import {
  BioBannerConfig,
  BioBannerHeight,
  DEFAULT_BIO_BANNER,
  isSafeBannerUrl,
  normalizeBioBanner
} from './siteConfig';

interface BioBannerControlsProps {
  banner?: BioBannerConfig;
  isPaidUser: boolean;
  isAdmin?: boolean;
  storagePrefix?: string;
  onChange: (next: BioBannerConfig) => void;
  onRequestUpgrade?: () => void;
}

const HEIGHT_OPTIONS: { id: BioBannerHeight; label: string; previewClass: string }[] = [
  { id: 'compact', label: 'Compact', previewClass: 'h-24' },
  { id: 'medium', label: 'Medium', previewClass: 'h-32' },
  { id: 'tall', label: 'Tall', previewClass: 'h-44' }
];

function compressBannerImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty image file.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode image file.'));
      img.onload = () => {
        const natW = img.naturalWidth || 960;
        const natH = img.naturalHeight || 480;
        const maxWidth = 960;
        const scale = Math.min(1, maxWidth / natW);
        const w = Math.max(1, Math.round(natW * scale));
        const h = Math.max(1, Math.round(natH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image processing unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);

        // Try progressive quality steps so fallback stays comfortably under Firestore limits
        const qualities = [0.82, 0.68, 0.54, 0.4];
        for (const q of qualities) {
          const webp = canvas.toDataURL('image/webp', q);
          if (webp.startsWith('data:image/webp') && webp.length <= 125000) {
            resolve(webp);
            return;
          }
          const jpeg = canvas.toDataURL('image/jpeg', q);
          if (jpeg.length <= 125000) {
            resolve(jpeg);
            return;
          }
        }
        // Final smaller resize pass for very detailed images
        const smallW = Math.max(1, Math.round(w * 0.65));
        const smallH = Math.max(1, Math.round(h * 0.65));
        canvas.width = smallW;
        canvas.height = smallH;
        ctx.drawImage(img, 0, 0, smallW, smallH);
        resolve(canvas.toDataURL('image/jpeg', 0.55));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export default function BioBannerControls({
  banner,
  isPaidUser,
  isAdmin = false,
  storagePrefix = 'site-media',
  onChange,
  onRequestUpgrade
}: BioBannerControlsProps) {
  const value = normalizeBioBanner(banner);
  const fileRef = useRef<HTMLInputElement>(null);
  const cropBoxRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    origCropX: number;
    origCropY: number;
  } | null>(null);

  const [urlInput, setUrlInput] = useState(
    value.imageUrl && !value.imageUrl.startsWith('data:') ? value.imageUrl : ''
  );
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [draggingCrop, setDraggingCrop] = useState(false);
  const [previewFreeLock, setPreviewFreeLock] = useState(false);

  const unlocked = isPaidUser && !previewFreeLock;

  useEffect(() => {
    setImgFailed(false);
    if (value.imageUrl && !value.imageUrl.startsWith('data:')) {
      setUrlInput(value.imageUrl);
    } else if (!value.imageUrl) {
      setUrlInput('');
    }
  }, [value.imageUrl]);

  const update = (patch: Partial<BioBannerConfig>) => {
    onChange(normalizeBioBanner({ ...value, ...patch }));
  };

  const processFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Upload a PNG, JPG, WebP, or GIF banner image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Banner image must be under 5 MB.');
      return;
    }
    setUploading(true);
    setErrorMsg(null);
    try {
      let persistedUrl = (await uploadImageToR2(file, 'banner')) || '';
      if (!persistedUrl) {
        try {
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64);
          const path = `${storagePrefix}/banner_${Date.now()}_${safeName}`;
          const target = storageRef(storage, path);
          await uploadBytes(target, file, { contentType: file.type });
          persistedUrl = await getDownloadURL(target);
        } catch {
          const compact = await compressBannerImage(file);
          if (compact.length > 135000) {
            setErrorMsg('Image is too large to store directly. Use a smaller photo or paste an HTTPS image URL.');
            setUploading(false);
            return;
          }
          persistedUrl = compact;
        }
      }
      setImgFailed(false);
      update({ imageUrl: persistedUrl });
    } catch {
      setErrorMsg('Could not process that image. Try another file or paste an HTTPS URL.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void processFile(file);
  };

  const handleApplyUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setErrorMsg('Paste a direct HTTPS image URL or upload an image file.');
      return;
    }
    if (!isSafeBannerUrl(trimmed)) {
      setErrorMsg('Banner URL must start with https://, http://, or /.');
      return;
    }
    setErrorMsg(null);
    setImgFailed(false);
    update({ imageUrl: trimmed });
  };

  const handleCropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!value.imageUrl || imgFailed) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origCropX: value.cropX,
      origCropY: value.cropY
    };
    setDraggingCrop(true);
  };

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    const box = cropBoxRef.current;
    if (!state || !box) return;
    const rect = box.getBoundingClientRect();
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    // Moving mouse right pulls focal point left (natural image panning)
    const nextX = Math.max(0, Math.min(100, Math.round(state.origCropX - (dx / Math.max(120, rect.width)) * 100)));
    const nextY = Math.max(0, Math.min(100, Math.round(state.origCropY - (dy / Math.max(90, rect.height)) * 100)));
    update({ cropX: nextX, cropY: nextY });
  };

  const handleCropPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore capture release errors
      }
      dragStateRef.current = null;
      setDraggingCrop(false);
    }
  };

  const activeHeight = HEIGHT_OPTIONS.find(h => h.id === value.height) ?? HEIGHT_OPTIONS[1];

  return (
    <div className="rounded-2xl bg-[#0e0e14] border border-white/[0.08] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
              Top banner image
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#ffcc00]">
              <Crown className="w-3.5 h-3.5" />
              <span>Paid plans</span>
            </span>
          </div>
          <p className="text-xs text-[#9a9aa6]">
            Add a custom cover banner across the top of your LynK card with opacity, focal crop, zoom, and height controls.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setPreviewFreeLock(prev => !prev)}
            className="px-3 py-1.5 rounded-lg border border-white/[0.12] bg-white/[0.03] hover:bg-white/[0.08] text-[11px] font-medium text-[#c4c4d0] cursor-pointer whitespace-nowrap shrink-0"
          >
            {previewFreeLock ? 'Back to Paid view' : 'Preview Free lock'}
          </button>
        )}
      </div>

      {!unlocked ? (
        <div className="rounded-xl bg-[#131117] border border-[#ffcc00]/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-md">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffcc00]">
              <Lock className="w-3.5 h-3.5" />
              <span>Upgrade required</span>
            </div>
            <p className="text-sm font-semibold text-white">
              Unlock custom banners, opacity blending &amp; image crop
            </p>
            <p className="text-xs text-[#a8a8b5] leading-relaxed">
              Free LynK pages use the default template header. Paid accounts can upload any top banner image, adjust opacity, drag to crop, zoom, and choose banner height.
            </p>
          </div>
          {onRequestUpgrade && (
            <button
              type="button"
              onClick={onRequestUpgrade}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#ffcc00] hover:bg-[#ffd633] text-[#111114] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Upgrade to Pro</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Interactive Crop & Opacity Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-[#b4b4c0]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Crop className="w-3.5 h-3.5 text-[#ffcc00]" />
                <span>{value.imageUrl ? 'Drag preview to reposition crop' : 'Banner preview'}</span>
              </span>
              {value.imageUrl && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => update({ cropX: 50, cropY: 50, zoom: 1, opacity: 85 })}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#b4b4c0] hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset crop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUrlInput('');
                      setErrorMsg(null);
                      update({ ...DEFAULT_BIO_BANNER, height: value.height });
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                </div>
              )}
            </div>

            <div
              ref={cropBoxRef}
              onPointerDown={handleCropPointerDown}
              onPointerMove={handleCropPointerMove}
              onPointerUp={handleCropPointerUp}
              onPointerCancel={handleCropPointerUp}
              className={`relative w-full ${activeHeight.previewClass} rounded-xl overflow-hidden bg-[#07070b] border border-white/[0.12] select-none transition-[border-color] ${
                value.imageUrl && !imgFailed ? 'cursor-grab active:cursor-grabbing touch-none' : ''
              } ${draggingCrop ? 'border-[#ffcc00]' : ''}`}
            >
              {value.imageUrl && !imgFailed ? (
                <>
                  <img
                    src={value.imageUrl}
                    alt="Bio banner preview"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover pointer-events-none"
                    style={{
                      opacity: value.opacity / 100,
                      objectPosition: `${value.cropX}% ${value.cropY}%`,
                      transform: `scale(${value.zoom})`,
                      transformOrigin: `${value.cropX}% ${value.cropY}%`
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07070b]/85 via-transparent to-black/30"
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity ${
                      draggingCrop ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    <span className="w-7 h-7 rounded-full border border-white/80 bg-black/45 flex items-center justify-center">
                      <Move className="w-3.5 h-3.5 text-white" />
                    </span>
                  </div>
                  <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex items-center justify-between text-[11px] font-mono tabular-nums text-white/85">
                    <span>{value.opacity}% opacity</span>
                    <span>
                      X {value.cropX}% · Y {value.cropY}% · {value.zoom.toFixed(2)}x
                    </span>
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-xs text-[#7c7c8c] px-4 text-center">
                  <ImageIcon className="w-5 h-5 text-[#666675]" />
                  <span>
                    {imgFailed
                      ? 'Could not load that image URL. Try another HTTPS link or upload a file.'
                      : 'No banner image set yet. Upload a photo or paste a direct URL below.'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Upload & URL Input */}
          <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-2.5 items-center">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-xs font-semibold text-white cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading…' : value.imageUrl ? 'Replace image' : 'Upload banner'}</span>
            </button>

            <div className="flex gap-2 min-w-0">
              <input
                type="text"
                value={urlInput}
                onChange={e => setUrlInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleApplyUrl();
                  }
                }}
                placeholder="https://example.com/banner.jpg"
                className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-[#07070b] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-xs text-white placeholder:text-[#5f5f6d]"
              />
              <button
                type="button"
                onClick={handleApplyUrl}
                className="px-3.5 py-2.5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Apply URL
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          {/* Height, Opacity & Crop Sliders */}
          <div className="pt-3 border-t border-white/[0.07] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#b4b4c0]">Banner height</span>
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#07070b] border border-white/[0.08]">
                {HEIGHT_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update({ height: opt.id })}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      value.height === opt.id
                        ? 'bg-white text-[#0a0a0f]'
                        : 'text-[#9a9aa6] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3.5">
              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#b4b4c0] font-medium">Banner opacity</span>
                  <span className="font-mono tabular-nums text-white">{value.opacity}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={1}
                  value={value.opacity}
                  onChange={e => update({ opacity: Number(e.target.value) })}
                  className="w-full accent-[#ff1717] cursor-pointer"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#b4b4c0] font-medium">Zoom &amp; crop scale</span>
                  <span className="font-mono tabular-nums text-white">{value.zoom.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={2.5}
                  step={0.05}
                  value={value.zoom}
                  onChange={e => update({ zoom: Number(e.target.value) })}
                  className="w-full accent-[#ff1717] cursor-pointer"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#b4b4c0] font-medium">Horizontal crop (X)</span>
                  <span className="font-mono tabular-nums text-white">{value.cropX}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={value.cropX}
                  onChange={e => update({ cropX: Number(e.target.value) })}
                  className="w-full accent-[#ff1717] cursor-pointer"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#b4b4c0] font-medium">Vertical crop (Y)</span>
                  <span className="font-mono tabular-nums text-white">{value.cropY}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={value.cropY}
                  onChange={e => update({ cropY: Number(e.target.value) })}
                  className="w-full accent-[#ff1717] cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
