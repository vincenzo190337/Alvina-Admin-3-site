import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FlaskConical,
  GripVertical,
  History,
  Image as ImageIcon,
  Layers,
  Megaphone,
  Monitor,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Send,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import {
  ContentPublishStatus,
  CustomerReview,
  DynamicCategory,
  LandingPage,
  Language,
  MarketingCampaign,
  Product,
  PromoCode,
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
import { resolveApprovedLandingReviews, resolveBlockProducts } from '../services/landingCatalogResolver';
import { toSafeSlug } from '../services/landingSecurityService';
import { toastManager } from '../../../services/notifications/toastManager';

interface LandingBuilderWorkspaceViewProps {
  page: LandingPage | null;
  landings: LandingPage[];
  products: Product[];
  reviews?: CustomerReview[];
  dynamicCategories?: DynamicCategory[];
  websiteCollections?: WebsiteCollection[];
  campaigns?: MarketingCampaign[];
  coupons?: PromoCode[];
  onSelectPage: (page: LandingPage) => void;
  onSaveLanding: (landing: LandingPage) => void;
  onBack: () => void;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

const COMPONENT_PALETTE: {
  group: 'Content' | 'Product' | 'Marketing' | 'Social Proof' | 'Other';
  type: BuilderBlockType;
  label: string;
}[] = [
  { group: 'Content', type: 'hero_banner', label: 'Hero Banner' },
  { group: 'Content', type: 'heading_text', label: 'Heading & Text' },
  { group: 'Content', type: 'image_gallery', label: 'Image Gallery' },
  { group: 'Content', type: 'video_embed', label: 'Video Section' },
  { group: 'Content', type: 'two_column_section', label: 'Two Column Story' },
  { group: 'Content', type: 'divider_spacer', label: 'Divider / Spacer' },
  { group: 'Product', type: 'single_product_spotlight', label: 'Featured Single Product' },
  { group: 'Product', type: 'product_grid', label: 'Live Product Grid' },
  { group: 'Product', type: 'product_carousel', label: 'Product Carousel' },
  { group: 'Product', type: 'category_grid', label: 'Category Grid' },
  { group: 'Product', type: 'size_guide', label: 'Size Chart (36–56)' },
  { group: 'Product', type: 'fabric_care', label: 'Fabric & Care' },
  { group: 'Marketing', type: 'announcement', label: 'Announcement Bar' },
  { group: 'Marketing', type: 'countdown', label: 'Countdown Timer' },
  { group: 'Marketing', type: 'scarcity_bar', label: 'Urgency / Stock Bar' },
  { group: 'Marketing', type: 'coupon_display', label: 'Promo / Coupon Strip' },
  { group: 'Marketing', type: 'quick_cod_form', label: 'Quick COD Checkout' },
  { group: 'Marketing', type: 'newsletter_form', label: 'Newsletter Opt-in' },
  { group: 'Marketing', type: 'lead_form', label: 'Lead Capture Form' },
  { group: 'Social Proof', type: 'reviews_carousel', label: 'Approved Reviews' },
  { group: 'Social Proof', type: 'trust_badges', label: 'Trust Badges' },
  { group: 'Other', type: 'faq_accordion', label: 'FAQ Accordion' },
  { group: 'Other', type: 'whatsapp_contact', label: 'WhatsApp Concierge' },
  { group: 'Other', type: 'delivery_info', label: 'Delivery Info' },
  { group: 'Other', type: 'return_policy', label: 'Return Policy' },
  { group: 'Other', type: 'custom_html', label: 'Sanitized Custom HTML' },
];

const MEDIA_PRESETS = [
  { label: 'Organza Three Piece', url: '/src/assets/images/fashion_organza_dress_1791729125639.jpg' },
  { label: 'Cotton Kurti', url: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg' },
  { label: 'Silk Co-ord Set', url: '/src/assets/images/fashion_silk_coord_1791729152610.jpg' },
  { label: 'Anarkali Gown', url: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg' },
];

function createDefaultBlock(type: BuilderBlockType, products: Product[]): BuilderBlock {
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

  switch (type) {
    case 'announcement':
      return {
        id,
        type,
        title,
        content: { badge: 'OFFER', text: 'Cash on Delivery across Bangladesh • 7-Day Easy Size Exchange', linkUrl: '#products' },
        styles: { ...baseStyles, bgColor: '#EC4899', textColor: '#FFFFFF', paddingY: 10, textAlign: 'center', fontSize: 12, fontWeight: '700' },
      };
    case 'hero_banner':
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
          imageUrl: MEDIA_PRESETS[0].url,
        },
        styles: { ...baseStyles, paddingY: 36, textAlign: 'center', fontSize: 28, fontWeight: '800' },
      };
    case 'single_product_spotlight':
      return {
        id,
        type,
        title,
        content: {
          productId: products[0]?.id || 1,
          sizes: ['36', '38', '40', '42', '44'],
          buttonText: 'Order Now',
        },
        styles: baseStyles,
      };
    case 'product_grid':
    case 'product_carousel':
      return {
        id,
        type,
        title,
        content: {
          heading: 'Featured Collection',
          source: 'all',
          selectedCategory: 'All',
          manualProductIds: [],
          limit: 4,
          showPrice: true,
          showDiscount: true,
          showAddToCart: true,
          showBuyNow: true,
        },
        styles: baseStyles,
      };
    case 'countdown':
      return {
        id,
        type,
        title,
        content: { label: 'Offer Ends In', hours: 18, minutes: 30, seconds: 0, urgencyText: 'Limited Festive Stock Remaining' },
        styles: { ...baseStyles, bgColor: '#FDF2F8', textColor: '#9D174D', textAlign: 'center', paddingY: 18 },
      };
    case 'coupon_display':
      return {
        id,
        type,
        title,
        content: { code: 'ALVINA10', description: 'Apply coupon code at checkout for instant savings' },
        styles: { ...baseStyles, bgColor: '#FDF2F8', textColor: '#9D174D', textAlign: 'center', paddingY: 18 },
      };
    case 'quick_cod_form':
      return {
        id,
        type,
        title,
        content: { formTitle: 'Express Cash on Delivery Order', insideDhakaDelivery: 80, outsideDhakaDelivery: 150 },
        styles: { ...baseStyles, textAlign: 'center' },
      };
    case 'reviews_carousel':
      return {
        id,
        type,
        title,
        content: { heading: 'Verified Customer Reviews' },
        styles: baseStyles,
      };
    case 'trust_badges':
      return {
        id,
        type,
        title,
        content: {
          badge1: 'Cash on Delivery',
          badge2: '7-Day Exchange',
          badge3: '100% Original Fabric',
          badge4: 'Check Before Pay',
        },
        styles: { ...baseStyles, textAlign: 'center', paddingY: 18 },
      };
    case 'custom_html':
      return {
        id,
        type,
        title,
        content: { title: 'Custom Section', html: '<div style="padding:16px"><h3>Custom Editorial Section</h3><p>Edit sanitized HTML content safely.</p></div>' },
        styles: baseStyles,
      };
    default:
      return {
        id,
        type,
        title,
        content: { heading: title, text: 'Configure this section in the right-hand Content & Data panel.' },
        styles: baseStyles,
      };
  }
}

export const LandingBuilderWorkspaceView: React.FC<LandingBuilderWorkspaceViewProps> = ({
  page,
  landings,
  products,
  reviews = [],
  dynamicCategories = [],
  websiteCollections = [],
  campaigns = [],
  coupons = [],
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

  // Editable page-level state synced when activePage switches
  const [name, setName] = useState(activePage?.name || 'New Landing Page');
  const [slug, setSlug] = useState(activePage?.slug || 'new-landing-page');
  const [status, setStatus] = useState<ContentPublishStatus>(normalizeWorkflowStatus(activePage?.status));
  const [seoTitle, setSeoTitle] = useState(activePage?.seoTitle || '');
  const [seoDescription, setSeoDescription] = useState(activePage?.seoDescription || '');
  const [scheduledAt, setScheduledAt] = useState(activePage?.scheduledAt || '');
  const [expiryAt, setExpiryAt] = useState(activePage?.expiryAt || '');
  const [campaignName, setCampaignName] = useState(activePage?.campaignLink?.campaignName || activePage?.campaign || '');
  const [promoCode, setPromoCode] = useState(activePage?.campaignLink?.promoCode || '');
  const [utmSource, setUtmSource] = useState(activePage?.campaignLink?.utmSource || 'facebook');
  const [utmCampaign, setUtmCampaign] = useState(activePage?.campaignLink?.utmCampaign || '');

  // A/B state
  const [abEnabled, setAbEnabled] = useState(Boolean(activePage?.abTest?.enabled));
  const [abStatus, setAbStatus] = useState<'Draft' | 'Running' | 'Paused' | 'Completed'>(activePage?.abTest?.status || 'Draft');
  const [abSplit, setAbSplit] = useState(activePage?.abTest?.trafficSplitPercent ?? 50);

  // Separate history stacks for Variant A & B
  const initialA: BuilderBlock[] =
    Array.isArray(activePage?.blocks) && activePage!.blocks.length > 0
      ? activePage!.blocks
      : [createDefaultBlock('hero_banner', products), createDefaultBlock('product_grid', products), createDefaultBlock('quick_cod_form', products)];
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

  // Modals / Drawers
  const [versionDrawerOpen, setVersionDrawerOpen] = useState(false);
  const [versionList, setVersionList] = useState<StructuredProjectVersion[]>(() => getVersionHistory(entityKey));
  const [checklistModalOpen, setChecklistModalOpen] = useState(false);
  const [validationReport, setValidationReport] = useState<PublishValidationReport | null>(null);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [unsavedModalOpen, setUnsavedModalOpen] = useState(false);
  const [dragBlockIndex, setDragBlockIndex] = useState<number | null>(null);

  // Sync state if user picks a different page from the top selector
  const switchPage = (target: LandingPage) => {
    setName(target.name);
    setSlug(target.slug);
    setStatus(normalizeWorkflowStatus(target.status));
    setSeoTitle(target.seoTitle || '');
    setSeoDescription(target.seoDescription || '');
    setScheduledAt(target.scheduledAt || '');
    setExpiryAt(target.expiryAt || '');
    setCampaignName(target.campaignLink?.campaignName || target.campaign || '');
    setPromoCode(target.campaignLink?.promoCode || '');
    setUtmSource(target.campaignLink?.utmSource || 'facebook');
    setUtmCampaign(target.campaignLink?.utmCampaign || '');
    setAbEnabled(Boolean(target.abTest?.enabled));
    setAbStatus(target.abTest?.status || 'Draft');
    setAbSplit(target.abTest?.trafficSplitPercent ?? 50);
    const nextA = Array.isArray(target.blocks) && target.blocks.length > 0 ? target.blocks : [createDefaultBlock('hero_banner', products)];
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
    setVersionList(getVersionHistory(`landing:${target.id}`));
    onSelectPage(target);
  };

  // Debounced autosave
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

  const handleUndo = () => {
    if (!canUndo) return;
    if (activeVariant === 'A') setIdxA((i) => i - 1);
    else setIdxB((i) => i - 1);
  };

  const handleRedo = () => {
    if (!canRedo) return;
    if (activeVariant === 'A') setIdxA((i) => i + 1);
    else setIdxB((i) => i + 1);
  };

  const insertBlock = (type: BuilderBlockType, atIndex?: number) => {
    if (!canEdit) {
      toastManager.show('error', 'Edit permission required.');
      return;
    }
    const blk = createDefaultBlock(type, products);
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
    const next = activeBlocks.map((b) =>
      b.id === selectedBlock.id ? { ...b, content: { ...b.content, [key]: val } } : b
    );
    commitBlocks(next);
  };

  const updateSelectedStyle = (key: string, val: any) => {
    if (!selectedBlock) return;
    const next = activeBlocks.map((b) =>
      b.id === selectedBlock.id ? { ...b, styles: { ...b.styles, [key]: val } } : b
    );
    commitBlocks(next);
  };

  const persistPage = (targetStatus: ContentPublishStatus, customSched?: string) => {
    if (!canEdit) {
      toastManager.show('error', 'Permission denied.');
      return;
    }
    if ((targetStatus === 'Published' || targetStatus === 'Scheduled') && !canPublish) {
      toastManager.show('error', 'Publish permission required.');
      return;
    }

    const sanitizedA = blocksA.map((b) => sanitizeBuilderBlock(b, false));
    const sanitizedB = blocksB.map((b) => sanitizeBuilderBlock(b, false));
    const cleanSlug = toSafeSlug(slug || name);
    const prevSlug = activePage?.slug;

    const updated: LandingPage = {
      ...(activePage || {
        id: Date.now(),
        merchantId: null,
        offer: promoCode || campaignName || 'Campaign Offer',
        isVerified: true,
        documents: [],
        createdBy: userName,
        createdAt: new Date().toISOString().slice(0, 10),
      }),
      name: name.trim() || 'Untitled Landing Page',
      pageTitle: name.trim() || 'Untitled Landing Page',
      slug: cleanSlug,
      status: targetStatus,
      scheduledAt: targetStatus === 'Scheduled' ? customSched || scheduledAt : activePage?.scheduledAt,
      expiryAt: expiryAt || undefined,
      lastPublishedAt: targetStatus === 'Published' ? new Date().toISOString() : activePage?.lastPublishedAt,
      seoTitle: seoTitle.trim() || `${name} | ALVINA`,
      seoDescription: seoDescription.trim() || `ALVINA ${name}`,
      campaign: campaignName || activePage?.campaign,
      campaignLink: {
        ...(activePage?.campaignLink || {}),
        campaignName: campaignName || undefined,
        promoCode: promoCode || undefined,
        utmSource: utmSource || undefined,
        utmCampaign: utmCampaign || cleanSlug,
      },
      abTest: abEnabled || activePage?.abTest
        ? {
            id: activePage?.abTest?.id || `ab-${Date.now()}`,
            enabled: abEnabled,
            status: abStatus,
            trafficSplitPercent: abSplit,
            variantBBlocks: sanitizedB,
            winner: activePage?.abTest?.winner || null,
            minimumViewsThreshold: 20,
            minimumConversionsThreshold: 5,
            createdAt: activePage?.abTest?.createdAt || new Date().toISOString(),
          }
        : undefined,
      blocks: sanitizedA,
      version: (activePage?.version || 0) + 1,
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
      summary: `${targetStatus} (${sanitizedA.length} blocks)${prevSlug && prevSlug !== updated.slug ? ` • Slug changed /${prevSlug} -> /${updated.slug}` : ''}`,
      snapshot: {
        name: updated.name,
        slug: updated.slug,
        seoTitle: updated.seoTitle,
        seoDescription: updated.seoDescription,
        blocksA: sanitizedA,
        blocksB: sanitizedB,
      },
    });
    setVersionList((prev) => [savedVer, ...prev]);
    setStatus(targetStatus);
    setSlug(updated.slug);
    setDirty(false);
    clearAutosaveDraft(entityKey);
    toastManager.show('success', `Saved "${updated.name}" (${targetStatus}).`);
  };

  const handleOpenPublishChecklist = () => {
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
  };

  const groupedPalette = useMemo(() => {
    const groups: ('Content' | 'Product' | 'Marketing' | 'Social Proof' | 'Other')[] = [
      'Content',
      'Product',
      'Marketing',
      'Social Proof',
      'Other',
    ];
    return groups.map((g) => ({ group: g, items: COMPONENT_PALETTE.filter((c) => c.group === g) }));
  }, []);

  if (!activePage && landings.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center space-y-3 text-xs">
        <div className="font-bold text-sm text-[var(--admin-text)]">No landing page selected</div>
        <p className="text-[var(--admin-text-muted)]">Create a landing page first or pick a template to open in Page Builder.</p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-[#EC4899] text-white font-bold cursor-pointer"
        >
          Go to All Pages
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-110px)] min-h-[640px] rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden text-xs">
      {/* Top Workspace Toolbar */}
      <div className="px-4 py-2.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => (dirty ? setUnsavedModalOpen(true) : onBack())}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:text-[#EC4899] flex items-center gap-1 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <select
            value={activePage?.id || ''}
            onChange={(e) => {
              const found = landings.find((l) => l.id === Number(e.target.value));
              if (found) switchPage(found);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold max-w-[200px] truncate"
          >
            {landings
              .filter((l) => !l.deletedAt)
              .map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
          </select>

          <span className="px-2 py-0.5 rounded-full bg-[#EC4899]/15 text-[#EC4899] font-bold text-[10px]">
            {status}
          </span>

          {/* Variant A / B Switcher */}
          {canAb && (
            <div className="flex items-center bg-[var(--admin-surface)] p-0.5 rounded-xl border border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setActiveVariant('A')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  activeVariant === 'A' ? 'bg-[#EC4899] text-white' : 'text-[var(--admin-text-muted)]'
                }`}
              >
                Var A
              </button>
              <button
                type="button"
                onClick={() => {
                  setAbEnabled(true);
                  setActiveVariant('B');
                }}
                className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer ${
                  activeVariant === 'B' ? 'bg-[#EC4899] text-white' : 'text-[var(--admin-text-muted)]'
                }`}
              >
                <FlaskConical className="w-3 h-3" />
                <span>Var B</span>
              </button>
            </div>
          )}
        </div>

        {/* Center Responsive Toggles & History */}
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
                  viewport === vp.id ? 'bg-[#EC4899] text-white' : 'text-[var(--admin-text-muted)]'
                }`}
              >
                <vp.icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!canUndo}
            onClick={handleUndo}
            title="Undo"
            className="p-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={handleRedo}
            title="Redo"
            className="p-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setVersionDrawerOpen(true)}
            title="Version History"
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] flex items-center gap-1 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-[#EC4899]" />
            <span className="hidden sm:inline">Versions ({versionList.length})</span>
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5">
          {autosaveTime && (
            <span className="text-[10px] text-[var(--admin-text-muted)] hidden xl:inline">Autosaved {autosaveTime}</span>
          )}
          <button
            type="button"
            onClick={() => {
              persistPage(status);
              window.location.hash = buildPreviewUrl('landing', toSafeSlug(slug || name));
            }}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#EC4899]" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => persistPage('Draft')}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Draft</span>
          </button>
          {canPublish && (
            <>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(true)}
                className="p-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-amber-500 cursor-pointer"
                title="Schedule"
              >
                <Calendar className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleOpenPublishChecklist}
                className="px-3.5 py-1.5 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Publish</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Autosave Recovery Banner */}
      {autosavePrompt && (
        <div className="px-4 py-2 bg-[#EC4899]/10 border-b border-[#EC4899]/30 flex items-center justify-between gap-2">
          <span className="text-[var(--admin-text)]">
            Unsaved autosave draft found from {new Date(autosavePrompt.savedAt).toLocaleString()}.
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
                toastManager.show('info', 'Restored autosave draft into canvas.');
              }}
              className="px-2.5 py-1 rounded-lg bg-[#EC4899] text-white font-bold cursor-pointer"
            >
              Restore
            </button>
            <button
              type="button"
              onClick={() => {
                clearAutosaveDraft(entityKey);
                setAutosavePrompt(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* 3-Panel Studio Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* LEFT PANEL */}
        <aside className="lg:col-span-3 border-r border-[var(--admin-border)] bg-[var(--admin-surface)] flex flex-col min-h-0">
          <div className="p-2 border-b border-[var(--admin-border)] grid grid-cols-3 gap-1">
            {([
              { id: 'components', label: 'Blocks' },
              { id: 'layers', label: `Layers (${activeBlocks.length})` },
              { id: 'media', label: 'Media' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setLeftTab(t.id)}
                className={`py-1.5 rounded-lg font-bold text-[11px] cursor-pointer ${
                  leftTab === t.id ? 'bg-[#EC4899] text-white' : 'text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-alt)]'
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
                        className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:border-[#EC4899]/60 border border-[var(--admin-border)] text-left flex items-center justify-between gap-2 text-[var(--admin-text)] cursor-pointer transition-colors"
                      >
                        <span className="font-semibold truncate">{item.label}</span>
                        <Plus className="w-3.5 h-3.5 text-[#EC4899] shrink-0" />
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
                      selectedBlock?.id === blk.id
                        ? 'bg-[#EC4899]/10 border-[#EC4899]'
                        : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-1.5">
                      <GripVertical className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
                      <span className="truncate font-semibold text-[var(--admin-text)]">{blk.title || blk.type}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveBlock(i, -1);
                        }}
                        className="p-1 hover:text-[#EC4899] cursor-pointer"
                      >
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveBlock(i, 1);
                        }}
                        className="p-1 hover:text-[#EC4899] cursor-pointer"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {leftTab === 'media' && (
              <div className="space-y-2.5">
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  Click an image preset to apply it to the selected Hero or Section image.
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {MEDIA_PRESETS.map((m) => (
                    <button
                      key={m.url}
                      type="button"
                      onClick={() => {
                        if (!selectedBlock) return;
                        updateSelectedContent('imageUrl', m.url);
                        toastManager.show('info', `Applied "${m.label}" image.`);
                      }}
                      className="rounded-xl border border-[var(--admin-border)] overflow-hidden bg-[var(--admin-surface-alt)] hover:border-[#EC4899] text-left cursor-pointer"
                    >
                      <img src={m.url} alt={m.label} className="w-full h-20 object-cover" />
                      <div className="p-1.5 text-[10px] font-semibold text-[var(--admin-text)] truncate">{m.label}</div>
                    </button>
                  ))}
                </div>
              </div>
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
                Drag or click blocks from the left panel to start building {activeVariant === 'B' ? 'Variant B' : 'the page'}.
              </div>
            ) : (
              activeBlocks.map((blk, index) => {
                const isSelected = selectedBlock?.id === blk.id;
                const hiddenOnCurrent =
                  (viewport === 'mobile' && blk.styles.hideOnMobile) ||
                  (viewport === 'tablet' && blk.styles.hideOnTablet) ||
                  (viewport === 'desktop' && blk.styles.hideOnDesktop);

                const resolvedProd =
                  blk.type === 'product_grid' || blk.type === 'product_carousel'
                    ? resolveBlockProducts({
                        products,
                        manualProductIds: blk.content.manualProductIds,
                        categoryFilter: blk.content.selectedCategory,
                        collectionId: blk.content.collectionId,
                        collections: websiteCollections,
                        limit: Number(blk.content.limit || 4),
                        includeUnpublishedForAdmin: true,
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
                      if (newType) {
                        insertBlock(newType, index);
                      } else if (dragBlockIndex !== null && dragBlockIndex !== index) {
                        const next = [...activeBlocks];
                        const [moved] = next.splice(dragBlockIndex, 1);
                        next.splice(index, 0, moved);
                        commitBlocks(next);
                        setDragBlockIndex(null);
                      }
                    }}
                    onClick={() => setSelectedBlockId(blk.id)}
                    className={`group relative rounded-2xl border transition-all overflow-hidden cursor-pointer ${
                      isSelected ? 'border-[#EC4899] ring-2 ring-[#EC4899]/25' : 'border-[var(--admin-border)] hover:border-[#EC4899]/50'
                    } ${hiddenOnCurrent ? 'opacity-45' : ''}`}
                    style={{
                      backgroundColor: blk.styles.bgColor || '#FFFFFF',
                      color: blk.styles.textColor || '#111827',
                      paddingTop: `${blk.styles.paddingY || 24}px`,
                      paddingBottom: `${blk.styles.paddingY || 24}px`,
                      paddingLeft: '20px',
                      paddingRight: '20px',
                      textAlign: blk.styles.textAlign || 'left',
                    }}
                  >
                    {/* Section Action Toolbar */}
                    <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-current/10 text-[10px]">
                      <span className="font-mono font-bold uppercase tracking-wider opacity-75">
                        {index + 1}. {blk.title || blk.type} {hiddenOnCurrent ? `(Hidden on ${viewport})` : ''}
                      </span>
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button type="button" onClick={() => moveBlock(index, -1)} className="p-1 rounded hover:bg-black/10 cursor-pointer">
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => moveBlock(index, 1)} className="p-1 rounded hover:bg-black/10 cursor-pointer">
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => duplicateBlock(blk, index)} className="p-1 rounded hover:bg-black/10 cursor-pointer">
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => deleteBlock(blk.id)} className="p-1 rounded hover:bg-rose-500/20 text-rose-500 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Visual Block Body Preview */}
                    {blk.type === 'hero_banner' && (
                      <div className="space-y-2">
                        {blk.content.badge && (
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EC4899] text-white text-[10px] font-bold">
                            {blk.content.badge}
                          </span>
                        )}
                        <h2 className="text-xl font-bold">{blk.content.headline || name}</h2>
                        <p className="text-xs opacity-80">{blk.content.subheadline}</p>
                        {blk.content.imageUrl && (
                          <img src={blk.content.imageUrl} alt="Hero" className="w-full h-44 object-cover rounded-xl mt-2" />
                        )}
                      </div>
                    )}

                    {(blk.type === 'product_grid' || blk.type === 'product_carousel') && resolvedProd && (
                      <div className="space-y-2">
                        <div className="font-bold text-sm">{blk.content.heading || 'Live Catalogue'}</div>
                        <div className={`grid gap-2 ${viewport === 'mobile' ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
                          {resolvedProd.items.map((item) => (
                            <div key={item.product.id} className="p-2 rounded-xl border border-current/15 bg-black/5 text-left">
                              <img src={item.product.image} alt={item.product.name} className="w-full h-24 object-cover rounded-lg" />
                              <div className="font-semibold text-[11px] truncate mt-1.5">{item.product.name}</div>
                              <div className="font-mono text-[11px] font-bold text-[#EC4899]">৳{item.effectivePrice}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {blk.type === 'single_product_spotlight' && (() => {
                      const prod = products.find((p) => Number(p.id) === Number(blk.content.productId)) || products[0];
                      return (
                        <div className="flex flex-col sm:flex-row items-center gap-4 text-left">
                          {prod && <img src={prod.image} alt={prod.name} className="w-24 h-24 rounded-xl object-cover shrink-0" />}
                          <div>
                            <div className="font-bold text-sm">{prod?.name || 'Select a product'}</div>
                            <div className="font-mono text-sm font-bold text-[#EC4899] mt-1">
                              ৳{prod ? (prod.offer > 0 && prod.offer < prod.price ? prod.offer : prod.price) : 0}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {blk.type === 'custom_html' && (
                      <div
                        className="prose prose-sm max-w-none"
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(String(blk.content.html || ''), false) }}
                      />
                    )}

                    {blk.type === 'reviews_carousel' && (
                      <div className="space-y-2 text-left">
                        <div className="font-bold text-sm">{blk.content.heading || 'Verified Reviews'}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {resolveApprovedLandingReviews(reviews, activePage?.productIds, 4).map((rv) => (
                            <div key={rv.id} className="p-2.5 rounded-xl border border-current/15 bg-black/5">
                              <div className="font-bold text-[11px]">{rv.customerName} · {'★'.repeat(rv.rating)}</div>
                              <div className="text-[11px] opacity-80 mt-0.5 line-clamp-2">{rv.comment}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {!['hero_banner', 'product_grid', 'product_carousel', 'single_product_spotlight', 'custom_html', 'reviews_carousel'].includes(blk.type) && (
                      <div>
                        <div className="font-bold text-sm">{blk.content.headline || blk.content.heading || blk.content.formTitle || blk.content.code || blk.title}</div>
                        <div className="text-xs opacity-75 mt-0.5">
                          {blk.content.text || blk.content.description || blk.content.label || blk.content.formSubtitle || 'Configured section'}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </main>

        {/* RIGHT INSPECTOR PANEL */}
        <aside className="lg:col-span-3 border-l border-[var(--admin-border)] bg-[var(--admin-surface)] flex flex-col min-h-0">
          <div className="p-2 border-b border-[var(--admin-border)] grid grid-cols-3 gap-1">
            {([
              { id: 'content', label: 'Content' },
              { id: 'style', label: 'Style' },
              { id: 'settings', label: 'Campaign & SEO' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRightTab(t.id)}
                className={`py-1.5 rounded-lg font-bold text-[11px] cursor-pointer ${
                  rightTab === t.id ? 'bg-[#EC4899] text-white' : 'text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-alt)]'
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
                  Editing: {selectedBlock.title}
                </div>

                {'headline' in selectedBlock.content && (
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Headline</label>
                    <input
                      type="text"
                      value={selectedBlock.content.headline || ''}
                      onChange={(e) => updateSelectedContent('headline', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    />
                  </div>
                )}

                {'subheadline' in selectedBlock.content && (
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Subheadline</label>
                    <textarea
                      rows={2}
                      value={selectedBlock.content.subheadline || ''}
                      onChange={(e) => updateSelectedContent('subheadline', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    />
                  </div>
                )}

                {'heading' in selectedBlock.content && (
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Section Heading</label>
                    <input
                      type="text"
                      value={selectedBlock.content.heading || ''}
                      onChange={(e) => updateSelectedContent('heading', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    />
                  </div>
                )}

                {'text' in selectedBlock.content && (
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Text</label>
                    <textarea
                      rows={2}
                      value={selectedBlock.content.text || ''}
                      onChange={(e) => updateSelectedContent('text', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    />
                  </div>
                )}

                {'buttonText' in selectedBlock.content && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Button Text</label>
                      <input
                        type="text"
                        value={selectedBlock.content.buttonText || ''}
                        onChange={(e) => updateSelectedContent('buttonText', e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Button Link</label>
                      <input
                        type="text"
                        value={selectedBlock.content.buttonLink || '#products'}
                        onChange={(e) => updateSelectedContent('buttonLink', e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                      />
                    </div>
                  </div>
                )}

                {'imageUrl' in selectedBlock.content && (
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Image URL</label>
                    <input
                      type="text"
                      value={selectedBlock.content.imageUrl || ''}
                      onChange={(e) => updateSelectedContent('imageUrl', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                    />
                  </div>
                )}

                {(selectedBlock.type === 'product_grid' || selectedBlock.type === 'product_carousel') && (
                  <div className="space-y-2 pt-2 border-t border-[var(--admin-border)]">
                    <label className="block font-semibold text-[var(--admin-text)]">Product Data Source</label>
                    <select
                      value={selectedBlock.content.source || 'all'}
                      onChange={(e) => updateSelectedContent('source', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    >
                      <option value="all">All Active Products</option>
                      <option value="featured">Featured Products</option>
                      <option value="bestsellers">Best Sellers</option>
                      <option value="new_arrivals">New Arrivals</option>
                      <option value="category">By Category</option>
                      <option value="manual">Manual Product Pick</option>
                    </select>

                    <select
                      value={selectedBlock.content.selectedCategory || 'All'}
                      onChange={(e) => updateSelectedContent('selectedCategory', e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    >
                      <option value="All">All Categories</option>
                      {dynamicCategories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Max Products to Display</label>
                      <input
                        type="number"
                        min={1}
                        max={24}
                        value={selectedBlock.content.limit || 4}
                        onChange={(e) => updateSelectedContent('limit', Number(e.target.value) || 4)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                      />
                    </div>
                  </div>
                )}

                {selectedBlock.type === 'single_product_spotlight' && (
                  <div>
                    <label className="block font-semibold text-[var(--admin-text)] mb-1">Select Spotlight Product</label>
                    <select
                      value={selectedBlock.content.productId || ''}
                      onChange={(e) => updateSelectedContent('productId', Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (৳{p.price})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedBlock.type === 'coupon_display' && (
                  <div className="space-y-2">
                    <label className="block font-semibold text-[var(--admin-text)]">Coupon Code</label>
                    <input
                      type="text"
                      value={selectedBlock.content.code || ''}
                      onChange={(e) => updateSelectedContent('code', e.target.value.toUpperCase())}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                    />
                  </div>
                )}

                {selectedBlock.type === 'custom_html' && (
                  <div>
                    <label className="block font-semibold text-[var(--admin-text)] mb-1">Sanitized HTML Code</label>
                    <textarea
                      rows={6}
                      value={selectedBlock.content.html || ''}
                      onChange={(e) => updateSelectedContent('html', sanitizeHtml(e.target.value, false))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                    />
                  </div>
                )}
              </div>
            )}

            {rightTab === 'style' && selectedBlock && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Background</label>
                    <input
                      type="color"
                      value={selectedBlock.styles.bgColor || '#FFFFFF'}
                      onChange={(e) => updateSelectedStyle('bgColor', e.target.value)}
                      className="w-full h-9 rounded-lg border border-[var(--admin-border)] bg-transparent cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Text Color</label>
                    <input
                      type="color"
                      value={selectedBlock.styles.textColor || '#111827'}
                      onChange={(e) => updateSelectedStyle('textColor', e.target.value)}
                      className="w-full h-9 rounded-lg border border-[var(--admin-border)] bg-transparent cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[var(--admin-text-muted)] mb-1">Vertical Padding ({selectedBlock.styles.paddingY || 24}px)</label>
                  <input
                    type="range"
                    min={8}
                    max={72}
                    value={selectedBlock.styles.paddingY || 24}
                    onChange={(e) => updateSelectedStyle('paddingY', Number(e.target.value))}
                    className="w-full accent-[#EC4899]"
                  />
                </div>

                <div>
                  <label className="block text-[var(--admin-text-muted)] mb-1">Text Alignment</label>
                  <div className="grid grid-cols-3 gap-1">
                    {(['left', 'center', 'right'] as const).map((al) => (
                      <button
                        key={al}
                        type="button"
                        onClick={() => updateSelectedStyle('textAlign', al)}
                        className={`py-1 rounded-lg uppercase font-bold cursor-pointer ${
                          selectedBlock.styles.textAlign === al
                            ? 'bg-[#EC4899] text-white'
                            : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                        }`}
                      >
                        {al}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[var(--admin-border)]">
                  <div className="text-[10px] font-bold uppercase text-[var(--admin-text-muted)]">Device Visibility</div>
                  {[
                    { k: 'hideOnDesktop', l: 'Hide on Desktop' },
                    { k: 'hideOnTablet', l: 'Hide on Tablet' },
                    { k: 'hideOnMobile', l: 'Hide on Mobile' },
                  ].map((v) => (
                    <label key={v.k} className="flex items-center justify-between text-[var(--admin-text)] cursor-pointer">
                      <span>{v.l}</span>
                      <input
                        type="checkbox"
                        checked={Boolean((selectedBlock.styles as any)[v.k])}
                        onChange={(e) => updateSelectedStyle(v.k, e.target.checked)}
                        className="accent-[#EC4899]"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {rightTab === 'settings' && (
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">Page Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setDirty(true);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">Custom URL Slug</label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlug(e.target.value);
                      setDirty(true);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                  />
                  {activePage?.status === 'Published' && toSafeSlug(slug) !== activePage.slug && (
                    <p className="text-[10px] text-amber-500 mt-1">
                      Changing a published slug auto-creates a 301 redirect from /landing/{activePage.slug}.
                    </p>
                  )}
                </div>
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">SEO Title</label>
                  <input
                    type="text"
                    value={seoTitle}
                    onChange={(e) => {
                      setSeoTitle(e.target.value);
                      setDirty(true);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">SEO Meta Description</label>
                  <textarea
                    rows={2}
                    value={seoDescription}
                    onChange={(e) => {
                      setSeoDescription(e.target.value);
                      setDirty(true);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  />
                </div>

                {canSeo && (
                  <div className="pt-2 border-t border-[var(--admin-border)] space-y-2">
                    <div className="font-bold text-[var(--admin-text)]">Campaign & Promo</div>
                    <select
                      value={campaignName}
                      onChange={(e) => {
                        setCampaignName(e.target.value);
                        setDirty(true);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    >
                      <option value="">No Linked Campaign</option>
                      {campaigns.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={promoCode}
                      onChange={(e) => {
                        setPromoCode(e.target.value);
                        setDirty(true);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    >
                      <option value="">No Promo Code</option>
                      {coupons.map((cp) => (
                        <option key={cp.id} value={cp.code}>
                          {cp.code}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {canAb && (
                  <div className="pt-2 border-t border-[var(--admin-border)] space-y-2">
                    <div className="font-bold text-[var(--admin-text)] flex items-center justify-between">
                      <span>A/B Testing</span>
                      <input
                        type="checkbox"
                        checked={abEnabled}
                        onChange={(e) => {
                          setAbEnabled(e.target.checked);
                          if (e.target.checked && abStatus === 'Draft') setAbStatus('Running');
                          setDirty(true);
                        }}
                        className="accent-[#EC4899]"
                      />
                    </div>
                    {abEnabled && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-[var(--admin-text-muted)]">Status</label>
                          <select
                            value={abStatus}
                            onChange={(e) => {
                              setAbStatus(e.target.value as any);
                              setDirty(true);
                            }}
                            className="w-full px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                          >
                            <option value="Draft">Draft</option>
                            <option value="Running">Running</option>
                            <option value="Paused">Paused</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] text-[var(--admin-text-muted)]">Variant B %</label>
                          <input
                            type="number"
                            min={10}
                            max={90}
                            value={abSplit}
                            onChange={(e) => {
                              setAbSplit(Math.min(90, Math.max(10, Number(e.target.value) || 50)));
                              setDirty(true);
                            }}
                            className="w-full px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Pre-Publish Validation Checklist Modal */}
      {checklistModalOpen && validationReport && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setChecklistModalOpen(false)}>
          <div className="max-w-lg w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#EC4899]" />
                <span>Pre-Publish 7-Point Verification (Score: {validationReport.score}%)</span>
              </h3>
              <button type="button" onClick={() => setChecklistModalOpen(false)} className="text-[var(--admin-text-muted)] cursor-pointer">✕</button>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {validationReport.checks.map((c) => (
                <div key={c.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-start gap-2">
                  {c.passed ? <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />}
                  <div>
                    <div className="font-bold text-[var(--admin-text)]">{isBn ? c.labelBn : c.labelEn}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{c.detail}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setChecklistModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!validationReport.canPublish}
                onClick={() => {
                  setChecklistModalOpen(false);
                  persistPage('Published');
                }}
                className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] disabled:opacity-40 text-white font-bold cursor-pointer"
              >
                Confirm & Publish Live
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Version History Drawer Modal */}
      {versionDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setVersionDrawerOpen(false)}>
          <div className="max-w-xl w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Version History ({versionList.length})</h3>
              <button type="button" onClick={() => setVersionDrawerOpen(false)} className="text-[var(--admin-text-muted)] cursor-pointer">✕</button>
            </div>
            <div className="max-h-80 overflow-y-auto space-y-2">
              {versionList.length === 0 ? (
                <div className="p-6 text-center text-[var(--admin-text-muted)]">No saved snapshots yet. Save Draft or Publish to record versions.</div>
              ) : (
                versionList.map((v) => (
                  <div key={v.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-[var(--admin-text)]">
                        <span className="font-mono text-[#EC4899]">{v.versionLabel}</span> · {v.status}
                      </div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] truncate">{v.summary}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">{v.editorName} · {new Date(v.createdAt).toLocaleString()}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (Array.isArray(v.snapshot?.blocksA)) commitBlocks(v.snapshot.blocksA);
                        if (v.snapshot?.name) setName(v.snapshot.name);
                        setVersionDrawerOpen(false);
                        toastManager.show('success', `Restored ${v.versionLabel}.`);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#EC4899]/15 text-[#EC4899] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" /> Restore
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
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setScheduleModalOpen(false)}>
          <div className="max-w-sm w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Schedule Publication & Expiry</h3>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Auto-Publish Time</label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Auto-Expiry Time (Optional)</label>
              <input
                type="datetime-local"
                value={expiryAt}
                onChange={(e) => setExpiryAt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setScheduleModalOpen(false);
                  persistPage('Scheduled', scheduledAt);
                }}
                className="px-4 py-2 rounded-xl bg-[#EC4899] text-white font-bold cursor-pointer"
              >
                Schedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unsaved Changes Exit Guard Modal */}
      {unsavedModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setUnsavedModalOpen(false)}>
          <div className="max-w-sm w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Unsaved Builder Changes</h3>
            <p className="text-[var(--admin-text-muted)]">Save your progress as Draft before returning to All Pages, or discard changes?</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUnsavedModalOpen(false)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={() => {
                  setUnsavedModalOpen(false);
                  onBack();
                }}
                className="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-500 font-bold cursor-pointer"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={() => {
                  persistPage('Draft');
                  setUnsavedModalOpen(false);
                  onBack();
                }}
                className="px-4 py-2 rounded-xl bg-[#EC4899] text-white font-bold cursor-pointer"
              >
                Save Draft & Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
