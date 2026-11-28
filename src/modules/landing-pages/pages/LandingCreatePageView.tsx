import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  FilePlus2,
  FlaskConical,
  Globe,
  Layers,
  LayoutTemplate,
  Link2,
  Megaphone,
  Package,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  ContentPublishStatus,
  CustomLandingTemplate,
  DynamicCategory,
  LandingPage,
  Language,
  MarketingCampaign,
  Product,
  PromoCode,
  WebsiteCollection,
} from '../../../types';
import { STARTER_TEMPLATES, buildBlocksForTemplate } from '../../../views/LandingTemplatesGalleryView';
import type { BuilderBlock, BuilderBlockType } from '../../../views/LandingPageBuilderView';
import { permissionService } from '../../../services/permissions/permissionsService';
import { validateBeforePublish } from '../../../services/publishing/publishingService';
import { toSafeSlug } from '../services/landingSecurityService';
import { resolveProductForLanding } from '../services/landingCatalogResolver';
import { toastManager } from '../../../services/notifications/toastManager';

interface LandingCreatePageViewProps {
  landings: LandingPage[];
  products: Product[];
  customTemplates?: CustomLandingTemplate[];
  dynamicCategories?: DynamicCategory[];
  websiteCollections?: WebsiteCollection[];
  campaigns?: MarketingCampaign[];
  coupons?: PromoCode[];
  onSaveLanding: (landing: LandingPage) => void;
  onSaveTemplate?: (tpl: CustomLandingTemplate) => void | Promise<void>;
  onOpenBuilder: (landing: LandingPage) => void;
  onNavigate: (pageId: string) => void;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

type CreationSource = 'blank' | 'template' | 'duplicate' | 'custom_template';

const SECTION_STARTERS: { id: BuilderBlockType; label: string; category: string }[] = [
  { id: 'hero_banner', label: 'Hero Banner', category: 'Header' },
  { id: 'single_product_spotlight', label: 'Featured Single Product', category: 'Product' },
  { id: 'product_grid', label: 'Live Product Grid', category: 'Product' },
  { id: 'product_carousel', label: 'Product Carousel', category: 'Product' },
  { id: 'category_grid', label: 'Category Highlights', category: 'Product' },
  { id: 'coupon_display', label: 'Promo / Discount Strip', category: 'Marketing' },
  { id: 'countdown', label: 'Urgency Countdown', category: 'Marketing' },
  { id: 'reviews_carousel', label: 'Approved Reviews', category: 'Social Proof' },
  { id: 'trust_badges', label: 'Trust Badges', category: 'Social Proof' },
  { id: 'faq_accordion', label: 'FAQ Accordion', category: 'Info' },
  { id: 'newsletter_form', label: 'Newsletter / Lead Form', category: 'Conversion' },
  { id: 'quick_cod_form', label: 'Quick COD Order Form', category: 'Conversion' },
];

export const LandingCreatePageView: React.FC<LandingCreatePageViewProps> = ({
  landings,
  products,
  customTemplates = [],
  dynamicCategories = [],
  websiteCollections = [],
  campaigns = [],
  coupons = [],
  onSaveLanding,
  onSaveTemplate,
  onOpenBuilder,
  onNavigate,
  userRole = 'Admin',
  userName = 'Admin Staff',
  staffGrantedPermissions,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const canCreate = permissionService.hasPermission(userRole, 'landing_pages.create', staffGrantedPermissions);
  const canPublish = permissionService.hasPermission(userRole, 'landing_pages.publish', staffGrantedPermissions);
  const canTemplates = permissionService.hasPermission(userRole, 'landing_pages.templates.manage', staffGrantedPermissions);
  const canAbTest = permissionService.hasPermission(userRole, 'landing_pages.ab_testing.manage', staffGrantedPermissions);

  const [source, setSource] = useState<CreationSource>('template');
  const [selectedTemplateId, setSelectedTemplateId] = useState(STARTER_TEMPLATES[0].id);
  const [duplicateFromId, setDuplicateFromId] = useState<number>(landings[0]?.id || 0);
  const [selectedCustomTplId, setSelectedCustomTplId] = useState<string>(customTemplates[0]?.id || '');

  // Basic Info
  const [pageName, setPageName] = useState('');
  const [pageTitle, setPageTitle] = useState('');
  const [description, setDescription] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [thumbnail, setThumbnail] = useState('/src/assets/images/fashion_organza_dress_1791729125639.jpg');
  const [pageLanguage, setPageLanguage] = useState<'bn' | 'en'>(lang === 'bn' ? 'bn' : 'en');
  const [pageType, setPageType] = useState<LandingPage['pageType']>('Campaign');

  // Layout & Performance
  const [layoutPreset, setLayoutPreset] = useState<'full-width' | 'boxed'>('boxed');
  const [mobileSpacing, setMobileSpacing] = useState<'compact' | 'comfortable' | 'spacious'>('comfortable');
  const [contentAlignment, setContentAlignment] = useState<'left' | 'center' | 'right'>('center');
  const [backgroundStyle, setBackgroundStyle] = useState('#FFFFFF');
  const [showHeader, setShowHeader] = useState(true);
  const [showFooter, setShowFooter] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [lazyLoadImages, setLazyLoadImages] = useState(true);

  // Central Product & Category/Collection integration
  const [productSearch, setProductSearch] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>([]);

  // Sections Starter Checklist
  const [starterSections, setStarterSections] = useState<BuilderBlockType[]>([
    'hero_banner',
    'product_grid',
    'trust_badges',
    'quick_cod_form',
  ]);

  // Campaign & UTM & Promo Linking
  const [campaignId, setCampaignId] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [utmSource, setUtmSource] = useState('facebook');
  const [utmMedium, setUtmMedium] = useState('cpc');
  const [utmCampaign, setUtmCampaign] = useState('');
  const [utmContent, setUtmContent] = useState('');
  const [utmTerm, setUtmTerm] = useState('');

  // Optional A/B Test Initialization
  const [enableAbInit, setEnableAbInit] = useState(false);
  const [abSplitPercent, setAbSplitPercent] = useState(50);

  // SEO & Publishing Controls
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [robotsIndex, setRobotsIndex] = useState<'index,follow' | 'noindex,nofollow'>('index,follow');
  const [visibility, setVisibility] = useState<'public' | 'unlisted' | 'private'>('public');
  const [scheduledAt, setScheduledAt] = useState('');
  const [expiryAt, setExpiryAt] = useState('');

  const effectiveSlug = useMemo(() => {
    if (slugEdited) return toSafeSlug(slug);
    return toSafeSlug(pageName || 'new-campaign-page');
  }, [slugEdited, slug, pageName]);

  const slugTaken = useMemo(
    () => landings.some((l) => !l.deletedAt && l.slug.toLowerCase() === effectiveSlug.toLowerCase()),
    [landings, effectiveSlug]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products
      .filter((p) => p.status === 'Active')
      .filter((p) => !q || p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q))
      .slice(0, 30);
  }, [products, productSearch]);

  const toggleProduct = (id: number) => {
    setSelectedProductIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSection = (sec: BuilderBlockType) => {
    setStarterSections((prev) => (prev.includes(sec) ? prev.filter((x) => x !== sec) : [...prev, sec]));
  };

  const generatedUtmUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (utmSource.trim()) params.set('utm_source', utmSource.trim());
    if (utmMedium.trim()) params.set('utm_medium', utmMedium.trim());
    if (utmCampaign.trim() || effectiveSlug) params.set('utm_campaign', utmCampaign.trim() || effectiveSlug);
    if (utmContent.trim()) params.set('utm_content', utmContent.trim());
    if (utmTerm.trim()) params.set('utm_term', utmTerm.trim());
    if (promoCode.trim()) params.set('promo', promoCode.trim());
    return `/landing/${effectiveSlug}?${params.toString()}`;
  }, [effectiveSlug, utmSource, utmMedium, utmCampaign, utmContent, utmTerm, promoCode]);

  const assembleInitialBlocks = (): BuilderBlock[] => {
    if (source === 'template') {
      const tpl = STARTER_TEMPLATES.find((t) => t.id === selectedTemplateId) || STARTER_TEMPLATES[0];
      const tplBlocks = buildBlocksForTemplate(tpl, products, pageLanguage);
      if (selectedProductIds.length > 0) {
        return tplBlocks.map((b) =>
          b.type === 'product_grid' || b.type === 'product_carousel'
            ? { ...b, content: { ...b.content, source: 'manual', manualProductIds: selectedProductIds } }
            : b.type === 'single_product_spotlight'
            ? { ...b, content: { ...b.content, productId: selectedProductIds[0] } }
            : b
        );
      }
      return tplBlocks;
    }

    if (source === 'duplicate') {
      const orig = landings.find((l) => l.id === Number(duplicateFromId));
      if (orig && Array.isArray(orig.blocks) && orig.blocks.length > 0) {
        return orig.blocks.map((b: any, i: number) => ({ ...b, id: `blk-dup-${Date.now()}-${i}` }));
      }
    }

    if (source === 'custom_template') {
      const custom = customTemplates.find((c) => c.id === selectedCustomTplId);
      if (custom && Array.isArray(custom.blocks) && custom.blocks.length > 0) {
        return custom.blocks.map((b: any, i: number) => ({ ...b, id: `blk-ctpl-${Date.now()}-${i}` }));
      }
    }

    // Blank / Starter Sections selection
    const chosen = starterSections.length > 0 ? starterSections : (['hero_banner', 'product_grid', 'quick_cod_form'] as BuilderBlockType[]);
    return chosen.map((type, idx) => {
      const id = `blk-init-${Date.now()}-${idx}`;
      if (type === 'hero_banner') {
        return {
          id,
          type,
          title: 'Hero Banner',
          content: {
            headline: pageTitle || pageName || 'ALVINA Exclusive Campaign',
            subheadline: description || 'Discover timeless fashion crafted in Bangladesh.',
            buttonText: 'Shop Now',
            buttonLink: '#products',
            imageUrl: thumbnail,
          },
          styles: { bgColor: backgroundStyle || '#FFFFFF', textColor: '#111827', paddingY: 36, textAlign: contentAlignment },
        };
      }
      if (type === 'product_grid' || type === 'product_carousel') {
        return {
          id,
          type,
          title: type === 'product_carousel' ? 'Product Carousel' : 'Live Product Grid',
          content: {
            heading: 'Featured Products',
            source: selectedProductIds.length > 0 ? 'manual' : selectedCategoryIds.length > 0 ? 'category' : 'all',
            selectedCategory: selectedCategoryIds[0] || 'All',
            collectionId: selectedCollectionIds[0] || '',
            manualProductIds: selectedProductIds,
            limit: 8,
            showPrice: true,
            showDiscount: true,
            showAddToCart: true,
            showBuyNow: true,
          },
          styles: { bgColor: '#FFFFFF', textColor: '#111827', paddingY: 28, textAlign: 'left' },
        };
      }
      if (type === 'single_product_spotlight') {
        return {
          id,
          type,
          title: 'Featured Product Spotlight',
          content: {
            productId: selectedProductIds[0] || products[0]?.id || 1,
            sizes: ['36', '38', '40', '42', '44'],
            buttonText: 'Order Now',
          },
          styles: { bgColor: '#FFFFFF', textColor: '#111827', paddingY: 28, textAlign: 'left' },
        };
      }
      return {
        id,
        type,
        title: SECTION_STARTERS.find((s) => s.id === type)?.label || type,
        content:
          type === 'coupon_display'
            ? { code: promoCode || 'ALVINA10', description: 'Apply coupon at checkout' }
            : type === 'countdown'
            ? { label: 'Offer Ends In', hours: 24, minutes: 0, seconds: 0 }
            : type === 'quick_cod_form'
            ? { formTitle: 'Quick Express COD Order', insideDhakaDelivery: 80, outsideDhakaDelivery: 150 }
            : { heading: SECTION_STARTERS.find((s) => s.id === type)?.label || 'Section' },
        styles: { bgColor: '#FFFFFF', textColor: '#111827', paddingY: 24, textAlign: contentAlignment },
      };
    });
  };

  const buildPageObject = (status: ContentPublishStatus): LandingPage => {
    const selectedCamp = campaigns.find((c) => String(c.id) === campaignId);
    const blocks = assembleInitialBlocks();
    const finalName = pageName.trim() || pageTitle.trim() || 'Untitled Campaign Page';
    const tplObj =
      source === 'template'
        ? STARTER_TEMPLATES.find((t) => t.id === selectedTemplateId)
        : source === 'custom_template'
        ? customTemplates.find((c) => c.id === selectedCustomTplId)
        : undefined;

    return {
      id: Date.now(),
      name: finalName,
      pageTitle: pageTitle.trim() || finalName,
      description: description.trim(),
      slug: slugTaken ? `${effectiveSlug}-${Math.floor(10 + Math.random() * 89)}` : effectiveSlug,
      merchantId: null,
      offer: promoCode || selectedCamp?.name || 'ALVINA Campaign Offer',
      status,
      isVerified: true,
      documents: [],
      templateId: tplObj?.id,
      templateName: tplObj?.name || (source === 'blank' ? 'Blank Custom' : 'Duplicated Page'),
      thumbnail,
      campaign: selectedCamp?.name || utmCampaign || undefined,
      pageType,
      language: pageLanguage,
      layoutPreset,
      mobileSpacing,
      contentAlignment,
      backgroundStyle,
      productIds: selectedProductIds,
      collectionIds: selectedCollectionIds,
      categoryIds: selectedCategoryIds,
      seoTitle: seoTitle.trim() || `${finalName} | ALVINA`,
      seoDescription: seoDescription.trim() || description.trim() || `${finalName} — Shop authentic fashion & beauty from ALVINA.`,
      robotsIndex,
      visibility,
      showHeader,
      showFooter,
      scheduledAt: status === 'Scheduled' ? scheduledAt : undefined,
      expiryAt: expiryAt || undefined,
      lastPublishedAt: status === 'Published' ? new Date().toISOString() : undefined,
      campaignLink:
        campaignId || promoCode || utmSource || utmCampaign
          ? {
              campaignId: campaignId || undefined,
              campaignName: selectedCamp?.name,
              campaignSource: utmSource || 'Direct',
              campaignMedium: utmMedium || 'cpc',
              utmSource: utmSource || undefined,
              utmMedium: utmMedium || undefined,
              utmCampaign: utmCampaign || effectiveSlug,
              utmContent: utmContent || undefined,
              utmTerm: utmTerm || undefined,
              promoCode: promoCode || undefined,
            }
          : undefined,
      abTest: enableAbInit
        ? {
            id: `ab-${Date.now()}`,
            enabled: true,
            status: 'Draft',
            trafficSplitPercent: abSplitPercent,
            variantBName: 'Variant B',
            variantBTitle: `${finalName} (Variant B)`,
            variantBBlocks: JSON.parse(JSON.stringify(blocks)),
            minimumViewsThreshold: 20,
            minimumConversionsThreshold: 5,
            createdAt: new Date().toISOString(),
          }
        : undefined,
      reducedMotion,
      lazyLoadImages,
      blocks,
      version: 1,
      createdBy: userName,
      createdAt: new Date().toISOString().slice(0, 10),
      updatedBy: userName,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
  };

  const handleSave = (targetStatus: ContentPublishStatus, openBuilderAfter: boolean) => {
    if (!canCreate) {
      toastManager.show('error', 'Permission denied.');
      return;
    }
    if (!pageName.trim()) {
      toastManager.show('error', isBn ? 'অনুগ্রহ করে পেজের নাম দিন।' : 'Please enter a Page Name.');
      return;
    }
    if (targetStatus === 'Scheduled' && !scheduledAt) {
      toastManager.show('error', 'Select a Scheduled Publish Date & Time.');
      return;
    }
    if (targetStatus === 'Published' && !canPublish) {
      toastManager.show('error', 'Permission denied: Publish role required.');
      return;
    }

    const landing = buildPageObject(targetStatus);
    if (targetStatus === 'Published') {
      const check = validateBeforePublish({
        entityType: 'landing',
        title: landing.name,
        slug: landing.slug,
        seoTitle: landing.seoTitle,
        seoDescription: landing.seoDescription,
        blocks: landing.blocks || [],
        existingSlugs: landings.filter((l) => !l.deletedAt).map((l) => l.slug),
        products,
      });
      if (!check.canPublish) {
        const err = check.checks.find((c) => !c.passed && c.severity === 'error');
        toastManager.show('error', err?.detail || 'Pre-publish validation failed.');
        return;
      }
    }

    onSaveLanding(landing);
    toastManager.show(
      'success',
      targetStatus === 'Published'
        ? `Published "${landing.name}"!`
        : targetStatus === 'Scheduled'
        ? `Scheduled "${landing.name}".`
        : `Saved "${landing.name}" as Draft.`
    );
    if (openBuilderAfter) {
      onOpenBuilder(landing);
    } else {
      onNavigate('all_landing_pages');
    }
  };

  const handleSaveAsTemplate = () => {
    if (!canTemplates || !onSaveTemplate) {
      toastManager.show('error', 'Template management permission required.');
      return;
    }
    if (!pageName.trim()) {
      toastManager.show('error', 'Enter a Page Name before saving as a template.');
      return;
    }
    const blocks = assembleInitialBlocks();
    const tpl: CustomLandingTemplate = {
      id: `custom-tpl-${Date.now()}`,
      name: `${pageName.trim()} Template`,
      category: pageType || 'Custom',
      layoutStructure: `${blocks.length} Sections • ${layoutPreset}`,
      description: description.trim() || `Saved reusable ALVINA layout template`,
      conversionRate: '0%',
      rating: 5,
      lastUpdated: new Date().toISOString().slice(0, 10),
      tier: 'Free',
      featuredProductCategory: selectedCategoryIds[0] || 'All',
      previewImage: thumbnail,
      badges: ['Custom Template', layoutPreset],
      blockTypes: blocks.map((b) => b.title || b.type),
      blocks,
      createdBy: userName,
      isCustom: true,
      createdAt: new Date().toISOString(),
    };
    onSaveTemplate(tpl);
    toastManager.show('success', `Saved "${tpl.name}" to Templates Library.`);
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EC4899]/15 text-[#EC4899] flex items-center justify-center">
              <FilePlus2 className="w-5 h-5" />
            </span>
            <span>{isBn ? 'নতুন ল্যান্ডিং পেজ তৈরি করুন' : 'Create Landing Page'}</span>
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'সেন্ট্রাল প্রোডাক্ট, ক্যাম্পেইন, প্রোমো কোড এবং এসইও যুক্ত করে পূর্ণাঙ্গ ল্যান্ডিং পেজ সেটআপ করুন।'
              : 'Configure layout, connect live central products, attach campaign UTMs/promo codes, and launch or open in Page Builder.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('all_landing_pages')}
          className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer self-start md:self-auto"
        >
          {isBn ? '← সকল পেজে ফিরুন' : '← Back to All Pages'}
        </button>
      </div>

      {/* Step 1: Creation Source */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
        <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
          <LayoutTemplate className="w-4 h-4 text-[#EC4899]" />
          <span>1. Choose Creation Source</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {([
            { id: 'template', label: 'Start from Template', desc: 'Use high-converting ALVINA starter designs' },
            { id: 'blank', label: 'Start Blank', desc: 'Pick exact starter sections from scratch' },
            { id: 'duplicate', label: 'Duplicate Existing Page', desc: 'Clone an existing campaign layout safely' },
            { id: 'custom_template', label: 'Saved Custom Template', desc: `Reuse saved studio templates (${customTemplates.filter((c) => !c.isArchived).length})` },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSource(opt.id)}
              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                source === opt.id
                  ? 'bg-[#EC4899]/10 border-[#EC4899] text-[var(--admin-text)]'
                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <div className="font-bold text-[var(--admin-text)]">{opt.label}</div>
              <div className="text-[11px] mt-1">{opt.desc}</div>
            </button>
          ))}
        </div>

        {source === 'template' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Select Starter Template</label>
              <select
                value={selectedTemplateId}
                onChange={(e) => {
                  setSelectedTemplateId(e.target.value);
                  const found = STARTER_TEMPLATES.find((t) => t.id === e.target.value);
                  if (found) setThumbnail(found.previewImage);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#EC4899]"
              >
                {STARTER_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.category})
                  </option>
                ))}
              </select>
            </div>
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center gap-3">
              <img src={thumbnail} alt="Template Preview" className="w-14 h-14 rounded-xl object-cover border border-[var(--admin-border)]" />
              <div className="text-[11px] text-[var(--admin-text-muted)]">
                {STARTER_TEMPLATES.find((t) => t.id === selectedTemplateId)?.description}
              </div>
            </div>
          </div>
        )}

        {source === 'duplicate' && (
          <div className="text-xs">
            <label className="block font-semibold text-[var(--admin-text)] mb-1">Source Landing Page to Clone</label>
            <select
              value={duplicateFromId}
              onChange={(e) => setDuplicateFromId(Number(e.target.value))}
              className="w-full max-w-md px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              {landings.filter((l) => !l.deletedAt).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} (/landing/{l.slug})
                </option>
              ))}
            </select>
          </div>
        )}

        {source === 'custom_template' && (
          <div className="text-xs">
            <label className="block font-semibold text-[var(--admin-text)] mb-1">Custom Template</label>
            <select
              value={selectedCustomTplId}
              onChange={(e) => setSelectedCustomTplId(e.target.value)}
              className="w-full max-w-md px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              {customTemplates.filter((c) => !c.isArchived).length === 0 ? (
                <option value="">No custom templates saved yet</option>
              ) : (
                customTemplates
                  .filter((c) => !c.isArchived)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.category})
                    </option>
                  ))
              )}
            </select>
          </div>
        )}

        {source === 'blank' && (
          <div className="space-y-2 text-xs">
            <div className="font-semibold text-[var(--admin-text)]">Select Initial Sections for Blank Canvas:</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {SECTION_STARTERS.map((sec) => {
                const checked = starterSections.includes(sec.id);
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => toggleSection(sec.id)}
                    className={`px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                      checked
                        ? 'bg-[#EC4899]/10 border-[#EC4899]/50 text-[var(--admin-text)] font-semibold'
                        : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                    }`}
                  >
                    <span className="truncate">{sec.label}</span>
                    {checked && <Check className="w-3.5 h-3.5 text-[#EC4899] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Step 2: Basic Details & Slug Availability */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4 text-xs">
        <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#EC4899]" />
          <span>2. Basic Page Details & Custom URL Slug</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">Internal Page Name *</label>
            <input
              type="text"
              value={pageName}
              onChange={(e) => setPageName(e.target.value)}
              placeholder="e.g. Eid Organza Mega Funnel 2026"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#EC4899]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">Public Display Title</label>
            <input
              type="text"
              value={pageTitle}
              onChange={(e) => setPageTitle(e.target.value)}
              placeholder="e.g. ALVINA Eid Luxury Collection"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#EC4899]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              URL Slug *{' '}
              {slugTaken ? (
                <span className="text-amber-500 font-normal">(Taken — auto-suffix on save)</span>
              ) : (
                <span className="text-emerald-500 font-normal">(Available)</span>
              )}
            </label>
            <div className="flex items-center rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
              <span className="px-2.5 text-[11px] font-mono text-[var(--admin-text-muted)] border-r border-[var(--admin-border)]">
                /landing/
              </span>
              <input
                type="text"
                value={slugEdited ? slug : effectiveSlug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setSlug(e.target.value);
                }}
                className="flex-1 px-2.5 py-2 bg-transparent text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label className="block font-semibold text-[var(--admin-text)] mb-1">Short Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Internal notes & default campaign summary..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#EC4899]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">Page Type</label>
            <select
              value={pageType}
              onChange={(e) => setPageType(e.target.value as LandingPage['pageType'])}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              <option value="Campaign">Campaign</option>
              <option value="Single Product">Single Product</option>
              <option value="Collection">Collection</option>
              <option value="Lead Generation">Lead Generation</option>
              <option value="Custom">Custom</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">Language & Image</label>
            <div className="flex gap-2">
              <select
                value={pageLanguage}
                onChange={(e) => setPageLanguage(e.target.value as 'bn' | 'en')}
                className="w-24 px-2 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="en">EN</option>
                <option value="bn">BN</option>
              </select>
              <input
                type="text"
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
                placeholder="Featured image URL"
                className="flex-1 px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Step 3: Layout Options & Central Catalog Integration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        {/* Layout Options */}
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
          <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#EC4899]" />
            <span>3. Layout, Mobile Spacing & Performance</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Container Width</label>
              <select
                value={layoutPreset}
                onChange={(e) => setLayoutPreset(e.target.value as 'full-width' | 'boxed')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="boxed">Boxed (Max 1200px)</option>
                <option value="full-width">Full-Width Edge to Edge</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Mobile Spacing</label>
              <select
                value={mobileSpacing}
                onChange={(e) => setMobileSpacing(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="compact">Compact (Fast Mobile Scroll)</option>
                <option value="comfortable">Comfortable (Recommended)</option>
                <option value="spacious">Spacious Editorial</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Default Alignment</label>
              <select
                value={contentAlignment}
                onChange={(e) => setContentAlignment(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Page Background</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={backgroundStyle}
                  onChange={(e) => setBackgroundStyle(e.target.value)}
                  className="w-9 h-9 rounded-lg border border-[var(--admin-border)] cursor-pointer bg-transparent"
                />
                <span className="font-mono text-[var(--admin-text-muted)]">{backgroundStyle}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--admin-border)]">
            <label className="flex items-center gap-2 cursor-pointer text-[var(--admin-text)]">
              <input type="checkbox" checked={showHeader} onChange={(e) => setShowHeader(e.target.checked)} className="accent-[#EC4899]" />
              <span>Show Storefront Header</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-[var(--admin-text)]">
              <input type="checkbox" checked={showFooter} onChange={(e) => setShowFooter(e.target.checked)} className="accent-[#EC4899]" />
              <span>Show Storefront Footer</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-[var(--admin-text)]">
              <input type="checkbox" checked={lazyLoadImages} onChange={(e) => setLazyLoadImages(e.target.checked)} className="accent-[#EC4899]" />
              <span>Lazy Load Images</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-[var(--admin-text)]">
              <input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} className="accent-[#EC4899]" />
              <span>Reduced Motion Friendly</span>
            </label>
          </div>
        </div>

        {/* Central Product Integration */}
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Package className="w-4 h-4 text-[#EC4899]" />
              <span>4. Connect Central Products ({selectedProductIds.length} linked)</span>
            </div>
            <span className="text-[10px] text-[var(--admin-text-muted)]">Live stock & price sync</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={selectedCategoryIds[0] || ''}
              onChange={(e) => setSelectedCategoryIds(e.target.value ? [e.target.value] : [])}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              <option value="">Filter / Link Category (Optional)</option>
              {dynamicCategories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={selectedCollectionIds[0] || ''}
              onChange={(e) => setSelectedCollectionIds(e.target.value ? [e.target.value] : [])}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              <option value="">Link Collection (Optional)</option>
              {websiteCollections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search live ERP products by name or SKU..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>

          <div className="max-h-48 overflow-y-auto divide-y divide-[var(--admin-border)] border border-[var(--admin-border)] rounded-xl">
            {filteredProducts.length === 0 ? (
              <div className="p-4 text-center text-[var(--admin-text-muted)]">No active products match search.</div>
            ) : (
              filteredProducts.map((p) => {
                const resolved = resolveProductForLanding(p);
                const checked = selectedProductIds.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={`p-2.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-[var(--admin-surface-alt)] ${
                      checked ? 'bg-[#EC4899]/5' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleProduct(p.id)}
                        className="accent-[#EC4899]"
                      />
                      <img src={p.image} alt={p.name} className="w-8 h-8 rounded-lg object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--admin-text)] truncate">{p.name}</div>
                        <div className="text-[10px] text-[var(--admin-text-muted)] font-mono">
                          {p.sku} • Stock: {p.stock} • {resolved.availableSizes.slice(0, 4).join('/')}
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono shrink-0">
                      <div className="font-bold text-[#EC4899]">৳{resolved.effectivePrice}</div>
                      {resolved.discountPercent > 0 && (
                        <div className="text-[10px] line-through text-[var(--admin-text-muted)]">৳{resolved.regularPrice}</div>
                      )}
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Step 4: Campaign, Promo Code, UTM & Optional A/B Test */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
          <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#EC4899]" />
            <span>5. Campaign, Promo Code & UTM Attribution</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Link Marketing Campaign</label>
              <select
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="">None / Standalone</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name} ({c.channel})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Attach Promo Code</label>
              <select
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="">No Promo Code</option>
                {coupons
                  .filter((cp) => cp.status === 'Active')
                  .map((cp) => (
                    <option key={cp.id} value={cp.code}>
                      {cp.code} ({cp.discountType === 'percentage' ? `${cp.discountValue}%` : cp.discountType === 'free_delivery' ? 'Free Delivery' : `৳${cp.discountValue}`} off)
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">utm_source</label>
              <input
                type="text"
                value={utmSource}
                onChange={(e) => setUtmSource(e.target.value)}
                placeholder="facebook / instagram / google"
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">utm_medium</label>
              <input
                type="text"
                value={utmMedium}
                onChange={(e) => setUtmMedium(e.target.value)}
                placeholder="cpc / social / email"
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">utm_campaign</label>
              <input
                type="text"
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                placeholder="eid_2026_launch"
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">utm_content / term</label>
              <input
                type="text"
                value={utmContent}
                onChange={(e) => setUtmContent(e.target.value)}
                placeholder="reel_ad_01"
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-[var(--admin-text-muted)] truncate">{generatedUtmUrl}</span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(generatedUtmUrl);
                toastManager.show('info', 'Campaign UTM link copied!');
              }}
              className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold shrink-0 cursor-pointer inline-flex items-center gap-1"
            >
              <Copy className="w-3 h-3" />
              Copy
            </button>
          </div>
        </div>

        {/* SEO, Schedule & Optional A/B Setup */}
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
          <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#EC4899]" />
            <span>6. SEO, Visibility, Schedule & A/B Split</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">SEO Meta Title</label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="Leave blank to auto-generate"
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Visibility</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as any)}
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="public">Public (Storefront & Search)</option>
                <option value="unlisted">Unlisted (Direct Campaign Link Only)</option>
                <option value="private">Private (Admin Draft)</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block font-semibold text-[var(--admin-text)] mb-1">SEO Meta Description</label>
              <input
                type="text"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Concise search engine snippet..."
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">Schedule Publish (Optional)</label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">Auto-Expiry (Optional)</label>
              <input
                type="datetime-local"
                value={expiryAt}
                onChange={(e) => setExpiryAt(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
          </div>

          {canAbTest && (
            <div className="pt-2 border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 font-semibold text-[var(--admin-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableAbInit}
                  onChange={(e) => setEnableAbInit(e.target.checked)}
                  className="accent-[#EC4899]"
                />
                <FlaskConical className="w-3.5 h-3.5 text-[#EC4899]" />
                <span>Initialize A/B Split Variant B</span>
              </label>
              {enableAbInit && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[var(--admin-text-muted)]">Variant B Traffic:</span>
                  <input
                    type="number"
                    min={10}
                    max={90}
                    value={abSplitPercent}
                    onChange={(e) => setAbSplitPercent(Math.min(90, Math.max(10, Number(e.target.value) || 50)))}
                    className="w-16 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-center"
                  />
                  <span>%</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {canTemplates && onSaveTemplate && (
            <button
              type="button"
              onClick={handleSaveAsTemplate}
              className="px-4 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
            >
              Save Setup as Custom Template
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSave('Draft', false)}
            className="px-4 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
          >
            Save as Draft
          </button>
          {scheduledAt && canPublish && (
            <button
              type="button"
              onClick={() => handleSave('Scheduled', false)}
              className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-600 dark:text-amber-300 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Save & Schedule</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSave('Draft', true)}
            className="px-4 py-2.5 rounded-xl bg-[#EC4899]/15 hover:bg-[#EC4899]/25 border border-[#EC4899]/40 text-[#EC4899] font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Save & Open Page Builder</span>
          </button>
          {canPublish && (
            <button
              type="button"
              onClick={() => handleSave('Published', false)}
              className="px-5 py-2.5 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Publish Immediately</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
