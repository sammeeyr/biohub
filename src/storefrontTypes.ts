/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const MAX_PRODUCT_IMAGES = 6;

export interface StorefrontProduct {
  id: string;
  title: string;
  description: string;
  price: number;
  compareAtPrice: number;
  imageUrl: string;
  imageUrls: string[];
  category: string;
  codAvailable: boolean;
  inStock: boolean;
  featured: boolean;
  active: boolean;
  updatedAt: Date | null;
  updatedBy: string;
}

export function normalizeProductImages(primary: unknown, gallery: unknown): string[] {
  const result: string[] = [];
  const pushUnique = (raw: unknown) => {
    if (typeof raw !== 'string') return;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 2000) return;
    if (!result.includes(trimmed) && result.length < MAX_PRODUCT_IMAGES) {
      result.push(trimmed);
    }
  };
  if (Array.isArray(gallery)) {
    gallery.forEach(pushUnique);
  }
  if (typeof primary === 'string' && primary.trim()) {
    const cover = primary.trim();
    if (!result.includes(cover)) {
      result.unshift(cover);
      if (result.length > MAX_PRODUCT_IMAGES) result.length = MAX_PRODUCT_IMAGES;
    }
  }
  return result;
}

export function normalizeStorefrontProduct(
  docId: string,
  raw: Record<string, unknown> | undefined
): StorefrontProduct {
  const data = raw || {};
  const ts = data.updatedAt as { toDate?: () => Date } | undefined;
  const imageUrls = normalizeProductImages(data.imageUrl, data.imageUrls);
  const imageUrl =
    typeof data.imageUrl === 'string' && data.imageUrl.trim()
      ? data.imageUrl.trim()
      : imageUrls[0] || '';
  return {
    id: typeof data.id === 'string' && data.id.trim() ? data.id.trim() : docId,
    title: typeof data.title === 'string' ? data.title : 'Untitled product',
    description: typeof data.description === 'string' ? data.description : '',
    price: typeof data.price === 'number' && Number.isFinite(data.price) ? Math.max(0, data.price) : 0,
    compareAtPrice:
      typeof data.compareAtPrice === 'number' && Number.isFinite(data.compareAtPrice)
        ? Math.max(0, data.compareAtPrice)
        : 0,
    imageUrl,
    imageUrls,
    category: typeof data.category === 'string' ? data.category : '',
    codAvailable: Boolean(data.codAvailable),
    inStock: data.inStock !== false,
    featured: Boolean(data.featured),
    active: data.active !== false,
    updatedAt: ts && typeof ts.toDate === 'function' ? ts.toDate() : null,
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : ''
  };
}

export function slugifyProductId(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || 'item'}-${suffix}`.slice(0, 64);
}
