'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Check, Copy, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useDialog } from '@/hooks/use-dialog';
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

export function HeroGiftOffers({ config }: { config?: HeroGiftOffersConfig | null }) {
  const { coupons } = useApp();
  const [open, setOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [countdownText, setCountdownText] = useState('');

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

  const title = config?.title?.trim() || 'Offers';
  const subtitle =
    config?.subtitle?.trim() || 'Copy a code and use it at checkout.';
  const triggerLabel = config?.triggerLabel?.trim() || 'Offers';
  const expiresAt = config?.expiresAt?.trim() || '';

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

  const handleClose = () => setOpen(false);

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
      <section className="cx-offer-row" aria-label={triggerLabel}>
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog">
          <strong>{triggerLabel}</strong>
          <span>{offers.map((offer) => offer.title).slice(0, 3).join(', ')}</span>
          <ArrowRight size={22} aria-hidden="true" />
        </button>
      </section>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="cx-gift-overlay is-revealed"
            onClick={handleClose}
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            <div
              className="cx-gift-modal is-revealed"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="cx-gift-modal-head">
                <div className="cx-gift-modal-title-wrap">
                  <h2 className="cx-gift-modal-title">{title}</h2>
                  <p className="cx-gift-modal-sub">{subtitle}</p>
                </div>

                <div className="cx-gift-modal-head-right">
                  {countdownText && (
                    <div className="cx-gift-countdown">
                      <span className="cx-gift-countdown-label">Ends in</span>
                      <span className="cx-gift-countdown-val">{countdownText}</span>
                    </div>
                  )}
                  <button type="button" className="cx-gift-close-btn" onClick={handleClose} aria-label="Close offers">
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
                      className="cx-gift-card"
                      style={{ '--cx-i': idx } as React.CSSProperties}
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
          </div>,
          document.body,
        )}
    </>
  );
}
