/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  Plus,
  Save,
  Trash2
} from 'lucide-react';
import { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
import { BioLinkItem, SiteConfig } from './siteConfig';
import { BIO_TEMPLATES, BioTemplateId } from './bioTemplates';
import BioCardRenderer from './BioCardRenderer';
import {
  PUBLIC_HANDLE_DOMAIN,
  buildDefaultUserBio,
  checkHandleAvailability,
  getLiveHandleUrl,
  getPreviewHandleLabel,
  mergeUserBio,
  normalizeHandle,
  saveUserPageWithHandle
} from './handleUtils';

interface UserPageStudioProps {
  user: User;
  initialHandle?: string;
  socialIcons: {
    tiktok: React.ReactNode;
    instagram: React.ReactNode;
    whatsapp: React.ReactNode;
    whatsappLarge: React.ReactNode;
    github: React.ReactNode;
  };
  onOpenLiveHandle: (handle: string) => void;
  onBack: () => void;
}

const cardCls = 'rounded-2xl bg-[#0e0e14] border border-white/[0.08] p-5 space-y-4';
const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-[#07070b] border border-white/[0.1] focus:border-[#ff1717] focus:outline-none text-sm text-white placeholder:text-[#5f5f6d] transition-colors';
const labelCls = 'block text-xs font-medium text-[#b4b4c0] mb-1.5';

export default function UserPageStudio({
  user,
  initialHandle = '',
  socialIcons,
  onOpenLiveHandle,
  onBack
}: UserPageStudioProps) {
  const [loading, setLoading] = useState(true);
  const [savedHandle, setSavedHandle] = useState('');
  const [handleInput, setHandleInput] = useState(normalizeHandle(initialHandle));
  const [published, setPublished] = useState(true);
  const [bio, setBio] = useState<SiteConfig['bio']>(() =>
    buildDefaultUserBio(user.displayName || '', normalizeHandle(initialHandle))
  );

  const [availability, setAvailability] = useState<{
    status: 'idle' | 'checking' | 'available' | 'yours' | 'taken' | 'invalid';
    message: string;
  }>({ status: 'idle', message: '' });

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Load existing user page + handle if already created
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const pageSnap = await getDoc(doc(db, 'userPages', user.uid));
        if (!active) return;
        if (pageSnap.exists()) {
          const data = pageSnap.data() as Record<string, unknown>;
          const h = typeof data.handle === 'string' ? data.handle : '';
          setSavedHandle(h);
          setHandleInput(h);
          setPublished(data.published !== false);
          setBio(mergeUserBio(data.bio as Partial<SiteConfig['bio']>, user.displayName || h));
        } else {
          // Try reading handle stored on private user profile if any
          const uSnap = await getDoc(doc(db, 'users', user.uid));
          if (!active) return;
          const uHandle =
            uSnap.exists() && typeof (uSnap.data() as { handle?: unknown }).handle === 'string'
              ? normalizeHandle((uSnap.data() as { handle: string }).handle)
              : normalizeHandle(initialHandle);
          if (uHandle) setHandleInput(uHandle);
          setBio(buildDefaultUserBio(user.displayName || '', uHandle));
        }
      } catch {
        // Keep defaults
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [user.uid, user.displayName, initialHandle]);

  // Debounced live handle availability check
  useEffect(() => {
    const clean = normalizeHandle(handleInput);
    if (!clean) {
      setAvailability({ status: 'idle', message: '' });
      return;
    }
    setAvailability({ status: 'checking', message: 'Checking availability…' });
    const timer = window.setTimeout(() => {
      checkHandleAvailability(clean, user.uid)
        .then(res => setAvailability({ status: res.status, message: res.message }))
        .catch(() => setAvailability({ status: 'idle', message: '' }));
    }, 320);
    return () => window.clearTimeout(timer);
  }, [handleInput, user.uid]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (!user.emailVerified) {
      setStatusMsg({
        type: 'err',
        text: 'Please verify your email address before claiming your LynK handle.'
      });
      return;
    }
    setSaving(true);
    try {
      const result = await saveUserPageWithHandle({
        uid: user.uid,
        displayName: bio.displayName || user.displayName || handleInput,
        nextHandle: handleInput,
        previousHandle: savedHandle,
        published,
        bio
      });
      setSavedHandle(result.handle);
      setHandleInput(result.handle);
      setBio(result.bio);
      setAvailability({
        status: 'yours',
        message: `You own ${getPreviewHandleLabel(result.handle)}.`
      });
      setStatusMsg({
        type: 'ok',
        text: published
          ? `Live! Share ${getLiveHandleUrl(result.handle)} anywhere.`
          : 'Saved as draft. Toggle Published when ready to go live.'
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not save your LynK page.'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = async () => {
    const target = savedHandle || normalizeHandle(handleInput);
    if (!target) return;
    try {
      await navigator.clipboard.writeText(getLiveHandleUrl(target));
    } catch {
      // Ignore
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const updateLink = (idx: number, patch: Partial<BioLinkItem>) => {
    setBio(prev => ({
      ...prev,
      links: prev.links.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    }));
  };

  const moveLink = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    setBio(prev => {
      if (nextIdx < 0 || nextIdx >= prev.links.length) return prev;
      const next = [...prev.links];
      const [item] = next.splice(idx, 1);
      next.splice(nextIdx, 0, item);
      return { ...prev, links: next };
    });
  };

  const addLink = () => {
    if (bio.links.length >= 12) return;
    setBio(prev => ({
      ...prev,
      links: [
        ...prev.links,
        {
          id: `link-${Date.now()}`,
          title: 'New Link',
          subtitle: '',
          targetType: 'url',
          targetValue: ''
        }
      ]
    }));
  };

  const removeLink = (idx: number) => {
    setBio(prev => ({
      ...prev,
      links: prev.links.filter((_, i) => i !== idx)
    }));
  };

  const roleParts = (bio.roles || '')
    .split(/[·•|]/)
    .map(s => s.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-[#06060a] text-white font-['Inter',system-ui,sans-serif]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 h-16 bg-[#07070c]/92 backdrop-blur-xl border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#b4b4c0] hover:text-white cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Account</span>
            </button>
            <span className="text-white/20">/</span>
            <h1 className="font-['Bricolage_Grotesque',sans-serif] text-base sm:text-lg font-bold text-white truncate">
              My LynK Page
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {savedHandle && (
              <>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-white cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLiveHandle(savedHandle)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-white cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">View live</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-20">
        {loading ? (
          <div className="py-20 text-center text-sm text-[#9a9aa6]">Loading your page studio…</div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Editor Form */}
            <form onSubmit={e => void handleSave(e)} className="xl:col-span-7 space-y-5">
              {/* Unique Handle Card */}
              <div className={cardCls}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                      Your personalized link
                    </h2>
                    <p className="text-xs text-[#9a9aa6] mt-0.5">
                      Claim a unique handle. Ready for <span className="text-white">{PUBLIC_HANDLE_DOMAIN}/username</span> and works right now on this app URL.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPublished(v => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                      published
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-white/[0.05] border-white/[0.12] text-[#a8a8b5]'
                    }`}
                  >
                    {published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{published ? 'Published' : 'Draft'}</span>
                  </button>
                </div>

                <div>
                  <label className={labelCls}>Username handle</label>
                  <div className="flex items-center rounded-xl bg-[#07070b] border border-white/[0.12] focus-within:border-[#ff1717] overflow-hidden">
                    <span className="pl-3.5 pr-1 text-sm text-[#8a8a96] select-none whitespace-nowrap">
                      {PUBLIC_HANDLE_DOMAIN}/
                    </span>
                    <input
                      required
                      maxLength={30}
                      value={handleInput}
                      onChange={e => setHandleInput(normalizeHandle(e.target.value))}
                      placeholder="yourname"
                      className="flex-1 py-2.5 pr-3.5 bg-transparent text-sm text-white font-medium focus:outline-none placeholder:text-[#555562]"
                    />
                  </div>
                  {availability.message && (
                    <p
                      className={`mt-1.5 text-xs ${
                        availability.status === 'available' || availability.status === 'yours'
                          ? 'text-emerald-400'
                          : availability.status === 'checking'
                          ? 'text-[#9a9aa6]'
                          : 'text-red-400'
                      }`}
                    >
                      {availability.message}
                    </p>
                  )}
                  {savedHandle && (
                    <p className="mt-2 text-[11px] text-[#9a9aa6] break-all">
                      Live link now:{' '}
                      <button
                        type="button"
                        onClick={() => onOpenLiveHandle(savedHandle)}
                        className="text-white underline underline-offset-2 hover:text-[#ff4d4d] cursor-pointer"
                      >
                        {getLiveHandleUrl(savedHandle)}
                      </button>
                    </p>
                  )}
                </div>
              </div>

              {/* Template Picker */}
              <div className={cardCls}>
                <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                  Card template
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BIO_TEMPLATES.slice(0, 9).map(tpl => {
                    const active = bio.templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() =>
                          setBio(prev => ({ ...prev, templateId: tpl.id as BioTemplateId }))
                        }
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#ff1717]/15 border-[#ff1717] text-white'
                            : 'bg-[#07070b] border-white/[0.08] text-[#b4b4c0] hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <div className="text-xs font-semibold truncate">{tpl.name}</div>
                        <div className="text-[10px] text-[#8a8a96] truncate">{tpl.category}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Profile Details */}
              <div className={cardCls}>
                <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                  Profile &amp; bio
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelCls}>Display name</label>
                    <input
                      maxLength={80}
                      className={inputCls}
                      value={bio.displayName}
                      onChange={e => setBio(prev => ({ ...prev, displayName: e.target.value }))}
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Roles (separate with ·)</label>
                    <input
                      maxLength={120}
                      className={inputCls}
                      value={bio.roles}
                      onChange={e => setBio(prev => ({ ...prev, roles: e.target.value }))}
                      placeholder="Creator · Builder · Founder"
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Short bio</label>
                  <textarea
                    rows={2}
                    maxLength={220}
                    className={inputCls}
                    value={bio.tagline}
                    onChange={e => setBio(prev => ({ ...prev, tagline: e.target.value }))}
                    placeholder="What you do and how people can work with you."
                  />
                </div>
                <div>
                  <label className={labelCls}>Avatar image URL</label>
                  <input
                    maxLength={2000}
                    className={inputCls}
                    value={bio.avatarUrl}
                    onChange={e => setBio(prev => ({ ...prev, avatarUrl: e.target.value }))}
                    placeholder="https://..."
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className={labelCls}>Primary button label</label>
                    <input
                      maxLength={60}
                      className={inputCls}
                      value={bio.whatsappLabel}
                      onChange={e => setBio(prev => ({ ...prev, whatsappLabel: e.target.value }))}
                      placeholder="Chat on WhatsApp"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Primary button URL</label>
                    <input
                      maxLength={500}
                      className={inputCls}
                      value={bio.whatsappUrl}
                      onChange={e => setBio(prev => ({ ...prev, whatsappUrl: e.target.value }))}
                      placeholder="https://wa.me/..."
                    />
                  </div>
                </div>
              </div>

              {/* Social Links */}
              <div className={cardCls}>
                <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                  Social links
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(['instagram', 'tiktok', 'whatsapp', 'github'] as const).map(key => (
                    <div key={key}>
                      <label className={`${labelCls} capitalize`}>{key}</label>
                      <input
                        maxLength={400}
                        className={inputCls}
                        value={bio.socials[key]}
                        onChange={e =>
                          setBio(prev => ({
                            ...prev,
                            socials: { ...prev.socials, [key]: e.target.value }
                          }))
                        }
                        placeholder={`https://${key === 'whatsapp' ? 'wa.me/...' : `${key}.com/...`}`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Links */}
              <div className={cardCls}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-['Bricolage_Grotesque',sans-serif] text-base font-bold text-white">
                    Links ({bio.links.length}/12)
                  </h2>
                  <button
                    type="button"
                    disabled={bio.links.length >= 12}
                    onClick={addLink}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add link</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {bio.links.map((link, idx) => (
                    <div
                      key={link.id || idx}
                      className="rounded-xl bg-[#07070b] border border-white/[0.08] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#8a8a96]">
                          Link {idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveLink(idx, -1)}
                            className="p-1 rounded text-[#9a9aa6] hover:text-white cursor-pointer disabled:opacity-30"
                            aria-label="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === bio.links.length - 1}
                            onClick={() => moveLink(idx, 1)}
                            className="p-1 rounded text-[#9a9aa6] hover:text-white cursor-pointer disabled:opacity-30"
                            aria-label="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeLink(idx)}
                            className="p-1 rounded text-[#9a9aa6] hover:text-red-400 cursor-pointer"
                            aria-label="Remove link"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          maxLength={80}
                          className={`${inputCls} py-2 text-xs`}
                          value={link.title}
                          onChange={e => updateLink(idx, { title: e.target.value })}
                          placeholder="Title"
                        />
                        <input
                          maxLength={120}
                          className={`${inputCls} py-2 text-xs`}
                          value={link.subtitle}
                          onChange={e => updateLink(idx, { subtitle: e.target.value })}
                          placeholder="Short subtitle (optional)"
                        />
                      </div>
                      <input
                        maxLength={600}
                        className={`${inputCls} py-2 text-xs`}
                        value={link.targetValue}
                        onChange={e =>
                          updateLink(idx, { targetType: 'url', targetValue: e.target.value })
                        }
                        placeholder="https://example.com"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {statusMsg && (
                <div
                  role={statusMsg.type === 'err' ? 'alert' : 'status'}
                  className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-center gap-2 ${
                    statusMsg.type === 'ok'
                      ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                      : 'bg-red-500/10 border-red-500/35 text-red-200'
                  }`}
                >
                  {statusMsg.type === 'ok' && <CheckCircle className="w-4 h-4 shrink-0" />}
                  <span>{statusMsg.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={saving || availability.status === 'taken' || availability.status === 'invalid'}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-[#ff1717] hover:bg-[#e01212] text-sm font-bold text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving page…' : savedHandle ? 'Save & update live page' : 'Claim handle & publish page'}</span>
              </button>
            </form>

            {/* Live Preview */}
            <aside className="xl:col-span-5 xl:sticky xl:top-24 flex flex-col items-center gap-3">
              <div className="text-xs text-[#9a9aa6]">
                Live preview · <span className="text-white">{getPreviewHandleLabel(handleInput)}</span>
              </div>
              <div className="w-full flex justify-center rounded-3xl bg-[#040406] border border-white/[0.08] p-4 sm:p-6">
                <BioCardRenderer
                  bio={bio}
                  isSignedIn
                  copiedLink={false}
                  roleParts={roleParts}
                  socialIcons={socialIcons}
                  onOpenAccount={() => {}}
                  onShare={() => void handleCopyLink()}
                  onLinkClick={() => {}}
                  onOpenFeatured={() => {}}
                  getLinkIcon={() => <Link2 className="w-[17px] h-[17px] text-white" />}
                />
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
