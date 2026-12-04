import React, { useMemo, useState } from 'react';
import {
  BeautyGalleryCategory,
  BeautyGalleryItem,
  BeautyService,
  PromoCode,
  WebsiteOfferCampaign,
} from '../../../types';
import { permissionService } from '../../../services/permissions/permissionsService';
import { GalleryImageField } from '../../../components/media/GalleryImageField';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Images,
  Percent,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';

interface BeautyGalleryOffersViewProps {
  gallery: BeautyGalleryItem[];
  services: BeautyService[];
  offerCampaigns: WebsiteOfferCampaign[];
  coupons: PromoCode[];
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onSaveGallery: (next: BeautyGalleryItem[]) => void;
  onSaveOfferCampaigns?: (next: WebsiteOfferCampaign[]) => void;
  onSaveCoupon?: (coupon: PromoCode) => void;
  onSaveCouponsBatch?: (next: PromoCode[]) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const GALLERY_CATEGORIES: BeautyGalleryCategory[] = [
  'Salon Interior',
  'Services',
  'Treatments',
  'Makeup',
  'Bridal',
  'Hair',
  'Nails',
  'Before & After',
];

export const BeautyGalleryOffersView: React.FC<BeautyGalleryOffersViewProps> = ({
  gallery,
  services,
  offerCampaigns,
  coupons,
  userRole,
  staffGrantedPermissions,
  lang,
  onSaveGallery,
  onSaveOfferCampaigns,
  onSaveCoupon,
  onSaveCouponsBatch,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const canManageGallery = permissionService.hasPermission(userRole, 'beauty.gallery.manage', staffGrantedPermissions);
  const canManageOffers = permissionService.hasPermission(userRole, 'beauty.offers.manage', staffGrantedPermissions);

  const [sectionTab, setSectionTab] = useState<'gallery' | 'offers'>('gallery');

  // Gallery state
  const [catFilter, setCatFilter] = useState<'All' | BeautyGalleryCategory>('All');
  const [gallerySearch, setGallerySearch] = useState('');
  const [editingGallery, setEditingGallery] = useState<BeautyGalleryItem | null>(null);
  const [deleteGalleryTarget, setDeleteGalleryTarget] = useState<BeautyGalleryItem | null>(null);

  // Offers & Coupons state
  const [offerStatusTab, setOfferStatusTab] = useState<'All' | 'Active' | 'Upcoming' | 'Expired'>('All');
  const [editingOffer, setEditingOffer] = useState<WebsiteOfferCampaign | null>(null);
  const [editingCoupon, setEditingCoupon] = useState<PromoCode | null>(null);

  const sortedGallery = useMemo(() => {
    const q = gallerySearch.trim().toLowerCase();
    return [...gallery]
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
      .filter((item) => {
        if (catFilter !== 'All' && item.category !== catFilter) return false;
        if (q) {
          const hay = `${item.titleEn} ${item.titleBn} ${item.category} ${item.captionEn}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [gallery, catFilter, gallerySearch]);

  const beautyOffers = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return offerCampaigns
      .filter(
        (c) =>
          (c.eligibleCategories || []).includes('Beauty Parlour') ||
          c.name.toLowerCase().includes('beauty') ||
          c.name.toLowerCase().includes('bridal') ||
          c.name.toLowerCase().includes('parlour')
      )
      .filter((c) => {
        if (offerStatusTab === 'All') return true;
        if (offerStatusTab === 'Active') return c.status === 'Active' && (!c.endDate || c.endDate >= today);
        if (offerStatusTab === 'Upcoming') return c.status === 'Scheduled' || (c.startDate && c.startDate > today);
        if (offerStatusTab === 'Expired') return c.status === 'Inactive' || Boolean(c.endDate && c.endDate < today);
        return true;
      });
  }, [offerCampaigns, offerStatusTab]);

  const beautyCoupons = useMemo(
    () =>
      coupons.filter(
        (c) =>
          (c.applicableCategories || []).includes('Beauty Parlour') ||
          c.code.toUpperCase().includes('BEAUTY') ||
          (c.title || '').toLowerCase().includes('beauty') ||
          (c.title || '').toLowerCase().includes('parlour')
      ),
    [coupons]
  );

  const openNewGalleryItem = () => {
    setEditingGallery({
      id: `bgal-${Date.now()}`,
      titleEn: '',
      titleBn: '',
      category: 'Makeup',
      image: '/src/assets/images/beauty_bridal_makeup_1795786077063.jpg',
      beforeImage: '',
      afterImage: '',
      serviceId: '',
      captionEn: '',
      captionBn: '',
      isActive: true,
      sortOrder: gallery.length + 1,
    });
  };

  const handleSaveGalleryItem = () => {
    if (!editingGallery) return;
    if (!editingGallery.titleEn.trim() || !editingGallery.image.trim()) {
      onNotify?.('error', isBn ? 'টাইটেল এবং ছবির লিংক আবশ্যক।' : 'Title and main image URL are required.');
      return;
    }
    const exists = gallery.some((g) => g.id === editingGallery.id);
    const next = exists
      ? gallery.map((g) => (g.id === editingGallery.id ? editingGallery : g))
      : [...gallery, editingGallery];
    onSaveGallery(next);
    setEditingGallery(null);
  };

  const moveGalleryOrder = (id: string, dir: -1 | 1) => {
    const ordered = [...gallery].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    const idx = ordered.findIndex((g) => g.id === id);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= ordered.length) return;
    const copy = [...ordered];
    const tmp = copy[idx];
    copy[idx] = copy[swapIdx];
    copy[swapIdx] = tmp;
    onSaveGallery(copy.map((item, i) => ({ ...item, sortOrder: i + 1 })));
  };

  const toggleGalleryActive = (id: string) => {
    onSaveGallery(gallery.map((g) => (g.id === id ? { ...g, isActive: !g.isActive } : g)));
  };

  const confirmDeleteGallery = () => {
    if (!deleteGalleryTarget) return;
    onSaveGallery(gallery.filter((g) => g.id !== deleteGalleryTarget.id));
    setDeleteGalleryTarget(null);
  };

  const openNewOffer = () => {
    const today = new Date().toISOString().slice(0, 10);
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    setEditingOffer({
      id: `boffer-${Date.now()}`,
      name: '',
      type: 'Special Coupon Campaign',
      bannerImage: '/src/assets/images/beauty_parlour_hero_1795786077164.jpg',
      description: '',
      startDate: today,
      endDate: nextMonth,
      startTime: '10:00',
      endTime: '22:00',
      discountType: 'percentage',
      discountAmount: 15,
      division: 'All',
      eligibleCategories: ['Beauty Parlour'],
      eligibleProductIds: [],
      minOrderValue: 1500,
      maxDiscount: 2000,
      requiresAccount: false,
      eligibleTiers: [],
      couponCode: '',
      usageLimit: 200,
      perCustomerLimit: 2,
      usedCount: 0,
      status: 'Active',
    });
  };

  const handleSaveOffer = () => {
    if (!editingOffer || !onSaveOfferCampaigns) return;
    if (!editingOffer.name.trim()) {
      onNotify?.('error', isBn ? 'অফার নাম আবশ্যক।' : 'Offer campaign name is required.');
      return;
    }
    const normalized: WebsiteOfferCampaign = {
      ...editingOffer,
      eligibleCategories: Array.from(new Set([...(editingOffer.eligibleCategories || []), 'Beauty Parlour'])),
    };
    const exists = offerCampaigns.some((c) => c.id === normalized.id);
    const next = exists
      ? offerCampaigns.map((c) => (c.id === normalized.id ? normalized : c))
      : [normalized, ...offerCampaigns];
    onSaveOfferCampaigns(next);
    setEditingOffer(null);
    onNotify?.('success', isBn ? 'বিউটি পার্লার অফার সেভ হয়েছে।' : 'Beauty Parlour offer saved.');
  };

  const openNewCoupon = () => {
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    setEditingCoupon({
      id: Date.now(),
      code: `BEAUTY${Math.floor(100 + Math.random() * 900)}`,
      title: 'Beauty Parlour Appointment Offer',
      discountType: 'percentage',
      discountValue: 10,
      maxDiscountAmount: 1500,
      scope: 'category',
      applicableCategories: ['Beauty Parlour'],
      minOrderValue: 1200,
      maxUsageLimit: 100,
      perCustomerLimit: 2,
      usedCount: 0,
      startDate: new Date().toISOString().slice(0, 10),
      expiryDate: nextMonth,
      status: 'Active',
    });
  };

  const handleSaveBeautyCoupon = () => {
    if (!editingCoupon) return;
    if (!editingCoupon.code.trim()) {
      onNotify?.('error', isBn ? 'কুপন কোড আবশ্যক।' : 'Promo code is required.');
      return;
    }
    const normalized: PromoCode = {
      ...editingCoupon,
      code: editingCoupon.code.trim().toUpperCase(),
      applicableCategories: Array.from(new Set([...(editingCoupon.applicableCategories || []), 'Beauty Parlour'])),
    };
    if (onSaveCoupon) {
      onSaveCoupon(normalized);
    } else if (onSaveCouponsBatch) {
      const exists = coupons.some((c) => c.id === normalized.id);
      onSaveCouponsBatch(exists ? coupons.map((c) => (c.id === normalized.id ? normalized : c)) : [normalized, ...coupons]);
    }
    setEditingCoupon(null);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[var(--admin-text)] flex items-center gap-2">
            <Images className="w-5 h-5 text-rose-600" />
            <span>{isBn ? 'পার্লার গ্যালারি ও অফার' : 'Parlour Gallery & Special Offers'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'সেলুন ইন্টেরিয়র, ব্রাইডাল পোর্টফোলিও, বিফোর/আফটার গ্যালারি এবং পার্লার প্রোমোশনাল ক্যাম্পেইন পরিচালনা করুন।'
              : 'Manage salon portfolio photos, Before & After transformations, and Beauty Parlour promo offers.'}
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
          <button
            type="button"
            onClick={() => setSectionTab('gallery')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              sectionTab === 'gallery'
                ? 'bg-rose-600 text-white keep-white'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
            }`}
          >
            {isBn ? `গ্যালারি (${gallery.length})` : `Gallery (${gallery.length})`}
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('offers')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              sectionTab === 'offers'
                ? 'bg-rose-600 text-white keep-white'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
            }`}
          >
            {isBn ? `অফার ও কুপন (${beautyOffers.length + beautyCoupons.length})` : `Offers & Coupons (${beautyOffers.length + beautyCoupons.length})`}
          </button>
        </div>
      </div>

      {sectionTab === 'gallery' ? (
        <div className="space-y-4">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(['All', ...GALLERY_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    catFilter === cat
                      ? 'bg-rose-600 text-white keep-white border-rose-600'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
                <input
                  type="text"
                  value={gallerySearch}
                  onChange={(e) => setGallerySearch(e.target.value)}
                  placeholder={isBn ? 'গ্যালারি খুঁজুন...' : 'Search gallery...'}
                  className="pl-9 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
                />
              </div>
              {canManageGallery && (
                <button
                  type="button"
                  onClick={openNewGalleryItem}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white keep-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isBn ? 'নতুন ছবি যোগ করুন' : 'Add Gallery Item'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {sortedGallery.map((item) => (
              <div
                key={item.id}
                className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="relative h-48 bg-[var(--admin-surface-alt)]">
                  {item.category === 'Before & After' && item.beforeImage && item.afterImage ? (
                    <div className="grid grid-cols-2 h-full gap-0.5">
                      <div className="relative h-full">
                        <img src={item.beforeImage} alt="Before" className="w-full h-full object-cover" />
                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 text-white keep-white text-[10px] font-bold">
                          Before
                        </span>
                      </div>
                      <div className="relative h-full">
                        <img src={item.afterImage} alt="After" className="w-full h-full object-cover" />
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-rose-600 text-white keep-white text-[10px] font-bold">
                          After
                        </span>
                      </div>
                    </div>
                  ) : (
                    <img src={item.image} alt={item.titleEn} className="w-full h-full object-cover" />
                  )}
                  <div className="absolute top-2 left-2 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-lg bg-black/70 text-white keep-white text-[10px] font-bold">
                      {item.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                        item.isActive ? 'bg-emerald-600 text-white keep-white' : 'bg-slate-600 text-white keep-white'
                      }`}
                    >
                      {item.isActive ? 'Published' : 'Hidden'}
                    </span>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[var(--admin-text)]">
                      {isBn ? item.titleBn || item.titleEn : item.titleEn}
                    </div>
                    <p className="text-xs text-[var(--admin-text-muted)] mt-1 line-clamp-2">
                      {isBn ? item.captionBn || item.captionEn : item.captionEn}
                    </p>
                  </div>

                  {canManageGallery && (
                    <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveGalleryOrder(item.id, -1)}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveGalleryOrder(item.id, 1)}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleGalleryActive(item.id)}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                          title={item.isActive ? 'Hide' : 'Publish'}
                        >
                          {item.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingGallery(item)}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteGalleryTarget(item)}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-rose-500/30 text-rose-600 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Beauty Offers Toolbar */}
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Active', 'Upcoming', 'Expired'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOfferStatusTab(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    offerStatusTab === st
                      ? 'bg-rose-600 text-white keep-white border-rose-600'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {canManageOffers && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={openNewOffer}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white keep-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isBn ? 'নতুন অফার ক্যাম্পেইন' : 'New Parlour Offer'}</span>
                </button>
                <button
                  type="button"
                  onClick={openNewCoupon}
                  className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Tag className="w-3.5 h-3.5 text-rose-600" />
                  <span>{isBn ? 'বিউটি কুপন তৈরি করুন' : 'New Beauty Coupon'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Campaigns List */}
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-[var(--admin-text)] flex items-center gap-2">
              <Percent className="w-4 h-4 text-rose-600" />
              <span>{isBn ? 'পার্লার অফার ক্যাম্পেইন' : 'Parlour Offer Campaigns'}</span>
            </h3>
            {beautyOffers.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--admin-text-muted)]">
                {isBn ? 'কোনো বিউটি অফার ক্যাম্পেইন পাওয়া যায়নি।' : 'No beauty parlour offer campaigns yet. Click "New Parlour Offer" to add one.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {beautyOffers.map((off) => (
                  <div
                    key={off.id}
                    className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[var(--admin-text)]">{off.name}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-600">
                          {off.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--admin-text-muted)]">{off.description || off.type}</p>
                      <div className="text-[11px] font-semibold text-[var(--admin-text)]">
                        {off.discountType === 'percentage' ? `${off.discountAmount}% OFF` : `৳${off.discountAmount} OFF`}
                        {off.couponCode ? ` • Code: ${off.couponCode}` : ''}
                      </div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">
                        {off.startDate} → {off.endDate}
                      </div>
                    </div>
                    {canManageOffers && onSaveOfferCampaigns && (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingOffer(off)}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSaveOfferCampaigns(offerCampaigns.filter((c) => c.id !== off.id))}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-rose-500/30 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Beauty Promo Coupons */}
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-[var(--admin-text)] flex items-center gap-2">
              <Tag className="w-4 h-4 text-rose-600" />
              <span>{isBn ? 'পার্লার প্রোমো কুপন' : 'Beauty Parlour Promo Coupons'}</span>
            </h3>
            {beautyCoupons.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--admin-text-muted)]">
                {isBn ? 'কোনো বিউটি কুপন পাওয়া যায়নি।' : 'No Beauty Parlour coupons created yet.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                    <tr>
                      <th className="p-2.5">Code</th>
                      <th className="p-2.5">Discount</th>
                      <th className="p-2.5">Min Spend</th>
                      <th className="p-2.5">Usage</th>
                      <th className="p-2.5">Expiry</th>
                      <th className="p-2.5">Status</th>
                      {canManageOffers && <th className="p-2.5 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {beautyCoupons.map((cp) => (
                      <tr key={cp.id}>
                        <td className="p-2.5 font-mono font-bold text-rose-600">{cp.code}</td>
                        <td className="p-2.5 font-semibold text-[var(--admin-text)]">
                          {cp.discountType === 'percentage' ? `${cp.discountValue}%` : `৳${cp.discountValue}`}
                        </td>
                        <td className="p-2.5">৳{Number(cp.minOrderValue || 0).toLocaleString()}</td>
                        <td className="p-2.5 font-mono">
                          {cp.usedCount || 0} / {cp.maxUsageLimit || '∞'}
                        </td>
                        <td className="p-2.5">{cp.expiryDate}</td>
                        <td className="p-2.5">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 text-[10px] font-bold">
                            {cp.status}
                          </span>
                        </td>
                        {canManageOffers && (
                          <td className="p-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => setEditingCoupon(cp)}
                              className="px-2 py-1 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] font-bold cursor-pointer"
                            >
                              Edit
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Gallery Add/Edit Modal */}
      {editingGallery && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setEditingGallery(null)}
        >
          <div
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[var(--admin-text)]">
                {isBn ? 'গ্যালারি আইটেম' : 'Gallery Item'}
              </h3>
              <button type="button" onClick={() => setEditingGallery(null)} className="p-1 text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Title (EN) *</label>
                <input
                  type="text"
                  value={editingGallery.titleEn}
                  onChange={(e) => setEditingGallery({ ...editingGallery, titleEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Title (BN)</label>
                <input
                  type="text"
                  value={editingGallery.titleBn}
                  onChange={(e) => setEditingGallery({ ...editingGallery, titleBn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Category</label>
                <select
                  value={editingGallery.category}
                  onChange={(e) => setEditingGallery({ ...editingGallery, category: e.target.value as BeautyGalleryCategory })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {GALLERY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Linked Service</label>
                <select
                  value={editingGallery.serviceId || ''}
                  onChange={(e) => setEditingGallery({ ...editingGallery, serviceId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="">None</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>{s.nameEn}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <GalleryImageField
                  label={lang === 'bn' ? 'মূল ছবি *' : 'Main Image *'}
                  value={editingGallery.image}
                  onChange={(url) => setEditingGallery({ ...editingGallery, image: url })}
                  folder="Banners"
                  previewShape="landscape"
                  lang={lang}
                />
              </div>
              {editingGallery.category === 'Before & After' && (
                <>
                  <div>
                    <GalleryImageField
                      label={lang === 'bn' ? 'আগের ছবি (Before)' : 'Before Image'}
                      value={editingGallery.beforeImage || ''}
                      onChange={(url) => setEditingGallery({ ...editingGallery, beforeImage: url })}
                      folder="Banners"
                      previewShape="square"
                      lang={lang}
                    />
                  </div>
                  <div>
                    <GalleryImageField
                      label={lang === 'bn' ? 'পরের ছবি (After)' : 'After Image'}
                      value={editingGallery.afterImage || ''}
                      onChange={(url) => setEditingGallery({ ...editingGallery, afterImage: url })}
                      folder="Banners"
                      previewShape="square"
                      lang={lang}
                    />
                  </div>
                </>
              )}
              <div className="sm:col-span-2">
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Caption (EN)</label>
                <input
                  type="text"
                  value={editingGallery.captionEn}
                  onChange={(e) => setEditingGallery({ ...editingGallery, captionEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <label className="flex items-center gap-2 font-bold text-[var(--admin-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingGallery.isActive}
                  onChange={(e) => setEditingGallery({ ...editingGallery, isActive: e.target.checked })}
                />
                <span>Published on Beauty Parlour Website</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingGallery(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveGalleryItem}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white keep-white text-xs font-bold cursor-pointer"
              >
                Save Gallery Item
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Gallery Confirm Modal */}
      {deleteGalleryTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setDeleteGalleryTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-extrabold text-[var(--admin-text)]">Delete Gallery Photo</h3>
            <p className="text-xs text-[var(--admin-text-muted)]">
              Remove "{deleteGalleryTarget.titleEn}" from Beauty Parlour Gallery?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteGalleryTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteGallery}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white keep-white text-xs font-bold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Offer Campaign Modal */}
      {editingOffer && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setEditingOffer(null)}
        >
          <div
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-extrabold text-[var(--admin-text)]">Beauty Parlour Offer Campaign</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Offer Name *</label>
                <input
                  type="text"
                  value={editingOffer.name}
                  onChange={(e) => setEditingOffer({ ...editingOffer, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Discount Type</label>
                <select
                  value={editingOffer.discountType}
                  onChange={(e) => setEditingOffer({ ...editingOffer, discountType: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (৳)</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Discount Value</label>
                <input
                  type="number"
                  value={editingOffer.discountAmount}
                  onChange={(e) => setEditingOffer({ ...editingOffer, discountAmount: Number(e.target.value || 0) })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Start Date</label>
                <input
                  type="date"
                  value={editingOffer.startDate}
                  onChange={(e) => setEditingOffer({ ...editingOffer, startDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">End Date</label>
                <input
                  type="date"
                  value={editingOffer.endDate}
                  onChange={(e) => setEditingOffer({ ...editingOffer, endDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Coupon Code (Optional)</label>
                <input
                  type="text"
                  value={editingOffer.couponCode || ''}
                  onChange={(e) => setEditingOffer({ ...editingOffer, couponCode: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Status</label>
                <select
                  value={editingOffer.status}
                  onChange={(e) => setEditingOffer({ ...editingOffer, status: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="Active">Active</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <GalleryImageField
                  label={lang === 'bn' ? 'অফার ব্যানার ছবি' : 'Offer Banner Image'}
                  value={editingOffer.bannerImage || ''}
                  onChange={(url) => setEditingOffer({ ...editingOffer, bannerImage: url })}
                  folder="Banners"
                  previewShape="landscape"
                  lang={lang}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingOffer.description}
                  onChange={(e) => setEditingOffer({ ...editingOffer, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingOffer(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveOffer}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white keep-white text-xs font-bold cursor-pointer"
              >
                Save Offer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Beauty Coupon Modal */}
      {editingCoupon && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setEditingCoupon(null)}
        >
          <div
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-extrabold text-[var(--admin-text)]">Beauty Parlour Promo Coupon</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Coupon Code *</label>
                <input
                  type="text"
                  value={editingCoupon.code}
                  onChange={(e) => setEditingCoupon({ ...editingCoupon, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Type</label>
                <select
                  value={editingCoupon.discountType}
                  onChange={(e) => setEditingCoupon({ ...editingCoupon, discountType: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed (৳)</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Value</label>
                <input
                  type="number"
                  value={editingCoupon.discountValue}
                  onChange={(e) => setEditingCoupon({ ...editingCoupon, discountValue: Number(e.target.value || 0) })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Min Spend (৳)</label>
                <input
                  type="number"
                  value={editingCoupon.minOrderValue}
                  onChange={(e) => setEditingCoupon({ ...editingCoupon, minOrderValue: Number(e.target.value || 0) })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={editingCoupon.expiryDate}
                  onChange={(e) => setEditingCoupon({ ...editingCoupon, expiryDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCoupon(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveBeautyCoupon}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white keep-white text-xs font-bold cursor-pointer"
              >
                Save Coupon
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
