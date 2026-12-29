'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Product } from '@/data/products';
import { formatINR, TINT_OPTIONS } from '@/data/products';
import { ProductArt } from '@/components/ProductArt';
import { getWholesaleProductPath } from '@/lib/product-url';
import { categoryLabel } from '@/lib/storefront/categories';
import { getWholesaleTiers } from '@/lib/storefront/wholesale-pricing';
import { getWholesaleQtyRules, snapWholesaleQty } from '@/lib/storefront/wholesale-qty';
import { WholesaleQtyStepper } from '@/components/wholesale/WholesaleQtyStepper';
import { Plus, Check, Layers, ChevronRight, Sparkles } from 'lucide-react';

export interface WholesaleProductCardProps {
  product: Product;
  quantity?: number;
  inBasketQty?: number;
  onQuantityChange?: (productId: number, qty: number) => void;
  onAddToBasket?: (product: Product, qty: number) => void;
  className?: string;
}

export function WholesaleProductCard({
  product,
  quantity,
  inBasketQty = 0,
  onQuantityChange,
  onAddToBasket,
  className = '',
}: WholesaleProductCardProps) {
  const router = useRouter();
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [isAdding, setIsAdding] = useState(false);

  // Use identical color options as storefront
  const colorOptions: {
    name: string;
    hex: string;
    filter: string;
    images?: string[];
    variantId?: number;
    price?: number;
    originalPrice?: number;
    wholesalePrice?: number;
    stockCount?: number | null;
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
        wholesalePrice: c.wholesalePrice,
        stockCount: c.stockCount,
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
  const activeTintFilter = activeColor?.filter;

  const activeProduct: Product = useMemo(
    () => ({
      ...product,
      id: activeColor?.variantId ?? product.id,
      p: typeof activeColor?.price === 'number' && activeColor.price > 0 ? activeColor.price : product.p,
      o: typeof activeColor?.originalPrice === 'number' ? activeColor.originalPrice : product.o,
      wholesalePrice:
        typeof activeColor?.wholesalePrice === 'number' && activeColor.wholesalePrice > 0
          ? activeColor.wholesalePrice
          : product.wholesalePrice,
      stockCount: activeColor?.stockCount !== undefined ? activeColor.stockCount : product.stockCount,
      inStock: activeColor?.inStock !== undefined ? activeColor.inStock : product.inStock,
      image: activeColor?.images?.[0] || product.image,
    }),
    [product, activeColor],
  );

  const { minQty: moq, enforcePack, packSize } = getWholesaleQtyRules(activeProduct);
  const isCustom = Boolean(activeProduct.isCustomProduct);
  const maxCustomQty = isCustom ? Math.max(0, Math.floor(activeProduct.stockCount ?? 0)) : null;
  const isOutOfStock = isCustom && (activeProduct.inStock === false || (maxCustomQty ?? 0) <= 0);
  const insufficientForMoq = isCustom && !isOutOfStock && maxCustomQty !== null && maxCustomQty < moq;
  const cannotOrder = isOutOfStock || insufficientForMoq;
  const rawQty = quantity !== undefined ? quantity : (inBasketQty > 0 ? inBasketQty : moq);
  const currentQty = snapWholesaleQty(activeProduct, rawQty, maxCustomQty);

  const tiers = useMemo(() => getWholesaleTiers(activeProduct), [activeProduct]);
  const t1 = tiers[0]?.unitPrice || Math.round(activeProduct.p * 0.85);
  const t2 = tiers[1]?.unitPrice || Math.round(activeProduct.p * 0.75);
  const t2Min = tiers[1]?.minQty || 15;
  const retailPrice = activeProduct.o || activeProduct.p;
  const marginPercent = Math.round(((retailPrice - t1) / retailPrice) * 100);

  const handleCardClick = () => {
    router.push(getWholesaleProductPath(activeProduct));
  };

  const handleQtyChange = (val: number) => {
    if (cannotOrder) return;
    const bounded = maxCustomQty !== null ? Math.min(maxCustomQty, Math.max(moq, val)) : Math.max(moq, val);
    if (onQuantityChange) {
      onQuantityChange(activeProduct.id, bounded);
    }
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock || insufficientForMoq) return;
    setIsAdding(true);
    if (onAddToBasket) {
      onAddToBasket(activeProduct, currentQty);
    }
    setTimeout(() => setIsAdding(false), 700);
  };

  const categoryName = product.categoryLabel?.trim() || categoryLabel(product.c);
  const seriesLabel = product.s
    ? /\bseries\b/i.test(product.s)
      ? product.s.trim()
      : `${product.s.trim()} Series`
    : '';

  const getFitmentString = (): string => {
    if (!product.fitment) return 'Universal Fit';
    if (typeof product.fitment === 'string') return product.fitment;
    if (Array.isArray(product.fitment)) return product.fitment.join(', ');
    if (typeof product.fitment === 'object') {
      const obj = product.fitment as Record<string, any>;
      return `${obj.brand || ''} ${obj.model || ''}`.trim() || 'Custom-Fit';
    }
    return 'Custom-Fit';
  };

  const fitmentLabel = getFitmentString();
  const isDraftDifferent = inBasketQty > 0 && currentQty !== inBasketQty;
  const isInBasket = inBasketQty > 0 && !isDraftDifferent;

  return (
    <article
      className={`ws-product-card ${className}`}
      data-id={product.id}
    >
      {/* Media Box */}
      <div className="ws-card-media" onClick={handleCardClick} title="View wholesale product specifications">
        {/* Top-Left Minimal MOQ Indicator */}
        <div className="ws-card-badges">
          <span className="ws-card-badge moq">
            <span className="ws-card-badge-dot" />
            <span>MOQ: {moq}</span>
          </span>
          {isOutOfStock ? (
            <span
              className="ws-card-badge"
              style={{ background: 'var(--cx-red-50)', color: 'var(--cx-text-brand)', borderColor: 'var(--cx-red-200)' }}
            >
              <span className="ws-card-badge-dot" style={{ background: 'var(--cx-red-500)' }} />
              <span>Out of Stock</span>
            </span>
          ) : insufficientForMoq ? (
            <span
              className="ws-card-badge"
              style={{ background: 'var(--cx-amber-50)', color: 'var(--cx-text-brand)', borderColor: 'var(--cx-amber-200)' }}
            >
              <span className="ws-card-badge-dot" style={{ background: 'var(--cx-amber-400)' }} />
              <span>Only {maxCustomQty} Left</span>
            </span>
          ) : isCustom && maxCustomQty !== null && maxCustomQty <= 15 ? (
            <span
              className="ws-card-badge"
              style={{ background: 'var(--cx-amber-50)', color: 'var(--cx-text-warning)', borderColor: 'var(--cx-amber-200)' }}
            >
              <span className="ws-card-badge-dot" style={{ background: 'var(--cx-amber-400)' }} />
              <span>Only {maxCustomQty} Left</span>
            </span>
          ) : null}
        </div>

        {/* Artwork */}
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

        {/* Quick View Link Indicator */}
        <div className="ws-card-hover-overlay">
          <span>View B2B Details</span>
          <ChevronRight size={14} />
        </div>
      </div>

      {/* Info Section */}
      <div className="ws-card-info">
        <div className="ws-card-info-top">
          {/* Category & Rating row */}
          <div className="ws-card-meta-row">
            <span className="ws-card-category">{categoryName}</span>
            {product.rv > 0 && (
              <div className="ws-card-rating">
                <span className="ws-card-star">★</span>
                <span className="ws-card-score">{product.r.toFixed(1)}</span>
                <span className="ws-card-count">({product.rv})</span>
              </div>
            )}
          </div>

          {/* Product Title */}
          <h3
            className="ws-card-title"
            onClick={handleCardClick}
            title={product.n}
          >
            {product.n}
          </h3>

          {/* Vehicle Fitment & Series Feature Chips (strict single line) */}
          <div className="ws-card-chips">
            <span className="ws-card-chip fit" title={fitmentLabel}>
              <span className="ws-chip-text">{fitmentLabel}</span>
            </span>
            {seriesLabel && (
              <span className="ws-card-chip series" title={seriesLabel}>
                {seriesLabel}
              </span>
            )}
          </div>

          {/* Color Finish Swatches (uniform reserved slot for row alignment) */}
          <div className="ws-card-swatches-wrap" onClick={(e) => e.stopPropagation()}>
            {colorOptions.length > 0 ? (
              <>
                <span className="ws-card-swatch-label" title={activeColor?.name || ''}>
                  {activeColor?.name ? `Finish: ${activeColor.name}` : 'Finish'}
                </span>
                <div className="ws-card-swatches">
                  {colorOptions.map((color, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`ws-card-swatch ${selectedColorIdx === idx ? 'active' : ''}`}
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
              </>
            ) : (
              <span className="ws-card-swatch-label">Standard OEM Finish</span>
            )}
          </div>
        </div>

        {/* Bottom Pricing & Order Action (pinned to bottom) */}
        <div className="ws-card-info-bottom">
          {/* Price Stack: 2 strict non-wrapping lines */}
          <div className="ws-card-price-stack">
            <div className="ws-card-price-primary">
              <div className="ws-card-price-main">
                <span className="ws-card-price-wholesale">{formatINR(t1)}</span>
                <span className="ws-card-price-unit">/ unit</span>
              </div>
              {marginPercent > 0 && (
                <span className="ws-card-margin-pill">
                  {marginPercent}% Margin
                </span>
              )}
            </div>
            <div className="ws-card-tier2-teaser">
              {retailPrice > t1 && (
                <>
                  <span className="ws-card-price-retail">MRP {formatINR(retailPrice)}</span>
                  <span className="ws-tier2-dot">·</span>
                </>
              )}
              <span>Vol ({t2Min}+):</span>
              <strong>{formatINR(t2)}/u</strong>
            </div>
          </div>

          {/* Order Actions: Stepper + Add to Basket */}
          <div className="ws-card-actions" onClick={(e) => e.stopPropagation()}>
            <WholesaleQtyStepper
              product={product}
              value={currentQty}
              maxQty={maxCustomQty}
              disabled={cannotOrder}
              onChange={handleQtyChange}
              wrapperClassName="ws-card-stepper"
              buttonClassName="ws-card-stepper-btn"
              inputClassName="ws-card-stepper-input"
              iconSize={13}
            />

            {cannotOrder ? (
              <button
                type="button"
                disabled
                className="ws-card-add-btn"
                style={{ opacity: 0.55, cursor: 'not-allowed', background: 'var(--cx-ink-50)', color: 'var(--cx-text-muted)', borderColor: 'var(--cx-border-strong)' }}
                title={
                  isOutOfStock
                    ? 'Currently out of stock'
                    : `Only ${maxCustomQty} unit(s) available, below MOQ (${moq})`
                }
              >
                <span>{isOutOfStock ? 'Out of Stock' : `Only ${maxCustomQty} (< MOQ)`}</span>
              </button>
            ) : (
              <button
                type="button"
                className={`ws-card-add-btn ${isInBasket ? 'in-basket' : ''} ${isAdding ? 'animating' : ''}`}
                onClick={handleAdd}
                title={isInBasket ? 'Currently in Order Basket' : 'Add batch to wholesale order basket'}
              >
                {isInBasket ? (
                  <>
                    <Check size={14} className="ws-btn-check-icon" />
                    <span>In Basket ({inBasketQty})</span>
                  </>
                ) : isDraftDifferent ? (
                  <>
                    <Plus size={14} />
                    <span>Update ({currentQty})</span>
                  </>
                ) : (
                  <>
                    <Plus size={14} />
                    <span>Add ({currentQty})</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
