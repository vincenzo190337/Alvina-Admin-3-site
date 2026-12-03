import React from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, X } from 'lucide-react';

export const StatusBadge: React.FC<{ status?: string; size?: 'xs' | 'sm' }> = ({
  status = 'Unknown',
  size = 'xs',
}) => {
  const s = String(status || 'Unknown');
  let cls = 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/20';
  if (
    ['Connected', 'Healthy', 'Success', 'Delivered', 'Verified', 'Approved', 'Pass', 'Matched', 'Deduplicated', 'Active', 'Resolved'].includes(s)
  ) {
    cls = 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
  } else if (
    ['Failed', 'Error', 'Blocked', 'Rejected', 'Fail', 'Critical', 'Delivery Failed', 'Revoked', 'Expired', 'High'].includes(s)
  ) {
    cls = 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';
  } else if (
    ['Warning', 'Degraded', 'Pending Setup', 'Pending', 'Pending Review', 'On Hold', 'Processing', 'Submitted', 'Retrying', 'Medium', 'Duplicate', 'Fallback Used'].includes(s)
  ) {
    cls = 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
  } else if (['Not Configured', 'Disconnected', 'Disabled', 'Paused', 'Unknown', 'Skipped', 'New Customer / No Courier History', 'Low'].includes(s)) {
    cls = 'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/25';
  }

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border font-semibold whitespace-nowrap ${
        size === 'sm' ? 'text-xs' : 'text-[11px]'
      } ${cls}`}
    >
      {s}
    </span>
  );
};

export const IntegrationPageHeader: React.FC<{
  title: string;
  subtitle: string;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ title, subtitle, badges, actions }) => (
  <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
    <div className="space-y-1 min-w-0">
      <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
        API &amp; Integrations <span className="mx-1">/</span> <span className="text-[#831843]">{title}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="text-xl font-bold text-[var(--admin-text)] tracking-tight">{title}</h1>
        {badges}
      </div>
      <p className="text-xs text-[var(--admin-text-muted)] max-w-3xl">{subtitle}</p>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Confirm', danger = true, loading = false, onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${danger ? 'bg-rose-500/15 text-rose-600' : 'bg-amber-500/15 text-amber-600'}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)]">{title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg hover:bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-[var(--admin-text-muted)] leading-relaxed">{message}</p>
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`keep-white px-4 py-2 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-60 ${
              danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#831843] hover:opacity-90'
            }`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const PaginationBar: React.FC<{
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (next: number) => void;
}> = ({ page, pageSize, total, onPageChange }) => {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  return (
    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)]">
      <span>
        Showing {Math.min(total, (page - 1) * pageSize + 1)}–{Math.min(total, page * pageSize)} of {total}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Prev
        </button>
        <span className="px-2 font-semibold tabular-nums">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
        >
          Next <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const MiniStatBars: React.FC<{
  title: string;
  items: { label: string; value: number; secondary?: number; color?: string }[];
  emptyText?: string;
}> = ({ title, items, emptyText = 'No activity recorded yet.' }) => {
  const maxVal = Math.max(1, ...items.map((i) => Math.max(i.value, i.secondary || 0)));
  return (
    <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
      <div className="text-xs font-bold text-[var(--admin-text)]">{title}</div>
      {items.length === 0 ? (
        <div className="text-xs text-[var(--admin-text-muted)] py-6 text-center">{emptyText}</div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[var(--admin-text)] truncate pr-2">{item.label}</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--admin-text-muted)]">
                  {item.value.toLocaleString()}
                  {item.secondary !== undefined ? ` / ${item.secondary.toLocaleString()} err` : ''}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden flex">
                <div
                  className={`h-full rounded-full ${item.color || 'bg-[#831843]'}`}
                  style={{ width: `${Math.min(100, Math.round((item.value / maxVal) * 100))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
