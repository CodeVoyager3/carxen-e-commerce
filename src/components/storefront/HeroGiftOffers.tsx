'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowUpRight, Check, ChevronRight, Copy, Gift, Sparkles, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useDialog } from '@/hooks/use-dialog';
import './hero-gift-offers.css';

// WebGL gift scene is client-only and code-split so it never blocks hero LCP
const GiftScene3D = dynamic(() => import('./GiftScene3D'), {
  ssr: false,
  loading: () => <span className="cx-gift-canvas-fallback" aria-hidden="true" />,
});

export interface HeroGiftOfferItem {
  id: string;
  badge: string;
  title: string;
  description: string;
  couponCode?: string;
  ctaLabel?: string;
  ctaHref?: string;
  highlighted?: boolean;
}

export interface HeroGiftOffersConfig {
  enabled?: boolean;
  triggerLabel?: string;
  title?: string;
  subtitle?: string;
  expiresAt?: string;
  items?: HeroGiftOfferItem[];
}

const DEFAULT_OFFERS: HeroGiftOfferItem[] = [
  {
    id: 'offer-welcome',
    badge: 'FLAT 10% OFF',
    title: 'First Cabin Upgrade',
    description: 'Save 10% on custom-fit Nappa seat covers and 7D mats above ₹2,999.',
    couponCode: 'CARXEN10',
    ctaLabel: 'Shop Seat Covers',
    ctaHref: '/shop?cat=seats',
    highlighted: true,
  },
  {
    id: 'offer-express',
    badge: 'FREE SHIPPING',
    title: 'Pan-India Express Dispatch',
    description: 'Complimentary tracked doorstep delivery on every order above ₹1,499.',
    couponCode: '',
    ctaLabel: 'Explore Shop',
    ctaHref: '/shop',
    highlighted: false,
  },
  {
    id: 'offer-combo',
    badge: 'COMBO DEAL',
    title: 'Full Interior Bundle',
    description: 'Pair 7D all-weather floor mats with matching steering grips for factory-direct value.',
    couponCode: 'CABIN500',
    ctaLabel: 'View Floor Mats',
    ctaHref: '/shop?cat=mats',
    highlighted: false,
  },
];

type Phase = 'idle' | 'unwrapping' | 'revealed';

export function HeroGiftOffers({ config }: { config?: HeroGiftOffersConfig | null }) {
  const { coupons } = useApp();
  const [phase, setPhase] = useState<Phase>('idle');
  const [flash, setFlash] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [backToTopVisible, setBackToTopVisible] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [countdownText, setCountdownText] = useState('');

  // three.js is the heaviest thing on this page. Fetch it once the browser is
  // idle, and not at all for reduced-motion or data-saver visitors.
  const [sceneReady, setSceneReady] = useState(false);
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (
      connection?.saveData ||
      !window.matchMedia('(min-width: 992px) and (prefers-reduced-motion: no-preference)').matches
    ) {
      return;
    }
    let idle = 0;
    const load = () => setSceneReady(true);
    const timer = window.setTimeout(() => {
      if ('requestIdleCallback' in window) idle = window.requestIdleCallback(load, { timeout: 2000 });
      else load();
    }, 2500);
    return () => {
      window.clearTimeout(timer);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, []);

  const open = phase !== 'idle';
  const enabled = config ? config.enabled !== false : true;

  // Merge live open-for-all public Veda Promotions + Storefront Studio drops (deduplicated by coupon code)
  const offers = useMemo(() => {
    const publicPromoItems: HeroGiftOfferItem[] = (Array.isArray(coupons) ? coupons : [])
      .filter(
        (c) =>
          c &&
          c.status === 'Active' &&
          (c.audience === 'All customers' || c.audience === 'New customers'),
      )
      .map((c, idx) => {
        const discountBadge =
          c.type === 'Percentage'
            ? `${c.value}% OFF`
            : `₹${Number(c.value || 0).toLocaleString('en-IN')} OFF`;
        const minOrderText =
          c.minimumOrder && c.minimumOrder > 0
            ? `Valid on orders above ₹${Number(c.minimumOrder).toLocaleString('en-IN')}.`
            : 'Valid on all retail orders across CarXen.';
        return {
          id: `veda-promo-${c.code}`,
          badge: discountBadge,
          title: c.name || `${discountBadge} Exclusive Offer`,
          description: (c.description || '').trim() || minOrderText,
          couponCode: c.code.toUpperCase(),
          ctaLabel: 'Shop Eligible Parts',
          ctaHref: '/shop',
          highlighted: idx === 0,
        };
      });

    const seenCodes = new Set(
      publicPromoItems.map((p) => (p.couponCode || '').trim().toUpperCase()).filter(Boolean),
    );

    const studioRaw = Array.isArray(config?.items) ? config.items : DEFAULT_OFFERS;
    const studioItems = studioRaw
      .filter((o) => {
        if (!o || (!o.title?.trim() && !o.badge?.trim())) return false;
        const code = (o.couponCode || '').trim().toUpperCase();
        if (code && seenCodes.has(code)) return false;
        return true;
      })
      .map((o) => ({
        ...o,
        // Avoid double-highlighting if a live public promo already took the top spotlight
        highlighted: publicPromoItems.length > 0 ? false : Boolean(o.highlighted),
      }));

    return [...publicPromoItems, ...studioItems].slice(0, 6);
  }, [coupons, config?.items]);

  const title = config?.title?.trim() || 'CarXen Exclusive Drops';
  const subtitle =
    config?.subtitle?.trim() || 'Tap any offer to copy your code or jump straight into eligible upgrades.';
  const triggerLabel = config?.triggerLabel?.trim() || 'Exclusive Offers';
  const expiresAt = config?.expiresAt?.trim() || '';

  // Mirror BackToTop's 600px threshold so the floating gift smoothly lifts above the ↑ arrow
  useEffect(() => {
    const onScroll = () => setBackToTopVisible(window.scrollY > 600);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Optional live countdown
  useEffect(() => {
    if (!expiresAt) {
      setCountdownText('');
      return;
    }
    const target = new Date(expiresAt).getTime();
    if (!Number.isFinite(target)) {
      setCountdownText('');
      return;
    }
    const pad = (n: number) => String(n).padStart(2, '0');
    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      const s = Math.floor(diff / 1000);
      setCountdownText(`${pad(Math.floor(s / 3600))} : ${pad(Math.floor((s % 3600) / 60))} : ${pad(s % 60)}`);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  const handleClose = () => {
    setPhase('idle');
    setFlash(false);
  };

  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, open, handleClose);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!enabled || offers.length === 0) return null;

  const handleOpen = () => {
    const reduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setHovered(false);
    setPhase(reduced ? 'revealed' : 'unwrapping');
  };

  const handleBurst = () => {
    setFlash(true);
    window.setTimeout(() => setFlash(false), 650);
  };

  const handleCopyCode = async (offer: HeroGiftOfferItem) => {
    if (!offer.couponCode) return;
    try {
      window.sessionStorage.setItem('cx_pending_coupon', offer.couponCode.toUpperCase());
    } catch {}
    try {
      await navigator.clipboard.writeText(offer.couponCode);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = offer.couponCode;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(offer.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === offer.id ? null : prev)), 2000);
  };

  return (
    <>
      {/* Phones and tablets: a plain row in the page, never floating over it */}
      <div className="cx-offer-row">
        <button type="button" onClick={handleOpen} aria-haspopup="dialog">
          <Gift size={22} aria-hidden="true" />
          <span>
            <strong>{triggerLabel}</strong>
            <span>{offers.length === 1 ? '1 offer to use today' : `${offers.length} offers to use today`}</span>
          </span>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>

      {/* Desktop: floating 3D gift */}
      <button
        type="button"
        className={`cx-gift-trigger ${open ? 'is-hidden' : ''} ${backToTopVisible ? 'is-lifted' : ''}`}
        onClick={handleOpen}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        aria-label={`${triggerLabel} (${offers.length})`}
      >
        <span className="cx-gift-trigger-halo" aria-hidden="true" />
        <span className="cx-gift-trigger-tip">{triggerLabel}</span>
        <span className="cx-gift-trigger-count">{offers.length}</span>
        <span className="cx-gift-trigger-canvas">
          {sceneReady ? (
            <GiftScene3D mode="idle" hovered={hovered} paused={open} />
          ) : (
            <Gift className="cx-gift-static" strokeWidth={1.6} aria-hidden="true" />
          )}
        </span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`cx-gift-overlay ${phase === 'revealed' ? 'is-revealed' : ''}`}
            onClick={handleClose}
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            <div className="cx-gift-overlay-vignette" aria-hidden="true" />

            {/* Fullscreen WebGL unwrap stage */}
            <div className="cx-gift-stage3d" aria-hidden="true">
              <GiftScene3D mode="open" onBurst={handleBurst} onOpened={() => setPhase('revealed')} />
            </div>

            <div className={`cx-gift-flash ${flash ? 'is-on' : ''}`} aria-hidden="true" />

            {/* CarXen Editorial Offers Vault */}
            <div
              className={`cx-gift-modal ${phase === 'revealed' ? 'is-revealed' : ''}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="cx-gift-modal-head">
                <div className="cx-gift-modal-title-wrap">
                  <div className="cx-gift-modal-eyebrow">
                    <Sparkles size={13} />
                    <span>{triggerLabel}</span>
                  </div>
                  <h2 className="cx-gift-modal-title">{title}</h2>
                  <p className="cx-gift-modal-sub">{subtitle}</p>
                </div>

                <div className="cx-gift-modal-head-right">
                  {countdownText && (
                    <div className="cx-gift-countdown">
                      <span className="cx-gift-countdown-label">ENDS IN</span>
                      <span className="cx-gift-countdown-val">{countdownText}</span>
                    </div>
                  )}
                  <button type="button" className="cx-gift-close-btn" onClick={handleClose} aria-label="Close offers vault">
                    <X size={18} />
                  </button>
                </div>
              </div>

              <div className="cx-gift-bento">
                {offers.map((offer, idx) => {
                  const isCopied = copiedId === offer.id;
                  return (
                    <div
                      key={offer.id}
                      className={`cx-gift-card ${offer.highlighted ? 'is-highlighted' : ''}`}
                      style={{ '--cx-i': idx } as React.CSSProperties}
                    >
                      <div className="cx-gift-card-top">
                        {offer.badge && <span className="cx-gift-card-badge">{offer.badge}</span>}
                        {offer.highlighted && <span className="cx-gift-card-featured-tag">Top Drop</span>}
                      </div>

                      <h3 className="cx-gift-card-title">{offer.title}</h3>
                      {offer.description && <p className="cx-gift-card-desc">{offer.description}</p>}

                      <div className="cx-gift-card-actions">
                        {offer.couponCode ? (
                          <button
                            type="button"
                            className={`cx-gift-code-btn ${isCopied ? 'is-copied' : ''}`}
                            onClick={() => handleCopyCode(offer)}
                          >
                            {isCopied ? <Check size={13} /> : <Copy size={13} />}
                            <span>{isCopied ? 'Copied!' : offer.couponCode}</span>
                          </button>
                        ) : null}

                        {offer.ctaHref ? (
                          <Link href={offer.ctaHref} className="cx-gift-shop-link" onClick={handleClose}>
                            <span>{offer.ctaLabel || 'Shop Offer'}</span>
                            <ArrowUpRight size={14} />
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
