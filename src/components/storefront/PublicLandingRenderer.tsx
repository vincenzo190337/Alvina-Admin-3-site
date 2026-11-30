import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  HelpCircle,
  Mail,
  MessageCircle,
  Package,
  RefreshCw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Truck,
} from 'lucide-react';
import {
  CustomerReview,
  DynamicCategory,
  LandingAnalyticsEvent,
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
import {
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

function extractUrlUtm(): { utmSource?: string; utmCampaign?: string } {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const hashQuery = window.location.hash.includes('?') ? window.location.hash.split('?')[1] : '';
    const hashParams = new URLSearchParams(hashQuery);
    const utmSource = hashParams.get('utm_source') || searchParams.get('utm_source') || undefined;
    const utmCampaign = hashParams.get('utm_campaign') || searchParams.get('utm_campaign') || undefined;
    return { utmSource, utmCampaign };
  } catch {
    return {};
  }
}

function detectTrafficSource(
  utmSource?: string
): LandingAnalyticsEvent['trafficSource'] {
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

function isLandingPubliclyVisible(page: LandingPage): { visible: boolean; reason?: string } {
  if (page.deletedAt) return { visible: false, reason: 'This landing page is no longer available.' };
  if (page.visibility === 'private') return { visible: false, reason: 'This page is private.' };
  const now = Date.now();
  if (page.expiryAt) {
    const exp = new Date(page.expiryAt).getTime();
    if (Number.isFinite(exp) && exp < now) {
      return { visible: false, reason: 'This campaign offer has expired.' };
    }
  }
  if (page.status === 'Published') return { visible: true };
  if (page.status === 'Scheduled' && page.scheduledAt) {
    const sched = new Date(page.scheduledAt).getTime();
    if (Number.isFinite(sched) && sched <= now) {
      return { visible: true };
    }
    return { visible: false, reason: 'This campaign is scheduled to launch soon.' };
  }
  return { visible: false, reason: 'This landing page is currently not published.' };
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

  // Resolve active redirect rule (loop-safe)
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

  // Persistent A/B variant selection per visitor & page
  const abVariant = useMemo<'A' | 'B'>(() => {
    if (!page?.abTest?.enabled || page.abTest.status !== 'Running') return 'A';
    if (!Array.isArray(page.abTest.variantBBlocks) || page.abTest.variantBBlocks.length === 0) return 'A';
    try {
      const storageKey = `alvina_ab_${page.id}`;
      const existing = localStorage.getItem(storageKey);
      if (existing === 'A' || existing === 'B') return existing;
      const pct = Math.min(90, Math.max(10, Number(page.abTest.trafficSplitPercent ?? 50)));
      const assigned: 'A' | 'B' = Math.random() * 100 < pct ? 'B' : 'A';
      localStorage.setItem(storageKey, assigned);
      return assigned;
    } catch {
      return 'A';
    }
  }, [page]);

  const urlUtm = useMemo(() => extractUrlUtm(), []);
  const effectiveUtmSource = urlUtm.utmSource || page?.campaignLink?.utmSource;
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

  // Document SEO metadata + view event (fire once per pageId/variant)
  const trackedViewKeyRef = useRef<string>('');
  useEffect(() => {
    if (!page) return;
    const visibilityCheck = isLandingPubliclyVisible(page);
    if (!visibilityCheck.visible && !allowDraftPreview) return;

    document.title = page.seoTitle || page.pageTitle || `${page.name} | ALVINA`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && page.seoDescription) {
      metaDesc.setAttribute('content', page.seoDescription);
    }
    const key = `${page.id}:${abVariant}`;
    if (trackedViewKeyRef.current !== key) {
      trackedViewKeyRef.current = key;
      emitEvent('view');
    }
  }, [page?.id, abVariant, allowDraftPreview]);

  // Helper to resolve AlvinaProduct for storefront cart/modal from ERP Product
  const toStorefrontProduct = (erpProd: Product): AlvinaProduct => {
    const match = catalog.find(
      (c) => c.erpId === erpProd.id || (erpProd.sku && c.sku.toUpperCase() === erpProd.sku.toUpperCase())
    );
    if (match) return match;
    const resolved = resolveProductForLanding(erpProd);
    const dept = (erpProd.mainDepartment || '').toLowerCase().includes('skin') ? 'skincare' : 'dress';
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

  // Interactive selections per product id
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

  // Quick COD Form state
  const [codProductId, setCodProductId] = useState<number>(() => {
    const first = products.find((p) => p.status === 'Active') || products[0];
    return first?.id || 0;
  });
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
    if (page?.productIds && page.productIds.length > 0) {
      setCodProductId(page.productIds[0]);
    }
  }, [page?.id]);

  // Newsletter / Lead states
  const [newsEmail, setNewsEmail] = useState('');
  const [newsName, setNewsName] = useState('');
  const [newsSaved, setNewsSaved] = useState(false);

  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadNote, setLeadNote] = useState('');
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSaved, setLeadSaved] = useState(false);

  // Live 1.8s debounced incomplete checkout capture for Quick COD Form
  useEffect(() => {
    if (!page || codSubmittedOrder) return;
    const hasDraft = Boolean(codName.trim() || codPhone.trim() || codAddress.trim() || codNote.trim());
    if (!hasDraft) return;
    const selectedProd = products.find((p) => Number(p.id) === Number(codProductId)) || products[0];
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
  }, [page?.id, page?.slug, codSubmittedOrder, codName, codPhone, codAddress, codZone, codSize, codQty, codNote, codProductId, products, syncCheckoutDraft]);

  // FAQ state
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  if (!page) {
    return (
      <div className="max-w-xl mx-auto my-16 px-4 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#F43F70]/10 text-[#F43F70] mx-auto flex items-center justify-center">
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
          className="px-6 py-2.5 rounded-full bg-[#F43F70] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isBn ? 'হোমপেজে ফিরে যান' : 'Browse Store Home'}</span>
        </button>
      </div>
    );
  }

  const visCheck = isLandingPubliclyVisible(page);
  if (!visCheck.visible && !allowDraftPreview) {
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
          className="px-6 py-2.5 rounded-full bg-[#F43F70] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isBn ? 'হোমপেজে ফিরে যান' : 'Browse Store Home'}</span>
        </button>
      </div>
    );
  }

  const rawBlocks: BuilderBlock[] =
    abVariant === 'B' && page.abTest?.variantBBlocks?.length
      ? page.abTest.variantBBlocks
      : Array.isArray(page.blocks)
      ? page.blocks
      : [];

  const handleAddProductToCart = (erpProd: Product, buyNow = false) => {
    const resolved = resolveProductForLanding(erpProd);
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
      setCodError(isBn ? 'অনুগ্রহ করে নাম, মোবাইল নম্বর ও সম্পূর্ণ ঠিকানা লিখুন।' : 'Please enter your name, phone number, and full delivery address.');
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

    const selectedProd = products.find((p) => Number(p.id) === Number(codProductId)) || products[0];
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

  return (
    <div className="min-h-[60vh]">
      {allowDraftPreview && !visCheck.visible && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-800 dark:text-amber-300 px-4 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
          <span>
            Admin Preview Mode: Status is <strong>{page.status}</strong> ({visCheck.reason}) • Variant {abVariant}
          </span>
          <button type="button" onClick={onExitToHome} className="underline font-bold cursor-pointer">
            View Main Store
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

          if (blk.type === 'announcement') {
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

          if (blk.type === 'hero_banner') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} grid grid-cols-1 lg:grid-cols-12 gap-8 items-center`}>
                  <div className={`space-y-4 ${blk.content.imageUrl ? 'lg:col-span-6' : 'lg:col-span-12'}`}>
                    {blk.content.badge && (
                      <span className="inline-block px-3 py-1 rounded-full bg-[#F43F70]/15 text-[#F43F70] text-xs font-bold uppercase tracking-wider">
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
                          href={sanitizeUrl(blk.content.buttonLink || '#landing-cod-form')}
                          className="px-6 py-3 rounded-full bg-[#F43F70] hover:bg-[#e12d5e] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm transition-colors"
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
                        className="w-full max-h-[460px] object-cover rounded-2xl shadow-lg"
                      />
                    </div>
                  )}
                </div>
              </section>
            );
          }

          if (blk.type === 'heading_text' || blk.type === 'custom_text' || blk.type === 'fabric_care' || blk.type === 'delivery_info' || blk.type === 'return_policy') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={containerCls}>
                  <div className="max-w-3xl mx-auto space-y-2.5">
                    {blk.content.heading && <h2 className="text-2xl font-bold">{blk.content.heading}</h2>}
                    {blk.content.title && !blk.content.heading && <h2 className="text-2xl font-bold">{blk.content.title}</h2>}
                    <p className="text-sm opacity-85 leading-relaxed whitespace-pre-line">
                      {blk.content.text ||
                        blk.content.description ||
                        (blk.type === 'delivery_info'
                          ? `Inside Dhaka ৳${deliverySettings.insideDhakaCharge} (${deliverySettings.estimatedInsideDhaka}) • Outside Dhaka ৳${deliverySettings.outsideDhakaCharge} (${deliverySettings.estimatedOutsideDhaka})`
                          : blk.type === 'return_policy'
                          ? '7-Day Easy Size Exchange & Hassle-free Return on unused garments with original tags.'
                          : '')}
                    </p>
                  </div>
                </div>
              </section>
            );
          }

          if (blk.type === 'countdown') {
            const t = formatCountdown(countdownSecondsLeft);
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} flex flex-col items-center gap-3`}>
                  <div className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#F43F70]" />
                    <span>{blk.content.label || (isBn ? 'অফার শেষ হতে বাকি' : 'Limited Offer Ends In')}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-2xl sm:text-3xl font-black">
                    <span className="px-3.5 py-2 rounded-xl bg-black/20 border border-white/15">{t.hrs}h</span>
                    <span>:</span>
                    <span className="px-3.5 py-2 rounded-xl bg-black/20 border border-white/15">{t.mins}m</span>
                    <span>:</span>
                    <span className="px-3.5 py-2 rounded-xl bg-black/20 border border-white/15">{t.secs}s</span>
                  </div>
                  {blk.content.urgencyText && <p className="text-xs opacity-80">{blk.content.urgencyText}</p>}
                </div>
              </section>
            );
          }

          if (blk.type === 'scarcity_bar') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-2xl mx-auto`}>
                  <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center gap-2 text-xs font-bold text-rose-500">
                    <Flame className="w-4 h-4 shrink-0" />
                    <span>{blk.content.text || 'High Demand: Limited stock left in popular sizes (38, 40, 42).'}</span>
                  </div>
                </div>
              </section>
            );
          }

          if (blk.type === 'coupon_display') {
            const code = String(blk.content.code || page.campaignLink?.promoCode || 'ALVINA10');
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-2xl mx-auto`}>
                  <div className="p-5 rounded-2xl border-2 border-dashed border-[#F43F70]/60 bg-[#F43F70]/5 flex flex-wrap items-center justify-between gap-4">
                    <div className="text-left">
                      <div className="text-xs font-bold uppercase text-[#F43F70] flex items-center gap-1">
                        <Tag className="w-3.5 h-3.5" />
                        <span>Special Campaign Coupon</span>
                      </div>
                      <p className="text-sm font-semibold mt-0.5">{blk.content.description || 'Apply at checkout for instant savings'}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(code);
                        setCodCouponInput(code);
                        showToast(`Coupon ${code} copied & applied!`, 'success');
                      }}
                      className="px-4 py-2 rounded-xl bg-[#F43F70] text-white font-mono text-sm font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                      <span>{code}</span>
                    </button>
                  </div>
                </div>
              </section>
            );
          }

          if (blk.type === 'single_product_spotlight') {
            const prod =
              products.find((p) => Number(p.id) === Number(blk.content.productId)) ||
              products.find((p) => (page.productIds || []).includes(p.id)) ||
              products.find((p) => p.status === 'Active');
            if (!prod) return null;
            const resolved = resolveProductForLanding(prod);
            const activeSize = selectedSizeByProd[prod.id] || resolved.availableSizes[0] || '38';

            return (
              <section key={blk.id} id="products" className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} grid grid-cols-1 md:grid-cols-12 gap-8 items-center`}>
                  <div className="md:col-span-5">
                    <img
                      src={prod.image || '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg'}
                      alt={prod.name}
                      className="w-full aspect-[4/5] object-cover rounded-2xl shadow-md"
                    />
                  </div>
                  <div className="md:col-span-7 text-left space-y-4">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F43F70]/15 text-[#F43F70] text-[11px] font-bold">
                      {prod.category}
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-bold">{prod.name}</h2>
                    <div className="flex items-baseline gap-3">
                      <span className="text-2xl font-black text-[#F43F70] font-mono">
                        {formatTaka(resolved.effectivePrice, language)}
                      </span>
                      {resolved.discountPercent > 0 && (
                        <>
                          <span className="text-sm line-through opacity-55 font-mono">
                            {formatTaka(resolved.regularPrice, language)}
                          </span>
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500">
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
                                ? 'bg-[#F43F70] border-[#F43F70] text-white'
                                : 'border-current/25 hover:border-[#F43F70]'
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
                        disabled={!resolved.isInStock}
                        onClick={() => handleAddProductToCart(prod, true)}
                        className="px-6 py-3 rounded-full bg-[#F43F70] hover:bg-[#e12d5e] disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
                      >
                        {resolved.isInStock ? blk.content.buttonText || 'Buy Now (Express Checkout)' : 'Out of Stock'}
                      </button>
                      <button
                        type="button"
                        disabled={!resolved.isInStock}
                        onClick={() => handleAddProductToCart(prod, false)}
                        className="px-5 py-3 rounded-full border border-current/30 text-xs font-bold cursor-pointer"
                      >
                        Add to Cart
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          emitEvent('product_click', { productId: prod.id });
                          onOpenProduct(toStorefrontProduct(prod));
                        }}
                        className="px-4 py-3 rounded-full text-xs font-semibold underline cursor-pointer"
                      >
                        Full Details
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          if (blk.type === 'product_grid' || blk.type === 'product_carousel') {
            const sourceMode = blk.content.source;
            const sortMode =
              sourceMode === 'featured'
                ? 'featured'
                : sourceMode === 'bestsellers'
                ? 'best_sellers'
                : sourceMode === 'new_arrivals'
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
              manualProductIds: manualIds,
              categoryFilter: blk.content.selectedCategory,
              collectionId: blk.content.collectionId,
              collections: websiteCollections,
              dynamicCategories,
              sortMode,
              limit: Number(blk.content.limit || 8),
            });

            return (
              <section key={blk.id} id="products" className={visibilityCls} style={sectionStyle}>
                <div className={containerCls}>
                  {blk.content.heading && (
                    <h2 className="text-2xl sm:text-3xl font-bold mb-6">{blk.content.heading}</h2>
                  )}
                  {resolvedList.items.length === 0 ? (
                    <div className="p-8 rounded-2xl border border-current/15 text-center text-sm opacity-75">
                      No active storefront products match this block filter.
                    </div>
                  ) : (
                    <div
                      className={
                        blk.type === 'product_carousel'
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
                              blk.type === 'product_carousel' ? 'w-60 shrink-0 snap-start' : ''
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
                                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                                />
                                {item.discountPercent > 0 && blk.content.showDiscount !== false && (
                                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#F43F70] text-white text-[10px] font-bold">
                                    -{item.discountPercent}%
                                  </span>
                                )}
                                {!item.isInStock && (
                                  <span className="absolute inset-x-0 bottom-0 bg-black/75 text-white text-center py-1 text-[10px] font-bold">
                                    Out of Stock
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
                                  className="text-xs sm:text-sm font-bold line-clamp-2 cursor-pointer hover:text-[#F43F70]"
                                >
                                  {p.name}
                                </h3>
                                {blk.content.showPrice !== false && (
                                  <div className="flex items-baseline gap-2 font-mono">
                                    <span className="text-sm font-black text-[#F43F70]">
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
                                        activeSize === sz ? 'bg-[#F43F70] border-[#F43F70] text-white' : 'border-current/20 opacity-80'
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
                                  disabled={!item.isInStock}
                                  onClick={() => handleAddProductToCart(p, false)}
                                  className="flex-1 py-2 rounded-xl border border-current/25 text-[11px] font-bold hover:border-[#F43F70] disabled:opacity-40 cursor-pointer"
                                >
                                  Add to Cart
                                </button>
                              )}
                              {blk.content.showBuyNow !== false && (
                                <button
                                  type="button"
                                  disabled={!item.isInStock}
                                  onClick={() => handleAddProductToCart(p, true)}
                                  className="flex-1 py-2 rounded-xl bg-[#F43F70] hover:bg-[#e12d5e] disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Buy Now
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            );
          }

          if (blk.type === 'category_grid') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={containerCls}>
                  <h2 className="text-xl font-bold mb-4">{blk.content.heading || 'Shop by Category'}</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {dynamicCategories.slice(0, 8).map((cat) => (
                      <div key={cat.id} className="p-4 rounded-xl border border-current/15 bg-black/5 text-center">
                        <div className="font-bold text-sm">{cat.name}</div>
                        <div className="text-[11px] opacity-65 mt-0.5">
                          {products.filter((p) => p.status === 'Active' && p.category === cat.name).length} items
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          if (blk.type === 'size_guide') {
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
                    <Ruler className="w-5 h-5 text-[#F43F70]" />
                    <span>ALVINA Size Guide (36–56)</span>
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-current/15">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-black/10">
                        <tr>
                          <th className="p-2.5">Size</th>
                          <th className="p-2.5">Chest / Bust</th>
                          <th className="p-2.5">Length</th>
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

          if (blk.type === 'reviews_carousel') {
            const approved = resolveApprovedLandingReviews(reviews, page.productIds, 6);
            if (approved.length === 0) return null;
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={containerCls}>
                  <h2 className="text-2xl font-bold mb-5">{blk.content.heading || 'Verified Customer Reviews'}</h2>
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

          if (blk.type === 'trust_badges') {
            const badges = [
              { icon: Truck, label: blk.content.badge1 || 'Cash on Delivery' },
              { icon: RefreshCw, label: blk.content.badge2 || '7-Day Easy Exchange' },
              { icon: Sparkles, label: blk.content.badge3 || '100% Authentic Fabric' },
              { icon: ShieldCheck, label: blk.content.badge4 || 'Check Before Payment' },
            ];
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} grid grid-cols-2 sm:grid-cols-4 gap-3`}>
                  {badges.map((b, i) => (
                    <div key={i} className="p-3.5 rounded-xl border border-current/15 bg-black/5 flex items-center justify-center gap-2 text-xs font-bold">
                      <b.icon className="w-4 h-4 text-[#F43F70] shrink-0" />
                      <span>{b.label}</span>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (blk.type === 'two_column_section' || blk.type === 'three_column_section') {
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
                      className="w-full h-72 object-cover rounded-2xl shadow"
                    />
                  )}
                </div>
              </section>
            );
          }

          if (blk.type === 'faq_accordion') {
            const items: { q: string; a: string }[] = Array.isArray(blk.content.items)
              ? blk.content.items
              : [
                  {
                    q: 'How long does Cash on Delivery take?',
                    a: `Inside Dhaka: ${deliverySettings.estimatedInsideDhaka}. Outside Dhaka: ${deliverySettings.estimatedOutsideDhaka}.`,
                  },
                  {
                    q: 'Can I exchange the size if needed?',
                    a: 'Yes! ALVINA provides a 7-day easy size exchange guarantee on unworn items.',
                  },
                ];
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-3xl mx-auto text-left space-y-2`}>
                  <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-[#F43F70]" />
                    <span>{blk.content.heading || 'Frequently Asked Questions'}</span>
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

          if (blk.type === 'whatsapp_contact') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} text-center`}>
                  <a
                    href={buildWhatsappLink(`Hello ALVINA, I am viewing campaign "${page.name}" and need assistance.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#25D366] text-white text-xs font-bold shadow"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{blk.content.buttonText || 'Chat with ALVINA Stylist on WhatsApp'}</span>
                  </a>
                </div>
              </section>
            );
          }

          if (blk.type === 'newsletter_form') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-xl mx-auto`}>
                  <div className="p-6 rounded-2xl border border-current/15 bg-black/5 space-y-3">
                    <h3 className="text-lg font-bold flex items-center justify-center gap-2">
                      <Mail className="w-5 h-5 text-[#F43F70]" />
                      <span>{blk.content.heading || 'Join ALVINA VIP Newsletter'}</span>
                    </h3>
                    {newsSaved ? (
                      <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-500 text-xs font-bold flex items-center justify-center gap-2">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Subscribed! Watch your inbox for VIP drops.</span>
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
                          setNewsSaved(true);
                          showToast('Subscribed to ALVINA VIP list!', 'success');
                        }}
                        className="flex flex-col sm:flex-row gap-2"
                      >
                        <input
                          type="text"
                          value={newsName}
                          onChange={(e) => setNewsName(e.target.value)}
                          placeholder="Your Name"
                          className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 text-xs outline-none"
                        />
                        <input
                          type="email"
                          required
                          value={newsEmail}
                          onChange={(e) => setNewsEmail(e.target.value)}
                          placeholder="Email address"
                          className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 text-xs outline-none"
                        />
                        <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#F43F70] text-white text-xs font-bold cursor-pointer">
                          {blk.content.buttonText || 'Subscribe'}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          if (blk.type === 'lead_form') {
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-xl mx-auto`}>
                  <div className="p-6 rounded-2xl border border-current/15 bg-black/5 space-y-3 text-left">
                    <h3 className="text-lg font-bold text-center">{blk.content.heading || 'Request Personal Styling Callback'}</h3>
                    {leadSaved ? (
                      <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-500 text-xs font-bold text-center">
                        Thank you! Our fashion advisor will call you shortly.
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          setLeadError(null);
                          if (!leadName.trim() || !leadPhone.trim()) return;
                          const leadCheck = validateBdPhone11(leadPhone);
                          if (!leadCheck.valid) {
                            setLeadError(
                              isBn
                                ? `১১ ডিজিটের মোবাইল নম্বর দিন (${leadCheck.digitCount}/11)`
                                : `Enter an 11-digit mobile number (${leadCheck.digitCount}/11)`
                            );
                            return;
                          }
                          onSaveWebsiteLead?.({
                            id: Date.now(),
                            name: leadName.trim(),
                            phone: leadCheck.normalized,
                            viewedDress: page.name,
                            cartItems: [],
                            cartTotal: 0,
                            timestamp: new Date().toISOString(),
                            activityType: 'Viewed Product',
                            status: 'New Lead',
                            device: detectDeviceType(),
                            notes: `${leadNote.trim()}${page.slug ? ` (Landing /${page.slug})` : ''}`.trim(),
                          });
                          setLeadSaved(true);
                          showToast('Callback request submitted!', 'success');
                        }}
                        className="space-y-2.5 text-xs"
                      >
                        <input
                          type="text"
                          required
                          value={leadName}
                          onChange={(e) => setLeadName(e.target.value)}
                          placeholder="Full Name *"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                        />
                        <input
                          type="tel"
                          inputMode="numeric"
                          required
                          value={leadPhone}
                          onChange={(e) => {
                            setLeadPhone(e.target.value);
                            if (leadError) setLeadError(null);
                          }}
                          placeholder="Mobile Number (01XXXXXXXXX) *"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                        />
                        {leadError && <p className="text-[11px] font-semibold text-rose-500">{leadError}</p>}
                        <input
                          type="text"
                          value={leadNote}
                          onChange={(e) => setLeadNote(e.target.value)}
                          placeholder="Preferred Dress / Size Inquiry"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                        />
                        <button type="submit" className="w-full py-2.5 rounded-xl bg-[#F43F70] text-white font-bold cursor-pointer">
                          {blk.content.buttonText || 'Request Callback'}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          if (blk.type === 'quick_cod_form') {
            const insideFee = Number(blk.content.insideDhakaDelivery ?? deliverySettings.insideDhakaCharge ?? 70);
            const outsideFee = Number(blk.content.outsideDhakaDelivery ?? deliverySettings.outsideDhakaCharge ?? 130);
            const activeCodProd = products.find((p) => Number(p.id) === Number(codProductId)) || products.find((p) => p.status === 'Active');
            const codResolved = activeCodProd ? resolveProductForLanding(activeCodProd) : null;
            const subtotal = (codResolved?.effectivePrice || 0) * Math.max(1, codQty);
            const delivery = codZone === 'dhaka' ? insideFee : outsideFee;

            return (
              <section key={blk.id} id="landing-cod-form" className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-2xl mx-auto`}>
                  <div className="p-6 sm:p-8 rounded-2xl border border-current/20 bg-black/5 text-left space-y-4">
                    <div className="text-center space-y-1">
                      <h2 className="text-2xl font-bold">{blk.content.formTitle || 'Complete Your Express COD Order'}</h2>
                      {blk.content.formSubtitle && <p className="text-xs opacity-75">{blk.content.formSubtitle}</p>}
                    </div>

                    {codSubmittedOrder ? (
                      <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
                        <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                        <h3 className="text-lg font-bold">Order #{codSubmittedOrder.orderNumber} Confirmed!</h3>
                        <p className="text-xs opacity-80">
                          Total Payable on Delivery: <strong className="font-mono">{formatTaka(codSubmittedOrder.total, language)}</strong>
                        </p>
                        <button
                          type="button"
                          onClick={() => setCodSubmittedOrder(null)}
                          className="mt-2 px-4 py-2 rounded-xl bg-[#F43F70] text-white text-xs font-bold cursor-pointer"
                        >
                          Place Another Order
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={(e) => handleQuickCodSubmit(e, insideFee, outsideFee)} className="space-y-3 text-xs">
                        {codError && (
                          <div className="p-3 rounded-xl bg-rose-500/15 text-rose-500 font-semibold">{codError}</div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="sm:col-span-2">
                            <label className="block font-semibold mb-1">Select Product</label>
                            <select
                              value={codProductId}
                              onChange={(e) => setCodProductId(Number(e.target.value))}
                              className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                            >
                              {products
                                .filter((p) => p.status === 'Active')
                                .map((p) => {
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
                              <label className="block font-semibold mb-1">Size</label>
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
                              <label className="block font-semibold mb-1">Qty</label>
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
                            placeholder="Customer Full Name *"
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
                              placeholder="11-Digit Mobile (01XXXXXXXXX) *"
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
                              codZone === 'dhaka' ? 'border-[#F43F70] bg-[#F43F70]/15 text-[#F43F70]' : 'border-current/20'
                            }`}
                          >
                            Inside Dhaka (৳{insideFee})
                          </button>
                          <button
                            type="button"
                            onClick={() => setCodZone('outside')}
                            className={`py-2.5 px-3 rounded-xl border font-bold text-left cursor-pointer ${
                              codZone === 'outside' ? 'border-[#F43F70] bg-[#F43F70]/15 text-[#F43F70]' : 'border-current/20'
                            }`}
                          >
                            Outside Dhaka (৳{outsideFee})
                          </button>
                        </div>

                        <textarea
                          rows={2}
                          required
                          value={codAddress}
                          onChange={(e) => setCodAddress(e.target.value)}
                          placeholder="Full Delivery Address (House, Road, Area, Thana, District) *"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={codCouponInput}
                            onChange={(e) => setCodCouponInput(e.target.value)}
                            placeholder="Promo Code (Optional)"
                            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 font-mono outline-none"
                          />
                          <input
                            type="text"
                            value={codNote}
                            onChange={(e) => setCodNote(e.target.value)}
                            placeholder="Delivery Note (Optional)"
                            className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#171717] text-[#171717] dark:text-white border border-current/20 outline-none"
                          />
                        </div>

                        <div className="p-3 rounded-xl bg-black/10 flex items-center justify-between font-mono text-xs">
                          <span>Subtotal ৳{subtotal} + Delivery ৳{delivery}</span>
                          <span className="text-base font-black text-[#F43F70]">Total: ৳{subtotal + delivery}</span>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-3.5 rounded-xl bg-[#F43F70] hover:bg-[#e12d5e] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>Confirm Cash on Delivery Order</span>
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          if (blk.type === 'video_embed') {
            const embedUrl = getYoutubeOrVimeoEmbed(String(blk.content.videoUrl || blk.content.url || ''));
            if (!embedUrl) return null;
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} max-w-4xl mx-auto`}>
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

          if (blk.type === 'image_gallery') {
            const imgs: string[] = Array.isArray(blk.content.images)
              ? blk.content.images
              : [blk.content.imageUrl || '/src/assets/images/fashion_organza_dress_1791729125639.jpg'];
            return (
              <section key={blk.id} className={visibilityCls} style={sectionStyle}>
                <div className={`${containerCls} grid grid-cols-1 sm:grid-cols-3 gap-4`}>
                  {imgs.map((src, i) => (
                    <img
                      key={i}
                      src={sanitizeUrl(src)}
                      alt={`Gallery ${i + 1}`}
                      className="w-full h-64 object-cover rounded-2xl"
                    />
                  ))}
                </div>
              </section>
            );
          }

          if (blk.type === 'divider_spacer') {
            return <div key={blk.id} style={{ height: `${blk.styles?.paddingY ?? 24}px` }} />;
          }

          if (blk.type === 'custom_html') {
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
    </div>
  );
};
