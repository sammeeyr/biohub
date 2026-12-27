/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Image as ImageIcon,
  MapPin,
  Phone,
  Plus,
  Share2,
  Star,
  User as UserIcon,
  X
} from 'lucide-react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';
import {
  BOOKING_THEMES,
  BookingProfile,
  BookingReviewSample,
  BookingService,
  BookingStaffMember,
  BookingThemeId,
  DEFAULT_BOOKING_PROFILE,
  DEFAULT_OPENING_HOURS,
  HEALTH_SPECIALTY_PACKS,
  HealthSpecialtyId,
  SAMPLE_SPA_REVIEWS,
  STARTER_SPA_SERVICES,
  STARTER_SPA_STAFF,
  buildTimeSlots,
  downloadIcsInvite,
  formatBookingPrice,
  formatDuration,
  formatHour12,
  generateBookingRef,
  getBookingTheme
} from './bookingTypes';

interface BookingExperienceProps {
  /** When provided, loads live venue profile, services & staff from /userPages/{ownerUid} and saves real appointments. When omitted, runs as an interactive demo showcase. */
  ownerUid?: string;
  /** Optional override to show a back link (e.g. back to home or bio links). */
  onBack?: () => void;
  /** Compact embedded mode inside PublicUserPage tab. */
  embedded?: boolean;
  /** Optional venue name fallback from the creator's LynK bio. */
  fallbackVenueName?: string;
}

type BookingStep = 'venue' | 'services' | 'staff' | 'datetime' | 'confirm' | 'done';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function SafeSpaImg({
  src,
  alt,
  className = ''
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const cleanSrc = (src ?? '').trim();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [cleanSrc]);
  if (!cleanSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full flex items-center justify-center bg-[var(--bk-surface-alt,#f1f0ee)] text-[var(--bk-muted,#8d8a84)] ${className}`}
      >
        <ImageIcon className="w-6 h-6" aria-hidden="true" />
      </div>
    );
  }
  return (
    <img
      src={cleanSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function getDateIso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

export default function BookingExperience({
  ownerUid,
  onBack,
  embedded = false,
  fallbackVenueName
}: BookingExperienceProps) {
  const [loading, setLoading] = useState(Boolean(ownerUid));
  const [specialtyId, setSpecialtyId] = useState<HealthSpecialtyId>('spa');
  const [profile, setProfile] = useState<BookingProfile>(() => ({
    ...DEFAULT_BOOKING_PROFILE,
    venueName: fallbackVenueName || DEFAULT_BOOKING_PROFILE.venueName
  }));
  const [services, setServices] = useState<BookingService[]>(ownerUid ? [] : STARTER_SPA_SERVICES);
  const [staff, setStaff] = useState<BookingStaffMember[]>(ownerUid ? [] : STARTER_SPA_STAFF);
  const [reviews, setReviews] = useState<BookingReviewSample[]>(ownerUid ? [] : SAMPLE_SPA_REVIEWS);

  // Venue UI state
  const [selectedCategory, setSelectedCategory] = useState<string>('Featured');
  const [hoursOpen, setHoursOpen] = useState(false);
  const [favorited, setFavorited] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Multi-step Fresha booking flow state
  const [step, setStep] = useState<BookingStep>('venue');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('any');
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() => getDateIso(new Date()));
  const [selectedSlot, setSelectedSlot] = useState<string>('');

  // Guest confirmation form
  const [custName, setCustName] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custNotes, setCustNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedRef, setConfirmedRef] = useState('');

  // Load real venue data when ownerUid is supplied
  useEffect(() => {
    if (!ownerUid) {
      setLoading(false);
      return;
    }
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [profSnap, svcSnap, staffSnap] = await Promise.all([
          getDoc(doc(db, 'userPages', ownerUid, 'settings', 'booking')),
          getDocs(query(collection(db, 'userPages', ownerUid, 'bookingServices'), limit(60))),
          getDocs(query(collection(db, 'userPages', ownerUid, 'bookingStaff'), limit(24)))
        ]);
        if (!active) return;

        if (profSnap.exists()) {
          const d = profSnap.data() as Partial<BookingProfile>;
          const validThemeId = BOOKING_THEMES.some(t => t.id === d.themeId)
            ? (d.themeId as BookingThemeId)
            : 'linen';
          setProfile({
            venueName: d.venueName || fallbackVenueName || DEFAULT_BOOKING_PROFILE.venueName,
            tagline: d.tagline ?? '',
            address: d.address ?? '',
            city: d.city ?? '',
            phone: d.phone ?? '',
            currency: d.currency || 'NGN',
            rating: typeof d.rating === 'number' ? d.rating : 5,
            reviewCount: typeof d.reviewCount === 'number' ? d.reviewCount : 0,
            policy: d.policy ?? DEFAULT_BOOKING_PROFILE.policy,
            depositNote: d.depositNote ?? DEFAULT_BOOKING_PROFILE.depositNote,
            themeId: validThemeId,
            galleryUrls:
              Array.isArray(d.galleryUrls) && d.galleryUrls.length > 0
                ? d.galleryUrls
                : DEFAULT_BOOKING_PROFILE.galleryUrls,
            hours:
              Array.isArray(d.hours) && d.hours.length === 7 ? d.hours : DEFAULT_OPENING_HOURS
          });
        } else {
          setProfile({
            ...DEFAULT_BOOKING_PROFILE,
            venueName: fallbackVenueName || DEFAULT_BOOKING_PROFILE.venueName,
            themeId: 'linen',
            rating: 5,
            reviewCount: 0
          });
        }

        const loadedServices: BookingService[] = svcSnap.docs
          .map(s => {
            const d = s.data() as Partial<BookingService>;
            return {
              id: s.id,
              name: d.name || 'Service',
              category: d.category || 'General',
              description: d.description || '',
              durationMinutes: typeof d.durationMinutes === 'number' ? d.durationMinutes : 60,
              price: typeof d.price === 'number' ? d.price : 0,
              featured: Boolean(d.featured),
              active: d.active !== false
            };
          })
          .filter(s => s.active);

        const loadedStaff: BookingStaffMember[] = staffSnap.docs
          .map(st => {
            const d = st.data() as Partial<BookingStaffMember>;
            return {
              id: st.id,
              name: d.name || 'Specialist',
              role: d.role || '',
              avatarUrl: d.avatarUrl || '',
              rating: typeof d.rating === 'number' ? d.rating : 5,
              active: d.active !== false
            };
          })
          .filter(st => st.active);

        setServices(loadedServices);
        setStaff(loadedStaff);
      } catch {
        if (active) {
          setServices([]);
          setStaff([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [ownerUid, fallbackVenueName]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxIdx(i => (i === null ? null : (i + 1) % profile.galleryUrls.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx(i =>
          i === null ? null : (i - 1 + profile.galleryUrls.length) % profile.galleryUrls.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, profile.galleryUrls.length]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    const hasFeatured = services.some(s => s.featured);
    if (hasFeatured) set.add('Featured');
    services.forEach(s => set.add(s.category || 'Services'));
    return Array.from(set);
  }, [services]);

  useEffect(() => {
    if (categories.length > 0 && !categories.includes(selectedCategory)) {
      setSelectedCategory(categories[0]);
    }
  }, [categories, selectedCategory]);

  const visibleServices = useMemo(() => {
    if (selectedCategory === 'Featured') return services.filter(s => s.featured);
    return services.filter(s => s.category === selectedCategory);
  }, [services, selectedCategory]);

  const selectedServices = useMemo(
    () =>
      selectedServiceIds
        .map(id => services.find(s => s.id === id))
        .filter((s): s is BookingService => Boolean(s)),
    [selectedServiceIds, services]
  );

  const totalPrice = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.price, 0),
    [selectedServices]
  );
  const totalDuration = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.durationMinutes, 0),
    [selectedServices]
  );

  const selectedStaff = useMemo(() => {
    if (selectedStaffId === 'any') return null;
    return staff.find(m => m.id === selectedStaffId) || null;
  }, [selectedStaffId, staff]);

  const todayName = DAY_NAMES[new Date().getDay()];
  const todayHours =
    profile.hours.find(h => h.day.toLowerCase() === todayName.toLowerCase()) || profile.hours[0];

  // Build 7-day date strip based on weekOffset
  const dateStrip = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const list: { iso: string; dayName: string; shortDay: string; dayNum: number; month: string; closed: boolean }[] = [];
    for (let i = 0; i < 7; i += 1) {
      const dt = new Date(today.getTime() + (weekOffset * 7 + i) * 86400000);
      const dayName = DAY_NAMES[dt.getDay()];
      const hourRow = profile.hours.find(h => h.day.toLowerCase() === dayName.toLowerCase());
      list.push({
        iso: getDateIso(dt),
        dayName,
        shortDay: SHORT_DAYS[dt.getDay()],
        dayNum: dt.getDate(),
        month: SHORT_MONTHS[dt.getMonth()],
        closed: Boolean(hourRow?.closed)
      });
    }
    return list;
  }, [weekOffset, profile.hours]);

  const selectedDayInfo = useMemo(() => {
    const dt = new Date(`${selectedDateIso}T12:00:00`);
    const dayName = DAY_NAMES[dt.getDay()];
    return profile.hours.find(h => h.day.toLowerCase() === dayName.toLowerCase()) || todayHours;
  }, [selectedDateIso, profile.hours, todayHours]);

  const timeSlots = useMemo(() => {
    if (!selectedDayInfo || selectedDayInfo.closed) return [];
    return buildTimeSlots(selectedDayInfo.open, selectedDayInfo.close);
  }, [selectedDayInfo]);

  const morningSlots = timeSlots.filter(s => s.includes('AM'));
  const afternoonSlots = timeSlots.filter(s => {
    if (!s.includes('PM')) return false;
    const hr = parseInt(s.split(':')[0], 10);
    return hr === 12 || hr < 5;
  });
  const eveningSlots = timeSlots.filter(s => {
    if (!s.includes('PM')) return false;
    const hr = parseInt(s.split(':')[0], 10);
    return hr >= 5 && hr < 12;
  });

  const toggleService = (serviceId: string) => {
    setSelectedServiceIds(prev =>
      prev.includes(serviceId) ? prev.filter(id => id !== serviceId) : [...prev, serviceId]
    );
  };

  const openBookingStep = (next: BookingStep) => {
    setSubmitError('');
    setStep(next);
    if (!embedded) window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // ignore clipboard errors
    }
    setCopiedShare(true);
    window.setTimeout(() => setCopiedShare(false), 1800);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!custName.trim()) {
      setSubmitError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(custEmail.trim())) {
      setSubmitError('Please enter a valid email address.');
      return;
    }
    if (selectedServices.length === 0) {
      setSubmitError('Select at least one service to book.');
      return;
    }
    if (!selectedSlot) {
      setSubmitError('Please choose an available time slot.');
      return;
    }

    setSubmitting(true);
    const refCode = generateBookingRef();
    try {
      if (ownerUid) {
        await addDoc(collection(db, 'userPages', ownerUid, 'appointments'), {
          bookingRef: refCode,
          customerName: custName.trim().slice(0, 100),
          customerEmail: custEmail.trim().slice(0, 160),
          customerPhone: custPhone.trim().slice(0, 40),
          serviceNames: selectedServices
            .map(s => s.name)
            .join(', ')
            .slice(0, 300),
          serviceIds: selectedServices.map(s => s.id).slice(0, 10),
          staffId: selectedStaff ? selectedStaff.id : 'any',
          staffName: selectedStaff ? selectedStaff.name : 'Any professional',
          date: selectedDateIso,
          timeSlot: selectedSlot,
          durationMinutes: totalDuration,
          totalPrice,
          currency: profile.currency,
          status: 'pending',
          notes: custNotes.trim().slice(0, 500),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      setConfirmedRef(refCode);
      setStep('done');
      if (!embedded) window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setSubmitError('Could not save your booking right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetBooking = () => {
    setSelectedServiceIds([]);
    setSelectedStaffId('any');
    setSelectedSlot('');
    setCustNotes('');
    setConfirmedRef('');
    setStep('venue');
    if (!embedded) window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const formattedSelectedDate = useMemo(() => {
    const dt = new Date(`${selectedDateIso}T12:00:00`);
    return `${DAY_NAMES[dt.getDay()]}, ${dt.getDate()} ${SHORT_MONTHS[dt.getMonth()]} ${dt.getFullYear()}`;
  }, [selectedDateIso]);

  const handleSelectSpecialty = (nextId: HealthSpecialtyId) => {
    const pack = HEALTH_SPECIALTY_PACKS.find(p => p.id === nextId);
    if (!pack) return;
    setSpecialtyId(nextId);
    setProfile({ ...pack.profile, themeId: pack.themeId });
    setServices(pack.services);
    setStaff(pack.staff);
    setReviews(pack.reviews);
    setSelectedCategory('Featured');
    setSelectedServiceIds([]);
    setSelectedStaffId('any');
    setSelectedSlot('');
    setStep('venue');
  };

  const handleSelectDemoTheme = (nextThemeId: BookingThemeId) => {
    setProfile(prev => ({ ...prev, themeId: nextThemeId }));
  };

  const theme = getBookingTheme(profile.themeId);
  const openColorCls = theme.isDark ? 'text-emerald-300' : 'text-[#0f766e]';
  const closedColorCls = theme.isDark ? 'text-amber-300' : 'text-[#b45309]';
  const checkCircleCls = theme.isDark
    ? 'bg-emerald-400/15 text-emerald-300'
    : 'bg-[#0f766e]/10 text-[#0f766e]';
  const errorBoxCls = theme.isDark
    ? 'text-red-200 bg-red-950/60 border-red-500/40'
    : 'text-red-700 bg-red-50 border-red-200';
  const rootThemeStyle = {
    '--bk-bg': theme.bg,
    '--bk-header': theme.headerBg,
    '--bk-surface': theme.surface,
    '--bk-surface-alt': theme.surfaceAlt,
    '--bk-ink': theme.ink,
    '--bk-muted': theme.muted,
    '--bk-border': theme.border,
    '--bk-accent': theme.accent,
    '--bk-accent-text': theme.accentText,
    '--bk-display': theme.displayFont,
    backgroundImage:
      theme.id === 'classic'
        ? undefined
        : theme.isDark
        ? 'radial-gradient(circle at 12% 10%, rgba(201,181,126,0.08), transparent 45%), radial-gradient(circle at 88% 85%, rgba(167,196,160,0.06), transparent 42%)'
        : 'radial-gradient(circle at 12% 8%, rgba(74,90,68,0.05), transparent 42%), radial-gradient(circle at 86% 88%, rgba(126,70,77,0.04), transparent 42%)'
  } as React.CSSProperties;

  if (loading) {
    return (
      <div
        style={rootThemeStyle}
        className="min-h-[420px] w-full bg-[var(--bk-bg)] text-[var(--bk-ink)] rounded-3xl flex flex-col items-center justify-center gap-3 p-10"
      >
        <div className="w-7 h-7 rounded-full border-2 border-[var(--bk-border)] border-t-[var(--bk-accent)] animate-spin" />
        <p className="text-sm text-[var(--bk-muted)]">Loading booking menu…</p>
      </div>
    );
  }

  const gallery = profile.galleryUrls.length > 0 ? profile.galleryUrls : DEFAULT_BOOKING_PROFILE.galleryUrls;
  const venueAddressLine = [profile.address, profile.city].filter(Boolean).join(', ');
  const isBookingFlow = step !== 'venue';

  const summaryPanel = (
    <div className="rounded-2xl border border-[var(--bk-border)] bg-[var(--bk-surface)] p-5 sm:p-6 space-y-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
      {/* Venue Header */}
      <div className="flex items-start gap-3.5">
        <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-[var(--bk-surface-alt)]">
          <SafeSpaImg src={gallery[0]} alt={profile.venueName} className="w-full h-full object-cover" />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="font-[var(--bk-display)] text-base font-bold text-[var(--bk-ink)] leading-tight truncate">
            {profile.venueName}
          </h3>
          {profile.reviewCount > 0 && (
            <div className="flex items-center gap-1 text-xs text-[var(--bk-ink)] font-semibold">
              <Star className="w-3.5 h-3.5 fill-[var(--bk-accent)] text-[var(--bk-accent)]" aria-hidden="true" />
              <span className="tabular-nums">{profile.rating.toFixed(1)}</span>
              <span className="font-normal text-[var(--bk-muted)] tabular-nums">({profile.reviewCount})</span>
            </div>
          )}
          {venueAddressLine && (
            <p className="text-xs text-[var(--bk-muted)] leading-snug truncate">{venueAddressLine}</p>
          )}
        </div>
      </div>

      {/* Selected Services List */}
      <div className="border-t border-[var(--bk-border)] pt-4 space-y-3">
        {selectedServices.length === 0 ? (
          <p className="text-sm text-[var(--bk-muted)]">No services selected yet</p>
        ) : (
          <ul className="space-y-3">
            {selectedServices.map(svc => (
              <li key={svc.id} className="flex items-start justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-semibold text-[var(--bk-ink)] leading-snug">{svc.name}</div>
                  <div className="text-xs text-[var(--bk-muted)] mt-0.5 tabular-nums">
                    {formatDuration(svc.durationMinutes)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-semibold text-[var(--bk-ink)] tabular-nums">
                    {formatBookingPrice(svc.price, profile.currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleService(svc.id)}
                    aria-label={`Remove ${svc.name}`}
                    className="w-6 h-6 rounded-full hover:bg-[var(--bk-surface-alt)] text-[var(--bk-muted)] hover:text-[var(--bk-ink)] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Selected Professional & Time */}
      {(step === 'datetime' || step === 'confirm') && selectedServices.length > 0 && (
        <div className="border-t border-[var(--bk-border)] pt-3.5 space-y-1.5 text-xs text-[var(--bk-muted)]">
          <div className="flex items-center justify-between gap-2">
            <span>Professional</span>
            <span className="font-semibold text-[var(--bk-ink)]">
              {selectedStaff ? selectedStaff.name : 'Any professional'}
            </span>
          </div>
          {selectedSlot && (
            <div className="flex items-center justify-between gap-2">
              <span>Date &amp; time</span>
              <span className="font-semibold text-[var(--bk-ink)] text-right">
                {formattedSelectedDate} · {selectedSlot}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Subtotal */}
      {selectedServices.length > 0 && (
        <div className="border-t border-[var(--bk-border)] pt-3.5 flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-[var(--bk-ink)]">Total</div>
            <div className="text-xs text-[var(--bk-muted)] tabular-nums">{formatDuration(totalDuration)}</div>
          </div>
          <div className="font-[var(--bk-display)] text-lg font-extrabold text-[var(--bk-ink)] tabular-nums">
            {formatBookingPrice(totalPrice, profile.currency)}
          </div>
        </div>
      )}

      {/* Primary Step Action */}
      {step === 'venue' && (
        <button
          type="button"
          onClick={() => openBookingStep(selectedServices.length > 0 ? 'staff' : 'services')}
          className="w-full min-h-[48px] px-5 py-3 rounded-full bg-[var(--bk-accent)] hover:opacity-90 text-sm font-semibold text-[var(--bk-accent-text)] transition-opacity cursor-pointer"
        >
          {selectedServices.length > 0
            ? `Continue (${selectedServices.length} selected)`
            : 'Book now'}
        </button>
      )}
      {step === 'services' && (
        <button
          type="button"
          disabled={selectedServices.length === 0}
          onClick={() => openBookingStep(staff.length > 0 ? 'staff' : 'datetime')}
          className="w-full min-h-[48px] px-5 py-3 rounded-full bg-[var(--bk-accent)] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-semibold text-[var(--bk-accent-text)] transition-opacity cursor-pointer"
        >
          Continue
        </button>
      )}
      {step === 'staff' && (
        <button
          type="button"
          onClick={() => openBookingStep('datetime')}
          className="w-full min-h-[48px] px-5 py-3 rounded-full bg-[var(--bk-accent)] hover:opacity-90 text-sm font-semibold text-[var(--bk-accent-text)] transition-opacity cursor-pointer"
        >
          Continue
        </button>
      )}
      {step === 'datetime' && (
        <button
          type="button"
          disabled={!selectedSlot}
          onClick={() => openBookingStep('confirm')}
          className="w-full min-h-[48px] px-5 py-3 rounded-full bg-[var(--bk-accent)] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-semibold text-[var(--bk-accent-text)] transition-opacity cursor-pointer"
        >
          Continue
        </button>
      )}
      {step === 'confirm' && (
        <button
          type="submit"
          form="lynk-booking-confirm-form"
          disabled={submitting}
          className="w-full min-h-[48px] px-5 py-3 rounded-full bg-[var(--bk-accent)] hover:opacity-90 disabled:opacity-50 text-sm font-semibold text-[var(--bk-accent-text)] transition-opacity cursor-pointer"
        >
          {submitting ? 'Confirming…' : 'Confirm booking'}
        </button>
      )}

      {/* Venue Hours Quick Accordion (shown on venue overview) */}
      {step === 'venue' && (
        <div className="border-t border-[var(--bk-border)] pt-4 space-y-3 text-xs text-[var(--bk-muted)]">
          <button
            type="button"
            onClick={() => setHoursOpen(v => !v)}
            aria-expanded={hoursOpen}
            className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--bk-muted)] shrink-0" aria-hidden="true" />
              <span>
                <strong className={todayHours?.closed ? closedColorCls : openColorCls}>
                  {todayHours?.closed ? 'Closed today' : 'Open today'}
                </strong>{' '}
                {!todayHours?.closed && (
                  <span className="text-[var(--bk-muted)]">
                    until {formatHour12(todayHours.close)}
                  </span>
                )}
              </span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[var(--bk-muted)] transition-transform ${hoursOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {hoursOpen && (
            <ul className="space-y-1.5 pl-6 text-xs">
              {profile.hours.map(row => (
                <li
                  key={row.day}
                  className={`flex items-center justify-between gap-2 ${
                    row.day === todayName ? 'font-bold text-[var(--bk-ink)]' : 'text-[var(--bk-muted)]'
                  }`}
                >
                  <span>{row.day}</span>
                  <span className="tabular-nums">
                    {row.closed ? 'Closed' : `${formatHour12(row.open)} – ${formatHour12(row.close)}`}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {venueAddressLine && (
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[var(--bk-muted)] shrink-0 mt-0.5" aria-hidden="true" />
              <span className="text-[var(--bk-muted)] leading-snug">{venueAddressLine}</span>
            </div>
          )}

          {profile.depositNote && (
            <p className="text-[11px] text-[var(--bk-muted)] pt-1">{profile.depositNote}</p>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div
      style={rootThemeStyle}
      className={`w-full bg-[var(--bk-bg)] text-[var(--bk-ink)] font-['Instrument_Sans',system-ui,sans-serif] transition-colors duration-300 ${
        embedded ? 'rounded-3xl overflow-hidden shadow-2xl max-w-[1160px]' : 'min-h-screen'
      }`}
    >
      {/* ==================== STICKY TOP BAR ==================== */}
      <header
        style={{ backgroundColor: 'var(--bk-header)' }}
        className="sticky top-0 z-40 backdrop-blur-md border-b border-[var(--bk-border)]"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {(onBack || isBookingFlow) && (
              <button
                type="button"
                onClick={() => {
                  if (step === 'services') openBookingStep('venue');
                  else if (step === 'staff') openBookingStep('services');
                  else if (step === 'datetime') openBookingStep(staff.length > 0 ? 'staff' : 'services');
                  else if (step === 'confirm') openBookingStep('datetime');
                  else if (step === 'done') resetBooking();
                  else onBack?.();
                }}
                aria-label="Go back"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-[var(--bk-surface-alt)] text-[var(--bk-ink)] cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <span className="font-[var(--bk-display)] text-base sm:text-lg font-extrabold tracking-tight text-[var(--bk-ink)] truncate">
              {isBookingFlow && step !== 'done'
                ? step === 'services'
                  ? 'Select services'
                  : step === 'staff'
                  ? 'Select professional'
                  : step === 'datetime'
                  ? 'Select time'
                  : 'Review and confirm'
                : profile.venueName}
            </span>
          </div>

          {!isBookingFlow ? (
            <>
              <nav
                aria-label="Venue sections"
                className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--bk-muted)]"
              >
                {[
                  { id: 'bk-services', label: 'Services' },
                  { id: 'bk-team', label: 'Team' },
                  ...(!ownerUid ? [{ id: 'bk-reviews', label: 'Reviews' }] : []),
                  { id: 'bk-about', label: 'About' }
                ].map(item => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="hover:text-[var(--bk-ink)] transition-colors whitespace-nowrap"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
              <button
                type="button"
                onClick={() => openBookingStep(selectedServices.length > 0 ? 'staff' : 'services')}
                className="min-h-[40px] px-4 py-2 rounded-full bg-[var(--bk-accent)] hover:opacity-90 text-xs sm:text-sm font-semibold text-[var(--bk-accent-text)] cursor-pointer whitespace-nowrap shrink-0 transition-opacity"
              >
                {selectedServices.length > 0 ? `Book (${selectedServices.length})` : 'Book now'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => openBookingStep('venue')}
              aria-label="Close booking flow"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-[var(--bk-surface-alt)] text-[var(--bk-ink)] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* ==================== VENUE OVERVIEW (FRESHA STYLE) ==================== */}
      {step === 'venue' && (
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 pb-28 sm:pb-20 space-y-9">
          {!ownerUid && (
            <div className="rounded-2xl bg-[var(--bk-surface)] border border-[var(--bk-border)] px-4 py-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[var(--bk-muted)]">
                  Preview specialty templates &amp; organic themes — bookings here are simulated demo reservations.
                </span>
                <span className="font-semibold text-[var(--bk-ink)]">
                  Theme: {theme.name}
                </span>
              </div>
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Health and beauty specialties"
                  className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]"
                >
                  {HEALTH_SPECIALTY_PACKS.map(pack => {
                    const active = specialtyId === pack.id;
                    return (
                      <button
                        key={pack.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleSelectSpecialty(pack.id)}
                        className={`min-h-[34px] px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                          active
                            ? 'bg-[var(--bk-accent)] text-[var(--bk-accent-text)] border-[var(--bk-accent)]'
                            : 'bg-transparent text-[var(--bk-muted)] border-[var(--bk-border)] hover:text-[var(--bk-ink)] hover:border-[var(--bk-accent)]'
                        }`}
                      >
                        {pack.shortLabel}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5 shrink-0" role="group" aria-label="Organic color themes">
                  {BOOKING_THEMES.map(t => {
                    const active = theme.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        title={`${t.name} — ${t.vibe}`}
                        aria-label={`Apply ${t.name} theme`}
                        aria-pressed={active}
                        onClick={() => handleSelectDemoTheme(t.id)}
                        className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                          active
                            ? 'scale-110 ring-2 ring-offset-2 ring-offset-[var(--bk-surface)] ring-[var(--bk-accent)]'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{
                          background: `linear-gradient(135deg, ${t.bg} 45%, ${t.accent} 45%)`,
                          border: `1px solid ${t.border}`
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Title + Rating + Actions */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <h1 className="font-[var(--bk-display)] text-3xl sm:text-5xl font-bold tracking-[-0.025em] text-[var(--bk-ink)] text-balance">
                {profile.venueName}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[var(--bk-muted)]">
                {profile.reviewCount > 0 && (
                  <>
                    <span className="inline-flex items-center gap-1 font-bold text-[var(--bk-ink)] tabular-nums">
                      <span>{profile.rating.toFixed(1)}</span>
                      <Star className="w-3.5 h-3.5 fill-[var(--bk-accent)] text-[var(--bk-accent)]" aria-hidden="true" />
                      <span className="font-normal text-[var(--bk-muted)]">({profile.reviewCount})</span>
                    </span>
                    <span aria-hidden="true" className="opacity-40">
                      ·
                    </span>
                  </>
                )}
                <span className={`${todayHours?.closed ? closedColorCls : openColorCls} font-medium`}>
                  {todayHours?.closed
                    ? 'Closed today'
                    : `Open until ${formatHour12(todayHours.close)}`}
                </span>
                {venueAddressLine && (
                  <>
                    <span aria-hidden="true" className="opacity-40">
                      ·
                    </span>
                    <span>{venueAddressLine}</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleShare()}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full border border-[var(--bk-border)] bg-[var(--bk-surface)] hover:opacity-85 text-xs font-semibold text-[var(--bk-ink)] cursor-pointer transition-opacity"
              >
                {copiedShare ? (
                  <>
                    <Check className={`w-3.5 h-3.5 ${openColorCls}`} aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Share</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setFavorited(f => !f)}
                aria-pressed={favorited}
                aria-label="Save venue to favorites"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-[var(--bk-border)] bg-[var(--bk-surface)] hover:opacity-85 text-[var(--bk-ink)] cursor-pointer transition-opacity"
              >
                <Heart
                  className={`w-4 h-4 ${favorited ? 'fill-[#ff1717] text-[#ff1717]' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Asymmetric Photo Gallery Grid (Fresha layout) */}
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-3 rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setLightboxIdx(0)}
              className="lg:col-span-8 aspect-[16/10] lg:aspect-auto lg:h-[420px] overflow-hidden bg-[var(--bk-surface-alt)] cursor-pointer group"
            >
              <SafeSpaImg
                src={gallery[0]}
                alt={`${profile.venueName} main interior`}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </button>
            <div className="hidden lg:grid lg:col-span-4 grid-rows-2 gap-3 h-[420px]">
              <button
                type="button"
                onClick={() => setLightboxIdx(Math.min(1, gallery.length - 1))}
                className="overflow-hidden bg-[var(--bk-surface-alt)] cursor-pointer group"
              >
                <SafeSpaImg
                  src={gallery[1] || gallery[0]}
                  alt={`${profile.venueName} treatment room`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </button>
              <button
                type="button"
                onClick={() => setLightboxIdx(Math.min(2, gallery.length - 1))}
                className="overflow-hidden bg-[var(--bk-surface-alt)] cursor-pointer group"
              >
                <SafeSpaImg
                  src={gallery[2] || gallery[0]}
                  alt={`${profile.venueName} lounge area`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setLightboxIdx(0)}
              className="absolute bottom-4 right-4 min-h-[38px] px-4 rounded-full bg-[var(--bk-surface)] hover:opacity-95 border border-[var(--bk-border)] shadow-sm text-xs font-semibold text-[var(--bk-ink)] cursor-pointer"
            >
              See all {gallery.length} photos
            </button>
          </div>

          {/* 2-Column Content Split: Left Menu / Team / Reviews / About | Right Sticky Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-8 space-y-14 min-w-0">
              {/* SERVICES */}
              <section id="bk-services" className="space-y-6 scroll-mt-24">
                <h2 className="font-[var(--bk-display)] text-2xl sm:text-3xl font-bold text-[var(--bk-ink)]">
                  Services
                </h2>

                {services.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[var(--bk-border)] p-8 text-center text-sm text-[var(--bk-muted)]">
                    No bookable services have been published yet. Add services from your Back Office Bookings tab.
                  </div>
                ) : (
                  <>
                    {/* Category Tabs */}
                    <div
                      role="tablist"
                      aria-label="Service categories"
                      className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]"
                    >
                      {categories.map(cat => {
                        const active = cat === selectedCategory;
                        return (
                          <button
                            key={cat}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setSelectedCategory(cat)}
                            className={`min-h-[38px] px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                              active
                                ? 'bg-[var(--bk-accent)] text-[var(--bk-accent-text)]'
                                : 'bg-transparent text-[var(--bk-muted)] hover:bg-[var(--bk-surface-alt)] hover:text-[var(--bk-ink)]'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>

                    {/* Service List */}
                    <div className="space-y-3">
                      {visibleServices.map(svc => {
                        const added = selectedServiceIds.includes(svc.id);
                        return (
                          <div
                            key={svc.id}
                            className={`rounded-2xl border p-5 flex items-center justify-between gap-4 transition-colors ${
                              added
                                ? 'border-[var(--bk-accent)] bg-[var(--bk-surface-alt)]'
                                : 'border-[var(--bk-border)] hover:border-[var(--bk-accent)]/60 bg-[var(--bk-surface)]'
                            }`}
                          >
                            <div className="space-y-1.5 min-w-0">
                              <div className="font-semibold text-base text-[var(--bk-ink)] leading-snug">
                                {svc.name}
                              </div>
                              <div className="text-xs text-[var(--bk-muted)] tabular-nums">
                                {formatDuration(svc.durationMinutes)}
                                {svc.category && (
                                  <>
                                    <span aria-hidden="true"> · </span>
                                    <span>{svc.category}</span>
                                  </>
                                )}
                              </div>
                              {svc.description && (
                                <p className="text-xs sm:text-sm text-[var(--bk-muted)] leading-relaxed max-w-xl">
                                  {svc.description}
                                </p>
                              )}
                              <div className="pt-1 text-sm font-bold text-[var(--bk-ink)] tabular-nums">
                                {formatBookingPrice(svc.price, profile.currency)}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleService(svc.id)}
                              aria-pressed={added}
                              aria-label={added ? `Remove ${svc.name}` : `Add ${svc.name}`}
                              className={`min-h-[40px] min-w-[78px] px-4 rounded-full border text-xs font-semibold shrink-0 cursor-pointer transition-colors inline-flex items-center justify-center gap-1 ${
                                added
                                  ? 'border-[var(--bk-accent)] bg-[var(--bk-accent)] text-[var(--bk-accent-text)]'
                                  : 'border-[var(--bk-border)] bg-[var(--bk-surface)] hover:border-[var(--bk-accent)] text-[var(--bk-ink)]'
                              }`}
                            >
                              {added ? (
                                <>
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Added</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Book</span>
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => openBookingStep('services')}
                      className="min-h-[42px] px-5 rounded-full border border-[var(--bk-border)] hover:border-[var(--bk-accent)] text-sm font-semibold text-[var(--bk-ink)] cursor-pointer transition-colors"
                    >
                      See all {services.length} services
                    </button>
                  </>
                )}
              </section>

              {/* TEAM */}
              {staff.length > 0 && (
                <section id="bk-team" className="space-y-6 pt-6 border-t border-[var(--bk-border)] scroll-mt-24">
                  <h2 className="font-[var(--bk-display)] text-2xl sm:text-3xl font-bold text-[var(--bk-ink)]">
                    Team
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                    {staff.map(member => (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => {
                          setSelectedStaffId(member.id);
                          openBookingStep(selectedServices.length > 0 ? 'datetime' : 'services');
                        }}
                        className="group text-center flex flex-col items-center gap-2.5 p-3 rounded-2xl hover:bg-[var(--bk-surface-alt)] transition-colors cursor-pointer"
                      >
                        <div className="relative w-24 h-24 rounded-full overflow-hidden bg-[var(--bk-surface-alt)] border border-[var(--bk-border)]">
                          {member.avatarUrl ? (
                            <SafeSpaImg
                              src={member.avatarUrl}
                              alt={member.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[var(--bk-muted)]">
                              <UserIcon className="w-8 h-8" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div className="space-y-0.5">
                          <div className="text-sm font-bold text-[var(--bk-ink)]">{member.name}</div>
                          {member.role && (
                            <div className="text-xs text-[var(--bk-muted)]">{member.role}</div>
                          )}
                          <div className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--bk-ink)] tabular-nums pt-0.5">
                            <Star className="w-3 h-3 fill-[var(--bk-accent)] text-[var(--bk-accent)]" aria-hidden="true" />
                            <span>{member.rating.toFixed(1)}</span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* REVIEWS (shown on demo showcase) */}
              {!ownerUid && reviews.length > 0 && (
                <section id="bk-reviews" className="space-y-6 pt-6 border-t border-[var(--bk-border)] scroll-mt-24">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h2 className="font-[var(--bk-display)] text-2xl sm:text-3xl font-bold text-[var(--bk-ink)]">
                        Reviews
                      </h2>
                      <div className="flex items-center gap-1.5 mt-1 text-sm text-[var(--bk-muted)]">
                        <span className="inline-flex items-center gap-0.5 text-[var(--bk-accent)]">
                          {[1, 2, 3, 4, 5].map(i => (
                            <Star key={i} className="w-4 h-4 fill-current" aria-hidden="true" />
                          ))}
                        </span>
                        <strong className="text-[var(--bk-ink)] tabular-nums">{profile.rating.toFixed(1)}</strong>
                        <span className="tabular-nums">({profile.reviewCount} sample reviews)</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {reviews.map(rev => (
                      <article
                        key={rev.id}
                        className="space-y-2.5 pb-5 border-b border-[var(--bk-border)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-[var(--bk-ink)]">{rev.author}</div>
                            <div className="text-xs text-[var(--bk-muted)]">
                              {rev.date} · {rev.service}
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--bk-ink)] tabular-nums">
                            <Star className="w-3 h-3 fill-[var(--bk-accent)] text-[var(--bk-accent)]" aria-hidden="true" />
                            <span>{rev.rating}.0</span>
                          </span>
                        </div>
                        <p className="text-sm text-[var(--bk-muted)] leading-relaxed">{rev.comment}</p>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* ABOUT, HOURS & POLICIES */}
              <section id="bk-about" className="space-y-6 pt-6 border-t border-[var(--bk-border)] scroll-mt-24">
                <h2 className="font-[var(--bk-display)] text-2xl sm:text-3xl font-bold text-[var(--bk-ink)]">
                  About
                </h2>
                {profile.tagline && (
                  <p className="text-sm sm:text-base text-[var(--bk-muted)] leading-relaxed max-w-2xl">
                    {profile.tagline}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-2">
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[var(--bk-ink)]">Opening hours</h3>
                    <ul className="space-y-2 text-sm">
                      {profile.hours.map(row => (
                        <li
                          key={row.day}
                          className={`flex items-center justify-between gap-4 ${
                            row.day === todayName ? 'font-bold text-[var(--bk-ink)]' : 'text-[var(--bk-muted)]'
                          }`}
                        >
                          <span>{row.day}</span>
                          <span className="tabular-nums">
                            {row.closed
                              ? 'Closed'
                              : `${formatHour12(row.open)} – ${formatHour12(row.close)}`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-bold text-[var(--bk-ink)]">Location &amp; Contact</h3>
                      {venueAddressLine && (
                        <p className="text-sm text-[var(--bk-muted)] flex items-start gap-2">
                          <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[var(--bk-muted)]" aria-hidden="true" />
                          <span>{venueAddressLine}</span>
                        </p>
                      )}
                      {profile.phone && (
                        <p className="text-sm text-[var(--bk-muted)] flex items-center gap-2">
                          <Phone className="w-4 h-4 shrink-0 text-[var(--bk-muted)]" aria-hidden="true" />
                          <span>{profile.phone}</span>
                        </p>
                      )}
                    </div>

                    {profile.policy && (
                      <div className="space-y-1.5 pt-2 border-t border-[var(--bk-border)]">
                        <h3 className="text-sm font-bold text-[var(--bk-ink)]">Booking policy</h3>
                        <p className="text-xs sm:text-sm text-[var(--bk-muted)] leading-relaxed">
                          {profile.policy}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </div>

            {/* Right Sticky Summary Card */}
            <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24">{summaryPanel}</aside>
          </div>
        </div>
      )}

      {/* ==================== MULTI-STEP BOOKING FLOW ==================== */}
      {step !== 'venue' && step !== 'done' && (
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-6 pb-28 sm:pb-16 space-y-6">
          {/* Breadcrumb Step Indicator */}
          <nav aria-label="Booking progress" className="flex flex-wrap items-center gap-2 text-xs text-[var(--bk-muted)]">
            {[
              { id: 'services' as const, label: 'Services' },
              ...(staff.length > 0 ? [{ id: 'staff' as const, label: 'Professional' }] : []),
              { id: 'datetime' as const, label: 'Time' },
              { id: 'confirm' as const, label: 'Confirm' }
            ].map((item, idx) => (
              <React.Fragment key={item.id}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 opacity-40" aria-hidden="true" />}
                <button
                  type="button"
                  onClick={() => {
                    if (
                      item.id === 'services' ||
                      (item.id === 'staff' && selectedServices.length > 0) ||
                      (item.id === 'datetime' && selectedServices.length > 0)
                    ) {
                      openBookingStep(item.id);
                    }
                  }}
                  className={`cursor-pointer ${
                    step === item.id ? 'font-bold text-[var(--bk-ink)]' : 'hover:text-[var(--bk-ink)]'
                  }`}
                >
                  {item.label}
                </button>
              </React.Fragment>
            ))}
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-8 space-y-6">
              {/* STEP 1: SELECT SERVICES */}
              {step === 'services' && (
                <div className="space-y-5">
                  <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                    {categories.map(cat => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`min-h-[38px] px-4 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          cat === selectedCategory
                            ? 'bg-[var(--bk-accent)] text-[var(--bk-accent-text)]'
                            : 'text-[var(--bk-muted)] hover:bg-[var(--bk-surface-alt)] hover:text-[var(--bk-ink)]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-3">
                    {visibleServices.map(svc => {
                      const added = selectedServiceIds.includes(svc.id);
                      return (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => toggleService(svc.id)}
                          aria-pressed={added}
                          className={`w-full text-left rounded-2xl border p-5 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                            added
                              ? 'border-[var(--bk-accent)] bg-[var(--bk-surface-alt)]'
                              : 'border-[var(--bk-border)] hover:border-[var(--bk-accent)]/60 bg-[var(--bk-surface)]'
                          }`}
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="font-semibold text-base text-[var(--bk-ink)]">{svc.name}</div>
                            <div className="text-xs text-[var(--bk-muted)] tabular-nums">
                              {formatDuration(svc.durationMinutes)}
                            </div>
                            {svc.description && (
                              <p className="text-xs text-[var(--bk-muted)] line-clamp-2">{svc.description}</p>
                            )}
                            <div className="text-sm font-bold text-[var(--bk-ink)] tabular-nums pt-0.5">
                              {formatBookingPrice(svc.price, profile.currency)}
                            </div>
                          </div>
                          <span
                            className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${
                              added
                                ? 'border-[var(--bk-accent)] bg-[var(--bk-accent)] text-[var(--bk-accent-text)]'
                                : 'border-[var(--bk-border)] text-[var(--bk-ink)]'
                            }`}
                          >
                            {added ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 2: SELECT PROFESSIONAL */}
              {step === 'staff' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStaffId('any');
                      openBookingStep('datetime');
                    }}
                    aria-pressed={selectedStaffId === 'any'}
                    className={`rounded-2xl border p-5 flex items-center gap-4 text-left cursor-pointer transition-colors ${
                      selectedStaffId === 'any'
                        ? 'border-[var(--bk-accent)] bg-[var(--bk-surface-alt)]'
                        : 'border-[var(--bk-border)] bg-[var(--bk-surface)] hover:border-[var(--bk-accent)]/60'
                    }`}
                  >
                    <div className="w-14 h-14 rounded-full bg-[var(--bk-surface-alt)] flex items-center justify-center text-[var(--bk-ink)] shrink-0">
                      <UserIcon className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-[var(--bk-ink)]">Any professional</div>
                      <div className="text-xs text-[var(--bk-muted)]">Maximum availability</div>
                    </div>
                  </button>

                  {staff.map(member => {
                    const active = selectedStaffId === member.id;
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => {
                          setSelectedStaffId(member.id);
                          openBookingStep('datetime');
                        }}
                        aria-pressed={active}
                        className={`rounded-2xl border p-5 flex items-center gap-4 text-left cursor-pointer transition-colors ${
                          active
                            ? 'border-[var(--bk-accent)] bg-[var(--bk-surface-alt)]'
                            : 'border-[var(--bk-border)] bg-[var(--bk-surface)] hover:border-[var(--bk-accent)]/60'
                        }`}
                      >
                        <div className="w-14 h-14 rounded-full overflow-hidden bg-[var(--bk-surface-alt)] shrink-0">
                          {member.avatarUrl ? (
                            <SafeSpaImg
                              src={member.avatarUrl}
                              alt={member.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[var(--bk-muted)]">
                              <UserIcon className="w-6 h-6" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[var(--bk-ink)] truncate">{member.name}</div>
                          {member.role && (
                            <div className="text-xs text-[var(--bk-muted)] truncate">{member.role}</div>
                          )}
                          <div className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--bk-ink)] tabular-nums mt-0.5">
                            <Star className="w-3 h-3 fill-[var(--bk-accent)] text-[var(--bk-accent)]" aria-hidden="true" />
                            <span>{member.rating.toFixed(1)}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* STEP 3: DATE & TIME */}
              {step === 'datetime' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-[var(--bk-display)] text-xl font-bold text-[var(--bk-ink)]">
                      {dateStrip[0]?.month} {new Date(`${dateStrip[0]?.iso}T12:00:00`).getFullYear()}
                    </h2>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={weekOffset === 0}
                        onClick={() => setWeekOffset(w => Math.max(0, w - 1))}
                        aria-label="Previous week"
                        className="w-9 h-9 rounded-full border border-[var(--bk-border)] bg-[var(--bk-surface)] hover:bg-[var(--bk-surface-alt)] disabled:opacity-35 flex items-center justify-center cursor-pointer text-[var(--bk-ink)]"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setWeekOffset(w => w + 1)}
                        aria-label="Next week"
                        className="w-9 h-9 rounded-full border border-[var(--bk-border)] bg-[var(--bk-surface)] hover:bg-[var(--bk-surface-alt)] flex items-center justify-center cursor-pointer text-[var(--bk-ink)]"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* 7-Day Horizontal Date Ribbon */}
                  <div className="grid grid-cols-7 gap-2">
                    {dateStrip.map(d => {
                      const active = d.iso === selectedDateIso;
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          disabled={d.closed}
                          onClick={() => {
                            setSelectedDateIso(d.iso);
                            setSelectedSlot('');
                          }}
                          className={`rounded-2xl py-3 px-1 flex flex-col items-center gap-1 border text-center transition-colors ${
                            d.closed
                              ? 'border-[var(--bk-border)] bg-[var(--bk-surface-alt)] text-[var(--bk-muted)] opacity-45 cursor-not-allowed'
                              : active
                              ? 'border-[var(--bk-accent)] bg-[var(--bk-accent)] text-[var(--bk-accent-text)] cursor-pointer'
                              : 'border-[var(--bk-border)] bg-[var(--bk-surface)] hover:border-[var(--bk-accent)] text-[var(--bk-ink)] cursor-pointer'
                          }`}
                        >
                          <span className="text-[11px] font-medium opacity-80">{d.shortDay}</span>
                          <span className="font-[var(--bk-display)] text-base sm:text-lg font-bold tabular-nums">
                            {d.dayNum}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Time Slots Grouped by Time of Day */}
                  {selectedDayInfo?.closed ? (
                    <div className="rounded-2xl border border-[var(--bk-border)] bg-[var(--bk-surface)] p-8 text-center text-sm text-[var(--bk-muted)]">
                      Closed on {selectedDayInfo.day}. Please choose another day above.
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {[
                        { label: 'Morning', slots: morningSlots },
                        { label: 'Afternoon', slots: afternoonSlots },
                        { label: 'Evening', slots: eveningSlots }
                      ]
                        .filter(g => g.slots.length > 0)
                        .map(group => (
                          <div key={group.label} className="space-y-2.5">
                            <h3 className="text-xs font-semibold text-[var(--bk-muted)]">{group.label}</h3>
                            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                              {group.slots.map(slot => {
                                const active = selectedSlot === slot;
                                return (
                                  <button
                                    key={slot}
                                    type="button"
                                    onClick={() => setSelectedSlot(slot)}
                                    aria-pressed={active}
                                    className={`min-h-[42px] px-2 rounded-xl border text-xs sm:text-sm font-semibold tabular-nums cursor-pointer transition-colors ${
                                      active
                                        ? 'border-[var(--bk-accent)] bg-[var(--bk-accent)] text-[var(--bk-accent-text)]'
                                        : 'border-[var(--bk-border)] bg-[var(--bk-surface)] hover:border-[var(--bk-accent)] text-[var(--bk-ink)]'
                                    }`}
                                  >
                                    {slot}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 4: REVIEW & CONFIRM */}
              {step === 'confirm' && (
                <form
                  id="lynk-booking-confirm-form"
                  onSubmit={e => void handleConfirmBooking(e)}
                  className="rounded-2xl border border-[var(--bk-border)] bg-[var(--bk-surface)] p-6 space-y-5"
                >
                  <div className="space-y-1">
                    <h2 className="font-[var(--bk-display)] text-xl font-bold text-[var(--bk-ink)]">
                      Your details
                    </h2>
                    <p className="text-xs text-[var(--bk-muted)]">
                      We&apos;ll save your reservation and share your booking reference immediately.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="bk-name" className="block text-xs font-semibold text-[var(--bk-ink)]">
                        Full name
                      </label>
                      <input
                        id="bk-name"
                        required
                        type="text"
                        value={custName}
                        onChange={e => setCustName(e.target.value)}
                        placeholder="Adaeze Okonkwo"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bk-bg)] border border-[var(--bk-border)] focus:border-[var(--bk-accent)] focus:outline-none text-sm text-[var(--bk-ink)] placeholder:text-[var(--bk-muted)]/60"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="bk-phone" className="block text-xs font-semibold text-[var(--bk-ink)]">
                        Phone number
                      </label>
                      <input
                        id="bk-phone"
                        type="tel"
                        value={custPhone}
                        onChange={e => setCustPhone(e.target.value)}
                        placeholder="+234 800 000 0000"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bk-bg)] border border-[var(--bk-border)] focus:border-[var(--bk-accent)] focus:outline-none text-sm text-[var(--bk-ink)] placeholder:text-[var(--bk-muted)]/60"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="bk-email" className="block text-xs font-semibold text-[var(--bk-ink)]">
                      Email address
                    </label>
                    <input
                      id="bk-email"
                      required
                      type="email"
                      value={custEmail}
                      onChange={e => setCustEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bk-bg)] border border-[var(--bk-border)] focus:border-[var(--bk-accent)] focus:outline-none text-sm text-[var(--bk-ink)] placeholder:text-[var(--bk-muted)]/60"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="bk-notes" className="block text-xs font-semibold text-[var(--bk-ink)]">
                      Preferences or booking notes (optional)
                    </label>
                    <textarea
                      id="bk-notes"
                      rows={3}
                      value={custNotes}
                      onChange={e => setCustNotes(e.target.value)}
                      placeholder="Pressure preference, allergies, celebration note…"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bk-bg)] border border-[var(--bk-border)] focus:border-[var(--bk-accent)] focus:outline-none text-sm text-[var(--bk-ink)] placeholder:text-[var(--bk-muted)]/60"
                    />
                  </div>

                  {profile.policy && (
                    <div className="rounded-xl bg-[var(--bk-surface-alt)] p-4 space-y-1 text-xs text-[var(--bk-muted)]">
                      <div className="font-semibold text-[var(--bk-ink)]">Cancellation &amp; arrival policy</div>
                      <p className="leading-relaxed">{profile.policy}</p>
                    </div>
                  )}

                  {submitError && (
                    <p role="alert" className={`text-xs font-medium border rounded-xl px-3.5 py-2.5 ${errorBoxCls}`}>
                      {submitError}
                    </p>
                  )}
                </form>
              )}
            </div>

            <aside className="lg:col-span-4 lg:sticky lg:top-24">{summaryPanel}</aside>
          </div>
        </div>
      )}

      {/* ==================== BOOKING CONFIRMED ==================== */}
      {step === 'done' && (
        <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center space-y-6">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${checkCircleCls}`}>
            <Check className="w-8 h-8 stroke-[2.5]" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="font-[var(--bk-display)] text-3xl font-bold text-[var(--bk-ink)]">
              Appointment requested
            </h1>
            <p className="text-sm text-[var(--bk-muted)]">
              Reference <strong className="text-[var(--bk-ink)] tabular-nums">{confirmedRef}</strong> ·{' '}
              {ownerUid
                ? 'Sent straight to the venue team.'
                : 'Demo preview reservation (not saved to a live venue).'}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--bk-border)] bg-[var(--bk-surface)] p-6 text-left space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[var(--bk-muted)]">Venue</span>
              <span className="font-semibold text-[var(--bk-ink)] text-right">{profile.venueName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[var(--bk-muted)]">Services</span>
              <span className="font-semibold text-[var(--bk-ink)] text-right">
                {selectedServices.map(s => s.name).join(', ')}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[var(--bk-muted)]">Professional</span>
              <span className="font-semibold text-[var(--bk-ink)]">
                {selectedStaff ? selectedStaff.name : 'Any professional'}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[var(--bk-muted)]">Date &amp; time</span>
              <span className="font-semibold text-[var(--bk-ink)] text-right">
                {formattedSelectedDate} · {selectedSlot}
              </span>
            </div>
            <div className="flex justify-between gap-4 pt-3 border-t border-[var(--bk-border)]">
              <span className="font-bold text-[var(--bk-ink)]">Total ({formatDuration(totalDuration)})</span>
              <span className="font-extrabold text-[var(--bk-ink)] tabular-nums">
                {formatBookingPrice(totalPrice, profile.currency)}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                downloadIcsInvite({
                  bookingRef: confirmedRef,
                  venueName: profile.venueName,
                  address: venueAddressLine,
                  serviceNames: selectedServices.map(s => s.name).join(', '),
                  date: selectedDateIso,
                  timeSlot: selectedSlot,
                  durationMinutes: totalDuration
                })
              }
              className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-6 rounded-full border border-[var(--bk-border)] bg-[var(--bk-surface)] hover:border-[var(--bk-accent)] text-sm font-semibold text-[var(--bk-ink)] cursor-pointer"
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>Add to calendar</span>
            </button>
            <button
              type="button"
              onClick={resetBooking}
              className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-6 rounded-full bg-[var(--bk-accent)] hover:opacity-90 text-sm font-semibold text-[var(--bk-accent-text)] cursor-pointer"
            >
              <span>Back to venue</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== MOBILE STICKY BOTTOM ACTION BAR ==================== */}
      {step !== 'done' && (
        <div
          style={{ backgroundColor: 'var(--bk-header)' }}
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 backdrop-blur-md border-t border-[var(--bk-border)] px-4 py-3 flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            {selectedServices.length > 0 ? (
              <>
                <div className="text-sm font-extrabold text-[var(--bk-ink)] tabular-nums">
                  {formatBookingPrice(totalPrice, profile.currency)}
                </div>
                <div className="text-xs text-[var(--bk-muted)] truncate tabular-nums">
                  {selectedServices.length} service{selectedServices.length > 1 ? 's' : ''} ·{' '}
                  {formatDuration(totalDuration)}
                </div>
              </>
            ) : (
              <div className="text-xs text-[var(--bk-muted)]">
                {services.length} services available
              </div>
            )}
          </div>
          {step === 'confirm' ? (
            <button
              type="submit"
              form="lynk-booking-confirm-form"
              disabled={submitting}
              className="min-h-[42px] px-5 rounded-full bg-[var(--bk-accent)] text-sm font-semibold text-[var(--bk-accent-text)] shrink-0"
            >
              {submitting ? 'Confirming…' : 'Confirm'}
            </button>
          ) : (
            <button
              type="button"
              disabled={
                (step === 'services' && selectedServices.length === 0) ||
                (step === 'datetime' && !selectedSlot)
              }
              onClick={() => {
                if (step === 'venue') openBookingStep(selectedServices.length > 0 ? 'staff' : 'services');
                else if (step === 'services') openBookingStep(staff.length > 0 ? 'staff' : 'datetime');
                else if (step === 'staff') openBookingStep('datetime');
                else if (step === 'datetime') openBookingStep('confirm');
              }}
              className="min-h-[42px] px-5 rounded-full bg-[var(--bk-accent)] disabled:opacity-40 text-sm font-semibold text-[var(--bk-accent-text)] shrink-0"
            >
              {step === 'venue' && selectedServices.length === 0 ? 'Book now' : 'Continue'}
            </button>
          )}
        </div>
      )}

      {/* ==================== PHOTO LIGHTBOX ==================== */}
      {lightboxIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Venue photo gallery"
          className="fixed inset-0 z-[100] bg-black/92 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close gallery"
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() =>
              setLightboxIdx(i =>
                i === null ? null : (i - 1 + gallery.length) % gallery.length
              )
            }
            aria-label="Previous photo"
            className="absolute left-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          {gallery[lightboxIdx]?.trim() ? (
            <img
              src={gallery[lightboxIdx].trim()}
              alt={`${profile.venueName} photo ${lightboxIdx + 1}`}
              referrerPolicy="no-referrer"
              className="max-h-[82vh] max-w-[90vw] object-contain rounded-xl"
            />
          ) : null}
          <button
            type="button"
            onClick={() =>
              setLightboxIdx(i => (i === null ? null : (i + 1) % gallery.length))
            }
            aria-label="Next photo"
            className="absolute right-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="absolute bottom-5 text-xs text-white/80 tabular-nums">
            {lightboxIdx + 1} / {gallery.length}
          </div>
        </div>
      )}
    </div>
  );
}
