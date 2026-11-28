import React, { useMemo, useState } from 'react';
import { BeautyService, CustomerReview } from '../../../types';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  CheckCircle2,
  EyeOff,
  Flag,
  MessageSquareReply,
  Search,
  Star,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';

interface BeautyReviewsViewProps {
  reviews: CustomerReview[];
  services: BeautyService[];
  initialTab?: string;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onReviewAction: (
    reviewId: string,
    payload: { action: 'approve' | 'reject' | 'hide' | 'reply' | 'report' | 'delete'; reply?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

type ReviewTab = 'All' | 'Pending' | 'Approved' | 'Rejected' | 'Hidden' | 'Verified' | 'Reported';

export const BeautyReviewsView: React.FC<BeautyReviewsViewProps> = ({
  reviews,
  services,
  initialTab,
  userRole,
  staffGrantedPermissions,
  lang,
  onReviewAction,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const canManage = permissionService.hasPermission(userRole, 'beauty.reviews.manage', staffGrantedPermissions);

  const beautyReviews = useMemo(
    () => reviews.filter((r) => r.reviewSource === 'beauty_service' || r.division === 'Beauty Parlour'),
    [reviews]
  );

  const [tab, setTab] = useState<ReviewTab>(() =>
    (['All', 'Pending', 'Approved', 'Rejected', 'Hidden', 'Verified', 'Reported'].includes(initialTab || '')
      ? initialTab
      : 'All') as ReviewTab
  );
  const [ratingFilter, setRatingFilter] = useState<'all' | '5' | '4' | '3' | '2' | '1'>('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [replyModal, setReplyModal] = useState<{ review: CustomerReview; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerReview | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const total = beautyReviews.length;
    const pending = beautyReviews.filter((r) => r.status === 'Pending').length;
    const approved = beautyReviews.filter((r) => r.status === 'Approved').length;
    const verified = beautyReviews.filter((r) => r.verifiedPurchase).length;
    const reported = beautyReviews.filter((r) => Number(r.reportedCount || 0) > 0).length;
    const avg =
      total > 0
        ? (beautyReviews.reduce((s, r) => s + Number(r.rating || 0), 0) / total).toFixed(2)
        : '0.00';
    return { total, pending, approved, verified, reported, avg };
  }, [beautyReviews]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return beautyReviews.filter((r) => {
      if (tab === 'Pending' && r.status !== 'Pending') return false;
      if (tab === 'Approved' && r.status !== 'Approved') return false;
      if (tab === 'Rejected' && r.status !== 'Rejected') return false;
      if (tab === 'Hidden' && r.status !== 'Hidden') return false;
      if (tab === 'Verified' && !r.verifiedPurchase) return false;
      if (tab === 'Reported' && Number(r.reportedCount || 0) === 0) return false;

      if (ratingFilter !== 'all' && Math.round(Number(r.rating || 0)) !== Number(ratingFilter)) {
        return false;
      }
      if (serviceFilter !== 'all' && r.beautyServiceId !== serviceFilter) return false;

      if (q) {
        const hay = `${r.customerName} ${r.customerPhone || ''} ${r.beautyServiceName || r.productName || ''} ${
          r.beautyStaffName || ''
        } ${r.beautyBookingNumber || ''} ${r.title || ''} ${r.comment || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [beautyReviews, tab, ratingFilter, serviceFilter, search]);

  const handleAction = async (
    reviewId: string,
    payload: { action: 'approve' | 'reject' | 'hide' | 'reply' | 'report' | 'delete'; reply?: string }
  ) => {
    if (!canManage) {
      onNotify?.('error', isBn ? 'রিভিউ পরিচালনার অনুমতি নেই।' : 'You do not have permission to moderate beauty reviews.');
      return;
    }
    setBusyId(reviewId);
    const res = await onReviewAction(reviewId, payload);
    setBusyId(null);
    if (!res.ok) {
      onNotify?.('error', res.error || (isBn ? 'অপারেশন ব্যর্থ হয়েছে।' : 'Action failed.'));
      return;
    }
    if (payload.action === 'reply') setReplyModal(null);
    if (payload.action === 'delete') setDeleteTarget(null);
  };

  const statusBadge = (status: CustomerReview['status']) => {
    switch (status) {
      case 'Approved':
        return 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30';
      case 'Pending':
        return 'bg-amber-500/15 text-amber-600 border-amber-500/30';
      case 'Hidden':
        return 'bg-slate-500/15 text-slate-600 border-slate-500/30';
      default:
        return 'bg-rose-500/15 text-rose-600 border-rose-500/30';
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[var(--admin-text)] flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
            <span>{isBn ? 'বিউটি পার্লার সার্ভিস রিভিউ' : 'Beauty Service Reviews & Moderation'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'সার্ভিস রিভিউ অনুমোদন, রিপ্লাই, হাইড ও ভেরিফিকেশন পরিচালনা করুন (ই-কমার্স পণ্যের রিভিউ থেকে সম্পূর্ণ আলাদা)।'
              : 'Moderate in-parlour service feedback, reply to guests, and manage verified booking reviews separately from product reviews.'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          <div className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[10px] font-bold uppercase text-[var(--admin-text-muted)]">{isBn ? 'মোট রিভিউ' : 'Total'}</div>
            <div className="text-base font-black text-[var(--admin-text)]">{stats.total}</div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <div className="text-[10px] font-bold uppercase text-amber-600">{isBn ? 'পেন্ডিং' : 'Pending'}</div>
            <div className="text-base font-black text-amber-600">{stats.pending}</div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <div className="text-[10px] font-bold uppercase text-emerald-600">{isBn ? 'অনুমোদিত' : 'Approved'}</div>
            <div className="text-base font-black text-emerald-600">{stats.approved}</div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20">
            <div className="text-[10px] font-bold uppercase text-rose-600">{isBn ? 'গড় রেটিং' : 'Avg Rating'}</div>
            <div className="text-base font-black text-rose-600">{stats.avg} ★</div>
          </div>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Pending', 'Approved', 'Rejected', 'Hidden', 'Verified', 'Reported'] as ReviewTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                tab === t
                  ? 'bg-rose-600 text-white keep-white border-rose-600'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
              }`}
            >
              {t}
              {t === 'Pending' && stats.pending > 0 ? ` (${stats.pending})` : ''}
              {t === 'Reported' && stats.reported > 0 ? ` (${stats.reported})` : ''}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isBn ? 'কাস্টমার, সার্ভিস, স্টাফ বা বুকিং নং খুঁজুন...' : 'Search guest, service, specialist, booking #...'}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
            />
          </div>

          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
          >
            <option value="all">{isBn ? 'সকল বিউটি সার্ভিস' : 'All Beauty Services'}</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {isBn ? s.nameBn : s.nameEn}
              </option>
            ))}
          </select>

          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value as any)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
          >
            <option value="all">{isBn ? 'সব রেটিং' : 'All Star Ratings'}</option>
            <option value="5">5 ★ Stars</option>
            <option value="4">4 ★ Stars</option>
            <option value="3">3 ★ Stars</option>
            <option value="2">2 ★ Stars</option>
            <option value="1">1 ★ Star</option>
          </select>
        </div>
      </div>

      {/* Reviews List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-10 text-center text-xs text-[var(--admin-text-muted)]">
            {isBn ? 'কোনো বিউটি সার্ভিস রিভিউ পাওয়া যায়নি।' : 'No beauty service reviews match the current filters.'}
          </div>
        ) : (
          filtered.map((rev) => (
            <div
              key={rev.id}
              className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[var(--admin-text)]">{rev.customerName}</span>
                    {rev.customerPhone && (
                      <span className="text-[11px] font-mono text-[var(--admin-text-muted)]">{rev.customerPhone}</span>
                    )}
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${statusBadge(rev.status)}`}>
                      {rev.status}
                    </span>
                    {rev.verifiedPurchase && (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-sky-500/15 text-sky-600 border border-sky-500/30">
                        {isBn ? 'ভেরিফায়েড বুকিং' : 'Verified Visit'}
                      </span>
                    )}
                    {Number(rev.reportedCount || 0) > 0 && (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-500/15 text-rose-600 border border-rose-500/30">
                        {isBn ? `রিপোর্টেড (${rev.reportedCount})` : `Reported (${rev.reportedCount})`}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--admin-text-muted)]">
                    <span className="font-semibold text-[var(--admin-text)]">
                      {rev.beautyServiceName || rev.productName}
                    </span>
                    {rev.beautyStaffName && (
                      <>
                        <span>•</span>
                        <span>{isBn ? 'বিশেষজ্ঞ:' : 'Specialist:'} {rev.beautyStaffName}</span>
                      </>
                    )}
                    {rev.beautyBookingNumber && (
                      <>
                        <span>•</span>
                        <span className="font-mono text-[11px]">{rev.beautyBookingNumber}</span>
                      </>
                    )}
                    <span>•</span>
                    <span>{(rev.createdAt || '').slice(0, 10)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.round(rev.rating) ? 'text-amber-400 fill-amber-400' : 'text-[var(--admin-border)]'
                      }`}
                    />
                  ))}
                  <span className="ml-1 text-xs font-bold text-[var(--admin-text)]">{rev.rating}/5</span>
                </div>
              </div>

              {rev.title && <div className="text-xs font-bold text-[var(--admin-text)]">{rev.title}</div>}
              <p className="text-xs text-[var(--admin-soft-text)] leading-relaxed">{rev.comment}</p>

              {rev.reply && (
                <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs">
                  <div className="text-[10px] font-bold uppercase text-rose-600 mb-1">
                    {isBn ? 'পার্লার ম্যানেজমেন্টের উত্তর' : 'Parlour Management Reply'}
                  </div>
                  <div className="text-[var(--admin-text)]">{rev.reply}</div>
                </div>
              )}

              {canManage && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
                  <div className="text-[11px] text-[var(--admin-text-muted)]">
                    {isBn ? 'হেল্পফুল ভোট:' : 'Helpful votes:'} {rev.helpfulCount || 0}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {rev.status !== 'Approved' && (
                      <button
                        type="button"
                        disabled={busyId === rev.id}
                        onClick={() => handleAction(rev.id, { action: 'approve' })}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white keep-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isBn ? 'অনুমোদন' : 'Approve'}</span>
                      </button>
                    )}
                    {rev.status !== 'Rejected' && (
                      <button
                        type="button"
                        disabled={busyId === rev.id}
                        onClick={() => handleAction(rev.id, { action: 'reject' })}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-rose-600 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{isBn ? 'বাতিল' : 'Reject'}</span>
                      </button>
                    )}
                    {rev.status !== 'Hidden' && (
                      <button
                        type="button"
                        disabled={busyId === rev.id}
                        onClick={() => handleAction(rev.id, { action: 'hide' })}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>{isBn ? 'হাইড' : 'Hide'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => setReplyModal({ review: rev, text: rev.reply || '' })}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <MessageSquareReply className="w-3.5 h-3.5" />
                      <span>{rev.reply ? (isBn ? 'রিপ্লাই সম্পাদনা' : 'Edit Reply') : isBn ? 'উত্তর দিন' : 'Reply'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => handleAction(rev.id, { action: 'report' })}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-amber-600 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>{isBn ? 'রিপোর্ট' : 'Flag'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => setDeleteTarget(rev)}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-rose-500/30 text-rose-600 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isBn ? 'মুছুন' : 'Delete'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Reply Modal */}
      {replyModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setReplyModal(null)}
        >
          <div
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[var(--admin-text)]">
                {isBn ? 'গেস্ট রিভিউ-তে উত্তর দিন' : `Reply to ${replyModal.review.customerName}`}
              </h3>
              <button
                type="button"
                onClick={() => setReplyModal(null)}
                className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] text-xs text-[var(--admin-text-muted)]">
              "{replyModal.review.comment}"
            </div>
            <textarea
              rows={4}
              value={replyModal.text}
              onChange={(e) => setReplyModal({ ...replyModal, text: e.target.value })}
              placeholder={isBn ? 'অ্যালভিনা বিউটি পার্লারের পক্ষ থেকে উত্তর লিখুন...' : 'Write official response from ALVINA Beauty Parlour...'}
              className="w-full p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplyModal(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={!replyModal.text.trim() || busyId === replyModal.review.id}
                onClick={() => handleAction(replyModal.review.id, { action: 'reply', reply: replyModal.text.trim() })}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white keep-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isBn ? 'রিপ্লাই সেভ করুন' : 'Publish Reply'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-extrabold text-[var(--admin-text)]">
              {isBn ? 'রিভিউ মুছে ফেলা নিশ্চিত করুন' : 'Confirm Delete Review'}
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn
                ? `আপনি কি নিশ্চিত "${deleteTarget.customerName}"-এর রিভিউ স্থায়ীভাবে মুছে ফেলতে চান?`
                : `Are you sure you want to permanently remove the review by "${deleteTarget.customerName}"?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={() => handleAction(deleteTarget.id, { action: 'delete' })}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white keep-white text-xs font-bold cursor-pointer"
              >
                {isBn ? 'মুছে ফেলুন' : 'Delete Review'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
