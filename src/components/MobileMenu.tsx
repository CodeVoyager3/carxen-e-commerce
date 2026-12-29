'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { useDialog } from '@/hooks/use-dialog';
import './mobile-menu.css';
import {
  RefreshCw,
  LayoutDashboard,
  Grid,
  Zap,
  ShoppingBag,
  Package,
  Bookmark,
  Building2,
  Store,
  LogOut,
  ChevronRight,
  Car,
  Heart,
  Search,
  UserRound,
} from 'lucide-react';

export function MobileMenu() {
  const router = useRouter();
  const {
    isMobileMenuOpen,
    closeMobileMenu,
    user,
    car,
    logout,
    isWholesaleApproved,
    isWholesalePending,
    isWholesaleInquiry,
    isWholesaleRejected,
    b2bProfile,
    wholesaleBasketSkuCount,
    refreshCustomerProfile,
    showToast,
    openSupportModal,
    categories,
  } = useApp();
  const pathname = usePathname();
  const activeCar = user ? car : null;

  const isWholesaleMode = pathname.startsWith('/wholesale') || pathname.startsWith('/b2b');

  const partnerName = b2bProfile?.businessName || user?.name || 'Verified Dealer Partner';
  const tierName = 'Verified Dealer Partner';

  const menuRef = useRef<HTMLDivElement>(null);
  useDialog(menuRef, isMobileMenuOpen, closeMobileMenu, { initialFocus: '#menuX' });

  const [query, setQuery] = useState('');
  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    closeMobileMenu();
    setQuery('');
    router.push(value ? `/shop?q=${encodeURIComponent(value)}` : '/shop');
  };

  const shopLinks = useMemo(
    () => [
      { href: '/shop', label: 'All parts' },
      { href: '/shop?collection=new', label: 'New arrivals' },
      { href: '/shop?collection=bestsellers', label: 'Best sellers' },
      ...categories.map((category) => ({
        href: `/shop?group=${encodeURIComponent(category.slug)}`,
        label: category.name,
      })),
    ],
    [categories],
  );

  return (
    <div
      ref={menuRef}
      role="dialog"
      aria-modal="true"
      aria-label={isWholesaleMode ? 'Dealer menu' : 'Menu'}
      className={`menu cx-on-dark ${isWholesaleMode ? 'b2b-mobile-drawer' : ''} ${isMobileMenuOpen ? 'on' : ''}`} id="menu">
      <div className="wrap menu-top" style={{ width: '100%', display: 'flex' }}>
        <Link
          href="/"
          onClick={closeMobileMenu}
          className="logo logo-link"
          aria-label="CARXEN Homepage"
        >
          <img src="/logo.webp" alt="CARXEN" className="logo-img" style={{ height: '34px', width: 'auto' }} />
        </Link>
        {isWholesaleMode && (
          <span className="wholesale-brand-tag" style={{ marginLeft: '6px' }}>
            DEALER PORTAL
          </span>
        )}
        <button className="xb" id="menuX" onClick={closeMobileMenu} aria-label="Close menu">
          <svg viewBox="0 0 24 24" style={{ stroke: 'var(--cx-on-dark)' }}>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {isWholesaleMode ? (
        <div className="b2b-drawer-body">
          {/* Partner Status Card */}
          <div className="b2b-drawer-partner-card">
            <div className="b2b-drawer-partner-header">
              <div className="b2b-drawer-partner-avatar">
                <Building2 size={20} />
              </div>
              <div className="b2b-drawer-partner-info">
                <div className="b2b-drawer-partner-title">{partnerName}</div>
                <div className="b2b-drawer-partner-subtitle">
                  {b2bProfile?.gstin ? `GSTIN: ${b2bProfile.gstin}` : user?.email || 'Commercial Account'}
                </div>
              </div>
            </div>

            <div className={`b2b-drawer-tier-pill ${isWholesaleApproved ? 'approved' : 'pending'}`}>
              <span className="b2b-drawer-tier-dot" />
              <span>
                {isWholesaleApproved
                  ? tierName
                  : isWholesalePending
                  ? 'Verification Under Review'
                  : 'Dealer Application Required'}
              </span>
            </div>

            {!isWholesaleApproved && (
              <button
                type="button"
                className="b2b-drawer-check-status-btn"
                onClick={async () => {
                  try {
                    await refreshCustomerProfile();
                    showToast('Application status checked: Commercial review is currently in progress.');
                  } catch {
                    showToast('Application is currently under commercial review.');
                  }
                }}
              >
                <RefreshCw size={14} />
                <span>Check Live Status</span>
              </button>
            )}
          </div>

          {/* Section 1: Procurement Matrix */}
          <div className="b2b-drawer-section">
            <div className="b2b-drawer-section-label">Dealer Workspace</div>

            <Link
              href="/wholesale"
              onClick={closeMobileMenu}
              className={`b2b-drawer-item ${pathname === '/wholesale' ? 'active' : ''}`}
            >
              <div className="b2b-drawer-item-icon">
                <LayoutDashboard size={18} />
              </div>
              <div className="b2b-drawer-item-text">
                <strong>Dashboard Overview</strong>
                <span>Metrics, stock updates & desk notifications</span>
              </div>
              <ChevronRight size={16} className="b2b-drawer-arrow" />
            </Link>

            <Link
              href="/wholesale/catalog"
              onClick={closeMobileMenu}
              className={`b2b-drawer-item ${pathname.startsWith('/wholesale/catalog') || pathname.startsWith('/wholesale/product') ? 'active' : ''}`}
            >
              <div className="b2b-drawer-item-icon">
                <Grid size={18} />
              </div>
              <div className="b2b-drawer-item-text">
                <strong>Dealer Catalogue</strong>
                <span>All vehicle fitments & bulk MOQ prices</span>
              </div>
              <ChevronRight size={16} className="b2b-drawer-arrow" />
            </Link>

            <Link
              href="/wholesale/quick-order"
              onClick={closeMobileMenu}
              className={`b2b-drawer-item ${pathname.startsWith('/wholesale/quick-order') ? 'active' : ''}`}
            >
              <div className="b2b-drawer-item-icon">
                <Zap size={18} />
              </div>
              <div className="b2b-drawer-item-text">
                <strong>Quick Order Matrix</strong>
                <span>Rapid bulk SKU entry & one-click MOQ fill</span>
              </div>
              <span className="b2b-drawer-badge-pill">Rapid</span>
            </Link>

            <Link
              href="/wholesale/order-basket"
              onClick={closeMobileMenu}
              className={`b2b-drawer-item ${pathname.startsWith('/wholesale/order-basket') ? 'active' : ''}`}
            >
              <div className="b2b-drawer-item-icon">
                <ShoppingBag size={18} />
              </div>
              <div className="b2b-drawer-item-text">
                <strong>Procurement Basket</strong>
                <span>Review drafted lines & confirm PO</span>
              </div>
              {wholesaleBasketSkuCount > 0 ? (
                <span className="b2b-drawer-count-badge">{wholesaleBasketSkuCount}</span>
              ) : (
                <ChevronRight size={16} className="b2b-drawer-arrow" />
              )}
            </Link>
          </div>

          {/* Section 2: Management & Commercial */}
          <div className="b2b-drawer-section">
            <div className="b2b-drawer-section-label">Dealership Management</div>

            <Link
              href="/wholesale/orders"
              onClick={closeMobileMenu}
              className={`b2b-drawer-item ${pathname.startsWith('/wholesale/orders') ? 'active' : ''}`}
            >
              <div className="b2b-drawer-item-icon">
                <Package size={18} />
              </div>
              <div className="b2b-drawer-item-text">
                <strong>Commercial Orders</strong>
                <span>Factory pipeline milestones & dispatch tracking</span>
              </div>
              <ChevronRight size={16} className="b2b-drawer-arrow" />
            </Link>

            <Link
              href="/wholesale/quotes"
              onClick={closeMobileMenu}
              className={`b2b-drawer-item ${pathname.startsWith('/wholesale/quotes') ? 'active' : ''}`}
            >
              <div className="b2b-drawer-item-icon">
                <Bookmark size={18} />
              </div>
              <div className="b2b-drawer-item-text">
                <strong>Saved Assortments & Quotes</strong>
                <span>Fast movers & pre-packaged replenishment</span>
              </div>
              <ChevronRight size={16} className="b2b-drawer-arrow" />
            </Link>

            <Link
              href="/wholesale/account"
              onClick={closeMobileMenu}
              className={`b2b-drawer-item ${pathname.startsWith('/wholesale/account') ? 'active' : ''}`}
            >
              <div className="b2b-drawer-item-icon">
                <Building2 size={18} />
              </div>
              <div className="b2b-drawer-item-text">
                <strong>Dealer Account</strong>
                <span>Warehouse addresses, GSTIN & commercial terms</span>
              </div>
              <ChevronRight size={16} className="b2b-drawer-arrow" />
            </Link>
          </div>

          {/* Section 3: Commercial Assistance */}
          <div className="b2b-drawer-section">
            <div className="b2b-drawer-section-label">Dealer Support Desk</div>

            <button
              type="button"
              onClick={() => {
                closeMobileMenu();
                openSupportModal({
                  category: 'Dealer Verification & Fast-Track Approval',
                  initialMessage: 'Commercial inquiry from dealer mobile workspace.',
                });
              }}
              className="b2b-drawer-support-card"
              style={{ width: '100%', cursor: 'pointer', textAlign: 'left', background: 'none', border: '1px solid var(--cx-ink-100)' }}
            >
              <div className="b2b-drawer-support-icon">
                <Building2 size={18} />
              </div>
              <div className="b2b-drawer-support-text">
                <strong>Dealer Support Desk</strong>
                <span>Direct inquiry channel with CARXEN team</span>
              </div>
              <ChevronRight size={15} />
            </button>
          </div>

          {/* Bottom Actions: Switch to Retail & Sign out */}
          <div className="b2b-drawer-footer">
            <Link
              href="/shop"
              onClick={closeMobileMenu}
              className="b2b-drawer-switch-retail-btn"
            >
              <Store size={17} />
              <span>Switch to Retail Storefront</span>
            </Link>

            <button
              type="button"
              className="b2b-drawer-signout-btn"
              onClick={async () => {
                closeMobileMenu();
                await logout();
                router.push('/login');
              }}
            >
              <LogOut size={17} />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="cx-mm">
          <form className="cx-mm-search" role="search" onSubmit={handleSearch}>
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={activeCar?.m ? `Search parts for your ${activeCar.m}` : 'Search products'}
              aria-label="Search products"
              enterKeyHint="search"
            />
          </form>

          <nav className="cx-mm-shop" aria-label="Shop">
            {shopLinks.map((link, index) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMobileMenu}
                style={{ transitionDelay: `${0.12 + Math.min(index, 9) * 0.035}s` }}
              >
                <span>{link.label}</span>
                <ChevronRight size={18} aria-hidden="true" />
              </Link>
            ))}
          </nav>

          <nav className="cx-mm-account" aria-label="Your account">
            <Link href="/garage" onClick={closeMobileMenu}>
              <Car size={18} aria-hidden="true" />
              <span>{activeCar?.m ? `Garage: ${activeCar.m}` : 'My garage'}</span>
            </Link>
            <Link href="/wishlist" onClick={closeMobileMenu}>
              <Heart size={18} aria-hidden="true" />
              <span>Wishlist</span>
            </Link>
            <Link href={user ? '/account' : '/login'} onClick={closeMobileMenu}>
              <UserRound size={18} aria-hidden="true" />
              <span>{user ? 'My account' : 'Log in'}</span>
            </Link>
            <Link href="/wholesale" onClick={closeMobileMenu}>
              <Building2 size={18} aria-hidden="true" />
              <span>Dealer portal</span>
            </Link>
          </nav>

          <nav className="cx-mm-foot" aria-label="More">
            <Link href="/" onClick={closeMobileMenu}>Home</Link>
            <Link href="/#support" onClick={closeMobileMenu}>Help</Link>
            <Link href="/privacy" onClick={closeMobileMenu}>Privacy</Link>
            <Link href="/terms" onClick={closeMobileMenu}>Terms</Link>
          </nav>
        </div>
      )}
    </div>
  );
}

