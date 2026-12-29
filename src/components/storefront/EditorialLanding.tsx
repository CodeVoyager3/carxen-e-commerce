'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useEmblaCarousel from 'embla-carousel-react';
import { ArrowRight, CarFront, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { HERO_FRAMES } from '@/data/heroFrames';
import { ProductCard } from '@/components/ProductCard';
import { AddonSections } from '@/components/storefront/AddonSections';
import { InstagramReelsSection } from '@/components/storefront/InstagramReelsSection';
import { HeroGiftOffers } from '@/components/storefront/HeroGiftOffers';
import { Footer } from '@/components/Footer';
import { LandingHeader } from '@/components/storefront/LandingHeader';
import { useLandingMotion } from '@/components/storefront/useLandingMotion';
import { useDialog } from '@/hooks/use-dialog';
import {
  VehicleMakeAutocomplete,
  VehicleModelAutocomplete,
  type VehicleCatalogModelOption,
} from '@/components/ui/VehicleAutocomplete';
import { getYearsForRange } from '@/data/indian-vehicles-master';
import { normalizeCategoryKey } from '@/lib/storefront/categories';
import { normalizeHostedImageUrl } from '@/lib/image-url';
import './editorial-landing.css';

const HERO_BG_VIDEO_MOBILE = '/hero-mobile.mp4';
const HERO_BG_VIDEO_DESKTOP = '/hero-desktop.mp4';

// Stills cut from CarXen's own hero footage (public/brand).
const MOSAIC_IMAGES = [
  '/brand/cockpit.webp',
  '/brand/seat-quilted.webp',
  '/brand/mat-ribbed.webp',
  '/brand/steering-stitch.webp',
  '/brand/seats-front.webp',
  '/brand/armrest-stitch.webp',
  '/brand/quilted-panel.webp',
  '/brand/neck-pillow.webp',
  '/brand/floor-mat.webp',
  '/brand/cabin-console.webp',
  '/brand/boot-organiser.webp',
  '/brand/seat-bolster.webp',
  '/brand/armrest.webp',
  '/brand/lumbar.webp',
];

const HIGHLIGHT_IMAGES = ['/brand/seat-bolster.webp', '/brand/quilted-panel.webp', '/brand/armrest-stitch.webp'];

const DEFAULT_ADVANTAGES = [
  {
    id: 'adv-seats',
    tab: 'Car Seat Covers',
    title: 'Tailored to every bolster',
    description:
      '4-layer bonded Nappa leatherette & 8mm comfort foam stitched to exact OEM contours with airbag-safe seams.',
    badge: 'Seat Covers · Custom OEM Fit',
    filter: 'car-seat-covers',
    image: '/brand/seat-quilted.webp',
  },
  {
    id: 'adv-mats',
    tab: '7D & All-Weather Mats',
    title: 'Built for Indian monsoons',
    description:
      'Laser-measured raised edges trap mud, water, and spills effortlessly. Wipe clean in seconds with anti-slip backing.',
    badge: '7D Floor Mats · Waterproof',
    filter: '7d-all-weather-floor-mats',
    image: '/brand/mat-ribbed.webp',
  },
  {
    id: 'adv-steering',
    tab: 'Steering & Cockpit',
    title: 'Precision tactile grip',
    description:
      'Micro-perforated sport leatherette with sweat-resistant inner lining for confident control on highway and city drives.',
    badge: 'Steering & Console · Sport Grip',
    filter: 'steering-console-covers',
    image: '/brand/cockpit.webp',
  },
  {
    id: 'adv-b2b',
    tab: 'Factory Direct & B2B',
    title: 'Direct from our factory floor',
    description:
      'No middlemen markups for car owners, plus tiered MOQ pricing and GST ITC invoicing for showrooms and garages.',
    badge: 'B2C Retail & B2B Dealerships',
    filter: 'all',
    image: '/brand/boot-organiser.webp',
  },
];

const DEFAULT_REVIEWS = [
  {
    id: 'rev-1',
    author: 'Rohan Mehta',
    sub: 'Tata Harrier · Pune',
    avatar: 'RM',
    text: 'Fit on my Harrier looks straight out of the showroom. Zero wrinkles on the bolsters and stitching feels genuinely OEM.',
  },
  {
    id: 'rev-2',
    author: 'Ananya Iyer',
    sub: 'Hyundai Creta · Bengaluru',
    avatar: 'AI',
    text: 'Ordered 7D mats and Nappa covers together. Delivered in 3 days and installed cleanly in 30 minutes.',
  },
  {
    id: 'rev-3',
    author: 'Vikram Singh',
    sub: 'Mahindra XUV700 · Chandigarh',
    avatar: 'VS',
    text: 'Super easy to clean after monsoon drives. The anti-slip backing stays planted unlike generic local mats.',
  },
];

const DEFAULT_FAQS = [
  {
    id: 'faq-fitment',
    question: 'Will this fit my exact car model and year?',
    answer:
      'Yes. Every custom-fit CarXen product is patterned specifically for your vehicle generation. Use Find Your Car to filter strictly to guaranteed-fit parts.',
  },
  {
    id: 'faq-delivery',
    question: 'How long does shipping take across India?',
    answer:
      'Orders dispatch from our factory within 24–48 hours and arrive in 3–5 business days across India with live docket tracking.',
  },
  {
    id: 'faq-warranty',
    question: 'What does the manufacturer warranty cover?',
    answer:
      'Manufacturing defects including double-locked seam integrity, stitching unraveling, and material peeling are covered directly by CarXen.',
  },
  {
    id: 'faq-b2b',
    question: 'Do you support B2B / Dealership bulk orders?',
    answer:
      'Yes, automotive showrooms, detailing studios, and accessory shops can apply via our Dealer Portal for tiered MOQ pricing and GST ITC invoicing.',
  },
];

// Track whether the first-visit hero entrance animation has already played in this browser session
let heroIntroPlayedInMemory = false;

const HERO_INTRO_STORAGE_KEY = 'cx_hero_intro_seen';

function hasSeenHeroIntroStorage(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(HERO_INTRO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function markHeroIntroSeen(): void {
  heroIntroPlayedInMemory = true;
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(HERO_INTRO_STORAGE_KEY, '1');
  } catch {}
}

/** Section heading split into masked words so GSAP can raise them into place. */
function DisplayHeading({ text }: { text: string }) {
  return (
    <h2 className="sv-display-h2">
      {text.split(/\s+/).map((word, index) => (
        <React.Fragment key={index}>
          {index > 0 && ' '}
          <span className="sv-word"><span>{word}</span></span>
        </React.Fragment>
      ))}
    </h2>
  );
}

export function EditorialLanding() {
  const router = useRouter();
  const {
    user,
    products,
    car,
    setVehicle,
    isFav,
    toggleFav,
    addToCart,
    openCart,
    storefrontConfig,
  } = useApp();

  const activeCar = user ? car : null;

  const heroConfig = storefrontConfig?.hero as any;
  const highlightsConfig = (storefrontConfig as any)?.highlights;
  const addonsConfig = storefrontConfig?.addons;
  const categoriesConfig = storefrontConfig?.featuredCategories;
  const reviewsConfig = storefrontConfig?.reviews;
  const supportConfig = storefrontConfig?.support;

  const mosaicSlots = useMemo(() => {
    const custom = Array.isArray(heroConfig?.mosaicImages)
      ? heroConfig.mosaicImages
          .slice(0, 14)
          .map((raw: unknown) => (typeof raw === 'string' ? normalizeHostedImageUrl(raw.trim()) : ''))
          .filter(Boolean)
      : [];
    const pool = custom.length > 0 ? custom : MOSAIC_IMAGES;
    return Array.from({ length: 14 }, (_, idx) => pool[idx % pool.length]);
  }, [heroConfig?.mosaicImages]);

  const highlightCards = useMemo(() => {
    const defaults = [
      {
        id: 'hl-vehicles',
        value: '100+',
        unit: 'models',
        title: 'Exact OEM contours',
        description:
          'Patterned for Tata, Hyundai, Maruti, Mahindra, Toyota, Kia, BMW & more with zero cutting.',
      },
      {
        id: 'hl-stitches',
        value: '40k',
        unit: 'stitches',
        title: '4-layer bonded durability',
        description:
          'Wear-resistant Nappa leatherette, 8mm comfort foam, breathable 3D-knit & anti-slip grip backing.',
      },
      {
        id: 'hl-dispatch',
        value: '48',
        unit: 'hours',
        title: 'Factory-direct dispatch',
        description:
          'Tracked Pan-India doorstep delivery for car owners, plus MOQ & GST ITC invoicing for dealers.',
      },
    ];
    const src = Array.isArray(highlightsConfig?.cards) ? highlightsConfig.cards : [];
    if (src.length === 0) return defaults;
    return [0, 1, 2].map((idx) => ({
      id: src[idx]?.id || defaults[idx].id,
      value: src[idx]?.value || defaults[idx].value,
      unit: src[idx]?.unit || defaults[idx].unit,
      title: src[idx]?.title || defaults[idx].title,
      description: src[idx]?.description || defaults[idx].description,
    }));
  }, [highlightsConfig?.cards]);

  // Find Your Car Modal state
  const [carModalOpen, setCarModalOpen] = useState(false);
  const carModalRef = useRef<HTMLFormElement | null>(null);
  const [vBrand, setVBrand] = useState(activeCar?.b || '');
  const [vModel, setVModel] = useState(activeCar?.m || '');
  const [vYear, setVYear] = useState(activeCar?.y || '');
  const [vModelMeta, setVModelMeta] = useState<VehicleCatalogModelOption | null>(null);
  const years = getYearsForRange(vModelMeta?.yearFrom, vModelMeta?.yearTo);

  useDialog(carModalRef, carModalOpen, () => setCarModalOpen(false));
  useEffect(() => {
    if (!carModalOpen) return;
    document.body.classList.add('lock');
    return () => document.body.classList.remove('lock');
  }, [carModalOpen]);

  const rootRef = useRef<HTMLElement | null>(null);
  const introRef = useRef<HTMLElement | null>(null);
  const advSecRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Responsive hero video source + IntersectionObserver auto-pause + prefers-reduced-motion guard
  const [heroVideoSrc, setHeroVideoSrc] = useState(HERO_BG_VIDEO_MOBILE);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // CarXen Editorial staged entrance choreography (first visit of the session only):
  // 1) Full-screen edge-to-edge video (0px radius)
  // 2) Curved edges develop inward once preloader lifts (heroEntered)
  // 3) Navbar 3 pieces & Hero text animate in staggered, then hand off cleanly to GSAP (heroSettled)
  // On any subsequent visit back to Home in the same session, render settled immediately with zero replay.
  const [heroEntered, setHeroEntered] = useState(() => heroIntroPlayedInMemory);
  const [heroSettled, setHeroSettled] = useState(() => heroIntroPlayedInMemory);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (
      heroIntroPlayedInMemory ||
      hasSeenHeroIntroStorage() ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      markHeroIntroSeen();
      setHeroEntered(true);
      setHeroSettled(true);
      return;
    }

    let enterTimer: ReturnType<typeof setTimeout> | null = null;
    let settleTimer: ReturnType<typeof setTimeout> | null = null;
    let started = false;

    const triggerEntrance = () => {
      if (started) return;
      started = true;
      markHeroIntroSeen();
      // Hold full-screen video as preloader curtain finishes lifting, then smoothly curve edges + reveal UI
      enterTimer = setTimeout(() => {
        setHeroEntered(true);
        settleTimer = setTimeout(() => setHeroSettled(true), 1750);
      }, 60);
    };

    if (document.body.classList.contains('ready')) {
      triggerEntrance();
    } else {
      const obs = new MutationObserver(() => {
        if (document.body.classList.contains('ready')) {
          obs.disconnect();
          triggerEntrance();
        }
      });
      obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });

      // Safety fallback in case preloader was bypassed or already completed
      const fallback = setTimeout(() => {
        obs.disconnect();
        triggerEntrance();
      }, 2600);

      return () => {
        obs.disconnect();
        clearTimeout(fallback);
        if (enterTimer) clearTimeout(enterTimer);
        if (settleTimer) clearTimeout(settleTimer);
      };
    }

    return () => {
      if (enterTimer) clearTimeout(enterTimer);
      if (settleTimer) clearTimeout(settleTimer);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mqReduced.matches);
    const mqDesktop = window.matchMedia('(min-width: 768px)');
    setHeroVideoSrc(mqDesktop.matches ? HERO_BG_VIDEO_DESKTOP : HERO_BG_VIDEO_MOBILE);

    const onReducedChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    const onDesktopChange = (e: MediaQueryListEvent) =>
      setHeroVideoSrc(e.matches ? HERO_BG_VIDEO_DESKTOP : HERO_BG_VIDEO_MOBILE);
    mqReduced.addEventListener?.('change', onReducedChange);
    mqDesktop.addEventListener?.('change', onDesktopChange);
    return () => {
      mqReduced.removeEventListener?.('change', onReducedChange);
      mqDesktop.removeEventListener?.('change', onDesktopChange);
    };
  }, []);

  useEffect(() => {
    const vid = videoRef.current;
    const section = introRef.current;
    if (!vid || !section) return;

    if (prefersReducedMotion) {
      vid.pause();
      return;
    }

    // Auto-pause offscreen to save GPU & mobile battery; resume seamlessly when in view
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [heroVideoSrc, prefersReducedMotion]);

  // Asymmetric Advantages tabs (synced with Storefront Studio categories when present)
  const advantageItems = useMemo<
    Array<{
      id: string;
      tab: string;
      title: string;
      description: string;
      badge: string;
      filter: string;
      image: string;
    }>
  >(() => {
    const src = Array.isArray(categoriesConfig?.cards) ? categoriesConfig.cards : [];
    if (src.length < 3) return DEFAULT_ADVANTAGES;
    return src.slice(0, 4).map((c: any, idx: number) => ({
      id: c.id || `adv-${idx}`,
      tab: c.title || DEFAULT_ADVANTAGES[idx % DEFAULT_ADVANTAGES.length].tab,
      title: c.description || c.title || DEFAULT_ADVANTAGES[idx % DEFAULT_ADVANTAGES.length].title,
      description: c.detail || c.description || DEFAULT_ADVANTAGES[idx % DEFAULT_ADVANTAGES.length].description,
      badge: c.category || DEFAULT_ADVANTAGES[idx % DEFAULT_ADVANTAGES.length].badge,
      filter: c.filter || 'all',
      image:
        normalizeHostedImageUrl(c.image || '') ||
        DEFAULT_ADVANTAGES[idx % DEFAULT_ADVANTAGES.length].image,
    }));
  }, [categoriesConfig]);

  const [activeAdv, setActiveAdv] = useState(0);
  const [advImgFallback, setAdvImgFallback] = useState<Record<string, number>>({});
  const currentAdv = advantageItems[activeAdv] || advantageItems[0];

  useLandingMotion({
    rootRef,
    heroSettled,
    slideCount: advantageItems.length,
    onSlide: setActiveAdv,
  });

  const handleAdvTabClick = (idx: number) => {
    setActiveAdv(idx);
    if (typeof window !== 'undefined' && window.innerWidth >= 992 && advSecRef.current) {
      const rect = advSecRef.current.getBoundingClientRect();
      const secTop = window.scrollY + rect.top;
      const scrollable = Math.max(0, advSecRef.current.offsetHeight - window.innerHeight);
      if (scrollable > 0) {
        const count = advantageItems.length;
        const targetProgress = Math.min(0.98, (idx + 0.15) / count);
        window.scrollTo({
          top: secTop + scrollable * targetProgress,
          behavior: 'smooth',
        });
      }
    }
  };

  // Featured Products Tabs + Embla
  const [catalogTab, setCatalogTab] = useState<'best' | 'new'>('best');
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    dragFree: true,
    containScroll: 'trimSnaps',
  });

  const featuredProducts = useMemo(() => {
    if (!Array.isArray(products) || products.length === 0) return [];
    if (catalogTab === 'new') {
      return [...products].sort((a, b) => b.id - a.id).slice(0, 8);
    }
    return [...products]
      .sort((a, b) => (b.rv || 0) - (a.rv || 0) || (b.r || 0) - (a.r || 0))
      .slice(0, 8);
  }, [products, catalogTab]);

  // Reviews
  const reviewItems = useMemo(() => {
    const src = Array.isArray(reviewsConfig?.items) ? reviewsConfig.items : [];
    if (src.length === 0) return DEFAULT_REVIEWS;
    return src.map((r: any, idx: number) => ({
      id: r.id || `rev-${idx}`,
      author: r.author || 'Verified Driver',
      sub: r.sub || r.vehicle || 'CarXen Owner',
      avatar:
        r.avatar ||
        String(r.author || 'CX')
          .split(' ')
          .map((w: string) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase(),
      text: r.text || '',
    }));
  }, [reviewsConfig]);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [reviewsPaused, setReviewsPaused] = useState(false);
  const currentReview = reviewItems[reviewIdx % reviewItems.length] || DEFAULT_REVIEWS[0];

  useEffect(() => {
    if (reviewsPaused || prefersReducedMotion || reviewItems.length <= 1) return;
    const timer = setInterval(() => {
      setReviewIdx((prev) => (prev + 1) % reviewItems.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [reviewsPaused, prefersReducedMotion, reviewItems.length]);

  // FAQs
  const supportFaqs = useMemo(() => {
    const src = Array.isArray(supportConfig?.faqs) ? supportConfig.faqs : [];
    const valid = src.filter((f: any) => f && String(f.question || '').trim());
    return valid.length > 0 ? valid : DEFAULT_FAQS;
  }, [supportConfig]);
  const [openFaqId, setOpenFaqId] = useState<string | null>(supportFaqs[0]?.id || 'faq-fitment');

  // Support Form
  const [supportName, setSupportName] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSending, setSupportSending] = useState(false);
  const [supportFeedback, setSupportFeedback] = useState('');
  const [supportError, setSupportError] = useState(false);

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (supportSending) return;
    setSupportSending(true);
    setSupportFeedback('');
    setSupportError(false);
    try {
      const res = await fetch('/api/storefront/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: supportName,
          email: supportEmail,
          message: supportMessage,
          company: '',
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        setSupportError(true);
        setSupportFeedback(payload?.error || 'Could not send request. Please try again.');
        return;
      }
      setSupportFeedback(
        String(supportConfig?.successMessage || "Request received. We'll reply to your email."),
      );
      setSupportName('');
      setSupportEmail('');
      setSupportMessage('');
    } catch {
      setSupportError(true);
      setSupportFeedback('Could not send request. Please try again.');
    } finally {
      setSupportSending(false);
    }
  };

  const handleVehicleModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const b = vBrand.trim();
    const m = vModel.trim();
    const y = vYear.trim();
    if (b || m) {
      setVehicle({ b, m, y, f: car?.f || 'Petrol' });
    }
    const qs = new URLSearchParams();
    if (b) qs.set('brand', b);
    if (m) qs.set('model', m);
    if (y) qs.set('year', y);
    setCarModalOpen(false);
    const query = qs.toString();
    router.push(`/shop${query ? `?${query}` : ''}`);
  };

  const heroTitle = (heroConfig?.slogan || 'Engineered for every drive.').trim();
  const heroSubtitle = (
    heroConfig?.sub ||
    'Precision-fitted seat covers, 7D all-weather floor mats, and tactile steering grips, crafted directly for 100+ vehicles.'
  ).trim();
  const heroPrimaryCta = (heroConfig?.ctaLabel || 'Shop Collection').trim();
  const heroSecondaryCta = (heroConfig?.secondaryCtaLabel || 'Find Your Car').trim();
  const showHighlights = highlightsConfig?.enabled !== false;
  const showCategories = categoriesConfig?.enabled !== false;

  return (
    <>
    <main
      ref={rootRef}
      className={`sv-page ${heroEntered ? 'is-entered' : ''} ${heroSettled ? 'is-settled' : ''}`}
      id="top"
    >
      <LandingHeader onFindCar={() => setCarModalOpen(true)} />

      {/* 01 + 02 · PINNED HERO → 3-ROW PILL MOSAIC (Exact CarXen Editorial GSAP Scrub) */}
      <section className="sv-intro" ref={introRef} aria-label="Hero">
        <div className="sv-intro-camera">
          {/* 3-Row Pill Lifestyle Mosaic revealed on scroll (14 slots around center video pill) */}
          <div className="sv-route" aria-hidden="true">
            <div className="sv-route-row sv-route-row--top">
              {mosaicSlots.slice(0, 5).map((src, i) => (
                <div key={`t-${i}`} className="sv-route-pill" style={{ backgroundImage: `url(${src})` }} />
              ))}
            </div>
            <div className="sv-route-row sv-route-row--mid">
              <div className="sv-route-pill" style={{ backgroundImage: `url(${mosaicSlots[5]})` }} />
              <div className="sv-route-pill" style={{ backgroundImage: `url(${mosaicSlots[6]})` }} />
              <div className="sv-route-spacer" />
              <div className="sv-route-pill" style={{ backgroundImage: `url(${mosaicSlots[7]})` }} />
              <div className="sv-route-pill" style={{ backgroundImage: `url(${mosaicSlots[8]})` }} />
            </div>
            <div className="sv-route-row sv-route-row--bot">
              {mosaicSlots.slice(9, 14).map((src, i) => (
                <div key={`b-${i}`} className="sv-route-pill" style={{ backgroundImage: `url(${src})` }} />
              ))}
            </div>
          </div>

          {/* Pure Full-Bleed Rounded Video Hero */}
          <div className="sv-cover">
            <div className="sv-cover-mask">
              <img
                src={HERO_FRAMES[0]}
                alt=""
                aria-hidden="true"
                className="sv-cover-video"
                fetchPriority="high"
                decoding="sync"
              />
              {!prefersReducedMotion && (
                <video
                  ref={videoRef}
                  key={heroVideoSrc}
                  className="sv-cover-video"
                  src={heroVideoSrc}
                  poster={HERO_FRAMES[0]}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  disablePictureInPicture
                  disableRemotePlayback
                  controlsList="nodownload noplaybackrate noremoteplayback"
                  onContextMenu={(e) => e.preventDefault()}
                  aria-hidden="true"
                />
              )}
              <div className="sv-cover-shade" />

              <div className="sv-cover-content">
                <h1 className="sv-cover-h1">{heroTitle}</h1>
                <p className="sv-cover-sub">{heroSubtitle}</p>
                <div className="sv-cover-actions">
                  <Link href="/shop" className="sv-pill-btn sv-pill-btn--white">
                    <span>{heroPrimaryCta}</span>
                    <ArrowRight size={16} />
                  </Link>
                  <button
                    type="button"
                    className="sv-pill-btn sv-pill-btn--glass"
                    onClick={() => setCarModalOpen(true)}
                  >
                    <CarFront size={16} />
                    <span>{heroSecondaryCta}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROMOTIONAL ADD-ONS (From Veda Studio if enabled) */}
      <AddonSections addons={addonsConfig} />

      {/* 03 · CarXen Editorial TALL RADIAL-GLOW STAT CARDS */}
      {showHighlights && (
        <section className="sv-glow-sec" id="benefits" aria-label="Engineering highlights">
          <div className="sv-wrap">
            <div className="sv-glow-header">
              <DisplayHeading text={highlightsConfig?.title || 'Built without compromise.'} />
              <p className="sv-display-sub">
                {highlightsConfig?.subtitle ||
                  'Every CarXen panel is laser-measured, four-layer bonded, and dispatched straight from our manufacturing floor.'}
              </p>
            </div>

            <div className="sv-glow-grid">
              {highlightCards.map((card, idx) => (
                <div className="sv-glow-card" key={card.id}>
                  <div
                    className="sv-glow-bg"
                    aria-hidden="true"
                    style={{ backgroundImage: `url(${HIGHLIGHT_IMAGES[idx % HIGHLIGHT_IMAGES.length]})` }}
                  />
                  <div className="sv-glow-value">
                    <span className="sv-glow-big">{card.value}</span>
                    <span className="sv-glow-unit">{card.unit}</span>
                  </div>
                  <div className="sv-glow-desc">
                    <strong>{card.title}</strong>
                    <p>{card.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 04 · ASYMMETRIC 31vw / 68vw EDITORIAL SHOWCASE (Scroll-Driven Exact CarXen Editorial .advantages) */}
      {showCategories && (
      <section className="sv-adv-sec" id="categories" ref={advSecRef} aria-label="Explore categories">
        <div className="sv-adv-sticky">
          <div className="sv-adv-grid">
            <div className="sv-adv-left">
              <div className="sv-adv-head">
                <div className="sv-adv-step">
                  <span>{String(activeAdv + 1).padStart(2, '0')}</span>
                  <span className="sv-adv-step-sep">/</span>
                  <span>{String(advantageItems.length).padStart(2, '0')}</span>
                </div>
                <DisplayHeading text={categoriesConfig?.title || 'Designed for every drive.'} />
              </div>

              <div className="sv-adv-tabs" role="group" aria-label="Product ranges">
                <span className="sv-adv-rail" aria-hidden="true"><i /></span>
                {advantageItems.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={activeAdv === idx}
                    className={`sv-adv-tab ${activeAdv === idx ? 'active' : ''}`}
                    onClick={() => handleAdvTabClick(idx)}
                  >
                    <span className="sv-adv-marker" aria-hidden="true"><i /></span>
                    <span>{item.tab}</span>
                  </button>
                ))}
              </div>

              <div className="sv-adv-foot">
                <strong>{currentAdv.title}</strong>
                <p>{currentAdv.description}</p>
                <div>
                  <Link
                    href={
                      currentAdv.filter === 'all'
                        ? '/shop'
                        : `/shop?cat=${encodeURIComponent(normalizeCategoryKey(currentAdv.filter))}`
                    }
                    className="sv-pill-btn sv-pill-btn--dark sv-pill-btn--sm"
                  >
                    <span>Explore {currentAdv.tab}</span>
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>

            <div className="sv-adv-right">
              {advantageItems.map((item, idx) => {
                const fallbackLevel = advImgFallback[item.id] || 0;
                const resolvedSrc =
                  fallbackLevel === 0
                    ? item.image
                    : fallbackLevel === 1
                      ? DEFAULT_ADVANTAGES[idx % DEFAULT_ADVANTAGES.length].image
                      : HERO_FRAMES[0];

                return (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={item.id}
                    src={resolvedSrc}
                    alt={item.tab}
                    className={`sv-adv-img ${activeAdv === idx ? 'active' : ''}`}
                    loading="lazy"
                    decoding="async"
                    aria-hidden={activeAdv !== idx}
                    onError={() => {
                      setAdvImgFallback((prev) => {
                        const cur = prev[item.id] || 0;
                        if (cur >= 2) return prev;
                        return { ...prev, [item.id]: cur + 1 };
                      });
                    }}
                  />
                );
              })}
              <div className="sv-adv-img-shade" />
              <span className="sv-adv-img-badge">{currentAdv.badge}</span>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* 05 · AIRY FEATURED PRODUCTS CAROUSEL */}
      {featuredProducts.length > 0 && (
        <section className="sv-catalog-sec" id="featured-catalog" aria-label="Featured catalog">
          <div className="sv-wrap">
            <div className="sv-catalog-top">
              <DisplayHeading text={catalogTab === 'best' ? 'Most loved upgrades.' : 'Fresh off the line.'} />

              <div className="sv-cat-controls">
                <div className="sv-seg-tabs" role="group" aria-label="Choose a collection">
                  <button
                    type="button"
                    aria-pressed={catalogTab === 'best'}
                    className={`sv-seg-tab ${catalogTab === 'best' ? 'active' : ''}`}
                    onClick={() => setCatalogTab('best')}
                  >
                    Best Sellers
                  </button>
                  <button
                    type="button"
                    aria-pressed={catalogTab === 'new'}
                    className={`sv-seg-tab ${catalogTab === 'new' ? 'active' : ''}`}
                    onClick={() => setCatalogTab('new')}
                  >
                    New Arrivals
                  </button>
                </div>

                <button
                  type="button"
                  className="sv-round-btn"
                  onClick={() => emblaApi?.scrollPrev()}
                  aria-label="Previous"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  className="sv-round-btn"
                  onClick={() => emblaApi?.scrollNext()}
                  aria-label="Next"
                >
                  <ChevronRight size={18} />
                </button>

                <Link
                  href="/shop"
                  className="sv-pill-btn sv-pill-btn--dark sv-pill-btn--sm"
                >
                  <span>View all</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            <div className="sv-embla-vp" ref={emblaRef}>
              <div className="sv-embla-tr">
                {featuredProducts.map((p) => (
                  <div key={p.id} className="sv-embla-sl">
                    <ProductCard
                      product={p}
                      isFav={isFav(p.id)}
                      onToggleFav={toggleFav}
                      onAddToCart={addToCart}
                      onOpenCart={openCart}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 06 · WATCH IN ACTION — INSTAGRAM REELS (Zero-Storage Behold.so Feed) */}
      <InstagramReelsSection config={storefrontConfig?.instagramReels} />

      {/* 07 · EDITORIAL DRIVER VOICES */}
      {reviewsConfig?.enabled !== false && (
        <section className="sv-rev-sec" id="reviews" aria-label="Customer reviews">
          <div className="sv-wrap">
            <div
              className="sv-rev-panel"
              onMouseEnter={() => setReviewsPaused(true)}
              onMouseLeave={() => setReviewsPaused(false)}
              onFocus={() => setReviewsPaused(true)}
              onBlur={() => setReviewsPaused(false)}
            >
              <div>
                <DisplayHeading text="Trusted by drivers." />
                <div className="sv-rev-controls">
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      className="sv-round-btn"
                      onClick={() =>
                        setReviewIdx((prev) => (prev - 1 + reviewItems.length) % reviewItems.length)
                      }
                      aria-label="Previous review"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      className="sv-round-btn"
                      onClick={() => setReviewIdx((prev) => (prev + 1) % reviewItems.length)}
                      aria-label="Next review"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                  {reviewItems.length > 1 && (
                    <div className="sv-rev-dots" role="group" aria-label="Choose a review">
                      {reviewItems.map((rev: any, idx: number) => {
                        const isActive = idx === reviewIdx % reviewItems.length;
                        return (
                          <button
                            key={rev.id || idx}
                            type="button"
                            aria-pressed={isActive}
                            aria-label={`View review ${idx + 1}`}
                            className={`sv-rev-dot ${isActive ? 'active' : ''}`}
                            onClick={() => setReviewIdx(idx)}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="sv-rev-stage">
                <div className="sv-rev-quote-icon" aria-hidden="true">“</div>
                <div className="sv-rev-stack">
                  {reviewItems.map((rev: any, idx: number) => {
                    const activeIdx = reviewIdx % reviewItems.length;
                    const isActive = idx === activeIdx;
                    const isPrev = idx === (activeIdx - 1 + reviewItems.length) % reviewItems.length;
                    return (
                      <div
                        key={rev.id || idx}
                        className={`sv-rev-slide ${isActive ? 'is-active' : isPrev ? 'is-prev' : ''}`}
                        aria-hidden={!isActive}
                      >
                        <p className="sv-rev-text">{rev.text}</p>
                        <div className="sv-rev-person">
                          <span className="sv-rev-avatar">{rev.avatar}</span>
                          <div>
                            <strong>{rev.author}</strong>
                            <span>{rev.sub}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 08 · DYNAMIC FAQS & MINIMAL SUPPORT */}
      {supportConfig?.enabled !== false && (
        <section className="sv-support-sec" id="support" aria-label="FAQs and support">
          <div className="sv-wrap">
            <div className="sv-glow-header">
              <DisplayHeading text={supportConfig?.title || "Need a hand? We're here."} />
            </div>

            <div className="sv-support-grid">
              <div>
                {supportFaqs.map((faq: any, idx: number) => {
                  const key = faq.id || `faq-${idx}`;
                  const isOpen = openFaqId === key;
                  return (
                    <div key={key} className={`sv-faq-row ${isOpen ? 'open' : ''}`}>
                      <button
                        type="button"
                        className="sv-faq-trigger"
                        onClick={() => setOpenFaqId((prev) => (prev === key ? null : key))}
                        aria-expanded={isOpen}
                        aria-controls={`${key}-answer`}
                      >
                        <span>{faq.question}</span>
                        <span className="sv-faq-plus" aria-hidden="true" />
                      </button>
                      {faq.answer && (
                        <div id={`${key}-answer`} className="sv-faq-panel" inert={!isOpen}>
                          <div className="sv-faq-body">{faq.answer}</div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <form className="sv-support-card" onSubmit={handleSupportSubmit}>
                <h3>Ask our fitment desk</h3>
                <p>Share your car model or order question. We reply directly to your email.</p>
                <input
                  className="sv-input"
                  placeholder="Your name"
                  aria-label="Your name"
                  autoComplete="name"
                  value={supportName}
                  onChange={(e) => setSupportName(e.target.value)}
                  minLength={2}
                  maxLength={80}
                  required
                />
                <input
                  className="sv-input"
                  type="email"
                  placeholder="your@email.com"
                  aria-label="Email address"
                  autoComplete="email"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  maxLength={160}
                  required
                />
                <textarea
                  className="sv-input"
                  rows={4}
                  placeholder="Tell us about your car, product or order"
                  aria-label="Message"
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  minLength={10}
                  maxLength={2000}
                  required
                />
                <button
                  type="submit"
                  className="sv-pill-btn sv-pill-btn--dark"
                  disabled={supportSending}
                  style={{ width: '100%', height: '48px' }}
                >
                  <span>{supportSending ? 'Sending…' : 'Send message'}</span>
                  <ArrowRight size={15} />
                </button>
                {supportFeedback && (
                  <p
                    role="status"
                    style={{
                      margin: 0,
                      fontSize: '13px',
                      fontWeight: 600,
                      color: supportError ? 'var(--cx-text-brand)' : 'var(--cx-text-success)',
                    }}
                  >
                    {supportFeedback}
                  </p>
                )}
              </form>
            </div>
          </div>
        </section>
      )}

    </main>
    <Footer />

      {/* CLEAN FIND YOUR CAR MODAL (Keeps Hero 100% pure & uncluttered!) */}
      {carModalOpen && (
        <div className="sv-modal-backdrop" onClick={() => setCarModalOpen(false)}>
          <form
            ref={carModalRef}
            className="sv-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="find-car-title"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleVehicleModalSubmit}
          >
            <div className="sv-modal-head">
              <div>
                <h3 id="find-car-title">Find exact-fit parts</h3>
                <p>Select your company, model &amp; year once.</p>
              </div>
              <button
                type="button"
                className="sv-modal-close"
                onClick={() => setCarModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <VehicleMakeAutocomplete
              value={vBrand}
              placeholder="Company / Brand (e.g. Tata, Hyundai, Maruti)"
              className="sv-input"
              onChange={(val) => {
                setVBrand(val);
                if (val !== vBrand) setVModelMeta(null);
              }}
              onSelectMake={(val) => {
                setVBrand(val);
                setVModel('');
                setVYear('');
                setVModelMeta(null);
              }}
            />

            <VehicleModelAutocomplete
              make={vBrand}
              value={vModel}
              placeholder={vBrand ? `Search ${vBrand} model...` : 'Select brand first...'}
              className="sv-input"
              onChange={(val) => setVModel(val)}
              onSelectModel={(opt) => {
                setVModel(opt.model);
                setVModelMeta(opt);
                const validYears = getYearsForRange(opt.yearFrom, opt.yearTo);
                if (validYears.length > 0 && !validYears.includes(vYear)) {
                  setVYear(validYears[0]);
                }
              }}
            />

            <select
              className="sv-input"
              value={vYear}
              onChange={(e) => setVYear(e.target.value)}
              aria-label="Vehicle Year"
            >
              <option value="">All Years</option>
              {years.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="sv-pill-btn sv-pill-btn--dark"
              style={{ width: '100%', height: '48px' }}
            >
              <span>Show compatible parts</span>
              <ArrowRight size={16} />
            </button>
          </form>
        </div>
      )}
      {/* Persistent 3D Gift Offers Vault across the entire landing page */}
      <HeroGiftOffers config={storefrontConfig?.heroOffers} />
    </>
  );
}
