import React from 'react';

/**
 * CarXen's gift, drawn flat: a red box quilted like our seat covers, with a white
 * ribbon. Each moving part is its own group so CSS and GSAP can animate it. The
 * ticket waits inside the box and only shows once the lid is off.
 */
export function GiftArt({ className = '' }: { className?: string }) {
  return (
    <svg className={`gift ${className}`} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <ellipse className="gift-shadow" cx="60" cy="109" rx="40" ry="5" />

      <g className="gift-rays">
        <path d="M60 32V14M37 37 27 22M83 37 93 22M20 50 6 43M100 50 114 43" pathLength={1} />
      </g>

      <ellipse className="gift-opening" cx="60" cy="58" rx="36" ry="6" />

      <g className="gift-ticket">
        <rect x="38" y="62" width="44" height="34" rx="5" />
        <path className="gift-ticket-cut" d="M38 86H82" />
        <path className="gift-ticket-mark" d="M54 78 66 68M55 69.5h.01M65 76.5h.01" />
      </g>

      <g className="gift-body">
        <path className="gift-red" d="M23 58H97V97A9 9 0 0 1 88 106H32A9 9 0 0 1 23 97Z" />
        <path className="gift-quilt" d="M23 74 39 58M23 98 51 70M33 106 51 88M23 82 47 106M23 62 51 90M69 70 97 98M69 88 87 106M81 58 97 74M69 90 97 62M73 106 97 82" />
        <path className="gift-ribbon" d="M51 58H69V106H51Z" />
        <path className="gift-fold" d="M23 58H97V63H23Z" />
      </g>

      <g className="gift-lid">
        <rect className="gift-lid-red" x="17" y="42" width="86" height="18" rx="6" />
        <path className="gift-ribbon" d="M50 42H70V60H50Z" />
        <g className="gift-loop gift-loop--l">
          <path className="gift-ribbon" d="M59 41C46 41 25 37 27 24 29 12 53 19 59 41Z" />
          <path className="gift-loop-in" d="M54 37C46 36 34 33 35 26 36 20 49 25 54 37Z" />
        </g>
        <g className="gift-loop gift-loop--r">
          <path className="gift-ribbon" d="M61 41C74 41 95 37 93 24 91 12 67 19 61 41Z" />
          <path className="gift-loop-in" d="M66 37C74 36 86 33 85 26 84 20 71 25 66 37Z" />
        </g>
        <rect className="gift-knot" x="53" y="33" width="14" height="12" rx="4.5" />
      </g>
    </svg>
  );
}
