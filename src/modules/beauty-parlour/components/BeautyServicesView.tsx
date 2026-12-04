import React, { useMemo, useState } from 'react';
import {
  BeautyBranch,
  BeautyPriceTier,
  BeautyPricingMode,
  BeautyService,
  BeautyServiceAddon,
  BeautyServiceCategory,
  BeautySpecialist,
} from '../../../types';
import { slugifyBeauty } from '../utils/beautyMetrics';
import { permissionService } from '../../../services/permissions/permissionsService';
import { GalleryImageField } from '../../../components/media/GalleryImageField';
import {
  Copy,
  Edit3,
  Eye,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

interface BeautyServicesViewProps {
  services: BeautyService[];
  categories: BeautyServiceCategory[];
  addons: BeautyServiceAddon[];
  branches: BeautyBranch[];
  specialists: BeautySpecialist[];
  initialTab?: string;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onSaveServices: (next: BeautyService[]) => void;
  onSaveAddons: (next: BeautyServiceAddon[]) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

type ServiceTab = 'All' | 'Active' | 'Draft' | 'Disabled' | 'Featured' | 'Popular';

export const BeautyServicesView: React.FC<BeautyServicesViewProps> = ({
  services,
  categories,
  addons,
  branches,
  specialists,
  initialTab,
  userRole,
  staffGrantedPermissions,
  lang,
  onSaveServices,
  onSaveAddons,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const canCreate = permissionService.hasPermission(userRole, 'beauty.services.create', staffGrantedPermissions);
  const canEdit = permissionService.hasPermission(userRole, 'beauty.services.edit', staffGrantedPermissions);
  const canDelete = permissionService.hasPermission(userRole, 'beauty.services.delete', staffGrantedPermissions);

  const [tab, setTab] = useState<ServiceTab>(() =>
    (['All', 'Active', 'Draft', 'Disabled', 'Featured', 'Popular'].includes(initialTab || '')
      ? initialTab
      : 'All') as ServiceTab
  );
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  const [filterBranch, setFilterBranch] = useState('all');
  const [filterPricing, setFilterPricing] = useState('all');

  const [editingService, setEditingService] = useState<BeautyService | null>(null);
  const [previewService, setPreviewService] = useState<BeautyService | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BeautyService | null>(null);
  const [showAddonsModal, setShowAddonsModal] = useState(false);

  // Add-on draft fields
  const [newAddonNameEn, setNewAddonNameEn] = useState('');
  const [newAddonNameBn, setNewAddonNameBn] = useState('');
  const [newAddonPrice, setNewAddonPrice] = useState(350);
  const [newAddonDuration, setNewAddonDuration] = useState(15);

  const resolvedStatus = (s: BeautyService): 'Active' | 'Draft' | 'Disabled' => {
    if (s.status) return s.status;
    return s.isActive ? 'Active' : 'Disabled';
  };

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...services]
      .sort((a, b) => (a.sortOrder || 999) - (b.sortOrder || 999))
      .filter((s) => {
        const st = resolvedStatus(s);
        if (tab === 'Active' && st !== 'Active') return false;
        if (tab === 'Draft' && st !== 'Draft') return false;
        if (tab === 'Disabled' && st !== 'Disabled') return false;
        if (tab === 'Featured' && !s.isFeatured) return false;
        if (tab === 'Popular' && !s.isPopular) return false;
        if (filterCat !== 'all' && s.categoryId !== filterCat) return false;
        if (filterBranch !== 'all' && !(s.branchIds || []).includes(filterBranch)) return false;
        if (filterPricing !== 'all' && s.pricingMode !== filterPricing) return false;
        if (q) {
          return (
            s.nameEn.toLowerCase().includes(q) ||
            s.nameBn.toLowerCase().includes(q) ||
            s.slug.toLowerCase().includes(q) ||
            (s.subcategoryNameEn || '').toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [services, tab, filterCat, filterBranch, filterPricing, search]);

  const openNewService = () => {
    const firstCat = categories[0];
    const firstSub = firstCat?.subcategories?.[0];
    setEditingService({
      id: `srv-${Date.now()}`,
      slug: '',
      categoryId: firstCat?.id || 'cat-hair-services',
      categorySlug: firstCat?.slug || 'hair-services',
      subcategoryId: firstSub?.id || '',
      subcategoryNameEn: firstSub?.nameEn || '',
      subcategoryNameBn: firstSub?.nameBn || '',
      nameEn: '',
      nameBn: '',
      shortDescEn: '',
      shortDescBn: '',
      fullDescEn: '',
      fullDescBn: '',
      images: ['/src/assets/images/beauty_parlour_hero_1795786077164.jpg'],
      videoUrl: '',
      benefitsEn: [''],
      benefitsBn: [],
      procedureEn: [''],
      procedureBn: [],
      prepInstructionsEn: '',
      prepInstructionsBn: '',
      aftercareEn: '',
      aftercareBn: '',
      suitableForEn: '',
      suitableForBn: '',
      importantNotesEn: '',
      importantNotesBn: '',
      durationMinutes: 60,
      bufferMinutes: 15,
      pricingMode: 'fixed',
      price: 1500,
      originalPrice: undefined,
      priceTiers: [],
      addonIds: [],
      eligibleStaffIds: specialists.map((sp) => sp.id),
      branchIds: branches.map((b) => b.id),
      bookingMode: 'instant',
      advancePaymentRequired: false,
      advanceAmountType: 'fixed',
      advanceAmountValue: 0,
      isPopular: false,
      isFeatured: false,
      isNew: true,
      isOffer: false,
      offerBadgeEn: '',
      offerBadgeBn: '',
      isBridal: false,
      status: 'Active',
      sortOrder: services.length + 1,
      isActive: true,
      rating: 5.0,
      reviewCount: 0,
      bookingCount: 0,
      relatedServiceIds: [],
      seoTitle: '',
      seoDescription: '',
      seoImage: '',
      createdAt: new Date().toISOString(),
    });
  };

  const handleDuplicate = (srv: BeautyService) => {
    if (!canCreate) return;
    const copy: BeautyService = {
      ...JSON.parse(JSON.stringify(srv)),
      id: `srv-${Date.now()}`,
      nameEn: `${srv.nameEn} (Copy)`,
      slug: `${srv.slug}-copy-${Date.now().toString().slice(-4)}`,
      status: 'Draft',
      isActive: false,
      bookingCount: 0,
      createdAt: new Date().toISOString(),
    };
    onSaveServices([copy, ...services]);
    onNotify?.('success', isBn ? 'সার্ভিস ডুপ্লিকেট হয়েছে।' : 'Service duplicated as Draft.');
  };

  const handleToggleActive = (srv: BeautyService) => {
    if (!canEdit) return;
    const currentStatus = resolvedStatus(srv);
    const nextStatus: 'Active' | 'Disabled' = currentStatus === 'Active' ? 'Disabled' : 'Active';
    const next = services.map((s) =>
      s.id === srv.id ? { ...s, status: nextStatus, isActive: nextStatus === 'Active' } : s
    );
    onSaveServices(next);
    onNotify?.('success', `${srv.nameEn} -> ${nextStatus}`);
  };

  const persistEditingService = (targetStatus: 'Active' | 'Draft' | 'Disabled', closeModal: boolean) => {
    if (!editingService) return;
    if (!editingService.nameEn.trim()) {
      onNotify?.('error', isBn ? 'সার্ভিসের নাম লিখুন।' : 'Service Name (EN) is required.');
      return;
    }
    const cat = categories.find((c) => c.id === editingService.categoryId);
    const sub = cat?.subcategories?.find((sb) => sb.id === editingService.subcategoryId);

    const clean: BeautyService = {
      ...editingService,
      slug: editingService.slug.trim() || slugifyBeauty(editingService.nameEn),
      nameBn: editingService.nameBn.trim() || editingService.nameEn.trim(),
      categorySlug: cat?.slug || editingService.categorySlug,
      subcategoryNameEn: sub?.nameEn || editingService.subcategoryNameEn,
      subcategoryNameBn: sub?.nameBn || editingService.subcategoryNameBn,
      images: (editingService.images || []).filter((img) => img.trim().length > 0),
      benefitsEn: (editingService.benefitsEn || []).filter((b) => b.trim().length > 0),
      procedureEn: (editingService.procedureEn || []).filter((p) => p.trim().length > 0),
      status: targetStatus,
      isActive: targetStatus === 'Active',
    };

    const exists = services.some((s) => s.id === clean.id);
    const next = exists ? services.map((s) => (s.id === clean.id ? clean : s)) : [clean, ...services];
    onSaveServices(next);
    onNotify?.(
      'success',
      targetStatus === 'Draft'
        ? isBn
          ? 'ড্রাফট সংরক্ষিত হয়েছে।'
          : 'Service saved as Draft.'
        : isBn
        ? 'সার্ভিস প্রকাশিত/সংরক্ষিত হয়েছে।'
        : 'Service published and saved.'
    );
    if (closeModal) {
      setEditingService(null);
    } else {
      setEditingService(clean);
    }
  };

  const handleAddAddon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddonNameEn.trim()) return;
    const item: BeautyServiceAddon = {
      id: `addon-${Date.now()}`,
      nameEn: newAddonNameEn.trim(),
      nameBn: newAddonNameBn.trim() || newAddonNameEn.trim(),
      descriptionEn: '',
      descriptionBn: '',
      price: Number(newAddonPrice || 0),
      durationMinutes: Number(newAddonDuration || 15),
      compatibleCategoryIds: categories.map((c) => c.id),
      compatibleServiceIds: [],
      isActive: true,
    };
    onSaveAddons([item, ...addons]);
    setNewAddonNameEn('');
    setNewAddonNameBn('');
    onNotify?.('success', isBn ? 'অ্যাড-অন যোগ হয়েছে।' : 'Service add-on created.');
  };

  const selectedCatObj = categories.find((c) => c.id === editingService?.categoryId);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'বিউটি পার্লার সার্ভিস ক্যাটালগ' : 'Beauty Parlour Services'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'ইন-পার্লার সেবা, প্রাইসিং টিয়ার, সময়কাল, অ্যাড-অন, স্টাফ ও শাখা বরাদ্দ (ই-কমার্স পণ্য থেকে সম্পূর্ণ আলাদা)'
              : 'In-parlour salon services, variable pricing tiers, duration, add-ons, eligible staff & branch mapping'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={() => setShowAddonsModal(true)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] cursor-pointer"
            >
              {isBn ? `অ্যাড-অন (${addons.length})` : `Service Add-ons (${addons.length})`}
            </button>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={openNewService}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'নতুন সার্ভিস' : 'Add Service'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs + Filters */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Active', 'Draft', 'Disabled', 'Featured', 'Popular'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                tab === t
                  ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isBn ? 'নাম বা স্লাগ দিয়ে খুঁজুন...' : 'Search name, slug, subcategory...'}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            />
          </div>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="all">{isBn ? 'সব ক্যাটাগরি' : 'All Categories'}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameEn}
              </option>
            ))}
          </select>
          <select
            value={filterBranch}
            onChange={(e) => setFilterBranch(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="all">{isBn ? 'সব শাখা' : 'All Branches'}</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nameEn}
              </option>
            ))}
          </select>
          <select
            value={filterPricing}
            onChange={(e) => setFilterPricing(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="all">{isBn ? 'সব প্রাইসিং ধরন' : 'All Pricing Modes'}</option>
            <option value="fixed">Fixed Price</option>
            <option value="starting_from">Starting From</option>
            <option value="variable">Variable / Staff Tiers</option>
            <option value="consultation">Consultation</option>
          </select>
        </div>
      </div>

      {/* Services Table */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3">{isBn ? 'সার্ভিস' : 'Service'}</th>
                <th className="p-3">{isBn ? 'ক্যাটাগরি' : 'Category'}</th>
                <th className="p-3">{isBn ? 'সময়কাল' : 'Duration'}</th>
                <th className="p-3 text-right">{isBn ? 'মূল্য' : 'Pricing'}</th>
                <th className="p-3">{isBn ? 'বুকিং মোড' : 'Mode'}</th>
                <th className="p-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="p-3 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredServices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'কোনো সার্ভিস পাওয়া যায়নি' : 'No matching beauty services found'}
                  </td>
                </tr>
              ) : (
                filteredServices.map((srv) => {
                  const st = resolvedStatus(srv);
                  const catName = categories.find((c) => c.id === srv.categoryId)?.nameEn || srv.categorySlug;
                  return (
                    <tr key={srv.id} className="hover:bg-[var(--admin-surface-alt)]">
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={srv.images?.[0] || '/src/assets/images/beauty_parlour_hero_1795786077164.jpg'}
                            alt={srv.nameEn}
                            className="w-10 h-10 rounded-lg object-cover border border-[var(--admin-border)] shrink-0"
                          />
                          <div>
                            <div className="font-bold text-[var(--admin-text)] flex flex-wrap items-center gap-1.5">
                              <span>{srv.nameEn}</span>
                              {srv.isFeatured && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 text-[9px] font-bold">
                                  Featured
                                </span>
                              )}
                              {srv.isPopular && (
                                <span className="px-1.5 py-0.5 rounded bg-pink-500/15 text-pink-600 text-[9px] font-bold">
                                  Popular
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-[var(--admin-text-muted)]">
                              /{srv.slug} · {srv.branchIds.length} branches · {srv.eligibleStaffIds.length} staff
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="font-medium text-[var(--admin-text)]">{catName}</div>
                        <div className="text-[10px] text-[var(--admin-text-muted)]">{srv.subcategoryNameEn}</div>
                      </td>
                      <td className="p-3 font-mono">
                        {srv.durationMinutes}m{srv.bufferMinutes ? ` (+${srv.bufferMinutes}m)` : ''}
                      </td>
                      <td className="p-3 text-right font-mono">
                        <div className="font-bold text-[var(--admin-text)]">
                          {srv.pricingMode === 'starting_from' ? 'From ' : ''}৳{Number(srv.price || 0).toLocaleString()}
                        </div>
                        <div className="text-[10px] text-[var(--admin-text-muted)] capitalize">
                          {srv.pricingMode.replace('_', ' ')}
                        </div>
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-lg border border-[var(--admin-border)] text-[10px] font-semibold capitalize">
                          {srv.bookingMode}
                        </span>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${
                            st === 'Active'
                              ? 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30'
                              : st === 'Draft'
                              ? 'bg-amber-500/15 text-amber-600 border-amber-500/30'
                              : 'bg-slate-500/15 text-slate-500 border-slate-500/30'
                          }`}
                        >
                          {st}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewService(srv)}
                            title="View / Preview"
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text)] hover:border-[#F9A8D4] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => setEditingService(JSON.parse(JSON.stringify(srv)))}
                              title="Edit"
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text)] hover:border-[#F9A8D4] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canCreate && (
                            <button
                              type="button"
                              onClick={() => handleDuplicate(srv)}
                              title="Duplicate"
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => handleToggleActive(srv)}
                              className="px-2 py-1 rounded-lg border border-[var(--admin-border)] text-[10px] font-semibold cursor-pointer"
                            >
                              {st === 'Active' ? 'Disable' : 'Activate'}
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(srv)}
                              title="Delete"
                              className="p-1.5 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Service Complete Form Modal */}
      {editingService && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="w-full max-w-4xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h3 className="text-base font-bold text-[var(--admin-text)]">
                  {services.some((s) => s.id === editingService.id)
                    ? isBn
                      ? 'সার্ভিস সম্পাদনা'
                      : 'Edit Beauty Service'
                    : isBn
                    ? 'নতুন বিউটি সার্ভিস যোগ করুন'
                    : 'Add New Beauty Service'}
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  In-Parlour Service Specification · ID: {editingService.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingService(null)}
                className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Service Name (EN) *</label>
                <input
                  value={editingService.nameEn}
                  onChange={(e) =>
                    setEditingService({
                      ...editingService,
                      nameEn: e.target.value,
                      slug: editingService.slug || slugifyBeauty(e.target.value),
                    })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Service Name (BN)</label>
                <input
                  value={editingService.nameBn}
                  onChange={(e) => setEditingService({ ...editingService, nameBn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Slug</label>
                <input
                  value={editingService.slug}
                  onChange={(e) =>
                    setEditingService({ ...editingService, slug: slugifyBeauty(e.target.value) })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-[var(--admin-text)]">Category</label>
                  <select
                    value={editingService.categoryId}
                    onChange={(e) => {
                      const nextCat = categories.find((c) => c.id === e.target.value);
                      const firstSub = nextCat?.subcategories?.[0];
                      setEditingService({
                        ...editingService,
                        categoryId: e.target.value,
                        categorySlug: nextCat?.slug || '',
                        subcategoryId: firstSub?.id || '',
                        subcategoryNameEn: firstSub?.nameEn || '',
                        subcategoryNameBn: firstSub?.nameBn || '',
                      });
                    }}
                    className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-[var(--admin-text)]">Subcategory</label>
                  <select
                    value={editingService.subcategoryId}
                    onChange={(e) => {
                      const sub = selectedCatObj?.subcategories?.find((s) => s.id === e.target.value);
                      setEditingService({
                        ...editingService,
                        subcategoryId: e.target.value,
                        subcategoryNameEn: sub?.nameEn || '',
                        subcategoryNameBn: sub?.nameBn || '',
                      });
                    }}
                    className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  >
                    {(selectedCatObj?.subcategories || []).map((sb) => (
                      <option key={sb.id} value={sb.id}>
                        {sb.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-[var(--admin-text)]">Short Description (EN)</label>
                <input
                  value={editingService.shortDescEn}
                  onChange={(e) => setEditingService({ ...editingService, shortDescEn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Short Description (BN)</label>
                <input
                  value={editingService.shortDescBn}
                  onChange={(e) => setEditingService({ ...editingService, shortDescBn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="font-semibold text-[var(--admin-text)]">Full Description (EN)</label>
                <textarea
                  rows={2}
                  value={editingService.fullDescEn}
                  onChange={(e) => setEditingService({ ...editingService, fullDescEn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>

              {/* Media */}
              <div className="md:col-span-2 space-y-2">
                <GalleryImageField
                  label={isBn ? 'সার্ভিসের প্রধান ছবি' : 'Primary Service Image'}
                  value={editingService.images?.[0] || ''}
                  onChange={(url) => {
                    const rest = (editingService.images || []).slice(1).filter((u) => u && u !== url);
                    setEditingService({
                      ...editingService,
                      images: url ? [url, ...rest] : rest,
                    });
                  }}
                  folder="Pages"
                  previewShape="landscape"
                  lang={lang}
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Video URL (Optional)</label>
                <input
                  value={editingService.videoUrl || ''}
                  onChange={(e) => setEditingService({ ...editingService, videoUrl: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>

              {/* Duration & Pricing */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold text-[var(--admin-text)]">Duration (min)</label>
                  <input
                    type="number"
                    min={15}
                    step={15}
                    value={editingService.durationMinutes}
                    onChange={(e) =>
                      setEditingService({ ...editingService, durationMinutes: Number(e.target.value || 30) })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--admin-text)]">Buffer (min)</label>
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={editingService.bufferMinutes}
                    onChange={(e) =>
                      setEditingService({ ...editingService, bufferMinutes: Number(e.target.value || 0) })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--admin-text)]">Sort Order</label>
                  <input
                    type="number"
                    value={editingService.sortOrder || 1}
                    onChange={(e) =>
                      setEditingService({ ...editingService, sortOrder: Number(e.target.value || 1) })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold text-[var(--admin-text)]">Pricing Mode</label>
                  <select
                    value={editingService.pricingMode}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        pricingMode: e.target.value as BeautyPricingMode,
                      })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  >
                    <option value="fixed">Fixed Price</option>
                    <option value="starting_from">Starting From</option>
                    <option value="variable">Variable Tiers</option>
                    <option value="consultation">Consultation</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-[var(--admin-text)]">Base Price (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingService.price}
                    onChange={(e) =>
                      setEditingService({ ...editingService, price: Number(e.target.value || 0) })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[var(--admin-text)]">Compare Price (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingService.originalPrice || ''}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        originalPrice: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  />
                </div>
              </div>

              {/* Variable Price Tiers */}
              <div className="md:col-span-2 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--admin-text)]">
                    Variable Pricing Tiers (e.g. Hair Length / Staff Level)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const tier: BeautyPriceTier = {
                        id: `tier-${Date.now()}`,
                        labelEn: 'New Tier',
                        labelBn: 'নতুন টিয়ার',
                        price: editingService.price,
                        durationMinutes: editingService.durationMinutes,
                      };
                      setEditingService({
                        ...editingService,
                        priceTiers: [...(editingService.priceTiers || []), tier],
                      });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[11px] font-bold cursor-pointer"
                  >
                    + Add Tier
                  </button>
                </div>
                {(editingService.priceTiers || []).map((t, idx) => (
                  <div key={t.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      value={t.labelEn}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          priceTiers: (editingService.priceTiers || []).map((x, i) =>
                            i === idx ? { ...x, labelEn: e.target.value } : x
                          ),
                        })
                      }
                      placeholder="Tier Label"
                      className="col-span-5 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                    />
                    <input
                      type="number"
                      value={t.price}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          priceTiers: (editingService.priceTiers || []).map((x, i) =>
                            i === idx ? { ...x, price: Number(e.target.value || 0) } : x
                          ),
                        })
                      }
                      placeholder="Price"
                      className="col-span-3 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                    />
                    <input
                      type="number"
                      value={t.durationMinutes}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          priceTiers: (editingService.priceTiers || []).map((x, i) =>
                            i === idx ? { ...x, durationMinutes: Number(e.target.value || 30) } : x
                          ),
                        })
                      }
                      placeholder="Min"
                      className="col-span-3 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditingService({
                          ...editingService,
                          priceTiers: (editingService.priceTiers || []).filter((_, i) => i !== idx),
                        })
                      }
                      className="col-span-1 text-rose-500 flex justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Benefits, Procedure, Prep, Aftercare, Suitable For, Notes */}
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Benefits (one per line)</label>
                <textarea
                  rows={3}
                  value={(editingService.benefitsEn || []).join('\n')}
                  onChange={(e) =>
                    setEditingService({ ...editingService, benefitsEn: e.target.value.split('\n') })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Procedure Steps (one per line)</label>
                <textarea
                  rows={3}
                  value={(editingService.procedureEn || []).join('\n')}
                  onChange={(e) =>
                    setEditingService({ ...editingService, procedureEn: e.target.value.split('\n') })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Preparation Instructions</label>
                <input
                  value={editingService.prepInstructionsEn}
                  onChange={(e) =>
                    setEditingService({ ...editingService, prepInstructionsEn: e.target.value })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Aftercare Instructions</label>
                <input
                  value={editingService.aftercareEn}
                  onChange={(e) => setEditingService({ ...editingService, aftercareEn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Suitable For</label>
                <input
                  value={editingService.suitableForEn}
                  onChange={(e) => setEditingService({ ...editingService, suitableForEn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Important Notes</label>
                <input
                  value={editingService.importantNotesEn || ''}
                  onChange={(e) =>
                    setEditingService({ ...editingService, importantNotesEn: e.target.value })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>

              {/* Booking Mode & Advance Deposit */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-[var(--admin-text)]">Booking Mode</label>
                  <select
                    value={editingService.bookingMode}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        bookingMode: e.target.value as 'instant' | 'request',
                      })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  >
                    <option value="instant">Instant Booking</option>
                    <option value="request">Request Approval</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-[var(--admin-text)]">Advance Deposit (৳ or %)</label>
                  <div className="mt-1 flex gap-1.5">
                    <select
                      value={editingService.advanceAmountType}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          advanceAmountType: e.target.value as 'fixed' | 'percent',
                        })
                      }
                      className="px-2 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                    >
                      <option value="fixed">৳ Fixed</option>
                      <option value="percent">% Pct</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={editingService.advanceAmountValue}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          advancePaymentRequired: Number(e.target.value || 0) > 0,
                          advanceAmountValue: Number(e.target.value || 0),
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                    />
                  </div>
                </div>
              </div>

              {/* Flags */}
              <div className="flex flex-wrap items-center gap-3 pt-4">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingService.isFeatured)}
                    onChange={(e) => setEditingService({ ...editingService, isFeatured: e.target.checked })}
                  />
                  <span>Featured</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingService.isPopular)}
                    onChange={(e) => setEditingService({ ...editingService, isPopular: e.target.checked })}
                  />
                  <span>Popular</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingService.isOffer)}
                    onChange={(e) => setEditingService({ ...editingService, isOffer: e.target.checked })}
                  />
                  <span>Offer</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingService.isBridal)}
                    onChange={(e) => setEditingService({ ...editingService, isBridal: e.target.checked })}
                  />
                  <span>Bridal</span>
                </label>
              </div>

              {/* Branches, Staff & Add-ons multi-select */}
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                <div className="font-bold text-[var(--admin-text)]">Available Branches</div>
                <div className="flex flex-wrap gap-2">
                  {branches.map((br) => {
                    const checked = (editingService.branchIds || []).includes(br.id);
                    return (
                      <label key={br.id} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditingService({
                              ...editingService,
                              branchIds: checked
                                ? editingService.branchIds.filter((id) => id !== br.id)
                                : [...editingService.branchIds, br.id],
                            })
                          }
                        />
                        <span>{br.nameEn}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                <div className="font-bold text-[var(--admin-text)]">Eligible Staff</div>
                <div className="flex flex-wrap gap-2">
                  {specialists.map((sp) => {
                    const checked = (editingService.eligibleStaffIds || []).includes(sp.id);
                    return (
                      <label key={sp.id} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditingService({
                              ...editingService,
                              eligibleStaffIds: checked
                                ? editingService.eligibleStaffIds.filter((id) => id !== sp.id)
                                : [...editingService.eligibleStaffIds, sp.id],
                            })
                          }
                        />
                        <span>{sp.nameEn}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                <div className="font-bold text-[var(--admin-text)]">Optional Add-ons</div>
                <div className="flex flex-wrap gap-2">
                  {addons.map((ad) => {
                    const checked = (editingService.addonIds || []).includes(ad.id);
                    return (
                      <label key={ad.id} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditingService({
                              ...editingService,
                              addonIds: checked
                                ? editingService.addonIds.filter((id) => id !== ad.id)
                                : [...editingService.addonIds, ad.id],
                            })
                          }
                        />
                        <span>
                          {ad.nameEn} (+৳{ad.price})
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                <div className="font-bold text-[var(--admin-text)]">Related Services</div>
                <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
                  {services
                    .filter((s) => s.id !== editingService.id)
                    .map((other) => {
                      const checked = (editingService.relatedServiceIds || []).includes(other.id);
                      return (
                        <label key={other.id} className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setEditingService({
                                ...editingService,
                                relatedServiceIds: checked
                                  ? editingService.relatedServiceIds.filter((id) => id !== other.id)
                                  : [...editingService.relatedServiceIds, other.id],
                              })
                            }
                          />
                          <span>{other.nameEn}</span>
                        </label>
                      );
                    })}
                </div>
              </div>

              {/* SEO */}
              <div>
                <label className="font-semibold text-[var(--admin-text)]">SEO Title</label>
                <input
                  value={editingService.seoTitle || ''}
                  onChange={(e) => setEditingService({ ...editingService, seoTitle: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">SEO Description</label>
                <input
                  value={editingService.seoDescription || ''}
                  onChange={(e) => setEditingService({ ...editingService, seoDescription: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
            </div>

            {/* Footer Action Buttons: Save / Save & Continue / Save Draft / Preview / Publish / Cancel */}
            <div className="pt-3 border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => setPreviewService(editingService)}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] font-semibold text-[var(--admin-text)] cursor-pointer flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{isBn ? 'প্রিভিউ' : 'Preview'}</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] font-semibold text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => persistEditingService('Draft', true)}
                  className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 font-bold cursor-pointer"
                >
                  {isBn ? 'ড্রাফট সংরক্ষণ' : 'Save Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => persistEditingService(resolvedStatus(editingService), false)}
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold cursor-pointer"
                >
                  {isBn ? 'সংরক্ষণ ও চালু রাখুন' : 'Save & Continue'}
                </button>
                <button
                  type="button"
                  onClick={() => persistEditingService('Active', true)}
                  className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white font-bold cursor-pointer"
                >
                  {isBn ? 'প্রকাশ করুন' : 'Publish'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preview Service Modal */}
      {previewService && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setPreviewService(null)}
        >
          <div
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewService.images?.[0] || '/src/assets/images/beauty_parlour_hero_1795786077164.jpg'}
              alt={previewService.nameEn}
              className="w-full h-48 object-cover"
            />
            <div className="p-5 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#EC4899]">
                    {previewService.subcategoryNameEn} · In-Parlour Service
                  </span>
                  <h4 className="text-base font-bold text-[var(--admin-text)] mt-0.5">
                    {previewService.nameEn}
                  </h4>
                </div>
                <div className="text-right font-mono">
                  <div className="text-base font-black text-[#831843]">
                    ৳{Number(previewService.price || 0).toLocaleString()}
                  </div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">
                    {previewService.durationMinutes} min
                  </div>
                </div>
              </div>
              <p className="text-[var(--admin-soft-text)] leading-relaxed">{previewService.fullDescEn}</p>
              {previewService.benefitsEn.length > 0 && (
                <div>
                  <div className="font-bold text-[var(--admin-text)] mb-1">Key Benefits</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[var(--admin-text-muted)]">
                    {previewService.benefitsEn.filter(Boolean).map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setPreviewService(null)}
                  className="px-4 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add-ons Manager Modal */}
      {showAddonsModal && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'সার্ভিস অ্যাড-অন সমূহ' : 'Beauty Service Add-ons'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddonsModal(false)}
                className="p-1 text-[var(--admin-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddAddon} className="grid grid-cols-12 gap-2 text-xs">
              <input
                required
                value={newAddonNameEn}
                onChange={(e) => setNewAddonNameEn(e.target.value)}
                placeholder="Add-on Name (EN)"
                className="col-span-5 px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
              <input
                type="number"
                value={newAddonPrice}
                onChange={(e) => setNewAddonPrice(Number(e.target.value || 0))}
                placeholder="Price ৳"
                className="col-span-2 px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
              <input
                type="number"
                value={newAddonDuration}
                onChange={(e) => setNewAddonDuration(Number(e.target.value || 15))}
                placeholder="Min"
                className="col-span-2 px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
              <button
                type="submit"
                className="col-span-3 px-3 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
              >
                + Add
              </button>
            </form>

            <div className="space-y-2">
              {addons.map((ad) => (
                <div
                  key={ad.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs"
                >
                  <div>
                    <div className="font-bold text-[var(--admin-text)]">{ad.nameEn}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)] font-mono">
                      +৳{ad.price} · +{ad.durationMinutes} min
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveAddons(
                          addons.map((x) => (x.id === ad.id ? { ...x, isActive: !x.isActive } : x))
                        )
                      }
                      className="px-2 py-1 rounded-lg border border-[var(--admin-border)] text-[10px] font-semibold cursor-pointer"
                    >
                      {ad.isActive ? 'Active' : 'Disabled'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveAddons(addons.filter((x) => x.id !== ad.id))}
                      className="p-1 text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">Delete Service?</h4>
            <p className="text-xs text-[var(--admin-text-muted)]">
              Remove <strong>{deleteTarget.nameEn}</strong> from the Beauty Parlour catalog?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-1.5 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveServices(services.filter((s) => s.id !== deleteTarget.id));
                  setDeleteTarget(null);
                  onNotify?.('info', 'Service deleted.');
                }}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white keep-white text-xs font-bold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
