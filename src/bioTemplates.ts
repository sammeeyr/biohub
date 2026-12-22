/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { BioLinkItem } from './siteConfig';

export type HubCategory =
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
  | 'store-hub'
  | 'merchant-store'
  | 'artist-hub'
  | 'synth-media';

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
    name: 'BioHub Obsidian',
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
