/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { CalendarCheck, Mail, MessageSquare, RefreshCw, Trash2 } from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query
} from 'firebase/firestore';
import { db } from './firebase';

type InboxKind = 'leads' | 'newsletter' | 'bookings';

interface InboxItem {
  id: string;
  name?: string;
  email?: string;
  message?: string;
  date?: string;
  slot?: string;
  notes?: string;
  createdAt?: { toDate?: () => Date };
}

const COLLECTION_MAP: Record<InboxKind, string> = {
  leads: 'leadSubmissions',
  newsletter: 'newsletterSubscribers',
  bookings: 'bookingRequests'
};

export default function SubmissionsInbox() {
  const [kind, setKind] = useState<InboxKind>('leads');
  const [items, setItems] = useState<InboxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (target: InboxKind) => {
    setLoading(true);
    setError(null);
    try {
      const q = query(
        collection(db, COLLECTION_MAP[target]),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const snap = await getDocs(q);
      setItems(
        snap.docs.map(d => ({
          id: d.id,
          ...(d.data() as Omit<InboxItem, 'id'>)
        }))
      );
    } catch {
      setError('Could not load submissions. Check your connection and admin verification.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(kind);
  }, [kind, load]);

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, COLLECTION_MAP[kind], id));
      setItems(prev => prev.filter(item => item.id !== id));
    } catch {
      setError('Could not delete that entry.');
    }
  };

  return (
    <div className="rounded-2xl bg-[#0e0e12] border border-white/[0.08] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: 'leads', label: 'Leads', Icon: MessageSquare },
              { key: 'newsletter', label: 'Newsletter', Icon: Mail },
              { key: 'bookings', label: 'Bookings', Icon: CalendarCheck }
            ] as const
          ).map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setKind(key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                kind === key
                  ? 'bg-[#ff1717] border-[#ff1717] text-white'
                  : 'bg-white/[0.04] border-white/[0.1] text-[#b8b8c2] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => void load(kind)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/[0.12] text-xs font-semibold text-[#d4d4dc] hover:text-white cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && <p className="text-xs text-[#ffb3b3]">{error}</p>}

      {loading ? (
        <div className="py-10 flex justify-center">
          <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-[#ff1717] animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-xs text-[#9a9aa6]">
          No {kind} submissions yet.
        </p>
      ) : (
        <div className="space-y-2.5">
          {items.map(item => (
            <div
              key={item.id}
              className="rounded-xl bg-[#07070a] border border-white/[0.08] p-3.5 flex items-start justify-between gap-3"
            >
              <div className="space-y-1 min-w-0 text-xs">
                <div className="font-bold text-white flex flex-wrap items-center gap-2">
                  <span>{item.name || item.email || 'Submission'}</span>
                  {item.name && item.email && (
                    <span className="font-normal text-[#9a9aa6]">{item.email}</span>
                  )}
                </div>
                {kind === 'bookings' && (
                  <p className="text-[#ffcc00]">
                    {item.date} · {item.slot}
                  </p>
                )}
                {(item.message || item.notes) && (
                  <p className="text-[#c8c8d4] whitespace-pre-line">{item.message || item.notes}</p>
                )}
                {item.createdAt?.toDate && (
                  <p className="text-[10px] text-[#7d7d8a]">
                    {item.createdAt.toDate().toLocaleString()}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(item.id)}
                aria-label="Delete submission"
                className="p-1.5 rounded hover:bg-[#ff1717]/20 text-[#ff6b6b] cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
