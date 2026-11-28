import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  FlaskConical,
  Globe,
  History,
  Link2,
  Megaphone,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  ContentPublishStatus,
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
import { toastManager } from '../../../services/notifications/toastManager';

interface LandingAllPagesViewProps {
  landings: LandingPage[];
  products: Product[];
  staff?: StaffMember[];
  campaigns?: MarketingCampaign[];
  landingRedirects?: LandingRedirectRule[];
  onSaveLanding: (landing: LandingPage) => void;
  onDeleteLanding: (landingId: number) => void;
  onSaveLandingRedirects?: (next: LandingRedirectRule[]) => void;
  onOpenBuilder: (landing: LandingPage) => void;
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
  landingRedirects = [],
  onSaveLanding,
  onDeleteLanding,
  onSaveLandingRedirects,
  onOpenBuilder,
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

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ContentPublishStatus>('ALL');
  const [templateFilter, setTemplateFilter] = useState('ALL');
  const [creatorFilter, setCreatorFilter] = useState('ALL');
  const [createdFrom, setCreatedFrom] = useState('');
  const [createdTo, setCreatedTo] = useState('');
  const [publishedFrom, setPublishedFrom] = useState('');
  const [publishedTo, setPublishedTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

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

  const uniqueTemplates = useMemo(
    () => Array.from(new Set(visibleLandings.map((l) => l.templateName || l.templateId || 'Custom'))).sort(),
    [visibleLandings]
  );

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
        if (templateFilter !== 'ALL' && (lp.templateName || lp.templateId || 'Custom') !== templateFilter) return false;
        if (creatorFilter !== 'ALL' && (lp.createdBy || '') !== creatorFilter) return false;

        if (createdFrom) {
          const cDate = (lp.createdAt || lp.updatedAt || '').slice(0, 10);
          if (cDate && cDate < createdFrom) return false;
        }
        if (createdTo) {
          const cDate = (lp.createdAt || lp.updatedAt || '').slice(0, 10);
          if (cDate && cDate > createdTo) return false;
        }
        if (publishedFrom) {
          const pDate = (lp.lastPublishedAt || '').slice(0, 10);
          if (!pDate || pDate < publishedFrom) return false;
        }
        if (publishedTo) {
          const pDate = (lp.lastPublishedAt || '').slice(0, 10);
          if (!pDate || pDate > publishedTo) return false;
        }

        if (q) {
          return (
            lp.name.toLowerCase().includes(q) ||
            lp.slug.toLowerCase().includes(q) ||
            String(lp.id).includes(q) ||
            (lp.pageTitle || '').toLowerCase().includes(q) ||
            (lp.campaign || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '') || Number(b.id) - Number(a.id));
  }, [visibleLandings, statusFilter, templateFilter, creatorFilter, createdFrom, createdTo, publishedFrom, publishedTo, searchQuery]);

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

  const handlePreview = (lp: LandingPage) => {
    window.location.hash = buildPreviewUrl('landing', lp.slug);
  };

  const handleDuplicate = (lp: LandingPage) => {
    if (!canCreate) {
      toastManager.show('error', 'Permission denied: Create Landing Page required.');
      return;
    }
    const rand = Math.floor(100 + Math.random() * 899);
    const copy: LandingPage = {
      ...lp,
      id: Date.now(),
      name: `${lp.name} (Copy)`,
      slug: `${lp.slug}-copy-${rand}`,
      status: 'Draft',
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
      toastManager.show('error', 'Permission denied: Publish Landing Page required.');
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
        toastManager.show('error', firstErr?.detail || 'Pre-publish validation failed. Fix errors in Page Builder.');
        return;
      }
      onSaveLanding({
        ...lp,
        status: 'Published',
        lastPublishedAt: new Date().toISOString(),
        archivedAt: undefined,
        updatedBy: userName,
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      toastManager.show('success', isBn ? 'পেজটি সফলভাবে পাবলিশ করা হয়েছে!' : `"${lp.name}" is now Published.`);
    }
  };

  const handleToggleArchive = (lp: LandingPage) => {
    if (!canArchive) {
      toastManager.show('error', 'Permission denied: Archive permission required.');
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
      toastManager.show('error', 'Select a scheduled publish date and time.');
      return;
    }
    if (scheduleExpiryInput && scheduleExpiryInput <= scheduleStartInput) {
      toastManager.show('error', 'Expiry date must be later than the publish date.');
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
    toastManager.show('success', `Scheduled "${scheduleTarget.name}" for ${scheduleStartInput.replace('T', ' ')}.`);
    setScheduleTarget(null);
  };

  const handleBulkStatus = (nextStatus: ContentPublishStatus) => {
    if (selectedIds.length === 0) return;
    if ((nextStatus === 'Published' || nextStatus === 'Unpublished') && !canPublish) {
      toastManager.show('error', 'Publish permission required for bulk publish/unpublish.');
      return;
    }
    if (nextStatus === 'Archived' && !canArchive) {
      toastManager.show('error', 'Archive permission required.');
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
    toastManager.show('success', `Updated ${updatedCount} landing page(s) to ${nextStatus}.`);
  };

  const handleAddRedirect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSeo || !onSaveLandingRedirects) return;
    const fromClean = toSafeSlug(redirectFromSlug);
    const toClean = toSafeSlug(redirectToSlug);
    if (!fromClean || !toClean || fromClean === toClean) {
      toastManager.show('error', 'Provide distinct source and target slugs.');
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
    toastManager.show('success', `Redirect /landing/${fromClean} -> /landing/${toClean} (${redirectCode}) saved.`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EC4899]/15 text-[#EC4899] flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </span>
            <span>{isBn ? 'সকল ল্যান্ডিং পেজ' : 'All Landing Pages'}</span>
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'সকল ক্যাম্পেইন, সিঙ্গেল প্রোডাক্ট, লিড ও কালেকশন ল্যান্ডিং পেজ পরিচালনা, শিডিউল ও রিডাইরেক্ট নিয়ন্ত্রণ করুন।'
              : 'Manage campaign funnels, scheduled launches, custom slugs, 301/302 redirects, and live storefront status.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canSeo && (
            <button
              type="button"
              onClick={() => setRedirectModalOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border border-[var(--admin-border)] flex items-center gap-1.5 cursor-pointer"
            >
              <Link2 className="w-4 h-4 text-[#EC4899]" />
              <span>{isBn ? `URL রিডাইরেক্ট (${landingRedirects.length})` : `URL Redirects (${landingRedirects.length})`}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('import_landing_page')}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border border-[var(--admin-border)] flex items-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-4 h-4 text-[#EC4899]" />
            <span>{isBn ? 'ইম্পোর্ট' : 'Import'}</span>
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={() => onNavigate('create_landing_page')}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#EC4899] hover:bg-[#DB2777] text-white flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'নতুন ল্যান্ডিং পেজ তৈরি' : 'Create Page'}</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { key: 'ALL', label: isBn ? 'মোট পেজ' : 'Total Pages', value: kpis.total, accent: 'text-[var(--admin-text)]' },
          { key: 'Published', label: isBn ? 'পাবলিশড' : 'Published', value: kpis.published, accent: 'text-emerald-500' },
          { key: 'Draft', label: isBn ? 'ড্রাফট' : 'Draft', value: kpis.draft, accent: 'text-slate-500' },
          { key: 'Scheduled', label: isBn ? 'শিডিউলড' : 'Scheduled', value: kpis.scheduled, accent: 'text-amber-500' },
          { key: 'Unpublished', label: isBn ? 'আনপাবলিশড' : 'Unpublished', value: kpis.unpublished, accent: 'text-orange-500' },
          { key: 'Archived', label: isBn ? 'আর্কাইভড' : 'Archived', value: kpis.archived, accent: 'text-rose-500' },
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
                ? 'bg-[#EC4899]/10 border-[#EC4899]/50'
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
              placeholder={isBn ? 'পেজের নাম, ID বা URL স্লাগ দিয়ে খুঁজুন...' : 'Search by Page Name, ID, Slug, or Campaign...'}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none focus:border-[#EC4899]"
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
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
              <option value="In Review">In Review</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Unpublished">Unpublished</option>
              <option value="Archived">Archived</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                showFilters
                  ? 'bg-[#EC4899]/15 border-[#EC4899]/40 text-[#EC4899]'
                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)]'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{isBn ? 'ফিল্টার' : 'Advanced Filters'}</span>
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="pt-3 border-t border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
            <div>
              <label className="block text-[10px] font-bold text-[var(--admin-text-muted)] uppercase mb-1">Template</label>
              <select
                value={templateFilter}
                onChange={(e) => {
                  setTemplateFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="ALL">All Templates</option>
                {uniqueTemplates.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[var(--admin-text-muted)] uppercase mb-1">Staff / Creator</label>
              <select
                value={creatorFilter}
                onChange={(e) => {
                  setCreatorFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="ALL">All Staff</option>
                {uniqueCreators.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[var(--admin-text-muted)] uppercase mb-1">Created From</label>
              <input
                type="date"
                value={createdFrom}
                onChange={(e) => setCreatedFrom(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[var(--admin-text-muted)] uppercase mb-1">Created To</label>
              <input
                type="date"
                value={createdTo}
                onChange={(e) => setCreatedTo(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[var(--admin-text-muted)] uppercase mb-1">Published From</label>
              <input
                type="date"
                value={publishedFrom}
                onChange={(e) => setPublishedFrom(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-[10px] font-bold text-[var(--admin-text-muted)] uppercase mb-1">Published To</label>
                <input
                  type="date"
                  value={publishedTo}
                  onChange={(e) => setPublishedTo(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setTemplateFilter('ALL');
                  setCreatorFilter('ALL');
                  setCreatedFrom('');
                  setCreatedTo('');
                  setPublishedFrom('');
                  setPublishedTo('');
                  setStatusFilter('ALL');
                  setSearchQuery('');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        )}

        {selectedIds.length > 0 && (
          <div className="pt-3 border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[var(--admin-text)]">
              {selectedIds.length} page(s) selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {canPublish && (
                <>
                  <button
                    type="button"
                    onClick={() => handleBulkStatus('Published')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 font-semibold cursor-pointer"
                  >
                    Publish Selected
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkStatus('Unpublished')}
                    className="px-3 py-1.5 rounded-lg bg-orange-500/15 text-orange-600 dark:text-orange-300 border border-orange-500/30 font-semibold cursor-pointer"
                  >
                    Unpublish Selected
                  </button>
                </>
              )}
              {canArchive && (
                <button
                  type="button"
                  onClick={() => handleBulkStatus('Archived')}
                  className="px-3 py-1.5 rounded-lg bg-slate-500/15 text-[var(--admin-text)] border border-[var(--admin-border)] font-semibold cursor-pointer"
                >
                  Archive Selected
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setBulkDeleteConfirm(true)}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30 font-semibold cursor-pointer"
                >
                  Delete Selected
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
                    className="accent-[#EC4899] cursor-pointer"
                  />
                </th>
                <th className="p-3.5">ID</th>
                <th className="p-3.5">Page Name & Campaign</th>
                <th className="p-3.5">URL / Slug</th>
                <th className="p-3.5">Template</th>
                <th className="p-3.5">Created By</th>
                <th className="p-3.5">Dates (Created / Updated / Published)</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-[var(--admin-text-muted)]">
                    <div className="max-w-md mx-auto space-y-2">
                      <FileText className="w-8 h-8 mx-auto opacity-40" />
                      <div className="font-semibold text-[var(--admin-text)]">
                        {isBn ? 'কোনো ল্যান্ডিং পেজ পাওয়া যায়নি' : 'No landing pages match your filters'}
                      </div>
                      <p className="text-[11px]">
                        {isBn
                          ? 'নতুন একটি পেজ তৈরি করুন অথবা টেমপ্লেট লাইব্রেরি থেকে শুরু করুন।'
                          : 'Create a new landing page or import an existing design to start converting traffic.'}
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
                          className="accent-[#EC4899] cursor-pointer"
                        />
                      </td>
                      <td className="p-3.5 font-mono text-[11px] text-[var(--admin-text-muted)]">#{lp.id}</td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={lp.thumbnail || '/src/assets/images/fashion_organza_dress_1791729125639.jpg'}
                            alt={lp.name}
                            className="w-11 h-11 rounded-xl object-cover border border-[var(--admin-border)] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-[var(--admin-text)] truncate max-w-[220px]">
                              {lp.name}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              {lp.campaignLink?.campaignName || lp.campaign ? (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#EC4899]/10 text-[#EC4899] text-[10px] font-semibold">
                                  <Megaphone className="w-2.5 h-2.5" />
                                  {lp.campaignLink?.campaignName || lp.campaign}
                                </span>
                              ) : null}
                              {lp.campaignLink?.promoCode && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 text-[10px] font-mono font-semibold">
                                  <Tag className="w-2.5 h-2.5" />
                                  {lp.campaignLink.promoCode}
                                </span>
                              )}
                              {abRunning && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 text-[10px] font-semibold">
                                  <FlaskConical className="w-2.5 h-2.5" />
                                  A/B Active
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-mono text-[11px] text-[var(--admin-text)]">/landing/{lp.slug}</div>
                        <button
                          type="button"
                          onClick={() => handlePreview(lp)}
                          className="text-[10px] text-[#EC4899] hover:underline inline-flex items-center gap-1 mt-0.5 cursor-pointer"
                        >
                          <Globe className="w-3 h-3" />
                          <span>Open Live URL</span>
                        </button>
                      </td>
                      <td className="p-3.5 text-[var(--admin-text-muted)]">
                        {lp.templateName || lp.templateId || 'Custom'}
                      </td>
                      <td className="p-3.5 text-[var(--admin-text)]">{lp.createdBy || 'Admin'}</td>
                      <td className="p-3.5 font-mono text-[10px] text-[var(--admin-text-muted)] space-y-0.5">
                        <div>Created: {(lp.createdAt || lp.updatedAt || '—').slice(0, 10)}</div>
                        <div>Updated: {(lp.updatedAt || '—').slice(0, 10)}</div>
                        {lp.lastPublishedAt && (
                          <div className="text-emerald-600 dark:text-emerald-400">
                            Pub: {lp.lastPublishedAt.slice(0, 10)}
                          </div>
                        )}
                        {lp.scheduledAt && normStatus === 'Scheduled' && (
                          <div className="text-amber-600 dark:text-amber-400">
                            Sched: {lp.scheduledAt.replace('T', ' ').slice(0, 16)}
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
                            title="Preview Page"
                            className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[#EC4899]/15 text-[var(--admin-text)] hover:text-[#EC4899] border border-[var(--admin-border)] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => onOpenBuilder(lp)}
                              title="Edit in Page Builder"
                              className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[#EC4899]/15 text-[var(--admin-text)] hover:text-[#EC4899] border border-[var(--admin-border)] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canCreate && (
                            <button
                              type="button"
                              onClick={() => handleDuplicate(lp)}
                              title="Duplicate Page"
                              className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canPublish && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleTogglePublish(lp)}
                                title={normStatus === 'Published' ? 'Unpublish' : 'Publish'}
                                className={`px-2 py-1.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                                  normStatus === 'Published'
                                    ? 'bg-orange-500/10 text-orange-600 dark:text-orange-300 border-orange-500/30'
                                    : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                                }`}
                              >
                                {normStatus === 'Published' ? 'Unpublish' : 'Publish'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setScheduleTarget(lp);
                                  setScheduleStartInput(lp.scheduledAt || new Date(Date.now() + 3600000).toISOString().slice(0, 16));
                                  setScheduleExpiryInput(lp.expiryAt || '');
                                }}
                                title="Schedule Publish / Expiry"
                                className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-amber-500/15 text-[var(--admin-text)] hover:text-amber-500 border border-[var(--admin-border)] cursor-pointer"
                              >
                                <Calendar className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {canArchive && (
                            <button
                              type="button"
                              onClick={() => handleToggleArchive(lp)}
                              title={normStatus === 'Archived' ? 'Restore from Archive' : 'Archive Page'}
                              className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
                            >
                              {normStatus === 'Archived' ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setAuditTarget(lp)}
                            title="Audit Trail"
                            className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(lp)}
                              title="Delete Page"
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

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--admin-text-muted)]">
          <span>
            Showing {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, filtered.length)} of {filtered.length} pages
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] disabled:opacity-40 cursor-pointer"
            >
              Prev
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
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setDeleteTarget(null)}>
          <div className="max-w-md w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Delete Landing Page?</h3>
            <p className="text-[var(--admin-text-muted)] leading-relaxed">
              Are you sure you want to delete <strong>"{deleteTarget.name}"</strong> (<code className="font-mono">/landing/{deleteTarget.slug}</code>)?
              Central products, orders, and shared media files linked to this page will NOT be affected.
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
                onClick={() => {
                  onDeleteLanding(deleteTarget.id);
                  setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
                  toastManager.show('info', `Deleted "${deleteTarget.name}".`);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {bulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setBulkDeleteConfirm(false)}>
          <div className="max-w-md w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Delete {selectedIds.length} Selected Pages?</h3>
            <p className="text-[var(--admin-text-muted)]">
              This removes the selected landing pages while keeping all central ERP products, orders, and shared media untouched.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkDeleteConfirm(false)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  selectedIds.forEach((id) => onDeleteLanding(id));
                  toastManager.show('info', `Deleted ${selectedIds.length} landing page(s).`);
                  setSelectedIds([]);
                  setBulkDeleteConfirm(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
              >
                Delete All Selected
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
                <Calendar className="w-4 h-4 text-[#EC4899]" />
                <span>Schedule Launch & Expiry</span>
              </h3>
              <button type="button" onClick={() => setScheduleTarget(null)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <div className="font-bold text-[var(--admin-text)] mb-2">{scheduleTarget.name}</div>
              <label className="block text-[var(--admin-text-muted)] font-semibold mb-1">Auto-Publish Date & Time *</label>
              <input
                type="datetime-local"
                required
                value={scheduleStartInput}
                onChange={(e) => setScheduleStartInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#EC4899]"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] font-semibold mb-1">Auto-Expiry Date & Time (Optional)</label>
              <input
                type="datetime-local"
                value={scheduleExpiryInput}
                onChange={(e) => setScheduleExpiryInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#EC4899]"
              />
              <p className="text-[10px] text-[var(--admin-text-muted)] mt-1">
                When expiry time arrives, the page automatically moves to Unpublished status.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setScheduleTarget(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white font-bold cursor-pointer"
              >
                Save Schedule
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
                  <Link2 className="w-4 h-4 text-[#EC4899]" />
                  <span>Custom URL Slugs & Automatic 301/302 Redirects</span>
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                  Published slug edits automatically generate 301 redirects so old ad/social links never 404.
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
                placeholder="Old slug (e.g. eid-2025)"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
              <input
                type="text"
                value={redirectToSlug}
                onChange={(e) => setRedirectToSlug(e.target.value)}
                placeholder="Target slug (e.g. eid-2026)"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
              <select
                value={redirectCode}
                onChange={(e) => setRedirectCode(Number(e.target.value) as 301 | 302)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value={301}>301 Permanent</option>
                <option value={302}>302 Temporary</option>
              </select>
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white font-bold cursor-pointer"
              >
                Add Redirect
              </button>
            </form>

            <div className="flex-1 overflow-y-auto divide-y divide-[var(--admin-border)] border border-[var(--admin-border)] rounded-xl">
              {landingRedirects.length === 0 ? (
                <div className="p-6 text-center text-[var(--admin-text-muted)]">No redirect rules configured yet.</div>
              ) : (
                landingRedirects.map((r) => (
                  <div key={r.id} className="p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 font-mono">
                      <div className="flex items-center gap-2 text-[var(--admin-text)] font-semibold">
                        <span>/landing/{r.fromSlug}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#EC4899]" />
                        <span className="text-emerald-600 dark:text-emerald-400">/landing/{r.toSlug}</span>
                        <span className="px-1.5 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px]">
                          {r.statusCode}
                        </span>
                      </div>
                      <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5">
                        Created {r.createdAt.slice(0, 10)} by {r.createdBy || 'System'}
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
                        {r.isActive ? 'Active' : 'Paused'}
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
                <ShieldCheck className="w-4 h-4 text-[#EC4899]" />
                <span>Audit Trail — {auditTarget.name}</span>
              </h3>
              <button type="button" onClick={() => setAuditTarget(null)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-2">
              {(auditTarget.auditTrail || []).length === 0 ? (
                <div className="p-4 text-center text-[var(--admin-text-muted)]">
                  Created by {auditTarget.createdBy || 'Admin'} • Updated {auditTarget.updatedAt || '—'}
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
                    <div className="text-[10px] text-[#EC4899] mt-0.5">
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
