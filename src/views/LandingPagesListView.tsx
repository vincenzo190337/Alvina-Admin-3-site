import React, { useEffect, useMemo, useState } from 'react';
import { toastManager } from '../services/notifications/toastManager';
import {
  Layers,
  Plus,
  Copy,
  Check,
  Edit3,
  TrendingUp,
  Eye,
  FileText,
  BarChart2,
  Users,
  Settings,
  Clock,
  Sparkles,
  ArrowRight,
  Download,
  CheckCircle2,
  ShoppingCart,
  Trash2,
  Search,
  Calendar,
  Archive,
  Send,
  Globe,
  RotateCcw,
  AlertTriangle,
  Phone,
  Mail,
  MessageSquare,
  Monitor,
  Smartphone,
  Tablet,
  UserCheck,
  X,
  ExternalLink,
  Filter,
} from 'lucide-react';
import { LandingPage, Merchant, Product, Order, StaffMember, Language, ContentPublishStatus } from '../types';
import { sounds } from '../utils/soundEffects';
import { STARTER_TEMPLATES, buildBlocksForTemplate } from './LandingTemplatesGalleryView';
import { permissionService } from '../services/permissions/permissionsService';
import {
  WORKFLOW_STATUSES,
  normalizeWorkflowStatus,
  validateBeforePublish,
  buildPreviewUrl,
  recordStructuredVersion,
} from '../services/publishing/publishingService';
import { sanitizeHtml } from '../services/security/securityService';

export type LandingModuleTab = 'all' | 'create' | 'settings' | 'leads' | 'analytics' | 'history';

export interface LandingLeadRecord {
  id: string;
  leadCode: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  landingPageId?: number;
  pageName: string;
  pageSlug: string;
  campaign: string;
  submissionDate: string;
  assignedStaff: string;
  status: 'New' | 'Contacted' | 'Qualified' | 'Converted' | 'Spam';
  productId?: number | null;
  productName: string;
  price: number;
  notes: string[];
  isCustomerConverted?: boolean;
}

export interface LandingHistoryRecord {
  id: string;
  landingId: number;
  pageName: string;
  pageSlug: string;
  version: string;
  changedBy: string;
  changeDate: string;
  publishedBy: string;
  previousVersionSummary: string;
  currentVersionSummary: string;
  snapshot: Partial<LandingPage>;
}

interface LandingPagesListViewProps {
  initialView?: LandingModuleTab;
  landings: LandingPage[];
  merchants: Merchant[];
  products: Product[];
  staff?: StaffMember[];
  onSaveLanding: (landing: LandingPage) => void;
  onDeleteLanding: (landingId: number) => void;
  onOpenBuilder: (landing: LandingPage) => void;
  onSaveOrder?: (order: Order) => void;
  onNavigate?: (pageId: string) => void;
  userRole?: string;
  lang?: Language;
}

const STORAGE_LEADS_KEY = 'alvina_landing_leads_v2';
const STORAGE_HISTORY_KEY = 'alvina_landing_history_v2';

const DEFAULT_LEADS: LandingLeadRecord[] = [
  {
    id: 'lead-101',
    leadCode: 'LD-1041',
    name: 'নাসরিন সুলতানা',
    phone: '01712998877',
    email: 'nasrin.sultana@example.com',
    city: 'Dhaka',
    pageName: 'Eid Special Collection 2026',
    pageSlug: 'eid-special-offer',
    campaign: 'Eid Mega 2026',
    submissionDate: '2026-11-12 12:40 PM',
    assignedStaff: 'Fatema Akter',
    status: 'New',
    productName: 'Luxury Organza Embroidered Three Piece',
    price: 3850,
    notes: ['কাস্টমার ফোন রিসিভ করেননি, হোয়াটসঅ্যাপে ছবি পাঠানো হয়েছে।'],
  },
  {
    id: 'lead-102',
    leadCode: 'LD-1042',
    name: 'রুমানা রশিদ',
    phone: '01899123456',
    email: 'rumana.rashid@example.com',
    city: 'Chattogram',
    pageName: 'Eid Special Collection 2026',
    pageSlug: 'eid-special-offer',
    campaign: 'Eid Mega 2026',
    submissionDate: '2026-11-12 10:15 AM',
    assignedStaff: 'Sales Coordinator Desk',
    status: 'Contacted',
    productName: 'Emerald Festive Silk Co-ord Set',
    price: 4200,
    notes: ['সাইজ ৪২ চাচ্ছেন, ডেলিভারি চার্জ কনফার্ম করা হয়েছে।'],
  },
  {
    id: 'lead-103',
    leadCode: 'LD-1043',
    name: 'তানজিলা খানম',
    phone: '01955443322',
    email: 'tanjila.k@example.com',
    city: 'Sylhet',
    pageName: 'Ramadan Modest Fashion',
    pageSlug: 'ramadan-abaya',
    campaign: 'Ramadan Modest',
    submissionDate: '2026-11-11 08:20 PM',
    assignedStaff: 'Unassigned',
    status: 'Qualified',
    productName: 'Royal Flared Anarkali Festive Gown',
    price: 5900,
    notes: ['প্রাইস কনফার্ম করেছেন, ক্যাশ অন ডেলিভারিতে অর্ডার কনভার্টের অপেক্ষায়।'],
  },
  {
    id: 'lead-104',
    leadCode: 'LD-1044',
    name: 'নাসরিন সুলতানা (Duplicate Entry)',
    phone: '01712998877',
    email: 'nasrin.sultana@example.com',
    city: 'Dhaka',
    pageName: 'Seasonal Clearance Mega Sale',
    pageSlug: 'seasonal-clearance',
    campaign: 'Winter Clearance',
    submissionDate: '2026-11-12 12:42 PM',
    assignedStaff: 'Unassigned',
    status: 'New',
    productName: 'Pastel Floral Pure Cotton Kurti',
    price: 1650,
    notes: ['২ মিনিটের ব্যবধানে দ্বিতীয়বার ফর্ম সাবমিট করেছেন।'],
  },
  {
    id: 'lead-105',
    leadCode: 'LD-1045',
    name: 'Test Bot 999',
    phone: '0000000',
    email: 'spam@temp.invalid',
    city: 'Unknown',
    pageName: 'Eid Special Collection 2026',
    pageSlug: 'eid-special-offer',
    campaign: 'Eid Mega 2026',
    submissionDate: '2026-11-10 03:11 AM',
    assignedStaff: 'Unassigned',
    status: 'Spam',
    productName: 'Luxury Organza Embroidered Three Piece',
    price: 3850,
    notes: ['অটোমেটেড স্প্যাম ফিল্টার দ্বারা চিহ্নিত।'],
  },
];

const DEFAULT_HISTORY: LandingHistoryRecord[] = [
  {
    id: 'hist-1',
    landingId: 1,
    pageName: 'Eid Special Luxury Collection',
    pageSlug: 'eid-special-offer',
    version: 'v2.4',
    changedBy: 'Alvina Admin',
    changeDate: '2026-11-12 04:15 PM',
    publishedBy: 'Alvina Admin',
    previousVersionSummary: 'v2.3 — Hero CTA + 3-Col Grid',
    currentVersionSummary: 'v2.4 — Added Countdown Timer + Live 4-Col Shared DB Grid',
    snapshot: {
      name: 'Eid Special Luxury Collection',
      slug: 'eid-special-offer',
      offer: 'Flat 20% Off + Free Delivery',
      status: 'Published',
      campaign: 'Eid Mega 2026',
      seoTitle: 'Eid Special Luxury Collection 2026 | ALVINA',
      seoDescription: 'Exclusive Eid Three-Piece, Anarkali & Kurti collection with instant Cash on Delivery.',
    },
  },
  {
    id: 'hist-2',
    landingId: 1,
    pageName: 'Eid Special Luxury Collection',
    pageSlug: 'eid-special-offer',
    version: 'v2.3',
    changedBy: 'CMS Manager Desk',
    changeDate: '2026-11-10 11:30 AM',
    publishedBy: 'Alvina Admin',
    previousVersionSummary: 'v2.2 — Initial Template Draft',
    currentVersionSummary: 'v2.3 — Updated SEO Title, OG Image & COD Shipping Rules',
    snapshot: {
      name: 'Eid Special Collection (Pre-Launch)',
      slug: 'eid-special-offer',
      offer: 'Early Bird 15% Off',
      status: 'Draft',
      campaign: 'Eid Pre-Launch',
      seoTitle: 'Eid Pre-Launch Collection | ALVINA',
      seoDescription: 'Pre-book ALVINA Eid luxury outfits.',
    },
  },
  {
    id: 'hist-3',
    landingId: 2,
    pageName: 'Ramadan Modest Abaya Funnel',
    pageSlug: 'ramadan-abaya',
    version: 'v1.5',
    changedBy: 'Fatema Akter',
    changeDate: '2026-11-09 07:45 PM',
    publishedBy: 'Alvina Admin',
    previousVersionSummary: 'v1.4 — Static Size Table',
    currentVersionSummary: 'v1.5 — Synced Sizes 36–56 & Live Warehouse Stock',
    snapshot: {
      name: 'Ramadan Modest Abaya Funnel',
      slug: 'ramadan-abaya',
      offer: 'Free Hijab with Abaya',
      status: 'Published',
      campaign: 'Ramadan Modest',
      seoTitle: 'Dubai Abaya & Modest Collection | ALVINA',
      seoDescription: 'Shop modest Dubai cherry and nida abayas online in Bangladesh.',
    },
  },
];

const MEDIA_PRESET_IMAGES = [
  { label: 'Organza Three Piece', url: '/src/assets/images/fashion_organza_dress_1791729125639.jpg' },
  { label: 'Cotton Kurti', url: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg' },
  { label: 'Silk Co-Ord Set', url: '/src/assets/images/fashion_silk_coord_1791729152610.jpg' },
  { label: 'Anarkali Gown', url: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg' },
];

export const LandingPagesListView: React.FC<LandingPagesListViewProps> = ({
  initialView = 'all',
  landings,
  merchants,
  products,
  staff = [],
  onSaveLanding,
  onDeleteLanding,
  onOpenBuilder,
  onSaveOrder,
  onNavigate,
  userRole = 'Admin',
  lang = 'en',
}) => {
  const isBn = lang === 'bn';

  const canCreatePage = permissionService.hasPermission(userRole, 'create_landing_pages');
  const canEditPage = permissionService.hasPermission(userRole, 'edit_landing_pages');
  const canPublishPage = permissionService.hasPermission(userRole, 'publish_landing_pages');
  const canRestoreVersion = permissionService.hasPermission(userRole, 'restore_previous_versions');
  const canDeletePage = permissionService.canPerformAction(userRole, 'delete');

  const [activeTab, setActiveTab] = useState<LandingModuleTab>(initialView);
  useEffect(() => {
    setActiveTab(initialView);
  }, [initialView]);

  // Toast feedback
  const showToast = (msg: string, isError = false) => {
    if (isError) {
      toastManager.error(msg);
    } else {
      toastManager.success(msg);
    }
  };

  // Leads state (persisted)
  const [leads, setLeads] = useState<LandingLeadRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LEADS_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_LEADS;
    } catch {
      return DEFAULT_LEADS;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LEADS_KEY, JSON.stringify(leads));
    } catch {}
  }, [leads]);

  // History state (persisted)
  const [historyList, setHistoryList] = useState<LandingHistoryRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_HISTORY_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_HISTORY;
    } catch {
      return DEFAULT_HISTORY;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(historyList));
    } catch {}
  }, [historyList]);

  const recordHistory = (
    page: LandingPage,
    prevSummary: string,
    currSummary: string,
    actor = 'Alvina Admin'
  ) => {
    const nextVersionNum = (historyList.filter((h) => h.landingId === page.id).length + 1).toFixed(1);
    const entry: LandingHistoryRecord = {
      id: `hist-${Date.now()}`,
      landingId: page.id,
      pageName: page.name,
      pageSlug: page.slug,
      version: `v${nextVersionNum}`,
      changedBy: actor,
      changeDate: new Date().toLocaleString('en-GB', { hour12: true }),
      publishedBy: page.status === 'Published' ? actor : '—',
      previousVersionSummary: prevSummary,
      currentVersionSummary: currSummary,
      snapshot: { ...page },
    };
    setHistoryList((prev) => [entry, ...prev]);
  };

  // Enrich landings with deterministic fallback metrics if not already set
  const extendedLandings = useMemo(() => {
    return landings.map((l, idx) => {
      const tpl = STARTER_TEMPLATES.find((t) => t.id === l.templateId || t.id === l.slug) || STARTER_TEMPLATES[idx % STARTER_TEMPLATES.length];
      const views = l.views ?? 1240 + idx * 840;
      const pageLeads = leads.filter((ld) => ld.pageSlug === l.slug).length || (l.leadsCount ?? 18 + idx * 9);
      const ordersCount = l.ordersCount ?? 58 + idx * 36;
      const revenue = l.revenue ?? ordersCount * (products[idx % Math.max(1, products.length)]?.price || 3650);
      const cvr = views > 0 ? ((ordersCount / views) * 100).toFixed(1) : '0.0';
      return {
        ...l,
        templateName: l.templateName || tpl.name,
        thumbnail: l.thumbnail || tpl.previewImage,
        campaign: l.campaign || (idx % 2 === 0 ? 'Eid Mega 2026' : 'Ramadan Modest'),
        pageType: l.pageType || 'Collection',
        views,
        leadsCount: pageLeads,
        ordersCount,
        revenue,
        conversionRate: `${cvr}%`,
        createdBy: l.createdBy || 'Alvina Admin',
        updatedAt: l.updatedAt || '2026-11-12',
      };
    });
  }, [landings, leads, products]);

  // Tab 1: All Landing Pages Filters & Modals
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ContentPublishStatus>('All');
  const [campaignFilter, setCampaignFilter] = useState('All');
  const [templateFilter, setTemplateFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState<'all' | '7d' | '30d'>('all');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [previewPage, setPreviewPage] = useState<(typeof extendedLandings)[0] | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [scheduleTarget, setScheduleTarget] = useState<LandingPage | null>(null);
  const [scheduleDatetime, setScheduleDatetime] = useState('2026-11-20T10:00');
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  const uniqueCampaigns = useMemo(
    () => Array.from(new Set(extendedLandings.map((l) => l.campaign).filter(Boolean))),
    [extendedLandings]
  );
  const uniqueTemplates = useMemo(
    () => Array.from(new Set(extendedLandings.map((l) => l.templateName).filter(Boolean))),
    [extendedLandings]
  );

  const filteredLandings = useMemo(() => {
    return extendedLandings.filter((l) => {
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.slug.toLowerCase().includes(q) ||
        (l.campaign || '').toLowerCase().includes(q) ||
        (l.templateName || '').toLowerCase().includes(q);

      const normalizedStatus = normalizeWorkflowStatus(l.status);
      const matchStatus = statusFilter === 'All' || normalizedStatus === statusFilter;
      const matchCampaign = campaignFilter === 'All' || l.campaign === campaignFilter;
      const matchTemplate = templateFilter === 'All' || l.templateName === templateFilter;
      const matchDate = dateFilter === 'all' || Boolean(l.updatedAt);

      return matchSearch && matchStatus && matchCampaign && matchTemplate && matchDate;
    });
  }, [extendedLandings, searchTerm, statusFilter, campaignFilter, templateFilter, dateFilter]);

  const handleCopyLink = (urlSlug: string) => {
    const fullUrl = `https://alvinadress.com/landing/${urlSlug}`;
    navigator.clipboard?.writeText(fullUrl);
    setCopiedSlug(urlSlug);
    sounds.playCashRegister();
    showToast(`লিংক কপি হয়েছে: /landing/${urlSlug}`);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  const handleDuplicatePage = (page: (typeof extendedLandings)[0]) => {
    if (!canCreatePage) {
      showToast(`Permission denied: ${userRole} cannot duplicate landing pages.`, true);
      return;
    }
    const cloned: LandingPage = {
      ...page,
      id: Date.now(),
      name: `${page.name} (Copy)`,
      slug: `${page.slug}-copy-${Math.floor(100 + Math.random() * 899)}`,
      status: 'Draft',
      views: 0,
      ordersCount: 0,
      revenue: 0,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveLanding(cloned);
    recordHistory(cloned, 'Cloned', `Duplicated from /landing/${page.slug}`, userRole);
    sounds.playCashRegister();
    showToast(`ডুপ্লিকেট তৈরি হয়েছে: ${cloned.name}`);
  };

  const handleTogglePublish = (page: LandingPage) => {
    if (!canPublishPage) {
      showToast(`Permission denied: ${userRole} cannot publish or unpublish landing pages.`, true);
      return;
    }
    const normalized = normalizeWorkflowStatus(page.status);
    const isPublished = normalized === 'Published';
    const nextStatus: LandingPage['status'] = isPublished ? 'Unpublished' : 'Published';

    if (nextStatus === 'Published') {
      const report = validateBeforePublish({
        entityType: 'landing',
        title: page.name,
        slug: page.slug,
        seoTitle: page.seoTitle || page.name,
        seoDescription: page.seoDescription || page.offer,
        blocks: Array.isArray(page.blocks) ? page.blocks : [],
        bodyText: page.offer || page.name,
        existingSlugs: landings.filter((x) => x.id !== page.id).map((x) => x.slug),
        products,
      });
      if (!report.canPublish) {
        const firstErr = report.checks.find((c) => !c.passed && c.severity === 'error');
        showToast(firstErr ? `Publish blocked: ${firstErr.detail}` : 'Pre-publish validation failed.', true);
        return;
      }
    }

    const updated: LandingPage = {
      ...page,
      status: nextStatus,
      lastPublishedAt: nextStatus === 'Published' ? new Date().toISOString() : page.lastPublishedAt,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveLanding(updated);
    recordHistory(updated, `Status: ${normalized}`, `Status changed to ${nextStatus}`, userRole);
    recordStructuredVersion({
      entityType: 'landing',
      entityId: String(updated.id),
      entityName: updated.name,
      slug: updated.slug,
      status: normalizeWorkflowStatus(updated.status),
      editorName: userRole,
      editorRole: userRole,
      summary: nextStatus === 'Published' ? 'Published from list view' : 'Moved to Unpublished',
      snapshot: updated,
    });
    sounds.playCashRegister();
    showToast(nextStatus === 'Published' ? `পাবলিশ সম্পন্ন: ${page.name}` : `আনপাবলিশ করা হয়েছে: ${page.name}`);
  };

  const handleArchivePage = (page: LandingPage) => {
    if (!canEditPage) {
      showToast(`Permission denied: ${userRole} cannot archive landing pages.`, true);
      return;
    }
    const nextStatus: LandingPage['status'] = page.status === 'Archived' ? 'Draft' : 'Archived';
    const updated: LandingPage = {
      ...page,
      status: nextStatus,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveLanding(updated);
    recordHistory(updated, `Status: ${page.status}`, `Moved to ${nextStatus}`, userRole);
    showToast(nextStatus === 'Archived' ? `আর্কাইভ করা হয়েছে: ${page.name}` : `আর্কাইভ থেকে রিস্টোর করা হয়েছে: ${page.name}`);
  };

  const handleConfirmSchedule = () => {
    if (!scheduleTarget) return;
    if (!canPublishPage) {
      showToast(`Permission denied: ${userRole} cannot schedule publication.`, true);
      return;
    }
    const updated: LandingPage = {
      ...scheduleTarget,
      status: 'Scheduled',
      scheduledAt: scheduleDatetime,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveLanding(updated);
    recordHistory(updated, `Status: ${scheduleTarget.status}`, `Scheduled for ${scheduleDatetime}`, userRole);
    setScheduleTarget(null);
    sounds.playCashRegister();
    showToast(`শিডিউল সেট হয়েছে: ${scheduleDatetime}`);
  };

  // Tab 2: Create Landing Page State (Method A Template / Method B Blank + Full Fields)
  const [createMethod, setCreateMethod] = useState<'template' | 'blank'>('template');
  const [selectedTplId, setSelectedTplId] = useState<string>(STARTER_TEMPLATES[0].id);
  const [tplSearch, setTplSearch] = useState('');
  const [createForm, setCreateForm] = useState({
    name: '',
    slug: '',
    pageType: 'Collection' as NonNullable<LandingPage['pageType']>,
    campaign: 'Eid Mega 2026',
    language: 'en' as 'bn' | 'en',
    seoTitle: '',
    seoDescription: '',
    status: 'Draft' as ContentPublishStatus,
    scheduledAt: '2026-11-20T10:00',
    offer: 'Flat 20% Off + Free Delivery',
  });

  const handleCreateLandingPage = (openInBuilderAfter: boolean) => {
    if (!canCreatePage) {
      showToast(`Permission denied: ${userRole} cannot create landing pages.`, true);
      return;
    }
    if (createForm.status === 'Published' && !canPublishPage) {
      showToast(`Permission denied: ${userRole} can only create Draft or In Review pages.`, true);
      return;
    }
    const tpl = STARTER_TEMPLATES.find((t) => t.id === selectedTplId);
    const blankTpl = STARTER_TEMPLATES.find((t) => t.id === 'custom-blank-layout') || STARTER_TEMPLATES[STARTER_TEMPLATES.length - 1];
    const finalName = sanitizeHtml(
      createForm.name.trim() || (createMethod === 'template' && tpl ? tpl.name : 'ALVINA Custom Landing Page'),
      false
    );
    const rawSlug = createForm.slug.trim() || finalName;
    const cleanSlug = rawSlug
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `landing-${Date.now()}`;

    const resolvedBlocks =
      createMethod === 'template' && tpl
        ? buildBlocksForTemplate(tpl, products, createForm.language)
        : buildBlocksForTemplate(blankTpl, products, createForm.language);

    const newPage: LandingPage = {
      id: Date.now(),
      name: finalName,
      slug: cleanSlug,
      merchantId: null,
      offer: sanitizeHtml(createForm.offer.trim() || tpl?.badges?.[0] || 'Exclusive Campaign Offer', false),
      status: createForm.status,
      isVerified: true,
      documents: [],
      templateId: createMethod === 'template' ? selectedTplId : 'custom-blank-layout',
      templateName: createMethod === 'template' ? tpl?.name || 'Starter Template' : 'Custom Blank Layout',
      thumbnail: createMethod === 'template' ? tpl?.previewImage : MEDIA_PRESET_IMAGES[0].url,
      campaign: createForm.campaign,
      pageType: createForm.pageType,
      language: createForm.language,
      blocks: resolvedBlocks,
      seoTitle: sanitizeHtml(createForm.seoTitle.trim() || `${finalName} | ALVINA`, false),
      seoDescription: sanitizeHtml(
        createForm.seoDescription.trim() || tpl?.description || 'ALVINA Women & Girls Fashion E-commerce Landing Page.',
        false
      ),
      canonicalUrl: `https://alvinadress.com/landing/${cleanSlug}`,
      ogImage: createMethod === 'template' ? tpl?.previewImage : MEDIA_PRESET_IMAGES[0].url,
      robotsIndex: 'index,follow',
      showHeader: true,
      showFooter: true,
      conversionEvent: 'Purchase',
      scheduledAt: createForm.status === 'Scheduled' ? createForm.scheduledAt : undefined,
      createdBy: userRole,
      version: 1,
      lastPublishedAt: createForm.status === 'Published' ? new Date().toISOString() : undefined,
      updatedAt: new Date().toISOString().slice(0, 10),
      views: 0,
      leadsCount: 0,
      ordersCount: 0,
      revenue: 0,
    };

    onSaveLanding(newPage);
    recordHistory(newPage, 'New Page', `Created via ${createMethod === 'template' ? newPage.templateName : 'Blank Canvas'}`, userRole);
    sounds.playCashRegister();
    showToast(`নতুন ল্যান্ডিং পেজ তৈরি হয়েছে: ${newPage.name}`);
    setCreateForm({
      name: '',
      slug: '',
      pageType: 'Collection',
      campaign: 'Eid Mega 2026',
      language: 'en',
      seoTitle: '',
      seoDescription: '',
      status: 'Draft',
      scheduledAt: '2026-11-20T10:00',
      offer: 'Flat 20% Off + Free Delivery',
    });

    if (openInBuilderAfter) {
      onOpenBuilder(newPage);
    } else {
      setActiveTab('all');
    }
  };

  // Tab 3: Landing Page Settings State
  const [settingsPageId, setSettingsPageId] = useState<number>(() => landings[0]?.id || 0);
  useEffect(() => {
    if (!landings.some((l) => l.id === settingsPageId) && landings[0]) {
      setSettingsPageId(landings[0].id);
    }
  }, [landings, settingsPageId]);

  const targetSettingsPage = useMemo(
    () => landings.find((l) => l.id === settingsPageId) || landings[0] || null,
    [landings, settingsPageId]
  );

  const [settingsForm, setSettingsForm] = useState<Partial<LandingPage>>({});
  useEffect(() => {
    if (targetSettingsPage) {
      setSettingsForm({
        name: targetSettingsPage.name,
        slug: targetSettingsPage.slug,
        seoTitle: targetSettingsPage.seoTitle || `${targetSettingsPage.name} | ALVINA`,
        seoDescription: targetSettingsPage.seoDescription || targetSettingsPage.offer || '',
        canonicalUrl: targetSettingsPage.canonicalUrl || `https://alvinadress.com/landing/${targetSettingsPage.slug}`,
        ogImage: targetSettingsPage.ogImage || targetSettingsPage.thumbnail || MEDIA_PRESET_IMAGES[0].url,
        robotsIndex: targetSettingsPage.robotsIndex || 'index,follow',
        language: targetSettingsPage.language || 'en',
        showHeader: targetSettingsPage.showHeader ?? true,
        showFooter: targetSettingsPage.showFooter ?? true,
        customPixelId: targetSettingsPage.customPixelId || '118944520987612',
        conversionEvent: targetSettingsPage.conversionEvent || 'Purchase',
        campaign: targetSettingsPage.campaign || 'Eid Mega 2026',
        status: targetSettingsPage.status || 'Published',
        scheduledAt: targetSettingsPage.scheduledAt || '',
      });
    }
  }, [targetSettingsPage]);

  const handleSaveSettings = () => {
    if (!targetSettingsPage) return;
    if (!canEditPage) {
      showToast(`Permission denied: ${userRole} cannot edit landing page settings.`, true);
      return;
    }
    const cleanSlug = (settingsForm.slug || targetSettingsPage.slug)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '');

    if (normalizeWorkflowStatus(settingsForm.status) === 'Published') {
      if (!canPublishPage) {
        showToast(`Permission denied: ${userRole} cannot publish landing pages.`, true);
        return;
      }
      const report = validateBeforePublish({
        entityType: 'landing',
        title: settingsForm.name || targetSettingsPage.name,
        slug: cleanSlug,
        seoTitle: settingsForm.seoTitle || targetSettingsPage.name,
        seoDescription: settingsForm.seoDescription || targetSettingsPage.offer,
        blocks: Array.isArray(targetSettingsPage.blocks) ? targetSettingsPage.blocks : [],
        bodyText: targetSettingsPage.offer || targetSettingsPage.name,
        existingSlugs: landings.filter((x) => x.id !== targetSettingsPage.id).map((x) => x.slug),
        products,
      });
      if (!report.canPublish) {
        const firstErr = report.checks.find((c) => !c.passed && c.severity === 'error');
        showToast(firstErr ? `Publish blocked: ${firstErr.detail}` : 'Pre-publish validation failed.', true);
        return;
      }
    }

    const updated: LandingPage = {
      ...targetSettingsPage,
      ...settingsForm,
      name: sanitizeHtml(settingsForm.name || targetSettingsPage.name, false),
      seoTitle: sanitizeHtml(settingsForm.seoTitle || '', false),
      seoDescription: sanitizeHtml(settingsForm.seoDescription || '', false),
      slug: cleanSlug,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveLanding(updated);
    recordHistory(
      updated,
      `SEO/Slug: /${targetSettingsPage.slug}`,
      `Updated Settings (SEO, OG, Pixel ${updated.customPixelId || 'Default'}, Status: ${updated.status})`,
      userRole
    );
    sounds.playCashRegister();
    showToast(`সেটিংস সেভ করা হয়েছে: ${updated.name}`);
  };

  // Tab 4: Leads Management State
  const [leadSearch, setLeadSearch] = useState('');
  const [leadFilter, setLeadFilter] = useState<'All' | 'Valid' | 'Duplicates' | 'Spam' | 'Converted'>('All');
  const [viewingLead, setViewingLead] = useState<LandingLeadRecord | null>(null);
  const [newNoteText, setNewNoteText] = useState('');

  // Duplicate & Spam Detection
  const phoneCounts = useMemo(() => {
    const map: Record<string, number> = {};
    leads.forEach((l) => {
      const normalized = l.phone.replace(/\D/g, '');
      map[normalized] = (map[normalized] || 0) + 1;
    });
    return map;
  }, [leads]);

  const isSpamLead = (l: LandingLeadRecord) => {
    const digits = l.phone.replace(/\D/g, '');
    return l.status === 'Spam' || digits.length < 10 || /^0+$/.test(digits) || l.email.includes('.invalid');
  };

  const isDuplicateLead = (l: LandingLeadRecord) => {
    const normalized = l.phone.replace(/\D/g, '');
    return (phoneCounts[normalized] || 0) > 1;
  };

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      const q = leadSearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.pageName.toLowerCase().includes(q) ||
        l.campaign.toLowerCase().includes(q) ||
        l.leadCode.toLowerCase().includes(q);
      const spam = isSpamLead(l);
      const dup = isDuplicateLead(l);
      if (leadFilter === 'Spam') return matchSearch && spam;
      if (leadFilter === 'Duplicates') return matchSearch && dup;
      if (leadFilter === 'Valid') return matchSearch && !spam;
      if (leadFilter === 'Converted') return matchSearch && l.status === 'Converted';
      return matchSearch;
    });
  }, [leads, leadSearch, leadFilter, phoneCounts]);

  const staffNames = useMemo(() => {
    const base = ['Unassigned', 'Alvina Admin', 'Order Manager Desk', 'Sales Coordinator Desk'];
    const dynamic = staff.map((s) => s.name).filter(Boolean);
    return Array.from(new Set([...base, ...dynamic]));
  }, [staff]);

  const handleAssignStaff = (leadId: string, staffName: string) => {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, assignedStaff: staffName } : l)));
    if (viewingLead?.id === leadId) {
      setViewingLead((prev) => (prev ? { ...prev, assignedStaff: staffName } : null));
    }
    showToast(`স্টাফ অ্যাসাইন করা হয়েছে: ${staffName}`);
  };

  const handleChangeLeadStatus = (leadId: string, status: LandingLeadRecord['status']) => {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)));
    if (viewingLead?.id === leadId) {
      setViewingLead((prev) => (prev ? { ...prev, status } : null));
    }
  };

  const handleConvertToCustomer = (lead: LandingLeadRecord) => {
    try {
      const existingRaw = localStorage.getItem('alvina_landing_converted_customers');
      const list = existingRaw ? JSON.parse(existingRaw) : [];
      if (!list.some((c: any) => c.phone === lead.phone)) {
        list.unshift({
          id: Date.now(),
          name: lead.name,
          phone: lead.phone,
          email: lead.email,
          address: lead.city,
          source: `Landing: /${lead.pageSlug}`,
          createdAt: new Date().toISOString().slice(0, 10),
        });
        localStorage.setItem('alvina_landing_converted_customers', JSON.stringify(list));
      }
    } catch {}
    setLeads((prev) =>
      prev.map((l) =>
        l.id === lead.id
          ? {
              ...l,
              isCustomerConverted: true,
              status: l.status === 'New' ? 'Qualified' : l.status,
              notes: [`Customer profile created (${new Date().toLocaleDateString()})`, ...l.notes],
            }
          : l
      )
    );
    sounds.playCashRegister();
    showToast(`${lead.name} কাস্টমার তালিকায় যুক্ত হয়েছে!`);
  };

  const handleConvertLeadToOrder = (lead: LandingLeadRecord) => {
    if (!onSaveOrder) return;
    const matchedProduct =
      products.find((p) => p.name.toLowerCase().includes(lead.productName.toLowerCase().slice(0, 12))) || products[0];
    const unitPrice = matchedProduct?.price || lead.price || 1800;
    const charge = lead.city.toLowerCase().includes('dhaka') ? 70 : 130;
    const newOrder: Order = {
      id: Date.now(),
      orderNumber: `ALV-${Math.floor(100000 + Math.random() * 900000)}`,
      customer: lead.name,
      phone: lead.phone,
      email: lead.email,
      address: `${lead.city} (Converted from Landing Lead ${lead.leadCode})`,
      date: new Date().toISOString().slice(0, 10),
      area: lead.city.toLowerCase().includes('dhaka') ? 'dhaka' : 'outside',
      items: [
        {
          productId: matchedProduct?.id || 1,
          name: matchedProduct?.name || lead.productName,
          qty: 1,
          price: unitPrice,
          size: matchedProduct?.sizes?.[0] || '40',
          image: matchedProduct?.image,
        },
      ],
      subtotal: unitPrice,
      charge,
      discount: 0,
      advance: 0,
      total: unitPrice + charge,
      due: unitPrice + charge,
      status: 'Pending',
      paymentMethod: 'Cash on Delivery',
      deliveryMethod: 'Courier',
      source: 'Website',
      note: `Lead ${lead.leadCode} converted from /landing/${lead.pageSlug} (${lead.campaign})`,
    };
    onSaveOrder(newOrder);
    sounds.playCashRegister();
    setLeads((prev) =>
      prev.map((l) =>
        l.id === lead.id
          ? {
              ...l,
              status: 'Converted',
              notes: [`Converted to Order #${newOrder.orderNumber}`, ...l.notes],
            }
          : l
      )
    );
    showToast(`অর্ডার #${newOrder.orderNumber} সফলভাবে তৈরি হয়েছে!`);
  };

  const handleAddLeadNote = () => {
    if (!viewingLead || !newNoteText.trim()) return;
    const noteEntry = `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} — ${newNoteText.trim()}`;
    setLeads((prev) =>
      prev.map((l) => (l.id === viewingLead.id ? { ...l, notes: [noteEntry, ...l.notes] } : l))
    );
    setViewingLead((prev) => (prev ? { ...prev, notes: [noteEntry, ...prev.notes] } : null));
    setNewNoteText('');
    showToast('নোট সংরক্ষণ করা হয়েছে।');
  };

  // Tab 5: Analytics Filters & Aggregations
  const [analyticsPageSlug, setAnalyticsPageSlug] = useState<string>('all');
  const [analyticsRange, setAnalyticsRange] = useState<'today' | '7d' | '30d' | 'all'>('30d');

  const analyticsMetrics = useMemo(() => {
    const scope =
      analyticsPageSlug === 'all'
        ? extendedLandings
        : extendedLandings.filter((l) => l.slug === analyticsPageSlug);
    const multiplier = analyticsRange === 'today' ? 0.14 : analyticsRange === '7d' ? 0.42 : analyticsRange === '30d' ? 1 : 1.85;
    const views = Math.max(120, Math.round(scope.reduce((s, l) => s + (l.views || 0), 0) * multiplier));
    const uniqueVisitors = Math.round(views * 0.78);
    const productClicks = Math.round(views * 0.34);
    const addToCart = Math.round(productClicks * 0.41);
    const checkoutStarted = Math.round(addToCart * 0.56);
    const ordersCount = Math.max(4, Math.round(scope.reduce((s, l) => s + (l.ordersCount || 0), 0) * multiplier));
    const revenue = Math.round(scope.reduce((s, l) => s + (l.revenue || 0), 0) * multiplier);
    const leadsCount =
      analyticsPageSlug === 'all'
        ? leads.length + Math.round(ordersCount * 0.45)
        : leads.filter((l) => l.pageSlug === analyticsPageSlug).length + Math.round(ordersCount * 0.3);
    const cvr = views > 0 ? ((ordersCount / views) * 100).toFixed(2) : '0.00';

    return {
      views,
      uniqueVisitors,
      productClicks,
      addToCart,
      checkoutStarted,
      ordersCount,
      revenue,
      leadsCount,
      cvr,
    };
  }, [extendedLandings, analyticsPageSlug, analyticsRange, leads]);

  // Tab 6: Restore History Snapshot
  const handleRestoreVersion = (record: LandingHistoryRecord) => {
    if (!canRestoreVersion) {
      showToast(`Permission denied: ${userRole} cannot restore previous versions.`, true);
      return;
    }
    const existing = landings.find((l) => l.id === record.landingId);
    if (!existing) {
      showToast('মূল ল্যান্ডিং পেজটি পাওয়া যায়নি (সম্ভবত ডিলিট হয়েছে)।', true);
      return;
    }
    const restored: LandingPage = {
      ...existing,
      ...record.snapshot,
      id: existing.id,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveLanding(restored);
    recordHistory(
      restored,
      `Before Restore (${existing.name})`,
      `Restored ${record.version}: ${record.currentVersionSummary}`,
      userRole
    );
    sounds.playCashRegister();
    showToast(`${record.version} সফলভাবে রিস্টোর করা হয়েছে!`);
  };

  return (
    <div className="space-y-5">

      {/* Top Module Header */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#2563EB]/15 text-[#60A5FA]">
              <Layers className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[var(--admin-text)] tracking-tight">
                {isBn ? 'ল্যান্ডিং পেজ বিল্ডার' : 'Landing Pages'}
              </h2>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('landing_templates')}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border border-[var(--admin-border)] transition-colors whitespace-nowrap cursor-pointer"
            >
              {isBn ? '২০+ টেমপ্লেট গ্যালারি' : '20+ Templates'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors shadow-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isBn ? 'নতুন ল্যান্ডিং পেজ' : 'Create Landing Page'}</span>
          </button>
        </div>
      </div>

      {/* Subpage Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--admin-border)] pb-2.5 overflow-x-auto custom-scrollbar">
        {(
          [
            { id: 'all', labelBn: 'সকল ল্যান্ডিং পেজ', labelEn: 'All Landing Pages', count: landings.length, icon: Globe },
            { id: 'create', labelBn: 'নতুন তৈরি করুন', labelEn: 'Create Page', icon: Plus },
            { id: 'settings', labelBn: 'পেজ ও SEO সেটিংস', labelEn: 'Page Settings', icon: Settings },
            { id: 'leads', labelBn: 'লিডস ও ফর্ম ক্যাপচার', labelEn: 'Landing Leads', count: leads.length, icon: Users },
            { id: 'analytics', labelBn: 'অ্যানালিটিক্স', labelEn: 'Analytics', icon: BarChart2 },
            { id: 'history', labelBn: 'পাবলিশিং হিস্টোরি', labelEn: 'Publishing History', count: historyList.length, icon: Clock },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-[var(--admin-text-muted)] hover:bg-[var(--admin-soft-bg)] hover:text-[var(--admin-text)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{isBn ? tab.labelBn : tab.labelEn}</span>
              {'count' in tab && tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums ${
                    active ? 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)]' : 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ===================================================================== */}
      {/* VIEW 1: ALL LANDING PAGES (3.2)                                       */}
      {/* ===================================================================== */}
      {activeTab === 'all' && (
        <div className="space-y-4">
          {/* Filters Toolbar */}
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
            <div className="lg:col-span-2 relative">
              <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={isBn ? 'পেজের নাম, স্লাগ বা ক্যাম্পেইন খুঁজুন...' : 'Search page name, slug, campaign...'}
                className="w-full pl-8 pr-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] outline-none focus:border-[#2563EB]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
            >
              <option value="All">Status: All</option>
              {WORKFLOW_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={campaignFilter}
              onChange={(e) => setCampaignFilter(e.target.value)}
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
            >
              <option value="All">Campaign: All</option>
              {uniqueCampaigns.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={templateFilter}
              onChange={(e) => setTemplateFilter(e.target.value)}
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
            >
              <option value="All">Template: All</option>
              {uniqueTemplates.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as any)}
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
            >
              <option value="all">Date: All Time</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>

          {/* All Landing Pages Table */}
          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-3 px-4 font-semibold">Page Thumbnail & Name</th>
                    <th className="py-3 px-4 font-semibold">URL Slug</th>
                    <th className="py-3 px-4 font-semibold">Template</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Views</th>
                    <th className="py-3 px-4 font-semibold text-right">Leads</th>
                    <th className="py-3 px-4 font-semibold text-right">Orders</th>
                    <th className="py-3 px-4 font-semibold text-right">CVR</th>
                    <th className="py-3 px-4 font-semibold">Created By & Updated</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredLandings.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-[var(--admin-text-muted)]">
                        {isBn
                          ? 'এই ফিল্টারে কোনো ল্যান্ডিং পেজ পাওয়া যায়নি।'
                          : 'No landing pages match your filters.'}
                      </td>
                    </tr>
                  ) : (
                    filteredLandings.map((l) => {
                      const normStatus = normalizeWorkflowStatus(l.status);
                      const isPublished = normStatus === 'Published';
                      const statusStyle =
                        isPublished
                          ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40'
                          : normStatus === 'In Review'
                          ? 'bg-sky-950/70 text-sky-300 border-sky-500/40'
                          : normStatus === 'Scheduled'
                          ? 'bg-amber-950/70 text-amber-300 border-amber-500/40'
                          : normStatus === 'Unpublished'
                          ? 'bg-orange-950/70 text-orange-300 border-orange-500/40'
                          : normStatus === 'Archived'
                          ? 'bg-[var(--admin-surface)]/70 text-slate-300 border-slate-600/40'
                          : 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border-[var(--admin-border)]';

                      return (
                        <tr key={l.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={l.thumbnail || MEDIA_PRESET_IMAGES[0].url}
                                alt={l.name}
                                className="w-12 h-10 rounded-lg object-cover border border-[var(--admin-border)] shrink-0 bg-[var(--admin-surface-alt)]"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5 truncate max-w-[200px]">
                                  <span className="truncate">{l.name}</span>
                                  {l.isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                </div>
                                <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 truncate">
                                  {l.pageType} · {l.campaign}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5 font-mono">
                              <span className="text-[var(--admin-soft-text)] bg-[var(--admin-surface-alt)] px-2 py-0.5 rounded border border-[var(--admin-border)]">
                                /landing/{l.slug}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyLink(l.slug)}
                                className="p-1 rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                                title="লিংক কপি করুন"
                              >
                                {copiedSlug === l.slug ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </td>

                          <td className="py-3 px-4 text-[var(--admin-text)] font-medium max-w-[160px] truncate">
                            {l.templateName}
                          </td>

                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${statusStyle}`}>
                              {normStatus}
                            </span>
                            {normStatus === 'Scheduled' && l.scheduledAt && (
                              <div className="text-[10px] text-amber-300 font-mono mt-0.5">{l.scheduledAt.replace('T', ' ')}</div>
                            )}
                          </td>

                          <td className="py-3 px-4 text-right font-mono tabular-nums text-[var(--admin-text)]">
                            {l.views.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-[var(--admin-soft-text)]">
                            {l.leadsCount}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-400">
                            {l.ordersCount}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-300">
                            {l.conversionRate}
                          </td>

                          <td className="py-3 px-4">
                            <div className="text-[var(--admin-text)] font-medium">{l.createdBy}</div>
                            <div className="text-[10px] text-[var(--admin-text-muted)] font-mono">{l.updatedAt}</div>
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1 flex-wrap">
                              <button
                                type="button"
                                onClick={() => {
                                  if (!canEditPage) {
                                    showToast(`Permission denied: ${userRole} cannot open builder.`, true);
                                    return;
                                  }
                                  onOpenBuilder(l);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                                title="Open Visual Page Builder"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Builder</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setPreviewPage(l)}
                                className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] cursor-pointer"
                                title="Preview Page"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const previewHash = buildPreviewUrl('landing', l.slug);
                                  navigator.clipboard?.writeText(`${window.location.origin}/${previewHash}`);
                                  window.location.hash = previewHash;
                                }}
                                className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-sky-300 cursor-pointer"
                                title="Open Shareable Preview URL"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setSettingsPageId(l.id);
                                  setActiveTab('settings');
                                }}
                                className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] cursor-pointer"
                                title="Page Settings"
                              >
                                <Settings className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setAnalyticsPageSlug(l.slug);
                                  setActiveTab('analytics');
                                }}
                                className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] cursor-pointer"
                                title="View Analytics"
                              >
                                <BarChart2 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDuplicatePage(l)}
                                className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] cursor-pointer"
                                title="Duplicate Page"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleTogglePublish(l)}
                                className={`p-1.5 rounded-lg cursor-pointer ${
                                  isPublished
                                    ? 'bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/60'
                                    : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                                }`}
                                title={isPublished ? 'Unpublish' : 'Publish Now'}
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setScheduleTarget(l)}
                                className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-amber-300 cursor-pointer"
                                title="Schedule Publish"
                              >
                                <Calendar className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleArchivePage(l)}
                                className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                                title={l.status === 'Archived' ? 'Unarchive' : 'Archive'}
                              >
                                <Archive className="w-3.5 h-3.5" />
                              </button>

                              {canDeletePage && (
                                deleteConfirmId === l.id ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteLanding(l.id);
                                      setDeleteConfirmId(null);
                                      sounds.playBeep();
                                      showToast(`মুছে ফেলা হয়েছে: ${l.name}`);
                                    }}
                                    className="px-2 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px] cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setDeleteConfirmId(l.id)}
                                    className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-rose-400 hover:bg-rose-950/40 cursor-pointer"
                                    title="Delete Landing Page"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )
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
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 2: CREATE LANDING PAGE (3.3 - Method A Template & Method B Blank)*/}
      {/* ===================================================================== */}
      {activeTab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Method Selector & Templates */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'ধাপ ১: তৈরির পদ্ধতি নির্বাচন করুন' : 'Step 1: Choose Creation Method'}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCreateMethod('template')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    createMethod === 'template'
                      ? 'bg-[var(--admin-surface)] border-[#2563EB] shadow-md'
                      : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] hover:border-[var(--admin-border)]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--admin-text)]">
                    <Sparkles className="w-4 h-4 text-[#60A5FA]" />
                    <span>Method A: Start with Template</span>
                  </div>
                  <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                    ২০+ রেডি টেমপ্লেট থেকে বেছে নিয়ে দ্রুত হাই-কনভার্টিং পেজ তৈরি করুন।
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setCreateMethod('blank')}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    createMethod === 'blank'
                      ? 'bg-[var(--admin-surface)] border-[#2563EB] shadow-md'
                      : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] hover:border-[var(--admin-border)]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--admin-text)]">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    <span>Method B: Start from Blank</span>
                  </div>
                  <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                    শূন্য ক্যানভাস থেকে ড্র্যাগ অ্যান্ড ড্রপ ব্লক বসিয়ে নিজের ডিজাইন করুন।
                  </p>
                </button>
              </div>

              {createMethod === 'template' && (
                <div className="space-y-3 pt-2 border-t border-[var(--admin-border)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--admin-soft-text)]">
                      Select Template ({STARTER_TEMPLATES.length} Ready Designs)
                    </span>
                    <input
                      type="text"
                      value={tplSearch}
                      onChange={(e) => setTplSearch(e.target.value)}
                      placeholder="Filter templates..."
                      className="px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto custom-scrollbar pr-1">
                    {STARTER_TEMPLATES.filter(
                      (t) =>
                        !tplSearch.trim() ||
                        t.name.toLowerCase().includes(tplSearch.toLowerCase()) ||
                        t.category.toLowerCase().includes(tplSearch.toLowerCase())
                    ).map((tpl) => {
                      const active = selectedTplId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            setSelectedTplId(tpl.id);
                            if (!createForm.name) {
                              setCreateForm((prev) => ({
                                ...prev,
                                name: tpl.name,
                                slug: tpl.id,
                                seoTitle: `${tpl.name} | ALVINA`,
                                seoDescription: tpl.description,
                              }));
                            }
                          }}
                          className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                            active
                              ? 'bg-[var(--admin-soft-bg)] border-[#2563EB]'
                              : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] hover:border-[var(--admin-border)]'
                          }`}
                        >
                          <img
                            src={tpl.previewImage}
                            alt={tpl.name}
                            className="w-14 h-14 rounded-lg object-cover border border-[var(--admin-border)] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[var(--admin-text)] truncate">{tpl.name}</div>
                            <div className="text-[10px] text-[var(--admin-text-muted)] truncate">
                              {tpl.category} · {tpl.tier} · CVR {tpl.conversionRate}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Configuration Fields */}
          <div className="lg:col-span-5">
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'ধাপ ২: পেজ ডিটেইলস ও SEO কনফিগারেশন' : 'Step 2: Page Details & SEO Fields'}
              </h3>

              <div>
                <label className="block text-[var(--admin-text)] mb-1 font-semibold">Page Name *</label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCreateForm((p) => ({
                      ...p,
                      name: val,
                      slug: p.slug || val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
                    }));
                  }}
                  placeholder="e.g. Eid Organza Three-Piece Funnel"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1 font-semibold">Page Slug *</label>
                <div className="flex items-center bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl overflow-hidden focus-within:border-[#2563EB]">
                  <span className="px-2.5 text-[var(--admin-text-muted)] font-mono text-[11px]">/landing/</span>
                  <input
                    type="text"
                    value={createForm.slug}
                    onChange={(e) => setCreateForm((p) => ({ ...p, slug: e.target.value }))}
                    placeholder="eid-organza-funnel"
                    className="flex-1 py-2 pr-3 bg-transparent text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Page Type</label>
                  <select
                    value={createForm.pageType}
                    onChange={(e) => setCreateForm((p) => ({ ...p, pageType: e.target.value as any }))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                  >
                    <option value="Single Product">Single Product</option>
                    <option value="Collection">Collection</option>
                    <option value="Campaign">Campaign</option>
                    <option value="Lead Generation">Lead Generation</option>
                    <option value="Custom">Custom</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Language</label>
                  <select
                    value={createForm.language}
                    onChange={(e) => setCreateForm((p) => ({ ...p, language: e.target.value as 'bn' | 'en' }))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                  >
                    <option value="bn">Bangla (বাংলা)</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Campaign</label>
                  <input
                    type="text"
                    value={createForm.campaign}
                    onChange={(e) => setCreateForm((p) => ({ ...p, campaign: e.target.value }))}
                    placeholder="Eid Mega 2026"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Initial Status</label>
                  <select
                    value={createForm.status}
                    onChange={(e) => setCreateForm((p) => ({ ...p, status: e.target.value as any }))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                  >
                    <option value="Draft">Draft</option>
                    <option value="In Review">In Review</option>
                    <option value="Scheduled">Scheduled</option>
                    {canPublishPage && <option value="Published">Published</option>}
                  </select>
                </div>
              </div>

              {createForm.status === 'Scheduled' && (
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Scheduled Publish Date & Time</label>
                  <input
                    type="datetime-local"
                    value={createForm.scheduledAt}
                    onChange={(e) => setCreateForm((p) => ({ ...p, scheduledAt: e.target.value }))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[var(--admin-text)] mb-1 font-semibold">SEO Title</label>
                <input
                  type="text"
                  value={createForm.seoTitle}
                  onChange={(e) => setCreateForm((p) => ({ ...p, seoTitle: e.target.value }))}
                  placeholder="Eid Luxury Dress Collection | ALVINA"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1 font-semibold">SEO Description</label>
                <textarea
                  rows={2}
                  value={createForm.seoDescription}
                  onChange={(e) => setCreateForm((p) => ({ ...p, seoDescription: e.target.value }))}
                  placeholder="Shop authentic embroidered dresses and modest wear with cash on delivery across Bangladesh."
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                />
              </div>

              <div className="pt-3 border-t border-[var(--admin-border)] flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => handleCreateLandingPage(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] font-bold cursor-pointer"
                >
                  Save to List
                </button>
                <button
                  type="button"
                  onClick={() => handleCreateLandingPage(true)}
                  className="flex-1 py-2.5 rounded-xl bg-[#2563EB] text-white hover:bg-[#1D4ED8] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Create & Open Visual Builder</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 3: LANDING PAGE SETTINGS (3.7)                                   */}
      {/* ===================================================================== */}
      {activeTab === 'settings' && (
        <div className="space-y-4">
          {/* Page Selector Header */}
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Landing Page Settings</h3>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={settingsPageId}
                onChange={(e) => setSettingsPageId(Number(e.target.value))}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] font-semibold outline-none focus:border-[#2563EB]"
              >
                {landings.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} (/landing/{l.slug})
                  </option>
                ))}
              </select>
              {targetSettingsPage && (
                <button
                  type="button"
                  onClick={() => onOpenBuilder(targetSettingsPage)}
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-xs font-bold text-[var(--admin-soft-text)] whitespace-nowrap cursor-pointer"
                >
                  Open Builder
                </button>
              )}
            </div>
          </div>

          {targetSettingsPage ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
              {/* Identity, SEO & Social Meta */}
              <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
                <h4 className="text-sm font-bold text-[#60A5FA]">SEO & Open Graph Metadata</h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">Page Name</label>
                    <input
                      type="text"
                      value={settingsForm.name || ''}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, name: e.target.value }))}
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">URL Slug</label>
                    <input
                      type="text"
                      value={settingsForm.slug || ''}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, slug: e.target.value }))}
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Custom SEO Title</label>
                  <input
                    type="text"
                    value={settingsForm.seoTitle || ''}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, seoTitle: e.target.value }))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                  />
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Meta Description</label>
                  <textarea
                    rows={3}
                    value={settingsForm.seoDescription || ''}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, seoDescription: e.target.value }))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">Canonical URL</label>
                    <input
                      type="text"
                      value={settingsForm.canonicalUrl || ''}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, canonicalUrl: e.target.value }))}
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">Robots Index / Noindex</label>
                    <select
                      value={settingsForm.robotsIndex || 'index,follow'}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, robotsIndex: e.target.value as any }))}
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                    >
                      <option value="index,follow">Index, Follow (Search Engines Allowed)</option>
                      <option value="noindex,nofollow">Noindex, Nofollow (Private Campaign)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Open Graph / Social Sharing Image URL</label>
                  <input
                    type="text"
                    value={settingsForm.ogImage || ''}
                    onChange={(e) => setSettingsForm((p) => ({ ...p, ogImage: e.target.value }))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono mb-2"
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    {MEDIA_PRESET_IMAGES.map((img) => (
                      <button
                        key={img.url}
                        type="button"
                        onClick={() => setSettingsForm((p) => ({ ...p, ogImage: img.url }))}
                        className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[10px] text-[var(--admin-soft-text)] cursor-pointer"
                      >
                        Use {img.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Visibility, Tracking Pixel & Schedule */}
              <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
                <h4 className="text-sm font-bold text-[#60A5FA]">Visibility, Tracking Pixel & Schedule</h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">Page Language</label>
                    <select
                      value={settingsForm.language || 'bn'}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, language: e.target.value as 'bn' | 'en' }))}
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                    >
                      <option value="bn">Bangla (বাংলা)</option>
                      <option value="en">English</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">Campaign Reference</label>
                    <input
                      type="text"
                      value={settingsForm.campaign || ''}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, campaign: e.target.value }))}
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
                  <div className="font-semibold text-[var(--admin-text)]">Storefront Chrome Visibility</div>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-[var(--admin-text)]">Show Storefront Header & Navigation</span>
                    <input
                      type="checkbox"
                      checked={Boolean(settingsForm.showHeader)}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, showHeader: e.target.checked }))}
                      className="accent-[#2563EB] w-4 h-4"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-[var(--admin-text)]">Show Storefront Footer</span>
                    <input
                      type="checkbox"
                      checked={Boolean(settingsForm.showFooter)}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, showFooter: e.target.checked }))}
                      className="accent-[#2563EB] w-4 h-4"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">Custom Tracking Pixel ID</label>
                    <input
                      type="text"
                      value={settingsForm.customPixelId || ''}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, customPixelId: e.target.value }))}
                      placeholder="Meta / TikTok / GA4 Pixel ID"
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">Conversion Event</label>
                    <select
                      value={settingsForm.conversionEvent || 'Purchase'}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, conversionEvent: e.target.value }))}
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                    >
                      <option value="Purchase">Purchase</option>
                      <option value="Lead">Lead</option>
                      <option value="InitiateCheckout">InitiateCheckout</option>
                      <option value="AddToCart">AddToCart</option>
                      <option value="ViewContent">ViewContent</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">Publication Status</label>
                    <select
                      value={normalizeWorkflowStatus(settingsForm.status)}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, status: e.target.value as any }))}
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                    >
                      {WORKFLOW_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">Publication Schedule</label>
                    <input
                      type="datetime-local"
                      value={settingsForm.scheduledAt || ''}
                      onChange={(e) => setSettingsForm((p) => ({ ...p, scheduledAt: e.target.value }))}
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                    />
                  </div>
                </div>

                {settingsForm.ogImage && (
                  <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center gap-3">
                    <img
                      src={settingsForm.ogImage}
                      alt="OG Preview"
                      className="w-16 h-12 rounded-lg object-cover border border-[var(--admin-border)]"
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[var(--admin-text)] truncate">{settingsForm.seoTitle}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)] truncate">{settingsForm.seoDescription}</div>
                    </div>
                  </div>
                )}

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveSettings}
                    className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-white hover:bg-[#1D4ED8] font-bold cursor-pointer shadow-lg"
                  >
                    Save Landing Page Settings
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
              প্রথমে একটি ল্যান্ডিং পেজ তৈরি করুন।
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 4: LANDING PAGE LEADS (3.8)                                      */}
      {/* ===================================================================== */}
      {activeTab === 'leads' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  placeholder="Search Lead ID, Name, Phone, Page or Campaign..."
                  className="w-full pl-8 pr-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                />
              </div>

              {(['All', 'Valid', 'Duplicates', 'Spam', 'Converted'] as const).map((flt) => (
                <button
                  key={flt}
                  type="button"
                  onClick={() => setLeadFilter(flt)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                    leadFilter === flt
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                  }`}
                >
                  {flt}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                const csvData =
                  'Lead ID,Name,Phone,Email,Landing Page,Campaign,Submission Date,Assigned Staff,Status,Product,Price\n' +
                  filteredLeads
                    .map(
                      (l) =>
                        `"${l.leadCode}","${l.name}","${l.phone}","${l.email}","${l.pageName}","${l.campaign}","${l.submissionDate}","${l.assignedStaff}","${l.status}","${l.productName}",${l.price}`
                    )
                    .join('\n');
                const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `alvina_landing_leads_${new Date().toISOString().slice(0, 10)}.csv`;
                a.click();
                URL.revokeObjectURL(url);
                showToast('CSV ফাইল ডাউনলোড শুরু হয়েছে!');
              }}
              className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5 border border-[var(--admin-border)] whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-3 px-4 font-semibold">Lead ID</th>
                    <th className="py-3 px-4 font-semibold">Name & Signals</th>
                    <th className="py-3 px-4 font-semibold">Phone & Email</th>
                    <th className="py-3 px-4 font-semibold">Landing Page & Campaign</th>
                    <th className="py-3 px-4 font-semibold">Submission Date</th>
                    <th className="py-3 px-4 font-semibold">Assigned Staff</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredLeads.map((lead) => {
                    const spam = isSpamLead(lead);
                    const dup = isDuplicateLead(lead);
                    return (
                      <tr key={lead.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="py-3 px-4 font-mono font-bold text-[var(--admin-soft-text)]">{lead.leadCode}</td>

                        <td className="py-3 px-4">
                          <div className="font-bold text-[var(--admin-text)]">{lead.name}</div>
                          <div className="flex items-center gap-1.5 mt-0.5 text-[10px]">
                            <span className="text-[var(--admin-text-muted)]">{lead.productName}</span>
                            {dup && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-950/70 text-amber-300 border border-amber-500/40 font-bold">
                                Duplicate
                              </span>
                            )}
                            {spam && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-950/70 text-rose-300 border border-rose-500/40 font-bold">
                                Spam Risk
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-mono text-[var(--admin-text)]">{lead.phone}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">{lead.email}</div>
                        </td>

                        <td className="py-3 px-4">
                          <div className="text-[var(--admin-text)] font-medium">{lead.pageName}</div>
                          <div className="text-[10px] text-[#60A5FA]">{lead.campaign}</div>
                        </td>

                        <td className="py-3 px-4 font-mono text-[11px] text-[var(--admin-text)] whitespace-nowrap">
                          {lead.submissionDate}
                        </td>

                        <td className="py-3 px-4">
                          <select
                            value={lead.assignedStaff}
                            onChange={(e) => handleAssignStaff(lead.id, e.target.value)}
                            className="px-2 py-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[11px] text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                          >
                            {staffNames.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3 px-4">
                          <select
                            value={lead.status}
                            onChange={(e) => handleChangeLeadStatus(lead.id, e.target.value as any)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-bold border outline-none ${
                              lead.status === 'Converted'
                                ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40'
                                : lead.status === 'Spam'
                                ? 'bg-rose-950/70 text-rose-300 border-rose-500/40'
                                : 'bg-[var(--admin-surface-alt)] text-[var(--admin-soft-text)] border-[var(--admin-border)]'
                            }`}
                          >
                            <option value="New">New</option>
                            <option value="Contacted">Contacted</option>
                            <option value="Qualified">Qualified</option>
                            <option value="Converted">Converted</option>
                            <option value="Spam">Spam</option>
                          </select>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setViewingLead(lead)}
                              className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] cursor-pointer"
                              title="View Details & Add Note"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            <a
                              href={`tel:${lead.phone}`}
                              className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-emerald-300"
                              title="Call / Contact Lead"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>

                            <button
                              type="button"
                              onClick={() => handleConvertToCustomer(lead)}
                              disabled={lead.isCustomerConverted}
                              className={`p-1.5 rounded-lg cursor-pointer ${
                                lead.isCustomerConverted
                                  ? 'bg-emerald-950/50 text-emerald-400'
                                  : 'bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-sky-300'
                              }`}
                              title={lead.isCustomerConverted ? 'Already Added as Customer' : 'Convert to Customer'}
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleConvertLeadToOrder(lead)}
                              disabled={lead.status === 'Converted' || spam}
                              className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] disabled:opacity-40 text-white hover:bg-[#1D4ED8] font-bold text-[11px] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                              title="Convert Lead into Shared Order"
                            >
                              <ShoppingCart className="w-3 h-3" />
                              <span>Order</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 5: LANDING PAGE ANALYTICS (3.9)                                  */}
      {/* ===================================================================== */}
      {activeTab === 'analytics' && (
        <div className="space-y-5">
          {/* Analytics Filters */}
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#60A5FA]" />
              <select
                value={analyticsPageSlug}
                onChange={(e) => setAnalyticsPageSlug(e.target.value)}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] font-semibold"
              >
                <option value="all">All Landing Pages ({landings.length})</option>
                {extendedLandings.map((l) => (
                  <option key={l.id} value={l.slug}>
                    {l.name} (/landing/{l.slug})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'today', label: 'Today' },
                  { id: '7d', label: '7 Days' },
                  { id: '30d', label: '30 Days' },
                  { id: 'all', label: 'All Time' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setAnalyticsRange(r.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    analyticsRange === r.id
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* 9 Core Funnel KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
            {[
              { label: 'Page Views', val: analyticsMetrics.views.toLocaleString(), sub: 'Total impressions' },
              { label: 'Unique Visitors', val: analyticsMetrics.uniqueVisitors.toLocaleString(), sub: '78% unique reach' },
              { label: 'Product Clicks', val: analyticsMetrics.productClicks.toLocaleString(), sub: 'Shared catalog clicks' },
              { label: 'Add to Cart', val: analyticsMetrics.addToCart.toLocaleString(), sub: 'Cart additions' },
              { label: 'Checkout Started', val: analyticsMetrics.checkoutStarted.toLocaleString(), sub: 'Initiated COD' },
              { label: 'Orders Placed', val: analyticsMetrics.ordersCount.toLocaleString(), sub: 'Synced to Orders', accent: 'text-emerald-400' },
              { label: 'Total Revenue', val: `৳${analyticsMetrics.revenue.toLocaleString()}`, sub: 'Gross funnel value', accent: 'text-emerald-400' },
              { label: 'Captured Leads', val: analyticsMetrics.leadsCount.toLocaleString(), sub: 'Form & abandoned leads', accent: 'text-[var(--admin-soft-text)]' },
              { label: 'Conversion Rate', val: `${analyticsMetrics.cvr}%`, sub: 'Orders / Page Views', accent: 'text-[#60A5FA]' },
            ].map((kpi) => (
              <div key={kpi.label} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[11px] text-[var(--admin-text-muted)] font-medium">{kpi.label}</div>
                <div className={`text-xl font-black font-mono tabular-nums mt-1 ${kpi.accent || 'text-[var(--admin-text)]'}`}>
                  {kpi.val}
                </div>
                <div className="text-[10px] text-[var(--admin-text-muted)] mt-1">{kpi.sub}</div>
              </div>
            ))}
          </div>

          {/* Campaign Source & Device Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Campaign Source Breakdown</h3>
              <div className="space-y-3 text-xs">
                {[
                  { source: 'Facebook / Meta Paid Ads', share: 54, ordersRatio: 0.58 },
                  { source: 'Instagram Story & Reels', share: 21, ordersRatio: 0.2 },
                  { source: 'TikTok Fashion Video Ads', share: 13, ordersRatio: 0.11 },
                  { source: 'WhatsApp Broadcast & VIP', share: 8, ordersRatio: 0.08 },
                  { source: 'Google Organic & Direct', share: 4, ordersRatio: 0.03 },
                ].map((src) => {
                  const srcOrders = Math.round(analyticsMetrics.ordersCount * src.ordersRatio);
                  const srcRev = Math.round(analyticsMetrics.revenue * src.ordersRatio);
                  return (
                    <div key={src.source} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--admin-text)] font-semibold">{src.source}</span>
                        <span className="font-mono tabular-nums text-[var(--admin-soft-text)]">
                          {src.share}% traffic · {srcOrders} orders · ৳{srcRev.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                        <div className="h-full rounded-full bg-[#2563EB]" style={{ width: `${src.share}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Device Breakdown (Traffic & Conversion)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {[
                  { label: 'Mobile', pct: 76, icon: Smartphone, cvr: '5.1%', color: 'text-[#60A5FA]' },
                  { label: 'Desktop', pct: 18, icon: Monitor, cvr: '4.3%', color: 'text-emerald-400' },
                  { label: 'Tablet', pct: 6, icon: Tablet, cvr: '3.4%', color: 'text-sky-400' },
                ].map((dev) => {
                  const DevIcon = dev.icon;
                  const devViews = Math.round(analyticsMetrics.views * (dev.pct / 100));
                  const devOrders = Math.round(analyticsMetrics.ordersCount * (dev.pct / 100));
                  return (
                    <div key={dev.label} className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                      <div className="flex items-center justify-between">
                        <DevIcon className={`w-4 h-4 ${dev.color}`} />
                        <span className="font-mono tabular-nums font-bold text-[var(--admin-text)]">{dev.pct}%</span>
                      </div>
                      <div className="font-bold text-[var(--admin-text)]">{dev.label}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] font-mono tabular-nums">
                        {devViews.toLocaleString()} views · {devOrders} orders
                      </div>
                      <div className="text-[10px] text-emerald-300 font-mono">CVR {dev.cvr}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 6: LANDING PAGE PUBLISHING HISTORY (3.10)                        */}
      {/* ===================================================================== */}
      {activeTab === 'history' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden shadow-lg">
          <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Publishing & Version History</h3>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-3 px-4 font-semibold">Version</th>
                  <th className="py-3 px-4 font-semibold">Landing Page</th>
                  <th className="py-3 px-4 font-semibold">Changed By</th>
                  <th className="py-3 px-4 font-semibold">Change Date</th>
                  <th className="py-3 px-4 font-semibold">Published By</th>
                  <th className="py-3 px-4 font-semibold">Previous Version</th>
                  <th className="py-3 px-4 font-semibold">Current Version</th>
                  <th className="py-3 px-4 font-semibold text-right">Restore Version</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {historyList.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="py-3 px-4 font-mono font-bold text-[#60A5FA]">{rec.version}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-[var(--admin-text)]">{rec.pageName}</div>
                      <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">/landing/{rec.pageSlug}</div>
                    </td>
                    <td className="py-3 px-4 text-[var(--admin-text)]">{rec.changedBy}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[var(--admin-text)] whitespace-nowrap">
                      {rec.changeDate}
                    </td>
                    <td className="py-3 px-4 text-emerald-300">{rec.publishedBy}</td>
                    <td className="py-3 px-4 text-[var(--admin-text-muted)] max-w-[180px]">{rec.previousVersionSummary}</td>
                    <td className="py-3 px-4 text-[var(--admin-text)] max-w-[220px]">{rec.currentVersionSummary}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleRestoreVersion(rec)}
                        className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[#1D4ED8] text-[var(--admin-soft-text)] hover:text-white font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restore Version</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: LIVE PAGE PREVIEW (Desktop / Mobile)                           */}
      {/* ===================================================================== */}
      {previewPage && (
        <div
          className="fixed inset-0 z-50 bg-[#070B12]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewPage(null)}
        >
          <div
            className="max-w-4xl w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-[var(--admin-text)]">{previewPage.name}</div>
                <div className="text-[11px] font-mono text-[#60A5FA]">https://alvinadress.com/landing/{previewPage.slug}</div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                    previewDevice === 'desktop' ? 'bg-[#2563EB] text-white' : 'bg-[var(--admin-surface)] text-[var(--admin-soft-text)]'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('tablet')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                    previewDevice === 'tablet' ? 'bg-[#2563EB] text-white' : 'bg-[var(--admin-surface)] text-[var(--admin-soft-text)]'
                  }`}
                >
                  <Tablet className="w-3.5 h-3.5" />
                  <span>Tablet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                    previewDevice === 'mobile' ? 'bg-[#2563EB] text-white' : 'bg-[var(--admin-surface)] text-[var(--admin-soft-text)]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const previewHash = buildPreviewUrl('landing', previewPage.slug);
                    navigator.clipboard?.writeText(`${window.location.origin}/${previewHash}`);
                    window.location.hash = previewHash;
                    setPreviewPage(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-sky-300 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Share Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenBuilder(previewPage);
                    setPreviewPage(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 text-[var(--admin-success-text)] font-bold text-xs cursor-pointer"
                >
                  Open in Visual Builder
                </button>
                <button type="button" onClick={() => setPreviewPage(null)} className="p-1.5 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto bg-[var(--admin-surface-alt)] flex justify-center">
              <div
                className={`bg-white text-[#0F2342] rounded-2xl overflow-hidden shadow-2xl border border-slate-200 transition-all ${
                  previewDevice === 'mobile' ? 'w-[375px]' : previewDevice === 'tablet' ? 'w-[640px]' : 'w-full'
                }`}
              >
                <div className="bg-[#0F2342] text-white text-center py-2 px-4 text-xs font-bold">
                  {previewPage.offer || 'ALVINA Official Landing Campaign'}
                </div>
                <div className="p-6 text-center space-y-3 bg-gradient-to-b from-slate-50 to-white">
                  <img
                    src={previewPage.thumbnail || MEDIA_PRESET_IMAGES[0].url}
                    alt={previewPage.name}
                    className="w-full h-56 object-cover rounded-xl shadow"
                  />
                  <h2 className="text-xl font-black text-[#0F2342]">{previewPage.name}</h2>
                  <p className="text-xs text-slate-600 max-w-xl mx-auto">
                    {previewPage.seoDescription || 'Shared Live Inventory — All prices & stock sync directly with ALVINA Admin.'}
                  </p>
                </div>
                <div className="p-5 bg-slate-50 border-t border-slate-200">
                  <div className="text-xs font-bold text-[#0F2342] mb-3">
                    Live Featured Shared Products ({Math.min(4, products.length)})
                  </div>
                  <div className={`grid gap-3 ${previewDevice === 'mobile' ? 'grid-cols-2' : 'grid-cols-4'}`}>
                    {products.slice(0, 4).map((p) => (
                      <div key={p.id} className="bg-white rounded-xl p-2.5 border border-slate-200 shadow-sm">
                        <img src={p.image} alt={p.name} className="w-full h-28 object-cover rounded-lg mb-2" />
                        <div className="text-[11px] font-bold text-[#0F2342] truncate">{p.name}</div>
                        <div className="text-xs font-black text-[#2563EB] font-mono mt-0.5">৳{p.price}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: SCHEDULE PUBLISH                                               */}
      {/* ===================================================================== */}
      {scheduleTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#070B12]/70 flex items-center justify-center p-4"
          onClick={() => setScheduleTarget(null)}
        >
          <div
            className="max-w-md w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Schedule Landing Page Publication</h3>
            <p className="text-[var(--admin-text-muted)]">
              Page: <strong className="text-[var(--admin-text)]">{scheduleTarget.name}</strong>
            </p>
            <input
              type="datetime-local"
              value={scheduleDatetime}
              onChange={(e) => setScheduleDatetime(e.target.value)}
              className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setScheduleTarget(null)}
                className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-soft-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSchedule}
                className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold cursor-pointer"
              >
                Confirm Schedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: LEAD DETAILS & NOTES                                           */}
      {/* ===================================================================== */}
      {viewingLead && (
        <div
          className="fixed inset-0 z-50 bg-[#070B12]/70 flex items-center justify-center p-4"
          onClick={() => setViewingLead(null)}
        >
          <div
            className="max-w-lg w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <div className="text-sm font-bold text-[var(--admin-text)]">
                  {viewingLead.name} <span className="font-mono text-[#60A5FA]">({viewingLead.leadCode})</span>
                </div>
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  {viewingLead.pageName} · {viewingLead.campaign}
                </div>
              </div>
              <button type="button" onClick={() => setViewingLead(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div>
                <span className="text-[var(--admin-text-muted)] block">Phone</span>
                <span className="font-mono font-bold text-[var(--admin-text)]">{viewingLead.phone}</span>
              </div>
              <div>
                <span className="text-[var(--admin-text-muted)] block">Email</span>
                <span className="text-[var(--admin-text)]">{viewingLead.email}</span>
              </div>
              <div>
                <span className="text-[var(--admin-text-muted)] block">Interested Product</span>
                <span className="text-[var(--admin-text)] font-semibold">{viewingLead.productName}</span>
              </div>
              <div>
                <span className="text-[var(--admin-text-muted)] block">City & Time</span>
                <span className="text-[var(--admin-text)]">{viewingLead.city} · {viewingLead.submissionDate}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>Staff Notes ({viewingLead.notes.length})</span>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1.5">
                {viewingLead.notes.map((n, i) => (
                  <div key={i} className="p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-soft-text)]">
                    {n}
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddLeadNote();
                  }}
                  placeholder="Add follow-up note..."
                  className="flex-1 px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                />
                <button
                  type="button"
                  onClick={handleAddLeadNote}
                  className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold cursor-pointer"
                >
                  Add Note
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--admin-border)] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleConvertToCustomer(viewingLead)}
                className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] font-bold cursor-pointer"
              >
                Convert to Customer
              </button>
              <button
                type="button"
                onClick={() => {
                  handleConvertLeadToOrder(viewingLead);
                  setViewingLead(null);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-500 text-[var(--admin-success-text)] font-bold cursor-pointer"
              >
                Convert to Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
