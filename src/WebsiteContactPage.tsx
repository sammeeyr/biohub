/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle,
  Clock,
  MessageSquare,
  X
} from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import type { ProjectItemConfig, ServiceItem, SiteConfig } from './siteConfig';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BUDGET_OPTIONS = ['Under $500', '$500 – $1,500', '$1,500 – $3,500', '$3,500+'];

function formatProjectBrief(project: ProjectItemConfig): string {
  const stackLine = project.stack.length > 0 ? `\nKey stack/features: ${project.stack.join(', ')}` : '';
  const urlLine = project.url ? `\nReference link: ${project.url}` : '';
  const draft =
    `I'd like to build something similar to "${project.title}" (${project.category} · ${project.tag}).\n\n` +
    `Overview: ${project.summary}${stackLine}${urlLine}\n\n` +
    `My goals & customizations:\n- `;
  return draft.slice(0, 1000);
}

function matchServiceForProject(
  project: ProjectItemConfig | null | undefined,
  services: ServiceItem[]
): string | undefined {
  if (!project || services.length === 0) return undefined;
  const hay = `${project.title} ${project.category} ${project.tag} ${project.summary}`.toLowerCase();
  const scored = services.map(s => {
    const tokens = s.title
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(t => t.length >= 3);
    const score = tokens.reduce((acc, tok) => (hay.includes(tok) ? acc + 1 : acc), 0);
    return { title: s.title, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0] && scored[0].score > 0 ? scored[0].title : services[0].title;
}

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

interface WebsiteContactPageProps {
  availability: string;
  brandName: string;
  poweredBy?: string;
  whatsappUrl: string;
  socials?: SiteConfig['bio']['socials'];
  services: ServiceItem[];
  initialService?: string;
  initialProject?: ProjectItemConfig | null;
  onClearProject?: () => void;
  onBackHome: () => void;
  onOpenBooking: () => void;
  onOpenProjects: () => void;
}

const NEXT_STEPS = [
  {
    num: '01',
    title: 'Brief Review',
    desc: 'We read your goals, scope, and timeline carefully within 24 hours.'
  },
  {
    num: '02',
    title: 'Strategy Call & Quote',
    desc: 'You get a practical plan, honest timeline, and transparent fixed estimate.'
  },
  {
    num: '03',
    title: 'Kickoff & Launch',
    desc: 'Once approved, we move fast through design, build, testing, and launch.'
  }
];

export default function WebsiteContactPage({
  availability,
  brandName,
  poweredBy,
  whatsappUrl,
  socials,
  services,
  initialService,
  initialProject,
  onClearProject,
  onBackHome,
  onOpenBooking,
  onOpenProjects
}: WebsiteContactPageProps) {
  const matchedService =
    initialService && services.some(s => s.title === initialService)
      ? initialService
      : matchServiceForProject(initialProject, services) ||
        services[0]?.title ||
        'General Project Inquiry';

  const briefRef = useRef<HTMLTextAreaElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState(matchedService);
  const [budget, setBudget] = useState(BUDGET_OPTIONS[1]);
  const [brief, setBrief] = useState(() =>
    initialProject ? formatProjectBrief(initialProject) : ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (initialService && services.some(s => s.title === initialService)) {
      setService(initialService);
    }
  }, [initialService, services]);

  useEffect(() => {
    if (!initialProject) return;
    setBrief(formatProjectBrief(initialProject));
    const best = matchServiceForProject(initialProject, services);
    if (best) setService(best);
    setSubmitted(false);
    setError(null);
    const timer = window.setTimeout(() => {
      const el = briefRef.current;
      if (el) {
        el.focus({ preventScroll: true });
        el.setSelectionRange(el.value.length, el.value.length);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [initialProject, services]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().slice(0, 100);
    const cleanEmail = email.trim().slice(0, 160);
    const cleanBrief = brief.trim();

    if (!cleanName) {
      setError('Please enter your name.');
      return;
    }
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!cleanBrief) {
      setError('Please share a short summary of your project.');
      return;
    }

    const composedMessage = `[Service: ${service}] [Budget: ${budget}]\n\n${cleanBrief}`.slice(
      0,
      1200
    );

    setSubmitting(true);
    setError(null);
    try {
      await addDoc(collection(db, 'leadSubmissions'), {
        name: cleanName,
        email: cleanEmail,
        message: composedMessage,
        sourceBlockId: 'website-contact-page',
        createdAt: serverTimestamp()
      });
      void fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'lead',
          name: cleanName,
          email: cleanEmail,
          message: composedMessage
        })
      }).catch(() => {});
      setSubmitted(true);
      setName('');
      setEmail('');
      setBrief('');
      onClearProject?.();
    } catch {
      setError('We could not send your inquiry right now. Please try again or reach out on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  const instagramUrl = socials?.instagram || '';
  const tiktokUrl = socials?.tiktok || '';
  const githubUrl = socials?.github || '';
  const hasSocials = Boolean(instagramUrl || tiktokUrl || githubUrl);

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
          <span className="text-[#111114] font-semibold">Contact</span>
        </div>

        <div className="max-w-3xl space-y-4">
          <h1 className="font-['Space_Grotesk'] font-normal text-4xl sm:text-5xl lg:text-[56px] leading-[1.06] tracking-[-0.03em] text-[#111114]">
            Let&apos;s Build Something{' '}
            <span className="text-[#ff1717] font-medium">Remarkable</span>
          </h1>
          <p className="text-base sm:text-lg text-[#525059] max-w-[620px] leading-[1.68]">
            Share what you&apos;re launching and your rough timeline. Every brief goes straight to {brandName} for a fast, honest reply within 24 hours.
          </p>
          {availability && (
            <p className="text-sm font-semibold text-[#111114] pt-1">{availability}</p>
          )}
        </div>
      </section>

      {/* ==================== TWO-COLUMN CONTACT WORKSPACE ==================== */}
      <section className="max-w-[1260px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: Direct Channels & Details */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <h2 className="font-['Space_Grotesk'] text-2xl font-semibold text-[#111114]">
                Direct channels
              </h2>
              <p className="text-sm text-[#525059] leading-relaxed">
                Prefer a quick chat or scheduled call? Reach out through the option that suits you best.
              </p>
            </div>

            <div className="space-y-3.5">
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between p-5 rounded-2xl bg-white border border-[#e8e4dc] hover:border-[#ff1717] transition-all hover:shadow-[0_12px_28px_rgba(17,17,20,0.05)]"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 rounded-xl bg-[#fff1f1] border border-[#ff1717]/20 flex items-center justify-center shrink-0">
                      <MessageSquare className="w-5 h-5 text-[#ff1717]" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#111114]">WhatsApp Direct</div>
                      <div className="text-xs text-[#66636b] mt-0.5">
                        Fastest reply for quick questions &amp; quotes
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#737079] group-hover:text-[#ff1717] transition-colors shrink-0" />
                </a>
              )}

              <button
                type="button"
                onClick={onOpenBooking}
                className="group w-full flex items-center justify-between p-5 rounded-2xl bg-white border border-[#e8e4dc] hover:border-[#ff1717] text-left transition-all hover:shadow-[0_12px_28px_rgba(17,17,20,0.05)] cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#f5f2eb] border border-[#e4ded2] flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-[#111114]" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#111114]">
                      Book a 30-Min Strategy Call
                    </div>
                    <div className="text-xs text-[#66636b] mt-0.5">
                      Walk through goals, stack &amp; timeline live
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#737079] group-hover:text-[#ff1717] transition-colors shrink-0" />
              </button>

              <div className="p-5 rounded-2xl bg-[#faf6ee] border border-[#ebe6dc]">
                <div className="text-sm font-semibold text-[#111114]">Typical response time</div>
                <div className="text-xs text-[#525059] mt-1 leading-relaxed">
                  Within 24 hours on business days. Your inquiry stays private and is never shared.
                </div>
              </div>
            </div>

            {hasSocials && (
              <div className="pt-2 space-y-3">
                <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#66636b]">
                  Follow {brandName}
                </div>
                <div className="flex items-center gap-2.5">
                  {instagramUrl && (
                    <a
                      href={instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Instagram"
                      className="w-10 h-10 rounded-full bg-white border border-[#e8e4dc] hover:border-[#ff1717] hover:text-[#ff1717] text-[#111114] flex items-center justify-center transition-colors"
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
                      className="w-10 h-10 rounded-full bg-white border border-[#e8e4dc] hover:border-[#ff1717] hover:text-[#ff1717] text-[#111114] flex items-center justify-center transition-colors"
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
                      className="w-10 h-10 rounded-full bg-white border border-[#e8e4dc] hover:border-[#ff1717] hover:text-[#ff1717] text-[#111114] flex items-center justify-center transition-colors"
                    >
                      <GitHubIcon />
                    </a>
                  )}
                </div>
              </div>
            )}

            {poweredBy && (
              <p className="text-xs text-[#66636b] pt-2 border-t border-[#ebe6dc]">{poweredBy}</p>
            )}
          </div>

          {/* Right: Live Firestore Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="relative bg-white border border-[#e8e4dc] rounded-3xl p-6 sm:p-9 shadow-[0_20px_54px_rgba(17,17,20,0.06)] overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#ff1717] via-[#ff4d4d] to-[#ffcc00]" />

              {submitted ? (
                <div className="py-14 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-[#fff1f1] border border-[#ff1717] text-[#ff1717] flex items-center justify-center mx-auto check-pop">
                    <CheckCircle className="w-7 h-7" />
                  </div>
                  <h2 className="font-['Space_Grotesk'] text-2xl sm:text-3xl font-semibold text-[#111114]">
                    Inquiry received
                  </h2>
                  <p className="text-sm sm:text-base text-[#525059] max-w-md mx-auto leading-relaxed">
                    Thank you for reaching out. Your project brief has been saved and {brandName} will reply within 24 hours.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="px-6 py-2.5 rounded-full border border-[#d6d0c4] text-sm font-semibold text-[#111114] hover:border-[#ff1717] hover:text-[#ff1717] transition-colors cursor-pointer"
                    >
                      Send another inquiry
                    </button>
                    <button
                      type="button"
                      onClick={onOpenProjects}
                      className="px-6 py-2.5 rounded-full bg-[#111114] hover:bg-[#ff1717] text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      Explore Projects
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div className="space-y-1 pb-1">
                    <h2 className="font-['Space_Grotesk'] text-2xl font-semibold text-[#111114]">
                      Send a project brief
                    </h2>
                    <p className="text-xs sm:text-sm text-[#66636b]">
                      The more context you share, the more accurate your initial plan and estimate.
                    </p>
                  </div>

                  {initialProject && (
                    <div className="rounded-2xl bg-[#fff8f6] border border-[#ff1717]/25 p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {initialProject.image?.trim() ? (
                          <img
                            src={initialProject.image.trim()}
                            alt={initialProject.imageAlt}
                            className="w-12 h-10 rounded-lg object-cover object-top border border-[#e8e4dc] shrink-0 bg-[#f3efe7]"
                          />
                        ) : null}
                        <div className="min-w-0">
                          <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#ff1717]">
                            Pre-filled from project reference
                          </div>
                          <div className="text-sm font-semibold text-[#111114] truncate">
                            {initialProject.title}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setBrief('');
                          onClearProject?.();
                        }}
                        aria-label="Clear pre-filled project reference"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white border border-[#e8e4dc] hover:border-[#ff1717] text-[11px] font-semibold text-[#525059] hover:text-[#ff1717] transition-colors cursor-pointer shrink-0"
                      >
                        <X className="w-3 h-3" />
                        <span>Clear</span>
                      </button>
                    </div>
                  )}

                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl bg-[#fff1f1] border border-[#ff1717]/30 px-4 py-3 flex items-start gap-2.5 text-sm text-[#b91c1c]"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#525059] mb-2"
                      >
                        Your Name
                      </label>
                      <input
                        id="contact-name"
                        required
                        type="text"
                        maxLength={100}
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full px-4 py-3 rounded-xl bg-[#faf9f5] border border-[#dfd9ce] focus:border-[#ff1717] focus:outline-none text-sm text-[#111114] placeholder:text-[#969188]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#525059] mb-2"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        required
                        type="email"
                        maxLength={160}
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="w-full px-4 py-3 rounded-xl bg-[#faf9f5] border border-[#dfd9ce] focus:border-[#ff1717] focus:outline-none text-sm text-[#111114] placeholder:text-[#969188]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-service"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#525059] mb-2"
                    >
                      What do you need?
                    </label>
                    <select
                      id="contact-service"
                      value={service}
                      onChange={e => setService(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#faf9f5] border border-[#dfd9ce] focus:border-[#ff1717] focus:outline-none text-sm text-[#111114]"
                    >
                      {services.map(s => (
                        <option key={s.title} value={s.title}>
                          {s.title}
                        </option>
                      ))}
                      <option value="General Project Inquiry">General Project Inquiry</option>
                    </select>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-[#525059] mb-2">
                      Estimated Budget
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {BUDGET_OPTIONS.map(option => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setBudget(option)}
                          aria-pressed={budget === option}
                          className={`py-2.5 px-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            budget === option
                              ? 'bg-[#ff1717] border-[#ff1717] text-white shadow-[0_6px_16px_rgba(255,23,23,0.18)]'
                              : 'bg-[#faf9f5] border-[#dfd9ce] text-[#3c3b42] hover:border-[#ff1717]/60'
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-brief"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#525059] mb-2"
                    >
                      Project Brief
                    </label>
                    <textarea
                      ref={briefRef}
                      id="contact-brief"
                      required
                      rows={initialProject ? 8 : 5}
                      maxLength={1050}
                      value={brief}
                      onChange={e => setBrief(e.target.value)}
                      placeholder="Briefly describe your goals, key features, and target launch date..."
                      className="w-full px-4 py-3 rounded-xl bg-[#faf9f5] border border-[#dfd9ce] focus:border-[#ff1717] focus:outline-none text-sm text-[#111114] placeholder:text-[#969188] resize-y"
                    />
                    <div className="flex items-center justify-between mt-1.5 text-[11px] text-[#737079]">
                      <span>
                        {initialProject
                          ? 'Edit any detail above before sending—no need to start from scratch.'
                          : 'Share a quick overview of what you need.'}
                      </span>
                      <span className="tabular-nums shrink-0">{brief.length}/1050</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-4 px-6 rounded-full bg-[#ff1717] hover:bg-[#dc1212] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm sm:text-base shadow-[0_12px_28px_rgba(255,23,23,0.22)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>{submitting ? 'Sending brief...' : 'Request a Free Quote'}</span>
                    {!submitting && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== WHAT HAPPENS NEXT ==================== */}
      <section className="bg-[#faf6ee] border-t border-[#ebe6dc] py-16 lg:py-20">
        <div className="max-w-[1260px] mx-auto px-5 sm:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <h2 className="font-['Space_Grotesk'] text-3xl font-semibold tracking-[-0.02em] text-[#111114]">
                Clear next steps, no guesswork
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenProjects}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#ff1717] hover:text-[#111114] transition-colors cursor-pointer self-start md:self-auto"
            >
              <span>Browse recent projects</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {NEXT_STEPS.map(step => (
              <div
                key={step.num}
                className="bg-white border border-[#e8e4dc] rounded-2xl p-6 space-y-2.5"
              >
                <span className="font-['Space_Grotesk'] font-bold text-3xl text-[#ff1717] tabular-nums">
                  {step.num}
                </span>
                <h3 className="font-['Space_Grotesk'] text-lg font-semibold text-[#111114]">
                  {step.title}
                </h3>
                <p className="text-sm text-[#525059] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
