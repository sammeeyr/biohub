/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { auth } from './firebase';

export type R2UploadKind = 'avatar' | 'banner' | 'logo' | 'product';

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image data.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) reject(new Error('Image data is empty.'));
      else resolve(result);
    };
    reader.readAsDataURL(blob);
  });
}

/**
 * Attempts to upload a raster image to Cloudflare R2 through the authenticated
 * server route `/api/uploads/r2`. Returns the public HTTPS URL on success, or
 * `null` when R2 is not configured yet or the user is not signed in so callers
 * can fall back gracefully to Firebase Storage or compact storage.
 */
export async function uploadImageToR2(
  blobOrFile: Blob,
  kind: R2UploadKind,
  preencodedDataUrl?: string
): Promise<string | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;

  let idToken = '';
  try {
    idToken = await currentUser.getIdToken();
  } catch {
    return null;
  }

  let dataUrl = preencodedDataUrl || '';
  if (!dataUrl || !/^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(dataUrl)) {
    try {
      dataUrl = await blobToDataUrl(blobOrFile);
    } catch {
      return null;
    }
  }

  try {
    const res = await fetch('/api/uploads/r2', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`
      },
      body: JSON.stringify({ kind, dataUrl })
    });

    if (res.status === 503) {
      // R2 env vars not configured yet — let caller fall back silently
      return null;
    }
    if (!res.ok) {
      return null;
    }

    const payload = (await res.json()) as { url?: unknown };
    return typeof payload.url === 'string' && /^https?:\/\//i.test(payload.url)
      ? payload.url
      : null;
  } catch {
    return null;
  }
}
