/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X
} from 'lucide-react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, USER_CONSTRAINTS } from './firebase';
import {
  AuditLogRecord,
  AuditTargetType,
  DEFAULT_SAAS_PLANS,
  SaasPlanRecord,
  SaasPlanTier,
  SaasSettingsRecord,
  SaasSubmissionItem,
  SaasUserRecord,
  downloadCsv,
  recordAuditLog,
  sanitizeId
} from './superAdminTypes';

const inputCls =
  'w-full px-3 py-2 rounded-lg bg-[#060609] border border-white/[0.11] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#5c5c6a]';

const labelCls = 'block text-xs font-medium text-[#b4b4c0] mb-1.5';

/* ============================================================
 * PLANS & BILLING CRUD
 * ============================================================ */
export function SuperAdminPlansView({
  plans,
  users,
  actorUid,
  actorEmail,
  onPlansChanged,
  onAuditAdded,
  onNotify
}: {
  plans: SaasPlanRecord[];
  users: SaasUserRecord[];
  actorUid: string;
  actorEmail: string;
  onPlansChanged: (next: SaasPlanRecord[]) => void;
  onAuditAdded: () => void;
  onNotify: (type: 'ok' | 'error', msg: string) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [priceMonthly, setPriceMonthly] = useState('0');
  const [priceYearly, setPriceYearly] = useState('0');
  const [maxLinks, setMaxLinks] = useState('25');
  const [customBranding, setCustomBranding] = useState(false);
  const [qrExports, setQrExports] = useState(true);
  const [active, setActive] = useState(true);
  const [featuresText, setFeaturesText] = useState('');
  const [saving, setSaving] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SaasPlanRecord | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setDescription('');
    setPriceMonthly('19');
    setPriceYearly('180');
    setMaxLinks('50');
    setCustomBranding(true);
    setQrExports(true);
    setActive(true);
    setFeaturesText('Custom logo & theme\nPriority inbox\nPNG & SVG QR codes');
    setModalOpen(true);
  };

  const openEdit = (p: SaasPlanRecord) => {
    setEditingId(p.id);
    setName(p.name);
    setSlug(p.slug);
    setDescription(p.description);
    setPriceMonthly(String(p.priceMonthly));
    setPriceYearly(String(p.priceYearly));
    setMaxLinks(String(p.maxLinks));
    setCustomBranding(p.customBranding);
    setQrExports(p.qrExports);
    setActive(p.active);
    setFeaturesText(p.features.join('\n'));
    setModalOpen(true);
  };

  const handleInitDefaults = async () => {
    setInitializing(true);
    try {
      const created: SaasPlanRecord[] = [];
      for (const tpl of DEFAULT_SAAS_PLANS) {
        await setDoc(doc(db, 'saasPlans', tpl.id), {
          ...tpl,
          updatedAt: serverTimestamp(),
          updatedBy: actorUid
        });
        created.push({
          ...tpl,
          updatedAt: new Date(),
          updatedBy: actorUid
        });
      }
      onPlansChanged(created);
      await recordAuditLog({
        actorUid,
        actorEmail,
        action: 'plan.defaults_created',
        targetType: 'plan',
        targetId: 'default-tiers',
        summary: 'Initialized default Free, Pro, and Agency SaaS plans'
      });
      onAuditAdded();
      onNotify('ok', 'Created Free, Pro, and Agency plans.');
    } catch (err) {
      onNotify('error', 'Could not initialize default plans.');
      try {
        handleFirestoreError(err, OperationType.WRITE, 'saasPlans');
      } catch {
        // Logged
      }
    } finally {
      setInitializing(false);
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().slice(0, 40);
    const cleanSlug = sanitizeId(slug || cleanName).slice(0, 32);
    const planId = editingId || cleanSlug;
    if (!cleanName || !cleanSlug) {
      onNotify('error', 'Plan name and slug are required.');
      return;
    }
    const monthly = Math.min(10000, Math.max(0, Number(priceMonthly) || 0));
    const yearly = Math.min(100000, Math.max(0, Number(priceYearly) || 0));
    const linksCap = Math.min(500, Math.max(1, Math.round(Number(maxLinks) || 12)));
    const features = featuresText
      .split('\n')
      .map(s => s.trim().slice(0, 120))
      .filter(Boolean)
      .slice(0, 12);

    setSaving(true);
    try {
      const payload = {
        id: planId,
        name: cleanName,
        slug: cleanSlug,
        description: description.trim().slice(0, 240),
        priceMonthly: monthly,
        priceYearly: yearly,
        maxLinks: linksCap,
        customBranding,
        qrExports,
        active,
        features,
        updatedAt: serverTimestamp(),
        updatedBy: actorUid
      };
      await setDoc(doc(db, 'saasPlans', planId), payload);

      const record: SaasPlanRecord = {
        ...payload,
        updatedAt: new Date(),
        updatedBy: actorUid
      };
      const exists = plans.some(p => p.id === planId);
      onPlansChanged(exists ? plans.map(p => (p.id === planId ? record : p)) : [...plans, record]);
      await recordAuditLog({
        actorUid,
        actorEmail,
        action: exists ? 'plan.updated' : 'plan.created',
        targetType: 'plan',
        targetId: planId,
        summary: `${exists ? 'Updated' : 'Created'} plan ${cleanName} ($${monthly}/mo)`
      });
      onAuditAdded();
      onNotify('ok', `${exists ? 'Updated' : 'Created'} ${cleanName} plan.`);
      setModalOpen(false);
    } catch (err) {
      onNotify('error', 'Could not save plan.');
      try {
        handleFirestoreError(err, OperationType.WRITE, `saasPlans/${planId}`);
      } catch {
        // Logged
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePlan = async (plan: SaasPlanRecord) => {
    try {
      await deleteDoc(doc(db, 'saasPlans', plan.id));
      onPlansChanged(plans.filter(p => p.id !== plan.id));
      await recordAuditLog({
        actorUid,
        actorEmail,
        action: 'plan.deleted',
        targetType: 'plan',
        targetId: plan.id,
        summary: `Deleted plan ${plan.name}`
      });
      onAuditAdded();
      onNotify('ok', `Deleted ${plan.name} plan.`);
      setDeleteTarget(null);
    } catch (err) {
      onNotify('error', `Could not delete ${plan.name}.`);
      try {
        handleFirestoreError(err, OperationType.DELETE, `saasPlans/${plan.id}`);
      } catch {
        // Logged
      }
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
            Plans &amp; billing tiers
          </h2>
          <p className="text-xs sm:text-sm text-[#9a9aa6] mt-0.5">
            Define subscription pricing, limits, and entitlements for your SaaS catalog.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New plan</span>
        </button>
      </div>

      {plans.length === 0 ? (
        <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] py-14 px-6 text-center space-y-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-white">No SaaS plans configured yet</p>
            <p className="text-xs text-[#8a8a96] max-w-md mx-auto">
              Create your default Free, Pro, and Agency tiers in one click, or build a custom tier.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={initializing}
              onClick={() => void handleInitDefaults()}
              className="px-4 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              {initializing ? 'Creating…' : 'Create default plans'}
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white cursor-pointer"
            >
              Custom plan
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map(plan => {
            const members = users.filter(u => u.plan === plan.slug);
            const planMrr = members.reduce((sum, u) => sum + (u.mrr || 0), 0);
            return (
              <div
                key={plan.id}
                className="rounded-2xl bg-[#0c0c12] border border-white/[0.09] p-6 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold text-white">
                        {plan.name}
                      </h3>
                      <p className="text-xs text-[#8a8a96] mt-0.5">
                        {plan.active ? 'Active' : 'Hidden'} · up to {plan.maxLinks} links
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(plan)}
                        aria-label={`Edit ${plan.name}`}
                        className="p-1.5 rounded-lg text-[#9a9aa6] hover:text-white hover:bg-white/[0.08] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(plan)}
                        aria-label={`Delete ${plan.name}`}
                        className="p-1.5 rounded-lg text-[#9a9aa6] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="font-['Bricolage_Grotesque',sans-serif] text-3xl font-extrabold text-white tabular-nums">
                      ${plan.priceMonthly}
                    </span>
                    <span className="text-xs text-[#8a8a96]">/ month · ${plan.priceYearly}/yr</span>
                  </div>

                  {plan.description && (
                    <p className="text-xs text-[#a1a1ad] leading-relaxed">{plan.description}</p>
                  )}

                  <ul className="space-y-2 text-xs text-[#d4d4df] pt-3 border-t border-white/[0.07]">
                    {plan.features.map(f => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#ff3b3b] shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between text-xs">
                  <span className="text-[#9a9aa6] tabular-nums">
                    {members.length} subscriber{members.length === 1 ? '' : 's'}
                  </span>
                  <span className="font-semibold text-white tabular-nums">
                    ${planMrr.toLocaleString()}/mo
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#0e0e14] border border-white/[0.12] p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-white">
                {editingId ? 'Edit SaaS plan' : 'Create SaaS plan'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close plan modal"
                className="p-1 rounded-lg text-[#8a8a96] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={e => void handleSavePlan(e)} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Plan name</label>
                  <input
                    required
                    maxLength={40}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Pro"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Slug</label>
                  <input
                    required
                    disabled={Boolean(editingId)}
                    maxLength={32}
                    value={slug}
                    onChange={e => setSlug(e.target.value)}
                    placeholder="pro"
                    className={`${inputCls} disabled:opacity-50`}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Short description</label>
                <input
                  maxLength={240}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Best for creators and growing brands."
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={labelCls}>Monthly ($)</label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={priceMonthly}
                    onChange={e => setPriceMonthly(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Yearly ($)</label>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={priceYearly}
                    onChange={e => setPriceYearly(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Max links</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={maxLinks}
                    onChange={e => setMaxLinks(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-5 text-xs text-[#d4d4df]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customBranding}
                    onChange={e => setCustomBranding(e.target.checked)}
                    className="accent-[#ff1717]"
                  />
                  <span>Custom branding</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={qrExports}
                    onChange={e => setQrExports(e.target.checked)}
                    className="accent-[#ff1717]"
                  />
                  <span>QR code exports</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={e => setActive(e.target.checked)}
                    className="accent-[#ff1717]"
                  />
                  <span>Active on pricing</span>
                </label>
              </div>
              <div>
                <label className={labelCls}>Features (one per line, up to 12)</label>
                <textarea
                  rows={4}
                  value={featuresText}
                  onChange={e => setFeaturesText(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#b4b4c0] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0e0e14] border border-red-500/35 p-6 space-y-4">
            <h3 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-white">
              Delete {deleteTarget.name} plan?
            </h3>
            <p className="text-sm text-[#a1a1ad]">
              Existing users remain unchanged, but this tier will be removed from your SaaS plan catalog.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg text-xs text-[#b4b4c0] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDeletePlan(deleteTarget)}
                className="px-4 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer"
              >
                Delete plan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
 * UNIFIED LEADS & INBOX VIEW
 * ============================================================ */
export function SuperAdminInboxView({
  items,
  actorUid,
  actorEmail,
  onItemsChanged,
  onAuditAdded,
  onNotify
}: {
  items: SaasSubmissionItem[];
  actorUid: string;
  actorEmail: string;
  onItemsChanged: (next: SaasSubmissionItem[]) => void;
  onAuditAdded: () => void;
  onNotify: (type: 'ok' | 'error', msg: string) => void;
}) {
  const [tab, setTab] = useState<'all' | 'lead' | 'booking' | 'newsletter'>('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(item => {
      if (tab !== 'all' && item.kind !== tab) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q)
      );
    });
  }, [items, tab, search]);

  const handleDelete = async (item: SaasSubmissionItem) => {
    const collectionName =
      item.kind === 'lead'
        ? 'leadSubmissions'
        : item.kind === 'booking'
        ? 'bookingRequests'
        : 'newsletterSubscribers';
    setBusyId(item.id);
    try {
      await deleteDoc(doc(db, collectionName, item.id));
      onItemsChanged(items.filter(x => !(x.id === item.id && x.kind === item.kind)));
      await recordAuditLog({
        actorUid,
        actorEmail,
        action: 'submission.deleted',
        targetType: 'submission',
        targetId: item.id,
        summary: `Removed ${item.kind} from ${item.email}`
      });
      onAuditAdded();
      onNotify('ok', 'Submission removed.');
    } catch (err) {
      onNotify('error', 'Could not delete submission.');
      try {
        handleFirestoreError(err, OperationType.DELETE, `${collectionName}/${item.id}`);
      } catch {
        // Logged
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
            Leads &amp; inbox
          </h2>
          <p className="text-xs sm:text-sm text-[#9a9aa6] mt-0.5">
            Inquiries, booking requests, newsletter opt-ins, and Pro upgrade requests.
          </p>
        </div>
        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={() =>
            downloadCsv(
              `lynk-inbox-${new Date().toISOString().slice(0, 10)}.csv`,
              ['Type', 'Name', 'Email', 'Meta', 'Detail', 'Date'],
              filtered.map(i => [
                i.kind,
                i.name,
                i.email,
                i.meta,
                i.detail,
                i.createdAt ? i.createdAt.toISOString() : ''
              ])
            )
          }
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] overflow-hidden">
        <div className="p-4 border-b border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none w-4 h-4 text-[#7c7c89] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search email or message…"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#060609] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#5c5c6a]"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'All'],
                ['lead', 'Leads'],
                ['booking', 'Bookings'],
                ['newsletter', 'Subscribers']
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  tab === k
                    ? 'bg-white text-[#0a0a0f]'
                    : 'bg-white/[0.04] text-[#9a9aa6] hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center text-xs text-[#8a8a96]">
            No inbox submissions found.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {filtered.map(item => (
              <div
                key={`${item.kind}-${item.id}`}
                className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-white/[0.02]"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#ff4d4d] uppercase tracking-wider text-[10px]">
                      {item.kind}
                    </span>
                    <span className="font-semibold text-white">{item.name || item.email}</span>
                    <span className="text-[#8a8a96]">{item.email}</span>
                  </div>
                  {item.meta && <div className="text-xs text-[#b4b4c0]">{item.meta}</div>}
                  {item.detail && (
                    <p className="text-xs sm:text-sm text-[#d4d4df] leading-relaxed max-w-2xl">
                      {item.detail}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0 text-xs text-[#8a8a96]">
                  <span className="tabular-nums whitespace-nowrap">
                    {item.createdAt ? item.createdAt.toLocaleDateString() : '—'}
                  </span>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => void handleDelete(item)}
                    aria-label="Delete submission"
                    className="p-1.5 rounded-lg text-[#9a9aa6] hover:text-red-400 hover:bg-red-500/10 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
 * AUDIT LOG VIEW
 * ============================================================ */
export function SuperAdminAuditView({
  logs,
  onDeleteLog
}: {
  logs: AuditLogRecord[];
  onDeleteLog: (id: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | AuditTargetType>('all');
  const filtered = useMemo(
    () => (filter === 'all' ? logs : logs.filter(l => l.targetType === filter)),
    [logs, filter]
  );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
          Audit log
        </h2>
        <p className="text-xs sm:text-sm text-[#9a9aa6] mt-0.5">
          Chronological history of account, plan, inbox, and platform setting updates.
        </p>
      </div>

      <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] overflow-hidden">
        <div className="p-4 border-b border-white/[0.07] flex flex-wrap gap-1.5">
          {(['all', 'user', 'plan', 'settings', 'submission'] as const).map(k => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`px-3 py-1 rounded-md text-xs font-medium capitalize cursor-pointer ${
                filter === k
                  ? 'bg-white text-[#0a0a0f]'
                  : 'bg-white/[0.04] text-[#9a9aa6] hover:text-white'
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="py-14 text-center text-xs text-[#8a8a96]">
            No audit events recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {filtered.map(log => (
              <div
                key={log.id}
                className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="text-sm text-white font-medium">{log.summary}</div>
                  <div className="text-[#8a8a96]">
                    {log.action} · {log.actorEmail}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 text-[#8a8a96]">
                  <span className="tabular-nums whitespace-nowrap">
                    {log.createdAt
                      ? log.createdAt.toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : '—'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteLog(log.id)}
                    aria-label="Remove log entry"
                    className="p-1 rounded text-[#7d7d8b] hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
 * SAAS PLATFORM SETTINGS
 * ============================================================ */
export function SuperAdminSettingsView({
  settings,
  actorUid,
  actorEmail,
  onSettingsSaved,
  onAuditAdded,
  onNotify
}: {
  settings: SaasSettingsRecord;
  actorUid: string;
  actorEmail: string;
  onSettingsSaved: (next: SaasSettingsRecord) => void;
  onAuditAdded: () => void;
  onNotify: (type: 'ok' | 'error', msg: string) => void;
}) {
  const [allowSignups, setAllowSignups] = useState(settings.allowSignups);
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode);
  const [defaultPlan, setDefaultPlan] = useState<SaasPlanTier>(settings.defaultPlan);
  const [trialDays, setTrialDays] = useState(String(settings.trialDays));
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [announcement, setAnnouncement] = useState(settings.announcement);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = supportEmail.trim().toLowerCase().slice(0, USER_CONSTRAINTS.emailMax);
    if (!USER_CONSTRAINTS.emailPattern.test(cleanEmail)) {
      onNotify('error', 'Enter a valid support email address.');
      return;
    }
    const cleanTrial = Math.min(365, Math.max(0, Math.round(Number(trialDays) || 0)));
    const cleanAnnouncement = announcement.trim().slice(0, 240);

    setSaving(true);
    try {
      await setDoc(doc(db, 'saasSettings', 'platform'), {
        allowSignups,
        maintenanceMode,
        defaultPlan,
        trialDays: cleanTrial,
        supportEmail: cleanEmail,
        announcement: cleanAnnouncement,
        updatedAt: serverTimestamp(),
        updatedBy: actorUid
      });
      onSettingsSaved({
        allowSignups,
        maintenanceMode,
        defaultPlan,
        trialDays: cleanTrial,
        supportEmail: cleanEmail,
        announcement: cleanAnnouncement,
        updatedAt: new Date(),
        updatedBy: actorUid
      });
      await recordAuditLog({
        actorUid,
        actorEmail,
        action: 'settings.updated',
        targetType: 'settings',
        targetId: 'platform',
        summary: `Updated platform settings (signups=${allowSignups}, maintenance=${maintenanceMode}, default=${defaultPlan})`
      });
      onAuditAdded();
      onNotify('ok', 'Platform settings saved.');
    } catch (err) {
      onNotify('error', 'Could not save platform settings.');
      try {
        handleFirestoreError(err, OperationType.WRITE, 'saasSettings/platform');
      } catch {
        // Logged
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h2 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
          Platform settings
        </h2>
        <p className="text-xs sm:text-sm text-[#9a9aa6] mt-0.5">
          Global registration rules, default tier, support contact, and platform status.
        </p>
      </div>

      <form
        onSubmit={e => void handleSave(e)}
        className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] p-6 space-y-5"
      >
        <div className="space-y-4">
          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-white">Allow new sign-ups</div>
              <div className="text-xs text-[#8a8a96]">
                Permit visitors to register new accounts via Google or email.
              </div>
            </div>
            <input
              type="checkbox"
              checked={allowSignups}
              onChange={e => setAllowSignups(e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#ff1717]"
            />
          </label>

          <label className="flex items-start justify-between gap-4 pt-4 border-t border-white/[0.07] cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-white">Maintenance mode</div>
              <div className="text-xs text-[#8a8a96]">
                Flag the platform as undergoing scheduled maintenance.
              </div>
            </div>
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={e => setMaintenanceMode(e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#ff1717]"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/[0.07]">
          <div>
            <label className={labelCls}>Default new-user plan</label>
            <select
              value={defaultPlan}
              onChange={e => setDefaultPlan(e.target.value as SaasPlanTier)}
              className={inputCls}
            >
              <option value="free">Free</option>
              <option value="pro">Pro</option>
              <option value="agency">Agency</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Trial duration (days)</label>
            <input
              type="number"
              min={0}
              max={365}
              value={trialDays}
              onChange={e => setTrialDays(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Support email</label>
          <input
            type="email"
            required
            maxLength={160}
            value={supportEmail}
            onChange={e => setSupportEmail(e.target.value)}
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Platform announcement (optional)</label>
          <input
            maxLength={240}
            value={announcement}
            onChange={e => setAnnouncement(e.target.value)}
            placeholder="Scheduled maintenance Sunday 02:00 UTC"
            className={inputCls}
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs sm:text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving…' : 'Save settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
