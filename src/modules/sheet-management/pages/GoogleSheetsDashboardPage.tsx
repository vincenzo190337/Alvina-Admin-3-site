import React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  FolderKanban,
  Plug,
  RefreshCw,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import type { SheetManagementStateBundle } from '../../../types';
import type { SheetManagementPageId } from '../../../app/sheetManagementNavigation';
import { getSyncStatusBadgeClass } from '../utils/formulaEngine';

interface Props {
  state: SheetManagementStateBundle;
  onNavigateTab: (tab: SheetManagementPageId, spreadsheetId?: string) => void;
  lang?: 'en' | 'bn';
}

export const GoogleSheetsDashboardPage: React.FC<Props> = ({ state, onNavigateTab, lang = 'en' }) => {
  const isBn = lang === 'bn';
  const connectedAccounts = state.googleAccounts.filter((a) => a.status === 'Connected');
  const openConflicts = state.conflicts.filter((c) => c.status === 'Open');
  const failedSyncs = state.syncHistories.filter((h) => h.status === 'Failed' || h.status === 'Authorization Expired');
  const totalTabs = state.worksheets.length;
  const totalRows = state.worksheets.reduce((s, w) => s + w.rows.length, 0);
  const dressCodeTabs = state.worksheets.filter((w) => w.isDressCodeTab);

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
            <span>{isBn ? 'সংযুক্ত গুগল অ্যাকাউন্ট' : 'Connected Google Accounts'}</span>
            <Plug className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--admin-text)] tabular-nums">
            {connectedAccounts.length}
          </div>
          <div className="mt-1 text-[11px] text-[var(--admin-text-muted)]">
            {connectedAccounts[0]?.email || (isBn ? 'এখনো অ্যাকাউন্ট সংযুক্ত নয়' : 'Connect Google account for live Sheets sync')}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
            <span>{isBn ? 'ওয়ার্কবুক ও ট্যাব' : 'Workbooks & Tabs'}</span>
            <FolderKanban className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--admin-text)] tabular-nums">
            {state.spreadsheets.length} <span className="text-xs font-normal text-[var(--admin-text-muted)]">/ {totalTabs} tabs</span>
          </div>
          <div className="mt-1 text-[11px] text-[var(--admin-text-muted)] tabular-nums">
            {totalRows} {isBn ? 'টি মোট সারি সংরক্ষিত' : 'total live order & sheet rows'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
            <span>{isBn ? 'মীমাংসাযোগ্য কনফ্লিক্ট' : 'Open Sync Conflicts'}</span>
            <AlertTriangle className={`w-4 h-4 ${openConflicts.length > 0 ? 'text-amber-500' : 'text-emerald-500'}`} />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--admin-text)] tabular-nums">
            {openConflicts.length}
          </div>
          <div className="mt-1 text-[11px] text-[var(--admin-text-muted)]">
            {openConflicts.length > 0
              ? isBn
                ? 'টু-ওয়ে সিঙ্ক ট্যাবে রিভিউ করুন'
                : 'Review side-by-side in Two-Way Live Sync'
              : isBn
              ? 'সব সারি সমন্বিত আছে'
              : 'All synced records consistent'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
            <span>{isBn ? 'সর্বশেষ সিঙ্ক রান' : 'Sync Run History'}</span>
            <Activity className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--admin-text)] tabular-nums">
            {state.syncHistories.length}
          </div>
          <div className="mt-1 text-[11px] text-[var(--admin-text-muted)] tabular-nums">
            {failedSyncs.length} {isBn ? 'টি ব্যর্থ/মেয়াদোত্তীর্ণ' : 'failed / expired attention needed'}
          </div>
        </div>
      </div>

      {/* Dress Code Live Summary + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'ড্রেস কোড ভিত্তিক শিট ট্যাব সারসংক্ষেপ' : 'Dress Code Tab Overview'}
              </h3>
              <p className="text-xs text-[var(--admin-text-muted)]">
                {isBn
                  ? 'প্রতিটি ড্রেস কোডের অর্ডার ওয়ার্কস্পেসে সরাসরি খুলুন বা এডিট করুন'
                  : 'Open any ALVINA dress code sheet tab directly inside the Sheet Workspace'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('sm_workspace')}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{isBn ? 'ওয়ার্কস্পেস খুলুন' : 'Open Sheet Workspace'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {dressCodeTabs.map((tab) => {
              const totalQty = tab.rows.reduce((sum, r) => sum + (Number(r.cells?.col_F) || 0), 0);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onNavigateTab('sm_workspace', tab.spreadsheetId)}
                  className="text-left p-3.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--admin-text)]">{tab.title}</span>
                    <span className="text-[11px] font-mono text-[var(--admin-text-muted)] tabular-nums">
                      {tab.rows.length} rows
                    </span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-[var(--admin-text-muted)] tabular-nums">
                    {totalQty} {isBn ? 'পিস মোট' : 'total pcs ordered'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">
            {isBn ? 'দ্রুত অ্যাকশন' : 'Quick Actions'}
          </h3>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onNavigateTab('sm_google_accounts')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center justify-between text-xs font-semibold text-[var(--admin-text)] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Plug className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
                {isBn ? 'গুগল অ্যাকাউন্ট সংযুক্ত করুন' : 'Connect Google Account'}
              </span>
              <span className="text-[11px] text-[var(--admin-text-muted)]">{connectedAccounts.length} active</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('sm_live_sync')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center justify-between text-xs font-semibold text-[var(--admin-text)] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
                {isBn ? 'টু-ওয়ে লাইভ সিঙ্ক চালু করুন' : 'Run Two-Way Live Sync'}
              </span>
              <span className="text-[11px] text-[var(--admin-text-muted)]">{openConflicts.length} conflicts</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('sm_import_export')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center justify-between text-xs font-semibold text-[var(--admin-text)] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
                {isBn ? 'এক্সেল / শিট ইমপোর্ট ও এক্সপোর্ট' : 'Import & Export (.xlsx / .csv)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('sm_permissions')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center justify-between text-xs font-semibold text-[var(--admin-text)] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
                {isBn ? 'স্টাফ পারমিশন ম্যাট্রিক্স' : 'Manage Staff Sheet Permissions'}
              </span>
              <span className="text-[11px] text-[var(--admin-text-muted)]">
                {state.permissions.filter((p) => p.active).length} active rules
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Connected Spreadsheets Status List */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--admin-border)] flex items-center justify-between">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">
            {isBn ? 'সংযুক্ত স্প্রেডশিট স্ট্যাটাস' : 'Spreadsheets Status Summary'}
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab('sm_all_sheets')}
            className="text-xs font-bold text-[#0F2342] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            {isBn ? 'সকল শিট দেখুন →' : 'View All Sheets →'}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="p-3.5">Spreadsheet Title</th>
                <th className="p-3.5">Google Account</th>
                <th className="p-3.5 text-center">Tabs</th>
                <th className="p-3.5 text-center">Rows</th>
                <th className="p-3.5">Sync Status</th>
                <th className="p-3.5">Last Sync</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {state.spreadsheets.map((s) => (
                <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)]">
                  <td className="p-3.5 font-bold text-[var(--admin-text)]">{s.title}</td>
                  <td className="p-3.5 text-[var(--admin-text-muted)]">{s.googleAccountEmail}</td>
                  <td className="p-3.5 text-center font-mono tabular-nums">{s.worksheetCount}</td>
                  <td className="p-3.5 text-center font-mono tabular-nums">{s.rowCount}</td>
                  <td className="p-3.5">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${getSyncStatusBadgeClass(s.syncStatus)}`}>
                      <CheckCircle2 className="w-3 h-3" />
                      {s.syncStatus}
                    </span>
                  </td>
                  <td className="p-3.5 font-mono text-[11px] text-[var(--admin-text-muted)]">
                    {s.lastSyncedAt ? new Date(s.lastSyncedAt).toLocaleString() : 'Local / Live'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
