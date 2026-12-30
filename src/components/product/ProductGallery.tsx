'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './product-gallery.css';

export interface GalleryImage {
  url: string;
  title: string;
}

interface ProductGalleryProps {
  images: GalleryImage[];
  name: string;
  index: number;
  onIndexChange: (index: number) => void;
  onZoom: () => void;
  filter?: string;
  /** Shown when the product has no photos. */
  fallback: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Swipe on touch, arrows on hover, thumbnails whenever there is more than one
 * photo. Tapping a photo opens the full-screen zoom.
 */
export function ProductGallery({
  images,
  name,
  index,
  onIndexChange,
  onZoom,
  filter,
  fallback,
  children,
}: ProductGalleryProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const many = images.length > 1;

  const scrollTo = useCallback((next: number, behavior: ScrollBehavior) => {
    const track = trackRef.current;
    track?.scrollTo({ left: next * track.clientWidth, behavior });
  }, []);

  // Follow the parent (colour changed, or the zoom view moved to another photo).
  useEffect(() => {
    const track = trackRef.current;
    if (!track || Math.round(track.scrollLeft / track.clientWidth) === index) return;
    setCurrent(index);
    scrollTo(index, 'instant');
  }, [index, images, scrollTo]);

  const onScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const next = Math.round(track.scrollLeft / track.clientWidth);
    if (next !== current) {
      setCurrent(next);
      onIndexChange(next);
    }
  };

  const go = (next: number) => scrollTo((next + images.length) % images.length, 'smooth');

  return (
    <div className="pg">
      <div className="pg-stage">
        {images.length === 0 ? (
          <div className="pg-empty">{fallback}</div>
        ) : (
          <div className="pg-track" ref={trackRef} onScroll={onScroll} data-lenis-prevent-touch>
            {images.map((image, i) => (
              <button
                key={`${image.url}-${i}`}
                type="button"
                className="pg-slide"
                onClick={onZoom}
                aria-label={`Zoom photo ${i + 1} of ${images.length}`}
                tabIndex={i === current ? 0 : -1}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.url}
                  alt={i === 0 ? name : `${name}, photo ${i + 1}`}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 ? 'high' : undefined}
                  draggable={false}
                  style={filter ? { filter } : undefined}
                />
              </button>
            ))}
          </div>
        )}
        {many && (
          <>
            <button type="button" className="pg-arrow pg-arrow--prev" onClick={() => go(current - 1)} aria-label="Previous photo">
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <button type="button" className="pg-arrow pg-arrow--next" onClick={() => go(current + 1)} aria-label="Next photo">
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          </>
        )}
        {children}
      </div>

      {many && (
        <div className="pg-thumbs" role="group" aria-label="Product photos">
          {images.map((image, i) => (
            <button
              key={`${image.url}-thumb-${i}`}
              type="button"
              aria-label={`Photo ${i + 1}`}
              aria-pressed={i === current}
              onClick={() => scrollTo(i, 'smooth')}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
