/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle,
  Clock,
  Edit3,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Star,
  Trash2,
  User as UserIcon,
  Users,
  X
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch
} from 'firebase/firestore';
import { db } from './firebase';
import {
  AppointmentRecord,
  AppointmentStatus,
  BOOKING_CURRENCIES,
  BOOKING_THEMES,
  BookingCurrency,
  BookingProfile,
  BookingService,
  BookingStaffMember,
  BookingThemeId,
  DEFAULT_BOOKING_PROFILE,
  DEFAULT_OPENING_HOURS,
  HEALTH_SPECIALTY_PACKS,
  HealthSpecialtyId,
  OpeningHourDay,
  formatBookingPrice,
  formatDuration
} from './bookingTypes';

interface BackOfficeBookingsSectionProps {
  ownerUid: string;
  actorUid: string;
  savedHandle: string;
  bookingEnabled: boolean;
  savingToggle: boolean;
  onToggleBookingEnabled: (next: boolean) => void;
  onPreviewLivePage?: () => void;
}

type BookingSubTab = 'appointments' | 'services' | 'team' | 'venue';

const cardCls = 'rounded-2xl bg-[#0e0e14] border border-white/[0.08] p-5 space-y-4';
const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-[#07070b] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#5f5f6d] transition-colors';
const labelCls = 'block text-xs font-medium text-[#b4b4c0] mb-1.5';

const STATUS_META: Record<AppointmentStatus, { label: string; cls: string }> = {
  pending: {
    label: 'Pending',
    cls: 'bg-amber-500/15 border-amber-500/35 text-amber-200'
  },
  confirmed: {
    label: 'Confirmed',
    cls: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
  },
  completed: {
    label: 'Completed',
    cls: 'bg-sky-500/15 border-sky-500/35 text-sky-200'
  },
  cancelled: {
    label: 'Cancelled',
    cls: 'bg-red-500/15 border-red-500/35 text-red-200'
  }
};

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);
}

export default function BackOfficeBookingsSection({
  ownerUid,
  actorUid,
  savedHandle,
  bookingEnabled,
  savingToggle,
  onToggleBookingEnabled,
  onPreviewLivePage
}: BackOfficeBookingsSectionProps) {
  const [subTab, setSubTab] = useState<BookingSubTab>('appointments');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [profile, setProfile] = useState<BookingProfile>(DEFAULT_BOOKING_PROFILE);
  const [services, setServices] = useState<BookingService[]>([]);
  const [staff, setStaff] = useState<BookingStaffMember[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);

  const [savingProfile, setSavingProfile] = useState(false);
  const [loadingStarter, setLoadingStarter] = useState<HealthSpecialtyId | null>(null);
  const [galleryDraft, setGalleryDraft] = useState(DEFAULT_BOOKING_PROFILE.galleryUrls.join('\n'));

  // Appointments inbox filter & selection
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [updatingApptId, setUpdatingApptId] = useState<string | null>(null);
  const [adminNotesDraft, setAdminNotesDraft] = useState<Record<string, string>>({});

  // Service editor state
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [serviceForm, setServiceForm] = useState<{
    name: string;
    category: string;
    description: string;
    durationMinutes: string;
    price: string;
    featured: boolean;
    active: boolean;
  }>({
    name: '',
    category: 'Massages',
    description: '',
    durationMinutes: '60',
    price: '90000',
    featured: false,
    active: true
  });
  const [savingService, setSavingService] = useState(false);

  // Staff editor state
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [staffForm, setStaffForm] = useState<{
    name: string;
    role: string;
    avatarUrl: string;
    rating: string;
    active: boolean;
  }>({
    name: '',
    role: '',
    avatarUrl: '',
    rating: '4.9',
    active: true
  });
  const [savingStaff, setSavingStaff] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [profileSnap, servicesSnap, staffSnap, apptsSnap] = await Promise.all([
        getDoc(doc(db, 'userPages', ownerUid, 'settings', 'booking')),
        getDocs(query(collection(db, 'userPages', ownerUid, 'bookingServices'), limit(60))),
        getDocs(query(collection(db, 'userPages', ownerUid, 'bookingStaff'), limit(30))),
        getDocs(
          query(
            collection(db, 'userPages', ownerUid, 'appointments'),
            orderBy('createdAt', 'desc'),
            limit(100)
          )
        )
      ]);

      if (profileSnap.exists()) {
        const d = profileSnap.data() as Partial<BookingProfile>;
        const nextGallery = Array.isArray(d.galleryUrls)
          ? d.galleryUrls.filter((u): u is string => typeof u === 'string').slice(0, 6)
          : DEFAULT_BOOKING_PROFILE.galleryUrls;
        const nextHours = Array.isArray(d.hours) && d.hours.length === 7
          ? (d.hours as OpeningHourDay[])
          : DEFAULT_OPENING_HOURS;
        const validThemeId = BOOKING_THEMES.some(t => t.id === d.themeId)
          ? (d.themeId as BookingThemeId)
          : 'linen';
        setProfile({
          venueName: typeof d.venueName === 'string' && d.venueName ? d.venueName : DEFAULT_BOOKING_PROFILE.venueName,
          tagline: typeof d.tagline === 'string' ? d.tagline : DEFAULT_BOOKING_PROFILE.tagline,
          address: typeof d.address === 'string' ? d.address : DEFAULT_BOOKING_PROFILE.address,
          city: typeof d.city === 'string' ? d.city : DEFAULT_BOOKING_PROFILE.city,
          phone: typeof d.phone === 'string' ? d.phone : DEFAULT_BOOKING_PROFILE.phone,
          currency: BOOKING_CURRENCIES.some(c => c.code === d.currency)
            ? (d.currency as BookingCurrency)
            : DEFAULT_BOOKING_PROFILE.currency,
          rating: typeof d.rating === 'number' ? d.rating : DEFAULT_BOOKING_PROFILE.rating,
          reviewCount: typeof d.reviewCount === 'number' ? d.reviewCount : DEFAULT_BOOKING_PROFILE.reviewCount,
          policy: typeof d.policy === 'string' ? d.policy : DEFAULT_BOOKING_PROFILE.policy,
          depositNote: typeof d.depositNote === 'string' ? d.depositNote : DEFAULT_BOOKING_PROFILE.depositNote,
          themeId: validThemeId,
          galleryUrls: nextGallery,
          hours: nextHours
        });
        setGalleryDraft(nextGallery.join('\n'));
      }

      setServices(
        servicesSnap.docs.map(snap => {
          const s = snap.data() as Partial<BookingService>;
          return {
            id: snap.id,
            name: String(s.name || 'Untitled service'),
            category: String(s.category || 'Services'),
            description: String(s.description || ''),
            durationMinutes: Number(s.durationMinutes || 60),
            price: Number(s.price || 0),
            featured: Boolean(s.featured),
            active: s.active !== false
          };
        })
      );

      setStaff(
        staffSnap.docs.map(snap => {
          const m = snap.data() as Partial<BookingStaffMember>;
          return {
            id: snap.id,
            name: String(m.name || 'Team member'),
            role: String(m.role || ''),
            avatarUrl: String(m.avatarUrl || ''),
            rating: Number(m.rating ?? 4.9),
            active: m.active !== false
          };
        })
      );

      const loadedAppts: AppointmentRecord[] = apptsSnap.docs.map(snap => {
        const a = snap.data() as Record<string, unknown>;
        const ts = a.createdAt as { toDate?: () => Date } | undefined;
        return {
          id: snap.id,
          bookingRef: String(a.bookingRef || snap.id.slice(0, 8)),
          customerName: String(a.customerName || 'Guest'),
          customerEmail: String(a.customerEmail || ''),
          customerPhone: String(a.customerPhone || ''),
          serviceNames: String(a.serviceNames || ''),
          serviceIds: Array.isArray(a.serviceIds) ? a.serviceIds.map(String) : [],
          staffId: String(a.staffId || ''),
          staffName: String(a.staffName || 'Any professional'),
          date: String(a.date || ''),
          timeSlot: String(a.timeSlot || ''),
          durationMinutes: Number(a.durationMinutes || 60),
          totalPrice: Number(a.totalPrice || 0),
          currency: BOOKING_CURRENCIES.some(c => c.code === a.currency)
            ? (a.currency as BookingCurrency)
            : 'NGN',
          status: (['pending', 'confirmed', 'completed', 'cancelled'].includes(String(a.status))
            ? String(a.status)
            : 'pending') as AppointmentStatus,
          notes: String(a.notes || ''),
          adminNotes: typeof a.adminNotes === 'string' ? a.adminNotes : '',
          createdAt: ts && typeof ts.toDate === 'function' ? ts.toDate() : null
        };
      });
      setAppointments(loadedAppts);
      const draftMap: Record<string, string> = {};
      for (const ap of loadedAppts) {
        draftMap[ap.id] = ap.adminNotes || '';
      }
      setAdminNotesDraft(draftMap);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not load booking data.'
      });
    } finally {
      setLoading(false);
    }
  }, [ownerUid]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const showOk = (text: string) => {
    setNotice({ type: 'ok', text });
  };

  const showErr = (text: string) => {
    setNotice({ type: 'err', text });
  };

  const handleLoadStarterPack = async (specialtyId: HealthSpecialtyId) => {
    const pack = HEALTH_SPECIALTY_PACKS.find(p => p.id === specialtyId);
    if (!pack) return;
    setLoadingStarter(specialtyId);
    setNotice(null);
    try {
      const batch = writeBatch(db);
      const profileRef = doc(db, 'userPages', ownerUid, 'settings', 'booking');
      batch.set(profileRef, {
        venueName: pack.profile.venueName.slice(0, 100),
        tagline: pack.profile.tagline.slice(0, 220),
        address: pack.profile.address.slice(0, 220),
        city: pack.profile.city.slice(0, 80),
        phone: pack.profile.phone.slice(0, 40),
        currency: pack.profile.currency,
        rating: pack.profile.rating,
        reviewCount: pack.profile.reviewCount,
        policy: pack.profile.policy.slice(0, 400),
        depositNote: pack.profile.depositNote.slice(0, 240),
        themeId: pack.themeId,
        galleryUrls: pack.profile.galleryUrls.slice(0, 6),
        hours: pack.profile.hours.slice(0, 7),
        updatedAt: serverTimestamp(),
        updatedBy: actorUid
      });

      for (const svc of pack.services) {
        batch.set(doc(db, 'userPages', ownerUid, 'bookingServices', svc.id), {
          ...svc,
          updatedAt: serverTimestamp(),
          updatedBy: actorUid
        });
      }

      for (const member of pack.staff) {
        batch.set(doc(db, 'userPages', ownerUid, 'bookingStaff', member.id), {
          ...member,
          updatedAt: serverTimestamp(),
          updatedBy: actorUid
        });
      }

      await batch.commit();
      await loadAll();
      if (!bookingEnabled) {
        onToggleBookingEnabled(true);
      }
      showOk(
        `Loaded ${pack.label} starter pack (${pack.services.length} services, ${pack.staff.length} team members, matching organic theme). Customize anything below.`
      );
    } catch (err) {
      showErr(err instanceof Error ? err.message : 'Could not load starter pack.');
    } finally {
      setLoadingStarter(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const venueName = profile.venueName.trim();
    if (!venueName) {
      showErr('Please enter a venue or studio name.');
      return;
    }

    const parsedGallery = galleryDraft
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean)
      .slice(0, 6);

    if (parsedGallery.some(url => url.startsWith('data:'))) {
      showErr('Use hosted image URLs (https://...) for gallery photos instead of pasted base64 data.');
      return;
    }
    if (parsedGallery.some(url => url.length > 2000)) {
      showErr('Each gallery image URL must be 2,000 characters or fewer.');
      return;
    }

    setSavingProfile(true);
    try {
      await setDoc(doc(db, 'userPages', ownerUid, 'settings', 'booking'), {
        venueName: venueName.slice(0, 100),
        tagline: profile.tagline.trim().slice(0, 220),
        address: profile.address.trim().slice(0, 220),
        city: profile.city.trim().slice(0, 80),
        phone: profile.phone.trim().slice(0, 40),
        currency: profile.currency,
        rating: Math.min(5, Math.max(0, Number(profile.rating) || 0)),
        reviewCount: Math.min(100000, Math.max(0, Math.round(Number(profile.reviewCount) || 0))),
        policy: profile.policy.trim().slice(0, 400),
        depositNote: profile.depositNote.trim().slice(0, 240),
        themeId: BOOKING_THEMES.some(t => t.id === profile.themeId) ? profile.themeId : 'linen',
        galleryUrls: parsedGallery,
        hours: profile.hours.slice(0, 7),
        updatedAt: serverTimestamp(),
        updatedBy: actorUid
      });
      setProfile(prev => ({ ...prev, galleryUrls: parsedGallery }));
      showOk('Venue profile, organic theme, and opening hours saved.');
    } catch (err) {
      showErr(err instanceof Error ? err.message : 'Could not save venue profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const startEditService = (svc: BookingService) => {
    setEditingServiceId(svc.id);
    setServiceForm({
      name: svc.name,
      category: svc.category,
      description: svc.description,
      durationMinutes: String(svc.durationMinutes),
      price: String(svc.price),
      featured: svc.featured,
      active: svc.active
    });
  };

  const resetServiceForm = () => {
    setEditingServiceId(null);
    setServiceForm({
      name: '',
      category: 'Massages',
      description: '',
      durationMinutes: '60',
      price: '90000',
      featured: false,
      active: true
    });
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const name = serviceForm.name.trim();
    const category = serviceForm.category.trim();
    if (!name || !category) {
      showErr('Service name and category are required.');
      return;
    }
    const durationMinutes = Math.min(480, Math.max(5, Math.round(Number(serviceForm.durationMinutes) || 60)));
    const price = Math.min(10000000, Math.max(0, Number(serviceForm.price) || 0));

    setSavingService(true);
    try {
      if (editingServiceId) {
        await updateDoc(doc(db, 'userPages', ownerUid, 'bookingServices', editingServiceId), {
          name: name.slice(0, 100),
          category: category.slice(0, 50),
          description: serviceForm.description.trim().slice(0, 320),
          durationMinutes,
          price,
          featured: serviceForm.featured,
          active: serviceForm.active,
          updatedAt: serverTimestamp(),
          updatedBy: actorUid
        });
        showOk(`Updated "${name}".`);
      } else {
        const id = makeSafeId('svc');
        await setDoc(doc(db, 'userPages', ownerUid, 'bookingServices', id), {
          id,
          name: name.slice(0, 100),
          category: category.slice(0, 50),
          description: serviceForm.description.trim().slice(0, 320),
          durationMinutes,
          price,
          featured: serviceForm.featured,
          active: serviceForm.active,
          updatedAt: serverTimestamp(),
          updatedBy: actorUid
        });
        showOk(`Added "${name}" to your booking menu.`);
      }
      resetServiceForm();
      await loadAll();
    } catch (err) {
      showErr(err instanceof Error ? err.message : 'Could not save service.');
    } finally {
      setSavingService(false);
    }
  };

  const handleDeleteService = async (svc: BookingService) => {
    setNotice(null);
    try {
      await deleteDoc(doc(db, 'userPages', ownerUid, 'bookingServices', svc.id));
      setServices(prev => prev.filter(item => item.id !== svc.id));
      if (editingServiceId === svc.id) resetServiceForm();
      showOk(`Removed "${svc.name}".`);
    } catch (err) {
      showErr(err instanceof Error ? err.message : 'Could not remove service.');
    }
  };

  const startEditStaff = (member: BookingStaffMember) => {
    setEditingStaffId(member.id);
    setStaffForm({
      name: member.name,
      role: member.role,
      avatarUrl: member.avatarUrl,
      rating: String(member.rating),
      active: member.active
    });
  };

  const resetStaffForm = () => {
    setEditingStaffId(null);
    setStaffForm({ name: '', role: '', avatarUrl: '', rating: '4.9', active: true });
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const name = staffForm.name.trim();
    if (!name) {
      showErr('Team member name is required.');
      return;
    }
    const avatarUrl = staffForm.avatarUrl.trim();
    if (avatarUrl.startsWith('data:')) {
      showErr('Use a hosted image URL (https://...) for team avatars instead of base64 data.');
      return;
    }
    const rating = Math.min(5, Math.max(0, Number(staffForm.rating) || 4.9));

    setSavingStaff(true);
    try {
      if (editingStaffId) {
        await updateDoc(doc(db, 'userPages', ownerUid, 'bookingStaff', editingStaffId), {
          name: name.slice(0, 80),
          role: staffForm.role.trim().slice(0, 80),
          avatarUrl: avatarUrl.slice(0, 2000),
          rating,
          active: staffForm.active,
          updatedAt: serverTimestamp(),
          updatedBy: actorUid
        });
        showOk(`Updated ${name}.`);
      } else {
        const id = makeSafeId('staff');
        await setDoc(doc(db, 'userPages', ownerUid, 'bookingStaff', id), {
          id,
          name: name.slice(0, 80),
          role: staffForm.role.trim().slice(0, 80),
          avatarUrl: avatarUrl.slice(0, 2000),
          rating,
          active: staffForm.active,
          updatedAt: serverTimestamp(),
          updatedBy: actorUid
        });
        showOk(`Added ${name} to your team.`);
      }
      resetStaffForm();
      await loadAll();
    } catch (err) {
      showErr(err instanceof Error ? err.message : 'Could not save team member.');
    } finally {
      setSavingStaff(false);
    }
  };

  const handleDeleteStaff = async (member: BookingStaffMember) => {
    setNotice(null);
    try {
      await deleteDoc(doc(db, 'userPages', ownerUid, 'bookingStaff', member.id));
      setStaff(prev => prev.filter(item => item.id !== member.id));
      if (editingStaffId === member.id) resetStaffForm();
      showOk(`Removed ${member.name}.`);
    } catch (err) {
      showErr(err instanceof Error ? err.message : 'Could not remove team member.');
    }
  };

  const handleUpdateAppointment = async (
    appt: AppointmentRecord,
    nextStatus: AppointmentStatus
  ) => {
    setUpdatingApptId(appt.id);
    setNotice(null);
    try {
      const adminNotes = (adminNotesDraft[appt.id] ?? appt.adminNotes ?? '').trim().slice(0, 500);
      await updateDoc(doc(db, 'userPages', ownerUid, 'appointments', appt.id), {
        status: nextStatus,
        adminNotes,
        updatedAt: serverTimestamp()
      });
      setAppointments(prev =>
        prev.map(item =>
          item.id === appt.id ? { ...item, status: nextStatus, adminNotes } : item
        )
      );
      showOk(`Appointment ${appt.bookingRef} marked ${nextStatus}.`);
    } catch (err) {
      showErr(err instanceof Error ? err.message : 'Could not update appointment.');
    } finally {
      setUpdatingApptId(null);
    }
  };

  const handleDeleteAppointment = async (appt: AppointmentRecord) => {
    setUpdatingApptId(appt.id);
    setNotice(null);
    try {
      await deleteDoc(doc(db, 'userPages', ownerUid, 'appointments', appt.id));
      setAppointments(prev => prev.filter(item => item.id !== appt.id));
      showOk(`Deleted ${appt.bookingRef}.`);
    } catch (err) {
      showErr(err instanceof Error ? err.message : 'Could not delete appointment.');
    } finally {
      setUpdatingApptId(null);
    }
  };

  const filteredAppointments = useMemo(() => {
    if (statusFilter === 'all') return appointments;
    return appointments.filter(a => a.status === statusFilter);
  }, [appointments, statusFilter]);

  const counts = useMemo(() => {
    return {
      total: appointments.length,
      pending: appointments.filter(a => a.status === 'pending').length,
      confirmed: appointments.filter(a => a.status === 'confirmed').length
    };
  }, [appointments]);

  const groupedServices = useMemo(() => {
    const map = new Map<string, BookingService[]>();
    for (const svc of services) {
      const key = svc.category || 'Services';
      const arr = map.get(key) || [];
      arr.push(svc);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [services]);

  const updateHourDay = (idx: number, patch: Partial<OpeningHourDay>) => {
    setProfile(prev => ({
      ...prev,
      hours: prev.hours.map((d, i) => (i === idx ? { ...d, ...patch } : d))
    }));
  };

  return (
    <div className="space-y-5">
      {/* Visibility toggle & quick actions */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
              Online Booking Page
            </h2>
            <p className="text-xs text-[#9a9aa6]">
              Show a <strong className="text-white">Book</strong> tab on your public page (/{savedHandle}) with services, team picker, live date/time slots, and instant calendar invites.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {onPreviewLivePage && bookingEnabled && (
              <button
                type="button"
                onClick={onPreviewLivePage}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/[0.12] text-xs font-semibold text-[#dfdfe8] hover:text-white hover:border-white/25 cursor-pointer transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Preview booking page</span>
              </button>
            )}
            <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer select-none">
              <input
                type="checkbox"
                checked={bookingEnabled}
                disabled={savingToggle}
                onChange={e => onToggleBookingEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#ff1717] rounded cursor-pointer"
              />
              <span>{bookingEnabled ? 'Booking enabled' : 'Booking hidden'}</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/[0.07]">
          <div className="rounded-xl bg-[#07070b] border border-white/[0.06] p-3">
            <div className="text-[11px] text-[#8a8a96]">Total bookings</div>
            <div className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-white tabular-nums mt-0.5">
              {counts.total}
            </div>
          </div>
          <div className="rounded-xl bg-[#07070b] border border-white/[0.06] p-3">
            <div className="text-[11px] text-[#8a8a96]">Pending</div>
            <div className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-amber-300 tabular-nums mt-0.5">
              {counts.pending}
            </div>
          </div>
          <div className="rounded-xl bg-[#07070b] border border-white/[0.06] p-3">
            <div className="text-[11px] text-[#8a8a96]">Services</div>
            <div className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-white tabular-nums mt-0.5">
              {services.length}
            </div>
          </div>
          <div className="rounded-xl bg-[#07070b] border border-white/[0.06] p-3">
            <div className="text-[11px] text-[#8a8a96]">Team</div>
            <div className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-white tabular-nums mt-0.5">
              {staff.length}
            </div>
          </div>
        </div>

        {services.length === 0 && !loading && (
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.09] p-4 space-y-3">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#ffcc00]" aria-hidden="true" />
                <span>Start fast with a Health &amp; Beauty starter pack</span>
              </div>
              <p className="text-xs text-[#9a9aa6]">
                Load curated services, sample specialists, opening hours, and a matching organic theme in one click. Edit or remove anything afterward.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {HEALTH_SPECIALTY_PACKS.map(pack => {
                const packTheme = BOOKING_THEMES.find(t => t.id === pack.themeId);
                const busy = loadingStarter === pack.id;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    disabled={loadingStarter !== null}
                    onClick={() => void handleLoadStarterPack(pack.id)}
                    className="rounded-xl bg-[#07070b] hover:bg-white/[0.08] border border-white/[0.1] hover:border-white/30 p-2.5 text-left transition-colors cursor-pointer disabled:opacity-50 space-y-1.5"
                  >
                    <span className="flex items-center gap-1.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/20"
                        style={{
                          background: packTheme
                            ? `linear-gradient(135deg, ${packTheme.bg} 48%, ${packTheme.accent} 48%)`
                            : '#4a5a44'
                        }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-white truncate">
                        {busy ? 'Loading…' : pack.shortLabel}
                      </span>
                    </span>
                    <span className="block text-[10px] text-[#8a8a96] tabular-nums">
                      {pack.services.length} services
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {notice && (
        <div
          role={notice.type === 'err' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-2 ${
            notice.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
              : 'bg-red-500/10 border-red-500/35 text-red-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {notice.type === 'ok' ? (
              <CheckCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{notice.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Booking manager sections"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0e0e14] border border-white/[0.08]"
        >
          {(
            [
              { id: 'appointments', label: 'Appointments', icon: Calendar },
              { id: 'services', label: 'Services', icon: Clock },
              { id: 'team', label: 'Team', icon: Users },
              { id: 'venue', label: 'Venue & Hours', icon: MapPin }
            ] as const
          ).map(tab => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#0a0a0f]'
                    : 'text-[#a8a8b6] hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/[0.1] text-xs font-medium text-[#c8c8d4] hover:text-white hover:border-white/25 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {loading ? (
        <div className={`${cardCls} py-12 flex items-center justify-center gap-2 text-xs text-[#9a9aa6]`}>
          <div className="w-5 h-5 rounded-full border-2 border-white/15 border-t-[#ff1717] animate-spin" />
          <span>Loading booking workspace…</span>
        </div>
      ) : subTab === 'appointments' ? (
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
              Appointments inbox
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold capitalize cursor-pointer border transition-colors ${
                    statusFilter === st
                      ? 'bg-white text-[#0a0a0f] border-white'
                      : 'bg-[#07070b] text-[#a8a8b6] border-white/[0.08] hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.1] py-12 px-4 text-center space-y-1.5">
              <Calendar className="w-6 h-6 text-[#6f6f7d] mx-auto" aria-hidden="true" />
              <div className="text-sm font-semibold text-white">
                No {statusFilter === 'all' ? '' : `${statusFilter} `}appointments yet
              </div>
              <p className="text-xs text-[#8a8a96] max-w-sm mx-auto">
                When visitors book from your public Book tab, their reservation details appear here privately.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAppointments.map(appt => {
                const meta = STATUS_META[appt.status];
                const busy = updatingApptId === appt.id;
                return (
                  <div
                    key={appt.id}
                    className="rounded-xl bg-[#07070b] border border-white/[0.08] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-white">
                            {appt.bookingRef}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${meta.cls}`}>
                            {meta.label}
                          </span>
                        </div>
                        <div className="text-sm font-semibold text-white">
                          {appt.customerName} — {appt.serviceNames}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9a9aa6]">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                            {appt.date} · {appt.timeSlot}
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            {formatDuration(appt.durationMinutes)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <UserIcon className="w-3.5 h-3.5" aria-hidden="true" />
                            {appt.staffName || 'Any professional'}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white tabular-nums">
                          {formatBookingPrice(appt.totalPrice, appt.currency)}
                        </div>
                        <div className="text-[11px] text-[#8a8a96]">Pay at venue</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#b4b4c0] pt-2 border-t border-white/[0.06]">
                      <a
                        href={`mailto:${appt.customerEmail}`}
                        className="inline-flex items-center gap-1 hover:text-white transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{appt.customerEmail}</span>
                      </a>
                      {appt.customerPhone && (
                        <a
                          href={`tel:${appt.customerPhone}`}
                          className="inline-flex items-center gap-1 hover:text-white transition-colors tabular-nums"
                        >
                          <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{appt.customerPhone}</span>
                        </a>
                      )}
                    </div>

                    {appt.notes && (
                      <p className="text-xs text-[#c8c8d4] bg-white/[0.03] rounded-lg px-3 py-2 border border-white/[0.06]">
                        Client note: {appt.notes}
                      </p>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center pt-1">
                      <input
                        maxLength={500}
                        placeholder="Private staff note (visible only to you)…"
                        value={adminNotesDraft[appt.id] ?? appt.adminNotes ?? ''}
                        onChange={e =>
                          setAdminNotesDraft(prev => ({ ...prev, [appt.id]: e.target.value }))
                        }
                        className={`${inputCls} md:col-span-6 py-2 text-xs`}
                      />
                      <div className="md:col-span-6 flex flex-wrap items-center justify-end gap-1.5">
                        {appt.status === 'pending' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUpdateAppointment(appt, 'confirmed')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-xs font-semibold text-emerald-200 cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Confirm</span>
                          </button>
                        )}
                        {appt.status !== 'completed' && appt.status !== 'cancelled' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUpdateAppointment(appt, 'completed')}
                            className="px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                          >
                            Complete
                          </button>
                        )}
                        {appt.status !== 'cancelled' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUpdateAppointment(appt, 'cancelled')}
                            className="px-3 py-1.5 rounded-lg border border-white/[0.1] hover:border-red-500/40 text-xs font-medium text-[#b4b4c0] hover:text-red-200 cursor-pointer disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleUpdateAppointment(appt, appt.status)}
                          className="px-2.5 py-1.5 rounded-lg border border-white/[0.1] text-xs text-[#b4b4c0] hover:text-white cursor-pointer disabled:opacity-50"
                          title="Save note"
                        >
                          <Save className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteAppointment(appt)}
                          aria-label={`Delete appointment ${appt.bookingRef}`}
                          className="px-2.5 py-1.5 rounded-lg border border-white/[0.08] text-[#8a8a96] hover:text-red-300 hover:border-red-500/35 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : subTab === 'services' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Add/Edit Service Form */}
          <form onSubmit={e => void handleSaveService(e)} className={`${cardCls} xl:col-span-5`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                {editingServiceId ? 'Edit service' : 'Add service'}
              </h3>
              {editingServiceId && (
                <button
                  type="button"
                  onClick={resetServiceForm}
                  className="text-xs text-[#9a9aa6] hover:text-white cursor-pointer"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div>
              <label className={labelCls}>Service name</label>
              <input
                required
                maxLength={100}
                value={serviceForm.name}
                onChange={e => setServiceForm(p => ({ ...p, name: e.target.value }))}
                placeholder="Deep Tissue Massage"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Category</label>
              <input
                required
                maxLength={50}
                value={serviceForm.category}
                onChange={e => setServiceForm(p => ({ ...p, category: e.target.value }))}
                placeholder="Massages, Facials & Skincare, Packages"
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Duration (minutes)</label>
                <input
                  type="number"
                  min={5}
                  max={480}
                  step={5}
                  value={serviceForm.durationMinutes}
                  onChange={e => setServiceForm(p => ({ ...p, durationMinutes: e.target.value }))}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label className={labelCls}>Price ({profile.currency})</label>
                <input
                  type="number"
                  min={0}
                  max={10000000}
                  value={serviceForm.price}
                  onChange={e => setServiceForm(p => ({ ...p, price: e.target.value }))}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Description</label>
              <textarea
                rows={3}
                maxLength={320}
                value={serviceForm.description}
                onChange={e => setServiceForm(p => ({ ...p, description: e.target.value }))}
                placeholder="Describe what guests experience during this treatment."
                className={inputCls}
              />
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <label className="inline-flex items-center gap-2 text-xs text-[#dfdfe8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={serviceForm.featured}
                  onChange={e => setServiceForm(p => ({ ...p, featured: e.target.checked }))}
                  className="w-4 h-4 accent-[#ff1717]"
                />
                <span>Featured</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-[#dfdfe8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={serviceForm.active}
                  onChange={e => setServiceForm(p => ({ ...p, active: e.target.checked }))}
                  className="w-4 h-4 accent-[#ff1717]"
                />
                <span>Visible on booking page</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={savingService}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            >
              {editingServiceId ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>
                {savingService
                  ? 'Saving…'
                  : editingServiceId
                  ? 'Save changes'
                  : 'Add to service menu'}
              </span>
            </button>
          </form>

          {/* Service List */}
          <div className={`${cardCls} xl:col-span-7`}>
            <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
              Service menu ({services.length})
            </h3>
            {services.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.1] py-10 px-4 text-center space-y-3">
                <p className="text-xs text-[#9a9aa6]">
                  No services added yet. Add one on the left or load the spa starter menu above.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {groupedServices.map(([category, items]) => (
                  <div key={category} className="space-y-2.5">
                    <h4 className="text-xs font-semibold text-[#b4b4c0] uppercase tracking-wider">
                      {category}
                    </h4>
                    <div className="divide-y divide-white/[0.06] rounded-xl bg-[#07070b] border border-white/[0.08]">
                      {items.map(svc => (
                        <div key={svc.id} className="p-3.5 flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-white">{svc.name}</span>
                              {svc.featured && (
                                <span className="text-[10px] font-semibold text-[#ffcc00]">
                                  Featured
                                </span>
                              )}
                              {!svc.active && (
                                <span className="text-[10px] font-semibold text-[#8a8a96]">
                                  Hidden
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#9a9aa6] tabular-nums">
                              {formatDuration(svc.durationMinutes)} ·{' '}
                              <span className="text-white font-semibold">
                                {formatBookingPrice(svc.price, profile.currency)}
                              </span>
                            </div>
                            {svc.description && (
                              <p className="text-xs text-[#8a8a96] line-clamp-2">{svc.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditService(svc)}
                              aria-label={`Edit ${svc.name}`}
                              className="p-2 rounded-lg border border-white/[0.08] text-[#b4b4c0] hover:text-white cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteService(svc)}
                              aria-label={`Delete ${svc.name}`}
                              className="p-2 rounded-lg border border-white/[0.08] text-[#8a8a96] hover:text-red-300 hover:border-red-500/35 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : subTab === 'team' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <form onSubmit={e => void handleSaveStaff(e)} className={`${cardCls} xl:col-span-5`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                {editingStaffId ? 'Edit team member' : 'Add team member'}
              </h3>
              {editingStaffId && (
                <button
                  type="button"
                  onClick={resetStaffForm}
                  className="text-xs text-[#9a9aa6] hover:text-white cursor-pointer"
                >
                  Cancel edit
                </button>
              )}
            </div>
            <div>
              <label className={labelCls}>Full name</label>
              <input
                required
                maxLength={80}
                value={staffForm.name}
                onChange={e => setStaffForm(p => ({ ...p, name: e.target.value }))}
                placeholder="Zainab Bello"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Role / specialty</label>
              <input
                maxLength={80}
                value={staffForm.role}
                onChange={e => setStaffForm(p => ({ ...p, role: e.target.value }))}
                placeholder="Lead Spa Therapist"
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Rating (0–5)</label>
                <input
                  type="number"
                  min={0}
                  max={5}
                  step={0.1}
                  value={staffForm.rating}
                  onChange={e => setStaffForm(p => ({ ...p, rating: e.target.value }))}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div className="flex items-end pb-2.5">
                <label className="inline-flex items-center gap-2 text-xs text-[#dfdfe8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={staffForm.active}
                    onChange={e => setStaffForm(p => ({ ...p, active: e.target.checked }))}
                    className="w-4 h-4 accent-[#ff1717]"
                  />
                  <span>Accepts bookings</span>
                </label>
              </div>
            </div>
            <div>
              <label className={labelCls}>Avatar image URL (optional)</label>
              <input
                maxLength={2000}
                value={staffForm.avatarUrl}
                onChange={e => setStaffForm(p => ({ ...p, avatarUrl: e.target.value }))}
                placeholder="https://..."
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              disabled={savingStaff}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            >
              {editingStaffId ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{savingStaff ? 'Saving…' : editingStaffId ? 'Save member' : 'Add team member'}</span>
            </button>
          </form>

          <div className={`${cardCls} xl:col-span-7`}>
            <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
              Team roster ({staff.length})
            </h3>
            {staff.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.1] py-10 px-4 text-center">
                <p className="text-xs text-[#9a9aa6]">
                  No team members yet. Visitors will still be able to book with &ldquo;Any professional&rdquo;.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {staff.map(member => (
                  <div
                    key={member.id}
                    className="rounded-xl bg-[#07070b] border border-white/[0.08] p-3.5 flex items-center gap-3"
                  >
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-[#181822] border border-white/[0.1] shrink-0 flex items-center justify-center">
                      {member.avatarUrl?.trim() ? (
                        <img
                          src={member.avatarUrl.trim()}
                          alt={member.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-bold text-white">
                          {member.name.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-white truncate">{member.name}</div>
                      <div className="text-xs text-[#9a9aa6] truncate">{member.role || 'Specialist'}</div>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#dfdfe8] mt-0.5 tabular-nums">
                        <Star className="w-3 h-3 text-[#ffcc00] fill-[#ffcc00]" aria-hidden="true" />
                        <span>{member.rating.toFixed(1)}</span>
                        {!member.active && <span className="text-[#8a8a96]">· Hidden</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditStaff(member)}
                        aria-label={`Edit ${member.name}`}
                        className="p-2 rounded-lg border border-white/[0.08] text-[#b4b4c0] hover:text-white cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteStaff(member)}
                        aria-label={`Delete ${member.name}`}
                        className="p-2 rounded-lg border border-white/[0.08] text-[#8a8a96] hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={e => void handleSaveProfile(e)} className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
            <div>
              <h3 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                Venue profile &amp; opening hours
              </h3>
              <p className="text-xs text-[#9a9aa6] mt-0.5">
                These details power your editorial booking header, location section, and available time slots.
              </p>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#0a0a0f] hover:bg-white/90 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{savingProfile ? 'Saving…' : 'Save venue'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Venue name</label>
              <input
                required
                maxLength={100}
                value={profile.venueName}
                onChange={e => setProfile(p => ({ ...p, venueName: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Currency</label>
              <select
                value={profile.currency}
                onChange={e => setProfile(p => ({ ...p, currency: e.target.value as BookingCurrency }))}
                className={inputCls}
              >
                {BOOKING_CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Short description</label>
              <textarea
                rows={2}
                maxLength={220}
                value={profile.tagline}
                onChange={e => setProfile(p => ({ ...p, tagline: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Street address</label>
              <input
                maxLength={220}
                value={profile.address}
                onChange={e => setProfile(p => ({ ...p, address: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>City</label>
              <input
                maxLength={80}
                value={profile.city}
                onChange={e => setProfile(p => ({ ...p, city: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Phone number</label>
              <input
                maxLength={40}
                value={profile.phone}
                onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Payment / deposit note</label>
              <input
                maxLength={240}
                value={profile.depositNote}
                onChange={e => setProfile(p => ({ ...p, depositNote: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Cancellation &amp; arrival policy</label>
              <textarea
                rows={2}
                maxLength={400}
                value={profile.policy}
                onChange={e => setProfile(p => ({ ...p, policy: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelCls}>Gallery photo URLs (one per line, up to 6)</label>
              <textarea
                rows={3}
                value={galleryDraft}
                onChange={e => setGalleryDraft(e.target.value)}
                placeholder="https://example.com/studio-1.jpg"
                className={`${inputCls} font-mono text-xs`}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.07] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
                  Organic booking theme
                </h4>
                <p className="text-[11px] text-[#8a8a96] mt-0.5">
                  Sets the surface palette, accent tone, and editorial typography of your live Book tab.
                </p>
              </div>
              <span className="text-[11px] text-[#b4b4c0] font-medium">
                {BOOKING_THEMES.find(t => t.id === (profile.themeId || 'linen'))?.name}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {BOOKING_THEMES.map(theme => {
                const active = (profile.themeId || 'linen') === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setProfile(p => ({ ...p, themeId: theme.id }))}
                    className={`rounded-xl p-3 border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                      active
                        ? 'border-white bg-white/[0.08]'
                        : 'border-white/[0.08] bg-[#07070b] hover:border-white/25'
                    }`}
                  >
                    <span
                      className="w-8 h-8 rounded-full shrink-0 border border-white/20"
                      style={{
                        background: `linear-gradient(135deg, ${theme.bg} 48%, ${theme.accent} 48%)`
                      }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-white truncate">
                        {theme.name}
                      </span>
                      <span className="block text-[10px] text-[#8a8a96] truncate">
                        {theme.vibe}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.07] space-y-3">
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
              Opening hours
            </h4>
            <div className="space-y-2">
              {profile.hours.map((row, idx) => (
                <div
                  key={row.day}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl bg-[#07070b] border border-white/[0.07] px-3 py-2"
                >
                  <div className="sm:col-span-3 text-xs font-medium text-white">{row.day}</div>
                  <div className="sm:col-span-3">
                    <label className="inline-flex items-center gap-2 text-xs text-[#b4b4c0] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={row.closed}
                        onChange={e => updateHourDay(idx, { closed: e.target.checked })}
                        className="w-3.5 h-3.5 accent-[#ff1717]"
                      />
                      <span>Closed</span>
                    </label>
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="time"
                      disabled={row.closed}
                      value={row.open}
                      onChange={e => updateHourDay(idx, { open: e.target.value })}
                      className={`${inputCls} py-1.5 text-xs tabular-nums disabled:opacity-40`}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="time"
                      disabled={row.closed}
                      value={row.close}
                      onChange={e => updateHourDay(idx, { close: e.target.value })}
                      className={`${inputCls} py-1.5 text-xs tabular-nums disabled:opacity-40`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
