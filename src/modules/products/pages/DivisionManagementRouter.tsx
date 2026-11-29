/**
 * ALVINA ERP - DRESS & SKINCARE DIVISION MANAGEMENT ROUTER
 * Provides dedicated Admin Dashboard pages for Dress and Skincare:
 * Overview, Products, Categories, Header & Banners, and Offers & Reviews.
 */

import React, { useMemo, useState } from 'react';
import {
  CustomerReview,
  DynamicCategory,
  Order,
  Product,
  PromotionalBannerItem,
  StockMovementRecord,
  Supplier,
  SystemConfig,
  WebsiteOfferCampaign,
} from '../../../types';
import { getProductDivision } from '../../../views/website/helpers';
import { ProductsView } from '../../../views/ProductsView';
import { CategoriesManagementView } from '../../../views/CategoriesManagementView';
import { STORE_IMAGES } from '../../../components/storefront/alvinaWebsiteData';
import {
  AlertTriangle,
  Check,
  ExternalLink,
  Images,
  Layers,
  LayoutDashboard,
  MessageSquare,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';

interface DivisionManagementRouterProps {
  division: 'Dress' | 'Skincare';
  pageId: string;
  products: Product[];
  orders: Order[];
  dynamicCategories?: DynamicCategory[];
  suppliers?: Supplier[];
  stockMovements?: StockMovementRecord[];
  config?: SystemConfig;
  promotionalBanners?: PromotionalBannerItem[];
  offerCampaigns?: WebsiteOfferCampaign[];
  customerReviews?: CustomerReview[];
  userRole?: string;
  lang?: 'en' | 'bn';
  onSaveProduct: (product: Product) => Promise<{ success: boolean; error?: string }>;
  onSaveProductsBatch?: (next: Product[]) => void;
  onDeleteProduct: (id: number) => Promise<{ success: boolean; error?: string }>;
  onSaveCategory?: (category: DynamicCategory) => void;
  onDeleteCategory?: (id: string) => void;
  onSaveConfig?: (cfg: SystemConfig) => void;
  onSavePromotionalBanners?: (next: PromotionalBannerItem[]) => void;
  onSaveOfferCampaigns?: (next: WebsiteOfferCampaign[]) => void;
  onApproveReview?: (id: string) => void;
  onRejectReview?: (id: string) => void;
  onReplyReview?: (id: string, reply: string) => void;
  onOpenPublicSection?: (section: 'dress' | 'skincare' | 'beauty_parlour') => void;
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const isSkincareCategory = (c: DynamicCategory): boolean =>
  /skin|serum|cleanser|sunscreen|cream|moistur|toner|beauty|personal|makeup/i.test(
    `${c.mainDepartment || ''} ${c.name || ''}`
  );

export const DivisionManagementRouter: React.FC<DivisionManagementRouterProps> = ({
  division,
  pageId,
  products,
  orders,
  dynamicCategories = [],
  suppliers = [],
  stockMovements = [],
  config,
  promotionalBanners = [],
  offerCampaigns = [],
  customerReviews = [],
  userRole = 'Admin',
  lang = 'en',
  onSaveProduct,
  onSaveProductsBatch,
  onDeleteProduct,
  onSaveCategory,
  onDeleteCategory,
  onSaveConfig,
  onSavePromotionalBanners,
  onSaveOfferCampaigns,
  onApproveReview,
  onRejectReview,
  onReplyReview,
  onOpenPublicSection,
  onNavigate,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const targetSlug: 'dress' | 'skincare' = division === 'Skincare' ? 'skincare' : 'dress';
  const prefix = targetSlug;

  const divisionProducts = useMemo(
    () => products.filter((p) => getProductDivision(p) === division),
    [products, division]
  );

  const divisionProductIds = useMemo(() => new Set(divisionProducts.map((p) => p.id)), [divisionProducts]);

  const divisionCategories = useMemo(
    () =>
      dynamicCategories.filter((c) =>
        division === 'Skincare' ? isSkincareCategory(c) : !isSkincareCategory(c)
      ),
    [dynamicCategories, division]
  );

  const divisionBanners = useMemo(
    () =>
      [...promotionalBanners]
        .filter((b) => b.targetPage === targetSlug || (!b.targetPage && targetSlug === 'dress'))
        .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)),
    [promotionalBanners, targetSlug]
  );

  const divisionOffers = useMemo(
    () =>
      offerCampaigns.filter(
        (o) => !o.division || o.division === 'All' || o.division === division
      ),
    [offerCampaigns, division]
  );

  const divisionReviews = useMemo(
    () =>
      customerReviews.filter(
        (r) =>
          r.reviewSource !== 'beauty_service' &&
          (r.division === division || divisionProductIds.has(r.productId))
      ),
    [customerReviews, division, divisionProductIds]
  );

  const divisionStats = useMemo(() => {
    const activeCount = divisionProducts.filter((p) => p.status === 'Active').length;
    const websiteCount = divisionProducts.filter((p) => p.status === 'Active' && p.showOnWebsite !== false).length;
    const lowStockCount = divisionProducts.filter((p) => p.stock <= 2).length;
    let totalOrders = 0;
    let totalUnits = 0;
    let totalRevenue = 0;

    for (const o of orders) {
      if (o.deletedAt || o.status === 'Cancelled' || o.status === 'Delivery Cancel' || o.status === 'Cancelled Delivery') {
        continue;
      }
      const matchingItems = (o.items || []).filter((it) => {
        if (it.productId !== null && divisionProductIds.has(it.productId)) return true;
        return division === 'Skincare'
          ? /skin|serum|cleanser|sunscreen|cream|moistur|toner/i.test(`${it.name || ''}`)
          : false;
      });
      if (matchingItems.length > 0) {
        totalOrders += 1;
        for (const it of matchingItems) {
          const qty = Number(it.qty || 0);
          totalUnits += qty;
          totalRevenue += Number(it.price || 0) * qty;
        }
      }
    }

    return {
      totalProducts: divisionProducts.length,
      activeCount,
      websiteCount,
      lowStockCount,
      totalOrders,
      totalUnits,
      totalRevenue,
      activeBanners: divisionBanners.filter((b) => b.isActive).length,
      activeOffers: divisionOffers.filter((o) => o.status === 'Active').length,
      avgRating:
        divisionReviews.length > 0
          ? (divisionReviews.reduce((s, r) => s + Number(r.rating || 0), 0) / divisionReviews.length).toFixed(1)
          : '0.0',
    };
  }, [divisionProducts, orders, divisionProductIds, division, divisionBanners, divisionOffers, divisionReviews]);

  // Banner creation/edit state
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [bannerForm, setBannerForm] = useState<{
    placement: PromotionalBannerItem['placement'];
    title: string;
    subtitle: string;
    badgeText: string;
    discountText: string;
    ctaLabel: string;
    ctaLink: string;
    imageUrl: string;
    isActive: boolean;
  }>({
    placement: 'hero_banner',
    title: '',
    subtitle: '',
    badgeText: division === 'Skincare' ? 'ALVINA BOTANICS' : 'ALVINA ATELIER',
    discountText: '',
    ctaLabel: division === 'Skincare' ? 'Shop Skincare' : 'Shop Dresses',
    ctaLink: `/${targetSlug}`,
    imageUrl: division === 'Skincare' ? STORE_IMAGES.serum : STORE_IMAGES.hero,
    isActive: true,
  });

  // Offer quick creation state
  const [offerForm, setOfferForm] = useState({
    name: '',
    description: '',
    discountType: 'percentage' as WebsiteOfferCampaign['discountType'],
    discountAmount: 15,
    couponCode: '',
    endDate: '2026-12-31',
  });

  // Reply input state per review
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const wrapSaveProduct = async (product: Product): Promise<boolean> => {
    const patched: Product = {
      ...product,
      productDivision: division,
    };
    const res = await onSaveProduct(patched);
    return Boolean(res?.success);
  };

  const wrapDeleteProduct = async (id: number): Promise<boolean> => {
    const res = await onDeleteProduct(id);
    return Boolean(res?.success);
  };

  const resetBannerForm = () => {
    setEditingBannerId(null);
    setBannerForm({
      placement: 'hero_banner',
      title: '',
      subtitle: '',
      badgeText: division === 'Skincare' ? 'ALVINA BOTANICS' : 'ALVINA ATELIER',
      discountText: '',
      ctaLabel: division === 'Skincare' ? 'Shop Skincare' : 'Shop Dresses',
      ctaLink: `/${targetSlug}`,
      imageUrl: division === 'Skincare' ? STORE_IMAGES.serum : STORE_IMAGES.hero,
      isActive: true,
    });
  };

  const handleSaveBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerForm.title.trim()) {
      onNotify?.('error', isBn ? 'ব্যানারের শিরোনাম লিখুন।' : 'Please enter a banner title.');
      return;
    }
    if (editingBannerId) {
      const next = promotionalBanners.map((b) =>
        b.id === editingBannerId
          ? {
              ...b,
              placement: bannerForm.placement,
              targetPage: targetSlug,
              title: bannerForm.title.trim(),
              subtitle: bannerForm.subtitle.trim(),
              badgeText: bannerForm.badgeText.trim(),
              discountText: bannerForm.discountText.trim(),
              ctaLabel: bannerForm.ctaLabel.trim(),
              ctaLink: bannerForm.ctaLink.trim() || `/${targetSlug}`,
              imageUrl: bannerForm.imageUrl.trim() || (division === 'Skincare' ? STORE_IMAGES.serum : STORE_IMAGES.hero),
              isActive: bannerForm.isActive,
            }
          : b
      );
      onSavePromotionalBanners?.(next);
      onNotify?.('success', isBn ? 'ব্যানার আপডেট হয়েছে!' : `${division} banner updated!`);
    } else {
      const created: PromotionalBannerItem = {
        id: `promo-${targetSlug}-${Date.now()}`,
        placement: bannerForm.placement,
        targetPage: targetSlug,
        title: bannerForm.title.trim(),
        subtitle: bannerForm.subtitle.trim(),
        badgeText: bannerForm.badgeText.trim(),
        discountText: bannerForm.discountText.trim(),
        ctaLabel: bannerForm.ctaLabel.trim(),
        ctaLink: bannerForm.ctaLink.trim() || `/${targetSlug}`,
        imageUrl: bannerForm.imageUrl.trim() || (division === 'Skincare' ? STORE_IMAGES.serum : STORE_IMAGES.hero),
        isActive: bannerForm.isActive,
        sortOrder: promotionalBanners.length + 1,
      };
      onSavePromotionalBanners?.([created, ...promotionalBanners]);
      onNotify?.('success', isBn ? 'নতুন ব্যানার যুক্ত হয়েছে!' : `${division} banner added!`);
    }
    resetBannerForm();
  };

  const handleCreateDivisionOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerForm.name.trim()) {
      onNotify?.('error', isBn ? 'অফারের নাম লিখুন।' : 'Offer title is required.');
      return;
    }
    const created: WebsiteOfferCampaign = {
      id: `off-${targetSlug}-${Date.now()}`,
      name: offerForm.name.trim(),
      type: 'Flash Sale',
      bannerImage: division === 'Skincare' ? STORE_IMAGES.serum : STORE_IMAGES.roseAnarkali,
      description: offerForm.description.trim() || `${division} special campaign`,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: offerForm.endDate || '2026-12-31',
      startTime: '00:00',
      endTime: '23:59',
      discountType: offerForm.discountType,
      discountAmount: Number(offerForm.discountAmount || 0),
      division,
      eligibleCategories: [],
      eligibleProductIds: [],
      minOrderValue: 0,
      maxDiscount: 2000,
      requiresAccount: false,
      eligibleTiers: [],
      couponCode: offerForm.couponCode.trim().toUpperCase() || undefined,
      usageLimit: 500,
      perCustomerLimit: 5,
      usedCount: 0,
      status: 'Active',
    };
    onSaveOfferCampaigns?.([created, ...offerCampaigns]);
    setOfferForm({
      name: '',
      description: '',
      discountType: 'percentage',
      discountAmount: 15,
      couponCode: '',
      endDate: '2026-12-31',
    });
    onNotify?.('success', isBn ? `${division} অফার যুক্ত হয়েছে!` : `${division} offer created!`);
  };

  const tabs = [
    { id: `${prefix}_overview`, labelEn: 'Overview', labelBn: 'ওভারভিউ', icon: LayoutDashboard },
    { id: `${prefix}_products`, labelEn: `${division} Products`, labelBn: division === 'Skincare' ? 'স্কিনকেয়ার পণ্য' : 'ড্রেস পণ্য', icon: division === 'Skincare' ? Sparkles : ShoppingBag },
    { id: `${prefix}_categories`, labelEn: 'Categories', labelBn: 'ক্যাটাগরি', icon: Layers },
    { id: `${prefix}_banners`, labelEn: 'Header & Banners', labelBn: 'হেডার ও ব্যানার', icon: Images },
    { id: `${prefix}_offers_reviews`, labelEn: 'Offers & Reviews', labelBn: 'অফার ও রিভিউ', icon: Star },
  ];

  const activeHero =
    divisionBanners.find((b) => b.isActive && b.placement === 'hero_banner') ||
    divisionBanners.find((b) => b.isActive) ||
    null;

  return (
    <div className="space-y-6">
      {/* Division Module Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-center text-[#C86D7E]">
            {division === 'Skincare' ? <Sparkles className="w-5 h-5" /> : <ShoppingBag className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[var(--admin-text)]">
              {division === 'Skincare'
                ? isBn
                  ? 'স্কিনকেয়ার ম্যানেজমেন্ট'
                  : 'Skincare Division Management'
                : isBn
                ? 'ড্রেস ও ফ্যাশন ম্যানেজমেন্ট'
                : 'Dress & Fashion Management'}
            </h1>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {division === 'Skincare'
                ? isBn
                  ? 'স্কিনকেয়ার পণ্য, ক্যাটাগরি, আলাদা হেডার ব্যানার, অফার ও রিভিউ পরিচালনা করুন।'
                  : 'Manage Skincare catalog, dedicated /skincare hero header banner, offers & reviews.'
                : isBn
                ? 'ড্রেস পণ্য, ক্যাটাগরি, হেডার ব্যানার, অফার ও রিভিউ পরিচালনা করুন।'
                : 'Manage Dress catalog, dedicated /dress hero header banner, offers & reviews.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenPublicSection && (
            <button
              type="button"
              onClick={() => onOpenPublicSection(targetSlug)}
              className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>
                {division === 'Skincare'
                  ? isBn
                    ? 'স্কিনকেয়ার পেজ দেখুন'
                    : 'Preview Skincare Page'
                  : isBn
                  ? 'ড্রেস পেজ দেখুন'
                  : 'Preview Dress Page'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Submenu Quick Navigation Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = pageId === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                  : 'bg-[var(--admin-surface)] text-[var(--admin-soft-text)] border-[var(--admin-border)] hover:border-[#C86D7E]/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{isBn ? tab.labelBn : tab.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* 1. OVERVIEW */}
      {pageId === `${prefix}_overview` && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => onNavigate(`${prefix}_products`)}
              className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-left hover:border-[#C86D7E]/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
                <span>{isBn ? 'মোট পণ্য' : `Total ${division} Items`}</span>
                <Package className="w-4 h-4 text-[#C86D7E]" />
              </div>
              <p className="text-2xl font-bold text-[var(--admin-text)] mt-2 tabular-nums">
                {divisionStats.totalProducts}
              </p>
              <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                {divisionStats.activeCount} Active · {divisionStats.websiteCount} Live on Website
              </p>
            </button>

            <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
                <span>{isBn ? 'বিভাগীয় বিক্রয়' : `${division} Revenue`}</span>
                <TrendingUp className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="text-2xl font-bold text-[var(--admin-text)] mt-2 tabular-nums">
                ৳{divisionStats.totalRevenue.toLocaleString()}
              </p>
              <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                {divisionStats.totalOrders} Orders · {divisionStats.totalUnits} Units
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate(`${prefix}_banners`)}
              className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-left hover:border-[#C86D7E]/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
                <span>{isBn ? 'হেডার ও প্রমো ব্যানার' : 'Header & Banners'}</span>
                <Images className="w-4 h-4 text-sky-500" />
              </div>
              <p className="text-2xl font-bold text-[var(--admin-text)] mt-2 tabular-nums">
                {divisionStats.activeBanners}
              </p>
              <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                {divisionBanners.length} Total configured for /{targetSlug}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate(`${prefix}_offers_reviews`)}
              className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-left hover:border-[#C86D7E]/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
                <span>{isBn ? 'গড় রেটিং ও অফার' : 'Rating & Low Stock'}</span>
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-2xl font-bold text-[var(--admin-text)] mt-2 tabular-nums">
                {divisionStats.avgRating} ★
              </p>
              <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                {divisionStats.lowStockCount} Low Stock · {divisionReviews.length} Reviews
              </p>
            </button>
          </div>

          {/* Live Hero Banner Preview Card */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col md:flex-row items-center gap-5">
            <img
              src={activeHero?.imageUrl || (division === 'Skincare' ? STORE_IMAGES.serum : STORE_IMAGES.hero)}
              alt={`${division} hero`}
              className="w-full md:w-64 h-40 rounded-xl object-cover border border-[var(--admin-border)]"
            />
            <div className="flex-1 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C86D7E]">
                {activeHero?.badgeText || (division === 'Skincare' ? 'SKINCARE PAGE HEADER' : 'DRESS PAGE HEADER')}
              </span>
              <h2 className="text-lg font-bold text-[var(--admin-text)]">
                {activeHero?.title ||
                  (division === 'Skincare'
                    ? 'Pure Botanical Skincare Rituals'
                    : 'Timeless Dresses & Festive Couture')}
              </h2>
              <p className="text-xs text-[var(--admin-text-muted)]">
                {activeHero?.subtitle ||
                  (division === 'Skincare'
                    ? 'Displayed as the dedicated header banner on /skincare and inside the Dress banner showcase.'
                    : 'Displayed as the dedicated Dress hero banner on /dress alongside all featured ALVINA banners.')}
              </p>
              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate(`${prefix}_banners`)}
                  className="px-3.5 py-2 rounded-xl bg-[#0F2342] text-white keep-white text-xs font-bold cursor-pointer"
                >
                  {isBn ? 'হেডার ব্যানার পরিবর্তন করুন' : 'Customize Header Banner'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(`${prefix}_products`)}
                  className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-bold text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'পণ্য তালিকা দেখুন' : `Manage ${division} Products`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. PRODUCTS */}
      {pageId === `${prefix}_products` && (
        <ProductsView
          products={divisionProducts}
          dynamicCategories={divisionCategories.length > 0 ? divisionCategories : dynamicCategories}
          suppliers={suppliers}
          stockMovements={stockMovements}
          orders={orders}
          config={config}
          userRole={userRole}
          onSaveProduct={wrapSaveProduct}
          onSaveProductsBatch={onSaveProductsBatch}
          onSaveConfig={onSaveConfig}
          onDeleteProduct={wrapDeleteProduct}
          onNavigate={onNavigate}
          onNotify={onNotify}
          lang={lang}
        />
      )}

      {/* 3. CATEGORIES */}
      {pageId === `${prefix}_categories` && (
        <CategoriesManagementView
          categories={divisionCategories}
          onSaveCategory={(cat) => onSaveCategory?.(cat)}
          onDeleteCategory={(id) => onDeleteCategory?.(id)}
          lang={lang}
        />
      )}

      {/* 4. HEADER & BANNERS */}
      {pageId === `${prefix}_banners` && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveBanner}
            className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {editingBannerId
                  ? isBn
                    ? `${division} ব্যানার এডিট করুন`
                    : `Edit ${division} Header Banner`
                  : isBn
                  ? `নতুন ${division} হেডার / প্রমো ব্যানার যুক্ত করুন`
                  : `Add ${division} Header / Promo Banner`}
              </h3>
              <span className="font-mono text-[11px] text-[#C86D7E] font-bold">
                Target: /{targetSlug}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                  Placement
                </label>
                <select
                  value={bannerForm.placement}
                  onChange={(e) =>
                    setBannerForm((p) => ({
                      ...p,
                      placement: e.target.value as PromotionalBannerItem['placement'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="hero_banner">Division Hero Header Banner</option>
                  <option value="header_offer">Header Offer Strip</option>
                  <option value="discount_poster">Discount Poster Card</option>
                  <option value="page_offer">Page Offer Slot</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                  Banner Headline *
                </label>
                <input
                  type="text"
                  value={bannerForm.title}
                  onChange={(e) => setBannerForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder={division === 'Skincare' ? 'e.g. Glass Skin Botanical Edit' : 'e.g. Eid Muslin Atelier 2026'}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                  Badge Label
                </label>
                <input
                  type="text"
                  value={bannerForm.badgeText}
                  onChange={(e) => setBannerForm((p) => ({ ...p, badgeText: e.target.value }))}
                  placeholder="e.g. NEW EDIT"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                  Subtitle / Description
                </label>
                <input
                  type="text"
                  value={bannerForm.subtitle}
                  onChange={(e) => setBannerForm((p) => ({ ...p, subtitle: e.target.value }))}
                  placeholder="Short editorial description shown on hero header"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                  Discount Highlight
                </label>
                <input
                  type="text"
                  value={bannerForm.discountText}
                  onChange={(e) => setBannerForm((p) => ({ ...p, discountText: e.target.value }))}
                  placeholder="e.g. Up to 20% Off"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                  CTA Button Label
                </label>
                <input
                  type="text"
                  value={bannerForm.ctaLabel}
                  onChange={(e) => setBannerForm((p) => ({ ...p, ctaLabel: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                  Image URL
                </label>
                <input
                  type="text"
                  value={bannerForm.imageUrl}
                  onChange={(e) => setBannerForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  placeholder="/src/assets/..."
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--admin-text)]">
                <input
                  type="checkbox"
                  checked={bannerForm.isActive}
                  onChange={(e) => setBannerForm((p) => ({ ...p, isActive: e.target.checked }))}
                  className="rounded"
                />
                <span>{isBn ? 'লাইভ ওয়েবসাইটে সক্রিয় রাখুন' : 'Active on Live Website'}</span>
              </label>

              <div className="flex items-center gap-2">
                {editingBannerId && (
                  <button
                    type="button"
                    onClick={resetBannerForm}
                    className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] font-bold cursor-pointer"
                  >
                    {isBn ? 'বাতিল' : 'Cancel'}
                  </button>
                )}
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{editingBannerId ? (isBn ? 'সেভ করুন' : 'Update Banner') : isBn ? 'ব্যানার যুক্ত করুন' : 'Save Banner'}</span>
                </button>
              </div>
            </div>
          </form>

          {/* List of Division Banners */}
          <div className="space-y-3">
            {divisionBanners.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[var(--admin-surface)] border border-dashed border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
                {isBn
                  ? `এখনো ${division} এর জন্য কাস্টম ব্যানার তৈরি করা হয়নি। ওপরে নতুন হেডার ব্যানার যোগ করুন।`
                  : `No custom ${division} banners saved yet. Currently showing default ${division} editorial header banner.`}
              </div>
            ) : (
              divisionBanners.map((pb) => (
                <div
                  key={pb.id}
                  className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4 text-xs"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={pb.imageUrl || (division === 'Skincare' ? STORE_IMAGES.serum : STORE_IMAGES.hero)}
                      alt={pb.title}
                      className="w-20 h-14 rounded-xl object-cover border border-[var(--admin-border)]"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[var(--admin-text)]">{pb.title}</span>
                        <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 font-mono text-[10px]">
                          {pb.placement}
                        </span>
                      </div>
                      <p className="text-[var(--admin-text-muted)] mt-0.5">
                        {pb.badgeText ? `${pb.badgeText} · ` : ''}
                        {pb.subtitle || pb.discountText || ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBannerId(pb.id);
                        setBannerForm({
                          placement: pb.placement,
                          title: pb.title,
                          subtitle: pb.subtitle || '',
                          badgeText: pb.badgeText || '',
                          discountText: pb.discountText || '',
                          ctaLabel: pb.ctaLabel || '',
                          ctaLink: pb.ctaLink || `/${targetSlug}`,
                          imageUrl: pb.imageUrl || '',
                          isActive: pb.isActive,
                        });
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] font-bold cursor-pointer"
                    >
                      {isBn ? 'এডিট' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSavePromotionalBanners?.(
                          promotionalBanners.map((item) =>
                            item.id === pb.id ? { ...item, isActive: !item.isActive } : item
                          )
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                        pb.isActive ? 'bg-emerald-500/15 text-emerald-500' : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                      }`}
                    >
                      {pb.isActive ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSavePromotionalBanners?.(promotionalBanners.filter((item) => item.id !== pb.id))
                      }
                      className="p-2 rounded-lg bg-[var(--admin-surface-alt)] text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 5. OFFERS & REVIEWS */}
      {pageId === `${prefix}_offers_reviews` && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          {/* Offers Column */}
          <div className="lg:col-span-5 space-y-4">
            <form
              onSubmit={handleCreateDivisionOffer}
              className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3"
            >
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#C86D7E]" />
                <span>{isBn ? `${division} অফার তৈরি করুন` : `Create ${division} Offer`}</span>
              </h3>
              <input
                type="text"
                value={offerForm.name}
                onChange={(e) => setOfferForm((p) => ({ ...p, name: e.target.value }))}
                placeholder={isBn ? 'অফারের শিরোনাম *' : 'Offer Title *'}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
              <input
                type="text"
                value={offerForm.description}
                onChange={(e) => setOfferForm((p) => ({ ...p, description: e.target.value }))}
                placeholder={isBn ? 'বিবরণ' : 'Short description'}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={offerForm.discountType}
                  onChange={(e) =>
                    setOfferForm((p) => ({
                      ...p,
                      discountType: e.target.value as WebsiteOfferCampaign['discountType'],
                    }))
                  }
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed (৳)</option>
                  <option value="free_delivery">Free Delivery</option>
                </select>
                <input
                  type="number"
                  value={offerForm.discountAmount}
                  onChange={(e) => setOfferForm((p) => ({ ...p, discountAmount: Number(e.target.value) }))}
                  placeholder="Amount"
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={offerForm.couponCode}
                  onChange={(e) => setOfferForm((p) => ({ ...p, couponCode: e.target.value }))}
                  placeholder="Coupon (optional)"
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono uppercase"
                />
                <input
                  type="date"
                  value={offerForm.endDate}
                  onChange={(e) => setOfferForm((p) => ({ ...p, endDate: e.target.value }))}
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
              >
                {isBn ? 'অফার যুক্ত করুন' : `Add ${division} Offer`}
              </button>
            </form>

            <div className="space-y-2.5">
              {divisionOffers.map((off) => (
                <div
                  key={off.id}
                  className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[var(--admin-text)] truncate">{off.name}</p>
                    <p className="text-[11px] text-[var(--admin-text-muted)] truncate">
                      {off.division || 'All'} · {off.discountType} ({off.discountAmount}) {off.couponCode ? `· ${off.couponCode}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveOfferCampaigns?.(
                        offerCampaigns.map((c) =>
                          c.id === off.id
                            ? { ...c, status: c.status === 'Active' ? 'Inactive' : 'Active' }
                            : c
                        )
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      off.status === 'Active' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                    }`}
                  >
                    {off.status}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Reviews Column */}
          <div className="lg:col-span-7 space-y-3">
            <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#C86D7E]" />
                <span>{isBn ? `${division} পণ্যের রিভিউ (${divisionReviews.length})` : `${division} Customer Reviews (${divisionReviews.length})`}</span>
              </h3>
              <span className="text-xs font-bold text-amber-500">{divisionStats.avgRating} ★ Avg</span>
            </div>

            {divisionReviews.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[var(--admin-surface)] border border-dashed border-[var(--admin-border)] text-center text-[var(--admin-text-muted)]">
                {isBn ? `এখনো কোনো ${division} রিভিউ জমা পড়েনি।` : `No customer reviews recorded for ${division} products yet.`}
              </div>
            ) : (
              divisionReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-[var(--admin-text)]">{rev.customerName}</span>
                      <span className="mx-2 text-[var(--admin-text-muted)]">·</span>
                      <span className="text-[var(--admin-text-muted)]">{rev.productName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-amber-500 font-bold">{rev.rating} ★</span>
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          rev.status === 'Approved'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : rev.status === 'Rejected'
                            ? 'bg-rose-500/15 text-rose-500'
                            : 'bg-amber-500/15 text-amber-500'
                        }`}
                      >
                        {rev.status}
                      </span>
                    </div>
                  </div>
                  <p className="text-[var(--admin-soft-text)]">{rev.comment}</p>
                  {rev.reply && (
                    <p className="p-2.5 rounded-lg bg-[var(--admin-surface-alt)] text-[11px] text-[var(--admin-text-muted)]">
                      <strong>Admin Reply:</strong> {rev.reply}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {onApproveReview && rev.status !== 'Approved' && (
                      <button
                        type="button"
                        onClick={() => onApproveReview(rev.id)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Approve</span>
                      </button>
                    )}
                    {onRejectReview && rev.status !== 'Rejected' && (
                      <button
                        type="button"
                        onClick={() => onRejectReview(rev.id)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        <span>Reject</span>
                      </button>
                    )}
                    {onReplyReview && (
                      <div className="flex-1 flex gap-1.5 min-w-[200px]">
                        <input
                          type="text"
                          value={replyDrafts[rev.id] ?? rev.reply ?? ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                          }
                          placeholder="Write reply..."
                          className="flex-1 px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const txt = (replyDrafts[rev.id] ?? '').trim();
                            if (txt) onReplyReview(rev.id, txt);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
                        >
                          Reply
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
