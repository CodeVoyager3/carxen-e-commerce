'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import gsap from 'gsap';
import { ArrowUpRight, Check, ChevronRight, Copy, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useDialog } from '@/hooks/use-dialog';
import { GiftArt } from './GiftArt';
import './hero-gift-offers.css';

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

/** Offers to show, their labels, and whether the gift is open. */
export function useHeroOffers(config?: HeroGiftOffersConfig | null) {
  const { coupons } = useApp();
  // The gift that was pressed, so the opening can start from exactly there.
  const [openedFrom, setOpenedFrom] = useState<HTMLElement | null>(null);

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

  const countText = offers.length === 1 ? '1 offer to use today' : `${offers.length} offers to use today`;
  const close = useCallback(() => setOpenedFrom(null), []);

  return {
    visible: enabled && offers.length > 0,
    offers,
    title,
    subtitle,
    triggerLabel,
    countText,
    expiresAt,
    openedFrom,
    open: setOpenedFrom,
    close,
  };
}

type HeroOffers = ReturnType<typeof useHeroOffers>;

/** The gift as a button. `hero` sits in the hero's corner, `row` in the page. */
export function GiftButton({ gift, variant }: { gift: HeroOffers; variant: 'hero' | 'row' }) {
  const ref = useRef<HTMLButtonElement>(null);
  if (!gift.visible) return null;
  return (
    <button
      ref={ref}
      type="button"
      className={`gift-btn gift-btn--${variant} ${gift.openedFrom && gift.openedFrom === ref.current ? 'is-away' : ''}`}
      onClick={() => gift.open(ref.current)}
      aria-haspopup="dialog"
    >
      <GiftArt />
      <span className="gift-btn-text">
        <strong>{gift.triggerLabel}</strong>
        <span>{gift.countText}</span>
      </span>
      <ChevronRight size={20} aria-hidden="true" />
    </button>
  );
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Mount only while open: the gift travels to the panel, opens, and deals the offers. */
export function OffersDialog({ gift }: { gift: HeroOffers }) {
  const { offers, title, subtitle, expiresAt, openedFrom, close } = gift;
  const rootRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [countdownText, setCountdownText] = useState('');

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

  // The same gift moves from the button to the top of the panel, then opens.
  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const context = gsap.context(() => {
      const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } });
      timelineRef.current = timeline;

      const seat = root.querySelector('.gift')!.getBoundingClientRect();
      const from = openedFrom?.querySelector('.gift')?.getBoundingClientRect();
      const start =
        from && from.width > 0
          ? {
              x: from.left + from.width / 2 - (seat.left + seat.width / 2),
              y: from.top + from.height / 2 - (seat.top + seat.height / 2),
              scale: from.width / seat.width,
            }
          : { y: 30, scale: 0.8 };

      timeline
        .from('.cx-gift-scrim', { opacity: 0, duration: 0.3, ease: 'none' }, 0)
        .from('.cx-gift-modal', { opacity: 0, y: 36, duration: 0.55 }, 0.1)
        .from('.gift', { ...start, duration: 0.62, ease: 'power3.inOut' }, 0)
        .from('.gift-shadow', { opacity: 0, duration: 0.3 }, 0.5)
        // The bow loosens, the lid tips off, the ticket rises.
        .to('.gift-loop--l', { rotation: -16, scale: 0.9, svgOrigin: '59 41', duration: 0.3 }, 0.56)
        .to('.gift-loop--r', { rotation: 16, scale: 0.9, svgOrigin: '61 41', duration: 0.3 }, 0.56)
        .to('.gift-lid', { x: 15, y: -25, rotation: 17, svgOrigin: '60 51', duration: 0.7, ease: 'power4.out' }, 0.66)
        .to('.gift-ticket', { y: -27, rotation: -7, svgOrigin: '60 80', duration: 0.7, ease: 'back.out(1.5)' }, 0.72)
        .fromTo('.gift-rays path', { strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: -1, duration: 0.8, ease: 'power2.inOut' }, 0.68)
        .from('.cx-gift-modal-head > *', { opacity: 0, y: 14, duration: 0.45, stagger: 0.05 }, 0.34)
        .from('.cx-gift-card', { opacity: 0, y: -16, duration: 0.55, stagger: 0.07 }, 0.62);

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) timeline.progress(1);
    }, root);
    return () => context.revert();
    // Plays once per opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClose = useCallback(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      close();
      return;
    }
    timelineRef.current?.pause();
    root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' }).onfinish = close;
  }, [close]);

  useDialog(rootRef, true, handleClose);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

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

  return createPortal(
    <div ref={rootRef} className="cx-gift-overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="cx-gift-scrim" onClick={handleClose} />
      <div className="cx-gift-panel">
        <GiftArt />
        <div className="cx-gift-modal">
          <button type="button" className="cx-gift-close-btn" onClick={handleClose} aria-label="Close offers">
            <X size={18} aria-hidden="true" />
          </button>
          <div className="cx-gift-modal-scroll">
            <div className="cx-gift-modal-head">
              <h2 className="cx-gift-modal-title">{title}</h2>
              <p className="cx-gift-modal-sub">{subtitle}</p>
              {countdownText && (
                <p className="cx-gift-countdown">
                  Ends in <strong>{countdownText}</strong>
                </p>
              )}
            </div>

            <div className="cx-gift-bento">
              {offers.map((offer) => {
                const isCopied = copiedId === offer.id;
                return (
                  <div
                    key={offer.id}
                    className={`cx-gift-card ${offer.highlighted ? 'is-highlighted' : ''}`}
                  >
                    <div className="cx-gift-card-top">
                      {offer.badge && <span className="cx-gift-card-badge">{offer.badge}</span>}
                      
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
        </div>
      </div>
    </div>,
    document.body,
  );
}
