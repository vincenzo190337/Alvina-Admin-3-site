import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Copy,
  GitCompareArrows,
  Lock,
  MessageCircle,
  Monitor,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  Tablet,
  Tag,
  ThumbsUp,
  Truck,
  WifiOff,
  X,
} from 'lucide-react';
import {
  AffiliateCommissionRecord,
  AffiliateConfig,
  BankMfsAccount,
  BeautyService,
  CustomerReview,
  DynamicCategory,
  GuestCartSession,
  HomepageSectionConfig,
  LandingAbExperiment,
  LandingAnalyticsEvent,
  LandingFormDefinition,
  LandingPage,
  LandingRedirectRule,
  Language,
  LoyaltyRuleConfig,
  MembershipTier,
  NewsletterSubscriber,
  Order,
  Product,
  ProductDisplayConfig,
  PromoCode,
  PromotionalBannerItem,
  RegisteredWebCustomer,
  ReturnRefund,
  SearchQueryLog,
  ShopLookConfig,
  SizeGuideEntry,
  WebsiteCollection,
  WebsiteCustomerMessage,
  WebsiteLead,
  WebsiteNotificationLog,
  WebsiteOfferCampaign,
  WebsitePaymentConfig,
  WebsiteDeliveryConfig,
} from '../../types';
import {
  INITIAL_AFFILIATE_CONFIG,
  INITIAL_DELIVERY_CONFIG,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_LOYALTY_RULES,
  INITIAL_MEMBERSHIP_TIERS,
  INITIAL_PAYMENT_CONFIG,
  INITIAL_PRODUCT_DISPLAY_CONFIG,
  INITIAL_SHOP_LOOK_CONFIG,
} from '../../data/initialData';
import { AlvinaWebsiteProvider, useAlvinaWebsite } from './AlvinaWebsiteContext';
import {
  AlvinaProduct,
  buildWhatsappLink,
  CIRCULAR_CATEGORIES,
  DRESS_SUBCATEGORIES,
  formatDate,
  formatTaka,
  getLocalizedOffer,
  getLocalizedProduct,
  InfoSectionKey,
  OCCASION_FILTERS,
  OfferBanner,
  resolveProductDiscount,
  SKINCARE_SUBCATEGORIES,
  STORE_IMAGES,
} from './alvinaWebsiteData';
import { AlvinaWebsiteHeader } from './AlvinaWebsiteHeader';
import { AlvinaShopTheLook } from './AlvinaShopTheLook';
import { AlvinaProductCard } from './AlvinaProductCard';
import { AlvinaProductDetailsPage } from './AlvinaProductDetailsModal';
import { AlvinaCartDrawer } from './AlvinaCartDrawer';
import { AlvinaCheckoutModal } from './AlvinaCheckoutModal';
import { AlvinaAccountModal } from './AlvinaAccountModal';
import { AlvinaInfoModal } from './AlvinaInfoModal';
import { AlvinaSkincareCompareModal } from './AlvinaSkincareCompareModal';
import { AlvinaFooter } from './AlvinaFooter';
import { AlvinaMobileBottomNav } from './AlvinaMobileBottomNav';
import { LandingAttributionPayload, PublicLandingRenderer } from './PublicLandingRenderer';
import { BeautyParlourProvider, parseBeautyPath, useBeautyParlour } from './beauty-parlour/BeautyParlourContext';
import { BeautyParlourSection } from './beauty-parlour/BeautyParlourSection';
import { BeautyBookingModal } from './beauty-parlour/BeautyBookingModal';
import { recordWebsiteVisit } from '../../services/website/websiteVisitorTracker';

export type StorefrontViewRoute =
  | 'homepage'
  | 'category'
  | 'product'
  | 'landing'
  | 'cart'
  | 'checkout'
  | 'page';

export interface PublicStorefrontViewerProps {
  products: Product[];
  orders?: Order[];
  landings?: LandingPage[];
  landingRedirects?: LandingRedirectRule[];
  landingForms?: LandingFormDefinition[];
  landingAbExperiments?: LandingAbExperiment[];
  beautyServices?: BeautyService[];
  coupons?: PromoCode[];
  reviews?: CustomerReview[];
  dynamicCategories?: DynamicCategory[];
  promotionalBanners?: PromotionalBannerItem[];
  sizeGuides?: SizeGuideEntry[];
  homepageSections?: HomepageSectionConfig[];
  shopLookConfig?: ShopLookConfig;
  websiteCollections?: WebsiteCollection[];
  membershipTiers?: MembershipTier[];
  loyaltyRules?: LoyaltyRuleConfig;
  offerCampaigns?: WebsiteOfferCampaign[];
  deliveryConfig?: WebsiteDeliveryConfig;
  paymentConfig?: WebsitePaymentConfig;
  productDisplayConfig?: ProductDisplayConfig;
  bankMfsAccounts?: BankMfsAccount[];
  affiliateConfig?: AffiliateConfig;
  affiliateCommissions?: AffiliateCommissionRecord[];
  websiteCustomerMessages?: WebsiteCustomerMessage[];
  websiteNotificationLogs?: WebsiteNotificationLog[];
  searchQueryLogs?: SearchQueryLog[];
  storeId?: string;
  initialRoute?: StorefrontViewRoute;
  initialSlug?: string;
  previewToken?: string;
  initialSection?: 'store' | 'dress' | 'skincare' | 'beauty_parlour';
  initialBeautyPath?: string;
  allowDraftPreview?: boolean;
  initialViewport?: 'desktop' | 'tablet' | 'mobile';
  previewModeToggle?: boolean;
  lang?: Language;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onSaveOrder?: (order: Order) => void;
  erpReturns?: ReturnRefund[];
  onReturnRequested?: (ret: ReturnRefund) => void;
  onCustomerRegistered?: (customer: RegisteredWebCustomer) => void;
  onCustomerUpdated?: (customer: RegisteredWebCustomer) => void;
  onReviewSubmitted?: (review: CustomerReview) => void;
  onSupportMessageSubmitted?: (thread: WebsiteCustomerMessage) => void;
  onCartSessionUpdated?: (session: GuestCartSession) => void;
  onNewsletterSubscribed?: (subscriber: NewsletterSubscriber) => void;
  onSaveWebsiteLead?: (lead: WebsiteLead) => void;
  onTrackLandingEvent?: (ev: Omit<LandingAnalyticsEvent, 'id' | 'timestamp'>) => void;
  onClose?: () => void;
}

const AlvinaStorefrontInner: React.FC<{
  initialViewport?: 'desktop' | 'tablet' | 'mobile';
  previewModeToggle?: boolean;
  initialRoute?: StorefrontViewRoute;
  initialSlug?: string;
  initialDept?: 'dress' | 'skincare';
  isBeautyActive: boolean;
  onSetBeautyActive: (active: boolean) => void;
  allowDraftPreview?: boolean;
  erpProducts: Product[];
  erpCoupons: PromoCode[];
  erpReviews: CustomerReview[];
  landings: LandingPage[];
  landingRedirects: LandingRedirectRule[];
  landingForms?: LandingFormDefinition[];
  landingAbExperiments?: LandingAbExperiment[];
  beautyServices?: BeautyService[];
  previewToken?: string;
  dynamicCategories: DynamicCategory[];
  websiteCollections: WebsiteCollection[];
  sizeGuides: SizeGuideEntry[];
  storeId?: string;
  onSaveOrder?: (order: Order) => void;
  onNewsletterSubscribed?: (subscriber: NewsletterSubscriber) => void;
  onSaveWebsiteLead?: (lead: WebsiteLead) => void;
  onTrackLandingEvent?: (ev: Omit<LandingAnalyticsEvent, 'id' | 'timestamp'>) => void;
  onClose?: () => void;
}> = ({
  initialViewport = 'desktop',
  previewModeToggle = false,
  initialRoute = 'homepage',
  initialSlug,
  previewToken,
  initialDept = 'dress',
  isBeautyActive,
  onSetBeautyActive,
  allowDraftPreview = false,
  erpProducts,
  erpCoupons,
  erpReviews,
  landings,
  landingRedirects,
  landingForms = [],
  landingAbExperiments = [],
  beautyServices = [],
  dynamicCategories,
  websiteCollections,
  sizeGuides,
  storeId,
  onSaveOrder,
  onNewsletterSubscribed,
  onSaveWebsiteLead,
  onTrackLandingEvent,
  onClose,
}) => {
  const {
    language,
    darkMode,
    batterySaver,
    isOnline,
    toastMessage,
    showToast,
    isLoggedIn,
    userProfile,
    catalog,
    cmsState,
    maxCampaignDiscountPercent,
    activeOffers,
    heroBannerOverrides,
    lookbookSettings,
    addToCart,
    recentlyViewed,
    orders,
    dismissSkincareReminder,
    skincareReminderDismissedIds,
    allReviews,
    helpfulReviewIds,
    toggleReviewHelpful,
    submitProductReview,
    getEffectiveStock,
    getProductSoldCount,
    compareSkincareIds,
    toggleCompareSkincare,
    clearCompareSkincare,
    isCartOpen: cartOpen,
    setIsCartOpen: setCartOpen,
  } = useAlvinaWebsite();

  const {
    config: beautyConfig,
    services: liveBeautyServices,
    reviews: beautyReviews,
    isBookingModalOpen,
    navigateBeauty,
    openBookingModal,
  } = useBeautyParlour();

  const isBn = language === 'bn';
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>(initialViewport);
  const [route, setRoute] = useState<StorefrontViewRoute>(initialRoute);
  const [landingSlug, setLandingSlug] = useState<string | undefined>(initialSlug);
  const [landingAttribution, setLandingAttribution] = useState<LandingAttributionPayload | null>(null);
  const [activeDept, setActiveDept] = useState<'dress' | 'skincare'>(initialDept);
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeOccasion, setActiveOccasion] = useState('all');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [selectedSizeFilter, setSelectedSizeFilter] = useState('all');
  const [selectedColorFilter, setSelectedColorFilter] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'popularity' | 'price-asc' | 'price-desc'>('newest');
  const [visibleLimit, setVisibleLimit] = useState(12);
  const [selectedOfferBanner, setSelectedOfferBanner] = useState<OfferBanner | null>(null);
  const [pendingOfferAfterLogin, setPendingOfferAfterLogin] = useState<OfferBanner | null>(null);
  const [offersModalMode, setOffersModalMode] = useState<'public' | 'member' | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<AlvinaProduct | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutCoupon, setCheckoutCoupon] = useState<string | undefined>();
  const [checkoutZone, setCheckoutZone] = useState<'dhaka' | 'outside'>('dhaka');
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountTab, setAccountTab] = useState('overview');
  const [infoSection, setInfoSection] = useState<InfoSectionKey | null>(null);
  const [mobileNavActive, setMobileNavActive] = useState<'home' | 'categories' | 'offers' | 'cart' | 'account'>('home');
  const [reviewTab, setReviewTab] = useState<'dress' | 'skincare' | 'beauty_parlour'>(
    initialDept === 'skincare' ? 'skincare' : 'dress'
  );
  const [lightboxReviewPhoto, setLightboxReviewPhoto] = useState<string | null>(null);
  const [popupOpen, setPopupOpen] = useState(false);

  useEffect(() => {
    setRoute(initialRoute);
  }, [initialRoute]);

  useEffect(() => {
    setLandingSlug(initialSlug);
  }, [initialSlug]);

  useEffect(() => {
    setActiveDept(initialDept);
  }, [initialDept]);

  // Sync browser back/forward between Beauty Parlour, Dress, and Skincare pages
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPop = () => {
      const pathname = window.location.pathname || '/';
      const parsed = parseBeautyPath(pathname);
      if (parsed.isBeautyPath) {
        onSetBeautyActive(true);
      } else if (pathname.startsWith('/skincare')) {
        onSetBeautyActive(false);
        setActiveDept('skincare');
        setActiveCategory('all');
      } else {
        onSetBeautyActive(false);
        setActiveDept('dress');
        setActiveCategory('all');
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [onSetBeautyActive]);

  const activeLanding = useMemo(() => {
    if (route !== 'landing' || !landingSlug) return null;
    const clean = landingSlug.trim().toLowerCase();
    return landings.find((l) => !l.deletedAt && l.slug.toLowerCase() === clean) || null;
  }, [route, landingSlug, landings]);

  const currentDivision: 'dress' | 'skincare' = activeDept === 'skincare' ? 'skincare' : 'dress';

  // Record real storefront visit per section/division/landing view
  useEffect(() => {
    const section =
      route === 'landing' && landingSlug
        ? 'landing'
        : isBeautyActive
          ? 'beauty-parlour'
          : currentDivision;
    const path =
      route === 'landing' && landingSlug
        ? `/l/${landingSlug}`
        : isBeautyActive
          ? '/beauty-parlour'
          : currentDivision === 'skincare'
            ? '/skincare'
            : '/dress';
    recordWebsiteVisit({
      section,
      path,
      landingSlug: route === 'landing' ? landingSlug : undefined,
    });
  }, [route, landingSlug, isBeautyActive, currentDivision]);

  const divisionCatalog = useMemo(
    () => catalog.filter((p) => p.department === currentDivision),
    [catalog, currentDivision]
  );

  // Homepage review form state (always bound to active division catalog)
  const [revProductId, setRevProductId] = useState<string>(
    () => divisionCatalog[0]?.id || catalog[0]?.id || 'prod-lemon-angrakha'
  );
  const [revAuthorName, setRevAuthorName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revPhotos, setRevPhotos] = useState<string[]>([]);
  const [revPhotoConsent, setRevPhotoConsent] = useState(false);
  const [revError, setRevError] = useState<string | null>(null);
  const [revSubmitting, setRevSubmitting] = useState(false);

  useEffect(() => {
    setReviewTab(currentDivision);
  }, [currentDivision]);

  useEffect(() => {
    if (divisionCatalog.length > 0 && !divisionCatalog.some((p) => p.id === revProductId)) {
      setRevProductId(divisionCatalog[0].id);
    }
  }, [divisionCatalog, revProductId]);

  const deptSectionRef = useRef<HTMLElement>(null);
  const catalogSectionRef = useRef<HTMLElement>(null);

  const localizedOffers = useMemo(() => activeOffers.map((o) => getLocalizedOffer(o, language)), [activeOffers, language]);
  const divisionOffers = useMemo(() => {
    const matching = localizedOffers.filter((o) => !o.filterDepartment || o.filterDepartment === currentDivision);
    return matching.length > 0 ? matching : localizedOffers;
  }, [localizedOffers, currentDivision]);
  const publicOffers = useMemo(() => localizedOffers.filter((o) => o.type === 'public'), [localizedOffers]);
  const memberOffers = useMemo(() => localizedOffers.filter((o) => o.type === 'member'), [localizedOffers]);

  const scrollToCatalog = () => {
    window.setTimeout(() => {
      catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const pushDivisionUrl = (dept: 'dress' | 'skincare') => {
    if (typeof window === 'undefined') return;
    const targetPath = dept === 'skincare' ? '/skincare' : '/dress';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ section: dept }, '', targetPath);
    }
  };

  const leaveBeautyUrlIfNeeded = (dept: 'dress' | 'skincare' = currentDivision) => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/beauty-parlour')) {
      pushDivisionUrl(dept);
    }
  };

  const resetCatalogFilters = (categoryId = 'all') => {
    setActiveCategory(categoryId);
    setActiveOccasion('all');
    setCatalogSearch('');
    setPriceMin('');
    setPriceMax('');
    setSelectedSizeFilter('all');
    setSelectedColorFilter('all');
    setInStockOnly(false);
    setVisibleLimit(12);
  };

  const selectDepartment = (
    dept: 'dress' | 'skincare',
    scrollMode: 'top' | 'catalog' = 'top',
    categoryId = 'all'
  ) => {
    onSetBeautyActive(false);
    pushDivisionUrl(dept);
    setSelectedProduct(null);
    setRoute('homepage');
    setActiveDept(dept);
    resetCatalogFilters(categoryId);
    if (scrollMode === 'catalog') {
      scrollToCatalog();
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleHeaderSelectSection = (sec: 'dress' | 'skincare' | 'beauty_parlour') => {
    setSelectedProduct(null);
    if (sec === 'beauty_parlour') {
      setRoute('homepage');
      onSetBeautyActive(true);
      navigateBeauty('home');
    } else {
      selectDepartment(sec, 'top');
    }
  };

  const handleHeaderCategoryFilter = (
    division: 'dress' | 'skincare' | 'beauty_parlour',
    categoryId?: string
  ) => {
    setSelectedProduct(null);
    if (division === 'beauty_parlour') {
      setRoute('homepage');
      onSetBeautyActive(true);
      if (categoryId === 'packages') {
        navigateBeauty('packages');
      } else if (categoryId && categoryId !== 'all') {
        navigateBeauty('services', { categorySlug: categoryId });
      } else {
        navigateBeauty('home');
      }
      return;
    }
    const targetCat = categoryId && categoryId !== 'all' ? categoryId : 'all';
    selectDepartment(division, targetCat !== 'all' ? 'catalog' : 'top', targetCat);
  };

  const handleApplyOffer = (offer: OfferBanner) => {
    const localized = getLocalizedOffer(offer, language);
    if (offer.type === 'member' && !isLoggedIn) {
      setPendingOfferAfterLogin(localized);
      setOffersModalMode(null);
      setAccountTab('overview');
      setAccountOpen(true);
      return;
    }
    setSelectedOfferBanner(localized);
    if (offer.filterDepartment === 'dress' || offer.filterDepartment === 'skincare') {
      setActiveDept(offer.filterDepartment);
      pushDivisionUrl(offer.filterDepartment);
    }
    if (offer.filterOccasion) setActiveOccasion(offer.filterOccasion);
    if (offer.couponCode) {
      navigator.clipboard?.writeText(offer.couponCode);
      setCheckoutCoupon(offer.couponCode);
    }
    setOffersModalMode(null);
    scrollToCatalog();
  };

  const handleResumePendingOffer = () => {
    if (!pendingOfferAfterLogin) return;
    handleApplyOffer(pendingOfferAfterLogin);
    setPendingOfferAfterLogin(null);
  };

  const handleBuyNow = (product: AlvinaProduct, size: string, qty = 1) => {
    const discount = resolveProductDiscount(product);
    addToCart(
      {
        productId: product.id,
        erpProductId: product.erpId,
        sku: product.sku,
        name: getLocalizedProduct(product, language).name,
        brand: product.brand,
        department: product.department,
        image: product.images[0],
        price: discount.finalPrice,
        originalPrice: discount.hasDiscount ? discount.regularPrice : undefined,
        size,
        color: product.colors?.[0],
        quantity: qty,
      },
      true
    );
    setCheckoutOpen(true);
  };

  // Skincare repeat purchase reminder
  const reorderProduct = useMemo(() => {
    if (!orders.length) return null;
    for (const ord of orders) {
      for (const it of ord.items) {
        if (it.department === 'skincare' && !skincareReminderDismissedIds.includes(it.productId)) {
          return catalog.find((p) => p.id === it.productId) || null;
        }
      }
    }
    return null;
  }, [orders, skincareReminderDismissedIds, catalog]);

  const divisionCircularCategories = useMemo(
    () => CIRCULAR_CATEGORIES.filter((c) => c.department === currentDivision),
    [currentDivision]
  );

  const subcategories = currentDivision === 'dress' ? DRESS_SUBCATEGORIES : SKINCARE_SUBCATEGORIES;

  const availableSizes = useMemo(() => {
    const set = new Set<string>();
    divisionCatalog.forEach((p) => (p.sizes || []).forEach((s) => s && set.add(s)));
    return Array.from(set);
  }, [divisionCatalog]);

  const availableColors = useMemo(() => {
    const set = new Set<string>();
    divisionCatalog.forEach((p) => (p.colors || []).forEach((c) => c && set.add(c)));
    return Array.from(set);
  }, [divisionCatalog]);

  const filteredProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    const minP = priceMin.trim() ? Number(priceMin) : null;
    const maxP = priceMax.trim() ? Number(priceMax) : null;

    const list = divisionCatalog.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (activeOccasion !== 'all') {
        if (activeOccasion === 'limited') {
          if (!p.isLimitedEdition && !(p.occasions || []).includes('limited')) return false;
        } else if (!(p.occasions || []).includes(activeOccasion)) {
          return false;
        }
      }
      if (q) {
        const loc = getLocalizedProduct(p, language);
        const hay = `${loc.name} ${p.name} ${p.sku} ${p.brand} ${loc.categoryLabel} ${p.fabric || ''} ${(p.keywords || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const effPrice = resolveProductDiscount(p).finalPrice;
      if (minP !== null && !Number.isNaN(minP) && effPrice < minP) return false;
      if (maxP !== null && !Number.isNaN(maxP) && effPrice > maxP) return false;
      if (selectedSizeFilter !== 'all' && !(p.sizes || []).includes(selectedSizeFilter)) return false;
      if (selectedColorFilter !== 'all' && !(p.colors || []).includes(selectedColorFilter)) return false;
      if (inStockOnly && getEffectiveStock(p) <= 0) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      const pa = resolveProductDiscount(a).finalPrice;
      const pb = resolveProductDiscount(b).finalPrice;
      if (sortBy === 'price-asc') return pa - pb;
      if (sortBy === 'price-desc') return pb - pa;
      if (sortBy === 'popularity') {
        const popDiff = getProductSoldCount(b.id) - getProductSoldCount(a.id);
        if (popDiff !== 0) return popDiff;
        return Number(Boolean(b.isBestseller || b.isTrending)) - Number(Boolean(a.isBestseller || a.isTrending));
      }
      return Number(Boolean(b.isNewArrival)) - Number(Boolean(a.isNewArrival));
    });
  }, [
    divisionCatalog,
    activeCategory,
    activeOccasion,
    catalogSearch,
    priceMin,
    priceMax,
    selectedSizeFilter,
    selectedColorFilter,
    inStockOnly,
    sortBy,
    language,
    getEffectiveStock,
    getProductSoldCount,
  ]);

  const paginatedProducts = useMemo(
    () => filteredProducts.slice(0, visibleLimit),
    [filteredProducts, visibleLimit]
  );

  const divisionRecentlyViewed = useMemo(
    () => recentlyViewed.filter((p) => p.department === currentDivision),
    [recentlyViewed, currentDivision]
  );

  const divisionReviews = useMemo(() => {
    const targetDept = reviewTab === 'skincare' ? 'skincare' : 'dress';
    const ids = new Set(catalog.filter((p) => p.department === targetDept).map((p) => p.id));
    return allReviews.filter((r) => ids.has(r.productId));
  }, [allReviews, catalog, reviewTab]);

  const activeReviewsForTab = useMemo(() => {
    if (reviewTab === 'beauty_parlour') return beautyReviews;
    return divisionReviews;
  }, [reviewTab, beautyReviews, divisionReviews]);

  const avgStoreRating = useMemo(
    () =>
      activeReviewsForTab.length
        ? Number(
            (
              activeReviewsForTab.reduce((s, r) => s + Number(r.rating || 5), 0) /
              activeReviewsForTab.length
            ).toFixed(1)
          )
        : 0,
    [activeReviewsForTab]
  );

  const handleReviewPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setRevError(isBn ? 'ছবির আকার সর্বোচ্চ ২ MB হতে হবে।' : 'Review photo must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRevPhotos((prev) => [...prev, reader.result as string].slice(0, 3));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmitHomeReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevError(null);
    if (revPhotos.length > 0 && !revPhotoConsent) {
      setRevError(
        isBn
          ? 'ছবি প্রকাশ করার জন্য অনুগ্রহ করে সম্মতি বক্সে টিক দিন।'
          : 'Please check the consent box to publicly display your uploaded photo.'
      );
      return;
    }
    setRevSubmitting(true);
    const res = await submitProductReview(
      revProductId,
      revRating,
      revComment,
      revAuthorName || userProfile?.displayName,
      revPhotos,
      revPhotoConsent
    );
    setRevSubmitting(false);
    if (res.ok) {
      setRevComment('');
      setRevRating(5);
      setRevPhotos([]);
      setRevPhotoConsent(false);
    } else {
      setRevError(res.error || (isBn ? 'রিভিউ জমা দেওয়া যায়নি।' : 'Could not submit review.'));
    }
  };

  const localizedReorder = reorderProduct ? getLocalizedProduct(reorderProduct, language) : null;

  const resolveBannerImage = (url: string | undefined, fallback: string) =>
    url && (url.startsWith('/assets/aistudio/') || url.startsWith('/src/assets/') || url.startsWith('data:') || url.startsWith('http'))
      ? url
      : fallback;

  const activeHeroBanner = currentDivision === 'skincare' ? heroBannerOverrides.skincare : heroBannerOverrides.dress;
  const heroCfg = cmsState?.heroSettings;
  const gridCfg = cmsState?.dressCategoryGrid;
  const popupCfg = cmsState?.popupConfig;
  const infoBlock = cmsState?.infoBlocks?.[currentDivision];
  const benefitsList = cmsState?.benefits || [];

  const isHeroVisibleBySchedule = useMemo(() => {
    if (currentDivision !== 'dress') return true;
    if (heroCfg && heroCfg.enabled === false) return false;
    const today = new Date().toISOString().slice(0, 10);
    if (heroCfg?.startDate && today < heroCfg.startDate) return false;
    if (heroCfg?.endDate && today > heroCfg.endDate) return false;
    return true;
  }, [currentDivision, heroCfg]);

  // Evaluate Promotional Popup visibility with frequency/schedule/device guard
  useEffect(() => {
    if (!popupCfg?.enabled || route !== 'homepage' || isBeautyActive || selectedProduct) return;
    const today = new Date().toISOString().slice(0, 10);
    if (popupCfg.startDate && today < popupCfg.startDate) return;
    if (popupCfg.endDate && today > popupCfg.endDate) return;

    const isMobileScreen = typeof window !== 'undefined' ? window.innerWidth < 768 : false;
    if (popupCfg.deviceTarget === 'mobile' && !isMobileScreen) return;
    if (popupCfg.deviceTarget === 'desktop' && isMobileScreen) return;

    try {
      if (popupCfg.frequency === 'once_session') {
        if (sessionStorage.getItem('alvina_promo_popup_session_seen')) return;
      } else {
        const lastSeenStr = localStorage.getItem('alvina_promo_popup_last_seen');
        if (lastSeenStr) {
          const elapsedHours = (Date.now() - Number(lastSeenStr)) / (1000 * 60 * 60);
          const cooldown = popupCfg.frequency === 'once_day' ? 24 : Math.max(1, popupCfg.cooldownHours || 12);
          if (elapsedHours < cooldown) return;
        }
      }
      const timer = window.setTimeout(() => {
        setPopupOpen(true);
        sessionStorage.setItem('alvina_promo_popup_session_seen', '1');
        localStorage.setItem('alvina_promo_popup_last_seen', String(Date.now()));
      }, 900);
      return () => window.clearTimeout(timer);
    } catch {}
  }, [popupCfg, route, isBeautyActive, selectedProduct]);

  const publishedDynamicSections = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const list = cmsState?.homepagePublishedSections || [];
    const customTypes = new Set([
      'banner',
      'category_grid',
      'product_collection',
      'product_carousel',
      'service_collection',
      'info_about',
      'image_text',
      'promo_section',
      'custom_content',
    ]);
    return [...list]
      .filter((sec) => {
        if (sec.isEnabled === false) return false;
        if (!customTypes.has(sec.type)) return false;
        const pubStatus = sec.publishStatus || sec.status || 'Published';
        const schedStart = sec.scheduleStart || sec.scheduledStart;
        const schedEnd = sec.scheduleEnd || sec.scheduledEnd;
        if (pubStatus === 'Draft' || pubStatus === 'Hidden') return false;
        if (pubStatus === 'Scheduled') {
          if (schedStart && today < schedStart) return false;
          if (schedEnd && today > schedEnd) return false;
        }
        if (sec.divisionScope && sec.divisionScope !== 'all' && sec.divisionScope !== currentDivision) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [cmsState?.homepagePublishedSections, currentDivision]);

  const containerWidthClass =
    viewport === 'mobile'
      ? 'max-w-[410px] mx-auto border-x border-[#E8E6E3] dark:border-[#2E2C29] shadow-2xl'
      : viewport === 'tablet'
      ? 'max-w-[780px] mx-auto border-x border-[#E8E6E3] dark:border-[#2E2C29] shadow-2xl'
      : 'w-full';

  return (
    <div
      className={`alvina-website-root ${darkMode ? 'dark' : ''} ${
        batterySaver ? 'battery-saver' : ''
      } min-h-screen bg-[#FAF8F4] dark:bg-[#121211] text-[#171717] dark:text-[#F5F2EA]`}
    >
      {/* Optional Admin ERP Preview Toolbar when previewing inside CMS */}
      {previewModeToggle && onClose && (
        <div className="bg-[#171717] text-white px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 border-b border-white/15">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {isBn ? 'এডমিন প্যানেলে ফিরুন' : 'Back to Admin ERP'}
            </button>
            <span className="opacity-70 hidden sm:inline">ALVINA Live Storefront</span>
          </div>
          <div className="flex items-center gap-1 bg-white/10 p-0.5 rounded-lg">
            {(
              [
                { id: 'desktop', icon: Monitor, label: 'Desktop' },
                { id: 'tablet', icon: Tablet, label: 'Tablet' },
                { id: 'mobile', icon: Smartphone, label: 'Mobile' },
              ] as const
            ).map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setViewport(v.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                    viewport === v.id ? 'bg-[#C86D7E] dark:bg-[#B87681] text-white font-semibold' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{v.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className={`min-h-screen flex flex-col bg-[#FAF8F4] dark:bg-[#121211] ${containerWidthClass}`}>
        {(route !== 'landing' || activeLanding?.showHeader !== false) && (
          <AlvinaWebsiteHeader
            activeSection={
              isBeautyActive
                ? 'beauty_parlour'
                : currentDivision
            }
            onSelectSection={handleHeaderSelectSection}
            onSelectCategoryFilter={handleHeaderCategoryFilter}
            beautyHeaderConfig={beautyConfig.headerConfig}
            onOpenCart={() => setCartOpen(true)}
            onOpenAccount={(tab = 'overview') => {
              setAccountTab(tab);
              setAccountOpen(true);
            }}
            onOpenWishlist={() => {
              setAccountTab('wishlist');
              setAccountOpen(true);
            }}
            onOpenNotifications={() => {
              setAccountTab('notifications');
              setAccountOpen(true);
            }}
            onSelectProduct={(p) => {
              onSetBeautyActive(false);
              pushDivisionUrl(p.department);
              setActiveDept(p.department);
              setSelectedProduct(p);
            }}
            onSelectOffer={(off) => {
              onSetBeautyActive(false);
              const dept =
                off.filterDepartment === 'dress' || off.filterDepartment === 'skincare'
                  ? off.filterDepartment
                  : currentDivision;
              leaveBeautyUrlIfNeeded(dept);
              setRoute('homepage');
              handleApplyOffer(off);
            }}
            onOpenInfo={(s) => setInfoSection(s)}
            onResetHome={() => {
              onSetBeautyActive(false);
              pushDivisionUrl('dress');
              setSelectedProduct(null);
              setRoute('homepage');
              setLandingSlug(undefined);
              setLandingAttribution(null);
              setActiveDept('dress');
              setActiveCategory('all');
              setActiveOccasion('all');
              setSelectedOfferBanner(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onCloseAdminPreview={!previewModeToggle ? onClose : undefined}
          />
        )}

        {selectedProduct ? (
          <main className="flex-1">
            <AlvinaProductDetailsPage
              product={selectedProduct}
              onClose={() => setSelectedProduct(null)}
              onSelectProduct={(p) => {
                setActiveDept(p.department);
                pushDivisionUrl(p.department);
                setSelectedProduct(p);
              }}
              onBuyNow={(p, sz, q) => handleBuyNow(p, sz, q)}
            />
          </main>
        ) : route === 'landing' && landingSlug ? (
          <main className="flex-1">
            <PublicLandingRenderer
              slug={landingSlug}
              landings={landings}
              products={erpProducts}
              reviews={erpReviews}
              coupons={erpCoupons}
              dynamicCategories={dynamicCategories}
              websiteCollections={websiteCollections}
              sizeGuides={sizeGuides}
              landingRedirects={landingRedirects}
              landingForms={landingForms}
              landingAbExperiments={landingAbExperiments}
              beautyServices={beautyServices}
              previewToken={previewToken}
              allowDraftPreview={allowDraftPreview}
              storeId={storeId}
              onTrackLandingEvent={onTrackLandingEvent}
              onOpenProduct={(p) => setSelectedProduct(p)}
              onOpenCart={() => setCartOpen(true)}
              onOpenCheckoutWithAttribution={(attr, promo) => {
                setLandingAttribution(attr);
                if (promo) setCheckoutCoupon(promo);
                setCheckoutOpen(true);
              }}
              onSaveOrder={onSaveOrder}
              onNewsletterSubscribed={onNewsletterSubscribed}
              onSaveWebsiteLead={onSaveWebsiteLead}
              onExitToHome={() => {
                setRoute('homepage');
                setLandingSlug(undefined);
                setLandingAttribution(null);
                if (typeof window !== 'undefined' && window.location.hash.startsWith('#preview-landing/')) {
                  window.location.hash = '';
                }
              }}
            />
          </main>
        ) : isBeautyActive ? (
          <main className="flex-1">
            <BeautyParlourSection
              onOpenAccountBookings={() => {
                setAccountTab('beauty-bookings');
                setAccountOpen(true);
              }}
            />
          </main>
        ) : (
        <main className="flex-1">
          {/* Department Cards (Dress, Skincare, Beauty Parlour) + Division-Scoped Circular Category Icons */}
          <section ref={deptSectionRef} className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-3">
            <div
              className={`grid gap-3 ${
                beautyConfig.headerConfig.enabled ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'
              }`}
            >
              <button
                type="button"
                onClick={() => selectDepartment('dress', 'top')}
                className={`group relative overflow-hidden rounded-xl p-3 sm:p-4 text-left border transition-all cursor-pointer ${
                  currentDivision === 'dress'
                    ? 'border-[#C86D7E] dark:border-[#C98A94] bg-[#F5F2EA] dark:bg-[#22201E] shadow-sm'
                    : 'border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA]/85 dark:bg-[#1A1918] hover:border-[#C86D7E]/60 dark:hover:border-[#C98A94]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <span className="text-[10px] sm:text-[11px] font-semibold text-[#C86D7E] dark:text-[#D8A0A8] tracking-wide">
                      {isBn ? 'নারীদের ফ্যাশন' : "Women's Fashion"}
                    </span>
                    <h2 className="font-display text-lg sm:text-xl lg:text-2xl font-bold leading-tight mt-0.5">
                      {isBn ? 'ড্রেস' : 'DRESS'}
                    </h2>
                    <p className="text-[11px] opacity-70 mt-0.5 hidden sm:block truncate">
                      {isBn ? 'কুর্তি, আনারকলি, মসলিন শাড়ি ও কো-অর্ড' : 'Kurti, Anarkali, Muslin Sharee & Co-ord'}
                    </p>
                  </div>
                  <img
                    src={STORE_IMAGES.roseAnarkali}
                    alt={isBn ? 'ড্রেস কালেকশন' : 'Dress Collection'}
                    className="w-12 h-14 sm:w-14 sm:h-16 rounded-lg object-cover object-top shrink-0 group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              </button>

              <button
                type="button"
                onClick={() => selectDepartment('skincare', 'top')}
                className={`group relative overflow-hidden rounded-xl p-3 sm:p-4 text-left border transition-all cursor-pointer ${
                  currentDivision === 'skincare'
                    ? 'border-[#C86D7E] dark:border-[#C98A94] bg-[#F5F2EA] dark:bg-[#22201E] shadow-sm'
                    : 'border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA]/85 dark:bg-[#1A1918] hover:border-[#C86D7E]/60 dark:hover:border-[#C98A94]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <span className="text-[10px] sm:text-[11px] font-semibold text-[#C86D7E] dark:text-[#D8A0A8] tracking-wide">
                      {isBn ? 'অথেনটিক বিউটি' : 'Authentic Beauty'}
                    </span>
                    <h2 className="font-display text-lg sm:text-xl lg:text-2xl font-bold leading-tight mt-0.5">
                      {isBn ? 'স্কিনকেয়ার' : 'SKINCARE'}
                    </h2>
                    <p className="text-[11px] opacity-70 mt-0.5 hidden sm:block truncate">
                      {isBn ? 'সিরাম, ফেসওয়াশ, ময়েশ্চারাইজার ও সানস্ক্রিন' : 'Serum, Cleanser, Moisturizer & SPF'}
                    </p>
                  </div>
                  <img
                    src={STORE_IMAGES.serum}
                    alt={isBn ? 'স্কিনকেয়ার কালেকশন' : 'Skincare Collection'}
                    className="w-12 h-14 sm:w-14 sm:h-16 rounded-lg object-cover shrink-0 group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              </button>

              {beautyConfig.headerConfig.enabled && (
                <button
                  type="button"
                  onClick={() => handleHeaderSelectSection('beauty_parlour')}
                  className="group relative overflow-hidden rounded-xl p-3 sm:p-4 text-left border border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA]/85 dark:bg-[#1A1918] hover:border-[#C86D7E] dark:hover:border-[#C98A94] transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-[11px] font-semibold text-[#C86D7E] dark:text-[#D8A0A8] tracking-wide">
                        {isBn
                          ? beautyConfig.headerConfig.badgeBn || 'ইন-পার্লার অ্যাপয়েন্টমেন্ট'
                          : beautyConfig.headerConfig.badgeEn || 'In-Parlour Sanctuary'}
                      </span>
                      <h2 className="font-display text-lg sm:text-xl lg:text-2xl font-bold leading-tight mt-0.5">
                        {isBn
                          ? beautyConfig.headerConfig.labelBn || 'বিউটি পার্লার'
                          : beautyConfig.headerConfig.labelEn || 'BEAUTY PARLOUR'}
                      </h2>
                      <p className="text-[11px] opacity-70 mt-0.5 hidden sm:block truncate">
                        {isBn
                          ? beautyConfig.headerConfig.subtitleBn || 'হেয়ার, ফেশিয়াল, ব্রাইডাল, নেলস ও মেনিকিউর'
                          : beautyConfig.headerConfig.subtitleEn || 'Hair, Facial, Bridal Couture & Nails'}
                      </p>
                    </div>
                    <img
                      src={beautyConfig.headerConfig.coverImage}
                      alt={
                        isBn
                          ? beautyConfig.headerConfig.labelBn || 'বিউটি পার্লার'
                          : beautyConfig.headerConfig.labelEn || 'ALVINA Beauty Parlour'
                      }
                      className="w-12 h-14 sm:w-14 sm:h-16 rounded-lg object-cover shrink-0 group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                </button>
              )}
            </div>

            {/* Division-Isolated Circular Category Icons */}
            <div className="mt-4 flex items-center gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar pb-2">
              {divisionCircularCategories.map((cat) => {
                const isSelected = activeCategory === cat.category;
                const label = isBn ? cat.label : cat.labelEn;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat.category);
                      scrollToCatalog();
                    }}
                    className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer"
                  >
                    <div
                      className={`w-13 h-13 sm:w-15 sm:h-15 rounded-full p-0.5 border-2 transition-transform duration-300 group-hover:scale-105 ${
                        isSelected ? 'border-[#C86D7E] dark:border-[#C98A94]' : 'border-[#E6E1D8] dark:border-[#2C2926]'
                      }`}
                    >
                      <img src={cat.image} alt={label} className="w-full h-full rounded-full object-cover object-top" />
                    </div>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        isSelected ? 'text-[#C86D7E] dark:text-[#D8A0A8] font-semibold' : 'opacity-80'
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Dedicated Hero Section (Overlay CTAs positioned near bottom of hero visual, NO Featured Header Banners Across ALVINA) */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-8 overflow-hidden">
            {isHeroVisibleBySchedule && (() => {
              const focalClass =
                heroCfg?.focalPoint === 'top'
                  ? 'object-top'
                  : heroCfg?.focalPoint === 'bottom'
                  ? 'object-bottom'
                  : 'object-center';
              const alignClass =
                heroCfg?.textAlign === 'center'
                  ? 'text-center items-center'
                  : heroCfg?.textAlign === 'right'
                  ? 'text-right items-end'
                  : 'text-left items-start';
              const desktopH = heroCfg?.desktopHeightPx || 540;
              const mobileH = heroCfg?.mobileHeightPx || 420;
              const desktopHeightClass =
                desktopH >= 600
                  ? 'lg:min-h-[600px]'
                  : desktopH >= 520
                  ? 'lg:min-h-[520px]'
                  : desktopH <= 420
                  ? 'lg:min-h-[400px]'
                  : 'lg:min-h-[480px]';
              const mobileHeightClass =
                mobileH >= 480
                  ? 'min-h-[460px]'
                  : mobileH <= 340
                  ? 'min-h-[320px]'
                  : 'min-h-[400px]';
              const heroDesktopImg =
                currentDivision === 'skincare'
                  ? resolveBannerImage(activeHeroBanner?.imageUrl, STORE_IMAGES.serum)
                  : resolveBannerImage(activeHeroBanner?.imageUrl || heroCfg?.desktopImage, STORE_IMAGES.hero);
              const heroMobileImg =
                currentDivision === 'skincare'
                  ? resolveBannerImage(activeHeroBanner?.imageUrl, STORE_IMAGES.serum)
                  : resolveBannerImage(activeHeroBanner?.imageUrl || heroCfg?.mobileImage || heroCfg?.desktopImage, STORE_IMAGES.hero);

              const heroHeadline =
                currentDivision === 'skincare'
                  ? activeHeroBanner?.title ||
                    (isBn ? 'বিশুদ্ধ বোটানিক্যাল স্কিনকেয়ার রুটিন' : 'Pure Botanical Skincare Rituals')
                  : activeHeroBanner?.title ||
                    (isBn ? 'অভিজাত ড্রেস ও উৎসব কালেকশন' : heroCfg?.headline || 'Timeless Dresses & Festive Couture');

              const heroDescription =
                currentDivision === 'skincare'
                  ? activeHeroBanner?.subtitle ||
                    (isBn
                      ? 'ডার্মাটোলজিক্যালি টেস্টেড নিয়াসিনামাইড সিরাম, জেন্টল ফেসওয়াশ, সেরামাইড ময়েশ্চারাইজার ও SPF 50+ সানস্ক্রিন।'
                      : 'Dermatologist-tested niacinamide serums, amino cleansers, ceramide barrier moisturizers & daily SPF.')
                  : activeHeroBanner?.subtitle ||
                    (isBn
                      ? 'হ্যান্ডলুম মসলিন শাড়ি, আরামদায়ক সুতি কুর্তি, আনারকলি ও স্মার্ট কো-অর্ড সেট—সরাসরি অর্ডার ও দ্রুত ডেলিভারি।'
                      : heroCfg?.description ||
                        'Handloom muslin sharees, breathable cotton kurtis, embroidered anarkalis & linen co-ords crafted for effortless elegance.');

              return (
                <div
                  key={`hero-banner-${currentDivision}-${activeHeroBanner?.id || 'default'}`}
                  className={`alvina-banner-slide-in relative rounded-2xl overflow-hidden border border-[#E6E1D8] dark:border-[#2C2926] bg-[#141413] ${mobileHeightClass} ${desktopHeightClass} flex flex-col justify-end`}
                >
                  <img
                    src={heroDesktopImg}
                    alt={heroHeadline}
                    className={`hidden sm:block absolute inset-0 w-full h-full object-cover ${focalClass}`}
                  />
                  <img
                    src={heroMobileImg}
                    alt={heroHeadline}
                    className={`sm:hidden absolute inset-0 w-full h-full object-cover ${focalClass}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/15" />

                  <div className={`relative z-10 p-6 sm:p-10 flex flex-col justify-end gap-3 text-white ${alignClass}`}>
                    <span className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#F5C2CB]">
                      {activeHeroBanner?.badgeText ||
                        (currentDivision === 'skincare'
                          ? isBn
                            ? 'ALVINA বোটানিকস · স্কিনকেয়ার'
                            : 'ALVINA BOTANICS · SKINCARE'
                          : isBn
                          ? 'ALVINA এটেলিয়ার · ড্রেস'
                          : 'ALVINA ATELIER · DRESS')}
                    </span>
                    <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight max-w-2xl text-balance">
                      {heroHeadline}
                    </h1>
                    <p className="text-xs sm:text-sm text-white/85 max-w-xl leading-relaxed">
                      {heroDescription}
                    </p>

                    {/* Overlay Action Buttons near bottom of Hero Visual */}
                    <div className="mt-2 pt-1 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => scrollToCatalog()}
                        className="px-5 py-2.5 rounded-full bg-white text-[#171717] hover:bg-[#FAF8F4] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-md transition-transform active:scale-[0.98] cursor-pointer"
                      >
                        <span>
                          {currentDivision === 'skincare'
                            ? isBn ? 'স্কিনকেয়ার দেখুন' : 'Shop Skincare'
                            : isBn ? 'এখনই কিনুন' : heroCfg?.ctaLabel || 'Shop Now'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      {(heroCfg?.showOverlayLinks !== false) && (
                        <>
                          <button
                            type="button"
                            onClick={() => setOffersModalMode('public')}
                            className="px-4 py-2.5 rounded-full bg-[#C86D7E] hover:bg-[#B35869] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                          >
                            <Tag className="w-3.5 h-3.5" />
                            {isBn ? 'ডিসকাউন্ট অফার' : 'Discount Offers'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isLoggedIn) {
                                setOffersModalMode('member');
                              } else {
                                setPendingOfferAfterLogin(memberOffers[0]);
                                setAccountTab('overview');
                                setAccountOpen(true);
                              }
                            }}
                            className="px-4 py-2.5 rounded-full border border-white/60 bg-black/35 backdrop-blur-sm text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-black/55 transition-colors cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5 text-[#F5C2CB]" />
                            {isBn ? 'মেম্বার অফার' : 'Member Offers'}
                          </button>
                          {currentDivision === 'dress' && (
                            <button
                              type="button"
                              onClick={() => {
                                resetCatalogFilters('all');
                                scrollToCatalog();
                              }}
                              className="px-4 py-2.5 rounded-full border border-white/45 bg-white/15 backdrop-blur-sm text-white text-xs sm:text-sm font-semibold hover:bg-white/25 transition-colors cursor-pointer"
                            >
                              {isBn ? 'সব ড্রেস দেখুন' : 'Shop Dresses'}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Dress Categories Showcase Grid Directly Below Hero */}
            {currentDivision === 'dress' && (gridCfg?.enabled !== false) && (() => {
              const dressCats = CIRCULAR_CATEGORIES.filter((c) => c.department === 'dress');
              const colsClass =
                gridCfg?.columns === 2
                  ? 'grid-cols-2'
                  : gridCfg?.columns === 3
                  ? 'grid-cols-2 sm:grid-cols-3'
                  : gridCfg?.columns === 5
                  ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                  : gridCfg?.columns === 6
                  ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
                  : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';
              const ratioClass =
                gridCfg?.aspectRatio === '1:1'
                  ? 'aspect-square'
                  : gridCfg?.aspectRatio === '4:3'
                  ? 'aspect-[4/3]'
                  : 'aspect-[3/4]';
              const fitClass =
                gridCfg?.objectFit === 'contain'
                  ? 'object-contain p-2 bg-[#FAF8F4] dark:bg-[#22201E]'
                  : 'object-cover object-top';
              const sizePresetClass =
                gridCfg?.cardSizePreset === 'small'
                  ? 'max-h-[210px]'
                  : gridCfg?.cardSizePreset === 'large'
                  ? 'min-h-[260px]'
                  : gridCfg?.cardSizePreset === 'custom' && (gridCfg?.customHeightPx || 240) < 210
                  ? 'max-h-[210px]'
                  : '';
              const cardStyleClass =
                gridCfg?.cardStyle === 'minimal'
                  ? 'border-transparent bg-transparent'
                  : gridCfg?.cardStyle === 'elevated'
                  ? 'border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1A1918] shadow-md hover:shadow-xl'
                  : 'border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1A1918] hover:border-[#C86D7E]';

              return (
                <div className="mt-8">
                  <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
                    <div>
                      <h2 className="font-display text-xl sm:text-2xl font-bold">
                        {isBn ? 'ড্রেস ক্যাটাগরি সমূহ' : gridCfg?.heading || 'Dress Categories'}
                      </h2>
                      <p className="text-xs opacity-70 mt-0.5">
                        {isBn
                          ? 'পছন্দের সিলুয়েট ও ফেব্রিক অনুযায়ী কালেকশন দেখুন'
                          : gridCfg?.subheading || 'Explore handcrafted boutique styles curated by silhouette & fabric'}
                      </p>
                    </div>
                  </div>

                  <div className={`grid ${colsClass} gap-3 sm:gap-4`}>
                    {dressCats.map((cat) => {
                      const catCount = divisionCatalog.filter((p) => p.category === cat.category).length;
                      const catLabel = isBn ? cat.label : cat.labelEn;
                      const isOverlay = gridCfg?.labelPosition === 'overlay';
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setActiveCategory(cat.category);
                            setVisibleLimit(12);
                            scrollToCatalog();
                          }}
                          className={`group rounded-2xl border overflow-hidden text-left transition-all cursor-pointer ${cardStyleClass}`}
                        >
                          <div className={`relative w-full ${ratioClass} ${sizePresetClass} overflow-hidden bg-[#F5F2EA] dark:bg-[#22201E]`}>
                            <img
                              src={cat.image}
                              alt={catLabel}
                              className={`w-full h-full ${fitClass} group-hover:scale-105 transition-transform duration-500`}
                            />
                            {isOverlay && (
                              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/75 via-black/35 to-transparent text-white">
                                <p className="text-xs sm:text-sm font-bold">{catLabel}</p>
                                {catCount > 0 && (
                                  <p className="text-[10px] opacity-85 tabular-nums">
                                    {isBn ? `${catCount}টি ডিজাইন` : `${catCount} styles`}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                          {!isOverlay && (
                            <div className="p-2.5 sm:p-3 flex items-center justify-between gap-2">
                              <span className="text-xs sm:text-sm font-semibold truncate group-hover:text-[#C86D7E] transition-colors">
                                {catLabel}
                              </span>
                              {catCount > 0 && (
                                <span className="text-[11px] opacity-60 tabular-nums shrink-0">
                                  {catCount}
                                </span>
                              )}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Division-Scoped Offer Strip Cards (Real Active Campaigns) */}
            {divisionOffers.length > 0 && (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 overflow-hidden">
                {divisionOffers.slice(0, 4).map((offer, idx) => (
                  <button
                    key={`${offer.id}-${currentDivision}`}
                    type="button"
                    style={{ animationDelay: `${idx * 65}ms` }}
                    onClick={() => handleApplyOffer(offer)}
                    className="alvina-banner-slide-in p-3.5 rounded-xl border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1A1918] text-left hover:border-[#C86D7E] dark:hover:border-[#C98A94] transition-colors flex flex-col justify-between gap-1.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#C86D7E] dark:text-[#D8A0A8] flex items-center gap-1">
                        {offer.type === 'member' ? <Lock className="w-3 h-3" /> : <Tag className="w-3 h-3" />}
                        {offer.badge}
                      </span>
                      {offer.couponCode && <span className="text-[10px] font-mono opacity-65">{offer.couponCode}</span>}
                    </div>
                    <p className="text-xs font-bold leading-snug">{offer.title}</p>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* 3D Shop The Look Carousel (Dress Page Only) */}
          {currentDivision === 'dress' && lookbookSettings.enabled && (
            <AlvinaShopTheLook
              onOpenProduct={(prodId) => {
                const found = catalog.find((c) => c.id === prodId);
                if (found) {
                  setActiveDept(found.department);
                  pushDivisionUrl(found.department);
                  setSelectedProduct(found);
                }
              }}
            />
          )}

          {/* Division-Isolated Product Catalog Grid */}
          <section ref={catalogSectionRef} className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
            {selectedOfferBanner && (
              <div className="mb-6 p-4 rounded-xl bg-[#D8A0A8]/20 border border-[#D8A0A8] flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">{selectedOfferBanner.title}</p>
                  <p className="text-xs opacity-80">{selectedOfferBanner.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOfferBanner(null);
                    setActiveOccasion('all');
                  }}
                  aria-label={isBn ? 'ফিল্টার সরান' : 'Clear filter'}
                  className="p-1.5 rounded-full hover:bg-black/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {currentDivision === 'skincare' && reorderProduct && localizedReorder && (
              <div className="mb-6 p-4 rounded-xl bg-[#F5F2EA] dark:bg-[#1C1B1A] border border-[#E8E6E3] dark:border-[#2E2C29] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <RefreshCw className="w-5 h-5 text-[#F43F70] shrink-0" />
                  <p className="text-xs font-bold">
                    {isBn
                      ? `আপনার আগের কেনা “${localizedReorder.name}” কি আবার অর্ডার করতে চান?`
                      : `Reorder "${localizedReorder.name}"?`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleBuyNow(reorderProduct, reorderProduct.sizes[0] || 'Free Size')}
                    className="px-3.5 py-1.5 rounded-full bg-[#F43F70] text-white text-xs font-semibold"
                  >
                    {isBn ? 'রি-অর্ডার' : 'Reorder'}
                  </button>
                  <button
                    type="button"
                    onClick={() => dismissSkincareReminder(reorderProduct.id)}
                    className="text-xs opacity-65 hover:underline"
                  >
                    {isBn ? 'বাদ দিন' : 'Dismiss'}
                  </button>
                </div>
              </div>
            )}

            {/* Catalog Header + Strict Division Switcher */}
            <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold">
                  {currentDivision === 'skincare'
                    ? isBn
                      ? 'স্কিনকেয়ার ও বিউটি'
                      : 'Skincare & Beauty'
                    : isBn
                    ? 'ড্রেস ও ফ্যাশন'
                    : 'Dress & Fashion'}
                </h2>
                <p className="text-xs opacity-65 mt-0.5 tabular-nums">
                  {isBn ? `${filteredProducts.length}টি পণ্য` : `Showing ${filteredProducts.length} items`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {currentDivision === 'skincare' && (
                  <button
                    type="button"
                    onClick={() => setCompareOpen(true)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 border tabular-nums ${
                      compareSkincareIds.length > 0
                        ? 'bg-[#C86D7E] text-white border-[#C86D7E]'
                        : 'bg-[#FAF8F4] dark:bg-[#22201E] border-[#E6E1D8] dark:border-[#2C2926] hover:border-[#C86D7E]'
                    }`}
                  >
                    <GitCompareArrows className="w-3.5 h-3.5" />
                    <span>{isBn ? `তুলনা (${compareSkincareIds.length})` : `Compare (${compareSkincareIds.length})`}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleHeaderSelectSection('dress')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    currentDivision === 'dress'
                      ? 'bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717]'
                      : 'bg-[#F5F2EA] dark:bg-[#22201E] hover:bg-[#E8E6E3]'
                  }`}
                >
                  {isBn ? 'ড্রেস' : 'Dress'}
                </button>
                <button
                  type="button"
                  onClick={() => handleHeaderSelectSection('skincare')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    currentDivision === 'skincare'
                      ? 'bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717]'
                      : 'bg-[#F5F2EA] dark:bg-[#22201E] hover:bg-[#E8E6E3]'
                  }`}
                >
                  {isBn ? 'স্কিনকেয়ার' : 'Skincare'}
                </button>
                {beautyConfig.headerConfig.enabled && (
                  <button
                    type="button"
                    onClick={() => handleHeaderSelectSection('beauty_parlour')}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer bg-[#F5F2EA] dark:bg-[#22201E] hover:bg-[#C86D7E] hover:text-white"
                  >
                    {isBn ? 'বিউটি পার্লার' : 'Beauty Parlour'}
                  </button>
                )}
              </div>
            </div>

            {/* Subcategories Row */}
            {subcategories.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-2">
                {subcategories.map((sub) => {
                  const isAllSub = sub.id === 'all-dress' || sub.id === 'all-skincare';
                  const active = isAllSub ? activeCategory === 'all' : activeCategory === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setActiveCategory(isAllSub ? 'all' : sub.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] border-[#171717]'
                          : 'border-[#E8E6E3] dark:border-[#2E2C29] hover:border-[#B8A99A]'
                      }`}
                    >
                      {isBn ? sub.label : sub.labelEn}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Search, Price Range, Size, Color, Stock & Sort Filter Controls */}
            <div className="mb-4 p-3.5 rounded-2xl border border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA]/65 dark:bg-[#1A1918] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                <div className="lg:col-span-2 relative flex items-center">
                  <Search className="w-3.5 h-3.5 opacity-50 absolute left-3 pointer-events-none" />
                  <input
                    type="search"
                    value={catalogSearch}
                    onChange={(e) => {
                      setCatalogSearch(e.target.value);
                      setVisibleLimit(12);
                    }}
                    placeholder={
                      currentDivision === 'skincare'
                        ? isBn ? 'সিরাম, সানস্ক্রিন বা SKU খুঁজুন...' : 'Search serum, SPF, SKU...'
                        : isBn ? 'ড্রেস, কাপড় বা SKU খুঁজুন...' : 'Search dress, fabric, SKU...'
                    }
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#E6E1D8] dark:border-[#2C2926] bg-white dark:bg-[#141413] text-xs outline-none focus:border-[#C86D7E]"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    value={priceMin}
                    onChange={(e) => {
                      setPriceMin(e.target.value);
                      setVisibleLimit(12);
                    }}
                    placeholder={isBn ? 'সর্বনিম্ন ৳' : 'Min ৳'}
                    aria-label="Minimum price"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#E6E1D8] dark:border-[#2C2926] bg-white dark:bg-[#141413] text-xs tabular-nums outline-none"
                  />
                  <span className="text-xs opacity-45">–</span>
                  <input
                    type="number"
                    min={0}
                    value={priceMax}
                    onChange={(e) => {
                      setPriceMax(e.target.value);
                      setVisibleLimit(12);
                    }}
                    placeholder={isBn ? 'সর্বোচ্চ ৳' : 'Max ৳'}
                    aria-label="Maximum price"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#E6E1D8] dark:border-[#2C2926] bg-white dark:bg-[#141413] text-xs tabular-nums outline-none"
                  />
                </div>

                <select
                  value={selectedSizeFilter}
                  onChange={(e) => {
                    setSelectedSizeFilter(e.target.value);
                    setVisibleLimit(12);
                  }}
                  aria-label="Filter by size"
                  className="px-2.5 py-1.5 rounded-lg border border-[#E6E1D8] dark:border-[#2C2926] bg-white dark:bg-[#141413] text-xs outline-none"
                >
                  <option value="all">{isBn ? 'সকল সাইজ' : 'All Sizes'}</option>
                  {availableSizes.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedColorFilter}
                  onChange={(e) => {
                    setSelectedColorFilter(e.target.value);
                    setVisibleLimit(12);
                  }}
                  aria-label="Filter by color"
                  className="px-2.5 py-1.5 rounded-lg border border-[#E6E1D8] dark:border-[#2C2926] bg-white dark:bg-[#141413] text-xs outline-none"
                >
                  <option value="all">{isBn ? 'সকল রঙ' : 'All Colours'}</option>
                  {availableColors.map((clr) => (
                    <option key={clr} value={clr}>
                      {clr}
                    </option>
                  ))}
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Sort products"
                  className="px-2.5 py-1.5 rounded-lg border border-[#E6E1D8] dark:border-[#2C2926] bg-white dark:bg-[#141413] text-xs font-medium outline-none"
                >
                  <option value="newest">{isBn ? 'নতুন আগে (Newest)' : 'Sort: Newest'}</option>
                  <option value="popularity">{isBn ? 'জনপ্রিয় আগে' : 'Sort: Popularity'}</option>
                  <option value="price-asc">{isBn ? 'কম দাম থেকে বেশি' : 'Price: Low to High'}</option>
                  <option value="price-desc">{isBn ? 'বেশি দাম থেকে কম' : 'Price: High to Low'}</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => {
                      setInStockOnly(e.target.checked);
                      setVisibleLimit(12);
                    }}
                    className="accent-[#C86D7E] rounded"
                  />
                  <span className="font-medium">
                    {isBn ? 'শুধুমাত্র স্টকে থাকা পণ্য দেখান' : 'In-stock items only'}
                  </span>
                </label>

                {(activeCategory !== 'all' ||
                  activeOccasion !== 'all' ||
                  catalogSearch ||
                  priceMin ||
                  priceMax ||
                  selectedSizeFilter !== 'all' ||
                  selectedColorFilter !== 'all' ||
                  inStockOnly) && (
                  <button
                    type="button"
                    onClick={() => resetCatalogFilters('all')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C86D7E] hover:underline cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    {isBn ? 'ফিল্টার রিসেট করুন' : 'Reset all filters'}
                  </button>
                )}
              </div>
            </div>

            {/* Occasion Filter Bar */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-5 border-b border-[#E8E6E3] dark:border-[#2E2C29]">
              <span className="text-xs font-semibold opacity-65 shrink-0 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#C86D7E]" />
                {isBn ? 'উপলক্ষ:' : 'Occasion:'}
              </span>
              {OCCASION_FILTERS.map((occ) => (
                <button
                  key={occ.id}
                  type="button"
                  onClick={() => {
                    setActiveOccasion(occ.id);
                    setVisibleLimit(12);
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    activeOccasion === occ.id
                      ? 'bg-[#C86D7E] dark:bg-[#B87681] text-white'
                      : 'bg-[#F5F2EA]/85 dark:bg-[#1E1D1B] hover:bg-[#E6E1D8] dark:hover:bg-[#2A2724]'
                  }`}
                >
                  {isBn ? occ.labelBn : occ.labelEn}
                </button>
              ))}
            </div>

            {/* Grid + Load More Pagination */}
            {filteredProducts.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm opacity-70">
                  {isBn ? 'এই ফিল্টারে কোনো পণ্য পাওয়া যায়নি।' : 'No products match these filters.'}
                </p>
                <button
                  type="button"
                  onClick={() => resetCatalogFilters('all')}
                  className="mt-3 px-4 py-2 rounded-full bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-xs font-semibold cursor-pointer"
                >
                  {currentDivision === 'skincare'
                    ? isBn
                      ? 'সব স্কিনকেয়ার দেখুন'
                      : 'View All Skincare'
                    : isBn
                    ? 'সব ড্রেস দেখুন'
                    : 'View All Dresses'}
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
                  {paginatedProducts.map((item) => (
                    <AlvinaProductCard
                      key={item.id}
                      product={item}
                      onOpenDetails={(p) => {
                        if (p.isMembersOnly && !isLoggedIn) {
                          setPendingOfferAfterLogin(activeOffers[0]);
                          setAccountTab('overview');
                          setAccountOpen(true);
                        } else {
                          setSelectedProduct(p);
                        }
                      }}
                      onBuyNow={(p, sz) => handleBuyNow(p, sz)}
                    />
                  ))}
                </div>
                {filteredProducts.length > paginatedProducts.length && (
                  <div className="mt-8 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((n) => n + 12)}
                      className="px-6 py-2.5 rounded-full border border-[#171717] dark:border-[#F5F2EA] text-xs font-semibold hover:bg-[#171717] hover:text-white dark:hover:bg-[#F5F2EA] dark:hover:text-[#171717] transition-colors cursor-pointer tabular-nums"
                    >
                      {isBn
                        ? `আরও দেখুন (${filteredProducts.length - paginatedProducts.length}টি বাকি)`
                        : `Load More (${filteredProducts.length - paginatedProducts.length} remaining)`}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Dynamic Published Website CMS Sections */}
          {publishedDynamicSections.length > 0 && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-8 space-y-8">
              {publishedDynamicSections.map((sec) => {
                const secTitle = isBn && sec.banglaTitle ? sec.banglaTitle : sec.title;
                if (sec.type === 'banner' || sec.type === 'promo_section') {
                  const hasRealPromo = sec.type !== 'promo_section' || maxCampaignDiscountPercent > 0;
                  if (!hasRealPromo && !sec.promotionalText && !sec.content && !sec.customHtml) return null;
                  return (
                    <section
                      key={sec.id}
                      className="rounded-2xl overflow-hidden border border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA] dark:bg-[#1A1918] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6"
                    >
                      <div className="space-y-2 max-w-xl">
                        {sec.type === 'promo_section' && maxCampaignDiscountPercent > 0 && (
                          <span className="inline-block px-2.5 py-0.5 rounded bg-[#C86D7E] text-white text-[11px] font-bold">
                            {isBn ? `সর্বোচ্চ ${maxCampaignDiscountPercent}% ছাড়` : `Up to ${maxCampaignDiscountPercent}% Off`}
                          </span>
                        )}
                        <h3 className="font-display text-2xl font-bold">{secTitle}</h3>
                        {(sec.subtitle || sec.promotionalText || sec.content || sec.customHtml) && (
                          <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
                            {sec.subtitle || sec.promotionalText || sec.content || sec.customHtml}
                          </p>
                        )}
                        {sec.ctaLabel && (
                          <button
                            type="button"
                            onClick={() => scrollToCatalog()}
                            className="mt-2 px-4 py-2 rounded-full bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-xs font-semibold cursor-pointer"
                          >
                            {sec.ctaLabel}
                          </button>
                        )}
                      </div>
                      {sec.bannerImage && (
                        <img
                          src={sec.bannerImage}
                          alt={secTitle}
                          className="w-full md:w-72 h-44 rounded-xl object-cover shrink-0"
                        />
                      )}
                    </section>
                  );
                }

                if (sec.type === 'image_text' || sec.type === 'info_about' || sec.type === 'custom_content') {
                  return (
                    <section
                      key={sec.id}
                      className="rounded-2xl border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1A1918] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
                    >
                      <div className={sec.bannerImage ? 'md:col-span-7 space-y-2' : 'md:col-span-12 space-y-2'}>
                        <h3 className="font-display text-xl sm:text-2xl font-bold">{secTitle}</h3>
                        {sec.subtitle && <p className="text-xs font-semibold text-[#C86D7E]">{sec.subtitle}</p>}
                        {(sec.content || sec.customHtml || sec.promotionalText) && (
                          <p className="text-xs sm:text-sm opacity-80 leading-relaxed whitespace-pre-line">
                            {sec.content || sec.customHtml || sec.promotionalText}
                          </p>
                        )}
                        {sec.ctaLabel && (
                          <button
                            type="button"
                            onClick={() => scrollToCatalog()}
                            className="mt-2 px-4 py-2 rounded-full bg-[#C86D7E] text-white text-xs font-semibold cursor-pointer"
                          >
                            {sec.ctaLabel}
                          </button>
                        )}
                      </div>
                      {sec.bannerImage && (
                        <div className="md:col-span-5">
                          <img
                            src={sec.bannerImage}
                            alt={secTitle}
                            className="w-full h-52 rounded-xl object-cover"
                          />
                        </div>
                      )}
                    </section>
                  );
                }

                if (sec.type === 'product_collection' || sec.type === 'product_carousel') {
                  const items = divisionCatalog
                    .filter((p) => !sec.categoryFilter || p.category === sec.categoryFilter)
                    .slice(0, sec.maxItems || 4);
                  if (items.length === 0) return null;
                  return (
                    <section key={sec.id}>
                      <div className="flex items-end justify-between gap-2 mb-4">
                        <div>
                          <h3 className="font-display text-xl sm:text-2xl font-bold">{secTitle}</h3>
                          {sec.subtitle && <p className="text-xs opacity-70">{sec.subtitle}</p>}
                        </div>
                      </div>
                      <div
                        className={
                          sec.type === 'product_carousel'
                            ? 'flex gap-4 overflow-x-auto no-scrollbar pb-2'
                            : 'grid grid-cols-2 md:grid-cols-4 gap-4'
                        }
                      >
                        {items.map((item) => (
                          <div key={item.id} className={sec.type === 'product_carousel' ? 'w-56 shrink-0' : ''}>
                            <AlvinaProductCard
                              product={item}
                              onOpenDetails={(p) => setSelectedProduct(p)}
                              onBuyNow={(p, sz) => handleBuyNow(p, sz)}
                            />
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                }

                if (sec.type === 'service_collection') {
                  const srvs = (liveBeautyServices || []).filter((s) => s.isActive).slice(0, sec.maxItems || 4);
                  if (srvs.length === 0) return null;
                  return (
                    <section key={sec.id}>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <div>
                          <h3 className="font-display text-xl sm:text-2xl font-bold">{secTitle}</h3>
                          {sec.subtitle && <p className="text-xs opacity-70">{sec.subtitle}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleHeaderSelectSection('beauty_parlour')}
                          className="text-xs font-semibold text-[#C86D7E] hover:underline cursor-pointer"
                        >
                          {isBn ? 'পার্লারে যান →' : 'Visit Beauty Parlour →'}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {srvs.map((srv) => (
                          <div
                            key={srv.id}
                            className="p-4 rounded-xl border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1A1918] flex flex-col justify-between gap-3"
                          >
                            <div>
                              {srv.images?.[0] && (
                                <img
                                  src={srv.images[0]}
                                  alt={isBn ? srv.nameBn : srv.nameEn}
                                  className="w-full aspect-[4/3] rounded-lg object-cover mb-2.5"
                                />
                              )}
                              <p className="text-xs font-bold line-clamp-1">{isBn ? srv.nameBn : srv.nameEn}</p>
                              <p className="text-[11px] opacity-70 line-clamp-2 mt-0.5">
                                {isBn ? srv.shortDescBn : srv.shortDescEn}
                              </p>
                            </div>
                            <div className="flex items-center justify-between pt-2 border-t border-[#E8E6E3] dark:border-[#2E2C29]">
                              <span className="text-xs font-bold text-[#C86D7E] tabular-nums">
                                ৳{Number(srv.price).toLocaleString()}
                              </span>
                              <button
                                type="button"
                                onClick={() => openBookingModal({ bookingType: 'service', serviceIds: [srv.id] })}
                                className="px-3 py-1 rounded-full bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-[11px] font-semibold cursor-pointer"
                              >
                                {isBn ? 'বুক করুন' : 'Book'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                }

                return null;
              })}
            </div>
          )}

          {/* Editable Storefront Benefits & Division Info Section */}
          {(benefitsList.length > 0 || infoBlock) && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-10 space-y-6">
              {benefitsList.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {benefitsList.map((ben) => {
                    const BenIcon =
                      ben.icon === 'truck'
                        ? Truck
                        : ben.icon === 'shield'
                        ? ShieldCheck
                        : ben.icon === 'rotate'
                        ? RotateCcw
                        : Sparkles;
                    return (
                      <div
                        key={ben.id}
                        className="p-4 rounded-xl border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1A1918] flex items-start gap-3"
                      >
                        <div className="p-2 rounded-lg bg-[#F5F2EA] dark:bg-[#24221F] text-[#C86D7E] shrink-0">
                          <BenIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold">{ben.title}</p>
                          <p className="text-[11px] opacity-70 mt-0.5 leading-snug">{ben.subtitle}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {infoBlock && (
                <div className="p-5 sm:p-6 rounded-2xl border border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA]/75 dark:bg-[#1A1918]">
                  <h3 className="font-display text-lg font-bold">{infoBlock.title}</h3>
                  <p className="mt-1.5 text-xs sm:text-sm opacity-80 leading-relaxed">{infoBlock.body}</p>
                </div>
              )}
            </section>
          )}

          {/* Division Recently Viewed */}
          {divisionRecentlyViewed.length > 0 && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-10">
              <h3 className="text-lg font-bold mb-4">{isBn ? 'সম্প্রতি দেখা পণ্য' : 'Recently Viewed'}</h3>
              <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-2">
                {divisionRecentlyViewed.map((item) => {
                  const loc = getLocalizedProduct(item, language);
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedProduct(item)}
                      className="w-36 shrink-0 cursor-pointer group"
                    >
                      <div className="aspect-[3/4] rounded-xl overflow-hidden bg-[#F5F2EA] dark:bg-[#1C1B1A] border border-[#E8E6E3] dark:border-[#2E2C29]">
                        <img
                          src={item.images[0]}
                          alt={loc.name}
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <p className="mt-1.5 text-xs font-semibold truncate">{loc.name}</p>
                      <p className="text-xs text-[#C86D7E] dark:text-[#D8A0A8] font-bold tabular-nums">
                        {formatTaka(item.price, language)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 3-Tab Customer Reviews (Dress / Skincare / Beauty Parlour) + Consented Customer Photos */}
          <section
            id="customer-reviews"
            className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-[#E6E1D8] dark:border-[#2C2926]"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
              <div>
                <p className="text-xs font-semibold text-[#C86D7E] dark:text-[#D8A0A8] uppercase tracking-wider">
                  {isBn ? 'গ্রাহক মতামত' : 'Verified Feedback'}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
                  {isBn ? 'ক্রেতা ও গ্রাহক রিভিউ' : 'Customer Reviews'}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-full p-1 bg-[#F5F2EA] dark:bg-[#1A1918] border border-[#E6E1D8] dark:border-[#2C2926]">
                  {(
                    [
                      { id: 'dress', labelEn: 'Dress', labelBn: 'ড্রেস' },
                      { id: 'skincare', labelEn: 'Skincare', labelBn: 'স্কিনকেয়ার' },
                      { id: 'beauty_parlour', labelEn: 'Beauty Parlour', labelBn: 'বিউটি পার্লার' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setReviewTab(tab.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        reviewTab === tab.id
                          ? 'bg-[#C86D7E] text-white shadow-sm'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      {isBn ? tab.labelBn : tab.labelEn}
                    </button>
                  ))}
                </div>

                {activeReviewsForTab.length > 0 && (
                  <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#F5F2EA] dark:bg-[#1A1918] border border-[#E6E1D8] dark:border-[#2C2926]">
                    <span className="text-xl font-bold tabular-nums">{avgStoreRating}</span>
                    <div className="flex text-amber-500">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${s <= Math.round(avgStoreRating) ? 'fill-amber-400' : 'opacity-25'}`}
                        />
                      ))}
                    </div>
                    <span className="text-xs opacity-70 tabular-nums">
                      ({activeReviewsForTab.length})
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7">
                {activeReviewsForTab.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-dashed border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA]/50 dark:bg-[#1A1918] text-center">
                    <Star className="w-8 h-8 text-amber-400 mx-auto mb-2 opacity-75" />
                    <p className="text-sm font-semibold">
                      {isBn ? 'এই বিভাগে এখনো কোনো রিভিউ জমা পড়েনি' : 'No customer reviews in this section yet'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {activeReviewsForTab.slice(0, 6).map((rev: any) => {
                      const prod =
                        reviewTab !== 'beauty_parlour'
                          ? catalog.find((c) => c.id === rev.productId)
                          : null;
                      const locProd = prod ? getLocalizedProduct(prod, language) : null;
                      const helpful = helpfulReviewIds.includes(rev.id);
                      const author = rev.authorName || rev.customerName || 'ALVINA Guest';
                      const photos: string[] = Array.isArray(rev.images)
                        ? rev.images
                        : Array.isArray(rev.customerImages)
                        ? rev.customerImages
                        : [];

                      return (
                        <article
                          key={rev.id}
                          className="p-4 rounded-xl border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1A1918] flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs font-bold truncate">{author}</span>
                                  {rev.verifiedPurchase && (
                                    <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded inline-flex items-center gap-0.5">
                                      <CheckCircle2 className="w-2.5 h-2.5" />
                                      {isBn ? 'যাচাইকৃত' : 'Verified'}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                  <div className="flex text-amber-500">
                                    {[1, 2, 3, 4, 5].map((s) => (
                                      <Star
                                        key={s}
                                        className={`w-3 h-3 ${s <= rev.rating ? 'fill-amber-400' : 'opacity-25'}`}
                                      />
                                    ))}
                                  </div>
                                  <span className="text-[10px] opacity-55">{formatDate(rev.createdAt, language)}</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleReviewHelpful(rev.id)}
                                className={`text-[10px] font-semibold px-2 py-1 rounded-md border inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer ${
                                  helpful
                                    ? 'border-[#171717] bg-[#171717] text-white dark:bg-[#F5F2EA] dark:text-[#171717]'
                                    : 'border-[#E8E6E3] dark:border-[#2E2C29] opacity-75 hover:opacity-100'
                                }`}
                              >
                                <ThumbsUp className="w-2.5 h-2.5" />
                                {helpful ? (isBn ? 'সহায়ক (১)' : 'Helpful (1)') : isBn ? 'সহায়ক' : 'Helpful'}
                              </button>
                            </div>
                            <p className="text-xs opacity-90 mt-2.5 leading-relaxed">{rev.comment}</p>
                            {photos.length > 0 && (
                              <div className="mt-2.5 flex flex-wrap gap-1.5">
                                {photos.map((photoUrl, pIdx) => (
                                  <button
                                    key={pIdx}
                                    type="button"
                                    onClick={() => setLightboxReviewPhoto(photoUrl)}
                                    className="w-12 h-12 rounded-lg overflow-hidden border border-[#E6E1D8] dark:border-[#2C2926] cursor-pointer hover:opacity-90"
                                  >
                                    <img
                                      src={photoUrl}
                                      alt={`Customer photo ${pIdx + 1}`}
                                      className="w-full h-full object-cover"
                                    />
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          {prod && locProd && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveDept(prod.department);
                                setSelectedProduct(prod);
                              }}
                              className="flex items-center gap-2 pt-2.5 border-t border-[#E8E6E3] dark:border-[#2E2C29] text-left group cursor-pointer"
                            >
                              <img
                                src={prod.images[0]}
                                alt={locProd.name}
                                className="w-8 h-10 rounded object-cover object-top shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-semibold truncate group-hover:text-[#C86D7E] transition-colors">
                                  {locProd.name}
                                </p>
                                <p className="text-[10px] opacity-60">
                                  {isBn ? 'পণ্য ও রিভিউ দেখুন →' : 'View product & reviews →'}
                                </p>
                              </div>
                            </button>
                          )}

                          {reviewTab === 'beauty_parlour' && rev.beautyServiceName && (
                            <div className="pt-2 border-t border-[#E8E6E3] dark:border-[#2E2C29] flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-[#C86D7E] truncate">{rev.beautyServiceName}</span>
                              <button
                                type="button"
                                onClick={() => handleHeaderCategoryFilter('beauty_parlour', 'all')}
                                className="opacity-70 hover:underline shrink-0 cursor-pointer"
                              >
                                {isBn ? 'পার্লার দেখুন →' : 'Visit Parlour →'}
                              </button>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSubmitHomeReview}
                className="lg:col-span-5 p-5 rounded-2xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-[#F5F2EA]/60 dark:bg-[#1A1917] space-y-3.5"
              >
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-[#C86D7E]" />
                  <h3 className="text-sm font-bold">{isBn ? 'আপনার রিভিউ লিখুন' : 'Write a Review'}</h3>
                </div>
                <div>
                  <label className="text-[11px] font-semibold opacity-75 block mb-1">
                    {isBn ? 'পণ্য নির্বাচন করুন' : 'Select Product'}
                  </label>
                  <select
                    value={revProductId}
                    onChange={(e) => setRevProductId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413] text-xs outline-none focus:border-[#C86D7E]"
                  >
                    {divisionCatalog.map((p) => (
                      <option key={p.id} value={p.id}>
                        {getLocalizedProduct(p, language).name}
                      </option>
                    ))}
                  </select>
                </div>

                {!isLoggedIn && (
                  <div>
                    <label className="text-[11px] font-semibold opacity-75 block mb-1">
                      {isBn ? 'আপনার নাম' : 'Your Name'}
                    </label>
                    <input
                      type="text"
                      required
                      value={revAuthorName}
                      onChange={(e) => setRevAuthorName(e.target.value)}
                      placeholder={isBn ? 'আপনার নাম লিখুন' : 'Enter your name'}
                      className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413] text-xs outline-none focus:border-[#C86D7E]"
                    />
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-semibold opacity-75 block mb-1">
                    {isBn ? 'রেটিং' : 'Rating'}
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setRevRating(s)}
                        aria-label={`${s} stars`}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                          revRating >= s
                            ? 'border-amber-400 bg-amber-400/15 text-amber-500'
                            : 'border-[#E8E6E3] dark:border-[#2E2C29] opacity-50'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${revRating >= s ? 'fill-amber-400' : ''}`} />
                      </button>
                    ))}
                    {userProfile?.displayName && (
                      <span className="ml-auto text-[11px] opacity-65 truncate">{userProfile.displayName}</span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold opacity-75 block mb-1">
                    {isBn ? 'আপনার মতামত' : 'Your Review'}
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder={
                      isBn
                        ? 'পোশাকের ফিট, কাপড়ের মান বা স্কিনকেয়ার অভিজ্ঞতা লিখুন...'
                        : 'Share fit, fabric quality, or skincare experience...'
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413] text-xs outline-none focus:border-[#C86D7E]"
                  />
                </div>

                {/* Optional Consented Customer Photo Upload */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-[#B8A99A] bg-white dark:bg-[#141413] text-[11px] font-semibold cursor-pointer hover:border-[#C86D7E]">
                      <Camera className="w-3.5 h-3.5 text-[#C86D7E]" />
                      <span>{isBn ? 'ছবি যুক্ত করুন (ঐচ্ছিক)' : 'Attach Photo (Optional)'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleReviewPhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {revPhotos.length > 0 && (
                      <span className="text-[11px] opacity-65 tabular-nums">{revPhotos.length}/3</span>
                    )}
                  </div>
                  {revPhotos.length > 0 && (
                    <>
                      <div className="flex gap-2">
                        {revPhotos.map((src, i) => (
                          <div key={i} className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#E6E1D8]">
                            <img src={src} alt="" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setRevPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                              aria-label="Remove review photo"
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center"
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
                            ? 'আমি এই রিভিউর সাথে আমার আপলোড করা ছবিটি পাবলিকলি প্রদর্শনের সম্মতি দিচ্ছি।'
                            : 'I consent to publicly display my uploaded photo with this review.'}
                        </span>
                      </label>
                    </>
                  )}
                </div>

                {revError && <p className="text-xs text-red-500 font-medium">{revError}</p>}

                <button
                  type="submit"
                  disabled={revSubmitting}
                  className="w-full py-2.5 rounded-lg bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-xs font-bold hover:bg-black active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer"
                >
                  {revSubmitting
                    ? isBn
                      ? 'জমা হচ্ছে...'
                      : 'Submitting...'
                    : isBn
                    ? 'রিভিউ জমা দিন'
                    : 'Submit Review'}
                </button>
              </form>
            </div>
          </section>
        </main>
        )}

        {(route !== 'landing' || activeLanding?.showFooter !== false) && (
          <AlvinaFooter onOpenInfo={(s) => setInfoSection(s)} />
        )}

        <AlvinaMobileBottomNav
          activeSection={mobileNavActive}
          onHome={() => {
            setMobileNavActive('home');
            onSetBeautyActive(false);
            setSelectedProduct(null);
            setRoute('homepage');
            setActiveDept('dress');
            setActiveCategory('all');
            pushDivisionUrl('dress');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onCategories={() => {
            setMobileNavActive('categories');
            onSetBeautyActive(false);
            setSelectedProduct(null);
            setRoute('homepage');
            window.setTimeout(() => {
              deptSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
            }, 60);
          }}
          onOffers={() => {
            setMobileNavActive('offers');
            setOffersModalMode('public');
          }}
          onCart={() => {
            setMobileNavActive('cart');
            setCartOpen(true);
          }}
          onAccount={() => {
            setMobileNavActive('account');
            setAccountTab('overview');
            setAccountOpen(true);
          }}
        />

        {/* Floating WhatsApp Support Button */}
        <a
          href={buildWhatsappLink(
            isBn ? 'হ্যালো ALVINA সাপোর্ট, একটি অর্ডার সম্পর্কে সাহায্য চাই।' : 'Hello ALVINA Support, I need assistance.'
          )}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp Support"
          className="fixed bottom-16 md:bottom-5 right-4 z-40 px-3.5 py-2.5 rounded-full bg-[#25D366] text-white text-xs font-bold shadow-lg flex items-center gap-1.5 hover:scale-105 transition-transform"
        >
          <MessageCircle className="w-4 h-4" />
          <span className="hidden sm:inline">{isBn ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
        </a>

        {/* Offline Indicator */}
        {!isOnline && (
          <div className="fixed bottom-16 md:bottom-4 left-4 z-40 px-3 py-1.5 rounded-lg bg-[#171717] text-white text-xs font-medium flex items-center gap-2 shadow-lg">
            <WifiOff className="w-3.5 h-3.5 text-[#F43F70]" />
            {isBn ? 'অফলাইন মোড — ক্যাশ ডেটা সক্রিয়' : 'Offline Mode — Cached Data Active'}
          </div>
        )}

        {/* Storefront Toast Notification */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-28 md:bottom-18 right-4 z-[90] max-w-xs px-4 py-2.5 rounded-xl bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-xs font-semibold shadow-xl"
          >
            {toastMessage}
          </div>
        )}

        {/* Offers Modal (Public / Member) */}
        {offersModalMode && (
          <div
            className="fixed inset-0 z-[120] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setOffersModalMode(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-white dark:bg-[#181716] rounded-2xl border border-[#E8E6E3] dark:border-[#2E2C29] max-h-[88vh] flex flex-col overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[#E8E6E3] dark:border-[#2E2C29] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Tag className="w-5 h-5 text-[#F43F70]" />
                  <h3 className="text-base sm:text-lg font-bold">
                    {offersModalMode === 'public'
                      ? isBn
                        ? 'ডিসকাউন্ট অফার'
                        : 'Discount Offers'
                      : isBn
                      ? 'এক্সক্লুসিভ মেম্বার অফার'
                      : 'Exclusive Member Offers'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setOffersModalMode(null)}
                  className="p-1.5 rounded-full hover:bg-[#F5F2EA] dark:hover:bg-[#262421]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="px-5 pt-3 flex gap-2 border-b border-[#E8E6E3] dark:border-[#2E2C29] pb-3">
                <button
                  type="button"
                  onClick={() => setOffersModalMode('public')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                    offersModalMode === 'public' ? 'bg-[#F43F70] text-white' : 'bg-[#F5F2EA] dark:bg-[#22201E]'
                  }`}
                >
                  {isBn ? `ডিসকাউন্ট অফার (${publicOffers.length})` : `Discounts (${publicOffers.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isLoggedIn) {
                      setOffersModalMode('member');
                    } else {
                      setPendingOfferAfterLogin(memberOffers[0]);
                      setOffersModalMode(null);
                      setAccountTab('overview');
                      setAccountOpen(true);
                    }
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                    offersModalMode === 'member' ? 'bg-[#F43F70] text-white' : 'bg-[#F5F2EA] dark:bg-[#22201E]'
                  }`}
                >
                  {!isLoggedIn && <Lock className="w-3 h-3" />}
                  {isBn ? `মেম্বার অফার (${memberOffers.length})` : `Member Offers (${memberOffers.length})`}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {(offersModalMode === 'public' ? publicOffers : memberOffers).map((offer) => (
                  <div
                    key={offer.id}
                    className="p-4 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-[#F5F2EA]/50 dark:bg-[#1E1D1B] flex flex-col sm:flex-row gap-4 justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold text-[#F43F70]">{offer.badge}</span>
                        {offer.discountLabel && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-600/15 text-emerald-700 dark:text-emerald-400">
                            {offer.discountLabel}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold">{offer.title}</h4>
                      <p className="text-xs opacity-75">{offer.subtitle}</p>
                      <div className="flex flex-wrap gap-3 text-[11px] opacity-70 pt-1">
                        {offer.minOrder && (
                          <span>
                            {isBn ? 'ন্যূনতম অর্ডার:' : 'Min. Order:'} {formatTaka(offer.minOrder, language)}
                          </span>
                        )}
                        <span>
                          {isBn ? 'মেয়াদ:' : 'Valid until:'} {formatDate(offer.expiresAt, language)}
                        </span>
                      </div>
                    </div>

                    <div className="flex sm:flex-col justify-between items-end gap-2 shrink-0">
                      {offer.couponCode && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(offer.couponCode || '');
                            showToast(
                              isBn ? `কুপন ${offer.couponCode} কপি হয়েছে!` : `Coupon ${offer.couponCode} copied!`
                            );
                          }}
                          className="px-3 py-1.5 rounded-lg border border-dashed border-[#B8A99A] text-xs font-mono font-bold inline-flex items-center gap-1.5"
                        >
                          <Copy className="w-3 h-3" />
                          {offer.couponCode}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleApplyOffer(offer)}
                        className="px-4 py-2 rounded-lg bg-[#F43F70] text-white text-xs font-semibold whitespace-nowrap"
                      >
                        {isBn ? 'অফার নিয়ে শপিং করুন →' : 'Shop with Offer →'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Drawers & Checkout/Account Modals (Product Details opens as full page above) */}

        <AlvinaCartDrawer
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          onProceedCheckout={(code, zone) => {
            setCheckoutCoupon(code);
            setCheckoutZone(zone || 'dhaka');
            setCartOpen(false);
            setCheckoutOpen(true);
          }}
        />

        <AlvinaCheckoutModal
          open={checkoutOpen}
          initialCoupon={checkoutCoupon}
          initialZone={checkoutZone}
          landingAttribution={landingAttribution}
          onOrderConfirmed={(confirmed) => {
            if (landingAttribution && onTrackLandingEvent) {
              const numericOrderId = Number(String(confirmed.id).replace(/\D/g, '')) || Date.now();
              onTrackLandingEvent({
                landingPageId: landingAttribution.landingPageId,
                slug: landingAttribution.landingPageSlug,
                eventType: 'purchase',
                variant: landingAttribution.abVariant,
                utmSource: landingAttribution.utmSource,
                utmCampaign: landingAttribution.utmCampaign,
                orderId: numericOrderId,
                orderNumber: confirmed.orderNumber,
                revenue: confirmed.total,
                visitorId: localStorage.getItem('alvina_landing_visitor_id') || `vis-${Date.now()}`,
                sessionId: sessionStorage.getItem('alvina_landing_session_id') || `ses-${Date.now()}`,
                device: typeof window !== 'undefined' && window.innerWidth < 640 ? 'mobile' : typeof window !== 'undefined' && window.innerWidth < 1024 ? 'tablet' : 'desktop',
                trafficSource: landingAttribution.utmSource ? 'Campaign' : 'Direct',
              });
            }
          }}
          onClose={() => setCheckoutOpen(false)}
          onOpenAccountCreate={() => {
            setAccountTab('overview');
            setAccountOpen(true);
          }}
          onViewOrders={() => {
            setAccountTab('orders');
            setAccountOpen(true);
          }}
        />

        <AlvinaAccountModal
          open={accountOpen}
          initialTab={accountTab}
          onClose={() => setAccountOpen(false)}
          onSelectProduct={(p) => {
            setAccountOpen(false);
            onSetBeautyActive(false);
            pushDivisionUrl(p.department);
            setActiveDept(p.department);
            setSelectedProduct(p);
          }}
          onReturnToPendingOffer={handleResumePendingOffer}
        />

        {isBookingModalOpen && (
          <BeautyBookingModal
            mode="modal"
            onOpenAccountBookings={() => {
              setAccountTab('beauty-bookings');
              setAccountOpen(true);
            }}
          />
        )}

        {/* Floating Skincare Compare Bar */}
        {!isBeautyActive && currentDivision === 'skincare' && compareSkincareIds.length > 0 && !selectedProduct && (
          <div className="fixed bottom-16 md:bottom-4 left-1/2 -translate-x-1/2 z-[110] w-[94%] max-w-3xl rounded-2xl bg-[#FFFFFF]/95 dark:bg-[#1A1918]/95 backdrop-blur-md border border-[#E6E1D8] dark:border-[#2C2926] shadow-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex items-center -space-x-2">
                {compareSkincareIds.map((cid) => {
                  const p = catalog.find((item) => item.id === cid && item.department === 'skincare');
                  if (!p) return null;
                  return (
                    <div key={cid} className="relative group">
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        className="w-9 h-9 rounded-lg object-cover border-2 border-[#FFFFFF] dark:border-[#1A1918]"
                      />
                      <button
                        type="button"
                        onClick={() => toggleCompareSkincare(cid)}
                        aria-label="Remove item"
                        className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#171717] text-white text-[9px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="text-xs min-w-0">
                <p className="font-bold truncate tabular-nums">
                  {isBn
                    ? `স্কিনকেয়ার তুলনা (${compareSkincareIds.length}/৪)`
                    : `Skincare Compare (${compareSkincareIds.length}/4)`}
                </p>
                <p className="text-[11px] opacity-65 truncate">
                  {compareSkincareIds.length < 2
                    ? isBn
                      ? 'পাশাপাশি তুলনা করতে আরও ১টি পণ্য যোগ করুন'
                      : 'Select at least 1 more item to compare'
                    : isBn
                    ? 'উপাদান, উপকারিতা ও দাম তুলনা করতে প্রস্তুত'
                    : 'Ready to compare ingredients, benefits & price'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearCompareSkincare}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium opacity-75 hover:opacity-100 hover:bg-[#F5F2EA] dark:hover:bg-[#262421] cursor-pointer"
              >
                {isBn ? 'মুছুন' : 'Clear'}
              </button>
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="px-4 py-1.5 rounded-lg bg-[#C86D7E] hover:bg-[#B35869] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <GitCompareArrows className="w-3.5 h-3.5" />
                <span>{isBn ? 'তুলনা দেখুন' : 'Compare Now'}</span>
              </button>
            </div>
          </div>
        )}

        <AlvinaSkincareCompareModal
          open={compareOpen}
          onClose={() => setCompareOpen(false)}
          onSelectProduct={(p) => {
            setCompareOpen(false);
            setSelectedProduct(p);
          }}
          onBuyNow={(p, sz) => {
            setCompareOpen(false);
            handleBuyNow(p, sz);
          }}
        />

        <AlvinaInfoModal section={infoSection} onClose={() => setInfoSection(null)} />

        {/* Consented Review Photo Lightbox */}
        {lightboxReviewPhoto && (
          <div
            className="fixed inset-0 z-[140] bg-black/85 flex items-center justify-center p-4"
            onClick={() => setLightboxReviewPhoto(null)}
          >
            <button
              type="button"
              onClick={() => setLightboxReviewPhoto(null)}
              aria-label="Close photo preview"
              className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxReviewPhoto}
              alt="Customer Review"
              className="max-h-[85vh] max-w-full rounded-xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}

        {/* Promotional Popup Modal (Website CMS Configurable) */}
        {popupOpen && popupCfg && (
          <div
            className="fixed inset-0 z-[135] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setPopupOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl overflow-hidden bg-white dark:bg-[#181716] border border-[#E6E1D8] dark:border-[#2C2926] shadow-2xl relative"
            >
              <button
                type="button"
                onClick={() => setPopupOpen(false)}
                aria-label="Close promotion popup"
                className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              {popupCfg.imageUrl && (
                <img
                  src={popupCfg.imageUrl}
                  alt={popupCfg.title}
                  className="w-full h-48 sm:h-56 object-cover"
                />
              )}
              <div className="p-5 sm:p-6 space-y-2.5 text-center">
                <h3 className="font-display text-xl sm:text-2xl font-bold">{popupCfg.title}</h3>
                {popupCfg.subtitle && <p className="text-xs font-semibold text-[#C86D7E]">{popupCfg.subtitle}</p>}
                {popupCfg.offerText && <p className="text-xs opacity-80 leading-relaxed">{popupCfg.offerText}</p>}
                <div className="pt-2 flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPopupOpen(false);
                      const link = popupCfg.ctaLink || '/dress';
                      if (link.includes('beauty')) handleHeaderSelectSection('beauty_parlour');
                      else if (link.includes('skincare')) handleHeaderSelectSection('skincare');
                      else {
                        selectDepartment('dress', 'catalog');
                      }
                    }}
                    className="px-6 py-2.5 rounded-full bg-[#C86D7E] hover:bg-[#B35869] text-white text-xs font-bold cursor-pointer"
                  >
                    {popupCfg.ctaLabel || (isBn ? 'এখনই দেখুন' : 'Shop Now')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const PublicStorefrontViewer: React.FC<PublicStorefrontViewerProps> = ({
  products,
  orders = [],
  landings = [],
  landingRedirects = [],
  landingForms = [],
  landingAbExperiments = [],
  beautyServices = [],
  coupons = [],
  reviews = [],
  dynamicCategories = [],
  sizeGuides = [],
  websiteCollections = [],
  promotionalBanners = [],
  offerCampaigns = [],
  bankMfsAccounts = [],
  homepageSections = INITIAL_HOMEPAGE_SECTIONS,
  shopLookConfig = INITIAL_SHOP_LOOK_CONFIG,
  membershipTiers = INITIAL_MEMBERSHIP_TIERS,
  loyaltyRules = INITIAL_LOYALTY_RULES,
  deliveryConfig = INITIAL_DELIVERY_CONFIG,
  paymentConfig = INITIAL_PAYMENT_CONFIG,
  productDisplayConfig = INITIAL_PRODUCT_DISPLAY_CONFIG,
  affiliateConfig = INITIAL_AFFILIATE_CONFIG,
  storeId,
  initialRoute = 'homepage',
  initialSlug,
  previewToken,
  initialSection,
  initialBeautyPath,
  allowDraftPreview = false,
  initialViewport = 'desktop',
  previewModeToggle = false,
  lang = 'en',
  onNotify,
  onSaveOrder,
  erpReturns = [],
  onReturnRequested,
  onCustomerRegistered,
  onCustomerUpdated,
  onReviewSubmitted,
  onCartSessionUpdated,
  onNewsletterSubscribed,
  onSaveWebsiteLead,
  onTrackLandingEvent,
  onClose,
}) => {
  void homepageSections;
  void membershipTiers;
  void affiliateConfig;

  const [isBeautyActive, setIsBeautyActive] = useState<boolean>(() => {
    if (initialSection === 'beauty_parlour') return true;
    if (initialBeautyPath && initialBeautyPath.startsWith('/beauty-parlour')) return true;
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/beauty-parlour')) return true;
    return false;
  });

  const initialDept: 'dress' | 'skincare' = useMemo(() => {
    if (initialSection === 'skincare') return 'skincare';
    if (initialSection === 'dress') return 'dress';
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/skincare')) return 'skincare';
    return 'dress';
  }, [initialSection]);

  useEffect(() => {
    if (initialSection === 'beauty_parlour') setIsBeautyActive(true);
    else if (initialSection === 'store' || initialSection === 'dress' || initialSection === 'skincare') {
      setIsBeautyActive(false);
    }
  }, [initialSection]);

  return (
    <AlvinaWebsiteProvider
      erpProducts={products}
      erpOrders={orders}
      erpReturns={erpReturns}
      erpCoupons={coupons}
      erpReviews={reviews}
      erpBankAccounts={bankMfsAccounts}
      erpOfferCampaigns={offerCampaigns}
      erpPromotionalBanners={promotionalBanners}
      erpDeliveryConfig={deliveryConfig}
      erpPaymentConfig={paymentConfig}
      erpShopLookConfig={shopLookConfig}
      erpLoyaltyRules={loyaltyRules}
      erpProductDisplayConfig={productDisplayConfig}
      initialLang={lang === 'bn' ? 'bn' : 'en'}
      storeId={storeId}
      onNotify={onNotify}
      onSaveOrder={onSaveOrder}
      onReturnRequested={onReturnRequested}
      onCustomerRegistered={onCustomerRegistered}
      onCustomerUpdated={onCustomerUpdated}
      onReviewSubmitted={onReviewSubmitted}
      onCartSessionUpdated={onCartSessionUpdated}
      onNewsletterSubscribed={onNewsletterSubscribed}
    >
      <BeautyParlourProvider
        isSectionActive={isBeautyActive}
        initialSubPath={initialBeautyPath}
        onEnterBeautyParlour={() => setIsBeautyActive(true)}
      >
        <AlvinaStorefrontInner
          initialViewport={initialViewport}
          previewModeToggle={previewModeToggle}
          initialRoute={initialRoute}
          initialSlug={initialSlug}
          previewToken={previewToken}
          initialDept={initialDept}
          isBeautyActive={isBeautyActive}
          onSetBeautyActive={setIsBeautyActive}
          allowDraftPreview={allowDraftPreview}
          erpProducts={products}
          erpCoupons={coupons}
          erpReviews={reviews}
          landings={landings}
          landingRedirects={landingRedirects}
          landingForms={landingForms}
          landingAbExperiments={landingAbExperiments}
          beautyServices={beautyServices}
          dynamicCategories={dynamicCategories}
          websiteCollections={websiteCollections}
          sizeGuides={sizeGuides}
          storeId={storeId}
          onSaveOrder={onSaveOrder}
          onNewsletterSubscribed={onNewsletterSubscribed}
          onSaveWebsiteLead={onSaveWebsiteLead}
          onTrackLandingEvent={onTrackLandingEvent}
          onClose={onClose}
        />
      </BeautyParlourProvider>
    </AlvinaWebsiteProvider>
  );
};
