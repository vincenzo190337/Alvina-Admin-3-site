import React from 'react';
import { CrmDatePreset } from '../utils/crmUtils';
import { BUSINESS_CATEGORY_SCOPES } from '../../../utils/businessCategory';
import { BusinessCategoryScope } from '../../../types';
import { AlertTriangle, Calendar, RefreshCw, X } from 'lucide-react';

// Deep, high-contrast active button styles so every clicked tab/filter/pill stands out immediately
export const DEEP_ACTIVE_BTN =
  'bg-[#831843] text-white border-[#831843] shadow-sm font-bold';
export const INACTIVE_BTN =
  'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)] hover:border-[#831843]/60 hover:text-[var(--admin-text)] font-semibold';

export const DEEP_TAB_ACTIVE =
  'bg-[#831843] text-white border-[#831843] shadow-sm font-bold';
export const DEEP_TAB_INACTIVE =
  'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] font-semibold';

export const CRM_DATE_PRESETS: { id: CrmDatePreset; label: string; labelBn: string }[] = [
  { id: 'all', label: 'All Time', labelBn: 'সকল সময়' },
  { id: 'today', label: 'Today', labelBn: 'আজ' },
  { id: 'yesterday', label: 'Yesterday', labelBn: 'গতকাল' },
  { id: 'this_week', label: 'This Week', labelBn: 'এই সপ্তাহ' },
  { id: 'this_month', label: 'This Month', labelBn: 'এই মাস' },
  { id: 'this_year', label: 'This Year', labelBn: 'এই বছর' },
  { id: 'custom', label: 'Custom', labelBn: 'কাস্টম' },
];

interface CrmDateRangeBarProps {
  preset: CrmDatePreset;
  onPresetChange: (p: CrmDatePreset) => void;
  fromDate: string;
  toDate: string;
  onFromDateChange: (v: string) => void;
  onToDateChange: (v: string) => void;
  categoryScope?: BusinessCategoryScope;
  onCategoryScopeChange?: (sc: BusinessCategoryScope) => void;
  onReset?: () => void;
  isBn?: boolean;
}

export const CrmDateRangeBar: React.FC<CrmDateRangeBarProps> = ({
  preset,
  onPresetChange,
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  categoryScope,
  onCategoryScopeChange,
  onReset,
  isBn = false,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 font-semibold text-[var(--admin-text-muted)] mr-1">
          <Calendar className="w-3.5 h-3.5 text-[#831843]" />
          {isBn ? 'সময়:' : 'Date:'}
        </span>
        {CRM_DATE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPresetChange(p.id)}
            className={`px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
              preset === p.id ? DEEP_ACTIVE_BTN : INACTIVE_BTN
            }`}
          >
            {isBn ? p.labelBn : p.label}
          </button>
        ))}
        {preset === 'custom' && (
          <div className="inline-flex items-center gap-1.5 ml-1">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => onFromDateChange(e.target.value)}
              className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
            />
            <span className="text-[var(--admin-text-muted)]">–</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => onToDateChange(e.target.value)}
              className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
            />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {categoryScope && onCategoryScopeChange && (
          <div className="flex flex-wrap items-center gap-1">
            {BUSINESS_CATEGORY_SCOPES.map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => onCategoryScopeChange(sc)}
                className={`px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                  categoryScope === sc ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                }`}
              >
                {sc}
              </button>
            ))}
          </div>
        )}
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white hover:border-[#831843] text-[var(--admin-text-muted)] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
            title={isBn ? 'ফিল্টার রিসেট' : 'Reset & Refresh'}
          >
            <RefreshCw className="w-3 h-3" />
            <span>{isBn ? 'রিসেট' : 'Reset'}</span>
          </button>
        )}
      </div>
    </div>
  );
};

interface ConfirmActionModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  requireReason?: boolean;
  reasonPlaceholder?: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

export const ConfirmActionModal: React.FC<ConfirmActionModalProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  requireReason = false,
  reasonPlaceholder = 'Enter reason...',
  onConfirm,
  onCancel,
}) => {
  const [reason, setReason] = React.useState('');

  React.useEffect(() => {
    if (!open) setReason('');
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm(reason.trim());
        }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs shadow-xl"
      >
        <div className="flex items-start justify-between gap-2 border-b border-[var(--admin-border)] pb-3">
          <div className="flex items-center gap-2">
            <div
              className={`p-2 rounded-xl ${
                tone === 'danger' ? 'bg-rose-500/15 text-rose-600' : 'bg-[#831843]/15 text-[#831843]'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-sm text-[var(--admin-text)]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded-lg hover:bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[var(--admin-text-muted)] leading-relaxed">{description}</p>

        {requireReason && (
          <textarea
            required
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={reasonPlaceholder}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] focus:outline-none focus:border-[#831843]"
          />
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)] font-semibold cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            className={`px-4 py-2 rounded-xl font-bold text-white cursor-pointer transition-colors ${
              tone === 'danger' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#831843] hover:bg-[#6B1236]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
};
