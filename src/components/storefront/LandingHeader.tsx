'use client';

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CarFront, Search, ShoppingBag, UserRound } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SearchOverlay } from './SearchOverlay';
import './landing-header.css';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const PAGE_LINKS = [
  { href: '#benefits', label: 'Highlights' },
  { href: '#categories', label: 'What we make' },
  { href: '#featured-catalog', label: 'Best sellers' },
  { href: '#reviews', label: 'Driver reviews' },
  { href: '#support', label: 'Help & FAQs' },
];

/** Floating glass header for the landing page: menu, logo, and store tools. */
export function LandingHeader({ onFindCar }: { onFindCar: () => void }) {
  const { categories, cartCount, openCart, user, car } = useApp();
  const activeCar = user ? car : null;

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [panelHeight, setPanelHeight] = useState(0);

  const boxRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  // Solid pills once the page scrolls onto light sections.
  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.22);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The panel holds live categories, so its height is measured, not assumed.
  useIsoLayoutEffect(() => {
    if (!menuOpen || !panelRef.current) return;
    const measure = () => setPanelHeight(panelRef.current?.offsetHeight ?? 0);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [menuOpen, categories.length]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      triggerRef.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [menuOpen]);

  return (
    <>
      {/* A div, because globals.css styles the bare `header` element for store pages. */}
      <div role="banner" className={`sv-hdr ${pastHero || menuOpen ? 'is-dark' : ''}`}>
        <div className="sv-hdr-row">
          <div
            ref={boxRef}
            className={`sv-menu-box ${menuOpen ? 'is-open' : ''}`}
            style={menuOpen && panelHeight ? { height: panelHeight + 42 } : undefined}
          >
            <button
              ref={triggerRef}
              type="button"
              className="sv-menu-head"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls={panelId}
            >
              <span>{menuOpen ? 'Close' : 'Menu'}</span>
              <span className="sv-menu-dots" aria-hidden="true">
                <i /><i /><i /><i />
              </span>
            </button>

            <div ref={panelRef} id={panelId} className="sv-menu-panel">
              <nav className="sv-menu-col" aria-label="Shop by category">
                <p className="sv-menu-title">Shop</p>
                <Link href="/shop" onClick={closeMenu}>All parts</Link>
                <Link href="/shop?collection=new" onClick={closeMenu}>New arrivals</Link>
                {categories.slice(0, 7).map((category) => (
                  <Link
                    key={category.id}
                    href={`/shop?group=${encodeURIComponent(category.slug)}`}
                    onClick={closeMenu}
                  >
                    {category.name}
                  </Link>
                ))}
              </nav>
              <nav className="sv-menu-col" aria-label="On this page">
                <p className="sv-menu-title">Explore</p>
                {PAGE_LINKS.map((link) => (
                  <a key={link.href} href={link.href} onClick={closeMenu}>{link.label}</a>
                ))}
                <Link href="/garage" onClick={closeMenu}>My garage</Link>
                <Link href="/wholesale" onClick={closeMenu} className="sv-menu-dealer">
                  Dealer portal <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </nav>
            </div>
          </div>

          <Link href="/" className="sv-hdr-logo" aria-label="CarXen home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.webp" alt="" width={162} height={54} />
          </Link>

          <div className="sv-hdr-right">
            <button type="button" className="sv-hdr-pill sv-hdr-pill-secondary" onClick={onFindCar}>
              <CarFront size={15} aria-hidden="true" />
              <span>{activeCar?.m ? `${activeCar.b} ${activeCar.m}` : 'Find your car'}</span>
            </button>
            <button
              type="button"
              className="sv-hdr-pill sv-hdr-icon"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              aria-haspopup="dialog"
            >
              <Search size={17} aria-hidden="true" />
            </button>
            <Link
              href={user ? '/account' : '/login'}
              className="sv-hdr-pill sv-hdr-icon sv-hdr-desktop"
              aria-label={user ? 'My account' : 'Log in'}
            >
              <UserRound size={17} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="sv-hdr-pill sv-hdr-icon"
              onClick={openCart}
              aria-label={cartCount > 0 ? `Open cart, ${cartCount} items` : 'Open cart'}
            >
              <ShoppingBag size={17} aria-hidden="true" />
              {cartCount > 0 && (
                <span className="sv-hdr-count" aria-hidden="true">{cartCount > 99 ? '99+' : cartCount}</span>
              )}
            </button>
            <Link href="/shop" className="sv-hdr-pill sv-hdr-shop sv-hdr-desktop">
              <span>Shop</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      <SearchOverlay open={searchOpen} onClose={closeSearch} />
    </>
  );
}
