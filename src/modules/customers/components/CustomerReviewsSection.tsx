import React, { useMemo, useState } from 'react';
import { CustomerReview, Order, Language } from '../../../types';
import { normalizeBdPhone } from '../utils/crmUtils';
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
} from 'lucide-react';

interface CustomerReviewsSectionProps {
  customerReviews: CustomerReview[];
  orders: Order[];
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
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [viewMode, setViewMode] = useState<'queue' | 'product_summary'>('queue');

  // Recompute real verified-purchase check against delivered ALVINA orders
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
      return {
        ...rev,
        computedVerified: Boolean(rev.verifiedPurchase || hasDeliveredProduct),
      };
    });
  }, [customerReviews, deliveredOrdersByPhone]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedReviews.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (verifiedFilter === 'Verified' && !r.computedVerified) return false;
      if (verifiedFilter === 'Unverified' && r.computedVerified) return false;
      if (ratingFilter !== 'All' && r.rating !== Number(ratingFilter)) return false;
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
  }, [enrichedReviews, statusFilter, verifiedFilter, ratingFilter, search]);

  const productSummary = useMemo(() => {
    const map = new Map<string, { productName: string; count: number; approved: number; sum: number }>();
    enrichedReviews.forEach((r) => {
      const cur = map.get(r.productName) || { productName: r.productName, count: 0, approved: 0, sum: 0 };
      cur.count += 1;
      cur.sum += Number(r.rating || 0);
      if (r.status === 'Approved') cur.approved += 1;
      map.set(r.productName, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [enrichedReviews]);

  const handleHideReview = (id: string) => {
    if (!canManage) return;
    if (onSaveReviewsBatch) {
      onSaveReviewsBatch(
        customerReviews.map((r) => (r.id === id ? { ...r, status: 'Hidden' as const } : r))
      );
      onNotify?.('info', isBn ? 'রিভিউ লুকানো হয়েছে।' : 'Review hidden from public storefront.');
    }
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
    onNotify?.('warning', 'Review flagged & removed from storefront.');
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers & CRM / Reviews
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <Star className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'কাস্টমার রিভিউ ও মডারেশন' : 'Customer Reviews'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'শুধুমাত্র অনুমোদিত (Approved) রিভিউসমূহ ওয়েবসাইটে প্রদর্শিত হয়'
              : 'Moderation queue — only Admin-Approved reviews appear publicly on ALVINA product pages'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)] text-xs">
          <button
            type="button"
            onClick={() => setViewMode('queue')}
            className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
              viewMode === 'queue' ? 'bg-[#FDF2F8] text-[#831843] border border-[#F9A8D4]' : 'text-[var(--admin-text-muted)]'
            }`}
          >
            Moderation Queue ({filtered.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('product_summary')}
            className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
              viewMode === 'product_summary' ? 'bg-[#FDF2F8] text-[#831843] border border-[#F9A8D4]' : 'text-[var(--admin-text-muted)]'
            }`}
          >
            Product Ratings Summary
          </button>
        </div>
      </div>

      {/* Review Status Tabs: All Reviews | Pending Reviews | Approved Reviews | Rejected Reviews */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[var(--admin-surface)] p-1.5 rounded-2xl border border-[var(--admin-border)] text-xs w-fit">
        {(
          [
            { id: 'All', labelEn: 'All Reviews', labelBn: 'সকল রিভিউ', count: enrichedReviews.length },
            { id: 'Pending', labelEn: 'Pending Reviews', labelBn: 'অপেক্ষমাণ রিভিউ', count: enrichedReviews.filter((r) => r.status === 'Pending').length },
            { id: 'Approved', labelEn: 'Approved Reviews', labelBn: 'অনুমোদিত রিভিউ', count: enrichedReviews.filter((r) => r.status === 'Approved').length },
            { id: 'Rejected', labelEn: 'Rejected Reviews', labelBn: 'বাতিল রিভিউ', count: enrichedReviews.filter((r) => r.status === 'Rejected').length },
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
              }}
              className={`px-3.5 py-1.5 rounded-xl font-semibold border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                  : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[#FDF2F8]/50'
              }`}
            >
              {isBn ? tab.labelBn : tab.labelEn} ({tab.count})
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-[var(--admin-surface)] p-3.5 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
        <div className="relative sm:col-span-2">
          <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, product, review text..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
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
          onChange={(e) => setVerifiedFilter(e.target.value as any)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="All">Purchase Check: All</option>
          <option value="Verified">Verified Delivered Purchase</option>
          <option value="Unverified">Unverified</option>
        </select>
        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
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

      {viewMode === 'product_summary' ? (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3.5">Product</th>
                <th className="p-3.5 text-right">Total Reviews</th>
                <th className="p-3.5 text-right">Approved Live</th>
                <th className="p-3.5 text-right">Average Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {productSummary.map((ps) => (
                <tr key={ps.productName}>
                  <td className="p-3.5 font-bold text-[var(--admin-text)]">{ps.productName}</td>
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
          {filtered.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
              No matching customer reviews.
            </div>
          ) : (
            filtered.map((rev) => (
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
                      on {rev.productName}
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
                    <span className="font-bold">ALVINA Store Reply:</span> {rev.reply}
                  </div>
                )}

                {canManage && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onApproveReview?.(rev.id)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => onRejectReview?.(rev.id)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" /> Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHideReview(rev.id)}
                        className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text-muted)] font-semibold flex items-center gap-1 cursor-pointer"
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
                        className="px-2.5 py-1.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3 h-3" /> Reply
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
