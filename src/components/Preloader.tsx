'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import './preloader.css';

export function Preloader() {
  const pathname = usePathname();
  const { catalogStatus } = useApp();
  const [progress, setProgress] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const [isUnmounted, setIsUnmounted] = useState(false);

  // Bypass the full-screen brand curtain on wholesale and direct product detail routes
  const bypassPreloader = Boolean(
    pathname?.startsWith('/wholesale') || pathname?.startsWith('/product/'),
  );

  // Keep fresh ref to data readiness so timer interval sees current state
  const isDataReadyRef = useRef(false);
  isDataReadyRef.current = catalogStatus !== 'loading';

  useEffect(() => {
    if (bypassPreloader) {
      document.body.classList.add('ready');
      document.body.style.overflow = '';
      return;
    }

    try {
      sessionStorage.removeItem('cx_loaded');
    } catch {}

    document.body.style.overflow = 'hidden';
    window.scrollTo(0, 0);

    const startTime = Date.now();
    const MIN_LOADING_TIME = 900;
    let currentProgress = 0;
    let completed = false;

    const interval = setInterval(() => {
      if (completed) return;

      const elapsed = Date.now() - startTime;
      const dataReady = isDataReadyRef.current;

      if (!dataReady) {
        if (currentProgress < 88) {
          const increment = Math.max(1, (88 - currentProgress) * 0.14);
          currentProgress = Math.min(88, currentProgress + increment);
          setProgress(Math.floor(currentProgress));
        }
      } else {
        if (elapsed < MIN_LOADING_TIME) {
          if (currentProgress < 92) {
            currentProgress = Math.min(92, currentProgress + 3.5);
            setProgress(Math.floor(currentProgress));
          }
        } else {
          currentProgress = Math.min(100, currentProgress + 7);
          setProgress(Math.floor(currentProgress));

          if (currentProgress >= 100) {
            completed = true;
            clearInterval(interval);

            setTimeout(() => {
              document.body.classList.add('ready');
              document.body.style.overflow = '';
              setIsExiting(true);

              setTimeout(() => {
                setIsUnmounted(true);
              }, 900);
            }, 140);
          }
        }
      }
    }, 32);

    const fallback = setTimeout(() => {
      if (!completed) {
        completed = true;
        clearInterval(interval);
        setProgress(100);
        document.body.classList.add('ready');
        document.body.style.overflow = '';
        setIsExiting(true);
        setTimeout(() => setIsUnmounted(true), 900);
      }
    }, 3000);

    return () => {
      clearInterval(interval);
      clearTimeout(fallback);
      document.body.style.overflow = '';
    };
  }, [bypassPreloader]);

  if (bypassPreloader || isUnmounted) return null;

  return (
    <div
      className={`sv-loader ${isExiting ? 'is-exiting' : ''}`}
      id="pre"
      aria-hidden={isExiting}
    >
      <div
        className="sv-loader-glow"
        style={{
          transform: `translate(-50%, -50%) scale(${0.85 + (progress / 100) * 0.35})`,
          opacity: 0.55 + (progress / 100) * 0.45,
        }}
      />

      <div className="sv-loader-core">
        <div className="sv-loader-mark">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="CARXEN" />
        </div>

        <div className="sv-loader-progress">
          <div className="sv-loader-track">
            <div
              className="sv-loader-fill"
              style={{ transform: `scaleX(${progress / 100})` }}
            />
          </div>
          <div className="sv-loader-meta">
            <span className="sv-loader-tag">Engineered for every drive</span>
            <span className="sv-loader-pct">{String(progress).padStart(2, '0')}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
