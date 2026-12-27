/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Package,
  Search,
  ShoppingBag,
  Truck,
  X
} from 'lucide-react';
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { SiteConfig, TabKey } from './siteConfig';
import { BioHubWordmark } from './BioHubLogo';
import {
  DEFAULT_PAYMENT_SETTINGS,
  PaymentSettings,
  formatMoney,
  mergePaymentSettings
} from './orderTypes';
import { StorefrontProduct, normalizeStorefrontProduct } from './storefrontTypes';
import { CheckoutItemPayload } from './CheckoutModal';

interface StorefrontViewProps {
  config: SiteConfig['website'];
  offersLabel?: string;
  enabledTabs: TabKey[];
  onSelectTab: (tab: TabKey) => void;
  onSelectProduct: (item: CheckoutItemPayload) => void;
  extraBlocks?: React.ReactNode;
  /** When set, renders this creator's storefront from `userPages/{ownerUid}/products`. */
  ownerUid?: string;
  /** When true, omits the top navigation header (used inside `PublicUserPage`). */
  embedded?: boolean;
}

export default function StorefrontView({
  config,
  offersLabel = 'Offers',
  enabledTabs,
  onSelectTab,
  onSelectProduct,
  extraBlocks,
  ownerUid,
  embedded = false
}: StorefrontViewProps) {
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [selectedImages, setSelectedImages] = useState<Record<string, number>>({});

  useEffect(() => {
    const colRef = ownerUid
      ? collection(db, 'userPages', ownerUid, 'products')
      : collection(db, 'storefrontProducts');
    const settingsRef = ownerUid
      ? doc(db, 'userPages', ownerUid, 'settings', 'payments')
      : doc(db, 'paymentSettings', 'live');

    const unsub = onSnapshot(
      colRef,
      snap => {
        const list = snap.docs
          .map(d => normalizeStorefrontProduct(d.id, d.data() as Record<string, unknown>))
          .filter(p => p.active);
        list.sort((a, b) => {
          if (a.featured !== b.featured) return a.featured ? -1 : 1;
          const aTime = a.updatedAt ? a.updatedAt.getTime() : 0;
          const bTime = b.updatedAt ? b.updatedAt.getTime() : 0;
          return bTime - aTime;
        });
        setProducts(list);
        setLoading(false);
      },
      () => {
        setProducts([]);
        setLoading(false);
      }
    );

    let active = true;
    getDoc(settingsRef)
      .then(snap => {
        if (!active || !snap.exists()) return;
        setPaymentSettings(mergePaymentSettings(snap.data() as Partial<PaymentSettings>));
      })
      .catch(() => {
        // Keep defaults
      });

    return () => {
      active = false;
      unsub();
    };
  }, [ownerUid]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach(p => {
      const cat = p.category.trim();
      if (cat) set.add(cat);
    });
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(p => {
      if (activeCategory !== 'All' && p.category.trim() !== activeCategory) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, activeCategory, search]);

  const tabLabel = (tab: TabKey) => {
    if (tab === 'bio') return 'Links';
    if (tab === 'main') return offersLabel;
    return config.mode === 'storefront' ? 'Storefront' : 'Website';
  };

  const codGloballyOn = paymentSettings.methods.cod.enabled;
  const headline = config.storefrontTitle?.trim() || 'Shop Curated Essentials';
  const subtitle =
    config.storefrontSubtitle?.trim() ||
    'Direct checkout worldwide or pay on delivery where available.';

  return (
    <div
      className={`${
        embedded
          ? 'w-full max-w-[1100px] rounded-3xl overflow-hidden border border-black/10 shadow-2xl'
          : 'min-h-screen'
      } bg-[#fffdf7] text-[#111114] font-['Instrument_Sans','Inter',system-ui,sans-serif]`}
    >
      {/* Minimal Sticky Editorial Header */}
      {!embedded && <header className="sticky top-0 z-40 bg-[#fffdf7]/90 backdrop-blur-md border-b border-[#e8e4dc]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectTab(enabledTabs[0] ?? 'bio')}
            className="flex items-center cursor-pointer focus:outline-none active:scale-95 transition-transform"
            aria-label="Home"
          >
            <BioHubWordmark size="sm" withIcon variant="light" />
          </button>

          {enabledTabs.length > 1 && (
            <nav aria-label="View switcher" className="flex items-center gap-1 p-1 rounded-full bg-[#f3efe6] border border-[#e5dfd2]">
              {enabledTabs.map(tab => {
                const isActive = tab === 'website';
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => onSelectTab(tab)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#111114] text-[#fffdf7]'
                        : 'text-[#5b5862] hover:text-[#111114]'
                    }`}
                  >
                    {tabLabel(tab)}
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </header>}

      {/* Clean Storefront Intro */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-12 pb-8 sm:pt-16 sm:pb-10">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 pb-8 border-b border-[#e8e4dc]">
          <div className="max-w-xl space-y-2.5">
            <h1 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[-0.03em] leading-[1.08] text-[#111114]">
              {headline}
            </h1>
            {subtitle && (
              <p className="text-sm sm:text-base text-[#5b5862] leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          {products.length > 0 && (
            <div className="relative w-full md:w-64 shrink-0">
              <Search className="w-4 h-4 text-[#7b7783] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search products"
                aria-label="Search products"
                className="w-full pl-9 pr-8 py-2 rounded-full bg-white border border-[#ded8cb] text-sm text-[#111114] placeholder:text-[#8d8994] focus:border-[#111114] focus:outline-none transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7b7783] hover:text-[#111114] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Category Underline Tabs */}
        {categories.length > 2 && (
          <div className="flex items-center gap-5 overflow-x-auto pt-4 pb-1 -mx-1 px-1">
            {categories.map(cat => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`relative pb-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active ? 'text-[#111114]' : 'text-[#76727d] hover:text-[#111114]'
                  }`}
                >
                  {cat}
                  {active && (
                    <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#ff1717] rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Minimal Product Grid */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pb-20">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
            {[0, 1, 2].map(i => (
              <div key={i} className="space-y-3 animate-pulse">
                <div className="aspect-[4/3] rounded-2xl bg-[#efeae0]" />
                <div className="h-4 w-2/3 rounded bg-[#efeae0]" />
                <div className="h-3.5 w-1/3 rounded bg-[#efeae0]" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 px-6 rounded-2xl border border-[#e8e4dc] bg-white/70 text-center space-y-3 max-w-md mx-auto">
            <div className="w-11 h-11 rounded-full bg-[#f3efe6] text-[#5b5862] flex items-center justify-center mx-auto">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <h2 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-[#111114]">
              {products.length === 0 ? 'No products published yet' : 'No matching products'}
            </h2>
            <p className="text-sm text-[#6b6772] leading-relaxed">
              {products.length === 0
                ? 'New items will appear here as soon as they are added to the storefront.'
                : 'Try a different search term or switch back to all categories.'}
            </p>
            {products.length > 0 && (search || activeCategory !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setActiveCategory('All');
                }}
                className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#111114] underline underline-offset-4 hover:text-[#ff1717] cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-11">
            {filtered.map(product => {
              const hasDiscount = product.compareAtPrice > product.price;
              const showCod = codGloballyOn && product.codAvailable;
              const gallery =
                product.imageUrls.length > 0
                  ? product.imageUrls
                  : product.imageUrl
                  ? [product.imageUrl]
                  : [];
              const activeIdx = Math.min(
                selectedImages[product.id] ?? 0,
                Math.max(0, gallery.length - 1)
              );
              const displayedImage = gallery[activeIdx] || '';

              return (
                <article
                  key={product.id}
                  className="group flex flex-col"
                >
                  <button
                    type="button"
                    disabled={!product.inStock}
                    onClick={() =>
                      onSelectProduct({
                        title: product.title,
                        unitPrice: product.price,
                        codAvailable: product.codAvailable
                      })
                    }
                    className={`relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#f3efe6] border border-[#e8e4dc] cursor-pointer disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111114] ${
                      gallery.length > 1 ? 'mb-2.5' : 'mb-4'
                    }`}
                  >
                    {displayedImage ? (
                      <img
                        src={displayedImage}
                        alt={product.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#b0aba0]">
                        <Package className="w-9 h-9 stroke-[1.5]" />
                      </div>
                    )}
                    {!product.inStock && (
                      <div className="absolute inset-0 bg-[#fffdf7]/65 backdrop-blur-[2px] flex items-center justify-center">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#111114]">
                          Sold out
                        </span>
                      </div>
                    )}
                  </button>

                  {gallery.length > 1 && (
                    <div
                      className="flex items-center gap-2 mb-4 overflow-x-auto pb-0.5"
                      aria-label={`${product.title} thumbnails`}
                    >
                      {gallery.map((thumbUrl, idx) => {
                        const isActive = idx === activeIdx;
                        return (
                          <button
                            key={`${thumbUrl}-${idx}`}
                            type="button"
                            onClick={() =>
                              setSelectedImages(prev => ({ ...prev, [product.id]: idx }))
                            }
                            aria-label={`View image ${idx + 1} of ${product.title}`}
                            aria-pressed={isActive}
                            className={`w-12 h-10 rounded-lg overflow-hidden border transition-all shrink-0 cursor-pointer ${
                              isActive
                                ? 'border-[#111114] ring-1 ring-[#111114]'
                                : 'border-[#e0dbd0] opacity-70 hover:opacity-100'
                            }`}
                          >
                            {thumbUrl?.trim() ? (
                              <img
                                src={thumbUrl.trim()}
                                alt=""
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {product.category && (
                        <div className="text-[11px] font-medium text-[#7b7783] mb-1 truncate">
                          {product.category}
                        </div>
                      )}
                      <h2 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-[#111114] leading-snug">
                        {product.title}
                      </h2>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-[#111114] tabular-nums">
                        {formatMoney(product.price, paymentSettings.currency)}
                      </div>
                      {hasDiscount && (
                        <div className="text-xs text-[#8d8994] line-through tabular-nums">
                          {formatMoney(product.compareAtPrice, paymentSettings.currency)}
                        </div>
                      )}
                    </div>
                  </div>

                  {product.description && (
                    <p className="mt-1.5 text-sm text-[#5b5862] leading-relaxed line-clamp-2">
                      {product.description}
                    </p>
                  )}

                  <div className="mt-4 pt-3 border-t border-[#ece8df] flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#5b5862]">
                      {!product.inStock ? (
                        'Out of stock'
                      ) : showCod ? (
                        <>
                          <Truck className="w-3.5 h-3.5 text-[#111114]" />
                          <span>COD available</span>
                        </>
                      ) : (
                        'Prepaid checkout'
                      )}
                    </span>

                    <button
                      type="button"
                      disabled={!product.inStock}
                      onClick={() =>
                        onSelectProduct({
                          title: product.title,
                          unitPrice: product.price,
                          codAvailable: product.codAvailable
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111114] hover:text-[#ff1717] transition-colors cursor-pointer disabled:text-[#a29ea9] disabled:cursor-not-allowed"
                    >
                      <span>{product.inStock ? 'Order now' : 'Unavailable'}</span>
                      {product.inStock && (
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {extraBlocks}
    </div>
  );
}
