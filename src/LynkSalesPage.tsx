/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Crown,
  Minus,
  X
} from 'lucide-react';
import heroMockup from './assets/images/lynk_hero_mockup_1798164781726.jpg';
import templatesShowcase from './assets/images/lynk_templates_showcase_1798164780898.jpg';
import qrStudioMockup from './assets/images/lynk_qr_studio_mockup_1798164783207.jpg';
import adminDashboardMockup from './assets/images/lynk_admin_dashboard_mockup_1798164783911.jpg';
import { BioHubIcon, BioHubWordmark } from './BioHubLogo';
import { BIO_TEMPLATES, BioTemplateId } from './bioTemplates';
import type { SiteConfig } from './siteConfig';

interface LynkSalesPageProps {
  config: SiteConfig;
  isSignedIn: boolean;
  isPaidUser: boolean;
  enabledTabs: ('bio' | 'main' | 'website')[];
  onClaimHandle: (handle: string) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onNavigateTab: (tab: 'bio' | 'main' | 'website') => void;
  onBack: () => void;
}

const SALES_FAQS = [
  {
    q: 'Is LynK free to start?',
    a: 'Yes. You can create a free account with Google or email, build your link in bio page with our ready layouts, and download print-ready QR codes at no cost.'
  },
  {
    q: 'Do I have to change my bio link when I update my page?',
    a: 'No. Your LynK link stays the same across Instagram, TikTok, WhatsApp, and print materials. Any edits you publish show up immediately.'
  },
  {
    q: 'Where does my custom logo and brand theme apply?',
    a: 'On Pro accounts, your custom logo and matched color theme apply to your Website and Offers pages. Your LynK Link in Bio page always keeps the clean default LynK look.'
  },
  {
    q: 'Can I share my LynK page offline with a QR code?',
    a: 'Yes. Your LynK dashboard includes a built-in QR code generator with custom presets, contrast checks, and PNG or SVG downloads ready for flyers, cards, and packaging.'
  },
  {
    q: 'Can I sell digital products or collect client leads?',
    a: 'Yes. Add offers with direct checkout links, build booking and contact forms using our content blocks, and review every inquiry, subscriber, and booking inside one inbox.'
  },
  {
    q: 'How do I upgrade my account to Pro?',
    a: 'Sign in with a verified account, open your Account page, and click Request Pro upgrade. Our team reviews your request and activates your Pro features automatically.'
  }
];

const FEATURE_BLOCKS = [
  'Lead forms',
  'Booking requests',
  'Newsletter signup',
  'WhatsApp button',
  'Pricing table',
  'Offer spotlight',
  'Video embed',
  'FAQ accordion',
  'Testimonials',
  'Image gallery',
  'Feature list',
  'Countdown timer'
];

const COMPARISON_ROWS: Array<{
  feature: string;
  lynk: string;
  typical: string;
  typicalHas: 'none' | 'partial';
}> = [
  {
    feature: 'All-in-one presence',
    lynk: 'Link in bio + Offers + Full website',
    typical: 'Single link list only',
    typicalHas: 'partial'
  },
  {
    feature: 'Switchable page layouts',
    lynk: `${BIO_TEMPLATES.length} ready layouts, zero rebuilding`,
    typical: 'Basic button themes',
    typicalHas: 'partial'
  },
  {
    feature: 'Built-in QR code studio',
    lynk: 'PNG & SVG export, contrast check, center mark',
    typical: 'Basic download or external tool',
    typicalHas: 'partial'
  },
  {
    feature: 'Interactive content blocks',
    lynk: '25+ forms, bookings, video, FAQs & pricing',
    typical: 'Paid add-ons or embeds only',
    typicalHas: 'none'
  },
  {
    feature: 'Brand logo & auto-theme',
    lynk: 'Custom logo + matched palette on Website & Offers',
    typical: 'Manual color picking per link',
    typicalHas: 'partial'
  },
  {
    feature: 'Member accounts & inbox',
    lynk: 'Google & email sign-in, Free/Pro plans, private inbox',
    typical: 'No unified lead & member inbox',
    typicalHas: 'none'
  },
  {
    feature: 'Core publishing & QR cost',
    lynk: '$0 free forever plan',
    typical: 'Often locked behind monthly tiers',
    typicalHas: 'none'
  }
];

const WHY_2027_PILLARS = [
  {
    number: '01',
    title: 'Built beyond a list of buttons',
    desc: 'In 2027, social followers expect to browse offers, book a call, or read your full website without bouncing across five separate tools.'
  },
  {
    number: '02',
    title: 'Ready for print, mobile, and offline',
    desc: 'Every page ships with a contrast-checked QR code studio exporting sharp PNG and lossless SVG files for cards, booths, and packaging.'
  },
  {
    number: '03',
    title: 'Direct leads you actually own',
    desc: 'Every form inquiry, booking request, and newsletter signup lands directly in your private inbox.'
  }
];

export default function LynkSalesPage({
  config,
  isSignedIn,
  isPaidUser,
  enabledTabs,
  onClaimHandle,
  onOpenAuth,
  onNavigateTab,
  onBack
}: LynkSalesPageProps) {
  const [handleInput, setHandleInput] = useState('');
  const [previewTemplateId, setPreviewTemplateId] = useState<BioTemplateId>(
    config.bio.templateId || 'obsidian-pro'
  );
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showStickyCta, setShowStickyCta] = useState(false);
  const [stickyDismissed, setStickyDismissed] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowStickyCta(window.scrollY > 420);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showcasedTemplates = useMemo(() => {
    const ids: BioTemplateId[] = ['obsidian-pro', 'portfolio-hub', 'store-hub', 'editorial-light'];
    return ids
      .map(id => BIO_TEMPLATES.find(t => t.id === id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, []);

  const activeShowcase =
    showcasedTemplates.find(t => t.id === previewTemplateId) || showcasedTemplates[0];

  const sanitizeHandle = (raw: string) =>
    raw
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '')
      .slice(0, 32);

  const handleClaimSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    onClaimHandle(sanitizeHandle(handleInput));
  };

  const realOffers = config.masterkit.offers.slice(0, 3);
  const activeHandleLabel = handleInput ? `lynk.bio/${handleInput}` : 'lynk.bio/yourname';

  return (
    <div className="min-h-screen bg-[#060609] text-white font-['Instrument_Sans',system-ui,sans-serif] antialiased selection:bg-[#ff1717] selection:text-white flex flex-col">
      {/* Subtle Ambient Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-36 left-1/4 w-[620px] h-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,23,23,0.16)_0%,transparent_70%)] blur-3xl" />
        <div className="absolute top-[40%] -right-40 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,rgba(255,190,40,0.06)_0%,transparent_70%)] blur-3xl" />
      </div>

      {/* ==================== STANDALONE 3-ZONE TOP BAR ==================== */}
      <header className="sticky top-0 z-50 bg-[#060609]/85 backdrop-blur-xl border-b border-white/[0.07]">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to LynK links"
            className="flex items-center gap-2 cursor-pointer focus:outline-none whitespace-nowrap shrink-0"
          >
            <BioHubWordmark size="sm" withIcon forceDefault />
          </button>

          {/* Zone 2: Single-line Nav Links */}
          <nav
            aria-label="Sales page sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#b4b4c0]"
          >
            <a href="#features" className="hover:text-white transition-colors whitespace-nowrap">
              Features
            </a>
            <a href="#why-lynk" className="hover:text-white transition-colors whitespace-nowrap">
              Why LynK
            </a>
            <a href="#pricing" className="hover:text-white transition-colors whitespace-nowrap">
              Pricing
            </a>
            <a href="#faq" className="hover:text-white transition-colors whitespace-nowrap">
              FAQ
            </a>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-[#9a9aa6] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Live links</span>
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBack}
              className="md:hidden inline-flex items-center gap-1 text-xs font-medium text-[#b4b4c0] hover:text-white whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Links</span>
            </button>
            <button
              type="button"
              onClick={() => handleClaimSubmit()}
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isSignedIn ? 'Open account' : 'Claim free link'}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* ==================== 1. HERO + MOCKUP ==================== */}
        <section className="max-w-[1180px] mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <h1 className="font-['Bricolage_Grotesque',sans-serif] font-extrabold text-[clamp(2.5rem,5.4vw,4.35rem)] leading-[1.03] tracking-[-0.035em] text-white text-balance">
              One link for everything you share, book, and sell.
            </h1>

            <p className="text-base sm:text-lg text-[#b2b2be] leading-relaxed max-w-2xl mx-auto">
              LynK turns your single bio link into a complete creator and business hub — with
              switchable layouts, offers, lead forms, and print-ready QR codes.
            </p>

            {/* Claim Handle Bar */}
            <form
              onSubmit={handleClaimSubmit}
              className="w-full max-w-[520px] mx-auto pt-2"
              aria-label="Claim your LynK handle"
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-1.5 rounded-2xl bg-[#0e0e14] border border-white/[0.13] focus-within:border-[#ff1717]/75 transition-colors">
                <div className="flex items-center flex-1 min-w-0 px-3.5 py-2 sm:py-0">
                  <span className="text-sm font-medium text-[#8a8a96] select-none shrink-0">
                    lynk.bio/
                  </span>
                  <input
                    type="text"
                    value={handleInput}
                    onChange={e => setHandleInput(sanitizeHandle(e.target.value))}
                    placeholder="yourname"
                    aria-label="Your LynK handle"
                    className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] font-medium text-white placeholder:text-[#5c5c69] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{isSignedIn ? 'Open account' : 'Claim free link'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
              <p className="mt-3 text-xs text-[#8a8a96]">
                Free forever core · Google or email sign-in · Update your page anytime
              </p>
            </form>
          </div>

          {/* Primary Hero Product Mockup */}
          <div className="mt-12 sm:mt-14 max-w-[1040px] mx-auto">
            <div className="relative rounded-2xl overflow-hidden border border-white/[0.09] bg-[#0a0a0f] aspect-[16/9]">
              <img
                src={heroMockup}
                alt="LynK link in bio mobile page and companion tablet view in dark obsidian and crimson finish"
                className="w-full h-full object-cover object-center"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          {/* Clean 4-Column Product Facts Row */}
          <div className="mt-12 pt-8 border-t border-white/[0.08] grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 max-w-[1040px] mx-auto">
            <div>
              <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-bold text-white tabular-nums">
                {BIO_TEMPLATES.length}
              </div>
              <p className="text-xs sm:text-sm text-[#9a9aa6] mt-1">Ready page layouts</p>
            </div>
            <div>
              <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-bold text-white tabular-nums">
                25+
              </div>
              <p className="text-xs sm:text-sm text-[#9a9aa6] mt-1">Editable content blocks</p>
            </div>
            <div>
              <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-bold text-white">
                PNG &amp; SVG
              </div>
              <p className="text-xs sm:text-sm text-[#9a9aa6] mt-1">Built-in QR exports</p>
            </div>
            <div>
              <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-bold text-white tabular-nums">
                $0
              </div>
              <p className="text-xs sm:text-sm text-[#9a9aa6] mt-1">Free plan to publish</p>
            </div>
          </div>
        </section>

        {/* ==================== 2. WHY LYNK IS THE BEST IN 2027 ==================== */}
        <section
          id="why-lynk"
          className="border-t border-white/[0.07] bg-[#09090e] py-16 sm:py-24"
        >
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-14">
            <div className="max-w-2xl space-y-3">
              <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-[-0.03em] leading-[1.08] text-white text-balance">
                Why LynK is the best link in bio in 2027
              </h2>
              <p className="text-base text-[#a1a1ad] leading-relaxed">
                Most bio tools stop at stacked links and push essentials behind extra subscriptions.
                LynK puts your links, offers, website, QR codes, and inbox in one place.
              </p>
            </div>

            {/* 3 Core Pillars */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {WHY_2027_PILLARS.map(pillar => (
                <div key={pillar.number} className="space-y-3 pt-5 border-t border-white/[0.12]">
                  <div className="font-['Bricolage_Grotesque',sans-serif] text-sm font-bold text-[#ff3b3b] tabular-nums">
                    {pillar.number}
                  </div>
                  <h3 className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#a1a1ad] leading-relaxed">{pillar.desc}</p>
                </div>
              ))}
            </div>

            {/* Comparison Table: LynK vs Typical Link-in-Bio Tools */}
            <div className="rounded-2xl border border-white/[0.09] bg-[#0c0c12] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <thead>
                    <tr className="border-b border-white/[0.09] bg-white/[0.02]">
                      <th className="py-4 px-6 text-xs font-semibold uppercase tracking-[0.08em] text-[#8a8a96] w-[28%]">
                        Capability
                      </th>
                      <th className="py-4 px-6 text-sm font-bold text-white w-[38%]">
                        <span className="inline-flex items-center gap-2">
                          <BioHubIcon variant="color" forceDefault className="w-5 h-5" />
                          <span>LynK</span>
                        </span>
                      </th>
                      <th className="py-4 px-6 text-xs font-semibold uppercase tracking-[0.08em] text-[#8a8a96] w-[34%]">
                        Typical link-in-bio tools
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07] text-sm">
                    {COMPARISON_ROWS.map(row => (
                      <tr key={row.feature}>
                        <td className="py-4 px-6 font-medium text-[#d4d4df]">{row.feature}</td>
                        <td className="py-4 px-6 text-white bg-[#ff1717]/[0.04]">
                          <span className="inline-flex items-start gap-2.5">
                            <Check className="w-4 h-4 text-[#ff3b3b] shrink-0 mt-0.5" />
                            <span>{row.lynk}</span>
                          </span>
                        </td>
                        <td className="py-4 px-6 text-[#8f8f9b]">
                          <span className="inline-flex items-start gap-2.5">
                            <Minus className="w-4 h-4 text-[#5a5a66] shrink-0 mt-0.5" />
                            <span>{row.typical}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 3. VISUAL MOCKUP SHOWCASE: TEMPLATES ==================== */}
        <section
          id="features"
          className="border-t border-white/[0.07] py-16 sm:py-24"
        >
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-xl space-y-3">
                <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white text-balance">
                  Switch layouts without rebuilding your links
                </h2>
                <p className="text-base text-[#a1a1ad] leading-relaxed">
                  Choose from {BIO_TEMPLATES.length} crafted styles for creators, freelancers,
                  storefronts, and service brands. Your links, socials, and featured offer stay
                  intact when you switch.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Preview LynK layout palettes"
                className="flex flex-wrap gap-1.5"
              >
                {showcasedTemplates.map(tpl => {
                  const active = activeShowcase?.id === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPreviewTemplateId(tpl.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#0b0b0f]'
                          : 'bg-white/[0.06] text-[#b4b4c0] hover:bg-white/[0.12] hover:text-white'
                      }`}
                    >
                      {tpl.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-white/[0.09] bg-[#0a0a0f] aspect-[16/9]">
                <img
                  src={templatesShowcase}
                  alt="Three smartphones displaying different LynK templates including editorial light, dark obsidian creator hub, and ivory storefront"
                  className="w-full h-full object-cover object-center"
                  referrerPolicy="no-referrer"
                />
              </div>

              {activeShowcase && (
                <div
                  className="lg:col-span-4 rounded-2xl p-6 sm:p-7 border border-white/[0.1] flex flex-col justify-between gap-6 transition-colors"
                  style={{
                    backgroundColor: activeShowcase.preview.bg,
                    color: activeShowcase.preview.text
                  }}
                >
                  <div className="space-y-2.5">
                    <div
                      className="text-xs font-semibold"
                      style={{ color: activeShowcase.preview.accent }}
                    >
                      {activeShowcase.hub} · {activeShowcase.category}
                    </div>
                    <h3 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold">
                      {activeShowcase.name}
                    </h3>
                    <p
                      className="text-sm leading-relaxed"
                      style={{ color: activeShowcase.preview.muted }}
                    >
                      {activeShowcase.summary}
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="w-9 h-9 rounded-lg border border-black/15"
                        style={{ backgroundColor: activeShowcase.preview.surface }}
                      />
                      <span
                        aria-hidden="true"
                        className="w-9 h-9 rounded-lg border border-black/15"
                        style={{ backgroundColor: activeShowcase.preview.accent }}
                      />
                      <span
                        aria-hidden="true"
                        className="w-9 h-9 rounded-lg border border-black/15"
                        style={{ backgroundColor: activeShowcase.preview.accentSoft }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={onBack}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer hover:opacity-80 transition-opacity"
                      style={{ color: activeShowcase.preview.accent }}
                    >
                      <span>Open live LynK page</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ==================== 4. QR STUDIO MOCKUP ==================== */}
        <section className="border-t border-white/[0.07] bg-[#09090e] py-16 sm:py-24">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-white/[0.09] bg-[#0d0d13] aspect-[4/3]">
              <img
                src={qrStudioMockup}
                alt="Printed matte-white LynK QR card beside a smartphone showing a matching scannable QR code with a red chain-link emblem"
                className="w-full h-full object-cover object-center"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white text-balance">
                  Turn offline traffic into instant page visits
                </h2>
                <p className="text-base text-[#a1a1ad] leading-relaxed">
                  Every LynK workspace includes a built-in QR code studio. Customize presets,
                  verify scan contrast before printing, and export crisp PNG or SVG files ready for
                  business cards, flyers, packaging, and event booths.
                </p>
              </div>

              <ul className="space-y-3 text-sm text-[#d4d4df] pt-2 border-t border-white/[0.08]">
                {[
                  'Branded card or plain matrix exports up to 2048 px PNG',
                  'Lossless SVG files built for commercial print runs',
                  'Automatic contrast check and optional center LynK mark',
                  'Instant mobile copy and native share controls'
                ].map(item => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#ff3b3b] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ==================== 5. DASHBOARD, OFFERS & BLOCKS ==================== */}
        <section className="border-t border-white/[0.07] py-16 sm:py-24">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="order-2 lg:order-1 lg:col-span-5 space-y-6">
                <div className="space-y-3">
                  <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white text-balance">
                    Manage links, offers, and leads in one clean workspace
                  </h2>
                  <p className="text-base text-[#a1a1ad] leading-relaxed">
                    Edit your bio links, publish offers with direct checkout links, manage Free and
                    Pro members, and reply to every inquiry from a single dashboard.
                  </p>
                </div>

                {realOffers.length > 0 && (
                  <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                    {realOffers.map(offer => (
                      <div
                        key={offer.id}
                        className="py-3 flex items-center justify-between gap-3 text-sm"
                      >
                        <span className="text-[#e8e8f0] font-medium truncate">{offer.title}</span>
                        <span className="font-['Bricolage_Grotesque',sans-serif] font-bold text-white tabular-nums shrink-0">
                          {offer.price}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {enabledTabs.includes('main') && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('main')}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#ff4d4d] hover:text-white transition-colors cursor-pointer"
                  >
                    <span>Browse live {config.masterkit.tabLabel?.trim() || 'Offers'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="order-1 lg:order-2 lg:col-span-7 rounded-2xl overflow-hidden border border-white/[0.09] bg-[#0a0a0f] aspect-[16/9]">
                <img
                  src={adminDashboardMockup}
                  alt="Space-black laptop displaying the LynK dark-mode workspace dashboard with navigation sidebar, KPI cards, and lead rows"
                  className="w-full h-full object-cover object-center"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            {/* Modular Blocks + Pro Branding */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4">
              <div className="lg:col-span-7 rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-6 sm:p-8 space-y-5">
                <div className="space-y-2">
                  <h3 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
                    Drop in working blocks without touching code
                  </h3>
                  <p className="text-sm text-[#a1a1ad] leading-relaxed">
                    Add interactive forms, bookings, media embeds, and pricing sections to your
                    LynK page, Offers page, or full website and reorder them anytime.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2.5 pt-4 border-t border-white/[0.07] text-sm text-[#d4d4df]">
                  {FEATURE_BLOCKS.map(label => (
                    <div key={label} className="flex items-center gap-2 truncate">
                      <Check className="w-3.5 h-3.5 text-[#ff3b3b] shrink-0" />
                      <span className="truncate">{label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <h3 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
                    Your brand colors on Website &amp; Offers
                  </h3>
                  <p className="text-sm text-[#a1a1ad] leading-relaxed">
                    Pro accounts can upload a custom logo and choose in one click: inherit its
                    colors across your Website and Offers pages, or update only the logo and keep
                    the default theme. Your Link in Bio page always stays clean and unchanged.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAuth(isSignedIn ? 'login' : 'signup')}
                  className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-[#ff4d4d] transition-colors cursor-pointer"
                >
                  <span>{isPaidUser ? 'Manage brand settings' : 'Start free and upgrade anytime'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 6. REAL APP SCREENSHOTS ==================== */}
        <section className="border-t border-white/[0.07] bg-[#09090e] py-16 sm:py-24">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-3">
              <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white">
                Built from real live pages
              </h2>
              <p className="text-base text-[#a1a1ad] leading-relaxed">
                Explore the live Link in Bio card and connected editorial website running right
                inside this workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-white/[0.09] bg-[#0d0d13] overflow-hidden flex flex-col">
                <div className="aspect-[16/10] overflow-hidden bg-[#060609]">
                  <img
                    src="/assets/portfolio/linkhub.png"
                    alt="Screenshot of the live dark obsidian LynK link in bio page"
                    className="w-full h-full object-cover object-top"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-5 flex items-center justify-between gap-4 border-t border-white/[0.07]">
                  <div className="min-w-0">
                    <div className="font-['Bricolage_Grotesque',sans-serif] font-bold text-white truncate">
                      Link in Bio
                    </div>
                    <p className="text-xs text-[#9a9aa6] truncate">
                      Fast mobile action hub with social links &amp; featured offer
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onBack}
                    className="text-xs font-semibold text-[#ff4d4d] hover:text-white transition-colors whitespace-nowrap cursor-pointer shrink-0"
                  >
                    View live
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.09] bg-[#0d0d13] overflow-hidden flex flex-col">
                <div className="aspect-[16/10] overflow-hidden bg-[#fffdf7]">
                  <img
                    src="/assets/aistudio/Screenshot_2026-12-22_at_15.45.54_02d73749.png"
                    alt="Screenshot of a live light editorial website powered by the same workspace"
                    className="w-full h-full object-cover object-top"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-5 flex items-center justify-between gap-4 border-t border-white/[0.07]">
                  <div className="min-w-0">
                    <div className="font-['Bricolage_Grotesque',sans-serif] font-bold text-white truncate">
                      Connected Website
                    </div>
                    <p className="text-xs text-[#9a9aa6] truncate">
                      Full portfolio, services &amp; inquiry flow with custom brand theme
                    </p>
                  </div>
                  {enabledTabs.includes('website') && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('website')}
                      className="text-xs font-semibold text-[#ff4d4d] hover:text-white transition-colors whitespace-nowrap cursor-pointer shrink-0"
                    >
                      View live
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 7. HOW IT WORKS ==================== */}
        <section className="border-t border-white/[0.07] py-16 sm:py-20">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6">
            <div className="max-w-xl mb-10 space-y-2.5">
              <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white">
                Live in three simple steps
              </h2>
              <p className="text-base text-[#a1a1ad]">
                Set up once, then share the same link across every profile and campaign.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
              {[
                {
                  step: '01',
                  title: 'Create your account',
                  desc: 'Sign up in seconds with Google or email and password to claim your LynK account.'
                },
                {
                  step: '02',
                  title: 'Pick a layout and add links',
                  desc: 'Choose a template, add your key links, offers, socials, and lead capture blocks.'
                },
                {
                  step: '03',
                  title: 'Share your link or QR code',
                  desc: 'Paste your LynK URL in every bio and download print-ready PNG or SVG QR codes.'
                }
              ].map(item => (
                <div key={item.step} className="space-y-3 pt-5 border-t border-white/[0.12]">
                  <div className="font-['Bricolage_Grotesque',sans-serif] text-sm font-bold text-[#ff3b3b] tabular-nums">
                    {item.step}
                  </div>
                  <h3 className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#a1a1ad] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== 8. PRICING (FREE vs PRO) ==================== */}
        <section
          id="pricing"
          className="border-t border-white/[0.07] bg-[#09090e] py-16 sm:py-24"
        >
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12 space-y-3">
              <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white">
                Start free. Upgrade when you want custom branding.
              </h2>
              <p className="text-base text-[#a1a1ad]">
                No paywalls on core bio links or QR code downloads.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Free Plan */}
              <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-7 sm:p-8 flex flex-col justify-between gap-8">
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <h3 className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-white">
                      Free
                    </h3>
                    <div className="flex items-baseline gap-2">
                      <span className="font-['Bricolage_Grotesque',sans-serif] text-4xl font-extrabold text-white tabular-nums">
                        $0
                      </span>
                      <span className="text-sm text-[#8a8a96]">forever</span>
                    </div>
                    <p className="text-sm text-[#a1a1ad] pt-1">
                      Everything you need to put your links and socials behind one URL.
                    </p>
                  </div>

                  <ul className="space-y-3 text-sm text-[#d4d4df] pt-5 border-t border-white/[0.07]">
                    {[
                      `Link in bio page with all ${BIO_TEMPLATES.length} ready layouts`,
                      'Action links, social icons, and featured card',
                      'Built-in QR code PNG & SVG downloads',
                      'Google & email account sign-in',
                      'Default LynK branding and theme'
                    ].map(feat => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#9a9aa6] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenAuth(isSignedIn ? 'login' : 'signup')}
                  className="w-full py-3 px-5 rounded-xl border border-white/[0.14] hover:border-white/30 bg-white/[0.04] hover:bg-white/[0.08] text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  {isSignedIn ? 'Go to your account' : 'Create free account'}
                </button>
              </div>

              {/* Pro Plan */}
              <div className="rounded-2xl bg-[#110c0e] border border-[#ff1717]/40 p-7 sm:p-8 flex flex-col justify-between gap-8">
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-white inline-flex items-center gap-2">
                        <Crown className="w-4 h-4 text-[#ff3b3b]" />
                        <span>Pro</span>
                      </h3>
                      <span className="text-xs font-medium text-[#ff4d4d]">For growing brands</span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-['Bricolage_Grotesque',sans-serif] text-4xl font-extrabold text-white">
                        Custom
                      </span>
                      <span className="text-sm text-[#a1a1ad]">activated from account</span>
                    </div>
                    <p className="text-sm text-[#b8b8c4] pt-1">
                      Built for creators, consultants, and businesses selling offers under their own
                      brand.
                    </p>
                  </div>

                  <ul className="space-y-3 text-sm text-white pt-5 border-t border-white/[0.09]">
                    {[
                      'Everything included in Free',
                      'Upload your own custom logo for Website & Offers',
                      'Automatic logo color extraction & theme matching',
                      'Switch anytime between custom palette and default theme',
                      'Full Offers, Website, and lead inbox workflow'
                    ].map(feat => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#ff3b3b] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenAuth(isSignedIn ? 'login' : 'signup')}
                  className="w-full py-3 px-5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  {isPaidUser
                    ? 'Pro active · Open account'
                    : isSignedIn
                    ? 'Request Pro upgrade'
                    : 'Sign up & request Pro'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 9. FAQ ACCORDION ==================== */}
        <section id="faq" className="border-t border-white/[0.07] py-16 sm:py-24">
          <div className="max-w-[880px] mx-auto px-4 sm:px-6">
            <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white mb-8">
              Frequently asked questions
            </h2>

            <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {SALES_FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-5">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="font-['Bricolage_Grotesque',sans-serif] text-base sm:text-lg font-semibold text-white">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#ff3b3b]' : 'text-[#8a8a96]'
                        }`}
                      />
                    </button>
                    <div className="accordion-grid" data-open={isOpen ? 'true' : 'false'}>
                      <div className="accordion-inner">
                        <p className="pt-3 text-sm sm:text-[15px] text-[#a1a1ad] leading-relaxed max-w-2xl">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== 10. FINAL CONVERSION BAND ==================== */}
        <section className="max-w-[1180px] mx-auto px-4 sm:px-6 pb-24">
          <div className="rounded-2xl bg-[#0e0e14] border border-white/[0.09] px-6 py-12 sm:px-12 sm:py-16 text-center space-y-6">
            <BioHubIcon variant="color" forceDefault className="w-11 h-11 mx-auto" />
            <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-white text-balance max-w-xl mx-auto">
              Ready to put everything behind one link?
            </h2>
            <p className="text-sm sm:text-base text-[#a1a1ad] max-w-md mx-auto leading-relaxed">
              Create your LynK account free, customize your page, and download your QR code in
              minutes.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => handleClaimSubmit()}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                <span>{isSignedIn ? 'Open your account' : 'Create your free LynK'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onBack}
                className="px-4 py-3 text-sm font-medium text-[#b8b8c4] hover:text-white transition-colors cursor-pointer"
              >
                Back to live links
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* ==================== CLEAN FOOTER ==================== */}
      <footer className="relative z-10 border-t border-white/[0.07] bg-[#060609] pb-24 sm:pb-20">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8a8a96]">
          <div className="flex items-center gap-3">
            <BioHubWordmark size="xs" withIcon forceDefault />
            <span aria-hidden="true" className="text-white/20">
              ·
            </span>
            <span>&copy; {new Date().getFullYear()} LynK</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onBack}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Live links
            </button>
            <a href="#why-lynk" className="hover:text-white transition-colors">
              Why LynK
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              Pricing
            </a>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {isSignedIn ? 'Account' : 'Sign in'}
            </button>
          </div>
        </div>
      </footer>

      {/* ==================== COMPACT STICKY CONVERTING CTA BAR ==================== */}
      {showStickyCta && !stickyDismissed && (
        <div
          role="region"
          aria-label="Quick signup bar"
          className="fixed bottom-0 inset-x-0 z-50 border-t border-white/[0.12] bg-[#0a0a0f]/95 backdrop-blur-xl"
        >
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BioHubIcon variant="color" forceDefault className="w-7 h-7 shrink-0 hidden sm:block" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">
                  {activeHandleLabel}
                </div>
                <div className="text-xs text-[#9a9aa6] truncate hidden sm:block">
                  Free forever · Publish links, offers &amp; QR codes in minutes
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleClaimSubmit()}
                className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{isSignedIn ? 'Open account' : 'Claim free link'}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => setStickyDismissed(true)}
                aria-label="Dismiss signup bar"
                className="p-2 rounded-lg text-[#8a8a96] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
