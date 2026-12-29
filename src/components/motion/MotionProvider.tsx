'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { prefersReducedMotion, setLenis, settleLenis } from './lenis-store';
import { startReveals } from './reveal';
import './motion.css';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Longest a route-progress bar may stay up if a navigation is abandoned. */
const NAV_TIMEOUT = 8000;

/** Tallest the sticky header gets; see the scroll correction below. */
const HEADER_REACH = 200;

/**
 * Site-wide motion: Lenis smooth scrolling, route transitions with progress
 * feedback, and scroll reveals. All of it is disabled for people who ask their
 * system for reduced motion, and touch devices keep native scrolling.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const pageRef = useRef<HTMLDivElement>(null);
  const previousPath = useRef(pathname);
  const isHistoryMove = useRef(false);
  const [navigating, setNavigating] = useState(false);

  useEffect(() => {
    const onPopState = () => {
      // In-page #links fire popstate too; only a different path is a page change.
      isHistoryMove.current = window.location.pathname !== previousPath.current;
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Smooth scrolling, loaded after hydration so it never delays first paint.
  useEffect(() => {
    if (prefersReducedMotion() || !window.matchMedia('(pointer: fine)').matches) return;

    let disposed = false;
    let cleanup = () => {};

    void import('lenis').then(({ default: Lenis }) => {
      if (disposed) return;
      const lenis = new Lenis({
        lerp: 0.12,
        autoRaf: true,
        // Lets drawers, menus, dropdowns and tables scroll on their own.
        allowNestedScroll: true,
      });

      // Drawers and dialogs lock the page through `overflow: hidden` on <body>.
      const syncLock = () => {
        if (getComputedStyle(document.body).overflowY === 'hidden') lenis.stop();
        else lenis.start();
      };
      const lockObserver = new MutationObserver(syncLock);
      lockObserver.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
      syncLock();
      setLenis(lenis);

      cleanup = () => {
        lockObserver.disconnect();
        setLenis(null);
        lenis.destroy();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  // Scroll reveals, restarted per route.
  useEffect(() => {
    if (!pageRef.current || prefersReducedMotion()) return;
    return startReveals(pageRef.current);
  }, [pathname]);

  // Route change: finish the progress bar and fade the new page in. Opacity
  // only, because a transform here would re-anchor the page's fixed elements.
  useIsoLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    setNavigating(false);
    // Next leaves the page a little scrolled when the new content already peeks
    // into view, which hides its first lines under the header. Going back or
    // forward keeps whatever position the browser restored.
    if (!isHistoryMove.current && !window.location.hash && window.scrollY <= HEADER_REACH) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    isHistoryMove.current = false;
    // A scroll still in flight from the old page would drag this one with it.
    settleLenis();
    if (prefersReducedMotion()) return;
    pageRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 380,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });
  }, [pathname]);

  // Show progress as soon as an internal link to another page is followed.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.('a');
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      setNavigating(true);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  useEffect(() => {
    if (!navigating) return;
    const timer = setTimeout(() => setNavigating(false), NAV_TIMEOUT);
    return () => clearTimeout(timer);
  }, [navigating]);

  return (
    <>
      <div className={`cx-route-bar ${navigating ? 'is-active' : ''}`} aria-hidden="true" />
      <div ref={pageRef} id="page-content" tabIndex={-1}>
        {children}
      </div>
    </>
  );
}
