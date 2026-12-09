/**
 * ALVINA — SHEET MANAGEMENT HUB (Orders -> Sheet Management)
 * Strictly 11 Flat Internal Pages at the same navigation level.
 * Zero nested submenus, zero collapsible groups.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  FileSpreadsheet,
  FolderKanban,
  LayoutDashboard,
  Loader2,
  Plug,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Upload,
  UserRoundCog,
  Users,
} from 'lucide-react';
import type {
  BankMfsAccount,
  CustomDressStateBundle,
  SheetManagementStateBundle,
  StaffMember,
  SystemConfig,
} from '../../types';
import {
  SHEET_MANAGEMENT_PAGES,
  resolveSheetManagementInitialTab,
  type SheetManagementIconKey,
  type SheetManagementPageId,
} from '../../app/sheetManagementNavigation';
import { sheetManagementApi } from '../../services/api/sheetManagementApi';
import { customDressApi } from '../../services/api/customDressApi';
import { permissionService } from '../../services/permissions/permissionsService';

import { GoogleSheetsDashboardPage } from './pages/GoogleSheetsDashboardPage';
import { AllSheetsPage } from './pages/AllSheetsPage';
import { SheetWorkspacePage } from './pages/SheetWorkspacePage';
import { KarigorManagementPage } from '../custom-dress-production/pages/KarigorManagementPage';
import { TailorManagementPage } from '../custom-dress-production/pages/TailorManagementPage';
import { GoogleAccountConnectionPage } from './pages/GoogleAccountConnectionPage';
import { SheetPermissionManagementPage } from './pages/SheetPermissionManagementPage';
import { TwoWayLiveSyncPage } from './pages/TwoWayLiveSyncPage';
import { SyncMonitorHistoryPage } from './pages/SyncMonitorHistoryPage';
import { ImportExportPage } from './pages/ImportExportPage';
import { SheetSettingsPage } from './pages/SheetSettingsPage';

interface SheetManagementHubProps {
  initialPageId: string;
  staff: StaffMember[];
  bankMfsAccounts: BankMfsAccount[];
  config: SystemConfig;
  userRole: string;
  staffGrantedPermissions?: string[];
  onRefreshServerState?: () => Promise<void> | void;
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

function renderIcon(key: SheetManagementIconKey) {
  switch (key) {
    case 'layout-dashboard':
      return <LayoutDashboard className="w-3.5 h-3.5" />;
    case 'folder-kanban':
      return <FolderKanban className="w-3.5 h-3.5" />;
    case 'file-spreadsheet':
      return <FileSpreadsheet className="w-3.5 h-3.5" />;
    case 'users':
      return <Users className="w-3.5 h-3.5" />;
    case 'user-round-cog':
      return <UserRoundCog className="w-3.5 h-3.5" />;
    case 'plug':
      return <Plug className="w-3.5 h-3.5" />;
    case 'shield-check':
      return <ShieldCheck className="w-3.5 h-3.5" />;
    case 'refresh-cw':
      return <RefreshCw className="w-3.5 h-3.5" />;
    case 'activity':
      return <Activity className="w-3.5 h-3.5" />;
    case 'upload':
      return <Upload className="w-3.5 h-3.5" />;
    case 'settings-2':
      return <Settings2 className="w-3.5 h-3.5" />;
  }
}

export const SheetManagementHub: React.FC<SheetManagementHubProps> = ({
  initialPageId,
  staff,
  bankMfsAccounts,
  userRole,
  staffGrantedPermissions,
  onRefreshServerState,
  onNavigate,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<SheetManagementPageId>(() =>
    resolveSheetManagementInitialTab(initialPageId)
  );
  const [workspaceSheetId, setWorkspaceSheetId] = useState<string | undefined>(undefined);
  const [smState, setSmState] = useState<SheetManagementStateBundle | null>(null);
  const [cdpState, setCdpState] = useState<CustomDressStateBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(resolveSheetManagementInitialTab(initialPageId));
  }, [initialPageId]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [smRes, cdpRes] = await Promise.all([
        sheetManagementApi.fetchState(),
        customDressApi.fetchState().catch(() => null),
      ]);
      setSmState(smRes.state);
      if (cdpRes?.state) setCdpState(cdpRes.state);
    } catch (err: any) {
      setError(err?.message || 'Unable to load Sheet Management module.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const visiblePages = SHEET_MANAGEMENT_PAGES.filter((item) =>
    permissionService.hasSheetManagementPagePermission(userRole, item.id, staffGrantedPermissions)
  );

  const navigateInternalTab = (tab: SheetManagementPageId, spreadsheetId?: string) => {
    if (spreadsheetId) setWorkspaceSheetId(spreadsheetId);
    setActiveTab(tab);
  };

  if (loading && !smState) {
    return (
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-12 text-center space-y-3">
        <Loader2 className="w-7 h-7 animate-spin mx-auto text-[#0F2342] dark:text-[#60A5FA]" />
        <div className="text-xs font-semibold text-[var(--admin-text-muted)]">
          {isBn ? 'শিট ম্যানেজমেন্ট লোড হচ্ছে...' : 'Loading ALVINA Sheet Management...'}
        </div>
      </div>
    );
  }

  if (error || !smState) {
    return (
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-rose-500/30 p-8 text-center space-y-3">
        <div className="text-sm font-bold text-rose-600">{error || 'Unable to initialize Sheet Management.'}</div>
        <button
          type="button"
          onClick={loadAll}
          className="px-4 py-2 rounded-xl bg-[#0F2342] text-white keep-white text-xs font-bold cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header + Strictly Flat 11-Page Navigation Strip */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-[#0F2342] dark:text-[#60A5FA]" />
              <span>{isBn ? 'শিট ম্যানেজমেন্ট (Sheet Management)' : 'ALVINA Sheet Management'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn
                ? 'গুগল শিটস, ড্রেস কোড ওয়ার্কস্পেস, কারিগর ও টেইলার হিসাব এবং টু-ওয়ে লাইভ সিঙ্ক'
                : 'Google Sheets live two-way sync, Dress Code tabs, Excel import/export, Karigor & Tailor ledgers'}
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-bold text-[var(--admin-text)] inline-flex items-center gap-1.5 cursor-pointer self-start"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Strictly 11 flat same-level navigation items — no nested submenus */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--admin-border)]">
          {visiblePages.map((page) => {
            const isActive = activeTab === page.id;
            return (
              <button
                key={page.id}
                type="button"
                onClick={() => navigateInternalTab(page.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#0F2342] text-white keep-white shadow-sm'
                    : 'bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border border-[var(--admin-border)]'
                }`}
              >
                {renderIcon(page.iconKey)}
                <span>{isBn ? page.titleBn : page.titleEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Render Active Flat Page (1..11) */}
      {activeTab === 'sm_dashboard' && (
        <GoogleSheetsDashboardPage
          state={smState}
          onNavigateTab={navigateInternalTab}
          lang={lang}
        />
      )}

      {activeTab === 'sm_all_sheets' && (
        <AllSheetsPage
          state={smState}
          onStateUpdated={setSmState}
          onNavigateTab={navigateInternalTab}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'sm_workspace' && (
        <SheetWorkspacePage
          state={smState}
          initialSpreadsheetId={workspaceSheetId}
          onStateUpdated={setSmState}
          onOpenOrderBook={() => onNavigate('cdp_order_book')}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'sm_karigors' && cdpState && (
        <KarigorManagementPage
          state={cdpState}
          bankMfsAccounts={bankMfsAccounts}
          userRole={userRole}
          staffGrantedPermissions={staffGrantedPermissions}
          onStateUpdated={setCdpState}
          onSyncFinances={onRefreshServerState}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'sm_tailors' && cdpState && (
        <TailorManagementPage
          state={cdpState}
          bankMfsAccounts={bankMfsAccounts}
          userRole={userRole}
          staffGrantedPermissions={staffGrantedPermissions}
          onStateUpdated={setCdpState}
          onSyncFinances={onRefreshServerState}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'sm_google_accounts' && (
        <GoogleAccountConnectionPage
          state={smState}
          onStateUpdated={setSmState}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'sm_permissions' && (
        <SheetPermissionManagementPage
          state={smState}
          staff={staff}
          userRole={userRole}
          staffGrantedPermissions={staffGrantedPermissions}
          onStateUpdated={setSmState}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'sm_live_sync' && (
        <TwoWayLiveSyncPage
          state={smState}
          onStateUpdated={setSmState}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'sm_sync_monitor' && (
        <SyncMonitorHistoryPage
          state={smState}
          onStateUpdated={setSmState}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'sm_import_export' && (
        <ImportExportPage
          state={smState}
          onStateUpdated={setSmState}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'sm_settings' && (
        <SheetSettingsPage
          state={smState}
          onStateUpdated={setSmState}
          onNotify={onNotify}
        />
      )}
    </div>
  );
};
