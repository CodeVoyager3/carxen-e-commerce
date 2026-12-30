'use client';

import React, { useEffect, useLayoutEffect, useRef } from 'react';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Toggle buttons with a stitched underline that slides to the active one. */
export function SlidingTabs<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const place = () => {
      const active = el.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!active || !line.current) return;
      line.current.style.width = `${active.offsetWidth}px`;
      line.current.style.transform = `translateX(${active.offsetLeft}px)`;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(el);
    return () => observer.disconnect();
  }, [value]);

  return (
    <div ref={root} className="cx-tabs" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
      <span ref={line} className="cx-tabs-line" aria-hidden="true" />
    </div>
  );
}
