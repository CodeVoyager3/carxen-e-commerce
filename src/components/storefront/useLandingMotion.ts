import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { subscribeLenis } from '@/components/motion/lenis-store';

const DESKTOP = '(min-width: 992px) and (prefers-reduced-motion: no-preference)';
const HANDHELD = '(max-width: 991px) and (prefers-reduced-motion: no-preference)';
const ANY = '(prefers-reduced-motion: no-preference)';

interface LandingMotionOptions {
  rootRef: RefObject<HTMLElement | null>;
  /** True once the CSS entrance has finished, so GSAP measures final sizes. */
  heroSettled: boolean;
  /** Number of showcase slides; the pinned section is divided between them. */
  slideCount: number;
  onSlide: (index: number) => void;
}

/**
 * All scroll choreography for the landing page. `gsap.matchMedia` rebuilds each
 * scene when the breakpoint or the reduced-motion setting changes, and reverts
 * every inline style it wrote.
 */
export function useLandingMotion({ rootRef, heroSettled, slideCount, onSlide }: LandingMotionOptions) {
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

  // Hero: the film shrinks into the centre pill of a three-row mosaic.
  useEffect(() => {
    if (!heroSettled) return;
    const root = rootRef.current;
    if (!root) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(root);

    mm.add(DESKTOP, () => {
      const intro = root.querySelector('.sv-intro');
      gsap
        .timeline({ scrollTrigger: { trigger: intro, start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
        .fromTo('.sv-cover-content', { opacity: 1, y: 0 }, { opacity: 0, y: -40, duration: 0.24, ease: 'power2.out' }, 0)
        .fromTo('.gift-btn--hero', { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -40, duration: 0.24, ease: 'power2.out' }, 0)
        .fromTo(
          '.sv-cover-mask',
          { width: '97.92vw', height: '96.5vh', borderRadius: '2.2vw' },
          { width: '24vw', height: '15.5vw', borderRadius: '50vw', duration: 0.65, ease: 'power2.inOut' },
          0.12,
        )
        .fromTo('.sv-route-row--top', { opacity: 0, x: '-9vw' }, { opacity: 1, x: '6vw', duration: 0.75, ease: 'none' }, 0.25)
        .fromTo('.sv-route-row--mid', { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power1.out' }, 0.32)
        .fromTo('.sv-route-row--bot', { opacity: 0, x: '9vw' }, { opacity: 1, x: '-5vw', duration: 0.75, ease: 'none' }, 0.25);
    });

    // Phones and tablets keep a light parallax: transform only, no resizing.
    mm.add(HANDHELD, () => {
      gsap.to('.sv-cover-video', {
        yPercent: 9,
        scale: 1.08,
        ease: 'none',
        scrollTrigger: { trigger: '.sv-cover', start: 'top top', end: 'bottom top', scrub: true },
      });
    });

    return () => mm.revert();
  }, [heroSettled, rootRef]);

  // Sections: masked headings, spec cards, review panel, FAQ rows.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(root);

    mm.add(ANY, () => {
      gsap.utils.toArray<HTMLElement>('.sv-display-h2').forEach((heading) => {
        gsap.from(heading.querySelectorAll('.sv-word > span'), {
          yPercent: 110,
          duration: 0.95,
          ease: 'power4.out',
          stagger: 0.055,
          scrollTrigger: { trigger: heading, start: 'top 88%', once: true },
        });
      });

      gsap.from('.sv-glow-card', {
        y: 90,
        opacity: 0,
        duration: 1.05,
        ease: 'power3.out',
        stagger: 0.12,
        scrollTrigger: { trigger: '.sv-glow-grid', start: 'top 82%', once: true },
      });

      gsap.from('.sv-rev-panel', {
        y: 70,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.sv-rev-panel', start: 'top 86%', once: true },
      });

      gsap.from('.sv-faq-row, .sv-support-card', {
        y: 36,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        stagger: 0.07,
        scrollTrigger: { trigger: '.sv-support-grid', start: 'top 84%', once: true },
      });
    });

    mm.add(DESKTOP, () => {
      if (slideCount < 2) return;
      ScrollTrigger.create({
        trigger: '.sv-adv-sec',
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => onSlide(Math.min(slideCount - 1, Math.floor(self.progress * slideCount))),
      });
      gsap.fromTo(
        '.sv-adv-rail i',
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: { trigger: '.sv-adv-sec', start: 'top top', end: 'bottom bottom', scrub: true },
        },
      );
    });

    // The catalogue and Veda sections arrive after load and move everything below.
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
  }, [rootRef, slideCount, onSlide]);
}
