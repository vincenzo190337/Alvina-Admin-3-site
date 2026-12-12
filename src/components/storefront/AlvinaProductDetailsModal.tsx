import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Bell,
  Check,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  ThumbsUp,
  Truck,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { useAlvinaWebsite } from './AlvinaWebsiteContext';
import { VirtualTryOnModal } from './VirtualTryOnModal';
import {
  AlvinaProduct,
  formatDate,
  formatTaka,
  getLocalizedProduct,
  resolveProductDiscount,
} from './alvinaWebsiteData';

interface AlvinaProductDetailsModalProps {
  product: AlvinaProduct | null;
  onClose: () => void;
  onSelectProduct: (product: AlvinaProduct) => void;
  onBuyNow: (product: AlvinaProduct, size: string, qty?: number) => void;
}

export const AlvinaProductDetailsModal: React.FC<AlvinaProductDetailsModalProps> = ({
  product,
  onClose,
  onSelectProduct,
  onBuyNow,
}) => {
  const {
    language,
    catalog,
    addToCart,
    addMultipleToCart,
    triggerFlyToCart,
    wishlist,
    toggleWishlist,
    markProductViewed,
    recentlyViewed,
    reviewsByProduct,
    loadProductReviews,
    submitProductReview,
    helpfulReviewIds,
    toggleReviewHelpful,
    subscribeStockAlert,
    subscribedStockAlerts,
    userProfile,
    getEffectiveStock,
    generateAffiliateLink,
    deliverySettings,
    showToast,
  } = useAlvinaWebsite();

  const isBn = language === 'bn';
  const [imgIdx, setImgIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'care' | 'delivery'>('description');
  const [reviewSort, setReviewSort] = useState<'newest' | 'highest'>('newest');
  const [revRating, setRevRating] = useState(5);
  const [revName, setRevName] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revImages, setRevImages] = useState<string[]>([]);
  const [revPhotoConsent, setRevPhotoConsent] = useState(false);
  const [revError, setRevError] = useState<string | null>(null);
  const [revLoading, setRevLoading] = useState(false);
  const [tryOnOpen, setTryOnOpen] = useState(false);
  const mainImgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!product) return;
    setImgIdx(0);
    setLightboxOpen(false);
    setTryOnOpen(false);
    setRevImages([]);
    setRevPhotoConsent(false);
    const availableSize =
      product.sizes.find((s) => !(product.outOfStockSizes || []).includes(s)) || product.sizes[0] || 'Free Size';
    setSelectedSize(availableSize);
    setSelectedColor(product.colorVariants?.[0]?.name || product.colors?.[0] || '');
    setQuantity(1);
    setActiveTab('description');
    markProductViewed(product.id);
    loadProductReviews(product.id);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [product, markProductViewed, loadProductReviews]);

  useEffect(() => {
    if (!product || !lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, lightboxOpen]);

  const loc = useMemo(() => (product ? getLocalizedProduct(product, language) : null), [product, language]);

  const reviews = useMemo(() => {
    if (!product) return [];
    const list = reviewsByProduct[product.id] || [];
    return [...list].sort((a, b) =>
      reviewSort === 'highest'
        ? b.rating - a.rating
        : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [product, reviewsByProduct, reviewSort]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const ids = product.relatedIds || [];
    const mapped = ids
      .map((id) => catalog.find((c) => c.id === id))
      .filter((c): c is AlvinaProduct => Boolean(c));
    if (mapped.length > 0) return mapped;
    return catalog.filter((c) => c.id !== product.id && c.department === product.department).slice(0, 3);
  }, [product, catalog]);

  if (!product || !loc) return null;

  const isWishlist = wishlist.includes(product.id);
  const isSizeOut = (product.outOfStockSizes || []).includes(selectedSize);
  const alertKey = `${product.id}_${selectedSize}`;
  const isAlertSubscribed = subscribedStockAlerts.includes(alertKey);
  const effectiveStock = getEffectiveStock(product);
  const discount = resolveProductDiscount(product);
  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  const fbtItems = relatedProducts.slice(0, 2);
  const fbtTotal =
    discount.finalPrice + fbtItems.reduce((sum, r) => sum + resolveProductDiscount(r).finalPrice, 0);
  const fbtBundlePrice = Math.round(fbtTotal * 0.9);

  const handleReviewPhotosUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, Math.max(0, 3 - revImages.length));
    e.target.value = '';
    if (files.length === 0) return;
    files.forEach((file) => {
      if (!file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) {
        setRevError(isBn ? '২ MB-এর কম সাইজের ছবি আপলোড করুন।' : 'Each review photo must be under 2 MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        if (res.startsWith('data:image/')) {
          setRevImages((prev) => (prev.length < 3 ? [...prev, res] : prev));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevError(null);
    if (revImages.length > 0 && !revPhotoConsent) {
      setRevError(
        isBn
          ? 'ছবি যুক্ত করতে অনুগ্রহ করে ছবি প্রকাশের সম্মতি চেকবক্সে টিক দিন।'
          : 'Please confirm consent before publishing your uploaded review photo(s).'
      );
      return;
    }
    setRevLoading(true);
    const res = await submitProductReview(
      product.id,
      revRating,
      revComment,
      revName || userProfile?.displayName,
      revImages.length > 0 ? revImages : undefined,
      revImages.length > 0 ? revPhotoConsent : undefined
    );
    setRevLoading(false);
    if (res.ok) {
      setRevComment('');
      setRevRating(5);
      setRevImages([]);
      setRevPhotoConsent(false);
    } else {
      setRevError(res.error || (isBn ? 'রিভিউ জমা দেওয়া যায়নি।' : 'Failed to submit review.'));
    }
  };

  const handleShareAffiliate = async () => {
    const link = await generateAffiliateLink(product.id);
    try {
      await navigator.clipboard?.writeText(link);
    } catch {}
    showToast(isBn ? 'শেয়ার লিংক কপি হয়েছে!' : 'Product referral link copied!');
  };

  return (
    <article className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-8">
      {/* Top Breadcrumb & Back to Store Bar */}
      <div className="pb-4 border-b border-[#E6E1D8] dark:border-[#2C2926] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#E6E1D8] dark:border-[#2C2926] bg-white dark:bg-[#1A1918] text-xs font-semibold hover:border-[#C86D7E] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isBn ? 'শপে ফিরুন' : 'Back to Shop'}</span>
          </button>
          <ChevronRight className="w-3.5 h-3.5 opacity-40 shrink-0 hidden sm:block" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#C86D7E] hidden sm:inline">
            {product.department === 'skincare' ? (isBn ? 'স্কিনকেয়ার' : 'Skincare') : isBn ? 'ড্রেস' : 'Dress'}
          </span>
          <span className="text-xs opacity-40 hidden sm:inline">·</span>
          <span className="text-xs opacity-65 truncate hidden sm:inline">{product.sku}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleShareAffiliate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E6E1D8] dark:border-[#2C2926] text-xs font-medium hover:bg-[#F5F2EA] dark:hover:bg-[#262421] cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isBn ? 'শেয়ার' : 'Share'}</span>
          </button>
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label="Toggle wishlist"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E6E1D8] dark:border-[#2C2926] text-xs font-medium hover:bg-[#F5F2EA] dark:hover:bg-[#262421] cursor-pointer"
          >
            <Heart className={`w-3.5 h-3.5 ${isWishlist ? 'fill-[#F43F70] text-[#F43F70]' : ''}`} />
            <span className="hidden sm:inline">{isBn ? 'উইশলিস্ট' : 'Wishlist'}</span>
          </button>
        </div>
      </div>

      {/* Main Product Content */}
      <div className="space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
            {/* Gallery */}
            <div className="md:col-span-6 space-y-3">
              <div
                ref={mainImgRef}
                onClick={() => setLightboxOpen(true)}
                className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#F5F2EA] dark:bg-[#22201E] cursor-zoom-in group"
              >
                <img
                  src={product.images[imgIdx] || product.images[0]}
                  alt={loc.name}
                  className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
                {discount.hasDiscount && discount.badgeText && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#C86D7E] text-white text-xs font-bold tracking-wide shadow-sm tabular-nums">
                    {discount.badgeText}
                  </span>
                )}
                <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-[11px] flex items-center gap-1">
                  <ZoomIn className="w-3.5 h-3.5" />
                  {isBn ? 'জুম' : 'Zoom'}
                </span>
              </div>

              {product.images.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {product.images.map((src, i) => (
                    <button
                      key={`${src}-${i}`}
                      type="button"
                      onClick={() => setImgIdx(i)}
                      className={`w-16 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                        imgIdx === i ? 'border-[#F43F70]' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={src} alt="" className="w-full h-full object-cover object-top" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Controls */}
            <div className="md:col-span-6 space-y-4">
              <div>
                <p className="text-xs opacity-65">{loc.categoryLabel}</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-0.5 leading-snug">{loc.name}</h2>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                  {avgRating && (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {avgRating} ({reviews.length} {isBn ? 'রিভিউ' : 'reviews'})
                    </span>
                  )}
                  <span
                    className={`font-semibold ${
                      effectiveStock > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
                    }`}
                  >
                    {effectiveStock > 0
                      ? isBn
                        ? `স্টকে আছে (${effectiveStock}টি)`
                        : `In Stock (${effectiveStock} available)`
                      : isBn
                      ? 'স্টক শেষ'
                      : 'Out of Stock'}
                  </span>
                </div>
              </div>

              {/* Price */}
              <div className="flex flex-wrap items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-bold text-[#F43F70]">{formatTaka(discount.finalPrice, language)}</span>
                {discount.hasDiscount && (
                  <>
                    <span className="text-sm line-through opacity-50">{formatTaka(discount.regularPrice, language)}</span>
                    {discount.badgeText && (
                      <span className="px-2 py-0.5 rounded bg-[#C86D7E]/15 text-[#C86D7E] text-xs font-bold">
                        {discount.badgeText}
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Color Swatches */}
              {product.colorVariants && product.colorVariants.length > 0 && (
                <div>
                  <p className="text-xs font-semibold mb-2">
                    {isBn ? 'রঙ:' : 'Shade / Color:'} <span className="font-normal opacity-80">{selectedColor}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.colorVariants.map((cv) => (
                      <button
                        key={cv.name}
                        type="button"
                        onClick={() => {
                          setSelectedColor(cv.name);
                          if (typeof cv.imageIndex === 'number' && product.images[cv.imageIndex]) {
                            setImgIdx(cv.imageIndex);
                          }
                        }}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium ${
                          selectedColor === cv.name
                            ? 'border-[#F43F70] bg-[#F43F70]/10'
                            : 'border-[#E8E6E3] dark:border-[#2E2C29]'
                        }`}
                      >
                        <span
                          style={{ backgroundColor: cv.hex }}
                          className="w-3.5 h-3.5 rounded-full border border-black/15"
                        />
                        {cv.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size Selector */}
              <div>
                <p className="text-xs font-semibold mb-2">
                  {product.department === 'skincare' ? (isBn ? 'প্যাক সাইজ:' : 'Volume / Size:') : isBn ? 'সাইজ:' : 'Size:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((sz) => {
                    const sizeQty = product.sizeStock?.[sz];
                    const out = (product.outOfStockSizes || []).includes(sz) || sizeQty === 0;
                    const active = selectedSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                          active
                            ? 'bg-[#171717] text-white dark:bg-[#F5F2EA] dark:text-[#171717] border-[#171717]'
                            : out
                            ? 'border-dashed border-[#E8E6E3] dark:border-[#2E2C29] opacity-55'
                            : 'border-[#E8E6E3] dark:border-[#2E2C29] hover:border-[#B8A99A]'
                        }`}
                      >
                        {sz}
                        {typeof sizeQty === 'number' && !out ? ` (${sizeQty})` : ''}
                        {out ? (isBn ? ' (স্টক নেই)' : ' (Out)') : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              {isSizeOut ? (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2 text-xs">
                  <p className="font-semibold text-amber-700 dark:text-amber-300">
                    {isBn
                      ? `সাইজ "${selectedSize}" বর্তমানে স্টকে নেই।`
                      : `Size "${selectedSize}" is currently out of stock.`}
                  </p>
                  <button
                    type="button"
                    disabled={isAlertSubscribed}
                    onClick={() => subscribeStockAlert(product.id, selectedSize)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#171717] text-white font-semibold disabled:opacity-60"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    {isAlertSubscribed
                      ? isBn
                        ? 'নোটিফাই রিকোয়েস্ট গৃহীত'
                        : 'Restock Alert Subscribed'
                      : isBn
                      ? 'স্টক এলে আমাকে জানান'
                      : 'Notify Me When Available'}
                  </button>
                </div>
              ) : (
                <>
                  {/* Quantity & CTAs */}
                  <div className="flex items-center gap-3 pt-1">
                    <div className="inline-flex items-center border border-[#E8E6E3] dark:border-[#2E2C29] rounded-xl">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="p-2.5 hover:bg-[#F5F2EA] dark:hover:bg-[#262421] rounded-l-xl"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-4 text-sm font-bold tabular-nums">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                        aria-label="Increase quantity"
                        className="p-2.5 hover:bg-[#F5F2EA] dark:hover:bg-[#262421] rounded-r-xl"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        const activeImg = product.images[imgIdx] || product.images[0];
                        triggerFlyToCart(activeImg, mainImgRef.current || e.currentTarget);
                        addToCart({
                          productId: product.id,
                          erpProductId: product.erpId,
                          sku: product.sku,
                          name: loc.name,
                          brand: loc.brand,
                          department: product.department,
                          image: activeImg,
                          price: discount.finalPrice,
                          originalPrice: discount.hasDiscount ? discount.regularPrice : undefined,
                          size: selectedSize,
                          color: selectedColor,
                          quantity,
                        });
                      }}
                      className="flex-1 py-3 px-4 rounded-xl border border-[#171717] dark:border-[#F5F2EA] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-black hover:text-white transition-colors"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      {isBn ? 'ব্যাগে যোগ করুন' : 'Add to Bag'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onBuyNow(
                        {
                          ...loc,
                          price: discount.finalPrice,
                          originalPrice: discount.hasDiscount ? discount.regularPrice : undefined,
                        },
                        selectedSize,
                        quantity
                      );
                    }}
                    className="w-full py-3 rounded-xl bg-[#F43F70] hover:bg-[#d92657] text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer"
                  >
                    {isBn ? 'এখনই কিনুন — দ্রুত চেকআউট' : 'Buy Now — Instant Checkout'}
                  </button>
                </>
              )}

              {/* Virtual Try-On: Dress ONLY (never Skincare or Beauty) */}
              {product.department === 'dress' && (
                <button
                  type="button"
                  onClick={() => setTryOnOpen(true)}
                  className="w-full py-2.5 px-4 rounded-xl border border-[#C86D7E] bg-[#C86D7E]/8 hover:bg-[#C86D7E]/15 text-[#8E3548] dark:text-[#F0B4C0] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#C86D7E]" />
                  <span>
                    {isBn ? 'ভার্চুয়াল ট্রাই-অন: আপনার ছবিতে দেখুন' : 'Virtual Try-On: See on Your Photo'}
                  </span>
                </button>
              )}

              {/* Trust Strip */}
              <div className="grid grid-cols-3 gap-2 pt-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-[#F5F2EA] dark:bg-[#1E1D1B] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#F43F70] shrink-0" />
                  <span>{isBn ? '১০০% অথেনটিক' : '100% Authentic'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F5F2EA] dark:bg-[#1E1D1B] flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#F43F70] shrink-0" />
                  <span>{isBn ? 'দ্রুত ডেলিভারি' : 'Fast Delivery'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F5F2EA] dark:bg-[#1E1D1B] flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4 text-[#F43F70] shrink-0" />
                  <span>{isBn ? '৭ দিনে এক্সচেঞ্জ' : '7-Day Exchange'}</span>
                </div>
              </div>

              {/* Detail Tabs */}
              <div className="pt-2 border-t border-[#E8E6E3] dark:border-[#2E2C29]">
                <div className="flex gap-2 mb-3">
                  {(
                    [
                      { id: 'description', label: isBn ? 'বিবরণ ও বৈশিষ্ট্য' : 'Description' },
                      {
                        id: 'care',
                        label:
                          product.department === 'skincare'
                            ? isBn
                              ? 'উপাদান ও ব্যবহার'
                              : 'Ingredients & Use'
                            : isBn
                            ? 'কাপড় ও যত্ন'
                            : 'Fabric & Care',
                      },
                      { id: 'delivery', label: isBn ? 'ডেলিভারি' : 'Delivery' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        activeTab === t.id
                          ? 'bg-[#171717] text-white dark:bg-[#F5F2EA] dark:text-[#171717]'
                          : 'bg-[#F5F2EA] dark:bg-[#22201E]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {activeTab === 'description' && (
                  <div className="space-y-2.5 text-xs leading-relaxed opacity-85">
                    <p>{loc.description}</p>
                    {loc.specifications && loc.specifications.length > 0 && (
                      <div className="divide-y divide-[#E8E6E3] dark:divide-[#2E2C29] border border-[#E8E6E3] dark:border-[#2E2C29] rounded-xl overflow-hidden">
                        {loc.specifications.map((s) => (
                          <div key={s.label} className="flex justify-between px-3 py-2 bg-[#F5F2EA]/40 dark:bg-[#1E1D1B]">
                            <span className="font-semibold">{s.label}</span>
                            <span>{s.value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'care' && (
                  <div className="space-y-2 text-xs leading-relaxed opacity-85">
                    {loc.fabric && (
                      <p>
                        <strong>{isBn ? 'কাপড়:' : 'Fabric:'}</strong> {loc.fabric}
                      </p>
                    )}
                    {loc.careInstructions && (
                      <p>
                        <strong>{isBn ? 'যত্ন:' : 'Care:'}</strong> {loc.careInstructions}
                      </p>
                    )}
                    {loc.skinType && (
                      <p>
                        <strong>{isBn ? 'ত্বকের ধরন:' : 'Skin Type:'}</strong> {loc.skinType}
                      </p>
                    )}
                    {product.ingredients && (
                      <p>
                        <strong>{isBn ? 'উপাদান:' : 'Ingredients:'}</strong> {product.ingredients}
                      </p>
                    )}
                    {loc.howToUse && (
                      <p>
                        <strong>{isBn ? 'ব্যবহারবিধি:' : 'How to Use:'}</strong> {loc.howToUse}
                      </p>
                    )}
                    {loc.authenticity && (
                      <p className="text-emerald-600 dark:text-emerald-400 font-medium">{loc.authenticity}</p>
                    )}
                  </div>
                )}

                {activeTab === 'delivery' && (
                  <div className="space-y-1.5 text-xs opacity-85 leading-relaxed">
                    <p>
                      {isBn
                        ? `ঢাকার ভেতরে ডেলিভারি চার্জ ৳${deliverySettings.insideDhakaCharge} (${deliverySettings.estimatedInsideDhaka})।`
                        : `Inside Dhaka: ৳${deliverySettings.insideDhakaCharge} (${deliverySettings.estimatedInsideDhaka}).`}
                    </p>
                    <p>
                      {isBn
                        ? `ঢাকার বাইরে ৳${deliverySettings.outsideDhakaCharge} (${deliverySettings.estimatedOutsideDhaka})।`
                        : `Outside Dhaka: ৳${deliverySettings.outsideDhakaCharge} (${deliverySettings.estimatedOutsideDhaka}).`}
                    </p>
                    <p>
                      {isBn
                        ? `৳${deliverySettings.freeDeliveryThreshold}+ অর্ডারে সম্পূর্ণ ফ্রি ডেলিভারি।`
                        : `Free shipping on orders ৳${deliverySettings.freeDeliveryThreshold}+.`}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Frequently Bought Together (10% Bundle) */}
          {fbtItems.length > 0 && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#F5F2EA] dark:bg-[#1E1D1B] border border-[#E8E6E3] dark:border-[#2E2C29]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-bold">
                  {isBn ? 'একসাথে কিনুন (১০% বান্ডেল ছাড়)' : 'Frequently Bought Together (10% Off Bundle)'}
                </h3>
                <span className="text-xs font-bold text-[#F43F70] tabular-nums">
                  {formatTaka(fbtBundlePrice, language)}{' '}
                  <span className="line-through opacity-50 text-[#171717] dark:text-[#F5F2EA]">
                    {formatTaka(fbtTotal, language)}
                  </span>
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto">
                  {[product, ...fbtItems].map((p, idx) => (
                    <React.Fragment key={p.id}>
                      {idx > 0 && <Plus className="w-4 h-4 opacity-50 shrink-0" />}
                      <button
                        type="button"
                        onClick={() => onSelectProduct(p)}
                        className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-[#161514] border border-[#E8E6E3] dark:border-[#2E2C29] text-left shrink-0"
                      >
                        <img src={p.images[0]} alt="" className="w-10 h-12 rounded object-cover object-top" />
                        <div className="max-w-[130px]">
                          <p className="text-[11px] font-semibold truncate">{getLocalizedProduct(p, language).name}</p>
                          <p className="text-[11px] font-bold text-[#F43F70]">
                            {formatTaka(resolveProductDiscount(p).finalPrice, language)}
                          </p>
                        </div>
                      </button>
                    </React.Fragment>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    triggerFlyToCart(product.images[imgIdx] || product.images[0], e.currentTarget);
                    const bundle = [product, ...fbtItems].map((p) => {
                      const effPrice = resolveProductDiscount(p).finalPrice;
                      return {
                        productId: p.id,
                        erpProductId: p.erpId,
                        sku: p.sku,
                        name: getLocalizedProduct(p, language).name,
                        brand: p.brand,
                        department: p.department,
                        image: p.images[0],
                        price: Math.round(effPrice * 0.9),
                        originalPrice: effPrice,
                        size: p.sizes[0] || 'Free Size',
                      };
                    });
                    addMultipleToCart(bundle, isBn ? 'বান্ডেল ১০% ছাড়ে ব্যাগে যোগ হয়েছে!' : 'Bundle added at 10% off!');
                  }}
                  className="px-4 py-2 rounded-full bg-[#F43F70] text-white text-xs font-semibold whitespace-nowrap"
                >
                  {isBn ? 'বান্ডেল ব্যাগে যোগ করুন' : 'Add All to Bag'}
                </button>
              </div>
            </div>
          )}

          {/* Product Reviews */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-[#E8E6E3] dark:border-[#2E2C29]">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">
                  {isBn ? `ক্রেতা রিভিউ (${reviews.length})` : `Customer Reviews (${reviews.length})`}
                </h3>
                <select
                  value={reviewSort}
                  onChange={(e) => setReviewSort(e.target.value as 'newest' | 'highest')}
                  className="px-2.5 py-1 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent text-xs"
                >
                  <option value="newest">{isBn ? 'সাম্প্রতিক' : 'Newest'}</option>
                  <option value="highest">{isBn ? 'সর্বোচ্চ রেটিং' : 'Highest Rated'}</option>
                </select>
              </div>
              {reviews.length === 0 ? (
                <p className="text-xs opacity-65 py-4">
                  {isBn ? 'এই পণ্যে এখনো কোনো রিভিউ নেই।' : 'No reviews for this item yet. Be the first!'}
                </p>
              ) : (
                reviews.map((rev) => {
                  const helpful = helpfulReviewIds.includes(rev.id);
                  return (
                    <div
                      key={rev.id}
                      className="p-3.5 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold">{rev.authorName}</span>
                          {rev.verifiedPurchase && (
                            <span className="text-[10px] text-emerald-600 inline-flex items-center gap-0.5 font-semibold">
                              <Check className="w-3 h-3" /> {isBn ? 'যাচাইকৃত' : 'Verified'}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] opacity-60">{formatDate(rev.createdAt, language)}</span>
                      </div>
                      <div className="flex text-amber-500">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className={`w-3 h-3 ${s <= rev.rating ? 'fill-amber-400' : 'opacity-25'}`} />
                        ))}
                      </div>
                      <p className="text-xs opacity-85">{rev.comment}</p>
                      {rev.images && rev.images.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {rev.images.map((imgUrl, imgIdx) => (
                            <img
                              key={imgIdx}
                              src={imgUrl}
                              alt={`Review attachment ${imgIdx + 1}`}
                              className="w-14 h-14 rounded-lg object-cover border border-[#E8E6E3] dark:border-[#2E2C29]"
                            />
                          ))}
                        </div>
                      )}
                      {rev.reply && (
                        <div className="p-2.5 rounded-lg bg-[#FDF2F8] dark:bg-[#261B21] border border-[#FBCFE8] dark:border-[#831843]/50 text-[11px] space-y-0.5">
                          <p className="font-bold text-[#831843] dark:text-[#F9A8D4]">
                            {isBn ? 'ALVINA স্টোর রিপ্লাই' : 'ALVINA Store Reply'}
                          </p>
                          <p className="opacity-90">{rev.reply}</p>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleReviewHelpful(rev.id)}
                        className={`text-[10px] px-2 py-1 rounded border inline-flex items-center gap-1 ${
                          helpful ? 'bg-[#171717] text-white' : 'border-[#E8E6E3] dark:border-[#2E2C29] opacity-70'
                        }`}
                      >
                        <ThumbsUp className="w-2.5 h-2.5" />
                        {isBn ? 'সহায়ক' : 'Helpful'} ({(rev.helpfulCount || 0) + (helpful ? 1 : 0)})
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="lg:col-span-5 p-4 rounded-2xl bg-[#F5F2EA]/70 dark:bg-[#1E1D1B] border border-[#E8E6E3] dark:border-[#2E2C29] space-y-3 h-fit"
            >
              <h4 className="text-xs font-bold">{isBn ? 'রিভিউ লিখুন' : 'Write a Product Review'}</h4>
              {!userProfile && (
                <input
                  type="text"
                  required
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder={isBn ? 'আপনার নাম' : 'Your Name'}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
                />
              )}
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRevRating(star)}
                    className={`p-1 rounded ${revRating >= star ? 'text-amber-500' : 'opacity-35'}`}
                  >
                    <Star className={`w-4 h-4 ${revRating >= star ? 'fill-amber-400' : ''}`} />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                required
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder={isBn ? 'পণ্যটি সম্পর্কে আপনার অভিজ্ঞতা লিখুন...' : 'Share your thoughts...'}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
              />
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413] text-[11px] font-semibold cursor-pointer hover:border-[#C86D7E]">
                    <Upload className="w-3.5 h-3.5 text-[#C86D7E]" />
                    <span>{isBn ? 'ছবি যোগ করুন (সর্বোচ্চ ৩টি)' : 'Attach Photo(s) (max 3)'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={revImages.length >= 3}
                      onChange={handleReviewPhotosUpload}
                      className="hidden"
                    />
                  </label>
                  {revImages.length > 0 && (
                    <span className="text-[10px] opacity-65">{revImages.length}/3</span>
                  )}
                </div>
                {revImages.length > 0 && (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {revImages.map((src, idx) => (
                        <div key={idx} className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#E8E6E3] dark:border-[#2E2C29]">
                          <img src={src} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setRevImages((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Remove review photo"
                            className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/70 text-white"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <label className="flex items-start gap-2 text-[11px] opacity-85 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={revPhotoConsent}
                        onChange={(e) => setRevPhotoConsent(e.target.checked)}
                        className="mt-0.5 accent-[#C86D7E]"
                      />
                      <span>
                        {isBn
                          ? 'আমি রিভিউয়ের সাথে আমার আপলোড করা ছবি প্রকাশের অনুমতি দিচ্ছি।'
                          : 'I consent to displaying my uploaded photo(s) publicly with this review.'}
                      </span>
                    </label>
                  </>
                )}
              </div>
              {revError && <p className="text-xs text-red-500">{revError}</p>}
              <button
                type="submit"
                disabled={revLoading}
                className="w-full py-2 rounded-lg bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-xs font-bold disabled:opacity-50"
              >
                {revLoading ? (isBn ? 'জমা হচ্ছে...' : 'Submitting...') : isBn ? 'জমা দিন' : 'Submit Review'}
              </button>
            </form>
          </div>

          {/* Recently Viewed Mini Strip */}
          {recentlyViewed.length > 1 && (
            <div className="pt-4 border-t border-[#E8E6E3] dark:border-[#2E2C29]">
              <h4 className="text-xs font-bold mb-2.5 opacity-75">
                {isBn ? 'সম্প্রতি দেখা অন্যান্য পণ্য' : 'Recently Viewed'}
              </h4>
              <div className="flex gap-2.5 overflow-x-auto no-scrollbar">
                {recentlyViewed
                  .filter((p) => p.id !== product.id)
                  .slice(0, 5)
                  .map((rp) => (
                    <button
                      key={rp.id}
                      type="button"
                      onClick={() => onSelectProduct(rp)}
                      className="w-24 shrink-0 text-left group"
                    >
                      <img
                        src={rp.images[0]}
                        alt=""
                        className="w-24 h-32 rounded-lg object-cover object-top group-hover:scale-105 transition-transform"
                      />
                      <p className="text-[11px] font-medium truncate mt-1">{getLocalizedProduct(rp, language).name}</p>
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Fullscreen Lightbox */}
        {lightboxOpen && typeof document !== 'undefined' && createPortal(
          <div
            className="fixed inset-0 z-[130] bg-black/90 flex items-center justify-center p-4"
            onClick={() => setLightboxOpen(false)}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={product.images[imgIdx] || product.images[0]}
              alt={loc.name}
              className="max-h-[90vh] max-w-full rounded-xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>,
          document.body
        )}
        {/* Virtual Try-On Modal (Dress Only) */}
        {product.department === 'dress' && (
          <VirtualTryOnModal
            open={tryOnOpen}
            product={product}
            selectedSize={selectedSize}
            selectedColor={selectedColor}
            onClose={() => setTryOnOpen(false)}
            onAddDressToBag={() => {
              const activeImg = product.images[imgIdx] || product.images[0];
              addToCart({
                productId: product.id,
                erpProductId: product.erpId,
                sku: product.sku,
                name: loc.name,
                brand: loc.brand,
                department: product.department,
                image: activeImg,
                price: discount.finalPrice,
                originalPrice: discount.hasDiscount ? discount.regularPrice : undefined,
                size: selectedSize,
                color: selectedColor,
                quantity,
              });
            }}
          />
        )}
    </article>
  );
};

export const AlvinaProductDetailsPage = AlvinaProductDetailsModal;
