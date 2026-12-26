/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ADMIN_EMAIL,
  DEFAULT_SITE_CONFIG,
  SiteConfig,
  mergeSiteConfig,
  normalizeBioBanner
} from './siteConfig';
import { MAX_CONTENT_BLOCKS, normalizeBlocks } from './blocks';
import { mergeBranding } from './brandTheme';

export const SITE_CONFIG_BOUNDS = {
  bioLinks: 12,
  offers: 6,
  faqs: 12,
  services: 9,
  projects: 12,
  testimonials: 6
} as const;

function sanitizeForWrite(next: SiteConfig): SiteConfig {
  const tabs = {
    bio: Boolean(next.tabs.bio),
    main: Boolean(next.tabs.main),
    website: Boolean(next.tabs.website)
  };
  if (!tabs.bio && !tabs.main && !tabs.website) {
    throw new Error('At least one tab must remain enabled.');
  }

  return {
    tabs,
    bio: {
      templateId: next.bio.templateId || 'obsidian-pro',
      displayName: next.bio.displayName.trim(),
      roles: next.bio.roles.trim(),
      tagline: next.bio.tagline.trim(),
      avatarUrl: next.bio.avatarUrl.trim(),
      banner: normalizeBioBanner(next.bio.banner),
      whatsappLabel: next.bio.whatsappLabel.trim(),
      whatsappUrl: next.bio.whatsappUrl.trim(),
      socials: {
        tiktok: next.bio.socials.tiktok.trim(),
        instagram: next.bio.socials.instagram.trim(),
        whatsapp: next.bio.socials.whatsapp.trim(),
        github: next.bio.socials.github.trim()
      },
      links: next.bio.links.slice(0, SITE_CONFIG_BOUNDS.bioLinks).map(link => ({
        id: link.id.trim() || `link-${Date.now()}`,
        title: link.title.trim(),
        subtitle: link.subtitle.trim(),
        targetType: link.targetType,
        targetValue: link.targetValue.trim()
      })),
      featured: {
        visible: Boolean(next.bio.featured.visible),
        label: next.bio.featured.label.trim(),
        title: next.bio.featured.title.trim(),
        imageUrl: next.bio.featured.imageUrl.trim(),
        targetSection: next.bio.featured.targetSection.trim() || 'offers'
      },
      showcase: {
        visible: Boolean(next.bio.showcase.visible),
        taglineLead: next.bio.showcase.taglineLead.trim(),
        taglineAccent: next.bio.showcase.taglineAccent.trim(),
        ctaLabel: next.bio.showcase.ctaLabel.trim()
      }
    },
    masterkit: {
      tabLabel: (next.masterkit.tabLabel || 'Offers').trim().slice(0, 24) || 'Offers',
      offerType: next.masterkit.offerType || 'digital-product',
      kicker: next.masterkit.kicker.trim(),
      headline: next.masterkit.headline.trim(),
      headlineAccent: next.masterkit.headlineAccent.trim(),
      description: next.masterkit.description.trim(),
      primaryCta: next.masterkit.primaryCta.trim(),
      secondaryCta: next.masterkit.secondaryCta.trim(),
      posterUrl: next.masterkit.posterUrl.trim(),
      offers: next.masterkit.offers.slice(0, SITE_CONFIG_BOUNDS.offers).map(offer => ({
        id: offer.id.trim() || `offer-${Date.now()}`,
        title: offer.title.trim(),
        price: offer.price.trim(),
        oldPrice: offer.oldPrice.trim(),
        description: offer.description.trim(),
        ctaLabel: offer.ctaLabel.trim(),
        url: offer.url.trim(),
        featured: Boolean(offer.featured)
      })),
      faqs: next.masterkit.faqs.slice(0, SITE_CONFIG_BOUNDS.faqs).map(faq => ({
        q: faq.q.trim(),
        a: faq.a.trim()
      }))
    },
    website: {
      mode: next.website.mode === 'storefront' ? 'storefront' : 'website',
      storefrontTitle: (next.website.storefrontTitle || 'Shop Curated Essentials').trim().slice(0, 100),
      storefrontSubtitle: (next.website.storefrontSubtitle || '').trim().slice(0, 200),
      availability: next.website.availability.trim(),
      headline: next.website.headline.trim(),
      headlineAccent: next.website.headlineAccent.trim(),
      intro: next.website.intro.trim(),
      posterUrl: next.website.posterUrl.trim(),
      services: next.website.services.slice(0, SITE_CONFIG_BOUNDS.services).map(service => ({
        title: service.title.trim(),
        desc: service.desc.trim()
      })),
      projects: next.website.projects.slice(0, SITE_CONFIG_BOUNDS.projects).map(project => ({
        title: project.title.trim(),
        category: project.category === 'Web Apps' ? 'Web Apps' : 'SaaS & OS',
        tag: project.tag.trim(),
        summary: project.summary.trim(),
        outcome: project.outcome.trim(),
        stack: project.stack.map(s => s.trim()).filter(Boolean).slice(0, 8),
        url: project.url.trim(),
        domain: project.domain.trim(),
        image: project.image.trim(),
        imageAlt: project.imageAlt.trim()
      })),
      testimonials: next.website.testimonials
        .slice(0, SITE_CONFIG_BOUNDS.testimonials)
        .map(item => ({
          quote: item.quote.trim(),
          author: item.author.trim(),
          role: item.role.trim()
        }))
    },
    footer: {
      creditName: next.footer.creditName.trim(),
      poweredBy: next.footer.poweredBy.trim(),
      tagline: next.footer.tagline.trim(),
      copyrightName: next.footer.copyrightName.trim()
    },
    blocks: normalizeBlocks(next.blocks).slice(0, MAX_CONTENT_BLOCKS),
    permissions: {
      allowCustomHtml: Boolean(next.permissions?.allowCustomHtml)
    },
    branding: mergeBranding(next.branding)
  };
}

export function useSiteConfig(user: User | null, authReady: boolean) {
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [hasLiveDoc, setHasLiveDoc] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [hasAdminDoc, setHasAdminDoc] = useState(false);
  const [userPlan, setUserPlan] = useState<'free' | 'pro'>('free');

  // Real-time public subscription to the single live configuration document
  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    const connect = () => {
      if (unsubscribe || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        setConfigLoaded(true);
        return;
      }
      const ref = doc(db, 'siteConfig', 'live');
      unsubscribe = onSnapshot(
        ref,
        snapshot => {
          if (snapshot.exists()) {
            const data = snapshot.data() as Partial<SiteConfig> & {
              updatedAt?: { toDate?: () => Date };
            };
            setConfig(mergeSiteConfig(data));
            setHasLiveDoc(true);
            const ts = data.updatedAt?.toDate ? data.updatedAt.toDate() : null;
            setLastSyncedAt(ts);
          } else {
            setConfig(DEFAULT_SITE_CONFIG);
            setHasLiveDoc(false);
            setLastSyncedAt(null);
          }
          setConfigLoaded(true);
        },
        () => {
          // Silently keep built-in defaults if offline or temporarily unreachable for public visitors
          setConfigLoaded(true);
        }
      );
    };

    const handleOffline = () => {
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
      setConfigLoaded(true);
    };

    connect();
    window.addEventListener('online', connect);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', connect);
      window.removeEventListener('offline', handleOffline);
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Optional /admins/{uid} lookup only when signed in, verified, and not the bootstrapped admin email
  useEffect(() => {
    let active = true;
    if (!authReady || !user || !user.emailVerified) {
      setHasAdminDoc(false);
      return;
    }
    if (user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      setHasAdminDoc(false);
      return;
    }

    getDoc(doc(db, 'admins', user.uid))
      .then(snap => {
        if (active) setHasAdminDoc(snap.exists());
      })
      .catch(() => {
        if (active) setHasAdminDoc(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Live subscription to private user profile plan flag for paid-exclusive feature gating
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setUserPlan('free');
      return;
    }
    const ref = doc(db, 'users', user.uid);
    const unsubscribe = onSnapshot(
      ref,
      snap => {
        const data = snap.exists() ? (snap.data() as { plan?: unknown; isPro?: unknown }) : null;
        const paid =
          data?.plan === 'pro' ||
          data?.plan === 'agency' ||
          data?.plan === 'paid' ||
          data?.isPro === true;
        setUserPlan(paid ? 'pro' : 'free');
      },
      () => {
        setUserPlan('free');
      }
    );
    return unsubscribe;
  }, [authReady, user]);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      (user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() || hasAdminDoc)
  );
  const isPaidUser = isAdmin || userPlan === 'pro';

  const publishConfig = useCallback(
    async (next: SiteConfig) => {
      if (!user || !isAdmin) {
        throw new Error('Only a verified admin account can publish changes.');
      }
      const clean = sanitizeForWrite(next);
      const path = 'siteConfig/live';
      try {
        await setDoc(doc(db, 'siteConfig', 'live'), {
          tabs: clean.tabs,
          bio: clean.bio,
          masterkit: clean.masterkit,
          website: clean.website,
          footer: clean.footer,
          blocks: clean.blocks,
          permissions: clean.permissions,
          branding: clean.branding,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [user, isAdmin]
  );

  return {
    config,
    configLoaded,
    hasLiveDoc,
    lastSyncedAt,
    isAdmin,
    userPlan,
    isPaidUser,
    publishConfig
  };
}
