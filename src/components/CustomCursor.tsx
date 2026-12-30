'use client';

import React, { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Trailing cursor accent for the landing page only. Shopping, checkout and
 * dealer screens keep a plain pointer so nothing sits on top of controls.
 */
export function CustomCursor() {
  const pathname = usePathname();
  const enabled = pathname === '/';
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const isFine = window.matchMedia('(pointer: fine)').matches;
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!isFine || isReduced || !dot || !ring) return;

    let x = 0;
    let y = 0;
    let ringX = 0;
    let ringY = 0;
    let frame = 0;
    let started = false;

    const place = (el: HTMLElement, left: number, top: number) => {
      el.style.translate = `${left}px ${top}px`;
    };

    // Runs only while the ring is catching up, then stops.
    const follow = () => {
      ringX += (x - ringX) * 0.18;
      ringY += (y - ringY) * 0.18;
      place(ring, ringX, ringY);
      frame =
        Math.abs(x - ringX) + Math.abs(y - ringY) > 0.2 ? requestAnimationFrame(follow) : 0;
    };

    const onMove = (event: MouseEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!started) {
        started = true;
        ringX = x;
        ringY = y;
        dot.style.opacity = '1';
        ring.style.opacity = '1';
      }
      place(dot, x, y);
      if (!frame) frame = requestAnimationFrame(follow);
    };

    const onOver = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      ring.classList.toggle('hov', !!target?.closest?.('a, button, select, input, textarea'));
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseover', onOver, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', onOver);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div className="cur" ref={dotRef} style={{ opacity: 0 }} aria-hidden="true" />
      <div className="cur-r" ref={ringRef} style={{ opacity: 0 }} aria-hidden="true" />
    </>
  );
}
