'use client';

import React, { useEffect, useState } from 'react';
import './back-to-top.css';

export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const [inHero, setInHero] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setVisible(window.scrollY > 600);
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

  return (
    <button
      type="button"
      className={`sv-totop ${visible && !inHero ? 'on' : ''}`}
      id="tt"
      onClick={scrollToTop}
      aria-label="Back to top"
    >
      <svg className="sv-totop-arrow" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 19V5M6 11l6-6 6 6" />
      </svg>
    </button>
  );
}
