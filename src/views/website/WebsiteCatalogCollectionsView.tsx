import React, { useMemo, useState } from 'react';
import { Layers, Package, Plus, Search, Sliders, Trash2, Eye, Check, Sparkles } from 'lucide-react';
import {
  Language,
  Product,
  ProductDisplayConfig,
  WebsiteCollection,
} from '../../types';
import { INITIAL_PRODUCT_DISPLAY_CONFIG } from '../../data/initialData';
import { getProductDivision } from './helpers';
import { GalleryImageField } from '../../components/media/GalleryImageField';

interface WebsiteCatalogCollectionsViewProps {
  products: Product[];
  onSaveProductsBatch?: (next: Product[]) => void;
  onSaveProduct?: (product: Product) => Promise<{ success: boolean; error?: string }> | void;
  websiteCollections?: WebsiteCollection[];
  onSaveWebsiteCollections?: (next: WebsiteCollection[]) => void;
  productDisplayConfig?: ProductDisplayConfig;
  onSaveProductDisplayConfig?: (next: ProductDisplayConfig) => void;
  onNavigate?: (pageId: string) => void;
  lang?: Language;
}

export const WebsiteCatalogCollectionsView: React.FC<WebsiteCatalogCollectionsViewProps> = ({
  products,
  onSaveProductsBatch,
  onSaveProduct,
  websiteCollections = [],
  onSaveWebsiteCollections,
  productDisplayConfig = INITIAL_PRODUCT_DISPLAY_CONFIG,
  onSaveProductDisplayConfig,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'catalog' | 'collections' | 'display'>('catalog');
  const [divisionFilter, setDivisionFilter] = useState<'All' | 'Dress' | 'Skincare'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [editingColId, setEditingColId] = useState<string | null>(null);
  const [colForm, setColForm] = useState<Omit<WebsiteCollection, 'id'>>({
    title: '',
    slug: '',
    division: 'Dress',
    description: '',
    bannerImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    productIds: [],
    sortOrder: websiteCollections.length + 1,
    featuredOnHomepage: true,
    status: 'Active',
    seoTitle: '',
    seoDescription: '',
    seoKeywords: '',
  });

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        const div = getProductDivision(p);
        if (divisionFilter !== 'All' && div !== divisionFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            (p.category || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
  }, [products, divisionFilter, searchQuery]);

  const updateProductField = (productId: number, patch: Partial<Product>) => {
    const nextList = products.map((p) => (p.id === productId ? { ...p, ...patch } : p));
    if (onSaveProductsBatch) {
      onSaveProductsBatch(nextList);
    } else {
      const target = nextList.find((p) => p.id === productId);
      if (target) void onSaveProduct?.(target);
    }
  };

  const handleSaveCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!colForm.title.trim()) return;
    const cleanSlug =
      colForm.slug.trim() ||
      colForm.title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    if (editingColId) {
      onSaveWebsiteCollections?.(
        websiteCollections.map((c) => (c.id === editingColId ? { ...colForm, slug: cleanSlug, id: editingColId } : c))
      );
      setEditingColId(null);
    } else {
      onSaveWebsiteCollections?.([
        { ...colForm, slug: cleanSlug, id: `col-${Date.now()}` },
        ...websiteCollections,
      ]);
    }
    setColForm({
      title: '',
      slug: '',
      division: 'Dress',
      description: '',
      bannerImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
      productIds: [],
      sortOrder: websiteCollections.length + 2,
      featuredOnHomepage: true,
      status: 'Active',
      seoTitle: '',
      seoDescription: '',
      seoKeywords: '',
    });
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#60A5FA]" />
            <span>
              {isBn
                ? 'ওয়েবসাইট প্রোডাক্ট ক্যাটালগ ও কালেকশন'
                : 'Website Catalog & Collections'}
            </span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)]">
            {[
              { id: 'catalog', label: isBn ? 'ড্রেস ও স্কিনকেয়ার ক্যাটালগ' : 'Catalog Merchandising' },
              { id: 'collections', label: isBn ? 'কালেকশনস' : `Collections (${websiteCollections.length})` },
              { id: 'display', label: isBn ? 'ডিসপ্লে ও স্টক ব্যাজ' : 'Display & Badges' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as any)}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  activeTab === t.id ? 'bg-[#0F2342] text-white keep-white' : 'text-[var(--admin-text-muted)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {activeTab === 'catalog' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {(['All', 'Dress', 'Skincare'] as const).map((div) => {
                const cnt =
                  div === 'All'
                    ? products.length
                    : products.filter((p) => getProductDivision(p) === div).length;
                return (
                  <button
                    key={div}
                    type="button"
                    onClick={() => setDivisionFilter(div)}
                    className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer border ${
                      divisionFilter === div
                        ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                        : 'bg-[var(--admin-surface)] text-[var(--admin-text)] border-[var(--admin-border)]'
                    }`}
                  >
                    {div} ({cnt})
                  </button>
                );
              })}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search SKU, name, category..."
                className="pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] w-64"
              />
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[980px]">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="p-3">Product & SKU</th>
                  <th className="p-3">Division</th>
                  <th className="p-3">Sort</th>
                  <th className="p-3">Website</th>
                  <th className="p-3">Home</th>
                  <th className="p-3">Trending</th>
                  <th className="p-3">Best Seller</th>
                  <th className="p-3">New</th>
                  <th className="p-3">Featured</th>
                  <th className="p-3">Recommended</th>
                  <th className="p-3">Price / Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredProducts.map((p) => {
                  const div = getProductDivision(p);
                  const isVisible = p.status === 'Active' && p.showOnWebsite !== false;
                  return (
                    <tr key={p.id}>
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <img src={p.image} alt={p.name} className="w-10 h-10 rounded-lg object-cover border border-[var(--admin-border)]" />
                          <div>
                            <div className="font-bold text-[var(--admin-text)]">{p.name}</div>
                            <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                              {p.sku} · {p.category}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <select
                          value={div}
                          onChange={(e) =>
                            updateProductField(p.id, { productDivision: e.target.value as 'Dress' | 'Skincare' })
                          }
                          className="px-2 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text)] font-semibold"
                        >
                          <option value="Dress">Dress</option>
                          <option value="Skincare">Skincare</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          value={p.sortOrder ?? 0}
                          onChange={(e) => updateProductField(p.id, { sortOrder: Number(e.target.value) })}
                          className="w-14 px-2 py-1 rounded-lg border border-[var(--admin-border)] font-mono text-center"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={isVisible}
                          onChange={(e) =>
                            updateProductField(p.id, {
                              status: e.target.checked ? 'Active' : p.status,
                              showOnWebsite: e.target.checked,
                            })
                          }
                          className="accent-[#0F2342] w-4 h-4 cursor-pointer"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={p.homepageVisible !== false}
                          onChange={(e) => updateProductField(p.id, { homepageVisible: e.target.checked })}
                          className="accent-[#0F2342] w-4 h-4 cursor-pointer"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={Boolean(p.isTrending)}
                          onChange={(e) => updateProductField(p.id, { isTrending: e.target.checked })}
                          className="accent-[#B83B5E] w-4 h-4 cursor-pointer"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={Boolean(p.isBestSeller)}
                          onChange={(e) => updateProductField(p.id, { isBestSeller: e.target.checked })}
                          className="accent-[#B83B5E] w-4 h-4 cursor-pointer"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={Boolean(p.isNewArrival)}
                          onChange={(e) => updateProductField(p.id, { isNewArrival: e.target.checked })}
                          className="accent-[#0F2342] w-4 h-4 cursor-pointer"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={Boolean(p.isFeatured)}
                          onChange={(e) => updateProductField(p.id, { isFeatured: e.target.checked })}
                          className="accent-[#0F2342] w-4 h-4 cursor-pointer"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={Boolean(p.isRecommended)}
                          onChange={(e) => updateProductField(p.id, { isRecommended: e.target.checked })}
                          className="accent-[#0F2342] w-4 h-4 cursor-pointer"
                        />
                      </td>
                      <td className="p-3 font-mono">
                        <div className="font-bold text-[var(--admin-text)]">
                          ৳{(p.offer > 0 && p.offer < p.price ? p.offer : p.price).toLocaleString()}
                        </div>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">Stock: {p.stock} pcs</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'collections' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleSaveCollection}
            className="lg:col-span-5 p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3"
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#B83B5E]" />
              <span>{editingColId ? 'Edit Website Collection' : 'Create Website Collection'}</span>
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={colForm.title}
                onChange={(e) => setColForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Collection Title *"
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)]"
              />
              <input
                type="text"
                value={colForm.slug}
                onChange={(e) => setColForm((p) => ({ ...p, slug: e.target.value }))}
                placeholder="slug (auto)"
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] font-mono"
              />
              <select
                value={colForm.division}
                onChange={(e) => setColForm((p) => ({ ...p, division: e.target.value as any }))}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)]"
              >
                <option value="Dress">Dress Collection</option>
                <option value="Skincare">Skincare Collection</option>
                <option value="All">Mixed / All</option>
              </select>
              <select
                value={colForm.status}
                onChange={(e) => setColForm((p) => ({ ...p, status: e.target.value as any }))}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)]"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <GalleryImageField
              label={isBn ? 'কালেকশন ব্যানার ছবি' : 'Collection Banner Image'}
              value={colForm.bannerImage}
              onChange={(url) => setColForm((p) => ({ ...p, bannerImage: url }))}
              folder="Banners"
              previewShape="landscape"
              lang={lang}
            />
            <textarea
              rows={2}
              value={colForm.description}
              onChange={(e) => setColForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Collection editorial description..."
              className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)]"
            />

            <div>
              <div className="font-semibold text-[var(--admin-text)] mb-1.5">
                Assign Products ({colForm.productIds.length} selected)
              </div>
              <div className="max-h-40 overflow-y-auto border border-[var(--admin-border)] rounded-xl p-2 space-y-1">
                {products.map((p) => {
                  const checked = colForm.productIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className="flex items-center justify-between gap-2 p-1.5 rounded-lg hover:bg-[var(--admin-surface-alt)] cursor-pointer"
                    >
                      <span className="truncate">
                        {p.name} <span className="text-[var(--admin-text-muted)] font-mono">({getProductDivision(p)})</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setColForm((prev) => ({
                            ...prev,
                            productIds: e.target.checked
                              ? [...prev.productIds, p.id]
                              : prev.productIds.filter((id) => id !== p.id),
                          }))
                        }
                        className="accent-[#0F2342]"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={colForm.seoTitle || ''}
                onChange={(e) => setColForm((p) => ({ ...p, seoTitle: e.target.value }))}
                placeholder="Collection SEO Title"
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)]"
              />
              <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={colForm.featuredOnHomepage}
                  onChange={(e) => setColForm((p) => ({ ...p, featuredOnHomepage: e.target.checked }))}
                  className="accent-[#0F2342]"
                />
                <span>Featured on Homepage</span>
              </label>
            </div>

            <div className="flex justify-end gap-2">
              {editingColId && (
                <button
                  type="button"
                  onClick={() => setEditingColId(null)}
                  className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingColId ? 'Update Collection' : 'Save Collection'}</span>
              </button>
            </div>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {websiteCollections.map((col) => (
              <div
                key={col.id}
                className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={col.bannerImage}
                    alt={col.title}
                    className="w-16 h-16 rounded-xl object-cover border border-[var(--admin-border)] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
                      <span className="truncate">{col.title}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)]">
                        {col.division}
                      </span>
                    </div>
                    <div className="text-[var(--admin-text-muted)] truncate">{col.description}</div>
                    <div className="text-[11px] font-mono text-[var(--admin-text-muted)] mt-0.5">
                      {col.productIds.length} Products · /{col.slug} · {col.featuredOnHomepage ? 'Homepage Featured' : 'Archive'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onSaveWebsiteCollections?.(
                        websiteCollections.map((c) =>
                          c.id === col.id ? { ...c, status: c.status === 'Active' ? 'Inactive' : 'Active' } : c
                        )
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      col.status === 'Active'
                        ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                    }`}
                  >
                    {col.status}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingColId(col.id);
                      const { id: _id, ...rest } = col;
                      setColForm(rest);
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] font-bold cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveWebsiteCollections?.(websiteCollections.filter((c) => c.id !== col.id))
                    }
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'display' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#0F2342]" />
                <span>Product Display & Badges</span>
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] font-bold">
              <Check className="w-3.5 h-3.5" /> Auto-Synced
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {[
              { key: 'showAvailableStock', label: 'Show Available Stock' },
              { key: 'showSoldCount', label: 'Show Total Sold Count' },
              { key: 'showWeeklySold', label: 'Show Weekly Sold (when > 0)' },
              { key: 'showRating', label: 'Show Star Rating' },
              { key: 'showReviewCount', label: 'Show Review Count' },
              { key: 'showDiscountBadge', label: 'Show Discount % Badge' },
              { key: 'showTrendingBadge', label: 'Show Trending Badge' },
              { key: 'showBestSellerBadge', label: 'Show Best Seller Badge' },
              { key: 'showNewBadge', label: 'Show New Arrival Badge' },
              { key: 'showLimitedStockWarning', label: 'Show Limited Stock Warning' },
              { key: 'showOutOfStockStatus', label: 'Show Out-of-Stock Status' },
            ].map((item) => (
              <label
                key={item.key}
                className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="font-semibold text-[var(--admin-text)]">{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean((productDisplayConfig as any)[item.key])}
                  onChange={(e) =>
                    onSaveProductDisplayConfig?.({
                      ...productDisplayConfig,
                      [item.key]: e.target.checked,
                    })
                  }
                  className="accent-[#0F2342] w-4 h-4"
                />
              </label>
            ))}

            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                Limited Stock Threshold (pcs)
              </label>
              <input
                type="number"
                min={1}
                value={productDisplayConfig.limitedStockThreshold}
                onChange={(e) =>
                  onSaveProductDisplayConfig?.({
                    ...productDisplayConfig,
                    limitedStockThreshold: Math.max(1, Number(e.target.value)),
                  })
                }
                className="w-full px-3 py-1.5 rounded-lg border border-[var(--admin-border)] font-mono"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
