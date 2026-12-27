/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle,
  ChevronDown,
  Clock,
  Code,
  ExternalLink,
  Globe,
  Layers,
  Menu,
  MessageSquare,
  Phone,
  Shield,
  Smartphone,
  Workflow,
  X
} from 'lucide-react';
import { ProjectItemConfig, SiteConfig, TabKey } from './siteConfig';
import WebsiteProjectsPage from './WebsiteProjectsPage';
import WebsiteServicesPage from './WebsiteServicesPage';
import WebsiteContactPage from './WebsiteContactPage';
import { BioHubWordmark } from './BioHubLogo';

function Reveal({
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
      { threshold: 0.1, rootMargin: '0px 0px -32px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ '--delay': `${delay}ms` } as React.CSSProperties}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

type ProjectFilter = 'All' | 'SaaS & OS' | 'Web Apps';
type SectionAnchor = 'site-home' | 'site-services' | 'site-projects' | 'site-process' | 'site-testimonials' | 'site-contact';

const SERVICE_ICONS = [Code, Workflow, Globe, Layers, Smartphone, Shield];

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.48 6.27 6.27 0 0 0 1.86-4.48V8.76a8.24 8.24 0 0 0 4.78 1.52V6.82a4.85 4.85 0 0 1-.87-.13z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.36 1.09 2.94.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.84c.85 0 1.71.11 2.51.34 1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2z" />
    </svg>
  );
}

interface WebsiteViewProps {
  config: SiteConfig['website'];
  bioConfig?: SiteConfig['bio'];
  footerConfig?: SiteConfig['footer'];
  offersLabel?: string;
  enabledTabs?: TabKey[];
  onSelectTab?: (tab: TabKey) => void;
  onOpenMasterkit: () => void;
  onOpenBooking: () => void;
  extraBlocks?: React.ReactNode;
}

export default function WebsiteView({
  config,
  bioConfig,
  footerConfig,
  offersLabel = 'Offers',
  enabledTabs = [],
  onSelectTab,
  onOpenMasterkit,
  onOpenBooking,
  extraBlocks
}: WebsiteViewProps) {
  const [category, setCategory] = useState<ProjectFilter>('All');
  const [budget, setBudget] = useState('$500 – $1,500');
  const [inquirySubmitted, setInquirySubmitted] = useState(false);
  const [activeNav, setActiveNav] = useState<SectionAnchor>('site-home');
  const [websitePage, setWebsitePage] = useState<'home' | 'projects' | 'services' | 'contact'>(() => {
    if (typeof window === 'undefined') return 'home';
    const hash = window.location.hash.toLowerCase();
    if (hash === '#projects') return 'projects';
    if (hash === '#services') return 'services';
    if (hash === '#contact') return 'contact';
    return 'home';
  });
  const [preselectedService, setPreselectedService] = useState<string | undefined>(undefined);
  const [preselectedProject, setPreselectedProject] = useState<ProjectItemConfig | null>(null);
  const [servicesMenuOpen, setServicesMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const brandName = footerConfig?.copyrightName?.trim() || footerConfig?.creditName?.trim() || 'LynK';

  const whatsappUrl =
    bioConfig?.whatsappUrl ||
    "https://wa.me/2348071472213?text=Hi%20Samuel%2C%20I%27d%20love%20to%20discuss%20a%20project%20with%20iamSea%20AI.";
  const instagramUrl = bioConfig?.socials.instagram || '';
  const tiktokUrl = bioConfig?.socials.tiktok || '';
  const githubUrl = bioConfig?.socials.github || '';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const services = config.services.map((service, idx) => {
    const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
    return {
      icon: <Icon className="w-5 h-5 text-[#ff1717]" />,
      title: service.title,
      desc: service.desc
    };
  });

  const projects = config.projects;
  const filteredProjects =
    category === 'All' ? projects : projects.filter(p => p.category === category);

  const steps = [
    {
      num: '01',
      title: 'Discovery & Scope',
      desc: 'We clarify your business goal, audience, and timeline in a focused call—no bloat, just a clear roadmap.'
    },
    {
      num: '02',
      title: 'Design & Prototype',
      desc: 'Clean, conversion-first layouts built around your brand so you can approve the look and flow before coding.'
    },
    {
      num: '03',
      title: 'Build & Harden',
      desc: 'Fast production code with real security basics baked in—rate limits, safe secrets, verified payments, and access rules.'
    },
    {
      num: '04',
      title: 'Launch & Support',
      desc: 'Smooth deployment, mobile speed checks, analytics setup, and practical handoff so you can scale with confidence.'
    }
  ];

  const testimonials = config.testimonials;
  const categories: ProjectFilter[] = ['All', 'SaaS & OS', 'Web Apps'];
  const budgets = ['Under $500', '$500 – $1,500', '$1,500 – $3,500', '$3,500+'];

  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#projects') {
        setWebsitePage('projects');
        setActiveNav('site-projects');
      } else if (hash === '#services') {
        setWebsitePage('services');
        setActiveNav('site-services');
      } else if (hash === '#contact') {
        setWebsitePage('contact');
        setActiveNav('site-contact');
      } else if (hash === '' || hash === '#home') {
        setWebsitePage('home');
      }
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const openProjectsPage = () => {
    setWebsitePage('projects');
    setActiveNav('site-projects');
    setMobileMenuOpen(false);
    setServicesMenuOpen(false);
    if (window.location.hash !== '#projects') {
      window.history.pushState(null, '', '#projects');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openServicesPage = () => {
    setWebsitePage('services');
    setActiveNav('site-services');
    setMobileMenuOpen(false);
    setServicesMenuOpen(false);
    if (window.location.hash !== '#services') {
      window.history.pushState(null, '', '#services');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openContactPage = (options?: { serviceTitle?: string; project?: ProjectItemConfig }) => {
    setPreselectedService(options?.serviceTitle);
    setPreselectedProject(options?.project ?? null);
    setWebsitePage('contact');
    setActiveNav('site-contact');
    setMobileMenuOpen(false);
    setServicesMenuOpen(false);
    if (window.location.hash !== '#contact') {
      window.history.pushState(null, '', '#contact');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (id: SectionAnchor) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
    setServicesMenuOpen(false);
    if (websitePage !== 'home') {
      setWebsitePage('home');
      const hash = window.location.hash.toLowerCase();
      if (hash === '#projects' || hash === '#services' || hash === '#contact') {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      window.setTimeout(() => {
        if (id === 'site-home') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return;
    }
    if (id === 'site-home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      key="website"
      id="site-home"
      className="animate-view-morph min-h-screen bg-[#fffdf7] text-[#111114] selection:bg-[#ff1717] selection:text-white relative"
    >
      {/* ==================== STICKY EDITORIAL NAVBAR (matches reference 100%) ==================== */}
      <header
        className={`sticky top-0 z-50 transition-all duration-200 ${
          scrolled
            ? 'bg-[#fffdf7]/95 backdrop-blur-md border-b border-[#e8e4dc] shadow-[0_4px_24px_rgba(17,17,20,0.04)]'
            : 'bg-[#fffdf7] border-b border-transparent'
        }`}
      >
        <div className="max-w-[1260px] mx-auto px-5 sm:px-8 h-[76px] flex items-center justify-between gap-4">
          {/* Left: Global LynK Brand Logo */}
          <button
            type="button"
            onClick={() => scrollToSection('site-home')}
            className="flex items-center cursor-pointer shrink-0 focus:outline-none active:scale-95 transition-transform"
            aria-label="LynK Home"
          >
            <BioHubWordmark size="sm" withIcon variant="light" cutoutColor="#fffdf7" />
          </button>

          {/* Center: Clean Horizontal Navigation Links */}
          <nav
            aria-label="Primary website navigation"
            className="hidden lg:flex items-center gap-7 text-[15px] font-medium text-[#1b1b1f]"
          >
            <button
              type="button"
              onClick={() => scrollToSection('site-home')}
              className={`relative py-1 transition-colors cursor-pointer whitespace-nowrap ${
                websitePage === 'home' && activeNav === 'site-home'
                  ? 'text-[#111114]'
                  : 'text-[#3c3b42] hover:text-[#111114]'
              }`}
            >
              <span>Home</span>
              {websitePage === 'home' && activeNav === 'site-home' && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#ff1717] rounded-full"
                />
              )}
            </button>

            {/* Services Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setServicesMenuOpen(true)}
              onMouseLeave={() => setServicesMenuOpen(false)}
            >
              <button
                type="button"
                onClick={openServicesPage}
                className={`relative py-1 inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  websitePage === 'services' || activeNav === 'site-services'
                    ? 'text-[#111114]'
                    : 'text-[#3c3b42] hover:text-[#111114]'
                }`}
              >
                <span>Services</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${servicesMenuOpen ? 'rotate-180' : ''}`} />
                {(websitePage === 'services' || activeNav === 'site-services') && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#ff1717] rounded-full"
                  />
                )}
              </button>

              {servicesMenuOpen && (
                <div className="absolute left-0 top-full pt-2.5 w-64 z-50">
                  <div className="rounded-2xl bg-white border border-[#e8e4dc] shadow-[0_18px_40px_rgba(17,17,20,0.09)] p-2 space-y-0.5">
                    {config.services.map(s => (
                      <button
                        key={s.title}
                        type="button"
                        onClick={openServicesPage}
                        className="w-full text-left px-3 py-2 rounded-xl text-[13px] font-medium text-[#27272a] hover:bg-[#fff3f3] hover:text-[#ff1717] transition-colors cursor-pointer truncate"
                      >
                        {s.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={openProjectsPage}
              className={`relative py-1 transition-colors cursor-pointer whitespace-nowrap ${
                websitePage === 'projects' || activeNav === 'site-projects'
                  ? 'text-[#111114]'
                  : 'text-[#3c3b42] hover:text-[#111114]'
              }`}
            >
              <span>Projects</span>
              {(websitePage === 'projects' || activeNav === 'site-projects') && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#ff1717] rounded-full"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('site-process')}
              className={`relative py-1 transition-colors cursor-pointer whitespace-nowrap ${
                activeNav === 'site-process' ? 'text-[#111114]' : 'text-[#3c3b42] hover:text-[#111114]'
              }`}
            >
              <span>About</span>
              {activeNav === 'site-process' && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#ff1717] rounded-full"
                />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenMasterkit}
              className="py-1 text-[#3c3b42] hover:text-[#ff1717] transition-colors cursor-pointer whitespace-nowrap"
            >
              {offersLabel}
            </button>

            {enabledTabs.includes('bio') && onSelectTab && (
              <button
                type="button"
                onClick={() => onSelectTab('bio')}
                className="py-1 text-[#3c3b42] hover:text-[#ff1717] transition-colors cursor-pointer whitespace-nowrap"
              >
                Links
              </button>
            )}

            <button
              type="button"
              onClick={() => openContactPage()}
              className={`relative py-1 transition-colors cursor-pointer whitespace-nowrap ${
                websitePage === 'contact' || activeNav === 'site-contact'
                  ? 'text-[#111114]'
                  : 'text-[#3c3b42] hover:text-[#111114]'
              }`}
            >
              <span>Contact</span>
              {(websitePage === 'contact' || activeNav === 'site-contact') && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#ff1717] rounded-full"
                />
              )}
            </button>
          </nav>

          {/* Right: Soft Phone Circle + Social Circles + Crimson "Let's Talk" Pill */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenBooking}
              aria-label="Book a call"
              title="Book a 30-Min Strategy Call"
              className="w-10 h-10 rounded-full bg-[#fff1f1] hover:bg-[#ffe1e1] text-[#ff1717] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Phone className="w-[17px] h-[17px]" />
            </button>

            <div className="flex items-center gap-1.5 pl-1">
              {instagramUrl && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-9 h-9 rounded-full bg-[#f4f1ea] hover:bg-[#eae5da] text-[#111114] flex items-center justify-center transition-colors"
                >
                  <InstagramIcon />
                </a>
              )}
              {tiktokUrl && (
                <a
                  href={tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  className="w-9 h-9 rounded-full bg-[#f4f1ea] hover:bg-[#eae5da] text-[#111114] flex items-center justify-center transition-colors"
                >
                  <TikTokIcon />
                </a>
              )}
              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="w-9 h-9 rounded-full bg-[#f4f1ea] hover:bg-[#eae5da] text-[#111114] flex items-center justify-center transition-colors"
                >
                  <GitHubIcon />
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={() => openContactPage()}
              className="ml-1 px-6 py-2.5 rounded-full bg-[#ff1717] hover:bg-[#df1313] text-white text-[14px] font-semibold transition-all shadow-[0_8px_22px_rgba(255,23,23,0.22)] cursor-pointer whitespace-nowrap"
            >
              Let&apos;s Talk
            </button>
          </div>

          {/* Mobile Controls */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openContactPage()}
              className="px-4 py-2 rounded-full bg-[#ff1717] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Let&apos;s Talk
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(prev => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="w-10 h-10 rounded-full bg-[#f4f1ea] text-[#111114] flex items-center justify-center cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#e8e4dc] bg-[#fffdf7] px-5 py-4 space-y-1 shadow-lg">
            {(
              [
                { label: 'Home', id: 'site-home' },
                { label: 'Services', id: 'site-services' },
                { label: 'Projects', id: 'site-projects' },
                { label: 'About', id: 'site-process' },
                { label: 'Testimonials', id: 'site-testimonials' },
                { label: 'Contact', id: 'site-contact' }
              ] as const
            ).map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'site-projects') openProjectsPage();
                  else if (item.id === 'site-services') openServicesPage();
                  else if (item.id === 'site-contact') openContactPage();
                  else scrollToSection(item.id);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                  (item.id === 'site-projects' && websitePage === 'projects') ||
                  (item.id === 'site-services' && websitePage === 'services') ||
                  (item.id === 'site-contact' && websitePage === 'contact') ||
                  (websitePage === 'home' && activeNav === item.id)
                    ? 'bg-[#fff1f1] text-[#ff1717]'
                    : 'text-[#1b1b1f] hover:bg-[#f4f1ea]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2 mt-2 border-t border-[#e8e4dc] flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenMasterkit();
                }}
                className="px-4 py-2 rounded-full border border-[#d8d2c7] text-xs font-semibold text-[#111114] cursor-pointer"
              >
                {offersLabel}
              </button>
              {enabledTabs.includes('bio') && onSelectTab && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSelectTab('bio');
                  }}
                  className="px-4 py-2 rounded-full border border-[#d8d2c7] text-xs font-semibold text-[#111114] cursor-pointer"
                >
                  Links (LynK)
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {websitePage === 'projects' ? (
        <WebsiteProjectsPage
          projects={config.projects}
          brandName={brandName}
          onBackHome={() => scrollToSection('site-home')}
          onStartProject={project => openContactPage(project ? { project } : undefined)}
          onOpenBooking={onOpenBooking}
        />
      ) : websitePage === 'services' ? (
        <WebsiteServicesPage
          services={config.services}
          projects={config.projects}
          availability={config.availability}
          brandName={brandName}
          whatsappUrl={whatsappUrl}
          onBackHome={() => scrollToSection('site-home')}
          onOpenProjects={openProjectsPage}
          onOpenContact={serviceTitle => openContactPage(serviceTitle ? { serviceTitle } : undefined)}
          onOpenBooking={onOpenBooking}
        />
      ) : websitePage === 'contact' ? (
        <WebsiteContactPage
          availability={config.availability}
          brandName={brandName}
          poweredBy={footerConfig?.poweredBy}
          whatsappUrl={whatsappUrl}
          socials={bioConfig?.socials}
          services={config.services}
          initialService={preselectedService}
          initialProject={preselectedProject}
          onClearProject={() => setPreselectedProject(null)}
          onBackHome={() => scrollToSection('site-home')}
          onOpenBooking={onOpenBooking}
          onOpenProjects={openProjectsPage}
        />
      ) : (
        <>
      {/* ==================== HERO (exact two-column composition matching reference) ==================== */}
      <section className="max-w-[1260px] mx-auto px-5 sm:px-8 pt-12 pb-20 lg:pt-16 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-7 flex flex-col items-start">
            <h1
              className="bio-stagger font-['Space_Grotesk'] font-normal text-[40px] sm:text-[52px] lg:text-[62px] leading-[1.08] tracking-[-0.03em] text-[#111114]"
              style={{ '--delay': '40ms' } as React.CSSProperties}
            >
              {config.headline}{' '}
              <span className="text-[#ff1717] font-medium">{config.headlineAccent}</span>
            </h1>

            <p
              className="bio-stagger mt-7 text-[15.5px] sm:text-[17px] font-semibold text-[#111114] tracking-[-0.01em]"
              style={{ '--delay': '110ms' } as React.CSSProperties}
            >
              {config.availability}
            </p>

            <p
              className="bio-stagger mt-3.5 text-[15.5px] sm:text-[17px] text-[#4b4a52] max-w-[560px] leading-[1.68]"
              style={{ '--delay': '170ms' } as React.CSSProperties}
            >
              {config.intro}
            </p>

            <div
              className="bio-stagger flex flex-wrap items-center gap-3.5 mt-9"
              style={{ '--delay': '230ms' } as React.CSSProperties}
            >
              <button
                type="button"
                onClick={() => openContactPage()}
                className="group inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#ff1717] hover:bg-[#dc1212] text-white text-[15px] font-semibold transition-all shadow-[0_12px_30px_rgba(255,23,23,0.22)] cursor-pointer"
              >
                <span>Get a Free Quote</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                type="button"
                onClick={openProjectsPage}
                className="inline-flex items-center justify-center px-7 py-4 rounded-full bg-transparent border border-[#111114]/25 hover:border-[#ff1717] hover:text-[#ff1717] text-[#111114] text-[15px] font-medium transition-colors cursor-pointer"
              >
                View Projects
              </button>
            </div>
          </div>

          {/* Right Rounded Portrait Card with Circular Halo Backdrop */}
          <div
            className="bio-stagger lg:col-span-5 flex justify-center lg:justify-end"
            style={{ '--delay': '140ms' } as React.CSSProperties}
          >
            <div className="relative w-full max-w-[445px] aspect-square sm:aspect-[1/1.02] rounded-[28px] bg-[#f3f1eb] overflow-hidden shadow-[0_24px_60px_rgba(17,17,20,0.06)]">
              {/* Soft circular backdrop halo matching reference */}
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[46%] w-[82%] h-[82%] rounded-full bg-[#e6e3da]"
              />
              {config.posterUrl?.trim() ? (
                <img
                  src={config.posterUrl.trim()}
                  alt={brandName}
                  referrerPolicy="no-referrer"
                  className="relative z-10 w-full h-full object-cover object-top"
                />
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== SERVICES ==================== */}
      <section
        id="site-services"
        className="bg-white py-20 lg:py-24 border-y border-[#ebe6dc] scroll-mt-16"
      >
        <div className="max-w-[1260px] mx-auto px-5 sm:px-8 space-y-12">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-['Space_Grotesk'] font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-[#111114]">
                End-to-end digital solutions built for growth
              </h2>
            </div>
            <p className="text-sm sm:text-base text-[#5a5861] max-w-md leading-relaxed">
              Clean design, dependable engineering, and security built in from the start.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service, idx) => (
              <Reveal key={service.title} delay={idx * 55} className="h-full">
                <div className="group h-full bg-[#fffdf7] border border-[#e8e4dc] hover:border-[#ff1717]/45 rounded-2xl p-7 space-y-4 transition-all duration-200 hover:shadow-[0_14px_34px_rgba(17,17,20,0.06)]">
                  <div className="w-11 h-11 rounded-xl bg-[#fff1f1] border border-[#ff1717]/15 flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                    {service.icon}
                  </div>
                  <h3 className="font-['Space_Grotesk'] text-[19px] font-semibold text-[#111114]">
                    {service.title}
                  </h3>
                  <p className="text-[#525059] text-sm leading-[1.68]">
                    {service.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={openServicesPage}
              className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#fffdf7] border border-[#111114]/20 hover:border-[#ff1717] hover:bg-[#ff1717] text-[#111114] hover:text-white text-sm font-semibold transition-all cursor-pointer shadow-[0_6px_18px_rgba(17,17,20,0.04)]"
            >
              <span>Explore all services, process &amp; FAQ</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </section>

      {/* ==================== SELECTED WORK / PROJECTS ==================== */}
      <section
        id="site-projects"
        className="max-w-[1260px] mx-auto px-5 sm:px-8 py-20 lg:py-24 space-y-10 scroll-mt-16"
      >
        <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-lg">
            <h2 className="font-['Space_Grotesk'] font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-[#111114]">
              Systems built for real outcomes
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                  category === cat
                    ? 'bg-[#ff1717] border-[#ff1717] text-white shadow-[0_8px_20px_rgba(255,23,23,0.2)]'
                    : 'bg-white border-[#dfd9ce] text-[#3c3b42] hover:border-[#ff1717]/60 hover:text-[#111114]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredProjects.map((project, idx) => {
            const isFeatured = category === 'All' && idx === 0;
            return (
              <Reveal
                key={project.title}
                delay={idx * 55}
                className={`h-full ${isFeatured ? 'md:col-span-2' : ''}`}
              >
                <article
                  className={`group h-full bg-white border border-[#e8e4dc] hover:border-[#ff1717]/45 rounded-3xl overflow-hidden flex flex-col transition-all duration-200 hover:shadow-[0_18px_44px_rgba(17,17,20,0.07)] ${
                    isFeatured ? 'md:grid md:grid-cols-12' : ''
                  }`}
                >
                  {/* Browser-Framed Snapshot */}
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${project.title} live website`}
                    className={`relative block bg-[#f6f3ec] overflow-hidden border-[#ece7dd] ${
                      isFeatured
                        ? 'md:col-span-7 border-b md:border-b-0 md:border-r flex flex-col'
                        : 'border-b'
                    }`}
                  >
                    <div className="relative z-10 h-9 px-4 bg-[#f3efe7] border-b border-[#e5dfd3] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#d7d0c2]" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#d7d0c2]" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#d7d0c2]" />
                      </div>
                      <span className="text-[11px] font-medium text-[#66636b] truncate">
                        {project.domain}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#737079] group-hover:text-[#ff1717] transition-colors" />
                    </div>

                    <div
                      className={`relative w-full overflow-hidden bg-[#eae6dc] ${
                        isFeatured
                          ? 'aspect-[16/10] md:flex-1 md:aspect-auto md:min-h-[320px]'
                          : 'aspect-[16/10]'
                      }`}
                    >
                      {project.image?.trim() ? (
                        <img
                          src={project.image.trim()}
                          alt={project.imageAlt}
                          loading="lazy"
                          className="w-full h-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                        />
                      ) : null}
                    </div>
                  </a>

                  {/* Meta & Actions */}
                  <div
                    className={`p-6 flex-1 flex flex-col justify-between gap-5 ${
                      isFeatured ? 'md:col-span-5 md:p-8' : ''
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ff1717]">
                          {project.tag}
                        </span>
                        <span className="text-[11px] font-medium text-[#525059]">
                          {project.outcome}
                        </span>
                      </div>
                      <h3
                        className={`font-['Space_Grotesk'] font-semibold text-[#111114] group-hover:text-[#ff1717] transition-colors ${
                          isFeatured ? 'text-2xl sm:text-[28px]' : 'text-xl sm:text-2xl'
                        }`}
                      >
                        {project.title}
                      </h3>
                      <p className="text-sm text-[#525059] leading-[1.68]">
                        {project.summary}
                      </p>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-[#efeae0]">
                      <div className="flex flex-wrap gap-2">
                        {project.stack.map(tech => (
                          <span
                            key={tech}
                            className="text-[11px] font-medium text-[#3c3b42] bg-[#f5f2eb] border border-[#e7e1d5] px-2.5 py-1 rounded-md"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <a
                          href={project.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111114] text-white text-xs font-semibold hover:bg-[#ff1717] transition-colors"
                        >
                          <span>Visit Live Site</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openContactPage({ project })}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#ff1717] hover:text-[#111114] transition-colors cursor-pointer"
                        >
                          <span>Build similar</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={openProjectsPage}
            className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white border border-[#111114]/20 hover:border-[#ff1717] hover:bg-[#ff1717] text-[#111114] hover:text-white text-sm font-semibold transition-all cursor-pointer shadow-[0_6px_18px_rgba(17,17,20,0.04)]"
          >
            <span>Explore all {projects.length} projects &amp; case studies</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </section>

      {/* ==================== PROCESS ==================== */}
      <section
        id="site-process"
        className="bg-[#faf6ee] py-20 lg:py-24 border-y border-[#ebe6dc] scroll-mt-16"
      >
        <div className="max-w-[1260px] mx-auto px-5 sm:px-8 space-y-12">
          <Reveal className="space-y-2 max-w-xl">
            <h2 className="font-['Space_Grotesk'] font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-[#111114]">
              From idea to live launch in four clear steps
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((step, idx) => (
              <Reveal key={step.num} delay={idx * 65} className="h-full">
                <div className="h-full bg-white border border-[#e8e4dc] rounded-2xl p-6 space-y-3 hover:border-[#ff1717]/40 transition-colors">
                  <span className="font-['Space_Grotesk'] font-bold text-3xl text-[#ff1717] tabular-nums">
                    {step.num}
                  </span>
                  <h3 className="font-['Space_Grotesk'] text-lg font-semibold text-[#111114]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#525059] leading-[1.66]">{step.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== TESTIMONIALS + OFFERS BRIDGE ==================== */}
      <section
        id="site-testimonials"
        className="max-w-[1260px] mx-auto px-5 sm:px-8 py-20 lg:py-24 space-y-12 scroll-mt-16"
      >
        <Reveal className="space-y-2 max-w-xl">
          <h2 className="font-['Space_Grotesk'] font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-[#111114]">
            Trusted by founders &amp; teams
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, idx) => (
            <Reveal key={t.author} delay={idx * 70} className="h-full">
              <div className="h-full bg-white border border-[#e8e4dc] rounded-2xl p-7 flex flex-col justify-between gap-6">
                <p className="text-sm sm:text-[15.5px] text-[#27272a] leading-[1.7]">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="pt-4 border-t border-[#efeae0]">
                  <div className="font-['Space_Grotesk'] font-semibold text-sm text-[#111114]">
                    {t.author}
                  </div>
                  <div className="text-xs text-[#66636b] mt-0.5">{t.role}</div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        {/* High-Contrast Offers Callout Band */}
        <Reveal delay={90}>
          <div className="rounded-3xl bg-[#111114] text-white p-7 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 overflow-hidden relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#ff1717]/25 blur-3xl"
            />
            <div className="relative z-10 space-y-1.5">
              <h3 className="font-['Space_Grotesk'] text-2xl sm:text-[26px] font-semibold tracking-tight text-white">
                Already building with AI?
              </h3>
              <p className="text-sm sm:text-[15px] text-[#b8b8c2] max-w-lg leading-relaxed">
                Audit your own app in 5 minutes with the AI App Security Masterkit before launching to real customers.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenMasterkit}
              className="relative z-10 shrink-0 inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#ff1717] hover:bg-[#dc1212] text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              <span>Explore {offersLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </Reveal>
      </section>

      {/* ==================== CONTACT ==================== */}
      <section
        id="site-contact"
        className="bg-[#faf6ee] py-20 lg:py-24 border-t border-[#ebe6dc] scroll-mt-16"
      >
        <div className="max-w-[1260px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <Reveal className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <h2 className="font-['Space_Grotesk'] font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-[#111114]">
                Ready to build something that pays for itself?
              </h2>
              <p className="text-sm sm:text-base text-[#525059] leading-[1.7]">
                Tell me what you&apos;re launching and your rough timeline. You&apos;ll hear back within 24 hours with a straight plan and quote.
              </p>
            </div>

            <div className="space-y-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-4 rounded-2xl bg-white border border-[#e8e4dc] hover:border-[#ff1717] transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#fff1f1] border border-[#ff1717]/20 flex items-center justify-center">
                    <MessageSquare className="w-4 h-4 text-[#ff1717]" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#111114]">WhatsApp Direct</div>
                    <div className="text-xs text-[#66636b]">Fastest reply for urgent quotes</div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#737079]" />
              </a>

              <button
                type="button"
                onClick={onOpenBooking}
                className="w-full flex items-center justify-between p-4 rounded-2xl bg-white border border-[#e8e4dc] hover:border-[#ff1717] text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#f5f2eb] border border-[#e4ded2] flex items-center justify-center">
                    <Clock className="w-4 h-4 text-[#111114]" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#111114]">Book a 30-Min Strategy Call</div>
                    <div className="text-xs text-[#66636b]">Walk through scope, tech stack &amp; budget</div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#737079]" />
              </button>
            </div>
          </Reveal>

          <Reveal delay={90} className="lg:col-span-7">
            <div className="relative bg-white border border-[#e8e4dc] rounded-3xl p-6 sm:p-9 shadow-[0_20px_54px_rgba(17,17,20,0.06)] overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#ff1717] via-[#ff4d4d] to-[#ffcc00]" />

              {inquirySubmitted ? (
                <div className="py-12 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-[#fff1f1] border border-[#ff1717] text-[#ff1717] flex items-center justify-center mx-auto check-pop">
                    <CheckCircle className="w-7 h-7" />
                  </div>
                  <h3 className="font-['Space_Grotesk'] text-2xl font-semibold text-[#111114]">
                    Brief received
                  </h3>
                  <p className="text-sm text-[#525059] max-w-sm mx-auto">
                    Thanks for reaching out. I&apos;ll review your project details and reply within 24 hours.
                  </p>
                  <button
                    type="button"
                    onClick={() => setInquirySubmitted(false)}
                    className="mt-2 px-6 py-2.5 rounded-full border border-[#d6d0c4] text-sm font-semibold text-[#111114] hover:border-[#ff1717] hover:text-[#ff1717] cursor-pointer"
                  >
                    Send another inquiry
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    setInquirySubmitted(true);
                  }}
                  className="space-y-5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#525059] mb-2">
                        Your Name
                      </label>
                      <input
                        required
                        type="text"
                        placeholder="Samuel Adeyemi"
                        className="w-full px-4 py-3 rounded-xl bg-[#faf9f5] border border-[#dfd9ce] focus:border-[#ff1717] focus:outline-none text-sm text-[#111114] placeholder:text-[#969188]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#525059] mb-2">
                        Email Address
                      </label>
                      <input
                        required
                        type="email"
                        placeholder="you@company.com"
                        className="w-full px-4 py-3 rounded-xl bg-[#faf9f5] border border-[#dfd9ce] focus:border-[#ff1717] focus:outline-none text-sm text-[#111114] placeholder:text-[#969188]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#525059] mb-2">
                      What do you need?
                    </label>
                    <select className="w-full px-4 py-3 rounded-xl bg-[#faf9f5] border border-[#dfd9ce] focus:border-[#ff1717] focus:outline-none text-sm text-[#111114]">
                      <option>Website Design &amp; Development</option>
                      <option>AI Automation / WhatsApp Bot</option>
                      <option>E-Commerce &amp; Paystack Integration</option>
                      <option>App Security Audit &amp; Fixes</option>
                      <option>UI/UX Design &amp; Prototyping</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#525059] mb-2">
                      Estimated Budget
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {budgets.map(option => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setBudget(option)}
                          className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            budget === option
                              ? 'bg-[#ff1717] border-[#ff1717] text-white'
                              : 'bg-[#faf9f5] border-[#dfd9ce] text-[#3c3b42] hover:border-[#ff1717]/60'
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#525059] mb-2">
                      Project Brief
                    </label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Briefly describe your goals, key features, and target launch date..."
                      className="w-full px-4 py-3 rounded-xl bg-[#faf9f5] border border-[#dfd9ce] focus:border-[#ff1717] focus:outline-none text-sm text-[#111114] placeholder:text-[#969188] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-4 px-6 rounded-full bg-[#ff1717] hover:bg-[#dc1212] text-white font-semibold text-sm sm:text-base shadow-[0_12px_28px_rgba(255,23,23,0.22)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Request a Free Quote</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {extraBlocks}
        </>
      )}
    </div>
  );
}
