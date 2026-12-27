/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Crown,
  Menu,
  Minus,
  X
} from 'lucide-react';
import { BioHubIcon, BioHubWordmark } from './BioHubLogo';
import { BIO_TEMPLATES } from './bioTemplates';
import { PUBLIC_HANDLE_DOMAIN, normalizeHandle, validateHandle } from './handleUtils';
import {
  AudienceLiveCardSnapshot,
  AvatarCropSnapshot,
  BackOfficeInteractiveSnapshot,
  BannerControlsSnapshot,
  BrandPaletteSnapshot,
  ContentBlocksSnapshot,
  HeroLiveWorkspaceSnapshot,
  LiveQRStudioSnapshot
} from './SalesProductSnapshots';

interface LynkSalesPageProps {
  isSignedIn: boolean;
  isPaidUser: boolean;
  isAdmin?: boolean;
  onClaimHandle: (handle: string) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onOpenBackOffice: () => void;
  onOpenBookingDemo?: () => void;
  onOpenAdmin?: () => void;
}

const NAV_SECTIONS = [
  { id: 'how-it-works', label: 'How it works' },
  { id: 'features', label: 'Features' },
  { id: 'storefront', label: 'Storefront' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'faq', label: 'FAQ' }
] as const;

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Claim your link name',
    desc: `Pick a short address like ${PUBLIC_HANDLE_DOMAIN}/yourname and sign in with Google or email. No credit card needed.`
  },
  {
    number: '02',
    title: 'Add your style, links, or products',
    desc: `Choose any of ${BIO_TEMPLATES.length} ready designs, frame your photo, and drop in your socials, booking forms, or shop items.`
  },
  {
    number: '03',
    title: 'Share it everywhere',
    desc: 'Paste your single link into Instagram, TikTok, WhatsApp, or LinkedIn—and download a scannable QR code for print.'
  }
];

const AUDIENCE_USE_CASES = [
  {
    id: 'creators',
    label: 'Creators',
    headline: 'Keep every audience link in one place',
    summary:
      'Instead of choosing only one URL in your social bio, send followers to your videos, newsletter, sponsorships, and digital shop from one fast mobile page.',
    items: [
      'Direct buttons to YouTube, TikTok, Instagram, and WhatsApp',
      'Featured spotlight card for your newest drop or video',
      '2× large crisp profile photo with built-in crop and zoom',
      'Built-in Shop tab for templates, guides, or presets'
    ]
  },
  {
    id: 'businesses',
    label: 'Small Businesses',
    headline: 'Turn visitors into paying customers without a complex website',
    summary:
      'Showcase products, offer local Cash on Delivery or online payments, and print QR codes for your counter, flyers, and packaging—all managed from one simple dashboard.',
    items: [
      'Built-in Shop tab with product catalog and order tracking',
      'Paystack, Flutterwave, Stripe, and PayPal checkout support',
      'Optional Cash on Delivery toggle for local buyers',
      'Print-ready PNG and SVG QR codes with contrast checks'
    ]
  },
  {
    id: 'freelancers',
    label: 'Freelancers & Coaches',
    headline: 'Let clients see your work and book you in seconds',
    summary:
      'Give prospective clients everything they need on one page: what you offer, who you help, a contact or booking form, and direct WhatsApp chat.',
    items: [
      'Editorial and executive layouts built for credibility',
      'Lead capture, inquiry, and booking request forms',
      'Pricing tables, FAQs, and client testimonials',
      'Private Account Back Office to manage every inquiry'
    ]
  },
  {
    id: 'artists',
    label: 'Artists & Events',
    headline: 'Spotlight your next release, show, or ticket link',
    summary:
      'Launch a bold landing page for music drops, exhibitions, or pop-up events in minutes—and switch layouts anytime without breaking old flyers or QR codes.',
    items: [
      'Stage-ready dark poster and audio studio templates',
      'Countdown timers, video embeds, and image galleries',
      'One stable QR code even when your featured event changes',
      'Fast mobile loading on weak event Wi-Fi or cellular data'
    ]
  }
] as const;

const PAYMENT_GATEWAYS = [
  { name: 'Paystack', note: 'Cards, transfers & mobile money · auto-verified' },
  { name: 'Flutterwave', note: 'Local & global checkout · auto-confirmed' },
  { name: 'Stripe', note: 'International cards & wallets · server verified' },
  { name: 'PayPal', note: 'Trusted buyer checkout · instant receipt' }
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
}> = [
  {
    feature: 'Personal link & built-in shop',
    lynk: `${PUBLIC_HANDLE_DOMAIN}/username + Shop tab + order tracker`,
    typical: 'Simple list of external links only'
  },
  {
    feature: 'Verified online payments',
    lynk: 'Paystack, Flutterwave, Stripe & PayPal + email receipts',
    typical: 'Manual links or paid third-party tools'
  },
  {
    feature: 'Cash on Delivery option',
    lynk: 'Built-in toggle for local stores & services',
    typical: 'Not supported'
  },
  {
    feature: 'Private Account Back Office',
    lynk: 'Included free for every single user account',
    typical: 'Basic link reorder screen'
  },
  {
    feature: 'Profile photo & Pro banner',
    lynk: '2× large 512px crop/zoom avatar + Pro banner controls',
    typical: 'Small fixed circle avatar'
  },
  {
    feature: 'Design templates',
    lynk: `${BIO_TEMPLATES.length} ready layouts, switch with zero rebuilding`,
    typical: 'Basic color & button themes'
  },
  {
    feature: 'QR code downloads',
    lynk: 'Up to 2048 px PNG & lossless SVG with contrast check',
    typical: 'Low-res download or external app'
  },
  {
    feature: 'Starting price',
    lynk: '$0 free forever plan',
    typical: 'Key features locked behind monthly plans'
  }
];

const SALES_FAQS = [
  {
    q: 'What is a "link in bio" page?',
    a: 'Social apps like Instagram and TikTok usually only give you one website link in your profile. LynK turns that single link into a fast, mobile-friendly page that holds all your links, contact buttons, services, and shop items.'
  },
  {
    q: 'Do I need coding or design skills to use LynK?',
    a: `None at all. Just type your links, frame your photo with the built-in crop tool, and click between ${BIO_TEMPLATES.length} ready-made templates. Your page looks sharp on phones, tablets, and desktops automatically.`
  },
  {
    q: 'Is LynK really free to start?',
    a: `Yes. Create a free account with Google or email, claim your link name, publish your page with any of the ${BIO_TEMPLATES.length} templates, use your Account Back Office, and download PNG or SVG QR codes for $0.`
  },
  {
    q: 'Can I sell products and get paid on my page?',
    a: 'Yes. Turn on your Shop tab inside your Account Back Office, add your products, and let customers pay with Paystack, Flutterwave, Stripe, PayPal, or Cash on Delivery. Online payments verify automatically and send email receipts.'
  },
  {
    q: 'Is my data and order list private?',
    a: 'Yes. Your orders, account settings, and Back Office tools are private to your signed-in account. Public visitors only see the links, banner, photo, and published shop items you choose to share.'
  },
  {
    q: 'Will my link break if I change templates or edit my page?',
    a: 'Never. Your web address stays the exact same everywhere you shared it—online and on printed QR codes. Edits update right away without rebuilding your links.'
  },
  {
    q: 'What is the difference between Free and Pro?',
    a: 'Free includes your personal page, all 12 templates, 2× large avatar cropping, Back Office, storefront, and QR code studio. Pro adds custom top banner images (with opacity, crop, zoom, and height controls) plus custom logo and automatic color palette matching.'
  }
];

function SalesReveal({
  children,
  delay = 0,
  className = ''
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ '--delay': `${delay}ms` } as React.CSSProperties}
      className={`sales-reveal ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export default function LynkSalesPage({
  isSignedIn,
  isPaidUser,
  isAdmin = false,
  onClaimHandle,
  onOpenAuth,
  onOpenBackOffice,
  onOpenBookingDemo,
  onOpenAdmin
}: LynkSalesPageProps) {
  const [handleInput, setHandleInput] = useState('');
  const [handleError, setHandleError] = useState('');
  const [activeUseCaseId, setActiveUseCaseId] =
    useState<(typeof AUDIENCE_USE_CASES)[number]['id']>('creators');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');
  const [showStickyCta, setShowStickyCta] = useState(false);
  const [stickyDismissed, setStickyDismissed] = useState(false);

  const audienceTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const onScroll = () => {
      setShowStickyCta(window.scrollY > 560);
      const scrollMarker = window.scrollY + 150;
      let current = '';
      for (const sec of NAV_SECTIONS) {
        const el = document.getElementById(sec.id);
        if (el && el.offsetTop <= scrollMarker) {
          current = sec.id;
        }
      }
      setActiveSection(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const activeUseCase =
    AUDIENCE_USE_CASES.find(item => item.id === activeUseCaseId) || AUDIENCE_USE_CASES[0];

  const handlePrimaryAction = () => {
    setMobileMenuOpen(false);
    if (isSignedIn) {
      onOpenBackOffice();
      return;
    }
    onClaimHandle(normalizeHandle(handleInput));
  };

  const handleClaimSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const raw = handleInput.trim();
    if (!raw) {
      setHandleError('');
      if (isSignedIn) {
        onOpenBackOffice();
      } else {
        onClaimHandle('');
      }
      return;
    }
    const result = validateHandle(raw);
    if (!result.valid) {
      setHandleError(result.error || 'Please pick a valid link name.');
      return;
    }
    setHandleError('');
    onClaimHandle(result.handle);
  };

  const handleArrowTabs = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number,
    total: number,
    onSelectIndex: (nextIdx: number) => void,
    refs: React.MutableRefObject<Array<HTMLButtonElement | null>>
  ) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % total;
      onSelectIndex(next);
      refs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + total) % total;
      onSelectIndex(prev);
      refs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      onSelectIndex(0);
      refs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      onSelectIndex(total - 1);
      refs.current[total - 1]?.focus();
    }
  };

  const jumpToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
    }
  };

  const liveHandlePreview = handleInput
    ? `${PUBLIC_HANDLE_DOMAIN}/${handleInput}`
    : `${PUBLIC_HANDLE_DOMAIN}/yourname`;

  const liveHandleCheck = handleInput.trim() ? validateHandle(handleInput) : null;

  return (
    <div className="min-h-screen bg-[#060609] text-white font-['Instrument_Sans',system-ui,sans-serif] antialiased selection:bg-[#ff1717] selection:text-white flex flex-col">
      {/* Skip Link for Keyboard & Screen Reader Users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[120] focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-[#ff1717] focus:text-white focus:text-sm focus:font-semibold focus:outline-none"
      >
        Skip to main content
      </a>

      {/* Quiet Ambient Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 left-1/4 w-[640px] h-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,23,23,0.14)_0%,transparent_72%)] blur-3xl" />
        <div className="absolute top-[45%] -right-40 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,rgba(255,204,0,0.05)_0%,transparent_72%)] blur-3xl" />
      </div>

      {/* ==================== 3-ZONE TOP BAR ==================== */}
      <header className="sticky top-0 z-50 bg-[#060609]/92 backdrop-blur-xl border-b border-white/[0.08]">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={e => {
              e.preventDefault();
              setMobileMenuOpen(false);
              window.scrollTo({
                top: 0,
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'auto'
                  : 'smooth'
              });
            }}
            aria-label="LynK home"
            className="flex items-center whitespace-nowrap shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-[#ff4d4d] focus-visible:outline-offset-4"
          >
            <BioHubWordmark size="sm" withIcon forceDefault />
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#b8b8c4]"
          >
            {NAV_SECTIONS.map(sec => {
              const isActive = activeSection === sec.id;
              return (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={e => {
                    e.preventDefault();
                    jumpToSection(sec.id);
                  }}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-[#ff4d4d] focus-visible:outline-offset-4 rounded-sm ${
                    isActive
                      ? 'text-white border-[#ff1717]'
                      : 'border-transparent hover:text-white hover:border-white/30'
                  }`}
                >
                  {sec.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="hidden sm:inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#ffcc00] focus-visible:outline-offset-2"
            >
              {isSignedIn ? 'Open Back Office' : 'Start free'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(prev => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.1] text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff4d4d] focus-visible:outline-offset-2"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="md:hidden border-t border-white/[0.08] bg-[#0a0a10] px-4 py-4 space-y-1.5"
          >
            {NAV_SECTIONS.map(sec => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                aria-current={activeSection === sec.id ? 'location' : undefined}
                onClick={e => {
                  e.preventDefault();
                  jumpToSection(sec.id);
                }}
                className="flex items-center justify-between min-h-[44px] px-3 rounded-lg text-sm font-medium text-[#e4e4ec] hover:bg-white/[0.06] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#ff4d4d]"
              >
                <span>{sec.label}</span>
                <ArrowRight className="w-4 h-4 text-[#8e8e9c]" aria-hidden="true" />
              </a>
            ))}
            <div className="pt-3 mt-2 border-t border-white/[0.08] space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('login');
                }}
                className="w-full flex items-center justify-between min-h-[44px] px-3 rounded-lg text-sm font-medium text-[#c4c4d0] hover:bg-white/[0.06] hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff4d4d]"
              >
                <span>{isSignedIn ? 'Account settings' : 'Sign in'}</span>
                <ArrowRight className="w-4 h-4 text-[#8e8e9c]" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-sm font-semibold text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffcc00]"
              >
                <span>{isSignedIn ? 'Open Back Office' : 'Start free'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className="relative z-10 flex-1">
        {/* ==================== 1. HERO + INSTANT HANDLE CHECKER + LIVE UI SNAPSHOT ==================== */}
        <section
          id="top"
          className="max-w-[1180px] mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20"
        >
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <h1 className="font-['Bricolage_Grotesque',sans-serif] font-extrabold text-[clamp(2.35rem,5.2vw,4.15rem)] leading-[1.04] tracking-[-0.035em] text-white text-balance">
              Your link in bio, online shop, and booking page — in one simple link.
            </h1>

            <p className="text-base sm:text-lg text-[#b8b8c4] leading-relaxed max-w-2xl mx-auto">
              Put every social link, product, service, and contact button on one fast page you can
              share anywhere. Try the live product preview below with zero signup.
            </p>

            {/* Instant Handle Checker */}
            <form
              onSubmit={handleClaimSubmit}
              className="w-full max-w-[540px] mx-auto pt-2"
              aria-label="Check and claim your free LynK web address"
              noValidate
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-1.5 rounded-2xl bg-[#0e0e14] border border-white/[0.14] focus-within:border-[#ff1717] transition-colors">
                <label htmlFor="lynk-handle-input" className="sr-only">
                  Choose your LynK username
                </label>
                <div className="flex items-center flex-1 min-w-0 px-3.5 min-h-[44px]">
                  <span className="text-sm font-medium text-[#9a9aa6] select-none shrink-0">
                    {PUBLIC_HANDLE_DOMAIN}/
                  </span>
                  <input
                    id="lynk-handle-input"
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    spellCheck={false}
                    value={handleInput}
                    aria-invalid={Boolean(handleError)}
                    aria-describedby="handle-helper"
                    onChange={e => {
                      const next = normalizeHandle(e.target.value);
                      setHandleInput(next);
                      if (handleError) {
                        const check = validateHandle(next);
                        if (!next || check.valid) setHandleError('');
                      }
                    }}
                    placeholder="yourname"
                    className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] font-medium text-white placeholder:text-[#6f6f7e] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#ffcc00] focus-visible:outline-offset-2"
                >
                  <span>{isSignedIn && !handleInput ? 'Open Back Office' : 'Claim my link'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
              {handleError ? (
                <p id="handle-helper" role="alert" className="mt-2.5 text-xs text-red-300">
                  {handleError}
                </p>
              ) : liveHandleCheck?.valid ? (
                <p id="handle-helper" className="mt-2.5 text-xs text-emerald-300">
                  Valid link name · Previewing {liveHandlePreview} live below
                </p>
              ) : (
                <p id="handle-helper" className="mt-3 text-xs text-[#9a9aa6]">
                  Type a name to preview your live link &amp; QR code below · Free forever · No card required
                </p>
              )}
            </form>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-[#c4c4d0]">
              <button
                type="button"
                onClick={() => jumpToSection('features')}
                className="inline-flex items-center gap-1.5 min-h-[40px] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff4d4d] focus-visible:outline-offset-4 rounded-sm"
              >
                <span>Explore features</span>
                <ChevronDown className="w-4 h-4 text-[#ff4d4d]" aria-hidden="true" />
              </button>
              <span aria-hidden="true" className="text-white/20 hidden sm:inline">
                ·
              </span>
              <button
                type="button"
                onClick={() => (isSignedIn ? onOpenBackOffice() : onOpenAuth('login'))}
                className="inline-flex items-center gap-1.5 min-h-[40px] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff4d4d] focus-visible:outline-offset-4 rounded-sm"
              >
                <span>{isSignedIn ? 'Go to my Back Office' : 'Already have an account? Sign in'}</span>
              </button>
            </div>
          </div>

          {/* REAL Interactive UI/UX Snapshot (Back Office + Live BioCardRenderer) */}
          <div className="mt-12 sm:mt-14 max-w-[1140px] mx-auto">
            <HeroLiveWorkspaceSnapshot
              typedHandle={handleInput}
              onUseTemplate={() => handlePrimaryAction()}
            />
          </div>

          {/* 4 Plain-English Highlights */}
          <div className="mt-12 pt-8 border-t border-white/[0.08] grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 max-w-[1140px] mx-auto">
            <div>
              <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-bold text-white tabular-nums">
                {BIO_TEMPLATES.length}
              </div>
              <p className="text-xs sm:text-sm text-[#a4a4b2] mt-1">Switchable templates</p>
            </div>
            <div>
              <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-bold text-white tabular-nums">
                3 min
              </div>
              <p className="text-xs sm:text-sm text-[#a4a4b2] mt-1">Typical setup time</p>
            </div>
            <div>
              <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-bold text-white tabular-nums">
                4 gateways
              </div>
              <p className="text-xs sm:text-sm text-[#a4a4b2] mt-1">Built-in payment options</p>
            </div>
            <div>
              <div className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-bold text-white tabular-nums">
                $0
              </div>
              <p className="text-xs sm:text-sm text-[#a4a4b2] mt-1">Free plan to go live</p>
            </div>
          </div>
        </section>

        {/* ==================== 2. STEP-BY-STEP SETUP + AUDIENCE SWITCHER ==================== */}
        <section
          id="how-it-works"
          className="border-t border-white/[0.08] bg-[#09090e] py-16 sm:py-24 scroll-mt-16"
        >
          <SalesReveal className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-16">
            <div className="space-y-10">
              <div className="max-w-2xl space-y-3">
                <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white text-balance">
                  Live in three easy steps
                </h2>
                <p className="text-base text-[#b2b2be] leading-relaxed">
                  Whether it is your first personal page or a full storefront, LynK walks you
                  through setup in plain English.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {HOW_IT_WORKS_STEPS.map(step => (
                  <div key={step.number} className="space-y-3 pt-5 border-t border-white/[0.12]">
                    <div className="font-['Bricolage_Grotesque',sans-serif] text-sm font-bold text-[#ff4d4d] tabular-nums">
                      Step {step.number}
                    </div>
                    <h3 className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-white">
                      {step.title}
                    </h3>
                    <p className="text-sm text-[#b2b2be] leading-relaxed">{step.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Audience Switcher with Real Live BioCardRenderer Snapshot */}
            <div className="rounded-2xl border border-white/[0.1] bg-[#0d0d14] p-6 sm:p-8 space-y-7">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
                <div className="space-y-2 max-w-xl">
                  <h3 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
                    Built for every kind of page
                  </h3>
                  <p className="text-sm text-[#b2b2be]">
                    Pick who you are to inspect a real LynK layout matched to your goal.
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Choose who LynK is for"
                  className="flex flex-wrap gap-1.5"
                >
                  {AUDIENCE_USE_CASES.map((item, idx) => {
                    const active = item.id === activeUseCase.id;
                    return (
                      <button
                        key={item.id}
                        ref={el => {
                          audienceTabRefs.current[idx] = el;
                        }}
                        type="button"
                        role="tab"
                        id={`audience-tab-${item.id}`}
                        aria-selected={active}
                        aria-controls={`audience-panel-${item.id}`}
                        tabIndex={active ? 0 : -1}
                        onKeyDown={e =>
                          handleArrowTabs(
                            e,
                            idx,
                            AUDIENCE_USE_CASES.length,
                            nextIdx => setActiveUseCaseId(AUDIENCE_USE_CASES[nextIdx].id),
                            audienceTabRefs
                          )
                        }
                        onClick={() => setActiveUseCaseId(item.id)}
                        className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#ff4d4d] focus-visible:outline-offset-2 ${
                          active
                            ? 'bg-white text-[#0b0b0f]'
                            : 'bg-white/[0.06] text-[#c4c4d0] hover:bg-white/[0.12] hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                role="tabpanel"
                id={`audience-panel-${activeUseCase.id}`}
                aria-labelledby={`audience-tab-${activeUseCase.id}`}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 border-t border-white/[0.08] items-center"
              >
                <div className="lg:col-span-6 space-y-5">
                  <div className="space-y-3">
                    <h4 className="font-['Bricolage_Grotesque',sans-serif] text-2xl sm:text-3xl font-bold text-white text-balance">
                      {activeUseCase.headline}
                    </h4>
                    <p className="text-sm sm:text-base text-[#b8b8c4] leading-relaxed">
                      {activeUseCase.summary}
                    </p>
                  </div>

                  <ul className="space-y-3 text-sm text-[#e4e4ec] pt-2 border-t border-white/[0.08]">
                    {activeUseCase.items.map(point => (
                      <li key={point} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#ff3b3b] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={handlePrimaryAction}
                    className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-sm font-semibold text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffcc00] focus-visible:outline-offset-2"
                  >
                    <span>Start your {activeUseCase.label.toLowerCase()} page free</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="lg:col-span-6">
                  <AudienceLiveCardSnapshot audienceId={activeUseCase.id} />
                </div>
              </div>
            </div>
          </SalesReveal>
        </section>

        {/* ==================== 3. REBUILT BEST FEATURES BENTO SHOWCASE ==================== */}
        <section
          id="features"
          className="border-t border-white/[0.08] py-16 sm:py-24 scroll-mt-16"
        >
          <SalesReveal className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-12">
            <div className="max-w-2xl space-y-3">
              <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white text-balance">
                The tools that make LynK feel effortless
              </h2>
              <p className="text-base text-[#b2b2be] leading-relaxed">
                Every control below works right inside your browser—try them directly here to see
                how simple updating your page really is.
              </p>
            </div>

            {/* Asymmetric Bento Grid highlighting LynK's strongest real features */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
              {/* Feature 01 — 2× Large Avatar Crop, Zoom & Rotate */}
              <div className="md:col-span-6 rounded-2xl bg-[#0e0e14] border border-white/[0.1] p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-[#ff4d4d]">01. Media studio · Included free</div>
                  <h3 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
                    2× larger profile photo with built-in crop &amp; zoom
                  </h3>
                  <p className="text-sm text-[#b2b2be] leading-relaxed">
                    No blurry tiny circles or external editors. Zoom, reposition, and rotate 90°
                    right in your browser—saved sharp at 512×512 with fast cloud upload.
                  </p>
                </div>
                <AvatarCropSnapshot />
              </div>

              {/* Feature 02 — Pro Top Banner Controls */}
              <div className="md:col-span-6 rounded-2xl bg-[#0e0e14] border border-white/[0.1] p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-[#ffcc00]">02. Visual branding · Pro</div>
                  <h3 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
                    Custom top banner with opacity, crop &amp; height
                  </h3>
                  <p className="text-sm text-[#b2b2be] leading-relaxed">
                    Give your page a bold header that blends smoothly into your theme. Adjust
                    fade opacity, switch between compact, medium, or tall heights, and frame your
                    focal point.
                  </p>
                </div>
                <BannerControlsSnapshot />
              </div>

              {/* Feature 03 — 12 Zero-Code Content Blocks */}
              <div className="md:col-span-5 rounded-2xl bg-[#0e0e14] border border-white/[0.1] p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-[#ff4d4d]">03. Page builder · Zero code</div>
                  <h3 className="font-['Bricolage_Grotesque',sans-serif] text-xl sm:text-2xl font-bold text-white">
                    Drop in booking forms, FAQs &amp; pricing blocks
                  </h3>
                  <p className="text-sm text-[#b2b2be] leading-relaxed">
                    Go beyond a plain list of links with 12 ready-made sections built to convert
                    visitors into inquiries or buyers.
                  </p>
                </div>
                <ContentBlocksSnapshot />
                <div className="pt-3 border-t border-white/[0.08] text-xs text-[#9a9aa8] leading-relaxed">
                  {FEATURE_BLOCKS.join(' · ')}
                </div>
              </div>

              {/* Feature 04 — 1-Click Auto Brand Palette */}
              <div className="md:col-span-4 rounded-2xl bg-[#0e0e14] border border-white/[0.1] p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-[#ffcc00]">04. Smart theming · Pro</div>
                  <h3 className="font-['Bricolage_Grotesque',sans-serif] text-xl sm:text-2xl font-bold text-white">
                    Match your brand colors from your logo
                  </h3>
                  <p className="text-sm text-[#b2b2be] leading-relaxed">
                    Upload your business logo and apply its extracted colors across your website
                    and storefront in one click—while keeping the classic dark theme anytime.
                  </p>
                </div>
                <BrandPaletteSnapshot />
              </div>

              {/* Feature 05 — Clean URLs, Privacy & Zero Broken Links */}
              <div className="md:col-span-3 rounded-2xl bg-[#0e0e14] border border-white/[0.1] p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="text-xs font-medium text-[#ff4d4d]">05. Built to last</div>
                  <h3 className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-white">
                    Private by default &amp; links never break
                  </h3>
                  <p className="text-sm text-[#b2b2be] leading-relaxed">
                    Your orders, draft links, and account tools stay strictly locked to your login.
                  </p>
                </div>
                <ul className="space-y-2.5 pt-4 border-t border-white/[0.08] text-xs text-[#dfdfe8]">
                  {[
                    'Google or email sign-in',
                    'Switch all 12 templates live',
                    'Stable link & QR forever',
                    'Fast mobile-first loading',
                    'Installable as a phone app'
                  ].map(item => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#ff3b3b] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </SalesReveal>
        </section>

        {/* ==================== 4. STOREFRONT, PAYMENTS & BACK OFFICE SNAPSHOT ==================== */}
        <section
          id="storefront"
          className="border-t border-white/[0.08] bg-[#09090e] py-16 sm:py-24 scroll-mt-16"
        >
          <SalesReveal className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="order-2 lg:order-1 lg:col-span-5 space-y-6">
                <div className="space-y-3">
                  <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white text-balance">
                    Sell products and track orders in your own Back Office
                  </h2>
                  <p className="text-base text-[#b2b2be] leading-relaxed">
                    No separate store builder or messy spreadsheet needed. Switch between Overview,
                    Shop, and Orders inside the live preview to see how simple your daily workflow
                    is.
                  </p>
                </div>

                <ul className="space-y-3 text-sm text-[#dfdfe8] pt-3 border-t border-white/[0.08]">
                  {[
                    'Built-in Shop tab right beside your bio links',
                    'Automatic payment verification via signed server webhooks',
                    'Optional Cash on Delivery toggle for local orders',
                    'Email receipts sent automatically to buyers'
                  ].map(point => (
                    <li key={point} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#ff3b3b] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  className="inline-flex items-center gap-2 min-h-[44px] px-6 py-3 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-sm font-semibold text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffcc00] focus-visible:outline-offset-2"
                >
                  <span>{isSignedIn ? 'Open my Back Office' : 'Create my free store'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="order-1 lg:order-2 lg:col-span-7">
                <BackOfficeInteractiveSnapshot typedHandle={handleInput} />
              </div>
            </div>

            {/* Payment Gateways Strip */}
            <div className="rounded-2xl border border-white/[0.09] bg-[#0d0d14] p-6 sm:p-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
                <div className="space-y-1.5">
                  <h3 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
                    Accept payments customers already trust
                  </h3>
                  <p className="text-sm text-[#b2b2be]">
                    Orders mark themselves paid automatically once confirmed—no chasing payment
                    screenshots.
                  </p>
                </div>
                <span className="text-xs font-medium text-[#a4a4b2] whitespace-nowrap">
                  Plus Cash on Delivery
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-4 border-t border-white/[0.08]">
                {PAYMENT_GATEWAYS.map(gw => (
                  <div key={gw.name} className="space-y-1.5">
                    <div className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#ff3b3b] shrink-0" aria-hidden="true" />
                      <span>{gw.name}</span>
                    </div>
                    <p className="text-xs text-[#a4a4b2] leading-relaxed">{gw.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </SalesReveal>
        </section>

        {/* ==================== 5. LIVE SCANNABLE QR CODE STUDIO ==================== */}
        <section className="border-t border-white/[0.08] py-16 sm:py-24">
          <SalesReveal className="max-w-[1180px] mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6">
                <LiveQRStudioSnapshot typedHandle={handleInput} />
              </div>

              <div className="lg:col-span-6 space-y-6">
                <div className="space-y-3">
                  <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white text-balance">
                    Print-ready QR codes built right in
                  </h2>
                  <p className="text-base text-[#b2b2be] leading-relaxed">
                    Try switching colors or frame layouts on the left—that code is real and updates
                    with the username you typed at the top. Put it on business cards, menus,
                    flyers, event booths, or product boxes.
                  </p>
                </div>

                <ul className="space-y-3 text-sm text-[#dfdfe8] pt-3 border-t border-white/[0.08]">
                  {[
                    'Export sharp PNG images up to 2048 px or lossless SVG files',
                    'Real contrast check so printed codes scan fast on every phone',
                    'Switch between a branded card layout or clean plain square',
                    'Change your links or template anytime without reprinting'
                  ].map(item => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#ff3b3b] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  className="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-semibold text-white hover:text-[#ff4d4d] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff4d4d] focus-visible:outline-offset-4 rounded-sm"
                >
                  <span>{isSignedIn ? 'Open QR Studio in Back Office' : 'Claim your link & QR code free'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </SalesReveal>
        </section>

        {/* ==================== 6. COMPARISON TABLE ==================== */}
        <section className="border-t border-white/[0.08] bg-[#09090e] py-16 sm:py-24">
          <SalesReveal className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-3">
              <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white text-balance">
                Why people switch to LynK
              </h2>
              <p className="text-base text-[#b2b2be] leading-relaxed">
                Everything most link tools charge extra for is ready from day one inside one clean
                account.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.1] bg-[#0c0c12] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <caption className="sr-only">
                    Comparison between LynK and basic link-in-bio tools
                  </caption>
                  <thead>
                    <tr className="border-b border-white/[0.09] bg-white/[0.02]">
                      <th scope="col" className="py-4 px-6 text-xs font-semibold text-[#a4a4b2] w-[28%]">
                        Feature
                      </th>
                      <th scope="col" className="py-4 px-6 text-sm font-bold text-white w-[40%]">
                        <span className="inline-flex items-center gap-2">
                          <BioHubIcon variant="color" forceDefault className="w-5 h-5" />
                          <span>LynK</span>
                        </span>
                      </th>
                      <th scope="col" className="py-4 px-6 text-xs font-semibold text-[#a4a4b2] w-[32%]">
                        Basic link-in-bio tools
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08] text-sm">
                    {COMPARISON_ROWS.map(row => (
                      <tr key={row.feature}>
                        <th scope="row" className="py-4 px-6 font-medium text-[#e4e4ec] text-left">
                          {row.feature}
                        </th>
                        <td className="py-4 px-6 text-white bg-[#ff1717]/[0.05]">
                          <span className="inline-flex items-start gap-2.5">
                            <Check className="w-4 h-4 text-[#ff3b3b] shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{row.lynk}</span>
                          </span>
                        </td>
                        <td className="py-4 px-6 text-[#9f9fad]">
                          <span className="inline-flex items-start gap-2.5">
                            <Minus className="w-4 h-4 text-[#6d6d7c] shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{row.typical}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </SalesReveal>
        </section>

        {/* ==================== 7. PRICING (FREE VS PRO) ==================== */}
        <section
          id="pricing"
          className="border-t border-white/[0.08] py-16 sm:py-24 scroll-mt-16"
        >
          <SalesReveal className="max-w-[1180px] mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-3">
              <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white">
                Simple plans. Start free with zero risk.
              </h2>
              <p className="text-base text-[#b2b2be]">
                Build and publish your page free forever. Upgrade to Pro only if you want custom
                banners and branding.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.1] p-7 sm:p-8 flex flex-col justify-between gap-8">
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <h3 className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-white">
                      Free
                    </h3>
                    <div className="flex items-baseline gap-2">
                      <span className="font-['Bricolage_Grotesque',sans-serif] text-4xl font-extrabold text-white tabular-nums">
                        $0
                      </span>
                      <span className="text-sm text-[#a4a4b2]">forever</span>
                    </div>
                    <p className="text-sm text-[#b2b2be] pt-1">
                      Best for getting your personal link, shop, and QR code live right now.
                    </p>
                  </div>

                  <ul className="space-y-3 text-sm text-[#dfdfe8] pt-5 border-t border-white/[0.08]">
                    {[
                      `Your own ${PUBLIC_HANDLE_DOMAIN}/username link`,
                      `All ${BIO_TEMPLATES.length} ready-made templates`,
                      '2× large profile photo with crop, zoom & rotate',
                      'Private Back Office, Shop tab & order list',
                      'Print-ready PNG & SVG QR code downloads'
                    ].map(feat => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#a4a4b2] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => (isSignedIn ? onOpenBackOffice() : onOpenAuth('signup'))}
                  className="w-full min-h-[46px] py-3 px-5 rounded-xl border border-white/[0.16] hover:border-white/35 bg-white/[0.05] hover:bg-white/[0.1] text-sm font-semibold text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff4d4d] focus-visible:outline-offset-2"
                >
                  {isSignedIn ? 'Open Back Office' : 'Create free account'}
                </button>
              </div>

              <div className="rounded-2xl bg-[#110c0e] border border-[#ff1717]/45 p-7 sm:p-8 flex flex-col justify-between gap-8">
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-white inline-flex items-center gap-2">
                        <Crown className="w-4 h-4 text-[#ff4d4d]" aria-hidden="true" />
                        <span>Pro</span>
                      </h3>
                      <span className="text-xs font-medium text-[#ff6b6b]">For growing brands</span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-['Bricolage_Grotesque',sans-serif] text-4xl font-extrabold text-white">
                        Custom
                      </span>
                      <span className="text-sm text-[#b2b2be]">requested from account</span>
                    </div>
                    <p className="text-sm text-[#c4c4d0] pt-1">
                      Best for businesses and creators who want custom banners and brand theming.
                    </p>
                  </div>

                  <ul className="space-y-3 text-sm text-white pt-5 border-t border-white/[0.1]">
                    {[
                      'Everything included in Free',
                      'Custom top banner image with opacity & crop controls',
                      'Upload your own custom logo for branded pages',
                      'Automatic logo color extraction & theme switch',
                      'Priority branding controls & full inquiry workflow'
                    ].map(feat => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#ff3b3b] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => (isSignedIn ? onOpenBackOffice() : onOpenAuth('signup'))}
                  className="w-full min-h-[46px] py-3 px-5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-sm font-semibold text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffcc00] focus-visible:outline-offset-2"
                >
                  {isPaidUser
                    ? 'Pro active · Open Back Office'
                    : isSignedIn
                    ? 'Request Pro in Back Office'
                    : 'Start free & upgrade anytime'}
                </button>
              </div>
            </div>

            <p className="text-center text-xs text-[#9a9aa6]">
              No credit card required to join · Cancel or update your page anytime · Private per-user data
            </p>
          </SalesReveal>
        </section>

        {/* ==================== 8. PLAIN-ENGLISH FAQ ==================== */}
        <section
          id="faq"
          className="border-t border-white/[0.08] bg-[#09090e] py-16 sm:py-24 scroll-mt-16"
        >
          <SalesReveal className="max-w-[880px] mx-auto px-4 sm:px-6">
            <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white mb-8">
              Common questions
            </h2>

            <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {SALES_FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                const buttonId = `faq-btn-${idx}`;
                const panelId = `faq-panel-${idx}`;
                return (
                  <div key={item.q} className="py-5">
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        className="w-full min-h-[44px] flex items-center justify-between gap-4 text-left cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-[#ff4d4d] focus-visible:outline-offset-4"
                      >
                        <span className="font-['Bricolage_Grotesque',sans-serif] text-base sm:text-lg font-semibold text-white">
                          {item.q}
                        </span>
                        <ChevronDown
                          aria-hidden="true"
                          className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[#ff3b3b]' : 'text-[#9a9aa6]'
                          }`}
                        />
                      </button>
                    </h3>
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="accordion-grid"
                      data-open={isOpen ? 'true' : 'false'}
                    >
                      <div className="accordion-inner">
                        <p className="pt-3 text-sm sm:text-[15px] text-[#b8b8c4] leading-relaxed max-w-2xl">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </SalesReveal>
        </section>

        {/* ==================== 9. FINAL CONVERSION BAND ==================== */}
        <section className="max-w-[1180px] mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="rounded-2xl bg-[#0e0e14] border border-white/[0.1] px-6 py-12 sm:px-12 sm:py-16 text-center space-y-6">
            <BioHubIcon variant="color" forceDefault className="w-11 h-11 mx-auto" />
            <h2 className="font-['Bricolage_Grotesque',sans-serif] text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-white text-balance max-w-xl mx-auto">
              Create your free LynK page in under 3 minutes.
            </h2>
            <p className="text-sm sm:text-base text-[#b2b2be] max-w-md mx-auto leading-relaxed">
              Claim your link name, pick a template, add your links or products, and download your
              QR code right away.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="min-h-[48px] inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-sm font-semibold text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffcc00] focus-visible:outline-offset-2"
              >
                <span>{isSignedIn ? 'Open my Back Office' : 'Claim my free link'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => (isSignedIn ? onOpenBackOffice() : onOpenAuth('login'))}
                className="min-h-[48px] px-4 py-3 text-sm font-medium text-[#c4c4d0] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff4d4d] focus-visible:outline-offset-4 rounded-lg"
              >
                {isSignedIn ? 'Account settings' : 'Sign in'}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* ==================== CLEAN FOOTER ==================== */}
      <footer className="relative z-10 border-t border-white/[0.08] bg-[#060609] pb-20 sm:pb-16">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-9 flex flex-col sm:flex-row items-center justify-between gap-5 text-xs text-[#a4a4b2]">
          <div className="flex items-center gap-3">
            <BioHubWordmark size="xs" withIcon forceDefault />
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span>&copy; {new Date().getFullYear()} LynK</span>
          </div>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
          >
            {NAV_SECTIONS.map(sec => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                onClick={e => {
                  e.preventDefault();
                  jumpToSection(sec.id);
                }}
                className="hover:text-white transition-colors"
              >
                {sec.label}
              </a>
            ))}
            {onOpenBookingDemo && (
              <button
                type="button"
                onClick={onOpenBookingDemo}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Booking demo
              </button>
            )}
            <button
              type="button"
              onClick={() => (isSignedIn ? onOpenBackOffice() : onOpenAuth('login'))}
              className="hover:text-white transition-colors cursor-pointer font-semibold text-white"
            >
              {isSignedIn ? 'Back Office' : 'Sign in'}
            </button>
            {isAdmin && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="text-[#ffcc00] hover:text-white transition-colors cursor-pointer font-semibold"
              >
                Site Admin
              </button>
            )}
          </nav>
        </div>
      </footer>

      {/* ==================== COMPACT STICKY CONVERSION BAR ==================== */}
      {showStickyCta && !stickyDismissed && !mobileMenuOpen && (
        <div
          role="region"
          aria-label="Quick signup bar"
          className="fixed bottom-0 inset-x-0 z-40 border-t border-white/[0.12] bg-[#0a0a0f]/95 backdrop-blur-xl"
        >
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BioHubIcon variant="color" forceDefault className="w-6 h-6 shrink-0 hidden sm:block" />
              <span className="text-xs sm:text-sm font-semibold text-white truncate">
                {liveHandlePreview}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#ffcc00]"
              >
                <span>{isSignedIn ? 'Back Office' : 'Start free'}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setStickyDismissed(true)}
                aria-label="Dismiss quick signup bar"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#a4a4b2] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff4d4d]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
