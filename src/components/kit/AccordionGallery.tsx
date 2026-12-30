'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export interface AccordionPanel {
  id: string;
  title: string;
  text: string;
  cta: string;
  href: string;
  image: string;
  fallback: string;
}

/**
 * Side-by-side photo panels; the one you point at or tab to opens up. Built on
 * flex-grow, so it needs no measuring and works before the script loads.
 */
export function AccordionGallery({ panels }: { panels: AccordionPanel[] }) {
  const [active, setActive] = useState(0);
  return (
    <ul className="cx-acc">
      {panels.map((panel, i) => (
        <li
          key={panel.id}
          className={`cx-acc-panel ${i === active ? 'is-open' : ''}`}
          onPointerEnter={(event) => event.pointerType === 'mouse' && setActive(i)}
          onFocus={() => setActive(i)}
          onClick={() => setActive(i)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={panel.image}
            alt=""
            loading="lazy"
            decoding="async"
            onError={(event) => {
              if (!event.currentTarget.src.endsWith(panel.fallback)) event.currentTarget.src = panel.fallback;
            }}
          />
          <div className="cx-acc-body">
            <h3>{panel.title}</h3>
            <div className="cx-acc-more">
              <p>{panel.text}</p>
              <Link href={panel.href} className="cx-link">
                {panel.cta} <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
