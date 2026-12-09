import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  GitCompareArrows,
  Lock,
  MessageCircle,
  Monitor,
  RefreshCw,
  Smartphone,
  Sparkles,
  Star,
  Tablet,
  Tag,
  ThumbsUp,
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
    activeOffers,
    heroBannerOverrides,
    promotionalBanners,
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
    compareSkincareIds,
    toggleCompareSkincare,
    clearCompareSkincare,
    isCartOpen: cartOpen,
    setIsCartOpen: setCartOpen,
  } = useAlvinaWebsite();

  const {
    config: beautyConfig,
    isBookingModalOpen,
    navigateBeauty,
  } = useBeautyParlour();

  const isBn = language === 'bn';
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>(initialViewport);
  const [route, setRoute] = useState<StorefrontViewRoute>(initialRoute);
  const [landingSlug, setLandingSlug] = useState<string | undefined>(initialSlug);
  const [landingAttribution, setLandingAttribution] = useState<LandingAttributionPayload | null>(null);
  const [activeDept, setActiveDept] = useState<'dress' | 'skincare'>(initialDept);
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeOccasion, setActiveOccasion] = useState('all');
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
  const [revError, setRevError] = useState<string | null>(null);
  const [revSubmitting, setRevSubmitting] = useState(false);

  useEffect(() => {
    if (divisionCatalog.length > 0 && !divisionCatalog.some((p) => p.id === revProductId)) {
      setRevProductId(divisionCatalog[0].id);
    }
  }, [divisionCatalog, revProductId]);

  const deptSectionRef = useRef<HTMLElement>(null);
  const catalogSectionRef = useRef<HTMLElement>(null);
  const bannerShowcaseRef = useRef<HTMLDivElement>(null);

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

  const selectDepartment = (dept: 'dress' | 'skincare', scrollMode: 'top' | 'catalog' = 'top') => {
    onSetBeautyActive(false);
    pushDivisionUrl(dept);
    setSelectedProduct(null);
    setRoute('homepage');
    setActiveDept(dept);
    setActiveCategory('all');
    setActiveOccasion('all');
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

  const filteredProducts = useMemo(() => {
    return divisionCatalog.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (activeOccasion !== 'all') {
        if (activeOccasion === 'limited') {
          if (!p.isLimitedEdition && !(p.occasions || []).includes('limited')) return false;
        } else if (!(p.occasions || []).includes(activeOccasion)) {
          return false;
        }
      }
      return true;
    });
  }, [divisionCatalog, activeCategory, activeOccasion]);

  const divisionRecentlyViewed = useMemo(
    () => recentlyViewed.filter((p) => p.department === currentDivision),
    [recentlyViewed, currentDivision]
  );

  const divisionReviews = useMemo(() => {
    const ids = new Set(divisionCatalog.map((p) => p.id));
    return allReviews.filter((r) => ids.has(r.productId));
  }, [allReviews, divisionCatalog]);

  const avgStoreRating = useMemo(
    () => (divisionReviews.length ? Number((divisionReviews.reduce((s, r) => s + r.rating, 0) / divisionReviews.length).toFixed(1)) : 0),
    [divisionReviews]
  );

  const handleSubmitHomeReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevError(null);
    setRevSubmitting(true);
    const res = await submitProductReview(revProductId, revRating, revComment, revAuthorName || userProfile?.displayName);
    setRevSubmitting(false);
    if (res.ok) {
      setRevComment('');
      setRevRating(5);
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

  const floatingShowcaseBanners = useMemo(() => {
    const cards: Array<{
      id: string;
      divisionLabel: string;
      title: string;
      subtitle: string;
      badge?: string;
      imageUrl: string;
      ctaLabel: string;
      onClick: () => void;
      accent?: boolean;
    }> = [];

    const dressHero = heroBannerOverrides.dress;
    cards.push({
      id: 'showcase-dress',
      divisionLabel: isBn ? 'ড্রেস হেডার ব্যানার' : 'DRESS BANNER',
      title: dressHero?.title || (isBn ? 'অভিজাত মসলিন ও সুতি ড্রেস' : 'Timeless Dresses & Festive Couture'),
      subtitle: dressHero?.discountText || dressHero?.subtitle || (isBn ? 'কুর্তি, আনারকলি ও মসলিন শাড়ি' : 'Kurti, Anarkali & Handloom Sharee'),
      badge: dressHero?.badgeText || (isBn ? 'ফ্ল্যাগশিপ' : 'ATELIER'),
      imageUrl: resolveBannerImage(dressHero?.imageUrl, STORE_IMAGES.hero),
      ctaLabel: dressHero?.ctaLabel || (isBn ? 'ড্রেস দেখুন' : 'Shop Dress'),
      onClick: () => scrollToCatalog(),
      accent: true,
    });

    const skinHero = heroBannerOverrides.skincare;
    cards.push({
      id: 'showcase-skincare',
      divisionLabel: isBn ? 'স্কিনকেয়ার হেডার ব্যানার' : 'SKINCARE BANNER',
      title: skinHero?.title || (isBn ? 'পিওর বোটানিক্যাল স্কিনকেয়ার' : 'Pure Botanical Skincare Rituals'),
      subtitle: skinHero?.discountText || skinHero?.subtitle || (isBn ? 'সিরাম, ক্লিনজার, ময়েশ্চারাইজার ও SPF' : 'Serums, Cleansers, Moisturizers & SPF'),
      badge: skinHero?.badgeText || (isBn ? 'স্কিনকেয়ার পেজ' : 'BOTANICS'),
      imageUrl: resolveBannerImage(skinHero?.imageUrl, STORE_IMAGES.serum),
      ctaLabel: skinHero?.ctaLabel || (isBn ? 'স্কিনকেয়ারে যান' : 'Open Skincare'),
      onClick: () => handleHeaderSelectSection('skincare'),
    });

    if (beautyConfig.headerConfig.enabled) {
      cards.push({
        id: 'showcase-beauty',
        divisionLabel: isBn ? 'বিউটি পার্লার ব্যানার' : 'BEAUTY PARLOUR BANNER',
        title: isBn ? beautyConfig.heroTitleBn : beautyConfig.heroTitleEn,
        subtitle: isBn ? beautyConfig.heroSubtitleBn : beautyConfig.heroSubtitleEn,
        badge: isBn ? beautyConfig.heroBadgeBn : beautyConfig.heroBadgeEn,
        imageUrl: resolveBannerImage(beautyConfig.heroImage || beautyConfig.headerConfig.coverImage, STORE_IMAGES.roseAnarkali),
        ctaLabel: isBn ? 'পার্লার দেখুন' : 'Visit Parlour',
        onClick: () => handleHeaderSelectSection('beauty_parlour'),
      });
    }

    for (const pb of promotionalBanners) {
      if (pb.id === dressHero?.id || pb.id === skinHero?.id) continue;
      cards.push({
        id: `showcase-promo-${pb.id}`,
        divisionLabel:
          pb.targetPage === 'skincare'
            ? isBn ? 'স্কিনকেয়ার অফার' : 'SKINCARE OFFER'
            : pb.targetPage === 'beauty_parlour'
            ? isBn ? 'পার্লার অফার' : 'PARLOUR OFFER'
            : isBn ? 'প্রমো ব্যানার' : 'FEATURED BANNER',
        title: pb.title,
        subtitle: pb.discountText || pb.subtitle || (isBn ? 'বিশেষ অফার' : 'Special Storefront Offer'),
        badge: pb.badgeText || pb.placement.replace('_', ' ').toUpperCase(),
        imageUrl: resolveBannerImage(pb.imageUrl, pb.targetPage === 'skincare' ? STORE_IMAGES.serum : STORE_IMAGES.roseAnarkali),
        ctaLabel: pb.ctaLabel || (isBn ? 'দেখুন' : 'Explore'),
        onClick: () => {
          if (pb.targetPage === 'skincare') {
            handleHeaderSelectSection('skincare');
          } else if (pb.targetPage === 'beauty_parlour') {
            handleHeaderSelectSection('beauty_parlour');
          } else {
            scrollToCatalog();
          }
        },
      });
    }

    return cards;
  }, [heroBannerOverrides, beautyConfig, promotionalBanners, isBn]);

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

          {/* Dedicated Division Header Hero Banner (+ Floating All Header Banners Showcase on Dress Page) */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-10 overflow-hidden">
            <div
              key={`hero-banner-${currentDivision}-${activeHeroBanner?.id || 'default'}`}
              className="alvina-banner-slide-in relative rounded-2xl overflow-hidden border border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA] dark:bg-[#1A1918] grid grid-cols-1 lg:grid-cols-12 items-stretch"
            >
              <div className="lg:col-span-5 p-6 sm:p-9 flex flex-col justify-center">
                <p className="text-xs font-semibold text-[#C86D7E] dark:text-[#D8A0A8] tracking-wide uppercase">
                  {activeHeroBanner?.badgeText ||
                    (currentDivision === 'skincare'
                      ? isBn
                        ? 'ALVINA বোটানিকস · স্কিনকেয়ার'
                        : 'ALVINA BOTANICS · SKINCARE'
                      : isBn
                      ? 'ALVINA এটেলিয়ার · ড্রেস'
                      : 'ALVINA ATELIER · DRESS')}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-tight mt-2 text-balance">
                  {activeHeroBanner?.title ||
                    (currentDivision === 'skincare'
                      ? isBn
                        ? 'বিশুদ্ধ বোটানিক্যাল স্কিনকেয়ার রুটিন'
                        : 'Pure Botanical Skincare Rituals'
                      : isBn
                      ? 'অভিজাত ড্রেস ও উৎসব কালেকশন'
                      : 'Timeless Dresses & Festive Couture')}
                </h1>
                <p className="mt-3 text-sm opacity-80 leading-relaxed">
                  {activeHeroBanner?.subtitle ||
                    (currentDivision === 'skincare'
                      ? isBn
                        ? 'ডার্মাটোলজিক্যালি টেস্টেড নিয়াসিনামাইড সিরাম, জেন্টল ফেসওয়াশ, সেরামাইড ময়েশ্চারাইজার ও SPF 50+ সানস্ক্রিন।'
                        : 'Dermatologist-tested niacinamide serums, amino cleansers, ceramide barrier moisturizers & daily SPF.'
                      : isBn
                      ? 'হ্যান্ডলুম মসলিন শাড়ি, আরামদায়ক সুতি কুর্তি, আনারকলি ও স্মার্ট কো-অর্ড সেট—সরাসরি অর্ডার ও দ্রুত ডেলিভারি।'
                      : 'Handloom muslin sharees, breathable cotton kurtis, embroidered anarkalis & linen co-ords crafted for effortless elegance.')}
                </p>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setOffersModalMode('public')}
                    className="px-5 py-2.5 rounded-full bg-[#C86D7E] hover:bg-[#B35869] dark:bg-[#B87681] dark:hover:bg-[#A6636F] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 active:scale-[0.98] transition-all shadow-sm cursor-pointer"
                  >
                    <Tag className="w-4 h-4" />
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
                    className="px-5 py-2.5 rounded-full border border-[#171717] dark:border-[#F5F2EA] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-[#171717]/5 dark:hover:bg-[#F5F2EA]/10 transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#C86D7E] dark:text-[#D8A0A8]" />
                    {isBn ? 'মেম্বার অফার' : 'Member Offers'}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToCatalog()}
                    className="px-4 py-2.5 rounded-full bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    {activeHeroBanner?.ctaLabel ||
                      (currentDivision === 'skincare'
                        ? isBn
                          ? 'স্কিনকেয়ার দেখুন'
                          : 'Shop Skincare'
                        : isBn
                        ? 'ড্রেস দেখুন'
                        : 'Shop Dresses')}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 relative min-h-[240px] sm:min-h-[340px]">
                <img
                  src={resolveBannerImage(
                    activeHeroBanner?.imageUrl,
                    currentDivision === 'skincare' ? STORE_IMAGES.serum : STORE_IMAGES.hero
                  )}
                  alt={
                    currentDivision === 'skincare'
                      ? isBn
                        ? 'ALVINA স্কিনকেয়ার কালেকশন'
                        : 'ALVINA Skincare Collection'
                      : isBn
                      ? 'ALVINA ড্রেস কালেকশন'
                      : 'ALVINA Dress Collection'
                  }
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>

            {/* Dress Section Floating Showcase of ALL Active Header Banners */}
            {currentDivision === 'dress' && floatingShowcaseBanners.length > 0 && (
              <div className="relative z-10 -mt-5 mx-2 sm:mx-5 p-3.5 sm:p-4 rounded-2xl bg-[#FFFFFF]/95 dark:bg-[#191816]/95 backdrop-blur-md border border-[#E6E1D8] dark:border-[#2C2926] shadow-xl">
                <div className="flex items-center justify-between gap-2 mb-3 px-0.5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#C86D7E] dark:text-[#D8A0A8]" />
                    <h3 className="text-xs sm:text-sm font-bold tracking-wide uppercase">
                      {isBn ? 'সকল হেডার ব্যানার ও ফিচার্ড কালেকশন' : 'Featured Header Banners Across ALVINA'}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => bannerShowcaseRef.current?.scrollBy({ left: -280, behavior: 'smooth' })}
                      aria-label="Scroll banners left"
                      className="p-1.5 rounded-full border border-[#E6E1D8] dark:border-[#2C2926] hover:bg-[#F5F2EA] dark:hover:bg-[#24221F] cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => bannerShowcaseRef.current?.scrollBy({ left: 280, behavior: 'smooth' })}
                      aria-label="Scroll banners right"
                      className="p-1.5 rounded-full border border-[#E6E1D8] dark:border-[#2C2926] hover:bg-[#F5F2EA] dark:hover:bg-[#24221F] cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div
                  ref={bannerShowcaseRef}
                  className="alvina-banner-slide-in flex gap-3 overflow-x-auto no-scrollbar snap-x pb-1"
                >
                  {floatingShowcaseBanners.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={b.onClick}
                      className={`snap-start shrink-0 w-[265px] sm:w-[300px] rounded-xl p-2.5 border text-left transition-all hover:-translate-y-0.5 hover:shadow-md flex items-center gap-3 cursor-pointer ${
                        b.accent
                          ? 'border-[#C86D7E]/60 dark:border-[#C98A94]/60 bg-[#F5F2EA] dark:bg-[#22201D]'
                          : 'border-[#E6E1D8] dark:border-[#2C2926] bg-[#FAF8F4] dark:bg-[#1E1D1B]'
                      }`}
                    >
                      <img
                        src={b.imageUrl}
                        alt={b.title}
                        className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-lg object-cover shrink-0 bg-[#E6E1D8]"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-bold tracking-wider uppercase text-[#C86D7E] dark:text-[#D8A0A8] block truncate">
                          {b.divisionLabel}
                        </span>
                        <p className="text-xs sm:text-[13px] font-bold leading-snug line-clamp-1 mt-0.5">
                          {b.title}
                        </p>
                        <p className="text-[11px] opacity-70 line-clamp-1 mt-0.5">{b.subtitle}</p>
                        <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#171717] dark:text-[#F5F2EA]">
                          <span>{b.ctaLabel}</span>
                          <ArrowRight className="w-3 h-3 text-[#C86D7E]" />
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Division-Scoped Offer Strip Cards (Side-Animated Discount Banners) */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 overflow-hidden">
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

            {/* Occasion Filter Bar */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-4 border-b border-[#E8E6E3] dark:border-[#2E2C29]">
              <span className="text-xs font-semibold opacity-65 shrink-0 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#F43F70]" />
                {isBn ? 'উপলক্ষ:' : 'Occasion:'}
              </span>
              {OCCASION_FILTERS.map((occ) => (
                <button
                  key={occ.id}
                  type="button"
                  onClick={() => setActiveOccasion(occ.id)}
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

            {/* Grid */}
            {filteredProducts.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm opacity-70">
                  {isBn ? 'এই ফিল্টারে কোনো পণ্য পাওয়া যায়নি।' : 'No products match these filters.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('all');
                    setActiveOccasion('all');
                  }}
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
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
                {filteredProducts.map((item) => (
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
            )}
          </section>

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

          {/* Division Customer Reviews & Write Review */}
          <section
            id="customer-reviews"
            className="max-w-7xl mx-auto px-4 sm:px-6 py-12 border-t border-[#E6E1D8] dark:border-[#2C2926]"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold text-[#C86D7E] dark:text-[#D8A0A8] uppercase tracking-wider">
                  {isBn ? 'গ্রাহক মতামত' : 'Verified Feedback'}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1">
                  {currentDivision === 'skincare'
                    ? isBn
                      ? 'স্কিনকেয়ার রিভিউ'
                      : 'Skincare Customer Reviews'
                    : isBn
                    ? 'ড্রেস রিভিউ'
                    : 'Dress Customer Reviews'}
                </h2>
              </div>

              {divisionReviews.length > 0 && (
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
                    ({divisionReviews.length} {isBn ? 'টি রিভিউ' : 'reviews'})
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7">
                {divisionReviews.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-dashed border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA]/50 dark:bg-[#1A1918] text-center">
                    <Star className="w-8 h-8 text-amber-400 mx-auto mb-2 opacity-75" />
                    <p className="text-sm font-semibold">
                      {isBn ? 'এখনো কোনো রিভিউ জমা পড়েনি' : 'No customer reviews yet'}
                    </p>
                    <p className="text-xs opacity-70 mt-1">
                      {currentDivision === 'skincare'
                        ? isBn
                          ? 'আপনার পছন্দের স্কিনকেয়ার পণ্যের অভিজ্ঞতা শেয়ার করুন।'
                          : 'Be the first to review your favorite ALVINA skincare item.'
                        : isBn
                        ? 'আপনার পছন্দের ড্রেসের অভিজ্ঞতা শেয়ার করুন।'
                        : 'Be the first to review your favorite ALVINA dress.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {divisionReviews.slice(0, 6).map((rev) => {
                      const prod = divisionCatalog.find((c) => c.id === rev.productId);
                      const locProd = prod ? getLocalizedProduct(prod, language) : null;
                      const helpful = helpfulReviewIds.includes(rev.id);
                      return (
                        <article
                          key={rev.id}
                          className="p-4 rounded-xl border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1A1918] flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs font-bold truncate">{rev.authorName}</span>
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
                                className={`text-[10px] font-semibold px-2 py-1 rounded-md border inline-flex items-center gap-1 shrink-0 transition-colors ${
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
                          </div>

                          {prod && locProd && (
                            <button
                              type="button"
                              onClick={() => setSelectedProduct(prod)}
                              className="flex items-center gap-2 pt-2.5 border-t border-[#E8E6E3] dark:border-[#2E2C29] text-left group"
                            >
                              <img
                                src={prod.images[0]}
                                alt={locProd.name}
                                className="w-8 h-10 rounded object-cover object-top shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-semibold truncate group-hover:text-[#F43F70] transition-colors">
                                  {locProd.name}
                                </p>
                                <p className="text-[10px] opacity-60">
                                  {isBn ? 'পণ্য ও রিভিউ দেখুন →' : 'View product & reviews →'}
                                </p>
                              </div>
                            </button>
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
                  <MessageCircle className="w-4 h-4 text-[#F43F70]" />
                  <h3 className="text-sm font-bold">{isBn ? 'আপনার রিভিউ লিখুন' : 'Write a Review'}</h3>
                </div>
                <div>
                  <label className="text-[11px] font-semibold opacity-75 block mb-1">
                    {isBn ? 'পণ্য নির্বাচন করুন' : 'Select Product'}
                  </label>
                  <select
                    value={revProductId}
                    onChange={(e) => setRevProductId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413] text-xs outline-none focus:border-[#F43F70]"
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
                      className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413] text-xs outline-none focus:border-[#F43F70]"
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
                        className={`p-1.5 rounded-lg border transition-colors ${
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
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413] text-xs outline-none focus:border-[#F43F70]"
                  />
                </div>

                {revError && <p className="text-xs text-red-500 font-medium">{revError}</p>}

                <button
                  type="submit"
                  disabled={revSubmitting}
                  className="w-full py-2.5 rounded-lg bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-xs font-bold hover:bg-black active:scale-[0.99] transition-all disabled:opacity-50"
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
