'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FlowingMenu } from '@/components/kit/FlowingMenu';
import { useApp } from '@/context/AppContext';
import type { Product } from '@/data/products';
import type { StorefrontCategory } from '@/lib/storefront/types';

const MAX_TILES = 9;

/** Stills used only when a category has neither artwork nor a product photo. */
const FALLBACKS: [RegExp, string][] = [
  [/mat|floor/i, '/brand/mat-ribbed.webp'],
  [/steer|console/i, '/brand/steering-stitch.webp'],
  [/neck|pillow|rest/i, '/brand/neck-pillow.webp'],
  [/boot|trunk|organi/i, '/brand/boot-organiser.webp'],
  [/arm/i, '/brand/armrest-stitch.webp'],
  [/seat|interior/i, '/brand/seat-quilted.webp'],
];

const isImage = (value?: string | null): value is string => !!value && /^(https?:\/\/|\/|data:image)/.test(value);

function tileImage(category: StorefrontCategory, products: Product[]) {
  if (isImage(category.artKey)) return category.artKey;
  const slug = category.slug.toLowerCase();
  const product = products.find(
    (item) => (item.categoryId === category.id || (item.c || '').toLowerCase() === slug) && isImage(item.image),
  );
  return (
    product?.image || FALLBACKS.find(([pattern]) => pattern.test(category.name))?.[1] || '/brand/cabin-console.webp'
  );
}

/** What CarXen sells, at a glance, straight from the live catalogue. */
export function HomeCategories() {
  const { categories, products } = useApp();

  const tiles = useMemo(() => {
    const list = categories.flatMap((group) =>
      group.children.length > 0
        ? group.children.map((category) => ({
            category,
            href: `/shop?group=${encodeURIComponent(group.slug)}&cat=${encodeURIComponent(category.slug)}`,
          }))
        : [{ category: group, href: `/shop?group=${encodeURIComponent(group.slug)}` }],
    );
    const stocked = list.filter(({ category }) => category.totalProductCount > 0 || category.productCount > 0);
    return (stocked.length > 0 ? stocked : list)
      .sort((a, b) => b.category.totalProductCount - a.category.totalProductCount)
      .slice(0, MAX_TILES)
      .map(({ category, href }) => ({ id: category.id, name: category.name, count: category.totalProductCount || category.productCount, href, image: tileImage(category, products) }));
  }, [categories, products]);

  const menu = useMemo(
    () =>
      tiles.map((tile) => ({
        text: tile.name,
        link: tile.href,
        image: tile.image,
        meta: tile.count > 0 ? `${tile.count} ${tile.count === 1 ? 'part' : 'parts'}` : undefined,
      })),
    [tiles],
  );

  if (tiles.length < 2) return null;

  return (
    <section className="cx-home-cats" id="shop-by-category" aria-labelledby="home-cats-title">
      <div className="sv-wrap">
        <div className="cx-row-head hm-cats-head">
          <h2 id="home-cats-title">Shop by category</h2>
          <Link href="/shop" className="cx-link">All parts <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </div>

      {/* Mouse: an index that opens each range as you pass over it. */}
      <div className="hm-index">
        <FlowingMenu
          ariaLabel="Shop by category"
          align="left"
          showArrow
          intro={false}
          speed={90}
          imageShape="rounded"
          bgColor="transparent"
          textColor="var(--cx-text)"
          borderColor="var(--cx-border-strong)"
          marqueeBgColor="var(--cx-brand)"
          marqueeTextColor="var(--cx-white)"
          items={menu}
        />
      </div>

      {/* Touch: photos you can tap. */}
      <div className="sv-wrap">
        <ul className="cx-cat-grid">
          {tiles.map((tile) => (
            <li key={tile.id}>
              <Link href={tile.href} className="cx-cat-tile">
                <span className="cx-cat-img">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={tile.image} alt="" loading="lazy" decoding="async" />
                </span>
                <span className="cx-cat-name">{tile.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
