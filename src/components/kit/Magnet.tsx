'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

/** Pulls its child gently towards a nearby mouse. Inert on touch and reduced motion. */
export function Magnet({ children, strength = 0.22, reach = 44 }: { children: React.ReactNode; strength?: number; reach?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.55, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.55, ease: 'power3.out' });
    let pulled = false;

    const onMove = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const near = Math.abs(dx) < box.width / 2 + reach && Math.abs(dy) < box.height / 2 + reach;
      if (!near && !pulled) return;
      pulled = near;
      xTo(near ? dx * strength : 0);
      yTo(near ? dy * strength : 0);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: 'transform' });
    };
  }, [reach, strength]);

  return <span ref={ref} className="cx-magnet">{children}</span>;
}
