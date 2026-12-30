'use client';

import React, { useEffect, useLayoutEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import './preloader.css';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const INTRO_KEY = 'cx_intro';
const INTRO_MS = 900;
const EXIT_MS = 900;

/**
 * Brand curtain. It plays once per session and only on the landing page: a
 * shopper opening a product, their cart or the login screen should never wait
 * for it. It is a fixed-length moment and never blocks on network data.
 */
export function Preloader() {
  const pathname = usePathname();
  // Decided on first load; navigating to the landing page later does not replay it.
  const [phase, setPhase] = useState<'playing' | 'exiting' | 'done'>(
    pathname === '/' ? 'playing' : 'done',
  );

  useIsoLayoutEffect(() => {
    const finish = () => document.body.classList.add('ready');

    let seen = phase === 'done' || document.documentElement.dataset.intro === 'seen';
    try {
      seen = seen || Boolean(sessionStorage.getItem(INTRO_KEY));
    } catch {}

    if (seen) {
      finish();
      setPhase('done');
      return;
    }

    document.body.style.overflow = 'hidden';
    const exit = setTimeout(() => {
      try {
        sessionStorage.setItem(INTRO_KEY, '1');
      } catch {}
      finish();
      document.body.style.overflow = '';
      setPhase('exiting');
    }, INTRO_MS);
    const unmount = setTimeout(() => setPhase('done'), INTRO_MS + EXIT_MS);

    return () => {
      clearTimeout(exit);
      clearTimeout(unmount);
      document.body.style.overflow = '';
    };
    // Runs once: `phase` is only read for its initial value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === 'done') return null;

  return (
    <div className={`sv-loader ${phase === 'exiting' ? 'is-exiting' : ''}`} id="pre" aria-hidden="true">
      <div className="sv-loader-glow" />
      <div className="sv-loader-core">
        <div className="sv-loader-mark">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.webp" alt="" width={280} height={94} />
        </div>
        <div className="sv-loader-progress">
          <div className="sv-loader-track">
            <div className="sv-loader-fill" />
          </div>
          <div className="sv-loader-meta">
            <span className="sv-loader-tag">Engineered for every drive</span>
          </div>
        </div>
      </div>
    </div>
  );
}
