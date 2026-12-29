import type Lenis from 'lenis';

/**
 * The page has at most one smooth scroller. It is created after hydration by
 * <MotionProvider>, so anything that needs it (e.g. ScrollTrigger on the landing
 * page) subscribes instead of assuming it already exists.
 */
let current: Lenis | null = null;
const listeners = new Set<(lenis: Lenis | null) => void>();

export function setLenis(lenis: Lenis | null) {
  current = lenis;
  listeners.forEach((listener) => listener(lenis));
}

export function subscribeLenis(listener: (lenis: Lenis | null) => void) {
  listeners.add(listener);
  listener(current);
  return () => {
    listeners.delete(listener);
  };
}

/** Drop any scroll inertia and adopt the position the browser is really at. */
export function settleLenis() {
  current?.scrollTo(window.scrollY, { immediate: true, force: true });
}

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
