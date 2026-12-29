'use client';

import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Search, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ProductArt } from '@/components/ProductArt';
import { formatINR } from '@/data/products';
import { getProductPath } from '@/lib/product-url';
import { useDialog } from '@/hooks/use-dialog';

const MAX_RESULTS = 6;

/** Full-width product search with instant results from the loaded catalogue. */
export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { products, categories } = useApp();
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const term = useDeferredValue(query.trim().toLowerCase());

  useDialog(dialogRef, open, onClose, { initialFocus: 'input' });

  useEffect(() => {
    if (!open) return;
    document.body.classList.add('lock');
    return () => document.body.classList.remove('lock');
  }, [open]);

  const results = useMemo(() => {
    if (!term) return [];
    const words = term.split(/\s+/);
    return products
      .filter((product) => {
        const haystack =
          `${product.n} ${product.categoryLabel || product.c} ${product.s} ${(product.tags || []).join(' ')}`.toLowerCase();
        return words.every((word) => haystack.includes(word));
      })
      .slice(0, MAX_RESULTS);
  }, [products, term]);

  if (!open) return null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    onClose();
    router.push(value ? `/shop?q=${encodeURIComponent(value)}` : '/shop');
  };

  return (
    <div className="sv-search-scrim" onClick={onClose}>
      <div
        ref={dialogRef}
        className="sv-search"
        role="dialog"
        aria-modal="true"
        aria-label="Search products"
        onClick={(event) => event.stopPropagation()}
      >
        <form className="sv-search-bar" onSubmit={submit} role="search">
          <Search size={20} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Seat covers, 7D mats, steering covers"
            aria-label="Search products"
            autoComplete="off"
            enterKeyHint="search"
          />
          <button type="button" className="sv-search-close" onClick={onClose} aria-label="Close search">
            <X size={18} aria-hidden="true" />
          </button>
        </form>

        {!term && categories.length > 0 && (
          <div className="sv-search-cats">
            {categories.slice(0, 8).map((category) => (
              <Link
                key={category.id}
                href={`/shop?group=${encodeURIComponent(category.slug)}`}
                onClick={onClose}
              >
                {category.name}
              </Link>
            ))}
          </div>
        )}

        <p className="cx-sr-only" role="status">
          {term ? `${results.length} suggestions` : ''}
        </p>

        {term && results.length > 0 && (
          <ul className="sv-search-results">
            {results.map((product) => (
              <li key={product.id}>
                <Link href={getProductPath(product)} onClick={onClose}>
                  <span className="sv-search-thumb"><ProductArt product={product} /></span>
                  <span className="sv-search-name">
                    <strong>{product.n}</strong>
                    <span>{product.categoryLabel || product.c}</span>
                  </span>
                  <span className="sv-search-price">{formatINR(product.p)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {term && results.length === 0 && (
          <p className="sv-search-empty">
            No matches for “{query.trim()}”. Try a product type, such as “floor mats”.
          </p>
        )}

        {term && results.length > 0 && (
          <button type="button" className="sv-search-all" onClick={submit}>
            See all results <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
