'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * CarXen's signature: a red contrast stitch that sews itself down a section as
 * you scroll, led by a needle. It threads through every `[data-stitch]` element
 * inside its parent, so the path always follows the real layout.
 */
export function SeamThread() {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current;
    const host = svg?.parentElement;
    if (!svg || !host) return;
    gsap.registerPlugin(ScrollTrigger);
    const [thread, mask] = Array.from(svg.querySelectorAll('path'));
    const needle = svg.querySelector<SVGGElement>('.cx-thread-needle');
    if (!thread || !mask || !needle) return;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let length = 0;
    let trigger: ScrollTrigger | undefined;

    const draw = (progress: number) => {
      const at = length * progress;
      mask.style.strokeDashoffset = String(length - at);
      const tip = thread.getPointAtLength(at);
      const behind = thread.getPointAtLength(Math.max(0, at - 6));
      const angle = (Math.atan2(tip.y - behind.y, tip.x - behind.x) * 180) / Math.PI;
      needle.setAttribute('transform', `translate(${tip.x} ${tip.y}) rotate(${angle})`);
      needle.style.opacity = progress > 0.002 && progress < 0.998 && !still ? '1' : '0';
    };

    const build = () => {
      const box = host.getBoundingClientRect();
      // Narrow screens stack photo and text, so the thread keeps to the margin.
      const narrow = window.innerWidth < 768;
      const stops = Array.from(host.querySelectorAll<HTMLElement>('[data-stitch]')).map((el, i) => {
        const r = el.getBoundingClientRect();
        if (narrow) return { x: box.width - (i % 2 ? 22 : 14), y: r.top - box.top + r.height / 2 };
        const side = el.dataset.stitch;
        const x = side === 'left' ? r.left : side === 'right' ? r.right : r.left + r.width / 2;
        return { x: x - box.left, y: r.top - box.top + r.height / 2 };
      });
      if (stops.length === 0) return;
      const points = [{ x: stops[0].x, y: 0 }, ...stops, { x: stops[stops.length - 1].x, y: box.height }];
      const d = points.reduce((path, p, i) => {
        if (i === 0) return `M${p.x} ${p.y}`;
        const q = points[i - 1];
        const mid = (q.y + p.y) / 2;
        return `${path} C${q.x} ${mid} ${p.x} ${mid} ${p.x} ${p.y}`;
      }, '');
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      thread.setAttribute('d', d);
      mask.setAttribute('d', d);
      length = thread.getTotalLength();
      mask.style.strokeDasharray = String(length);
      draw(still ? 1 : (trigger?.progress ?? 0));
    };

    build();
    if (!still) {
      trigger = ScrollTrigger.create({
        trigger: host,
        start: 'top 68%',
        end: 'bottom 62%',
        scrub: 0.5,
        animation: gsap.fromTo({ p: 0 }, { p: 0 }, { p: 1, ease: 'none', onUpdate() { draw(this.progress()); } }),
      });
    }
    const observer = new ResizeObserver(build);
    observer.observe(host);
    return () => {
      observer.disconnect();
      trigger?.animation?.kill();
      trigger?.kill();
    };
  }, []);

  return (
    <svg ref={ref} className="cx-thread" aria-hidden="true">
      <path className="cx-thread-line" mask="url(#cx-thread-mask)" />
      <mask id="cx-thread-mask" maskUnits="userSpaceOnUse" x="-20" y="-20" width="200%" height="110%">
        <path className="cx-thread-mask" />
      </mask>
      <g className="cx-thread-needle">
        <path d="M0 0 L-46 -2.4 Q-52 0 -46 2.4 Z M-42 -0.7 h6 v1.4 h-6 z" fillRule="evenodd" />
      </g>
    </svg>
  );
}
