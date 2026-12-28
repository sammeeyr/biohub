/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DEFAULT_BIO_BANNER, BioLinkItem, SiteConfig } from './siteConfig';
import {
  BIO_TEMPLATES,
  BioTemplateId,
  DEFAULT_ORGANIC_THEME,
  HubCategory,
  OrganicPaletteId,
  normalizeBioOrganicTheme
} from './bioTemplates';
import { normalizeHandle } from './handleUtils';

export type OnboardingGoalId =
  | 'health-beauty'
  | 'creator'
  | 'business'
  | 'portfolio'
  | 'services'
  | 'store'
  | 'artist';

export interface PendingRegistrationDraft {
  fullName: string;
  email: string;
  handle: string;
  goal?: OnboardingGoalId;
  templateId?: BioTemplateId;
  roles?: string;
  tagline?: string;
  whatsappUrl?: string;
  updatedAt: number;
}

export interface UserOnboardingState {
  fullName?: string;
  handle?: string;
  goal?: OnboardingGoalId;
  templateId?: BioTemplateId;
  roles?: string;
  tagline?: string;
  whatsappUrl?: string;
  storeEnabled?: boolean;
  bookingEnabled?: boolean;
  wizardStep?: number;
  wizardDismissed?: boolean;
  updatedAt: number;
}

export interface GoalOption {
  id: OnboardingGoalId;
  hub: HubCategory;
  label: string;
  shortDesc: string;
  defaultTemplateId: BioTemplateId;
  defaultOrganicPalette?: OrganicPaletteId;
  defaultRoles: string;
  defaultTagline: string;
  defaultWhatsappLabel: string;
  suggestStore: boolean;
  suggestBooking: boolean;
  starterLinks: Omit<BioLinkItem, 'id'>[];
}

const PENDING_DRAFT_KEY = 'lynk_pending_registration_v1';
const USER_ONBOARDING_PREFIX = 'lynk_user_onboarding_v1_';

export const GOAL_OPTIONS: GoalOption[] = [
  {
    id: 'health-beauty',
    hub: 'HealthHub',
    label: 'Health & Beauty',
    shortDesc: 'Spas, clinics, opticians, herbal health, dental & body beauty',
    defaultTemplateId: 'botanical-spa',
    defaultOrganicPalette: 'linen',
    defaultRoles: 'Wellness Studio · Specialist Care',
    defaultTagline: 'Thoughtful treatments and calm, personalized care. Book your visit or reach out below.',
    defaultWhatsappLabel: 'Book via WhatsApp',
    suggestStore: false,
    suggestBooking: true,
    starterLinks: [
      {
        title: 'View Services & Prices',
        subtitle: 'Browse treatments and session durations',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'Book an Appointment',
        subtitle: 'Pick your preferred date and time',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'Directions & Opening Hours',
        subtitle: 'Find our clinic or studio location',
        targetType: 'url',
        targetValue: ''
      }
    ]
  },
  {
    id: 'creator',
    hub: 'CreatorHub',
    label: 'Creator & Influencer',
    shortDesc: 'Content creators, educators, YouTubers & community builders',
    defaultTemplateId: 'creator-studio',
    defaultRoles: 'Content Creator · Educator',
    defaultTagline: 'Everything I share, build, and recommend—all in one clean link.',
    defaultWhatsappLabel: 'Chat on WhatsApp',
    suggestStore: false,
    suggestBooking: false,
    starterLinks: [
      {
        title: 'Latest Video or Post',
        subtitle: 'Watch my newest release',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'Join My Community',
        subtitle: 'Updates, tips, and behind-the-scenes',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'Brand Collaborations',
        subtitle: 'Partnerships and sponsorship inquiries',
        targetType: 'url',
        targetValue: ''
      }
    ]
  },
  {
    id: 'business',
    hub: 'BusinessHub',
    label: 'Business & Consulting',
    shortDesc: 'Founders, agencies, advisors & B2B teams',
    defaultTemplateId: 'business-hub',
    defaultRoles: 'Founder · Consultant',
    defaultTagline: 'Helping clients solve real problems with clear strategy and reliable execution.',
    defaultWhatsappLabel: 'Message our team',
    suggestStore: false,
    suggestBooking: true,
    starterLinks: [
      {
        title: 'Visit Our Website',
        subtitle: 'Learn how we work and who we serve',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'Schedule a Consultation',
        subtitle: 'Book a quick discovery call',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'Case Studies & Proof',
        subtitle: 'Recent client results and reviews',
        targetType: 'url',
        targetValue: ''
      }
    ]
  },
  {
    id: 'portfolio',
    hub: 'PortfolioHub',
    label: 'Portfolio & Freelance',
    shortDesc: 'Designers, developers, photographers & independent talent',
    defaultTemplateId: 'portfolio-hub',
    defaultRoles: 'Designer · Developer',
    defaultTagline: 'Selected projects, capabilities, and direct ways to work together.',
    defaultWhatsappLabel: 'Discuss a project',
    suggestStore: false,
    suggestBooking: true,
    starterLinks: [
      {
        title: 'View Portfolio',
        subtitle: 'Selected work and case studies',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'Services & Rates',
        subtitle: 'How we can collaborate',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'Start a Project',
        subtitle: 'Share your timeline and goals',
        targetType: 'url',
        targetValue: ''
      }
    ]
  },
  {
    id: 'services',
    hub: 'ServiceHub',
    label: 'Local Services',
    shortDesc: 'Salons, coaches, tutors, planners & appointment pros',
    defaultTemplateId: 'service-hub',
    defaultRoles: 'Service Pro · Appointments',
    defaultTagline: 'Quality service with simple online scheduling. Browse options and get in touch below.',
    defaultWhatsappLabel: 'Chat on WhatsApp',
    suggestStore: false,
    suggestBooking: true,
    starterLinks: [
      {
        title: 'Service Menu',
        subtitle: 'Packages, pricing, and details',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'Reserve a Slot',
        subtitle: 'Book your next session online',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'Client Reviews',
        subtitle: 'See what customers say',
        targetType: 'url',
        targetValue: ''
      }
    ]
  },
  {
    id: 'store',
    hub: 'StoreHub',
    label: 'Store & Digital Seller',
    shortDesc: 'Physical shops, digital products, courses & merch',
    defaultTemplateId: 'store-hub',
    defaultRoles: 'Shop · Digital Products',
    defaultTagline: 'Curated products and instant digital downloads—browse our storefront below.',
    defaultWhatsappLabel: 'Order on WhatsApp',
    suggestStore: true,
    suggestBooking: false,
    starterLinks: [
      {
        title: 'Shop Bestsellers',
        subtitle: 'Customer favorites in stock now',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'New Arrivals',
        subtitle: 'See our latest collection',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'Shipping & Support',
        subtitle: 'Delivery times and order help',
        targetType: 'url',
        targetValue: ''
      }
    ]
  },
  {
    id: 'artist',
    hub: 'ArtistHub',
    label: 'Artist & Music',
    shortDesc: 'Musicians, DJs, performers & visual artists',
    defaultTemplateId: 'artist-hub',
    defaultRoles: 'Artist · Performer',
    defaultTagline: 'Latest releases, live dates, and direct booking inquiries in one place.',
    defaultWhatsappLabel: 'Booking inquiries',
    suggestStore: false,
    suggestBooking: true,
    starterLinks: [
      {
        title: 'Stream Latest Release',
        subtitle: 'Listen on your favorite platform',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'Upcoming Shows & Dates',
        subtitle: 'Tickets and event schedule',
        targetType: 'url',
        targetValue: ''
      },
      {
        title: 'Press Kit & Bookings',
        subtitle: 'Event and media requests',
        targetType: 'url',
        targetValue: ''
      }
    ]
  }
];

const DEFAULT_STARTER_ROLES = new Set<string>([
  'Creator · Founder',
  ...GOAL_OPTIONS.map(g => g.defaultRoles)
]);

const DEFAULT_STARTER_TAGLINES = new Set<string>([
  'Welcome to my LynK page. Explore my links and connect below.',
  ...GOAL_OPTIONS.map(g => g.defaultTagline)
]);

export function getGoalOption(goalId?: OnboardingGoalId | null): GoalOption | undefined {
  if (!goalId) return undefined;
  return GOAL_OPTIONS.find(g => g.id === goalId);
}

export function getGoalForHub(hub: HubCategory): GoalOption {
  return GOAL_OPTIONS.find(g => g.hub === hub) || GOAL_OPTIONS[1];
}

export function savePendingRegistration(patch: Partial<PendingRegistrationDraft>): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadPendingRegistration();
    const merged: PendingRegistrationDraft = {
      fullName: (patch.fullName ?? existing?.fullName ?? '').trim().slice(0, 80),
      email: (patch.email ?? existing?.email ?? '').trim().slice(0, 160),
      handle:
        patch.handle !== undefined
          ? normalizeHandle(patch.handle)
          : normalizeHandle(existing?.handle ?? ''),
      goal: patch.goal ?? existing?.goal,
      templateId: patch.templateId ?? existing?.templateId,
      roles: patch.roles ?? existing?.roles,
      tagline: patch.tagline ?? existing?.tagline,
      whatsappUrl: patch.whatsappUrl ?? existing?.whatsappUrl,
      updatedAt: Date.now()
    };
    window.localStorage.setItem(PENDING_DRAFT_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function loadPendingRegistration(): PendingRegistrationDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PENDING_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingRegistrationDraft>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      fullName: typeof parsed.fullName === 'string' ? parsed.fullName : '',
      email: typeof parsed.email === 'string' ? parsed.email : '',
      handle: typeof parsed.handle === 'string' ? normalizeHandle(parsed.handle) : '',
      goal:
        typeof parsed.goal === 'string' && GOAL_OPTIONS.some(g => g.id === parsed.goal)
          ? (parsed.goal as OnboardingGoalId)
          : undefined,
      templateId:
        typeof parsed.templateId === 'string' && BIO_TEMPLATES.some(t => t.id === parsed.templateId)
          ? (parsed.templateId as BioTemplateId)
          : undefined,
      roles: typeof parsed.roles === 'string' ? parsed.roles : undefined,
      tagline: typeof parsed.tagline === 'string' ? parsed.tagline : undefined,
      whatsappUrl: typeof parsed.whatsappUrl === 'string' ? parsed.whatsappUrl : undefined,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now()
    };
  } catch {
    return null;
  }
}

export function clearPendingRegistration(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PENDING_DRAFT_KEY);
  } catch {
    // Ignore
  }
}

export function loadUserOnboardingState(uid: string): UserOnboardingState | null {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const raw = window.localStorage.getItem(`${USER_ONBOARDING_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserOnboardingState>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      ...parsed,
      handle: typeof parsed.handle === 'string' ? normalizeHandle(parsed.handle) : undefined,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now()
    };
  } catch {
    return null;
  }
}

export function saveUserOnboardingState(uid: string, patch: Partial<UserOnboardingState>): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    const existing = loadUserOnboardingState(uid);
    const merged: UserOnboardingState = {
      ...(existing || {}),
      ...patch,
      updatedAt: Date.now()
    };
    if (patch.handle !== undefined) {
      merged.handle = normalizeHandle(patch.handle);
    }
    window.localStorage.setItem(`${USER_ONBOARDING_PREFIX}${uid}`, JSON.stringify(merged));
  } catch {
    // Ignore
  }
}

export function clearUserOnboardingState(uid: string): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.removeItem(`${USER_ONBOARDING_PREFIX}${uid}`);
  } catch {
    // Ignore
  }
}

export function buildCleanStarterLinks(goalId?: OnboardingGoalId | null): BioLinkItem[] {
  const goal = getGoalOption(goalId) || GOAL_OPTIONS[1];
  return goal.starterLinks.map((item, idx) => ({
    id: `starter-${goal.id}-${idx + 1}`,
    title: item.title,
    subtitle: item.subtitle,
    targetType: 'url',
    targetValue: ''
  }));
}

export function isStarterPlaceholderRoles(value: string): boolean {
  const trimmed = value.trim();
  return !trimmed || DEFAULT_STARTER_ROLES.has(trimmed);
}

export function isStarterPlaceholderTagline(value: string): boolean {
  const trimmed = value.trim();
  return !trimmed || DEFAULT_STARTER_TAGLINES.has(trimmed);
}

export function hasCustomUserUrls(links: BioLinkItem[]): boolean {
  return links.some(link => Boolean(link.targetValue && link.targetValue.trim().length > 0));
}

/**
 * Applies a template cleanly without leaking any platform/owner live data.
 * Preserves the user's registration fields (displayName, avatarUrl, whatsappUrl, socials)
 * and keeps any custom copy or URLs the user already entered.
 */
export function applyCleanTemplateToBio(
  prevBio: SiteConfig['bio'],
  templateId: BioTemplateId,
  options?: {
    goalId?: OnboardingGoalId;
    replaceStarterCopy?: boolean;
    replaceStarterLinks?: boolean;
    organicPaletteId?: OrganicPaletteId;
    forceCleanBanner?: boolean;
  }
): SiteConfig['bio'] {
  const tpl = BIO_TEMPLATES.find(t => t.id === templateId);
  const goal = options?.goalId
    ? getGoalOption(options.goalId)
    : tpl
    ? getGoalForHub(tpl.hub)
    : undefined;

  const canUpdateRoles =
    options?.replaceStarterCopy && goal && isStarterPlaceholderRoles(prevBio.roles || '');
  const canUpdateTagline =
    options?.replaceStarterCopy && goal && isStarterPlaceholderTagline(prevBio.tagline || '');
  const canUpdateLinks =
    options?.replaceStarterLinks && goal && !hasCustomUserUrls(prevBio.links || []);

  const isHealthTpl = tpl?.hub === 'HealthHub';
  const nextOrganic = isHealthTpl
    ? normalizeBioOrganicTheme({
        ...(prevBio.organicTheme || DEFAULT_ORGANIC_THEME),
        ...(options?.organicPaletteId ? { paletteId: options.organicPaletteId } : {})
      })
    : prevBio.organicTheme;

  return {
    ...prevBio,
    templateId,
    displayName: prevBio.displayName,
    avatarUrl: prevBio.avatarUrl,
    whatsappUrl: prevBio.whatsappUrl,
    socials: { ...prevBio.socials },
    roles: canUpdateRoles ? goal.defaultRoles : prevBio.roles,
    tagline: canUpdateTagline ? goal.defaultTagline : prevBio.tagline,
    whatsappLabel:
      canUpdateRoles && goal ? goal.defaultWhatsappLabel : prevBio.whatsappLabel || 'Chat on WhatsApp',
    links: canUpdateLinks ? buildCleanStarterLinks(goal.id) : prevBio.links,
    banner: options?.forceCleanBanner ? { ...DEFAULT_BIO_BANNER } : prevBio.banner,
    ...(nextOrganic ? { organicTheme: nextOrganic } : {}),
    featured: {
      visible: false,
      label: 'Featured',
      title: '',
      imageUrl: '',
      targetSection: 'offers'
    },
    showcase: {
      visible: false,
      taglineLead: 'Your entire digital world.',
      taglineAccent: 'One link.',
      ctaLabel: 'Create your free LynK'
    }
  };
}
