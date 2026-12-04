import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  HelpCircle,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
} from 'lucide-react';
import {
  BeautyService,
  CustomerReview,
  DynamicCategory,
  LandingAbExperiment,
  LandingAnalyticsEvent,
  LandingFormDefinition,
  LandingPage,
  LandingRedirectRule,
  NewsletterSubscriber,
  Order,
  Product,
  PromoCode,
  SizeGuideEntry,
  WebsiteCollection,
  WebsiteLead,
} from '../../types';
import type { BuilderBlock } from '../../views/LandingPageBuilderView';
import { sanitizeHtml, sanitizeUrl } from '../../services/security/securityService';
import { landingV2Service } from '../../services/api/landingService';
import {
  normalizeProductSection,
  resolveApprovedLandingReviews,
  resolveBlockProducts,
  resolveProductForLanding,
} from '../../modules/landing-pages/services/landingCatalogResolver';
import { useAlvinaWebsite } from './AlvinaWebsiteContext';
import { AlvinaProduct, buildWhatsappLink, formatTaka, validateBdPhone11 } from './alvinaWebsiteData';

export interface LandingAttributionPayload {
  landingPageId: number;
  landingPageSlug: string;
  abVariant?: 'A' | 'B';
  utmSource?: string;
  utmCampaign?: string;
}

interface PublicLandingRendererProps {
  slug: string;
  landings: LandingPage[];
  products: Product[];
  reviews?: CustomerReview[];
  coupons?: PromoCode[];
  dynamicCategories?: DynamicCategory[];
  websiteCollections?: WebsiteCollection[];
  sizeGuides?: SizeGuideEntry[];
  landingRedirects?: LandingRedirectRule[];
  landingForms?: LandingFormDefinition[];
  landingAbExperiments?: LandingAbExperiment[];
  beautyServices?: BeautyService[];
  previewToken?: string;
  allowDraftPreview?: boolean;
  storeId?: string;
  onTrackLandingEvent?: (ev: Omit<LandingAnalyticsEvent, 'id' | 'timestamp'>) => void;
  onOpenProduct: (product: AlvinaProduct) => void;
  onOpenCart: () => void;
  onOpenCheckoutWithAttribution: (attr: LandingAttributionPayload, couponCode?: string) => void;
  onSaveOrder?: (order: Order) => void;
  onNewsletterSubscribed?: (sub: NewsletterSubscriber) => void;
  onSaveWebsiteLead?: (lead: WebsiteLead) => void;
  onExitToHome: () => void;
}

function getVisitorId(): string {
  try {
    const key = 'alvina_landing_visitor_id';
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const next = `vis-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(key, next);
    return next;
  } catch {
    return `vis-${Date.now()}`;
  }
}

function getSessionId(): string {
  try {
    const key = 'alvina_landing_session_id';
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const next = `ses-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(key, next);
    return next;
  } catch {
    return `ses-${Date.now()}`;
  }
}

function detectDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

function extractUrlUtm(): { utmSource?: string; utmMedium?: string; utmCampaign?: string } {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const hashQuery = window.location.hash.includes('?') ? window.location.hash.split('?')[1] : '';
    const hashParams = new URLSearchParams(hashQuery);
    const utmSource = hashParams.get('utm_source') || searchParams.get('utm_source') || undefined;
    const utmMedium = hashParams.get('utm_medium') || searchParams.get('utm_medium') || undefined;
    const utmCampaign = hashParams.get('utm_campaign') || searchParams.get('utm_campaign') || undefined;
    return { utmSource, utmMedium, utmCampaign };
  } catch {
    return {};
  }
}

function detectTrafficSource(utmSource?: string): LandingAnalyticsEvent['trafficSource'] {
  if (utmSource) {
    const s = utmSource.toLowerCase();
    if (s.includes('facebook') || s === 'fb') return 'Facebook';
    if (s.includes('instagram') || s === 'ig') return 'Instagram';
    if (s.includes('google')) return 'Google Ads';
    return 'Campaign';
  }
  try {
    const ref = document.referrer;
    if (!ref) return 'Direct';
    const host = new URL(ref).hostname.toLowerCase();
    if (host.includes('facebook') || host.includes('fb.com')) return 'Facebook';
    if (host.includes('instagram')) return 'Instagram';
    if (host.includes('google') || host.includes('bing') || host.includes('yahoo')) return 'Organic Search';
    return 'Other';
  } catch {
    return 'Direct';
  }
}

function isLandingPubliclyVisible(page: LandingPage, isBn: boolean): { visible: boolean; reason?: string } {
  if (page.deletedAt) {
    return {
      visible: false,
      reason: isBn ? 'এই ল্যান্ডিং পেজটি আর পাওয়া যাচ্ছে না।' : 'This landing page is no longer available.',
    };
  }
  if (page.visibility === 'private') {
    return {
      visible: false,
      reason: isBn ? 'এই পেজটি ব্যক্তিগত (প্রাইভেট)।' : 'This page is private.',
    };
  }
  const now = Date.now();
  if (page.expiryAt) {
    const exp = new Date(page.expiryAt).getTime();
    if (Number.isFinite(exp) && exp < now) {
      return {
        visible: false,
        reason: isBn ? 'এই ক্যাম্পেইন অফারের মেয়াদ শেষ হয়েছে।' : 'This campaign offer has expired.',
      };
    }
  }
  if (page.status === 'Published') return { visible: true };
  if (page.status === 'Scheduled' && page.scheduledAt) {
    const sched = new Date(page.scheduledAt).getTime();
    if (Number.isFinite(sched) && sched <= now) {
      return { visible: true };
    }
    return {
      visible: false,
      reason: isBn ? 'এই ক্যাম্পেইনটি নির্ধারিত সময়ে প্রকাশিত হবে।' : 'This campaign is scheduled to launch soon.',
    };
  }
  return {
    visible: false,
    reason: isBn ? 'এই ল্যান্ডিং পেজটি বর্তমানে প্রকাশিত নয়।' : 'This landing page is currently not published.',
  };
}

function getYoutubeOrVimeoEmbed(url: string): string | null {
  const clean = sanitizeUrl(url);
  if (!clean || clean === '#') return null;
  try {
    const u = new URL(clean);
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}`;
      if (u.pathname.startsWith('/embed/')) return clean;
    }
    if (u.hostname === 'youtu.be') {
      const id = u.pathname.replace(/^\//, '');
      if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
    }
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.replace(/^\//, '').split('/')[0];
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

export const PublicLandingRenderer: React.FC<PublicLandingRendererProps> = ({
  slug,
  landings,
  products,
  reviews = [],
  coupons = [],
  dynamicCategories = [],
  websiteCollections = [],
  sizeGuides = [],
  landingRedirects = [],
  landingForms = [],
  landingAbExperiments = [],
  beautyServices = [],
  previewToken,
  allowDraftPreview = false,
  storeId = 'store-main',
  onTrackLandingEvent,
  onOpenProduct,
  onOpenCart,
  onOpenCheckoutWithAttribution,
  onSaveOrder,
  onNewsletterSubscribed,
  onSaveWebsiteLead,
  onExitToHome,
}) => {
  const { language, catalog, addToCart, syncCheckoutDraft, showToast, deliverySettings } = useAlvinaWebsite();
  const isBn = language === 'bn';

  // Resolve active 301/302 redirect rule (loop-safe)
  const resolvedSlug = useMemo(() => {
    let current = (slug || '').trim().toLowerCase();
    const visited = new Set<string>([current]);
    for (let i = 0; i < 5; i++) {
      const rule = landingRedirects.find(
        (r) => r.isActive !== false && r.fromSlug.trim().toLowerCase() === current
      );
      if (!rule) break;
      const next = rule.toSlug.trim().toLowerCase();
      if (!next || visited.has(next)) break;
      visited.add(next);
      current = next;
    }
    return current;
  }, [slug, landingRedirects]);

  const page = useMemo(() => {
    return (
      landings.find((l) => !l.deletedAt && l.slug.toLowerCase() === resolvedSlug) ||
      landings.find((l) => !l.deletedAt && l.slug.toLowerCase() === (slug || '').trim().toLowerCase()) ||
      null
    );
  }, [landings, resolvedSlug, slug]);

  const hasValidPreviewToken = Boolean(
    previewToken && page?.draftPreviewToken && previewToken === page.draftPreviewToken
  );
  const canPreviewUnpublished = allowDraftPreview || hasValidPreviewToken;
  const visCheck = useMemo(() => (page ? isLandingPubliclyVisible(page, isBn) : { visible: false }), [page, isBn]);

  // Active A/B experiment lookup (V2 experiments first, legacy page.abTest fallback)
  const activeExperiment = useMemo(() => {
    if (!page) return null;
    return (
      landingAbExperiments.find(
        (exp) => Number(exp.landingPageId) === Number(page.id) && exp.status === 'Running'
      ) || null
    );
  }, [landingAbExperiments, page]);

  // Sticky A/B variant selection per visitor & page
  const abVariant = useMemo<'A' | 'B'>(() => {
    if (!page) return 'A';
    const hasExpB = Boolean(
      activeExperiment &&
        Array.isArray(activeExperiment.variantBBlocks) &&
        activeExperiment.variantBBlocks.length > 0
    );
    const hasLegacyB = Boolean(
      page.abTest?.enabled &&
        page.abTest.status === 'Running' &&
        Array.isArray(page.abTest.variantBBlocks) &&
        page.abTest.variantBBlocks.length > 0
    );
    if (!hasExpB && !hasLegacyB) return 'A';

    try {
      const storageKey = `alvina_ab_${page.id}${activeExperiment ? `_${activeExperiment.id}` : ''}`;
      const existing = localStorage.getItem(storageKey);
      if (existing === 'A' || existing === 'B') return existing;
      const pct = Math.min(
        90,
        Math.max(
          10,
          Number(activeExperiment?.trafficSplitPercent ?? page.abTest?.trafficSplitPercent ?? 50)
        )
      );
      const assigned: 'A' | 'B' = Math.random() * 100 < pct ? 'B' : 'A';
      localStorage.setItem(storageKey, assigned);
      return assigned;
    } catch {
      return 'A';
    }
  }, [page, activeExperiment]);

  const urlUtm = useMemo(() => extractUrlUtm(), []);
  const effectiveUtmSource = urlUtm.utmSource || page?.campaignLink?.utmSource;
  const effectiveUtmMedium = urlUtm.utmMedium || page?.campaignLink?.utmMedium;
  const effectiveUtmCampaign = urlUtm.utmCampaign || page?.campaignLink?.utmCampaign || page?.slug;

  const attribution: LandingAttributionPayload | null = page
    ? {
        landingPageId: page.id,
        landingPageSlug: page.slug,
        abVariant,
        utmSource: effectiveUtmSource,
        utmCampaign: effectiveUtmCampaign,
      }
    : null;

  const emitEvent = (
    eventType: LandingAnalyticsEvent['eventType'],
    extra?: Partial<Omit<LandingAnalyticsEvent, 'id' | 'timestamp' | 'landingPageId' | 'slug' | 'eventType'>>
  ) => {
    if (!page || !onTrackLandingEvent) return;
    onTrackLandingEvent({
      landingPageId: page.id,
      slug: page.slug,
      eventType,
      variant: abVariant,
      utmSource: effectiveUtmSource,
      utmCampaign: effectiveUtmCampaign,
      trafficSource: detectTrafficSource(effectiveUtmSource),
      device: detectDeviceType(),
      visitorId: getVisitorId(),
      sessionId: getSessionId(),
      ...extra,
    });
  };

  // Document SEO metadata, JSON-LD schema & view event
  const trackedViewKeyRef = useRef<string>('');
  useEffect(() => {
    if (!page) return;
    if (!visCheck.visible && !canPreviewUnpublished) return;

    document.title = page.seoTitle || page.pageTitle || `${page.name} | ALVINA`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && page.seoDescription) {
      metaDesc.setAttribute('content', page.seoDescription);
    }

    const existingSchema = document.head.querySelector('script[data-alvina-landing-schema="1"]');
    if (existingSchema) existingSchema.remove();
    if (page.seoSchemaJson && page.seoSchemaJson.trim()) {
      try {
        const parsed = JSON.parse(page.seoSchemaJson);
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-alvina-landing-schema', '1');
        script.textContent = JSON.stringify(parsed);
        document.head.appendChild(script);
      } catch {
        // Skip invalid schema JSON silently
      }
    }

    const key = `${page.id}:${abVariant}`;
    if (trackedViewKeyRef.current !== key) {
      trackedViewKeyRef.current = key;
      emitEvent('view');
    }

    return () => {
      const node = document.head.querySelector('script[data-alvina-landing-schema="1"]');
      if (node) node.remove();
    };
  }, [page?.id, page?.seoSchemaJson, abVariant, canPreviewUnpublished, visCheck.visible]);

  const toStorefrontProduct = (erpProd: Product): AlvinaProduct => {
    const match = catalog.find(
      (c) => c.erpId === erpProd.id || (erpProd.sku && c.sku.toUpperCase() === erpProd.sku.toUpperCase())
    );
    if (match) return match;
    const resolved = resolveProductForLanding(erpProd);
    const dept = normalizeProductSection(erpProd) === 'Skincare' ? 'skincare' : 'dress';
    return {
      id: `erp-${erpProd.id}`,
      erpId: erpProd.id,
      sku: erpProd.sku || `ALV-${erpProd.id}`,
      name: erpProd.name,
      brand: erpProd.brand || 'ALVINA Atelier',
      department: dept,
      category: erpProd.category || 'Dress',
      categoryLabel: erpProd.category || 'Dress',
      price: resolved.effectivePrice,
      originalPrice: resolved.discountPercent > 0 ? resolved.regularPrice : undefined,
      images:
        erpProd.image && !erpProd.image.startsWith('data:')
          ? [erpProd.image]
          : ['/src/assets/images/fashion_organza_dress_1791729125639.jpg'],
      sizes: resolved.availableSizes,
      stock: erpProd.stock,
      description: erpProd.shortDescription || erpProd.description || erpProd.name,
      fabric: erpProd.fabric,
      careInstructions: erpProd.usageInstructions,
    };
  };

  const [selectedSizeByProd, setSelectedSizeByProd] = useState<Record<number, string>>({});
  const [selectedColorByProd, setSelectedColorByProd] = useState<Record<number, string>>({});

  // Countdown tick state
  const [countdownSecondsLeft, setCountdownSecondsLeft] = useState(18 * 3600 + 30 * 60);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdownSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Section-isolated in-stock products for Quick COD Form
  const sectionEligibleCodProducts = useMemo(() => {
    if (page?.websiteSection === 'Beauty Parlour') return [];
    return products.filter((p) => {
      const r = resolveProductForLanding(p);
      if (!r.isInStock || !r.isPublished) return false;
      if (page?.websiteSection === 'Dress') return normalizeProductSection(p) === 'Dress';
      if (page?.websiteSection === 'Skincare') return normalizeProductSection(p) === 'Skincare';
      return true;
    });
  }, [products, page?.websiteSection]);

  const [codProductId, setCodProductId] = useState<number>(0);
  const [codSize, setCodSize] = useState('38');
  const [codQty, setCodQty] = useState(1);
  const [codName, setCodName] = useState('');
  const [codPhone, setCodPhone] = useState('');
  const [codZone, setCodZone] = useState<'dhaka' | 'outside'>('dhaka');
  const [codAddress, setCodAddress] = useState('');
  const [codNote, setCodNote] = useState('');
  const [codCouponInput, setCodCouponInput] = useState(page?.campaignLink?.promoCode || '');
  const [codSubmittedOrder, setCodSubmittedOrder] = useState<Order | null>(null);
  const [codError, setCodError] = useState<string | null>(null);

  useEffect(() => {
    if (page?.campaignLink?.promoCode && !codCouponInput) {
      setCodCouponInput(page.campaignLink.promoCode);
    }
    const preferred =
      sectionEligibleCodProducts.find((p) => (page?.productIds || []).includes(p.id)) ||
      sectionEligibleCodProducts[0];
    if (preferred) setCodProductId(preferred.id);
  }, [page?.id, sectionEligibleCodProducts.length]);

  // Newsletter & Dynamic Lead Form states
  const [newsEmail, setNewsEmail] = useState('');
  const [newsName, setNewsName] = useState('');
  const [newsSaved, setNewsSaved] = useState(false);

  const [leadValuesByBlock, setLeadValuesByBlock] = useState<Record<string, Record<string, any>>>({});
  const [leadConsentByBlock, setLeadConsentByBlock] = useState<Record<string, boolean>>({});
  const [leadHoneypotByBlock, setLeadHoneypotByBlock] = useState<Record<string, string>>({});
  const [leadErrorByBlock, setLeadErrorByBlock] = useState<Record<string, string | null>>({});
  const [leadSuccessByBlock, setLeadSuccessByBlock] = useState<Record<string, string | null>>({});
  const [leadSubmittingBlock, setLeadSubmittingBlock] = useState<string | null>(null);

  // Live 1.8s debounced incomplete checkout capture for Quick COD Form
  useEffect(() => {
    if (!page || codSubmittedOrder || sectionEligibleCodProducts.length === 0) return;
    const hasDraft = Boolean(codName.trim() || codPhone.trim() || codAddress.trim() || codNote.trim());
    if (!hasDraft) return;
    const selectedProd =
      sectionEligibleCodProducts.find((p) => Number(p.id) === Number(codProductId)) ||
      sectionEligibleCodProducts[0];
    if (!selectedProd) return;
    const resolved = resolveProductForLanding(selectedProd);
    const sfProd = toStorefrontProduct(selectedProd);
    const timer = window.setTimeout(() => {
      syncCheckoutDraft({
        customerName: codName,
        customerPhone: codPhone,
        customerAddress: codAddress,
        district: codZone === 'dhaka' ? 'Dhaka' : 'Outside Dhaka',
        deliveryZone: codZone,
        paymentMethod: 'COD',
        note: codNote.trim() || `Quick COD draft on /${page.slug}`,
        items: [
          {
            productId: sfProd.id,
            erpProductId: selectedProd.id,
            sku: sfProd.sku,
            name: selectedProd.name,
            brand: sfProd.brand,
            department: sfProd.department,
            image: sfProd.images[0],
            price: resolved.effectivePrice,
            size: codSize,
            quantity: Math.max(1, codQty),
          },
        ],
      });
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [
    page?.id,
    page?.slug,
    codSubmittedOrder,
    codName,
    codPhone,
    codAddress,
    codZone,
    codSize,
    codQty,
    codNote,
    codProductId,
    sectionEligibleCodProducts,
    syncCheckoutDraft,
  ]);

  // FAQ state
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  if (!page) {
    return (
      <div className="max-w-xl mx-auto my-16 px-4 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#A085AB]/15 text-[#A085AB] mx-auto flex items-center justify-center">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold">{isBn ? 'ল্যান্ডিং পেজটি পাওয়া যায়নি' : 'Landing Page Not Found'}</h1>
        <p className="text-sm opacity-75">
          {isBn
            ? 'এই ক্যাম্পেইন লিংকটি সক্রিয় নয় অথবা সরিয়ে ফেলা হয়েছে।'
            : 'The requested campaign page does not exist or may have moved.'}
        </p>
        <button
          type="button"
          onClick={onExitToHome}
          className="px-6 py-2.5 rounded-full bg-[#A085AB] hover:bg-[#C192D6] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isBn ? 'হোমপেজে ফিরে যান' : 'Browse Store Home'}</span>
        </button>
      </div>
    );
  }

  if (!visCheck.visible && !canPreviewUnpublished) {
    return (
      <div className="max-w-xl mx-auto my-16 px-4 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 mx-auto flex items-center justify-center">
          <Clock className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold">{page.name}</h1>
        <p className="text-sm opacity-75">{visCheck.reason}</p>
        <button
          type="button"
          onClick={onExitToHome}
          className="px-6 py-2.5 rounded-full bg-[#A085AB] hover:bg-[#C192D6] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isBn ? 'হোমপেজে ফিরে যান' : 'Browse Store Home'}</span>
        </button>
      </div>
    );
  }

  const rawBlocks: BuilderBlock[] =
    abVariant === 'B' && activeExperiment?.variantBBlocks?.length
      ? activeExperiment.variantBBlocks
      : abVariant === 'B' && page.abTest?.variantBBlocks?.length
      ? page.abTest.variantBBlocks
      : Array.isArray(page.blocks)
      ? page.blocks
      : [];

  const imgLoading: 'lazy' | 'eager' = page.lazyLoadImages !== false ? 'lazy' : 'eager';

  const whatsappFloatingHref =
    page.whatsappCta?.enabled && page.whatsappCta.phoneNumber
      ? buildWhatsappLink(
          page.whatsappCta.prefillMessage ||
            (isBn ? `হ্যালো ALVINA, আমি "${page.name}" সম্পর্কে জানতে চাই।` : `Hello ALVINA, I am interested in "${page.name}".`),
          page.whatsappCta.phoneNumber
        )
      : null;

  const handleAddProductToCart = (erpProd: Product, buyNow = false) => {
    const resolved = resolveProductForLanding(erpProd);
    if (!resolved.isInStock) return;
    const chosenSize = selectedSizeByProd[erpProd.id] || resolved.availableSizes[0] || 'Standard';
    const chosenColor = selectedColorByProd[erpProd.id] || resolved.availableColors[0];
    const sfProd = toStorefrontProduct(erpProd);

    emitEvent('product_click', { productId: erpProd.id });
    emitEvent('add_to_cart', { productId: erpProd.id });

    addToCart(
      {
        productId: sfProd.id,
        erpProductId: erpProd.id,
        sku: sfProd.sku,
        name: sfProd.name,
        brand: sfProd.brand,
        department: sfProd.department,
        image: sfProd.images[0],
        price: resolved.effectivePrice,
        originalPrice: resolved.discountPercent > 0 ? resolved.regularPrice : undefined,
        size: chosenSize,
        color: chosenColor,
        quantity: 1,
      },
      buyNow
    );

    if (buyNow && attribution) {
      emitEvent('checkout_start', { productId: erpProd.id });
      onOpenCheckoutWithAttribution(attribution, page.campaignLink?.promoCode);
    } else {
      onOpenCart();
    }
  };

  const handleQuickCodSubmit = (e: React.FormEvent, insideFee: number, outsideFee: number) => {
    e.preventDefault();
    setCodError(null);
    if (!codName.trim() || !codPhone.trim() || !codAddress.trim()) {
      setCodError(
        isBn
          ? 'অনুগ্রহ করে নাম, মোবাইল নম্বর ও সম্পূর্ণ ঠিকানা লিখুন।'
          : 'Please enter your name, phone number, and full delivery address.'
      );
      return;
    }
    const codPhoneCheck = validateBdPhone11(codPhone);
    if (!codPhoneCheck.valid) {
      setCodError(
        isBn
          ? `অর্ডার সম্পন্ন করতে ১১ ডিজিটের সঠিক মোবাইল নম্বর দিন (${codPhoneCheck.digitCount}/11, যেমন: 01XXXXXXXXX)।`
          : `Please enter an exact 11-digit mobile number (${codPhoneCheck.digitCount}/11, e.g. 01XXXXXXXXX).`
      );
      return;
    }

    const selectedProd =
      sectionEligibleCodProducts.find((p) => Number(p.id) === Number(codProductId)) ||
      sectionEligibleCodProducts[0];
    if (!selectedProd) {
      setCodError(isBn ? 'পণ্য পাওয়া যায়নি।' : 'Selected product is unavailable.');
      return;
    }

    const resolved = resolveProductForLanding(selectedProd);
    const subtotal = resolved.effectivePrice * Math.max(1, codQty);
    const deliveryCharge = codZone === 'dhaka' ? insideFee : outsideFee;

    let discount = 0;
    const promoUpper = codCouponInput.trim().toUpperCase();
    if (promoUpper) {
      const matchedCoupon = coupons.find((c) => c.code.toUpperCase() === promoUpper && c.status === 'Active');
      if (matchedCoupon && subtotal >= (matchedCoupon.minOrderValue || 0)) {
        discount =
          matchedCoupon.discountType === 'percentage'
            ? Math.round((subtotal * matchedCoupon.discountValue) / 100)
            : matchedCoupon.discountType === 'fixed'
            ? matchedCoupon.discountValue
            : 0;
      }
    }

    const total = Math.max(0, subtotal - discount + deliveryCharge);
    const numId = Date.now();
    const orderNumber = `ALV-${String(numId).slice(-5)}`;

    const order: Order = {
      id: numId,
      storeId,
      orderNumber,
      channelType: 'Website',
      date: new Date().toISOString().slice(0, 10),
      customer: codName.trim(),
      phone: codPhoneCheck.normalized,
      address: codAddress.trim(),
      district: codZone === 'dhaka' ? 'Dhaka' : 'Outside Dhaka',
      deliveryZone: codZone === 'dhaka' ? 'Inside Dhaka' : 'Outside Dhaka',
      deliveryMethod: codZone === 'dhaka' ? 'Home Delivery' : 'Courier',
      paymentMethod: 'Cash on Delivery',
      source: 'Website',
      area: codZone,
      couponCode: discount > 0 ? promoUpper : undefined,
      items: [
        {
          productId: selectedProd.id,
          name: selectedProd.name,
          sku: selectedProd.sku || `ALV-${selectedProd.id}`,
          size: codSize,
          qty: Math.max(1, codQty),
          price: resolved.effectivePrice,
          image: selectedProd.image,
        },
      ],
      subtotal,
      charge: deliveryCharge,
      discount,
      advance: 0,
      total,
      due: total,
      status: 'Pending',
      webStatus: 'Processing',
      paymentApprovalStatus: 'Approved',
      note: codNote.trim() || `Ordered via Landing Page /${page.slug}`,
      enteredBy: `Landing (${page.slug})`,
      createdAt: new Date().toISOString(),
      landingPageId: page.id,
      landingPageSlug: page.slug,
      abVariant,
      utmSource: effectiveUtmSource,
      utmCampaign: effectiveUtmCampaign,
    };

    emitEvent('checkout_start', { productId: selectedProd.id });
    onSaveOrder?.(order);
    emitEvent('purchase', { productId: selectedProd.id, orderId: numId, orderNumber, revenue: total });
    syncCheckoutDraft({
      customerName: codName.trim(),
      customerPhone: codPhoneCheck.normalized,
      customerAddress: codAddress.trim(),
      deliveryZone: codZone,
      paymentMethod: 'COD',
      items: [],
      convertedOrderId: numId,
    });
    setCodSubmittedOrder(order);
    showToast(isBn ? `অর্ডার #${orderNumber} সফলভাবে গৃহীত হয়েছে!` : `Order #${orderNumber} confirmed!`, 'success');
  };

  const formatCountdown = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return {
      hrs: String(hrs).padStart(2, '0'),
      mins: String(mins).padStart(2, '0'),
      secs: String(secs).padStart(2, '0'),
    };
  };

  const handleLeadFormBlockSubmit = async (
    e: React.FormEvent,
    blk: BuilderBlock,
    linkedForm?: LandingFormDefinition
  ) => {
    e.preventDefault();
    const blockValues = leadValuesByBlock[blk.id] || {};
    const consentAccepted = Boolean(leadConsentByBlock[blk.id]);
    const honeypotVal = leadHoneypotByBlock[blk.id] || '';
    setLeadErrorByBlock((prev) => ({ ...prev, [blk.id]: null }));

    const resolvedName = String(blockValues.name || blockValues.full_name || '').trim();
    const resolvedPhone = String(blockValues.phone || blockValues.mobile || '').trim();
    const resolvedEmail = String(blockValues.email || '').trim();

    if (linkedForm) {
      for (const f of linkedForm.fields) {
        const val = blockValues[f.name];
        if (f.required && (!val || (typeof val === 'string' && !val.trim()))) {
          setLeadErrorByBlock((prev) => ({
            ...prev,
            [blk.id]: isBn ? `${f.label} পূরণ করা আবশ্যক।` : `${f.label} is required.`,
          }));
          return;
        }
        if (f.validationRegex && val) {
          try {
            const rx = new RegExp(f.validationRegex);
            if (!rx.test(String(val))) {
              setLeadErrorByBlock((prev) => ({
                ...prev,
                [blk.id]: f.validationHint || (isBn ? `${f.label} সঠিক নয়।` : `Invalid format for ${f.label}.`),
              }));
              return;
            }
          } catch {
            // Skip invalid admin regex
          }
        }
      }
      if (linkedForm.consentEnabled && linkedForm.consentRequired && !consentAccepted) {
        setLeadErrorByBlock((prev) => ({
          ...prev,
          [blk.id]: isBn ? 'অনুগ্রহ করে সম্মতি চেকবক্সে টিক দিন।' : 'Please accept the consent checkbox before submitting.',
        }));
        return;
      }
    } else {
      if (!resolvedName || !resolvedPhone) {
        setLeadErrorByBlock((prev) => ({
          ...prev,
          [blk.id]: isBn ? 'নাম ও মোবাইল নম্বর দিন।' : 'Please enter your name and mobile number.',
        }));
        return;
      }
      const phoneCheck = validateBdPhone11(resolvedPhone);
      if (!phoneCheck.valid) {
        setLeadErrorByBlock((prev) => ({
          ...prev,
          [blk.id]: isBn
            ? `১১ ডিজিটের মোবাইল নম্বর দিন (${phoneCheck.digitCount}/11)`
            : `Enter an 11-digit mobile number (${phoneCheck.digitCount}/11)`,
        }));
        return;
      }
    }

    setLeadSubmittingBlock(blk.id);
    try {
      const resp = await landingV2Service.submitPublicLeadForm({
        formId: linkedForm?.id,
        formName: linkedForm?.name || blk.content.formTitle || blk.content.heading || 'Lead Form',
        formType: linkedForm?.formType || 'Custom Form',
        landingPageId: page.id,
        sourcePageTitle: page.name,
        sourceSlug: page.slug,
        websiteSection: page.websiteSection || 'General',
        name: resolvedName || 'Website Visitor',
        phone: resolvedPhone,
        email: resolvedEmail || undefined,
        payload: blockValues,
        consentAccepted: linkedForm?.consentEnabled ? consentAccepted : true,
        _hp: honeypotVal,
        visitorId: getVisitorId(),
        sessionId: getSessionId(),
        variant: abVariant,
        device: detectDeviceType(),
        trafficSource: detectTrafficSource(effectiveUtmSource),
        utmSource: effectiveUtmSource,
        utmMedium: effectiveUtmMedium,
        utmCampaign: effectiveUtmCampaign,
      });

      emitEvent('form_submit');
      onSaveWebsiteLead?.({
        id: Date.now(),
        name: resolvedName || 'Website Visitor',
        phone: resolvedPhone,
        viewedDress: page.name,
        cartItems: [],
        cartTotal: 0,
        timestamp: new Date().toISOString(),
        activityType: 'Viewed Product',
        status: 'New Lead',
        device: detectDeviceType(),
        notes: `${blk.content.heading || 'Lead Form'} (/landing/${page.slug})`,
      });

      setLeadSuccessByBlock((prev) => ({
        ...prev,
        [blk.id]:
          resp.successMessage ||
          linkedForm?.successMessage ||
          (isBn ? 'ধন্যবাদ! আপনার তথ্য সফলভাবে জমা হয়েছে।' : 'Thank you! Your request has been submitted.'),
      }));
      showToast(
        isBn ? 'ফর্ম সফলভাবে জমা হয়েছে!' : 'Form submitted successfully!',
        'success'
      );

      if (resp.redirectUrl || linkedForm?.redirectUrl) {
        const safeTarget = sanitizeUrl(resp.redirectUrl || linkedForm?.redirectUrl || '');
        if (safeTarget && safeTarget !== '#' && !safeTarget.startsWith('javascript:')) {
          window.location.assign(safeTarget);
        }
      }
    } catch (err: any) {
      setLeadErrorByBlock((prev) => ({
        ...prev,
        [blk.id]: err?.message || (isBn ? 'ফর্ম জমা দিতে সমস্যা হয়েছে।' : 'Failed to submit form.'),
      }));
    } finally {
      setLeadSubmittingBlock(null);
    }
  };

  // Render imported custom HTML/CSS/JS inside a strict origin-isolated sandboxed iframe
  if (page.renderMode === 'imported_code' && page.importedCode) {
    const rawHtml = page.importedCode.html || page.importedCode.fullHtml || '';
    const rawCss = page.importedCode.css || '';
    const rawJs = page.importedCode.js || '';
    const srcDoc = rawHtml.toLowerCase().includes('<html')
      ? rawHtml
      : `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${
          rawCss ? `<style>${rawCss}</style>` : ''
        }</head><body>${rawHtml}${rawJs ? `<script>${rawJs}</script>` : ''}</body></html>`;

    return (
      <div className="min-h-[75vh] relative bg-white">
        {canPreviewUnpublished && !visCheck.visible && (
          <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-800 px-4 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
            <span>
              {isBn
                ? `প্রিভিউ মোড: স্ট্যাটাস ${page.status} (${visCheck.reason})`
                : `Preview Mode: Status is ${page.status} (${visCheck.reason})`}
            </span>
            <button type="button" onClick={onExitToHome} className="underline font-bold cursor-pointer">
              {isBn ? 'মূল স্টোর দেখুন' : 'View Main Store'}
            </button>
          </div>
        )}
        <iframe
          sandbox="allow-scripts allow-forms allow-popups"
          srcDoc={srcDoc}
          title={page.name}
          className="w-full min-h-[85vh] border-0 bg-white block"
        />
        {whatsappFloatingHref && (
          <a
            href={whatsappFloatingHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => emitEvent('product_click')}
            className="fixed bottom-5 right-5 z-40 px-4 py-3 rounded-full bg-[#25D366] text-white text-xs font-bold shadow-lg inline-flex items-center gap-2 hover:opacity-95"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{page.whatsappCta?.buttonLabel || (isBn ? 'হোয়াটসঅ্যাপে অর্ডার' : 'Order on WhatsApp')}</span>
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-[60vh] relative">
      {canPreviewUnpublished && !visCheck.visible && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-800 dark:text-amber-300 px-4 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
          <span>
            {isBn
              ? `প্রিভিউ মোড: স্ট্যাটাস ${page.status} (${visCheck.reason}) • ভ্যারিয়েন্ট ${abVariant}`
              : `Preview Mode: Status is ${page.status} (${visCheck.reason}) • Variant ${abVariant}`}
          </span>
          <button type="button" onClick={onExitToHome} className="underline font-bold cursor-pointer">
            {isBn ? 'মূল স্টোর দেখুন' : 'View Main Store'}
          </button>
        </div>
      )}

      {rawBlocks.length === 0 ? (
        <div className="max-w-3xl mx-auto my-12 p-8 rounded-2xl border border-[#E8E6E3] dark:border-[#2E2C29] text-center space-y-3">
          <h1 className="text-2xl font-bold">{page.name}</h1>
          <p className="text-sm opacity-75">{page.description || page.offer}</p>
        </div>
      ) : (
        rawBlocks.map((blk) => {
          const visibilityCls = [
            blk.styles?.hideOnMobile ? 'hidden sm:block' : '',
            blk.styles?.hideOnTablet ? 'sm:hidden lg:block' : '',
            blk.styles?.hideOnDesktop ? 'lg:hidden' : '',
          ]
            .filter(Boolean)
            .join(' ');

          const containerCls =
            blk.styles?.containerWidth === 'full' ? 'w-full px-4 sm:px-8' : 'max-w-6xl mx-auto px-4 sm:px-6';

          const sectionStyle: React.CSSProperties = {
            backgroundColor: blk.styles?.bgColor || undefined,
            color: blk.styles?.textColor || undefined,
            paddingTop: `${blk.styles?.paddingY ?? 28}px`,
            paddingBottom: `${blk.styles?.paddingY ?? 28}px`,
            textAlign: blk.styles?.textAlign || undefined,
          };

          const bType = blk.type as string;

          if (bType === 'announcement') {
            return (
              <div key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} flex flex-wrap items-center justify-center gap-2 text-xs font-semibold`}>
                  {blk.content.badge && (
                    <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-wider">
                      {blk.content.badge}
                    </span>
                  )}
                  <span>{blk.content.text}</span>
                </div>
              </div>
            );
          }

          if (bType === 'hero_banner' || bType === 'hero') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} grid grid-cols-1 lg:grid-cols-12 gap-8 items-center`}>
                  <div className={`space-y-4 ${blk.content.imageUrl ? 'lg:col-span-6' : 'lg:col-span-12'}`}>
                    {blk.content.badge && (
                      <span className="inline-block px-3 py-1 rounded-full bg-[#A085AB]/15 text-[#A085AB] text-xs font-bold uppercase tracking-wider">
                        {blk.content.badge}
                      </span>
                    )}
                    <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
                      {blk.content.headline || page.name}
                    </h1>
                    {blk.content.subheadline && (
                      <p className="text-sm sm:text-base opacity-85 leading-relaxed">{blk.content.subheadline}</p>
                    )}
                    {(blk.content.buttonText || blk.content.ctaText) && (
                      <div className="pt-2 flex flex-wrap gap-3 justify-center lg:justify-start">
                        <a
                          href={sanitizeUrl(blk.content.buttonLink || '#products')}
                          onClick={() => emitEvent('product_click')}
                          className="px-6 py-3 rounded-full bg-[#A085AB] hover:bg-[#C192D6] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm transition-colors"
                        >
                          <ShoppingBag className="w-4 h-4" />
                          <span>{blk.content.buttonText || blk.content.ctaText}</span>
                        </a>
                      </div>
                    )}
                  </div>
                  {blk.content.imageUrl && (
                    <div className="lg:col-span-6">
                      <img
                        src={sanitizeUrl(blk.content.imageUrl)}
                        alt={blk.content.headline || page.name}
                        loading={imgLoading}
                        className="w-full max-h-[460px] object-cover rounded-2xl shadow-lg"
                      />
                    </div>
                  )}
                </div>
              </section>
            );
          }

          if (bType === 'image_banner' || bType === 'image_and_text' || bType === 'brand_story') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} grid grid-cols-1 md:grid-cols-2 gap-8 items-center text-left`}>
                  <div className={blk.content.imageUrl ? 'space-y-3' : 'md:col-span-2 space-y-3 max-w-3xl mx-auto'}>
                    {(blk.content.heading || blk.content.title) && (
                      <h2 className="text-2xl sm:text-3xl font-bold">{blk.content.heading || blk.content.title}</h2>
                    )}
                    {blk.content.text && (
                      <p className="text-sm opacity-85 leading-relaxed whitespace-pre-line">{blk.content.text}</p>
                    )}
                    {blk.content.buttonText && (
                      <div className="pt-1">
                        <a
                          href={sanitizeUrl(blk.content.buttonLink || '#products')}
                          onClick={() => emitEvent('product_click')}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#A085AB] hover:bg-[#C192D6] text-white text-xs font-bold transition-colors"
                        >
                          <span>{blk.content.buttonText}</span>
                        </a>
                      </div>
                    )}
                  </div>
                  {blk.content.imageUrl && (
                    <img
                      src={sanitizeUrl(blk.content.imageUrl)}
                      alt={blk.content.heading || page.name}
                      loading={imgLoading}
                      className="w-full max-h-96 object-cover rounded-2xl shadow"
                    />
                  )}
                </div>
              </section>
            );
          }

          if (
            bType === 'text_section' ||
            bType === 'heading_text' ||
            bType === 'custom_text' ||
            bType === 'fabric_care' ||
            bType === 'delivery_info' ||
            bType === 'return_policy'
          ) {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={containerCls}>
                  <div className="max-w-3xl mx-auto space-y-2.5">
                    {(blk.content.heading || blk.content.title) && (
                      <h2 className="text-2xl font-bold">{blk.content.heading || blk.content.title}</h2>
                    )}
                    <p className="text-sm opacity-85 leading-relaxed whitespace-pre-line">
                      {blk.content.text ||
                        blk.content.description ||
                        (bType === 'delivery_info'
                          ? isBn
                            ? `ঢাকার ভেতরে ৳${deliverySettings.insideDhakaCharge} (${deliverySettings.estimatedInsideDhaka}) • ঢাকার বাইরে ৳${deliverySettings.outsideDhakaCharge} (${deliverySettings.estimatedOutsideDhaka})`
                            : `Inside Dhaka ৳${deliverySettings.insideDhakaCharge} (${deliverySettings.estimatedInsideDhaka}) • Outside Dhaka ৳${deliverySettings.outsideDhakaCharge} (${deliverySettings.estimatedOutsideDhaka})`
                          : bType === 'return_policy'
                          ? isBn
                            ? 'অব্যবহৃত পণ্যে ৭ দিনের সহজ সাইজ পরিবর্তন ও রিটার্ন সুবিধা।'
                            : '7-Day Easy Size Exchange & Hassle-free Return on unused garments with original tags.'
                          : '')}
                    </p>
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'benefits_features') {
            const list: { title: string; desc: string }[] = Array.isArray(blk.content.items)
              ? blk.content.items
              : [
                  {
                    title: isBn ? 'উন্নত মানের নিশ্চয়তা' : 'Authentic Quality',
                    desc: isBn ? 'প্রতিটি পণ্য নিখুঁত মান যাচাইয়ের পর ডেলিভারি করা হয়।' : 'Every item passes strict quality assurance before dispatch.',
                  },
                  {
                    title: isBn ? 'দ্রুত ডেলিভারি' : 'Fast Nationwide Delivery',
                    desc: isBn ? 'ঢাকা ও সারাদেশে নিরাপদ হোম ডেলিভারি।' : 'Reliable doorstep delivery inside Dhaka and nationwide.',
                  },
                  {
                    title: isBn ? 'ক্যাশ অন ডেলিভারি' : 'Cash on Delivery',
                    desc: isBn ? 'পণ্য হাতে পেয়ে যাচাই করে মূল্য পরিশোধের সুবিধা।' : 'Pay conveniently upon receiving your order.',
                  },
                ];
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={containerCls}>
                  <h2 className="text-2xl font-bold mb-4">{blk.content.heading || blk.title}</h2>
                  {blk.content.text && <p className="text-sm opacity-80 mb-5">{blk.content.text}</p>}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                    {list.map((it, idx) => (
                      <div key={idx} className="p-4 rounded-2xl border border-current/15 bg-black/5 space-y-1.5">
                        <div className="flex items-center gap-2 font-bold text-sm">
                          <Sparkles className="w-4 h-4 text-[#A085AB] shrink-0" />
                          <span>{it.title}</span>
                        </div>
                        <p className="text-xs opacity-80">{it.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'countdown') {
            const t = formatCountdown(countdownSecondsLeft);
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} flex flex-col items-center gap-3`}>
                  <div className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#A085AB]" />
                    <span>{blk.content.label || (isBn ? 'অফার শেষ হতে বাকি' : 'Limited Offer Ends In')}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-2xl sm:text-3xl font-black">
                    <span className="px-3.5 py-2 rounded-xl bg-black/15 border border-current/15">{t.hrs}h</span>
                    <span>:</span>
                    <span className="px-3.5 py-2 rounded-xl bg-black/15 border border-current/15">{t.mins}m</span>
                    <span>:</span>
                    <span className="px-3.5 py-2 rounded-xl bg-black/15 border border-current/15">{t.secs}s</span>
                  </div>
                  {blk.content.urgencyText && <p className="text-xs opacity-80">{blk.content.urgencyText}</p>}
                </div>
              </section>
            );
          }

          if (bType === 'scarcity_bar') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-2xl mx-auto`}>
                  <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center gap-2 text-xs font-bold text-rose-500">
                    <Flame className="w-4 h-4 shrink-0" />
                    <span>
                      {blk.content.text ||
                        (isBn
                          ? 'সীমিত স্টক! জনপ্রিয় সাইজগুলো দ্রুত শেষ হচ্ছে।'
                          : 'High Demand: Limited stock left in popular sizes.')}
                    </span>
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'coupon_display' || bType === 'offers_discounts') {
            const code = String(blk.content.code || page.campaignLink?.promoCode || 'ALVINA10');
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-2xl mx-auto`}>
                  <div className="p-5 rounded-2xl border-2 border-dashed border-[#A085AB]/60 bg-[#A085AB]/5 flex flex-wrap items-center justify-between gap-4">
                    <div className="text-left">
                      <div className="text-xs font-bold uppercase text-[#A085AB] flex items-center gap-1">
                        <Tag className="w-3.5 h-3.5" />
                        <span>{blk.content.heading || (isBn ? 'বিশেষ ক্যাম্পেইন কুপন' : 'Special Campaign Coupon')}</span>
                      </div>
                      <p className="text-sm font-semibold mt-0.5">
                        {blk.content.description ||
                          (isBn ? 'চেকআউটে কুপন কোডটি ব্যবহার করুন' : 'Apply at checkout for instant savings')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(code);
                        setCodCouponInput(code);
                        emitEvent('product_click');
                        showToast(isBn ? `কুপন ${code} কপি হয়েছে!` : `Coupon ${code} copied & applied!`, 'success');
                      }}
                      className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white font-mono text-sm font-bold flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                      <span>{code}</span>
                    </button>
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'single_product_spotlight') {
            if (page.websiteSection === 'Beauty Parlour') return null;
            const prod =
              products.find((p) => {
                const r = resolveProductForLanding(p);
                return Number(p.id) === Number(blk.content.productId) && r.isInStock;
              }) ||
              products.find((p) => {
                const r = resolveProductForLanding(p);
                return (page.productIds || []).includes(p.id) && r.isInStock;
              }) ||
              sectionEligibleCodProducts[0];
            if (!prod) return null;
            const resolved = resolveProductForLanding(prod);
            if (!resolved.isInStock) return null;
            const activeSize = selectedSizeByProd[prod.id] || resolved.availableSizes[0] || '38';

            return (
              <section key={blk.id} id="products" className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} grid grid-cols-1 md:grid-cols-12 gap-8 items-center`}>
                  <div className="md:col-span-5">
                    <img
                      src={prod.image || '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg'}
                      alt={prod.name}
                      loading={imgLoading}
                      className="w-full aspect-[4/5] object-cover rounded-2xl shadow-md"
                    />
                  </div>
                  <div className="md:col-span-7 text-left space-y-4">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#A085AB]/15 text-[#A085AB] text-[11px] font-bold">
                      {prod.category}
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-bold">{prod.name}</h2>
                    <div className="flex items-baseline gap-3">
                      <span className="text-2xl font-black text-[#A085AB] font-mono">
                        {formatTaka(resolved.effectivePrice, language)}
                      </span>
                      {resolved.discountPercent > 0 && (
                        <>
                          <span className="text-sm line-through opacity-55 font-mono">
                            {formatTaka(resolved.regularPrice, language)}
                          </span>
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600">
                            -{resolved.discountPercent}%
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm opacity-80">{prod.shortDescription || prod.description}</p>

                    <div>
                      <div className="text-xs font-bold mb-1.5">{isBn ? 'সাইজ নির্বাচন করুন:' : 'Select Size:'}</div>
                      <div className="flex flex-wrap gap-2">
                        {resolved.availableSizes.map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setSelectedSizeByProd((prev) => ({ ...prev, [prod.id]: sz }))}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                              activeSize === sz
                                ? 'bg-[#A085AB] border-[#A085AB] text-white'
                                : 'border-current/25 hover:border-[#A085AB]'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => handleAddProductToCart(prod, true)}
                        className="px-6 py-3 rounded-full bg-[#A085AB] hover:bg-[#C192D6] text-white text-xs font-bold cursor-pointer transition-colors"
                      >
                        {blk.content.buttonText || (isBn ? 'এখনই কিনুন' : 'Buy Now (Express Checkout)')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddProductToCart(prod, false)}
                        className="px-5 py-3 rounded-full border border-current/30 text-xs font-bold cursor-pointer"
                      >
                        {isBn ? 'কার্টে যোগ করুন' : 'Add to Cart'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          emitEvent('product_click', { productId: prod.id });
                          onOpenProduct(toStorefrontProduct(prod));
                        }}
                        className="px-4 py-3 rounded-full text-xs font-semibold underline cursor-pointer"
                      >
                        {isBn ? 'বিস্তারিত দেখুন' : 'Full Details'}
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          if (
            bType === 'product_grid' ||
            bType === 'product_carousel' ||
            bType === 'featured_products' ||
            bType === 'new_arrivals' ||
            bType === 'best_sellers' ||
            bType === 'shop_the_look' ||
            bType === 'product_bundles'
          ) {
            const sourceMode = blk.content.source;
            const sortMode =
              bType === 'featured_products' || sourceMode === 'featured'
                ? 'featured'
                : bType === 'best_sellers' || sourceMode === 'bestsellers'
                ? 'best_sellers'
                : bType === 'new_arrivals' || sourceMode === 'new_arrivals'
                ? 'new_arrivals'
                : 'all';
            const manualIds =
              Array.isArray(blk.content.manualProductIds) && blk.content.manualProductIds.length > 0
                ? blk.content.manualProductIds
                : page.productIds && page.productIds.length > 0 && sourceMode === 'manual'
                ? page.productIds
                : undefined;

            const resolvedList = resolveBlockProducts({
              products,
              websiteSection: page.websiteSection || 'General',
              manualProductIds: manualIds,
              categoryFilter: blk.content.selectedCategory,
              collectionId: blk.content.collectionId,
              collections: websiteCollections,
              dynamicCategories,
              sortMode,
              limit: Number(blk.content.limit || 8),
            });

            if (page.websiteSection === 'Beauty Parlour' || resolvedList.items.length === 0) {
              return null;
            }

            return (
              <section key={blk.id} id="products" className={visibilityCls} style={sectionStyle}>
                <div className={containerCls}>
                  {blk.content.heading && (
                    <h2 className="text-2xl sm:text-3xl font-bold mb-6">{blk.content.heading}</h2>
                  )}
                  <div
                    className={
                      bType === 'product_carousel'
                        ? 'flex gap-4 overflow-x-auto pb-3 snap-x'
                        : 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6'
                    }
                  >
                    {resolvedList.items.map((item) => {
                      const p = item.product;
                      const activeSize = selectedSizeByProd[p.id] || item.availableSizes[0] || 'Standard';
                      return (
                        <div
                          key={p.id}
                          className={`rounded-2xl border border-current/15 bg-black/5 overflow-hidden flex flex-col justify-between text-left ${
                            bType === 'product_carousel' ? 'w-60 shrink-0 snap-start' : ''
                          }`}
                        >
                          <div>
                            <div
                              onClick={() => {
                                emitEvent('product_click', { productId: p.id });
                                onOpenProduct(toStorefrontProduct(p));
                              }}
                              className="aspect-[3/4] relative overflow-hidden cursor-pointer group"
                            >
                              <img
                                src={p.image || '/src/assets/images/fashion_organza_dress_1791729125639.jpg'}
                                alt={p.name}
                                loading={imgLoading}
                                className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                              />
                              {item.discountPercent > 0 && blk.content.showDiscount !== false && (
                                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#A085AB] text-white text-[10px] font-bold">
                                  -{item.discountPercent}%
                                </span>
                              )}
                            </div>
                            <div className="p-3 space-y-1.5">
                              <div className="text-[10px] opacity-65 uppercase">{p.category}</div>
                              <h3
                                onClick={() => {
                                  emitEvent('product_click', { productId: p.id });
                                  onOpenProduct(toStorefrontProduct(p));
                                }}
                                className="text-xs sm:text-sm font-bold line-clamp-2 cursor-pointer hover:text-[#A085AB]"
                              >
                                {p.name}
                              </h3>
                              {blk.content.showPrice !== false && (
                                <div className="flex items-baseline gap-2 font-mono">
                                  <span className="text-sm font-black text-[#A085AB]">
                                    {formatTaka(item.effectivePrice, language)}
                                  </span>
                                  {item.discountPercent > 0 && (
                                    <span className="text-[11px] line-through opacity-55">
                                      {formatTaka(item.regularPrice, language)}
                                    </span>
                                  )}
                                </div>
                              )}
                              <div className="flex flex-wrap gap-1 pt-1">
                                {item.availableSizes.slice(0, 4).map((sz) => (
                                  <button
                                    key={sz}
                                    type="button"
                                    onClick={() => setSelectedSizeByProd((prev) => ({ ...prev, [p.id]: sz }))}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                                      activeSize === sz
                                        ? 'bg-[#A085AB] border-[#A085AB] text-white'
                                        : 'border-current/20 opacity-80'
                                    }`}
                                  >
                                    {sz}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                          <div className="p-3 pt-0 flex gap-1.5">
                            {blk.content.showAddToCart !== false && (
                              <button
                                type="button"
                                onClick={() => handleAddProductToCart(p, false)}
                                className="flex-1 py-2 rounded-xl border border-current/25 text-[11px] font-bold hover:border-[#A085AB] cursor-pointer"
                              >
                                {isBn ? 'কার্ট' : 'Add to Cart'}
                              </button>
                            )}
                            {blk.content.showBuyNow !== false && (
                              <button
                                type="button"
                                onClick={() => handleAddProductToCart(p, true)}
                                className="flex-1 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white text-[11px] font-bold cursor-pointer transition-colors"
                              >
                                {isBn ? 'কিনুন' : 'Buy Now'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'category_grid' || bType === 'product_categories') {
            if (page.websiteSection === 'Beauty Parlour') return null;
            const scopedCats = dynamicCategories.filter((cat) => {
              const matchingInStock = products.filter(
                (p) =>
                  resolveProductForLanding(p).isInStock &&
                  p.status === 'Active' &&
                  p.category === cat.name &&
                  (page.websiteSection === 'Dress'
                    ? normalizeProductSection(p) === 'Dress'
                    : page.websiteSection === 'Skincare'
                    ? normalizeProductSection(p) === 'Skincare'
                    : true)
              );
              return matchingInStock.length > 0;
            });
            if (scopedCats.length === 0) return null;
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={containerCls}>
                  <h2 className="text-xl font-bold mb-4">
                    {blk.content.heading || (isBn ? 'ক্যাটাগরি অনুযায়ী দেখুন' : 'Shop by Category')}
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {scopedCats.slice(0, 8).map((cat) => (
                      <div key={cat.id} className="p-4 rounded-xl border border-current/15 bg-black/5 text-center">
                        <div className="font-bold text-sm">{cat.name}</div>
                        <div className="text-[11px] opacity-65 mt-0.5">
                          {
                            products.filter(
                              (p) => resolveProductForLanding(p).isInStock && p.category === cat.name
                            ).length
                          }{' '}
                          {isBn ? 'টি পণ্য' : 'items'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'beauty_services') {
            const activeServices = beautyServices
              .filter((s) => s.isActive !== false && s.status !== 'Disabled')
              .slice(0, Number(blk.content.limit || 6));
            if (activeServices.length === 0) return null;
            return (
              <section key={blk.id} id="beauty-services" className={visibilityCls} style={sectionStyle}>
                <div className={containerCls}>
                  <h2 className="text-2xl font-bold mb-5">
                    {blk.content.heading || (isBn ? 'বিউটি পার্লার সার্ভিসসমূহ' : 'Beauty Parlour Services')}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-left">
                    {activeServices.map((srv) => {
                      const title = isBn ? srv.nameBn || srv.nameEn : srv.nameEn || srv.nameBn;
                      const desc = isBn ? srv.shortDescBn || srv.shortDescEn : srv.shortDescEn || srv.shortDescBn;
                      return (
                        <div
                          key={srv.id}
                          className="rounded-2xl border border-current/15 bg-black/5 overflow-hidden flex flex-col justify-between"
                        >
                          {srv.images?.[0] && (
                            <img
                              src={sanitizeUrl(srv.images[0])}
                              alt={title}
                              loading={imgLoading}
                              className="w-full h-44 object-cover"
                            />
                          )}
                          <div className="p-4 space-y-2 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-bold text-sm">{title}</h3>
                              <span className="font-mono font-bold text-sm text-[#A085AB] shrink-0">
                                {formatTaka(srv.price, language)}
                              </span>
                            </div>
                            <p className="text-xs opacity-80 line-clamp-2">{desc}</p>
                            <div className="text-[11px] opacity-65 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{srv.durationMinutes} {isBn ? 'মিনিট' : 'mins'}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'appointment_booking_cta') {
            return (
              <section key={blk.id} id="booking" className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-3xl mx-auto text-center space-y-3`}>
                  <h2 className="text-2xl font-bold">
                    {blk.content.heading || (isBn ? 'আপনার অ্যাপয়েন্টমেন্ট বুক করুন' : 'Book Your Appointment')}
                  </h2>
                  {blk.content.text && <p className="text-sm opacity-80">{blk.content.text}</p>}
                  <div className="pt-1">
                    <a
                      href={sanitizeUrl(blk.content.buttonLink || '#lead-form')}
                      onClick={() => emitEvent('product_click')}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#A085AB] hover:bg-[#C192D6] text-white text-xs font-bold transition-colors"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>{blk.content.buttonText || (isBn ? 'এখনই বুক করুন' : 'Book Now')}</span>
                    </a>
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'contact_info' || bType === 'location_info') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-3xl mx-auto`}>
                  <div className="p-6 rounded-2xl border border-current/15 bg-black/5 text-left space-y-2.5">
                    <h3 className="text-lg font-bold flex items-center gap-2">
                      {bType === 'location_info' ? (
                        <MapPin className="w-5 h-5 text-[#A085AB]" />
                      ) : (
                        <Phone className="w-5 h-5 text-[#A085AB]" />
                      )}
                      <span>{blk.content.heading || blk.title}</span>
                    </h3>
                    {blk.content.text && <p className="text-sm opacity-85 whitespace-pre-line">{blk.content.text}</p>}
                    {blk.content.phone && (
                      <div className="text-xs font-mono font-semibold">{blk.content.phone}</div>
                    )}
                    {blk.content.address && <div className="text-xs opacity-80">{blk.content.address}</div>}
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'size_guide') {
            const firstGuideRows = sizeGuides[0]?.rows || sizeGuides[0]?.measurements || [];
            const rows =
              firstGuideRows.length > 0
                ? firstGuideRows.map((r) => ({ size: r.size, bust: r.chest, length: r.length }))
                : [
                    { size: '36', bust: '36"', length: '44"' },
                    { size: '38', bust: '38"', length: '45"' },
                    { size: '40', bust: '40"', length: '46"' },
                    { size: '42', bust: '42"', length: '46"' },
                    { size: '44', bust: '44"', length: '47"' },
                    { size: '46', bust: '46"', length: '47"' },
                  ];
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-3xl mx-auto`}>
                  <h3 className="text-lg font-bold flex items-center gap-2 mb-3">
                    <Ruler className="w-5 h-5 text-[#A085AB]" />
                    <span>{isBn ? 'ALVINA সাইজ গাইড (৩৬–৫৬)' : 'ALVINA Size Guide (36–56)'}</span>
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-current/15">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-black/10">
                        <tr>
                          <th className="p-2.5">{isBn ? 'সাইজ' : 'Size'}</th>
                          <th className="p-2.5">{isBn ? 'চেস্ট / বাস্ট' : 'Chest / Bust'}</th>
                          <th className="p-2.5">{isBn ? 'দৈর্ঘ্য' : 'Length'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-current/10">
                        {rows.map((r) => (
                          <tr key={r.size}>
                            <td className="p-2.5 font-bold font-mono">{r.size}</td>
                            <td className="p-2.5 font-mono">{r.bust}</td>
                            <td className="p-2.5 font-mono">{r.length}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'reviews_carousel' || bType === 'testimonials') {
            const approved = resolveApprovedLandingReviews(
              reviews,
              page.productIds,
              6,
              page.websiteSection || 'General'
            );
            if (approved.length === 0) return null;
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={containerCls}>
                  <h2 className="text-2xl font-bold mb-5">
                    {blk.content.heading || (isBn ? 'কাস্টমার রিভিউ' : 'Verified Customer Reviews')}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {approved.map((rv) => (
                      <div key={rv.id} className="p-4 rounded-2xl border border-current/15 bg-black/5 text-left space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs">{rv.customerName}</span>
                          <span className="text-amber-400 text-xs">{'★'.repeat(rv.rating)}</span>
                        </div>
                        <p className="text-xs opacity-85 leading-relaxed">{rv.comment}</p>
                        <div className="text-[10px] opacity-55">{rv.productName}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'trust_badges') {
            const badges = [
              { icon: Truck, label: blk.content.badge1 || (isBn ? 'ক্যাশ অন ডেলিভারি' : 'Cash on Delivery') },
              { icon: RefreshCw, label: blk.content.badge2 || (isBn ? '৭ দিনের সহজ এক্সচেঞ্জ' : '7-Day Easy Exchange') },
              { icon: Sparkles, label: blk.content.badge3 || (isBn ? '১০০% আসল মান' : '100% Authentic Quality') },
              { icon: ShieldCheck, label: blk.content.badge4 || (isBn ? 'দেখে পেমেন্ট সুবিধা' : 'Check Before Payment') },
            ];
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} grid grid-cols-2 sm:grid-cols-4 gap-3`}>
                  {badges.map((b, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl border border-current/15 bg-black/5 flex items-center justify-center gap-2 text-xs font-bold"
                    >
                      <b.icon className="w-4 h-4 text-[#A085AB] shrink-0" />
                      <span>{b.label}</span>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (bType === 'two_column_section' || bType === 'three_column_section') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} grid grid-cols-1 md:grid-cols-2 gap-8 items-center text-left`}>
                  <div className="space-y-3">
                    <h3 className="text-2xl font-bold">{blk.content.leftTitle || blk.content.heading || blk.title}</h3>
                    <p className="text-sm opacity-85 leading-relaxed">{blk.content.leftBody || blk.content.text}</p>
                  </div>
                  {blk.content.rightImage && (
                    <img
                      src={sanitizeUrl(blk.content.rightImage)}
                      alt={blk.content.leftTitle || 'Story'}
                      loading={imgLoading}
                      className="w-full h-72 object-cover rounded-2xl shadow"
                    />
                  )}
                </div>
              </section>
            );
          }

          if (bType === 'faq_accordion' || bType === 'faq') {
            const items: { q: string; a: string }[] = Array.isArray(blk.content.items)
              ? blk.content.items
              : [
                  {
                    q: isBn ? 'ক্যাশ অন ডেলিভারিতে কত সময় লাগে?' : 'How long does Cash on Delivery take?',
                    a: isBn
                      ? `ঢাকার ভেতরে: ${deliverySettings.estimatedInsideDhaka}। ঢাকার বাইরে: ${deliverySettings.estimatedOutsideDhaka}।`
                      : `Inside Dhaka: ${deliverySettings.estimatedInsideDhaka}. Outside Dhaka: ${deliverySettings.estimatedOutsideDhaka}.`,
                  },
                  {
                    q: isBn ? 'প্রয়োজনে সাইজ পরিবর্তন করা যাবে?' : 'Can I exchange the size if needed?',
                    a: isBn
                      ? 'হ্যাঁ, অব্যবহৃত পণ্যে ৭ দিনের মধ্যে সহজ সাইজ এক্সচেঞ্জ সুবিধা রয়েছে।'
                      : 'Yes! ALVINA provides a 7-day easy size exchange guarantee on unworn items.',
                  },
                ];
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-3xl mx-auto text-left space-y-2`}>
                  <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-[#A085AB]" />
                    <span>{blk.content.heading || (isBn ? 'সচরাচর জিজ্ঞাসা' : 'Frequently Asked Questions')}</span>
                  </h3>
                  {items.map((it, idx) => (
                    <div key={idx} className="rounded-xl border border-current/15 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(openFaqIdx === idx ? null : idx)}
                        className="w-full px-4 py-3 text-left text-xs font-bold flex items-center justify-between cursor-pointer"
                      >
                        <span>{it.q}</span>
                        <span>{openFaqIdx === idx ? '−' : '+'}</span>
                      </button>
                      {openFaqIdx === idx && <div className="px-4 pb-3 text-xs opacity-80">{it.a}</div>}
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (bType === 'whatsapp_contact' || bType === 'whatsapp_cta') {
            const href = buildWhatsappLink(
              blk.content.prefillMessage ||
                page.whatsappCta?.prefillMessage ||
                (isBn
                  ? `হ্যালো ALVINA, আমি "${page.name}" ক্যাম্পেইন সম্পর্কে জানতে চাই।`
                  : `Hello ALVINA, I am viewing campaign "${page.name}" and need assistance.`),
              blk.content.phoneNumber || page.whatsappCta?.phoneNumber
            );
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} text-center`}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => emitEvent('product_click')}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#25D366] text-white text-xs font-bold shadow"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>
                      {blk.content.buttonText ||
                        (isBn ? 'হোয়াটসঅ্যাপে কথা বলুন' : 'Chat with ALVINA Stylist on WhatsApp')}
                    </span>
                  </a>
                </div>
              </section>
            );
          }

          if (bType === 'newsletter_form') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-xl mx-auto`}>
                  <div className="p-6 rounded-2xl border border-current/15 bg-black/5 space-y-3">
                    <h3 className="text-lg font-bold flex items-center justify-center gap-2">
                      <Mail className="w-5 h-5 text-[#A085AB]" />
                      <span>{blk.content.heading || (isBn ? 'নিউজলেটারে যুক্ত হোন' : 'Join ALVINA VIP Newsletter')}</span>
                    </h3>
                    {newsSaved ? (
                      <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-600 text-xs font-bold flex items-center justify-center gap-2">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isBn ? 'সাবস্ক্রাইব সম্পন্ন হয়েছে!' : 'Subscribed! Watch your inbox for VIP drops.'}</span>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!newsEmail.trim()) return;
                          onNewsletterSubscribed?.({
                            id: `sub-${Date.now()}`,
                            email: newsEmail.trim(),
                            name: newsName.trim() || undefined,
                            source: 'landing',
                            slug: page.slug,
                            subscribedAt: new Date().toISOString(),
                          });
                          emitEvent('form_submit');
                          setNewsSaved(true);
                          showToast(isBn ? 'নিউজলেটার সাবস্ক্রিপশন সম্পন্ন!' : 'Subscribed to ALVINA VIP list!', 'success');
                        }}
                        className="flex flex-col sm:flex-row gap-2"
                      >
                        <input
                          type="text"
                          value={newsName}
                          onChange={(e) => setNewsName(e.target.value)}
                          placeholder={isBn ? 'আপনার নাম' : 'Your Name'}
                          className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 text-xs outline-none"
                        />
                        <input
                          type="email"
                          required
                          value={newsEmail}
                          onChange={(e) => setNewsEmail(e.target.value)}
                          placeholder={isBn ? 'ইমেইল ঠিকানা' : 'Email address'}
                          className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 text-xs outline-none"
                        />
                        <button
                          type="submit"
                          className="px-5 py-2.5 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white text-xs font-bold cursor-pointer transition-colors"
                        >
                          {blk.content.buttonText || (isBn ? 'সাবস্ক্রাইব' : 'Subscribe')}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'lead_form') {
            const linkedForm = blk.content.formId
              ? landingForms.find((f) => f.id === blk.content.formId && f.status === 'Active')
              : undefined;
            const blockValues = leadValuesByBlock[blk.id] || {};
            const blockError = leadErrorByBlock[blk.id];
            const blockSuccess = leadSuccessByBlock[blk.id];

            return (
              <section key={blk.id} id="lead-form" className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-xl mx-auto`}>
                  <div className="p-6 rounded-2xl border border-current/15 bg-black/5 space-y-3 text-left">
                    <h3 className="text-lg font-bold text-center">
                      {linkedForm?.name || blk.content.formTitle || blk.content.heading || (isBn ? 'তথ্য ও যোগাযোগ ফর্ম' : 'Request Information')}
                    </h3>
                    {blockSuccess ? (
                      <div className="p-4 rounded-xl bg-emerald-500/15 text-emerald-600 text-xs font-bold text-center">
                        {blockSuccess}
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => handleLeadFormBlockSubmit(e, blk, linkedForm)}
                        className="space-y-2.5 text-xs"
                      >
                        {/* Anti-spam honeypot field */}
                        <input
                          type="text"
                          tabIndex={-1}
                          autoComplete="off"
                          aria-hidden="true"
                          value={leadHoneypotByBlock[blk.id] || ''}
                          onChange={(e) =>
                            setLeadHoneypotByBlock((prev) => ({ ...prev, [blk.id]: e.target.value }))
                          }
                          className="hidden"
                        />

                        {linkedForm ? (
                          <>
                            {linkedForm.fields.map((field) => {
                              const val = blockValues[field.name] ?? '';
                              const setVal = (nextVal: any) =>
                                setLeadValuesByBlock((prev) => ({
                                  ...prev,
                                  [blk.id]: { ...(prev[blk.id] || {}), [field.name]: nextVal },
                                }));

                              if (field.type === 'textarea') {
                                return (
                                  <div key={field.id} className="space-y-1">
                                    <label className="font-semibold block">
                                      {field.label} {field.required ? '*' : ''}
                                    </label>
                                    <textarea
                                      rows={3}
                                      required={field.required}
                                      value={String(val)}
                                      onChange={(e) => setVal(e.target.value)}
                                      placeholder={field.placeholder || field.label}
                                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                                    />
                                  </div>
                                );
                              }
                              if (field.type === 'dropdown') {
                                return (
                                  <div key={field.id} className="space-y-1">
                                    <label className="font-semibold block">
                                      {field.label} {field.required ? '*' : ''}
                                    </label>
                                    <select
                                      required={field.required}
                                      value={String(val)}
                                      onChange={(e) => setVal(e.target.value)}
                                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                                    >
                                      <option value="">{field.placeholder || (isBn ? 'নির্বাচন করুন' : 'Select...')}</option>
                                      {(field.options || []).map((opt) => (
                                        <option key={opt} value={opt}>
                                          {opt}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                );
                              }
                              if (field.type === 'radio') {
                                return (
                                  <div key={field.id} className="space-y-1">
                                    <label className="font-semibold block">
                                      {field.label} {field.required ? '*' : ''}
                                    </label>
                                    <div className="flex flex-wrap gap-3">
                                      {(field.options || []).map((opt) => (
                                        <label key={opt} className="inline-flex items-center gap-1.5 cursor-pointer">
                                          <input
                                            type="radio"
                                            name={`${blk.id}-${field.id}`}
                                            checked={val === opt}
                                            onChange={() => setVal(opt)}
                                          />
                                          <span>{opt}</span>
                                        </label>
                                      ))}
                                    </div>
                                  </div>
                                );
                              }
                              if (field.type === 'checkbox') {
                                return (
                                  <label key={field.id} className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(val)}
                                      onChange={(e) => setVal(e.target.checked)}
                                    />
                                    <span>
                                      {field.label} {field.required ? '*' : ''}
                                    </span>
                                  </label>
                                );
                              }
                              return (
                                <div key={field.id} className="space-y-1">
                                  <label className="font-semibold block">
                                    {field.label} {field.required ? '*' : ''}
                                  </label>
                                  <input
                                    type={field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : 'text'}
                                    required={field.required}
                                    value={String(val)}
                                    onChange={(e) => setVal(e.target.value)}
                                    placeholder={field.placeholder || field.label}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                                  />
                                </div>
                              );
                            })}
                            {linkedForm.consentEnabled && (
                              <label className="flex items-start gap-2 pt-1 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(leadConsentByBlock[blk.id])}
                                  onChange={(e) =>
                                    setLeadConsentByBlock((prev) => ({ ...prev, [blk.id]: e.target.checked }))
                                  }
                                />
                                <span className="opacity-85">
                                  {linkedForm.consentText} {linkedForm.consentRequired ? '*' : ''}
                                </span>
                              </label>
                            )}
                          </>
                        ) : (
                          <>
                            <input
                              type="text"
                              required
                              value={String(blockValues.name || '')}
                              onChange={(e) =>
                                setLeadValuesByBlock((prev) => ({
                                  ...prev,
                                  [blk.id]: { ...(prev[blk.id] || {}), name: e.target.value },
                                }))
                              }
                              placeholder={isBn ? 'আপনার পূর্ণ নাম *' : 'Full Name *'}
                              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                            />
                            <input
                              type="tel"
                              inputMode="numeric"
                              required
                              value={String(blockValues.phone || '')}
                              onChange={(e) =>
                                setLeadValuesByBlock((prev) => ({
                                  ...prev,
                                  [blk.id]: { ...(prev[blk.id] || {}), phone: e.target.value },
                                }))
                              }
                              placeholder={isBn ? 'মোবাইল নম্বর (01XXXXXXXXX) *' : 'Mobile Number (01XXXXXXXXX) *'}
                              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                            />
                            <input
                              type="text"
                              value={String(blockValues.note || '')}
                              onChange={(e) =>
                                setLeadValuesByBlock((prev) => ({
                                  ...prev,
                                  [blk.id]: { ...(prev[blk.id] || {}), note: e.target.value },
                                }))
                              }
                              placeholder={isBn ? 'আপনার বার্তা বা প্রশ্ন' : 'Inquiry / Preferred Item'}
                              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                            />
                          </>
                        )}

                        {blockError && <p className="text-[11px] font-semibold text-rose-500">{blockError}</p>}

                        <button
                          type="submit"
                          disabled={leadSubmittingBlock === blk.id}
                          className="w-full py-2.5 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] disabled:opacity-50 text-white font-bold cursor-pointer transition-colors"
                        >
                          {leadSubmittingBlock === blk.id
                            ? isBn
                              ? 'জমা হচ্ছে...'
                              : 'Submitting...'
                            : blk.content.buttonText || (isBn ? 'জমা দিন' : 'Submit')}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'quick_cod_form') {
            if (page.websiteSection === 'Beauty Parlour' || sectionEligibleCodProducts.length === 0) {
              return null;
            }
            const insideFee = Number(blk.content.insideDhakaDelivery ?? deliverySettings.insideDhakaCharge ?? 70);
            const outsideFee = Number(blk.content.outsideDhakaDelivery ?? deliverySettings.outsideDhakaCharge ?? 130);
            const activeCodProd =
              sectionEligibleCodProducts.find((p) => Number(p.id) === Number(codProductId)) ||
              sectionEligibleCodProducts[0];
            const codResolved = activeCodProd ? resolveProductForLanding(activeCodProd) : null;
            const subtotal = (codResolved?.effectivePrice || 0) * Math.max(1, codQty);
            const delivery = codZone === 'dhaka' ? insideFee : outsideFee;

            return (
              <section key={blk.id} id="landing-cod-form" className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-2xl mx-auto`}>
                  <div className="p-6 sm:p-8 rounded-2xl border border-current/20 bg-black/5 text-left space-y-4">
                    <div className="text-center space-y-1">
                      <h2 className="text-2xl font-bold">
                        {blk.content.formTitle || (isBn ? 'এক্সপ্রেস ক্যাশ অন ডেলিভারি অর্ডার' : 'Complete Your Express COD Order')}
                      </h2>
                      {blk.content.formSubtitle && <p className="text-xs opacity-75">{blk.content.formSubtitle}</p>}
                    </div>

                    {codSubmittedOrder ? (
                      <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
                        <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                        <h3 className="text-lg font-bold">
                          {isBn
                            ? `অর্ডার #${codSubmittedOrder.orderNumber} নিশ্চিত হয়েছে!`
                            : `Order #${codSubmittedOrder.orderNumber} Confirmed!`}
                        </h3>
                        <p className="text-xs opacity-80">
                          {isBn ? 'ডেলিভারিতে প্রদেয়:' : 'Total Payable on Delivery:'}{' '}
                          <strong className="font-mono">{formatTaka(codSubmittedOrder.total, language)}</strong>
                        </p>
                        <button
                          type="button"
                          onClick={() => setCodSubmittedOrder(null)}
                          className="mt-2 px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white text-xs font-bold cursor-pointer"
                        >
                          {isBn ? 'আরেকটি অর্ডার করুন' : 'Place Another Order'}
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={(e) => handleQuickCodSubmit(e, insideFee, outsideFee)} className="space-y-3 text-xs">
                        {codError && (
                          <div className="p-3 rounded-xl bg-rose-500/15 text-rose-500 font-semibold">{codError}</div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="sm:col-span-2">
                            <label className="block font-semibold mb-1">{isBn ? 'পণ্য নির্বাচন' : 'Select Product'}</label>
                            <select
                              value={codProductId}
                              onChange={(e) => setCodProductId(Number(e.target.value))}
                              className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                            >
                              {sectionEligibleCodProducts.map((p) => {
                                const r = resolveProductForLanding(p);
                                return (
                                  <option key={p.id} value={p.id}>
                                    {p.name} — ৳{r.effectivePrice}
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block font-semibold mb-1">{isBn ? 'সাইজ' : 'Size'}</label>
                              <select
                                value={codSize}
                                onChange={(e) => setCodSize(e.target.value)}
                                className="w-full px-2.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                              >
                                {(codResolved?.availableSizes || ['36', '38', '40', '42', '44', '46']).map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block font-semibold mb-1">{isBn ? 'পরিমাণ' : 'Qty'}</label>
                              <input
                                type="number"
                                min={1}
                                max={10}
                                value={codQty}
                                onChange={(e) => setCodQty(Math.max(1, Number(e.target.value) || 1))}
                                className="w-full px-2.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none font-mono"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            required
                            value={codName}
                            onChange={(e) => setCodName(e.target.value)}
                            placeholder={isBn ? 'ক্রেতার পূর্ণ নাম *' : 'Customer Full Name *'}
                            className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                          />
                          <div className="space-y-1">
                            <input
                              type="tel"
                              inputMode="numeric"
                              required
                              value={codPhone}
                              onChange={(e) => {
                                setCodPhone(e.target.value);
                                if (codError) setCodError(null);
                              }}
                              placeholder={isBn ? '১১ ডিজিটের মোবাইল নম্বর *' : '11-Digit Mobile (01XXXXXXXXX) *'}
                              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none tabular-nums"
                            />
                            {codPhone.trim().length > 0 && !validateBdPhone11(codPhone).valid && (
                              <p className="text-[10px] text-rose-500 font-semibold px-1">
                                {isBn
                                  ? `১১ ডিজিট প্রয়োজন (${validateBdPhone11(codPhone).digitCount}/11)`
                                  : `Must be 11 digits (${validateBdPhone11(codPhone).digitCount}/11)`}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setCodZone('dhaka')}
                            className={`py-2.5 px-3 rounded-xl border font-bold text-left cursor-pointer ${
                              codZone === 'dhaka' ? 'border-[#A085AB] bg-[#A085AB]/15 text-[#A085AB]' : 'border-current/20'
                            }`}
                          >
                            {isBn ? `ঢাকার ভেতরে (৳${insideFee})` : `Inside Dhaka (৳${insideFee})`}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCodZone('outside')}
                            className={`py-2.5 px-3 rounded-xl border font-bold text-left cursor-pointer ${
                              codZone === 'outside' ? 'border-[#A085AB] bg-[#A085AB]/15 text-[#A085AB]' : 'border-current/20'
                            }`}
                          >
                            {isBn ? `ঢাকার বাইরে (৳${outsideFee})` : `Outside Dhaka (৳${outsideFee})`}
                          </button>
                        </div>

                        <textarea
                          rows={2}
                          required
                          value={codAddress}
                          onChange={(e) => setCodAddress(e.target.value)}
                          placeholder={
                            isBn
                              ? 'সম্পূর্ণ ডেলিভারি ঠিকানা (বাসা, রোড, এলাকা, থানা, জেলা) *'
                              : 'Full Delivery Address (House, Road, Area, Thana, District) *'
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={codCouponInput}
                            onChange={(e) => setCodCouponInput(e.target.value)}
                            placeholder={isBn ? 'প্রোমো কোড (ঐচ্ছিক)' : 'Promo Code (Optional)'}
                            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 font-mono outline-none"
                          />
                          <input
                            type="text"
                            value={codNote}
                            onChange={(e) => setCodNote(e.target.value)}
                            placeholder={isBn ? 'ডেলিভারি নোট (ঐচ্ছিক)' : 'Delivery Note (Optional)'}
                            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                          />
                        </div>

                        <div className="p-3 rounded-xl bg-black/10 flex items-center justify-between font-mono text-xs">
                          <span>
                            {isBn
                              ? `সাবটোটাল ৳${subtotal} + ডেলিভারি ৳${delivery}`
                              : `Subtotal ৳${subtotal} + Delivery ৳${delivery}`}
                          </span>
                          <span className="text-base font-black text-[#A085AB]">
                            {isBn ? `মোট: ৳${subtotal + delivery}` : `Total: ৳${subtotal + delivery}`}
                          </span>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-3.5 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                          <Check className="w-4 h-4" />
                          <span>{isBn ? 'ক্যাশ অন ডেলিভারি অর্ডার নিশ্চিত করুন' : 'Confirm Cash on Delivery Order'}</span>
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'video_embed') {
            const embedUrl = getYoutubeOrVimeoEmbed(String(blk.content.videoUrl || blk.content.url || ''));
            if (!embedUrl) return null;
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-4xl mx-auto space-y-3`}>
                  {blk.content.heading && <h2 className="text-2xl font-bold">{blk.content.heading}</h2>}
                  <div className="aspect-video rounded-2xl overflow-hidden border border-current/15">
                    <iframe
                      src={embedUrl}
                      title={blk.title || 'Campaign Video'}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              </section>
            );
          }

          if (bType === 'image_gallery') {
            const imgs: string[] = Array.isArray(blk.content.images)
              ? blk.content.images
              : blk.content.imageUrl
              ? [blk.content.imageUrl]
              : [];
            if (imgs.length === 0) return null;
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} grid grid-cols-1 sm:grid-cols-3 gap-4`}>
                  {imgs.map((src, i) => (
                    <img
                      key={i}
                      src={sanitizeUrl(src)}
                      alt={`Gallery ${i + 1}`}
                      loading={imgLoading}
                      className="w-full h-64 object-cover rounded-2xl"
                    />
                  ))}
                </div>
              </section>
            );
          }

          if (bType === 'divider_spacer') {
            return <div key={blk.id} style={{ height: `${blk.styles?.paddingY ?? 24}px` }} />;
          }

          if (bType === 'custom_html') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div
                  className={`${containerCls} prose max-w-none`}
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(String(blk.content.html || ''), false) }}
                />
              </section>
            );
          }

          return (
            <section key={blk.id} className={visibilityCls} style={sectionStyle}>
              <div className={containerCls}>
                <div className="font-bold text-lg">{blk.content.heading || blk.title}</div>
                {blk.content.text && <p className="text-sm opacity-80 mt-1">{blk.content.text}</p>}
              </div>
            </section>
          );
        })
      )}

      {whatsappFloatingHref && (
        <a
          href={whatsappFloatingHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => emitEvent('product_click')}
          className="fixed bottom-5 right-5 z-40 px-4 py-3 rounded-full bg-[#25D366] text-white text-xs font-bold shadow-lg inline-flex items-center gap-2 hover:opacity-95"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{page.whatsappCta?.buttonLabel || (isBn ? 'হোয়াটসঅ্যাপে অর্ডার' : 'Order on WhatsApp')}</span>
        </a>
      )}
    </div>
  );
};
