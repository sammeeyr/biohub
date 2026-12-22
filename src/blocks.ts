/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { TabKey } from './siteConfig';

export type BlockType =
  | 'profile-header'
  | 'profile-avatar'
  | 'cover-image'
  | 'biography'
  | 'social-links'
  | 'website-buttons'
  | 'contact-info'
  | 'whatsapp-buttons'
  | 'product-cards'
  | 'service-cards'
  | 'video-embed'
  | 'image-gallery'
  | 'portfolio-gallery'
  | 'testimonials'
  | 'customer-reviews'
  | 'pricing-table'
  | 'booking-widget'
  | 'lead-form'
  | 'newsletter-form'
  | 'download-resources'
  | 'event-listings'
  | 'countdown-timer'
  | 'faq-section'
  | 'location-map'
  | 'custom-html';

export type BlockWidthMobile = 'full' | 'half';
export type BlockWidthWide = 'full' | 'half' | 'third';

export interface BlockLayout {
  mobile: BlockWidthMobile;
  tablet: BlockWidthWide;
  desktop: BlockWidthWide;
}

export interface ContentBlock {
  id: string;
  type: BlockType;
  label: string;
  placement: TabKey;
  visible: boolean;
  layout: BlockLayout;
  data: Record<string, unknown>;
}

export interface SitePermissions {
  allowCustomHtml: boolean;
}

export type BlockCategory =
  | 'Identity'
  | 'Links & Contact'
  | 'Offerings & Media'
  | 'Social Proof'
  | 'Conversion'
  | 'Utilities';

export interface BlockCatalogEntry {
  type: BlockType;
  name: string;
  category: BlockCategory;
  description: string;
  defaultLayout: BlockLayout;
  requiresPermission?: boolean;
}

export const BLOCK_CATEGORIES: BlockCategory[] = [
  'Identity',
  'Links & Contact',
  'Offerings & Media',
  'Social Proof',
  'Conversion',
  'Utilities'
];

export const MAX_CONTENT_BLOCKS = 40;

export const BLOCK_CATALOG: BlockCatalogEntry[] = [
  // Identity
  {
    type: 'profile-header',
    name: 'Profile Header',
    category: 'Identity',
    description: 'Name, headline, verification badge, and optional quick CTA.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'full' }
  },
  {
    type: 'profile-avatar',
    name: 'Profile Avatar',
    category: 'Identity',
    description: 'Circular or rounded portrait with caption and halo style.',
    defaultLayout: { mobile: 'full', tablet: 'half', desktop: 'third' }
  },
  {
    type: 'cover-image',
    name: 'Cover Image',
    category: 'Identity',
    description: 'Wide banner image with optional overlay title and subtitle.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'full' }
  },
  {
    type: 'biography',
    name: 'Biography',
    category: 'Identity',
    description: 'About story, role highlights, and mission statement.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'half' }
  },
  // Links & Contact
  {
    type: 'social-links',
    name: 'Social Links',
    category: 'Links & Contact',
    description: 'Icon row or pill buttons for social platforms.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'half' }
  },
  {
    type: 'website-buttons',
    name: 'Website Buttons',
    category: 'Links & Contact',
    description: 'Stacked action buttons linking to sites and pages.',
    defaultLayout: { mobile: 'full', tablet: 'half', desktop: 'half' }
  },
  {
    type: 'contact-info',
    name: 'Contact Information',
    category: 'Links & Contact',
    description: 'Email, phone, address, and opening hours card.',
    defaultLayout: { mobile: 'full', tablet: 'half', desktop: 'half' }
  },
  {
    type: 'whatsapp-buttons',
    name: 'WhatsApp Buttons',
    category: 'Links & Contact',
    description: 'Direct chat CTAs with pre-filled WhatsApp messages.',
    defaultLayout: { mobile: 'full', tablet: 'half', desktop: 'half' }
  },
  // Offerings & Media
  {
    type: 'product-cards',
    name: 'Product Cards',
    category: 'Offerings & Media',
    description: 'Showcase digital or physical products with price and buy link.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'full' }
  },
  {
    type: 'service-cards',
    name: 'Service Cards',
    category: 'Offerings & Media',
    description: 'Grid of services with scope summaries and inquiry CTA.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'full' }
  },
  {
    type: 'video-embed',
    name: 'Video Embed',
    category: 'Offerings & Media',
    description: 'Safe YouTube, Vimeo, or Loom responsive video player.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'half' }
  },
  {
    type: 'image-gallery',
    name: 'Image Gallery',
    category: 'Offerings & Media',
    description: 'Responsive photo grid with click-to-zoom lightbox.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'full' }
  },
  {
    type: 'portfolio-gallery',
    name: 'Portfolio Gallery',
    category: 'Offerings & Media',
    description: 'Browser-framed project showcases with tags and live links.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'full' }
  },
  // Social Proof
  {
    type: 'testimonials',
    name: 'Testimonials',
    category: 'Social Proof',
    description: 'Client quote cards with name and role attribution.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'full' }
  },
  {
    type: 'customer-reviews',
    name: 'Customer Reviews',
    category: 'Social Proof',
    description: 'Star-rated reviews with summary rating score.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'full' }
  },
  // Conversion
  {
    type: 'pricing-table',
    name: 'Pricing Table',
    category: 'Conversion',
    description: 'Comparison plans with feature bullets and highlight badge.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'full' }
  },
  {
    type: 'booking-widget',
    name: 'Booking Widget',
    category: 'Conversion',
    description: 'Schedule calls with date, time slot, and Firestore persistence.',
    defaultLayout: { mobile: 'full', tablet: 'half', desktop: 'half' }
  },
  {
    type: 'lead-form',
    name: 'Lead Form',
    category: 'Conversion',
    description: 'Capture qualified inquiries directly to Admin Inbox.',
    defaultLayout: { mobile: 'full', tablet: 'half', desktop: 'half' }
  },
  {
    type: 'newsletter-form',
    name: 'Newsletter Form',
    category: 'Conversion',
    description: 'Compact email opt-in form saved to Admin Inbox.',
    defaultLayout: { mobile: 'full', tablet: 'half', desktop: 'half' }
  },
  {
    type: 'download-resources',
    name: 'Downloadable Resources',
    category: 'Conversion',
    description: 'Checklists, PDFs, templates, and zip download links.',
    defaultLayout: { mobile: 'full', tablet: 'half', desktop: 'half' }
  },
  // Utilities
  {
    type: 'event-listings',
    name: 'Event Listings',
    category: 'Utilities',
    description: 'Upcoming workshops, launches, or livestreams with RSVP.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'half' }
  },
  {
    type: 'countdown-timer',
    name: 'Countdown Timer',
    category: 'Utilities',
    description: 'Live countdown to a launch, webinar, or promo deadline.',
    defaultLayout: { mobile: 'full', tablet: 'half', desktop: 'half' }
  },
  {
    type: 'faq-section',
    name: 'FAQ Section',
    category: 'Utilities',
    description: 'Expandable accordion answering common visitor questions.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'full' }
  },
  {
    type: 'location-map',
    name: 'Location Map',
    category: 'Utilities',
    description: 'Responsive Google Maps or OpenStreetMap embed with directions.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'half' }
  },
  {
    type: 'custom-html',
    name: 'Custom HTML / Embed',
    category: 'Utilities',
    description: 'Strictly sanitized HTML or allowlisted iframe embed.',
    defaultLayout: { mobile: 'full', tablet: 'full', desktop: 'full' },
    requiresPermission: true
  }
];

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createDefaultBlock(type: BlockType, placement: TabKey = 'bio'): ContentBlock {
  const entry = BLOCK_CATALOG.find(item => item.type === type)!;
  const base = {
    id: makeId(type),
    type,
    label: entry.name,
    placement,
    visible: true,
    layout: { ...entry.defaultLayout }
  };

  switch (type) {
    case 'profile-header':
      return {
        ...base,
        data: {
          name: 'Samuel Emmanuel',
          subtitle: 'Creator · Builder · Founder',
          badge: 'Verified',
          ctaLabel: 'Work With Me',
          ctaUrl: 'https://wa.me/2348071472213'
        }
      };
    case 'profile-avatar':
      return {
        ...base,
        data: {
          imageUrl: '/assets/aistudio/Snapchat-1677359365_50e8c967.jpg',
          alt: 'Samuel Emmanuel',
          caption: 'Founder · iamSea AI',
          shape: 'circle',
          showHalo: true
        }
      };
    case 'cover-image':
      return {
        ...base,
        data: {
          imageUrl: '/assets/aistudio/file_0000000066f881f49644b20336bdae43_ba37daab.png',
          title: 'Innovate, Automate, Elevate',
          subtitle: 'AI systems, secure web apps & digital products built for scale.',
          height: 'md'
        }
      };
    case 'biography':
      return {
        ...base,
        data: {
          heading: 'About Me',
          body: 'I help founders and growing teams design, build, automate, and secure high-converting digital products. Based in Abuja and building for clients worldwide.',
          highlights: ['7+ years experience', '50+ solutions delivered', 'AI & App Security']
        }
      };
    case 'social-links':
      return {
        ...base,
        data: {
          heading: 'Connect',
          items: [
            { platform: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/@iamsaea' },
            { platform: 'instagram', label: 'Instagram', url: 'https://Instagram.com/iamsaea' },
            { platform: 'github', label: 'GitHub', url: 'https://github.com/sammeeyr' },
            { platform: 'whatsapp', label: 'WhatsApp', url: 'https://wa.me/2348071472213' }
          ]
        }
      };
    case 'website-buttons':
      return {
        ...base,
        data: {
          heading: 'Featured Links',
          items: [
            { label: 'Visit Portfolio Website', subtitle: 'Work, process & quotes', url: 'https://linkhub-iamsea-iota.vercel.app/' },
            { label: 'Explore GitHub', subtitle: 'Open templates & tools', url: 'https://github.com/sammeeyr' }
          ]
        }
      };
    case 'contact-info':
      return {
        ...base,
        data: {
          heading: 'Contact Details',
          email: 'travischubie@gmail.com',
          phone: '+234 807 147 2213',
          address: 'Abuja, Nigeria · Remote Worldwide',
          hours: 'Mon – Sat · 9:00 AM – 6:00 PM WAT'
        }
      };
    case 'whatsapp-buttons':
      return {
        ...base,
        data: {
          heading: 'Chat on WhatsApp',
          items: [
            {
              label: 'Start a Project Chat',
              phone: '2348071472213',
              message: "Hi Samuel, I'd like to discuss a project."
            },
            {
              label: 'Ask About Security Masterkit',
              phone: '2348071472213',
              message: 'Hi Samuel, I have a question about the AI App Security Masterkit.'
            }
          ]
        }
      };
    case 'product-cards':
      return {
        ...base,
        data: {
          heading: 'Digital Products',
          items: [
            {
              title: 'AI App Security Masterkit',
              price: '$49',
              badge: 'Popular',
              description: '58 checks, working code templates, and 20 audit prompts.',
              imageUrl: '/assets/aistudio/file_0000000066f881f49644b20336bdae43_ba37daab.png',
              ctaLabel: 'Buy Now',
              url: 'https://selar.com'
            },
            {
              title: 'Vibe Coding Crash Course',
              price: '$39',
              badge: 'Beginner',
              description: 'Six hands-on AI builder projects with security checkpoints.',
              imageUrl: '/assets/portfolio/linkhub.png',
              ctaLabel: 'Get Access',
              url: 'https://selar.com'
            }
          ]
        }
      };
    case 'service-cards':
      return {
        ...base,
        data: {
          heading: 'Services',
          items: [
            {
              title: 'Web & App Development',
              price: 'From $500',
              description: 'Responsive, conversion-first websites and full-stack web apps.',
              ctaLabel: 'Request Quote',
              url: 'https://wa.me/2348071472213'
            },
            {
              title: 'AI Automation & Bots',
              price: 'Custom',
              description: 'WhatsApp triage, CRM flows, and internal automation pipelines.',
              ctaLabel: 'Book Call',
              url: 'https://wa.me/2348071472213'
            }
          ]
        }
      };
    case 'video-embed':
      return {
        ...base,
        data: {
          heading: 'Featured Video',
          url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          caption: 'Paste any YouTube, Vimeo, or Loom link to embed safely.'
        }
      };
    case 'image-gallery':
      return {
        ...base,
        data: {
          heading: 'Gallery',
          columns: 2,
          items: [
            { url: '/assets/portfolio/ecomcrm.png', caption: 'eComCRM Dashboard' },
            { url: '/assets/portfolio/realtyos.png', caption: 'CT RealtyOS Platform' },
            { url: '/assets/portfolio/medspaos.png', caption: 'MedSpaOS Clinic Hub' },
            { url: '/assets/portfolio/recruitbyct.png', caption: 'RecruitByCT Studio' }
          ]
        }
      };
    case 'portfolio-gallery':
      return {
        ...base,
        data: {
          heading: 'Portfolio Showcase',
          items: [
            {
              title: 'eComCRM',
              tag: 'E-Commerce OS',
              imageUrl: '/assets/portfolio/ecomcrm.png',
              url: 'https://ecomcrm.com.ng/home',
              summary: 'WhatsApp-automated Cash-on-Delivery operating system.'
            },
            {
              title: 'MedSpaOS™',
              tag: 'Healthcare SaaS',
              imageUrl: '/assets/portfolio/medspaos.png',
              url: 'https://medspaos-ng.vercel.app',
              summary: 'EMR, online booking, and WhatsApp concierge for clinics.'
            }
          ]
        }
      };
    case 'testimonials':
      return {
        ...base,
        data: {
          heading: 'Client Testimonials',
          items: [
            {
              quote: 'Inquiries doubled within a month after Samuel rebuilt our page and WhatsApp flow.',
              author: 'Chinedu O.',
              role: 'Founder · Abuja'
            },
            {
              quote: 'Our payment webhooks and database rules were locked down from day one.',
              author: 'Amina B.',
              role: 'Product Lead · Lagos'
            }
          ]
        }
      };
    case 'customer-reviews':
      return {
        ...base,
        data: {
          heading: 'Customer Reviews',
          averageRating: 4.9,
          totalCount: 48,
          items: [
            { author: 'David K.', rating: 5, date: '2 weeks ago', comment: 'Clear process and delivered ahead of schedule.' },
            { author: 'Grace E.', rating: 5, date: '1 month ago', comment: 'The security checklist alone saved our launch.' }
          ]
        }
      };
    case 'pricing-table':
      return {
        ...base,
        data: {
          heading: 'Pricing Plans',
          items: [
            {
              name: 'Starter',
              price: '$49',
              period: 'one-time',
              featured: false,
              features: ['AI App Security Masterkit', '58 audit checks', '20 fix prompts'],
              ctaLabel: 'Choose Starter',
              url: 'https://selar.com'
            },
            {
              name: 'Complete Bundle',
              price: '$69',
              period: 'one-time',
              featured: true,
              features: ['Masterkit + Crash Course', 'Code templates', 'Lifetime updates'],
              ctaLabel: 'Get Bundle',
              url: 'https://selar.com'
            }
          ]
        }
      };
    case 'booking-widget':
      return {
        ...base,
        data: {
          heading: 'Book a Consultation',
          subtitle: 'Pick a preferred date and time slot for a 30-minute walkthrough.',
          duration: '30 min',
          slots: ['10:00 AM', '12:30 PM', '3:00 PM', '5:00 PM'],
          ctaLabel: 'Confirm Booking'
        }
      };
    case 'lead-form':
      return {
        ...base,
        data: {
          heading: 'Start a Project',
          subtitle: 'Share your goals and get a response within 24 hours.',
          ctaLabel: 'Send Inquiry',
          successMessage: "Thanks! Your inquiry was saved and we'll respond shortly."
        }
      };
    case 'newsletter-form':
      return {
        ...base,
        data: {
          heading: 'Join the Newsletter',
          subtitle: 'Weekly AI builder tips, security checklists, and new templates.',
          placeholder: 'you@example.com',
          ctaLabel: 'Subscribe',
          successMessage: "You're subscribed! Watch your inbox for our next issue."
        }
      };
    case 'download-resources':
      return {
        ...base,
        data: {
          heading: 'Free Downloads',
          items: [
            {
              title: '10-Point Launch Security Gate',
              meta: 'PDF Checklist · 1.2 MB',
              url: 'https://selar.com'
            },
            {
              title: 'AI Rules Starter Template',
              meta: 'Markdown · 45 KB',
              url: 'https://github.com/sammeeyr'
            }
          ]
        }
      };
    case 'event-listings':
      return {
        ...base,
        data: {
          heading: 'Upcoming Events',
          items: [
            {
              title: 'Live AI App Security Workshop',
              date: 'Jan 18, 2027 · 6:00 PM WAT',
              location: 'Online (Live Stream)',
              ctaLabel: 'Reserve Spot',
              url: 'https://wa.me/2348071472213'
            },
            {
              title: 'Vibe Coding Builder Meetup',
              date: 'Feb 06, 2027 · 2:00 PM WAT',
              location: 'Abuja Tech Hub',
              ctaLabel: 'RSVP',
              url: 'https://wa.me/2348071472213'
            }
          ]
        }
      };
    case 'countdown-timer':
      return {
        ...base,
        data: {
          heading: 'Next Launch Countdown',
          targetDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
          caption: 'Bundle pricing ends when the timer hits zero.',
          ctaLabel: 'Claim Bundle',
          ctaUrl: 'https://selar.com'
        }
      };
    case 'faq-section':
      return {
        ...base,
        data: {
          heading: 'Frequently Asked Questions',
          items: [
            {
              q: 'How fast can we launch?',
              a: 'Most landing pages and BioHub setups launch in 3 to 7 days once content is ready.'
            },
            {
              q: 'Do you support mobile and desktop?',
              a: 'Every block adapts cleanly across phones, tablets, and wide desktop screens.'
            }
          ]
        }
      };
    case 'location-map':
      return {
        ...base,
        data: {
          heading: 'Find Us',
          address: 'Central Business District, Abuja, Nigeria',
          label: 'Open in Google Maps',
          directionsUrl: 'https://maps.google.com/?q=Central+Business+District,+Abuja,+Nigeria'
        }
      };
    case 'custom-html':
      return {
        ...base,
        data: {
          heading: 'Custom Embed',
          html: '<div class="bio-note"><h3>Custom Block</h3><p>Only sanitized HTML and allowlisted HTTPS embeds are permitted.</p></div>',
          approved: false
        }
      };
  }
}

// ============================================================
// STRICT URL & HTML SANITIZATION HELPERS
// ============================================================

export function sanitizeHref(raw: unknown): string {
  if (typeof raw !== 'string') return '#';
  const trimmed = raw.trim();
  if (!trimmed) return '#';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
      return parsed.toString();
    }
  } catch {
    return '#';
  }
  return '#';
}

export function sanitizeMediaUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function buildWhatsAppUrl(phoneRaw: unknown, messageRaw: unknown): string {
  const digits = typeof phoneRaw === 'string' ? phoneRaw.replace(/\D/g, '') : '';
  if (!digits) return '#';
  const msg = typeof messageRaw === 'string' ? messageRaw.trim() : '';
  return msg
    ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/${digits}`;
}

export function toSafeVideoEmbedUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname.toLowerCase();

    // YouTube
    if (host === 'youtu.be') {
      const id = url.pathname.replace(/^\//, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{6,20}$/.test(id)
        ? `https://www.youtube-nocookie.com/embed/${id}`
        : null;
    }
    if (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com' || host === 'www.youtube-nocookie.com') {
      if (url.pathname.startsWith('/embed/')) {
        const id = url.pathname.replace('/embed/', '').split('/')[0];
        return /^[a-zA-Z0-9_-]{6,20}$/.test(id)
          ? `https://www.youtube-nocookie.com/embed/${id}`
          : null;
      }
      if (url.pathname.startsWith('/shorts/')) {
        const id = url.pathname.replace('/shorts/', '').split('/')[0];
        return /^[a-zA-Z0-9_-]{6,20}$/.test(id)
          ? `https://www.youtube-nocookie.com/embed/${id}`
          : null;
      }
      const v = url.searchParams.get('v') || '';
      return /^[a-zA-Z0-9_-]{6,20}$/.test(v)
        ? `https://www.youtube-nocookie.com/embed/${v}`
        : null;
    }

    // Vimeo
    if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
      const match = url.pathname.match(/(\d{5,15})/);
      return match ? `https://player.vimeo.com/video/${match[1]}` : null;
    }

    // Loom
    if (host === 'loom.com' || host === 'www.loom.com') {
      const match = url.pathname.match(/\/(?:share|embed)\/([a-zA-Z0-9]{16,40})/);
      return match ? `https://www.loom.com/embed/${match[1]}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function toSafeMapEmbedUrl(addressRaw: unknown): string | null {
  if (typeof addressRaw !== 'string') return null;
  const trimmed = addressRaw.trim();
  if (!trimmed) return null;
  return `https://maps.google.com/maps?q=${encodeURIComponent(trimmed)}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
}

const ALLOWED_HTML_TAGS = new Set([
  'div', 'section', 'article', 'h2', 'h3', 'h4', 'p', 'span',
  'strong', 'b', 'em', 'i', 'u', 'small', 'br', 'hr',
  'ul', 'ol', 'li', 'blockquote', 'code', 'pre',
  'a', 'img', 'figure', 'figcaption',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'iframe'
]);

const ALLOWED_IFRAME_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'www.youtube-nocookie.com',
  'player.vimeo.com',
  'www.loom.com',
  'maps.google.com',
  'www.google.com',
  'www.openstreetmap.org',
  'cal.com',
  'calendly.com'
]);

const VOID_TAGS = new Set(['br', 'hr', 'img']);

export interface SanitizedNodeResult {
  nodes: React.ReactNode[];
  stripped: string[];
}

/**
 * Parses untrusted HTML with DOMParser and converts only allowlisted tags/attributes
 * directly into React elements (zero dangerouslySetInnerHTML / innerHTML sinks).
 */
export function parseSafeHtmlToReact(rawHtml: unknown): SanitizedNodeResult {
  const stripped: string[] = [];
  if (typeof rawHtml !== 'string' || !rawHtml.trim() || typeof DOMParser === 'undefined') {
    return { nodes: [], stripped };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml.slice(0, 8000), 'text/html');
  let keyCounter = 0;

  const isSafeIframeSrc = (raw: string): string | null => {
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol !== 'https:') return null;
      if (!ALLOWED_IFRAME_HOSTS.has(parsed.hostname.toLowerCase())) return null;
      return parsed.toString();
    } catch {
      return null;
    }
  };

  const convert = (node: ChildNode): React.ReactNode => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }

    const el = node as Element;
    const tag = el.tagName.toLowerCase();

    if (!ALLOWED_HTML_TAGS.has(tag)) {
      stripped.push(`<${tag}>`);
      return null;
    }

    const props: Record<string, unknown> = { key: `sh-${keyCounter++}` };

    // Record blocked dangerous attributes (event handlers, style, srcdoc, etc.)
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'style' || name === 'srcdoc' || name === 'formaction') {
        stripped.push(`attr:${name}`);
      }
    }

    if (tag === 'a') {
      props.href = sanitizeHref(el.getAttribute('href') || '');
      props.target = '_blank';
      props.rel = 'noopener noreferrer';
      props.className = 'text-[#ffcc00] underline hover:text-white';
    } else if (tag === 'img') {
      const src = sanitizeMediaUrl(el.getAttribute('src') || '');
      if (!src) {
        stripped.push('img:invalid-src');
        return null;
      }
      props.src = src;
      props.alt = (el.getAttribute('alt') || 'Embedded image').slice(0, 140);
      props.loading = 'lazy';
      props.className = 'max-w-full rounded-xl border border-white/10';
    } else if (tag === 'iframe') {
      const safeSrc = isSafeIframeSrc(el.getAttribute('src') || '');
      if (!safeSrc) {
        stripped.push('iframe:blocked-origin');
        return null;
      }
      props.src = safeSrc;
      props.title = (el.getAttribute('title') || 'Safe embedded frame').slice(0, 100);
      props.sandbox = 'allow-scripts allow-same-origin allow-popups';
      props.referrerPolicy = 'no-referrer';
      props.loading = 'lazy';
      props.className = 'w-full aspect-video rounded-xl border border-white/10 bg-[#060608]';
      return React.createElement('iframe', props);
    } else if (tag === 'h2') {
      props.className = "font-['Space_Grotesk'] text-lg font-bold text-white mb-1";
    } else if (tag === 'h3' || tag === 'h4') {
      props.className = "font-['Space_Grotesk'] text-base font-bold text-white mb-1";
    } else if (tag === 'p') {
      props.className = 'text-sm text-[#d4d4dc] leading-relaxed mb-2 last:mb-0';
    } else if (tag === 'ul') {
      props.className = 'list-disc pl-5 space-y-1 text-sm text-[#d4d4dc] mb-2';
    } else if (tag === 'ol') {
      props.className = 'list-decimal pl-5 space-y-1 text-sm text-[#d4d4dc] mb-2';
    } else if (tag === 'blockquote') {
      props.className = 'border-l-2 border-[#ff1717] pl-3 italic text-sm text-[#c8c8d4] my-2';
    } else if (tag === 'code') {
      props.className = 'px-1.5 py-0.5 rounded bg-white/10 text-xs font-mono text-[#ffcc00]';
    } else if (tag === 'pre') {
      props.className = 'p-3 rounded-xl bg-[#060608] border border-white/10 overflow-x-auto text-xs font-mono text-[#e4e4ec] my-2';
    } else if (tag === 'hr') {
      props.className = 'border-white/10 my-3';
    } else if (tag === 'table') {
      props.className = 'w-full text-left text-xs border-collapse my-2';
    } else if (tag === 'th' || tag === 'td') {
      props.className = 'border border-white/10 px-2.5 py-1.5 text-[#d4d4dc]';
    }

    if (VOID_TAGS.has(tag)) {
      return React.createElement(tag, props);
    }

    const children = Array.from(el.childNodes).map(convert).filter(c => c !== null);
    return React.createElement(tag, props, children.length > 0 ? children : undefined);
  };

  const nodes = Array.from(doc.body.childNodes).map(convert).filter(n => n !== null);
  return { nodes, stripped: Array.from(new Set(stripped)) };
}

export function normalizeBlocks(raw: unknown): ContentBlock[] {
  if (!Array.isArray(raw)) return [];
  const validTypes = new Set<string>(BLOCK_CATALOG.map(c => c.type));
  return raw
    .slice(0, MAX_CONTENT_BLOCKS)
    .filter(item => item && typeof item === 'object' && validTypes.has(String((item as ContentBlock).type)))
    .map((item, idx) => {
      const b = item as Partial<ContentBlock>;
      const type = b.type as BlockType;
      const fallback = createDefaultBlock(type, b.placement === 'main' || b.placement === 'website' ? b.placement : 'bio');
      return {
        id: typeof b.id === 'string' && b.id.trim() ? b.id.trim().slice(0, 80) : `block-${idx}-${Date.now()}`,
        type,
        label: typeof b.label === 'string' && b.label.trim() ? b.label.trim().slice(0, 80) : fallback.label,
        placement: b.placement === 'main' || b.placement === 'website' ? b.placement : 'bio',
        visible: typeof b.visible === 'boolean' ? b.visible : true,
        layout: {
          mobile: b.layout?.mobile === 'half' ? 'half' : 'full',
          tablet: b.layout?.tablet === 'half' || b.layout?.tablet === 'third' ? b.layout.tablet : 'full',
          desktop: b.layout?.desktop === 'half' || b.layout?.desktop === 'third' ? b.layout.desktop : 'full'
        },
        data: b.data && typeof b.data === 'object' ? (b.data as Record<string, unknown>) : fallback.data
      };
    });
}
