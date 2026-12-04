import React, { useMemo, useState } from 'react';
import { BeautyService, BeautyServiceCategory, BeautySubcategoryItem } from '../../../types';
import { slugifyBeauty } from '../utils/beautyMetrics';
import { permissionService } from '../../../services/permissions/permissionsService';
import { GalleryImageField } from '../../../components/media/GalleryImageField';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  FolderKanban,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';

interface BeautyCategoriesViewProps {
  categories: BeautyServiceCategory[];
  services: BeautyService[];
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onSaveCategories: (next: BeautyServiceCategory[]) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const BeautyCategoriesView: React.FC<BeautyCategoriesViewProps> = ({
  categories,
  services,
  userRole,
  staffGrantedPermissions,
  lang,
  onSaveCategories,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const canManage = permissionService.hasPermission(userRole, 'beauty.categories.manage', staffGrantedPermissions);

  const [search, setSearch] = useState('');
  const [editingCategory, setEditingCategory] = useState<BeautyServiceCategory | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [newSubEn, setNewSubEn] = useState('');
  const [newSubBn, setNewSubBn] = useState('');
  const [newSubDesc, setNewSubDesc] = useState('');

  const sortedCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...categories]
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
      .filter((c) => {
        if (!q) return true;
        return (
          c.nameEn.toLowerCase().includes(q) ||
          c.nameBn.toLowerCase().includes(q) ||
          (c.subcategories || []).some(
            (s) => s.nameEn.toLowerCase().includes(q) || s.nameBn.toLowerCase().includes(q)
          )
        );
      });
  }, [categories, search]);

  const openNewCategory = () => {
    setEditingCategory({
      id: `cat-${Date.now()}`,
      slug: '',
      nameEn: '',
      nameBn: '',
      descriptionEn: '',
      descriptionBn: '',
      image: '/src/assets/images/beauty_parlour_hero_1795786077164.jpg',
      iconName: 'Sparkles',
      isFeatured: false,
      seoTitle: '',
      seoDescription: '',
      isActive: true,
      sortOrder: categories.length + 1,
      subcategories: [],
    });
    setNewSubEn('');
    setNewSubBn('');
    setNewSubDesc('');
  };

  const handleMove = (id: string, dir: -1 | 1) => {
    if (!canManage) return;
    const ordered = [...categories].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    const idx = ordered.findIndex((c) => c.id === id);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= ordered.length) return;
    const temp = ordered[idx];
    ordered[idx] = ordered[swapIdx];
    ordered[swapIdx] = temp;
    const reindexed = ordered.map((c, i) => ({ ...c, sortOrder: i + 1 }));
    onSaveCategories(reindexed);
  };

  const handleToggleActive = (cat: BeautyServiceCategory) => {
    if (!canManage) return;
    const next = categories.map((c) => (c.id === cat.id ? { ...c, isActive: !c.isActive } : c));
    onSaveCategories(next);
    onNotify?.('success', `${cat.nameEn} ${!cat.isActive ? 'enabled' : 'disabled'}.`);
  };

  const handleToggleFeatured = (cat: BeautyServiceCategory) => {
    if (!canManage) return;
    const next = categories.map((c) => (c.id === cat.id ? { ...c, isFeatured: !c.isFeatured } : c));
    onSaveCategories(next);
  };

  const handleAddSubcategoryToDraft = () => {
    if (!editingCategory || !newSubEn.trim()) return;
    const sub: BeautySubcategoryItem = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      slug: slugifyBeauty(newSubEn),
      nameEn: newSubEn.trim(),
      nameBn: newSubBn.trim() || newSubEn.trim(),
      descriptionEn: newSubDesc.trim() || undefined,
      isActive: true,
      sortOrder: (editingCategory.subcategories || []).length + 1,
    };
    setEditingCategory({
      ...editingCategory,
      subcategories: [...(editingCategory.subcategories || []), sub],
    });
    setNewSubEn('');
    setNewSubBn('');
    setNewSubDesc('');
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !editingCategory.nameEn.trim()) {
      onNotify?.('error', isBn ? 'ক্যাটাগরির নাম লিখুন।' : 'Category name is required.');
      return;
    }
    const clean: BeautyServiceCategory = {
      ...editingCategory,
      slug: editingCategory.slug.trim() || slugifyBeauty(editingCategory.nameEn),
      nameBn: editingCategory.nameBn.trim() || editingCategory.nameEn.trim(),
    };
    const exists = categories.some((c) => c.id === clean.id);
    const next = exists ? categories.map((c) => (c.id === clean.id ? clean : c)) : [...categories, clean];
    onSaveCategories(next);
    setEditingCategory(null);
    onNotify?.('success', isBn ? 'ক্যাটাগরি সংরক্ষিত হয়েছে।' : 'Beauty category saved.');
  };

  const handleDeleteCategory = (id: string) => {
    const linked = services.filter((s) => s.categoryId === id).length;
    if (linked > 0) {
      onNotify?.(
        'error',
        isBn
          ? `এই ক্যাটাগরিতে ${linked}টি সার্ভিস যুক্ত আছে। আগে সেগুলো সরান বা নিষ্ক্রিয় করুন।`
          : `Cannot delete: ${linked} beauty services belong to this category.`
      );
      setDeleteTargetId(null);
      return;
    }
    onSaveCategories(categories.filter((c) => c.id !== id));
    setDeleteTargetId(null);
    onNotify?.('info', isBn ? 'ক্যাটাগরি মুছে ফেলা হয়েছে।' : 'Category deleted.');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'বিউটি সার্ভিস ক্যাটাগরি ও সাবক্যাটাগরি' : 'Beauty Service Categories & Subcategories'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'ক্যাটাগরি সক্রিয়/নিষ্ক্রিয়, ক্রম পরিবর্তন, এসইও ও সাবক্যাটাগরি পরিচালনা করুন'
              : 'Organize parlour categories, nested subcategories, sort order, featured visibility, and SEO'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isBn ? 'ক্যাটাগরি খুঁজুন...' : 'Search categories...'}
              className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] focus:outline-none focus:border-[#EC4899]"
            />
          </div>
          {canManage && (
            <button
              type="button"
              onClick={openNewCategory}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'নতুন ক্যাটাগরি' : 'Add Category'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sortedCategories.map((cat, idx) => {
          const serviceCount = services.filter((s) => s.categoryId === cat.id).length;
          return (
            <div
              key={cat.id}
              className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3"
            >
              <div className="flex items-start gap-3">
                <img
                  src={cat.image || '/src/assets/images/beauty_parlour_hero_1795786077164.jpg'}
                  alt={cat.nameEn}
                  className="w-16 h-16 rounded-xl object-cover border border-[var(--admin-border)] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--admin-text)] truncate">
                      {cat.nameEn}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                        cat.isActive
                          ? 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30'
                          : 'bg-slate-500/15 text-slate-500 border-slate-500/30'
                      }`}
                    >
                      {cat.isActive ? (isBn ? 'সক্রিয়' : 'Active') : isBn ? 'নিষ্ক্রিয়' : 'Disabled'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)]">
                    {cat.nameBn} · <span className="font-mono">/{cat.slug}</span>
                  </div>
                  <p className="text-xs text-[var(--admin-soft-text)] line-clamp-2 mt-1">
                    {cat.descriptionEn}
                  </p>
                </div>
              </div>

              {/* Subcategories pills */}
              <div className="flex flex-wrap gap-1.5">
                {(cat.subcategories || []).map((sub) => (
                  <span
                    key={sub.id}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-medium border ${
                      sub.isActive
                        ? 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)]'
                        : 'bg-rose-500/10 border-rose-500/20 text-rose-500 line-through'
                    }`}
                  >
                    {sub.nameEn}
                  </span>
                ))}
                {(cat.subcategories || []).length === 0 && (
                  <span className="text-[11px] text-[var(--admin-text-muted)]">
                    {isBn ? 'কোনো সাবক্যাটাগরি নেই' : 'No subcategories'}
                  </span>
                )}
              </div>

              {/* Footer Actions */}
              <div className="pt-2 border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                  #{cat.sortOrder} · {serviceCount} {isBn ? 'টি সার্ভিস' : 'services'} ·{' '}
                  {(cat.subcategories || []).length} {isBn ? 'সাব' : 'subcategories'}
                </span>
                {canManage && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(cat.id, -1)}
                      disabled={idx === 0}
                      title="Move up"
                      className="p-1.5 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(cat.id, 1)}
                      disabled={idx === sortedCategories.length - 1}
                      title="Move down"
                      className="p-1.5 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleFeatured(cat)}
                      title="Toggle featured"
                      className={`p-1.5 rounded-lg border cursor-pointer ${
                        cat.isFeatured
                          ? 'bg-amber-500/15 border-amber-500/30 text-amber-500'
                          : 'border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(cat)}
                      className="px-2 py-1 rounded-lg border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] cursor-pointer"
                    >
                      {cat.isActive ? (isBn ? 'বন্ধ' : 'Disable') : isBn ? 'চালু' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategory(JSON.parse(JSON.stringify(cat)));
                        setNewSubEn('');
                        setNewSubBn('');
                        setNewSubDesc('');
                      }}
                      className="p-1.5 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text)] hover:border-[#F9A8D4] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(cat.id)}
                      className="p-1.5 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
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

      {/* Add/Edit Category + Subcategories Modal */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveModal}
            className="w-full max-w-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 my-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-base font-bold text-[var(--admin-text)]">
                {categories.some((c) => c.id === editingCategory.id)
                  ? isBn
                    ? 'ক্যাটাগরি সম্পাদনা'
                    : 'Edit Beauty Category'
                  : isBn
                  ? 'নতুন বিউটি ক্যাটাগরি'
                  : 'New Beauty Category'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="p-1 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Name (EN) *</label>
                <input
                  required
                  value={editingCategory.nameEn}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      nameEn: e.target.value,
                      slug: editingCategory.slug || slugifyBeauty(e.target.value),
                    })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Name (BN)</label>
                <input
                  value={editingCategory.nameBn}
                  onChange={(e) => setEditingCategory({ ...editingCategory, nameBn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Slug</label>
                <input
                  value={editingCategory.slug}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, slug: slugifyBeauty(e.target.value) })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">Sort Order</label>
                <input
                  type="number"
                  value={editingCategory.sortOrder}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, sortOrder: Number(e.target.value || 1) })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div className="sm:col-span-2">
                <GalleryImageField
                  label={isBn ? 'ক্যাটাগরি ছবি' : 'Category Image'}
                  value={editingCategory.image}
                  onChange={(url) => setEditingCategory({ ...editingCategory, image: url })}
                  folder="Banners"
                  previewShape="square"
                  lang={lang}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-[var(--admin-text)]">Description (EN)</label>
                <textarea
                  rows={2}
                  value={editingCategory.descriptionEn}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, descriptionEn: e.target.value })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">SEO Title</label>
                <input
                  value={editingCategory.seoTitle || ''}
                  onChange={(e) => setEditingCategory({ ...editingCategory, seoTitle: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="font-semibold text-[var(--admin-text)]">SEO Description</label>
                <input
                  value={editingCategory.seoDescription || ''}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, seoDescription: e.target.value })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-[var(--admin-text)]">
                <input
                  type="checkbox"
                  checked={editingCategory.isActive}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, isActive: e.target.checked })
                  }
                />
                <span>{isBn ? 'সক্রিয়' : 'Active'}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-[var(--admin-text)]">
                <input
                  type="checkbox"
                  checked={Boolean(editingCategory.isFeatured)}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, isFeatured: e.target.checked })
                  }
                />
                <span>{isBn ? 'ফিচার্ড ক্যাটাগরি' : 'Featured Category'}</span>
              </label>
            </div>

            {/* Subcategories Editor */}
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="text-xs font-bold text-[var(--admin-text)]">
                {isBn ? 'সাবক্যাটাগরিসমূহ' : 'Subcategories'} ({(editingCategory.subcategories || []).length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  value={newSubEn}
                  onChange={(e) => setNewSubEn(e.target.value)}
                  placeholder="Subcategory EN (e.g. Hydra Facial)"
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
                />
                <input
                  value={newSubBn}
                  onChange={(e) => setNewSubBn(e.target.value)}
                  placeholder="Subcategory BN"
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
                />
                <button
                  type="button"
                  onClick={handleAddSubcategoryToDraft}
                  className="px-3 py-1.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-xs font-bold cursor-pointer"
                >
                  + {isBn ? 'সাবক্যাটাগরি যোগ' : 'Add Subcategory'}
                </button>
              </div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {(editingCategory.subcategories || []).map((sub, sIdx) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-[var(--admin-text)]">{sub.nameEn}</span>
                      <span className="text-[var(--admin-text-muted)] ml-2">{sub.nameBn}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingCategory({
                            ...editingCategory,
                            subcategories: editingCategory.subcategories.map((item, i) =>
                              i === sIdx ? { ...item, isActive: !item.isActive } : item
                            ),
                          })
                        }
                        className="px-2 py-0.5 rounded border border-[var(--admin-border)] text-[10px] cursor-pointer"
                      >
                        {sub.isActive ? 'Active' : 'Disabled'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingCategory({
                            ...editingCategory,
                            subcategories: editingCategory.subcategories.filter((_, i) => i !== sIdx),
                          })
                        }
                        className="text-rose-500 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="px-4 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold cursor-pointer"
              >
                {isBn ? 'সংরক্ষণ করুন' : 'Save Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTargetId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'ক্যাটাগরি মুছে ফেলুন?' : 'Delete Beauty Category?'}
            </h4>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn
                ? 'এই ক্যাটাগরিটি মুছে ফেলা হবে। কোনো সার্ভিস যুক্ত থাকলে আগে তা সরাতে হবে।'
                : 'This category will be removed if no services are attached to it.'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTargetId(null)}
                className="px-3.5 py-1.5 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => handleDeleteCategory(deleteTargetId)}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white keep-white text-xs font-bold cursor-pointer"
              >
                {isBn ? 'মুছে ফেলুন' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
