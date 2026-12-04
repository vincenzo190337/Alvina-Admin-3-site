import React, { useMemo, useState } from 'react';
import {
  BeautyBranch,
  BeautyPackage,
  BeautyService,
  BeautyServiceAddon,
} from '../../../types';
import { slugifyBeauty } from '../utils/beautyMetrics';
import { permissionService } from '../../../services/permissions/permissionsService';
import { GalleryImageField } from '../../../components/media/GalleryImageField';
import {
  Boxes,
  Copy,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';

interface BeautyPackagesViewProps {
  packages: BeautyPackage[];
  services: BeautyService[];
  addons: BeautyServiceAddon[];
  branches: BeautyBranch[];
  initialTab?: string;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onSavePackages: (next: BeautyPackage[]) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

type PackageTab = 'All' | 'Active' | 'Draft' | 'Expired' | 'Featured';

export const BeautyPackagesView: React.FC<BeautyPackagesViewProps> = ({
  packages,
  services,
  addons,
  branches,
  initialTab,
  userRole,
  staffGrantedPermissions,
  lang,
  onSavePackages,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const canManage = permissionService.hasPermission(userRole, 'beauty.packages.manage', staffGrantedPermissions);

  const [tab, setTab] = useState<PackageTab>(() =>
    (['All', 'Active', 'Draft', 'Expired', 'Featured'].includes(initialTab || '')
      ? initialTab
      : 'All') as PackageTab
  );
  const [search, setSearch] = useState('');
  const [editingPkg, setEditingPkg] = useState<BeautyPackage | null>(null);
  const [previewPkg, setPreviewPkg] = useState<BeautyPackage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BeautyPackage | null>(null);

  const resolvedStatus = (p: BeautyPackage): 'Active' | 'Draft' | 'Expired' => {
    const today = new Date().toISOString().slice(0, 10);
    if (p.status === 'Expired' || (p.endDate && p.endDate < today)) return 'Expired';
    if (p.status) return p.status;
    return p.isActive ? 'Active' : 'Draft';
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter((p) => {
      const st = resolvedStatus(p);
      if (tab === 'Active' && st !== 'Active') return false;
      if (tab === 'Draft' && st !== 'Draft') return false;
      if (tab === 'Expired' && st !== 'Expired') return false;
      if (tab === 'Featured' && !p.isFeatured) return false;
      if (q) {
        return (
          p.nameEn.toLowerCase().includes(q) ||
          p.nameBn.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [packages, tab, search]);

  const recalcPackageTotals = (pkg: BeautyPackage, nextServiceIds: string[]): BeautyPackage => {
    const matched = services.filter((s) => nextServiceIds.includes(s.id));
    const regularPrice = matched.reduce((sum, s) => sum + Number(s.price || 0), 0);
    const totalDurationMinutes = matched.reduce((sum, s) => sum + Number(s.durationMinutes || 0), 0);
    return {
      ...pkg,
      includedServiceIds: nextServiceIds,
      regularPrice,
      totalDurationMinutes: Math.max(30, totalDurationMinutes),
    };
  };

  const openNewPackage = () => {
    setEditingPkg({
      id: `pkg-${Date.now()}`,
      slug: '',
      nameEn: '',
      nameBn: '',
      taglineEn: '',
      taglineBn: '',
      descriptionEn: '',
      descriptionBn: '',
      image: '/src/assets/images/beauty_bridal_makeup_1795786077063.jpg',
      includedServiceIds: [],
      compatibleAddonIds: [],
      regularPrice: 0,
      packagePrice: 0,
      totalDurationMinutes: 90,
      bufferMinutes: 15,
      branchIds: branches.map((b) => b.id),
      bookingMode: 'instant',
      advancePaymentRequired: true,
      advanceAmountValue: 1500,
      status: 'Active',
      isFeatured: false,
      isBridal: false,
      isActive: true,
    });
  };

  const handleSave = (targetStatus: 'Active' | 'Draft') => {
    if (!editingPkg) return;
    if (!editingPkg.nameEn.trim() || editingPkg.includedServiceIds.length === 0) {
      onNotify?.(
        'error',
        isBn
          ? 'প্যাকেজের নাম এবং কমপক্ষে ১টি সার্ভিস নির্বাচন করুন।'
          : 'Package name and at least 1 included service are required.'
      );
      return;
    }
    const clean: BeautyPackage = {
      ...editingPkg,
      slug: editingPkg.slug.trim() || slugifyBeauty(editingPkg.nameEn),
      nameBn: editingPkg.nameBn.trim() || editingPkg.nameEn.trim(),
      status: targetStatus,
      isActive: targetStatus === 'Active',
    };
    const exists = packages.some((p) => p.id === clean.id);
    const next = exists ? packages.map((p) => (p.id === clean.id ? clean : p)) : [clean, ...packages];
    onSavePackages(next);
    setEditingPkg(null);
    onNotify?.('success', isBn ? 'প্যাকেজ সংরক্ষিত হয়েছে।' : 'Beauty package saved.');
  };

  const handleDuplicate = (pkg: BeautyPackage) => {
    if (!canManage) return;
    const copy: BeautyPackage = {
      ...JSON.parse(JSON.stringify(pkg)),
      id: `pkg-${Date.now()}`,
      nameEn: `${pkg.nameEn} (Copy)`,
      slug: `${pkg.slug}-copy-${Date.now().toString().slice(-4)}`,
      status: 'Draft',
      isActive: false,
    };
    onSavePackages([copy, ...packages]);
    onNotify?.('success', 'Package duplicated as Draft.');
  };

  const handleToggleActive = (pkg: BeautyPackage) => {
    if (!canManage) return;
    const st = resolvedStatus(pkg);
    const nextStatus = st === 'Active' ? 'Draft' : 'Active';
    onSavePackages(
      packages.map((p) =>
        p.id === pkg.id ? { ...p, status: nextStatus, isActive: nextStatus === 'Active' } : p
      )
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Boxes className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'বিউটি ও ব্রাইডাল প্যাকেজসমূহ' : 'Beauty & Bridal Packages'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'কম্বো সার্ভিস, স্বয়ংক্রিয় ডিসকাউন্ট, মোট সময়কাল ও শাখা ভিত্তিক প্যাকেজ কনফিগারেশন'
              : 'Build combo & bridal packages with auto-calculated regular value, discount %, and combined duration'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isBn ? 'প্যাকেজ খুঁজুন...' : 'Search packages...'}
              className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
            />
          </div>
          {canManage && (
            <button
              type="button"
              onClick={openNewPackage}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'নতুন প্যাকেজ' : 'Create Package'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(['All', 'Active', 'Draft', 'Expired', 'Featured'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
              tab === t
                ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Packages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((pkg) => {
          const st = resolvedStatus(pkg);
          const discountAmt = Math.max(0, Number(pkg.regularPrice || 0) - Number(pkg.packagePrice || 0));
          const discountPct =
            pkg.regularPrice > 0 ? Math.round((discountAmt / pkg.regularPrice) * 100) : 0;
          const includedNames = (pkg.includedServiceIds || [])
            .map((id) => services.find((s) => s.id === id)?.nameEn || id)
            .filter(Boolean);

          return (
            <div
              key={pkg.id}
              className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative h-36 bg-[var(--admin-surface-alt)]">
                  <img src={pkg.image} alt={pkg.nameEn} className="w-full h-full object-cover" />
                  <span
                    className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg text-[10px] font-bold border backdrop-blur ${
                      st === 'Active'
                        ? 'bg-emerald-600/90 text-white border-emerald-400'
                        : st === 'Draft'
                        ? 'bg-amber-600/90 text-white border-amber-400'
                        : 'bg-rose-600/90 text-white border-rose-400'
                    }`}
                  >
                    {st}
                  </span>
                  {discountPct > 0 && (
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg text-[10px] font-black bg-[#831843] text-white">
                      Save {discountPct}%
                    </span>
                  )}
                </div>

                <div className="p-4 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--admin-text)]">{pkg.nameEn}</h3>
                    <div className="text-right font-mono shrink-0">
                      <div className="text-sm font-black text-[#831843]">
                        ৳{Number(pkg.packagePrice || 0).toLocaleString()}
                      </div>
                      {pkg.regularPrice > pkg.packagePrice && (
                        <div className="text-[10px] line-through text-[var(--admin-text-muted)]">
                          ৳{Number(pkg.regularPrice || 0).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">{pkg.taglineEn}</p>
                  <div className="text-[11px] text-[var(--admin-soft-text)]">
                    <strong>{includedNames.length} services:</strong> {includedNames.join(' · ')}
                  </div>
                  <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                    Duration: {pkg.totalDurationMinutes} min · Mode: {pkg.bookingMode}
                    {pkg.advancePaymentRequired ? ` · Deposit ৳${pkg.advanceAmountValue}` : ''}
                  </div>
                </div>
              </div>

              <div className="px-4 py-2.5 border-t border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center justify-between gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewPkg(pkg)}
                  className="px-2 py-1 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text)] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3 h-3" />
                  <span>Preview</span>
                </button>
                {canManage && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingPkg(JSON.parse(JSON.stringify(pkg)))}
                      className="p-1.5 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(pkg)}
                      className="p-1.5 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(pkg)}
                      className="px-2 py-1 rounded-lg border border-[var(--admin-border)] text-[10px] font-semibold cursor-pointer"
                    >
                      {st === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(pkg)}
                      className="p-1.5 rounded-lg border border-rose-500/30 text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Package Builder Modal */}
      {editingPkg && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 my-auto max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-base font-bold text-[var(--admin-text)]">
                {packages.some((p) => p.id === editingPkg.id) ? 'Edit Beauty Package' : 'Build Beauty Package'}
              </h3>
              <button type="button" onClick={() => setEditingPkg(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold">Package Name (EN) *</label>
                <input
                  value={editingPkg.nameEn}
                  onChange={(e) =>
                    setEditingPkg({
                      ...editingPkg,
                      nameEn: e.target.value,
                      slug: editingPkg.slug || slugifyBeauty(e.target.value),
                    })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Package Name (BN)</label>
                <input
                  value={editingPkg.nameBn}
                  onChange={(e) => setEditingPkg({ ...editingPkg, nameBn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Tagline (EN)</label>
                <input
                  value={editingPkg.taglineEn}
                  onChange={(e) => setEditingPkg({ ...editingPkg, taglineEn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div className="sm:col-span-2">
                <GalleryImageField
                  label={lang === 'bn' ? 'প্যাকেজ কভার ছবি' : 'Package Cover Image'}
                  value={editingPkg.image}
                  onChange={(url) => setEditingPkg({ ...editingPkg, image: url })}
                  folder="Banners"
                  previewShape="landscape"
                  lang={lang}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold">Description (EN)</label>
                <textarea
                  rows={2}
                  value={editingPkg.descriptionEn}
                  onChange={(e) => setEditingPkg({ ...editingPkg, descriptionEn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>

              {/* Included Services multi-select (auto-calculates Regular Total & Duration) */}
              <div className="sm:col-span-2 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="font-bold text-[var(--admin-text)]">
                  Included Services (auto-calculates regular price & duration)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto">
                  {services.map((srv) => {
                    const checked = editingPkg.includedServiceIds.includes(srv.id);
                    return (
                      <label key={srv.id} className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
                        <span className="flex items-center gap-2 truncate">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              const nextIds = checked
                                ? editingPkg.includedServiceIds.filter((id) => id !== srv.id)
                                : [...editingPkg.includedServiceIds, srv.id];
                              setEditingPkg(recalcPackageTotals(editingPkg, nextIds));
                            }}
                          />
                          <span className="truncate">{srv.nameEn}</span>
                        </span>
                        <span className="font-mono text-[10px] text-[var(--admin-text-muted)] shrink-0">
                          ৳{srv.price} · {srv.durationMinutes}m
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold">Regular Total (৳)</label>
                  <input
                    type="number"
                    value={editingPkg.regularPrice}
                    onChange={(e) =>
                      setEditingPkg({ ...editingPkg, regularPrice: Number(e.target.value || 0) })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold">Package Price (৳)</label>
                  <input
                    type="number"
                    value={editingPkg.packagePrice}
                    onChange={(e) =>
                      setEditingPkg({ ...editingPkg, packagePrice: Number(e.target.value || 0) })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold">Duration (min)</label>
                  <input
                    type="number"
                    value={editingPkg.totalDurationMinutes}
                    onChange={(e) =>
                      setEditingPkg({ ...editingPkg, totalDurationMinutes: Number(e.target.value || 30) })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold">Booking Mode</label>
                  <select
                    value={editingPkg.bookingMode}
                    onChange={(e) =>
                      setEditingPkg({
                        ...editingPkg,
                        bookingMode: e.target.value as 'instant' | 'request',
                      })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="instant">Instant</option>
                    <option value="request">Request</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold">Start Date</label>
                  <input
                    type="date"
                    value={editingPkg.startDate || ''}
                    onChange={(e) => setEditingPkg({ ...editingPkg, startDate: e.target.value })}
                    className="mt-1 w-full px-2 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                </div>
                <div>
                  <label className="font-semibold">End Date</label>
                  <input
                    type="date"
                    value={editingPkg.endDate || ''}
                    onChange={(e) => setEditingPkg({ ...editingPkg, endDate: e.target.value })}
                    className="mt-1 w-full px-2 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold">Advance Deposit (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={editingPkg.advanceAmountValue}
                  onChange={(e) =>
                    setEditingPkg({
                      ...editingPkg,
                      advancePaymentRequired: Number(e.target.value || 0) > 0,
                      advanceAmountValue: Number(e.target.value || 0),
                    })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>

              <div className="flex items-center gap-4 pt-5">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingPkg.isFeatured)}
                    onChange={(e) => setEditingPkg({ ...editingPkg, isFeatured: e.target.checked })}
                  />
                  <span>Featured Package</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingPkg.isBridal)}
                    onChange={(e) => setEditingPkg({ ...editingPkg, isBridal: e.target.checked })}
                  />
                  <span>Bridal Package</span>
                </label>
              </div>

              {/* Branch & Addon Selection */}
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                <div className="font-bold">Available Branches</div>
                <div className="flex flex-wrap gap-2">
                  {branches.map((br) => {
                    const checked = editingPkg.branchIds.includes(br.id);
                    return (
                      <label key={br.id} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditingPkg({
                              ...editingPkg,
                              branchIds: checked
                                ? editingPkg.branchIds.filter((id) => id !== br.id)
                                : [...editingPkg.branchIds, br.id],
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
                <div className="font-bold">Compatible Add-ons</div>
                <div className="flex flex-wrap gap-2">
                  {addons.map((ad) => {
                    const checked = editingPkg.compatibleAddonIds.includes(ad.id);
                    return (
                      <label key={ad.id} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditingPkg({
                              ...editingPkg,
                              compatibleAddonIds: checked
                                ? editingPkg.compatibleAddonIds.filter((id) => id !== ad.id)
                                : [...editingPkg.compatibleAddonIds, ad.id],
                            })
                          }
                        />
                        <span>{ad.nameEn}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--admin-border)] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPkg(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSave('Draft')}
                className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 font-bold cursor-pointer"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => handleSave('Active')}
                className="px-4 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
              >
                Publish Package
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewPkg && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setPreviewPkg(null)}
        >
          <div
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <img src={previewPkg.image} alt={previewPkg.nameEn} className="w-full h-44 object-cover" />
            <div className="p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-base font-bold text-[var(--admin-text)]">{previewPkg.nameEn}</h4>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">{previewPkg.taglineEn}</p>
                </div>
                <div className="text-right font-mono">
                  <div className="text-base font-black text-[#831843]">
                    ৳{previewPkg.packagePrice.toLocaleString()}
                  </div>
                  <div className="text-[10px] line-through text-[var(--admin-text-muted)]">
                    ৳{previewPkg.regularPrice.toLocaleString()}
                  </div>
                </div>
              </div>
              <p className="text-[var(--admin-soft-text)]">{previewPkg.descriptionEn}</p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setPreviewPkg(null)}
                  className="px-4 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">Delete Package?</h4>
            <p className="text-[var(--admin-text-muted)]">
              Remove package <strong>{deleteTarget.nameEn}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onSavePackages(packages.filter((p) => p.id !== deleteTarget.id));
                  setDeleteTarget(null);
                  onNotify?.('info', 'Package deleted.');
                }}
                className="px-3 py-1.5 rounded-xl bg-rose-600 text-white keep-white font-bold cursor-pointer"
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
