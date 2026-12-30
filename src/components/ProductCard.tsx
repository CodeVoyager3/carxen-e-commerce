'use client';

import React, { useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Product } from '@/data/products';
import { formatINR } from '@/data/products';
import { ProductArt } from '@/components/ProductArt';
import { getProductPath } from '@/lib/product-url';
import './product-card.css';

export interface ProductCardProps {
  product: Product;
  isSpot?: boolean;
  isFav: boolean;
  onToggleFav: (productId: number) => void;
  onAddToCart: (productId: number, qty?: number) => void;
  onOpenCart?: () => void;
  onTagClick?: (tag: string) => void;
  fitText?: string | null;
  isCustomFitBadge?: boolean;
  collectionBadge?: { type: 'new' | 'best'; label: string } | null;
  className?: string;
}

export function ProductCard({
  product,
  isSpot = false,
  isFav,
  onToggleFav,
  onAddToCart,
  onOpenCart,
  onTagClick: _onTagClick,
  fitText,
  isCustomFitBadge = false,
  collectionBadge = null,
  className = '',
}: ProductCardProps) {
  const router = useRouter();
  const prefetchedRef = useRef(false);
  const [isAdding, setIsAdding] = useState(false);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);

  // Use the EXACT SAME color options that are displayed on the individual product page
  const colorOptions: {
    name: string;
    hex: string;
    filter: string;
    images?: string[];
    variantId?: number;
    price?: number;
    originalPrice?: number;
    inStock?: boolean;
  }[] = useMemo(() => {
    if (product.colors && product.colors.length > 0) {
      return product.colors.map((c) => ({
        name: c.name,
        hex: c.hex,
        filter: c.filter || 'none',
        images: Array.isArray(c.images) && c.images.length > 0 ? c.images : undefined,
        variantId: c.variantId,
        price: c.price,
        originalPrice: c.originalPrice,
        inStock: c.inStock,
      }));
    }
    const tints =
      product.tintOptions && product.tintOptions.length > 0
        ? product.tintOptions
        : [];
    return tints.map((t) => ({
      name: t[0],
      filter: t[1],
      hex: t[2],
      images: undefined,
    }));
  }, [product]);

  const activeColor = colorOptions[selectedColorIdx];
  const activeProductId = activeColor?.variantId ?? product.id;
  const activePrice =
    typeof activeColor?.price === 'number' && activeColor.price > 0 ? activeColor.price : product.p;
  const activeOriginalPrice =
    typeof activeColor?.originalPrice === 'number' ? activeColor.originalPrice : product.o;
  const activeTintFilter = activeColor?.filter;

  const handlePrefetch = () => {
    if (prefetchedRef.current) return;
    prefetchedRef.current = true;
    router.prefetch(getProductPath(activeProductId, product.n));
  };

  const discountPercent =
    activeOriginalPrice && activeOriginalPrice > activePrice
      ? Math.round(((activeOriginalPrice - activePrice) / activeOriginalPrice) * 100)
      : 0;

  const isOutOfStock =
    product.isCustomProduct === true &&
    (activeColor?.inStock !== undefined ? activeColor.inStock === false : product.inStock === false);

  const handleAddClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    setIsAdding(true);
    onAddToCart(activeProductId, 1);
    if (onOpenCart) {
      onOpenCart();
    }
    setTimeout(() => setIsAdding(false), 800);
  };

  const [isPopping, setIsPopping] = useState(false);

  const handleFavClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isFav) {
      setIsPopping(true);
      setTimeout(() => setIsPopping(false), 700);
    }
    onToggleFav(product.id);
  };

  // At most one tag on the photo, and only when it changes the decision. The
  // discount belongs with the price.
  const badge = isOutOfStock
    ? 'Out of stock'
    : collectionBadge?.label || (product.nw ? 'New' : null);

  const href = getProductPath(activeProductId, product.n);
  const cleanFit = fitText?.replace(/^[✓✔\s]+/, '');
  const fitsCar = Boolean(cleanFit && /^fits/i.test(cleanFit));

  return (
    <article
      className={`sv-pcard ${isOutOfStock ? 'is-out' : ''} ${className}`}
      data-id={product.id}
      onMouseEnter={handlePrefetch}
      onFocus={handlePrefetch}
    >
      <div className="sv-pcard-media">
        <ProductArt
          product={{
            ...product,
            image: colorOptions[selectedColorIdx]?.images?.[0] || product.image,
          }}
          style={{
            filter:
              (!colorOptions[selectedColorIdx]?.images || colorOptions[selectedColorIdx]?.images.length === 0) &&
              activeTintFilter &&
              activeTintFilter !== 'none'
                ? activeTintFilter
                : undefined,
          }}
        />
        {badge && <span className="sv-pcard-badge">{badge}</span>}
        <button
          className={`sv-pcard-hrt ${isFav ? 'on' : ''} ${isPopping ? 'pop' : ''}`}
          onClick={handleFavClick}
          aria-pressed={isFav}
          aria-label={`Save ${product.n} to wishlist`}
          type="button"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 20s-7-4.6-9-9A5.2 5.2 0 0 1 12 6.4 5.2 5.2 0 0 1 21 11c-2 4.4-9 9-9 9z" />
          </svg>
        </button>
        {/* Mouse and keyboard shortcut. On touch the card opens the product, where
            colour and fit are confirmed before buying. */}
        {!isOutOfStock && (
          <button
            type="button"
            className={`sv-pcard-btn ${isAdding ? 'ok' : ''}`}
            onClick={handleAddClick}
            aria-label={`Add ${product.n} to cart`}
          >
            {isAdding ? 'Added' : 'Add to cart'}
          </button>
        )}
      </div>

      <h3 className="sv-pcard-title">
        <Link href={href}>{product.n}</Link>
      </h3>

      {fitsCar && <p className="sv-pcard-fit">{cleanFit}</p>}

      <div className="sv-pcard-price-row">
        <p className="sv-pcard-prices">
          <span className="sv-pcard-now">{formatINR(activePrice)}</span>
          {discountPercent > 0 && activeOriginalPrice && (
            <>
              <s className="sv-pcard-old">{formatINR(activeOriginalPrice)}</s>
              <span className="sv-pcard-save">{discountPercent}% off</span>
            </>
          )}
        </p>
        {product.rv > 0 && (
          <p className="sv-pcard-rating">
            <span className="star" aria-hidden="true">★</span>
            <span className="cx-sr-only">Rated</span> {product.r.toFixed(1)}
            <span className="count">({product.rv})</span>
          </p>
        )}
      </div>

      {colorOptions.length > 1 && (
        <div className="sv-pcard-swatches" role="group" aria-label="Colours">
          {colorOptions.slice(0, 5).map((color, idx) => (
            <button
              key={idx}
              type="button"
              className={`sv-pcard-swatch ${selectedColorIdx === idx ? 'active' : ''}`}
              title={color.name}
              aria-label={color.name}
              aria-pressed={selectedColorIdx === idx}
              onClick={() => setSelectedColorIdx(idx)}
            >
              <i style={{ backgroundColor: color.hex }} />
            </button>
          ))}
        </div>
      )}
    </article>
  );
}
