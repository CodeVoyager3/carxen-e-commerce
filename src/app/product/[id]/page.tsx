'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  TINT_OPTIONS,
  formatINR,
  isCustomFit,
} from '@/data/products';
import { supabase } from '@/lib/supabase/client';
import type { Product } from '@/data/products';
import {
  categoryLabel as resolveCategoryLabel,
  isMatCategory,
  isSeatCategory,
  isSteeringCategory,
} from '@/lib/storefront/categories';
import {
  fitBadgeText,
  fitsVehicle,
  readFitment,
} from '@/lib/storefront/fitment';
import { rankSimilarProducts } from '@/lib/storefront/similar-products';
import { CatalogState } from '@/components/CatalogState';
import { ActionLabel } from '@/components/kit/ActionLabel';
import { DigitRoll } from '@/components/kit/DigitRoll';
import { HeartButton } from '@/components/kit/HeartButton';
import { ProductArt } from '@/components/ProductArt';
import { ProductCard } from '@/components/ProductCard';
import { ProductGallery } from '@/components/product/ProductGallery';
import { DialogOverlay } from '@/components/ui/DialogOverlay';
import { ModularDescription } from '@/components/storefront/ModularDescription';
import { InstallationVideoEmbed } from '@/components/storefront/InstallationVideoEmbed';
import { Footer } from '@/components/Footer';

// shadcn UI components
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';

// Lucide icons
import {
  ArrowRight,
  Car,
  Check,
  CheckCircle2,
  ChevronRight,
  Info,
  Lock,
  Minus,
  Pencil,
  Plus,
  ShieldCheck,
  Star,
  Truck,
  X,
  Zap,
} from 'lucide-react';

import { ProductImageLightbox } from '@/components/ProductImageLightbox';
import { VerifiedBadge } from '@/components/ui/VerifiedBadge';
import { getProductPath, parseProductIdParam } from '@/lib/product-url';
import '@/components/storefront/product-subtle-layout.css';
import '@/components/storefront/product-editorial.css';
import './pdp.css';

export default function ProductDetailPage() {
  const params = useParams();
  const id = parseProductIdParam(params?.id);
  const { products, catalogStatus, catalogError, retryCatalog } = useApp();

  const resolved = useMemo(() => {
    for (const p of products) {
      if (p.id === id) {
        return { product: p, initialColorIdx: 0 };
      }
      if (Array.isArray(p.colors) && p.colors.length > 0) {
        const matchIdx = p.colors.findIndex((c) => Number(c.variantId) === id);
        if (matchIdx >= 0) {
          return { product: p, initialColorIdx: matchIdx };
        }
      }
    }
    return null;
  }, [id, products]);

  const product = resolved?.product;
  const initialColorIdx = resolved?.initialColorIdx ?? 0;

  // Canonicalize legacy /product/10 URLs to /product/<slug>-10 without full reload
  useEffect(() => {
    if (!product || typeof window === 'undefined') return;
    const activeVariantId = product.colors?.[initialColorIdx]?.variantId ?? product.id;
    const canonicalPath = getProductPath(activeVariantId, product.n);
    if (window.location.pathname !== canonicalPath) {
      window.history.replaceState(null, '', `${canonicalPath}${window.location.search}${window.location.hash}`);
    }
  }, [product, initialColorIdx]);

  if (!product) {
    return (
      <>
      <div role="main" className="ps-page-wrapper">
        <div className="ps-inner-wrap" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {catalogStatus === 'ready' ? (
            <Card className="max-w-md w-full p-8 text-center bg-white border border-[#dcdbd5] shadow-sm rounded-2xl">
              <h2 className="text-xl font-bold mb-2 text-[#0e0e0f]">Product unavailable</h2>
              <p className="text-sm text-[#5d5d64] mb-6">
                This item is not currently active in the storefront catalog.
              </p>
              <Link href="/shop">
                <Button variant="default" className="w-full">
                  Browse products
                </Button>
              </Link>
            </Card>
          ) : (
            <CatalogState
              status={catalogStatus}
              error={catalogError}
              onRetry={retryCatalog}
            />
          )}
        </div>
      </div>
      <Footer />
      </>
    );
  }

  return <ProductDetailContent key={`${product.id}-${initialColorIdx}`} product={product} initialColorIdx={initialColorIdx} />;
}

// ---------------------------------------------------------------------------
// HELPER FUNCTIONS FOR PRODUCT SPECIFICATIONS, INSTALLATION & FITMENT
// ---------------------------------------------------------------------------

function getInstallationDetails(product: Product) {
  // Only the listing's own installation data — no invented steps.
  const installation = product.installation;
  return {
    difficulty: installation?.difficulty ?? '',
    time: installation?.time ?? '',
    steps: Array.isArray(installation?.steps) ? installation.steps.filter(Boolean) : [],
    videoUrl: installation?.videoUrl,
  };
}

function getEnrichedSpecifications(product: Product) {
  // Everything here is either recorded on the listing or derived from the
  // product's own fitment and series — nothing is invented.
  const custom = product.customFit !== false;
  const existingSpecs = new Map<string, string>();
  if (Array.isArray(product.sp)) {
    for (const [k, v] of product.sp) {
      if (k && v) existingSpecs.set(k.trim(), String(v).trim());
    }
  }

  if (!existingSpecs.has('Vehicle Compatibility')) {
    const fitment = readFitment(product);
    existingSpecs.set(
      'Vehicle Compatibility',
      fitment.kind === 'vehicle' ? fitment.label : 'Universal multi-vehicle fit',
    );
  }
  if (!existingSpecs.has('Product Series') && product.s) {
    const seriesLabel = /\bseries$/i.test(product.s.trim()) ? product.s.trim() : `${product.s.trim()} Series`;
    existingSpecs.set('Product Series', `CARXEN ${seriesLabel}`);
  }
  if (!existingSpecs.has('Fitment Type')) {
    existingSpecs.set('Fitment Type', custom ? 'Vehicle-specific custom fit' : 'Universal stretch fit');
  }
  if (product.unitDimensions && !existingSpecs.has('Product Dimensions (Unit)')) {
    const wt = product.unitWeight ? ` · ${product.unitWeight} ${product.unitWeightUom || 'kg'}` : '';
    existingSpecs.set('Product Dimensions (Unit)', `${product.unitDimensions}${wt}`);
  }
  const boxDim = product.innerBoxDimensions || product.packageDimensions;
  if (boxDim && !existingSpecs.has('Package Dimensions (Box)')) {
    const wt = product.innerBoxWeight ? ` · ${product.innerBoxWeight} ${product.innerBoxWeightUom || 'kg'}` : '';
    existingSpecs.set('Package Dimensions (Box)', `${boxDim}${wt}`);
  } else if (product.packageDimensions && !existingSpecs.has('Package Dimensions')) {
    existingSpecs.set('Package Dimensions', product.packageDimensions);
  }

  return Array.from(existingSpecs.entries());
}

function getFeatureHighlights(product: Product, activeCar: { b: string; m: string; y: string; f: string } | null) {
  const custom = product.customFit !== false;
  const fitment = readFitment(product);
  const builtFor = fitment.kind === 'vehicle' ? fitment.label : null;
  const fitsMyCar = activeCar ? fitsVehicle(product, activeCar) : false;

  const specs = new Map<string, string>();
  for (const [key, value] of Array.isArray(product.sp) ? product.sp : []) {
    if (key && value) specs.set(key.trim().toLowerCase(), String(value).trim());
  }

  const highlights: { title: string; desc: string; icon: string }[] = [
    {
      title: custom
        ? fitsMyCar && activeCar
          ? `Made For Your ${activeCar.m}`
          : `Made For ${builtFor ?? 'A Specific Vehicle'}`
        : 'Universal Multi-Vehicle Fitment',
      desc: custom
        ? builtFor
          ? `Vehicle fitment recorded for this item: ${builtFor}.`
          : 'Custom-tailored fitment. Verify your vehicle before ordering.'
        : 'Fits most passenger cars, sedans and SUVs.',
      icon: 'laser',
    },
  ];

  const design = specs.get('design');
  if (design) {
    highlights.push({ title: `${design} Design`, desc: 'Design recorded on this item.', icon: 'shield' });
  }

  const material = specs.get('fabric') ?? specs.get('material') ?? specs.get('upper');
  if (material) {
    highlights.push({ title: material, desc: 'Material recorded on this item.', icon: 'sparkles' });
  }

  const warranty = specs.get('warranty');
  if (warranty) {
    highlights.push({ title: `${warranty} Warranty`, desc: 'Manufacturer warranty recorded on this item.', icon: 'shield' });
  }

  return highlights;
}

function ProductDetailContent({ product, initialColorIdx = 0 }: { product: Product; initialColorIdx?: number }) {
  const router = useRouter();
  const {
    user,
    car,
    addToCart,
    openCart,
    toggleFav,
    isFav,
    showToast,
    products,
    orders,
    getAuthHeaders,
    storefrontConfig,
  } = useApp();

  const b2cShipping = storefrontConfig?.shipping?.b2c;
  const freeDeliveryThreshold =
    typeof b2cShipping?.freeDeliveryThreshold === 'number' ? b2cShipping.freeDeliveryThreshold : 1499;
  const expressAirEnabled = b2cShipping?.expressAirEnabled !== false;
  const standardDaysLabel =
    (typeof b2cShipping?.standardEstimatedDays === 'string' && b2cShipping.standardEstimatedDays.trim()) ||
    '3–5 business days';
  const expressDaysLabel =
    (typeof b2cShipping?.expressEstimatedDays === 'string' && b2cShipping.expressEstimatedDays.trim()) ||
    '1–2 business days';
  const defaultDeliverySummary = `Delivery in ${standardDaysLabel}${expressAirEnabled ? ` · Express (${expressDaysLabel}) available` : ''}`;

  const activeCar = useMemo(() => {
    return car || null;
  }, [car]);

  // Genuine product images
  const productImages = useMemo(() => {
    if (Array.isArray(product.images) && product.images.length > 0) return product.images;
    if (product.image) return [product.image];
    return [];
  }, [product]);

  // Exact same color options used in ProductCard & initial listing
  const colorOptions: { name: string; hex: string; filter: string; images?: string[] }[] = useMemo(() => {
    if (product.colors && product.colors.length > 0) {
      return product.colors.map((c) => ({
        name: c.name,
        hex: c.hex,
        filter: c.filter || 'none',
        images: Array.isArray(c.images) && c.images.length > 0 ? c.images : undefined,
      }));
    }
    const tints =
      product.tintOptions && product.tintOptions.length > 0
        ? product.tintOptions
        : [];
    return tints.map((t) => ({
      name: t[0],
      filter: t[1],
      hex: t[2],
      images: undefined,
    }));
  }, [product]);

  // Default color index matches either the lead variant (0) or the clicked colour variantId
  const [selectedColorIdx, setSelectedColorIdx] = useState(initialColorIdx);
  const activeColor = colorOptions[selectedColorIdx] || colorOptions[0];

  // Automatically reset active gallery angle to primary when user changes color choice
  useEffect(() => {
    setActiveThumbIndex(0);
  }, [selectedColorIdx]);

  // Build gallery from ONLY real uploaded images — never show random stock photos
  const galleryPerspectives = useMemo(() => {
    const ICON_ORDER = ['car', 'gauge', 'sparkles', 'shield', 'compass'];
    const labelFor = (idx: number): string => {
      const meta = (product as any).imageMeta;
      if (Array.isArray(meta) && meta[idx]?.label) return meta[idx].label;
      return `Photo ${idx + 1}`;
    };

    // Priority 1: color-specific images
    if (activeColor?.images && activeColor.images.length > 0) {
      return activeColor.images.map((img: string, idx: number) => ({
        url: img,
        title: idx === 0 ? `${activeColor.name}` : `${activeColor.name} (Angle ${idx + 1})`,
        badge: idx === 0 ? activeColor.name : `Angle ${idx + 1}`,
        icon: ICON_ORDER[idx % ICON_ORDER.length],
      }));
    }

    // Priority 2: base product images with owner labels
    const baseImages = Array.isArray(product.images) && product.images.length > 0 ? product.images : (product.image ? [product.image] : []);
    if (baseImages.length > 0) {
      return baseImages.map((img: string, idx: number) => {
        const label = labelFor(idx);
        return {
          url: img,
          title: label,
          badge: label,
          icon: ICON_ORDER[idx % ICON_ORDER.length],
        };
      });
    }

    // No images uploaded — return empty (gallery will show placeholder)
    return [];
  }, [product, activeColor]);

  const [activeThumbIndex, setActiveThumbIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const [quantity, setQuantity] = useState(1);

  const [pincode, setPincode] = useState('');
  const [pincodeMsg, setPincodeMsg] = useState<string | null>(null);
  const deliveryMsg = pincodeMsg ?? defaultDeliverySummary;
  const installationDetails = useMemo(() => {
    return getInstallationDetails(product);
  }, [product, activeCar]);

  const enrichedSpecs = useMemo(() => {
    return getEnrichedSpecifications(product);
  }, [product]);

  // A review exactly as the storefront API returns it — written by a verified
  // buyer and published after moderation.
  interface CustomerReview {
    id: string;
    rating: number;
    title: string;
    body: string;
    status?: string;
    verifiedPurchase: boolean;
    isAuthor?: boolean;
    adminReply?: string | null;
    adminRepliedAt?: string | null;
    createdAt: string;
    customerName: string;
  }

  // Verification: has this customer ordered the product (including any sibling colour variant)?
  const hasOrderedThisProduct = useMemo(() => {
    const familyIds = new Set<number>([Number(product.id)]);
    if (Array.isArray(product.colors)) {
      for (const c of product.colors) {
        if (typeof c.variantId === 'number' && Number.isFinite(c.variantId)) {
          familyIds.add(c.variantId);
        }
      }
    }
    return Boolean(
      orders?.some((order) => order.items?.some((item) => familyIds.has(Number(item.productId)))),
    );
  }, [orders, product.id, product.colors]);

  // Review submission & modal state
  const [isWritingReview, setIsWritingReview] = useState(false);
  const [showNotOrderedModal, setShowNotOrderedModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Published reviews loaded from the storefront API.
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);

  // Detect whether current user already submitted a review for this product (authoritative isAuthor flag only)
  const myExistingReview = useMemo(() => {
    return reviews.find((r) => Boolean(r.isAuthor));
  }, [reviews]);

  useEffect(() => {
    let cancelled = false;
    setReviewsLoading(true);

    const loadReviews = async () => {
      try {
        const authHeaders = await getAuthHeaders();
        const headers: Record<string, string> = { ...authHeaders };
        if (user?.id && !headers['x-demo-user-id']) headers['x-demo-user-id'] = user.id;
        if (user?.email && !headers['x-demo-user-email']) headers['x-demo-user-email'] = user.email;

        const response = await fetch(`/api/storefront/reviews?productId=${encodeURIComponent(String(product.id))}`, {
          headers,
          credentials: 'include',
          cache: 'no-store',
        });
        if (!response.ok) return;
        const payload = await response.json();
        if (cancelled || !payload) return;
        if (Array.isArray(payload.reviews)) setReviews(payload.reviews);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setReviewsLoading(false);
      }
    };

    void loadReviews();
    return () => {
      cancelled = true;
    };
  }, [product.id, user?.id, getAuthHeaders]);

  // Review filter pills state (default to 'all' so users see all verified reviews and pagination)
  const [activeReviewFilter, setActiveReviewFilter] = useState<string>('all');

  const custom = isCustomFit(product);
  const discountPercent = product.o
    ? Math.round((1 - product.p / product.o) * 100)
    : 0;

  const categoryLabel = resolveCategoryLabel(product.c, product.categoryLabel);

  // Warranty is only shown when the listing actually records one.
  const warrantyLabel = (Array.isArray(product.sp) ? product.sp : [])
    .find(([label]) => /^warranty$/i.test(String(label).trim()))?.[1];

  // Fitment claims come from the product's own record, never from the garage
  // car alone — a Fortuner cover must not promise a Creta fit.
  const productFitment = readFitment(product);
  const builtFor = productFitment.kind === 'vehicle' ? productFitment.label : null;
  const fitsMyCar = activeCar ? fitsVehicle(product, activeCar) : false;
  const myCarLabel = activeCar ? `${activeCar.b} ${activeCar.m}`.replace(/\s+/g, ' ').trim() : '';
  const [fitState, fitMessage]: ['yes' | 'no' | 'info', string] = !custom
    ? ['info', 'Universal fit for most cars']
    : fitsMyCar && activeCar
      ? ['yes', `Fits your ${activeCar.m}`]
      : builtFor && myCarLabel
        ? ['no', `Made for ${builtFor}, not your ${myCarLabel}`]
        : builtFor
          ? ['info', `Made for ${builtFor}`]
          : ['info', 'Custom fit. Check your car model before ordering.'];

  // Tint the base photo only when the chosen colour has no photos of its own.
  const tintFilter =
    !activeColor?.images?.length && activeColor?.filter && activeColor.filter !== 'none'
      ? activeColor.filter
      : undefined;

  const activeColorVariant = product.colors?.[selectedColorIdx];
  const effectiveVariantId = activeColorVariant?.variantId ?? product.id;
  const effectivePrice =
    typeof activeColorVariant?.price === 'number' && activeColorVariant.price > 0
      ? activeColorVariant.price
      : product.p;
  const effectiveOriginalPrice =
    typeof activeColorVariant?.originalPrice === 'number' && activeColorVariant.originalPrice > 0
      ? activeColorVariant.originalPrice
      : product.o;
  const effectiveDiscountPercent =
    effectiveOriginalPrice && effectiveOriginalPrice > effectivePrice
      ? Math.round((1 - effectivePrice / effectiveOriginalPrice) * 100)
      : 0;
  const totalPrice = effectivePrice * quantity;
  const isOutOfStock =
    activeColorVariant?.inStock !== undefined
      ? !activeColorVariant.inStock
      : product.isCustomProduct === true && product.inStock === false;
  const maxCustomQty =
    activeColorVariant?.stockCount !== undefined
      ? activeColorVariant.stockCount !== null
        ? Math.max(0, activeColorVariant.stockCount)
        : null
      : product.isCustomProduct && typeof product.stockCount === 'number'
        ? Math.max(0, product.stockCount)
        : null;

  // Clamp quantity when switching colour swatches to a lower-stock variant
  useEffect(() => {
    if (maxCustomQty !== null && maxCustomQty > 0 && quantity > maxCustomQty) {
      setQuantity(maxCustomQty);
    }
  }, [maxCustomQty, quantity]);

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(effectiveVariantId, quantity);
    // Let the button confirm first; the cart then slides in as the receipt.
    setJustAdded(true);
    window.setTimeout(openCart, 380);
    window.setTimeout(() => setJustAdded(false), 1500);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) {
      showToast('This colour is currently out of stock.');
      return;
    }
    addToCart(effectiveVariantId, quantity);
    if (!user) {
      showToast('Please sign in to proceed with your order');
      router.push('/login?redirect=/checkout');
      return;
    }
    router.push('/checkout');
  };

  const handleStartReview = () => {
    if (!user) {
      showToast('Please sign in to write a review for your purchases');
      router.push(`/login?redirect=${encodeURIComponent(`${getProductPath(product)}#reviews-section`)}`);
      return;
    }

    if (!hasOrderedThisProduct && !myExistingReview) {
      setShowNotOrderedModal(true);
      return;
    }

    if (myExistingReview) {
      setReviewRating(myExistingReview.rating || 5);
      setReviewTitle(myExistingReview.title || '');
      setReviewComment(myExistingReview.body || '');
    }

    setIsWritingReview(true);
    setTimeout(() => {
      document.getElementById('review-writer-card-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTitle.trim() || !reviewComment.trim()) {
      showToast('Please provide a review headline and details');
      return;
    }

    if (!hasOrderedThisProduct && !myExistingReview) {
      setShowNotOrderedModal(true);
      return;
    }

    setSubmittingReview(true);
    try {
      const authHeaders = await getAuthHeaders();
      const headers: Record<string, string> = {
        ...authHeaders,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      if (user?.id && !headers['x-demo-user-id']) headers['x-demo-user-id'] = user.id;
      if (user?.email && !headers['x-demo-user-email']) headers['x-demo-user-email'] = user.email;

      const response = await fetch('/api/storefront/reviews', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          productId: product.id,
          rating: reviewRating,
          title: reviewTitle.trim(),
          body: reviewComment.trim(),
        }),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        showToast(payload?.error || 'Could not submit your review. Please try again.');
        return;
      }

      setIsWritingReview(false);
      setReviewTitle('');
      setReviewComment('');
      const isUpdate = Boolean(myExistingReview);
      if (payload?.review) {
        setReviews((current) => {
          const filtered = current.filter((r) => r.id !== payload.review.id);
          return [payload.review as CustomerReview, ...filtered];
        });
        showToast(
          payload.status === 'PUBLISHED'
            ? isUpdate ? 'Your review has been updated!' : 'Your review is published. Thank you!'
            : isUpdate ? 'Your updated review was submitted for review.' : 'Your review was submitted and is under moderation.'
        );
      }

      // Re-fetch reviews to stay completely in sync with database
      try {
        const syncRes = await fetch(`/api/storefront/reviews?productId=${encodeURIComponent(String(product.id))}`, {
          headers,
          credentials: 'include',
          cache: 'no-store',
        });
        if (syncRes.ok) {
          const syncData = await syncRes.json();
          if (Array.isArray(syncData.reviews)) setReviews(syncData.reviews);
        }
      } catch {}
    } catch {
      showToast('Could not submit your review. Please try again.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleCheckPincode = () => {
    const cleanPin = pincode.trim();
    if (/^[1-9]\d{5}$/.test(cleanPin)) {
      setPincodeMsg(
        `Deliverable to ${cleanPin} · Standard: ${standardDaysLabel}${expressAirEnabled ? ` · Express: ${expressDaysLabel}` : ''}`
      );
    } else {
      setPincodeMsg('Enter a valid 6-digit Indian postal code');
    }
  };

  // "Frequently bought together" comes only from products configured in VEDA.
  const recommendedProducts = useMemo(() => {
    const configured = Array.isArray(product.comboItems) ? product.comboItems : [];
    return configured
      .map((item) =>
        item?.productId
          ? products.find((p) => p.id !== product.id && String(p.id) === String(item.productId))
          : undefined
      )
      .filter((p): p is Product => Boolean(p))
      .slice(0, 2);
  }, [product, products]);

  // Combined bundle items: current product + VEDA recommendations
  const bundleItems = useMemo(
    () => [product, ...recommendedProducts],
    [product, recommendedProducts]
  );

  // Selected bundle item IDs for interactive customization
  const [selectedBundleIds, setSelectedBundleIds] = useState<number[]>([]);

  // Keep selectedBundleIds synced whenever bundleItems change
  useEffect(() => {
    setSelectedBundleIds(bundleItems.map((item) => item.id));
  }, [bundleItems]);

  const toggleBundleItem = (id: number) => {
    setSelectedBundleIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) {
          showToast('At least one item must remain selected in the bundle');
          return prev;
        }
        return prev.filter((itemId) => itemId !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const selectedBundleItems = useMemo(() => {
    return bundleItems.filter((item) => selectedBundleIds.includes(item.id));
  }, [bundleItems, selectedBundleIds]);

  const bundleTotal = useMemo(() => {
    return selectedBundleItems.reduce((acc, curr) => acc + curr.p, 0);
  }, [selectedBundleItems]);

  const handleAddBundle = () => {
    selectedBundleItems.forEach((item) => addToCart(item.id, 1));
    showToast(
      `Added ${selectedBundleItems.length} ${
        selectedBundleItems.length === 1 ? 'item' : 'items'
      } to your cart!`
    );
    openCart();
  };

  // Similar products (ranked locally — no server call)
  const similarProducts = useMemo(
    () =>
      rankSimilarProducts(product, products, {
        vehicle: activeCar,
        excludeIds: recommendedProducts.map((entry) => entry.id),
        limit: 4,
      }),
    [product, products, activeCar, recommendedProducts]
  );

  // Review statistics and filters, derived from published reviews only.
  const starCounts = useMemo(() => {
    const counts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach((review) => {
      const star = Math.min(5, Math.max(1, Math.round(review.rating))) as 1 | 2 | 3 | 4 | 5;
      counts[star] += 1;
    });
    return counts;
  }, [reviews]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return '0.0';
    const total = reviews.reduce((sum, review) => sum + review.rating, 0);
    return (total / reviews.length).toFixed(1);
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (activeReviewFilter === 'all') return reviews;
    const star = Number(activeReviewFilter.replace('stars', '').replace('star', ''));
    return Number.isFinite(star)
      ? reviews.filter((review) => Math.round(review.rating) === star)
      : reviews;
  }, [activeReviewFilter, reviews]);

  const formatReviewDate = (iso: string) => {
    const date = new Date(iso);
    return Number.isNaN(date.getTime())
      ? ''
      : date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  // Progressive review loading (shows 5 reviews initially, loads 5 more per click)
  const REVIEWS_BATCH_SIZE = 5;
  const [visibleReviewCount, setVisibleReviewCount] = useState(REVIEWS_BATCH_SIZE);

  // Reset to initial batch when filter changes
  React.useEffect(() => {
    setVisibleReviewCount(REVIEWS_BATCH_SIZE);
  }, [activeReviewFilter]);

  const displayedReviews = useMemo(() => {
    return filteredReviews.slice(0, visibleReviewCount);
  }, [filteredReviews, visibleReviewCount]);

  return (
    <>
    <div role="main" className="ps-page-wrapper">
      <div className="ps-inner-wrap">
        <nav className="pdp-crumbs" aria-label="Breadcrumb">
          <Link href="/shop">Shop</Link>
          {product.c && (
            <>
              <ChevronRight size={14} aria-hidden="true" />
              <Link href={`/shop?cat=${encodeURIComponent(product.c)}`}>{categoryLabel}</Link>
            </>
          )}
        </nav>

        <section className="pdp" aria-label={product.n}>
          <div className="pdp-media">
            <ProductGallery
              images={galleryPerspectives}
              name={product.n}
              index={activeThumbIndex}
              onIndexChange={setActiveThumbIndex}
              onZoom={() => setIsLightboxOpen(true)}
              filter={tintFilter}
              fallback={<ProductArt product={product} />}
            >
              <HeartButton
                className="pdp-save"
                on={isFav(product.id)}
                label="Save to wishlist"
                onToggle={() => toggleFav(product.id)}
              />
            </ProductGallery>
          </div>

          <div className="pdp-info">
            <h1 className="pdp-title">{product.n}</h1>

            {reviews.length > 0 && (
              <a href="#reviews-section" className="pdp-rating">
                <Star size={16} aria-hidden="true" />
                <strong>{averageRating}</strong>
                <span>{reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</span>
              </a>
            )}

            <div className="pdp-price">
              <span className="pdp-now">{formatINR(effectivePrice)}</span>
              {effectiveOriginalPrice && effectiveOriginalPrice > effectivePrice && (
                <>
                  <s>{formatINR(effectiveOriginalPrice)}</s>
                  <span className="pdp-off">{effectiveDiscountPercent}% off</span>
                </>
              )}
              <small>Inclusive of all taxes</small>
            </div>

            <p className={`pdp-fit is-${fitState}`}>
              {fitState === 'no' ? <Info size={18} aria-hidden="true" /> : <Car size={18} aria-hidden="true" />}
              <span>{fitMessage}</span>
            </p>

            {product.isCustomProduct && maxCustomQty !== null && (isOutOfStock || maxCustomQty <= 5) && (
              <p className="pdp-stock">
                {isOutOfStock ? 'Out of stock' : `Only ${maxCustomQty} left`}
              </p>
            )}

            {colorOptions.length > 0 && activeColor && (
              <div className="pdp-colours">
                <p>Colour: <strong>{activeColor.name}</strong></p>
                {colorOptions.length > 1 && (
                  <div role="radiogroup" aria-label="Colour">
                    {colorOptions.map((option, idx) => (
                      <button
                        key={idx}
                        type="button"
                        role="radio"
                        aria-checked={selectedColorIdx === idx}
                        aria-label={option.name}
                        title={option.name}
                        onClick={() => setSelectedColorIdx(idx)}
                      >
                        <i style={{ backgroundColor: option.hex }} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="pdp-buy">
              <div className="pdp-qty" role="group" aria-label="Quantity">
                <button
                  type="button"
                  disabled={isOutOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus size={18} aria-hidden="true" />
                </button>
                <span aria-live="polite"><DigitRoll value={quantity} /></span>
                <button
                  type="button"
                  disabled={isOutOfStock || (maxCustomQty !== null && quantity >= maxCustomQty)}
                  onClick={() =>
                    setQuantity((q) => (maxCustomQty !== null && maxCustomQty > 0 ? Math.min(maxCustomQty, q + 1) : q + 1))
                  }
                  aria-label="Increase quantity"
                >
                  <Plus size={18} aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                className="cx-btn cx-btn--primary pdp-add"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
              >
                {isOutOfStock ? 'Out of stock' : <ActionLabel done={justAdded} doneText="Added">Add to cart</ActionLabel>}
              </button>
              {!isOutOfStock && (
                <button type="button" className="cx-btn cx-btn--secondary pdp-now-btn" onClick={handleBuyNow}>
                  Buy now
                </button>
              )}
            </div>

            <div className="pdp-delivery">
              <p>
                <Truck size={18} aria-hidden="true" />
                <span role="status">{deliveryMsg}</span>
              </p>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  handleCheckPincode();
                }}
              >
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={6}
                  placeholder="Your pincode"
                  aria-label="Your pincode"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
                <button type="submit">Check</button>
              </form>
            </div>

            {(warrantyLabel || freeDeliveryThreshold > 0) && (
              <ul className="pdp-assure">
                {warrantyLabel && (
                  <li><ShieldCheck size={18} aria-hidden="true" />{warrantyLabel} warranty</li>
                )}
                {freeDeliveryThreshold > 0 && (
                  <li><Truck size={18} aria-hidden="true" />Free delivery over {formatINR(freeDeliveryThreshold)}</li>
                )}
              </ul>
            )}

            {/* Collapsible rows, not tabs: people scroll past tabs without seeing them. */}
            <div className="pdp-more">
              <details open>
                <summary>Description</summary>
                <div>
                  <ModularDescription blocks={product.descriptionBlocks} fallbackDescription={product.d} />
                </div>
              </details>
              <details>
                <summary>Specifications</summary>
                <dl className="pdp-specs">
                  {enrichedSpecs.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </details>
              {installationDetails.steps.length > 0 && (
                <details>
                  <summary>How to install</summary>
                  <div>
                    {(installationDetails.difficulty || installationDetails.time) && (
                      <p className="pdp-install-meta">
                        {[installationDetails.difficulty, installationDetails.time].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    <ol className="pdp-steps">
                      {installationDetails.steps.map((step, idx) => (
                        <li key={idx}>{step.replace(/^Step\s*\d+:\s*/i, '')}</li>
                      ))}
                    </ol>
                    {installationDetails.videoUrl && (
                      <InstallationVideoEmbed url={installationDetails.videoUrl} buttonLabel="Watch the video" />
                    )}
                  </div>
                </details>
              )}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------------
            FREQUENTLY BOUGHT TOGETHER (configured from CarXen product options)
            Shown ONLY when 1 or 2 products were selected in CarXen
            ------------------------------------------------------------------ */}
        {recommendedProducts.length > 0 && (
          <section className="ps-bundle-section">
            <div className="ps-bundle-header">
              <div>
                <div className="ps-bundle-tag">
                  <Zap size={13} style={{ fill: 'currentColor' }} />
                  <span>PERFECT CABIN PAIRING</span>
                </div>
                <h3 className="ps-bundle-title">Frequently bought together</h3>
                <p className="ps-bundle-subtitle">
                  Upgrade your cabin with accessories that pair well with this {categoryLabel.toLowerCase()}.
                </p>
              </div>
            </div>

            <div className="ps-bundle-main-layout">
              {/* Current product + configured recommendations */}
              <div className="ps-bundle-products-wrap">
                {bundleItems.map((bItem, i) => {
                  const isSelected = selectedBundleIds.includes(bItem.id);
                  const isCurrent = bItem.id === product.id;

                  return (
                    <React.Fragment key={bItem.id}>
                      {i > 0 && (
                        <div className="ps-bundle-connector" aria-hidden="true">
                          <Plus size={14} />
                        </div>
                      )}
                      <div
                        className={`ps-bundle-card ${isSelected ? 'selected' : 'unselected'}`}
                        onClick={() => toggleBundleItem(bItem.id)}
                        role="checkbox"
                        aria-checked={isSelected}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === ' ' || e.key === 'Enter') {
                            e.preventDefault();
                            toggleBundleItem(bItem.id);
                          }
                        }}
                      >
                        {/* Checkbox & Badge */}
                        <div className="ps-bundle-card-top">
                          <label className="ps-bundle-checkbox-label" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleBundleItem(bItem.id)}
                              className="ps-bundle-checkbox"
                              aria-label={`Select ${bItem.n}`}
                            />
                            <span className="ps-bundle-custom-check">
                              {isSelected && <Check size={12} strokeWidth={3.5} />}
                            </span>
                          </label>
                          {isCurrent ? (
                            <span className="ps-bundle-badge-current">This item</span>
                          ) : (
                            <span className="ps-bundle-badge-category">{bItem.categoryLabel || bItem.c}</span>
                          )}
                        </div>

                        {/* Thumbnail */}
                        <div className="ps-bundle-thumb-wrap">
                          {bItem.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={bItem.image} alt={bItem.n} />
                          ) : (
                            <div style={{ width: '85%', height: '85%' }}>
                              <ProductArt product={bItem} />
                            </div>
                          )}
                        </div>

                        {/* Title & Price */}
                        <div className="ps-bundle-card-body">
                          <Link
                            href={getProductPath(bItem)}
                            className="ps-bundle-item-link"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {bItem.n}
                          </Link>
                          <div className="ps-bundle-price-row">
                            <span className="ps-bundle-price">{formatINR(bItem.p)}</span>
                            {bItem.o && bItem.o > bItem.p && (
                              <span className="ps-bundle-orig-price">{formatINR(bItem.o)}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Equals connector for desktop */}
              <div className="ps-bundle-equals-connector" aria-hidden="true">
                <span>=</span>
              </div>

              {/* Bundle Action & Pricing Summary Panel */}
              <div className="ps-bundle-summary-panel">
                <div className="ps-bundle-summary-header">
                  <span className="ps-bundle-summary-label">Bundle Total</span>
                  <span className="ps-bundle-summary-count">
                    ({selectedBundleItems.length} {selectedBundleItems.length === 1 ? 'item' : 'items'})
                  </span>
                </div>

                <div className="ps-bundle-summary-pricing">
                  <div className="ps-bundle-final-price">{formatINR(bundleTotal)}</div>
                  <div style={{ fontSize: '12px', color: 'var(--cx-text-2)', marginTop: '4px' }}>
                    Sum of the selected item prices.
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddBundle}
                  className="ps-bundle-action-btn"
                  disabled={selectedBundleItems.length === 0}
                >
                  <Plus size={16} />
                  <span>
                    Add {selectedBundleItems.length} {selectedBundleItems.length === 1 ? 'item' : 'items'} to cart
                  </span>
                </button>

                <div className="ps-bundle-summary-perks">
                  <div className="ps-bundle-perk-item">
                    <CheckCircle2 size={13} style={{ color: 'var(--cx-text-success)' }} />
                    <span>Free express delivery across India</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ------------------------------------------------------------------
            REVIEWS SECTION
            ------------------------------------------------------------------ */}
        <section className="ps-reviews-section" id="reviews-section">
          {/* Header Bar: Left Title/Dynamic Score + Right Prominent "Write a Review" Button */}
          <div className="ps-reviews-header-bar">
            <div className="ps-reviews-top">
              <h2 className="ps-reviews-title">Customer Reviews</h2>
              <div className="ps-reviews-score-cluster">
                {reviews.length > 0 ? (
                  <>
                    <span className="ps-overall-stars">
                      {'★'.repeat(Math.round(Number(averageRating))) + '☆'.repeat(5 - Math.round(Number(averageRating)))}
                    </span>
                    <span className="ps-overall-score">{averageRating}</span>
                    <span className="ps-overall-count">
                      ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
                    </span>
                  </>
                ) : null}
              </div>
            </div>

            <div className="ps-reviews-action-box">
              <button
                type="button"
                className={`ps-write-review-btn ${hasOrderedThisProduct || myExistingReview ? 'verified-buyer' : ''}`}
                onClick={handleStartReview}
                aria-label={myExistingReview ? 'Edit Your Review' : 'Write a Review'}
              >
                <Pencil style={{ width: '15px', height: '15px' }} />
                <span>{myExistingReview ? 'Edit Your Review' : 'Write a Review'}</span>
                {myExistingReview ? (
                  <span className="ps-verified-pill-tag" style={{ background: 'var(--cx-blue-100)', color: 'var(--cx-text-info)' }}>
                    ★ {myExistingReview.rating}/5 Rated
                  </span>
                ) : hasOrderedThisProduct ? (
                  <span className="ps-verified-pill-tag">✓ Verified Buyer</span>
                ) : (
                  <span className="ps-lock-pill-tag">Verified Only</span>
                )}
              </button>
            </div>
          </div>

          {/* Filter Pills Row (counts from published reviews only) */}
          {reviews.length > 0 && (
          <div className="ps-filter-pills-row" role="group" aria-label="Review filters">
            <button
              type="button"
              className={`ps-filter-chip ${activeReviewFilter === 'all' ? 'ps-chip-active-dark' : ''}`}
              onClick={() => setActiveReviewFilter('all')}
            >
              All ({reviews.length})
            </button>

            <button
              type="button"
              className={`ps-filter-chip ${activeReviewFilter === '5stars' ? 'ps-chip-active-dark' : ''}`}
              onClick={() => setActiveReviewFilter('5stars')}
            >
              ★★★★★ ({starCounts[5]})
            </button>

            <button
              type="button"
              className={`ps-filter-chip ${activeReviewFilter === '4stars' ? 'ps-chip-active-dark' : ''}`}
              onClick={() => setActiveReviewFilter('4stars')}
            >
              ★★★★ ({starCounts[4]})
            </button>

            <button
              type="button"
              className={`ps-filter-chip ${activeReviewFilter === '3stars' ? 'ps-chip-active-dark' : ''}`}
              onClick={() => setActiveReviewFilter('3stars')}
            >
              ★★★ ({starCounts[3]})
            </button>

            <button
              type="button"
              className={`ps-filter-chip ${activeReviewFilter === '2stars' ? 'ps-chip-active-dark' : ''}`}
              onClick={() => setActiveReviewFilter('2stars')}
            >
              ★★ ({starCounts[2]})
            </button>

            <button
              type="button"
              className={`ps-filter-chip ${activeReviewFilter === '1star' ? 'ps-chip-active-dark' : ''}`}
              onClick={() => setActiveReviewFilter('1star')}
            >
              ★ ({starCounts[1]})
            </button>
          </div>
          )}

          {/* Review Writer Card Form (only appears when triggered via the top button) */}
          {isWritingReview && (
            <div id="review-writer-card-anchor" className="ps-review-writer-card" style={{ marginBottom: '24px' }}>
              <form onSubmit={handleSubmitReview}>
                <div className="ps-review-writer-header">
                  <div>
                    <h4 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--ink)' }}>
                      {myExistingReview ? 'Edit Your Review' : 'Write a Verified Review'}
                    </h4>
                    <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--cx-text-2)', display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                      Sharing review as <b style={{ color: 'var(--ink)' }}>{user?.name || 'Verified Driver'}</b>
                      <span style={{ color: 'var(--cx-text-success)', fontWeight: 600, marginLeft: '4px' }}>
                        ✓ Verified Owner of {product.n}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsWritingReview(false)}
                    style={{ color: 'var(--cx-text-muted)', cursor: 'pointer', padding: '6px' }}
                    aria-label="Close form"
                  >
                    <X style={{ width: '18px', height: '18px' }} />
                  </button>
                </div>

                <div className="ps-star-picker-row">
                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink)', marginRight: '6px' }}>
                    Overall Rating:
                  </span>
                  {[1, 2, 3, 4, 5].map((s) => {
                    const isHighlighted = (hoverRating || reviewRating) >= s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onMouseEnter={() => setHoverRating(s)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setReviewRating(s)}
                        className="ps-star-picker-btn"
                        style={{
                          color: isHighlighted ? 'var(--cx-amber-400)' : 'var(--cx-ink-200)',
                        }}
                      >
                        ★
                      </button>
                    );
                  })}
                  <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--cx-amber-400)', marginLeft: '6px' }}>
                    {reviewRating} of 5 Stars
                  </span>
                </div>

                <input
                  type="text"
                  className="ps-review-input-field"
                  placeholder="Review headline (e.g., Flawless fitment and luxurious feel)"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  required
                />

                <textarea
                  className="ps-review-textarea-field"
                  placeholder="Share specific details about the quality, installation ease, and fitment on your car..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={4}
                  required
                />

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <button
                    type="submit"
                    className="ps-btn-buy-now"
                    disabled={submittingReview}
                    style={{ height: '42px', padding: '0 24px', fontSize: '13px', opacity: submittingReview ? 0.7 : 1 }}
                  >
                    {submittingReview ? 'Saving…' : myExistingReview ? 'Update Review' : 'Submit Review'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsWritingReview(false)}
                    className="ps-btn-add-cart"
                    style={{ height: '42px', padding: '0 18px', fontSize: '13px', borderColor: 'var(--line)', color: 'var(--ink)' }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Review Cards List — published reviews only */}
          {filteredReviews.length === 0 ? (
            <div className="ps-reviews-empty">
              {reviews.length === 0 ? (
                <p style={{ margin: 0, fontSize: '14px', fontWeight: 600 }}>
                  {reviewsLoading
                    ? 'Loading reviews…'
                    : 'No reviews yet. Bought this? Be the first to share how it fits.'}
                </p>
              ) : (
                <>
                  <p style={{ margin: '0 0 12px', fontSize: '14px', fontWeight: 600 }}>
                    No reviews found for this rating filter.
                  </p>
                  <button
                    type="button"
                    className="ps-reviews-page-btn"
                    onClick={() => setActiveReviewFilter('all')}
                  >
                    Show All Reviews
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="ps-review-cards-list">
              {displayedReviews.map((rev) => (
                <div key={rev.id} className="ps-review-item-card">
                  <div className="ps-review-item-top">
                    <div className="ps-review-author-wrap">
                      <Avatar
                        fallback={rev.customerName.slice(0, 2).toUpperCase()}
                        style={{ width: '36px', height: '36px', fontSize: '12px' }}
                      />
                      <div className="ps-review-stars-user">
                        <span className="ps-review-item-stars">
                          {'★'.repeat(rev.rating) + '☆'.repeat(5 - rev.rating)}
                        </span>
                        <span className="ps-review-user-name" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          {rev.customerName}
                          {rev.verifiedPurchase && (
                            <VerifiedBadge size={15} tooltipText="Verified purchase" />
                          )}
                          {rev.status === 'PENDING' && (
                            <span style={{ fontSize: '12px', background: 'var(--cx-amber-100)', color: 'var(--cx-text-warning)', padding: '1px 6px', borderRadius: 'var(--cx-radius-sm)', fontWeight: 600 }}>
                              Pending Moderation
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      {(rev.isAuthor || (myExistingReview && rev.id === myExistingReview.id)) && (
                        <button
                          type="button"
                          onClick={handleStartReview}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: 'var(--cx-ink-50)',
                            color: 'var(--cx-text)',
                            border: '1px solid var(--cx-border-strong)',
                            borderRadius: 'var(--cx-radius-sm)',
                            padding: '3px 8px',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                          aria-label="Edit this review"
                        >
                          <Pencil style={{ width: '11px', height: '11px' }} />
                          Edit
                        </button>
                      )}
                      <span className="ps-review-date">{formatReviewDate(rev.createdAt)}</span>
                    </div>
                  </div>

                  {rev.title && <div className="ps-review-item-title">{rev.title}</div>}
                  <p className="ps-review-body-text">{rev.body}</p>

                  {rev.adminReply && (
                    <div style={{ marginTop: '10px', padding: '10px 12px', background: 'var(--cx-ink-50)', borderLeft: '3px solid var(--cx-blue-600)', borderRadius: 'var(--cx-radius-sm)', fontSize: '12px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--cx-text)', marginBottom: '2px' }}>CarXen Official Response</div>
                      <div style={{ color: 'var(--cx-text-2)' }}>{rev.adminReply}</div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Progressive Load More Controls */}
          {filteredReviews.length > 0 && (
            <div className="ps-reviews-pagination-wrap" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', marginTop: '24px' }}>
              <div className="ps-reviews-pagination-info" style={{ color: 'var(--cx-text-2)', fontSize: '13px' }}>
                Showing {displayedReviews.length} of {filteredReviews.length} reviews
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
                {filteredReviews.length > displayedReviews.length && (
                  <button
                    type="button"
                    className="ps-reviews-page-btn"
                    onClick={() => setVisibleReviewCount((prev) => prev + REVIEWS_BATCH_SIZE)}
                    style={{
                      height: '40px',
                      padding: '0 22px',
                      fontSize: '13px',
                      fontWeight: 700,
                      background: 'var(--ink)',
                      color: 'var(--cx-on-dark)',
                      borderColor: 'var(--ink)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span>Show more reviews</span>
                    <span style={{ opacity: 0.75, fontSize: '12px', fontWeight: 500 }}>
                      ({filteredReviews.length - displayedReviews.length} remaining)
                    </span>
                    <span>↓</span>
                  </button>
                )}

                {visibleReviewCount > REVIEWS_BATCH_SIZE && (
                  <button
                    type="button"
                    className="ps-reviews-page-btn"
                    onClick={() => {
                      setVisibleReviewCount(REVIEWS_BATCH_SIZE);
                      document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    style={{
                      height: '40px',
                      padding: '0 18px',
                      fontSize: '12.5px',
                    }}
                  >
                    Show less ↑
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Verified Purchase Requirement Modal */}
        {showNotOrderedModal && (
          <DialogOverlay
            className="ps-modal-overlay"
            label="Verified purchase required"
            onClose={() => setShowNotOrderedModal(false)}
            closeOnBackdrop
          >
            <div className="ps-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="ps-modal-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div className="ps-modal-shield-icon">
                    <Lock style={{ width: '16px', height: '16px', color: 'var(--cx-text-warning)' }} />
                  </div>
                  <h3 className="ps-modal-title">Verified Purchase Required</h3>
                </div>
                <button
                  type="button"
                  className="ps-modal-close"
                  onClick={() => setShowNotOrderedModal(false)}
                  aria-label="Close"
                >
                  <X style={{ width: '16px', height: '16px' }} />
                </button>
              </div>

              <div className="ps-modal-body">
                <p className="ps-modal-text">
                  Reviews on CARXEN come only from customers who have ordered the item, so every review is tied to a real purchase.
                </p>

                <div className="ps-modal-product-preview">
                  <div className="ps-modal-thumb">
                    {product.image ? (
                      <img src={product.image} alt={product.n} />
                    ) : (
                      <ProductArt product={product} />
                    )}
                  </div>
                  <div className="ps-modal-info">
                    <span className="ps-modal-item-name">{product.n}</span>
                    <span className="ps-modal-status-chip">No order for this item found</span>
                  </div>
                </div>
              </div>

              <div className="ps-modal-actions">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowNotOrderedModal(false);
                    router.push('/account');
                  }}
                  className="rounded-full"
                >
                  View My Orders
                </Button>
                <Button
                  disabled={isOutOfStock}
                  onClick={() => {
                    if (isOutOfStock) return;
                    setShowNotOrderedModal(false);
                    addToCart(effectiveVariantId, 1);
                    openCart();
                  }}
                  className="bg-[#e2231a] hover:bg-[#b91a12] text-white rounded-full"
                >
                  {isOutOfStock ? 'Out of Stock' : 'Order This Product'}
                </Button>
              </div>
            </div>
          </DialogOverlay>
        )}



        {/* ------------------------------------------------------------------
            SIMILAR PRODUCTS: FULL PRODUCT CARDS
            ------------------------------------------------------------------ */}
        <section className="ps-similar-section">
          <div className="cx-row-head">
            <h2>You may also like</h2>
            <Link href="/shop">See all <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div className="ps-similar-grid">
            {similarProducts.map((p) => {
              const isCustom = isCustomFit(p);
              return (
                <ProductCard
                  key={p.id}
                  product={p}
                  isFav={isFav(p.id)}
                  onToggleFav={toggleFav}
                  onAddToCart={addToCart}
                  onOpenCart={openCart}
                  fitText={fitBadgeText(p, activeCar)}
                  isCustomFitBadge={isCustom}
                />
              );
            })}
          </div>
        </section>
      </div>

      {/* Phones: the one buying action, always in the same place. */}
      <div className="pdp-bar">
        <p>
          <strong><DigitRoll value={formatINR(totalPrice)} /></strong>
          <span>{quantity > 1 ? `${quantity} items` : activeColor?.name || 'Incl. taxes'}</span>
        </p>
        <button
          type="button"
          className="cx-btn cx-btn--primary"
          disabled={isOutOfStock}
          onClick={handleAddToCart}
        >
          {isOutOfStock ? 'Out of stock' : <ActionLabel done={justAdded} doneText="Added">Add to cart</ActionLabel>}
        </button>
      </div>

      {/* Fullscreen & Interactive Zoom Lightbox Modal */}
      <ProductImageLightbox
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        images={galleryPerspectives}
        activeIndex={activeThumbIndex}
        onIndexChange={setActiveThumbIndex}
        productName={product.n}
        categoryLabel={product.c ? `${product.c.toUpperCase()} COLLECTION` : 'CARXEN SIGNATURE'}
        colorName={activeColor?.name}
        colorFilter={tintFilter}
      />

    </div>
    <Footer />
    </>
  );
}
