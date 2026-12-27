/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import spaHeroInterior from './assets/images/spa_hero_interior_1798380786237.jpg';
import spaMassageSuite from './assets/images/spa_massage_suite_1798380787658.jpg';
import spaHydroLounge from './assets/images/spa_hydro_lounge_1798380788687.jpg';
import spaFacialRoom from './assets/images/spa_facial_room_1798380787774.jpg';
import demoAvatarMaya from './assets/images/demo_avatar_maya_1798380546179.jpg';
import demoAvatarDavid from './assets/images/demo_avatar_david_1798380546332.jpg';
import demoAvatarTunde from './assets/images/demo_avatar_tunde_1798380546682.jpg';

export type BookingCurrency = 'USD' | 'NGN' | 'ZAR' | 'GHS' | 'KES' | 'GBP' | 'EUR';
export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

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
