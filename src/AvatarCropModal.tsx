/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Check, Minus, Plus, RotateCcw, RotateCw, X } from 'lucide-react';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';
import { uploadImageToR2 } from './r2Upload';

export const MAX_AVATAR_DATA_URL_LENGTH = 90000;
const OUTPUT_SIZE = 512;
const CROP_VIEWPORT = 280;

export function isSafeAvatarUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/')) {
    return (
      trimmed.length <= MAX_AVATAR_DATA_URL_LENGTH &&
      /^data:image\/(png|jpeg|webp|gif);base64,/i.test(trimmed)
    );
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isAuthSafePhotoUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1900) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that image file.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) reject(new Error('Selected image file is empty.'));
      else resolve(result);
    };
    reader.readAsDataURL(file);
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob | null> {
  return new Promise(resolve => {
    canvas.toBlob(blob => resolve(blob), mime, quality);
  });
}

/**
 * Uploads a cropped avatar blob via Cloudflare R2 first (when configured),
 * then Firebase Storage, and finally falls back to the compact cropped data URL
 * so profile saving always succeeds without showing storage errors.
 */
export async function uploadOrCompressAvatar(
  blob: Blob,
  dataUrl: string,
  storagePath: string
): Promise<{ url: string; usedFallback: boolean }> {
  const r2Url = await uploadImageToR2(blob, 'avatar', dataUrl);
  if (r2Url) {
    return { url: r2Url, usedFallback: false };
  }

  try {
    const target = storageRef(storage, storagePath);
    await uploadBytes(target, blob, { contentType: blob.type || 'image/jpeg' });
    const downloadUrl = await getDownloadURL(target);
    return { url: downloadUrl, usedFallback: false };
  } catch {
    if (dataUrl.length > MAX_AVATAR_DATA_URL_LENGTH) {
      throw new Error('Cropped image is still too large. Zoom in slightly or choose a simpler photo.');
    }
    return { url: dataUrl, usedFallback: true };
  }
}

interface AvatarCropModalProps {
  open: boolean;
  source: string | null;
  title?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (result: { blob: Blob; dataUrl: string }) => Promise<void> | void;
}

export default function AvatarCropModal({
  open,
  source,
  title = 'Crop & zoom profile picture',
  busy = false,
  onCancel,
  onConfirm
}: AvatarCropModalProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const [loaded, setLoaded] = useState(false);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoaded(false);
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setErrorMsg(null);
    setProcessing(false);
  }, [open, source]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !processing && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, processing, busy, onCancel]);

  if (!open || !source) return null;

  // Compute base cover dimensions so the rotated image always fills the square crop viewport at zoom=1
  const swapped = rotation % 180 !== 0;
  const effW = swapped ? naturalSize.h : naturalSize.w;
  const effH = swapped ? naturalSize.w : naturalSize.h;
  const baseScale = Math.max(CROP_VIEWPORT / effW, CROP_VIEWPORT / effH);
  const renderedW = effW * baseScale * zoom;
  const renderedH = effH * baseScale * zoom;
  const maxOffsetX = Math.max(0, (renderedW - CROP_VIEWPORT) / 2);
  const maxOffsetY = Math.max(0, (renderedH - CROP_VIEWPORT) / 2);

  const clampOffset = (nx: number, ny: number, nextZoom = zoom, nextRot = rotation) => {
    const isSwapped = nextRot % 180 !== 0;
    const w = isSwapped ? naturalSize.h : naturalSize.w;
    const h = isSwapped ? naturalSize.w : naturalSize.h;
    const sc = Math.max(CROP_VIEWPORT / w, CROP_VIEWPORT / h);
    const limX = Math.max(0, (w * sc * nextZoom - CROP_VIEWPORT) / 2);
    const limY = Math.max(0, (h * sc * nextZoom - CROP_VIEWPORT) / 2);
    return {
      x: Math.min(limX, Math.max(-limX, nx)),
      y: Math.min(limY, Math.max(-limY, ny))
    };
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    imgRef.current = img;
    setNaturalSize({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
    setLoaded(true);
    setErrorMsg(null);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!loaded || processing || busy) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    setOffset(clampOffset(state.origX + dx, state.origY + dy));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      setDragging(false);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!loaded || processing || busy) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    const nextZoom = Math.min(3, Math.max(1, Number((zoom + delta).toFixed(2))));
    setZoom(nextZoom);
    setOffset(prev => clampOffset(prev.x, prev.y, nextZoom, rotation));
  };

  const changeZoom = (nextZoom: number) => {
    const clamped = Math.min(3, Math.max(1, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    setOffset(prev => clampOffset(prev.x, prev.y, clamped, rotation));
  };

  const handleRotate = () => {
    const nextRot = (rotation + 90) % 360;
    setRotation(nextRot);
    setOffset(prev => clampOffset(prev.x, prev.y, zoom, nextRot));
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handleConfirm = async () => {
    const img = imgRef.current;
    if (!img || !loaded) return;
    setProcessing(true);
    setErrorMsg(null);
    try {
      const ratio = OUTPUT_SIZE / CROP_VIEWPORT;
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Image editor unavailable in this browser.');

      ctx.fillStyle = '#0e0e14';
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

      // Draw image centered + offset + rotated + scaled to match crop viewport exactly
      const clampedX = Math.min(maxOffsetX, Math.max(-maxOffsetX, offset.x));
      const clampedY = Math.min(maxOffsetY, Math.max(-maxOffsetY, offset.y));
      const drawScale = baseScale * zoom * ratio;

      ctx.save();
      ctx.translate(OUTPUT_SIZE / 2 + clampedX * ratio, OUTPUT_SIZE / 2 + clampedY * ratio);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(
        img,
        (-naturalSize.w * drawScale) / 2,
        (-naturalSize.h * drawScale) / 2,
        naturalSize.w * drawScale,
        naturalSize.h * drawScale
      );
      ctx.restore();

      // Build compact data URL (guaranteed under Firestore limits) and high-quality blob
      let dataUrl = '';
      const qualities = [0.82, 0.7, 0.58, 0.45];
      for (const q of qualities) {
        const webp = canvas.toDataURL('image/webp', q);
        if (webp.startsWith('data:image/webp') && webp.length <= MAX_AVATAR_DATA_URL_LENGTH - 5000) {
          dataUrl = webp;
          break;
        }
        const jpeg = canvas.toDataURL('image/jpeg', q);
        if (jpeg.length <= MAX_AVATAR_DATA_URL_LENGTH - 5000) {
          dataUrl = jpeg;
          break;
        }
      }
      if (!dataUrl) {
        const fallbackSizes = [256, 160];
        for (const sz of fallbackSizes) {
          const small = document.createElement('canvas');
          small.width = sz;
          small.height = sz;
          const sctx = small.getContext('2d');
          if (!sctx) continue;
          sctx.drawImage(canvas, 0, 0, sz, sz);
          const candidateWebp = small.toDataURL('image/webp', 0.72);
          if (
            candidateWebp.startsWith('data:image/webp') &&
            candidateWebp.length <= MAX_AVATAR_DATA_URL_LENGTH - 5000
          ) {
            dataUrl = candidateWebp;
            break;
          }
          const candidateJpeg = small.toDataURL('image/jpeg', 0.65);
          if (candidateJpeg.length <= MAX_AVATAR_DATA_URL_LENGTH - 5000 || sz === 160) {
            dataUrl = candidateJpeg;
            break;
          }
        }
      }

      const blob =
        (await canvasToBlob(canvas, 'image/jpeg', 0.86)) ||
        (await (await fetch(dataUrl)).blob());

      await onConfirm({ blob, dataUrl });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('tainted') || msg.toLowerCase().includes('security')) {
        setErrorMsg('This external image URL blocks cropping. Upload the image file directly from your device instead.');
      } else {
        setErrorMsg(msg || 'Could not process this image. Try another file.');
      }
    } finally {
      setProcessing(false);
    }
  };

  const disabled = processing || busy;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-sm rounded-3xl bg-[#0e0e14] border border-white/[0.12] p-5 sm:p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
              {title}
            </h3>
            <p className="text-[11px] text-[#9a9aa6]">
              Drag to reposition, scroll or slide to zoom.
            </p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={onCancel}
            className="p-1.5 rounded-lg text-[#9a9aa6] hover:text-white hover:bg-white/[0.08] cursor-pointer disabled:opacity-40"
            aria-label="Close crop dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Crop Stage */}
        <div className="flex justify-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            style={{ width: CROP_VIEWPORT, height: CROP_VIEWPORT }}
            className={`relative overflow-hidden rounded-2xl bg-[#07070b] border border-white/[0.12] select-none touch-none ${
              dragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {source?.trim() ? (
              <img
                src={source.trim()}
                alt="Crop preview"
                crossOrigin={/^https?:\/\//i.test(source.trim()) ? 'anonymous' : undefined}
                draggable={false}
                onLoad={handleImageLoad}
                onError={() =>
                  setErrorMsg(
                    'Could not load image for cropping. If using a URL, upload the file directly from your device.'
                  )
                }
                style={{
                  position: 'absolute',
                left: '50%',
                top: '50%',
                width: naturalSize.w * baseScale * zoom,
                height: naturalSize.h * baseScale * zoom,
                maxWidth: 'none',
                transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) rotate(${rotation}deg)`,
                transformOrigin: 'center center'
                }}
              />
            ) : null}

            {/* Circular cutout mask */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.2)',
                background:
                  'radial-gradient(circle at center, transparent 49%, rgba(5,5,8,0.68) 50%)'
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/75 m-0"
            />
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={!loaded || disabled}
              onClick={() => changeZoom(zoom - 0.15)}
              className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-white cursor-pointer disabled:opacity-40"
              aria-label="Zoom out"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min={1}
              max={3}
              step={0.01}
              value={zoom}
              disabled={!loaded || disabled}
              onChange={e => changeZoom(parseFloat(e.target.value))}
              className="flex-1 accent-[#ff1717] cursor-pointer"
              aria-label="Zoom level"
            />
            <button
              type="button"
              disabled={!loaded || disabled}
              onClick={() => changeZoom(zoom + 0.15)}
              className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-white cursor-pointer disabled:opacity-40"
              aria-label="Zoom in"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <span className="w-10 text-right text-[11px] font-semibold text-[#b4b4c0] tabular-nums">
              {zoom.toFixed(1)}x
            </span>
          </div>

          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={!loaded || disabled}
              onClick={handleRotate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-xs font-medium text-white cursor-pointer disabled:opacity-40"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Rotate 90°</span>
            </button>
            <button
              type="button"
              disabled={!loaded || disabled}
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-xs font-medium text-[#b4b4c0] hover:text-white cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs text-red-300 bg-red-500/10 border border-red-500/35 rounded-xl px-3 py-2">
            {errorMsg}
          </p>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={disabled}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-white/[0.12] text-xs font-semibold text-[#b4b4c0] hover:text-white cursor-pointer disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!loaded || disabled}
            onClick={() => void handleConfirm()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-xs font-bold text-white cursor-pointer disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{disabled ? 'Saving…' : 'Apply crop'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
