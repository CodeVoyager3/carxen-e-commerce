'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { Product } from '@/data/products';
import { formatINR, TINT_OPTIONS } from '@/data/products';
import { ProductArt } from '@/components/ProductArt';
import { getProductPath } from '@/lib/product-url';
import {
  categoryLabel,
  isMatCategory,
  isSeatCategory,
  isSteeringCategory,
} from '@/lib/storefront/categories';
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

  const handleCardClick = () => {
    router.push(getProductPath(activeProductId, product.n));
  };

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

  const isSeats = isSeatCategory(product.c);
  const isMats = isMatCategory(product.c);
  const isSteering = isSteeringCategory(product.c);

  const categoryName = (() => {
    if (product.categoryLabel) return product.categoryLabel;
    switch (true) {
      case isSeats:
        return 'Seat Covers';
      case isMats:
        return 'Floor Mats';
      case isSteering:
        return 'Steering Covers';
      default:
        return categoryLabel(product.c);
    }
  })();

  // First meaningful line from the factory spec sheet — reacts live to the
  // currently selected colour swatch when colour options are present.
  const specChip = (() => {
    const specs = Array.isArray(product.sp) ? product.sp : [];
    const find = (pattern: RegExp) => specs.find(([key]) => pattern.test(key.trim()));
    const design = find(/^design( pattern)?$/i);
    const selectedColourName = colorOptions.length > 0 ? activeColor?.name?.trim() : undefined;
    if (selectedColourName) {
      return design ? `${design[1]} · ${selectedColourName}` : selectedColourName;
    }
    const colour = find(/^(upper|colour|color|fabric|material|mat type)$/i);
    if (design && colour) return `${design[1]} · ${colour[1]}`;
    const fallback =
      design || colour || specs.find(([key]) => !/^(item code|uom|hsn|gst|sku)$/i.test(key.trim()));
    return fallback ? fallback[1] : null;
  })();

  // Single subtle luxury tag matching clean UI
  const badge = (() => {
    if (isOutOfStock) return { type: 'sale', label: 'Out of Stock' };
    if (collectionBadge) return collectionBadge;
    if (isCustomFitBadge && fitText && isMats && (product.id === 2 || !product.o)) {
      return { type: 'fit', label: fitText.replace(/^[✓✔\s]+/, '') };
    }
    if (discountPercent > 0) return { type: 'sale', label: `${discountPercent}% OFF` };
    if (product.top || product.spot || (product.soldCount && product.soldCount > 0)) {
      return { type: 'best', label: 'Best Seller' };
    }
    if (product.nw) return { type: 'new', label: 'New' };
    if (isCustomFitBadge && fitText) return { type: 'fit', label: fitText.replace(/^[✓✔\s]+/, '') };
    return null;
  })();

  const fitLabel =
    fitText?.replace(/^[✓✔\s]+/, '') ||
    (product.customFit !== false ? 'Custom fit' : 'Universal fit');

  return (
    <article
      className={`sv-pcard ${className}`}
      data-id={product.id}
      onMouseEnter={handlePrefetch}
      onFocus={handlePrefetch}
    >
      {/* Full-bleed rounded media frame */}
      <div className="sv-pcard-media" onClick={handleCardClick}>
        {badge && (
          <span className={`sv-pcard-badge sv-pcard-badge--${badge.type}`}>
            {(badge.type === 'sale' || badge.type === 'new') && (
              <span className="sv-pcard-badge-dot" />
            )}
            <span>{badge.label}</span>
          </span>
        )}

        <button
          className={`sv-pcard-hrt ${isFav ? 'on' : ''} ${isPopping ? 'pop' : ''}`}
          onClick={handleFavClick}
          aria-label={isFav ? 'Remove from wishlist' : 'Add to wishlist'}
          type="button"
        >
          <svg viewBox="0 0 24 24">
            <path d="M12 20s-7-4.6-9-9A5.2 5.2 0 0 1 12 6.4 5.2 5.2 0 0 1 21 11c-2 4.4-9 9-9 9z" />
          </svg>
        </button>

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
      </div>

      {/* Clean CarXen Editorial Editorial Info */}
      <div className="sv-pcard-body">
        <div className="sv-pcard-top">
          <div className="sv-pcard-meta">
            <span className="sv-pcard-cat">{categoryName}</span>
            {product.rv > 0 && (
              <div className="sv-pcard-rating">
                <span className="star">★</span>
                <span>{product.r.toFixed(1)}</span>
                <span className="count">({product.rv})</span>
              </div>
            )}
          </div>

          <h3 className="sv-pcard-title" onClick={handleCardClick} title={product.n}>
            {product.n}
          </h3>

          <div className="sv-pcard-spec-line">
            <span className="sv-pcard-fit">{fitLabel}</span>
            {specChip && (
              <>
                <span className="sv-pcard-spec-dot" aria-hidden="true" />
                <span className="sv-pcard-color-label" title={specChip}>
                  {specChip}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="sv-pcard-bottom">
          <div className="sv-pcard-price-row">
            <div className="sv-pcard-prices">
              <span className="sv-pcard-now">{formatINR(activePrice)}</span>
              {activeOriginalPrice && activeOriginalPrice > activePrice && (
                <span className="sv-pcard-old">{formatINR(activeOriginalPrice)}</span>
              )}
            </div>

            {colorOptions.length > 1 && (
              <div className="sv-pcard-swatches" aria-label="Color options">
                {colorOptions.slice(0, 5).map((color, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`sv-pcard-swatch ${selectedColorIdx === idx ? 'active' : ''}`}
                    style={{ backgroundColor: color.hex }}
                    title={color.name}
                    aria-label={`Select ${color.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedColorIdx(idx);
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            className={`sv-pcard-btn ${isAdding ? 'ok' : ''}`}
            onClick={handleAddClick}
            aria-label={isOutOfStock ? `${product.n} is out of stock` : `Add ${product.n} to cart`}
          >
            {isOutOfStock ? (
              <span>Out of Stock</span>
            ) : isAdding ? (
              <>
                <svg viewBox="0 0 24 24" strokeWidth="2.4" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20 6L9 17l-5-5" />
                </svg>
                <span>Added</span>
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" strokeWidth="2" fill="none" stroke="currentColor">
                  <circle cx="9" cy="20" r="1.5" />
                  <circle cx="18" cy="20" r="1.5" />
                  <path d="M1 1h4l2.68 12.39a2 2 0 0 0 2 1.61h8.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
                <span>Add to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
