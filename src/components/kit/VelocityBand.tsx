'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * One line of large type that drifts on its own and is pushed by the page: the
 * faster you scroll, the faster it runs, in the direction you scroll.
 */
export function VelocityBand({ items, label }: { items: string[]; label: string }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const row = track.current;
    if (!el || !row || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let x = 0;
    let velocity = 0;
    let lastY = window.scrollY;
    let half = row.scrollWidth / 2;
    let visible = false;

    const tick = (_time: number, delta: number) => {
      if (!half) return;
      const y = window.scrollY;
      velocity += ((y - lastY) / Math.max(delta, 1) - velocity) * 0.12;
      lastY = y;
      x -= (0.045 + velocity * 0.32) * delta;
      x = gsap.utils.wrap(-half, 0, x);
      row.style.transform = `translate3d(${x}px, 0, 0)`;
    };
    // Costs nothing while it is off screen.
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === visible) return;
      visible = entry.isIntersecting;
      lastY = window.scrollY;
      if (visible) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    });
    seen.observe(el);
    const sized = new ResizeObserver(() => {
      half = row.scrollWidth / 2;
    });
    sized.observe(row);

    return () => {
      gsap.ticker.remove(tick);
      seen.disconnect();
      sized.disconnect();
    };
  }, [items]);

  return (
    <div ref={root} className="cx-band">
      <p className="cx-sr-only">{`${label}: ${items.join(', ')}`}</p>
      <div ref={track} className="cx-band-track" aria-hidden="true">
        {[...items, ...items].map((item, i) => (
          <span key={i}>{item}</span>
        ))}
      </div>
    </div>
  );
}
