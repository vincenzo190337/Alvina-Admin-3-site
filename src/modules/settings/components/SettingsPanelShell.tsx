import React, { useState } from 'react';
import { Language } from '../../../types';
import {
  Save,
  RotateCcw,
  X,
  Clock,
  UserCheck,
  History,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export interface SettingsTabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

export interface SettingsAuditEntry {
  id: string;
  section: string;
  summary: string;
  updatedBy: string;
  role: string;
  timestamp: string;
}

interface SettingsPanelShellProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  lang: Language;
  tabs?: SettingsTabItem[];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  hasUnsavedChanges?: boolean;
  isSaving?: boolean;
  onSave?: () => void;
  onCancel?: () => void;
  onResetDefaults?: () => void;
  updatedAt?: string;
  updatedBy?: string;
  auditHistory?: SettingsAuditEntry[];
  sectionFilterKey?: string;
  headerActions?: React.ReactNode;
  readOnly?: boolean;
  children: React.ReactNode;
}

export const SettingsPanelShell: React.FC<SettingsPanelShellProps> = ({
  title,
  subtitle,
  icon,
  lang,
  tabs,
  activeTab,
  onTabChange,
  hasUnsavedChanges = false,
  isSaving = false,
  onSave,
  onCancel,
  onResetDefaults,
  updatedAt,
  updatedBy,
  auditHistory = [],
  sectionFilterKey,
  headerActions,
  readOnly = false,
  children,
}) => {
  const isBn = lang === 'bn';
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [showAudit, setShowAudit] = useState(false);

  const filteredAudits = sectionFilterKey
    ? auditHistory.filter((a) => a.section === sectionFilterKey)
    : auditHistory;

  const formattedUpdated = updatedAt
    ? (() => {
        try {
          return new Date(updatedAt).toLocaleString();
        } catch {
          return updatedAt;
        }
      })()
    : null;

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Reset Confirmation Modal */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>
                  {isBn ? 'ডিফল্ট সেটিংসে রিসেট নিশ্চিত করুন' : 'Confirm Reset to Default Settings'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--admin-text-muted)] leading-relaxed">
              {isBn
                ? 'এই সেকশনের বর্তমান কনফিগারেশন সিস্টেমের ডিফল্ট মানে ফিরে যাবে। আপনি কি নিশ্চিত?'
                : 'This will restore the settings in this section back to system defaults. Continue?'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmResetOpen(false);
                  onResetDefaults?.();
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white keep-white cursor-pointer"
              >
                {isBn ? 'ডিফল্ট রিসেট করুন' : 'Reset to Defaults'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              {icon}
              <span>{title}</span>
              {hasUnsavedChanges && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/20 text-amber-500">
                  {isBn ? 'অসংরক্ষিত পরিবর্তন' : 'Unsaved'}
                </span>
              )}
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)]">{subtitle}</p>
            {(formattedUpdated || updatedBy) && (
              <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[var(--admin-text-muted)]">
                {formattedUpdated && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{isBn ? `সর্বশেষ আপডেট: ${formattedUpdated}` : `Updated: ${formattedUpdated}`}</span>
                  </span>
                )}
                {updatedBy && (
                  <span className="inline-flex items-center gap-1">
                    <UserCheck className="w-3 h-3" />
                    <span>{isBn ? `সম্পাদনা: ${updatedBy}` : `By: ${updatedBy}`}</span>
                  </span>
                )}
                {filteredAudits.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAudit((v) => !v)}
                    className="inline-flex items-center gap-1 text-[#2563EB] hover:underline cursor-pointer font-semibold"
                  >
                    <History className="w-3 h-3" />
                    <span>
                      {isBn
                        ? `পরিবর্তন ইতিহাস (${filteredAudits.length})`
                        : `History (${filteredAudits.length})`}
                    </span>
                    {showAudit ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {headerActions}
            {!readOnly && onResetDefaults && (
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:border-amber-500/60 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-500" />
                <span>{isBn ? 'ডিফল্ট' : 'Reset Default'}</span>
              </button>
            )}
            {!readOnly && onCancel && hasUnsavedChanges && (
              <button
                type="button"
                onClick={onCancel}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{isBn ? 'বাতিল' : 'Cancel'}</span>
              </button>
            )}
            {!readOnly && onSave && (
              <button
                type="button"
                disabled={isSaving}
                onClick={onSave}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white keep-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? (isBn ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : isBn ? 'সেটিংস সেভ করুন' : 'Save Settings'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-section Tabs */}
        {tabs && tabs.length > 0 && onTabChange && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--admin-border)]">
            {tabs.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onTabChange(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#2563EB] text-white keep-white'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-text)] border border-[var(--admin-border)] hover:bg-[var(--admin-soft-bg)]'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Collapsible Section Audit History */}
        {showAudit && filteredAudits.length > 0 && (
          <div className="pt-3 border-t border-[var(--admin-border)] space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
              {isBn ? 'সাম্প্রতিক সেটিংস পরিবর্তন' : 'Recent Settings Changes'}
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1.5">
              {filteredAudits.slice(0, 10).map((entry) => (
                <div
                  key={entry.id}
                  className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 text-[11px]"
                >
                  <div>
                    <span className="font-semibold text-[var(--admin-text)]">{entry.summary}</span>
                    <span className="text-[var(--admin-text-muted)] ml-2">
                      ({entry.updatedBy} · {entry.role})
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                    {new Date(entry.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Body Content */}
      {children}
    </div>
  );
};
