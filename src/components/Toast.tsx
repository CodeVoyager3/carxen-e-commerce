'use client';

import React, { useEffect, useRef } from 'react';
import { Toaster, toast as sonnerToast } from 'sonner';
import { useApp } from '@/context/AppContext';

export function Toast() {
  const { toastMessage } = useApp();
  const lastMsgRef = useRef<string | null>(null);

  useEffect(() => {
    if (!toastMessage) {
      lastMsgRef.current = null;
      return;
    }
    if (toastMessage === lastMsgRef.current) return;
    lastMsgRef.current = toastMessage;

    const lower = toastMessage.toLowerCase();

    if (
      lower.includes('error') ||
      lower.includes('failed') ||
      lower.includes('invalid') ||
      lower.includes('declined') ||
      lower.includes('could not')
    ) {
      sonnerToast.error(toastMessage);
      return;
    }

    if (
      lower.includes('saved to wishlist') ||
      lower.includes('added to wishlist') ||
      lower.includes('saved to favourites') ||
      lower.includes('added to favourites')
    ) {
      sonnerToast.success('Saved to Wishlist');
      return;
    }

    if (
      lower.includes('removed from wishlist') ||
      lower.includes('removed from favourites')
    ) {
      sonnerToast('Removed from Wishlist');
      return;
    }

    if (lower.includes('added to cart')) {
      sonnerToast.success('Added to Cart');
      return;
    }

    if (lower.includes('removed from cart')) {
      sonnerToast('Removed from Cart');
      return;
    }

    if (lower.includes('wholesale basket') || lower.includes('wholesale order basket')) {
      if (lower.includes('added')) {
        sonnerToast.success('Added to B2B Basket');
      } else {
        sonnerToast('Updated B2B Basket');
      }
      return;
    }

    sonnerToast.success(toastMessage);
  }, [toastMessage]);

  return (
    <Toaster
      position="bottom-right"
      richColors
      closeButton
      duration={2800}
      toastOptions={{
        style: {
          fontFamily: 'var(--sans)',
          borderRadius: '12px',
          fontSize: '13px',
          fontWeight: 500,
        },
      }}
    />
  );
}
