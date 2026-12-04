import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowRight,
  Calendar,
  Code2,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  FlaskConical,
  Globe,
  History,
  Image as ImageIcon,
  LayoutTemplate,
  Link2,
  Megaphone,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ContentPublishStatus,
  CustomLandingTemplate,
  LandingPage,
  LandingRedirectRule,
  Language,
  MarketingCampaign,
  Product,
  StaffMember,
} from '../../../types';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  buildPreviewUrl,
  normalizeWorkflowStatus,
  validateBeforePublish,
} from '../../../services/publishing/publishingService';
import { toSafeSlug } from '../services/landingSecurityService';
import { landingV2Service } from '../../../services/api/landingService';
import { GalleryImageField } from '../../../components/media/GalleryImageField';
import { toastManager } from '../../../services/notifications/toastManager';

export const LANDING_PAGE_CATEGORIES: NonNullable<LandingPage['pageCategory']>[] = [
  'General / Brand',
  'Dress',
  'Skincare',
  'Beauty Parlour',
  'Campaign',
  'Offers',
  'Product Collection',
  'Product Promotion',
  'Service Booking',
  'Lead Generation',
  'Seasonal / Festival',
  'Coming Soon',
];

const WEBSITE_SECTIONS: NonNullable<LandingPage['websiteSection']>[] = [
  'Dress',
  'Skincare',
  'Beauty Parlour',
  'General',
];

interface LandingAllPagesViewProps {
  landings: LandingPage[];
  products: Product[];
  staff?: StaffMember[];
  campaigns?: MarketingCampaign[];
  customTemplates?: CustomLandingTemplate[];
  landingRedirects?: LandingRedirectRule[];
  onSaveLanding: (landing: LandingPage) => void;
  onDeleteLanding: (landingId: number) => void;
  onSaveLandingRedirects?: (next: LandingRedirectRule[]) => void;
  onRestoreLandingBackup?: (backupJson: unknown) => Promise<{ ok: boolean; landing?: LandingPage; error?: string }>;
  onOpenBuilder: (landing: LandingPage) => void;
  onOpenTemplates?: () => void;
  onOpenImporter?: (landing?: LandingPage) => void;
  onNavigate: (pageId: string) => void;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

const STATUS_BADGE_MAP: Record<string, string> = {
  Published: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  Active: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  Draft: 'bg-slate-500/15 text-[var(--admin-text-muted)] border-[var(--admin-border)]',
  'In Review': 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30',
  Scheduled: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
  Unpublished: 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/30',
  Inactive: 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/30',
  Archived: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
};

export const LandingAllPagesView: React.FC<LandingAllPagesViewProps> = ({
  landings,
  products,
  staff = [],
  campaigns = [],
  landingRedirects = [],
  onSaveLanding,
  onDeleteLanding,
  onSaveLandingRedirects,
  onRestoreLandingBackup,
  onOpenBuilder,
  onOpenTemplates,
  onOpenImporter,
  onNavigate,
  userRole = 'Admin',
  userName = 'Admin Staff',
  staffGrantedPermissions,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';

  const canCreate = permissionService.hasPermission(userRole, 'landing_pages.create', staffGrantedPermissions);
  const canEdit = permissionService.hasPermission(userRole, 'landing_pages.edit', staffGrantedPermissions);
  const canPublish = permissionService.hasPermission(userRole, 'landing_pages.publish', staffGrantedPermissions);
  const canArchive = permissionService.hasPermission(userRole, 'landing_pages.archive', staffGrantedPermissions);
  const canDelete = permissionService.hasPermission(userRole, 'landing_pages.delete', staffGrantedPermissions);
  const canSeo = permissionService.hasPermission(userRole, 'landing_pages.seo.manage', staffGrantedPermissions);

  const restoreFileRef = useRef<HTMLInputElement | null>(null);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ContentPublishStatus>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sectionFilter, setSectionFilter] = useState('ALL');
  const [creatorFilter, setCreatorFilter] = useState('ALL');
  const [createdFrom, setCreatedFrom] = useState('');
  const [createdTo, setCreatedTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Create New Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newCategory, setNewCategory] = useState<NonNullable<LandingPage['pageCategory']>>('Campaign');
  const [newSection, setNewSection] = useState<NonNullable<LandingPage['websiteSection']>>('Dress');
  const [newCampaign, setNewCampaign] = useState('');
  const [newThumbnail, setNewThumbnail] = useState('');
  const [newOgImage, setNewOgImage] = useState('');
  const [newSeoTitle, setNewSeoTitle] = useState('');
  const [newSeoDesc, setNewSeoDesc] = useState('');
  const [newSeoSchema, setNewSeoSchema] = useState('');

  // Modals
  const [deleteTarget, setDeleteTarget] = useState<LandingPage | null>(null);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [scheduleTarget, setScheduleTarget] = useState<LandingPage | null>(null);
  const [scheduleStartInput, setScheduleStartInput] = useState('');
  const [scheduleExpiryInput, setScheduleExpiryInput] = useState('');
  const [redirectModalOpen, setRedirectModalOpen] = useState(false);
  const [redirectFromSlug, setRedirectFromSlug] = useState('');
  const [redirectToSlug, setRedirectToSlug] = useState('');
  const [redirectCode, setRedirectCode] = useState<301 | 302>(301);
  const [auditTarget, setAuditTarget] = useState<LandingPage | null>(null);

  const visibleLandings = useMemo(() => landings.filter((l) => !l.deletedAt), [landings]);

  const kpis = useMemo(() => {
    const normalized = visibleLandings.map((l) => normalizeWorkflowStatus(l.status));
    return {
      total: visibleLandings.length,
      published: normalized.filter((s) => s === 'Published').length,
      draft: normalized.filter((s) => s === 'Draft' || s === 'In Review').length,
      scheduled: normalized.filter((s) => s === 'Scheduled').length,
      unpublished: normalized.filter((s) => s === 'Unpublished').length,
      archived: normalized.filter((s) => s === 'Archived').length,
    };
  }, [visibleLandings]);

  const uniqueCreators = useMemo(() => {
    const names = new Set<string>();
    visibleLandings.forEach((l) => {
      if (l.createdBy) names.add(l.createdBy);
    });
    staff.forEach((s) => {
      if (s.name) names.add(s.name);
    });
    return Array.from(names).sort();
  }, [visibleLandings, staff]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleLandings
      .filter((lp) => {
        const st = normalizeWorkflowStatus(lp.status);
        if (statusFilter !== 'ALL' && st !== statusFilter) return false;
        if (categoryFilter !== 'ALL' && (lp.pageCategory || 'General / Brand') !== categoryFilter) return false;
        if (sectionFilter !== 'ALL' && (lp.websiteSection || 'General') !== sectionFilter) return false;
        if (creatorFilter !== 'ALL' && (lp.createdBy || '') !== creatorFilter) return false;
        if (createdFrom) {
          const cDate = (lp.createdAt || lp.updatedAt || '').slice(0, 10);
          if (cDate && cDate < createdFrom) return false;
        }
        if (createdTo) {
          const cDate = (lp.createdAt || lp.updatedAt || '').slice(0, 10);
          if (cDate && cDate > createdTo) return false;
        }
        if (q) {
          return (
            lp.name.toLowerCase().includes(q) ||
            lp.slug.toLowerCase().includes(q) ||
            String(lp.id).includes(q) ||
            (lp.pageTitle || '').toLowerCase().includes(q) ||
            (lp.campaign || '').toLowerCase().includes(q) ||
            (lp.pageCategory || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '') || Number(b.id) - Number(a.id));
  }, [visibleLandings, statusFilter, categoryFilter, sectionFilter, creatorFilter, createdFrom, createdTo, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAllPage = () => {
    const pageIds = paginated.map((p) => p.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const getDraftPreviewLink = (lp: LandingPage) => {
    const token = lp.draftPreviewToken || '';
    if (token && typeof window !== 'undefined') {
      return `${window.location.origin}/landing/${lp.slug}?previewToken=${encodeURIComponent(token)}`;
    }
    return buildPreviewUrl('landing', lp.slug);
  };

  const handlePreview = (lp: LandingPage) => {
    const st = normalizeWorkflowStatus(lp.status);
    if (st !== 'Published' && lp.draftPreviewToken) {
      window.location.hash = `#preview-landing/${lp.slug}?previewToken=${encodeURIComponent(lp.draftPreviewToken)}`;
      return;
    }
    window.location.hash = buildPreviewUrl('landing', lp.slug);
  };

  const handleCopyPreviewLink = async (lp: LandingPage) => {
    let target = lp;
    if (!lp.draftPreviewToken) {
      const token = `prv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      target = { ...lp, draftPreviewToken: token };
      onSaveLanding(target);
    }
    const url = getDraftPreviewLink(target);
    try {
      await navigator.clipboard.writeText(url);
      toastManager.show('success', isBn ? 'প্রিভিউ লিংক কপি হয়েছে।' : 'Preview link copied.');
    } catch {
      toastManager.show('info', url);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) {
      toastManager.show('error', isBn ? 'নতুন পেজ তৈরির অনুমতি নেই।' : 'Permission denied.');
      return;
    }
    const cleanName = newName.trim();
    if (!cleanName) {
      toastManager.show('error', isBn ? 'পেজের নাম লিখুন।' : 'Page name is required.');
      return;
    }
    const baseSlug = toSafeSlug(newSlug || cleanName);
    const conflict = landings.some((l) => !l.deletedAt && l.slug.toLowerCase() === baseSlug);
    const finalSlug = conflict ? `${baseSlug}-${Math.floor(100 + Math.random() * 899)}` : baseSlug;
    const nowDate = new Date().toISOString().slice(0, 10);

    const created: LandingPage = {
      id: Date.now(),
      name: cleanName,
      pageTitle: cleanName,
      slug: finalSlug,
      merchantId: null,
      offer: newCampaign || newCategory,
      status: 'Draft',
      isVerified: true,
      documents: [],
      pageCategory: newCategory,
      websiteSection: newSection,
      renderMode: 'builder',
      draftPreviewToken: `prv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      campaign: newCampaign || undefined,
      thumbnail: newThumbnail || undefined,
      ogImage: newOgImage || newThumbnail || undefined,
      seoTitle: newSeoTitle.trim() || `${cleanName} | ALVINA`,
      seoDescription: newSeoDesc.trim() || `${cleanName} landing page`,
      seoSchemaJson: newSeoSchema.trim() || undefined,
      lazyLoadImages: true,
      blocks: [],
      version: 1,
      createdBy: userName,
      createdAt: nowDate,
      updatedBy: userName,
      updatedAt: nowDate,
      auditTrail: [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString(),
          user: userName,
          role: userRole,
          action: 'Created Landing Page (Draft)',
          details: `${cleanName} (/${finalSlug}) · ${newCategory} · ${newSection}`,
        },
      ],
    };

    onSaveLanding(created);
    setCreateOpen(false);
    setNewName('');
    setNewSlug('');
    setNewCampaign('');
    setNewThumbnail('');
    setNewOgImage('');
    setNewSeoTitle('');
    setNewSeoDesc('');
    setNewSeoSchema('');
    toastManager.show('success', isBn ? 'নতুন ড্রাফট পেজ তৈরি হয়েছে।' : 'Created Draft landing page.');
    onOpenBuilder(created);
  };

  const handleExportBackup = async (lp: LandingPage) => {
    try {
      const backup = await landingV2Service.exportLandingBackup(lp.id);
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${lp.slug || 'landing'}-backup.json`;
      a.click();
      URL.revokeObjectURL(url);
      toastManager.show('success', isBn ? 'ব্যাকআপ JSON ডাউনলোড হয়েছে।' : 'Backup JSON exported.');
    } catch {
      const fallback = {
        format: 'alvina-landing-backup-v2',
        exportedAt: new Date().toISOString(),
        exportedBy: userName,
        landing: lp,
      };
      const blob = new Blob([JSON.stringify(fallback, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${lp.slug || 'landing'}-backup.json`;
      a.click();
      URL.revokeObjectURL(url);
      toastManager.show('success', isBn ? 'ব্যাকআপ JSON ডাউনলোড হয়েছে।' : 'Backup JSON exported.');
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (onRestoreLandingBackup) {
        const res = await onRestoreLandingBackup(parsed);
        if (res.ok) {
          toastManager.show('success', isBn ? 'ব্যাকআপ থেকে ড্রাফট পেজ রিস্টোর হয়েছে।' : 'Landing page restored as Draft.');
        } else {
          toastManager.show('error', res.error || (isBn ? 'রিস্টোর ব্যর্থ হয়েছে।' : 'Restore failed.'));
        }
      }
    } catch (err: any) {
      toastManager.show('error', err?.message || (isBn ? 'অবৈধ JSON ফাইল।' : 'Invalid JSON backup file.'));
    }
  };

  const handleDuplicate = (lp: LandingPage) => {
    if (!canCreate) {
      toastManager.show('error', isBn ? 'অনুমতি নেই।' : 'Permission denied: Create Landing Page required.');
      return;
    }
    const rand = Math.floor(100 + Math.random() * 899);
    const copy: LandingPage = {
      ...lp,
      id: Date.now(),
      name: `${lp.name} (Copy)`,
      slug: `${lp.slug}-copy-${rand}`,
      status: 'Draft',
      draftPreviewToken: `prv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      lastPublishedAt: undefined,
      scheduledAt: undefined,
      expiryAt: undefined,
      createdBy: userName,
      createdAt: new Date().toISOString().slice(0, 10),
      updatedBy: userName,
      updatedAt: new Date().toISOString().slice(0, 10),
      version: 1,
      auditTrail: [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString(),
          user: userName,
          role: userRole,
          action: 'Duplicated Page',
          details: `Cloned from "${lp.name}" (/${lp.slug})`,
        },
      ],
    };
    onSaveLanding(copy);
    toastManager.show('success', isBn ? 'পেজ ডুপ্লিকেট করে ড্রাফট হিসেবে সংরক্ষণ করা হয়েছে।' : 'Page duplicated as Draft.');
  };

  const handleTogglePublish = (lp: LandingPage) => {
    if (!canPublish) {
      toastManager.show('error', isBn ? 'পাবলিশ করার অনুমতি নেই।' : 'Permission denied: Publish Landing Page required.');
      return;
    }
    const st = normalizeWorkflowStatus(lp.status);
    if (st === 'Published') {
      onSaveLanding({
        ...lp,
        status: 'Unpublished',
        updatedBy: userName,
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      toastManager.show('info', isBn ? 'পেজটি আনপাবলিশ করা হয়েছে।' : `"${lp.name}" unpublished.`);
      return;
    }
    if (lp.renderMode === 'imported_code') {
      if (!lp.importedCode?.html?.trim()) {
        toastManager.show('error', isBn ? 'ইম্পোর্ট করা HTML খালি।' : 'Imported HTML cannot be empty.');
        return;
      }
    } else {
      const check = validateBeforePublish({
        entityType: 'landing',
        title: lp.name,
        slug: lp.slug,
        seoTitle: lp.seoTitle,
        seoDescription: lp.seoDescription,
        blocks: lp.blocks || [],
        existingSlugs: landings.filter((x) => x.id !== lp.id && !x.deletedAt).map((x) => x.slug),
        products,
      });
      if (!check.canPublish) {
        const firstErr = check.checks.find((c) => !c.passed && c.severity === 'error');
        toastManager.show('error', firstErr?.detail || (isBn ? 'পাবলিশ যাচাই ব্যর্থ হয়েছে।' : 'Pre-publish validation failed.'));
        return;
      }
    }
    onSaveLanding({
      ...lp,
      status: 'Published',
      lastPublishedAt: new Date().toISOString(),
      archivedAt: undefined,
      updatedBy: userName,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    toastManager.show('success', isBn ? 'পেজটি সফলভাবে পাবলিশ করা হয়েছে।' : `"${lp.name}" is now Published.`);
  };

  const handleToggleArchive = (lp: LandingPage) => {
    if (!canArchive) {
      toastManager.show('error', isBn ? 'আর্কাইভ করার অনুমতি নেই।' : 'Permission denied.');
      return;
    }
    const st = normalizeWorkflowStatus(lp.status);
    if (st === 'Archived') {
      onSaveLanding({
        ...lp,
        status: 'Draft',
        archivedAt: undefined,
        updatedBy: userName,
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      toastManager.show('success', isBn ? 'পেজটি আর্কাইভ থেকে রিস্টোর হয়েছে।' : `"${lp.name}" restored to Draft.`);
    } else {
      onSaveLanding({
        ...lp,
        status: 'Archived',
        archivedAt: new Date().toISOString(),
        updatedBy: userName,
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      toastManager.show('info', isBn ? 'পেজটি আর্কাইভ করা হয়েছে।' : `"${lp.name}" archived.`);
    }
  };

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleTarget || !canPublish) return;
    if (!scheduleStartInput) {
      toastManager.show('error', isBn ? 'শিডিউল তারিখ ও সময় দিন।' : 'Select a scheduled publish date and time.');
      return;
    }
    if (scheduleExpiryInput && scheduleExpiryInput <= scheduleStartInput) {
      toastManager.show('error', isBn ? 'মেয়াদোত্তীর্ণ তারিখ প্রকাশের পর হতে হবে।' : 'Expiry date must be later than publish date.');
      return;
    }
    onSaveLanding({
      ...scheduleTarget,
      status: 'Scheduled',
      scheduledAt: scheduleStartInput,
      expiryAt: scheduleExpiryInput || undefined,
      updatedBy: userName,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    toastManager.show('success', isBn ? 'পেজটি শিডিউল করা হয়েছে।' : `Scheduled "${scheduleTarget.name}".`);
    setScheduleTarget(null);
  };

  const handleBulkStatus = (nextStatus: ContentPublishStatus) => {
    if (selectedIds.length === 0) return;
    if ((nextStatus === 'Published' || nextStatus === 'Unpublished') && !canPublish) {
      toastManager.show('error', isBn ? 'পাবলিশ অনুমতি প্রয়োজন।' : 'Publish permission required.');
      return;
    }
    if (nextStatus === 'Archived' && !canArchive) {
      toastManager.show('error', isBn ? 'আর্কাইভ অনুমতি প্রয়োজন।' : 'Archive permission required.');
      return;
    }
    let updatedCount = 0;
    selectedIds.forEach((id) => {
      const target = landings.find((l) => l.id === id);
      if (!target) return;
      onSaveLanding({
        ...target,
        status: nextStatus,
        lastPublishedAt: nextStatus === 'Published' ? new Date().toISOString() : target.lastPublishedAt,
        archivedAt: nextStatus === 'Archived' ? new Date().toISOString() : undefined,
        updatedBy: userName,
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      updatedCount += 1;
    });
    setSelectedIds([]);
    toastManager.show('success', isBn ? `${updatedCount}টি পেজ আপডেট হয়েছে।` : `Updated ${updatedCount} page(s) to ${nextStatus}.`);
  };

  const handleAddRedirect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSeo || !onSaveLandingRedirects) return;
    const fromClean = toSafeSlug(redirectFromSlug);
    const toClean = toSafeSlug(redirectToSlug);
    if (!fromClean || !toClean || fromClean === toClean) {
      toastManager.show('error', isBn ? 'ভিন্ন সোর্স ও টার্গেট স্লাগ দিন।' : 'Provide distinct source and target slugs.');
      return;
    }
    const targetPage = landings.find((l) => l.slug.toLowerCase() === toClean);
    const rule: LandingRedirectRule = {
      id: `redir-${Date.now()}`,
      fromSlug: fromClean,
      toSlug: toClean,
      targetPageId: targetPage?.id,
      statusCode: redirectCode,
      isActive: true,
      hits: 0,
      createdBy: userName,
      createdAt: new Date().toISOString(),
    };
    const next = [rule, ...landingRedirects.filter((r) => r.fromSlug.toLowerCase() !== fromClean)];
    onSaveLandingRedirects(next);
    setRedirectFromSlug('');
    setRedirectToSlug('');
    toastManager.show('success', isBn ? 'রিডাইরেক্ট সংরক্ষিত হয়েছে।' : `Redirect /landing/${fromClean} -> /landing/${toClean} (${redirectCode}) saved.`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#A085AB]/15 text-[#A085AB] flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </span>
            <span>{isBn ? 'সকল ল্যান্ডিং পেজ' : 'All Landing Pages'}</span>
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'সব ক্যাম্পেইন, প্রোডাক্ট ও সার্ভিস ল্যান্ডিং পেজ তৈরি, শিডিউল, প্রিভিউ, ব্যাকআপ এবং ৩0১ রিডাইরেক্ট পরিচালনা করুন।'
              : 'Manage landing pages across Dress, Skincare, Beauty Parlour, schedules, private draft previews, JSON backups, and 301 redirects.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canSeo && (
            <button
              type="button"
              onClick={() => setRedirectModalOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] hover:border-[#A085AB] text-[var(--admin-text)] border border-[var(--admin-border)] flex items-center gap-1.5 cursor-pointer"
            >
              <Link2 className="w-4 h-4 text-[#A085AB]" />
              <span>{isBn ? `রিডাইরেক্ট (${landingRedirects.length})` : `Redirects (${landingRedirects.length})`}</span>
            </button>
          )}
          {canCreate && (
            <>
              <input
                ref={restoreFileRef}
                type="file"
                accept=".json,application/json"
                onChange={handleRestoreFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => restoreFileRef.current?.click()}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] hover:border-[#A085AB] text-[var(--admin-text)] border border-[var(--admin-border)] flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#A085AB]" />
                <span>{isBn ? 'ব্যাকআপ রিস্টোর' : 'Restore JSON'}</span>
              </button>
              <button
                type="button"
                onClick={() => (onOpenTemplates ? onOpenTemplates() : onNavigate('all_landing_pages'))}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] hover:border-[#A085AB] text-[var(--admin-text)] border border-[var(--admin-border)] flex items-center gap-1.5 cursor-pointer"
              >
                <LayoutTemplate className="w-4 h-4 text-[#A085AB]" />
                <span>{isBn ? 'টেমপ্লেট' : 'Templates'}</span>
              </button>
              <button
                type="button"
                onClick={() => (onOpenImporter ? onOpenImporter() : onNavigate('all_landing_pages'))}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] hover:border-[#A085AB] text-[var(--admin-text)] border border-[var(--admin-border)] flex items-center gap-1.5 cursor-pointer"
              >
                <Code2 className="w-4 h-4 text-[#A085AB]" />
                <span>{isBn ? 'কোড ইম্পোর্ট' : 'Import Code'}</span>
              </button>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>{isBn ? 'নতুন পেজ তৈরি' : 'Create Page'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { key: 'ALL', label: isBn ? 'মোট পেজ' : 'Total Pages', value: kpis.total, accent: 'text-[var(--admin-text)]' },
          { key: 'Published', label: isBn ? 'পাবলিশড' : 'Published', value: kpis.published, accent: 'text-emerald-600 dark:text-emerald-400' },
          { key: 'Draft', label: isBn ? 'ড্রাফট' : 'Draft', value: kpis.draft, accent: 'text-[var(--admin-text-muted)]' },
          { key: 'Scheduled', label: isBn ? 'শিডিউলড' : 'Scheduled', value: kpis.scheduled, accent: 'text-amber-600 dark:text-amber-400' },
          { key: 'Unpublished', label: isBn ? 'আনপাবলিশড' : 'Unpublished', value: kpis.unpublished, accent: 'text-orange-600 dark:text-orange-400' },
          { key: 'Archived', label: isBn ? 'আর্কাইভড' : 'Archived', value: kpis.archived, accent: 'text-rose-600 dark:text-rose-400' },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => {
              setStatusFilter(card.key as any);
              setPage(1);
            }}
            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
              statusFilter === card.key
                ? 'bg-[#A085AB]/10 border-[#A085AB]'
                : 'bg-[var(--admin-surface)] border-[var(--admin-border)] hover:bg-[var(--admin-surface-alt)]'
            }`}
          >
            <div className="text-[11px] font-semibold text-[var(--admin-text-muted)]">{card.label}</div>
            <div className={`text-2xl font-bold mt-1 tabular-nums ${card.accent}`}>{card.value}</div>
          </button>
        ))}
      </div>

      {/* Search, Filter & Bulk Actions Bar */}
      <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder={isBn ? 'পেজের নাম, স্লাগ বা ক্যাটাগরি দিয়ে খুঁজুন...' : 'Search by page name, ID, slug, or category...'}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none focus:border-[#A085AB]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as any);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none"
            >
              <option value="ALL">{isBn ? 'সব স্ট্যাটাস' : 'All Statuses'}</option>
              <option value="Published">{isBn ? 'পাবলিশড' : 'Published'}</option>
              <option value="Draft">{isBn ? 'ড্রাফট' : 'Draft'}</option>
              <option value="Scheduled">{isBn ? 'শিডিউলড' : 'Scheduled'}</option>
              <option value="Unpublished">{isBn ? 'আনপাবলিশড' : 'Unpublished'}</option>
              <option value="Archived">{isBn ? 'আর্কাইভড' : 'Archived'}</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                showFilters
                  ? 'bg-[#A085AB]/15 border-[#A085AB] text-[#A085AB]'
                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)]'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{isBn ? 'ফিল্টার' : 'Filters'}</span>
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="pt-3 border-t border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
            <div>
              <label className="block text-[10px] font-bold text-[var(--admin-text-muted)] uppercase mb-1">
                {isBn ? 'পেজ ক্যাটাগরি' : 'Page Category'}
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="ALL">{isBn ? 'সব ক্যাটাগরি' : 'All Categories'}</option>
                {LANDING_PAGE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[var(--admin-text-muted)] uppercase mb-1">
                {isBn ? 'বিজনেস সেকশন' : 'Website Section'}
              </label>
              <select
                value={sectionFilter}
                onChange={(e) => {
                  setSectionFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="ALL">{isBn ? 'সব সেকশন' : 'All Sections'}</option>
                {WEBSITE_SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[var(--admin-text-muted)] uppercase mb-1">
                {isBn ? 'তৈরিকারী' : 'Created By'}
              </label>
              <select
                value={creatorFilter}
                onChange={(e) => {
                  setCreatorFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="ALL">{isBn ? 'সকল স্টাফ' : 'All Staff'}</option>
                {uniqueCreators.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[var(--admin-text-muted)] uppercase mb-1">
                {isBn ? 'শুরুর তারিখ' : 'Created From'}
              </label>
              <input
                type="date"
                value={createdFrom}
                onChange={(e) => setCreatedFrom(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[var(--admin-text-muted)] uppercase mb-1">
                {isBn ? 'শেষ তারিখ' : 'Created To'}
              </label>
              <input
                type="date"
                value={createdTo}
                onChange={(e) => setCreatedTo(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('ALL');
                  setSectionFilter('ALL');
                  setCreatorFilter('ALL');
                  setCreatedFrom('');
                  setCreatedTo('');
                  setStatusFilter('ALL');
                  setSearchQuery('');
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'রিসেট' : 'Reset'}
              </button>
            </div>
          </div>
        )}

        {selectedIds.length > 0 && (
          <div className="pt-3 border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[var(--admin-text)]">
              {isBn ? `${selectedIds.length}টি নির্বাচিত` : `${selectedIds.length} selected`}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {canPublish && (
                <>
                  <button
                    type="button"
                    onClick={() => handleBulkStatus('Published')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 font-semibold cursor-pointer"
                  >
                    {isBn ? 'পাবলিশ করুন' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkStatus('Unpublished')}
                    className="px-3 py-1.5 rounded-lg bg-orange-500/15 text-orange-600 dark:text-orange-300 border border-orange-500/30 font-semibold cursor-pointer"
                  >
                    {isBn ? 'আনপাবলিশ করুন' : 'Unpublish'}
                  </button>
                </>
              )}
              {canArchive && (
                <button
                  type="button"
                  onClick={() => handleBulkStatus('Archived')}
                  className="px-3 py-1.5 rounded-lg bg-slate-500/15 text-[var(--admin-text)] border border-[var(--admin-border)] font-semibold cursor-pointer"
                >
                  {isBn ? 'আর্কাইভ' : 'Archive'}
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setBulkDeleteConfirm(true)}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30 font-semibold cursor-pointer"
                >
                  {isBn ? 'মুছুন' : 'Delete'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Pages Table */}
      <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={paginated.length > 0 && paginated.every((p) => selectedIds.includes(p.id))}
                    onChange={toggleSelectAllPage}
                    className="accent-[#A085AB] cursor-pointer"
                  />
                </th>
                <th className="p-3.5">{isBn ? 'পেজ ও ক্যাটাগরি' : 'Page & Category'}</th>
                <th className="p-3.5">{isBn ? 'URL / প্রাইভেট প্রিভিউ' : 'URL & Preview'}</th>
                <th className="p-3.5">{isBn ? 'বিজনেস সেকশন' : 'Section'}</th>
                <th className="p-3.5">{isBn ? 'মোড' : 'Mode'}</th>
                <th className="p-3.5">{isBn ? 'তারিখ' : 'Dates'}</th>
                <th className="p-3.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-[var(--admin-text-muted)]">
                    <div className="max-w-md mx-auto space-y-2">
                      <FileText className="w-8 h-8 mx-auto opacity-40" />
                      <div className="font-semibold text-[var(--admin-text)]">
                        {isBn ? 'কোনো ল্যান্ডিং পেজ পাওয়া যায়নি' : 'No landing pages found'}
                      </div>
                      <p className="text-[11px]">
                        {isBn
                          ? 'নতুন পেজ তৈরি করুন, টেমপ্লেট বাছাই করুন বা কোড ইম্পোর্ট করুন।'
                          : 'Create a new page, choose a template, or import custom HTML/CSS/JS.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginated.map((lp) => {
                  const normStatus = normalizeWorkflowStatus(lp.status);
                  const abRunning = lp.abTest?.enabled && lp.abTest.status === 'Running';
                  return (
                    <tr key={lp.id} className="hover:bg-[var(--admin-surface-alt)]/70 transition-colors">
                      <td className="p-3.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(lp.id)}
                          onChange={() => toggleSelect(lp.id)}
                          className="accent-[#A085AB] cursor-pointer"
                        />
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          {lp.thumbnail ? (
                            <img
                              src={lp.thumbnail}
                              alt={lp.name}
                              loading="lazy"
                              decoding="async"
                              className="w-11 h-11 rounded-xl object-cover border border-[var(--admin-border)] shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-center shrink-0 text-[var(--admin-text-muted)]">
                              <ImageIcon className="w-4 h-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-[var(--admin-text)] truncate max-w-[220px]">{lp.name}</div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span className="px-1.5 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] text-[var(--admin-text-muted)]">
                                {lp.pageCategory || 'General / Brand'}
                              </span>
                              {(lp.campaignLink?.campaignName || lp.campaign) && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#A085AB]/15 text-[#A085AB] text-[10px] font-semibold">
                                  <Megaphone className="w-2.5 h-2.5" />
                                  {lp.campaignLink?.campaignName || lp.campaign}
                                </span>
                              )}
                              {lp.campaignLink?.promoCode && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 text-[10px] font-mono font-semibold">
                                  <Tag className="w-2.5 h-2.5" />
                                  {lp.campaignLink.promoCode}
                                </span>
                              )}
                              {abRunning && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 text-[10px] font-semibold">
                                  <FlaskConical className="w-2.5 h-2.5" />
                                  A/B
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-mono text-[11px] text-[var(--admin-text)]">/landing/{lp.slug}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => handlePreview(lp)}
                            className="text-[10px] text-[#A085AB] hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Globe className="w-3 h-3" />
                            <span>{isBn ? 'প্রিভিউ' : 'Open Preview'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyPreviewLink(lp)}
                            className="text-[10px] text-[var(--admin-text-muted)] hover:text-[#A085AB] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>{isBn ? 'লিংক কপি' : 'Copy Token Link'}</span>
                          </button>
                        </div>
                      </td>
                      <td className="p-3.5 font-semibold text-[var(--admin-text)]">
                        {lp.websiteSection || 'General'}
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] font-semibold text-[var(--admin-text)]">
                          {lp.renderMode === 'imported_code'
                            ? isBn
                              ? 'ইম্পোর্ট কোড'
                              : 'Code Import'
                            : isBn
                            ? 'বিল্ডার'
                            : 'Builder'}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-[10px] text-[var(--admin-text-muted)] space-y-0.5">
                        <div>{(lp.updatedAt || lp.createdAt || '—').slice(0, 10)}</div>
                        {lp.scheduledAt && normStatus === 'Scheduled' && (
                          <div className="text-amber-600 dark:text-amber-400">
                            {lp.scheduledAt.replace('T', ' ').slice(0, 16)}
                          </div>
                        )}
                        {lp.expiryAt && (
                          <div className="text-rose-500">
                            Exp: {lp.expiryAt.replace('T', ' ').slice(0, 16)}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            STATUS_BADGE_MAP[normStatus] || STATUS_BADGE_MAP.Draft
                          }`}
                        >
                          {normStatus}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center justify-end gap-1 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handlePreview(lp)}
                            title={isBn ? 'প্রিভিউ' : 'Preview'}
                            className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:border-[#A085AB] text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() =>
                                lp.renderMode === 'imported_code' && onOpenImporter
                                  ? onOpenImporter(lp)
                                  : onOpenBuilder(lp)
                              }
                              title={isBn ? 'এডিট' : 'Edit'}
                              className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:border-[#A085AB] text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canCreate && (
                            <button
                              type="button"
                              onClick={() => handleDuplicate(lp)}
                              title={isBn ? 'ডুপ্লিকেট' : 'Duplicate'}
                              className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleExportBackup(lp)}
                            title={isBn ? 'JSON ব্যাকআপ এক্সপোর্ট' : 'Export JSON Backup'}
                            className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          {canPublish && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleTogglePublish(lp)}
                                className={`px-2 py-1.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                                  normStatus === 'Published'
                                    ? 'bg-orange-500/10 text-orange-600 dark:text-orange-300 border-orange-500/30'
                                    : 'bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white border-transparent'
                                }`}
                              >
                                {normStatus === 'Published'
                                  ? isBn
                                    ? 'আনপাবলিশ'
                                    : 'Unpublish'
                                  : isBn
                                  ? 'পাবলিশ'
                                  : 'Publish'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setScheduleTarget(lp);
                                  setScheduleStartInput(lp.scheduledAt || new Date(Date.now() + 3600000).toISOString().slice(0, 16));
                                  setScheduleExpiryInput(lp.expiryAt || '');
                                }}
                                title={isBn ? 'শিডিউল ও মেয়াদ' : 'Schedule & Expiry'}
                                className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:text-amber-500 text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
                              >
                                <Calendar className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {canArchive && (
                            <button
                              type="button"
                              onClick={() => handleToggleArchive(lp)}
                              title={normStatus === 'Archived' ? (isBn ? 'রিস্টোর' : 'Restore') : isBn ? 'আর্কাইভ' : 'Archive'}
                              className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
                            >
                              {normStatus === 'Archived' ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setAuditTarget(lp)}
                            title={isBn ? 'ইতিহাস' : 'Audit Trail'}
                            className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(lp)}
                              title={isBn ? 'মুছুন' : 'Delete'}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/25 cursor-pointer"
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

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--admin-text-muted)]">
          <span>
            {isBn
              ? `${filtered.length}টির মধ্যে ${filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, filtered.length)}`
              : `Showing ${filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, filtered.length)} of ${filtered.length}`}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] disabled:opacity-40 cursor-pointer"
            >
              {isBn ? 'আগে' : 'Prev'}
            </button>
            <span className="px-2 font-mono font-bold text-[var(--admin-text)]">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] disabled:opacity-40 cursor-pointer"
            >
              {isBn ? 'পরে' : 'Next'}
            </button>
          </div>
        </div>
      </div>

      {/* Create New Page Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setCreateOpen(false)}>
          <form
            onSubmit={handleCreateSubmit}
            className="max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'নতুন ল্যান্ডিং পেজ তৈরি' : 'Create Landing Page'}
              </h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'পেজের নাম *' : 'Page Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    if (!newSlug) setNewSlug(toSafeSlug(e.target.value));
                  }}
                  placeholder={isBn ? 'যেমন: ঈদ ড্রেস কালেকশন' : 'e.g. Eid Dress Launch'}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#A085AB]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'URL স্লাগ' : 'URL Slug'}
                </label>
                <input
                  type="text"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                  placeholder="eid-dress-launch"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none focus:border-[#A085AB]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'পেজ ক্যাটাগরি' : 'Page Category'}
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {LANDING_PAGE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'বিজনেস সেকশন' : 'Website Section'}
                </label>
                <select
                  value={newSection}
                  onChange={(e) => setNewSection(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {WEBSITE_SECTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ক্যাম্পেইন লিংক (ঐচ্ছিক)' : 'Linked Campaign (Optional)'}
              </label>
              <select
                value={newCampaign}
                onChange={(e) => setNewCampaign(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="">{isBn ? 'কোনোটি নয়' : 'None'}</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <GalleryImageField
              label={isBn ? 'থাম্বনেইল ছবি' : 'Thumbnail Image'}
              value={newThumbnail}
              onChange={setNewThumbnail}
              folder="Landing Pages"
              lang={lang}
            />

            <GalleryImageField
              label={isBn ? 'OG শেয়ার ছবি (SEO)' : 'OG Social Share Image (SEO)'}
              value={newOgImage}
              onChange={setNewOgImage}
              folder="Landing Pages"
              lang={lang}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'SEO টাইটেল' : 'SEO Title'}
                </label>
                <input
                  type="text"
                  value={newSeoTitle}
                  onChange={(e) => setNewSeoTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'SEO মেটা বিবরণ' : 'SEO Meta Description'}
                </label>
                <input
                  type="text"
                  value={newSeoDesc}
                  onChange={(e) => setNewSeoDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'স্কিমা JSON-LD (ঐচ্ছিক)' : 'Schema JSON-LD (Optional)'}
              </label>
              <textarea
                rows={3}
                value={newSeoSchema}
                onChange={(e) => setNewSeoSchema(e.target.value)}
                placeholder='{"@context":"https://schema.org","@type":"WebPage"}'
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer transition-colors"
              >
                {isBn ? 'ড্রাফট তৈরি ও বিল্ডারে খুলুন' : 'Create Draft & Open Builder'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setDeleteTarget(null)}>
          <div className="max-w-md w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'ল্যান্ডিং পেজ মুছবেন?' : 'Delete Landing Page?'}
            </h3>
            <p className="text-[var(--admin-text-muted)] leading-relaxed">
              {isBn
                ? `"${deleteTarget.name}" মুছে ফেলা হবে। প্রোডাক্ট, অর্ডার বা গ্যালারির ছবি অপরিবর্তিত থাকবে।`
                : `Delete "${deleteTarget.name}" (/landing/${deleteTarget.slug})? Products, orders, and Gallery media remain untouched.`}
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
                onClick={() => {
                  onDeleteLanding(deleteTarget.id);
                  setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
                  toastManager.show('info', isBn ? 'পেজ মুছে ফেলা হয়েছে।' : `Deleted "${deleteTarget.name}".`);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white keep-white font-bold cursor-pointer"
              >
                {isBn ? 'নিশ্চিত মুছুন' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Modal */}
      {bulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setBulkDeleteConfirm(false)}>
          <div className="max-w-md w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? `${selectedIds.length}টি পেজ মুছবেন?` : `Delete ${selectedIds.length} Selected Pages?`}
            </h3>
            <p className="text-[var(--admin-text-muted)]">
              {isBn ? 'প্রোডাক্ট, অর্ডার ও গ্যালারির ছবি অক্ষত থাকবে।' : 'Products, orders, and Gallery media remain intact.'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkDeleteConfirm(false)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  selectedIds.forEach((id) => onDeleteLanding(id));
                  toastManager.show('info', isBn ? 'নির্বাচিত পেজ মুছে ফেলা হয়েছে।' : `Deleted ${selectedIds.length} page(s).`);
                  setSelectedIds([]);
                  setBulkDeleteConfirm(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white keep-white font-bold cursor-pointer"
              >
                {isBn ? 'মুছুন' : 'Delete Selected'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Publication & Expiry Modal */}
      {scheduleTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setScheduleTarget(null)}>
          <form
            onSubmit={handleSaveSchedule}
            className="max-w-md w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#A085AB]" />
                <span>{isBn ? 'শিডিউল ও মেয়াদ নির্ধারণ' : 'Schedule Launch & Expiry'}</span>
              </h3>
              <button type="button" onClick={() => setScheduleTarget(null)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <div className="font-bold text-[var(--admin-text)] mb-2">{scheduleTarget.name}</div>
              <label className="block text-[var(--admin-text-muted)] font-semibold mb-1">
                {isBn ? 'প্রকাশের সময় *' : 'Publish Date & Time *'}
              </label>
              <input
                type="datetime-local"
                required
                value={scheduleStartInput}
                onChange={(e) => setScheduleStartInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#A085AB]"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] font-semibold mb-1">
                {isBn ? 'স্বয়ংক্রিয় মেয়াদ শেষ (ঐচ্ছিক)' : 'Auto-Expiry Date & Time (Optional)'}
              </label>
              <input
                type="datetime-local"
                value={scheduleExpiryInput}
                onChange={(e) => setScheduleExpiryInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#A085AB]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setScheduleTarget(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer transition-colors"
              >
                {isBn ? 'শিডিউল সংরক্ষণ' : 'Save Schedule'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Custom URL & Redirects Manager Modal */}
      {redirectModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setRedirectModalOpen(false)}>
          <div className="max-w-2xl w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-[#A085AB]" />
                  <span>{isBn ? '৩0১/৩0২ URL রিডাইরেক্ট ম্যানেজার' : '301/302 URL Redirect Manager'}</span>
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                  {isBn
                    ? 'পাবলিশড পেজের স্লাগ পরিবর্তন হলে স্বয়ংক্রিয় ৩0১ রিডাইরেক্ট তৈরি হয়।'
                    : 'Published slug edits automatically generate 301 redirects.'}
                </p>
              </div>
              <button type="button" onClick={() => setRedirectModalOpen(false)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddRedirect} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                value={redirectFromSlug}
                onChange={(e) => setRedirectFromSlug(e.target.value)}
                placeholder={isBn ? 'পুরনো স্লাগ' : 'Old slug'}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
              <input
                type="text"
                value={redirectToSlug}
                onChange={(e) => setRedirectToSlug(e.target.value)}
                placeholder={isBn ? 'নতুন স্লাগ' : 'Target slug'}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
              <select
                value={redirectCode}
                onChange={(e) => setRedirectCode(Number(e.target.value) as 301 | 302)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value={301}>301</option>
                <option value={302}>302</option>
              </select>
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer transition-colors"
              >
                {isBn ? 'যোগ করুন' : 'Add'}
              </button>
            </form>

            <div className="flex-1 overflow-y-auto divide-y divide-[var(--admin-border)] border border-[var(--admin-border)] rounded-xl">
              {landingRedirects.length === 0 ? (
                <div className="p-6 text-center text-[var(--admin-text-muted)]">
                  {isBn ? 'এখনো কোনো রিডাইরেক্ট নেই।' : 'No redirect rules yet.'}
                </div>
              ) : (
                landingRedirects.map((r) => (
                  <div key={r.id} className="p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 font-mono">
                      <div className="flex items-center gap-2 text-[var(--admin-text)] font-semibold">
                        <span>/landing/{r.fromSlug}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#A085AB]" />
                        <span className="text-emerald-600 dark:text-emerald-400">/landing/{r.toSlug}</span>
                        <span className="px-1.5 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px]">
                          {r.statusCode}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onSaveLandingRedirects?.(
                            landingRedirects.map((x) => (x.id === r.id ? { ...x, isActive: !x.isActive } : x))
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                          r.isActive
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                            : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
                        }`}
                      >
                        {r.isActive ? (isBn ? 'সক্রিয়' : 'Active') : isBn ? 'বিরত' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveLandingRedirects?.(landingRedirects.filter((x) => x.id !== r.id))}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Audit Trail Modal */}
      {auditTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setAuditTarget(null)}>
          <div className="max-w-lg w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#A085AB]" />
                <span>{auditTarget.name}</span>
              </h3>
              <button type="button" onClick={() => setAuditTarget(null)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-2">
              {(auditTarget.auditTrail || []).length === 0 ? (
                <div className="p-4 text-center text-[var(--admin-text-muted)]">
                  {auditTarget.createdBy || 'Admin'} • {auditTarget.updatedAt || '—'}
                </div>
              ) : (
                (auditTarget.auditTrail || []).map((entry) => (
                  <div key={entry.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[var(--admin-text)]">{entry.action}</span>
                      <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">{entry.details}</div>
                    <div className="text-[10px] text-[#A085AB] mt-0.5">
                      {entry.user} ({entry.role || 'Staff'})
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
