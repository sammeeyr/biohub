/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { BioLinkItem } from './siteConfig';

export type HubCategory =
  | 'HealthHub'
  | 'CreatorHub'
  | 'BusinessHub'
  | 'PortfolioHub'
  | 'ServiceHub'
  | 'StoreHub'
  | 'ArtistHub';

export const HUB_CATEGORIES: {
  id: HubCategory;
  label: string;
  audience: string;
  summary: string;
}[] = [
  {
    id: 'HealthHub',
    label: 'Health & Beauty',
    audience: 'Spas, clinics, opticians, dentists, herbalists & body beauty',
    summary: 'Calm organic palettes, arched portrait framing, and trust-first booking menus.'
  },
  {
    id: 'CreatorHub',
    label: 'CreatorHub',
    audience: 'Influencers, content creators, YouTubers',
    summary: 'Audience-first links, video spotlights, and community CTAs.'
  },
  {
    id: 'BusinessHub',
    label: 'BusinessHub',
    audience: 'Businesses, consultants, agencies',
    summary: 'Executive portrait hero, gold authority CTAs, and proof strip.'
  },
  {
    id: 'PortfolioHub',
    label: 'PortfolioHub',
    audience: 'Developers, designers, freelancers',
    summary: 'Moody monochrome editorial framing and numbered service cards.'
  },
  {
    id: 'ServiceHub',
    label: 'ServiceHub',
    audience: 'Salons, spas, coaches, professionals',
    summary: 'Warm service menus, trust cues, and instant booking links.'
  },
  {
    id: 'StoreHub',
    label: 'StoreHub',
    audience: 'Digital sellers, entrepreneurs',
    summary: 'Modular storefront bento with featured product pricing and ratings.'
  },
  {
    id: 'ArtistHub',
    label: 'ArtistHub',
    audience: 'Musicians, performers, creatives',
    summary: 'Stage-ready cover art, release spotlights, and booking links.'
  }
];

export type BioTemplateId =
  | 'obsidian-pro'
  | 'creator-studio'
  | 'business-hub'
  | 'cobalt-glass'
  | 'portfolio-hub'
  | 'editorial-light'
  | 'service-hub'
  | 'emerald-wellness'
  | 'botanical-spa'
  | 'clinical-care'
  | 'optometry-studio'
  | 'herbal-apothecary'
  | 'dental-studio'
  | 'body-beauty'
  | 'store-hub'
  | 'merchant-store'
  | 'artist-hub'
  | 'synth-media';

export type OrganicPaletteId =
  | 'default'
  | 'linen'
  | 'mineral'
  | 'tortoise'
  | 'moss'
  | 'ceramic'
  | 'clay';

export type OrganicFontStyle = 'editorial' | 'modern' | 'humanist';
export type OrganicCornerStyle = 'soft' | 'rounded' | 'architectural';

export interface BioOrganicTheme {
  paletteId: OrganicPaletteId;
  fontStyle: OrganicFontStyle;
  cornerStyle: OrganicCornerStyle;
  texture: boolean;
}

export interface OrganicPalettePreset {
  id: Exclude<OrganicPaletteId, 'default'>;
  name: string;
  vibe: string;
  isLight: boolean;
  bg: string;
  surface: string;
  accent: string;
  accentText: string;
  text: string;
  muted: string;
  border: string;
}

export const ORGANIC_THEME_PRESETS: OrganicPalettePreset[] = [
  {
    id: 'linen',
    name: 'Warm Linen',
    vibe: 'Spas & holistic retreats',
    isLight: true,
    bg: '#f7f3ed',
    surface: '#fffdfa',
    accent: '#4a5a44',
    accentText: '#ffffff',
    text: '#262d24',
    muted: '#5d6658',
    border: 'rgba(74,90,68,0.18)'
  },
  {
    id: 'mineral',
    name: 'Mineral Mist',
    vibe: 'Medical clinics & specialists',
    isLight: true,
    bg: '#f3f8f9',
    surface: '#ffffff',
    accent: '#0f6a73',
    accentText: '#ffffff',
    text: '#10242e',
    muted: '#4d6570',
    border: 'rgba(15,106,115,0.18)'
  },
  {
    id: 'tortoise',
    name: 'Optical Alabaster',
    vibe: 'Opticians & eyewear studios',
    isLight: true,
    bg: '#f5f2ec',
    surface: '#fcfbf8',
    accent: '#435455',
    accentText: '#ffffff',
    text: '#261f1a',
    muted: '#655a50',
    border: 'rgba(67,84,85,0.2)'
  },
  {
    id: 'moss',
    name: 'Forest Apothecary',
    vibe: 'Herbal health & naturopathy',
    isLight: false,
    bg: '#121a15',
    surface: '#1b261f',
    accent: '#c9b57e',
    accentText: '#121a15',
    text: '#f3eee4',
    muted: '#aab4a5',
    border: 'rgba(201,181,126,0.24)'
  },
  {
    id: 'ceramic',
    name: 'Coastal Ceramic',
    vibe: 'Dental clinics & oral care',
    isLight: true,
    bg: '#f8faf9',
    surface: '#ffffff',
    accent: '#1d6967',
    accentText: '#ffffff',
    text: '#182325',
    muted: '#526366',
    border: 'rgba(29,105,103,0.16)'
  },
  {
    id: 'clay',
    name: 'Rose Clay',
    vibe: 'Body beauty & skin aesthetics',
    isLight: true,
    bg: '#f6eeea',
    surface: '#fffbf9',
    accent: '#7e464d',
    accentText: '#ffffff',
    text: '#2c1e20',
    muted: '#6b5356',
    border: 'rgba(126,70,77,0.18)'
  }
];

export const ORGANIC_FONT_OPTIONS: {
  id: OrganicFontStyle;
  label: string;
  sample: string;
  family: string;
}[] = [
  {
    id: 'editorial',
    label: 'Editorial Serif',
    sample: 'Cormorant & Fraunces',
    family: "'Fraunces', 'Cormorant Garamond', Georgia, serif"
  },
  {
    id: 'modern',
    label: 'Modern Organic',
    sample: 'Bricolage Grotesque',
    family: "'Bricolage Grotesque', 'Instrument Sans', system-ui, sans-serif"
  },
  {
    id: 'humanist',
    label: 'Calm Humanist',
    sample: 'Instrument Sans',
    family: "'Instrument Sans', system-ui, sans-serif"
  }
];

export const ORGANIC_CORNER_OPTIONS: {
  id: OrganicCornerStyle;
  label: string;
  cardRadius: string;
  itemRadius: string;
}[] = [
  { id: 'soft', label: 'Organic Soft', cardRadius: '36px', itemRadius: '999px' },
  { id: 'rounded', label: 'Gentle Rounded', cardRadius: '26px', itemRadius: '16px' },
  { id: 'architectural', label: 'Crisp Editorial', cardRadius: '14px', itemRadius: '8px' }
];

export const DEFAULT_ORGANIC_THEME: BioOrganicTheme = {
  paletteId: 'default',
  fontStyle: 'editorial',
  cornerStyle: 'soft',
  texture: true
};

export function normalizeBioOrganicTheme(
  raw: Partial<BioOrganicTheme> | undefined
): BioOrganicTheme {
  const validPalettes: OrganicPaletteId[] = [
    'default',
    'linen',
    'mineral',
    'tortoise',
    'moss',
    'ceramic',
    'clay'
  ];
  const validFonts: OrganicFontStyle[] = ['editorial', 'modern', 'humanist'];
  const validCorners: OrganicCornerStyle[] = ['soft', 'rounded', 'architectural'];
  return {
    paletteId:
      raw?.paletteId && validPalettes.includes(raw.paletteId) ? raw.paletteId : 'default',
    fontStyle: raw?.fontStyle && validFonts.includes(raw.fontStyle) ? raw.fontStyle : 'editorial',
    cornerStyle:
      raw?.cornerStyle && validCorners.includes(raw.cornerStyle) ? raw.cornerStyle : 'soft',
    texture: raw?.texture !== false
  };
}

export function getOrganicPalette(
  paletteId: OrganicPaletteId | undefined,
  fallbackId?: Exclude<OrganicPaletteId, 'default'>
): OrganicPalettePreset {
  const target = paletteId && paletteId !== 'default' ? paletteId : fallbackId || 'linen';
  return ORGANIC_THEME_PRESETS.find(p => p.id === target) ?? ORGANIC_THEME_PRESETS[0];
}

export interface BioTemplatePreset {
  roles: string;
  tagline: string;
  whatsappLabel: string;
  links: BioLinkItem[];
  featured: {
    visible: boolean;
    label: string;
    title: string;
    targetSection: string;
  };
  showcase: {
    visible: boolean;
    taglineLead: string;
    taglineAccent: string;
    ctaLabel: string;
  };
}

export interface BioTemplateSpec {
  id: BioTemplateId;
  name: string;
  hub: HubCategory;
  category: string;
  summary: string;
  isLight: boolean;
  featuredRef?: boolean;
  preview: {
    bg: string;
    surface: string;
    accent: string;
    accentSoft: string;
    text: string;
    muted: string;
    border: string;
  };
  preset: BioTemplatePreset;
}

export const BIO_TEMPLATES: BioTemplateSpec[] = [
  // ===================== PORTFOLIOHUB =====================
  {
    id: 'portfolio-hub',
    name: 'PortfolioHub Noir',
    hub: 'PortfolioHub',
    category: 'Developers, designers, freelancers',
    summary: 'Matte obsidian canvas, floating pill nav, moody B&W portrait fading into dark ground, champagne italic serif display, and numbered service cards.',
    isLight: false,
    featuredRef: true,
    preview: {
      bg: '#0e0e0e',
      surface: '#161513',
      accent: '#dac5a7',
      accentSoft: '#8a7c69',
      text: '#f5efe6',
      muted: '#8d877d',
      border: 'rgba(218,197,167,0.16)'
    },
    preset: {
      roles: 'Web Designer · Developer · SEO',
      tagline: 'Premium web design, development, and systems that help your brand stand out.',
      whatsappLabel: "Let's Talk",
      links: [
        {
          id: 'ph-design',
          title: 'Web Design',
          subtitle: 'Bespoke interfaces crafted for clarity and conversion',
          targetType: 'tab',
          targetValue: 'website'
        },
        {
          id: 'ph-dev',
          title: 'Development',
          subtitle: 'Fast React, TypeScript & full-stack web builds',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'ph-seo',
          title: 'Content & SEO',
          subtitle: 'Technical performance, audits & search visibility',
          targetType: 'section',
          targetValue: 'score'
        },
        {
          id: 'ph-github',
          title: 'GitHub & Archive',
          subtitle: 'Selected open source & live builds',
          targetType: 'url',
          targetValue: 'https://github.com/sammeeyr'
        }
      ],
      featured: {
        visible: true,
        label: 'Featured Case Study',
        title: 'Design & Build Showcase',
        targetSection: 'website'
      },
      showcase: {
        visible: true,
        taglineLead: 'Timeless digital craft for',
        taglineAccent: 'modern brands.',
        ctaLabel: 'Start With PortfolioHub'
      }
    }
  },
  {
    id: 'editorial-light',
    name: 'Studio Editorial',
    hub: 'PortfolioHub',
    category: 'Developers, designers, freelancers',
    summary: 'Warm paper-white canvas with crisp ink dividers, square portrait, and numbered editorial links.',
    isLight: true,
    preview: {
      bg: '#f5f3ee',
      surface: '#ffffff',
      accent: '#18181b',
      accentSoft: '#b45309',
      text: '#141416',
      muted: '#5f5f68',
      border: 'rgba(20,20,22,0.12)'
    },
    preset: {
      roles: 'Designer · Writer · Freelancer',
      tagline: 'Quiet, intentional digital products and weekly essays on craft.',
      whatsappLabel: 'Start a conversation',
      links: [
        {
          id: 'ed-offers',
          title: 'View Current Offers',
          subtitle: 'Guides, templates & advisory slots',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'ed-portfolio',
          title: 'Selected Case Studies',
          subtitle: 'Client work & shipped products',
          targetType: 'tab',
          targetValue: 'website'
        },
        {
          id: 'ed-call',
          title: 'Book a Discovery Call',
          subtitle: '30-minute project scoping session',
          targetType: 'modal',
          targetValue: 'Book a Discovery Call'
        }
      ],
      featured: {
        visible: true,
        label: 'Latest Release',
        title: 'Design & Build Playbook',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Editorial clarity for',
        taglineAccent: 'every link.',
        ctaLabel: 'Use Studio Editorial'
      }
    }
  },

  // ===================== BUSINESSHUB =====================
  {
    id: 'business-hub',
    name: 'BusinessHub Gold',
    hub: 'BusinessHub',
    category: 'Businesses, consultants, agencies',
    summary: 'Deep onyx grid with bold white-and-gold serif headline, executive portrait card with nameplate overlay, gold CTA, emerald WhatsApp community pill, and bottom KPI strip.',
    isLight: false,
    featuredRef: true,
    preview: {
      bg: '#080808',
      surface: '#131316',
      accent: '#eab308',
      accentSoft: '#10b981',
      text: '#ffffff',
      muted: '#9ca3af',
      border: 'rgba(234,179,8,0.28)'
    },
    preset: {
      roles: 'Founder · Lead Consultant · Advisor',
      tagline: 'Empowering businesses and leaders with strategy, systems, and high-impact execution.',
      whatsappLabel: 'Book a Consultation',
      links: [
        {
          id: 'bh-community',
          title: 'Join Free Community',
          subtitle: 'Direct insights, Q&A & live updates',
          targetType: 'url',
          targetValue: 'https://wa.me/2348071472213'
        },
        {
          id: 'bh-offers',
          title: 'Advisory & Programs',
          subtitle: 'Fixed-scope offers & retainers',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'bh-work',
          title: 'Case Studies & Website',
          subtitle: 'Client results & agency overview',
          targetType: 'tab',
          targetValue: 'website'
        },
        {
          id: 'bh-audit',
          title: '5-Minute Readiness Check',
          subtitle: 'Spot your highest-leverage gaps',
          targetType: 'section',
          targetValue: 'score'
        }
      ],
      featured: {
        visible: true,
        label: 'Watch The Show',
        title: 'Strategy & Growth Briefing',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Build authority.',
        taglineAccent: 'Close bigger deals.',
        ctaLabel: 'Start With BusinessHub'
      }
    }
  },
  {
    id: 'cobalt-glass',
    name: 'Cobalt Advisory',
    hub: 'BusinessHub',
    category: 'Businesses, consultants, agencies',
    summary: 'Midnight-cobalt translucent cards with crisp cyan-blue authority accents for SaaS and agencies.',
    isLight: false,
    preview: {
      bg: '#071022',
      surface: 'rgba(30,58,138,0.28)',
      accent: '#3b82f6',
      accentSoft: '#22d3ee',
      text: '#f0f7ff',
      muted: '#9bb4d4',
      border: 'rgba(96,165,250,0.24)'
    },
    preset: {
      roles: 'Agency Principal · AI Systems',
      tagline: 'Designing fast web apps, automations, and scalable growth systems.',
      whatsappLabel: 'Schedule Strategy Call',
      links: [
        {
          id: 'cg-offers',
          title: 'Explore Agency Offers',
          subtitle: 'Sprints, audits & retainers',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'cg-demo',
          title: 'Client Portfolio',
          subtitle: 'SaaS & web app case studies',
          targetType: 'tab',
          targetValue: 'website'
        },
        {
          id: 'cg-check',
          title: 'Interactive App Check',
          subtitle: 'Score your readiness in 5 min',
          targetType: 'section',
          targetValue: 'score'
        }
      ],
      featured: {
        visible: true,
        label: 'Featured Package',
        title: 'AI Launch & Security Suite',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Modern presence built to',
        taglineAccent: 'convert.',
        ctaLabel: 'Launch Cobalt Advisory'
      }
    }
  },

  // ===================== STOREHUB =====================
  {
    id: 'store-hub',
    name: 'StoreHub Haven',
    hub: 'StoreHub',
    category: 'Digital sellers, entrepreneurs',
    summary: 'Dark graphite modular storefront with coral-red Explore CTA, bold slate headline, featured product card with price footer, ★ 4.9 satisfaction tile, and VIP promo bar.',
    isLight: false,
    featuredRef: true,
    preview: {
      bg: '#101114',
      surface: '#1d1f26',
      accent: '#ef3e36',
      accentSoft: '#facc15',
      text: '#ffffff',
      muted: '#9ca3af',
      border: 'rgba(255,255,255,0.1)'
    },
    preset: {
      roles: 'Digital Store · Creator Products',
      tagline: 'Instant-access digital kits, tools, and playbooks built for modern buyers.',
      whatsappLabel: 'Explore Products',
      links: [
        {
          id: 'sh-bundle',
          title: 'Complete Bundle Deal',
          subtitle: 'Save 20% on all digital kits',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'sh-free',
          title: 'Free 5-Min Self Check',
          subtitle: 'Preview the quality before buying',
          targetType: 'section',
          targetValue: 'score'
        },
        {
          id: 'sh-order',
          title: 'Order Support & Inquiries',
          subtitle: 'Chat directly for bulk or team orders',
          targetType: 'modal',
          targetValue: 'Product Inquiry'
        },
        {
          id: 'sh-site',
          title: 'Full Catalog & Reviews',
          subtitle: 'Browse everything in one place',
          targetType: 'tab',
          targetValue: 'website'
        }
      ],
      featured: {
        visible: true,
        label: '20% Off',
        title: 'AI App Security Masterkit',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Turn every click into a',
        taglineAccent: 'checkout.',
        ctaLabel: 'Start With StoreHub'
      }
    }
  },
  {
    id: 'merchant-store',
    name: 'Offer Storefront',
    hub: 'StoreHub',
    category: 'Digital sellers, entrepreneurs',
    summary: 'Crisp white seller card with high-contrast dark product spotlight and bold red order CTA.',
    isLight: true,
    preview: {
      bg: '#fafafa',
      surface: '#ffffff',
      accent: '#dc2626',
      accentSoft: '#f59e0b',
      text: '#111114',
      muted: '#5c5c66',
      border: 'rgba(17,17,20,0.1)'
    },
    preset: {
      roles: 'Storefront · Digital Offers',
      tagline: 'Instant-access playbooks, templates, and 1-on-1 coaching sessions.',
      whatsappLabel: 'Order via WhatsApp',
      links: [
        {
          id: 'ms-all',
          title: 'Shop All Offers',
          subtitle: 'Instant digital delivery & bundles',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'ms-free',
          title: 'Claim Free Checklist',
          subtitle: 'Try the 5-minute self-audit first',
          targetType: 'section',
          targetValue: 'score'
        },
        {
          id: 'ms-custom',
          title: 'Request Custom Work',
          subtitle: 'Services, setup & quotes',
          targetType: 'tab',
          targetValue: 'website'
        }
      ],
      featured: {
        visible: true,
        label: 'Best Value Bundle',
        title: 'Save on the Complete Pack',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Turn every profile visit into',
        taglineAccent: 'an offer.',
        ctaLabel: 'Use Offer Storefront'
      }
    }
  },

  // ===================== CREATORHUB =====================
  {
    id: 'obsidian-pro',
    name: 'LynK Obsidian',
    hub: 'CreatorHub',
    category: 'Influencers, content creators, YouTubers',
    summary: 'Signature dark frame, crimson-to-gold morphing avatar halo, pill action stack, and featured card.',
    isLight: false,
    preview: {
      bg: '#070709',
      surface: '#111117',
      accent: '#ff1717',
      accentSoft: '#ffcc00',
      text: '#ffffff',
      muted: '#9a9aa6',
      border: 'rgba(255,255,255,0.1)'
    },
    preset: {
      roles: 'Creator · Builder · Founder',
      tagline: 'Building a better digital future with AI and secure systems.',
      whatsappLabel: 'Chat on WhatsApp',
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
        }
      ],
      featured: {
        visible: true,
        label: 'Featured Offer',
        title: 'AI App Security Masterkit',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Your entire digital world.',
        taglineAccent: 'One link.',
        ctaLabel: 'Start With CreatorHub'
      }
    }
  },
  {
    id: 'creator-studio',
    name: 'CreatorHub Spotlight',
    hub: 'CreatorHub',
    category: 'Influencers, content creators, YouTubers',
    summary: 'Wide banner header, bold creator identity, 2-column bento quick links, and featured video/drop card.',
    isLight: false,
    preview: {
      bg: '#0c0d11',
      surface: '#161820',
      accent: '#ff2e2e',
      accentSoft: '#fbbf24',
      text: '#f8fafc',
      muted: '#94a3b8',
      border: 'rgba(255,255,255,0.12)'
    },
    preset: {
      roles: 'YouTuber · Creator · Educator',
      tagline: 'Weekly breakdowns, starter kits, and tools I actually build with.',
      whatsappLabel: 'Join Creator Circle',
      links: [
        {
          id: 'cs-yt',
          title: 'Latest Video',
          subtitle: 'Watch new drop',
          targetType: 'tab',
          targetValue: 'website'
        },
        {
          id: 'cs-kits',
          title: 'Starter Kits',
          subtitle: 'Shop offers',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'cs-collab',
          title: 'Brand Collabs',
          subtitle: 'Sponsor inquiries',
          targetType: 'modal',
          targetValue: 'Brand Partnership Inquiry'
        },
        {
          id: 'cs-free',
          title: 'Free Check',
          subtitle: '5-min audit tool',
          targetType: 'section',
          targetValue: 'score'
        }
      ],
      featured: {
        visible: true,
        label: 'Latest Upload',
        title: 'Build & Ship Securely',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'One hub for every drop,',
        taglineAccent: 'every platform.',
        ctaLabel: 'Use CreatorHub Spotlight'
      }
    }
  },

  // ===================== SERVICEHUB =====================
  {
    id: 'service-hub',
    name: 'ServiceHub Atelier',
    hub: 'ServiceHub',
    category: 'Salons, spas, coaches, professionals',
    summary: 'Warm dark espresso-obsidian salon & coaching layout with champagne-gold serif typography, numbered service menu, and instant booking button.',
    isLight: false,
    featuredRef: true,
    preview: {
      bg: '#110f0d',
      surface: '#1b1815',
      accent: '#d4b483',
      accentSoft: '#a78bfa',
      text: '#f8f4ee',
      muted: '#a89f93',
      border: 'rgba(212,180,131,0.22)'
    },
    preset: {
      roles: 'Studio · Coaching · Appointments',
      tagline: 'Tailored sessions, transparent pricing, and effortless online booking.',
      whatsappLabel: 'Book an Appointment',
      links: [
        {
          id: 'sv-1',
          title: 'Signature Session',
          subtitle: '60 min · Full consultation & custom plan',
          targetType: 'modal',
          targetValue: 'Book Signature Session'
        },
        {
          id: 'sv-2',
          title: 'VIP Package',
          subtitle: 'Priority scheduling & ongoing support',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'sv-3',
          title: 'Client Results & Gallery',
          subtitle: 'Reviews, transformations & FAQs',
          targetType: 'tab',
          targetValue: 'website'
        }
      ],
      featured: {
        visible: true,
        label: 'Now Accepting',
        title: 'Limited Monthly Slots',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Fill your calendar with',
        taglineAccent: 'effortless booking.',
        ctaLabel: 'Start With ServiceHub'
      }
    }
  },
  {
    id: 'emerald-wellness',
    name: 'Sage & Wellness',
    hub: 'ServiceHub',
    category: 'Salons, spas, coaches, professionals',
    summary: 'Calm botanical sage-cream template tailored for clinics, spas, therapists, and wellness coaches.',
    isLight: true,
    preview: {
      bg: '#f0f5f1',
      surface: '#ffffff',
      accent: '#166534',
      accentSoft: '#4d7c0f',
      text: '#14261c',
      muted: '#4b6355',
      border: 'rgba(22,101,52,0.16)'
    },
    preset: {
      roles: 'Wellness · Coach · Practitioner',
      tagline: 'Calm 1-on-1 guidance, restorative services, and easy scheduling.',
      whatsappLabel: 'Book via WhatsApp',
      links: [
        {
          id: 'ew-offers',
          title: 'Services & Packages',
          subtitle: 'Browse treatments & sessions',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'ew-consult',
          title: 'Schedule Consultation',
          subtitle: 'Private intro conversation',
          targetType: 'modal',
          targetValue: 'Schedule Consultation'
        },
        {
          id: 'ew-site',
          title: 'About & Testimonials',
          subtitle: 'See client stories & details',
          targetType: 'tab',
          targetValue: 'website'
        }
      ],
      featured: {
        visible: true,
        label: 'Most Booked',
        title: 'Private Clarity Session',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Calm trust built into',
        taglineAccent: 'every booking.',
        ctaLabel: 'Use Sage & Wellness'
      }
    }
  },

  // ===================== HEALTHHUB (ORGANIC EXPERT TEMPLATES) =====================
  {
    id: 'botanical-spa',
    name: 'Linen & Cedar Spa',
    hub: 'HealthHub',
    category: 'Spas, massage & body therapy',
    summary: 'Warm travertine linen canvas, sunlit arched portrait frame, delicate botanical linework, and serif treatment menu.',
    isLight: true,
    featuredRef: true,
    preview: {
      bg: '#f7f3ed',
      surface: '#fffdfa',
      accent: '#4a5a44',
      accentSoft: '#8b9980',
      text: '#262d24',
      muted: '#5d6658',
      border: 'rgba(74,90,68,0.18)'
    },
    preset: {
      roles: 'Day Spa · Massage · Hydrotherapy',
      tagline: 'Restorative rituals, warm botanical oils, and unhurried quiet time tailored to you.',
      whatsappLabel: 'Reserve a Treatment',
      links: [
        {
          id: 'bs-menu',
          title: 'Treatment Menu & Prices',
          subtitle: 'Massages, facials, scrubs & half-day escapes',
          targetType: 'tab',
          targetValue: 'website'
        },
        {
          id: 'bs-pkg',
          title: 'The Wellness Experience',
          subtitle: '3-hour full-body reset · massage & hydro bath',
          targetType: 'modal',
          targetValue: 'Book The Wellness Experience'
        },
        {
          id: 'bs-gift',
          title: 'Spa Gift Vouchers',
          subtitle: 'Send calm to someone you love',
          targetType: 'section',
          targetValue: 'offers'
        }
      ],
      featured: {
        visible: true,
        label: 'Signature Ritual',
        title: 'Warm Basalt Hot Stone & Tea Suite',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Serene sanctuary,',
        taglineAccent: 'effortless booking.',
        ctaLabel: 'Use Linen & Cedar Spa'
      }
    }
  },
  {
    id: 'clinical-care',
    name: 'Calm Clinic',
    hub: 'HealthHub',
    category: 'Medical specialists & outpatient clinics',
    summary: 'Airy mineral-white surface with eucalyptus-teal accents, soft-square doctor portrait, and structured consultation links.',
    isLight: true,
    featuredRef: true,
    preview: {
      bg: '#f3f8f9',
      surface: '#ffffff',
      accent: '#0f6a73',
      accentSoft: '#5ea1a7',
      text: '#10242e',
      muted: '#4d6570',
      border: 'rgba(15,106,115,0.18)'
    },
    preset: {
      roles: 'Medical Specialist · Diagnostics · Consultations',
      tagline: 'Evidence-based care in a calm, unhurried setting. Same-week consultations available.',
      whatsappLabel: 'Book a Consultation',
      links: [
        {
          id: 'cc-new',
          title: 'New Patient Consultation',
          subtitle: '45 min · Comprehensive health assessment',
          targetType: 'modal',
          targetValue: 'New Patient Consultation'
        },
        {
          id: 'cc-checkup',
          title: 'Annual Health Screening',
          subtitle: 'Preventive labs, vitals & physician review',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'cc-prep',
          title: 'Patient Guide & Hours',
          subtitle: 'Insurance info, location & visit prep',
          targetType: 'tab',
          targetValue: 'website'
        }
      ],
      featured: {
        visible: true,
        label: 'Direct Care',
        title: 'Book In-Clinic or Telehealth Visit',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Clinical clarity with',
        taglineAccent: 'human warmth.',
        ctaLabel: 'Use Calm Clinic'
      }
    }
  },
  {
    id: 'optometry-studio',
    name: 'ClearSight Optical',
    hub: 'HealthHub',
    category: 'Opticians, optometrists & eyewear studios',
    summary: 'Warm alabaster stone palette, tortoiseshell espresso ink, concentric lens-ring portrait frame, and precision eye-care menu.',
    isLight: true,
    preview: {
      bg: '#f5f2ec',
      surface: '#fcfbf8',
      accent: '#435455',
      accentSoft: '#9c7f5a',
      text: '#261f1a',
      muted: '#655a50',
      border: 'rgba(67,84,85,0.2)'
    },
    preset: {
      roles: 'Optometrist · Eye Exams · Bespoke Frames',
      tagline: 'Thorough digital eye examinations paired with thoughtfully crafted independent eyewear.',
      whatsappLabel: 'Schedule an Eye Exam',
      links: [
        {
          id: 'op-exam',
          title: 'Comprehensive Eye Test',
          subtitle: '40 min · Prescription & retinal screening',
          targetType: 'modal',
          targetValue: 'Comprehensive Eye Exam'
        },
        {
          id: 'op-contact',
          title: 'Contact Lens Fitting',
          subtitle: 'Comfort mapping & trial pair guidance',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'op-frames',
          title: 'Browse Frame Collection',
          subtitle: 'Titanium, acetate & prescription sunwear',
          targetType: 'tab',
          targetValue: 'website'
        }
      ],
      featured: {
        visible: true,
        label: 'Eyewear Styling',
        title: 'Private 1-on-1 Frame Fitting Session',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Clear vision,',
        taglineAccent: 'refined craft.',
        ctaLabel: 'Use ClearSight Optical'
      }
    }
  },
  {
    id: 'herbal-apothecary',
    name: 'Wild Root Apothecary',
    hub: 'HealthHub',
    category: 'Herbal health, naturopathy & botanicals',
    summary: 'Earthy deep forest-moss dark canvas with warm chamomile-sage accents, arched herbarium frame, and Roman-numeral remedy menu.',
    isLight: false,
    featuredRef: true,
    preview: {
      bg: '#121a15',
      surface: '#1b261f',
      accent: '#c9b57e',
      accentSoft: '#6f8f72',
      text: '#f3eee4',
      muted: '#aab4a5',
      border: 'rgba(201,181,126,0.24)'
    },
    preset: {
      roles: 'Herbalist · Holistic Nutrition · Botanicals',
      tagline: 'Small-batch herbal formulations and whole-body consultations grounded in tradition.',
      whatsappLabel: 'Book Herbal Consult',
      links: [
        {
          id: 'ha-consult',
          title: 'Naturopathic Consultation',
          subtitle: '60 min · Root-cause intake & custom protocol',
          targetType: 'modal',
          targetValue: 'Herbal Consultation'
        },
        {
          id: 'ha-tinctures',
          title: 'Shop Apothecary Remedies',
          subtitle: 'Tinctures, loose teas, salves & tonics',
          targetType: 'tab',
          targetValue: 'website'
        },
        {
          id: 'ha-steam',
          title: 'Botanical Steam & Poultice',
          subtitle: 'Seasonal restorative herbal sessions',
          targetType: 'section',
          targetValue: 'offers'
        }
      ],
      featured: {
        visible: true,
        label: 'Seasonal Formula',
        title: 'Custom Sleep & Nervous System Blend',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Rooted in nature,',
        taglineAccent: 'guided with care.',
        ctaLabel: 'Use Wild Root Apothecary'
      }
    }
  },
  {
    id: 'dental-studio',
    name: 'Atelier Dental',
    hub: 'HealthHub',
    category: 'Dentists, orthodontists & dental clinics',
    summary: 'Ceramic ivory calm canvas with coastal eucalyptus accents, reassuring gentle-care hierarchy, and fast hygiene/emergency booking.',
    isLight: true,
    preview: {
      bg: '#f8faf9',
      surface: '#ffffff',
      accent: '#1d6967',
      accentSoft: '#7aa9a5',
      text: '#182325',
      muted: '#526366',
      border: 'rgba(29,105,103,0.16)'
    },
    preset: {
      roles: 'Dental Clinic · Preventive & Cosmetic Care',
      tagline: 'Gentle, modern dentistry designed to feel peaceful from check-in to smile reveal.',
      whatsappLabel: 'Book Dental Visit',
      links: [
        {
          id: 'dn-clean',
          title: 'Checkup & Gentle Cleaning',
          subtitle: '45 min · Exam, polish & digital scan',
          targetType: 'modal',
          targetValue: 'Checkup & Cleaning'
        },
        {
          id: 'dn-white',
          title: 'Whitening & Smile Design',
          subtitle: 'In-clinic brightening, bonding & veneers',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'dn-urgent',
          title: 'Same-Day Urgent Relief',
          subtitle: 'Priority slot for pain or chipped tooth',
          targetType: 'tab',
          targetValue: 'website'
        }
      ],
      featured: {
        visible: true,
        label: 'First Visit Special',
        title: 'Comprehensive Exam, X-Ray & Hygiene',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Gentle dentistry,',
        taglineAccent: 'confident smiles.',
        ctaLabel: 'Use Atelier Dental'
      }
    }
  },
  {
    id: 'body-beauty',
    name: 'Velvet Clay Studio',
    hub: 'HealthHub',
    category: 'Body beauty, skincare & aesthetics',
    summary: 'Warm rose-limestone organic neutral with plum-umber ink, sculptural oval portrait frame, and refined beauty ritual menu.',
    isLight: true,
    preview: {
      bg: '#f6eeea',
      surface: '#fffbf9',
      accent: '#7e464d',
      accentSoft: '#b88b90',
      text: '#2c1e20',
      muted: '#6b5356',
      border: 'rgba(126,70,77,0.18)'
    },
    preset: {
      roles: 'Body Beauty · Skincare · Aesthetics',
      tagline: 'Sculpting facials, lymphatic body rituals, and quiet beauty treatments crafted around your glow.',
      whatsappLabel: 'Book Beauty Session',
      links: [
        {
          id: 'bb-facial',
          title: 'Sculpt & Glow Facial',
          subtitle: '60 min · Buccal lift & botanical infusion',
          targetType: 'modal',
          targetValue: 'Sculpt & Glow Facial'
        },
        {
          id: 'bb-lymph',
          title: 'Lymphatic Body Drainage',
          subtitle: '75 min · De-bloating & deep contour care',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'bb-care',
          title: 'Aftercare & Beauty Shop',
          subtitle: 'Serums, dry brushes & studio balms',
          targetType: 'tab',
          targetValue: 'website'
        }
      ],
      featured: {
        visible: true,
        label: 'Most Requested',
        title: 'Bridal & Event Prep Ritual Package',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Tactile beauty,',
        taglineAccent: 'quiet confidence.',
        ctaLabel: 'Use Velvet Clay Studio'
      }
    }
  },

  // ===================== ARTISTHUB =====================
  {
    id: 'artist-hub',
    name: 'ArtistHub Stage',
    hub: 'ArtistHub',
    category: 'Musicians, performers, creatives',
    summary: 'Stark midnight-noir poster with full-bleed cover hero, crimson & ivory accents, featured release block, and numbered tour/booking list.',
    isLight: false,
    featuredRef: true,
    preview: {
      bg: '#09090b',
      surface: '#141418',
      accent: '#ef3e36',
      accentSoft: '#e4d5be',
      text: '#ffffff',
      muted: '#9ca3af',
      border: 'rgba(255,255,255,0.12)'
    },
    preset: {
      roles: 'Artist · Producer · Creative',
      tagline: 'New releases, live dates, merch drops, and direct booking inquiries.',
      whatsappLabel: 'Book a Performance',
      links: [
        {
          id: 'ah-listen',
          title: 'Stream Latest Release',
          subtitle: 'Available across all major platforms',
          targetType: 'url',
          targetValue: 'https://selar.com'
        },
        {
          id: 'ah-merch',
          title: 'Merch & Exclusive Drops',
          subtitle: 'Limited editions & digital packs',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'ah-press',
          title: 'Press Kit & Portfolio',
          subtitle: 'Visuals, bio & recent shows',
          targetType: 'tab',
          targetValue: 'website'
        }
      ],
      featured: {
        visible: true,
        label: 'Out Now',
        title: 'Latest Single & Visual',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Stage-ready presence for',
        taglineAccent: 'every release.',
        ctaLabel: 'Start With ArtistHub'
      }
    }
  },
  {
    id: 'synth-media',
    name: 'Studio Audio',
    hub: 'ArtistHub',
    category: 'Musicians, performers, creatives',
    summary: 'Deep plum-charcoal entertainment card with bold violet highlights and prominent release spotlight.',
    isLight: false,
    preview: {
      bg: '#120d1d',
      surface: '#1d152e',
      accent: '#a855f7',
      accentSoft: '#ec4899',
      text: '#faf5ff',
      muted: '#c4b5fd',
      border: 'rgba(192,132,252,0.22)'
    },
    preset: {
      roles: 'Host · Producer · Musician',
      tagline: 'New episodes every week, bonus sessions, and exclusive drops.',
      whatsappLabel: 'Join the community',
      links: [
        {
          id: 'sm-offers',
          title: 'Shop Drops & Kits',
          subtitle: 'Exclusive fan bundles',
          targetType: 'section',
          targetValue: 'offers'
        },
        {
          id: 'sm-latest',
          title: 'Latest Work & Shows',
          subtitle: 'Episodes, videos & live events',
          targetType: 'tab',
          targetValue: 'website'
        },
        {
          id: 'sm-book',
          title: 'Book Guest / Speaking',
          subtitle: 'Shows, panels & live appearances',
          targetType: 'modal',
          targetValue: 'Book a Guest Spot'
        }
      ],
      featured: {
        visible: true,
        label: 'Now Featured',
        title: 'Latest Episode & Release',
        targetSection: 'offers'
      },
      showcase: {
        visible: true,
        taglineLead: 'Stage-ready links for',
        taglineAccent: 'your audience.',
        ctaLabel: 'Use Studio Audio'
      }
    }
  }
];

export const DEFAULT_BIO_TEMPLATE_ID: BioTemplateId = 'obsidian-pro';

export function getBioTemplate(id: string | undefined): BioTemplateSpec {
  return BIO_TEMPLATES.find(t => t.id === id) ?? BIO_TEMPLATES[0];
}

export type OfferType =
  | 'digital-product'
  | 'course'
  | 'service'
  | 'bundle'
  | 'lead-magnet'
  | 'event'
  | 'custom';

export const OFFER_TYPE_OPTIONS: {
  id: OfferType;
  label: string;
  description: string;
  defaultKicker: string;
}[] = [
  {
    id: 'digital-product',
    label: 'Digital Product',
    description: 'Guides, kits, templates, ebooks, or instant downloads.',
    defaultKicker: 'Digital Product Offer'
  },
  {
    id: 'course',
    label: 'Course / Workshop',
    description: 'Self-paced courses, cohorts, or live training sessions.',
    defaultKicker: 'Course & Workshop'
  },
  {
    id: 'service',
    label: 'Service / Consulting',
    description: '1-on-1 calls, done-for-you packages, or retainers.',
    defaultKicker: 'Services & Consulting'
  },
  {
    id: 'bundle',
    label: 'Bundle / Membership',
    description: 'Value packs, subscriptions, or VIP community access.',
    defaultKicker: 'Bundle & Membership'
  },
  {
    id: 'lead-magnet',
    label: 'Freebie / Lead Magnet',
    description: 'Free checklists, audits, swipe files, or sample packs.',
    defaultKicker: 'Free Resource'
  },
  {
    id: 'event',
    label: 'Event / Tickets',
    description: 'Webinars, live launches, workshops, or meetups.',
    defaultKicker: 'Upcoming Event'
  },
  {
    id: 'custom',
    label: 'Custom Offer',
    description: 'Set your own offer label and messaging.',
    defaultKicker: 'Featured Offer'
  }
];

export function getOfferTypeLabel(type: string | undefined): string {
  return OFFER_TYPE_OPTIONS.find(o => o.id === type)?.label ?? 'Digital Product';
}
