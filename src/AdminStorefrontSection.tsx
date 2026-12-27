/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Globe,
  ImagePlus,
  Package,
  Plus,
  Search,
  Star,
  Store,
  Trash2,
  Truck,
  Upload,
  X
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc
} from 'firebase/firestore';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from './firebase';
import { uploadImageToR2 } from './r2Upload';
import { BUILTIN_ASSETS, SiteConfig } from './siteConfig';
import {
  DEFAULT_PAYMENT_SETTINGS,
  PaymentSettings,
  formatMoney,
  mergePaymentSettings
} from './orderTypes';
import {
  MAX_PRODUCT_IMAGES,
  StorefrontProduct,
  normalizeStorefrontProduct,
  slugifyProductId
} from './storefrontTypes';
import { recordAuditLog } from './superAdminTypes';

interface AdminStorefrontSectionProps {
  websiteConfig: SiteConfig['website'];
  onChangeWebsite: (next: SiteConfig['website']) => void;
  actorUid: string;
  actorEmail: string;
  /** When set, scopes CRUD to `userPages/{ownerUid}/products` instead of global `storefrontProducts`. */
  ownerUid?: string;
}

interface ProductFormState {
  id: string | null;
  title: string;
  category: string;
  price: string;
  compareAtPrice: string;
  description: string;
  imageUrls: string[];
  codAvailable: boolean;
  inStock: boolean;
  featured: boolean;
  active: boolean;
}

const EMPTY_FORM: ProductFormState = {
  id: null,
  title: '',
  category: '',
  price: '',
  compareAtPrice: '',
  description: '',
  imageUrls: [],
  codAvailable: false,
  inStock: true,
  featured: false,
  active: true
};

const cardCls = 'rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-5 sm:p-6 space-y-5';
const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-[#07070b] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#5f5f6d] transition-colors';
const labelCls = 'block text-xs font-medium text-[#b4b4c0] mb-1.5';

export default function AdminStorefrontSection({
  websiteConfig,
  onChangeWebsite,
  actorUid,
  actorEmail,
  ownerUid
}: AdminStorefrontSectionProps) {
  const isCreatorScoped = Boolean(ownerUid);
  const productsPath = ownerUid ? `userPages/${ownerUid}/products` : 'storefrontProducts';
  const productsColRef = useMemo(
    () =>
      ownerUid
        ? collection(db, 'userPages', ownerUid, 'products')
        : collection(db, 'storefrontProducts'),
    [ownerUid]
  );
  const settingsDocRef = useMemo(
    () =>
      ownerUid
        ? doc(db, 'userPages', ownerUid, 'settings', 'payments')
        : doc(db, 'paymentSettings', 'live'),
    [ownerUid]
  );
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState<PaymentSettings['currency']>(
    DEFAULT_PAYMENT_SETTINGS.currency
  );
  const [codGloballyOn, setCodGloballyOn] = useState(DEFAULT_PAYMENT_SETTINGS.methods.cod.enabled);
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [activeThumbIdx, setActiveThumbIdx] = useState(0);
  const [urlDraft, setUrlDraft] = useState('');
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StorefrontProduct | null>(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast(curr => (curr === msg ? null : curr));
    }, 2600);
  };

  useEffect(() => {
    const unsub = onSnapshot(
      productsColRef,
      snap => {
        const list = snap.docs.map(d =>
          normalizeStorefrontProduct(d.id, d.data() as Record<string, unknown>)
        );
        list.sort((a, b) => {
          const aTime = a.updatedAt ? a.updatedAt.getTime() : 0;
          const bTime = b.updatedAt ? b.updatedAt.getTime() : 0;
          return bTime - aTime;
        });
        setProducts(list);
        setLoading(false);
      },
      err => {
        setLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, productsPath);
        } catch {
          // Handled safely
        }
      }
    );

    let active = true;
    getDoc(settingsDocRef)
      .then(snap => {
        if (!active || !snap.exists()) return;
        const merged = mergePaymentSettings(snap.data() as Partial<PaymentSettings>);
        setCurrency(merged.currency);
        setCodGloballyOn(merged.methods.cod.enabled);
      })
      .catch(() => {
        // Keep defaults
      });

    return () => {
      active = false;
      unsub();
    };
  }, [productsColRef, settingsDocRef, productsPath]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      p =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [products, search]);

  const codCount = useMemo(() => products.filter(p => p.codAvailable).length, [products]);
  const mode = websiteConfig.mode === 'storefront' ? 'storefront' : 'website';

  const openCreate = () => {
    setFormError(null);
    setImageError(null);
    setUrlDraft('');
    setActiveThumbIdx(0);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (product: StorefrontProduct) => {
    setFormError(null);
    setImageError(null);
    setUrlDraft('');
    setActiveThumbIdx(0);
    setForm({
      id: product.id,
      title: product.title,
      category: product.category,
      price: String(product.price),
      compareAtPrice: product.compareAtPrice > 0 ? String(product.compareAtPrice) : '',
      description: product.description,
      imageUrls: product.imageUrls.length > 0 ? [...product.imageUrls] : product.imageUrl ? [product.imageUrl] : [],
      codAvailable: product.codAvailable,
      inStock: product.inStock,
      featured: product.featured,
      active: product.active
    });
    setFormOpen(true);
  };

  const appendImageUrl = (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return;
    if (trimmed.length > 2000) {
      setImageError('Image URL is too long (max 2,000 characters).');
      return;
    }
    setImageError(null);
    setForm(prev => {
      if (prev.imageUrls.includes(trimmed)) return prev;
      if (prev.imageUrls.length >= MAX_PRODUCT_IMAGES) {
        setImageError(`You can add up to ${MAX_PRODUCT_IMAGES} images per product.`);
        return prev;
      }
      const next = [...prev.imageUrls, trimmed];
      setActiveThumbIdx(next.length - 1);
      return { ...prev, imageUrls: next };
    });
  };

  const handleAddUrlDraft = () => {
    if (!urlDraft.trim()) return;
    appendImageUrl(urlDraft);
    setUrlDraft('');
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = MAX_PRODUCT_IMAGES - form.imageUrls.length;
    if (remainingSlots <= 0) {
      setImageError(`Maximum of ${MAX_PRODUCT_IMAGES} images reached. Remove one to upload another.`);
      return;
    }

    const validFiles = files.slice(0, remainingSlots).filter(file => {
      if (!file.type.startsWith('image/')) {
        setImageError('Select image files only (PNG, JPG, WebP, or GIF).');
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        setImageError('Each image must be under 5 MB.');
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setUploading(true);
    setImageError(null);
    const uploadedUrls: string[] = [];

    try {
      for (const file of validFiles) {
        const r2Url = await uploadImageToR2(file, 'product');
        if (r2Url) {
          uploadedUrls.push(r2Url);
          continue;
        }
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64);
        const path = `product-media/${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${safeName}`;
        const target = storageRef(storage, path);
        await uploadBytes(target, file, { contentType: file.type });
        const url = await getDownloadURL(target);
        uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        setForm(prev => {
          const next = [...prev.imageUrls, ...uploadedUrls].slice(0, MAX_PRODUCT_IMAGES);
          setActiveThumbIdx(Math.max(0, next.length - 1));
          return { ...prev, imageUrls: next };
        });
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'storage/unauthorized') {
        setImageError(
          'Storage upload denied. Enable Firebase Storage rules for admins, or paste image URLs below.'
        );
      } else {
        setImageError('Could not upload image right now. Check Storage setup or paste an image URL.');
      }
    } finally {
      setUploading(false);
    }
  };

  const setAsCoverImage = (idx: number) => {
    setForm(prev => {
      if (idx <= 0 || idx >= prev.imageUrls.length) return prev;
      const chosen = prev.imageUrls[idx];
      const next = [chosen, ...prev.imageUrls.filter((_, i) => i !== idx)];
      return { ...prev, imageUrls: next };
    });
    setActiveThumbIdx(0);
  };

  const moveImage = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    setForm(prev => {
      if (targetIdx < 0 || targetIdx >= prev.imageUrls.length) return prev;
      const next = [...prev.imageUrls];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      return { ...prev, imageUrls: next };
    });
    setActiveThumbIdx(targetIdx);
  };

  const removeImage = (idx: number) => {
    setForm(prev => {
      const next = prev.imageUrls.filter((_, i) => i !== idx);
      setActiveThumbIdx(curr => Math.max(0, Math.min(curr, next.length - 1)));
      return { ...prev, imageUrls: next };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const title = form.title.trim().slice(0, 100);
    if (!title) {
      setFormError('Enter a product name.');
      return;
    }

    const parsedPrice = Number(form.price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice > 1000000) {
      setFormError('Enter a valid price between 0 and 1,000,000.');
      return;
    }

    const rawCompare = form.compareAtPrice.trim();
    const parsedCompare = rawCompare ? Number(rawCompare) : 0;
    if (!Number.isFinite(parsedCompare) || parsedCompare < 0 || parsedCompare > 1000000) {
      setFormError('Enter a valid compare-at price.');
      return;
    }

    const cleanImages = form.imageUrls
      .map(u => u.trim())
      .filter(u => u.length > 0 && u.length <= 2000)
      .slice(0, MAX_PRODUCT_IMAGES);

    const id = form.id || slugifyProductId(title);
    const payload = {
      id,
      title,
      category: form.category.trim().slice(0, 40),
      price: Math.round(parsedPrice * 100) / 100,
      compareAtPrice: Math.round(parsedCompare * 100) / 100,
      description: form.description.trim().slice(0, 320),
      imageUrl: cleanImages[0] || '',
      imageUrls: cleanImages,
      codAvailable: Boolean(form.codAvailable),
      inStock: Boolean(form.inStock),
      featured: Boolean(form.featured),
      active: Boolean(form.active),
      updatedAt: serverTimestamp(),
      updatedBy: actorUid
    };

    setSaving(true);
    try {
      await setDoc(doc(productsColRef, id), payload);
      if (!isCreatorScoped) {
        await recordAuditLog({
          actorUid,
          actorEmail,
          action: form.id ? 'product.updated' : 'product.created',
          targetType: 'product',
          targetId: id,
          summary: `${form.id ? 'Updated' : 'Added'} storefront product "${title}"${
            payload.codAvailable ? ' (COD enabled)' : ' (Prepaid only)'
          }.`
        });
      }
      setFormOpen(false);
      showToast(form.id ? 'Product updated.' : 'Product added to storefront.');
    } catch (err) {
      setFormError('Could not save this product. Please try again.');
      try {
        handleFirestoreError(err, OperationType.WRITE, `${productsPath}/${id}`);
      } catch {
        // Logged
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleProductField = async (
    product: StorefrontProduct,
    field: 'codAvailable' | 'active' | 'inStock'
  ) => {
    const nextValue = !product[field];
    const cleanImages = (product.imageUrls.length > 0 ? product.imageUrls : product.imageUrl ? [product.imageUrl] : []).slice(
      0,
      MAX_PRODUCT_IMAGES
    );
    try {
      await setDoc(doc(productsColRef, product.id), {
        id: product.id,
        title: product.title,
        description: product.description,
        price: product.price,
        compareAtPrice: product.compareAtPrice,
        imageUrl: cleanImages[0] || '',
        imageUrls: cleanImages,
        category: product.category,
        codAvailable: field === 'codAvailable' ? nextValue : product.codAvailable,
        inStock: field === 'inStock' ? nextValue : product.inStock,
        featured: product.featured,
        active: field === 'active' ? nextValue : product.active,
        updatedAt: serverTimestamp(),
        updatedBy: actorUid
      });
      showToast(
        field === 'codAvailable'
          ? nextValue
            ? 'COD enabled for this product.'
            : 'COD disabled for this product.'
          : field === 'inStock'
          ? nextValue
            ? 'Marked in stock.'
            : 'Marked sold out.'
          : nextValue
          ? 'Product is now visible.'
          : 'Product hidden from storefront.'
      );
    } catch (err) {
      showToast('Could not update product.');
      try {
        handleFirestoreError(err, OperationType.UPDATE, `${productsPath}/${product.id}`);
      } catch {
        // Logged
      }
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDoc(doc(productsColRef, deleteTarget.id));
      if (!isCreatorScoped) {
        await recordAuditLog({
          actorUid,
          actorEmail,
          action: 'product.deleted',
          targetType: 'product',
          targetId: deleteTarget.id,
          summary: `Deleted storefront product "${deleteTarget.title}".`
        });
      }
      showToast('Product removed.');
      setDeleteTarget(null);
    } catch (err) {
      showToast('Could not delete product.');
      try {
        handleFirestoreError(err, OperationType.DELETE, `${productsPath}/${deleteTarget.id}`);
      } catch {
        // Logged
      }
    } finally {
      setDeleting(false);
    }
  };

  const previewUrl = form.imageUrls[activeThumbIdx] || form.imageUrls[0] || '';

  return (
    <div className="space-y-5">
      {/* Tab Display Mode Switcher (global admin only) */}
      {!isCreatorScoped && <div className={cardCls}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
              Tab display mode
            </h2>
            <p className="text-xs text-[#9a9aa6] mt-0.5">
              Choose whether your third navigation tab displays a minimal Storefront or your full Website. Remember to publish site changes when switching.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#07070b] border border-white/[0.09] shrink-0">
            <button
              type="button"
              onClick={() => onChangeWebsite({ ...websiteConfig, mode: 'website' })}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'website'
                  ? 'bg-[#ff1717] text-white'
                  : 'text-[#a1a1ad] hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Website</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeWebsite({ ...websiteConfig, mode: 'storefront' })}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'storefront'
                  ? 'bg-[#ff1717] text-white'
                  : 'text-[#a1a1ad] hover:text-white'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-white/[0.07]">
          <div>
            <label className={labelCls}>Storefront Headline</label>
            <input
              className={inputCls}
              maxLength={100}
              value={websiteConfig.storefrontTitle ?? ''}
              onChange={e =>
                onChangeWebsite({ ...websiteConfig, storefrontTitle: e.target.value })
              }
              placeholder="Shop Curated Essentials"
            />
          </div>
          <div>
            <label className={labelCls}>Storefront Subtitle</label>
            <input
              className={inputCls}
              maxLength={200}
              value={websiteConfig.storefrontSubtitle ?? ''}
              onChange={e =>
                onChangeWebsite({ ...websiteConfig, storefrontSubtitle: e.target.value })
              }
              placeholder="Direct checkout worldwide or pay on delivery where available."
            />
          </div>
        </div>
      </div>}

      {/* Product Catalog Management */}
      <div className={cardCls}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-['Space_Grotesk'] text-base font-bold text-white">
              Storefront Products
            </h2>
            <p className="text-xs text-[#9a9aa6] mt-0.5 tabular-nums">
              {products.length} {products.length === 1 ? 'product' : 'products'} · {codCount} with
              Cash on Delivery enabled
              {!codGloballyOn && codCount > 0 ? ' (global COD is currently off in Orders)' : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add product</span>
          </button>
        </div>

        {products.length > 0 && (
          <div className="relative">
            <Search className="w-4 h-4 text-[#6d6d7a] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search products by name or category…"
              className={`${inputCls} pl-9`}
            />
          </div>
        )}

        {toast && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2 text-xs text-emerald-300">
            {toast}
          </div>
        )}

        {loading ? (
          <div className="py-10 text-center text-xs text-[#8f8f9d]">Loading products…</div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#07070b] py-12 px-4 text-center space-y-3">
            <div className="w-10 h-10 rounded-xl bg-white/[0.05] text-[#9a9aa6] flex items-center justify-center mx-auto">
              <Package className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-white">
              {products.length === 0 ? 'No storefront products yet' : 'No products match your search'}
            </p>
            <p className="text-xs text-[#8f8f9d] max-w-sm mx-auto">
              {products.length === 0
                ? 'Add your first product with photos, thumbnails, and the Cash on Delivery checkbox.'
                : 'Try clearing your search filter.'}
            </p>
            {products.length === 0 && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add your first product</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-white/[0.07] rounded-xl border border-white/[0.08] bg-[#07070b] overflow-hidden">
            {filtered.map(product => {
              const photoCount = product.imageUrls.length;
              return (
                <div
                  key={product.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-3.5 p-3.5 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="relative w-14 h-12 rounded-lg overflow-hidden bg-white/[0.04] border border-white/[0.08] shrink-0 flex items-center justify-center">
                      {product.imageUrl?.trim() ? (
                        <img
                          src={product.imageUrl.trim()}
                          alt={product.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Package className="w-4 h-4 text-[#6d6d7a]" />
                      )}
                      {photoCount > 1 && (
                        <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/75 text-[9px] font-semibold text-white tabular-nums">
                          +{photoCount - 1}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-white truncate">
                          {product.title}
                        </span>
                        {!product.active && (
                          <span className="text-[11px] text-[#8f8f9d]">Hidden</span>
                        )}
                        {!product.inStock && (
                          <span className="text-[11px] text-amber-300">Sold out</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#9a9aa6] mt-0.5 tabular-nums flex-wrap">
                        <span className="text-white font-semibold">
                          {formatMoney(product.price, currency)}
                        </span>
                        {product.compareAtPrice > product.price && (
                          <span className="line-through text-[#6d6d7a]">
                            {formatMoney(product.compareAtPrice, currency)}
                          </span>
                        )}
                        {product.category && <span>· {product.category}</span>}
                        {photoCount > 1 && <span>· {photoCount} photos</span>}
                      </div>
                    </div>
                  </div>

                  {/* Inline COD checkbox & actions */}
                  <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/[0.06]">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none px-2.5 py-1.5 rounded-lg border border-white/[0.09] hover:border-white/20 bg-[#0e0e12]">
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                          product.codAvailable
                            ? 'bg-[#ff1717] border-[#ff1717] text-white'
                            : 'border-white/25 bg-transparent'
                        }`}
                      >
                        {product.codAvailable && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <input
                        type="checkbox"
                        checked={product.codAvailable}
                        onChange={() => void toggleProductField(product, 'codAvailable')}
                        className="sr-only"
                      />
                      <span className="text-xs font-medium text-[#d4d4de]">COD</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => openEdit(product)}
                      title="Edit product"
                      className="p-2 rounded-lg text-[#a1a1ad] hover:text-white hover:bg-white/[0.07] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(product)}
                      title="Delete product"
                      className="p-2 rounded-lg text-[#a1a1ad] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[#0e0e14] border border-white/[0.12] shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#0e0e14]/95 backdrop-blur-md border-b border-white/[0.08]">
              <h3 className="font-['Space_Grotesk'] text-base font-bold text-white">
                {form.id ? 'Edit product' : 'Add product'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close product form"
                className="p-1.5 rounded-lg text-[#9a9aa6] hover:text-white hover:bg-white/[0.07] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={e => void handleSave(e)} className="p-5 space-y-4">
              {/* Product Images & Multi-Thumbnail Manager */}
              <div className="space-y-3 rounded-xl bg-[#07070b] border border-white/[0.09] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-white">
                    Product images ({form.imageUrls.length}/{MAX_PRODUCT_IMAGES})
                  </label>
                  <button
                    type="button"
                    disabled={uploading || form.imageUrls.length >= MAX_PRODUCT_IMAGES}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-[#ff1717] text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading…' : 'Upload images'}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={e => void handleUploadFiles(e)}
                    className="sr-only"
                  />
                </div>

                {/* Primary Preview */}
                <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-[#0e0e14] border border-white/[0.08] flex items-center justify-center">
                  {previewUrl?.trim() ? (
                    <>
                      <img
                        src={previewUrl.trim()}
                        alt="Product preview"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-[10px] font-semibold text-white">
                        {activeThumbIdx === 0 ? 'Cover thumbnail' : `Image ${activeThumbIdx + 1}`}
                      </div>
                      {activeThumbIdx > 0 && (
                        <button
                          type="button"
                          onClick={() => setAsCoverImage(activeThumbIdx)}
                          className="absolute top-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/75 hover:bg-[#ff1717] text-[10px] font-semibold text-white transition-colors cursor-pointer"
                        >
                          <Star className="w-3 h-3" />
                          <span>Set as cover</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex flex-col items-center gap-1.5 text-[#8a8a96] hover:text-white transition-colors cursor-pointer px-4 py-6"
                    >
                      <ImagePlus className="w-7 h-7 stroke-[1.5]" />
                      <span className="text-xs font-medium">Upload product photos or paste URLs below</span>
                      <span className="text-[11px] text-[#666673]">First image becomes the cover thumbnail</span>
                    </button>
                  )}
                </div>

                {/* Thumbnail Strip (Multiple Images) */}
                {form.imageUrls.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {form.imageUrls.map((url, idx) => {
                        const selected = idx === activeThumbIdx;
                        const isCover = idx === 0;
                        return (
                          <div
                            key={`${url}-${idx}`}
                            className={`relative shrink-0 w-20 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                              selected
                                ? 'border-[#ff1717]'
                                : 'border-white/[0.12] hover:border-white/30'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setActiveThumbIdx(idx)}
                              aria-label={`Select image ${idx + 1}`}
                              className="w-full h-full block cursor-pointer"
                            >
                              {url?.trim() ? (
                                <img
                                  src={url.trim()}
                                  alt={`Thumbnail ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              ) : null}
                            </button>
                            {isCover && (
                              <span className="pointer-events-none absolute bottom-0 left-0 right-0 bg-[#ff1717]/90 text-[9px] font-bold text-white text-center py-0.5">
                                Cover
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => removeImage(idx)}
                              aria-label={`Remove image ${idx + 1}`}
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/80 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        );
                      })}

                      {form.imageUrls.length < MAX_PRODUCT_IMAGES && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          aria-label="Add another image"
                          className="shrink-0 w-20 h-16 rounded-lg border border-dashed border-white/[0.18] hover:border-white/40 bg-white/[0.02] hover:bg-white/[0.05] text-[#9a9aa6] hover:text-white flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span className="text-[10px]">Add</span>
                        </button>
                      )}
                    </div>

                    {form.imageUrls.length > 1 && (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#8a8a96]">
                        <span>Reorder selected thumbnail:</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={activeThumbIdx <= 0}
                            onClick={() => moveImage(activeThumbIdx, -1)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-white cursor-pointer disabled:opacity-35"
                          >
                            <ChevronLeft className="w-3 h-3" />
                            <span>Left</span>
                          </button>
                          <button
                            type="button"
                            disabled={activeThumbIdx >= form.imageUrls.length - 1}
                            onClick={() => moveImage(activeThumbIdx, 1)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-white cursor-pointer disabled:opacity-35"
                          >
                            <span>Right</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Paste Image URL */}
                <div className="flex gap-2">
                  <input
                    maxLength={2000}
                    className={`${inputCls} py-2 text-xs`}
                    value={urlDraft}
                    onChange={e => setUrlDraft(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddUrlDraft();
                      }
                    }}
                    placeholder="Or paste image URL (https://...)"
                  />
                  <button
                    type="button"
                    onClick={handleAddUrlDraft}
                    disabled={!urlDraft.trim() || form.imageUrls.length >= MAX_PRODUCT_IMAGES}
                    className="px-3.5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-xs font-semibold text-white cursor-pointer disabled:opacity-40 shrink-0"
                  >
                    Add
                  </button>
                </div>

                {/* Built-in quick picks */}
                <div className="flex flex-wrap gap-1.5">
                  {BUILTIN_ASSETS.slice(0, 4).map(asset => (
                    <button
                      key={asset.url}
                      type="button"
                      onClick={() => appendImageUrl(asset.url)}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-[11px] text-[#c8c8d4] cursor-pointer"
                    >
                      + {asset.label}
                    </button>
                  ))}
                </div>

                {imageError && (
                  <p role="alert" className="text-[11px] text-amber-300">
                    {imageError}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label className={labelCls}>Product name *</label>
                  <input
                    required
                    maxLength={100}
                    className={inputCls}
                    value={form.title}
                    onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Minimal Desk Lamp"
                  />
                </div>
                <div>
                  <label className={labelCls}>Category</label>
                  <input
                    maxLength={40}
                    className={inputCls}
                    value={form.category}
                    onChange={e => setForm(prev => ({ ...prev, category: e.target.value }))}
                    placeholder="Accessories"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className={labelCls}>Price ({currency}) *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    max="1000000"
                    className={`${inputCls} tabular-nums`}
                    value={form.price}
                    onChange={e => setForm(prev => ({ ...prev, price: e.target.value }))}
                    placeholder="49"
                  />
                </div>
                <div>
                  <label className={labelCls}>Compare-at price</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1000000"
                    className={`${inputCls} tabular-nums`}
                    value={form.compareAtPrice}
                    onChange={e => setForm(prev => ({ ...prev, compareAtPrice: e.target.value }))}
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  rows={2}
                  maxLength={320}
                  className={inputCls}
                  value={form.description}
                  onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Short, clear description of what the buyer gets."
                />
              </div>

              {/* Check-style COD Available Option */}
              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors cursor-pointer select-none ${
                  form.codAvailable
                    ? 'bg-[#190a0a] border-[#ff1717]/70'
                    : 'bg-[#07070b] border-white/[0.1] hover:border-white/25'
                }`}
              >
                <span
                  className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                    form.codAvailable
                      ? 'bg-[#ff1717] border-[#ff1717] text-white'
                      : 'border-white/30 bg-transparent'
                  }`}
                >
                  {form.codAvailable && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
                <input
                  type="checkbox"
                  checked={form.codAvailable}
                  onChange={e =>
                    setForm(prev => ({ ...prev, codAvailable: e.target.checked }))
                  }
                  className="sr-only"
                />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                    <Truck className="w-4 h-4 text-[#ff4d4d]" />
                    <span>Cash on Delivery (COD) available</span>
                  </div>
                  <p className="text-xs text-[#9a9aa6] leading-relaxed">
                    Check to let buyers pay on delivery for this product. Leave unchecked for prepaid direct checkout only.
                  </p>
                </div>
              </label>

              {/* Secondary Check Options */}
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { key: 'inStock' as const, label: 'In stock' },
                  { key: 'active' as const, label: 'Visible' },
                  { key: 'featured' as const, label: 'Featured' }
                ].map(opt => {
                  const checked = form[opt.key];
                  return (
                    <label
                      key={opt.key}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium cursor-pointer select-none transition-colors ${
                        checked
                          ? 'bg-white/[0.07] border-white/25 text-white'
                          : 'bg-[#07070b] border-white/[0.08] text-[#9a9aa6]'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                          checked
                            ? 'bg-white border-white text-[#07070b]'
                            : 'border-white/25 bg-transparent'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={e =>
                          setForm(prev => ({ ...prev, [opt.key]: e.target.checked }))
                        }
                        className="sr-only"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2"
                >
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-white/[0.12] text-xs font-semibold text-[#c8c8d4] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="px-5 py-2.5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving…' : form.id ? 'Save changes' : 'Add product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0e0e14] border border-white/[0.12] p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="font-['Space_Grotesk'] text-base font-bold text-white">
                Delete product?
              </h3>
              <p className="text-xs text-[#9a9aa6] leading-relaxed">
                This permanently removes <strong className="text-white">{deleteTarget.title}</strong>{' '}
                from your storefront.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-white/[0.12] text-xs font-semibold text-[#c8c8d4] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
