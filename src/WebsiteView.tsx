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
  Globe,
  Layers,
  Lock,
  MessageSquare,
  Shield,
  Smartphone,
  Sparkles,
  TrendingUp,
  Workflow,
  Zap,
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

type ProjectCategory = 'All' | 'Web Apps' | 'AI Systems' | 'E-Commerce';

interface ProjectItem {
  title: string;
  category: Exclude<ProjectCategory, 'All'>;
  tag: string;
  summary: string;
  outcome: string;
  stack: string[];
  accent: string;
  icon: React.ReactNode;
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
      title: 'PayFlow Checkout Hub',
      category: 'E-Commerce',
      tag: 'Payments & Delivery',
      summary: 'High-converting digital storefront with server-verified Paystack webhooks, instant downloads, and automated receipts.',
      outcome: 'Zero fake-paid orders',
      stack: ['Next.js', 'Paystack', 'PostgreSQL'],
      accent: 'from-[#ff1717]/25 via-[#18090c] to-[#0a0a0e]',
      icon: <Zap className="w-6 h-6 text-[#ff3b3b]" />
    },
    {
      title: 'WhatsApp Lead Engine',
      category: 'AI Systems',
      tag: 'CRM Automation',
      summary: 'Automated WhatsApp sales assistant that answers FAQs, qualifies prospects, books calls, and syncs directly to CRM.',
      outcome: '3× faster lead response',
      stack: ['WhatsApp API', 'Node.js', 'AI Workflows'],
      accent: 'from-[#2563eb]/25 via-[#0b1020] to-[#0a0a0e]',
      icon: <MessageSquare className="w-6 h-6 text-[#60a5fa]" />
    },
    {
      title: 'CubeTech Client Portal',
      category: 'Web Apps',
      tag: 'SaaS Dashboard',
      summary: 'Unified workspace for SMEs to manage project milestones, invoices, documents, and team role permissions safely.',
      outcome: 'Role-gated & audited',
      stack: ['React', 'TypeScript', 'Supabase'],
      accent: 'from-[#ff1717]/20 via-[#160b10] to-[#0a0a0e]',
      icon: <Lock className="w-6 h-6 text-[#ff3b3b]" />
    },
    {
      title: 'VibeLearn Academy',
      category: 'Web Apps',
      tag: 'Education Platform',
      summary: 'Cohort-based learning platform with guided lessons, interactive security checkpoints, and mobile-first progress tracking.',
      outcome: '1.2s mobile load time',
      stack: ['React', 'Tailwind', 'Firebase'],
      accent: 'from-[#2563eb]/20 via-[#0e101c] to-[#0a0a0e]',
      icon: <TrendingUp className="w-6 h-6 text-[#60a5fa]" />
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

  const categories: ProjectCategory[] = ['All', 'Web Apps', 'AI Systems', 'E-Commerce'];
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
          {filteredProjects.map((project, idx) => (
            <Reveal key={project.title} delay={idx * 70} className="h-full">
              <article className="link-card-morph group h-full bg-[#111114] border border-white/[0.08] hover:border-[#ff1717]/60 rounded-3xl overflow-hidden flex flex-col">
                {/* Sleek Gradient Visual Header */}
                <div
                  className={`relative h-44 bg-gradient-to-br ${project.accent} p-6 flex flex-col justify-between border-b border-white/[0.06] overflow-hidden`}
                >
                  <div
                    aria-hidden="true"
                    className="bio-grid absolute inset-0 opacity-60"
                  />
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e4e4ec] bg-black/40 border border-white/[0.12] px-3 py-1 rounded-full">
                      {project.tag}
                    </span>
                    <div className="w-11 h-11 rounded-2xl bg-black/45 border border-white/[0.12] flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                      {project.icon}
                    </div>
                  </div>
                  <div className="relative z-10 flex items-center gap-2 text-xs font-semibold text-white/90">
                    <Sparkles className="w-3.5 h-3.5 text-[#ff3b3b]" />
                    <span>{project.outcome}</span>
                  </div>
                </div>

                {/* Body */}
                <div className="relative z-10 p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <h3 className="font-['Space_Grotesk'] text-2xl font-bold text-white group-hover:text-[#ff3b3b] transition-colors">
                      {project.title}
                    </h3>
                    <p className="text-sm text-[#a1a1ad] leading-relaxed">
                      {project.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/[0.06]">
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
              </article>
            </Reveal>
          ))}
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
