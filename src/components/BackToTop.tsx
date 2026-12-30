'use client';

import React, { useEffect, useState } from 'react';
import './back-to-top.css';

const RADIUS = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const [inHero, setInHero] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setVisible(y > 600);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, y / maxScroll)));
    };

    const handleHeroScroll = (e: Event) => {
      setInHero((e as CustomEvent<{ inHero: boolean }>).detail.inHero);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('hero-scroll', handleHeroScroll);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('hero-scroll', handleHeroScroll);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const dashOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <button
      type="button"
      className={`sv-totop ${visible && !inHero ? 'on' : ''}`}
      id="tt"
      onClick={scrollToTop}
      aria-label="Back to top"
    >
      <svg className="sv-totop-ring" viewBox="0 0 44 44" aria-hidden="true">
        <circle className="sv-totop-ring-bg" cx="22" cy="22" r={RADIUS} />
        <circle
          className="sv-totop-ring-fg"
          cx="22"
          cy="22"
          r={RADIUS}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <svg className="sv-totop-arrow" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 19V5M6 11l6-6 6 6" />
      </svg>
    </button>
  );
}
