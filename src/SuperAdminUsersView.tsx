/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Crown,
  Download,
  Pencil,
  Plus,
  Search,
  Square,
  Trash2,
  X
} from 'lucide-react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, USER_CONSTRAINTS } from './firebase';
import {
  SaasPlanTier,
  SaasUserRecord,
  SaasUserStatus,
  downloadCsv,
  recordAuditLog,
  sanitizeId
} from './superAdminTypes';

type UserFilter =
  | 'all'
  | 'active'
  | 'trial'
  | 'suspended'
  | 'free'
  | 'pro'
  | 'agency'
  | 'google'
  | 'password'
  | 'manual';

interface SuperAdminUsersViewProps {
  users: SaasUserRecord[];
  loading: boolean;
  actorUid: string;
  actorEmail: string;
  createModalOpen: boolean;
  onCloseCreateModal: () => void;
  onOpenCreateModal: () => void;
  onUsersChanged: (next: SaasUserRecord[]) => void;
  onAuditAdded: () => void;
  onNotify: (type: 'ok' | 'error', msg: string) => void;
}

const inputCls =
  'w-full px-3 py-2 rounded-lg bg-[#060609] border border-white/[0.11] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#5c5c6a]';

const labelCls = 'block text-xs font-medium text-[#b4b4c0] mb-1.5';

export default function SuperAdminUsersView({
  users,
  loading,
  actorUid,
  actorEmail,
  createModalOpen,
  onCloseCreateModal,
  onOpenCreateModal,
  onUsersChanged,
  onAuditAdded,
  onNotify
}: SuperAdminUsersViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<UserFilter>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  // Create form state
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cHandle, setCHandle] = useState('');
  const [cPlan, setCPlan] = useState<SaasPlanTier>('free');
  const [cStatus, setCStatus] = useState<SaasUserStatus>('active');
  const [cMrr, setCMrr] = useState('0');
  const [cNotes, setCNotes] = useState('');
  const [cSaving, setCSaving] = useState(false);

  // Edit modal state
  const [editing, setEditing] = useState<SaasUserRecord | null>(null);
  const [eName, setEName] = useState('');
  const [eHandle, setEHandle] = useState('');
  const [ePlan, setEPlan] = useState<SaasPlanTier>('free');
  const [eStatus, setEStatus] = useState<SaasUserStatus>('active');
  const [eMrr, setEMrr] = useState('0');
  const [eNotes, setENotes] = useState('');
  const [eSaving, setESaving] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<SaasUserRecord | null>(null);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(u => {
      if (filter === 'active' && u.status !== 'active') return false;
      if (filter === 'trial' && u.status !== 'trial') return false;
      if (filter === 'suspended' && u.status !== 'suspended') return false;
      if (filter === 'free' && u.plan !== 'free') return false;
      if (filter === 'pro' && u.plan !== 'pro') return false;
      if (filter === 'agency' && u.plan !== 'agency') return false;
      if (filter === 'google' && u.authProvider !== 'google') return false;
      if (filter === 'password' && u.authProvider !== 'password') return false;
      if (filter === 'manual' && u.authProvider !== 'manual') return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.handle.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });
  }, [users, filter, search]);

  const allFilteredSelected =
    filtered.length > 0 && filtered.every(u => selectedIds.includes(u.uid));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(prev => prev.filter(id => !filtered.some(u => u.uid === id)));
    } else {
      const next = new Set([...selectedIds, ...filtered.map(u => u.uid)]);
      setSelectedIds(Array.from(next));
    }
  };

  const toggleSelectOne = (uid: string) => {
    setSelectedIds(prev =>
      prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
    );
  };

  const openEditModal = (u: SaasUserRecord) => {
    setEditing(u);
    setEName(u.displayName);
    setEHandle(u.handle);
    setEPlan(u.plan);
    setEStatus(u.status);
    setEMrr(String(u.mrr || 0));
    setENotes(u.notes);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = cName.trim().slice(0, USER_CONSTRAINTS.displayNameMax);
    const cleanEmail = cEmail.trim().toLowerCase().slice(0, USER_CONSTRAINTS.emailMax);
    if (!cleanName || !USER_CONSTRAINTS.emailPattern.test(cleanEmail)) {
      onNotify('error', 'Enter a valid display name and email address.');
      return;
    }
    const numMrr = Math.min(100000, Math.max(0, Number(cMrr) || 0));
    const cleanHandle = cHandle.trim().replace(/^@/, '').slice(0, 40);
    const cleanNotes = cNotes.trim().slice(0, 500);
    const docId = sanitizeId(`usr-${cleanEmail.split('@')[0]}-${Date.now().toString(36)}`);

    setCSaving(true);
    try {
      await setDoc(doc(db, 'users', docId), {
        uid: docId,
        displayName: cleanName,
        email: cleanEmail,
        authProvider: 'manual',
        plan: cPlan,
        status: cStatus,
        handle: cleanHandle,
        mrr: numMrr,
        notes: cleanNotes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      const created: SaasUserRecord = {
        uid: docId,
        displayName: cleanName,
        email: cleanEmail,
        authProvider: 'manual',
        plan: cPlan,
        status: cStatus,
        handle: cleanHandle,
        mrr: numMrr,
        notes: cleanNotes,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      onUsersChanged([created, ...users]);
      await recordAuditLog({
        actorUid,
        actorEmail,
        action: 'user.created',
        targetType: 'user',
        targetId: docId,
        summary: `Created user ${cleanEmail} (${cPlan}, ${cStatus})`
      });
      onAuditAdded();
      onNotify('ok', `Created user record for ${cleanName}.`);
      setCName('');
      setCEmail('');
      setCHandle('');
      setCPlan('free');
      setCStatus('active');
      setCMrr('0');
      setCNotes('');
      onCloseCreateModal();
    } catch (err) {
      onNotify('error', 'Could not create user record. Verify permissions and fields.');
      try {
        handleFirestoreError(err, OperationType.CREATE, `users/${docId}`);
      } catch {
        // Logged
      }
    } finally {
      setCSaving(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const cleanName = eName.trim().slice(0, USER_CONSTRAINTS.displayNameMax);
    if (!cleanName) {
      onNotify('error', 'Display name is required.');
      return;
    }
    const cleanHandle = eHandle.trim().replace(/^@/, '').slice(0, 40);
    const numMrr = Math.min(100000, Math.max(0, Number(eMrr) || 0));
    const cleanNotes = eNotes.trim().slice(0, 500);

    setESaving(true);
    try {
      await updateDoc(doc(db, 'users', editing.uid), {
        displayName: cleanName,
        plan: ePlan,
        status: eStatus,
        handle: cleanHandle,
        mrr: numMrr,
        notes: cleanNotes,
        updatedAt: serverTimestamp()
      });

      onUsersChanged(
        users.map(item =>
          item.uid === editing.uid
            ? {
                ...item,
                displayName: cleanName,
                plan: ePlan,
                status: eStatus,
                handle: cleanHandle,
                mrr: numMrr,
                notes: cleanNotes,
                updatedAt: new Date()
              }
            : item
        )
      );
      await recordAuditLog({
        actorUid,
        actorEmail,
        action: 'user.updated',
        targetType: 'user',
        targetId: editing.uid,
        summary: `Updated ${editing.email} -> ${ePlan}, ${eStatus}, $${numMrr}/mo`
      });
      onAuditAdded();
      onNotify('ok', `Saved changes for ${cleanName}.`);
      setEditing(null);
    } catch (err) {
      onNotify('error', `Could not update ${editing.displayName}.`);
      try {
        handleFirestoreError(err, OperationType.UPDATE, `users/${editing.uid}`);
      } catch {
        // Logged
      }
    } finally {
      setESaving(false);
    }
  };

  const handleQuickUpdate = async (
    u: SaasUserRecord,
    patch: Partial<Pick<SaasUserRecord, 'plan' | 'status'>>
  ) => {
    setBusyId(u.uid);
    try {
      await updateDoc(doc(db, 'users', u.uid), {
        ...patch,
        updatedAt: serverTimestamp()
      });
      onUsersChanged(
        users.map(item =>
          item.uid === u.uid ? { ...item, ...patch, updatedAt: new Date() } : item
        )
      );
      await recordAuditLog({
        actorUid,
        actorEmail,
        action: patch.plan ? 'user.plan_changed' : 'user.status_changed',
        targetType: 'user',
        targetId: u.uid,
        summary: `Changed ${u.email} ${patch.plan ? `plan to ${patch.plan}` : `status to ${patch.status}`}`
      });
      onAuditAdded();
      onNotify(
        'ok',
        `Updated ${u.displayName} (${patch.plan ? `plan: ${patch.plan}` : `status: ${patch.status}`}).`
      );
    } catch (err) {
      onNotify('error', `Could not update ${u.displayName}.`);
      try {
        handleFirestoreError(err, OperationType.UPDATE, `users/${u.uid}`);
      } catch {
        // Logged
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (u: SaasUserRecord) => {
    setBusyId(u.uid);
    try {
      await deleteDoc(doc(db, 'users', u.uid));
      onUsersChanged(users.filter(item => item.uid !== u.uid));
      setSelectedIds(prev => prev.filter(id => id !== u.uid));
      await recordAuditLog({
        actorUid,
        actorEmail,
        action: 'user.deleted',
        targetType: 'user',
        targetId: u.uid,
        summary: `Deleted user record ${u.email}`
      });
      onAuditAdded();
      onNotify('ok', `Deleted user record for ${u.displayName}.`);
      setDeleteTarget(null);
    } catch (err) {
      onNotify('error', `Could not delete ${u.displayName}.`);
      try {
        handleFirestoreError(err, OperationType.DELETE, `users/${u.uid}`);
      } catch {
        // Logged
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleBulkPatch = async (patch: { plan?: SaasPlanTier; status?: SaasUserStatus }) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const batch = writeBatch(db);
      selectedIds.forEach(uid => {
        batch.update(doc(db, 'users', uid), {
          ...patch,
          updatedAt: serverTimestamp()
        });
      });
      await batch.commit();
      onUsersChanged(
        users.map(u =>
          selectedIds.includes(u.uid) ? { ...u, ...patch, updatedAt: new Date() } : u
        )
      );
      await recordAuditLog({
        actorUid,
        actorEmail,
        action: 'user.bulk_updated',
        targetType: 'user',
        targetId: `${selectedIds.length}-users`,
        summary: `Bulk updated ${selectedIds.length} user(s): ${patch.plan ? `plan=${patch.plan}` : `status=${patch.status}`}`
      });
      onAuditAdded();
      onNotify('ok', `Updated ${selectedIds.length} selected account(s).`);
      setSelectedIds([]);
    } catch (err) {
      onNotify('error', 'Bulk update failed. Please retry.');
      try {
        handleFirestoreError(err, OperationType.UPDATE, 'users/batch');
      } catch {
        // Logged
      }
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const batch = writeBatch(db);
      selectedIds.forEach(uid => {
        batch.delete(doc(db, 'users', uid));
      });
      await batch.commit();
      onUsersChanged(users.filter(u => !selectedIds.includes(u.uid)));
      await recordAuditLog({
        actorUid,
        actorEmail,
        action: 'user.bulk_deleted',
        targetType: 'user',
        targetId: `${selectedIds.length}-users`,
        summary: `Deleted ${selectedIds.length} selected user record(s)`
      });
      onAuditAdded();
      onNotify('ok', `Deleted ${selectedIds.length} selected account(s).`);
      setSelectedIds([]);
      setBulkDeleteConfirm(false);
    } catch (err) {
      onNotify('error', 'Bulk delete failed. Please retry.');
      try {
        handleFirestoreError(err, OperationType.DELETE, 'users/batch');
      } catch {
        // Logged
      }
    } finally {
      setBulkBusy(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `lynk-users-${new Date().toISOString().slice(0, 10)}.csv`,
      ['UID', 'Name', 'Email', 'Handle', 'Provider', 'Plan', 'Status', 'MRR (USD)', 'Joined', 'Notes'],
      filtered.map(u => [
        u.uid,
        u.displayName,
        u.email,
        u.handle,
        u.authProvider,
        u.plan,
        u.status,
        u.mrr,
        u.createdAt ? u.createdAt.toISOString().slice(0, 10) : '',
        u.notes
      ])
    );
  };

  const filters: { key: UserFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'trial', label: 'Trial' },
    { key: 'suspended', label: 'Suspended' },
    { key: 'pro', label: 'Pro' },
    { key: 'agency', label: 'Agency' },
    { key: 'free', label: 'Free' },
    { key: 'google', label: 'Google' },
    { key: 'password', label: 'Email' },
    { key: 'manual', label: 'Manual' }
  ];

  const statusTone = (status: SaasUserStatus) => {
    if (status === 'suspended') return 'text-red-400';
    if (status === 'trial') return 'text-amber-300';
    return 'text-emerald-400';
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-['Bricolage_Grotesque',sans-serif] text-2xl font-bold text-white">
            Registered users
          </h2>
          <p className="text-xs sm:text-sm text-[#9a9aa6] mt-0.5">
            Create, inspect, edit, suspend, upgrade, export, or delete SaaS customer records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New user</span>
          </button>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="rounded-xl border border-[#ff1717]/40 bg-[#180c0f] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm font-medium text-white tabular-nums">
            {selectedIds.length} selected
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkPatch({ plan: 'free' })}
              className="px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-xs font-medium text-white cursor-pointer disabled:opacity-50"
            >
              Set Free
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkPatch({ plan: 'pro' })}
              className="px-2.5 py-1.5 rounded-lg bg-[#ffcc00] hover:bg-[#ffd633] text-xs font-semibold text-[#111114] cursor-pointer disabled:opacity-50"
            >
              Upgrade Pro
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkPatch({ status: 'active' })}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/35 border border-emerald-500/30 text-xs font-medium text-emerald-200 cursor-pointer disabled:opacity-50"
            >
              Activate
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkPatch({ status: 'suspended' })}
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 text-xs font-medium text-amber-200 cursor-pointer disabled:opacity-50"
            >
              Suspend
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => setBulkDeleteConfirm(true)}
              className="px-2.5 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-xs font-medium text-red-200 cursor-pointer disabled:opacity-50"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs text-[#a1a1ad] hover:text-white ml-1 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Search & Filters + Data Table */}
      <div className="rounded-2xl bg-[#0c0c12] border border-white/[0.08] overflow-hidden">
        <div className="p-4 border-b border-white/[0.07] space-y-3">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none w-4 h-4 text-[#7c7c89] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search name, email, handle, or UID…"
              aria-label="Search registered users"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#060609] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#5c5c6a]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {filters.map(f => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  filter === f.key
                    ? 'bg-white text-[#0a0a0f]'
                    : 'bg-white/[0.04] text-[#9a9aa6] hover:text-white hover:bg-white/[0.09]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className="h-12 rounded-lg bg-white/[0.04] animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-2">
            <p className="text-sm font-semibold text-white">
              {users.length === 0 ? 'No user records yet' : 'No users match this filter'}
            </p>
            <p className="text-xs text-[#8a8a96] max-w-sm mx-auto">
              {users.length === 0
                ? 'Verified sign-ups appear automatically here, or click New user to pre-provision an account.'
                : 'Clear your search query or switch back to All.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-white/[0.07] text-[11px] font-medium uppercase tracking-wider text-[#8a8a96]">
                  <th className="py-3 px-4 w-10">
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      aria-label={allFilteredSelected ? 'Deselect all users' : 'Select all users'}
                      className="text-[#9a9aa6] hover:text-white cursor-pointer flex items-center"
                    >
                      {allFilteredSelected ? (
                        <CheckSquare className="w-4 h-4 text-[#ff3b3b]" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-3">User</th>
                  <th className="py-3 px-3">Provider</th>
                  <th className="py-3 px-3">Plan</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">MRR</th>
                  <th className="py-3 px-3">Joined</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs sm:text-sm">
                {filtered.map(u => {
                  const isSelf = u.uid === actorUid;
                  const checked = selectedIds.includes(u.uid);
                  const isBusy = busyId === u.uid;
                  return (
                    <tr
                      key={u.uid}
                      className={`hover:bg-white/[0.025] transition-colors ${
                        checked ? 'bg-[#ff1717]/[0.05]' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => toggleSelectOne(u.uid)}
                          aria-label={`Select ${u.displayName}`}
                          className="text-[#8a8a96] hover:text-white cursor-pointer flex items-center"
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-[#ff3b3b]" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-3 max-w-[260px]">
                        <div className="font-medium text-white truncate">
                          {u.displayName}
                          {isSelf && (
                            <span className="ml-1.5 text-[11px] font-normal text-[#8a8a96]">
                              (you)
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#8a8a96] truncate">{u.email}</div>
                        {u.handle && (
                          <div className="text-[11px] text-[#6d6d7a] truncate">
                            lynk.bio/{u.handle}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#b8b8c4] whitespace-nowrap capitalize">
                        {u.authProvider === 'password' ? 'Email' : u.authProvider}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <select
                          aria-label={`Plan for ${u.displayName}`}
                          disabled={isBusy}
                          value={u.plan}
                          onChange={e =>
                            void handleQuickUpdate(u, { plan: e.target.value as SaasPlanTier })
                          }
                          className="bg-[#060609] border border-white/[0.11] rounded-md px-2 py-1 text-xs text-white focus:border-[#ff1717] focus:outline-none cursor-pointer disabled:opacity-50"
                        >
                          <option value="free">Free</option>
                          <option value="pro">Pro</option>
                          <option value="agency">Agency</option>
                        </select>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <select
                          aria-label={`Status for ${u.displayName}`}
                          disabled={isBusy}
                          value={u.status}
                          onChange={e =>
                            void handleQuickUpdate(u, {
                              status: e.target.value as SaasUserStatus
                            })
                          }
                          className={`bg-[#060609] border border-white/[0.11] rounded-md px-2 py-1 text-xs font-medium focus:border-[#ff1717] focus:outline-none cursor-pointer disabled:opacity-50 ${statusTone(
                            u.status
                          )}`}
                        >
                          <option value="active">Active</option>
                          <option value="trial">Trial</option>
                          <option value="suspended">Suspended</option>
                        </select>
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-white tabular-nums whitespace-nowrap">
                        ${(u.mrr || 0).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#9a9aa6] tabular-nums whitespace-nowrap">
                        {u.createdAt
                          ? u.createdAt.toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            aria-label={`Edit ${u.displayName}`}
                            className="p-1.5 rounded-lg text-[#a1a1ad] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            aria-label={`Delete ${u.displayName}`}
                            className="p-1.5 rounded-lg text-[#a1a1ad] hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-[#7d7d8b] leading-relaxed">
        Note: Creating, suspending, upgrading, or deleting records here updates your live Firestore SaaS directory immediately. Removing underlying login credentials from Firebase Authentication requires the Firebase Console.
      </p>

      {/* ==================== CREATE USER MODAL ==================== */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0e0e14] border border-white/[0.12] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-white">
                Create SaaS user record
              </h3>
              <button
                type="button"
                onClick={onCloseCreateModal}
                aria-label="Close create user dialog"
                className="p-1 rounded-lg text-[#8a8a96] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={e => void handleCreateUser(e)} className="space-y-4">
              <div>
                <label className={labelCls}>Full name</label>
                <input
                  required
                  value={cName}
                  onChange={e => setCName(e.target.value)}
                  maxLength={80}
                  placeholder="Alex Rivera"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Email address</label>
                <input
                  required
                  type="email"
                  value={cEmail}
                  onChange={e => setCEmail(e.target.value)}
                  maxLength={160}
                  placeholder="alex@company.com"
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>LynK handle</label>
                  <input
                    value={cHandle}
                    onChange={e => setCHandle(e.target.value)}
                    maxLength={40}
                    placeholder="alex"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>MRR (USD/mo)</label>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={cMrr}
                    onChange={e => setCMrr(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Plan tier</label>
                  <select
                    value={cPlan}
                    onChange={e => setCPlan(e.target.value as SaasPlanTier)}
                    className={inputCls}
                  >
                    <option value="free">Free</option>
                    <option value="pro">Pro</option>
                    <option value="agency">Agency</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Status</label>
                  <select
                    value={cStatus}
                    onChange={e => setCStatus(e.target.value as SaasUserStatus)}
                    className={inputCls}
                  >
                    <option value="active">Active</option>
                    <option value="trial">Trial</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelCls}>Internal notes</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={cNotes}
                  onChange={e => setCNotes(e.target.value)}
                  placeholder="Onboarding notes, billing reference…"
                  className={inputCls}
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onCloseCreateModal}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#b4b4c0] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={cSaving}
                  className="px-5 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {cSaving ? 'Creating…' : 'Create user'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== EDIT USER MODAL ==================== */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0e0e14] border border-white/[0.12] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-white flex items-center gap-2">
                  <span>Edit user</span>
                  {(ePlan === 'pro' || ePlan === 'agency') && (
                    <Crown className="w-4 h-4 text-[#ffcc00]" />
                  )}
                </h3>
                <p className="text-xs text-[#8a8a96] truncate">{editing.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close edit user dialog"
                className="p-1 rounded-lg text-[#8a8a96] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={e => void handleSaveEdit(e)} className="space-y-4">
              <div>
                <label className={labelCls}>Full name</label>
                <input
                  required
                  maxLength={80}
                  value={eName}
                  onChange={e => setEName(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>LynK handle</label>
                  <input
                    maxLength={40}
                    value={eHandle}
                    onChange={e => setEHandle(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>MRR (USD/mo)</label>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={eMrr}
                    onChange={e => setEMrr(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Plan tier</label>
                  <select
                    value={ePlan}
                    onChange={e => setEPlan(e.target.value as SaasPlanTier)}
                    className={inputCls}
                  >
                    <option value="free">Free</option>
                    <option value="pro">Pro</option>
                    <option value="agency">Agency</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Status</label>
                  <select
                    value={eStatus}
                    onChange={e => setEStatus(e.target.value as SaasUserStatus)}
                    className={inputCls}
                  >
                    <option value="active">Active</option>
                    <option value="trial">Trial</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={labelCls}>Internal notes</label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={eNotes}
                  onChange={e => setENotes(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#b4b4c0] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={eSaving}
                  className="px-5 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {eSaving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== DELETE USER CONFIRMATION ==================== */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0e0e14] border border-red-500/35 p-6 space-y-4 shadow-2xl">
            <h3 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-white">
              Delete user record?
            </h3>
            <p className="text-sm text-[#a1a1ad] leading-relaxed">
              This removes <strong className="text-white">{deleteTarget.displayName}</strong> (
              {deleteTarget.email}) from your Firestore user directory immediately.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[#b4b4c0] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.uid}
                onClick={() => void handleDeleteUser(deleteTarget)}
                className="px-4 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {busyId === deleteTarget.uid ? 'Deleting…' : 'Delete record'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== BULK DELETE CONFIRMATION ==================== */}
      {bulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0e0e14] border border-red-500/35 p-6 space-y-4 shadow-2xl">
            <h3 className="font-['Bricolage_Grotesque',sans-serif] text-lg font-bold text-white">
              Delete {selectedIds.length} user records?
            </h3>
            <p className="text-sm text-[#a1a1ad] leading-relaxed">
              This permanently removes the selected profile records from your SaaS directory.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBulkDeleteConfirm(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[#b4b4c0] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => void handleBulkDelete()}
                className="px-4 py-2 rounded-lg bg-[#ff1717] hover:bg-[#e01212] text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {bulkBusy ? 'Deleting…' : 'Delete all selected'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
