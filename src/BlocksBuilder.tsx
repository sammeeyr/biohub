/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Monitor,
  Plus,
  Search,
  ShieldAlert,
  Smartphone,
  Tablet,
  Trash2
} from 'lucide-react';
import {
  BLOCK_CATALOG,
  BLOCK_CATEGORIES,
  BlockCategory,
  BlockType,
  BlockWidthMobile,
  BlockWidthWide,
  ContentBlock,
  MAX_CONTENT_BLOCKS,
  SitePermissions,
  createDefaultBlock,
  parseSafeHtmlToReact
} from './blocks';
import { TabKey } from './siteConfig';
import BlockRenderer from './BlockRenderer';

type PreviewDevice = 'mobile' | 'tablet' | 'desktop';
type ViewMode = 'edit' | 'preview' | 'split';

interface BlocksBuilderProps {
  blocks: ContentBlock[];
  permissions: SitePermissions;
  onChangeBlocks: (next: ContentBlock[]) => void;
  onChangePermissions: (next: SitePermissions) => void;
  renderImagePicker: (label: string, value: string, onChange: (url: string) => void) => React.ReactNode;
}

const inputCls =
  'w-full px-3 py-2 rounded-lg bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#666673]';

const labelCls = 'block text-[10px] font-semibold uppercase tracking-wider text-[#9a9aa6] mb-1';

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function arr<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function BlockDataEditor({
  block,
  permissions,
  onPatchData,
  renderImagePicker
}: {
  block: ContentBlock;
  permissions: SitePermissions;
  onPatchData: (patch: Record<string, unknown>) => void;
  renderImagePicker: (label: string, value: string, onChange: (url: string) => void) => React.ReactNode;
}) {
  const d = block.data || {};
  const set = (key: string, value: unknown) => onPatchData({ [key]: value });

  const updateListItem = (key: string, index: number, patch: Record<string, unknown>) => {
    const list = arr<Record<string, unknown>>(d[key]);
    set(
      key,
      list.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  };

  const removeListItem = (key: string, index: number) => {
    const list = arr<Record<string, unknown>>(d[key]);
    set(
      key,
      list.filter((_, i) => i !== index)
    );
  };

  const addListItem = (key: string, item: Record<string, unknown>) => {
    const list = arr<Record<string, unknown>>(d[key]);
    if (list.length >= 12) return;
    set(key, [...list, item]);
  };

  switch (block.type) {
    case 'profile-header':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className={labelCls}>Display Name</label>
            <input className={inputCls} value={str(d.name)} onChange={e => set('name', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Badge</label>
            <input className={inputCls} value={str(d.badge)} onChange={e => set('badge', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Subtitle</label>
            <input className={inputCls} value={str(d.subtitle)} onChange={e => set('subtitle', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Button Label</label>
            <input className={inputCls} value={str(d.ctaLabel)} onChange={e => set('ctaLabel', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Button URL</label>
            <input className={inputCls} value={str(d.ctaUrl)} onChange={e => set('ctaUrl', e.target.value)} />
          </div>
        </div>
      );

    case 'profile-avatar':
      return (
        <div className="space-y-3">
          {renderImagePicker('Avatar Image', str(d.imageUrl), url => set('imageUrl', url))}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className={labelCls}>Caption</label>
              <input className={inputCls} value={str(d.caption)} onChange={e => set('caption', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Shape</label>
              <select className={inputCls} value={str(d.shape, 'circle')} onChange={e => set('shape', e.target.value)}>
                <option value="circle">Circle</option>
                <option value="rounded">Rounded Square</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs text-white pt-4 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(d.showHalo)}
                onChange={e => set('showHalo', e.target.checked)}
              />
              Show glow halo
            </label>
          </div>
        </div>
      );

    case 'cover-image':
      return (
        <div className="space-y-3">
          {renderImagePicker('Banner Image', str(d.imageUrl), url => set('imageUrl', url))}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className={labelCls}>Overlay Title</label>
              <input className={inputCls} value={str(d.title)} onChange={e => set('title', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Height</label>
              <select className={inputCls} value={str(d.height, 'md')} onChange={e => set('height', e.target.value)}>
                <option value="sm">Compact</option>
                <option value="md">Medium</option>
                <option value="lg">Tall</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Overlay Subtitle</label>
              <input className={inputCls} value={str(d.subtitle)} onChange={e => set('subtitle', e.target.value)} />
            </div>
          </div>
        </div>
      );

    case 'biography':
      return (
        <div className="space-y-2.5">
          <div>
            <label className={labelCls}>Heading</label>
            <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Biography Text</label>
            <textarea rows={3} className={inputCls} value={str(d.body)} onChange={e => set('body', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Highlights (comma separated)</label>
            <input
              className={inputCls}
              value={arr<string>(d.highlights).join(', ')}
              onChange={e =>
                set(
                  'highlights',
                  e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                )
              }
            />
          </div>
        </div>
      );

    case 'social-links': {
      const items = arr<{ platform?: string; label?: string; url?: string }>(d.items);
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className={labelCls}>Heading</label>
            <button
              type="button"
              onClick={() => addListItem('items', { platform: 'website', label: 'New Social', url: 'https://' })}
              className="text-[11px] font-semibold text-[#ffcc00] hover:underline cursor-pointer"
            >
              + Add social
            </button>
          </div>
          <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          {items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                className={`${inputCls} sm:col-span-4`}
                placeholder="Label"
                value={str(item.label)}
                onChange={e => updateListItem('items', idx, { label: e.target.value, platform: e.target.value.toLowerCase() })}
              />
              <input
                className={`${inputCls} sm:col-span-7`}
                placeholder="https://..."
                value={str(item.url)}
                onChange={e => updateListItem('items', idx, { url: e.target.value })}
              />
              <button
                type="button"
                onClick={() => removeListItem('items', idx)}
                className="sm:col-span-1 p-1.5 rounded hover:bg-[#ff1717]/20 text-[#ff6b6b] cursor-pointer justify-self-end"
                aria-label="Remove"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      );
    }

    case 'website-buttons': {
      const items = arr<{ label?: string; subtitle?: string; url?: string }>(d.items);
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className={labelCls}>Heading</label>
            <button
              type="button"
              onClick={() => addListItem('items', { label: 'Website Button', subtitle: 'Short caption', url: 'https://' })}
              className="text-[11px] font-semibold text-[#ffcc00] hover:underline cursor-pointer"
            >
              + Add button
            </button>
          </div>
          <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg bg-[#050507] border border-white/[0.06] p-2.5 space-y-2">
              <div className="flex gap-2">
                <input
                  className={inputCls}
                  placeholder="Label"
                  value={str(item.label)}
                  onChange={e => updateListItem('items', idx, { label: e.target.value })}
                />
                <button type="button" onClick={() => removeListItem('items', idx)} className="p-2 text-[#ff6b6b] cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  className={inputCls}
                  placeholder="Subtitle"
                  value={str(item.subtitle)}
                  onChange={e => updateListItem('items', idx, { subtitle: e.target.value })}
                />
                <input
                  className={inputCls}
                  placeholder="https://..."
                  value={str(item.url)}
                  onChange={e => updateListItem('items', idx, { url: e.target.value })}
                />
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'contact-info':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="sm:col-span-2">
            <label className={labelCls}>Heading</label>
            <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Email</label>
            <input className={inputCls} value={str(d.email)} onChange={e => set('email', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Phone</label>
            <input className={inputCls} value={str(d.phone)} onChange={e => set('phone', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Address</label>
            <input className={inputCls} value={str(d.address)} onChange={e => set('address', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Hours</label>
            <input className={inputCls} value={str(d.hours)} onChange={e => set('hours', e.target.value)} />
          </div>
        </div>
      );

    case 'whatsapp-buttons': {
      const items = arr<{ label?: string; phone?: string; message?: string }>(d.items);
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className={labelCls}>Heading</label>
            <button
              type="button"
              onClick={() => addListItem('items', { label: 'Chat on WhatsApp', phone: '2348071472213', message: 'Hi!' })}
              className="text-[11px] font-semibold text-[#ffcc00] hover:underline cursor-pointer"
            >
              + Add WhatsApp CTA
            </button>
          </div>
          <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg bg-[#050507] border border-white/[0.06] p-2.5 space-y-2">
              <div className="flex gap-2">
                <input
                  className={inputCls}
                  placeholder="Button Label"
                  value={str(item.label)}
                  onChange={e => updateListItem('items', idx, { label: e.target.value })}
                />
                <input
                  className={inputCls}
                  placeholder="Phone (digits)"
                  value={str(item.phone)}
                  onChange={e => updateListItem('items', idx, { phone: e.target.value })}
                />
                <button type="button" onClick={() => removeListItem('items', idx)} className="p-2 text-[#ff6b6b] cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                className={inputCls}
                placeholder="Prefilled message"
                value={str(item.message)}
                onChange={e => updateListItem('items', idx, { message: e.target.value })}
              />
            </div>
          ))}
        </div>
      );
    }

    case 'product-cards': {
      const items = arr<Record<string, unknown>>(d.items);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className={labelCls}>Heading</label>
            <button
              type="button"
              onClick={() =>
                addListItem('items', {
                  title: 'New Product',
                  price: '$29',
                  badge: '',
                  description: 'Product description',
                  imageUrl: '/assets/portfolio/linkhub.png',
                  ctaLabel: 'Buy Now',
                  url: 'https://'
                })
              }
              className="text-[11px] font-semibold text-[#ffcc00] hover:underline cursor-pointer"
            >
              + Add product
            </button>
          </div>
          <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg bg-[#050507] border border-white/[0.06] p-3 space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-semibold text-[#ffcc00]">Product #{idx + 1}</span>
                <button type="button" onClick={() => removeListItem('items', idx)} className="text-[#ff6b6b] cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {renderImagePicker('Product Image', str(item.imageUrl), url => updateListItem('items', idx, { imageUrl: url }))}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input className={inputCls} placeholder="Title" value={str(item.title)} onChange={e => updateListItem('items', idx, { title: e.target.value })} />
                <input className={inputCls} placeholder="Price" value={str(item.price)} onChange={e => updateListItem('items', idx, { price: e.target.value })} />
                <input className={inputCls} placeholder="Badge" value={str(item.badge)} onChange={e => updateListItem('items', idx, { badge: e.target.value })} />
                <input className={inputCls} placeholder="CTA Label" value={str(item.ctaLabel)} onChange={e => updateListItem('items', idx, { ctaLabel: e.target.value })} />
                <input className={`${inputCls} sm:col-span-2`} placeholder="Checkout URL" value={str(item.url)} onChange={e => updateListItem('items', idx, { url: e.target.value })} />
                <textarea rows={2} className={`${inputCls} sm:col-span-3`} placeholder="Description" value={str(item.description)} onChange={e => updateListItem('items', idx, { description: e.target.value })} />
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'service-cards': {
      const items = arr<Record<string, unknown>>(d.items);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className={labelCls}>Heading</label>
            <button
              type="button"
              onClick={() => addListItem('items', { title: 'New Service', price: 'Custom', description: 'Short summary.', ctaLabel: 'Inquire', url: 'https://wa.me/2348071472213' })}
              className="text-[11px] font-semibold text-[#ffcc00] hover:underline cursor-pointer"
            >
              + Add service
            </button>
          </div>
          <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg bg-[#050507] border border-white/[0.06] p-2.5 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input className={`${inputCls} sm:col-span-6`} placeholder="Title" value={str(item.title)} onChange={e => updateListItem('items', idx, { title: e.target.value })} />
                <input className={`${inputCls} sm:col-span-5`} placeholder="Price" value={str(item.price)} onChange={e => updateListItem('items', idx, { price: e.target.value })} />
                <button type="button" onClick={() => removeListItem('items', idx)} className="sm:col-span-1 text-[#ff6b6b] cursor-pointer justify-self-end">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <textarea rows={2} className={`${inputCls} sm:col-span-12`} placeholder="Description" value={str(item.description)} onChange={e => updateListItem('items', idx, { description: e.target.value })} />
                <input className={`${inputCls} sm:col-span-4`} placeholder="CTA Label" value={str(item.ctaLabel)} onChange={e => updateListItem('items', idx, { ctaLabel: e.target.value })} />
                <input className={`${inputCls} sm:col-span-8`} placeholder="URL" value={str(item.url)} onChange={e => updateListItem('items', idx, { url: e.target.value })} />
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'video-embed':
      return (
        <div className="space-y-2.5">
          <div>
            <label className={labelCls}>Heading</label>
            <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>YouTube, Vimeo, or Loom URL</label>
            <input className={inputCls} value={str(d.url)} onChange={e => set('url', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Caption</label>
            <input className={inputCls} value={str(d.caption)} onChange={e => set('caption', e.target.value)} />
          </div>
        </div>
      );

    case 'image-gallery': {
      const items = arr<Record<string, unknown>>(d.items);
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelCls}>Heading</label>
              <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Desktop Columns</label>
              <select className={inputCls} value={String(d.columns || 2)} onChange={e => set('columns', Number(e.target.value))}>
                <option value="2">2 Columns</option>
                <option value="3">3 Columns</option>
              </select>
            </div>
          </div>
          <button
            type="button"
            onClick={() => addListItem('items', { url: '/assets/portfolio/linkhub.png', caption: 'Image caption' })}
            className="text-[11px] font-semibold text-[#ffcc00] hover:underline cursor-pointer"
          >
            + Add image
          </button>
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg bg-[#050507] border border-white/[0.06] p-2.5 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[11px] text-[#9a9aa6]">Image #{idx + 1}</span>
                <button type="button" onClick={() => removeListItem('items', idx)} className="text-[#ff6b6b] cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {renderImagePicker('Photo', str(item.url), url => updateListItem('items', idx, { url }))}
              <input className={inputCls} placeholder="Caption" value={str(item.caption)} onChange={e => updateListItem('items', idx, { caption: e.target.value })} />
            </div>
          ))}
        </div>
      );
    }

    case 'portfolio-gallery': {
      const items = arr<Record<string, unknown>>(d.items);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className={labelCls}>Heading</label>
            <button
              type="button"
              onClick={() =>
                addListItem('items', {
                  title: 'New Project',
                  tag: 'Web App',
                  imageUrl: '/assets/portfolio/linkhub.png',
                  url: 'https://',
                  summary: 'Short case study summary.'
                })
              }
              className="text-[11px] font-semibold text-[#ffcc00] hover:underline cursor-pointer"
            >
              + Add project
            </button>
          </div>
          <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg bg-[#050507] border border-white/[0.06] p-2.5 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[11px] text-[#ffcc00]">{str(item.title, `Project #${idx + 1}`)}</span>
                <button type="button" onClick={() => removeListItem('items', idx)} className="text-[#ff6b6b] cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {renderImagePicker('Preview Image', str(item.imageUrl), url => updateListItem('items', idx, { imageUrl: url }))}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input className={inputCls} placeholder="Title" value={str(item.title)} onChange={e => updateListItem('items', idx, { title: e.target.value })} />
                <input className={inputCls} placeholder="Tag" value={str(item.tag)} onChange={e => updateListItem('items', idx, { tag: e.target.value })} />
                <input className={`${inputCls} sm:col-span-2`} placeholder="Live URL" value={str(item.url)} onChange={e => updateListItem('items', idx, { url: e.target.value })} />
                <textarea rows={2} className={`${inputCls} sm:col-span-2`} placeholder="Summary" value={str(item.summary)} onChange={e => updateListItem('items', idx, { summary: e.target.value })} />
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'testimonials': {
      const items = arr<Record<string, unknown>>(d.items);
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className={labelCls}>Heading</label>
            <button
              type="button"
              onClick={() => addListItem('items', { quote: 'Great results!', author: 'Client Name', role: 'Founder' })}
              className="text-[11px] font-semibold text-[#ffcc00] hover:underline cursor-pointer"
            >
              + Add testimonial
            </button>
          </div>
          <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg bg-[#050507] border border-white/[0.06] p-2.5 space-y-2">
              <div className="flex justify-end">
                <button type="button" onClick={() => removeListItem('items', idx)} className="text-[#ff6b6b] cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea rows={2} className={inputCls} placeholder="Quote" value={str(item.quote)} onChange={e => updateListItem('items', idx, { quote: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input className={inputCls} placeholder="Author" value={str(item.author)} onChange={e => updateListItem('items', idx, { author: e.target.value })} />
                <input className={inputCls} placeholder="Role" value={str(item.role)} onChange={e => updateListItem('items', idx, { role: e.target.value })} />
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'customer-reviews': {
      const items = arr<Record<string, unknown>>(d.items);
      return (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>Heading</label>
              <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Avg Rating</label>
              <input type="number" step="0.1" min="1" max="5" className={inputCls} value={String(d.averageRating ?? 4.9)} onChange={e => set('averageRating', Number(e.target.value))} />
            </div>
            <div>
              <label className={labelCls}>Review Count</label>
              <input type="number" min="0" className={inputCls} value={String(d.totalCount ?? items.length)} onChange={e => set('totalCount', Number(e.target.value))} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => addListItem('items', { author: 'Customer', rating: 5, date: 'Today', comment: 'Great experience!' })}
            className="text-[11px] font-semibold text-[#ffcc00] hover:underline cursor-pointer"
          >
            + Add review
          </button>
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg bg-[#050507] border border-white/[0.06] p-2.5 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input className={`${inputCls} sm:col-span-5`} placeholder="Author" value={str(item.author)} onChange={e => updateListItem('items', idx, { author: e.target.value })} />
                <select className={`${inputCls} sm:col-span-3`} value={String(item.rating ?? 5)} onChange={e => updateListItem('items', idx, { rating: Number(e.target.value) })}>
                  {[5, 4, 3, 2, 1].map(r => (
                    <option key={r} value={r}>{r} Stars</option>
                  ))}
                </select>
                <input className={`${inputCls} sm:col-span-3`} placeholder="Date" value={str(item.date)} onChange={e => updateListItem('items', idx, { date: e.target.value })} />
                <button type="button" onClick={() => removeListItem('items', idx)} className="sm:col-span-1 text-[#ff6b6b] cursor-pointer justify-self-end">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <textarea rows={2} className={`${inputCls} sm:col-span-12`} placeholder="Comment" value={str(item.comment)} onChange={e => updateListItem('items', idx, { comment: e.target.value })} />
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'pricing-table': {
      const items = arr<Record<string, unknown>>(d.items);
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className={labelCls}>Heading</label>
            <button
              type="button"
              onClick={() => addListItem('items', { name: 'Pro Plan', price: '$99', period: 'one-time', featured: false, features: ['Feature 1', 'Feature 2'], ctaLabel: 'Get Started', url: 'https://' })}
              className="text-[11px] font-semibold text-[#ffcc00] hover:underline cursor-pointer"
            >
              + Add plan
            </button>
          </div>
          <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          {items.map((plan, idx) => (
            <div key={idx} className="rounded-lg bg-[#050507] border border-white/[0.06] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs text-[#ffcc00] cursor-pointer">
                  <input type="checkbox" checked={Boolean(plan.featured)} onChange={e => updateListItem('items', idx, { featured: e.target.checked })} />
                  Highlight plan
                </label>
                <button type="button" onClick={() => removeListItem('items', idx)} className="text-[#ff6b6b] cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input className={inputCls} placeholder="Plan name" value={str(plan.name)} onChange={e => updateListItem('items', idx, { name: e.target.value })} />
                <input className={inputCls} placeholder="Price" value={str(plan.price)} onChange={e => updateListItem('items', idx, { price: e.target.value })} />
                <input className={inputCls} placeholder="Period" value={str(plan.period)} onChange={e => updateListItem('items', idx, { period: e.target.value })} />
                <input className={`${inputCls} sm:col-span-3`} placeholder="Features (comma separated)" value={arr<string>(plan.features).join(', ')} onChange={e => updateListItem('items', idx, { features: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} />
                <input className={inputCls} placeholder="CTA Label" value={str(plan.ctaLabel)} onChange={e => updateListItem('items', idx, { ctaLabel: e.target.value })} />
                <input className={`${inputCls} sm:col-span-2`} placeholder="URL" value={str(plan.url)} onChange={e => updateListItem('items', idx, { url: e.target.value })} />
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'booking-widget':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className={labelCls}>Heading</label>
            <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Duration Badge</label>
            <input className={inputCls} value={str(d.duration)} onChange={e => set('duration', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Subtitle</label>
            <input className={inputCls} value={str(d.subtitle)} onChange={e => set('subtitle', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Time Slots (comma separated)</label>
            <input className={inputCls} value={arr<string>(d.slots).join(', ')} onChange={e => set('slots', e.target.value.split(',').map(s => s.trim()).filter(Boolean))} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Button Label</label>
            <input className={inputCls} value={str(d.ctaLabel)} onChange={e => set('ctaLabel', e.target.value)} />
          </div>
        </div>
      );

    case 'lead-form':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className={labelCls}>Heading</label>
            <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Button Label</label>
            <input className={inputCls} value={str(d.ctaLabel)} onChange={e => set('ctaLabel', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Subtitle</label>
            <input className={inputCls} value={str(d.subtitle)} onChange={e => set('subtitle', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Success Message</label>
            <input className={inputCls} value={str(d.successMessage)} onChange={e => set('successMessage', e.target.value)} />
          </div>
        </div>
      );

    case 'newsletter-form':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className={labelCls}>Heading</label>
            <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Button Label</label>
            <input className={inputCls} value={str(d.ctaLabel)} onChange={e => set('ctaLabel', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Subtitle</label>
            <input className={inputCls} value={str(d.subtitle)} onChange={e => set('subtitle', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Placeholder</label>
            <input className={inputCls} value={str(d.placeholder)} onChange={e => set('placeholder', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Success Message</label>
            <input className={inputCls} value={str(d.successMessage)} onChange={e => set('successMessage', e.target.value)} />
          </div>
        </div>
      );

    case 'download-resources': {
      const items = arr<Record<string, unknown>>(d.items);
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className={labelCls}>Heading</label>
            <button
              type="button"
              onClick={() => addListItem('items', { title: 'New Guide', meta: 'PDF · 1 MB', url: 'https://' })}
              className="text-[11px] font-semibold text-[#ffcc00] hover:underline cursor-pointer"
            >
              + Add file
            </button>
          </div>
          <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          {items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input className={`${inputCls} sm:col-span-4`} placeholder="Title" value={str(item.title)} onChange={e => updateListItem('items', idx, { title: e.target.value })} />
              <input className={`${inputCls} sm:col-span-3`} placeholder="Format/Size" value={str(item.meta)} onChange={e => updateListItem('items', idx, { meta: e.target.value })} />
              <input className={`${inputCls} sm:col-span-4`} placeholder="Download URL" value={str(item.url)} onChange={e => updateListItem('items', idx, { url: e.target.value })} />
              <button type="button" onClick={() => removeListItem('items', idx)} className="sm:col-span-1 text-[#ff6b6b] cursor-pointer justify-self-end">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      );
    }

    case 'event-listings': {
      const items = arr<Record<string, unknown>>(d.items);
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className={labelCls}>Heading</label>
            <button
              type="button"
              onClick={() => addListItem('items', { title: 'New Event', date: 'TBD', location: 'Online', ctaLabel: 'RSVP', url: 'https://' })}
              className="text-[11px] font-semibold text-[#ffcc00] hover:underline cursor-pointer"
            >
              + Add event
            </button>
          </div>
          <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          {items.map((ev, idx) => (
            <div key={idx} className="rounded-lg bg-[#050507] border border-white/[0.06] p-2.5 space-y-2">
              <div className="flex gap-2">
                <input className={inputCls} placeholder="Event title" value={str(ev.title)} onChange={e => updateListItem('items', idx, { title: e.target.value })} />
                <button type="button" onClick={() => removeListItem('items', idx)} className="text-[#ff6b6b] cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input className={inputCls} placeholder="Date & Time" value={str(ev.date)} onChange={e => updateListItem('items', idx, { date: e.target.value })} />
                <input className={inputCls} placeholder="Location" value={str(ev.location)} onChange={e => updateListItem('items', idx, { location: e.target.value })} />
                <input className={inputCls} placeholder="CTA Label" value={str(ev.ctaLabel)} onChange={e => updateListItem('items', idx, { ctaLabel: e.target.value })} />
                <input className={inputCls} placeholder="RSVP URL" value={str(ev.url)} onChange={e => updateListItem('items', idx, { url: e.target.value })} />
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'countdown-timer':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className={labelCls}>Heading</label>
            <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Target Date &amp; Time</label>
            <input type="datetime-local" className={inputCls} value={str(d.targetDate)} onChange={e => set('targetDate', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Caption</label>
            <input className={inputCls} value={str(d.caption)} onChange={e => set('caption', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>CTA Label</label>
            <input className={inputCls} value={str(d.ctaLabel)} onChange={e => set('ctaLabel', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>CTA URL</label>
            <input className={inputCls} value={str(d.ctaUrl)} onChange={e => set('ctaUrl', e.target.value)} />
          </div>
        </div>
      );

    case 'faq-section': {
      const items = arr<Record<string, unknown>>(d.items);
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className={labelCls}>Heading</label>
            <button
              type="button"
              onClick={() => addListItem('items', { q: 'New question?', a: 'Clear answer here.' })}
              className="text-[11px] font-semibold text-[#ffcc00] hover:underline cursor-pointer"
            >
              + Add FAQ
            </button>
          </div>
          <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg bg-[#050507] border border-white/[0.06] p-2.5 space-y-2">
              <div className="flex gap-2">
                <input className={inputCls} placeholder="Question" value={str(item.q)} onChange={e => updateListItem('items', idx, { q: e.target.value })} />
                <button type="button" onClick={() => removeListItem('items', idx)} className="text-[#ff6b6b] cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea rows={2} className={inputCls} placeholder="Answer" value={str(item.a)} onChange={e => updateListItem('items', idx, { a: e.target.value })} />
            </div>
          ))}
        </div>
      );
    }

    case 'location-map':
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className={labelCls}>Heading</label>
            <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Directions Label</label>
            <input className={inputCls} value={str(d.label)} onChange={e => set('label', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Address / Place Query</label>
            <input className={inputCls} value={str(d.address)} onChange={e => set('address', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Google Maps Directions URL</label>
            <input className={inputCls} value={str(d.directionsUrl)} onChange={e => set('directionsUrl', e.target.value)} />
          </div>
        </div>
      );

    case 'custom-html': {
      const { stripped } = parseSafeHtmlToReact(d.html);
      return (
        <div className="space-y-3">
          {!permissions.allowCustomHtml && (
            <div className="rounded-xl bg-[#ffcc00]/10 border border-[#ffcc00]/45 p-3 flex items-start gap-2 text-[11px] text-[#ffe58f]">
              <Lock className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Global custom HTML permission is currently OFF. Enable it in the Permissions panel above before this block can display publicly.
              </span>
            </div>
          )}
          <div>
            <label className={labelCls}>Heading (optional)</label>
            <input className={inputCls} value={str(d.heading)} onChange={e => set('heading', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Sanitized HTML / Allowlisted HTTPS iframe</label>
            <textarea
              rows={5}
              className={`${inputCls} font-mono text-xs`}
              value={str(d.html)}
              onChange={e => set('html', e.target.value)}
              placeholder="<p>Safe markup or YouTube/Vimeo/Calendly HTTPS iframe...</p>"
            />
            <p className="mt-1 text-[10px] text-[#8a8a96]">
              Scripts, inline event handlers, styles, and unknown iframe origins are automatically stripped. Rendered safely via React elements.
            </p>
          </div>
          {stripped.length > 0 && (
            <div className="rounded-lg bg-[#ff1717]/10 border border-[#ff1717]/40 px-3 py-2 flex items-start gap-2 text-[11px] text-[#ffd2d2]">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#ff3b3b]" />
              <span>Blocked &amp; stripped: {stripped.join(', ')}</span>
            </div>
          )}
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(d.approved)}
              onChange={e => set('approved', e.target.checked)}
            />
            Approve sanitized block for live site
          </label>
        </div>
      );
    }
  }
}

export default function BlocksBuilder({
  blocks,
  permissions,
  onChangeBlocks,
  onChangePermissions,
  renderImagePicker
}: BlocksBuilderProps) {
  const [pageFilter, setPageFilter] = useState<'all' | TabKey>('bio');
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | BlockCategory>('All');
  const [expandedId, setExpandedId] = useState<string | null>(blocks[0]?.id ?? null);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BLOCK_CATALOG.filter(entry => {
      if (selectedCategory !== 'All' && entry.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q)
      );
    });
  }, [search, selectedCategory]);

  const activeBlocks =
    pageFilter === 'all' ? blocks : blocks.filter(b => b.placement === pageFilter);

  const handleAdd = (type: BlockType) => {
    if (blocks.length >= MAX_CONTENT_BLOCKS) return;
    const targetPage: TabKey = pageFilter === 'all' ? 'bio' : pageFilter;
    const nextBlock = createDefaultBlock(type, targetPage);
    onChangeBlocks([...blocks, nextBlock]);
    setExpandedId(nextBlock.id);
  };

  const updateBlock = (id: string, updater: (b: ContentBlock) => ContentBlock) => {
    onChangeBlocks(blocks.map(b => (b.id === id ? updater(b) : b)));
  };

  const moveBlock = (id: string, delta: -1 | 1) => {
    const index = blocks.findIndex(b => b.id === id);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChangeBlocks(next);
  };

  const duplicateBlock = (id: string) => {
    if (blocks.length >= MAX_CONTENT_BLOCKS) return;
    const idx = blocks.findIndex(b => b.id === id);
    if (idx < 0) return;
    const clone: ContentBlock = {
      ...(JSON.parse(JSON.stringify(blocks[idx])) as ContentBlock),
      id: `${blocks[idx].type}-${Date.now().toString(36)}`
    };
    const next = [...blocks];
    next.splice(idx + 1, 0, clone);
    onChangeBlocks(next);
    setExpandedId(clone.id);
  };

  const deleteBlock = (id: string) => {
    onChangeBlocks(blocks.filter(b => b.id !== id));
    if (expandedId === id) setExpandedId(null);
  };

  const previewFrameWidth =
    device === 'mobile' ? 'max-w-[390px]' : device === 'tablet' ? 'max-w-[768px]' : 'max-w-full';

  return (
    <div className="space-y-5">
      {/* Toolbar: Page Target, Device Switcher, View Mode */}
      <div className="rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#9a9aa6] mr-1">
            Page:
          </span>
          {(['bio', 'main', 'website', 'all'] as const).map(key => (
            <button
              key={key}
              type="button"
              onClick={() => setPageFilter(key)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                pageFilter === key
                  ? 'bg-[#ff1717] border-[#ff1717] text-white'
                  : 'bg-white/[0.04] border-white/[0.1] text-[#b8b8c2] hover:text-white'
              }`}
            >
              {key === 'bio' ? 'BioHub' : key === 'main' ? 'Offers' : key === 'website' ? 'Website' : 'All'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Responsive Preview Toggle */}
          <div className="inline-flex items-center p-0.5 rounded-full bg-[#060608] border border-white/[0.1]">
            {(
              [
                { key: 'mobile', label: 'Mobile', Icon: Smartphone },
                { key: 'tablet', label: 'Tablet', Icon: Tablet },
                { key: 'desktop', label: 'Desktop', Icon: Monitor }
              ] as const
            ).map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setDevice(key)}
                title={`${label} preview`}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                  device === key ? 'bg-white text-[#040406]' : 'text-[#a1a1ad] hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          <div className="inline-flex items-center p-0.5 rounded-full bg-[#060608] border border-white/[0.1]">
            {(['edit', 'split', 'preview'] as const).map(mode => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize cursor-pointer ${
                  viewMode === mode ? 'bg-[#ff1717] text-white' : 'text-[#a1a1ad] hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Security Permissions Bar */}
      <div className="rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Lock className={`w-4 h-4 shrink-0 mt-0.5 ${permissions.allowCustomHtml ? 'text-[#22c55e]' : 'text-[#ffcc00]'}`} />
          <div>
            <div className="text-xs font-bold text-white">
              Custom HTML / Embed Permissions
            </div>
            <p className="text-[11px] text-[#9a9aa6]">
              Strict DOM-to-React sanitization active. Allowlisted HTTPS iframes only (YouTube, Vimeo, Loom, Maps, Cal/Calendly).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onChangePermissions({ allowCustomHtml: !permissions.allowCustomHtml })}
          className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
            permissions.allowCustomHtml
              ? 'bg-[#22c55e]/15 border-[#22c55e]/50 text-[#86efac]'
              : 'bg-white/[0.05] border-white/[0.15] text-[#b8b8c2] hover:text-white'
          }`}
        >
          {permissions.allowCustomHtml ? 'Enabled' : 'Disabled'}
        </button>
      </div>

      {/* Add Block Catalog */}
      <div className="rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-['Space_Grotesk'] text-sm font-bold text-white">
              Content Block Library ({BLOCK_CATALOG.length} types · {blocks.length}/{MAX_CONTENT_BLOCKS} added)
            </h3>
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#7d7d8a] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search blocks…"
              className="w-full pl-8 pr-3 py-1.5 rounded-full bg-[#060608] border border-white/[0.1] text-xs text-white placeholder:text-[#666673] focus:border-[#ff1717] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', ...BLOCK_CATEGORIES] as const).map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#ff1717]/20 border-[#ff1717] text-white'
                  : 'bg-white/[0.03] border-white/[0.08] text-[#a1a1ad] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 max-h-56 overflow-y-auto pr-1">
          {filteredCatalog.map(entry => (
            <button
              key={entry.type}
              type="button"
              disabled={blocks.length >= MAX_CONTENT_BLOCKS}
              onClick={() => handleAdd(entry.type)}
              className="group p-2.5 rounded-xl bg-[#07070a] border border-white/[0.08] hover:border-[#ff1717]/65 text-left transition-colors cursor-pointer disabled:opacity-40 flex flex-col gap-1"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold text-white leading-tight truncate">
                  {entry.name}
                </span>
                <Plus className="w-3.5 h-3.5 text-[#ffcc00] shrink-0" />
              </div>
              <span className="text-[10px] text-[#8a8a96] line-clamp-2 leading-snug">
                {entry.description}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Builder Workspace */}
      <div className={`grid grid-cols-1 gap-5 ${viewMode === 'split' ? 'xl:grid-cols-12' : ''}`}>
        {viewMode !== 'preview' && (
          <div className={`space-y-3 ${viewMode === 'split' ? 'xl:col-span-5' : ''}`}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#9a9aa6]">
              Active Blocks ({activeBlocks.length})
            </h3>
            {activeBlocks.length === 0 ? (
              <div className="rounded-2xl bg-[#0e0e12] border border-dashed border-white/15 p-8 text-center text-xs text-[#9a9aa6]">
                No blocks on this page yet. Click any block in the library above to add it.
              </div>
            ) : (
              activeBlocks.map(block => {
                const isOpen = expandedId === block.id;
                return (
                  <div
                    key={block.id}
                    className={`rounded-2xl bg-[#0e0e12] border transition-colors ${
                      isOpen ? 'border-[#ff1717]/60' : 'border-white/[0.08]'
                    }`}
                  >
                    <div className="p-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : block.id)}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="text-xs font-bold text-white truncate flex items-center gap-2">
                          <span>{block.label}</span>
                          {!block.visible && (
                            <span className="text-[10px] text-[#9a9aa6] font-normal">(hidden)</span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#8a8a96]">
                          {block.placement} · M:{block.layout.mobile} T:{block.layout.tablet} D:{block.layout.desktop}
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateBlock(block.id, b => ({ ...b, visible: !b.visible }))}
                          title={block.visible ? 'Hide' : 'Show'}
                          className="p-1.5 rounded hover:bg-white/10 text-[#b8b8c2] cursor-pointer"
                        >
                          {block.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button type="button" onClick={() => moveBlock(block.id, -1)} aria-label="Move up" className="p-1.5 rounded hover:bg-white/10 text-[#b8b8c2] cursor-pointer">
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => moveBlock(block.id, 1)} aria-label="Move down" className="p-1.5 rounded hover:bg-white/10 text-[#b8b8c2] cursor-pointer">
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => duplicateBlock(block.id)} aria-label="Duplicate" className="p-1.5 rounded hover:bg-white/10 text-[#b8b8c2] cursor-pointer">
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => deleteBlock(block.id)} aria-label="Delete" className="p-1.5 rounded hover:bg-[#ff1717]/20 text-[#ff6b6b] cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="px-3.5 pb-4 pt-3 border-t border-white/[0.06] space-y-4">
                        {/* Placement & Responsive Widths */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <div>
                            <label className={labelCls}>Page</label>
                            <select
                              className={inputCls}
                              value={block.placement}
                              onChange={e =>
                                updateBlock(block.id, b => ({ ...b, placement: e.target.value as TabKey }))
                              }
                            >
                              <option value="bio">BioHub</option>
                              <option value="main">Offers</option>
                              <option value="website">Website</option>
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Mobile</label>
                            <select
                              className={inputCls}
                              value={block.layout.mobile}
                              onChange={e =>
                                updateBlock(block.id, b => ({
                                  ...b,
                                  layout: { ...b.layout, mobile: e.target.value as BlockWidthMobile }
                                }))
                              }
                            >
                              <option value="full">Full</option>
                              <option value="half">Half</option>
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Tablet</label>
                            <select
                              className={inputCls}
                              value={block.layout.tablet}
                              onChange={e =>
                                updateBlock(block.id, b => ({
                                  ...b,
                                  layout: { ...b.layout, tablet: e.target.value as BlockWidthWide }
                                }))
                              }
                            >
                              <option value="full">Full</option>
                              <option value="half">Half</option>
                              <option value="third">Third</option>
                            </select>
                          </div>
                          <div>
                            <label className={labelCls}>Desktop</label>
                            <select
                              className={inputCls}
                              value={block.layout.desktop}
                              onChange={e =>
                                updateBlock(block.id, b => ({
                                  ...b,
                                  layout: { ...b.layout, desktop: e.target.value as BlockWidthWide }
                                }))
                              }
                            >
                              <option value="full">Full</option>
                              <option value="half">Half</option>
                              <option value="third">Third</option>
                            </select>
                          </div>
                        </div>

                        <BlockDataEditor
                          block={block}
                          permissions={permissions}
                          renderImagePicker={renderImagePicker}
                          onPatchData={patch =>
                            updateBlock(block.id, b => ({
                              ...b,
                              data: { ...b.data, ...patch }
                            }))
                          }
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {viewMode !== 'edit' && (
          <div className={`space-y-3 ${viewMode === 'split' ? 'xl:col-span-7' : ''}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#9a9aa6]">
                Responsive Preview · {device}
              </h3>
              <span className="text-[11px] text-[#7d7d8a]">
                {device === 'mobile' ? '390px' : device === 'tablet' ? '768px' : 'Full width'}
              </span>
            </div>
            <div className="rounded-3xl bg-[#040406] border border-white/[0.1] p-4 sm:p-5 overflow-x-auto">
              <div className={`mx-auto w-full transition-all duration-300 ${previewFrameWidth}`}>
                {activeBlocks.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#8a8a96]">
                    Add a block to preview responsive mobile, tablet, and desktop layouts.
                  </div>
                ) : (
                  <BlockRenderer
                    blocks={activeBlocks}
                    permissions={permissions}
                    previewDevice={device}
                    isBuilderPreview
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
