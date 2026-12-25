/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export type SaasPlanTier = 'free' | 'pro' | 'agency';
export type SaasUserStatus = 'active' | 'trial' | 'suspended';
export type SaasAuthProvider = 'google' | 'password' | 'manual';
export type AuditTargetType = 'user' | 'plan' | 'settings' | 'submission' | 'order' | 'product';

export interface SaasUserRecord {
  uid: string;
  displayName: string;
  email: string;
  authProvider: SaasAuthProvider;
  plan: SaasPlanTier;
  status: SaasUserStatus;
  handle: string;
  mrr: number;
  notes: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface SaasPlanRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceMonthly: number;
  priceYearly: number;
  maxLinks: number;
  customBranding: boolean;
  qrExports: boolean;
  active: boolean;
  features: string[];
  updatedAt: Date | null;
  updatedBy: string;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: AuditTargetType;
  targetId: string;
  summary: string;
  createdAt: Date | null;
}

export interface SaasSettingsRecord {
  allowSignups: boolean;
  maintenanceMode: boolean;
  defaultPlan: SaasPlanTier;
  trialDays: number;
  supportEmail: string;
  announcement: string;
  updatedAt: Date | null;
  updatedBy: string;
}

export interface SaasSubmissionItem {
  id: string;
  kind: 'lead' | 'booking' | 'newsletter';
  name: string;
  email: string;
  detail: string;
  meta: string;
  sourceBlockId: string;
  createdAt: Date | null;
}

export const DEFAULT_SAAS_SETTINGS: SaasSettingsRecord = {
  allowSignups: true,
  maintenanceMode: false,
  defaultPlan: 'free',
  trialDays: 14,
  supportEmail: 'support@lynk.bio',
  announcement: '',
  updatedAt: null,
  updatedBy: ''
};

export const DEFAULT_SAAS_PLANS: Array<Omit<SaasPlanRecord, 'updatedAt' | 'updatedBy'>> = [
  {
    id: 'free',
    name: 'Free',
    slug: 'free',
    description: 'Core link in bio page with ready layouts and built-in QR code exports.',
    priceMonthly: 0,
    priceYearly: 0,
    maxLinks: 12,
    customBranding: false,
    qrExports: true,
    active: true,
    features: [
      'Link in bio page with all layouts',
      'Action links & social icons',
      'PNG & SVG QR code downloads',
      'Google & email sign-in'
    ]
  },
  {
    id: 'pro',
    name: 'Pro',
    slug: 'pro',
    description: 'For creators and solo businesses adding custom logo and matched brand themes.',
    priceMonthly: 12,
    priceYearly: 115,
    maxLinks: 50,
    customBranding: true,
    qrExports: true,
    active: true,
    features: [
      'Everything in Free',
      'Custom logo on Website & Offers',
      'Automatic logo color theme matching',
      'Full Offers & lead inbox access'
    ]
  },
  {
    id: 'agency',
    name: 'Agency',
    slug: 'agency',
    description: 'High-volume plan for teams managing multiple offers, bookings, and campaigns.',
    priceMonthly: 39,
    priceYearly: 370,
    maxLinks: 250,
    customBranding: true,
    qrExports: true,
    active: true,
    features: [
      'Everything in Pro',
      'Up to 250 links & blocks',
      'Priority onboarding & support',
      'Team workspace controls'
    ]
  }
];

export function firestoreTimestampToDate(value: unknown): Date | null {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate();
  }
  return null;
}

export function sanitizeId(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  return clean || `rec-${Date.now()}`;
}

export async function recordAuditLog(params: {
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: AuditTargetType;
  targetId: string;
  summary: string;
}): Promise<void> {
  if (!params.actorUid || !params.actorEmail) return;
  try {
    await addDoc(collection(db, 'adminAuditLogs'), {
      actorUid: params.actorUid,
      actorEmail: params.actorEmail,
      action: params.action.slice(0, 60),
      targetType: params.targetType,
      targetId: params.targetId.slice(0, 128) || 'unknown',
      summary: params.summary.slice(0, 240),
      createdAt: serverTimestamp()
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, 'adminAuditLogs');
    } catch {
      // Never block primary CRUD feedback if audit logging encounters a transient failure
    }
  }
}

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (value: string | number) => {
    const str = String(value ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map(r => r.map(escapeCell).join(','))].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
