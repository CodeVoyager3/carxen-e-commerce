'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/** Travel needed before the bars react, so a resting thumb does not flicker them. */
const HIDE_AFTER = 24;
const SHOW_AFTER = 12;
/** Always visible this close to the top or bottom of the page. */
const EDGE = 90;

/**
 * Sets `data-chrome="hidden"` on <html> while the visitor scrolls down and
 * removes it as soon as they scroll up. The mobile header and tab bar slide
 * away on it (mobile-shell.css), giving the page the whole screen.
 */
export function ScrollChrome() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    let last = window.scrollY;
    let travel = 0;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const delta = y - last;
      last = y;
      if (delta === 0) return;
      travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;

      const fromBottom = root.scrollHeight - window.innerHeight - y;
      if (y < EDGE || fromBottom < EDGE || travel < -SHOW_AFTER) delete root.dataset.chrome;
      else if (travel > HIDE_AFTER) root.dataset.chrome = 'hidden';
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // A keyboard user tabbing into a hidden bar must be able to see it.
    const onFocus = (event: FocusEvent) => {
      if ((event.target as Element | null)?.closest?.('.cx-mh, .cx-tabbar, .sv-hdr')) delete root.dataset.chrome;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('focusin', onFocus);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('focusin', onFocus);
      delete root.dataset.chrome;
    };
  }, [pathname]);

  return null;
}
