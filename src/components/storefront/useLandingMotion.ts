import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { subscribeLenis } from '@/components/motion/lenis-store';

const MOVING = '(prefers-reduced-motion: no-preference)';
const DESKTOP = '(min-width: 992px) and (prefers-reduced-motion: no-preference)';

/**
 * Scroll choreography for the landing page. `gsap.matchMedia` rebuilds each
 * scene when the reduced-motion setting changes and reverts every inline style
 * it wrote. Nothing is hidden by CSS, so the page is complete without it.
 */
export function useLandingMotion({ rootRef, heroSettled }: { rootRef: RefObject<HTMLElement | null>; heroSettled: boolean }) {
  // Drive ScrollTrigger from Lenis so scrubbed scenes and scrolling share a frame.
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    let off = () => {};
    const unsubscribe = subscribeLenis((lenis) => {
      off();
      off = lenis ? lenis.on('scroll', ScrollTrigger.update) : () => {};
    });
    return () => {
      off();
      unsubscribe();
    };
  }, []);

  // Hero: the full-bleed film shrinks into a pill, its copy fades, and pill photos
  // arrive around it. Desktop with motion only; phones and reduced motion keep a still frame.
  useEffect(() => {
    const root = rootRef.current;
    if (!heroSettled || !root) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(root);
    mm.add(DESKTOP, () => {
      const hero = root.querySelector('.hm-hero');
      if (!hero) return;
      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
        })
        .fromTo('.hm-hero-copy', { opacity: 1, y: 0 }, { opacity: 0, y: -40, duration: 0.24, ease: 'power2.out' }, 0)
        .fromTo(
          '.hm-frame',
          { width: '100vw', height: '100vh', borderRadius: '0px' },
          { width: '24vw', height: '17vh', borderRadius: '999px', duration: 0.65, ease: 'power2.inOut' },
          0.12,
        )
        .fromTo('.hm-row--top', { opacity: 0, x: '-9vw' }, { opacity: 1, x: '6vw', duration: 0.75 }, 0.25)
        .fromTo('.hm-row--mid', { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power1.out' }, 0.32)
        .fromTo('.hm-row--bot', { opacity: 0, x: '9vw' }, { opacity: 1, x: '-5vw', duration: 0.75 }, 0.25);
    });
    return () => mm.revert();
  }, [heroSettled, rootRef]);

  // Sections
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(root);

    mm.add(MOVING, () => {
      gsap.utils.toArray<HTMLElement>('.sv-display-h2').forEach((heading) => {
        gsap.from(heading.querySelectorAll('.sv-word > span'), {
          yPercent: 110,
          duration: 0.95,
          ease: 'power4.out',
          stagger: 0.055,
          scrollTrigger: { trigger: heading, start: 'top 88%', once: true },
        });
      });

      // Photos are uncovered like a panel being pulled over its frame.
      gsap.utils.toArray<HTMLElement>('.hm-craft-row').forEach((row, i) => {
        const photo = row.querySelector('.hm-craft-photo');
        const closed = i % 2 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
        gsap.fromTo(
          photo,
          { clipPath: closed },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 1.25,
            ease: 'power4.inOut',
            scrollTrigger: { trigger: row, start: 'top 72%', once: true },
          },
        );
        gsap.fromTo(
          row.querySelector('img'),
          { yPercent: -9 },
          { yPercent: 9, ease: 'none', scrollTrigger: { trigger: row, start: 'top bottom', end: 'bottom top', scrub: true } },
        );
        gsap.from(row.querySelectorAll('.hm-craft-copy > *'), {
          y: 34,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          stagger: 0.09,
          scrollTrigger: { trigger: row, start: 'top 62%', once: true },
        });
      });
    });

    // The catalogue and studio sections arrive after load and move everything below.
    let last = root.offsetHeight;
    const resize = new ResizeObserver(() => {
      if (Math.abs(root.offsetHeight - last) < 2) return;
      last = root.offsetHeight;
      ScrollTrigger.refresh();
    });
    resize.observe(root);

    return () => {
      resize.disconnect();
      mm.revert();
    };
  }, [rootRef]);
}
