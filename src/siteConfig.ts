/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ContentBlock, SitePermissions } from './blocks';
import { normalizeBlocks } from './blocks';
import type { BioOrganicTheme, BioTemplateId, OfferType } from './bioTemplates';
import type { BrandingConfig } from './brandTheme';
import { DEFAULT_BRANDING, mergeBranding } from './brandTheme';

export type { BrandingConfig };

export type TabKey = 'bio' | 'main' | 'website';

export type LinkTargetType = 'tab' | 'section' | 'url' | 'modal';

export interface BioLinkItem {
  id: string;
  title: string;
  subtitle: string;
  targetType: LinkTargetType;
  targetValue: string;
}

export interface OfferItem {
  id: string;
  title: string;
  price: string;
  oldPrice: string;
  description: string;
  ctaLabel: string;
  url: string;
  featured: boolean;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface ServiceItem {
  title: string;
  desc: string;
}

export type ProjectCategory = 'SaaS & OS' | 'Web Apps';

export interface ProjectItemConfig {
  title: string;
  category: ProjectCategory;
  tag: string;
  summary: string;
  outcome: string;
  stack: string[];
  url: string;
  domain: string;
  image: string;
  imageAlt: string;
}

export interface TestimonialItem {
  quote: string;
  author: string;
  role: string;
}

export type BioBannerHeight = 'compact' | 'medium' | 'tall';

export interface BioBannerConfig {
  imageUrl: string;
  opacity: number;
  cropX: number;
  cropY: number;
  zoom: number;
  height: BioBannerHeight;
}

export const DEFAULT_BIO_BANNER: BioBannerConfig = {
  imageUrl: '',
  opacity: 85,
  cropX: 50,
  cropY: 50,
  zoom: 1,
  height: 'medium'
};

export function isSafeBannerUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 140000) return false;
  if (trimmed.startsWith('/')) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/webp;base64,') ||
    trimmed.startsWith('data:image/gif;base64,')
  ) {
    return true;
  }
  return false;
}

export function normalizeBioBanner(raw: Partial<BioBannerConfig> | undefined): BioBannerConfig {
  const clamp = (n: unknown, min: number, max: number, fallback: number): number => {
    const parsed = typeof n === 'number' && Number.isFinite(n) ? n : fallback;
    return Math.max(min, Math.min(max, parsed));
  };
  const rawUrl = typeof raw?.imageUrl === 'string' ? raw.imageUrl.trim() : '';
  const height: BioBannerHeight =
    raw?.height === 'compact' || raw?.height === 'tall' ? raw.height : 'medium';
  return {
    imageUrl: isSafeBannerUrl(rawUrl) ? rawUrl : '',
    opacity: Math.round(clamp(raw?.opacity, 0, 100, DEFAULT_BIO_BANNER.opacity)),
    cropX: Math.round(clamp(raw?.cropX, 0, 100, DEFAULT_BIO_BANNER.cropX)),
    cropY: Math.round(clamp(raw?.cropY, 0, 100, DEFAULT_BIO_BANNER.cropY)),
    zoom: Number(clamp(raw?.zoom, 1, 2.5, DEFAULT_BIO_BANNER.zoom).toFixed(2)),
    height
  };
}

export interface SiteConfig {
  tabs: {
    bio: boolean;
    main: boolean;
    website: boolean;
  };
  bio: {
    templateId: BioTemplateId;
    displayName: string;
    roles: string;
    tagline: string;
    avatarUrl: string;
    banner?: BioBannerConfig;
    organicTheme?: BioOrganicTheme;
    whatsappLabel: string;
    whatsappUrl: string;
    socials: {
      tiktok: string;
      instagram: string;
      whatsapp: string;
      github: string;
    };
    links: BioLinkItem[];
    featured: {
      visible: boolean;
      label: string;
      title: string;
      imageUrl: string;
      targetSection: string;
    };
    showcase: {
      visible: boolean;
      taglineLead: string;
      taglineAccent: string;
      ctaLabel: string;
    };
  };
  masterkit: {
    tabLabel: string;
    offerType: OfferType;
    kicker: string;
    headline: string;
    headlineAccent: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    posterUrl: string;
    offers: OfferItem[];
    faqs: FaqItem[];
  };
  website: {
    mode?: 'website' | 'storefront';
    storefrontTitle?: string;
    storefrontSubtitle?: string;
    availability: string;
    headline: string;
    headlineAccent: string;
    intro: string;
    posterUrl: string;
    services: ServiceItem[];
    projects: ProjectItemConfig[];
    testimonials: TestimonialItem[];
  };
  footer: {
    creditName: string;
    poweredBy: string;
    tagline: string;
    copyrightName: string;
  };
  blocks: ContentBlock[];
  permissions: SitePermissions;
  branding: BrandingConfig;
}

export const ADMIN_EMAIL = 'travischubie@gmail.com';

export const BUILTIN_ASSETS = [
  { label: 'Profile Photo', url: '/assets/aistudio/Snapchat-1677359365_50e8c967.jpg' },
  { label: 'Brand Poster', url: '/assets/aistudio/file_0000000066f881f49644b20336bdae43_ba37daab.png' },
  { label: 'eComCRM Snapshot', url: '/assets/portfolio/ecomcrm.png' },
  { label: 'CT RealtyOS Snapshot', url: '/assets/portfolio/realtyos.png' },
  { label: 'MedSpaOS Snapshot', url: '/assets/portfolio/medspaos.png' },
  { label: 'RecruitByCT Snapshot', url: '/assets/portfolio/recruitbyct.png' },
  { label: 'LynK Snapshot', url: '/assets/portfolio/linkhub.png' }
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  tabs: {
    bio: true,
    main: true,
    website: true
  },
  bio: {
    templateId: 'obsidian-pro',
    displayName: 'Samuel Emmanuel',
    roles: 'Creator · Builder · Founder',
    tagline: 'Building a better digital future with AI and secure systems.',
    avatarUrl: '/assets/aistudio/Snapchat-1677359365_50e8c967.jpg',
    banner: { ...DEFAULT_BIO_BANNER },
    whatsappLabel: 'Chat on WhatsApp',
    whatsappUrl: 'https://wa.me/2348071472213',
    socials: {
      tiktok: 'https://www.tiktok.com/@iamsaea',
      instagram: 'https://Instagram.com/iamsaea',
      whatsapp: 'https://wa.me/2348071472213',
      github: 'https://github.com/sammeeyr'
    },
    links: [
      {
        id: 'masterkit',
        title: 'App Security Masterkit',
        subtitle: '58 checks, working code & prompts',
        targetType: 'section',
        targetValue: 'offers'
      },
      {
        id: 'crash-course',
        title: 'Vibe Coding Crash Course',
        subtitle: '6 hands-on beginner projects',
        targetType: 'url',
        targetValue: 'https://selar.com'
      },
      {
        id: 'consult',
        title: 'Book a Consultation',
        subtitle: 'Private 1-on-1 app walkthrough',
        targetType: 'modal',
        targetValue: 'Book a Consultation'
      },
      {
        id: 'website',
        title: 'Visit My Website',
        subtitle: 'Work, process & project quotes',
        targetType: 'tab',
        targetValue: 'website'
      },
      {
        id: 'score',
        title: '5-Minute Security Check',
        subtitle: 'See if your app leaks user data',
        targetType: 'section',
        targetValue: 'score'
      },
      {
        id: 'github',
        title: 'GitHub',
        subtitle: 'github.com/sammeeyr',
        targetType: 'url',
        targetValue: 'https://github.com/sammeeyr'
      }
    ],
    featured: {
      visible: true,
      label: 'Featured Product',
      title: 'AI App Security Masterkit',
      imageUrl: '/assets/aistudio/file_0000000066f881f49644b20336bdae43_ba37daab.png',
      targetSection: 'offers'
    },
    showcase: {
      visible: true,
      taglineLead: 'Your entire digital world.',
      taglineAccent: 'One link.',
      ctaLabel: 'Create your free LynK'
    }
  },
  masterkit: {
    tabLabel: 'Offers',
    offerType: 'digital-product',
    kicker: 'AI App Security Masterkit',
    headline: "Can a stranger read your users'",
    headlineAccent: 'data?',
    description:
      'If you built your app with Lovable, Bolt, Cursor or Claude, there is a real chance the answer is yes. Find and fix the holes AI leaves behind, with 58 checks, working code and 20 audit prompts. No security background needed.',
    primaryCta: 'Get the Masterkit',
    secondaryCta: 'Take the free 5-minute score',
    posterUrl: '/assets/aistudio/file_0000000066f881f49644b20336bdae43_ba37daab.png',
    offers: [
      {
        id: 'offer-masterkit',
        title: 'AI App Security Masterkit',
        price: '$49',
        oldPrice: '',
        description:
          'The full guide, 58 checks, code templates, 20 prompts, rules file, audit skill, launch gate and incident playbook.',
        ctaLabel: 'Get the Masterkit',
        url: 'https://selar.com',
        featured: false
      },
      {
        id: 'offer-course',
        title: 'Vibe Coding Crash Course',
        price: '$39',
        oldPrice: '',
        description:
          'Beginner course with six hands-on projects, exercises, tasks, a 30-day plan and a security checkpoint in every project.',
        ctaLabel: 'Get the Crash Course',
        url: 'https://selar.com',
        featured: false
      },
      {
        id: 'offer-bundle',
        title: 'Build and Secure Bundle',
        price: '$69',
        oldPrice: '$88',
        description:
          'Both products together: learn to build with AI, then lock it down before you launch.',
        ctaLabel: 'Get the Bundle',
        url: 'https://selar.com',
        featured: true
      }
    ],
    faqs: [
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
    ]
  },
  website: {
    mode: 'website',
    storefrontTitle: 'Shop Curated Essentials',
    storefrontSubtitle: 'Direct checkout worldwide or pay on delivery where available.',
    availability: 'Available for select projects · Abuja & Worldwide',
    headline: 'Websites, Apps & AI Systems Built to',
    headlineAccent: 'Convert.',
    intro:
      "I'm Samuel Emmanuel (iamSea AI), founder of Cube Tech Enterprises. I help startups and growing businesses design, build, automate, and secure high-performing digital products.",
    posterUrl: '/assets/aistudio/file_0000000066f881f49644b20336bdae43_ba37daab.png',
    services: [
      {
        title: 'Web Design & Development',
        desc: 'Fast, mobile-first websites and web apps built to turn visitors into qualified leads and paying customers.'
      },
      {
        title: 'AI Automation & Workflows',
        desc: 'WhatsApp bots, CRM pipelines, lead qualification, and internal automations that save hours every week.'
      },
      {
        title: 'E-Commerce & Payments',
        desc: 'Conversion-focused online stores with verified Paystack & Flutterwave webhooks, digital delivery, and order tracking.'
      },
      {
        title: 'UI/UX Design Systems',
        desc: 'Clean, modern interfaces and reusable Figma-to-code component libraries tailored for startups and growing brands.'
      },
      {
        title: 'PWAs & Mobile Experiences',
        desc: 'App-like progressive web apps engineered to load fast and stay responsive on real-world mobile networks.'
      },
      {
        title: 'Security Audits & Speed SEO',
        desc: 'Hardened auth, database rules, technical SEO, and performance tuning so your site ranks and stays safe.'
      }
    ],
    projects: [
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
        title: 'LynK',
        category: 'Web Apps',
        tag: 'Creator & Brand Hub',
        summary:
          'Link-in-bio page, offers hub, interactive self-audit, and agency website brought together in one fast, editable workspace.',
        outcome: 'Links · Offers · Website',
        stack: ['React & Vite', 'Interactive Audit', 'Responsive UI'],
        url: 'https://linkhub-iamsea-iota.vercel.app/',
        domain: 'linkhub-iamsea-iota.vercel.app',
        image: '/assets/portfolio/linkhub.png',
        imageAlt: 'Snapshot of LynK link-in-bio homepage'
      }
    ],
    testimonials: [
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
    ]
  },
  footer: {
    creditName: 'iamSea AI',
    poweredBy: 'Powered by Cube Tech Enterprises · RC8364737',
    tagline: 'Innovate, Automate, Elevate',
    copyrightName: 'LynK'
  },
  blocks: [],
  permissions: {
    allowCustomHtml: false
  },
  branding: { ...DEFAULT_BRANDING }
};

export function mergeSiteConfig(raw: Partial<SiteConfig> | null | undefined): SiteConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_SITE_CONFIG;
  const mergedTabs = {
    bio: typeof raw.tabs?.bio === 'boolean' ? raw.tabs.bio : DEFAULT_SITE_CONFIG.tabs.bio,
    main: typeof raw.tabs?.main === 'boolean' ? raw.tabs.main : DEFAULT_SITE_CONFIG.tabs.main,
    website: typeof raw.tabs?.website === 'boolean' ? raw.tabs.website : DEFAULT_SITE_CONFIG.tabs.website
  };
  if (!mergedTabs.bio && !mergedTabs.main && !mergedTabs.website) {
    mergedTabs.bio = true;
  }

  return {
    tabs: mergedTabs,
      bio: {
      ...DEFAULT_SITE_CONFIG.bio,
      ...(raw.bio || {}),
      banner: normalizeBioBanner(raw.bio?.banner),
      socials: {
        ...DEFAULT_SITE_CONFIG.bio.socials,
        ...(raw.bio?.socials || {})
      },
      featured: {
        ...DEFAULT_SITE_CONFIG.bio.featured,
        ...(raw.bio?.featured || {})
      },
      showcase: {
        ...DEFAULT_SITE_CONFIG.bio.showcase,
        ...(raw.bio?.showcase || {})
      },
      links: Array.isArray(raw.bio?.links) ? raw.bio.links.slice(0, 12) : DEFAULT_SITE_CONFIG.bio.links
    },
    masterkit: {
      ...DEFAULT_SITE_CONFIG.masterkit,
      ...(raw.masterkit || {}),
      offers: Array.isArray(raw.masterkit?.offers)
        ? raw.masterkit.offers.slice(0, 6)
        : DEFAULT_SITE_CONFIG.masterkit.offers,
      faqs: Array.isArray(raw.masterkit?.faqs)
        ? raw.masterkit.faqs.slice(0, 12)
        : DEFAULT_SITE_CONFIG.masterkit.faqs
    },
    website: {
      ...DEFAULT_SITE_CONFIG.website,
      ...(raw.website || {}),
      mode: raw.website?.mode === 'storefront' ? 'storefront' : 'website',
      storefrontTitle:
        typeof raw.website?.storefrontTitle === 'string' && raw.website.storefrontTitle.trim()
          ? raw.website.storefrontTitle
          : DEFAULT_SITE_CONFIG.website.storefrontTitle,
      storefrontSubtitle:
        typeof raw.website?.storefrontSubtitle === 'string'
          ? raw.website.storefrontSubtitle
          : DEFAULT_SITE_CONFIG.website.storefrontSubtitle,
      services: Array.isArray(raw.website?.services)
        ? raw.website.services.slice(0, 9)
        : DEFAULT_SITE_CONFIG.website.services,
      projects: Array.isArray(raw.website?.projects)
        ? raw.website.projects.slice(0, 12)
        : DEFAULT_SITE_CONFIG.website.projects,
      testimonials: Array.isArray(raw.website?.testimonials)
        ? raw.website.testimonials.slice(0, 6)
        : DEFAULT_SITE_CONFIG.website.testimonials
    },
    footer: {
      ...DEFAULT_SITE_CONFIG.footer,
      ...(raw.footer || {})
    },
    blocks: normalizeBlocks(raw.blocks),
    permissions: {
      allowCustomHtml: Boolean(raw.permissions?.allowCustomHtml)
    },
    branding: mergeBranding(raw.branding)
  };
}
