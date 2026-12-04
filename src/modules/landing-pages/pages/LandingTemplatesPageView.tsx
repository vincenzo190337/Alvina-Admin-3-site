import React, { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Edit3,
  Eye,
  Image as ImageIcon,
  LayoutTemplate,
  Monitor,
  Plus,
  RotateCcw,
  Search,
  Smartphone,
  Sparkles,
  Star,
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
import { GalleryImageField } from '../../../components/media/GalleryImageField';
import { toastManager } from '../../../services/notifications/toastManager';

// Strict 6 Template Categories ONLY
export type ExactTemplateCategory =
  | 'Fashion / Boutique'
  | 'Dress Collection'
  | 'Skincare'
  | 'Beauty Parlour'
  | 'Offers & Discounts'
  | 'Lead Generation';

const EXACT_TEMPLATE_CATEGORIES: ExactTemplateCategory[] = [
  'Fashion / Boutique',
  'Dress Collection',
  'Skincare',
  'Beauty Parlour',
  'Offers & Discounts',
  'Lead Generation',
];

const V2_DOMAIN_TEMPLATES: Array<
  Omit<LandingTemplate, 'category'> & { category: string; exactCategory: ExactTemplateCategory; websiteSection: NonNullable<LandingPage['websiteSection']> }
> = [
  {
    id: 'skincare-glow-ritual',
    name: 'Skincare Glow Ritual',
    category: 'Skincare',
    exactCategory: 'Skincare',
    websiteSection: 'Skincare',
    layoutStructure: 'Skincare Hero + Benefits + Skincare Product Grid + Testimonials + Express COD',
    description: 'Dedicated skincare product showcase highlighting ingredients, glow routine, and verified skin reviews.',
    conversionRate: '—',
    rating: 5,
    lastUpdated: '2026',
    tier: 'Free',
    featuredProductCategory: 'Skincare',
    previewImage: '',
    badges: ['Skincare'],
    blockTypes: ['Hero Banner', 'Benefits and Features', 'Featured Products', 'Testimonials', 'Lead Form'],
  },
  {
    id: 'beauty-parlour-bridal',
    name: 'Beauty Parlour & Bridal Studio',
    category: 'Beauty Parlour',
    exactCategory: 'Beauty Parlour',
    websiteSection: 'Beauty Parlour',
    layoutStructure: 'Parlour Hero + Beauty Services Menu + Booking CTA + Location Info + Testimonials',
    description: 'Service booking landing page for bridal makeup, facials, and salon packages with appointment capture.',
    conversionRate: '—',
    rating: 5,
    lastUpdated: '2026',
    tier: 'Free',
    featuredProductCategory: 'Beauty Parlour',
    previewImage: '',
    badges: ['Beauty Parlour'],
    blockTypes: ['Hero Banner', 'Beauty Services', 'Appointment Booking CTA', 'Testimonials', 'Location Information'],
  },
];

function mapToExactTemplateCategory(cat: string): ExactTemplateCategory {
  const lower = String(cat || '').toLowerCase();
  if (lower.includes('beauty') || lower.includes('parlour') || lower.includes('salon')) return 'Beauty Parlour';
  if (lower.includes('skincare') || lower.includes('skin')) return 'Skincare';
  if (
    lower.includes('offer') ||
    lower.includes('discount') ||
    lower.includes('flash') ||
    lower.includes('clearance') ||
    lower.includes('promo')
  ) {
    return 'Offers & Discounts';
  }
  if (lower.includes('lead') || lower.includes('newsletter')) return 'Lead Generation';
  if (
    lower.includes('dress') ||
    lower.includes('kurti') ||
    lower.includes('anarkali') ||
    lower.includes('angarkha') ||
    lower.includes('cotton') ||
    lower.includes('collection') ||
    lower.includes('arrivals') ||
    lower.includes('sellers')
  ) {
    return 'Dress Collection';
  }
  return 'Fashion / Boutique';
}

function sectionFromTemplateCategory(cat: ExactTemplateCategory): NonNullable<LandingPage['websiteSection']> {
  if (cat === 'Skincare') return 'Skincare';
  if (cat === 'Beauty Parlour') return 'Beauty Parlour';
  if (cat === 'Fashion / Boutique' || cat === 'Dress Collection') return 'Dress';
  return 'General';
}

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

  const [activeFilter, setActiveFilter] = useState<'All' | ExactTemplateCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  // Persist default starter ID locally if user marks a starter as default
  const [defaultTemplateId, setDefaultTemplateId] = useState<string>(() => {
    const customDef = customTemplates.find((t) => t.isDefault);
    if (customDef) return customDef.id;
    try {
      return localStorage.getItem('alvina_default_landing_template_id') || '';
    } catch {
      return '';
    }
  });

  // Preview Modal
  const [previewTpl, setPreviewTpl] = useState<any | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  // Create / Edit Custom Template Modal
  const [saveFromPageOpen, setSaveFromPageOpen] = useState(false);
  const [selectedSourcePageId, setSelectedSourcePageId] = useState<number>(landings[0]?.id || 0);
  const [newTplName, setNewTplName] = useState('');
  const [newTplCategory, setNewTplCategory] = useState<ExactTemplateCategory>('Fashion / Boutique');
  const [newTplDesc, setNewTplDesc] = useState('');
  const [newTplImage, setNewTplImage] = useState('');
  const [editingCustomTpl, setEditingCustomTpl] = useState<CustomLandingTemplate | null>(null);

  // Delete Confirm Modal
  const [deleteTarget, setDeleteTarget] = useState<CustomLandingTemplate | null>(null);

  const combinedTemplates = useMemo(() => {
    const customList = customTemplates.map((c) => ({
      ...c,
      isCustom: true,
      exactCategory: mapToExactTemplateCategory(c.category),
      isDefaultEffective: Boolean(c.isDefault || c.id === defaultTemplateId),
    }));
    const starterList = [...V2_DOMAIN_TEMPLATES, ...STARTER_TEMPLATES].map((s: any) => ({
      ...s,
      isCustom: false,
      isArchived: false,
      exactCategory: s.exactCategory || mapToExactTemplateCategory(s.category),
      isDefaultEffective: s.id === defaultTemplateId,
    }));
    return [...customList, ...starterList];
  }, [customTemplates, defaultTemplateId]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedTemplates.filter((t) => {
      if (!showArchived && t.isArchived) return false;
      if (showArchived && !t.isArchived) return false;
      if (activeFilter !== 'All' && t.exactCategory !== activeFilter) return false;
      if (q) {
        return (
          t.name.toLowerCase().includes(q) ||
          t.exactCategory.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [combinedTemplates, showArchived, activeFilter, searchQuery]);

  const handleSetDefault = async (tpl: any) => {
    if (!canManageTemplates) {
      toastManager.show('error', isBn ? 'টেমপ্লেট ব্যবস্থাপনার অনুমতি নেই।' : 'Permission denied.');
      return;
    }
    setDefaultTemplateId(tpl.id);
    try {
      localStorage.setItem('alvina_default_landing_template_id', tpl.id);
    } catch {
      // ignore
    }
    if (onSaveTemplate) {
      for (const ct of customTemplates) {
        if (ct.id === tpl.id && !ct.isDefault) {
          await onSaveTemplate({ ...ct, isDefault: true });
        } else if (ct.id !== tpl.id && ct.isDefault) {
          await onSaveTemplate({ ...ct, isDefault: false });
        }
      }
    }
    toastManager.show('success', isBn ? 'ডিফল্ট টেমপ্লেট নির্ধারিত হয়েছে।' : `"${tpl.name}" set as Default Template.`);
  };

  const handleUseTemplate = (tpl: any) => {
    if (!canCreate) {
      toastManager.show('error', isBn ? 'নতুন পেজ তৈরির অনুমতি নেই।' : 'Permission denied.');
      return;
    }
    const exactCat: ExactTemplateCategory = tpl.exactCategory || mapToExactTemplateCategory(tpl.category);
    const section = tpl.websiteSection || sectionFromTemplateCategory(exactCat);

    const blocks =
      Array.isArray(tpl.blocks) && tpl.blocks.length > 0
        ? tpl.blocks.map((b: any, i: number) => ({ ...b, id: `blk-tpl-${Date.now()}-${i}` }))
        : tpl.id === 'beauty-parlour-bridal'
        ? [
            {
              id: `blk-tpl-${Date.now()}-0`,
              type: 'hero_banner',
              title: 'Hero Banner',
              content: {
                badge: 'BEAUTY PARLOUR',
                headline: 'ALVINA Bridal & Beauty Lounge',
                subheadline: 'Reserve signature bridal makeovers, facials, and salon care packages.',
                buttonText: 'Book Appointment',
                buttonLink: '#booking',
                imageUrl: tpl.previewImage || '',
              },
              styles: { bgColor: '#FFFFFF', textColor: '#111827', paddingY: 32, textAlign: 'center' },
            },
            {
              id: `blk-tpl-${Date.now()}-1`,
              type: 'beauty_services',
              title: 'Beauty Services',
              content: { heading: 'Signature Salon Services', limit: 6 },
              styles: { bgColor: '#FFFFFF', textColor: '#111827', paddingY: 24, textAlign: 'left' },
            },
            {
              id: `blk-tpl-${Date.now()}-2`,
              type: 'appointment_booking_cta',
              title: 'Appointment Booking CTA',
              content: { heading: 'Reserve Your Slot Today', buttonText: 'Book Appointment', buttonLink: '#booking' },
              styles: { bgColor: '#FAF5FF', textColor: '#111827', paddingY: 24, textAlign: 'center' },
            },
          ]
        : buildBlocksForTemplate(tpl, products, lang);

    const baseSlug = toSafeSlug(tpl.name);
    const newLanding: LandingPage = {
      id: Date.now(),
      name: `${tpl.name}`,
      pageTitle: tpl.name,
      slug: `${baseSlug}-${Math.floor(10 + Math.random() * 89)}`,
      merchantId: null,
      offer: tpl.badges?.[0] || exactCat,
      status: 'Draft',
      isVerified: true,
      documents: [],
      pageCategory:
        section === 'Beauty Parlour'
          ? 'Beauty Parlour'
          : section === 'Skincare'
          ? 'Skincare'
          : exactCat === 'Offers & Discounts'
          ? 'Offers'
          : exactCat === 'Lead Generation'
          ? 'Lead Generation'
          : 'Dress',
      websiteSection: section,
      renderMode: 'builder',
      draftPreviewToken: `prv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      templateId: tpl.id,
      templateName: tpl.name,
      thumbnail: tpl.previewImage || undefined,
      campaign: exactCat,
      blocks,
      lazyLoadImages: true,
      seoTitle: `${tpl.name} | ALVINA`,
      seoDescription: tpl.description,
      createdBy: userName,
      createdAt: new Date().toISOString().slice(0, 10),
      updatedBy: userName,
      updatedAt: new Date().toISOString().slice(0, 10),
      version: 1,
    };
    onSaveLanding(newLanding);
    toastManager.show('success', isBn ? 'টেমপ্লেট থেকে নতুন ড্রাফট পেজ তৈরি হয়েছে।' : `Created Draft "${newLanding.name}".`);
    onOpenBuilder(newLanding);
  };

  const handleDuplicateTemplate = async (tpl: any) => {
    if (!canManageTemplates || !onSaveTemplate) {
      toastManager.show('error', isBn ? 'অনুমতি নেই।' : 'Permission denied.');
      return;
    }
    const exactCat: ExactTemplateCategory = tpl.exactCategory || mapToExactTemplateCategory(tpl.category);
    const copy: CustomLandingTemplate = {
      id: `custom-tpl-${Date.now()}`,
      name: `${tpl.name} (Copy)`,
      category: exactCat,
      layoutStructure: tpl.layoutStructure || 'Reusable Landing Layout',
      description: tpl.description || '',
      conversionRate: '—',
      rating: 5,
      lastUpdated: new Date().toISOString().slice(0, 10),
      tier: 'Free',
      featuredProductCategory: tpl.featuredProductCategory || 'All',
      previewImage: tpl.previewImage || '',
      badges: [exactCat],
      blockTypes: tpl.blockTypes || ['Hero Banner', 'Product Grid'],
      blocks: Array.isArray(tpl.blocks) ? tpl.blocks : buildBlocksForTemplate(tpl, products, lang),
      createdBy: userName,
      isCustom: true,
      isDefault: false,
      createdAt: new Date().toISOString(),
    };
    await onSaveTemplate(copy);
    toastManager.show('success', isBn ? 'টেমপ্লেট ডুপ্লিকেট হয়েছে।' : `Duplicated "${tpl.name}".`);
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
      layoutStructure: `${blocks.length || 0} Sections`,
      description: newTplDesc.trim() || sourcePage?.description || '',
      conversionRate: editingCustomTpl?.conversionRate || '—',
      rating: 5,
      lastUpdated: new Date().toISOString().slice(0, 10),
      tier: 'Free',
      featuredProductCategory: sourcePage?.websiteSection || 'General',
      previewImage: newTplImage || sourcePage?.thumbnail || '',
      badges: [newTplCategory],
      blockTypes: blocks.map((b: any) => b.title || b.type),
      blocks: editingCustomTpl?.blocks || blocks,
      createdBy: userName,
      isCustom: true,
      isDefault: editingCustomTpl?.isDefault || false,
      createdAt: editingCustomTpl?.createdAt || new Date().toISOString(),
    };
    await onSaveTemplate(custom);
    toastManager.show('success', isBn ? 'টেমপ্লেট সংরক্ষিত হয়েছে।' : `Saved "${custom.name}".`);
    setSaveFromPageOpen(false);
    setEditingCustomTpl(null);
    setNewTplName('');
    setNewTplDesc('');
    setNewTplImage('');
  };

  const handleToggleArchiveCustom = async (tpl: CustomLandingTemplate) => {
    if (!canManageTemplates || !onSaveTemplate) return;
    await onSaveTemplate({
      ...tpl,
      isArchived: !tpl.isArchived,
      archivedAt: !tpl.isArchived ? new Date().toISOString() : undefined,
      lastUpdated: new Date().toISOString().slice(0, 10),
    });
    toastManager.show('info', tpl.isArchived ? (isBn ? 'রিস্টোর হয়েছে।' : 'Restored.') : isBn ? 'আর্কাইভ হয়েছে।' : 'Archived.');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#A085AB]/15 text-[#A085AB] flex items-center justify-center">
              <LayoutTemplate className="w-5 h-5" />
            </span>
            <span>{isBn ? 'ল্যান্ডিং পেজ টেমপ্লেট' : 'Landing Page Templates'}</span>
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? '৬টি নির্দিষ্ট ক্যাটাগরি থেকে টেমপ্লেট বাছাই করুন, ডিফল্ট সেট করুন অথবা নতুন কাস্টম টেমপ্লেট সংরক্ষণ করুন।'
              : 'Choose across 6 structured template categories, set a default template, or save any page as a reusable template.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
              showArchived
                ? 'bg-[#A085AB]/15 border-[#A085AB] text-[#A085AB]'
                : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)]'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>
              {showArchived
                ? isBn
                  ? 'সক্রিয় টেমপ্লেট'
                  : 'Active Templates'
                : `${isBn ? 'আর্কাইভড' : 'Archived'} (${customTemplates.filter((c) => c.isArchived).length})`}
            </span>
          </button>
          {canManageTemplates && (
            <button
              type="button"
              onClick={() => {
                setEditingCustomTpl(null);
                setNewTplName('');
                setNewTplCategory('Fashion / Boutique');
                setNewTplDesc('');
                setNewTplImage('');
                setSaveFromPageOpen(true);
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'পেজ থেকে টেমপ্লেট সংরক্ষণ' : 'Save Page as Template'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Strict 6 Categories + Search */}
      <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['All', ...EXACT_TEMPLATE_CATEGORIES] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveFilter(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer border transition-colors ${
                activeFilter === tab
                  ? 'bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white border-[#A085AB]'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border-[var(--admin-border)]'
              }`}
            >
              {tab === 'All' ? (isBn ? 'সব' : 'All') : tab}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isBn ? 'টেমপ্লেট খুঁজুন...' : 'Search templates...'}
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none focus:border-[#A085AB]"
          />
        </div>
      </div>

      {/* Templates Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
          {isBn ? 'এই ফিল্টারে কোনো টেমপ্লেট পাওয়া যায়নি।' : 'No templates match the current filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden flex flex-col hover:border-[#A085AB] transition-colors"
            >
              <div className="relative h-44 bg-[var(--admin-surface-alt)] overflow-hidden flex items-center justify-center">
                {tpl.previewImage ? (
                  <img
                    src={tpl.previewImage}
                    alt={tpl.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-[var(--admin-text-muted)]">
                    <ImageIcon className="w-8 h-8 opacity-40" />
                    <span className="text-[11px] font-semibold">{tpl.exactCategory}</span>
                  </div>
                )}
                <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-black/70 text-white keep-white text-[10px] font-bold">
                    {tpl.exactCategory}
                  </span>
                  {tpl.isCustom && (
                    <span className="px-2 py-0.5 rounded-md bg-[#A085AB] text-white keep-white text-[10px] font-bold">
                      {isBn ? 'কাস্টম' : 'Custom'}
                    </span>
                  )}
                  {tpl.isDefaultEffective && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white keep-white text-[10px] font-bold inline-flex items-center gap-1">
                      <Star className="w-2.5 h-2.5" />
                      {isBn ? 'ডিফল্ট' : 'Default'}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3 text-xs">
                <div>
                  <h3 className="font-bold text-sm text-[var(--admin-text)]">{tpl.name}</h3>
                  <p className="text-[11px] text-[var(--admin-text-muted)] mt-1 line-clamp-2">{tpl.description}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {(tpl.blockTypes || []).slice(0, 4).map((bt: string, idx: number) => (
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
                        setPreviewTpl(tpl);
                        setPreviewDevice('desktop');
                      }}
                      title={isBn ? 'প্রিভিউ' : 'Preview'}
                      className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:border-[#A085AB] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    {canManageTemplates && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSetDefault(tpl)}
                          title={isBn ? 'ডিফল্ট সেট করুন' : 'Set as Default Template'}
                          className={`p-1.5 rounded-lg border cursor-pointer ${
                            tpl.isDefaultEffective
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600'
                              : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)] hover:border-[#A085AB]'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateTemplate(tpl)}
                          title={isBn ? 'ডুপ্লিকেট' : 'Duplicate'}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    {tpl.isCustom && canManageTemplates && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCustomTpl(tpl as CustomLandingTemplate);
                            setNewTplName(tpl.name);
                            setNewTplCategory(tpl.exactCategory);
                            setNewTplDesc(tpl.description);
                            setNewTplImage(tpl.previewImage || '');
                            setSaveFromPageOpen(true);
                          }}
                          title={isBn ? 'এডিট' : 'Edit'}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleArchiveCustom(tpl as CustomLandingTemplate)}
                          title={tpl.isArchived ? (isBn ? 'রিস্টোর' : 'Restore') : isBn ? 'আর্কাইভ' : 'Archive'}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] cursor-pointer"
                        >
                          {tpl.isArchived ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(tpl as CustomLandingTemplate)}
                          title={isBn ? 'মুছুন' : 'Delete'}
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
                    className="px-3.5 py-1.5 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isBn ? 'ব্যবহার করুন' : 'Use Template'}</span>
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
                    previewDevice === 'desktop' ? 'bg-[#A085AB] text-white keep-white border-[#A085AB]' : 'border-[var(--admin-border)] text-[var(--admin-text)]'
                  }`}
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    previewDevice === 'mobile' ? 'bg-[#A085AB] text-white keep-white border-[#A085AB]' : 'border-[var(--admin-border)] text-[var(--admin-text)]'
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
                {previewTpl.previewImage && (
                  <img src={previewTpl.previewImage} alt={previewTpl.name} className="w-full h-56 object-cover" />
                )}
                <div className="p-5 space-y-3 text-xs">
                  <div className="font-bold text-base text-[var(--admin-text)]">{previewTpl.name}</div>
                  <p className="text-[var(--admin-text-muted)]">{previewTpl.description}</p>
                  <div className="space-y-1.5 pt-2">
                    <div className="text-[11px] font-bold text-[var(--admin-text)] uppercase">
                      {isBn ? 'অন্তর্ভুক্ত সেকশন' : 'Included Sections'}
                    </div>
                    {(previewTpl.blockTypes || []).map((bt: string, idx: number) => (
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
                {isBn ? 'বন্ধ' : 'Close'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = previewTpl;
                  setPreviewTpl(null);
                  handleUseTemplate(chosen);
                }}
                className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white text-xs font-bold cursor-pointer transition-colors"
              >
                {isBn ? 'বিল্ডারে ব্যবহার করুন' : 'Use Template in Builder'}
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
            className="max-w-md w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {editingCustomTpl
                  ? isBn
                    ? 'কাস্টম টেমপ্লেট এডিট'
                    : 'Edit Custom Template'
                  : isBn
                  ? 'বিদ্যমান পেজ থেকে টেমপ্লেট সংরক্ষণ'
                  : 'Save Page as Template'}
              </h3>
              <button type="button" onClick={() => setSaveFromPageOpen(false)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {!editingCustomTpl && (
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'উৎস ল্যান্ডিং পেজ' : 'Source Landing Page'}
                </label>
                <select
                  value={selectedSourcePageId}
                  onChange={(e) => setSelectedSourcePageId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {landings.filter((l) => !l.deletedAt).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.blocks?.length || 0})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'টেমপ্লেটের নাম *' : 'Template Name *'}
              </label>
              <input
                required
                type="text"
                value={newTplName}
                onChange={(e) => setNewTplName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ক্যাটাগরি' : 'Category'}
              </label>
              <select
                value={newTplCategory}
                onChange={(e) => setNewTplCategory(e.target.value as ExactTemplateCategory)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                {EXACT_TEMPLATE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <GalleryImageField
              label={isBn ? 'প্রিভিউ ছবি' : 'Preview Image'}
              value={newTplImage}
              onChange={setNewTplImage}
              folder="Landing Pages"
              lang={lang}
            />

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'বিবরণ' : 'Description'}
              </label>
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
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer transition-colors"
              >
                {isBn ? 'সংরক্ষণ করুন' : 'Save Template'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Custom Template Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setDeleteTarget(null)}>
          <div className="max-w-md w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'কাস্টম টেমপ্লেট মুছবেন?' : 'Delete Custom Template?'}
            </h3>
            <p className="text-[var(--admin-text-muted)]">
              {isBn
                ? `"${deleteTarget.name}" মুছে ফেলা হবে। এটি দিয়ে তৈরি পেজ অক্ষত থাকবে।`
                : `Delete "${deleteTarget.name}"? Existing landing pages built from it remain intact.`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteTemplate?.(deleteTarget.id);
                  toastManager.show('info', isBn ? 'টেমপ্লেট মুছে ফেলা হয়েছে।' : `Deleted "${deleteTarget.name}".`);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white keep-white font-bold cursor-pointer"
              >
                {isBn ? 'মুছুন' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
