'use client';

import React, { useEffect, useRef } from 'react';
import { useDialog } from '@/hooks/use-dialog';

interface DialogOverlayProps {
  label: string;
  onClose: () => void;
  /** Keep false where a stray click could throw away form input. */
  closeOnBackdrop?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * Backdrop for conditionally rendered modals. Adds dialog semantics, focus
 * containment, Escape, page scroll lock and the shared entrance animation.
 */
export function DialogOverlay({
  label,
  onClose,
  closeOnBackdrop = false,
  className = '',
  style,
  children,
}: DialogOverlayProps) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, true, onClose);

  useEffect(() => {
    document.body.classList.add('lock');
    return () => document.body.classList.remove('lock');
  }, []);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className={`cx-dialog-overlay ${className}`}
      style={style}
      onClick={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}
