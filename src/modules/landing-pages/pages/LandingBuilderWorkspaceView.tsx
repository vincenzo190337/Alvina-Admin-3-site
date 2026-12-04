import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  FlaskConical,
  GripVertical,
  History,
  MessageCircle,
  Monitor,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  BeautyService,
  ContentPublishStatus,
  CustomerReview,
  DynamicCategory,
  LandingFormDefinition,
  LandingPage,
  Language,
  MarketingCampaign,
  Product,
  PromoCode,
  SystemConfig,
  WebsiteCollection,
} from '../../../types';
import type { BuilderBlock, BuilderBlockType } from '../../../views/LandingPageBuilderView';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  buildPreviewUrl,
  clearAutosaveDraft,
  getAutosaveDraft,
  getVersionHistory,
  normalizeWorkflowStatus,
  PublishValidationReport,
  recordStructuredVersion,
  sanitizeBuilderBlock,
  saveAutosaveDraft,
  StructuredProjectVersion,
  validateBeforePublish,
} from '../../../services/publishing/publishingService';
import { sanitizeHtml } from '../../../services/security/securityService';
import {
  normalizeProductSection,
  resolveApprovedLandingReviews,
  resolveBlockProducts,
  resolveProductForLanding,
} from '../services/landingCatalogResolver';
import { toSafeSlug } from '../services/landingSecurityService';
import { GalleryImageField } from '../../../components/media/GalleryImageField';
import { LANDING_PAGE_CATEGORIES } from './LandingAllPagesView';
import { toastManager } from '../../../services/notifications/toastManager';

interface LandingBuilderWorkspaceViewProps {
  page: LandingPage | null;
  landings: LandingPage[];
  products: Product[];
  reviews?: CustomerReview[];
  dynamicCategories?: DynamicCategory[];
  websiteCollections?: WebsiteCollection[];
  beautyServices?: BeautyService[];
  landingForms?: LandingFormDefinition[];
  campaigns?: MarketingCampaign[];
  coupons?: PromoCode[];
  config?: SystemConfig;
  onSelectPage: (page: LandingPage) => void;
  onSaveLanding: (landing: LandingPage) => void;
  onBack: () => void;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

type PaletteGroup =
  | 'Hero & Banners'
  | 'Story & Media'
  | 'Catalogue & Offers'
  | 'Proof & Conversion'
  | 'Beauty Parlour'
  | 'Custom Code';

const COMPONENT_PALETTE: {
  group: PaletteGroup;
  type: BuilderBlockType;
  label: string;
  labelBn: string;
}[] = [
  { group: 'Hero & Banners', type: 'hero_banner', label: 'Hero Banner', labelBn: 'হিরো ব্যানার' },
  { group: 'Hero & Banners', type: 'image_banner', label: 'Image Banner', labelBn: 'ইমেজ ব্যানার' },
  { group: 'Hero & Banners', type: 'video_embed', label: 'Video Banner', labelBn: 'ভিডিও ব্যানার' },
  { group: 'Story & Media', type: 'text_section', label: 'Text Section', labelBn: 'টেক্সট সেকশন' },
  { group: 'Story & Media', type: 'image_and_text', label: 'Image and Text', labelBn: 'ছবি ও টেক্সট' },
  { group: 'Story & Media', type: 'brand_story', label: 'Brand Story', labelBn: 'ব্র্যান্ড স্টোরি' },
  { group: 'Story & Media', type: 'benefits_features', label: 'Benefits and Features', labelBn: 'সুবিধা ও বৈশিষ্ট্য' },
  { group: 'Catalogue & Offers', type: 'product_grid', label: 'Product Grid', labelBn: 'প্রোডাক্ট গ্রিড' },
  { group: 'Catalogue & Offers', type: 'featured_products', label: 'Featured Products', labelBn: 'ফিচার্ড প্রোডাক্ট' },
  { group: 'Catalogue & Offers', type: 'new_arrivals', label: 'New Arrivals', labelBn: 'নতুন কালেকশন' },
  { group: 'Catalogue & Offers', type: 'best_sellers', label: 'Best Sellers', labelBn: 'বেস্ট সেলার' },
  { group: 'Catalogue & Offers', type: 'product_categories', label: 'Product Categories', labelBn: 'প্রোডাক্ট ক্যাটাগরি' },
  { group: 'Catalogue & Offers', type: 'shop_the_look', label: 'Shop the Look', labelBn: 'শপ দ্য লুক' },
  { group: 'Catalogue & Offers', type: 'product_bundles', label: 'Product Bundles', labelBn: 'প্রোডাক্ট বান্ডেল' },
  { group: 'Catalogue & Offers', type: 'offers_discounts', label: 'Offers and Discounts', labelBn: 'অফার ও ডিসকাউন্ট' },
  { group: 'Catalogue & Offers', type: 'countdown', label: 'Countdown Timer', labelBn: 'কাউন্টডাউন টাইমার' },
  { group: 'Proof & Conversion', type: 'reviews_carousel', label: 'Customer Reviews', labelBn: 'কাস্টমার রিভিউ' },
  { group: 'Proof & Conversion', type: 'testimonials', label: 'Testimonials', labelBn: 'টেস্টিমোনিয়াল' },
  { group: 'Proof & Conversion', type: 'faq', label: 'FAQ', labelBn: 'প্রশ্নোত্তর' },
  { group: 'Proof & Conversion', type: 'contact_info', label: 'Contact Information', labelBn: 'যোগাযোগের তথ্য' },
  { group: 'Proof & Conversion', type: 'newsletter_form', label: 'Newsletter', labelBn: 'নিউজলেটার' },
  { group: 'Proof & Conversion', type: 'lead_form', label: 'Lead Form', labelBn: 'লিড ফর্ম' },
  { group: 'Beauty Parlour', type: 'beauty_services', label: 'Beauty Services', labelBn: 'বিউটি সার্ভিস' },
  { group: 'Beauty Parlour', type: 'appointment_booking_cta', label: 'Appointment Booking CTA', labelBn: 'অ্যাপয়েন্টমেন্ট বুকিং' },
  { group: 'Beauty Parlour', type: 'location_info', label: 'Location Information', labelBn: 'লোকেশন তথ্য' },
  { group: 'Custom Code', type: 'custom_html', label: 'Custom HTML Section', labelBn: 'কাস্টম HTML সেকশন' },
];

const PRODUCT_BLOCK_TYPES = new Set<string>([
  'product_grid',
  'product_carousel',
  'featured_products',
  'new_arrivals',
  'best_sellers',
  'product_bundles',
  'shop_the_look',
  'single_product_spotlight',
]);

function createDefaultBlock(
  type: BuilderBlockType,
  inStockProducts: Product[],
  landingForms: LandingFormDefinition[]
): BuilderBlock {
  const id = `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const meta = COMPONENT_PALETTE.find((c) => c.type === type);
  const title = meta?.label || type;
  const baseStyles: BuilderBlock['styles'] = {
    bgColor: '#FFFFFF',
    textColor: '#111827',
    paddingY: 28,
    marginY: 0,
    fontSize: 15,
    fontWeight: '500',
    containerWidth: 'contained',
    textAlign: 'left',
  };

  if (type === 'hero_banner') {
    return {
      id,
      type,
      title,
      content: {
        badge: 'NEW SEASON',
        headline: 'ALVINA Signature Collection',
        subheadline: 'Handcrafted elegance tailored for comfort and grace.',
        buttonText: 'Shop Collection',
        buttonLink: '#products',
        imageUrl: '',
      },
      styles: { ...baseStyles, paddingY: 36, textAlign: 'center', fontSize: 28, fontWeight: '800' },
    };
  }
  if (type === 'image_banner' || type === 'image_and_text' || type === 'brand_story') {
    return {
      id,
      type,
      title,
      content: {
        heading: title,
        text: 'Share your campaign story or product highlight.',
        imageUrl: '',
        buttonText: 'Explore',
        buttonLink: '#products',
      },
      styles: baseStyles,
    };
  }
  if (type === 'video_embed') {
    return {
      id,
      type,
      title,
      content: { heading: title, videoUrl: '', text: 'Paste an HTTPS YouTube or Vimeo link.' },
      styles: { ...baseStyles, textAlign: 'center' },
    };
  }
  if (PRODUCT_BLOCK_TYPES.has(type) && type !== 'single_product_spotlight') {
    return {
      id,
      type,
      title,
      content: {
        heading: title,
        source: type === 'featured_products' ? 'featured' : type === 'new_arrivals' ? 'new_arrivals' : type === 'best_sellers' ? 'bestsellers' : 'all',
        selectedCategory: 'All',
        manualProductIds: [],
        limit: 4,
      },
      styles: baseStyles,
    };
  }
  if (type === 'single_product_spotlight') {
    return {
      id,
      type,
      title,
      content: { productId: inStockProducts[0]?.id || 0, buttonText: 'Order Now' },
      styles: baseStyles,
    };
  }
  if (type === 'offers_discounts' || type === 'coupon_display') {
    return {
      id,
      type,
      title,
      content: { code: 'ALVINA10', heading: 'Special Offer', description: 'Apply coupon at checkout.' },
      styles: { ...baseStyles, bgColor: '#FAF5FF', textAlign: 'center', paddingY: 20 },
    };
  }
  if (type === 'countdown') {
    return {
      id,
      type,
      title,
      content: { label: 'Offer Ends In', hours: 18, minutes: 30, urgencyText: 'Limited Offer' },
      styles: { ...baseStyles, bgColor: '#FAF5FF', textAlign: 'center', paddingY: 18 },
    };
  }
  if (type === 'lead_form') {
    return {
      id,
      type,
      title,
      content: { formTitle: 'Request Info / Lead Form', formId: landingForms[0]?.id || '', buttonText: 'Submit' },
      styles: baseStyles,
    };
  }
  if (type === 'beauty_services') {
    return {
      id,
      type,
      title,
      content: { heading: 'Beauty Parlour Services', limit: 6 },
      styles: baseStyles,
    };
  }
  if (type === 'appointment_booking_cta') {
    return {
      id,
      type,
      title,
      content: { heading: 'Book Your Appointment', text: 'Reserve your beauty parlour slot.', buttonText: 'Book Now', buttonLink: '#booking' },
      styles: { ...baseStyles, bgColor: '#FAF5FF', textAlign: 'center' },
    };
  }
  if (type === 'custom_html') {
    return {
      id,
      type,
      title,
      content: { title, html: '<div style="padding:16px"><h3>Custom Section</h3><p>Sanitized HTML block.</p></div>' },
      styles: baseStyles,
    };
  }
  return {
    id,
    type,
    title,
    content: { heading: title, text: 'Configure content in the right-hand inspector.' },
    styles: baseStyles,
  };
}

export const LandingBuilderWorkspaceView: React.FC<LandingBuilderWorkspaceViewProps> = ({
  page,
  landings,
  products,
  reviews = [],
  dynamicCategories = [],
  websiteCollections = [],
  beautyServices = [],
  landingForms = [],
  campaigns = [],
  coupons = [],
  config,
  onSelectPage,
  onSaveLanding,
  onBack,
  userRole = 'Admin',
  userName = 'Admin Staff',
  staffGrantedPermissions,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const activePage = page || landings.find((l) => !l.deletedAt) || null;

  const canEdit = permissionService.hasPermission(userRole, 'landing_pages.edit', staffGrantedPermissions);
  const canPublish = permissionService.hasPermission(userRole, 'landing_pages.publish', staffGrantedPermissions);
  const canAb = permissionService.hasPermission(userRole, 'landing_pages.ab_testing.manage', staffGrantedPermissions);
  const canSeo = permissionService.hasPermission(userRole, 'landing_pages.seo.manage', staffGrantedPermissions);

  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [activeVariant, setActiveVariant] = useState<'A' | 'B'>('A');
  const [leftTab, setLeftTab] = useState<'components' | 'layers' | 'media'>('components');
  const [rightTab, setRightTab] = useState<'content' | 'style' | 'settings'>('content');

  const [name, setName] = useState(activePage?.name || 'New Landing Page');
  const [slug, setSlug] = useState(activePage?.slug || 'new-landing-page');
  const [pageCategory, setPageCategory] = useState<NonNullable<LandingPage['pageCategory']>>(
    activePage?.pageCategory || 'General / Brand'
  );
  const [websiteSection, setWebsiteSection] = useState<NonNullable<LandingPage['websiteSection']>>(
    activePage?.websiteSection || 'General'
  );
  const [status, setStatus] = useState<ContentPublishStatus>(normalizeWorkflowStatus(activePage?.status));
  const [thumbnail, setThumbnail] = useState(activePage?.thumbnail || '');
  const [ogImage, setOgImage] = useState(activePage?.ogImage || '');
  const [seoTitle, setSeoTitle] = useState(activePage?.seoTitle || '');
  const [seoDescription, setSeoDescription] = useState(activePage?.seoDescription || '');
  const [seoSchemaJson, setSeoSchemaJson] = useState(activePage?.seoSchemaJson || '');
  const [lazyLoadImages, setLazyLoadImages] = useState(activePage?.lazyLoadImages !== false);
  const [scheduledAt, setScheduledAt] = useState(activePage?.scheduledAt || '');
  const [expiryAt, setExpiryAt] = useState(activePage?.expiryAt || '');
  const [campaignName, setCampaignName] = useState(activePage?.campaignLink?.campaignName || activePage?.campaign || '');
  const [promoCode, setPromoCode] = useState(activePage?.campaignLink?.promoCode || '');

  const [waEnabled, setWaEnabled] = useState(Boolean(activePage?.whatsappCta?.enabled));
  const [waPhone, setWaPhone] = useState(activePage?.whatsappCta?.phoneNumber || config?.whatsapp || '');
  const [waLabel, setWaLabel] = useState(activePage?.whatsappCta?.buttonLabel || 'Order on WhatsApp');
  const [waPrefill, setWaPrefill] = useState(activePage?.whatsappCta?.prefillMessage || 'Hello, I want to order:');

  const scopedInStockProducts = useMemo(() => {
    if (websiteSection === 'Beauty Parlour') return [];
    return products.filter((p) => {
      const r = resolveProductForLanding(p);
      if (!r.isInStock) return false;
      if (websiteSection === 'Dress') return normalizeProductSection(p) === 'Dress';
      if (websiteSection === 'Skincare') return normalizeProductSection(p) === 'Skincare';
      return true;
    });
  }, [products, websiteSection]);

  const initialA: BuilderBlock[] =
    Array.isArray(activePage?.blocks) && activePage!.blocks.length > 0
      ? activePage!.blocks
      : [createDefaultBlock('hero_banner', scopedInStockProducts, landingForms)];
  const initialB: BuilderBlock[] =
    Array.isArray(activePage?.abTest?.variantBBlocks) && activePage!.abTest!.variantBBlocks!.length > 0
      ? activePage!.abTest!.variantBBlocks!
      : JSON.parse(JSON.stringify(initialA));

  const [historyA, setHistoryA] = useState<BuilderBlock[][]>([initialA]);
  const [idxA, setIdxA] = useState(0);
  const [historyB, setHistoryB] = useState<BuilderBlock[][]>([initialB]);
  const [idxB, setIdxB] = useState(0);

  const blocksA = historyA[idxA] || initialA;
  const blocksB = historyB[idxB] || initialB;
  const activeBlocks = activeVariant === 'A' ? blocksA : blocksB;

  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(activeBlocks[0]?.id || null);
  const selectedBlock = activeBlocks.find((b) => b.id === selectedBlockId) || activeBlocks[0] || null;

  const [dirty, setDirty] = useState(false);
  const [autosaveTime, setAutosaveTime] = useState<string | null>(null);
  const entityKey = `landing:${activePage?.id || slug}`;
  const [autosavePrompt, setAutosavePrompt] = useState<Record<string, any> | null>(() => {
    const draft = getAutosaveDraft(`landing:${activePage?.id || activePage?.slug || 'new'}`);
    return draft && Array.isArray(draft.blocksA) ? draft : null;
  });

  const [versionDrawerOpen, setVersionDrawerOpen] = useState(false);
  const [versionList, setVersionList] = useState<StructuredProjectVersion[]>(() =>
    getVersionHistory(entityKey).slice(0, 5)
  );
  const [checklistModalOpen, setChecklistModalOpen] = useState(false);
  const [validationReport, setValidationReport] = useState<PublishValidationReport | null>(null);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [unsavedModalOpen, setUnsavedModalOpen] = useState(false);
  const [dragBlockIndex, setDragBlockIndex] = useState<number | null>(null);

  const switchPage = (target: LandingPage) => {
    setName(target.name);
    setSlug(target.slug);
    setPageCategory(target.pageCategory || 'General / Brand');
    setWebsiteSection(target.websiteSection || 'General');
    setStatus(normalizeWorkflowStatus(target.status));
    setThumbnail(target.thumbnail || '');
    setOgImage(target.ogImage || '');
    setSeoTitle(target.seoTitle || '');
    setSeoDescription(target.seoDescription || '');
    setSeoSchemaJson(target.seoSchemaJson || '');
    setLazyLoadImages(target.lazyLoadImages !== false);
    setScheduledAt(target.scheduledAt || '');
    setExpiryAt(target.expiryAt || '');
    setCampaignName(target.campaignLink?.campaignName || target.campaign || '');
    setPromoCode(target.campaignLink?.promoCode || '');
    setWaEnabled(Boolean(target.whatsappCta?.enabled));
    setWaPhone(target.whatsappCta?.phoneNumber || config?.whatsapp || '');
    setWaLabel(target.whatsappCta?.buttonLabel || 'Order on WhatsApp');
    setWaPrefill(target.whatsappCta?.prefillMessage || 'Hello, I want to order:');

    const nextA =
      Array.isArray(target.blocks) && target.blocks.length > 0
        ? target.blocks
        : [createDefaultBlock('hero_banner', scopedInStockProducts, landingForms)];
    const nextB =
      Array.isArray(target.abTest?.variantBBlocks) && target.abTest!.variantBBlocks!.length > 0
        ? target.abTest!.variantBBlocks!
        : JSON.parse(JSON.stringify(nextA));
    setHistoryA([nextA]);
    setIdxA(0);
    setHistoryB([nextB]);
    setIdxB(0);
    setActiveVariant('A');
    setSelectedBlockId(nextA[0]?.id || null);
    setDirty(false);
    setVersionList(getVersionHistory(`landing:${target.id}`).slice(0, 5));
    onSelectPage(target);
  };

  useEffect(() => {
    if (!dirty) return;
    const timer = window.setTimeout(() => {
      saveAutosaveDraft(entityKey, { name, slug, blocksA, blocksB, seoTitle, seoDescription });
      setAutosaveTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [dirty, entityKey, name, slug, blocksA, blocksB, seoTitle, seoDescription]);

  const commitBlocks = (next: BuilderBlock[]) => {
    if (activeVariant === 'A') {
      const sliced = historyA.slice(0, idxA + 1);
      setHistoryA([...sliced, next]);
      setIdxA(sliced.length);
    } else {
      const sliced = historyB.slice(0, idxB + 1);
      setHistoryB([...sliced, next]);
      setIdxB(sliced.length);
    }
    setDirty(true);
  };

  const canUndo = activeVariant === 'A' ? idxA > 0 : idxB > 0;
  const canRedo = activeVariant === 'A' ? idxA < historyA.length - 1 : idxB < historyB.length - 1;

  const insertBlock = (type: BuilderBlockType, atIndex?: number) => {
    if (!canEdit) {
      toastManager.show('error', isBn ? 'এডিট অনুমতি নেই।' : 'Edit permission required.');
      return;
    }
    const blk = createDefaultBlock(type, scopedInStockProducts, landingForms);
    const next = [...activeBlocks];
    if (typeof atIndex === 'number') next.splice(atIndex, 0, blk);
    else next.push(blk);
    commitBlocks(next);
    setSelectedBlockId(blk.id);
  };

  const moveBlock = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= activeBlocks.length) return;
    const next = [...activeBlocks];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    commitBlocks(next);
  };

  const duplicateBlock = (blk: BuilderBlock, index: number) => {
    const copy: BuilderBlock = {
      ...JSON.parse(JSON.stringify(blk)),
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `${blk.title} (Copy)`,
    };
    const next = [...activeBlocks];
    next.splice(index + 1, 0, copy);
    commitBlocks(next);
    setSelectedBlockId(copy.id);
  };

  const deleteBlock = (id: string) => {
    const next = activeBlocks.filter((b) => b.id !== id);
    commitBlocks(next);
    if (selectedBlockId === id) setSelectedBlockId(next[0]?.id || null);
  };

  const updateSelectedContent = (key: string, val: any) => {
    if (!selectedBlock) return;
    commitBlocks(activeBlocks.map((b) => (b.id === selectedBlock.id ? { ...b, content: { ...b.content, [key]: val } } : b)));
  };

  const updateSelectedStyle = (key: string, val: any) => {
    if (!selectedBlock) return;
    commitBlocks(activeBlocks.map((b) => (b.id === selectedBlock.id ? { ...b, styles: { ...b.styles, [key]: val } } : b)));
  };

  const persistPage = (targetStatus: ContentPublishStatus, customSched?: string) => {
    if (!canEdit) {
      toastManager.show('error', isBn ? 'অনুমতি নেই।' : 'Permission denied.');
      return;
    }
    if ((targetStatus === 'Published' || targetStatus === 'Scheduled') && !canPublish) {
      toastManager.show('error', isBn ? 'পাবলিশ অনুমতি প্রয়োজন।' : 'Publish permission required.');
      return;
    }

    const sanitizedA = blocksA.map((b) => sanitizeBuilderBlock(b, false));
    const sanitizedB = blocksB.map((b) => sanitizeBuilderBlock(b, false));
    const cleanSlug = toSafeSlug(slug || name);
    const nextVerNum = (activePage?.version || 0) + 1;

    const updated: LandingPage = {
      ...(activePage || {
        id: Date.now(),
        merchantId: null,
        offer: promoCode || campaignName || pageCategory,
        isVerified: true,
        documents: [],
        createdBy: userName,
        createdAt: new Date().toISOString().slice(0, 10),
      }),
      name: name.trim() || 'Untitled Landing Page',
      pageTitle: name.trim() || 'Untitled Landing Page',
      slug: cleanSlug,
      pageCategory,
      websiteSection,
      renderMode: 'builder',
      draftPreviewToken:
        activePage?.draftPreviewToken || `prv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      thumbnail: thumbnail || undefined,
      ogImage: ogImage || thumbnail || undefined,
      status: targetStatus,
      scheduledAt: targetStatus === 'Scheduled' ? customSched || scheduledAt : activePage?.scheduledAt,
      expiryAt: expiryAt || undefined,
      lastPublishedAt: targetStatus === 'Published' ? new Date().toISOString() : activePage?.lastPublishedAt,
      seoTitle: seoTitle.trim() || `${name} | ALVINA`,
      seoDescription: seoDescription.trim() || `ALVINA ${name}`,
      seoSchemaJson: seoSchemaJson.trim() || undefined,
      lazyLoadImages,
      whatsappCta: {
        enabled: waEnabled,
        phoneNumber: waPhone.trim(),
        buttonLabel: waLabel.trim() || 'Order on WhatsApp',
        prefillMessage: waPrefill.trim(),
      },
      campaign: campaignName || activePage?.campaign,
      campaignLink: {
        ...(activePage?.campaignLink || {}),
        campaignName: campaignName || undefined,
        promoCode: promoCode || undefined,
        utmCampaign: cleanSlug,
      },
      abTest: activePage?.abTest ? { ...activePage.abTest, variantBBlocks: sanitizedB } : undefined,
      blocks: sanitizedA,
      version: nextVerNum,
      updatedBy: userName,
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    onSaveLanding(updated);
    const savedVer = recordStructuredVersion({
      entityType: 'landing',
      entityId: entityKey,
      entityName: updated.name,
      slug: updated.slug,
      status: targetStatus,
      editorName: userName,
      editorRole: userRole,
      summary: `${targetStatus} (${sanitizedA.length} sections)`,
      snapshot: { name: updated.name, slug: updated.slug, blocksA: sanitizedA, blocksB: sanitizedB },
    });
    setVersionList((prev) => [savedVer, ...prev].slice(0, 5));
    setStatus(targetStatus);
    setSlug(updated.slug);
    setDirty(false);
    clearAutosaveDraft(entityKey);
    toastManager.show('success', isBn ? 'সংরক্ষিত হয়েছে।' : `Saved "${updated.name}" (${targetStatus}).`);
  };

  const groupedPalette = useMemo(() => {
    const groups: PaletteGroup[] = [
      'Hero & Banners',
      'Story & Media',
      'Catalogue & Offers',
      'Proof & Conversion',
      'Beauty Parlour',
      'Custom Code',
    ];
    return groups.map((g) => ({ group: g, items: COMPONENT_PALETTE.filter((c) => c.group === g) }));
  }, []);

  const effectiveVersions = useMemo(() => {
    const serverEntries = (activePage?.versionHistory || []).slice(0, 5).map((vh) => ({
      id: vh.id,
      versionLabel: `v${vh.versionNumber}.0`,
      status: vh.status as ContentPublishStatus,
      summary: vh.note || `${vh.blocks?.length || 0} sections`,
      editorName: vh.savedBy,
      createdAt: vh.savedAt,
      snapshot: { blocksA: vh.blocks },
    }));
    const merged = [...serverEntries, ...versionList];
    const unique: typeof merged = [];
    const seen = new Set<string>();
    for (const item of merged) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        unique.push(item);
      }
      if (unique.length >= 5) break;
    }
    return unique;
  }, [activePage?.versionHistory, versionList]);

  if (!activePage && landings.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center space-y-3 text-xs">
        <div className="font-bold text-sm text-[var(--admin-text)]">
          {isBn ? 'কোনো ল্যান্ডিং পেজ নেই' : 'No landing page selected'}
        </div>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer transition-colors"
        >
          {isBn ? 'সব পেজে ফিরে যান' : 'Go to All Pages'}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] min-h-[640px] rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden text-xs">
      {/* Top Toolbar */}
      <div className="px-4 py-2.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => (dirty ? setUnsavedModalOpen(true) : onBack())}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:border-[#A085AB] flex items-center gap-1 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isBn ? 'ফিরে যান' : 'Back'}</span>
          </button>

          <select
            value={activePage?.id || ''}
            onChange={(e) => {
              const found = landings.find((l) => l.id === Number(e.target.value));
              if (found) switchPage(found);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold max-w-[200px] truncate"
          >
            {landings.filter((l) => !l.deletedAt).map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>

          <span className="px-2 py-0.5 rounded-full bg-[#A085AB]/15 text-[#A085AB] font-bold text-[10px]">
            {websiteSection}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold text-[10px]">
            {status}
          </span>

          {canAb && activePage?.abTest?.enabled && (
            <div className="flex items-center bg-[var(--admin-surface)] p-0.5 rounded-xl border border-[var(--admin-border)]">
              {(['A', 'B'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setActiveVariant(v)}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer flex items-center gap-1 ${
                    activeVariant === v ? 'bg-[#A085AB] text-white keep-white' : 'text-[var(--admin-text-muted)]'
                  }`}
                >
                  {v === 'B' && <FlaskConical className="w-3 h-3" />}
                  <span>Var {v}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center bg-[var(--admin-surface)] p-0.5 rounded-xl border border-[var(--admin-border)]">
            {([
              { id: 'desktop', icon: Monitor },
              { id: 'tablet', icon: Tablet },
              { id: 'mobile', icon: Smartphone },
            ] as const).map((vp) => (
              <button
                key={vp.id}
                type="button"
                onClick={() => setViewport(vp.id)}
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewport === vp.id ? 'bg-[#A085AB] text-white keep-white' : 'text-[var(--admin-text-muted)]'
                }`}
              >
                <vp.icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!canUndo}
            onClick={() => (activeVariant === 'A' ? setIdxA((i) => i - 1) : setIdxB((i) => i - 1))}
            className="p-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={() => (activeVariant === 'A' ? setIdxA((i) => i + 1) : setIdxB((i) => i + 1))}
            className="p-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setVersionDrawerOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] flex items-center gap-1 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-[#A085AB]" />
            <span className="hidden sm:inline">{effectiveVersions.length}/5</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {autosaveTime && (
            <span className="text-[10px] text-[var(--admin-text-muted)] hidden xl:inline">
              {isBn ? `অটোসেভ ${autosaveTime}` : `Autosaved ${autosaveTime}`}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              persistPage(status);
              const tok = activePage?.draftPreviewToken;
              window.location.hash = tok
                ? `#preview-landing/${toSafeSlug(slug || name)}?previewToken=${encodeURIComponent(tok)}`
                : buildPreviewUrl('landing', toSafeSlug(slug || name));
            }}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#A085AB]" />
            <span>{isBn ? 'প্রিভিউ' : 'Preview'}</span>
          </button>
          <button
            type="button"
            onClick={() => persistPage('Draft')}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isBn ? 'ড্রাফট' : 'Save Draft'}</span>
          </button>
          {canPublish && (
            <>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(true)}
                className="p-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-amber-500 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const report = validateBeforePublish({
                    entityType: 'landing',
                    title: name,
                    slug: toSafeSlug(slug || name),
                    seoTitle,
                    seoDescription,
                    blocks: blocksA,
                    existingSlugs: landings.filter((l) => l.id !== activePage?.id && !l.deletedAt).map((l) => l.slug),
                    products,
                  });
                  setValidationReport(report);
                  setChecklistModalOpen(true);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isBn ? 'পাবলিশ' : 'Publish'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {autosavePrompt && (
        <div className="px-4 py-2 bg-[#A085AB]/10 border-b border-[#A085AB]/30 flex items-center justify-between gap-2">
          <span className="text-[var(--admin-text)]">
            {isBn ? 'অসংরক্ষিত অটোসেভ ড্রাফট পাওয়া গেছে।' : `Unsaved autosave draft found (${new Date(autosavePrompt.savedAt).toLocaleString()}).`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (Array.isArray(autosavePrompt.blocksA)) setHistoryA([autosavePrompt.blocksA]);
                if (Array.isArray(autosavePrompt.blocksB)) setHistoryB([autosavePrompt.blocksB]);
                setIdxA(0);
                setIdxB(0);
                setAutosavePrompt(null);
                setDirty(true);
              }}
              className="px-2.5 py-1 rounded-lg bg-[#A085AB] text-white keep-white font-bold cursor-pointer"
            >
              {isBn ? 'রিস্টোর' : 'Restore'}
            </button>
            <button
              type="button"
              onClick={() => {
                clearAutosaveDraft(entityKey);
                setAutosavePrompt(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
            >
              {isBn ? 'বাদ দিন' : 'Dismiss'}
            </button>
          </div>
        </div>
      )}

      {/* 3-Panel Studio */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* LEFT PANEL */}
        <aside className="lg:col-span-3 border-r border-[var(--admin-border)] bg-[var(--admin-surface)] flex flex-col min-h-0">
          <div className="p-2 border-b border-[var(--admin-border)] grid grid-cols-3 gap-1">
            {([
              { id: 'components', label: isBn ? 'সেকশন (২৬)' : 'Sections (26)' },
              { id: 'layers', label: `${isBn ? 'লেয়ার' : 'Layers'} (${activeBlocks.length})` },
              { id: 'media', label: isBn ? 'গ্যালারি' : 'Gallery' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setLeftTab(t.id)}
                className={`py-1.5 rounded-lg font-bold text-[11px] cursor-pointer ${
                  leftTab === t.id ? 'bg-[#A085AB] text-white keep-white' : 'text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-alt)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {leftTab === 'components' &&
              groupedPalette.map((grp) => (
                <div key={grp.group} className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
                    {grp.group}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {grp.items.map((item) => (
                      <button
                        key={item.type}
                        type="button"
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/block-type', item.type)}
                        onClick={() => insertBlock(item.type)}
                        className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:border-[#A085AB] border border-[var(--admin-border)] text-left flex items-center justify-between gap-2 text-[var(--admin-text)] cursor-pointer transition-colors"
                      >
                        <span className="font-semibold truncate">{isBn ? item.labelBn : item.label}</span>
                        <Plus className="w-3.5 h-3.5 text-[#A085AB] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}

            {leftTab === 'layers' && (
              <div className="space-y-1.5">
                {activeBlocks.map((blk, i) => (
                  <div
                    key={blk.id}
                    onClick={() => setSelectedBlockId(blk.id)}
                    className={`p-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer ${
                      selectedBlock?.id === blk.id ? 'bg-[#A085AB]/10 border-[#A085AB]' : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-1.5">
                      <GripVertical className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
                      <span className="truncate font-semibold text-[var(--admin-text)]">{blk.title || blk.type}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={(e) => { e.stopPropagation(); moveBlock(i, -1); }} className="p-1 cursor-pointer">
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); moveBlock(i, 1); }} className="p-1 cursor-pointer">
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {leftTab === 'media' && (
              <GalleryImageField
                label={isBn ? 'গ্যালারি থেকে ছবি নির্বাচন' : 'Pick Image from Gallery'}
                value={selectedBlock?.content?.imageUrl || ''}
                onChange={(url) => {
                  if (!selectedBlock) {
                    const blk = createDefaultBlock('image_banner', scopedInStockProducts, landingForms);
                    blk.content.imageUrl = url;
                    commitBlocks([...activeBlocks, blk]);
                    setSelectedBlockId(blk.id);
                  } else {
                    updateSelectedContent('imageUrl', url);
                  }
                }}
                folder="Landing Pages"
                lang={lang}
              />
            )}
          </div>
        </aside>

        {/* CENTER CANVAS */}
        <main
          className="lg:col-span-6 bg-[var(--admin-surface-alt)] overflow-y-auto p-4 sm:p-6 flex justify-center"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const newType = e.dataTransfer.getData('text/block-type') as BuilderBlockType;
            if (newType) insertBlock(newType);
          }}
        >
          <div
            className={`w-full transition-all space-y-3 ${
              viewport === 'mobile' ? 'max-w-[390px]' : viewport === 'tablet' ? 'max-w-[768px]' : 'max-w-full'
            }`}
          >
            {activeBlocks.length === 0 ? (
              <div className="p-12 rounded-2xl border-2 border-dashed border-[var(--admin-border)] text-center text-[var(--admin-text-muted)]">
                {isBn ? 'বাম দিক থেকে সেকশন যোগ করুন।' : 'Drag or click sections from the left panel.'}
              </div>
            ) : (
              activeBlocks.map((blk, index) => {
                const isSelected = selectedBlock?.id === blk.id;
                const isProdBlock = PRODUCT_BLOCK_TYPES.has(blk.type) && blk.type !== 'single_product_spotlight';
                const sortMode =
                  blk.type === 'featured_products'
                    ? 'featured'
                    : blk.type === 'best_sellers'
                    ? 'best_sellers'
                    : blk.type === 'new_arrivals'
                    ? 'new_arrivals'
                    : 'all';
                const resolvedProd = isProdBlock
                  ? resolveBlockProducts({
                      products,
                      websiteSection,
                      manualProductIds: blk.content.manualProductIds,
                      categoryFilter: blk.content.selectedCategory,
                      collectionId: blk.content.collectionId,
                      collections: websiteCollections,
                      sortMode,
                      limit: Number(blk.content.limit || 4),
                    })
                  : null;

                return (
                  <div
                    key={blk.id}
                    draggable
                    onDragStart={() => setDragBlockIndex(index)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.stopPropagation();
                      const newType = e.dataTransfer.getData('text/block-type') as BuilderBlockType;
                      if (newType) insertBlock(newType, index);
                      else if (dragBlockIndex !== null && dragBlockIndex !== index) {
                        const next = [...activeBlocks];
                        const [moved] = next.splice(dragBlockIndex, 1);
                        next.splice(index, 0, moved);
                        commitBlocks(next);
                        setDragBlockIndex(null);
                      }
                    }}
                    onClick={() => setSelectedBlockId(blk.id)}
                    className={`rounded-2xl border transition-all overflow-hidden cursor-pointer ${
                      isSelected ? 'border-[#A085AB] ring-2 ring-[#A085AB]/25' : 'border-[var(--admin-border)]'
                    }`}
                    style={{
                      backgroundColor: blk.styles.bgColor || '#FFFFFF',
                      color: blk.styles.textColor || '#111827',
                      padding: `${blk.styles.paddingY || 24}px 20px`,
                      textAlign: blk.styles.textAlign || 'left',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-current/10 text-[10px]">
                      <span className="font-mono font-bold uppercase opacity-75">
                        {index + 1}. {blk.title || blk.type}
                      </span>
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button type="button" onClick={() => moveBlock(index, -1)} className="p-1 cursor-pointer"><ChevronUp className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => moveBlock(index, 1)} className="p-1 cursor-pointer"><ChevronDown className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => duplicateBlock(blk, index)} className="p-1 cursor-pointer"><Copy className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => deleteBlock(blk.id)} className="p-1 text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>

                    {blk.content.imageUrl && (
                      <img
                        src={blk.content.imageUrl}
                        alt={blk.title}
                        loading={lazyLoadImages ? 'lazy' : undefined}
                        className="w-full h-40 object-cover rounded-xl mb-2"
                      />
                    )}

                    {resolvedProd ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm">{blk.content.heading || blk.title}</span>
                          {resolvedProd.outOfStockHiddenCount > 0 && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 font-semibold">
                              {resolvedProd.outOfStockHiddenCount} out-of-stock hidden
                            </span>
                          )}
                        </div>
                        {websiteSection === 'Beauty Parlour' ? (
                          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-700 text-[11px]">
                            {isBn ? 'বিউটি পার্লার পেজে ড্রেস বা স্কিনকেয়ার প্রোডাক্ট দেখানো হয় না।' : 'Retail products are isolated from Beauty Parlour pages.'}
                          </div>
                        ) : (
                          <div className={`grid gap-2 ${viewport === 'mobile' ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
                            {resolvedProd.items.map((item) => (
                              <div key={item.product.id} className="p-2 rounded-xl border border-current/15 bg-black/5 text-left">
                                {item.product.image && <img src={item.product.image} alt={item.product.name} className="w-full h-20 object-cover rounded-lg" />}
                                <div className="font-semibold text-[11px] truncate mt-1">{item.product.name}</div>
                                <div className="font-mono text-[11px] font-bold text-[#A085AB]">৳{item.effectivePrice}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : blk.type === 'beauty_services' ? (
                      <div className="space-y-2 text-left">
                        <div className="font-bold text-sm">{blk.content.heading || 'Beauty Services'}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {beautyServices.slice(0, Number(blk.content.limit || 6)).map((srv) => (
                            <div key={srv.id} className="p-2 rounded-xl border border-current/15 flex justify-between">
                              <span className="font-semibold">{isBn ? srv.nameBn || srv.nameEn : srv.nameEn}</span>
                              <span className="font-mono font-bold text-[#A085AB]">৳{srv.price}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : blk.type === 'custom_html' ? (
                      <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(String(blk.content.html || ''), false) }} />
                    ) : blk.type === 'reviews_carousel' || blk.type === 'testimonials' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                        {resolveApprovedLandingReviews(reviews, activePage?.productIds, 4, websiteSection).map((rv) => (
                          <div key={rv.id} className="p-2 rounded-xl border border-current/15">
                            <div className="font-bold text-[11px]">{rv.customerName}</div>
                            <div className="text-[11px] opacity-80 line-clamp-2">{rv.comment}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div>
                        <div className="font-bold text-sm">{blk.content.headline || blk.content.heading || blk.content.formTitle || blk.content.code || blk.title}</div>
                        <div className="text-xs opacity-75 mt-0.5">{blk.content.subheadline || blk.content.text || blk.content.description || ''}</div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </main>

        {/* RIGHT INSPECTOR */}
        <aside className="lg:col-span-3 border-l border-[var(--admin-border)] bg-[var(--admin-surface)] flex flex-col min-h-0">
          <div className="p-2 border-b border-[var(--admin-border)] grid grid-cols-3 gap-1">
            {([
              { id: 'content', label: isBn ? 'কনটেন্ট' : 'Content' },
              { id: 'style', label: isBn ? 'স্টাইল' : 'Style' },
              { id: 'settings', label: isBn ? 'সেটিংস ও SEO' : 'Page & SEO' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRightTab(t.id)}
                className={`py-1.5 rounded-lg font-bold text-[11px] cursor-pointer ${
                  rightTab === t.id ? 'bg-[#A085AB] text-white keep-white' : 'text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-alt)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {rightTab === 'content' && selectedBlock && (
              <div className="space-y-3">
                <div className="font-bold text-[var(--admin-text)] pb-1.5 border-b border-[var(--admin-border)]">
                  {selectedBlock.title}
                </div>
                {'headline' in selectedBlock.content && (
                  <input
                    type="text"
                    value={selectedBlock.content.headline || ''}
                    onChange={(e) => updateSelectedContent('headline', e.target.value)}
                    placeholder={isBn ? 'শিরোনাম' : 'Headline'}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                )}
                {'subheadline' in selectedBlock.content && (
                  <textarea
                    rows={2}
                    value={selectedBlock.content.subheadline || ''}
                    onChange={(e) => updateSelectedContent('subheadline', e.target.value)}
                    placeholder={isBn ? 'উপ-শিরোনাম' : 'Subheadline'}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                )}
                {'heading' in selectedBlock.content && (
                  <input
                    type="text"
                    value={selectedBlock.content.heading || ''}
                    onChange={(e) => updateSelectedContent('heading', e.target.value)}
                    placeholder={isBn ? 'সেকশন শিরোনাম' : 'Section Heading'}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                )}
                {'text' in selectedBlock.content && (
                  <textarea
                    rows={3}
                    value={selectedBlock.content.text || ''}
                    onChange={(e) => updateSelectedContent('text', e.target.value)}
                    placeholder={isBn ? 'বিবরণ' : 'Text'}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                )}
                {'buttonText' in selectedBlock.content && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={selectedBlock.content.buttonText || ''}
                      onChange={(e) => updateSelectedContent('buttonText', e.target.value)}
                      placeholder="CTA"
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                    />
                    <input
                      type="text"
                      value={selectedBlock.content.buttonLink || '#products'}
                      onChange={(e) => updateSelectedContent('buttonLink', e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                    />
                  </div>
                )}
                {'imageUrl' in selectedBlock.content && (
                  <GalleryImageField
                    label={isBn ? 'ছবি' : 'Section Image'}
                    value={selectedBlock.content.imageUrl || ''}
                    onChange={(url) => updateSelectedContent('imageUrl', url)}
                    folder="Landing Pages"
                    lang={lang}
                  />
                )}
                {PRODUCT_BLOCK_TYPES.has(selectedBlock.type) && selectedBlock.type !== 'single_product_spotlight' && (
                  <div className="space-y-2 pt-2 border-t border-[var(--admin-border)]">
                    <select
                      value={selectedBlock.content.selectedCategory || 'All'}
                      onChange={(e) => updateSelectedContent('selectedCategory', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                    >
                      <option value="All">{isBn ? 'সব ক্যাটাগরি' : 'All Categories'}</option>
                      {dynamicCategories.map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      value={selectedBlock.content.limit || 4}
                      onChange={(e) => updateSelectedContent('limit', Number(e.target.value) || 4)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                    />
                  </div>
                )}
                {selectedBlock.type === 'lead_form' && (
                  <select
                    value={selectedBlock.content.formId || ''}
                    onChange={(e) => updateSelectedContent('formId', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="">{isBn ? 'ডিফল্ট ফর্ম' : 'Default Form'}</option>
                    {landingForms.filter((f) => f.status === 'Active').map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                )}
                {selectedBlock.type === 'custom_html' && (
                  <textarea
                    rows={6}
                    value={selectedBlock.content.html || ''}
                    onChange={(e) => updateSelectedContent('html', sanitizeHtml(e.target.value, false))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                )}
              </div>
            )}

            {rightTab === 'style' && selectedBlock && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">{isBn ? 'ব্যাকগ্রাউন্ড' : 'Background'}</label>
                    <input
                      type="color"
                      value={selectedBlock.styles.bgColor || '#FFFFFF'}
                      onChange={(e) => updateSelectedStyle('bgColor', e.target.value)}
                      className="w-full h-9 rounded-lg border border-[var(--admin-border)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">{isBn ? 'টেক্সট রঙ' : 'Text'}</label>
                    <input
                      type="color"
                      value={selectedBlock.styles.textColor || '#111827'}
                      onChange={(e) => updateSelectedStyle('textColor', e.target.value)}
                      className="w-full h-9 rounded-lg border border-[var(--admin-border)]"
                    />
                  </div>
                </div>
                <input
                  type="range"
                  min={8}
                  max={72}
                  value={selectedBlock.styles.paddingY || 24}
                  onChange={(e) => updateSelectedStyle('paddingY', Number(e.target.value))}
                  className="w-full accent-[#A085AB]"
                />
                <div className="grid grid-cols-3 gap-1">
                  {(['left', 'center', 'right'] as const).map((al) => (
                    <button
                      key={al}
                      type="button"
                      onClick={() => updateSelectedStyle('textAlign', al)}
                      className={`py-1 rounded-lg uppercase font-bold cursor-pointer ${
                        selectedBlock.styles.textAlign === al ? 'bg-[#A085AB] text-white keep-white' : 'bg-[var(--admin-surface-alt)]'
                      }`}
                    >
                      {al}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {rightTab === 'settings' && (
              <div className="space-y-3">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setDirty(true); }}
                  placeholder={isBn ? 'পেজের নাম' : 'Page Name'}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => { setSlug(e.target.value); setDirty(true); }}
                  placeholder="slug"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
                <select
                  value={pageCategory}
                  onChange={(e) => { setPageCategory(e.target.value as any); setDirty(true); }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {LANDING_PAGE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select
                  value={websiteSection}
                  onChange={(e) => { setWebsiteSection(e.target.value as any); setDirty(true); }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {(['Dress', 'Skincare', 'Beauty Parlour', 'General'] as const).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <GalleryImageField
                  label={isBn ? 'থাম্বনেইল' : 'Thumbnail'}
                  value={thumbnail}
                  onChange={(url) => { setThumbnail(url); setDirty(true); }}
                  folder="Landing Pages"
                  lang={lang}
                />
                <GalleryImageField
                  label="OG Image"
                  value={ogImage}
                  onChange={(url) => { setOgImage(url); setDirty(true); }}
                  folder="Landing Pages"
                  lang={lang}
                />
                <input
                  type="text"
                  value={seoTitle}
                  onChange={(e) => { setSeoTitle(e.target.value); setDirty(true); }}
                  placeholder="SEO Title"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
                <textarea
                  rows={2}
                  value={seoDescription}
                  onChange={(e) => { setSeoDescription(e.target.value); setDirty(true); }}
                  placeholder="SEO Description"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
                <textarea
                  rows={2}
                  value={seoSchemaJson}
                  onChange={(e) => { setSeoSchemaJson(e.target.value); setDirty(true); }}
                  placeholder="Schema JSON-LD"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-semibold">{isBn ? 'ইমেজ লেজি লোড' : 'Lazy Load Images'}</span>
                  <input type="checkbox" checked={lazyLoadImages} onChange={(e) => { setLazyLoadImages(e.target.checked); setDirty(true); }} className="accent-[#A085AB]" />
                </label>
                <div className="pt-2 border-t border-[var(--admin-border)] space-y-1.5">
                  <label className="flex items-center justify-between font-bold cursor-pointer">
                    <span className="flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5 text-emerald-500" /><span>WhatsApp CTA</span></span>
                    <input type="checkbox" checked={waEnabled} onChange={(e) => { setWaEnabled(e.target.checked); setDirty(true); }} className="accent-[#A085AB]" />
                  </label>
                  {waEnabled && (
                    <>
                      <input type="text" value={waPhone} onChange={(e) => { setWaPhone(e.target.value); setDirty(true); }} placeholder="+8801XXXXXXXXX" className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
                      <input type="text" value={waLabel} onChange={(e) => { setWaLabel(e.target.value); setDirty(true); }} placeholder="Button Label" className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
                      <input type="text" value={waPrefill} onChange={(e) => { setWaPrefill(e.target.value); setDirty(true); }} placeholder="Prefill Message" className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
                    </>
                  )}
                </div>
                {canSeo && (
                  <div className="pt-2 border-t border-[var(--admin-border)] space-y-1.5">
                    <select value={campaignName} onChange={(e) => { setCampaignName(e.target.value); setDirty(true); }} className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                      <option value="">{isBn ? 'ক্যাম্পেইন নেই' : 'No Campaign'}</option>
                      {campaigns.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                    <select value={promoCode} onChange={(e) => { setPromoCode(e.target.value); setDirty(true); }} className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                      <option value="">{isBn ? 'কুপন নেই' : 'No Coupon'}</option>
                      {coupons.map((cp) => <option key={cp.id} value={cp.code}>{cp.code}</option>)}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Checklist Modal */}
      {checklistModalOpen && validationReport && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setChecklistModalOpen(false)}>
          <div className="max-w-lg w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-[#A085AB]" /><span>{validationReport.score}%</span></h3>
              <button type="button" onClick={() => setChecklistModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {validationReport.checks.map((c) => (
                <div key={c.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-start gap-2">
                  {c.passed ? <Check className="w-4 h-4 text-emerald-500 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />}
                  <div>
                    <div className="font-bold">{isBn ? c.labelBn : c.labelEn}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{c.detail}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setChecklistModalOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={!validationReport.canPublish}
                onClick={() => { setChecklistModalOpen(false); persistPage('Published'); }}
                className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] disabled:opacity-40 text-white keep-white font-bold cursor-pointer"
              >
                {isBn ? 'পাবলিশ করুন' : 'Publish'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Versions Drawer (Max 5) */}
      {versionDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setVersionDrawerOpen(false)}>
          <div className="max-w-xl w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold">{isBn ? `সর্বশেষ ৫টি ভার্সন (${effectiveVersions.length}/5)` : `Last 5 Versions (${effectiveVersions.length}/5)`}</h3>
              <button type="button" onClick={() => setVersionDrawerOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="max-h-80 overflow-y-auto space-y-2">
              {effectiveVersions.length === 0 ? (
                <div className="p-6 text-center text-[var(--admin-text-muted)]">{isBn ? 'কোনো ভার্সন নেই।' : 'No saved versions yet.'}</div>
              ) : (
                effectiveVersions.map((v) => (
                  <div key={v.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold"><span className="font-mono text-[#A085AB]">{v.versionLabel}</span> · {v.status}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">{v.summary}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (Array.isArray(v.snapshot?.blocksA)) commitBlocks(v.snapshot.blocksA);
                        setVersionDrawerOpen(false);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#A085AB] text-white keep-white font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> {isBn ? 'রিস্টোর' : 'Restore'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setScheduleModalOpen(false)}>
          <div className="max-w-md w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold">{isBn ? 'শিডিউল ও মেয়াদ' : 'Schedule & Expiry'}</h3>
            <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            <input type="datetime-local" value={expiryAt} onChange={(e) => setExpiryAt(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setScheduleModalOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">{isBn ? 'বাতিল' : 'Cancel'}</button>
              <button
                type="button"
                onClick={() => {
                  if (!scheduledAt) return;
                  setScheduleModalOpen(false);
                  persistPage('Scheduled', scheduledAt);
                }}
                className="px-4 py-2 rounded-xl bg-[#A085AB] text-white keep-white font-bold cursor-pointer"
              >
                {isBn ? 'সংরক্ষণ' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {unsavedModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setUnsavedModalOpen(false)}>
          <div className="max-w-md w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold">{isBn ? 'অসংরক্ষিত পরিবর্তন রয়েছে' : 'Unsaved Changes'}</h3>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setUnsavedModalOpen(false); onBack(); }} className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-rose-500 cursor-pointer">
                {isBn ? 'বাদ দিন' : 'Discard'}
              </button>
              <button type="button" onClick={() => { persistPage('Draft'); setUnsavedModalOpen(false); onBack(); }} className="px-4 py-2 rounded-xl bg-[#A085AB] text-white keep-white font-bold cursor-pointer">
                {isBn ? 'সংরক্ষণ ও ফিরে যান' : 'Save & Exit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
