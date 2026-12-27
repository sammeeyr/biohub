/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Check,
  CheckCircle,
  ChevronDown,
  Clock,
  Download,
  ExternalLink,
  Globe,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldAlert,
  Star,
  X
} from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, USER_CONSTRAINTS } from './firebase';
import {
  ContentBlock,
  SitePermissions,
  buildWhatsAppUrl,
  parseSafeHtmlToReact,
  sanitizeHref,
  sanitizeMediaUrl,
  toSafeMapEmbedUrl,
  toSafeVideoEmbedUrl
} from './blocks';

type PreviewDevice = 'mobile' | 'tablet' | 'desktop';

interface BlockRendererProps {
  blocks: ContentBlock[];
  permissions: SitePermissions;
  previewDevice?: PreviewDevice;
  isBuilderPreview?: boolean;
}

const cardShell =
  'h-full rounded-2xl bg-[#0e0e13]/95 border border-white/[0.1] p-5 sm:p-6 shadow-[0_12px_36px_rgba(0,0,0,0.45)]';

function getColSpanClass(block: ContentBlock, previewDevice?: PreviewDevice): string {
  const { mobile, tablet, desktop } = block.layout;
  if (previewDevice === 'mobile') {
    return mobile === 'half' ? 'col-span-1' : 'col-span-2';
  }
  if (previewDevice === 'tablet') {
    return tablet === 'third' ? 'col-span-2' : tablet === 'half' ? 'col-span-3' : 'col-span-6';
  }
  if (previewDevice === 'desktop') {
    return desktop === 'third' ? 'col-span-4' : desktop === 'half' ? 'col-span-6' : 'col-span-12';
  }

  const m = mobile === 'half' ? 'col-span-1' : 'col-span-2';
  const t =
    tablet === 'third' ? 'md:col-span-2' : tablet === 'half' ? 'md:col-span-3' : 'md:col-span-6';
  const d =
    desktop === 'third'
      ? 'lg:col-span-4'
      : desktop === 'half'
      ? 'lg:col-span-6'
      : 'lg:col-span-12';
  return `${m} ${t} ${d}`;
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function arr<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function CountdownBlock({ data }: { data: Record<string, unknown> }) {
  const targetRaw = str(data.targetDate);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const targetMs = targetRaw ? Date.parse(targetRaw) : NaN;
  const diff = Number.isFinite(targetMs) ? Math.max(0, targetMs - now) : 0;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);

  const ctaUrl = sanitizeHref(data.ctaUrl);
  const ctaLabel = str(data.ctaLabel);

  return (
    <div className={`${cardShell} flex flex-col justify-between gap-4`}>
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffcc00]">
          <Clock className="w-3.5 h-3.5" />
          <span>{str(data.heading, 'Countdown')}</span>
        </div>
        {str(data.caption) && <p className="text-xs text-[#a1a1ad]">{str(data.caption)}</p>}
      </div>
      <div className="grid grid-cols-4 gap-2 text-center">
        {[
          { label: 'Days', value: days },
          { label: 'Hrs', value: hours },
          { label: 'Min', value: minutes },
          { label: 'Sec', value: seconds }
        ].map(unit => (
          <div
            key={unit.label}
            className="rounded-xl bg-[#060608] border border-white/[0.08] py-3 px-1"
          >
            <div className="font-['Space_Grotesk'] italic text-xl sm:text-2xl font-bold text-white tabular-nums">
              {String(unit.value).padStart(2, '0')}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-[#9a9aa6] mt-0.5">
              {unit.label}
            </div>
          </div>
        ))}
      </div>
      {ctaLabel && ctaUrl !== '#' && (
        <a
          href={ctaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="biohub-cta-glow inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white"
        >
          <span>{ctaLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </a>
      )}
    </div>
  );
}

function FaqBlock({ data }: { data: Record<string, unknown> }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const items = arr<{ q?: string; a?: string }>(data.items);

  return (
    <div className={`${cardShell} space-y-4`}>
      <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
        {str(data.heading, 'FAQ')}
      </h3>
      <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx} className="py-3">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full flex items-center justify-between text-left text-sm font-semibold text-white cursor-pointer gap-3"
              >
                <span>{str(item.q, 'Question')}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-[#9a9aa6] transition-transform ${
                    isOpen ? 'rotate-180 text-[#ff3b3b]' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <p className="pt-2 text-xs sm:text-sm text-[#a8a8b3] leading-relaxed">
                  {str(item.a)}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LeadFormBlock({
  blockId,
  data,
  isPreview
}: {
  blockId: string;
  data: Record<string, unknown>;
  isPreview: boolean;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPreview) {
      setDone(true);
      return;
    }
    const cleanName = name.trim().slice(0, 100);
    const cleanEmail = email.trim().slice(0, 160);
    const cleanMsg = message.trim().slice(0, 1200);
    if (!cleanName || !USER_CONSTRAINTS.emailPattern.test(cleanEmail) || !cleanMsg) {
      setError('Please complete your name, valid email, and message.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await addDoc(collection(db, 'leadSubmissions'), {
        name: cleanName,
        email: cleanEmail,
        message: cleanMsg,
        sourceBlockId: blockId.slice(0, 80),
        createdAt: serverTimestamp()
      });
      void fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'lead',
          name: cleanName,
          email: cleanEmail,
          message: cleanMsg
        })
      }).catch(() => {});
      setDone(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setError('Could not send right now. Please try again or reach out on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`${cardShell} space-y-4`}>
      <div className="space-y-1">
        <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
          {str(data.heading, 'Start a Project')}
        </h3>
        {str(data.subtitle) && <p className="text-xs text-[#a1a1ad]">{str(data.subtitle)}</p>}
      </div>
      {done ? (
        <div className="rounded-xl bg-[#22c55e]/10 border border-[#22c55e]/40 p-4 flex items-start gap-2.5 text-xs text-[#bbf7d0]">
          <CheckCircle className="w-4 h-4 text-[#22c55e] shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p>{str(data.successMessage, 'Thanks! Your inquiry was received.')}</p>
            <button
              type="button"
              onClick={() => setDone(false)}
              className="underline text-white cursor-pointer"
            >
              Send another
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          {error && <p className="text-xs text-[#ffb3b3]">{error}</p>}
          <input
            required
            maxLength={100}
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Your name"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#666673]"
          />
          <input
            required
            type="email"
            maxLength={160}
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#666673]"
          />
          <textarea
            required
            rows={3}
            maxLength={1200}
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="Tell us about your project..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#666673] resize-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="biohub-cta-glow w-full py-2.5 rounded-full text-xs sm:text-sm font-bold text-white cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Sending…' : str(data.ctaLabel, 'Send Inquiry')}
          </button>
        </form>
      )}
    </div>
  );
}

function NewsletterBlock({
  blockId,
  data,
  isPreview
}: {
  blockId: string;
  data: Record<string, unknown>;
  isPreview: boolean;
}) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPreview) {
      setDone(true);
      return;
    }
    const cleanEmail = email.trim().slice(0, 160);
    if (!USER_CONSTRAINTS.emailPattern.test(cleanEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await addDoc(collection(db, 'newsletterSubscribers'), {
        email: cleanEmail,
        sourceBlockId: blockId.slice(0, 80),
        createdAt: serverTimestamp()
      });
      setDone(true);
      setEmail('');
    } catch {
      setError('Could not subscribe right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`${cardShell} space-y-4`}>
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#ff3b3b]">
          <Mail className="w-3.5 h-3.5" />
          <span>Newsletter</span>
        </div>
        <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
          {str(data.heading, 'Join the Newsletter')}
        </h3>
        {str(data.subtitle) && <p className="text-xs text-[#a1a1ad]">{str(data.subtitle)}</p>}
      </div>
      {done ? (
        <div className="rounded-xl bg-[#22c55e]/10 border border-[#22c55e]/40 p-3.5 flex items-center gap-2 text-xs text-[#bbf7d0]">
          <CheckCircle className="w-4 h-4 text-[#22c55e] shrink-0" />
          <span>{str(data.successMessage, "You're subscribed!")}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2.5">
          {error && <p className="text-xs text-[#ffb3b3]">{error}</p>}
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              required
              type="email"
              maxLength={160}
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder={str(data.placeholder, 'you@example.com')}
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-full bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#666673]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="biohub-cta-glow shrink-0 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Saving…' : str(data.ctaLabel, 'Subscribe')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function BookingBlock({
  blockId,
  data,
  isPreview
}: {
  blockId: string;
  data: Record<string, unknown>;
  isPreview: boolean;
}) {
  const slots = arr<string>(data.slots).length > 0
    ? arr<string>(data.slots)
    : ['10:00 AM', '12:30 PM', '3:00 PM', '5:00 PM'];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [date, setDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [slot, setSlot] = useState(slots[0]);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPreview) {
      setDone(true);
      return;
    }
    const cleanName = name.trim().slice(0, 100);
    const cleanEmail = email.trim().slice(0, 160);
    if (!cleanName || !USER_CONSTRAINTS.emailPattern.test(cleanEmail) || !date) {
      setError('Enter your name, valid email, and preferred date.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await addDoc(collection(db, 'bookingRequests'), {
        name: cleanName,
        email: cleanEmail,
        date: date.slice(0, 20),
        slot: String(slot || slots[0]).slice(0, 40),
        notes: notes.trim().slice(0, 500),
        sourceBlockId: blockId.slice(0, 80),
        createdAt: serverTimestamp()
      });
      setDone(true);
      setName('');
      setEmail('');
      setNotes('');
    } catch {
      setError('Could not save your booking request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`${cardShell} space-y-4`}>
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffcc00]">
            <CalendarCheck className="w-3.5 h-3.5" />
            <span>{str(data.duration, '30 min')}</span>
          </div>
          <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
            {str(data.heading, 'Book a Consultation')}
          </h3>
          {str(data.subtitle) && <p className="text-xs text-[#a1a1ad]">{str(data.subtitle)}</p>}
        </div>
      </div>

      {done ? (
        <div className="rounded-xl bg-[#22c55e]/10 border border-[#22c55e]/40 p-4 flex items-start gap-2.5 text-xs text-[#bbf7d0]">
          <CheckCircle className="w-4 h-4 text-[#22c55e] shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p>Booking request received for {date} at {slot}. We&apos;ll confirm shortly.</p>
            <button
              type="button"
              onClick={() => setDone(false)}
              className="underline text-white cursor-pointer"
            >
              Book another slot
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          {error && <p className="text-xs text-[#ffb3b3]">{error}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              required
              maxLength={100}
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your name"
              className="w-full px-3.5 py-2 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#666673]"
            />
            <input
              required
              type="email"
              maxLength={160}
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full px-3.5 py-2 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#666673]"
            />
          </div>
          <input
            required
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white"
          />
          <div className="flex flex-wrap gap-2">
            {slots.map(s => (
              <button
                key={s}
                type="button"
                onClick={() => setSlot(s)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  slot === s
                    ? 'bg-[#ff1717] border-[#ff1717] text-white'
                    : 'bg-[#060608] border-white/[0.1] text-[#b8b8c2] hover:border-[#ff1717]/60'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <input
            maxLength={500}
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Optional topic or link"
            className="w-full px-3.5 py-2 rounded-xl bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#666673]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="biohub-cta-glow w-full py-2.5 rounded-full text-xs sm:text-sm font-bold text-white cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Booking…' : str(data.ctaLabel, 'Confirm Booking')}
          </button>
        </form>
      )}
    </div>
  );
}

export default function BlockRenderer({
  blocks,
  permissions,
  previewDevice,
  isBuilderPreview = false
}: BlockRendererProps) {
  const [lightbox, setLightbox] = useState<{ url: string; caption: string } | null>(null);

  const visibleBlocks = isBuilderPreview ? blocks : blocks.filter(b => b.visible);
  if (visibleBlocks.length === 0) return null;

  const gridClass =
    previewDevice === 'mobile'
      ? 'grid grid-cols-2 gap-3'
      : previewDevice === 'tablet'
      ? 'grid grid-cols-6 gap-4'
      : previewDevice === 'desktop'
      ? 'grid grid-cols-12 gap-5'
      : 'grid grid-cols-2 md:grid-cols-6 lg:grid-cols-12 gap-4 sm:gap-5';

  const renderBlockBody = (block: ContentBlock): React.ReactNode => {
    const d = block.data || {};

    switch (block.type) {
      case 'profile-header': {
        const ctaUrl = sanitizeHref(d.ctaUrl);
        return (
          <div className={`${cardShell} flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-['Space_Grotesk'] text-xl sm:text-2xl font-bold text-white">
                  {str(d.name, 'Your Name')}
                </h2>
                {str(d.badge) && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ffcc00]/15 border border-[#ffcc00]/45 text-[10px] font-bold uppercase tracking-wider text-[#ffcc00]">
                    <CheckCircle className="w-3 h-3" />
                    {str(d.badge)}
                  </span>
                )}
              </div>
              {str(d.subtitle) && <p className="text-sm text-[#b8b8c2]">{str(d.subtitle)}</p>}
            </div>
            {str(d.ctaLabel) && ctaUrl !== '#' && (
              <a
                href={ctaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="biohub-cta-glow shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white"
              >
                <span>{str(d.ctaLabel)}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            )}
          </div>
        );
      }

      case 'profile-avatar': {
        const src = sanitizeMediaUrl(d.imageUrl);
        const shape = str(d.shape, 'circle');
        return (
          <div className={`${cardShell} flex flex-col items-center justify-center text-center gap-3`}>
            <div className="relative inline-flex">
              {Boolean(d.showHalo) && (
                <div
                  aria-hidden="true"
                  className="absolute -inset-1.5 bg-[conic-gradient(from_140deg,#ff1717,#ffcc00,#ff1717)] opacity-85 blur-[4px]"
                  style={{ borderRadius: shape === 'circle' ? '9999px' : '1.25rem' }}
                />
              )}
              <div
                className={`relative w-24 h-24 sm:w-28 sm:h-28 overflow-hidden bg-[#060608] ring-2 ring-[#0e0e13] ${
                  shape === 'circle' ? 'rounded-full' : 'rounded-2xl'
                }`}
              >
                {src && (
                  <img
                    src={src}
                    alt={str(d.alt, 'Profile avatar')}
                    className="w-full h-full object-cover object-top"
                  />
                )}
              </div>
            </div>
            {str(d.caption) && <p className="text-xs font-medium text-[#b8b8c2]">{str(d.caption)}</p>}
          </div>
        );
      }

      case 'cover-image': {
        const src = sanitizeMediaUrl(d.imageUrl);
        const heightCls =
          str(d.height) === 'sm' ? 'h-40 sm:h-48' : str(d.height) === 'lg' ? 'h-64 sm:h-80' : 'h-52 sm:h-64';
        return (
          <div className="relative h-full rounded-2xl overflow-hidden border border-white/[0.1] bg-[#0e0e13] shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
            <div className={`relative w-full ${heightCls}`}>
              {src && (
                <img
                  src={src}
                  alt={str(d.title, 'Cover banner')}
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 space-y-1">
                {str(d.title) && (
                  <h3 className="font-['Space_Grotesk'] italic text-xl sm:text-2xl font-bold text-white">
                    {str(d.title)}
                  </h3>
                )}
                {str(d.subtitle) && (
                  <p className="text-xs sm:text-sm text-[#d4d4dc] max-w-xl">{str(d.subtitle)}</p>
                )}
              </div>
            </div>
          </div>
        );
      }

      case 'biography': {
        const highlights = arr<string>(d.highlights).filter(Boolean);
        return (
          <div className={`${cardShell} space-y-3`}>
            <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
              {str(d.heading, 'About')}
            </h3>
            <p className="text-sm text-[#c8c8d4] leading-relaxed whitespace-pre-line">
              {str(d.body)}
            </p>
            {highlights.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {highlights.map((h, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-md bg-white/[0.05] border border-white/[0.1] text-[11px] font-medium text-[#ffcc00]"
                  >
                    {h}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      }

      case 'social-links': {
        const items = arr<{ platform?: string; label?: string; url?: string }>(d.items);
        return (
          <div className={`${cardShell} space-y-3`}>
            <h3 className="font-['Space_Grotesk'] text-base font-bold text-white">
              {str(d.heading, 'Social Links')}
            </h3>
            <div className="flex flex-wrap gap-2.5">
              {items.map((item, idx) => (
                <a
                  key={idx}
                  href={sanitizeHref(item.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.05] border border-white/[0.12] hover:border-[#ff1717] hover:bg-[#ff1717]/15 text-xs font-semibold text-white transition-colors"
                >
                  <Globe className="w-3.5 h-3.5 text-[#ffcc00]" />
                  <span>{str(item.label || item.platform, 'Link')}</span>
                  <ExternalLink className="w-3 h-3 text-[#8a8a96]" />
                </a>
              ))}
            </div>
          </div>
        );
      }

      case 'website-buttons': {
        const items = arr<{ label?: string; subtitle?: string; url?: string }>(d.items);
        return (
          <div className={`${cardShell} space-y-3`}>
            <h3 className="font-['Space_Grotesk'] text-base font-bold text-white">
              {str(d.heading, 'Website Links')}
            </h3>
            <div className="space-y-2.5">
              {items.map((item, idx) => (
                <a
                  key={idx}
                  href={sanitizeHref(item.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-card-morph group flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.1] hover:border-[#ff1717]/60"
                >
                  <div className="min-w-0 relative z-10">
                    <div className="text-sm font-semibold text-white truncate">
                      {str(item.label, 'Open Link')}
                    </div>
                    {str(item.subtitle) && (
                      <div className="text-[11px] text-[#9a9aa6] truncate">{str(item.subtitle)}</div>
                    )}
                  </div>
                  <ExternalLink className="relative z-10 w-4 h-4 text-[#9a9aa6] group-hover:text-[#ffcc00] shrink-0" />
                </a>
              ))}
            </div>
          </div>
        );
      }

      case 'contact-info':
        return (
          <div className={`${cardShell} space-y-3`}>
            <h3 className="font-['Space_Grotesk'] text-base font-bold text-white">
              {str(d.heading, 'Contact Information')}
            </h3>
            <div className="space-y-2.5 text-xs sm:text-sm text-[#d4d4dc]">
              {str(d.email) && (
                <a
                  href={`mailto:${encodeURIComponent(str(d.email))}`}
                  className="flex items-center gap-2.5 hover:text-[#ffcc00] transition-colors break-all"
                >
                  <Mail className="w-4 h-4 text-[#ff3b3b] shrink-0" />
                  <span>{str(d.email)}</span>
                </a>
              )}
              {str(d.phone) && (
                <a
                  href={`tel:${str(d.phone).replace(/[^\d+]/g, '')}`}
                  className="flex items-center gap-2.5 hover:text-[#ffcc00] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#ff3b3b] shrink-0" />
                  <span>{str(d.phone)}</span>
                </a>
              )}
              {str(d.address) && (
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#ff3b3b] shrink-0 mt-0.5" />
                  <span>{str(d.address)}</span>
                </div>
              )}
              {str(d.hours) && (
                <div className="flex items-start gap-2.5 text-[#a1a1ad]">
                  <Clock className="w-4 h-4 text-[#ffcc00] shrink-0 mt-0.5" />
                  <span>{str(d.hours)}</span>
                </div>
              )}
            </div>
          </div>
        );

      case 'whatsapp-buttons': {
        const items = arr<{ label?: string; phone?: string; message?: string }>(d.items);
        return (
          <div className={`${cardShell} space-y-3`}>
            <h3 className="font-['Space_Grotesk'] text-base font-bold text-white">
              {str(d.heading, 'WhatsApp')}
            </h3>
            <div className="space-y-2.5">
              {items.map((item, idx) => (
                <a
                  key={idx}
                  href={buildWhatsAppUrl(item.phone, item.message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="biohub-cta-glow flex items-center justify-between gap-2 px-4 py-3 rounded-full text-xs sm:text-sm font-bold text-white"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span className="truncate">{str(item.label, 'Chat on WhatsApp')}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        );
      }

      case 'product-cards': {
        const items = arr<{
          title?: string;
          price?: string;
          badge?: string;
          description?: string;
          imageUrl?: string;
          ctaLabel?: string;
          url?: string;
        }>(d.items);
        return (
          <div className={`${cardShell} space-y-4`}>
            <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
              {str(d.heading, 'Products')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item, idx) => {
                const img = sanitizeMediaUrl(item.imageUrl);
                return (
                  <div
                    key={idx}
                    className="rounded-2xl bg-[#07070a] border border-white/[0.08] overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {img && (
                        <div className="aspect-[16/10] bg-[#040406] overflow-hidden">
                          <img
                            src={img}
                            alt={str(item.title, 'Product')}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                      )}
                      <div className="p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-['Space_Grotesk'] text-base font-bold text-white">
                            {str(item.title, 'Product')}
                          </span>
                          {str(item.badge) && (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#ffcc00]">
                              {str(item.badge)}
                            </span>
                          )}
                        </div>
                        {str(item.price) && (
                          <div className="font-['Space_Grotesk'] italic text-lg font-bold text-[#ff3b3b]">
                            {str(item.price)}
                          </div>
                        )}
                        <p className="text-xs text-[#a1a1ad] leading-relaxed">
                          {str(item.description)}
                        </p>
                      </div>
                    </div>
                    <div className="px-4 pb-4">
                      <a
                        href={sanitizeHref(item.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-center py-2 rounded-full bg-[#ff1717] hover:bg-[#e50914] text-xs font-bold text-white transition-colors"
                      >
                        {str(item.ctaLabel, 'Buy Now')}
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case 'service-cards': {
        const items = arr<{
          title?: string;
          price?: string;
          description?: string;
          ctaLabel?: string;
          url?: string;
        }>(d.items);
        return (
          <div className={`${cardShell} space-y-4`}>
            <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
              {str(d.heading, 'Services')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#07070a] border border-white/[0.08] p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-['Space_Grotesk'] text-base font-bold text-white">
                        {str(item.title, 'Service')}
                      </h4>
                      {str(item.price) && (
                        <span className="text-xs font-bold text-[#ffcc00] shrink-0">
                          {str(item.price)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#a1a1ad] leading-relaxed">
                      {str(item.description)}
                    </p>
                  </div>
                  <a
                    href={sanitizeHref(item.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-full border border-white/[0.14] hover:border-[#ff1717] text-xs font-semibold text-white transition-colors"
                  >
                    <span>{str(item.ctaLabel, 'Learn More')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'video-embed': {
        const embedUrl = toSafeVideoEmbedUrl(d.url);
        return (
          <div className={`${cardShell} space-y-3`}>
            <h3 className="font-['Space_Grotesk'] text-base font-bold text-white">
              {str(d.heading, 'Video')}
            </h3>
            {embedUrl ? (
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-[#040406] border border-white/[0.08]">
                <iframe
                  src={embedUrl}
                  title={str(d.heading, 'Embedded video')}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full border-0"
                />
              </div>
            ) : (
              <div className="aspect-video w-full rounded-xl bg-[#060608] border border-dashed border-white/15 flex items-center justify-center p-4 text-center text-xs text-[#9a9aa6]">
                Paste a valid YouTube, Vimeo, or Loom link to display this video safely.
              </div>
            )}
            {str(d.caption) && <p className="text-xs text-[#a1a1ad]">{str(d.caption)}</p>}
          </div>
        );
      }

      case 'image-gallery': {
        const items = arr<{ url?: string; caption?: string }>(d.items);
        const cols = Number(d.columns) === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2';
        return (
          <div className={`${cardShell} space-y-4`}>
            <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
              {str(d.heading, 'Gallery')}
            </h3>
            <div className={`grid grid-cols-2 ${cols} gap-3`}>
              {items.map((item, idx) => {
                const img = sanitizeMediaUrl(item.url);
                if (!img) return null;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setLightbox({ url: img, caption: str(item.caption) })}
                    className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-[#060608] border border-white/[0.08] cursor-pointer text-left"
                  >
                    <img
                      src={img}
                      alt={str(item.caption, `Gallery item ${idx + 1}`)}
                      loading="lazy"
                      className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    />
                    {str(item.caption) && (
                      <span className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 bg-gradient-to-t from-black/80 to-transparent text-[11px] font-medium text-white truncate">
                        {str(item.caption)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      case 'portfolio-gallery': {
        const items = arr<{
          title?: string;
          tag?: string;
          imageUrl?: string;
          url?: string;
          summary?: string;
        }>(d.items);
        return (
          <div className={`${cardShell} space-y-4`}>
            <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
              {str(d.heading, 'Portfolio')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {items.map((item, idx) => {
                const img = sanitizeMediaUrl(item.imageUrl);
                return (
                  <a
                    key={idx}
                    href={sanitizeHref(item.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-2xl bg-[#07070a] border border-white/[0.08] hover:border-[#ff1717]/60 overflow-hidden transition-colors flex flex-col"
                  >
                    {img && (
                      <div className="aspect-[16/10] bg-[#040406] overflow-hidden border-b border-white/[0.06]">
                        <img
                          src={img}
                          alt={str(item.title, 'Portfolio project')}
                          loading="lazy"
                          className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                    )}
                    <div className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#ff3b3b]">
                          {str(item.tag, 'Project')}
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#8a8a96] group-hover:text-[#ffcc00]" />
                      </div>
                      <div className="font-['Space_Grotesk'] text-base font-bold text-white">
                        {str(item.title, 'Project')}
                      </div>
                      <p className="text-xs text-[#a1a1ad] leading-relaxed">{str(item.summary)}</p>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        );
      }

      case 'testimonials': {
        const items = arr<{ quote?: string; author?: string; role?: string }>(d.items);
        return (
          <div className={`${cardShell} space-y-4`}>
            <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
              {str(d.heading, 'Testimonials')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#07070a] border border-white/[0.08] p-4 flex flex-col justify-between gap-4"
                >
                  <p className="text-xs sm:text-sm text-[#e4e4ec] leading-relaxed">
                    &ldquo;{str(item.quote)}&rdquo;
                  </p>
                  <div className="pt-3 border-t border-white/[0.06]">
                    <div className="text-xs font-bold text-white">{str(item.author)}</div>
                    <div className="text-[11px] text-[#9a9aa6]">{str(item.role)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'customer-reviews': {
        const items = arr<{
          author?: string;
          rating?: number;
          date?: string;
          comment?: string;
        }>(d.items);
        const avg = Number(d.averageRating || 5);
        return (
          <div className={`${cardShell} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
                {str(d.heading, 'Customer Reviews')}
              </h3>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ffcc00]/10 border border-[#ffcc00]/40 text-xs font-bold text-[#ffcc00]">
                <Star className="w-3.5 h-3.5 fill-[#ffcc00]" />
                <span>{avg.toFixed(1)}</span>
                <span className="text-[#d4d4dc] font-normal">({Number(d.totalCount || items.length)})</span>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {items.map((item, idx) => {
                const stars = Math.min(5, Math.max(1, Math.round(Number(item.rating || 5))));
                return (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#07070a] border border-white/[0.08] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5 text-[#ffcc00]">
                        {Array.from({ length: stars }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-[#ffcc00]" />
                        ))}
                      </div>
                      <span className="text-[11px] text-[#8a8a96]">{str(item.date)}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#e4e4ec] leading-relaxed">
                      {str(item.comment)}
                    </p>
                    <div className="text-xs font-semibold text-white">{str(item.author)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case 'pricing-table': {
        const items = arr<{
          name?: string;
          price?: string;
          period?: string;
          featured?: boolean;
          features?: string[];
          ctaLabel?: string;
          url?: string;
        }>(d.items);
        return (
          <div className={`${cardShell} space-y-4`}>
            <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">
              {str(d.heading, 'Pricing')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((plan, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl p-5 flex flex-col justify-between gap-5 border ${
                    plan.featured
                      ? 'bg-gradient-to-b from-[#1f0808] to-[#0a0a0e] border-[#ff1717]'
                      : 'bg-[#07070a] border-white/[0.08]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-['Space_Grotesk'] text-base font-bold text-white">
                        {str(plan.name, 'Plan')}
                      </span>
                      {plan.featured && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#ff1717] text-white">
                          Best
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-['Space_Grotesk'] italic text-2xl font-bold text-[#ff3b3b]">
                        {str(plan.price)}
                      </span>
                      <span className="text-xs text-[#9a9aa6]">{str(plan.period)}</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-[#d4d4dc]">
                      {arr<string>(plan.features).map((f, fi) => (
                        <li key={fi} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#ffcc00] shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <a
                    href={sanitizeHref(plan.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`block text-center py-2.5 rounded-full text-xs font-bold transition-colors ${
                      plan.featured
                        ? 'biohub-cta-glow text-white'
                        : 'border border-[#ff1717]/70 text-white hover:bg-[#ff1717]/15'
                    }`}
                  >
                    {str(plan.ctaLabel, 'Choose Plan')}
                  </a>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'booking-widget':
        return <BookingBlock blockId={block.id} data={d} isPreview={isBuilderPreview} />;

      case 'lead-form':
        return <LeadFormBlock blockId={block.id} data={d} isPreview={isBuilderPreview} />;

      case 'newsletter-form':
        return <NewsletterBlock blockId={block.id} data={d} isPreview={isBuilderPreview} />;

      case 'download-resources': {
        const items = arr<{ title?: string; meta?: string; url?: string }>(d.items);
        return (
          <div className={`${cardShell} space-y-3`}>
            <h3 className="font-['Space_Grotesk'] text-base font-bold text-white">
              {str(d.heading, 'Downloads')}
            </h3>
            <div className="space-y-2.5">
              {items.map((item, idx) => (
                <a
                  key={idx}
                  href={sanitizeHref(item.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#07070a] border border-white/[0.08] hover:border-[#ffcc00]/60 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-white truncate">
                      {str(item.title, 'Resource')}
                    </div>
                    {str(item.meta) && (
                      <div className="text-[11px] text-[#9a9aa6]">{str(item.meta)}</div>
                    )}
                  </div>
                  <Download className="w-4 h-4 text-[#ffcc00] shrink-0" />
                </a>
              ))}
            </div>
          </div>
        );
      }

      case 'event-listings': {
        const items = arr<{
          title?: string;
          date?: string;
          location?: string;
          ctaLabel?: string;
          url?: string;
        }>(d.items);
        return (
          <div className={`${cardShell} space-y-3`}>
            <h3 className="font-['Space_Grotesk'] text-base font-bold text-white">
              {str(d.heading, 'Events')}
            </h3>
            <div className="space-y-2.5">
              {items.map((ev, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#07070a] border border-white/[0.08] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm font-bold text-white">{str(ev.title, 'Event')}</div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#a1a1ad]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#ffcc00]" />
                        {str(ev.date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#ff3b3b]" />
                        {str(ev.location)}
                      </span>
                    </div>
                  </div>
                  <a
                    href={sanitizeHref(ev.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 inline-flex items-center justify-center px-3.5 py-1.5 rounded-full bg-[#ff1717] hover:bg-[#e50914] text-xs font-bold text-white transition-colors"
                  >
                    {str(ev.ctaLabel, 'RSVP')}
                  </a>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'countdown-timer':
        return <CountdownBlock data={d} />;

      case 'faq-section':
        return <FaqBlock data={d} />;

      case 'location-map': {
        const mapUrl = toSafeMapEmbedUrl(d.address);
        const dirUrl = sanitizeHref(d.directionsUrl || `https://maps.google.com/?q=${encodeURIComponent(str(d.address))}`);
        return (
          <div className={`${cardShell} space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-['Space_Grotesk'] text-base font-bold text-white">
                {str(d.heading, 'Location')}
              </h3>
              {dirUrl !== '#' && (
                <a
                  href={dirUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#ffcc00] hover:underline"
                >
                  <span>{str(d.label, 'Directions')}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            {mapUrl && (
              <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#060608] border border-white/[0.08]">
                <iframe
                  src={mapUrl}
                  title={str(d.address, 'Location map')}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full border-0"
                />
              </div>
            )}
            {str(d.address) && (
              <p className="text-xs text-[#b8b8c2] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#ff3b3b] shrink-0" />
                <span>{str(d.address)}</span>
              </p>
            )}
          </div>
        );
      }

      case 'custom-html': {
        const approved = Boolean(d.approved);
        if (!permissions.allowCustomHtml || !approved) {
          if (!isBuilderPreview) return null;
          return (
            <div className={`${cardShell} border-dashed border-[#ffcc00]/45 space-y-2`}>
              <div className="flex items-center gap-2 text-xs font-bold text-[#ffcc00]">
                <Lock className="w-4 h-4" />
                <span>Custom HTML Block Paused</span>
              </div>
              <p className="text-xs text-[#a1a1ad] leading-relaxed">
                {!permissions.allowCustomHtml
                  ? 'Enable "Allow Custom HTML/Embeds" in Permissions above to display this block.'
                  : 'Check "Approve sanitized block for live site" in the editor before publishing.'}
              </p>
            </div>
          );
        }

        const { nodes, stripped } = parseSafeHtmlToReact(d.html);
        return (
          <div className={`${cardShell} space-y-2`}>
            {str(d.heading) && (
              <h3 className="font-['Space_Grotesk'] text-base font-bold text-white">
                {str(d.heading)}
              </h3>
            )}
            <div className="space-y-1">{nodes}</div>
            {isBuilderPreview && stripped.length > 0 && (
              <div className="mt-2 rounded-lg bg-[#ffcc00]/10 border border-[#ffcc00]/40 px-3 py-2 flex items-start gap-2 text-[11px] text-[#ffe58f]">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>Stripped unsafe items: {stripped.join(', ')}</span>
              </div>
            )}
          </div>
        );
      }
    }
  };

  return (
    <>
      <div className={gridClass}>
        {visibleBlocks.map(block => {
          const spanClass = getColSpanClass(block, previewDevice);
          return (
            <div
              key={block.id}
              className={`${spanClass} min-w-0 ${
                isBuilderPreview && !block.visible ? 'opacity-45' : ''
              }`}
            >
              {renderBlockBody(block)}
            </div>
          );
        })}
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-w-3xl w-full space-y-3"
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close image preview"
              className="absolute -top-11 right-0 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {lightbox.url?.trim() ? (
              <img
                src={lightbox.url.trim()}
                alt={lightbox.caption || 'Gallery preview'}
                className="w-full max-h-[80vh] object-contain rounded-2xl border border-white/15 bg-[#060608]"
              />
            ) : null}
            {lightbox.caption && (
              <p className="text-center text-sm text-[#d4d4dc]">{lightbox.caption}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
