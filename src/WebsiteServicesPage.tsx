/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Code,
  Globe,
  Layers,
  Shield,
  Smartphone,
  Workflow
} from 'lucide-react';
import type { ProjectItemConfig, ServiceItem } from './siteConfig';

const SERVICE_ICONS = [Code, Workflow, Globe, Layers, Smartphone, Shield];

interface WebsiteServicesPageProps {
  services: ServiceItem[];
  projects: ProjectItemConfig[];
  availability: string;
  brandName: string;
  whatsappUrl: string;
  onBackHome: () => void;
  onOpenProjects: () => void;
  onOpenContact: (serviceTitle?: string) => void;
  onOpenBooking: () => void;
}

function getDeliverablesForService(title: string, idx: number): string[] {
  const lower = title.toLowerCase();
  if (lower.includes('autom') || lower.includes('bot') || lower.includes('ai')) {
    return [
      'Custom workflow mapping & trigger design',
      'WhatsApp, CRM, or API webhook integration',
      'Rate-limited endpoints & error safeguards'
    ];
  }
  if (lower.includes('commerce') || lower.includes('pay') || lower.includes('store')) {
    return [
      'Mobile-first storefront & fast checkout flow',
      'Verified payment webhooks & order tracking',
      'Inventory, receipts & customer notifications'
    ];
  }
  if (lower.includes('security') || lower.includes('audit') || lower.includes('hard')) {
    return [
      'Auth, database rules & API exposure review',
      'Secrets hygiene & input validation fixes',
      'Actionable launch-readiness checklist'
    ];
  }
  if (lower.includes('ui') || lower.includes('ux') || lower.includes('brand') || lower.includes('design')) {
    return [
      'Interactive wireframes & design system tokens',
      'Conversion-focused responsive page layouts',
      'Handoff-ready components & visual QA'
    ];
  }
  if (lower.includes('mobile') || lower.includes('app')) {
    return [
      'Installable responsive mobile experience',
      'Fast offline-friendly caching & smooth UI',
      'Analytics & launch support included'
    ];
  }
  if (idx % 2 === 0) {
    return [
      'Custom responsive design & clean frontend',
      'Speed optimization & on-page SEO basics',
      'Secure deployment & handoff walkthrough'
    ];
  }
  return [
    'Tailored architecture for your business goal',
    'Clear milestone updates & staging previews',
    'Post-launch stability checks & guidance'
  ];
}

const PROCESS_STEPS = [
  {
    num: '01',
    title: 'Discovery & Scope',
    desc: 'We clarify your business goal, audience, and timeline in a focused call—no bloat, just a clear written roadmap and quote.'
  },
  {
    num: '02',
    title: 'Design & Prototype',
    desc: 'Clean, conversion-first layouts built around your brand so you can approve the look and user flow before development.'
  },
  {
    num: '03',
    title: 'Build & Harden',
    desc: 'Fast production code with real security basics baked in—safe secrets, verified forms/payments, and strict access rules.'
  },
  {
    num: '04',
    title: 'Launch & Support',
    desc: 'Smooth deployment, mobile speed checks, analytics setup, and practical handoff so your team can scale with confidence.'
  }
];

const SERVICE_FAQS = [
  {
    q: 'How long does a typical website or web app take?',
    a: 'Focused marketing sites and landing pages usually ship in 1 to 2 weeks. Custom web apps, dashboards, and automation systems typically take 3 to 6 weeks depending on scope and integrations.'
  },
  {
    q: 'How do pricing and payments work?',
    a: 'Every project starts with a fixed, transparent quote based on deliverables. Most builds follow a simple milestone split—50% to kick off and 50% upon approved launch.'
  },
  {
    q: 'Will my site work smoothly on mobile and rank on Google?',
    a: 'Yes. Every build is designed mobile-first with clean semantic HTML, fast loading assets, proper page titles/meta tags, and clear call-to-action flows.'
  },
  {
    q: 'Can you improve or audit an existing app?',
    a: 'Absolutely. Whether you need a redesign, speed overhaul, payment integration, or a pre-launch security review, we can audit what you already have and fix the highest-impact gaps first.'
  }
];

export default function WebsiteServicesPage({
  services,
  projects,
  availability,
  brandName,
  whatsappUrl,
  onBackHome,
  onOpenProjects,
  onOpenContact,
  onOpenBooking
}: WebsiteServicesPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="animate-view-morph bg-[#fffdf7] text-[#111114]">
      {/* ==================== EDITORIAL PAGE HEADER ==================== */}
      <section className="max-w-[1260px] mx-auto px-5 sm:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16 border-b border-[#ebe6dc]">
        <div className="flex items-center gap-2 text-xs font-medium text-[#66636b] mb-6">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 hover:text-[#ff1717] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </button>
          <span aria-hidden="true" className="text-[#c8c1b4]">
            /
          </span>
          <span className="text-[#111114] font-semibold">Services</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-4">
            <h1 className="font-['Space_Grotesk'] font-normal text-4xl sm:text-5xl lg:text-[56px] leading-[1.06] tracking-[-0.03em] text-[#111114]">
              Services Built to{' '}
              <span className="text-[#ff1717] font-medium">Convert &amp; Scale</span>
            </h1>
            <p className="text-base sm:text-lg text-[#525059] max-w-[620px] leading-[1.68]">
              From sharp marketing sites to custom web apps and practical automations, {brandName} builds reliable digital products with security and speed baked in from day one.
            </p>
            {availability && (
              <p className="text-sm font-semibold text-[#111114] pt-1">{availability}</p>
            )}
          </div>

          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-6 pt-2 text-sm">
            <div>
              <div className="font-['Space_Grotesk'] text-3xl font-semibold text-[#111114] tabular-nums leading-none">
                {services.length}
              </div>
              <div className="text-xs text-[#66636b] mt-1">Core Services</div>
            </div>
            <div className="border-l border-[#e4ded2] pl-6">
              <div className="font-['Space_Grotesk'] text-3xl font-semibold text-[#ff1717] tabular-nums leading-none">
                4
              </div>
              <div className="text-xs text-[#66636b] mt-1">Step Delivery</div>
            </div>
            <div className="border-l border-[#e4ded2] pl-6">
              <div className="font-['Space_Grotesk'] text-3xl font-semibold text-[#111114] tabular-nums leading-none">
                {projects.length}
              </div>
              <div className="text-xs text-[#66636b] mt-1">Live Case Studies</div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== EXPANDED SERVICES SHOWCASE ==================== */}
      <section className="max-w-[1260px] mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, idx) => {
            const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
            const deliverables = getDeliverablesForService(service.title, idx);
            return (
              <article
                key={service.title}
                className="group flex flex-col justify-between h-full bg-white border border-[#e8e4dc] hover:border-[#ff1717]/45 rounded-3xl p-7 transition-all duration-200 hover:shadow-[0_18px_42px_rgba(17,17,20,0.06)]"
              >
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#fff1f1] border border-[#ff1717]/15 flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                      <Icon className="w-5 h-5 text-[#ff1717]" />
                    </div>
                    <span className="font-['Space_Grotesk'] text-2xl font-bold text-[#e6dfd2] group-hover:text-[#ff1717]/40 transition-colors tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h2 className="font-['Space_Grotesk'] text-xl sm:text-[22px] font-semibold text-[#111114] leading-snug">
                      {service.title}
                    </h2>
                    <p className="text-sm text-[#525059] leading-[1.7]">{service.desc}</p>
                  </div>

                  <ul className="space-y-2.5 pt-4 border-t border-[#efeae0]">
                    {deliverables.map(item => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-[13px] text-[#3c3b42] leading-snug"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#ff1717] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-6 mt-6 border-t border-[#efeae0]">
                  <button
                    type="button"
                    onClick={() => onOpenContact(service.title)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#111114] group-hover:text-[#ff1717] transition-colors cursor-pointer"
                  >
                    <span>Request this service</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ==================== 4-STEP DELIVERY PROCESS ==================== */}
      <section className="bg-[#faf6ee] border-y border-[#ebe6dc] py-16 lg:py-20">
        <div className="max-w-[1260px] mx-auto px-5 sm:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-['Space_Grotesk'] font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-[#111114]">
                A clear four-step path from idea to launch
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenProjects}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#ff1717] hover:text-[#111114] transition-colors cursor-pointer self-start md:self-auto"
            >
              <span>See finished work</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PROCESS_STEPS.map(step => (
              <div
                key={step.num}
                className="bg-white border border-[#e8e4dc] hover:border-[#ff1717]/40 rounded-2xl p-6 space-y-3 transition-colors"
              >
                <span className="font-['Space_Grotesk'] font-bold text-3xl text-[#ff1717] tabular-nums">
                  {step.num}
                </span>
                <h3 className="font-['Space_Grotesk'] text-lg font-semibold text-[#111114]">
                  {step.title}
                </h3>
                <p className="text-sm text-[#525059] leading-[1.68]">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== FAQ ACCORDION ==================== */}
      <section className="max-w-[920px] mx-auto px-5 sm:px-8 py-16 lg:py-20 space-y-10">
        <div className="text-center space-y-2 max-w-xl mx-auto">
          <h2 className="font-['Space_Grotesk'] font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-[#111114]">
            Good to know before we start
          </h2>
        </div>

        <div className="space-y-3">
          {SERVICE_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={faq.q}
                className={`rounded-2xl border bg-white transition-colors ${
                  isOpen ? 'border-[#ff1717]/40 shadow-[0_10px_28px_rgba(17,17,20,0.04)]' : 'border-[#e8e4dc]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left cursor-pointer"
                >
                  <span className="font-['Space_Grotesk'] font-semibold text-[16px] sm:text-[17px] text-[#111114]">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 text-[#ff1717] transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <div className={`accordion-grid ${isOpen ? 'is-open' : ''}`}>
                  <div className="overflow-hidden">
                    <p className="px-6 pb-5 text-sm text-[#525059] leading-[1.72]">{faq.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ==================== BOTTOM CTA BAND ==================== */}
      <section className="max-w-[1260px] mx-auto px-5 sm:px-8 pb-20">
        <div className="rounded-3xl bg-[#111114] text-white p-8 sm:p-12 relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 w-72 h-72 rounded-full bg-[#ff1717]/25 blur-3xl"
          />
          <div className="relative z-10 space-y-2.5 max-w-xl">
            <h2 className="font-['Space_Grotesk'] text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              Tell us what you&apos;re building and get a clear quote.
            </h2>
            <p className="text-sm sm:text-base text-[#b8b8c2] leading-relaxed">
              Every inquiry gets a straight plan, honest timeline, and zero obligation—or jump straight on a call.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenContact()}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#ff1717] hover:bg-[#dc1212] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Get a Free Quote</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenBooking}
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-full border border-white/25 hover:border-white text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Book a Strategy Call
            </button>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-3.5 rounded-full text-[#ffcc00] hover:text-white text-sm font-semibold transition-colors"
              >
                <span>WhatsApp</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
