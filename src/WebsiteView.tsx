/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle,
  Code,
  ExternalLink,
  Globe,
  Layers,
  MessageSquare,
  Shield,
  Smartphone,
  Sparkles,
  Workflow,
  Clock
} from 'lucide-react';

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

function CountUp({
  target,
  suffix = '',
  duration = 700
}: {
  target: number;
  suffix?: string;
  duration?: number;
}) {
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

  return (
    <>
      {value}
      {suffix}
    </>
  );
}

type ProjectCategory = 'All' | 'SaaS & OS' | 'Web Apps';

interface ProjectItem {
  title: string;
  category: Exclude<ProjectCategory, 'All'>;
  tag: string;
  summary: string;
  outcome: string;
  stack: string[];
  url: string;
  domain: string;
  image: string;
  imageAlt: string;
}

export default function WebsiteView({
  onOpenMasterkit,
  onOpenBooking
}: {
  onOpenMasterkit: () => void;
  onOpenBooking: () => void;
}) {
  const [category, setCategory] = useState<ProjectCategory>('All');
  const [budget, setBudget] = useState('$500 – $1,500');
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  const services = [
    {
      icon: <Code className="w-5 h-5 text-[#ff3b3b]" />,
      title: 'Web Design & Development',
      desc: 'Fast, mobile-first websites and web apps built to turn visitors into qualified leads and paying customers.'
    },
    {
      icon: <Workflow className="w-5 h-5 text-[#ff3b3b]" />,
      title: 'AI Automation & Workflows',
      desc: 'WhatsApp bots, CRM pipelines, lead qualification, and internal automations that save hours every week.'
    },
    {
      icon: <Globe className="w-5 h-5 text-[#ff3b3b]" />,
      title: 'E-Commerce & Payments',
      desc: 'Conversion-focused online stores with verified Paystack & Flutterwave webhooks, digital delivery, and order tracking.'
    },
    {
      icon: <Layers className="w-5 h-5 text-[#ff3b3b]" />,
      title: 'UI/UX Design Systems',
      desc: 'Clean, modern interfaces and reusable Figma-to-code component libraries tailored for startups and growing brands.'
    },
    {
      icon: <Smartphone className="w-5 h-5 text-[#ff3b3b]" />,
      title: 'PWAs & Mobile Experiences',
      desc: 'App-like progressive web apps engineered to load fast and stay responsive on real-world mobile networks.'
    },
    {
      icon: <Shield className="w-5 h-5 text-[#ff3b3b]" />,
      title: 'Security Audits & Speed SEO',
      desc: 'Hardened auth, database rules, technical SEO, and performance tuning so your site ranks and stays safe.'
    }
  ];

  const projects: ProjectItem[] = [
    {
      title: 'eComCRM',
      category: 'SaaS & OS',
      tag: 'E-Commerce OS',
      summary:
        'Cash-on-Delivery operating system for high-growth merchants combining automated WhatsApp order verification, multi-warehouse stock sync, 1-click rider dispatch manifests, and delivered ROAS tracking.',
      outcome: 'Official Meta WhatsApp API',
      stack: ['WhatsApp API', 'Multi-Hub Sync', 'COD Verification'],
      url: 'https://ecomcrm.com.ng/home',
      domain: 'ecomcrm.com.ng/home',
      image: '/assets/portfolio/ecomcrm.png',
      imageAlt: 'Snapshot of eComCRM homepage showing Cash-on-Delivery operating system'
    },
    {
      title: 'CT RealtyOS',
      category: 'SaaS & OS',
      tag: 'Real Estate OS',
      summary:
        'Enterprise real estate operating system unifying property inventory, AI CRM, automated lead-to-close pipelines, client portals, and broker commission tracking in one platform.',
      outcome: 'All-in-one brokerage command center',
      stack: ['AI CRM', 'Property Inventory', 'Sales Pipeline'],
      url: 'https://realtyos-swart.vercel.app',
      domain: 'realtyos-swart.vercel.app',
      image: '/assets/portfolio/realtyos.png',
      imageAlt: 'Snapshot of CT RealtyOS homepage for real estate developers and brokers'
    },
    {
      title: 'MedSpaOS™',
      category: 'SaaS & OS',
      tag: 'Healthcare SaaS',
      summary:
        'AI-powered operating system for aesthetic clinics and medical spas featuring EMR & 500+ consent forms, WhatsApp consultation triage, self-service online booking, and multi-location governance.',
      outcome: 'HIPAA & NDPR compliant',
      stack: ['EMR & E-Records', 'WhatsApp Concierge', 'Online Booking'],
      url: 'https://medspaos-ng.vercel.app',
      domain: 'medspaos-ng.vercel.app',
      image: '/assets/portfolio/medspaos.png',
      imageAlt: 'Snapshot of MedSpaOS medical spa software homepage and client portal'
    },
    {
      title: 'Cube Tech Consults (RecruitByCT)',
      category: 'Web Apps',
      tag: 'Recruitment & ATS',
      summary:
        'Full-stack recruitment platform and white-label career page builder connecting vetted Nigerian and remote talent with employers, complete with applicant tracking and client portals.',
      outcome: 'Live Career Page Studio',
      stack: ['Recruiter ATS', 'Career Studio', 'Client Portal'],
      url: 'https://recruitbyct.vercel.app',
      domain: 'recruitbyct.vercel.app',
      image: '/assets/portfolio/recruitbyct.png',
      imageAlt: 'Snapshot of Cube Tech Consults recruitment and live career page studio'
    },
    {
      title: 'iamSea AI LinkHub',
      category: 'Web Apps',
      tag: 'Creator & Brand Hub',
      summary:
        'Conversion-focused link-in-bio, interactive AI App Security self-audit, and agency website brought together in a single fast, animated obsidian-and-crimson hub.',
      outcome: 'Links · Masterkit · Website',
      stack: ['React & Vite', 'Interactive Audit', 'Responsive UI'],
      url: 'https://linkhub-iamsea-iota.vercel.app/',
      domain: 'linkhub-iamsea-iota.vercel.app',
      image: '/assets/portfolio/linkhub.png',
      imageAlt: 'Snapshot of iamSea AI LinkHub link-in-bio homepage'
    }
  ];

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

  const testimonials = [
    {
      quote:
        'Samuel rebuilt our landing page and automated our WhatsApp follow-ups. Inquiries doubled within the first month and everything runs cleanly on mobile.',
      author: 'Chinedu O.',
      role: 'Founder, Retail Brand · Abuja'
    },
    {
      quote:
        'Most developers ship fast and leave security for later. Working with iamSea AI meant our Paystack flow and user accounts were locked down before day one.',
      author: 'Amina B.',
      role: 'Product Lead · Lagos'
    },
    {
      quote:
        'Clear communication, sharp design instincts, and zero guesswork. He turned our rough idea into a live platform ahead of schedule.',
      author: 'David K.',
      role: 'Operations Manager · Remote'
    }
  ];

  const categories: ProjectCategory[] = ['All', 'SaaS & OS', 'Web Apps'];
  const budgets = ['Under $500', '$500 – $1,500', '$1,500 – $3,500', '$3,500+'];

  const scrollToContact = () => {
    const el = document.getElementById('site-contact');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div key="website" className="animate-view-morph">
      {/* HERO */}
      <section className="max-w-[1120px] mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 flex flex-col gap-6 items-start">
            <div
              className="bio-stagger inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.045] border border-white/[0.1] backdrop-blur-md text-xs font-medium text-[#e4e4ec]"
              style={{ '--delay': '30ms' } as React.CSSProperties}
            >
              <span className="w-2 h-2 rounded-full bg-[#22c55e] shadow-[0_0_8px_#22c55e]" />
              <span>Available for select projects · Abuja &amp; Worldwide</span>
            </div>

            <h1
              className="bio-stagger font-['Space_Grotesk'] italic font-bold text-4xl sm:text-5xl lg:text-[56px] leading-[1.05] tracking-[-1.5px] text-white"
              style={{ '--delay': '90ms' } as React.CSSProperties}
            >
              Websites, Apps &amp; AI Systems Built to{' '}
              <span className="text-[#ff1717]">Convert.</span>
            </h1>

            <p
              className="bio-stagger text-base sm:text-lg text-[#b8b8c2] max-w-[600px] leading-relaxed"
              style={{ '--delay': '150ms' } as React.CSSProperties}
            >
              I&apos;m <strong className="text-white font-semibold">Samuel Emmanuel</strong> (iamSea AI), founder of Cube Tech Enterprises. I help startups and growing businesses design, build, automate, and secure high-performing digital products.
            </p>

            <div
              className="bio-stagger flex flex-wrap items-center gap-3.5 pt-1"
              style={{ '--delay': '210ms' } as React.CSSProperties}
            >
              <button
                type="button"
                onClick={scrollToContact}
                className="link-card-morph group bg-[#ff1717] text-white font-bold text-sm sm:text-base px-7 py-3.5 rounded-full hover:bg-[#e50914] shadow-[0_0_24px_rgba(255,23,23,0.45)] flex items-center gap-2 cursor-pointer"
              >
                <span className="relative z-10">Start a Project</span>
                <ArrowRight className="relative z-10 w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
              <a
                href="https://wa.me/2348071472213?text=Hi%20Samuel%2C%20I%27d%20love%20to%20discuss%20a%20project%20with%20iamSea%20AI."
                target="_blank"
                rel="noopener noreferrer"
                className="link-card-morph border border-white/[0.15] bg-white/[0.045] backdrop-blur-md text-white font-semibold text-sm sm:text-base px-6 py-3.5 rounded-full hover:border-[#ff1717] hover:bg-[#ff1717]/10"
              >
                <span className="relative z-10">Chat on WhatsApp</span>
              </a>
            </div>

            {/* Proof Metrics */}
            <div
              className="bio-stagger grid grid-cols-2 sm:grid-cols-4 gap-6 mt-4 pt-7 border-t border-white/[0.08] w-full"
              style={{ '--delay': '270ms' } as React.CSSProperties}
            >
              <div>
                <span className="block font-['Space_Grotesk'] italic text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  <CountUp target={7} suffix="+" duration={600} />
                </span>
                <span className="text-xs text-[#9a9aa6]">Years experience</span>
              </div>
              <div>
                <span className="block font-['Space_Grotesk'] italic text-2xl sm:text-3xl font-bold text-[#ff3b3b] tabular-nums">
                  <CountUp target={50} suffix="+" />
                </span>
                <span className="text-xs text-[#9a9aa6]">Solutions delivered</span>
              </div>
              <div>
                <span className="block font-['Space_Grotesk'] italic text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  <CountUp target={99} suffix="%" />
                </span>
                <span className="text-xs text-[#9a9aa6]">Mobile responsive</span>
              </div>
              <div>
                <span className="block font-['Space_Grotesk'] italic text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  <CountUp target={24} suffix="h" duration={650} />
                </span>
                <span className="text-xs text-[#9a9aa6]">Avg. reply time</span>
              </div>
            </div>
          </div>

          {/* Right Brand Showcase */}
          <div
            className="bio-stagger lg:col-span-5 flex justify-center lg:justify-end"
            style={{ '--delay': '170ms' } as React.CSSProperties}
          >
            <div className="poster-float relative w-full max-w-[380px]">
              <div
                aria-hidden="true"
                className="glow-pulse absolute -inset-3 rounded-3xl bg-gradient-to-br from-[#ff1717]/35 via-transparent to-[#2563eb]/25 blur-2xl"
              />
              <div className="relative rounded-3xl overflow-hidden border border-white/[0.12] bg-[#0b0b0e] shadow-[0_24px_60px_rgba(0,0,0,0.8)] aspect-[4/5]">
                <img
                  src="/assets/aistudio/file_0000000066f881f49644b20336bdae43_ba37daab.png"
                  alt="Samuel Emmanuel — iamSea AI"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="bg-[#0b0b0e]/85 backdrop-blur-sm py-20 border-y border-white/[0.06]">
        <div className="max-w-[1120px] mx-auto px-6 space-y-12">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-3 max-w-xl">
              <div className="inline-flex items-center gap-2">
                <span className="w-5 h-[2px] bg-[#ff1717]" />
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff3b3b]">
                  Services
                </span>
              </div>
              <h2 className="font-['Space_Grotesk'] italic font-bold text-3xl sm:text-4xl tracking-[-0.5px] text-white">
                End-to-end digital solutions built for growth
              </h2>
            </div>
            <p className="text-sm sm:text-base text-[#9a9aa6] max-w-md">
              Clean design, dependable engineering, and security built in from the start.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((service, idx) => (
              <Reveal key={service.title} delay={idx * 60} className="h-full">
                <div className="link-card-morph group h-full bg-[#111114] border border-white/[0.08] hover:border-[#ff1717]/60 rounded-2xl p-6 space-y-3.5">
                  <div className="relative z-10 w-10 h-10 rounded-xl bg-[#ff1717]/10 border border-[#ff1717]/30 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                    {service.icon}
                  </div>
                  <h3 className="relative z-10 font-['Space_Grotesk'] text-lg font-bold text-white">
                    {service.title}
                  </h3>
                  <p className="relative z-10 text-[#a1a1ad] text-sm leading-relaxed">
                    {service.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED WORK */}
      <section className="max-w-[1120px] mx-auto px-6 py-20 space-y-10">
        <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-lg">
            <div className="inline-flex items-center gap-2">
              <span className="w-5 h-[2px] bg-[#ff1717]" />
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff3b3b]">
                Selected Work
              </span>
            </div>
            <h2 className="font-['Space_Grotesk'] italic font-bold text-3xl sm:text-4xl tracking-[-0.5px] text-white">
              Systems built for real outcomes
            </h2>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                  category === cat
                    ? 'bg-[#ff1717] border-[#ff1717] text-white shadow-[0_0_16px_rgba(255,23,23,0.4)]'
                    : 'bg-white/[0.04] border-white/[0.1] text-[#b8b8c2] hover:text-white hover:border-[#ff1717]/50'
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
                delay={idx * 65}
                className={`h-full ${isFeatured ? 'md:col-span-2' : ''}`}
              >
                <article
                  className={`link-card-morph group h-full bg-[#111114] border border-white/[0.08] hover:border-[#ff1717]/60 rounded-3xl overflow-hidden flex flex-col ${
                    isFeatured ? 'md:grid md:grid-cols-12' : ''
                  }`}
                >
                  {/* Website Snapshot Overview */}
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${project.title} live website`}
                    className={`relative block bg-[#0a0a0e] overflow-hidden border-white/[0.06] ${
                      isFeatured
                        ? 'md:col-span-7 border-b md:border-b-0 md:border-r flex flex-col'
                        : 'border-b'
                    }`}
                  >
                    {/* Minimal Browser Chrome */}
                    <div className="relative z-10 h-8 px-3.5 bg-[#0c0c10] border-b border-white/[0.07] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                        <span className="w-2 h-2 rounded-full bg-white/15" />
                        <span className="w-2 h-2 rounded-full bg-white/15" />
                        <span className="w-2 h-2 rounded-full bg-white/15" />
                      </div>
                      <span className="text-[10px] font-medium text-[#8a8a96] truncate">
                        {project.domain}
                      </span>
                      <ExternalLink className="w-3 h-3 shrink-0 text-[#8a8a96] group-hover:text-[#ff3b3b] transition-colors" />
                    </div>

                    {/* Live Snapshot Image */}
                    <div
                      className={`relative w-full overflow-hidden bg-[#060608] ${
                        isFeatured ? 'aspect-[16/10] md:flex-1 md:aspect-auto md:min-h-[300px]' : 'aspect-[16/10]'
                      }`}
                    >
                      <img
                        src={project.image}
                        alt={project.imageAlt}
                        loading="lazy"
                        className="w-full h-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/60 to-transparent"
                      />
                    </div>
                  </a>

                  {/* Caption & Meta Body */}
                  <div
                    className={`relative z-10 p-6 flex-1 flex flex-col justify-between gap-5 ${
                      isFeatured ? 'md:col-span-5 md:p-8' : ''
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ff3b3b]">
                          {project.tag}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#b8b8c2]">
                          <Sparkles className="w-3 h-3 text-[#ff3b3b]" />
                          {project.outcome}
                        </span>
                      </div>
                      <h3
                        className={`font-['Space_Grotesk'] font-bold text-white group-hover:text-[#ff3b3b] transition-colors ${
                          isFeatured ? 'text-2xl sm:text-[28px]' : 'text-xl sm:text-2xl'
                        }`}
                      >
                        {project.title}
                      </h3>
                      <p className="text-sm text-[#a1a1ad] leading-relaxed">
                        {project.summary}
                      </p>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-white/[0.06]">
                      <div className="flex flex-wrap gap-2">
                        {project.stack.map(tech => (
                          <span
                            key={tech}
                            className="text-[11px] font-medium text-[#d4d4dc] bg-white/[0.045] border border-white/[0.08] px-2.5 py-1 rounded-md"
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
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs font-semibold text-white hover:bg-[#ff1717] hover:border-[#ff1717] transition-colors"
                        >
                          <span>Visit Live Site</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={scrollToContact}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#ff3b3b] hover:text-white transition-colors cursor-pointer"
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
      </section>

      {/* PROCESS */}
      <section className="bg-[#0b0b0e]/85 backdrop-blur-sm py-20 border-y border-white/[0.06]">
        <div className="max-w-[1120px] mx-auto px-6 space-y-12">
          <Reveal className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2">
              <span className="w-5 h-[2px] bg-[#ff1717]" />
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff3b3b]">
                How We Work
              </span>
            </div>
            <h2 className="font-['Space_Grotesk'] italic font-bold text-3xl sm:text-4xl tracking-[-0.5px] text-white">
              From idea to live launch in four clear steps
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((step, idx) => (
              <Reveal key={step.num} delay={idx * 70} className="h-full">
                <div className="h-full bg-[#111114] border border-white/[0.08] rounded-2xl p-6 space-y-3 hover:border-[#ff1717]/45 transition-colors">
                  <span className="font-['Space_Grotesk'] italic font-bold text-3xl text-[#ff1717]">
                    {step.num}
                  </span>
                  <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#a1a1ad] leading-relaxed">{step.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="max-w-[1120px] mx-auto px-6 py-20 space-y-12">
        <Reveal className="space-y-3 max-w-xl">
          <div className="inline-flex items-center gap-2">
            <span className="w-5 h-[2px] bg-[#ff1717]" />
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff3b3b]">
              Client Feedback
            </span>
          </div>
          <h2 className="font-['Space_Grotesk'] italic font-bold text-3xl sm:text-4xl tracking-[-0.5px] text-white">
            Trusted by founders &amp; teams
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {testimonials.map((t, idx) => (
            <Reveal key={t.author} delay={idx * 75} className="h-full">
              <div className="h-full bg-[#111114] border border-white/[0.08] rounded-2xl p-6 flex flex-col justify-between gap-6">
                <p className="text-sm sm:text-[15px] text-[#e4e4ec] leading-relaxed">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="pt-4 border-t border-white/[0.06]">
                  <div className="font-['Space_Grotesk'] font-bold text-sm text-white">
                    {t.author}
                  </div>
                  <div className="text-xs text-[#9a9aa6] mt-0.5">{t.role}</div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Quiet Bridge to Masterkit */}
        <Reveal delay={100}>
          <div className="link-card-morph rounded-3xl bg-gradient-to-r from-[#1f0808] via-[#120b10] to-[#0b1020] border border-[#ff1717]/40 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="relative z-10 space-y-1.5">
              <h3 className="font-['Space_Grotesk'] italic text-xl sm:text-2xl font-bold text-white">
                Already building with AI?
              </h3>
              <p className="text-sm text-[#b8b8c2] max-w-lg">
                Audit your own app in 5 minutes with the AI App Security Masterkit before launching to real customers.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenMasterkit}
              className="relative z-10 shrink-0 px-6 py-3 rounded-full bg-white text-[#040406] font-bold text-sm hover:bg-[#ff1717] hover:text-white transition-colors cursor-pointer"
            >
              Explore Masterkit
            </button>
          </div>
        </Reveal>
      </section>

      {/* CONTACT / HIGH-CONVERTING CTA */}
      <section
        id="site-contact"
        className="bg-[#0b0b0e]/85 backdrop-blur-sm py-20 border-t border-white/[0.06]"
      >
        <div className="max-w-[1120px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <Reveal className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2">
                <span className="w-5 h-[2px] bg-[#ff1717]" />
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff3b3b]">
                  Start a Project
                </span>
              </div>
              <h2 className="font-['Space_Grotesk'] italic font-bold text-3xl sm:text-4xl tracking-[-0.5px] text-white">
                Ready to build something that pays for itself?
              </h2>
              <p className="text-sm sm:text-base text-[#b8b8c2] leading-relaxed">
                Tell me what you&apos;re launching and your rough timeline. You&apos;ll hear back within 24 hours with a straight plan and quote.
              </p>
            </div>

            <div className="space-y-3">
              <a
                href="https://wa.me/2348071472213?text=Hi%20Samuel%2C%20I%27d%20love%20to%20request%20a%20project%20quote."
                target="_blank"
                rel="noopener noreferrer"
                className="link-card-morph flex items-center justify-between p-4 rounded-2xl bg-[#111114] border border-white/[0.08] hover:border-[#ff1717]"
              >
                <div className="relative z-10 flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#ff1717]/15 border border-[#ff1717]/40 flex items-center justify-center">
                    <MessageSquare className="w-4 h-4 text-[#ff3b3b]" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">WhatsApp Direct</div>
                    <div className="text-xs text-[#9a9aa6]">Fastest reply for urgent quotes</div>
                  </div>
                </div>
                <ArrowUpRight className="relative z-10 w-4 h-4 text-[#8a8a96]" />
              </a>

              <button
                type="button"
                onClick={onOpenBooking}
                className="link-card-morph w-full flex items-center justify-between p-4 rounded-2xl bg-[#111114] border border-white/[0.08] hover:border-[#ff1717] text-left cursor-pointer"
              >
                <div className="relative z-10 flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.1] flex items-center justify-center">
                    <Clock className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Book a 30-Min Strategy Call</div>
                    <div className="text-xs text-[#9a9aa6]">Walk through scope, tech stack &amp; budget</div>
                  </div>
                </div>
                <ArrowUpRight className="relative z-10 w-4 h-4 text-[#8a8a96]" />
              </button>
            </div>

            <p className="text-xs text-[#8a8a96] pt-1">
              Cube Tech Enterprises · RC8364737 · Abuja, Nigeria
            </p>
          </Reveal>

          <Reveal delay={100} className="lg:col-span-7">
            <div className="relative bg-[#111114] border border-white/[0.1] rounded-3xl p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#ff1717] via-[#ff4d4d] to-[#2563eb]" />
              {inquirySubmitted ? (
                <div className="py-12 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-[#ff1717]/15 border border-[#ff1717] text-[#ff1717] flex items-center justify-center mx-auto check-pop">
                    <CheckCircle className="w-7 h-7" />
                  </div>
                  <h3 className="font-['Space_Grotesk'] text-2xl font-bold text-white">
                    Brief received
                  </h3>
                  <p className="text-sm text-[#b8b8c2] max-w-sm mx-auto">
                    Thanks for reaching out. I&apos;ll review your project details and reply within 24 hours.
                  </p>
                  <button
                    type="button"
                    onClick={() => setInquirySubmitted(false)}
                    className="mt-2 px-6 py-2.5 rounded-full border border-white/[0.15] text-sm font-semibold text-white hover:border-[#ff1717] cursor-pointer"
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
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#b8b8c2] mb-2">
                        Your Name
                      </label>
                      <input
                        required
                        type="text"
                        placeholder="Samuel Adeyemi"
                        className="w-full px-4 py-3 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#666673]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#b8b8c2] mb-2">
                        Email Address
                      </label>
                      <input
                        required
                        type="email"
                        placeholder="you@company.com"
                        className="w-full px-4 py-3 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#666673]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#b8b8c2] mb-2">
                      What do you need?
                    </label>
                    <select className="w-full px-4 py-3 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white">
                      <option>Website Design &amp; Development</option>
                      <option>AI Automation / WhatsApp Bot</option>
                      <option>E-Commerce &amp; Paystack Integration</option>
                      <option>App Security Audit &amp; Fixes</option>
                      <option>UI/UX Design &amp; Prototyping</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#b8b8c2] mb-2">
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
                              : 'bg-[#060608] border-white/[0.1] text-[#b8b8c2] hover:border-[#ff1717]/50'
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#b8b8c2] mb-2">
                      Project Brief
                    </label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Briefly describe your goals, key features, and target launch date..."
                      className="w-full px-4 py-3 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#666673] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="link-card-morph w-full py-3.5 px-6 rounded-full bg-[#ff1717] text-white font-bold text-sm sm:text-base hover:bg-[#e50914] shadow-[0_0_24px_rgba(255,23,23,0.45)] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span className="relative z-10">Request a Free Quote</span>
                    <ArrowRight className="relative z-10 w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
