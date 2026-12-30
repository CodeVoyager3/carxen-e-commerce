'use client';

import React, { useEffect, useRef, useState } from 'react';

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

/** One character slot. The outgoing glyph rolls away as the new one arrives. */
function Glyph({ char, up }: { char: string; up: boolean }) {
  const slot = useRef<HTMLSpanElement>(null);
  const previous = useRef(char);

  useEffect(() => {
    const el = slot.current;
    const old = previous.current;
    previous.current = char;
    if (!el || old === char || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ghost = document.createElement('span');
    ghost.className = 'cx-digit-ghost';
    ghost.textContent = old;
    el.appendChild(ghost);
    const away = up ? '-60%' : '60%';
    const from = up ? '60%' : '-60%';
    const options = { duration: 260, easing: EASE };
    el.firstElementChild?.animate(
      [{ transform: `translateY(${from})`, opacity: 0 }, { transform: 'none', opacity: 1 }],
      options,
    );
    const leaving = ghost.animate(
      [{ transform: 'none', opacity: 1 }, { transform: `translateY(${away})`, opacity: 0 }],
      { ...options, fill: 'forwards' },
    );
    leaving.onfinish = () => ghost.remove();
    return () => ghost.remove();
  }, [char, up]);

  return (
    <span ref={slot} className="cx-digit">
      <span>{char}</span>
    </span>
  );
}

/** A number whose digits roll when it changes: counts, quantities, totals. */
export function DigitRoll({ value }: { value: string | number }) {
  const text = String(value);
  const amount = Number(text.replace(/[^\d.]/g, '')) || 0;
  const [state, setState] = useState({ amount, up: true });
  if (state.amount !== amount) setState({ amount, up: amount > state.amount });

  // Keyed from the right, so units stay units when a digit is added.
  return (
    <span className="cx-digits">
      <span className="cx-sr-only">{text}</span>
      <span aria-hidden="true">
        {Array.from(text).map((char, i) => (
          <Glyph key={text.length - i} char={char} up={state.up} />
        ))}
      </span>
    </span>
  );
}
