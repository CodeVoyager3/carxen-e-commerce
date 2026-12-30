'use client';

import { DigitRoll } from '@/components/kit/DigitRoll';
import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SearchOverlay } from '@/components/storefront/SearchOverlay';
import './mobile-shell.css';

/** Pages with their own focused header. */
const OWN_HEADER = ['/checkout', '/login', '/auth', '/privacy', '/terms', '/wholesale', '/b2b'];

const DISMISS_KEY = 'cx_ann_dismissed';

/**
 * The storefront header on phones and tablets, the same on every page: menu,
 * logo, search, cart. Account, wishlist and garage live in the tab bar below, so
 * nothing is offered twice. The announcement sits above it and scrolls away.
 */
export function MobileHeader() {
  const pathname = usePathname();
  const { cartCount, openCart, openMobileMenu, storefrontConfig } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === 'true');
    } catch {}
  }, []);

  useEffect(() => setSearchOpen(false), [pathname]);

  if (OWN_HEADER.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return null;

  const announcement = storefrontConfig?.announcement;
  const text = String(announcement?.text || '').trim();
  const showAnnouncement = announcement?.enabled === true && text && !dismissed;

  return (
    <>
      {showAnnouncement && (
        <div className="cx-mh-note">
          <Link href={String(announcement.linkUrl || '').trim() || '/shop'}>{text}</Link>
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={() => {
              setDismissed(true);
              try {
                sessionStorage.setItem(DISMISS_KEY, 'true');
              } catch {}
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="cx-mh" role="banner">
        <button type="button" className="cx-mh-btn" onClick={openMobileMenu} aria-label="Open menu" id="burger-mobile">
          <Menu size={22} aria-hidden="true" />
        </button>
        <Link href="/" className="cx-mh-logo" aria-label="CarXen home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.webp" alt="" width={108} height={36} />
        </Link>
        <div className="cx-mh-end">
          <button
            type="button"
            className="cx-mh-btn"
            onClick={() => setSearchOpen(true)}
            aria-label="Search products"
            aria-haspopup="dialog"
          >
            <Search size={21} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="cx-mh-btn"
            onClick={openCart}
            aria-label={cartCount > 0 ? `Open cart, ${cartCount} items` : 'Open cart'}
          >
            <ShoppingBag size={21} aria-hidden="true" />
            {cartCount > 0 && (
              <span className="cx-mh-count" aria-hidden="true"><DigitRoll value={cartCount > 99 ? '99+' : cartCount} /></span>
            )}
          </button>
        </div>
      </div>

      <SearchOverlay open={searchOpen} onClose={closeSearch} />
    </>
  );
}
