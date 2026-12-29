import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keyboard behaviour every drawer and dialog shares: move focus in on open, keep
 * Tab inside, close on Escape, and hand focus back to whatever opened it.
 */
export function useDialog(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void,
  options: { initialFocus?: string } = {},
) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  const { initialFocus } = options;

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const opener = document.activeElement as HTMLElement | null;

    const focusable = () =>
      [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.getClientRects().length > 0,
      );

    // A drawer that fades in is still `visibility: hidden` for its first frames and
    // cannot take focus yet, so keep trying briefly until it can.
    let attempts = 0;
    let frame = 0;
    const focusIn = () => {
      const target =
        (initialFocus && dialog.querySelector<HTMLElement>(initialFocus)) || focusable()[0];
      target?.focus({ preventScroll: true });
      attempts += 1;
      if (!dialog.contains(document.activeElement) && attempts < 30) {
        frame = requestAnimationFrame(focusIn);
      }
    };
    frame = requestAnimationFrame(focusIn);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // Let an open suggestion list inside the dialog close itself first.
        if (event.defaultPrevented) return;
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open, ref, initialFocus]);
}
