/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle,
  Crown,
  RefreshCw,
  Search
} from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

type PlanFilter = 'all' | 'pro' | 'free' | 'google' | 'password';

export interface CustomerAccount {
  uid: string;
  displayName: string;
  email: string;
  authProvider: 'google' | 'password';
  plan: 'free' | 'pro';
  createdAt: Date | null;
  updatedAt: Date | null;
}

const MAX_CUSTOMERS = 100;

function toDate(value: unknown): Date | null {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  return null;
}

export default function AdminCustomersSection({ currentAdminUid }: { currentAdminUid?: string }) {
  const [accounts, setAccounts] = useState<CustomerAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [filter, setFilter] = useState<PlanFilter>('all');
  const [search, setSearch] = useState('');

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    const path = 'users';
    try {
      const q = query(
        collection(db, path),
        orderBy('createdAt', 'desc'),
        limit(MAX_CUSTOMERS)
      );
      const snap = await getDocs(q);
      const list: CustomerAccount[] = snap.docs.map(d => {
        const data = d.data() as Record<string, unknown>;
        return {
          uid: typeof data.uid === 'string' ? data.uid : d.id,
          displayName: typeof data.displayName === 'string' ? data.displayName : 'Member',
          email: typeof data.email === 'string' ? data.email : '',
          authProvider: data.authProvider === 'google' ? 'google' : 'password',
          plan: data.plan === 'pro' ? 'pro' : 'free',
          createdAt: toDate(data.createdAt),
          updatedAt: toDate(data.updatedAt)
        };
      });
      setAccounts(list);
    } catch (err) {
      setError('Could not load customer accounts. Check your admin permissions and connection.');
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch {
        // Structured diagnostics logged inside handleFirestoreError
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  const handleTogglePlan = async (account: CustomerAccount) => {
    const nextPlan: 'free' | 'pro' = account.plan === 'pro' ? 'free' : 'pro';
    setUpdatingUid(account.uid);
    setError(null);
    setStatusMsg(null);
    const path = `users/${account.uid}`;
    try {
      await updateDoc(doc(db, 'users', account.uid), {
        plan: nextPlan,
        updatedAt: serverTimestamp()
      });
      setAccounts(prev =>
        prev.map(item =>
          item.uid === account.uid
            ? { ...item, plan: nextPlan, updatedAt: new Date() }
            : item
        )
      );
      setStatusMsg(
        nextPlan === 'pro'
          ? `Upgraded ${account.displayName} to Pro.`
          : `Moved ${account.displayName} to Free.`
      );
      window.setTimeout(() => {
        setStatusMsg(curr => (curr && curr.includes(account.displayName) ? null : curr));
      }, 3000);
    } catch (err) {
      setError(`Could not update plan for ${account.displayName}. Please retry.`);
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch {
        // Structured diagnostics logged inside handleFirestoreError
      }
    } finally {
      setUpdatingUid(null);
    }
  };

  const stats = useMemo(() => {
    let pro = 0;
    let free = 0;
    let google = 0;
    let password = 0;
    accounts.forEach(a => {
      if (a.plan === 'pro') pro += 1;
      else free += 1;
      if (a.authProvider === 'google') google += 1;
      else password += 1;
    });
    return { total: accounts.length, pro, free, google, password };
  }, [accounts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter(a => {
      if (filter === 'pro' && a.plan !== 'pro') return false;
      if (filter === 'free' && a.plan !== 'free') return false;
      if (filter === 'google' && a.authProvider !== 'google') return false;
      if (filter === 'password' && a.authProvider !== 'password') return false;
      if (!q) return true;
      return (
        a.displayName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q)
      );
    });
  }, [accounts, filter, search]);

  const filterTabs: { key: PlanFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'pro', label: 'Pro' },
    { key: 'free', label: 'Free' },
    { key: 'google', label: 'Google' },
    { key: 'password', label: 'Email' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/[0.07] pb-4">
        <div className="space-y-1">
          <h2 className="font-['Space_Grotesk'] text-xl sm:text-2xl font-bold text-white tracking-tight">
            Customer &amp; Pro accounts
          </h2>
          <p className="text-xs sm:text-sm text-[#9a9aa6]">
            Manage verified Google and email/password accounts and control Pro feature access.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAccounts()}
          disabled={loading}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Status / Error Feedback */}
      {statusMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/40 bg-[#102016] px-4 py-3 flex items-center gap-2 text-xs sm:text-sm text-emerald-200"
        >
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-[#210d0f] px-4 py-3 flex items-center gap-2 text-xs sm:text-sm text-red-200"
        >
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-4 space-y-1">
          <div className="text-xs text-[#9a9aa6]">Total accounts</div>
          <div className="font-['Space_Grotesk'] text-2xl font-bold text-white tabular-nums">
            {loading ? '—' : stats.total}
          </div>
        </div>
        <div className="rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-4 space-y-1">
          <div className="text-xs text-[#9a9aa6]">Pro members</div>
          <div className="font-['Space_Grotesk'] text-2xl font-bold text-[#ffcc00] tabular-nums">
            {loading ? '—' : stats.pro}
          </div>
        </div>
        <div className="rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-4 space-y-1">
          <div className="text-xs text-[#9a9aa6]">Free accounts</div>
          <div className="font-['Space_Grotesk'] text-2xl font-bold text-white tabular-nums">
            {loading ? '—' : stats.free}
          </div>
        </div>
        <div className="rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-4 space-y-1">
          <div className="text-xs text-[#9a9aa6]">Google / Email</div>
          <div className="font-['Space_Grotesk'] text-2xl font-bold text-white tabular-nums">
            {loading ? '—' : `${stats.google} / ${stats.password}`}
          </div>
        </div>
      </div>

      {/* Filter & Table Container */}
      <div className="rounded-2xl bg-[#0e0e12] border border-white/[0.08] overflow-hidden">
        <div className="p-4 border-b border-white/[0.07] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative w-full md:max-w-xs">
            <Search className="pointer-events-none w-4 h-4 text-[#7c7c89] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search name or email…"
              aria-label="Search customer accounts"
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#060608] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-xs sm:text-sm text-white placeholder:text-[#666673]"
            />
          </div>

          <div
            role="tablist"
            aria-label="Filter customer accounts"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#060608] border border-white/[0.08] self-start md:self-auto"
          >
            {filterTabs.map(tab => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={filter === tab.key}
                onClick={() => setFilter(tab.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  filter === tab.key
                    ? 'bg-white/[0.12] text-white'
                    : 'text-[#8e8e9c] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2].map(row => (
              <div
                key={row}
                className="h-12 rounded-lg bg-white/[0.04] animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-1.5">
            <p className="text-sm font-semibold text-white">
              {accounts.length === 0 ? 'No customer accounts yet' : 'No matching accounts'}
            </p>
            <p className="text-xs text-[#8a8a96] max-w-sm mx-auto leading-relaxed">
              {accounts.length === 0
                ? 'Verified accounts appear here automatically once users sign in with Google or verify their email.'
                : 'Try adjusting your search or switching back to All accounts.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] font-medium text-[#8a8a96]">
                  <th className="py-3 px-4 font-medium">Account</th>
                  <th className="py-3 px-4 font-medium whitespace-nowrap">Sign-in</th>
                  <th className="py-3 px-4 font-medium whitespace-nowrap">Joined</th>
                  <th className="py-3 px-4 font-medium whitespace-nowrap">Plan</th>
                  <th className="py-3 px-4 font-medium text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs sm:text-sm">
                {filtered.map(account => {
                  const isSelf = Boolean(currentAdminUid && account.uid === currentAdminUid);
                  const isBusy = updatingUid === account.uid;
                  const joinedLabel = account.createdAt
                    ? account.createdAt.toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })
                    : '—';
                  return (
                    <tr
                      key={account.uid}
                      className="hover:bg-white/[0.025] transition-colors"
                    >
                      <td className="py-3.5 px-4 min-w-[200px]">
                        <div className="font-medium text-white truncate max-w-[260px]">
                          {account.displayName}
                          {isSelf && (
                            <span className="ml-2 text-[11px] font-normal text-[#8e8e9c]">
                              (you)
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#8a8a96] truncate max-w-[260px]">
                          {account.email}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#c4c4d0] whitespace-nowrap">
                        {account.authProvider === 'google' ? 'Google' : 'Email & password'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#a1a1ad] whitespace-nowrap tabular-nums">
                        {joinedLabel}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {account.plan === 'pro' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffcc00]">
                            <Crown className="w-3.5 h-3.5" />
                            <span>Pro</span>
                          </span>
                        ) : (
                          <span className="text-xs text-[#a1a1ad]">Free</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleTogglePlan(account)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                            account.plan === 'pro'
                              ? 'bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-[#e4e4ec]'
                              : 'bg-[#ffcc00] hover:bg-[#ffd633] text-[#111114]'
                          }`}
                        >
                          {isBusy
                            ? 'Updating…'
                            : account.plan === 'pro'
                            ? 'Set Free'
                            : 'Upgrade to Pro'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Console Setup Reminder */}
      <p className="text-xs text-[#8a8a96] leading-relaxed">
        Google Sign-In is active by default. To accept Email &amp; Password sign-ups, ensure <strong className="text-[#d4d4df] font-medium">Email/Password</strong> is enabled under Firebase Console → Authentication → Sign-in method, and verify your live domain is listed under Authorized domains. Upgrade requests submitted by users appear inside your <strong className="text-[#d4d4df] font-medium">Inbox</strong>.
      </p>
    </div>
  );
}
