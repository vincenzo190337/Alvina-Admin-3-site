import React, { useMemo, useState } from 'react';
import { BusinessCategoryScope, CustomerReview, Language, Order, Product } from '../../../types';
import {
  CrmDatePreset,
  exportRowsToCsv,
  exportRowsToXlsx,
  matchesCrmDateRange,
  normalizeBdPhone,
} from '../utils/crmUtils';
import { classifyProductDivision } from '../../../utils/businessCategory';
import {
  ConfirmActionModal,
  CrmDateRangeBar,
  DEEP_ACTIVE_BTN,
  DEEP_TAB_ACTIVE,
  DEEP_TAB_INACTIVE,
  INACTIVE_BTN,
} from './CrmCommonControls';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  Star,
  CheckCircle2,
  XCircle,
  EyeOff,
  Search,
  Flag,
  Send,
  ShieldCheck,
  Eye,
  Trash2,
  Download,
  FileSpreadsheet,
  RotateCcw,
  X,
} from 'lucide-react';

interface CustomerReviewsSectionProps {
  customerReviews: CustomerReview[];
  orders: Order[];
  products?: Product[];
  onApproveReview?: (id: string) => void;
  onRejectReview?: (id: string) => void;
  onReplyReview?: (id: string, reply: string) => void;
  onSaveReviewsBatch?: (next: CustomerReview[]) => void;
  onOpen360: (phone: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: Language;
}

export const CustomerReviewsSection: React.FC<CustomerReviewsSectionProps> = ({
  customerReviews,
  orders,
  products = [],
  onApproveReview,
  onRejectReview,
  onReplyReview,
  onSaveReviewsBatch,
  onOpen360,
  onNotify,
  userRole,
  staffGrantedPermissions,
  lang,
}) => {
  const isBn = lang === 'bn';
  const canManage = permissionService.hasPermission(userRole, 'customer_reviews.manage', staffGrantedPermissions);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected' | 'Hidden'>('All');
  const [verifiedFilter, setVerifiedFilter] = useState<'All' | 'Verified' | 'Unverified'>('All');
  const [ratingFilter, setRatingFilter] = useState<string>('All');
  const [categoryScope, setCategoryScope] = useState<BusinessCategoryScope>('All');
  const [datePreset, setDatePreset] = useState<CrmDatePreset>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [viewMode, setViewMode] = useState<'queue' | 'product_summary'>('queue');
  const [viewModalReview, setViewModalReview] = useState<(CustomerReview & { computedVerified: boolean }) | null>(null);
  const [rejectTarget, setRejectTarget] = useState<CustomerReview | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerReview | null>(null);

  const productDivisionMap = useMemo(() => {
    const map = new Map<number, 'Dress' | 'Skincare' | 'Beauty Parlour'>();
    products.forEach((p) => {
      map.set(Number(p.id), classifyProductDivision(p));
    });
    return map;
  }, [products]);

  const deliveredOrdersByPhone = useMemo(() => {
    const map = new Map<string, Order[]>();
    orders
      .filter((o) => !o.deletedAt && o.status === 'Delivered')
      .forEach((o) => {
        const ph = normalizeBdPhone(o.phone);
        if (!ph) return;
        const arr = map.get(ph) || [];
        arr.push(o);
        map.set(ph, arr);
      });
    return map;
  }, [orders]);

  const enrichedReviews = useMemo(() => {
    return customerReviews.map((rev) => {
      const ph = normalizeBdPhone(rev.customerPhone);
      const custOrders = ph ? deliveredOrdersByPhone.get(ph) || [] : [];
      const hasDeliveredProduct = custOrders.some((o) =>
        (o.items || []).some(
          (it) => Number(it.productId) === Number(rev.productId) || it.name === rev.productName
        )
      );
      const division =
        rev.division ||
        productDivisionMap.get(Number(rev.productId)) ||
        (rev.reviewSource === 'beauty_service' ? 'Beauty Parlour' : 'Dress');
      return {
        ...rev,
        division,
        computedVerified: Boolean(rev.verifiedPurchase || hasDeliveredProduct),
      };
    });
  }, [customerReviews, deliveredOrdersByPhone, productDivisionMap]);

  const summary = useMemo(() => {
    const total = enrichedReviews.length;
    const pending = enrichedReviews.filter((r) => r.status === 'Pending').length;
    const approved = enrichedReviews.filter((r) => r.status === 'Approved').length;
    const rejected = enrichedReviews.filter((r) => r.status === 'Rejected').length;
    const sum = enrichedReviews.reduce((s, r) => s + Number(r.rating || 0), 0);
    const avg = total > 0 ? (sum / total).toFixed(1) : '0.0';
    return { total, pending, approved, rejected, avg };
  }, [enrichedReviews]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedReviews.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (verifiedFilter === 'Verified' && !r.computedVerified) return false;
      if (verifiedFilter === 'Unverified' && r.computedVerified) return false;
      if (ratingFilter !== 'All' && r.rating !== Number(ratingFilter)) return false;
      if (categoryScope !== 'All' && r.division !== categoryScope) return false;
      if (!matchesCrmDateRange(r.createdAt, datePreset, dateFrom, dateTo)) return false;
      if (q) {
        const hit =
          r.customerName.toLowerCase().includes(q) ||
          (r.customerPhone || '').includes(q) ||
          r.productName.toLowerCase().includes(q) ||
          r.comment.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [enrichedReviews, statusFilter, verifiedFilter, ratingFilter, categoryScope, datePreset, dateFrom, dateTo, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedReviews = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage]);

  const productSummary = useMemo(() => {
    const map = new Map<string, { productName: string; division: string; count: number; approved: number; sum: number }>();
    filtered.forEach((r) => {
      const cur = map.get(r.productName) || { productName: r.productName, division: r.division, count: 0, approved: 0, sum: 0 };
      cur.count += 1;
      cur.sum += Number(r.rating || 0);
      if (r.status === 'Approved') cur.approved += 1;
      map.set(r.productName, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [filtered]);

  const handleHideReview = (id: string) => {
    if (!canManage || !onSaveReviewsBatch) return;
    onSaveReviewsBatch(customerReviews.map((r) => (r.id === id ? { ...r, status: 'Hidden' as const } : r)));
    onNotify?.('info', isBn ? 'রিভিউ লুকানো হয়েছে।' : 'Review hidden from public storefront.');
  };

  const handleReApprove = (id: string) => {
    if (!canManage) return;
    if (onApproveReview) {
      onApproveReview(id);
    } else if (onSaveReviewsBatch) {
      onSaveReviewsBatch(customerReviews.map((r) => (r.id === id ? { ...r, status: 'Approved' as const } : r)));
    }
    onNotify?.('success', 'Review re-approved for storefront.');
  };

  const handleConfirmReject = (reason: string) => {
    if (!rejectTarget || !canManage) return;
    if (onSaveReviewsBatch) {
      onSaveReviewsBatch(
        customerReviews.map((r) =>
          r.id === rejectTarget.id ? { ...r, status: 'Rejected' as const, reply: reason || r.reply } : r
        )
      );
    } else {
      onRejectReview?.(rejectTarget.id);
    }
    onNotify?.('warning', 'Review rejected.');
    setRejectTarget(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget || !canManage || !onSaveReviewsBatch) return;
    onSaveReviewsBatch(customerReviews.filter((r) => r.id !== deleteTarget.id));
    onNotify?.('info', 'Review deleted.');
    setDeleteTarget(null);
  };

  const handleFlagReview = (id: string) => {
    if (!canManage || !onSaveReviewsBatch) return;
    onSaveReviewsBatch(
      customerReviews.map((r) =>
        r.id === id
          ? { ...r, status: 'Hidden' as const, reply: r.reply || 'Flagged for moderation audit' }
          : r
      )
    );
    onNotify?.('warning', 'Review flagged & hidden from storefront.');
  };

  const handleExport = (format: 'csv' | 'xlsx') => {
    const cols = [
      { key: 'customer', label: 'Customer' },
      { key: 'phone', label: 'Phone' },
      { key: 'product', label: 'Product' },
      { key: 'division', label: 'Category' },
      { key: 'rating', label: 'Rating' },
      { key: 'status', label: 'Status' },
      { key: 'verified', label: 'Verified Buyer' },
      { key: 'comment', label: 'Review' },
      { key: 'reply', label: 'Admin Reply' },
      { key: 'date', label: 'Date' },
    ];
    const data = filtered.map((r) => ({
      customer: r.customerName,
      phone: r.customerPhone || '—',
      product: r.productName,
      division: r.division,
      rating: r.rating,
      status: r.status,
      verified: r.computedVerified ? 'Yes' : 'No',
      comment: r.comment,
      reply: r.reply || '',
      date: (r.createdAt || '').slice(0, 10),
    }));
    const fname = `alvina-reviews-${new Date().toISOString().slice(0, 10)}`;
    if (format === 'csv') exportRowsToCsv(`${fname}.csv`, cols, data);
    else exportRowsToXlsx(`${fname}.xlsx`, 'Reviews', cols, data);
    onNotify?.('success', 'Reviews exported.');
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setVerifiedFilter('All');
    setRatingFilter('All');
    setCategoryScope('All');
    setDatePreset('all');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers & CRM / Reviews
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <Star className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'কাস্টমার রিভিউ ও মডারেশন' : 'Customer Reviews'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'শুধুমাত্র অনুমোদিত (Approved) রিভিউসমূহ ওয়েবসাইটে প্রদর্শিত হয়'
              : 'Moderation queue — only Admin-Approved reviews appear publicly on ALVINA product pages'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)] text-xs">
            <button
              type="button"
              onClick={() => setViewMode('queue')}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer transition-all ${
                viewMode === 'queue' ? DEEP_ACTIVE_BTN : 'border-transparent text-[var(--admin-text-muted)] font-semibold'
              }`}
            >
              Moderation Queue ({filtered.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('product_summary')}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer transition-all ${
                viewMode === 'product_summary' ? DEEP_ACTIVE_BTN : 'border-transparent text-[var(--admin-text-muted)] font-semibold'
              }`}
            >
              Product Ratings Summary
            </button>
          </div>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="px-2.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="px-2.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
        </div>
      </div>

      {/* 5 Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
        {[
          { label: 'Total Reviews', val: summary.total },
          { label: 'Pending Reviews', val: summary.pending, tone: 'text-amber-600' },
          { label: 'Approved Reviews', val: summary.approved, tone: 'text-emerald-600' },
          { label: 'Rejected Reviews', val: summary.rejected, tone: 'text-rose-600' },
          { label: 'Average Rating', val: `${summary.avg} ★`, tone: 'text-[#831843]' },
        ].map((k) => (
          <div key={k.label} className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase">{k.label}</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${k.tone || 'text-[var(--admin-text)]'}`}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Review Status Tabs with Deep Contrast */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[var(--admin-surface)] p-1.5 rounded-2xl border border-[var(--admin-border)] text-xs w-fit">
        {(
          [
            { id: 'All', labelEn: 'All Reviews', labelBn: 'সকল রিভিউ', count: summary.total },
            { id: 'Pending', labelEn: 'Pending Reviews', labelBn: 'অপেক্ষমাণ রিভিউ', count: summary.pending },
            { id: 'Approved', labelEn: 'Approved Reviews', labelBn: 'অনুমোদিত রিভিউ', count: summary.approved },
            { id: 'Rejected', labelEn: 'Rejected Reviews', labelBn: 'বাতিল রিভিউ', count: summary.rejected },
          ] as const
        ).map((tab) => {
          const isActive = viewMode === 'queue' && statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setViewMode('queue');
                setStatusFilter(tab.id);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
                isActive ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
              }`}
            >
              {isBn ? tab.labelBn : tab.labelEn} ({tab.count})
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search customer, product, review text..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as any);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">Status: All</option>
            <option value="Pending">Pending Approval</option>
            <option value="Approved">Approved (Live)</option>
            <option value="Rejected">Rejected</option>
            <option value="Hidden">Hidden</option>
          </select>
          <select
            value={verifiedFilter}
            onChange={(e) => {
              setVerifiedFilter(e.target.value as any);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">Purchase Check: All</option>
            <option value="Verified">Verified Delivered Purchase</option>
            <option value="Unverified">Unverified</option>
          </select>
          <select
            value={ratingFilter}
            onChange={(e) => {
              setRatingFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">All Ratings</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={String(r)}>
                {r} Stars
              </option>
            ))}
          </select>
        </div>

        <CrmDateRangeBar
          preset={datePreset}
          onPresetChange={(p) => {
            setDatePreset(p);
            setPage(1);
          }}
          fromDate={dateFrom}
          toDate={dateTo}
          onFromDateChange={setDateFrom}
          onToDateChange={setDateTo}
          categoryScope={categoryScope}
          onCategoryScopeChange={(sc) => {
            setCategoryScope(sc);
            setPage(1);
          }}
          onReset={resetFilters}
          isBn={isBn}
        />
      </div>

      {viewMode === 'product_summary' ? (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3.5">Product</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5 text-right">Total Reviews</th>
                <th className="p-3.5 text-right">Approved Live</th>
                <th className="p-3.5 text-right">Average Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {productSummary.map((ps) => (
                <tr key={ps.productName}>
                  <td className="p-3.5 font-bold text-[var(--admin-text)]">{ps.productName}</td>
                  <td className="p-3.5">{ps.division}</td>
                  <td className="p-3.5 text-right font-mono">{ps.count}</td>
                  <td className="p-3.5 text-right font-mono text-emerald-600 dark:text-emerald-400">{ps.approved}</td>
                  <td className="p-3.5 text-right font-mono font-bold">
                    {(ps.sum / Math.max(1, ps.count)).toFixed(1)} ★
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3">
          {pagedReviews.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
              No matching customer reviews.
            </div>
          ) : (
            pagedReviews.map((rev) => (
              <div
                key={rev.id}
                className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => rev.customerPhone && onOpen360(normalizeBdPhone(rev.customerPhone))}
                      className="font-bold text-sm text-[var(--admin-text)] hover:text-[#831843] cursor-pointer"
                    >
                      {rev.customerName}
                    </button>
                    {rev.customerPhone && (
                      <span className="font-mono text-[var(--admin-text-muted)]">{rev.customerPhone}</span>
                    )}
                    <span className="text-[11px] font-semibold text-[#831843]">
                      on {rev.productName} ({rev.division})
                    </span>
                    {rev.computedVerified && (
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-bold inline-flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> Verified Delivered Buyer
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold text-amber-500">{'★'.repeat(rev.rating)}</span>
                    <span className="px-2 py-0.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[10px] font-bold">
                      {rev.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewModalReview(rev)}
                      className="px-2 py-0.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Eye className="w-3 h-3" /> View
                    </button>
                  </div>
                </div>

                <p className="text-[var(--admin-text)] leading-relaxed">{rev.comment}</p>

                {rev.customerImages && rev.customerImages.length > 0 && (
                  <div className="flex gap-2">
                    {rev.customerImages.map((src, i) => (
                      <img key={i} src={src} alt="review" className="w-14 h-14 rounded-lg object-cover border border-[var(--admin-border)]" />
                    ))}
                  </div>
                )}

                {rev.reply && (
                  <div className="p-2.5 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[11px]">
                    <span className="font-bold">ALVINA Note / Reply:</span> {rev.reply}
                  </div>
                )}

                {canManage && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {rev.status === 'Rejected' || rev.status === 'Hidden' ? (
                        <button
                          type="button"
                          onClick={() => handleReApprove(rev.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#831843] text-white font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> Re-Approve
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onApproveReview?.(rev.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Approve
                        </button>
                      )}
                      {rev.status !== 'Rejected' && (
                        <button
                          type="button"
                          onClick={() => setRejectTarget(rev)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" /> Reject
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleHideReview(rev.id)}
                        className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <EyeOff className="w-3 h-3" /> Hide
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFlagReview(rev.id)}
                        className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] text-amber-600 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Flag className="w-3 h-3" /> Report Abuse
                      </button>
                      {onSaveReviewsBatch && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(rev)}
                          className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] text-rose-600 hover:bg-rose-600 hover:text-white font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-1 max-w-sm">
                      <input
                        value={replyDrafts[rev.id] ?? rev.reply ?? ''}
                        onChange={(e) => setReplyDrafts((p) => ({ ...p, [rev.id]: e.target.value }))}
                        placeholder="Write public reply..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const txt = (replyDrafts[rev.id] || '').trim();
                          if (txt) onReplyReview?.(rev.id, txt);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#831843] text-white font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3 h-3" /> Reply
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}

          {totalPages > 1 && (
            <div className="p-3 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between text-xs">
              <span className="text-[var(--admin-text-muted)] font-mono">
                Page {safePage} of {totalPages} ({filtered.length} reviews)
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={`px-3 py-1 rounded-lg border disabled:opacity-40 cursor-pointer ${INACTIVE_BTN}`}
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className={`px-3 py-1 rounded-lg border disabled:opacity-40 cursor-pointer ${INACTIVE_BTN}`}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* View Review Detail Modal */}
      {viewModalReview && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setViewModalReview(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">{viewModalReview.productName}</h3>
              <button type="button" onClick={() => setViewModalReview(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between font-semibold">
                <span>{viewModalReview.customerName} ({viewModalReview.customerPhone || 'No phone'})</span>
                <span className="text-amber-500">{'★'.repeat(viewModalReview.rating)}</span>
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)]">
                Status: {viewModalReview.status} · Category: {viewModalReview.division} · Date: {(viewModalReview.createdAt || '').slice(0, 10)}
              </div>
              <p className="p-3 rounded-xl bg-[var(--admin-surface-alt)]">{viewModalReview.comment}</p>
              {viewModalReview.customerImages && viewModalReview.customerImages.length > 0 && (
                <div className="flex gap-2">
                  {viewModalReview.customerImages.map((src, i) => (
                    <img key={i} src={src} alt="review" className="w-16 h-16 rounded-lg object-cover border border-[var(--admin-border)]" />
                  ))}
                </div>
              )}
              {viewModalReview.reply && (
                <div className="p-2.5 rounded-xl bg-[#FDF2F8] text-[#831843]">
                  <span className="font-bold">Reply:</span> {viewModalReview.reply}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      <ConfirmActionModal
        open={Boolean(rejectTarget)}
        title={`Reject Review by ${rejectTarget?.customerName || ''}?`}
        description="Rejected reviews remain hidden from public product pages."
        confirmLabel="Reject Review"
        tone="danger"
        requireReason
        reasonPlaceholder="Enter moderation rejection reason..."
        onConfirm={handleConfirmReject}
        onCancel={() => setRejectTarget(null)}
      />

      {/* Delete Review Modal */}
      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Delete Customer Review?"
        description="Permanently delete this review record? This action cannot be undone."
        confirmLabel="Delete Review"
        tone="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
