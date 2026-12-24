import { NextRequest, NextResponse } from 'next/server';

export const revalidate = 1800; // 30 minutes server cache

export interface NormalizedInstagramReel {
  id: string;
  mediaType: 'VIDEO' | 'IMAGE' | 'CAROUSEL_ALBUM';
  isReel: boolean;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
  permalink: string;
  caption: string;
  timestamp: string | null;
}

const BEHOLD_FEED_REGEX = /^https:\/\/feeds\.behold\.so\/[A-Za-z0-9_-]+(?:\?.*)?$/i;

function pickThumbnail(item: any): string | null {
  if (typeof item?.thumbnailUrl === 'string' && item.thumbnailUrl.trim()) {
    return item.thumbnailUrl.trim();
  }
  const sizes = item?.sizes;
  if (sizes && typeof sizes === 'object') {
    const candidate =
      sizes.medium?.mediaUrl ||
      sizes.large?.mediaUrl ||
      sizes.small?.mediaUrl ||
      sizes.full?.mediaUrl;
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
  }
  if (item?.mediaType !== 'VIDEO' && typeof item?.mediaUrl === 'string' && item.mediaUrl.trim()) {
    return item.mediaUrl.trim();
  }
  return null;
}

export async function GET(request: NextRequest) {
  try {
    const rawUrl = (request.nextUrl.searchParams.get('feedUrl') || '').trim();
    const limitParam = Number(request.nextUrl.searchParams.get('limit') || '6');
    const limit = Number.isFinite(limitParam) ? Math.max(1, Math.min(12, Math.floor(limitParam))) : 6;

    if (!rawUrl || !BEHOLD_FEED_REGEX.test(rawUrl)) {
      return NextResponse.json(
        { items: [], error: 'Valid Behold.so feed URL is required.' },
        { status: 400 },
      );
    }

    const upstream = await fetch(rawUrl, {
      next: { revalidate: 1800 },
      headers: { Accept: 'application/json' },
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { items: [], error: `Upstream Behold feed returned ${upstream.status}` },
        { status: 502 },
      );
    }

    const payload = await upstream.json();
    const rawPosts: any[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.posts)
        ? payload.posts
        : [];

    const normalized: NormalizedInstagramReel[] = rawPosts
      .filter((p) => p && typeof p === 'object')
      .map((p, idx) => {
        const mediaType =
          p.mediaType === 'VIDEO' || p.mediaType === 'CAROUSEL_ALBUM' ? p.mediaType : 'IMAGE';
        const isReel = Boolean(p.isReel || mediaType === 'VIDEO');
        const mediaUrl =
          typeof p.mediaUrl === 'string' && p.mediaUrl.trim() ? p.mediaUrl.trim() : null;
        const thumbnailUrl = pickThumbnail(p);
        const permalink =
          typeof p.permalink === 'string' && p.permalink.trim()
            ? p.permalink.trim()
            : 'https://instagram.com';

        return {
          id: String(p.id || `ig-${idx}`),
          mediaType,
          isReel,
          mediaUrl,
          thumbnailUrl,
          permalink,
          caption: typeof p.prunedCaption === 'string'
            ? p.prunedCaption.trim()
            : typeof p.caption === 'string'
              ? p.caption.trim()
              : '',
          timestamp: typeof p.timestamp === 'string' ? p.timestamp : null,
        };
      })
      .filter((item) => Boolean(item.mediaUrl || item.thumbnailUrl));

    // Prefer Reels/Videos first, then fill with remaining posts up to limit
    const videos = normalized.filter((i) => i.isReel || i.mediaType === 'VIDEO');
    const others = normalized.filter((i) => !i.isReel && i.mediaType !== 'VIDEO');
    const items = [...videos, ...others].slice(0, limit);

    return NextResponse.json(
      {
        items,
        username: typeof payload?.username === 'string' ? payload.username : null,
        cachedForSeconds: 1800,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
        },
      },
    );
  } catch (err: any) {
    return NextResponse.json(
      { items: [], error: err?.message || 'Failed to load Instagram feed' },
      { status: 500 },
    );
  }
}
