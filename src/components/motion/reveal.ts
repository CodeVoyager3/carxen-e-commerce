/**
 * Scroll reveals.
 *
 * Each target gets a paused Web Animation that holds its "before" frame, and is
 * played when it enters the viewport. Nothing is hidden by CSS, so if this
 * script never runs every page is still fully visible, and because no inline
 * styles are written it cannot fight React or a component's hover transitions.
 *
 * Opt in with `data-reveal`, or add a repeated block to TARGETS.
 */
const TARGETS = [
  '[data-reveal]',
  // Shared commerce blocks
  '.sv-pcard',
  '.cx-cat-tile',
  '.cx-finder-card',
  '.sv-ft-top',
  '.sv-ft-mid > *',
  // Product
  '.ps-bundle-section',
  '.ps-reviews-section',
  // Account and order tracking
  '.ac-order-tile',
  '.trk-card',
  // Dealer workspace
  '.ws-metric-card',
  '.ws-shortcut-card',
  '.ws-product-card',
  // Legal
  '.legal-section-card',
].join(',');

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const DURATION = 720;
const STAGGER = 60;
const MAX_STAGGERED = 6;

export function startReveals(root: HTMLElement): () => void {
  const pending = new Map<Element, Animation>();
  const seen = new WeakSet<Element>();
  let frame = 0;

  const play = (el: Element, delay = 0) => {
    const animation = pending.get(el);
    if (!animation) return;
    pending.delete(el);
    observer.unobserve(el);
    if (delay) animation.effect?.updateTiming({ delay });
    animation.play();
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry, index) => play(entry.target, Math.min(index, MAX_STAGGERED) * STAGGER));
    },
    { rootMargin: '0px 0px -6% 0px' },
  );

  const scan = () => {
    frame = 0;
    // Drop nodes React has removed since the last scan.
    pending.forEach((animation, el) => {
      if (!el.isConnected) {
        animation.cancel();
        observer.unobserve(el);
        pending.delete(el);
      }
    });

    const viewport = window.innerHeight;
    root.querySelectorAll(TARGETS).forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      // Content already on screen must never blink out and back in.
      if (el.getBoundingClientRect().top < viewport) return;
      // One reveal per region: skip targets nested in another pending target.
      if (el.parentElement?.closest(TARGETS)) return;

      const animation = el.animate(
        [
          { opacity: 0, transform: 'translateY(28px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: DURATION, easing: EASE, fill: 'backwards' },
      );
      animation.pause();
      pending.set(el, animation);
      observer.observe(el);
    });
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(scan);
  };

  const mutations = new MutationObserver(schedule);
  mutations.observe(root, { childList: true, subtree: true });

  // Keyboard users can reach a control before scrolling to it; print shows all.
  const onFocus = (event: FocusEvent) => {
    let el = event.target as Element | null;
    while (el && el !== root) {
      play(el);
      el = el.parentElement;
    }
  };
  const showAll = () => [...pending.keys()].forEach((el) => play(el));

  root.addEventListener('focusin', onFocus);
  window.addEventListener('beforeprint', showAll);
  schedule();

  return () => {
    if (frame) cancelAnimationFrame(frame);
    mutations.disconnect();
    observer.disconnect();
    root.removeEventListener('focusin', onFocus);
    window.removeEventListener('beforeprint', showAll);
    pending.forEach((animation) => animation.cancel());
    pending.clear();
  };
}
