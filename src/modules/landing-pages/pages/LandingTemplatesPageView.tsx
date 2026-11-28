import React, { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Edit3,
  Eye,
  LayoutTemplate,
  Monitor,
  Plus,
  RotateCcw,
  Search,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CustomLandingTemplate, LandingPage, Language, Product } from '../../../types';
import {
  STARTER_TEMPLATES,
  LandingTemplate,
  buildBlocksForTemplate,
} from '../../../views/LandingTemplatesGalleryView';
import { permissionService } from '../../../services/permissions/permissionsService';
import { toSafeSlug } from '../services/landingSecurityService';
import { toastManager } from '../../../services/notifications/toastManager';

interface LandingTemplatesPageViewProps {
  landings: LandingPage[];
  products: Product[];
  customTemplates?: CustomLandingTemplate[];
  onSaveTemplate?: (tpl: CustomLandingTemplate) => void | Promise<void>;
  onDeleteTemplate?: (templateId: string) => void | Promise<void>;
  onSaveLanding: (landing: LandingPage) => void;
  onOpenBuilder: (landing: LandingPage) => void;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

type TemplateFilterGroup =
  | 'All'
  | 'Fashion'
  | 'Product Landing'
  | 'Collection'
  | 'Campaign'
  | 'Promotional'
  | 'Seasonal'
  | 'Blank'
  | 'Custom';

const FILTER_TABS: TemplateFilterGroup[] = [
  'All',
  'Fashion',
  'Product Landing',
  'Collection',
  'Campaign',
  'Promotional',
  'Seasonal',
  'Blank',
  'Custom',
];

function mapTemplateGroup(tpl: { id: string; category: string; isCustom?: boolean }): TemplateFilterGroup {
  if (tpl.isCustom) return 'Custom';
  const c = tpl.category.toLowerCase();
  if (c.includes('custom') || tpl.id.includes('blank')) return 'Blank';
  if (c.includes('single product') || c.includes('showcase')) return 'Product Landing';
  if (c.includes('flash') || c.includes('clearance')) return 'Promotional';
  if (c.includes('eid') || c.includes('ramadan') || c.includes('winter') || c.includes('summer')) return 'Seasonal';
  if (c.includes('lead') || c.includes('newsletter') || c.includes('story')) return 'Campaign';
  if (c.includes('collection') || c.includes('arrivals') || c.includes('sellers')) return 'Collection';
  return 'Fashion';
}

export const LandingTemplatesPageView: React.FC<LandingTemplatesPageViewProps> = ({
  landings,
  products,
  customTemplates = [],
  onSaveTemplate,
  onDeleteTemplate,
  onSaveLanding,
  onOpenBuilder,
  userRole = 'Admin',
  userName = 'Admin Staff',
  staffGrantedPermissions,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const canManageTemplates = permissionService.hasPermission(userRole, 'landing_pages.templates.manage', staffGrantedPermissions);
  const canCreate = permissionService.hasPermission(userRole, 'landing_pages.create', staffGrantedPermissions);

  const [activeFilter, setActiveFilter] = useState<TemplateFilterGroup>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  // Preview Modal
  const [previewTpl, setPreviewTpl] = useState<(LandingTemplate & { isCustom?: boolean; isArchived?: boolean; blocks?: any[] }) | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  // Create / Edit Custom Template Modal
  const [saveFromPageOpen, setSaveFromPageOpen] = useState(false);
  const [selectedSourcePageId, setSelectedSourcePageId] = useState<number>(landings[0]?.id || 0);
  const [newTplName, setNewTplName] = useState('');
  const [newTplCategory, setNewTplCategory] = useState('Campaign');
  const [newTplDesc, setNewTplDesc] = useState('');
  const [editingCustomTpl, setEditingCustomTpl] = useState<CustomLandingTemplate | null>(null);

  // Delete Confirm Modal
  const [deleteTarget, setDeleteTarget] = useState<CustomLandingTemplate | null>(null);

  const combinedTemplates = useMemo(() => {
    const customList = customTemplates.map((c) => ({
      ...c,
      isCustom: true,
      categoryGroup: 'Custom' as TemplateFilterGroup,
    }));
    const starterList = STARTER_TEMPLATES.map((s) => ({
      ...s,
      isCustom: false,
      isArchived: false,
      categoryGroup: mapTemplateGroup(s),
    }));
    return [...customList, ...starterList];
  }, [customTemplates]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedTemplates.filter((t) => {
      if (!showArchived && t.isArchived) return false;
      if (showArchived && !t.isArchived) return false;
      if (activeFilter !== 'All' && t.categoryGroup !== activeFilter) return false;
      if (q) {
        return (
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [combinedTemplates, showArchived, activeFilter, searchQuery]);

  const handleUseTemplate = (tpl: any) => {
    if (!canCreate) {
      toastManager.show('error', 'Permission denied: Create Landing Page required.');
      return;
    }
    const blocks =
      Array.isArray(tpl.blocks) && tpl.blocks.length > 0
        ? tpl.blocks.map((b: any, i: number) => ({ ...b, id: `blk-tpl-${Date.now()}-${i}` }))
        : buildBlocksForTemplate(tpl, products, lang);

    const baseSlug = toSafeSlug(tpl.name);
    const newLanding: LandingPage = {
      id: Date.now(),
      name: `${tpl.name}`,
      pageTitle: tpl.name,
      slug: `${baseSlug}-${Math.floor(10 + Math.random() * 89)}`,
      merchantId: null,
      offer: tpl.badges?.[0] || 'Campaign Offer',
      status: 'Draft',
      isVerified: true,
      documents: [],
      templateId: tpl.id,
      templateName: tpl.name,
      thumbnail: tpl.previewImage,
      campaign: tpl.category,
      pageType: 'Collection',
      blocks,
      seoTitle: `${tpl.name} | ALVINA`,
      seoDescription: tpl.description,
      createdBy: userName,
      createdAt: new Date().toISOString().slice(0, 10),
      updatedBy: userName,
      updatedAt: new Date().toISOString().slice(0, 10),
      version: 1,
    };
    onSaveLanding(newLanding);
    toastManager.show('success', `Created Draft "${newLanding.name}" from template.`);
    onOpenBuilder(newLanding);
  };

  const handleDuplicateTemplate = async (tpl: any) => {
    if (!canManageTemplates || !onSaveTemplate) {
      toastManager.show('error', 'Template management permission required.');
      return;
    }
    const copy: CustomLandingTemplate = {
      id: `custom-tpl-${Date.now()}`,
      name: `${tpl.name} (Copy)`,
      category: tpl.category || 'Custom',
      layoutStructure: tpl.layoutStructure || 'Reusable Landing Layout',
      description: tpl.description || '',
      conversionRate: '0%',
      rating: 5,
      lastUpdated: new Date().toISOString().slice(0, 10),
      tier: tpl.tier || 'Free',
      featuredProductCategory: tpl.featuredProductCategory || 'All',
      previewImage: tpl.previewImage,
      badges: ['Custom', ...(tpl.badges || []).slice(0, 2)],
      blockTypes: tpl.blockTypes || ['Hero Banner', 'Product Grid', 'Quick COD'],
      blocks: Array.isArray(tpl.blocks) ? tpl.blocks : buildBlocksForTemplate(tpl, products, lang),
      createdBy: userName,
      isCustom: true,
      createdAt: new Date().toISOString(),
    };
    await onSaveTemplate(copy);
    toastManager.show('success', `Duplicated "${tpl.name}" to Custom Templates.`);
  };

  const handleSaveExistingPageAsTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageTemplates || !onSaveTemplate) return;
    const sourcePage = landings.find((l) => l.id === Number(selectedSourcePageId));
    const blocks = sourcePage?.blocks || [];
    const custom: CustomLandingTemplate = {
      id: editingCustomTpl?.id || `custom-tpl-${Date.now()}`,
      name: newTplName.trim() || `${sourcePage?.name || 'Custom'} Template`,
      category: newTplCategory,
      layoutStructure: `${blocks.length || 4} Sections • Reusable Layout`,
      description: newTplDesc.trim() || sourcePage?.description || 'Saved from existing ALVINA landing page.',
      conversionRate: editingCustomTpl?.conversionRate || '0%',
      rating: 5,
      lastUpdated: new Date().toISOString().slice(0, 10),
      tier: 'Free',
      featuredProductCategory: sourcePage?.categoryIds?.[0] || 'All',
      previewImage: editingCustomTpl?.previewImage || sourcePage?.thumbnail || '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
      badges: ['Custom Persisted', newTplCategory],
      blockTypes: blocks.map((b: any) => b.title || b.type),
      blocks: editingCustomTpl?.blocks || blocks,
      createdBy: userName,
      isCustom: true,
      createdAt: editingCustomTpl?.createdAt || new Date().toISOString(),
    };
    await onSaveTemplate(custom);
    toastManager.show('success', editingCustomTpl ? `Updated template "${custom.name}".` : `Saved "${custom.name}" to library.`);
    setSaveFromPageOpen(false);
    setEditingCustomTpl(null);
    setNewTplName('');
    setNewTplDesc('');
  };

  const handleToggleArchiveCustom = async (tpl: CustomLandingTemplate) => {
    if (!canManageTemplates || !onSaveTemplate) return;
    await onSaveTemplate({
      ...tpl,
      isArchived: !tpl.isArchived,
      archivedAt: !tpl.isArchived ? new Date().toISOString() : undefined,
      lastUpdated: new Date().toISOString().slice(0, 10),
    });
    toastManager.show('info', tpl.isArchived ? `Restored "${tpl.name}".` : `Archived "${tpl.name}".`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EC4899]/15 text-[#EC4899] flex items-center justify-center">
              <LayoutTemplate className="w-5 h-5" />
            </span>
            <span>{isBn ? 'ল্যান্ডিং পেজ টেমপ্লেট লাইব্রেরি' : 'Landing Page Templates'}</span>
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'ফ্যাশন, সিঙ্গেল প্রোডাক্ট, কালেকশন ও ক্যাম্পেইন টেমপ্লেট প্রিভিউ করুন বা কাস্টম টেমপ্লেট সংরক্ষণ করুন।'
              : 'Browse fashion, product, seasonal, and promotional templates or save any existing landing page as a reusable custom template.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
              showArchived
                ? 'bg-[#EC4899]/15 border-[#EC4899]/40 text-[#EC4899]'
                : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)]'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>{showArchived ? 'Active Templates' : `Archived (${customTemplates.filter((c) => c.isArchived).length})`}</span>
          </button>
          {canManageTemplates && (
            <button
              type="button"
              onClick={() => {
                setEditingCustomTpl(null);
                setNewTplName('');
                setNewTplDesc('');
                setSaveFromPageOpen(true);
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#EC4899] hover:bg-[#DB2777] text-white flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Save Page as Custom Template</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveFilter(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer border transition-colors ${
                activeFilter === tab
                  ? 'bg-[#EC4899] text-white border-[#EC4899]'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border-[var(--admin-border)]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search templates..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none focus:border-[#EC4899]"
          />
        </div>
      </div>

      {/* Templates Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
          No templates match the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden flex flex-col hover:border-[#EC4899]/50 transition-colors"
            >
              <div className="relative h-44 bg-[var(--admin-surface-alt)] overflow-hidden">
                <img src={tpl.previewImage} alt={tpl.name} className="w-full h-full object-cover" />
                <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-bold">
                    {tpl.categoryGroup}
                  </span>
                  {tpl.isCustom && (
                    <span className="px-2 py-0.5 rounded-md bg-[#EC4899] text-white text-[10px] font-bold">
                      Custom
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3 text-xs">
                <div>
                  <h3 className="font-bold text-sm text-[var(--admin-text)]">{tpl.name}</h3>
                  <p className="text-[11px] text-[var(--admin-text-muted)] mt-1 line-clamp-2">{tpl.description}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {(tpl.blockTypes || []).slice(0, 4).map((bt, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] text-[var(--admin-text-muted)]"
                      >
                        {bt}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewTpl(tpl as any);
                        setPreviewDevice('desktop');
                      }}
                      title="Preview Template"
                      className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:text-[#EC4899] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    {canManageTemplates && (
                      <button
                        type="button"
                        onClick={() => handleDuplicateTemplate(tpl)}
                        title="Duplicate Template"
                        className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {tpl.isCustom && canManageTemplates && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCustomTpl(tpl as CustomLandingTemplate);
                            setNewTplName(tpl.name);
                            setNewTplCategory(tpl.category);
                            setNewTplDesc(tpl.description);
                            setSaveFromPageOpen(true);
                          }}
                          title="Edit Custom Template"
                          className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleArchiveCustom(tpl as CustomLandingTemplate)}
                          title={tpl.isArchived ? 'Restore Template' : 'Archive Template'}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] cursor-pointer"
                        >
                          {tpl.isArchived ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(tpl as CustomLandingTemplate)}
                          title="Delete Custom Template"
                          className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleUseTemplate(tpl)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Use Template</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Template Preview Modal */}
      {previewTpl && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setPreviewTpl(null)}>
          <div
            className="w-full max-w-4xl max-h-[90vh] rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)]">{previewTpl.name}</h3>
                <div className="text-[11px] text-[var(--admin-text-muted)]">{previewTpl.layoutStructure}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    previewDevice === 'desktop' ? 'bg-[#EC4899] text-white border-[#EC4899]' : 'border-[var(--admin-border)] text-[var(--admin-text)]'
                  }`}
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    previewDevice === 'mobile' ? 'bg-[#EC4899] text-white border-[#EC4899]' : 'border-[var(--admin-border)] text-[var(--admin-text)]'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => setPreviewTpl(null)} className="p-1.5 text-[var(--admin-text-muted)] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-[var(--admin-surface-alt)] flex justify-center">
              <div
                className={`bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden shadow-lg transition-all ${
                  previewDevice === 'mobile' ? 'w-[375px]' : 'w-full'
                }`}
              >
                <img src={previewTpl.previewImage} alt={previewTpl.name} className="w-full h-56 object-cover" />
                <div className="p-5 space-y-3 text-xs">
                  <div className="font-bold text-base text-[var(--admin-text)]">{previewTpl.name}</div>
                  <p className="text-[var(--admin-text-muted)]">{previewTpl.description}</p>
                  <div className="space-y-1.5 pt-2">
                    <div className="text-[11px] font-bold text-[var(--admin-text)] uppercase">Included Sections</div>
                    {(previewTpl.blockTypes || []).map((bt, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
                        <span className="font-semibold text-[var(--admin-text)]">{bt}</span>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-[var(--admin-border)] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewTpl(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = previewTpl;
                  setPreviewTpl(null);
                  handleUseTemplate(chosen);
                }}
                className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white text-xs font-bold cursor-pointer"
              >
                Use Template in Page Builder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save Page / Edit Custom Template Modal */}
      {saveFromPageOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setSaveFromPageOpen(false)}>
          <form
            onSubmit={handleSaveExistingPageAsTemplate}
            className="max-w-md w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {editingCustomTpl ? 'Edit Custom Template' : 'Save Existing Page as Template'}
              </h3>
              <button type="button" onClick={() => setSaveFromPageOpen(false)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {!editingCustomTpl && (
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Source Landing Page</label>
                <select
                  value={selectedSourcePageId}
                  onChange={(e) => setSelectedSourcePageId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {landings.filter((l) => !l.deletedAt).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.blocks?.length || 0} sections)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Template Name *</label>
              <input
                required
                type="text"
                value={newTplName}
                onChange={(e) => setNewTplName(e.target.value)}
                placeholder="e.g. Festive Velvet Funnel Template"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Category</label>
              <select
                value={newTplCategory}
                onChange={(e) => setNewTplCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="Fashion">Fashion</option>
                <option value="Single Product">Product Landing</option>
                <option value="Collection">Collection</option>
                <option value="Campaign">Campaign</option>
                <option value="Promotional">Promotional</option>
                <option value="Seasonal">Seasonal</option>
                <option value="Custom">Custom</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Description</label>
              <textarea
                rows={3}
                value={newTplDesc}
                onChange={(e) => setNewTplDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSaveFromPageOpen(false)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white font-bold cursor-pointer"
              >
                {editingCustomTpl ? 'Save Changes' : 'Save Template'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Custom Template Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setDeleteTarget(null)}>
          <div className="max-w-md w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Delete Custom Template?</h3>
            <p className="text-[var(--admin-text-muted)]">
              Are you sure you want to delete <strong>"{deleteTarget.name}"</strong>? Existing landing pages built from this template will remain completely intact.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteTemplate?.(deleteTarget.id);
                  toastManager.show('info', `Deleted template "${deleteTarget.name}".`);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
              >
                Delete Template
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
