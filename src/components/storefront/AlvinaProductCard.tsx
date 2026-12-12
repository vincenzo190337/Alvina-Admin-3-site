import React, { useEffect, useRef, useState } from 'react';
import { GitCompareArrows, Heart, Images, Lock, ShoppingBag, Star, Zap } from 'lucide-react';
import { useAlvinaWebsite } from './AlvinaWebsiteContext';
import {
  AlvinaProduct,
  formatTaka,
  getLocalizedProduct,
  resolveProductDiscount,
  STORE_IMAGES,
} from './alvinaWebsiteData';

interface AlvinaProductCardProps {
  product: AlvinaProduct;
  onOpenDetails: (product: AlvinaProduct) => void;
  onBuyNow: (product: AlvinaProduct, size: string) => void;
}

export const AlvinaProductCard: React.FC<AlvinaProductCardProps> = ({ product, onOpenDetails, onBuyNow }) => {
  const {
    language,
    wishlist,
    toggleWishlist,
    compareSkincareIds,
    toggleCompareSkincare,
    addToCart,
    triggerFlyToCart,
    isLoggedIn,
    reviewsByProduct,
    getEffectiveStock,
    displayConfig,
  } = useAlvinaWebsite();

  const isBn = language === 'bn';
  const loc = getLocalizedProduct(product, language);

  const inWishlist = wishlist.includes(product.id);
  const isCompared = product.department === 'skincare' && compareSkincareIds.includes(product.id);
  const discount = resolveProductDiscount(product);
  const reviews = reviewsByProduct[product.id] || [];
  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;
  const defaultSize = product.sizes[0] || 'Free Size';
  const effectiveStock = getEffectiveStock(product);

  const [buyActive, setBuyActive] = useState(false);
  const [bagActive, setBagActive] = useState(false);
  const [showAltMobile, setShowAltMobile] = useState(false);
  const [primaryBroken, setPrimaryBroken] = useState(false);
  const [hoverBroken, setHoverBroken] = useState(false);

  const buyTimer = useRef<number | null>(null);
  const bagTimer = useRef<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const imgContainerRef = useRef<HTMLDivElement>(null);

  const fallbackImg = product.department === 'skincare' ? STORE_IMAGES.serum : STORE_IMAGES.lemonAngrakha;
  const rawPrimary = product.images[0] || fallbackImg;
  const primaryImage = primaryBroken ? fallbackImg : rawPrimary;
  const rawHover = product.images.find((u, i) => i > 0 && Boolean(u) && u !== product.images[0]);
  const hoverImage = !hoverBroken && rawHover ? rawHover : undefined;
  const activeDisplayImage = showAltMobile && hoverImage ? hoverImage : primaryImage;

  useEffect(() => {
    setPrimaryBroken(false);
    setHoverBroken(false);
    setShowAltMobile(false);
  }, [product.id, product.images]);

  useEffect(() => {
    return () => {
      if (buyTimer.current) window.clearTimeout(buyTimer.current);
      if (bagTimer.current) window.clearTimeout(bagTimer.current);
    };
  }, []);

  return (
    <article
      onClick={() => onOpenDetails(product)}
      className="group cursor-pointer rounded-2xl border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1A1918] overflow-hidden flex flex-col transition-all duration-300 hover:border-[#B8A99A] dark:hover:border-[#8F8275] hover:-translate-y-1 hover:shadow-lg"
    >
      <div
        ref={imgContainerRef}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (!hoverImage || touchStartX.current === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          if (Math.abs(endX - touchStartX.current) >= 28) {
            e.stopPropagation();
            setShowAltMobile((v) => !v);
          }
          touchStartX.current = null;
        }}
        className="relative aspect-[3/4] w-full bg-[#F5F2EA] dark:bg-[#22201E] overflow-hidden"
      >
        <img
          src={primaryImage}
          alt={loc.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setPrimaryBroken(true)}
          className={`w-full h-full object-cover object-top transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            hoverImage
              ? `${showAltMobile ? 'opacity-0' : 'opacity-100'} group-hover:opacity-0 group-hover:scale-[1.04]`
              : 'group-hover:scale-[1.09] group-active:scale-[1.07]'
          }`}
        />
        {hoverImage && (
          <img
            src={hoverImage}
            alt={`${loc.name} — ${isBn ? 'বিকল্প দৃশ্য' : 'Alternate view'}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setHoverBroken(true)}
            className={`absolute inset-0 w-full h-full object-cover object-top transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none pointer-events-none ${
              showAltMobile
                ? 'opacity-100 scale-[1.02]'
                : 'opacity-0 scale-100 group-hover:opacity-100 group-hover:scale-[1.06]'
            }`}
          />
        )}

        {((displayConfig.showDiscountBadge && discount.hasDiscount && discount.badgeText) ||
          product.isLimitedEdition ||
          product.isMembersOnly) && (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-[#C86D7E] dark:bg-[#B87681] text-white text-[11px] font-bold tracking-wide shadow-sm tabular-nums">
            {product.isMembersOnly && !isLoggedIn
              ? isBn
                ? 'মেম্বার'
                : 'Member'
              : displayConfig.showDiscountBadge && discount.hasDiscount && discount.badgeText
              ? discount.badgeText
              : isBn
              ? 'সীমিত'
              : 'Limited'}
          </span>
        )}

        {hoverImage && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowAltMobile((v) => !v);
            }}
            aria-label={isBn ? '২য় ছবি দেখুন' : 'Toggle alternate photo'}
            aria-pressed={showAltMobile}
            title={isBn ? '২য় ছবি দেখুন' : 'Switch view'}
            className={`md:hidden absolute bottom-2.5 right-2.5 px-2 py-1 rounded-full text-[10px] font-semibold flex items-center gap-1 shadow-sm backdrop-blur-sm transition-colors ${
              showAltMobile
                ? 'bg-[#C86D7E] text-white'
                : 'bg-[#FAF8F4]/90 dark:bg-[#1C1B1A]/90 text-[#171717] dark:text-[#F5F2EA]'
            }`}
          >
            <Images className="w-3 h-3" />
            <span>{showAltMobile ? '2/2' : '1/2'}</span>
          </button>
        )}

        {product.department === 'skincare' && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleCompareSkincare(product.id);
            }}
            title={isCompared ? (isBn ? 'তুলনা থেকে সরান' : 'Remove from compare') : isBn ? 'তুলনা করুন' : 'Compare skincare'}
            aria-label={isCompared ? (isBn ? 'তুলনা থেকে সরান' : 'Remove from compare') : isBn ? 'তুলনা করুন' : 'Compare skincare'}
            className={`absolute top-2.5 right-12 w-8 h-8 rounded-full flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86D7E] ${
              isCompared
                ? 'bg-[#C86D7E] text-white'
                : 'bg-[#FAF8F4]/90 dark:bg-[#1C1B1A]/90 text-[#171717] dark:text-[#F5F2EA]'
            }`}
          >
            <GitCompareArrows className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={inWishlist ? (isBn ? 'উইশলিস্ট থেকে সরান' : 'Remove from wishlist') : isBn ? 'উইশলিস্টে রাখুন' : 'Add to wishlist'}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#FAF8F4]/90 dark:bg-[#1C1B1A]/90 flex items-center justify-center text-[#171717] dark:text-[#F5F2EA] hover:scale-110 active:scale-95 transition-transform shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86D7E]"
        >
          <Heart className={`w-4 h-4 transition-colors ${inWishlist ? 'fill-[#C86D7E] text-[#C86D7E] dark:fill-[#D8A0A8] dark:text-[#D8A0A8]' : ''}`} />
        </button>

        {product.isMembersOnly && !isLoggedIn && (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-black/75 text-white text-[11px] px-2.5 py-1.5 rounded-lg flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#F43F70] shrink-0" />
            <span className="truncate">{isBn ? 'লগইন করে আনলক' : 'Sign in to unlock'}</span>
          </div>
        )}
      </div>

      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2">
        <div>
          <div className="flex items-center justify-between gap-1.5 text-[11px] text-[#171717]/55 dark:text-[#F5F2EA]/55">
            <span className="truncate">{loc.categoryLabel}</span>
            {product.sku && <span className="font-mono text-[10px] shrink-0">{product.sku}</span>}
          </div>
          <h3 className="mt-0.5 text-sm sm:text-[15px] font-semibold text-[#171717] dark:text-[#F5F2EA] line-clamp-2 leading-snug">
            {loc.name}
          </h3>
          {product.sizes && product.sizes.length > 0 && (
            <p className="mt-1 text-[10px] text-[#171717]/60 dark:text-[#F5F2EA]/60 truncate">
              {product.department === 'dress' ? (isBn ? 'সাইজ: ' : 'Sizes: ') : ''}
              {product.sizes.slice(0, 5).join(', ')}
              {product.sizes.length > 5 ? ` +${product.sizes.length - 5}` : ''}
            </p>
          )}
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            {product.colorVariants && product.colorVariants.length > 0 && (
              <div className="flex items-center gap-1">
                {product.colorVariants.map((cv) => (
                  <span
                    key={cv.name}
                    title={cv.name}
                    style={{ backgroundColor: cv.hex }}
                    className="w-3 h-3 rounded-full border border-black/15 dark:border-white/25 inline-block"
                  />
                ))}
              </div>
            )}
            {((displayConfig.showRating && avgRating) ||
              displayConfig.showAvailableStock ||
              (displayConfig.showLimitedStockWarning && effectiveStock <= displayConfig.limitedStockThreshold)) && (
              <div className="flex items-center gap-2 text-[11px] opacity-80 tabular-nums">
                {displayConfig.showRating && avgRating && (
                  <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-medium">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {avgRating} {displayConfig.showReviewCount ? `(${reviews.length})` : ''}
                  </span>
                )}
                {effectiveStock <= 0 ? (
                  displayConfig.showOutOfStockStatus && (
                    <span className="text-red-600 dark:text-red-400 font-medium">
                      {isBn ? 'স্টক শেষ' : 'Out of Stock'}
                    </span>
                  )
                ) : displayConfig.showLimitedStockWarning && effectiveStock <= displayConfig.limitedStockThreshold ? (
                  <span className="text-amber-600 dark:text-amber-400 font-medium">
                    {isBn ? `মাত্র ${effectiveStock}টি` : `${effectiveStock} left`}
                  </span>
                ) : displayConfig.showAvailableStock ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                    {isBn ? 'ইন স্টক' : 'In Stock'}
                  </span>
                ) : null}
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
            <span className="text-[15px] font-bold text-[#171717] dark:text-[#F5F2EA]">
              {formatTaka(discount.finalPrice, language)}
            </span>
            {discount.hasDiscount && (
              <span className="text-xs line-through text-[#171717]/45 dark:text-[#F5F2EA]/45">
                {formatTaka(discount.regularPrice, language)}
              </span>
            )}
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setBuyActive(true);
                if (buyTimer.current) window.clearTimeout(buyTimer.current);
                buyTimer.current = window.setTimeout(() => setBuyActive(false), 260);
                if (product.sizes.length > 1) {
                  onOpenDetails(product);
                } else {
                  onBuyNow(
                    {
                      ...loc,
                      price: discount.finalPrice,
                      originalPrice: discount.hasDiscount ? discount.regularPrice : undefined,
                    },
                    defaultSize
                  );
                }
              }}
              className={`py-2 px-2 rounded-lg text-white text-xs font-semibold flex items-center justify-center gap-1 transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86D7E] focus-visible:ring-offset-1 ${
                buyActive
                  ? 'bg-[#9E4959] dark:bg-[#8E515C] scale-[0.97]'
                  : 'bg-[#C86D7E] hover:bg-[#B35869] active:bg-[#9E4959] dark:bg-[#B87681] dark:hover:bg-[#A6636F] active:scale-[0.97]'
              }`}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              {isBn ? 'কিনুন' : 'Buy Now'}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setBagActive(true);
                if (bagTimer.current) window.clearTimeout(bagTimer.current);
                bagTimer.current = window.setTimeout(() => setBagActive(false), 320);
                if (product.sizes.length > 1) {
                  onOpenDetails(product);
                } else {
                  triggerFlyToCart(activeDisplayImage, imgContainerRef.current || e.currentTarget);
                  addToCart({
                    productId: product.id,
                    erpProductId: product.erpId,
                    sku: product.sku,
                    name: loc.name,
                    brand: loc.brand,
                    department: product.department,
                    image: activeDisplayImage,
                    price: discount.finalPrice,
                    originalPrice: discount.hasDiscount ? discount.regularPrice : undefined,
                    size: defaultSize,
                    color: loc.colors?.[0],
                  });
                }
              }}
              className={`py-2 px-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1 transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717] dark:focus-visible:ring-[#F5F2EA] focus-visible:ring-offset-1 ${
                bagActive
                  ? 'bg-black text-white border-black scale-[0.97]'
                  : 'bg-white text-[#171717] border-[#171717]/30 hover:bg-black hover:text-white hover:border-black active:bg-black active:text-white active:border-black active:scale-[0.97] dark:bg-[#181716] dark:text-[#F5F2EA] dark:border-[#F5F2EA]/35 dark:hover:bg-black dark:hover:text-white dark:hover:border-white/50 dark:active:bg-black dark:active:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              {product.sizes.length > 1 ? (isBn ? 'সাইজ' : 'Select Size') : isBn ? 'কার্ট' : 'Add to Cart'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
