/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Shield,
  CheckCircle,
  AlertTriangle,
  Lock,
  Zap,
  Code,
  ArrowRight,
  ChevronDown,
  X,
  Check,
  Coffee,
  ChevronRight,
  Briefcase
} from 'lucide-react';
import WebsiteView from './WebsiteView';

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
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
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

function CountUp({ target, duration = 700 }: { target: number; duration?: number }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return <>{value}</>;
}

function TikTokIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07Z" />
    </svg>
  );
}

function InstagramIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069ZM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0Zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881Z" />
    </svg>
  );
}

function WhatsAppIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

function GitHubIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function BrandWordmark({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const isLg = size === 'lg';
  return (
    <span className={`inline-flex items-center select-none ${isLg ? 'gap-2.5' : 'gap-1.5'}`}>
      <span className={`inline-flex items-baseline leading-none ${isLg ? 'text-[34px]' : 'text-[24px]'}`}>
        <span className="font-['Space_Grotesk'] italic font-bold tracking-tight text-white">
          iam
        </span>
        <span className="font-['Yellowtail'] text-[#ff1717] pl-0.5 pr-1 drop-shadow-[0_0_12px_rgba(255,23,23,0.45)]">
          Sea
        </span>
      </span>
      <span
        className={`font-['Space_Grotesk'] italic font-bold tracking-wide text-white border border-[#ff1717] bg-[#160808] rounded-md shadow-[0_0_12px_rgba(255,23,23,0.3)] ${
          isLg ? 'text-sm px-2 py-0.5' : 'text-[11px] px-1.5 py-0.5'
        }`}
      >
        AI
      </span>
    </span>
  );
}

export default function App() {
  // Active view: 'bio' (Links), 'main' (Masterkit), or 'website' (Website)
  const [activeView, setActiveView] = useState<'bio' | 'main' | 'website'>('bio');

  // Security Score Calculator State (10 items)
  const [ticked, setTicked] = useState<Record<number, boolean>>({});

  // FAQ Open State
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Consultation Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');

  // Modal Form State
  const [bookingSubmitted, setBookingSubmitted] = useState(false);

  // Scroll progress bar (Masterkit & Website views)
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    if (activeView === 'bio') {
      setScrollProgress(0);
      return;
    }
    const updateProgress = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      setScrollProgress(total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0);
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [activeView]);

  const toggleItem = (index: number) => {
    setTicked(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const navigateToMainSection = (sectionId?: string) => {
    setActiveView('main');
    if (sectionId) {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 90);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const statements = [
    'No secret key, service key or API token appears in my front-end code or public repo.',
    'My .env file is git-ignored and was never committed, even in an old commit.',
    'Every database table that holds user data has access rules switched on.',
    "A logged-in user cannot see another user's records by changing an ID in the URL.",
    'Login, password reset and OTP endpoints limit how many attempts one person can make.',
    "Payment success is confirmed by my server through a verified webhook, not by the browser.",
    'Admin pages and admin API routes check the role on the server.',
    'File uploads are limited by type and size and are not publicly listable.',
    'My AI feature has a spending cap and cannot be told to reveal its own instructions or data.',
    'I get an alert when something unusual happens, and I can rotate every key within 15 minutes.'
  ];

  const score = Object.values(ticked).filter(Boolean).length;
  const touched = Object.keys(ticked).filter(k => ticked[Number(k)]).length > 0;

  let verdictTitle = 'Tap what is true';
  let verdictColor = '#b8b8c2';
  let verdictText = 'Your result appears here as you tap the statements.';

  if (!touched && score === 0) {
    verdictTitle = 'Tap what is true';
    verdictColor = '#b8b8c2';
    verdictText = 'Your result appears here as you tap the statements.';
  } else if (score >= 9) {
    verdictTitle = 'Solid base';
    verdictColor = '#22c55e';
    verdictText = 'Use the Masterkit to find the gaps you cannot see yet.';
  } else if (score >= 6) {
    verdictTitle = 'Typical';
    verdictColor = '#f59e0b';
    verdictText = 'Fix the unticked items this week, starting with data access and secrets.';
  } else if (score >= 3) {
    verdictTitle = 'Exposed';
    verdictColor = '#f97316';
    verdictText = 'Pause marketing and paid traffic until secrets, login and database rules are fixed.';
  } else {
    verdictTitle = 'Treat as compromised';
    verdictColor = '#ff1717';
    verdictText = 'Start with the incident playbook, then rebuild from the basics. Tap statements above as they become true.';
  }

  const faqs = [
    {
      q: 'Do I need to know how to code?',
      a: 'No. The guide explains each idea in plain English, gives a 60-second test for every hole, and the prompts let your AI tool do the technical work while you verify.'
    },
    {
      q: 'Which tools and stacks does it cover?',
      a: 'The method works with any AI builder, such as Lovable, Bolt, Replit, Cursor and Claude. Code templates cover Next.js, Supabase, Firebase and Express, with Paystack and Flutterwave payment flows.'
    },
    {
      q: 'What do I receive?',
      a: 'The guide as a document you can read online or download as PDF, plus a zip of code, checklists, prompts and rules files. Everything is delivered instantly.'
    },
    {
      q: 'Is this a penetration test?',
      a: 'No. It is a structured self-audit and fix guide. It makes your app much harder to attack and faster to repair, but it is not a certificate or a guarantee.'
    },
    {
      q: 'Is the Crash Course really for beginners?',
      a: 'Yes. It starts with accounts and a first deploy, then builds six projects, from a link-in-bio page to payments in test mode and a safe AI assistant. Each has exercises and tasks.'
    },
    {
      q: 'How do updates work?',
      a: 'You get lifetime access to all future security updates and prompt additions as AI tooling evolves.'
    }
  ];

  const connectLinks = [
    {
      icon: <Shield className="w-[18px] h-[18px] text-[#ff3b3b]" />,
      title: 'App Security Masterkit',
      subtitle: '58 checks, working code & prompts',
      featured: true,
      action: () => navigateToMainSection('offers')
    },
    {
      icon: <Briefcase className="w-[18px] h-[18px] text-white/90" />,
      title: 'Websites & Services',
      subtitle: 'Work, process & project quotes',
      action: () => {
        setActiveView('website');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    {
      icon: <Code className="w-[18px] h-[18px] text-white/90" />,
      title: 'Vibe Coding Crash Course',
      subtitle: '6 hands-on beginner projects',
      url: 'https://selar.com',
      external: true
    },
    {
      icon: <CheckCircle className="w-[18px] h-[18px] text-white/90" />,
      title: '5-Minute Security Check',
      subtitle: 'See if your app leaks user data',
      action: () => navigateToMainSection('score')
    },
    {
      icon: <Coffee className="w-[18px] h-[18px] text-white/90" />,
      title: 'Book a 1-on-1 Review',
      subtitle: 'Private walkthrough of your app',
      action: () => {
        setModalTitle('Book a 1-on-1 Review');
        setBookingSubmitted(false);
        setModalOpen(true);
      }
    },
    {
      icon: <WhatsAppIcon className="w-[18px] h-[18px] text-white/90" />,
      title: 'WhatsApp',
      subtitle: 'Direct chat & updates',
      url: 'https://wa.me/2348071472213',
      external: true
    },
    {
      icon: <GitHubIcon className="w-[18px] h-[18px] text-white/90" />,
      title: 'GitHub',
      subtitle: 'github.com/sammeeyr',
      url: 'https://github.com/sammeeyr',
      external: true
    }
  ];

  return (
    <div className="min-h-screen bg-[#040406] text-white font-['Inter',system-ui,sans-serif] antialiased selection:bg-[#ff1717] selection:text-white relative overflow-x-clip flex flex-col">
      {/* Techie Animated Gradient Mesh Canvas */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        {/* Base deep gradient */}
        <div className="absolute inset-0 bg-[linear-gradient(160deg,#040406_0%,#090609_48%,#05070e_100%)]" />
        {/* Drifting crimson glow */}
        <div className="bio-mesh-a absolute -top-28 -left-24 w-[560px] h-[560px] rounded-full bg-[radial-gradient(circle,rgba(255,23,23,0.28)_0%,rgba(140,8,18,0.12)_45%,transparent_72%)] blur-3xl" />
        {/* Drifting cobalt chip glow */}
        <div className="bio-mesh-b absolute top-1/4 -right-32 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.22)_0%,rgba(29,78,216,0.08)_48%,transparent_74%)] blur-3xl" />
        {/* Drifting deep ember glow */}
        <div className="bio-mesh-c absolute -bottom-32 left-1/3 w-[540px] h-[540px] rounded-full bg-[radial-gradient(circle,rgba(190,18,60,0.18)_0%,rgba(10,10,16,0)_72%)] blur-3xl" />
        {/* Architectural grid masked with radial vignette */}
        <div className="bio-grid absolute inset-0" />
        {/* Subtle tactile grain */}
        <div className="bio-grain absolute inset-0" />
      </div>

      {/* Minimal Header with Sliding Morph Switcher */}
      <header className="sticky top-0 z-50 bg-[#040406]/70 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            className="flex items-center cursor-pointer focus:outline-none active:scale-95 transition-transform"
            onClick={() => setActiveView('bio')}
            aria-label="iamSea AI home"
          >
            <BrandWordmark />
          </button>

          {/* Shared Sliding Pill Switcher */}
          <nav
            aria-label="View switcher"
            className="relative grid grid-cols-3 items-center bg-white/[0.05] p-1 rounded-full border border-white/[0.09] w-[248px] sm:w-[296px]"
          >
            <span
              aria-hidden="true"
              className={`absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-full bg-[#ff1717] shadow-[0_0_20px_rgba(255,23,23,0.45)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                activeView === 'main'
                  ? 'translate-x-full'
                  : activeView === 'website'
                  ? 'translate-x-[200%]'
                  : 'translate-x-0'
              }`}
            />
            <button
              type="button"
              onClick={() => {
                setActiveView('bio');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={activeView === 'bio' ? 'page' : undefined}
              className={`relative z-10 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeView === 'bio' ? 'text-white' : 'text-[#a8a8b3] hover:text-white'
              }`}
            >
              Links
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('main');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={activeView === 'main' ? 'page' : undefined}
              className={`relative z-10 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeView === 'main' ? 'text-white' : 'text-[#a8a8b3] hover:text-white'
              }`}
            >
              Masterkit
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('website');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={activeView === 'website' ? 'page' : undefined}
              className={`relative z-10 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeView === 'website' ? 'text-white' : 'text-[#a8a8b3] hover:text-white'
              }`}
            >
              Website
            </button>
          </nav>
        </div>
        {activeView !== 'bio' && (
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/[0.04] pointer-events-none"
          >
            <div
              className="h-full origin-left bg-gradient-to-r from-[#ff1717] via-[#ff4d4d] to-[#2563eb] shadow-[0_0_10px_rgba(255,23,23,0.65)] transition-transform duration-100 ease-out"
              style={{ transform: `scaleX(${scrollProgress})` }}
            />
          </div>
        )}
      </header>

      {/* Main Container */}
      <main className="relative z-10 flex-1">
        {activeView === 'bio' ? (
          /* =======================================================
           * LINK IN BIO
           * ======================================================= */
          <div
            key="bio"
            className="min-h-[calc(100vh-11rem)] py-12 sm:py-16 px-4 sm:px-6 flex items-center justify-center animate-view-morph"
          >
            <div className="w-full max-w-[420px] mx-auto">
              {/* Clean Profile Identity */}
              <div className="text-center mb-8">
                {/* Avatar with Organic Morphing Aura */}
                <div className="bio-avatar-in relative inline-flex items-center justify-center mb-5">
                  <div
                    aria-hidden="true"
                    className="avatar-morph-halo absolute -inset-2.5 bg-[conic-gradient(from_140deg,#ff1717,rgba(37,99,235,0.85),#ff3b3b,rgba(255,23,23,0.15),#ff1717)] opacity-75 blur-[6px]"
                  />
                  <div
                    aria-hidden="true"
                    className="avatar-morph-halo absolute -inset-[3px] bg-[conic-gradient(from_140deg,#ff1717,#2563eb,#ff1717)] opacity-90"
                  />
                  <div className="relative w-24 h-24 sm:w-[104px] sm:h-[104px] rounded-full overflow-hidden bg-[#0a0a0c] ring-2 ring-[#040406] shadow-2xl">
                    <img
                      src="/assets/aistudio/Snapchat-1677359365_50e8c967.jpg"
                      alt="Samuel Emmanuel"
                      className="w-full h-full object-cover object-[50%_22%] scale-[1.5] origin-[10%_45%]"
                    />
                  </div>
                </div>

                <h1
                  className="bio-stagger flex justify-center"
                  style={{ '--delay': '70ms' } as React.CSSProperties}
                >
                  <BrandWordmark size="lg" />
                </h1>

                <p
                  className="bio-stagger mt-2 text-xs font-medium tracking-[0.14em] uppercase text-[#a8a8b3]"
                  style={{ '--delay': '120ms' } as React.CSSProperties}
                >
                  Samuel Emmanuel
                </p>

                <p
                  className="bio-stagger mt-3 text-sm sm:text-[15px] text-[#d4d4dc] leading-relaxed"
                  style={{ '--delay': '170ms' } as React.CSSProperties}
                >
                  Build with AI. Ship safely. Abuja.
                </p>

                {/* Social Icon Row */}
                <div
                  className="bio-stagger flex items-center justify-center gap-3 mt-6"
                  style={{ '--delay': '220ms' } as React.CSSProperties}
                >
                  <a
                    href="https://www.tiktok.com/@iamsaea"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="TikTok"
                    title="TikTok"
                    className="p-2.5 rounded-full bg-white/[0.045] backdrop-blur-md text-white/90 border border-white/[0.1] hover:border-[#ff1717] hover:bg-[#ff1717] hover:text-white hover:shadow-[0_0_20px_rgba(255,23,23,0.45)] hover:-translate-y-0.5 active:scale-95 transition-all"
                  >
                    <TikTokIcon className="w-4 h-4" />
                  </a>
                  <a
                    href="https://Instagram.com/iamsaea"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    title="Instagram"
                    className="p-2.5 rounded-full bg-white/[0.045] backdrop-blur-md text-white/90 border border-white/[0.1] hover:border-[#ff1717] hover:bg-[#ff1717] hover:text-white hover:shadow-[0_0_20px_rgba(255,23,23,0.45)] hover:-translate-y-0.5 active:scale-95 transition-all"
                  >
                    <InstagramIcon className="w-4 h-4" />
                  </a>
                  <a
                    href="https://wa.me/2348071472213"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    title="WhatsApp"
                    className="p-2.5 rounded-full bg-white/[0.045] backdrop-blur-md text-white/90 border border-white/[0.1] hover:border-[#ff1717] hover:bg-[#ff1717] hover:text-white hover:shadow-[0_0_20px_rgba(255,23,23,0.45)] hover:-translate-y-0.5 active:scale-95 transition-all"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                  </a>
                  <a
                    href="https://github.com/sammeeyr"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub"
                    title="GitHub"
                    className="p-2.5 rounded-full bg-white/[0.045] backdrop-blur-md text-white/90 border border-white/[0.1] hover:border-[#ff1717] hover:bg-[#ff1717] hover:text-white hover:shadow-[0_0_20px_rgba(255,23,23,0.45)] hover:-translate-y-0.5 active:scale-95 transition-all"
                  >
                    <GitHubIcon className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Clean Morphing Link Stack */}
              <div className="space-y-3">
                {connectLinks.map((link, index) => (
                  <button
                    key={link.title}
                    type="button"
                    style={{ '--delay': `${260 + index * 55}ms` } as React.CSSProperties}
                    onClick={() => {
                      if (link.action) {
                        link.action();
                      } else if (link.external && link.url) {
                        window.open(link.url, '_blank', 'noopener,noreferrer');
                      }
                    }}
                    className={`bio-stagger link-card-morph w-full group px-4 py-3.5 rounded-2xl backdrop-blur-md border flex items-center justify-between text-left cursor-pointer ${
                      link.featured
                        ? 'bg-gradient-to-r from-[#24090c]/90 via-[#160a0d]/85 to-[#0d0d12]/85 border-[#ff1717]/65 shadow-[0_10px_32px_rgba(255,23,23,0.16)] hover:border-[#ff1717] hover:shadow-[0_14px_38px_rgba(255,23,23,0.3)]'
                        : 'bg-white/[0.04] border-white/[0.09] hover:border-[#ff1717]/60 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center space-x-3.5 min-w-0 relative z-10">
                      <div
                        className={`w-10 h-10 shrink-0 rounded-xl border flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:-rotate-3 ${
                          link.featured
                            ? 'bg-[#ff1717]/15 border-[#ff1717]/45'
                            : 'bg-white/[0.04] border-white/[0.1] group-hover:border-[#ff1717]/45 group-hover:bg-[#ff1717]/10'
                        }`}
                      >
                        {link.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="font-['Space_Grotesk'] font-bold text-[15px] text-white leading-snug truncate">
                          {link.title}
                        </div>
                        <div className="text-xs text-[#9c9ca8] truncate">
                          {link.subtitle}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="relative z-10 w-4 h-4 shrink-0 text-[#7d7d8a] group-hover:translate-x-1 group-hover:text-[#ff3b3b] transition-all duration-300" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : activeView === 'main' ? (
          /* =======================================================
           * MASTERKIT PAGE
           * ======================================================= */
          <div key="main" className="animate-view-morph">
            {/* HERO SECTION */}
            <section className="max-w-[1120px] mx-auto px-6 pt-12 pb-20 lg:pt-16 lg:pb-24">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                <div className="lg:col-span-7 flex flex-col gap-6 items-start">
                  <div
                    className="bio-stagger inline-flex items-center gap-2"
                    style={{ '--delay': '40ms' } as React.CSSProperties}
                  >
                    <span className="w-6 h-[3px] bg-[#ff1717] rounded-full" />
                    <span className="text-xs sm:text-sm font-bold text-[#ff3b3b] tracking-[0.14em] uppercase">
                      AI App Security Masterkit
                    </span>
                  </div>

                  <h1
                    className="bio-stagger font-['Space_Grotesk'] italic font-bold text-4xl sm:text-5xl lg:text-[54px] leading-[1.06] tracking-[-1.5px] uppercase text-white"
                    style={{ '--delay': '100ms' } as React.CSSProperties}
                  >
                    Can a stranger read your users&apos;{' '}
                    <span className="text-[#ff1717]">data?</span>
                  </h1>

                  <p
                    className="bio-stagger text-base sm:text-lg text-[#b8b8c2] max-w-[620px] leading-relaxed"
                    style={{ '--delay': '160ms' } as React.CSSProperties}
                  >
                    If you built your app with Lovable, Bolt, Cursor or Claude, there is a real chance the answer is yes. Find and fix the holes AI leaves behind, with 58 checks, working code and 20 audit prompts. No security background needed.
                  </p>

                  <div
                    className="bio-stagger flex flex-wrap gap-4 pt-2"
                    style={{ '--delay': '220ms' } as React.CSSProperties}
                  >
                    <a
                      href="#offers"
                      className="link-card-morph bg-[#ff1717] text-white font-bold text-base px-7 py-3.5 rounded-full hover:bg-[#e50914] shadow-[0_0_24px_rgba(255,23,23,0.45)] flex items-center space-x-2 group"
                    >
                      <span className="relative z-10">Get the Masterkit</span>
                      <ArrowRight className="relative z-10 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </a>
                    <a
                      href="#score"
                      className="link-card-morph border border-[#3a3a44] bg-[#111114] text-white font-semibold text-base px-7 py-3.5 rounded-full hover:border-[#ff1717] hover:bg-[#1a0a0a]"
                    >
                      <span className="relative z-10">Take the free 5-minute score</span>
                    </a>
                  </div>

                  <div
                    className="bio-stagger grid grid-cols-2 sm:grid-cols-4 gap-6 mt-4 pt-7 border-t border-[#222228] w-full text-[#9a9aa6] text-xs sm:text-sm"
                    style={{ '--delay': '280ms' } as React.CSSProperties}
                  >
                    <div>
                      <span className="block font-['Space_Grotesk'] italic text-2xl font-bold text-white tabular-nums">
                        <CountUp target={58} />
                      </span>
                      audit checks
                    </div>
                    <div>
                      <span className="block font-['Space_Grotesk'] italic text-2xl font-bold text-[#ff1717] tabular-nums">
                        <CountUp target={23} />
                      </span>
                      marked Critical
                    </div>
                    <div>
                      <span className="block font-['Space_Grotesk'] italic text-2xl font-bold text-white tabular-nums">
                        <CountUp target={20} />
                      </span>
                      copy-paste prompts
                    </div>
                    <div>
                      <span className="block font-['Space_Grotesk'] italic text-2xl font-bold text-white tabular-nums">
                        <CountUp target={7} duration={550} />
                      </span>
                      security domains
                    </div>
                  </div>
                </div>

                {/* Brand Poster Visual */}
                <div
                  className="bio-stagger lg:col-span-5 flex justify-center lg:justify-end"
                  style={{ '--delay': '180ms' } as React.CSSProperties}
                >
                  <div className="poster-float relative w-full max-w-[380px]">
                    <div
                      aria-hidden="true"
                      className="glow-pulse absolute -inset-3 rounded-3xl bg-gradient-to-br from-[#ff1717]/35 via-transparent to-[#2563eb]/25 blur-2xl"
                    />
                    <div className="relative rounded-3xl overflow-hidden border border-[#ff1717]/40 bg-[#0b0b0e] shadow-[0_24px_60px_rgba(0,0,0,0.8)] aspect-[4/5]">
                      <img
                        src="/assets/aistudio/file_0000000066f881f49644b20336bdae43_ba37daab.png"
                        alt="Samuel Emmanuel - iamSea AI: Learn. Create. Automate."
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* HOLES SECTION */}
            <section className="bg-[#0b0b0e]/85 backdrop-blur-sm py-20 border-y border-[#222228]">
              <div className="max-w-[1120px] mx-auto px-6 flex flex-col gap-8">
                <Reveal className="space-y-4">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-5 h-[2px] bg-[#ff1717]" />
                    <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff3b3b]">
                      The Real Risk
                    </span>
                  </div>
                  <h2 className="font-['Space_Grotesk'] italic font-bold text-3xl sm:text-4xl tracking-[-0.5px] max-w-[760px] text-white">
                    AI writes code that works. It does not write code that is safe.
                  </h2>
                  <p className="text-base sm:text-lg text-[#b8b8c2] max-w-[720px]">
                    Most breaches in AI-built apps are not clever hacks. They are the same six mistakes, over and over.
                  </p>
                </Reveal>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pt-2">
                  {[
                    {
                      icon: <Lock className="w-5 h-5 text-[#ff1717]" />,
                      title: 'Keys in the browser',
                      desc: 'A payment, database or AI key sits in front-end code. Anyone can copy it in 10 seconds.'
                    },
                    {
                      icon: <Shield className="w-5 h-5 text-[#ff1717]" />,
                      title: 'Open database tables',
                      desc: 'Your public key can read every row because access rules were never switched on.'
                    },
                    {
                      icon: <Code className="w-5 h-5 text-[#ff1717]" />,
                      title: 'ID swapping',
                      desc: "Change order 12 to order 13 in the URL and see another customer's data."
                    },
                    {
                      icon: <AlertTriangle className="w-5 h-5 text-[#ff1717]" />,
                      title: 'Unlimited login & OTP tries',
                      desc: 'No attempt limits means passwords and codes can be guessed, and SMS bills can explode.'
                    },
                    {
                      icon: <CheckCircle className="w-5 h-5 text-[#ff1717]" />,
                      title: 'Fake payment confirmations',
                      desc: 'The success page marks an order paid, so anyone can visit it and get free products.'
                    },
                    {
                      icon: <Zap className="w-5 h-5 text-[#ff1717]" />,
                      title: 'Uncapped AI bills',
                      desc: 'Your chatbot has no spending limit, and a stranger can run up your model bill or make it leak its instructions.'
                    }
                  ].map((item, idx) => (
                    <Reveal key={idx} delay={idx * 65} className="h-full">
                      <div className="link-card-morph group h-full bg-[#111114] border border-[#26262c] hover:border-[#ff1717]/60 rounded-2xl p-6 space-y-3">
                        <div className="relative z-10 w-10 h-10 rounded-xl bg-[#ff1717]/10 border border-[#ff1717]/30 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                          {item.icon}
                        </div>
                        <h3 className="relative z-10 font-['Space_Grotesk'] text-xl font-bold text-white">
                          {item.title}
                        </h3>
                        <p className="relative z-10 text-[#a1a1ad] text-sm leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            </section>

            {/* SECURITY SCORE CALCULATOR */}
            <section id="score" className="max-w-[1120px] mx-auto px-6 py-20">
              <Reveal className="space-y-3 mb-10">
                <div className="inline-flex items-center gap-2">
                  <span className="w-5 h-[2px] bg-[#ff1717]" />
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff3b3b]">
                    Self Audit
                  </span>
                </div>
                <h2 className="font-['Space_Grotesk'] italic font-bold text-3xl sm:text-4xl tracking-[-0.5px] text-white">
                  The free 5-minute score
                </h2>
                <p className="text-base sm:text-lg text-[#b8b8c2] max-w-[720px]">
                  Tap every statement that is true for your app today. Be honest. Nobody sees this but you.
                </p>
              </Reveal>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Statements Checklist */}
                <div className="lg:col-span-7 space-y-3">
                  {statements.map((text, i) => {
                    const isChecked = !!ticked[i];
                    return (
                      <Reveal key={i} delay={i * 35}>
                        <button
                          type="button"
                          onClick={() => toggleItem(i)}
                          aria-pressed={isChecked}
                          className={`link-card-morph w-full flex items-center gap-4 text-left p-4 rounded-xl border cursor-pointer ${
                            isChecked
                              ? 'bg-[#1a0a0a] border-[#ff1717]/70 shadow-[0_0_16px_rgba(255,23,23,0.12)]'
                              : 'bg-[#111114] border-[#26262c] hover:border-[#ff1717]/40'
                          }`}
                        >
                          <span
                            className={`relative z-10 flex-none w-6 h-6 rounded-md border-2 flex items-center justify-center font-bold text-xs transition-colors duration-200 ${
                              isChecked
                                ? 'bg-[#ff1717] border-[#ff1717] text-white'
                                : 'border-[#ff1717]/70 bg-transparent text-transparent'
                            }`}
                          >
                            {isChecked ? <Check className="check-pop w-3.5 h-3.5 stroke-[3]" /> : ''}
                          </span>
                          <span className="relative z-10 text-sm sm:text-base text-white font-medium leading-snug">
                            {text}
                          </span>
                        </button>
                      </Reveal>
                    );
                  })}
                </div>

                {/* Score Card Sticky Sidebar */}
                <Reveal delay={120} className="lg:col-span-5 sticky top-24">
                  <div className="relative bg-[#111114] border border-[#26262c] rounded-2xl p-6 sm:p-8 space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)] overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#ff1717] via-[#ff4d4d] to-transparent" />
                    <span className="text-xs font-bold text-[#8a8a96] tracking-[0.14em] uppercase">
                      Your score
                    </span>

                    <div
                      key={score}
                      className="score-pop font-['Space_Grotesk'] italic text-6xl font-bold tracking-tight origin-left tabular-nums"
                      style={{ color: verdictColor }}
                    >
                      {score}
                      <span className="text-2xl text-[#8a8a96] not-italic"> / 10</span>
                    </div>

                    {/* Animated Progress Bar */}
                    <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{
                          width: `${(score / 10) * 100}%`,
                          backgroundColor: verdictColor,
                          boxShadow: `0 0 14px ${verdictColor}66`
                        }}
                      />
                    </div>

                    <h3
                      key={verdictTitle}
                      className="animate-fadeIn font-['Space_Grotesk'] text-2xl font-bold"
                      style={{ color: verdictColor }}
                    >
                      {verdictTitle}
                    </h3>

                    <p className="text-[#b8b8c2] text-sm sm:text-base leading-relaxed">
                      {verdictText}
                    </p>

                    <a
                      href="#offers"
                      className="link-card-morph block text-center bg-[#ff1717] text-white font-bold py-3.5 px-6 rounded-full hover:bg-[#e50914] shadow-[0_0_20px_rgba(255,23,23,0.4)] mt-4"
                    >
                      <span className="relative z-10">Fix the gaps with the Masterkit</span>
                    </a>
                  </div>
                </Reveal>
              </div>
            </section>

            {/* INSIDE MASTERKIT */}
            <section className="bg-[#0b0b0e]/85 backdrop-blur-sm py-20 border-t border-[#222228]">
              <div className="max-w-[1120px] mx-auto px-6 space-y-10">
                <Reveal className="space-y-3">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-5 h-[2px] bg-[#ff1717]" />
                    <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff3b3b]">
                      What You Get
                    </span>
                  </div>
                  <h2 className="font-['Space_Grotesk'] italic font-bold text-3xl sm:text-4xl tracking-[-0.5px] text-white">
                    Everything inside the Masterkit
                  </h2>
                </Reveal>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {[
                    {
                      title: 'The guide',
                      desc: '8 parts in plain English: how attackers see your app, the 10 holes AI ships with, then Secrets, Entry, Access, Input, AI features, Deployment and Response.'
                    },
                    {
                      title: '58 audit checks',
                      desc: 'Each one tagged Critical, High or Medium, with a pass test you can run yourself. Printable checklist and a score sheet for Excel or Sheets.'
                    },
                    {
                      title: 'Working code templates',
                      desc: 'Next.js, Supabase, Firebase and Express: database rules, ownership checks, rate limiting, security headers, safe uploads and a verified Paystack webhook.'
                    },
                    {
                      title: '20 audit & fix prompts',
                      desc: 'Turn Claude, Cursor or ChatGPT into a security reviewer for your own codebase, then retest each fix.'
                    },
                    {
                      title: 'Rules file & audit skill',
                      desc: 'Paste safety rules into your AI coding tool so new code starts safer, and run the SEA audit skill in Claude Code for a prioritised report.'
                    },
                    {
                      title: 'Launch gate & playbook',
                      desc: 'A 10-minute pre-launch check and a seven-step plan for the day a key leaks, so you recover in minutes, not days.'
                    }
                  ].map((item, idx) => (
                    <Reveal key={idx} delay={idx * 65} className="h-full">
                      <div className="link-card-morph h-full bg-[#111114] border border-[#26262c] hover:border-[#ff1717]/50 rounded-2xl p-6 space-y-3">
                        <h3 className="relative z-10 font-['Space_Grotesk'] text-xl font-bold text-[#ff3b3b]">
                          {item.title}
                        </h3>
                        <p className="relative z-10 text-[#a1a1ad] text-sm leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </div>
            </section>

            {/* METHOD */}
            <section className="max-w-[1120px] mx-auto px-6 py-20 space-y-6">
              <Reveal className="space-y-4">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-5 h-[2px] bg-[#ff1717]" />
                    <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff3b3b]">
                      The Framework
                    </span>
                  </div>
                  <h2 className="font-['Space_Grotesk'] italic font-bold text-3xl sm:text-4xl tracking-[-0.5px] text-white">
                    One method: SEA, plus four shields
                  </h2>
                </div>
                <p className="text-base sm:text-lg text-[#b8b8c2] max-w-[760px] leading-relaxed">
                  Secrets, Entry and Access are the core, because most serious incidents in small apps trace back to one of them. Then Input, Model, Deploy and Respond finish the job.
                </p>
              </Reveal>

              <div className="flex flex-wrap gap-3 pt-2">
                {['S Secrets', 'E Entry', 'A Access'].map((label, idx) => (
                  <Reveal key={label} delay={idx * 60}>
                    <span className="inline-block bg-[#ff1717] text-white font-['Space_Grotesk'] font-bold px-5 py-2.5 rounded-xl shadow-[0_0_16px_rgba(255,23,23,0.3)] hover:-translate-y-0.5 hover:scale-[1.03] transition-transform cursor-default">
                      {label}
                    </span>
                  </Reveal>
                ))}
                {['I Input', 'M Model', 'D Deploy', 'R Respond'].map((label, idx) => (
                  <Reveal key={label} delay={180 + idx * 55}>
                    <span className="inline-block bg-[#111114] border border-[#ff1717]/60 text-white font-['Space_Grotesk'] font-semibold px-5 py-2.5 rounded-xl hover:bg-[#ff1717]/15 hover:-translate-y-0.5 hover:scale-[1.03] transition-all cursor-default">
                      {label}
                    </span>
                  </Reveal>
                ))}
              </div>
            </section>

            {/* OFFERS */}
            <section id="offers" className="bg-[#0b0b0e]/85 backdrop-blur-sm py-20 border-t border-[#222228]">
              <div className="max-w-[1120px] mx-auto px-6 space-y-10">
                <Reveal className="space-y-3">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-5 h-[2px] bg-[#ff1717]" />
                    <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff3b3b]">
                      Pricing
                    </span>
                  </div>
                  <h2 className="font-['Space_Grotesk'] italic font-bold text-3xl sm:text-4xl tracking-[-0.5px] text-white">
                    Choose your kit
                  </h2>
                </Reveal>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-stretch">
                  <Reveal delay={0} className="h-full">
                    <div className="link-card-morph h-full bg-[#111114] border border-[#26262c] hover:border-[#ff1717]/60 rounded-3xl p-8 flex flex-col justify-between space-y-6">
                      <div className="relative z-10 space-y-4">
                        <h3 className="font-['Space_Grotesk'] text-2xl font-bold text-white">
                          AI App Security Masterkit
                        </h3>
                        <div className="font-['Space_Grotesk'] italic text-3xl font-bold text-[#ff3b3b]">
                          $49
                        </div>
                        <p className="text-[#a1a1ad] text-sm leading-relaxed">
                          The full guide, 58 checks, code templates, 20 prompts, rules file, audit skill, launch gate and incident playbook.
                        </p>
                      </div>
                      <a
                        href="https://selar.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative z-10 text-center bg-[#ff1717] text-white font-bold py-3.5 px-6 rounded-full transition-all hover:-translate-y-0.5 hover:bg-[#e50914] shadow-[0_0_20px_rgba(255,23,23,0.35)]"
                      >
                        Get the Masterkit
                      </a>
                    </div>
                  </Reveal>

                  <Reveal delay={80} className="h-full">
                    <div className="link-card-morph h-full bg-[#111114] border border-[#26262c] hover:border-[#ff1717]/60 rounded-3xl p-8 flex flex-col justify-between space-y-6">
                      <div className="relative z-10 space-y-4">
                        <h3 className="font-['Space_Grotesk'] text-2xl font-bold text-white">
                          Vibe Coding Crash Course
                        </h3>
                        <div className="font-['Space_Grotesk'] italic text-3xl font-bold text-white">
                          $39
                        </div>
                        <p className="text-[#a1a1ad] text-sm leading-relaxed">
                          Beginner course with six hands-on projects, exercises, tasks, a 30-day plan and a security checkpoint in every project.
                        </p>
                      </div>
                      <a
                        href="https://selar.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative z-10 text-center border border-[#ff1717] text-white font-bold py-3.5 px-6 rounded-full transition-all hover:-translate-y-0.5 hover:bg-[#ff1717]/15"
                      >
                        Get the Crash Course
                      </a>
                    </div>
                  </Reveal>

                  <Reveal delay={160} className="h-full relative">
                    <div
                      aria-hidden="true"
                      className="glow-pulse absolute -inset-1 rounded-[26px] bg-gradient-to-b from-[#ff1717]/35 to-transparent blur-xl pointer-events-none"
                    />
                    <div className="link-card-morph h-full bg-gradient-to-b from-[#1f0808] to-[#111114] border-2 border-[#ff1717] rounded-3xl p-8 flex flex-col justify-between space-y-6 relative shadow-[0_0_36px_rgba(255,23,23,0.2)]">
                      <span className="absolute top-5 right-6 z-10 bg-[#ff1717] text-white font-bold text-[11px] px-3 py-1 rounded-full uppercase tracking-wider shadow-[0_0_16px_rgba(255,23,23,0.5)]">
                        Best value
                      </span>
                      <div className="relative z-10 space-y-4 pt-2 pr-20">
                        <h3 className="font-['Space_Grotesk'] text-2xl font-bold text-white">
                          Build and Secure Bundle
                        </h3>
                        <div className="font-['Space_Grotesk'] italic text-3xl font-bold text-[#ff3b3b]">
                          $69{' '}
                          <span className="text-sm line-through text-[#8a8a96] not-italic font-normal">
                            $88
                          </span>
                        </div>
                        <p className="text-[#b8b8c2] text-sm leading-relaxed">
                          Both products together: learn to build with AI, then lock it down before you launch.
                        </p>
                      </div>
                      <a
                        href="https://selar.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative z-10 text-center bg-[#ff1717] text-white font-bold py-3.5 px-6 rounded-full transition-all hover:-translate-y-0.5 hover:bg-[#e50914] shadow-[0_0_24px_rgba(255,23,23,0.45)]"
                      >
                        Get the Bundle
                      </a>
                    </div>
                  </Reveal>
                </div>
              </div>
            </section>

            {/* FAQ */}
            <section className="max-w-[1120px] mx-auto px-6 py-20 space-y-8">
              <Reveal className="space-y-3">
                <div className="inline-flex items-center gap-2">
                  <span className="w-5 h-[2px] bg-[#ff1717]" />
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff3b3b]">
                    FAQ
                  </span>
                </div>
                <h2 className="font-['Space_Grotesk'] italic font-bold text-3xl sm:text-4xl tracking-[-0.5px] text-white">
                  Questions
                </h2>
              </Reveal>
              <Reveal delay={80}>
                <div className="divide-y divide-[#222228] border-y border-[#222228]">
                  {faqs.map((faq, index) => {
                    const isOpen = openFaq === index;
                    return (
                      <div key={index} className="py-4">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaq(isOpen ? null : index)}
                          className="w-full flex items-center justify-between text-left font-bold text-base sm:text-lg py-1 focus:outline-none group cursor-pointer"
                        >
                          <span className="text-white group-hover:text-[#ff3b3b] transition-colors">
                            {faq.q}
                          </span>
                          <ChevronDown
                            className={`w-5 h-5 shrink-0 ml-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isOpen ? 'rotate-180 text-[#ff1717]' : 'text-[#8a8a96]'
                            }`}
                          />
                        </button>
                        <div className="accordion-grid" data-open={isOpen ? 'true' : 'false'}>
                          <div className="accordion-inner">
                            <p className="pt-2.5 text-[#a1a1ad] text-sm sm:text-base leading-relaxed pb-1">
                              {faq.a}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Reveal>
            </section>
          </div>
        ) : (
          /* =======================================================
           * WEBSITE PAGE
           * ======================================================= */
          <WebsiteView
            key="website"
            onOpenMasterkit={() => navigateToMainSection()}
            onOpenBooking={() => {
              setModalTitle('Book a 30-Min Strategy Call');
              setBookingSubmitted(false);
              setModalOpen(true);
            }}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.06] bg-[#040406]/55 backdrop-blur-md text-[#9a9aa6]">
        <div className="max-w-[1120px] mx-auto px-6 py-8 sm:py-10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <p className="text-sm text-white font-medium leading-relaxed">
              Built with <span aria-label="love">💕</span> by{' '}
              <span className="text-[#ff3b3b] font-semibold">iamSea AI</span>
              <span className="hidden sm:inline text-white/20 mx-2">|</span>
              <span className="block sm:inline text-[#b8b8c2] font-normal mt-1 sm:mt-0">
                Powered by Cube Tech Enterprises &middot; RC8364737
              </span>
            </p>
            <p className="text-xs text-[#8a8a96] whitespace-nowrap">
              &copy; {new Date().getFullYear()} iamSea AI. All rights reserved.
            </p>
          </div>

          {activeView === 'main' && (
            <div className="mt-6 pt-6 border-t border-white/[0.06] text-center">
              <p className="max-w-xl mx-auto text-xs leading-relaxed text-[#7d7d88]">
                Educational guidance, not legal advice or a security certification. Only test systems you own or have permission to test.
              </p>
            </div>
          )}
        </div>
      </footer>

      {/* Consultation Modal */}
      {modalOpen && (
        <div className="modal-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="modal-panel-in relative bg-[#111114] rounded-3xl max-w-md w-full p-6 border border-[#26262c] shadow-[0_24px_80px_rgba(0,0,0,0.85)] space-y-4 text-left overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#ff1717] via-[#ff4d4d] to-transparent" />
            <div className="flex items-center justify-between pt-1">
              <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
                {modalTitle}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-full hover:bg-[#1a1a20] text-[#b8b8c2] hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {bookingSubmitted ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#ff1717]/15 border border-[#ff1717] text-[#ff1717] flex items-center justify-center mx-auto">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <p className="text-base font-bold text-white">Request Received</p>
                <p className="text-sm text-[#a1a1ad]">
                  We&apos;ll follow up shortly to confirm your consultation slot.
                </p>
                <button
                  onClick={() => setModalOpen(false)}
                  className="mt-2 px-6 py-2.5 rounded-full bg-[#ff1717] text-white text-sm font-bold hover:bg-[#e50914]"
                >
                  Done
                </button>
              </div>
            ) : (
              <form
                onSubmit={e => {
                  e.preventDefault();
                  setBookingSubmitted(true);
                }}
                className="space-y-4"
              >
                <p className="text-sm text-[#a1a1ad]">
                  Ready to secure your AI-built app or level up your development? Book a 30-minute consultation call.
                </p>
                <div className="space-y-3">
                  <input
                    required
                    type="text"
                    placeholder="Your Name"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#060608] border border-[#26262c] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#6f6f7a]"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Your Email"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#060608] border border-[#26262c] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#6f6f7a]"
                  />
                  <input
                    required
                    type="date"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#060608] border border-[#26262c] focus:border-[#ff1717] focus:outline-none text-sm text-white"
                  />
                </div>
                <div className="pt-2 flex space-x-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="flex-1 py-2.5 rounded-full border border-[#26262c] text-sm font-semibold text-[#b8b8c2] hover:text-white hover:border-[#3a3a44]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-full bg-[#ff1717] text-white text-sm font-bold hover:bg-[#e50914] shadow-[0_0_18px_rgba(255,23,23,0.4)]"
                  >
                    Confirm Booking
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
