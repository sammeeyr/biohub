/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import {
  BIO_TEMPLATES,
  BioTemplateId,
  BioTemplateSpec,
  HUB_CATEGORIES,
  HubCategory
} from './bioTemplates';

interface BioTemplateGalleryProps {
  activeTemplateId: BioTemplateId;
  onApplyLayout: (templateId: BioTemplateId) => void;
  onApplyPreset: (spec: BioTemplateSpec) => void;
}

function TemplateMiniPreview({ spec }: { spec: BioTemplateSpec }) {
  const { bg, surface, accent, accentSoft, text, muted, border } = spec.preview;

  // Ref #1: PortfolioHub Noir ("arik.")
  if (spec.id === 'portfolio-hub') {
    return (
      <div
        className="w-full h-44 rounded-xl p-2.5 flex flex-col justify-between overflow-hidden"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div
          className="flex items-center justify-between px-2 py-1 rounded-[2px]"
          style={{ backgroundColor: '#161513', border: '1px solid rgba(218,197,167,0.16)' }}
        >
          <span className="font-['Playfair_Display'] text-[9px]" style={{ color: accent }}>
            arik.
          </span>
          <span
            className="px-1.5 py-0.5 rounded-[1px] text-[6px] font-bold uppercase tracking-wider"
            style={{ backgroundColor: accent, color: bg }}
          >
            Let&apos;s Talk
          </span>
        </div>

        <div className="flex flex-col items-center justify-center flex-1 py-1">
          <div
            className="w-10 h-10 rounded-full -mb-2.5 opacity-60"
            style={{
              background: 'radial-gradient(circle at 50% 35%, #a1a1aa 0%, #27272a 55%, #0e0e0e 100%)'
            }}
          />
          <div className="font-['Playfair_Display'] text-[13px] leading-[1.02] text-center" style={{ color: accent }}>
            <div>Web Designer</div>
            <div className="italic">&amp; Developer</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {['01', '02', '03'].map(num => (
            <div
              key={num}
              className="rounded-[2px] p-1.5 space-y-1"
              style={{ backgroundColor: surface, border: '1px solid #272522' }}
            >
              <div className="text-[6px] font-mono" style={{ color: muted }}>
                {num}
              </div>
              <div className="h-1 w-full rounded-full" style={{ backgroundColor: text, opacity: 0.72 }} />
              <div className="w-2.5 h-2.5 rounded-full border border-[#dac5a7]/30 flex items-center justify-center">
                <span className="text-[5px]" style={{ color: accent }}>↗</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Ref #2: BusinessHub Gold (Executive Onyx + Grid + WhatsApp Pill)
  if (spec.id === 'business-hub') {
    return (
      <div
        className="w-full h-44 rounded-xl p-2.5 flex flex-col justify-between overflow-hidden"
        style={{
          backgroundColor: bg,
          border: `1px solid ${border}`,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '16px 16px'
        }}
      >
        <div className="flex items-center justify-between">
          <div className="w-3.5 h-3.5 rounded-[2px]" style={{ backgroundColor: accent }} />
          <div className="h-1.5 w-10 rounded-full bg-white/25" />
        </div>

        <div className="grid grid-cols-[1.2fr_0.9fr] gap-2 items-center flex-1 py-1">
          <div className="space-y-1.5">
            <div className="font-['Playfair_Display'] font-bold text-[10.5px] leading-[1.08]">
              <div className="text-white">Build Wealth.</div>
              <div style={{ color: accent }}>Secure Future.</div>
            </div>
            <div className="h-3.5 w-full rounded-[3px]" style={{ backgroundColor: accent }} />
            <div
              className="h-3.5 w-full rounded-full flex items-center px-1.5 gap-1"
              style={{ backgroundColor: accentSoft }}
            >
              <span className="w-2 h-2 rounded-full bg-white shrink-0" />
              <span className="h-1 flex-1 rounded-full bg-white/90" />
            </div>
          </div>

          <div
            className="h-22 rounded-lg overflow-hidden relative flex flex-col justify-end p-1"
            style={{ background: 'linear-gradient(180deg,#cbd5e1 0%,#475569 70%,#0f172a 100%)' }}
          >
            <div className="rounded-[4px] bg-black/80 px-1 py-0.5 space-y-0.5">
              <div className="h-1 w-8 rounded-full" style={{ backgroundColor: accent }} />
              <div className="h-1 w-10 rounded-full bg-white/85" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-1 border-t border-white/[0.1]">
          <div className="text-[7px] font-bold" style={{ color: accent }}>
            DIRECT LINKS
          </div>
          <div className="text-[7px] font-bold" style={{ color: accent }}>
            CORE FOCUS
          </div>
        </div>
      </div>
    );
  }

  // Ref #3: StoreHub Haven ("REXO — DIGITAL HAVEN")
  if (spec.id === 'store-hub') {
    return (
      <div
        className="w-full h-44 rounded-xl p-2 flex flex-col gap-1.5 overflow-hidden"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div
          className="flex-1 rounded-lg p-2 relative overflow-hidden flex flex-col justify-between"
          style={{ background: 'linear-gradient(135deg,#2d2e33 0%,#141519 75%)' }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[6.5px] font-bold tracking-[0.14em] text-white">◆ STORE</span>
            <span className="text-[6px] text-zinc-400">MENU</span>
          </div>
          <div className="space-y-1 relative z-10">
            <span
              className="inline-block px-1.5 py-0.5 rounded-[2px] text-[5.5px] font-bold text-white"
              style={{ backgroundColor: accent }}
            >
              Explore ↗
            </span>
            <div className="font-['Space_Grotesk'] leading-[0.95]">
              <div className="text-[6.5px] text-zinc-300 tracking-wider">DIGITAL</div>
              <div className="text-[13px] font-bold text-white">HAVEN</div>
            </div>
          </div>
          <div
            className="absolute right-2 bottom-2 w-10 h-10 rounded-full blur-md opacity-45"
            style={{ backgroundColor: accent }}
          />
        </div>

        <div className="grid grid-cols-[36px_1fr] gap-1.5 h-11">
          <div
            className="rounded-md p-1 flex flex-col justify-between"
            style={{ backgroundColor: surface, border: `1px solid ${border}` }}
          >
            <div
              className="h-4 rounded-[3px] flex items-center justify-center text-white"
              style={{ backgroundColor: accent }}
            >
              <ArrowRight className="w-2.5 h-2.5" />
            </div>
            <div className="text-[7px] font-bold text-white text-center leading-none">SHOP</div>
          </div>
          <div
            className="rounded-md px-2 py-1.5 flex items-center justify-between"
            style={{ backgroundColor: '#272a36', border: `1px solid ${border}` }}
          >
            <div className="space-y-1 flex-1 min-w-0">
              <div className="h-1.5 w-14 rounded-full bg-white/85" />
              <div className="h-1 w-10 rounded-full" style={{ backgroundColor: accent }} />
            </div>
            <span className="text-[6px] font-bold px-1 py-0.5 rounded-full text-white" style={{ backgroundColor: accent }}>
              20%
            </span>
          </div>
        </div>
      </div>
    );
  }

  // CreatorHub Spotlight
  if (spec.id === 'creator-studio') {
    return (
      <div
        className="w-full h-44 rounded-xl overflow-hidden flex flex-col"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div
          className="h-10 w-full"
          style={{ background: 'linear-gradient(125deg,#2a0d11,#11131a,#2c1e0e)' }}
        />
        <div className="p-2.5 -mt-4 space-y-2 flex-1">
          <div className="flex items-end gap-2">
            <div
              className="w-7 h-7 rounded-lg shrink-0"
              style={{ backgroundColor: '#27272a', boxShadow: `0 0 0 2px ${bg}` }}
            />
            <div className="space-y-1">
              <div className="h-2 w-16 rounded-full" style={{ backgroundColor: text }} />
              <div className="h-1 w-10 rounded-full" style={{ backgroundColor: accentSoft }} />
            </div>
          </div>
          <div className="h-5 w-full rounded-md" style={{ backgroundColor: accent }} />
          <div className="grid grid-cols-2 gap-1.5">
            {[0, 1, 2, 3].map(i => (
              <div
                key={i}
                className="h-8 rounded-lg p-1.5 flex flex-col justify-between"
                style={{ backgroundColor: surface, border: `1px solid ${border}` }}
              >
                <div
                  className="w-2 h-2 rounded-sm"
                  style={{ backgroundColor: i % 2 === 0 ? accent : accentSoft, opacity: 0.85 }}
                />
                <div className="h-1.5 w-10 rounded-full" style={{ backgroundColor: text, opacity: 0.7 }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ServiceHub Atelier
  if (spec.id === 'service-hub') {
    return (
      <div
        className="w-full h-44 rounded-xl overflow-hidden flex flex-col"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div
          className="h-16 w-full flex flex-col justify-end p-2.5"
          style={{ background: 'linear-gradient(180deg,#3d332a 0%,#110f0d 100%)' }}
        >
          <div className="text-[6px] uppercase tracking-widest" style={{ color: accent }}>
            Atelier
          </div>
          <div className="font-['Playfair_Display'] text-[11px] leading-tight" style={{ color: text }}>
            Book a Session
          </div>
        </div>
        <div className="px-2.5 pb-2.5 space-y-1.5 flex-1">
          <div className="h-5 w-full rounded-[4px]" style={{ backgroundColor: accent }} />
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className="flex items-center gap-2 pt-1.5"
              style={{ borderTop: `1px solid ${border}` }}
            >
              <span className="text-[7px] font-mono" style={{ color: accent }}>0{i + 1}</span>
              <div className="h-1.5 flex-1 rounded-full" style={{ backgroundColor: text, opacity: 0.72 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ArtistHub Stage
  if (spec.id === 'artist-hub') {
    return (
      <div
        className="w-full h-44 rounded-xl overflow-hidden flex flex-col"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div
          className="h-16 w-full flex items-end gap-2 p-2.5"
          style={{ background: 'linear-gradient(155deg,#3f1114 0%,#18181b 55%,#09090b 100%)' }}
        >
          <div className="w-7 h-7 rounded-md bg-zinc-800 border border-[#e4d5be]/35 shrink-0" />
          <div className="min-w-0">
            <div className="text-[6px] uppercase tracking-widest font-bold" style={{ color: accent }}>
              Out Now
            </div>
            <div className="font-['Playfair_Display'] italic text-[11px]" style={{ color: accentSoft }}>
              Live Stage
            </div>
          </div>
        </div>
        <div className="px-2.5 pb-2.5 space-y-1.5 flex-1">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className="h-5 w-full rounded-md px-2 flex items-center gap-1.5"
              style={{ backgroundColor: surface, border: `1px solid ${border}` }}
            >
              <span className="text-[6.5px] font-mono font-bold" style={{ color: accent }}>
                0{i + 1}
              </span>
              <div className="h-1.5 flex-1 rounded-full bg-white/75" />
            </div>
          ))}
          <div className="h-5 w-full rounded-md" style={{ backgroundColor: accentSoft }} />
        </div>
      </div>
    );
  }

  if (spec.id === 'editorial-light') {
    return (
      <div
        className="w-full h-44 rounded-xl p-3 flex flex-col justify-between overflow-hidden"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div className="flex items-center gap-2.5 pb-2" style={{ borderBottom: `1px solid ${border}` }}>
          <div className="w-8 h-8 rounded-md shrink-0" style={{ backgroundColor: '#d6d3cb' }} />
          <div className="space-y-1 flex-1 min-w-0">
            <div className="h-2 w-20 rounded-full" style={{ backgroundColor: text }} />
            <div className="h-1.5 w-14 rounded-full" style={{ backgroundColor: muted, opacity: 0.55 }} />
          </div>
        </div>
        <div className="h-6 w-full rounded-md" style={{ backgroundColor: accent }} />
        <div className="space-y-1.5">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className="flex items-center gap-2 pt-1.5"
              style={{ borderTop: `1px solid ${border}` }}
            >
              <span className="text-[8px] font-mono" style={{ color: muted }}>0{i + 1}</span>
              <div className="h-1.5 flex-1 rounded-full" style={{ backgroundColor: text, opacity: 0.72 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (spec.id === 'cobalt-glass') {
    return (
      <div
        className="w-full h-44 rounded-xl p-3 flex flex-col items-center justify-between"
        style={{
          background: 'linear-gradient(165deg,#0c1c3e 0%,#071022 65%)',
          border: `1px solid ${border}`
        }}
      >
        <div className="flex flex-col items-center gap-1.5">
          <div
            className="w-8 h-8 rounded-full"
            style={{ backgroundColor: '#1e3a8a', boxShadow: `0 0 0 2px ${accentSoft}` }}
          />
          <div className="h-2 w-16 rounded-full" style={{ backgroundColor: text }} />
        </div>
        <div
          className="h-6 w-full rounded-lg"
          style={{ background: `linear-gradient(90deg,${accent},${accentSoft})` }}
        />
        <div className="w-full space-y-1.5">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className="h-5 w-full rounded-lg"
              style={{ backgroundColor: surface, border: `1px solid ${border}` }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (spec.id === 'merchant-store') {
    return (
      <div
        className="w-full h-44 rounded-xl p-3 flex flex-col justify-between"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div className="flex flex-col items-center gap-1">
          <div
            className="w-7 h-7 rounded-full"
            style={{ backgroundColor: '#e4e4e7', boxShadow: `0 0 0 1.5px ${accent}` }}
          />
          <div className="h-1.5 w-16 rounded-full" style={{ backgroundColor: text }} />
        </div>
        <div
          className="h-9 w-full rounded-lg p-2 flex items-center gap-2"
          style={{ backgroundColor: '#111114' }}
        >
          <div className="w-5 h-5 rounded-md shrink-0" style={{ backgroundColor: '#27272a' }} />
          <div className="space-y-1 flex-1">
            <div className="h-1 w-8 rounded-full" style={{ backgroundColor: accentSoft }} />
            <div className="h-1.5 w-14 rounded-full bg-white/90" />
          </div>
        </div>
        <div className="space-y-1">
          {[0, 1].map(i => (
            <div
              key={i}
              className="h-4 w-full rounded-md"
              style={{ backgroundColor: '#f4f4f5', border: `1px solid ${border}` }}
            />
          ))}
        </div>
        <div className="h-5 w-full rounded-md" style={{ backgroundColor: accent }} />
      </div>
    );
  }

  if (spec.id === 'emerald-wellness') {
    return (
      <div
        className="w-full h-44 rounded-xl p-3 flex flex-col items-center justify-between"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div className="flex flex-col items-center gap-1.5">
          <div className="w-8 h-8 rounded-xl" style={{ backgroundColor: '#cfe0d3', border: `1.5px solid ${border}` }} />
          <div className="h-2 w-18 rounded-full" style={{ backgroundColor: text }} />
        </div>
        <div className="h-6 w-full rounded-full" style={{ backgroundColor: accent }} />
        <div className="w-full space-y-1.5">
          {[0, 1, 2].map(i => (
            <div key={i} className="h-5 w-full rounded-xl" style={{ backgroundColor: surface, border: `1px solid ${border}` }} />
          ))}
        </div>
      </div>
    );
  }

  if (spec.id === 'botanical-spa') {
    return (
      <div
        className="w-full h-44 rounded-xl p-3 flex flex-col items-center justify-between"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div className="flex flex-col items-center gap-1">
          <div
            className="w-9 h-11 rounded-t-full rounded-b-md"
            style={{ backgroundColor: '#e4ddd1', border: `1px solid ${border}` }}
          />
          <div className="h-2 w-20 rounded-full" style={{ backgroundColor: text, opacity: 0.85 }} />
        </div>
        <div className="h-5 w-full rounded-full" style={{ backgroundColor: accent }} />
        <div className="w-full divide-y" style={{ borderColor: border }}>
          {['01', '02', '03'].map(num => (
            <div key={num} className="py-1 flex items-center gap-2" style={{ borderColor: border }}>
              <span className="text-[7px] italic font-serif" style={{ color: accent }}>{num}</span>
              <div className="h-1.5 flex-1 rounded-full" style={{ backgroundColor: text, opacity: 0.25 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (spec.id === 'clinical-care') {
    return (
      <div
        className="w-full h-44 rounded-xl p-3 flex flex-col items-center justify-between"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div className="flex flex-col items-center gap-1">
          <div className="w-9 h-9 rounded-lg" style={{ backgroundColor: '#dcecee', border: `1.5px solid ${border}` }} />
          <div className="h-2 w-20 rounded-full" style={{ backgroundColor: text }} />
          <div className="text-[6px]" style={{ color: muted }}>In-clinic · Telehealth</div>
        </div>
        <div className="h-5 w-full rounded-lg" style={{ backgroundColor: accent }} />
        <div className="w-full space-y-1.5">
          {[0, 1].map(i => (
            <div key={i} className="h-5 w-full rounded-lg" style={{ backgroundColor: surface, border: `1px solid ${border}` }} />
          ))}
        </div>
      </div>
    );
  }

  if (spec.id === 'optometry-studio') {
    return (
      <div
        className="w-full h-44 rounded-xl p-3 flex flex-col items-center justify-between"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div className="flex flex-col items-center gap-1.5">
          <div
            className="w-11 h-11 rounded-full flex items-center justify-center"
            style={{ border: `1px solid ${border}` }}
          >
            <div className="w-8 h-8 rounded-full" style={{ backgroundColor: '#dfd9ce', border: `1px solid ${accent}` }} />
          </div>
          <div className="h-2 w-20 rounded-full" style={{ backgroundColor: text }} />
        </div>
        <div className="h-5 w-full rounded-full" style={{ backgroundColor: accent }} />
        <div className="w-full divide-y" style={{ borderColor: border }}>
          {[0, 1, 2].map(i => (
            <div key={i} className="py-1 flex items-center justify-between" style={{ borderColor: border }}>
              <div className="h-1.5 w-20 rounded-full" style={{ backgroundColor: text, opacity: 0.35 }} />
              <span className="text-[6px]" style={{ color: accent }}>↗</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (spec.id === 'herbal-apothecary') {
    return (
      <div
        className="w-full h-44 rounded-xl p-3 flex flex-col items-center justify-between"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div className="flex flex-col items-center gap-1">
          <div
            className="w-9 h-11 rounded-t-full rounded-b-sm"
            style={{ backgroundColor: surface, border: `1px solid ${accent}` }}
          />
          <div className="h-2 w-20 rounded-full" style={{ backgroundColor: text }} />
        </div>
        <div className="h-5 w-full rounded-full" style={{ backgroundColor: accent }} />
        <div className="w-full divide-y" style={{ borderColor: border }}>
          {['i.', 'ii.', 'iii.'].map(num => (
            <div key={num} className="py-1 flex items-center gap-2" style={{ borderColor: border }}>
              <span className="text-[7px] italic font-serif" style={{ color: accent }}>{num}</span>
              <div className="h-1.5 flex-1 rounded-full" style={{ backgroundColor: text, opacity: 0.32 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (spec.id === 'dental-studio') {
    return (
      <div
        className="w-full h-44 rounded-xl p-3 flex flex-col items-center justify-between"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div className="flex flex-col items-center gap-1.5">
          <div
            className="w-10 h-10 rounded-full"
            style={{ backgroundColor: '#e2efed', border: `2px solid ${surface}`, boxShadow: `0 0 0 1px ${border}` }}
          />
          <div className="h-2 w-20 rounded-full" style={{ backgroundColor: text }} />
        </div>
        <div className="h-5 w-full rounded-full" style={{ backgroundColor: accent }} />
        <div className="w-full space-y-1.5">
          {[0, 1, 2].map(i => (
            <div key={i} className="h-4.5 w-full rounded-lg" style={{ backgroundColor: surface, border: `1px solid ${border}` }} />
          ))}
        </div>
      </div>
    );
  }

  if (spec.id === 'body-beauty') {
    return (
      <div
        className="w-full h-44 rounded-xl p-3 flex flex-col items-center justify-between"
        style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      >
        <div className="flex flex-col items-center gap-1">
          <div
            className="w-8 h-11 rounded-full"
            style={{ backgroundColor: '#e6d6d2', border: `1px solid ${accent}` }}
          />
          <div className="h-2 w-20 rounded-full" style={{ backgroundColor: text }} />
        </div>
        <div className="h-5 w-full rounded-full" style={{ backgroundColor: accent }} />
        <div className="w-full space-y-1.5">
          {[0, 1].map(i => (
            <div key={i} className="h-5 w-full rounded-xl" style={{ backgroundColor: surface, border: `1px solid ${border}` }} />
          ))}
        </div>
      </div>
    );
  }

  if (spec.id === 'synth-media') {
    return (
      <div
        className="w-full h-44 rounded-xl p-3 flex flex-col justify-between"
        style={{
          background: 'linear-gradient(170deg,#1a1030 0%,#120d1d 60%)',
          border: `1px solid ${border}`
        }}
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg" style={{ backgroundColor: '#2e1065', boxShadow: `0 0 0 1.5px ${accent}` }} />
          <div className="h-2 w-16 rounded-full" style={{ backgroundColor: text }} />
        </div>
        <div
          className="h-8 w-full rounded-lg p-1.5 flex items-center gap-2"
          style={{ background: 'linear-gradient(100deg,rgba(168,85,247,0.35),rgba(236,72,153,0.28))' }}
        >
          <div className="w-5 h-5 rounded-md bg-purple-950/90" />
          <div className="h-1.5 w-16 rounded-full bg-white/90" />
        </div>
        <div className="space-y-1.5">
          {[0, 1].map(i => (
            <div key={i} className="h-5 w-full rounded-lg" style={{ backgroundColor: surface, border: `1px solid ${border}` }} />
          ))}
        </div>
        <div className="h-5 w-full rounded-lg" style={{ background: `linear-gradient(90deg,${accent},${accentSoft})` }} />
      </div>
    );
  }

  // Default: obsidian-pro
  return (
    <div
      className="w-full h-44 rounded-xl p-3 flex flex-col items-center justify-between"
      style={{ backgroundColor: bg, border: `1px solid ${border}` }}
    >
      <div className="flex flex-col items-center gap-1.5">
        <div
          className="w-8 h-8 rounded-full"
          style={{
            backgroundColor: '#18181f',
            boxShadow: `0 0 0 2px ${accent}, 0 0 10px rgba(255,204,0,0.45)`
          }}
        />
        <div className="h-2 w-18 rounded-full" style={{ backgroundColor: text }} />
      </div>
      <div
        className="h-6 w-full rounded-full"
        style={{ background: `linear-gradient(90deg,${accent},#ff4d17)` }}
      />
      <div className="w-full space-y-1.5">
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="h-5 w-full rounded-full"
            style={{ backgroundColor: surface, border: `1px solid ${border}` }}
          />
        ))}
      </div>
    </div>
  );
}

export default function BioTemplateGallery({
  activeTemplateId,
  onApplyLayout,
  onApplyPreset
}: BioTemplateGalleryProps) {
  const [selectedHub, setSelectedHub] = useState<'All' | HubCategory>('All');

  const activeCategoryMeta =
    selectedHub === 'All'
      ? null
      : HUB_CATEGORIES.find(cat => cat.id === selectedHub) ?? null;

  const filteredTemplates =
    selectedHub === 'All'
      ? BIO_TEMPLATES
      : BIO_TEMPLATES.filter(t => t.hub === selectedHub);

  return (
    <div className="rounded-xl bg-[#0e0e13] border border-white/[0.08] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-['Space_Grotesk'] text-base font-semibold text-white">
            Link in Bio templates
          </h2>
          <p className="text-xs text-[#9a9aa6] mt-0.5">
            Browse by Hub category. Switch layouts while keeping your links, or load a template as-is.
          </p>
        </div>
        <span className="text-xs text-[#8a8a96] tabular-nums">
          {filteredTemplates.length} of {BIO_TEMPLATES.length} templates
        </span>
      </div>

      {/* Hub Category Filter Bar */}
      <div className="space-y-2.5">
        <div
          role="tablist"
          aria-label="Filter templates by Hub category"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar border-b border-white/[0.08]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedHub === 'All'}
            onClick={() => setSelectedHub('All')}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 -mb-[1px] transition-colors cursor-pointer ${
              selectedHub === 'All'
                ? 'border-[#ff1717] text-white'
                : 'border-transparent text-[#9a9aa6] hover:text-white'
            }`}
          >
            All ({BIO_TEMPLATES.length})
          </button>
          {HUB_CATEGORIES.map(hub => {
            const count = BIO_TEMPLATES.filter(t => t.hub === hub.id).length;
            const isSelected = selectedHub === hub.id;
            return (
              <button
                key={hub.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedHub(hub.id)}
                className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 -mb-[1px] transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#ff1717] text-white'
                    : 'border-transparent text-[#9a9aa6] hover:text-white'
                }`}
              >
                {hub.label} ({count})
              </button>
            );
          })}
        </div>

        {activeCategoryMeta && (
          <p className="text-xs text-[#a8a8b5]">
            <span className="font-semibold text-white">{activeCategoryMeta.label}</span>
            {' — '}
            <span>{activeCategoryMeta.audience}.</span>{' '}
            <span className="text-[#8a8a96]">{activeCategoryMeta.summary}</span>
          </p>
        )}
      </div>

      {/* Template Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTemplates.map(spec => {
          const isActive = activeTemplateId === spec.id;
          return (
            <div
              key={spec.id}
              className={`rounded-xl p-3.5 flex flex-col gap-3 border transition-colors ${
                isActive
                  ? 'bg-[#150c0d] border-[#ff1717]/65'
                  : 'bg-[#09090d] border-white/[0.08] hover:border-white/[0.18]'
              }`}
            >
              <TemplateMiniPreview spec={spec} />

              <div className="space-y-1 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white truncate">{spec.name}</h3>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300 shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#b4a89a] font-medium">
                  {spec.hub} · <span className="font-normal text-[#8a8a96]">{spec.category}</span>
                </p>
                <p className="text-xs text-[#a8a8b5] leading-relaxed">{spec.summary}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onApplyLayout(spec.id)}
                  className={`py-2 px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#ff1717]/20 border-[#ff1717]/50 text-white'
                      : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.1] text-white'
                  }`}
                >
                  {isActive ? 'Using layout' : 'Use layout'}
                </button>
                <button
                  type="button"
                  onClick={() => onApplyPreset(spec)}
                  className="py-2 px-2.5 rounded-lg text-xs font-medium bg-white/[0.08] hover:bg-[#ff1717] text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Use as-is
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
