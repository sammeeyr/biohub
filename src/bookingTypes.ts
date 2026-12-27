/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import spaHeroInterior from './assets/images/spa_hero_interior_1798380786237.jpg';
import spaMassageSuite from './assets/images/spa_massage_suite_1798380787658.jpg';
import spaHydroLounge from './assets/images/spa_hydro_lounge_1798380788687.jpg';
import spaFacialRoom from './assets/images/spa_facial_room_1798380787774.jpg';
import clinicCalmInterior from './assets/images/clinic_calm_interior_1798395781244.jpg';
import opticianEyewearStudio from './assets/images/optician_eyewear_studio_1798395782099.jpg';
import herbalApothecaryBottles from './assets/images/herbal_apothecary_bottles_1798395782307.jpg';
import dentalAtelierRoom from './assets/images/dental_atelier_room_1798395783384.jpg';
import bodyBeautyRitual from './assets/images/body_beauty_ritual_1798395782410.jpg';
import demoAvatarMaya from './assets/images/demo_avatar_maya_1798380546179.jpg';
import demoAvatarDavid from './assets/images/demo_avatar_david_1798380546332.jpg';
import demoAvatarTunde from './assets/images/demo_avatar_tunde_1798380546682.jpg';

export type BookingCurrency = 'USD' | 'NGN' | 'ZAR' | 'GHS' | 'KES' | 'GBP' | 'EUR';
export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export type BookingThemeId =
  | 'classic'
  | 'linen'
  | 'mineral'
  | 'tortoise'
  | 'moss'
  | 'ceramic'
  | 'clay';

export interface BookingThemeSpec {
  id: BookingThemeId;
  name: string;
  vibe: string;
  isDark: boolean;
  bg: string;
  headerBg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  muted: string;
  border: string;
  accent: string;
  accentText: string;
  displayFont: string;
}

export const BOOKING_THEMES: BookingThemeSpec[] = [
  {
    id: 'classic',
    name: 'Classic White',
    vibe: 'Crisp studio minimal',
    isDark: false,
    bg: '#ffffff',
    headerBg: 'rgba(255,255,255,0.95)',
    surface: '#ffffff',
    surfaceAlt: '#f6f6f7',
    ink: '#111114',
    muted: '#61616b',
    border: '#e5e5e8',
    accent: '#111114',
    accentText: '#ffffff',
    displayFont: "'Bricolage Grotesque', system-ui, sans-serif"
  },
  {
    id: 'linen',
    name: 'Warm Linen',
    vibe: 'Spas & wellness retreats',
    isDark: false,
    bg: '#f7f3ed',
    headerBg: 'rgba(247,243,237,0.94)',
    surface: '#fffdfa',
    surfaceAlt: '#efe9df',
    ink: '#262d24',
    muted: '#5d6658',
    border: 'rgba(74,90,68,0.18)',
    accent: '#4a5a44',
    accentText: '#ffffff',
    displayFont: "'Fraunces', 'Cormorant Garamond', Georgia, serif"
  },
  {
    id: 'mineral',
    name: 'Mineral Mist',
    vibe: 'Medical clinics & specialists',
    isDark: false,
    bg: '#f3f8f9',
    headerBg: 'rgba(243,248,249,0.94)',
    surface: '#ffffff',
    surfaceAlt: '#e6f0f2',
    ink: '#10242e',
    muted: '#4d6570',
    border: 'rgba(15,106,115,0.18)',
    accent: '#0f6a73',
    accentText: '#ffffff',
    displayFont: "'Bricolage Grotesque', system-ui, sans-serif"
  },
  {
    id: 'tortoise',
    name: 'Optical Alabaster',
    vibe: 'Opticians & eyewear studios',
    isDark: false,
    bg: '#f5f2ec',
    headerBg: 'rgba(245,242,236,0.94)',
    surface: '#fcfbf8',
    surfaceAlt: '#eae4d9',
    ink: '#261f1a',
    muted: '#655a50',
    border: 'rgba(67,84,85,0.2)',
    accent: '#435455',
    accentText: '#ffffff',
    displayFont: "'Fraunces', 'Cormorant Garamond', Georgia, serif"
  },
  {
    id: 'moss',
    name: 'Forest Apothecary',
    vibe: 'Herbal health & naturopathy',
    isDark: true,
    bg: '#121a15',
    headerBg: 'rgba(18,26,21,0.94)',
    surface: '#1b261f',
    surfaceAlt: '#233128',
    ink: '#f3eee4',
    muted: '#aab4a5',
    border: 'rgba(201,181,126,0.24)',
    accent: '#c9b57e',
    accentText: '#121a15',
    displayFont: "'Fraunces', 'Cormorant Garamond', Georgia, serif"
  },
  {
    id: 'ceramic',
    name: 'Coastal Ceramic',
    vibe: 'Dental clinics & oral care',
    isDark: false,
    bg: '#f8faf9',
    headerBg: 'rgba(248,250,249,0.94)',
    surface: '#ffffff',
    surfaceAlt: '#eaf2f0',
    ink: '#182325',
    muted: '#526366',
    border: 'rgba(29,105,103,0.16)',
    accent: '#1d6967',
    accentText: '#ffffff',
    displayFont: "'Bricolage Grotesque', system-ui, sans-serif"
  },
  {
    id: 'clay',
    name: 'Rose Clay',
    vibe: 'Body beauty & skin aesthetics',
    isDark: false,
    bg: '#f6eeea',
    headerBg: 'rgba(246,238,234,0.94)',
    surface: '#fffbf9',
    surfaceAlt: '#ede0da',
    ink: '#2c1e20',
    muted: '#6b5356',
    border: 'rgba(126,70,77,0.18)',
    accent: '#7e464d',
    accentText: '#ffffff',
    displayFont: "'Fraunces', 'Cormorant Garamond', Georgia, serif"
  }
];

export function getBookingTheme(themeId: string | undefined): BookingThemeSpec {
  return BOOKING_THEMES.find(t => t.id === themeId) ?? BOOKING_THEMES[1];
}

export interface OpeningHourDay {
  day: string;
  open: string; // "09:00"
  close: string; // "20:00"
  closed: boolean;
}

export interface BookingProfile {
  venueName: string;
  tagline: string;
  address: string;
  city: string;
  phone: string;
  currency: BookingCurrency;
  rating: number;
  reviewCount: number;
  policy: string;
  depositNote: string;
  themeId?: BookingThemeId;
  galleryUrls: string[];
  hours: OpeningHourDay[];
}

export interface BookingService {
  id: string;
  name: string;
  category: string;
  description: string;
  durationMinutes: number;
  price: number;
  featured: boolean;
  active: boolean;
}

export interface BookingStaffMember {
  id: string;
  name: string;
  role: string;
  avatarUrl: string;
  rating: number;
  active: boolean;
}

export interface AppointmentRecord {
  id: string;
  bookingRef: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  serviceNames: string;
  serviceIds: string[];
  staffId: string;
  staffName: string;
  date: string;
  timeSlot: string;
  durationMinutes: number;
  totalPrice: number;
  currency: BookingCurrency;
  status: AppointmentStatus;
  notes: string;
  adminNotes?: string;
  createdAt: Date | null;
}

export interface BookingReviewSample {
  id: string;
  author: string;
  date: string;
  rating: number;
  service: string;
  comment: string;
}

export const BOOKING_CURRENCIES: { code: BookingCurrency; symbol: string; label: string }[] = [
  { code: 'NGN', symbol: '₦', label: 'NGN (₦)' },
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'ZAR', symbol: 'R', label: 'ZAR (R)' },
  { code: 'GHS', symbol: '₵', label: 'GHS (₵)' },
  { code: 'KES', symbol: 'KSh ', label: 'KES (KSh)' }
];

export function formatBookingPrice(amount: number, currency: BookingCurrency): string {
  const symbol = BOOKING_CURRENCIES.find(c => c.code === currency)?.symbol ?? '$';
  const rounded = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${symbol}${rounded.toLocaleString('en-US')}`;
}

export function formatDuration(minutes: number): string {
  if (!minutes || minutes < 60) return `${minutes || 30} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (rem === 0) return `${hrs} hr${hrs > 1 ? 's' : ''}`;
  return `${hrs} hr ${rem} min`;
}

export const DEFAULT_OPENING_HOURS: OpeningHourDay[] = [
  { day: 'Monday', open: '09:00', close: '20:00', closed: false },
  { day: 'Tuesday', open: '09:00', close: '20:00', closed: false },
  { day: 'Wednesday', open: '09:00', close: '20:00', closed: false },
  { day: 'Thursday', open: '09:00', close: '20:00', closed: false },
  { day: 'Friday', open: '09:00', close: '21:00', closed: false },
  { day: 'Saturday', open: '10:00', close: '20:00', closed: false },
  { day: 'Sunday', open: '12:00', close: '18:00', closed: false }
];

export const DEFAULT_BOOKING_PROFILE: BookingProfile = {
  venueName: 'Sora Spa & Wellness',
  tagline:
    'A calm sanctuary for restorative massages, clinical facials, hydrotherapy baths, and curated full-day wellness experiences.',
  address: '4 Agadez Crescent, Wuse 2',
  city: 'Abuja',
  phone: '+234 800 000 0000',
  currency: 'NGN',
  rating: 4.8,
  reviewCount: 428,
  policy:
    'Please arrive 15 minutes before your appointment. Free rescheduling or cancellation is available up to 12 hours prior to your scheduled time.',
  depositNote: 'Pay at the venue upon arrival — no card charged now.',
  themeId: 'linen',
  galleryUrls: [spaHeroInterior, spaMassageSuite, spaHydroLounge, spaFacialRoom],
  hours: DEFAULT_OPENING_HOURS
};

export const STARTER_SPA_SERVICES: BookingService[] = [
  {
    id: 'deep-tissue-60',
    name: 'Deep Tissue Massage',
    category: 'Massages',
    description:
      'Targeted firm pressure to release deep muscular knots, shoulder tension, and lower-back stiffness using warm botanical oils.',
    durationMinutes: 60,
    price: 90000,
    featured: true,
    active: true
  },
  {
    id: 'swedish-60',
    name: 'Swedish Relaxation Massage',
    category: 'Massages',
    description:
      'Long, flowing restorative strokes designed to calm the nervous system, boost circulation, and promote deep rest.',
    durationMinutes: 60,
    price: 85000,
    featured: false,
    active: true
  },
  {
    id: 'hot-stone-75',
    name: 'Warm Basalt Hot Stone Massage',
    category: 'Massages',
    description:
      'Smooth heated volcanic stones combined with aromatic massage techniques for melt-away warmth and tension relief.',
    durationMinutes: 75,
    price: 115000,
    featured: true,
    active: true
  },
  {
    id: 'thai-stretch-90',
    name: 'Traditional Thai Massage',
    category: 'Massages',
    description:
      'Assisted yogic stretching and rhythmic acupressure on a cushioned suite mat to improve mobility and restore energy.',
    durationMinutes: 90,
    price: 120000,
    featured: false,
    active: true
  },
  {
    id: 'hydrafacial-60',
    name: 'Signature HydraFacial',
    category: 'Facials & Skincare',
    description:
      'Multi-step gentle resurfacing, deep pore extraction, and antioxidant hydration serum infusion for instant glass-skin glow.',
    durationMinutes: 60,
    price: 105000,
    featured: true,
    active: true
  },
  {
    id: 'purity-balance-facial',
    name: 'Purity & Balance Facial',
    category: 'Facials & Skincare',
    description:
      'Tailored soothing facial with steam exfoliation, calming clay mask, and LED light therapy for congested or sensitive skin.',
    durationMinutes: 60,
    price: 78000,
    featured: false,
    active: true
  },
  {
    id: 'luminous-lift-75',
    name: 'Luminous Lift & Sculpt Facial',
    category: 'Facials & Skincare',
    description:
      'Buccal and lymphatic sculpting massage paired with peptide ampoules to visibly firm contours and brighten tired skin.',
    durationMinutes: 75,
    price: 110000,
    featured: false,
    active: true
  },
  {
    id: 'hydrotherapy-bath',
    name: 'Private Hydrotherapy & Sauna',
    category: 'Body & Hydrotherapy',
    description:
      'Unwind in a heated limestone soaking bath infused with eucalyptus salts, followed by dry cedar sauna access.',
    durationMinutes: 45,
    price: 55000,
    featured: false,
    active: true
  },
  {
    id: 'botanical-body-scrub',
    name: 'Botanical Sugar & Clay Scrub',
    category: 'Body & Hydrotherapy',
    description:
      'Full-body gentle polish removing dull surface skin, finished with warm rain shower and rich shea butter hydration.',
    durationMinutes: 45,
    price: 60000,
    featured: false,
    active: true
  },
  {
    id: 'wellness-experience-pkg',
    name: 'The Wellness Experience',
    category: 'Experience Packages',
    description:
      'Complete 3-hour reset combining Deep Tissue Massage, Signature HydraFacial, Private Hydrotherapy, and herbal tea lounge service.',
    durationMinutes: 180,
    price: 225000,
    featured: true,
    active: true
  },
  {
    id: 'relaxation-experience-pkg',
    name: 'The Relaxation Experience',
    category: 'Experience Packages',
    description:
      'Curated half-day escape with Hot Stone Massage, Botanical Body Scrub, Sauna session, and chilled refreshments.',
    durationMinutes: 150,
    price: 195000,
    featured: false,
    active: true
  }
];

export const STARTER_SPA_STAFF: BookingStaffMember[] = [
  {
    id: 'staff-zainab',
    name: 'Zainab Bello',
    role: 'Lead Spa Therapist',
    avatarUrl: demoAvatarMaya,
    rating: 4.9,
    active: true
  },
  {
    id: 'staff-daniel',
    name: 'Daniel Okafor',
    role: 'Senior Massage Specialist',
    avatarUrl: demoAvatarDavid,
    rating: 4.8,
    active: true
  },
  {
    id: 'staff-chidi',
    name: 'Chidi Eze',
    role: 'Aesthetician & Skin Therapist',
    avatarUrl: demoAvatarTunde,
    rating: 4.9,
    active: true
  }
];

export const SAMPLE_SPA_REVIEWS: BookingReviewSample[] = [
  {
    id: 'rev-1',
    author: 'Amara K.',
    date: 'Dec 2026',
    rating: 5,
    service: 'The Wellness Experience',
    comment:
      'Spotless space, calm lighting, and the therapists genuinely listen. Easily the best massage and facial combo I have booked this year.'
  },
  {
    id: 'rev-2',
    author: 'Tolu M.',
    date: 'Nov 2026',
    rating: 5,
    service: 'Signature HydraFacial',
    comment:
      'Booking took less than a minute and my skin glowed immediately afterward. Loved the quiet tea lounge before my session.'
  },
  {
    id: 'rev-3',
    author: 'Kemi A.',
    date: 'Nov 2026',
    rating: 5,
    service: 'Warm Basalt Hot Stone Massage',
    comment:
      'Deeply restorative from start to finish. Zero rush, warm linens, and friendly front desk check-in.'
  },
  {
    id: 'rev-4',
    author: 'Yusuf D.',
    date: 'Oct 2026',
    rating: 4,
    service: 'Deep Tissue Massage',
    comment:
      'Great pressure for upper back recovery after long flights. Will definitely book the 90-minute package next visit.'
  }
];

export type HealthSpecialtyId = 'spa' | 'clinic' | 'optician' | 'herbal' | 'dental' | 'beauty';

export interface HealthSpecialtyPack {
  id: HealthSpecialtyId;
  label: string;
  shortLabel: string;
  themeId: BookingThemeId;
  profile: BookingProfile;
  services: BookingService[];
  staff: BookingStaffMember[];
  reviews: BookingReviewSample[];
}

export const HEALTH_SPECIALTY_PACKS: HealthSpecialtyPack[] = [
  {
    id: 'spa',
    label: 'Day Spa & Wellness',
    shortLabel: 'Spa',
    themeId: 'linen',
    profile: DEFAULT_BOOKING_PROFILE,
    services: STARTER_SPA_SERVICES,
    staff: STARTER_SPA_STAFF,
    reviews: SAMPLE_SPA_REVIEWS
  },
  {
    id: 'clinic',
    label: 'Medical Clinic & Specialist',
    shortLabel: 'Clinic',
    themeId: 'mineral',
    profile: {
      venueName: 'Alder Medical Clinic',
      tagline:
        'Calm, evidence-based specialist care, preventive health screenings, and same-week outpatient consultations.',
      address: '18 Marina Park Road',
      city: 'Lagos',
      phone: '+234 800 111 2200',
      currency: 'NGN',
      rating: 4.9,
      reviewCount: 312,
      policy:
        'Please bring any recent lab results or prescriptions. Telehealth links are emailed 24 hours before virtual visits.',
      depositNote: 'Pay at reception or via clinic insurance — no card charged now.',
      themeId: 'mineral',
      galleryUrls: [clinicCalmInterior, spaHydroLounge, spaFacialRoom],
      hours: [
        { day: 'Monday', open: '08:00', close: '18:00', closed: false },
        { day: 'Tuesday', open: '08:00', close: '18:00', closed: false },
        { day: 'Wednesday', open: '08:00', close: '18:00', closed: false },
        { day: 'Thursday', open: '08:00', close: '18:00', closed: false },
        { day: 'Friday', open: '08:00', close: '17:00', closed: false },
        { day: 'Saturday', open: '09:00', close: '14:00', closed: false },
        { day: 'Sunday', open: '09:00', close: '14:00', closed: true }
      ]
    },
    services: [
      {
        id: 'clinic-new-patient',
        name: 'New Patient Consultation',
        category: 'Consultations',
        description: 'Comprehensive 45-minute history, physical check, and personalized care plan with our lead physician.',
        durationMinutes: 45,
        price: 55000,
        featured: true,
        active: true
      },
      {
        id: 'clinic-followup',
        name: 'Follow-Up & Lab Review',
        category: 'Consultations',
        description: 'Review diagnostic test results, adjust medications, and plan next preventive steps.',
        durationMinutes: 30,
        price: 35000,
        featured: false,
        active: true
      },
      {
        id: 'clinic-telehealth',
        name: 'Video Telehealth Visit',
        category: 'Consultations',
        description: 'Private online consultation from home with digital prescription and referral notes.',
        durationMinutes: 30,
        price: 30000,
        featured: true,
        active: true
      },
      {
        id: 'clinic-executive-panel',
        name: 'Annual Preventive Health Check',
        category: 'Diagnostics & Screenings',
        description: 'Full vitals, blood panel, metabolic screening, ECG, and same-week physician briefing.',
        durationMinutes: 90,
        price: 165000,
        featured: true,
        active: true
      },
      {
        id: 'clinic-derm-check',
        name: 'Dermatology & Skin Check',
        category: 'Specialty Care',
        description: 'Focused skin health assessment, mole mapping, and personalized clinical skincare guidance.',
        durationMinutes: 40,
        price: 60000,
        featured: false,
        active: true
      }
    ],
    staff: [
      { id: 'dr-amara', name: 'Dr. Amara Nwosu', role: 'Lead Family Physician', avatarUrl: demoAvatarMaya, rating: 4.9, active: true },
      { id: 'dr-david', name: 'Dr. David Okafor', role: 'Internal Medicine Specialist', avatarUrl: demoAvatarDavid, rating: 4.9, active: true },
      { id: 'dr-tunde', name: 'Dr. Tunde Balogun', role: 'Clinical Dermatologist', avatarUrl: demoAvatarTunde, rating: 4.8, active: true }
    ],
    reviews: [
      { id: 'cr-1', author: 'Ngozi E.', date: 'Dec 2026', rating: 5, service: 'New Patient Consultation', comment: 'First clinic where I felt completely heard and unhurried. Clean, calm atmosphere from reception to exam room.' },
      { id: 'cr-2', author: 'Samuel O.', date: 'Nov 2026', rating: 5, service: 'Annual Preventive Health Check', comment: 'Seamless lab check and clear written health plan the very next day.' }
    ]
  },
  {
    id: 'optician',
    label: 'Optician & Eye Care',
    shortLabel: 'Optician',
    themeId: 'tortoise',
    profile: {
      venueName: 'ClearSight Optical',
      tagline:
        'Digital retinal eye exams, precision contact lens fittings, and handcrafted independent eyewear styling.',
      address: '12 Palm Avenue, Victoria Island',
      city: 'Lagos',
      phone: '+234 800 222 3300',
      currency: 'NGN',
      rating: 4.9,
      reviewCount: 204,
      policy:
        'Remove contact lenses at least 30 minutes before a comprehensive eye exam. Free frame adjustments anytime.',
      depositNote: 'Pay in studio after your consultation.',
      themeId: 'tortoise',
      galleryUrls: [opticianEyewearStudio, clinicCalmInterior, bodyBeautyRitual],
      hours: DEFAULT_OPENING_HOURS
    },
    services: [
      {
        id: 'opt-eye-exam',
        name: 'Comprehensive Eye Exam',
        category: 'Eye Examinations',
        description: 'Full visual acuity check, digital retinal scan, eye pressure screening, and updated prescription.',
        durationMinutes: 40,
        price: 35000,
        featured: true,
        active: true
      },
      {
        id: 'opt-contact-fit',
        name: 'Contact Lens Fitting',
        category: 'Eye Examinations',
        description: 'Corneal curvature measurement, comfort evaluation, and starter trial lenses.',
        durationMinutes: 45,
        price: 42000,
        featured: true,
        active: true
      },
      {
        id: 'opt-pediatric',
        name: 'Kids & Student Vision Check',
        category: 'Eye Examinations',
        description: 'Gentle binocular vision, tracking, and digital eye-strain assessment for school-aged kids.',
        durationMinutes: 30,
        price: 28000,
        featured: false,
        active: true
      },
      {
        id: 'opt-frame-styling',
        name: 'Private Frame Styling Session',
        category: 'Eyewear Studio',
        description: '1-on-1 fitting across titanium, acetate, and prescription sunwear matched to your face shape.',
        durationMinutes: 45,
        price: 15000,
        featured: true,
        active: true
      },
      {
        id: 'opt-frame-repair',
        name: 'Ultrasonic Clean & Nosepad Adjustment',
        category: 'Eyewear Studio',
        description: 'Precision hinge tightening, ultrasonic frame bath, and custom bridge alignment.',
        durationMinutes: 20,
        price: 8000,
        featured: false,
        active: true
      }
    ],
    staff: [
      { id: 'opt-zainab', name: 'Dr. Zainab Bello', role: 'Lead Optometrist', avatarUrl: demoAvatarMaya, rating: 4.9, active: true },
      { id: 'opt-chidi', name: 'Chidi Eze', role: 'Master Dispensing Optician', avatarUrl: demoAvatarTunde, rating: 4.8, active: true }
    ],
    reviews: [
      { id: 'or-1', author: 'Damilola F.', date: 'Dec 2026', rating: 5, service: 'Comprehensive Eye Exam', comment: 'They caught my dry-eye strain right away and helped me pick titanium frames I actually love wearing.' },
      { id: 'or-2', author: 'Ibrahim S.', date: 'Nov 2026', rating: 5, service: 'Private Frame Styling Session', comment: 'Zero sales pressure, gorgeous studio, and super sharp prescription lenses.' }
    ]
  },
  {
    id: 'herbal',
    label: 'Herbal Health & Apothecary',
    shortLabel: 'Herbal',
    themeId: 'moss',
    profile: {
      venueName: 'Wild Root Apothecary',
      tagline:
        'Root-cause herbal consultations, custom small-batch botanical tinctures, and seasonal restorative teas.',
      address: '9 Garden Close, Maitama',
      city: 'Abuja',
      phone: '+234 800 333 4400',
      currency: 'NGN',
      rating: 4.9,
      reviewCount: 168,
      policy:
        'Share any current medications during intake so your herbalist can safely tailor botanical protocols.',
      depositNote: 'Pay at the apothecary or upon dispatch of custom blends.',
      themeId: 'moss',
      galleryUrls: [herbalApothecaryBottles, spaMassageSuite, bodyBeautyRitual],
      hours: [
        { day: 'Monday', open: '10:00', close: '19:00', closed: false },
        { day: 'Tuesday', open: '10:00', close: '19:00', closed: false },
        { day: 'Wednesday', open: '10:00', close: '19:00', closed: false },
        { day: 'Thursday', open: '10:00', close: '19:00', closed: false },
        { day: 'Friday', open: '10:00', close: '19:00', closed: false },
        { day: 'Saturday', open: '10:00', close: '17:00', closed: false },
        { day: 'Sunday', open: '12:00', close: '16:00', closed: true }
      ]
    },
    services: [
      {
        id: 'herb-intake',
        name: 'Initial Herbal Consultation',
        category: 'Consultations',
        description: 'Deep 60-minute wellness intake exploring sleep, digestion, stress, and energy with a custom herbal plan.',
        durationMinutes: 60,
        price: 48000,
        featured: true,
        active: true
      },
      {
        id: 'herb-tincture',
        name: 'Custom Botanical Tincture Blending',
        category: 'Apothecary Remedies',
        description: 'Bespoke liquid extract formulated from organic roots, barks, and adaptogens after your assessment.',
        durationMinutes: 30,
        price: 38000,
        featured: true,
        active: true
      },
      {
        id: 'herb-steam',
        name: 'Aromatic Herbal Steam & Tea Ritual',
        category: 'Body Rituals',
        description: 'Eucalyptus, chamomile, and rosemary canopy steam paired with warming seasonal infusion.',
        durationMinutes: 45,
        price: 42000,
        featured: true,
        active: true
      },
      {
        id: 'herb-gut-reset',
        name: 'Digestive Balance Check-In',
        category: 'Consultations',
        description: 'Focused 40-minute bitter herbs, dietary rhythm, and gut-soothing tea protocol.',
        durationMinutes: 40,
        price: 32000,
        featured: false,
        active: true
      }
    ],
    staff: [
      { id: 'herb-maya', name: 'Aisha Danjuma', role: 'Clinical Herbalist', avatarUrl: demoAvatarMaya, rating: 5.0, active: true },
      { id: 'herb-david', name: 'Kolawole Ade', role: 'Naturopathic Practitioner', avatarUrl: demoAvatarDavid, rating: 4.8, active: true }
    ],
    reviews: [
      { id: 'hr-1', author: 'Sade B.', date: 'Dec 2026', rating: 5, service: 'Initial Herbal Consultation', comment: 'My sleep transformed within two weeks of starting the custom chamomile and ashwagandha tincture.' },
      { id: 'hr-2', author: 'Emeka N.', date: 'Nov 2026', rating: 5, service: 'Aromatic Herbal Steam & Tea Ritual', comment: 'Smells incredible the moment you walk in. So grounded, thoughtful, and restorative.' }
    ]
  },
  {
    id: 'dental',
    label: 'Dental Clinic',
    shortLabel: 'Dental',
    themeId: 'ceramic',
    profile: {
      venueName: 'Atelier Dental Studio',
      tagline:
        'Gentle preventive hygiene, modern smile design, and anxiety-free dental care inside a serene sunlit space.',
      address: '27 Admiralty Way, Lekki Phase 1',
      city: 'Lagos',
      phone: '+234 800 444 5500',
      currency: 'NGN',
      rating: 4.9,
      reviewCount: 286,
      policy:
        'Comfort-first care: let us know if you feel anxious so we can reserve extra time and explain every step gently.',
      depositNote: 'Pay at the clinic reception after your visit.',
      themeId: 'ceramic',
      galleryUrls: [dentalAtelierRoom, clinicCalmInterior, spaFacialRoom],
      hours: DEFAULT_OPENING_HOURS
    },
    services: [
      {
        id: 'dent-clean',
        name: 'Checkup & Gentle Cleaning',
        category: 'Preventive Care',
        description: 'Thorough oral exam, digital X-ray if needed, ultrasonic scale, and stain-lifting polish.',
        durationMinutes: 45,
        price: 50000,
        featured: true,
        active: true
      },
      {
        id: 'dent-whitening',
        name: 'LED Teeth Whitening Session',
        category: 'Cosmetic Dentistry',
        description: 'Enamel-safe in-clinic brightening designed for sensitive teeth with natural luminous results.',
        durationMinutes: 60,
        price: 135000,
        featured: true,
        active: true
      },
      {
        id: 'dent-veneers',
        name: 'Smile Design & Veneers Consult',
        category: 'Cosmetic Dentistry',
        description: 'Digital smile preview, shade matching, and clear timeline for composite or porcelain veneers.',
        durationMinutes: 45,
        price: 40000,
        featured: false,
        active: true
      },
      {
        id: 'dent-urgent',
        name: 'Same-Day Urgent Relief',
        category: 'Emergency Care',
        description: 'Priority evaluation and gentle relief for toothache, swelling, or chipped enamel.',
        durationMinutes: 30,
        price: 45000,
        featured: true,
        active: true
      }
    ],
    staff: [
      { id: 'dent-david', name: 'Dr. David Okafor', role: 'Lead Cosmetic Dentist', avatarUrl: demoAvatarDavid, rating: 4.9, active: true },
      { id: 'dent-maya', name: 'Dr. Halima Yusuf', role: 'Dental Hygienist', avatarUrl: demoAvatarMaya, rating: 4.9, active: true }
    ],
    reviews: [
      { id: 'dr-1', author: 'Chinyere U.', date: 'Dec 2026', rating: 5, service: 'Checkup & Gentle Cleaning', comment: 'Used to dread the dentist—this place feels like a peaceful boutique spa. Zero pain and super kind team.' },
      { id: 'dr-2', author: 'Kunle A.', date: 'Nov 2026', rating: 5, service: 'LED Teeth Whitening Session', comment: 'Natural bright result with zero sensitivity afterward. Highly recommend.' }
    ]
  },
  {
    id: 'beauty',
    label: 'Body Beauty & Aesthetics',
    shortLabel: 'Beauty',
    themeId: 'clay',
    profile: {
      venueName: 'Velvet Clay Studio',
      tagline:
        'Sculpting facials, lymphatic body rituals, and organic skin aesthetics designed for calm radiance.',
      address: '6 Bourdillon Lane, Ikoyi',
      city: 'Lagos',
      phone: '+234 800 555 6600',
      currency: 'NGN',
      rating: 4.9,
      reviewCount: 251,
      policy:
        'Avoid active retinoids 48 hours before sculpting peels. Reschedule free up to 12 hours before your slot.',
      depositNote: 'Pay at the studio upon arrival — no card charged now.',
      themeId: 'clay',
      galleryUrls: [bodyBeautyRitual, spaFacialRoom, spaMassageSuite],
      hours: DEFAULT_OPENING_HOURS
    },
    services: [
      {
        id: 'bb-sculpt-facial',
        name: 'Buccal Sculpt & Glow Facial',
        category: 'Facial Rituals',
        description: 'Deep facial contouring massage, gentle clay resurfacing, and botanical peptide infusion.',
        durationMinutes: 60,
        price: 95000,
        featured: true,
        active: true
      },
      {
        id: 'bb-lymph-body',
        name: 'Lymphatic Body Drainage',
        category: 'Body Rituals',
        description: 'Rhythmic gentle contour therapy to reduce swelling, improve circulation, and soften skin.',
        durationMinutes: 75,
        price: 110000,
        featured: true,
        active: true
      },
      {
        id: 'bb-polish',
        name: 'Rose Clay & Silk Body Polish',
        category: 'Body Rituals',
        description: 'Full-body exfoliation with finely milled clay, warm rain rinse, and whipped botanical butter.',
        durationMinutes: 50,
        price: 68000,
        featured: false,
        active: true
      },
      {
        id: 'bb-bridal-glow',
        name: 'Event & Bridal Radiance Package',
        category: 'Packages',
        description: 'Combined Sculpt Facial, Lymphatic Body Drainage, brow lamination, and herbal refreshments.',
        durationMinutes: 150,
        price: 215000,
        featured: true,
        active: true
      }
    ],
    staff: [
      { id: 'bb-maya', name: 'Nadia Mensah', role: 'Lead Aesthetician', avatarUrl: demoAvatarMaya, rating: 5.0, active: true },
      { id: 'bb-tunde', name: 'Tunde Adeyemi', role: 'Lymphatic Body Specialist', avatarUrl: demoAvatarTunde, rating: 4.9, active: true }
    ],
    reviews: [
      { id: 'br-1', author: 'Zara L.', date: 'Dec 2026', rating: 5, service: 'Buccal Sculpt & Glow Facial', comment: 'Walked out visibly lifted and glowing. Warmest studio aesthetic I have ever visited.' },
      { id: 'br-2', author: 'Bimpe O.', date: 'Nov 2026', rating: 5, service: 'Lymphatic Body Drainage', comment: 'Felt lighter and completely reset right after the session. Booking the monthly ritual.' }
    ]
  }
];

export function generateBookingRef(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `BK-${suffix}`;
}

export function buildTimeSlots(openTime: string, closeTime: string): string[] {
  const [oh, om] = (openTime || '09:00').split(':').map(n => parseInt(n, 10) || 0);
  const [ch, cm] = (closeTime || '20:00').split(':').map(n => parseInt(n, 10) || 0);
  const startMin = oh * 60 + om;
  const endMin = Math.max(startMin + 60, ch * 60 + cm - 30);
  const slots: string[] = [];
  for (let m = startMin; m <= endMin; m += 30) {
    const h24 = Math.floor(m / 60);
    const mins = m % 60;
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    slots.push(`${h12}:${String(mins).padStart(2, '0')} ${ampm}`);
  }
  return slots;
}

export function formatHour12(hhmm: string): string {
  const [hStr, mStr] = (hhmm || '09:00').split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10) || 0;
  if (Number.isNaN(h)) return hhmm;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function downloadIcsInvite(params: {
  bookingRef: string;
  venueName: string;
  address: string;
  serviceNames: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // "10:30 AM"
  durationMinutes: number;
}) {
  const [y, mo, d] = params.date.split('-').map(n => parseInt(n, 10));
  const match = params.timeSlot.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  let hours = match ? parseInt(match[1], 10) : 10;
  const mins = match ? parseInt(match[2], 10) : 0;
  const meridiem = match ? match[3].toUpperCase() : 'AM';
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;

  const start = new Date(y, (mo || 1) - 1, d || 1, hours, mins, 0);
  const end = new Date(start.getTime() + (params.durationMinutes || 60) * 60000);
  const fmt = (dt: Date) =>
    `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}T${String(dt.getHours()).padStart(2, '0')}${String(dt.getMinutes()).padStart(2, '0')}00`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LynK//Booking//EN',
    'BEGIN:VEVENT',
    `UID:${params.bookingRef}@lynk.com`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${params.serviceNames} at ${params.venueName}`,
    `LOCATION:${params.address}`,
    `DESCRIPTION:Booking reference ${params.bookingRef}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${params.bookingRef.toLowerCase()}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
