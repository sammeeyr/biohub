/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Globe,
  LayoutDashboard,
  Link2,
  Package,
  Palette,
  QrCode,
  RotateCw,
  Settings,
  ShoppingBag,
  Store,
  ZoomIn
} from 'lucide-react';
import demoAvatarMaya from './assets/images/demo_avatar_maya_1798380546179.jpg';
import demoAvatarDavid from './assets/images/demo_avatar_david_1798380546332.jpg';
import demoAvatarKora from './assets/images/demo_avatar_kora_1798380545920.jpg';
import demoAvatarTunde from './assets/images/demo_avatar_tunde_1798380546682.jpg';
import demoBannerStudio from './assets/images/demo_banner_studio_1798380546934.jpg';
import BioCardRenderer from './BioCardRenderer';
import { BioHubIcon } from './BioHubLogo';
import { BIO_TEMPLATES, BioTemplateId } from './bioTemplates';
import { PUBLIC_HANDLE_DOMAIN } from './handleUtils';
import { BioBannerHeight, BioLinkItem, DEFAULT_BIO_BANNER, SiteConfig } from './siteConfig';

function TikTokMini() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07Z" />
    </svg>
  );
}

function InstagramMini() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069ZM12 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881Z" />
    </svg>
  );
}

function WhatsAppMini({ large = false }: { large?: boolean }) {
  return (
    <svg
      className={large ? 'w-[18px] h-[18px]' : 'w-4 h-4'}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884" />
    </svg>
  );
}

function GitHubMini() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

const DEMO_SOCIAL_ICONS = {
  tiktok: <TikTokMini />,
  instagram: <InstagramMini />,
  whatsapp: <WhatsAppMini />,
  whatsappLarge: <WhatsAppMini large />,
  github: <GitHubMini />
};

function getDemoLinkIcon(item: BioLinkItem) {
  if (item.targetType === 'modal') return <CalendarCheck className="w-4 h-4 text-white" />;
  if (item.targetType === 'tab') return <Globe className="w-4 h-4 text-white" />;
  if (item.targetValue.toLowerCase().includes('shop')) {
    return <ShoppingBag className="w-4 h-4 text-white" />;
  }
  return <Link2 className="w-4 h-4 text-white" />;
}

const SHOWCASE_TEMPLATE_IDS: BioTemplateId[] = [
  'obsidian-pro',
  'portfolio-hub',
  'business-hub',
  'editorial-light',
  'store-hub',
  'artist-hub'
];

function buildDemoBioForTemplate(templateId: BioTemplateId): SiteConfig['bio'] {
  if (templateId === 'business-hub') {
    return {
      templateId,
      displayName: 'David Chen',
      roles: 'Strategy · Growth Advisor',
      tagline: 'Helping independent founders simplify offers, pricing, and client delivery.',
      avatarUrl: demoAvatarDavid,
      banner: { ...DEFAULT_BIO_BANNER },
      whatsappLabel: 'Book Intro Call',
      whatsappUrl: '#storefront',
      socials: { tiktok: '#top', instagram: '#top', whatsapp: '#top', github: '' },
      links: [
        {
          id: 'biz-1',
          title: 'Advisory Retainers',
          subtitle: 'Monthly growth & pricing sprints',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'biz-2',
          title: 'Download Rate Card',
          subtitle: '2026 packages and turnaround times',
          targetType: 'tab',
          targetValue: 'website'
        },
        {
          id: 'biz-3',
          title: 'Book a 20-Min Call',
          subtitle: 'Pick a slot that fits your week',
          targetType: 'modal',
          targetValue: 'Discovery Call'
        }
      ],
      featured: {
        visible: true,
        label: 'Featured Guide',
        title: 'Founder Pricing Playbook',
        imageUrl: demoBannerStudio,
        targetSection: 'offers'
      },
      showcase: {
        visible: false,
        taglineLead: '',
        taglineAccent: '',
        ctaLabel: ''
      }
    };
  }

  if (templateId === 'store-hub' || templateId === 'merchant-store') {
    return {
      templateId,
      displayName: 'Studio Kora',
      roles: 'Ceramics · Small Batch Coffee',
      tagline: 'Hand-thrown stoneware and single-origin roasts shipped straight from our studio.',
      avatarUrl: demoAvatarKora,
      banner: { ...DEFAULT_BIO_BANNER },
      whatsappLabel: 'Order on WhatsApp',
      whatsappUrl: '#storefront',
      socials: { tiktok: '#top', instagram: '#top', whatsapp: '#top', github: '' },
      links: [
        {
          id: 'st-1',
          title: 'Shop New Ceramics Drop',
          subtitle: 'Matte sand pour-over sets · $48',
          targetType: 'tab',
          targetValue: 'website'
        },
        {
          id: 'st-2',
          title: 'Fresh Coffee Subscriptions',
          subtitle: 'Roasted weekly · COD available locally',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'st-3',
          title: 'Wholesale Inquiries',
          subtitle: 'Stock Kora in your cafe or boutique',
          targetType: 'modal',
          targetValue: 'Wholesale Form'
        }
      ],
      featured: {
        visible: true,
        label: 'Bestseller',
        title: 'Pour-Over Carafe Set',
        imageUrl: demoAvatarKora,
        targetSection: 'offers'
      },
      showcase: {
        visible: false,
        taglineLead: '',
        taglineAccent: '',
        ctaLabel: ''
      }
    };
  }

  if (templateId === 'artist-hub' || templateId === 'synth-media') {
    return {
      templateId,
      displayName: 'Tunde Ade',
      roles: 'Producer · Live Performer',
      tagline: 'Midnight Tape Vol. 2 is out now. Stream links, tour dates, and booking below.',
      avatarUrl: demoAvatarTunde,
      banner: { ...DEFAULT_BIO_BANNER },
      whatsappLabel: 'Booking Desk',
      whatsappUrl: '#storefront',
      socials: { tiktok: '#top', instagram: '#top', whatsapp: '#top', github: '' },
      links: [
        {
          id: 'art-1',
          title: 'Stream Midnight Tape Vol. 2',
          subtitle: 'Spotify, Apple Music & YouTube',
          targetType: 'tab',
          targetValue: 'website'
        },
        {
          id: 'art-2',
          title: '2026 Listening Tour Tickets',
          subtitle: 'Lagos · London · Accra dates',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'art-3',
          title: 'Merch & Vinyl Pre-Order',
          subtitle: 'Limited signed pressing',
          targetType: 'tab',
          targetValue: 'website'
        }
      ],
      featured: {
        visible: true,
        label: 'New Single',
        title: 'Afterglow Sessions',
        imageUrl: demoBannerStudio,
        targetSection: 'offers'
      },
      showcase: {
        visible: false,
        taglineLead: '',
        taglineAccent: '',
        ctaLabel: ''
      }
    };
  }

  if (templateId === 'portfolio-hub' || templateId === 'editorial-light') {
    return {
      templateId,
      displayName: 'Maya Cole',
      roles: 'Brand Designer · Art Director',
      tagline: 'Clear websites, visual identities, and conversion-focused pages for modern teams.',
      avatarUrl: demoAvatarMaya,
      banner: { ...DEFAULT_BIO_BANNER },
      whatsappLabel: "Let's Talk",
      whatsappUrl: '#storefront',
      socials: { tiktok: '', instagram: '#top', whatsapp: '#top', github: '#top' },
      links: [
        {
          id: 'pf-1',
          title: 'Selected Case Studies',
          subtitle: 'Websites, identities & product launches',
          targetType: 'tab',
          targetValue: 'website'
        },
        {
          id: 'pf-2',
          title: 'Design Sprint Packages',
          subtitle: 'Transparent scope & fixed pricing',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'pf-3',
          title: 'Book Discovery Call',
          subtitle: 'Free 20-min project walkthrough',
          targetType: 'modal',
          targetValue: 'Book Call'
        }
      ],
      featured: {
        visible: true,
        label: 'Latest Work',
        title: 'Studio Kora Rebrand',
        imageUrl: demoAvatarKora,
        targetSection: 'website'
      },
      showcase: {
        visible: false,
        taglineLead: '',
        taglineAccent: '',
        ctaLabel: ''
      }
    };
  }

  return {
    templateId,
    displayName: 'Maya Cole',
    roles: 'Creator · Design Educator',
    tagline: 'Weekly tutorials, clean templates, and resources for building online.',
    avatarUrl: demoAvatarMaya,
    banner: {
      ...DEFAULT_BIO_BANNER,
      imageUrl: demoBannerStudio,
      opacity: 42,
      height: 'compact'
    },
    whatsappLabel: 'Chat on WhatsApp',
    whatsappUrl: '#storefront',
    socials: { tiktok: '#top', instagram: '#top', whatsapp: '#top', github: '#top' },
    links: [
      {
        id: 'cr-1',
        title: 'YouTube Tutorials',
        subtitle: 'New practical guide every Tuesday',
        targetType: 'tab',
        targetValue: 'website'
      },
      {
        id: 'cr-2',
        title: 'Shop Creator Templates',
        subtitle: 'Starter kits & instant downloads',
        targetType: 'section',
        targetValue: 'offers'
      },
      {
        id: 'cr-3',
        title: 'Join Weekly Newsletter',
        subtitle: 'One short lesson every Sunday',
        targetType: 'modal',
        targetValue: 'Newsletter'
      }
    ],
    featured: {
      visible: true,
      label: 'Featured Drop',
      title: 'Creator Launch Kit',
      imageUrl: demoBannerStudio,
      targetSection: 'offers'
    },
    showcase: {
      visible: false,
      taglineLead: '',
      taglineAccent: '',
      ctaLabel: ''
    }
  };
}

function getHandleForTemplate(templateId: BioTemplateId, userTypedHandle: string): string {
  if (userTypedHandle.trim()) return userTypedHandle.trim();
  if (templateId === 'business-hub') return 'davidchen';
  if (templateId === 'store-hub') return 'studiokora';
  if (templateId === 'artist-hub') return 'tundeade';
  return 'mayacole';
}

/* ==================== 1. HERO LIVE WORKSPACE SNAPSHOT ==================== */
export function HeroLiveWorkspaceSnapshot({
  typedHandle,
  onUseTemplate
}: {
  typedHandle: string;
  onUseTemplate: (templateId: BioTemplateId) => void;
}) {
  const [selectedTpl, setSelectedTpl] = useState<BioTemplateId>('obsidian-pro');
  const [copiedDemo, setCopiedDemo] = useState(false);

  const demoBio = useMemo(() => buildDemoBioForTemplate(selectedTpl), [selectedTpl]);
  const demoHandle = getHandleForTemplate(selectedTpl, typedHandle);
  const roleParts = demoBio.roles
    .split(/[·•|]/)
    .map(p => p.trim())
    .filter(Boolean);
  const activeSpec = BIO_TEMPLATES.find(t => t.id === selectedTpl) || BIO_TEMPLATES[0];

  const handleDemoShare = () => {
    setCopiedDemo(true);
    setTimeout(() => setCopiedDemo(false), 1600);
  };

  const sidebarItems = [
    { icon: <LayoutDashboard className="w-3.5 h-3.5" />, label: 'Overview', active: false },
    { icon: <Link2 className="w-3.5 h-3.5" />, label: 'Page & Handle', active: true },
    { icon: <Store className="w-3.5 h-3.5" />, label: 'Storefront', active: false },
    { icon: <Package className="w-3.5 h-3.5" />, label: 'Orders', active: false },
    { icon: <QrCode className="w-3.5 h-3.5" />, label: 'QR Code', active: false },
    { icon: <Settings className="w-3.5 h-3.5" />, label: 'Account', active: false }
  ];

  return (
    <div className="rounded-2xl border border-white/[0.12] bg-[#0a0a0f] overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.65)]">
      {/* Authentic Browser Window Bar */}
      <div className="h-10 px-4 border-b border-white/[0.08] bg-[#0d0d13] flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
          <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
          <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
          <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
        </div>
        <div className="flex-1 max-w-sm mx-auto px-3 py-1 rounded-md bg-white/[0.04] border border-white/[0.07] text-[11px] text-[#b8b8c6] text-center truncate tabular-nums">
          {PUBLIC_HANDLE_DOMAIN}/{demoHandle}
        </div>
        <span className="text-[11px] text-[#8e8e9c] hidden sm:inline shrink-0">
          Interactive preview
        </span>
      </div>

      {/* Live Split Workspace + Real BioCardRenderer */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Real UserPageStudio Miniature Chrome */}
        <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col justify-between bg-[#09090e]">
          <div className="grid grid-cols-1 sm:grid-cols-12 flex-1">
            {/* Compact Sidebar */}
            <aside
              aria-label="Back Office sections preview"
              className="hidden sm:flex sm:col-span-4 border-r border-white/[0.07] p-3 flex-col gap-1 bg-[#07070b]"
            >
              <div className="px-2.5 pt-1 pb-2 text-[11px] font-semibold text-[#8a8a98]">
                Back Office
              </div>
              {sidebarItems.map(item => (
                <div
                  key={item.label}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium ${
                    item.active
                      ? 'bg-white/[0.08] text-white'
                      : 'text-[#8e8e9c]'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </div>
              ))}
            </aside>

            {/* Real Editor Controls */}
            <div className="sm:col-span-8 p-5 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-medium text-[#9a9aa8]">Live sample page</div>
                  <div className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                    {demoBio.displayName}
                  </div>
                </div>
                <span className="text-[11px] font-medium text-emerald-300">Published</span>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[#9a9aa8]">Your web address</div>
                <div className="px-3 py-2 rounded-lg bg-[#050508] border border-white/[0.1] text-xs text-white flex items-center justify-between gap-2">
                  <span className="truncate">
                    <span className="text-[#7f7f8f]">{PUBLIC_HANDLE_DOMAIN}/</span>
                    {demoHandle}
                  </span>
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-medium text-[#9a9aa8]">
                  <span>Try a real template</span>
                  <span className="tabular-nums">{BIO_TEMPLATES.length} total</span>
                </div>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Switch live preview template">
                  {SHOWCASE_TEMPLATE_IDS.map(tplId => {
                    const spec = BIO_TEMPLATES.find(t => t.id === tplId);
                    if (!spec) return null;
                    const active = tplId === selectedTpl;
                    return (
                      <button
                        key={tplId}
                        type="button"
                        onClick={() => setSelectedTpl(tplId)}
                        aria-pressed={active}
                        className={`min-h-[38px] px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-[#ff4d4d] ${
                          active
                            ? 'border-[#ff1717] bg-[#ff1717]/[0.12] text-white'
                            : 'border-white/[0.08] bg-white/[0.03] text-[#b8b8c4] hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="w-3.5 h-3.5 rounded-sm shrink-0 border border-white/20"
                          style={{ backgroundColor: spec.preview.accent }}
                        />
                        <span className="text-[11px] font-medium truncate">
                          {spec.name.replace('Hub', '')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-white/[0.07] space-y-2">
                <div className="text-[11px] text-[#9a9aa8] leading-relaxed">
                  {activeSpec.hub} · {activeSpec.summary}
                </div>
                <button
                  type="button"
                  onClick={() => onUseTemplate(selectedTpl)}
                  className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-[#ff4d4d] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff4d4d] rounded-sm"
                >
                  <span>Start with {activeSpec.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Real Rendered BioCardRenderer Component */}
        <div className="lg:col-span-6 p-5 sm:p-6 bg-[radial-gradient(circle_at_50%_0%,rgba(255,23,23,0.12)_0%,transparent_65%),#060609] flex items-center justify-center">
          <div className="w-full max-w-[390px] max-h-[540px] overflow-hidden rounded-[26px] border border-white/[0.1] bg-[#0a0a0f]">
            <div className="overflow-y-auto max-h-[540px] p-1 [scrollbar-width:thin]">
              <div className="pointer-events-auto">
                <BioCardRenderer
                  bio={demoBio}
                  isSignedIn={false}
                  copiedLink={copiedDemo}
                  roleParts={roleParts}
                  socialIcons={DEMO_SOCIAL_ICONS}
                  onOpenAccount={() => onUseTemplate(selectedTpl)}
                  onShare={handleDemoShare}
                  onLinkClick={() => {}}
                  onOpenFeatured={() => {}}
                  getLinkIcon={getDemoLinkIcon}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 2. AUDIENCE LIVE CARD SNAPSHOT ==================== */
const AUDIENCE_TEMPLATE_MAP: Record<string, BioTemplateId> = {
  creators: 'obsidian-pro',
  businesses: 'store-hub',
  freelancers: 'portfolio-hub',
  artists: 'artist-hub'
};

export function AudienceLiveCardSnapshot({ audienceId }: { audienceId: string }) {
  const tplId = AUDIENCE_TEMPLATE_MAP[audienceId] || 'obsidian-pro';
  const bio = useMemo(() => buildDemoBioForTemplate(tplId), [tplId]);
  const roleParts = bio.roles
    .split(/[·•|]/)
    .map(p => p.trim())
    .filter(Boolean);

  return (
    <div className="rounded-2xl border border-white/[0.1] bg-[#07070c] p-3 flex justify-center overflow-hidden">
      <div className="w-full max-w-[360px] max-h-[410px] overflow-y-auto rounded-[20px] [scrollbar-width:thin]">
        <BioCardRenderer
          bio={bio}
          isSignedIn={false}
          copiedLink={false}
          roleParts={roleParts}
          socialIcons={DEMO_SOCIAL_ICONS}
          onOpenAccount={() => {}}
          onShare={() => {}}
          onLinkClick={() => {}}
          onOpenFeatured={() => {}}
          getLinkIcon={getDemoLinkIcon}
        />
      </div>
    </div>
  );
}

/* ==================== 3. INTERACTIVE 2× AVATAR CROP SNAPSHOT ==================== */
export function AvatarCropSnapshot() {
  const [zoom, setZoom] = useState(1.2);
  const [rotation, setRotation] = useState(0);

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#07070b] p-4 space-y-4">
      <div className="flex items-center justify-between text-[11px] text-[#9a9aa8]">
        <span>Profile photo editor</span>
        <span className="tabular-nums">512×512 px</span>
      </div>

      <div className="flex items-center justify-center gap-5 py-1">
        {/* Miniature Live Crop Viewport */}
        <div className="relative w-32 h-32 rounded-2xl overflow-hidden bg-[#111118] border border-white/[0.12] shrink-0">
          <img
            src={demoAvatarMaya}
            alt="Sample creator portrait being zoomed and rotated in the LynK crop editor"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-150 ease-out"
            style={{
              transform: `scale(${zoom}) rotate(${rotation}deg)`
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/75 m-2"
          />
        </div>

        {/* Crisp Output Preview */}
        <div className="space-y-2 text-center shrink-0">
          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#ff1717]/70 mx-auto bg-[#111118]">
            <img
              src={demoAvatarMaya}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-150 ease-out"
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`
              }}
            />
          </div>
          <div className="text-[11px] text-[#9a9aa8]">2× card output</div>
        </div>
      </div>

      {/* Real Working Controls */}
      <div className="flex items-center gap-3 pt-2 border-t border-white/[0.07]">
        <ZoomIn className="w-3.5 h-3.5 text-[#9a9aa8] shrink-0" aria-hidden="true" />
        <label htmlFor="sales-avatar-zoom" className="sr-only">
          Preview avatar zoom level
        </label>
        <input
          id="sales-avatar-zoom"
          type="range"
          min={1}
          max={2.2}
          step={0.05}
          value={zoom}
          onChange={e => setZoom(parseFloat(e.target.value))}
          className="flex-1 accent-[#ff1717] cursor-pointer"
        />
        <span className="text-[11px] text-[#b8b8c6] w-9 text-right tabular-nums">
          {zoom.toFixed(1)}×
        </span>
        <button
          type="button"
          onClick={() => setRotation(r => (r + 90) % 360)}
          aria-label="Rotate sample avatar 90 degrees"
          className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-[11px] font-medium text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff4d4d]"
        >
          <RotateCw className="w-3 h-3" aria-hidden="true" />
          <span>90°</span>
        </button>
      </div>
    </div>
  );
}

/* ==================== 4. INTERACTIVE PRO BANNER CONTROLS SNAPSHOT ==================== */
export function BannerControlsSnapshot() {
  const [opacity, setOpacity] = useState(55);
  const [height, setHeight] = useState<BioBannerHeight>('medium');
  const [cropY, setCropY] = useState(45);

  const heightCls: Record<BioBannerHeight, string> = {
    compact: 'h-24',
    medium: 'h-32',
    tall: 'h-40'
  };

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#07070b] p-4 space-y-4">
      {/* Mini Live Card Header with Banner */}
      <div className="relative rounded-xl overflow-hidden border border-white/[0.1] bg-[#0d0d13]">
        <div className={`relative w-full transition-[height] duration-200 ${heightCls[height]}`}>
          <img
            src={demoBannerStudio}
            alt="Sample studio banner preview with adjustable opacity, crop, and height"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            style={{
              opacity: opacity / 100,
              objectPosition: `50% ${cropY}%`
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d13] via-[#0d0d13]/30 to-transparent" />
        </div>
        <div className="relative -mt-8 px-4 pb-3 flex items-end gap-3">
          <img
            src={demoAvatarMaya}
            alt=""
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-full object-cover border-2 border-[#0d0d13]"
          />
          <div className="pb-0.5 min-w-0">
            <div className="text-sm font-bold text-white truncate">Maya Cole</div>
            <div className="text-[11px] text-[#9a9aa8] truncate">Creator · Design Educator</div>
          </div>
        </div>
      </div>

      {/* Controls matching BioBannerControls.tsx */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <label htmlFor="sales-banner-opacity" className="text-[11px] text-[#9a9aa8] w-14 shrink-0">
            Opacity
          </label>
          <input
            id="sales-banner-opacity"
            type="range"
            min={15}
            max={100}
            value={opacity}
            onChange={e => setOpacity(Number(e.target.value))}
            className="flex-1 accent-[#ffcc00] cursor-pointer"
          />
          <span className="text-[11px] text-[#d4d4df] w-9 text-right tabular-nums">{opacity}%</span>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1" role="group" aria-label="Banner height">
            {(['compact', 'medium', 'tall'] as BioBannerHeight[]).map(h => (
              <button
                key={h}
                type="button"
                onClick={() => setHeight(h)}
                aria-pressed={height === h}
                className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium capitalize cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#ffcc00] ${
                  height === h
                    ? 'bg-white text-[#0b0b0f]'
                    : 'bg-white/[0.06] text-[#b4b4c0] hover:text-white'
                }`}
              >
                {h}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1" role="group" aria-label="Banner crop focus">
            {[
              { label: 'Top', y: 12 },
              { label: 'Mid', y: 45 },
              { label: 'Low', y: 85 }
            ].map(pos => (
              <button
                key={pos.label}
                type="button"
                onClick={() => setCropY(pos.y)}
                aria-pressed={cropY === pos.y}
                className={`px-2 py-1.5 rounded-md text-[11px] font-medium cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#ffcc00] ${
                  cropY === pos.y
                    ? 'bg-[#ffcc00] text-[#111114]'
                    : 'bg-white/[0.06] text-[#b4b4c0] hover:text-white'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 5. INTERACTIVE AUTO BRAND PALETTE SNAPSHOT ==================== */
const SAMPLE_PALETTES = [
  {
    id: 'kora',
    name: 'Studio Kora',
    primary: '#c28b59',
    accent: '#e7cba8',
    surface: '#191410'
  },
  {
    id: 'cobalt',
    name: 'Northline Lab',
    primary: '#2563eb',
    accent: '#93c5fd',
    surface: '#0d1424'
  },
  {
    id: 'emerald',
    name: 'Verde Care',
    primary: '#10b981',
    accent: '#6ee7b7',
    surface: '#0b1915'
  }
] as const;

export function BrandPaletteSnapshot() {
  const [activeId, setActiveId] = useState<(typeof SAMPLE_PALETTES)[number]['id']>('kora');
  const active = SAMPLE_PALETTES.find(p => p.id === activeId) || SAMPLE_PALETTES[0];

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#07070b] p-4 space-y-4">
      <div className="flex items-center justify-between text-[11px] text-[#9a9aa8]">
        <span className="inline-flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5 text-[#ffcc00]" aria-hidden="true" />
          <span>Extracted brand theme</span>
        </span>
        <span>1-click apply</span>
      </div>

      <div className="flex gap-1.5" role="group" aria-label="Sample brand logo palettes">
        {SAMPLE_PALETTES.map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveId(item.id)}
            aria-pressed={item.id === active.id}
            className={`flex-1 min-h-[34px] px-2 rounded-lg text-[11px] font-medium truncate cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#ff4d4d] ${
              item.id === active.id
                ? 'bg-white text-[#0b0b0f]'
                : 'bg-white/[0.05] text-[#b4b4c0] hover:text-white'
            }`}
          >
            {item.name.split(' ')[0]}
          </button>
        ))}
      </div>

      <div
        className="rounded-lg border border-white/[0.1] p-3.5 flex items-center justify-between gap-3 transition-colors duration-200"
        style={{ backgroundColor: active.surface }}
      >
        <div className="min-w-0">
          <div className="text-xs font-bold text-white truncate">{active.name}</div>
          <div className="text-[11px] mt-0.5" style={{ color: active.accent }}>
            Synced across Website &amp; Shop
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0" aria-label="Extracted hex swatches">
          <span
            className="w-6 h-6 rounded-md border border-white/20"
            style={{ backgroundColor: active.primary }}
            title={active.primary}
          />
          <span
            className="w-6 h-6 rounded-md border border-white/20"
            style={{ backgroundColor: active.accent }}
            title={active.accent}
          />
        </div>
      </div>
    </div>
  );
}

/* ==================== 6. INTERACTIVE ZERO-CODE BLOCKS SNAPSHOT ==================== */
const BLOCK_SAMPLES = [
  {
    id: 'booking',
    label: 'Booking form',
    title: 'Request a 30-min session',
    cta: 'Reserve time',
    fields: ['Your name', 'Email address', 'Preferred date']
  },
  {
    id: 'newsletter',
    label: 'Newsletter',
    title: 'Get weekly creator notes',
    cta: 'Join free',
    fields: ['Email address']
  },
  {
    id: 'pricing',
    label: 'Pricing tier',
    title: 'Starter Audit · $49',
    cta: 'Buy now',
    fields: ['Full link & UX review', 'Delivered in 48 hours']
  }
] as const;

export function ContentBlocksSnapshot() {
  const [blockId, setBlockId] = useState<(typeof BLOCK_SAMPLES)[number]['id']>('booking');
  const active = BLOCK_SAMPLES.find(b => b.id === blockId) || BLOCK_SAMPLES[0];

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#07070b] p-4 space-y-3.5">
      <div className="flex gap-1.5" role="group" aria-label="Preview interactive content block">
        {BLOCK_SAMPLES.map(b => (
          <button
            key={b.id}
            type="button"
            onClick={() => setBlockId(b.id)}
            aria-pressed={b.id === active.id}
            className={`flex-1 min-h-[34px] px-2 rounded-lg text-[11px] font-medium truncate cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#ff4d4d] ${
              b.id === active.id
                ? 'bg-white text-[#0b0b0f]'
                : 'bg-white/[0.05] text-[#b4b4c0] hover:text-white'
            }`}
          >
            {b.label.split(' ')[0]}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-white/[0.09] bg-[#0e0e15] p-3.5 space-y-2.5">
        <div className="text-xs font-semibold text-white">{active.title}</div>
        {blockId === 'pricing' ? (
          <ul className="space-y-1.5 text-[11px] text-[#c4c4d0]">
            {active.fields.map(f => (
              <li key={f} className="flex items-center gap-1.5">
                <Check className="w-3 h-3 text-[#ff3b3b] shrink-0" aria-hidden="true" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="space-y-1.5">
            {active.fields.map(f => (
              <div
                key={f}
                className="px-2.5 py-1.5 rounded-md bg-[#060609] border border-white/[0.08] text-[11px] text-[#7c7c8d]"
              >
                {f}
              </div>
            ))}
          </div>
        )}
        <div className="w-full py-1.5 rounded-md bg-[#ff1717] text-center text-[11px] font-semibold text-white">
          {active.cta}
        </div>
      </div>
    </div>
  );
}

/* ==================== 7. INTERACTIVE BACK OFFICE & STOREFRONT SNAPSHOT ==================== */
const SAMPLE_PRODUCTS = [
  { name: 'Pour-Over Carafe Set', price: '$48', type: 'Physical · COD enabled', image: demoAvatarKora },
  { name: 'Creator Brand Checklist', price: '$19', type: 'Digital download', image: demoBannerStudio }
];

const SAMPLE_ORDERS = [
  { id: '#LK-1042', buyer: 'Amara O.', item: 'Pour-Over Carafe Set', total: '$48', status: 'Paid · Paystack' },
  { id: '#LK-1041', buyer: 'Daniel K.', item: 'Creator Brand Checklist', total: '$19', status: 'Paid · Stripe' },
  { id: '#LK-1039', buyer: 'Sade B.', item: 'Pour-Over Carafe Set', total: '$48', status: 'Confirmed · COD' }
];

export function BackOfficeInteractiveSnapshot({ typedHandle }: { typedHandle: string }) {
  const [tab, setTab] = useState<'overview' | 'shop' | 'orders'>('overview');
  const [codEnabled, setCodEnabled] = useState(true);
  const displayHandle = typedHandle.trim() || 'studiokora';

  return (
    <div className="rounded-2xl border border-white/[0.12] bg-[#0a0a0f] overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.5)]">
      {/* Window Header */}
      <div className="px-4 py-3 border-b border-white/[0.08] bg-[#0d0d13] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <BioHubIcon variant="color" forceDefault className="w-5 h-5 shrink-0" />
          <span className="text-xs font-semibold text-white truncate">
            Back Office · {PUBLIC_HANDLE_DOMAIN}/{displayHandle}
          </span>
        </div>

        <div className="flex items-center gap-1 bg-white/[0.04] p-1 rounded-lg" role="tablist" aria-label="Back Office snapshot tabs">
          {[
            { id: 'overview' as const, label: 'Overview' },
            { id: 'shop' as const, label: 'Shop' },
            { id: 'orders' as const, label: 'Orders' }
          ].map(item => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`min-h-[32px] px-3 rounded-md text-xs font-medium cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#ff4d4d] ${
                tab === item.id
                  ? 'bg-white text-[#0b0b0f]'
                  : 'text-[#a4a4b2] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Snapshot Body */}
      <div className="p-5 sm:p-6 min-h-[310px] flex flex-col justify-between gap-5">
        {tab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Active links', value: '6' },
                { label: 'Shop items', value: '4' },
                { label: 'Orders logged', value: '18' }
              ].map(stat => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-white/[0.08] bg-[#0e0e14] p-3.5"
                >
                  <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white tabular-nums">
                    {stat.value}
                  </div>
                  <div className="text-[11px] text-[#9a9aa8] mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#0e0e14] divide-y divide-white/[0.07]">
              {[
                { label: 'Claimed unique handle', done: true },
                { label: 'Uploaded 2× cropped profile photo', done: true },
                { label: 'Enabled Storefront & payment webhooks', done: true },
                { label: 'Downloaded print-ready QR code', done: false }
              ].map(step => (
                <div key={step.label} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <span className={step.done ? 'text-white' : 'text-[#a4a4b2]'}>{step.label}</span>
                  <span className={step.done ? 'text-emerald-300 font-medium' : 'text-[#8e8e9c]'}>
                    {step.done ? 'Done' : 'Next'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'shop' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
              <div>
                <div className="text-sm font-bold text-white">Studio Kora Shop</div>
                <div className="text-[11px] text-[#9a9aa8]">
                  Paystack · Flutterwave · Stripe · PayPal
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCodEnabled(v => !v)}
                aria-pressed={codEnabled}
                className={`min-h-[34px] px-3 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#ff4d4d] ${
                  codEnabled
                    ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                    : 'border-white/[0.12] bg-white/[0.04] text-[#9a9aa8]'
                }`}
              >
                {codEnabled ? 'COD: On' : 'COD: Off'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {SAMPLE_PRODUCTS.map(product => (
                <div
                  key={product.name}
                  className="rounded-xl border border-white/[0.08] bg-[#0e0e14] overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] bg-[#14141c] overflow-hidden">
                    <img
                      src={product.image}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3.5 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{product.name}</div>
                      <div className="text-[11px] text-[#9a9aa8] mt-0.5 truncate">{product.type}</div>
                    </div>
                    <div className="text-sm font-bold text-white tabular-nums shrink-0">
                      {product.price}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="rounded-xl border border-white/[0.08] bg-[#0e0e14] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[420px]">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[#9a9aa8]">
                    <th className="py-3 px-4 font-medium">Order</th>
                    <th className="py-3 px-4 font-medium">Buyer</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {SAMPLE_ORDERS.map(ord => (
                    <tr key={ord.id}>
                      <td className="py-3.5 px-4 font-medium text-white tabular-nums">{ord.id}</td>
                      <td className="py-3.5 px-4 text-[#d4d4df]">
                        <div>{ord.buyer}</div>
                        <div className="text-[11px] text-[#8e8e9c]">{ord.item}</div>
                      </td>
                      <td className="py-3.5 px-4 text-emerald-300 font-medium whitespace-nowrap">
                        {ord.status}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-white tabular-nums">
                        {ord.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] text-[#8a8a98] pt-2 border-t border-white/[0.06]">
          <span>Sample Back Office workspace · Your own orders stay private</span>
          <span className="hidden sm:inline">Live updates</span>
        </div>
      </div>
    </div>
  );
}

/* ==================== 8. REAL SCANNABLE QR CODE STUDIO SNAPSHOT ==================== */
const QR_PRESETS = [
  { id: 'classic', label: 'Classic', fg: '#09090d', bg: '#ffffff', text: '#111114', muted: '#5c5c66', contrast: '19.8:1' },
  { id: 'lynk', label: 'LynK Red', fg: '#d90416', bg: '#ffffff', text: '#111114', muted: '#6b6b76', contrast: '5.5:1' },
  { id: 'midnight', label: 'Midnight', fg: '#ffffff', bg: '#0c0c12', text: '#ffffff', muted: '#9a9aa8', contrast: '19.2:1' },
  { id: 'paper', label: 'Paper', fg: '#111114', bg: '#f5f2ea', text: '#111114', muted: '#645f57', contrast: '17.1:1' }
] as const;

export function LiveQRStudioSnapshot({ typedHandle }: { typedHandle: string }) {
  const [presetId, setPresetId] = useState<(typeof QR_PRESETS)[number]['id']>('classic');
  const [frame, setFrame] = useState<'card' | 'plain'>('card');
  const [qrUrl, setQrUrl] = useState<string>('');

  const handle = typedHandle.trim() || 'mayacole';
  const targetUrl = `https://${PUBLIC_HANDLE_DOMAIN}/${handle}`;
  const preset = QR_PRESETS.find(p => p.id === presetId) || QR_PRESETS[0];

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(targetUrl, {
      width: 420,
      margin: 2,
      errorCorrectionLevel: 'Q',
      color: { dark: preset.fg, light: preset.bg }
    })
      .then(url => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [targetUrl, preset.fg, preset.bg]);

  return (
    <div className="rounded-2xl border border-white/[0.12] bg-[#0a0a0f] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-white">Live QR Code Studio</span>
        <span className="text-emerald-300 tabular-nums">Contrast {preset.contrast} · Easy to scan</span>
      </div>

      {/* Live Scannable QR Card */}
      <div className="flex justify-center py-2">
        <div
          className={`rounded-2xl border border-black/15 transition-colors duration-200 flex flex-col items-center ${
            frame === 'card' ? 'p-5 w-[240px] gap-3' : 'p-3 w-[200px]'
          }`}
          style={{ backgroundColor: preset.bg, color: preset.text }}
        >
          {frame === 'card' && (
            <div className="w-full flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <BioHubIcon variant="color" forceDefault className="w-4 h-4" />
                <span>LynK</span>
              </span>
              <span style={{ color: preset.muted }}>Scan me</span>
            </div>
          )}

          {qrUrl ? (
            <img
              src={qrUrl}
              alt={`Live scannable QR code for ${PUBLIC_HANDLE_DOMAIN}/${handle}`}
              className="w-40 h-40 rounded-lg"
            />
          ) : (
            <div className="w-40 h-40 rounded-lg bg-black/5 flex items-center justify-center text-xs text-neutral-500">
              Generating...
            </div>
          )}

          {frame === 'card' && (
            <div className="text-center max-w-full">
              <div className="text-xs font-bold truncate">
                {PUBLIC_HANDLE_DOMAIN}/{handle}
              </div>
              <div className="text-[11px]" style={{ color: preset.muted }}>
                Links · Shop · Contact
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Authentic AdminQRCodeSection Controls */}
      <div className="space-y-3 pt-3 border-t border-white/[0.08]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="QR color presets">
            {QR_PRESETS.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPresetId(item.id)}
                aria-pressed={item.id === preset.id}
                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#ff4d4d] ${
                  item.id === preset.id
                    ? 'bg-white text-[#0b0b0f]'
                    : 'bg-white/[0.06] text-[#b4b4c0] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex gap-1" role="group" aria-label="QR frame layout">
            {(['card', 'plain'] as const).map(mode => (
              <button
                key={mode}
                type="button"
                onClick={() => setFrame(mode)}
                aria-pressed={frame === mode}
                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-medium capitalize cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#ff4d4d] ${
                  frame === mode
                    ? 'bg-[#ff1717] text-white'
                    : 'bg-white/[0.06] text-[#b4b4c0] hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="text-[11px] text-[#9a9aa8] tabular-nums">
          Export ready in Back Office · 512 / 1024 / 2048 px PNG · Lossless SVG
        </div>
      </div>
    </div>
  );
}
