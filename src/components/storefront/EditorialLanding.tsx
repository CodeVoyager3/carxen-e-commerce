'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import useEmblaCarousel from 'embla-carousel-react';
import { ArrowRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { HERO_FRAMES } from '@/data/heroFrames';
import { ProductCard } from '@/components/ProductCard';
import { AccordionGallery } from '@/components/kit/AccordionGallery';
import { Magnet } from '@/components/kit/Magnet';
import { SeamThread } from '@/components/kit/SeamThread';
import { SlidingTabs } from '@/components/kit/SlidingTabs';
import { VelocityBand } from '@/components/kit/VelocityBand';
import { AddonSections } from '@/components/storefront/AddonSections';
import { InstagramReelsSection } from '@/components/storefront/InstagramReelsSection';
import { HeroGiftOffers } from '@/components/storefront/HeroGiftOffers';
import { Footer } from '@/components/Footer';
import { CarFinderForm } from '@/components/storefront/CarFinderForm';
import { HomeCategories } from '@/components/storefront/HomeCategories';
import { LandingHeader } from '@/components/storefront/LandingHeader';
import { useLandingMotion } from '@/components/storefront/useLandingMotion';
import { useDialog } from '@/hooks/use-dialog';
import { INDIAN_VEHICLES_MASTER } from '@/data/indian-vehicles-master';
import { normalizeCategoryKey } from '@/lib/storefront/categories';
import { normalizeHostedImageUrl } from '@/lib/image-url';
import './editorial-landing.css';
import './home.css';
import './landing.css';

const HERO_BG_VIDEO_MOBILE = '/hero-mobile.mp4';
const HERO_BG_VIDEO_DESKTOP = '/hero-desktop.mp4';

// Stills cut from CarXen's own footage (public/brand).
const CRAFT_IMAGES = ['/brand/seat-quilted.webp', '/brand/quilted-panel.webp', '/brand/armrest-stitch.webp'];

const MAKES = Object.keys(INDIAN_VEHICLES_MASTER).slice(0, 12);

// Stills for the pill photos that arrive around the hero film (public/brand).
const PILL_IMAGES = [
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
  const {
    user,
    products,
    car,
    isFav,
    toggleFav,
    addToCart,
    openCart,
    storefrontConfig,
  } = useApp();


  const heroConfig = storefrontConfig?.hero as any;
  const highlightsConfig = (storefrontConfig as any)?.highlights;
  const addonsConfig = storefrontConfig?.addons;
  const categoriesConfig = storefrontConfig?.featuredCategories;
  const reviewsConfig = storefrontConfig?.reviews;
  const supportConfig = storefrontConfig?.support;

  // Pill photos: Storefront Studio picks first, then CarXen's own stills.
  const mosaicSlots = useMemo(() => {
    const custom = Array.isArray(heroConfig?.mosaicImages)
      ? heroConfig.mosaicImages
          .slice(0, 14)
          .map((raw: unknown) => (typeof raw === 'string' ? normalizeHostedImageUrl(raw.trim()) : ''))
          .filter(Boolean)
      : [];
    const pool = custom.length > 0 ? custom : PILL_IMAGES;
    return Array.from({ length: 14 }, (_, idx) => pool[idx % pool.length]);
  }, [heroConfig?.mosaicImages]);

  // Photos chosen in Storefront Studio win over the built-in stills.
  const craftImages = useMemo(() => {
    const custom = (Array.isArray(heroConfig?.mosaicImages) ? heroConfig.mosaicImages : [])
      .map((raw: unknown) => (typeof raw === 'string' ? normalizeHostedImageUrl(raw.trim()) : ''))
      .filter(Boolean);
    return CRAFT_IMAGES.map((still, i) => custom[i] || still);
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
  const carModalRef = useRef<HTMLDivElement | null>(null);

  useDialog(carModalRef, carModalOpen, () => setCarModalOpen(false));
  useEffect(() => {
    if (!carModalOpen) return;
    document.body.classList.add('lock');
    return () => document.body.classList.remove('lock');
  }, [carModalOpen]);

  const rootRef = useRef<HTMLElement | null>(null);
  const introRef = useRef<HTMLElement | null>(null);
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

  useLandingMotion({ rootRef, heroSettled });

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
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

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

  const heroTitle = (heroConfig?.slogan || 'Engineered for every drive.').trim();
  const heroSubtitle = (
    heroConfig?.sub ||
    'Precision-fitted seat covers, 7D all-weather floor mats, and tactile steering grips, crafted directly for 100+ vehicles.'
  ).trim();
  const heroPrimaryCta = (heroConfig?.ctaLabel || 'Shop Collection').trim();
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

      <section className="hm-hero cx-on-dark" ref={introRef} aria-label="Hero">
        <div className="hm-stage">
          <div className="hm-frame">
            <div className="hm-hero-media" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={HERO_FRAMES[0]} alt="" fetchPriority="high" decoding="sync" />
              {!prefersReducedMotion && (
                <video
                  ref={videoRef}
                  key={heroVideoSrc}
                  src={heroVideoSrc}
                  poster={HERO_FRAMES[0]}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  disablePictureInPicture
                  disableRemotePlayback
                  onContextMenu={(e) => e.preventDefault()}
                  tabIndex={-1}
                />
              )}
            </div>

            <div className="hm-hero-copy">
              <h1 className="hm-hero-title">
                {heroTitle.split(/\s+/).map((word: string, i: number) => (
                  <React.Fragment key={i}>
                    {i > 0 && ' '}
                    <span className="hm-word"><span style={{ '--i': i } as React.CSSProperties}>{word}</span></span>
                  </React.Fragment>
                ))}
              </h1>
              <div className="hm-hero-foot">
                <p>{heroSubtitle}</p>
                <Magnet>
                  <Link href="/shop" className="cx-btn cx-btn--primary hm-hero-cta">
                    {heroPrimaryCta} <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                </Magnet>
              </div>
            </div>
          </div>

          <div className="hm-rows" aria-hidden="true">
            <div className="hm-row hm-row--top">
              {mosaicSlots.slice(0, 5).map((src, i) => (
                <div key={`t-${i}`} className="hm-pill" style={{ backgroundImage: `url(${src})` }} />
              ))}
            </div>
            <div className="hm-row hm-row--mid">
              <div className="hm-pill" style={{ backgroundImage: `url(${mosaicSlots[5]})` }} />
              <div className="hm-pill" style={{ backgroundImage: `url(${mosaicSlots[6]})` }} />
              <div className="hm-spacer" />
              <div className="hm-pill" style={{ backgroundImage: `url(${mosaicSlots[7]})` }} />
              <div className="hm-pill" style={{ backgroundImage: `url(${mosaicSlots[8]})` }} />
            </div>
            <div className="hm-row hm-row--bot">
              {mosaicSlots.slice(9, 14).map((src, i) => (
                <div key={`b-${i}`} className="hm-pill" style={{ backgroundImage: `url(${src})` }} />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="hm-finder" aria-labelledby="home-finder-title">
        <div className="sv-wrap hm-finder-row cx-on-dark">
          <h2 id="home-finder-title">What do you drive?</h2>
          <CarFinderForm idPrefix="home" />
        </div>
      </section>

      <HomeCategories />

      <HeroGiftOffers config={storefrontConfig?.heroOffers} />

      {/* Promotional add-ons from the studio, when enabled */}
      <AddonSections addons={addonsConfig} />

      {featuredProducts.length > 0 && (
        <section className="sv-catalog-sec" id="featured-catalog" aria-label="Featured catalog">
          <div className="sv-wrap">
            <div className="sv-catalog-top">
              <DisplayHeading text={catalogTab === 'best' ? 'Most loved upgrades.' : 'Fresh off the line.'} />
              <div className="sv-cat-controls">
                <SlidingTabs
                  label="Choose a collection"
                  value={catalogTab}
                  onChange={setCatalogTab}
                  options={[
                    { value: 'best', label: 'Best sellers' },
                    { value: 'new', label: 'New arrivals' },
                  ]}
                />
                <div className="hm-arrows">
                  <button type="button" onClick={() => emblaApi?.scrollPrev()} aria-label="Previous">
                    <ChevronLeft size={22} />
                  </button>
                  <button type="button" onClick={() => emblaApi?.scrollNext()} aria-label="Next">
                    <ChevronRight size={22} />
                  </button>
                </div>
              </div>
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
        </section>
      )}

      <VelocityBand items={MAKES} label="Made to fit cars from" />

      {showHighlights && (
        <section className="hm-craft cx-on-dark" id="benefits" aria-label="How we make it">
          <SeamThread />
          <div className="sv-wrap">
            <div className="hm-craft-head">
              <DisplayHeading text={highlightsConfig?.title || 'Built without compromise.'} />
              <p>
                {highlightsConfig?.subtitle ||
                  'Every CarXen panel is laser-measured, four-layer bonded, and dispatched straight from our manufacturing floor.'}
              </p>
            </div>
            {highlightCards.map((card, idx) => (
              <div className="hm-craft-row" key={card.id}>
                <div className="hm-craft-photo" data-stitch={idx % 2 ? 'left' : 'right'}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={craftImages[idx % craftImages.length]} alt="" loading="lazy" decoding="async" />
                </div>
                <div className="hm-craft-copy">
                  <p className="hm-craft-figure">{card.value} <span>{card.unit}</span></p>
                  <h3>{card.title}</h3>
                  <p>{card.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {showCategories && (
        <section className="hm-ranges" id="categories" aria-label="Our ranges">
          <div className="sv-wrap">
            <DisplayHeading text={categoriesConfig?.title || 'Designed for every drive.'} />
            <AccordionGallery
              panels={advantageItems.map((item, idx) => ({
                id: item.id,
                title: item.tab,
                text: item.description,
                cta: item.filter === 'all' ? 'Shop all parts' : `Shop ${item.tab}`,
                href:
                  item.filter === 'all'
                    ? '/shop'
                    : `/shop?cat=${encodeURIComponent(normalizeCategoryKey(item.filter))}`,
                image: item.image,
                fallback: DEFAULT_ADVANTAGES[idx % DEFAULT_ADVANTAGES.length].image,
              }))}
            />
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
                  className="cx-btn cx-btn--secondary"
                  disabled={supportSending}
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
          <div
            ref={carModalRef}
            className="sv-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="find-car-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sv-modal-head">
              <div>
                <h3 id="find-car-title">What do you drive?</h3>
                <p>We’ll show only the parts that fit.</p>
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
            <CarFinderForm idPrefix="modal" onDone={() => setCarModalOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
