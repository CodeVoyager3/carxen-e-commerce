'use client';

import React, { useEffect, useRef, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight, ExternalLink, Play, VolumeX } from 'lucide-react';
import type { NormalizedInstagramReel } from '@/app/api/storefront/instagram/route';
import './instagram-reels.css';

export interface InstagramReelsSectionProps {
  config?: {
    enabled?: boolean;
    eyebrow?: string;
    title?: string;
    subtitle?: string;
    handle?: string;
    profileUrl?: string;
    beholdFeedUrl?: string;
    maxItems?: number;
  } | null;
}

function ReelCard({ item }: { item: NormalizedInstagramReel }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cardRef = useRef<HTMLAnchorElement | null>(null);
  const [videoError, setVideoError] = useState(false);

  const canPlayVideo =
    !videoError &&
    Boolean(item.mediaUrl) &&
    (item.mediaType === 'VIDEO' || item.isReel);

  // Play silently only when card is visible in viewport; pause when off-screen
  useEffect(() => {
    if (!canPlayVideo) return;
    const el = cardRef.current;
    const vid = videoRef.current;
    if (!el || !vid) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          vid.play().catch(() => {});
        } else if (!vid.paused) {
          vid.pause();
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [canPlayVideo]);

  return (
    <a
      ref={cardRef}
      href={item.permalink}
      target="_blank"
      rel="noopener noreferrer"
      className="ig-reel-card"
      aria-label={item.caption ? `Watch Reel: ${item.caption.slice(0, 60)}` : 'Watch Instagram Reel'}
    >
      <div className="ig-reel-media">
        {canPlayVideo ? (
          <video
            ref={videoRef}
            src={item.mediaUrl!}
            poster={item.thumbnailUrl || undefined}
            muted
            loop
            playsInline
            preload="metadata"
            className="ig-reel-video"
            onError={() => setVideoError(true)}
          />
        ) : item.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.thumbnailUrl}
            alt={item.caption || 'CarXen Instagram Reel'}
            className="ig-reel-img"
            loading="lazy"
          />
        ) : null}

        <div className="ig-reel-gradient" />

        <div className="ig-reel-top-row">
          <span className="ig-reel-pill">
            {canPlayVideo ? (
              <>
                <VolumeX size={11} />
                <span>Reel</span>
              </>
            ) : (
              <>
                <Play size={10} fill="currentColor" />
                <span>Instagram</span>
              </>
            )}
          </span>
          <span className="ig-reel-ext" aria-hidden="true">
            <ExternalLink size={12} />
          </span>
        </div>

        {item.caption && (
          <div className="ig-reel-caption">
            <p>{item.caption}</p>
          </div>
        )}
      </div>
    </a>
  );
}

export function InstagramReelsSection({ config }: InstagramReelsSectionProps) {
  const [items, setItems] = useState<NormalizedInstagramReel[]>([]);
  const [loading, setLoading] = useState(false);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    dragFree: true,
    containScroll: 'trimSnaps',
  });

  const enabled = config?.enabled !== false;
  const feedUrl = (config?.beholdFeedUrl || '').trim();
  const maxItems = Math.max(1, Math.min(12, Number(config?.maxItems) || 6));

  useEffect(() => {
    if (!enabled || !feedUrl) {
      setItems([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    fetch(`/api/storefront/instagram?feedUrl=${encodeURIComponent(feedUrl)}&limit=${maxItems}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data && Array.isArray(data.items)) {
          setItems(data.items);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, feedUrl, maxItems]);

  // Hide cleanly if disabled or not yet configured by owner
  if (!enabled || !feedUrl) return null;
  if (!loading && items.length === 0) return null;

  const eyebrow = (config?.eyebrow || 'Watch in Action').trim();
  const title = (config?.title || 'Live from @carxen.in').trim();
  const subtitle = (
    config?.subtitle ||
    'Real installations, cabin transformations, and product showcases straight from our Instagram.'
  ).trim();
  const handle = (config?.handle || '@carxen.in').trim();
  const profileUrl = (config?.profileUrl || 'https://instagram.com/carxen.in').trim();

  return (
    <section className="ig-reels-sec" id="reels" aria-label="Instagram Reels">
      <div className="wrap">
        <div className="ig-reels-head">
          <div>
            <span className="ig-reels-eyebrow">{eyebrow}</span>
            <h2 className="ig-reels-title">{title}</h2>
            {subtitle && <p className="ig-reels-sub">{subtitle}</p>}
          </div>

          <div className="ig-reels-controls">
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ig-reels-follow-btn"
            >
              <span>Follow {handle}</span>
              <ExternalLink size={13} />
            </a>

            <div className="ig-reels-nav">
              <button
                type="button"
                className="ig-reels-nav-btn"
                onClick={() => emblaApi?.scrollPrev()}
                aria-label="Previous Reels"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="ig-reels-nav-btn"
                onClick={() => emblaApi?.scrollNext()}
                aria-label="Next Reels"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

        <div className="ig-reels-viewport" ref={emblaRef}>
          <div className="ig-reels-track">
            {loading && items.length === 0
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="ig-reel-slide">
                    <div className="ig-reel-skeleton" />
                  </div>
                ))
              : items.map((item) => (
                  <div key={item.id} className="ig-reel-slide">
                    <ReelCard item={item} />
                  </div>
                ))}
          </div>
        </div>
      </div>
    </section>
  );
}
