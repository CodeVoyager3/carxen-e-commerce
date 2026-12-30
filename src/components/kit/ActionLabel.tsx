import React from 'react';

/**
 * Button text that rolls over to a confirmation and back. Both faces stay in the
 * layout, so the button never changes size.
 */
export function ActionLabel({ done, children, doneText }: { done: boolean; children: React.ReactNode; doneText: string }) {
  return (
    <span className={`cx-act ${done ? 'is-done' : ''}`}>
      <span aria-hidden={done}>{children}</span>
      <span aria-hidden={!done}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" pathLength={1} /></svg>
        {doneText}
      </span>
    </span>
  );
}
