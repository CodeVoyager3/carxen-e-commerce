'use client';

import React, { useState } from 'react';

const PATH = 'M12 20.3s-7.6-4.7-9.4-9.3A5.3 5.3 0 0 1 12 6.2a5.3 5.3 0 0 1 9.4 4.8c-1.8 4.6-9.4 9.3-9.4 9.3z';

/** Wishlist toggle: the fill blooms from the centre with a ring of stitches. */
export function HeartButton({
  on,
  label,
  onToggle,
  className = '',
}: {
  on: boolean;
  label: string;
  onToggle: () => void;
  className?: string;
}) {
  const [burst, setBurst] = useState(0);
  return (
    <button
      type="button"
      className={`cx-heart ${on ? 'on' : ''} ${className}`}
      aria-pressed={on}
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        if (!on) setBurst((n) => n + 1);
        onToggle();
      }}
    >
      {burst > 0 && on && (
        <svg key={burst} className="cx-heart-burst" viewBox="0 0 48 48" aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <line key={i} x1="24" y1="13" x2="24" y2="8" transform={`rotate(${i * 45} 24 24)`} />
          ))}
        </svg>
      )}
      <svg className="cx-heart-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path className="cx-heart-line" d={PATH} />
        <path className="cx-heart-fill" d={PATH} />
      </svg>
    </button>
  );
}
