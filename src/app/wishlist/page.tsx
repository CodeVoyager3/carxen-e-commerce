'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { formatINR, isCustomFit } from '@/data/products';
import { fitBadgeText } from '@/lib/storefront/fitment';
import { CatalogState } from '@/components/CatalogState';
import { ProductCard } from '@/components/ProductCard';
import { Footer } from '@/components/Footer';
import {
  Heart,
  ShoppingBag,
  Trash2,
  ArrowRight,
  CarFront,
} from 'lucide-react';
import './wishlist.css';

export default function WishlistPage() {
  const router = useRouter();
  const {
    fav,
    toggleFav,
    isFav,
    addToCart,
    openCart,
    car,
    products,
    catalogStatus,
    catalogError,
    retryCatalog,
    showToast,
  } = useApp();

  const activeCar = car || null;
  const favProducts = useMemo(() => {
    return products.filter((p) => fav.includes(p.id));
  }, [products, fav]);

  const recommendedProducts = useMemo(() => {
    return products.filter((p) => !fav.includes(p.id)).slice(0, 4);
  }, [products, fav]);

  const handleMoveAllToCart = () => {
    if (favProducts.length === 0) return;
    favProducts.forEach((p) => addToCart(p.id, 1));
    openCart();
    showToast(`Added ${favProducts.length} items to your cart`);
  };

  const handleClearAll = () => {
    if (fav.length === 0) return;
    fav.forEach((id) => toggleFav(id));
    showToast('Cleared all saved items');
  };

  return (
    <>
    <div role="main" className="in-shop" style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <section className="pp on" id="v-pg" style={{ paddingTop: '28px' }}>
        <div className="wl-page-wrap" id="pgIn">
          {/* Subtle Heading Text & Header Bar */}
          <div className="wl-header-bar">
            <div>
              <div className="wl-title-row">
                <h1 className="wl-title">
                  Wishlist
                </h1>
                {favProducts.length > 0 && (
                  <span className="wl-count-badge">
                    {favProducts.length} {favProducts.length === 1 ? 'item' : 'items'}
                  </span>
                )}
              </div>
            </div>

            {/* Quick Actions (when items exist) */}
            {favProducts.length > 0 && (
              <div className="wl-actions-group">
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="wl-btn-clear"
                >
                  <Trash2 size={13} />
                  <span>Clear all</span>
                </button>
                <button
                  type="button"
                  onClick={handleMoveAllToCart}
                  className="wl-btn-move-all"
                >
                  <ShoppingBag size={14} />
                  <span>Move all to cart</span>
                </button>
              </div>
            )}
          </div>

          {catalogStatus !== 'ready' ? (
            <CatalogState
              status={catalogStatus}
              error={catalogError}
              onRetry={retryCatalog}
            />
          ) : favProducts.length > 0 ? (
            <>
              {/* Grid of Product Cards */}
              <div className="wl-grid">
                {favProducts.map((p) => {
                  const custom = isCustomFit(p);
                  return (
                    <ProductCard
                      key={p.id}
                      product={p}
                      isFav={isFav(p.id)}
                      onToggleFav={toggleFav}
                      onAddToCart={addToCart}
                      onOpenCart={openCart}
                      fitText={fitBadgeText(p, activeCar)}
                      isCustomFitBadge={custom}
                    />
                  );
                })}
              </div>
            </>
          ) : (
            <div>
              {/* Empty State Card */}
              <div className="wl-empty-card">
                <div className="wl-empty-icon-wrap">
                  <Heart size={28} className="stroke-[1.8]" />
                </div>
                <h2 className="wl-empty-title">
                  Your Wishlist is Empty
                </h2>
                <p className="wl-empty-text">
                  {activeCar ? (
                    <>You haven&apos;t saved any parts for your <strong>{activeCar.y} {activeCar.b} {activeCar.m}</strong> yet. Tap the heart on any component to keep it here for your build.</>
                  ) : (
                    <>You haven&apos;t saved any parts yet. Tap the heart on any component to keep it here for your build.</>
                  )}
                </p>
                <div className="wl-empty-actions">
                  <Link href="/shop" className="wl-btn-primary">
                    <ShoppingBag size={14} />
                    <span>Browse Catalog</span>
                  </Link>
                  <Link href="/account?tab=garage" className="wl-btn-secondary">
                    <CarFront size={14} />
                    <span>Manage Garage</span>
                  </Link>
                </div>
              </div>

              {/* Recommended Upgrades Section for Active Car */}
              {recommendedProducts.length > 0 && (
                <div className="wl-recom-wrap">
                  <div className="wl-recom-head">
                    <div>
                      <div className="wl-recom-eyebrow">
                        Recommended Upgrades
                      </div>
                      <h3 className="wl-recom-title">
                        {activeCar ? `Trending Parts for your ${activeCar.m}` : 'Trending Parts'}
                      </h3>
                    </div>
                    <Link href="/shop" className="wl-recom-link">
                      <span>View catalog</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>

                  <div className="wl-grid">
                    {recommendedProducts.map((p) => {
                      const custom = isCustomFit(p);
                      return (
                        <ProductCard
                          key={p.id}
                          product={p}
                          isFav={isFav(p.id)}
                          onToggleFav={toggleFav}
                          onAddToCart={addToCart}
                          onOpenCart={openCart}
                          fitText={fitBadgeText(p, activeCar)}
                          isCustomFitBadge={custom}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
    <Footer />
    </>
  );
}
