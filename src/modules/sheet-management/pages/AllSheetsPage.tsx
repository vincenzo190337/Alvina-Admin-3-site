import React, { useState } from 'react';
import {
  ExternalLink,
  FolderKanban,
  Link2,
  Loader2,
  Plus,
  Search,
  ToggleLeft,
  ToggleRight,
  Trash2,
} from 'lucide-react';
import type { SheetManagementStateBundle } from '../../../types';
import type { SheetManagementPageId } from '../../../app/sheetManagementNavigation';
import { sheetManagementApi, type DiscoveredGoogleFile } from '../../../services/api/sheetManagementApi';
import { getSyncStatusBadgeClass } from '../utils/formulaEngine';

interface Props {
  state: SheetManagementStateBundle;
  onStateUpdated: (next: SheetManagementStateBundle) => void;
  onNavigateTab: (tab: SheetManagementPageId, spreadsheetId?: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const AllSheetsPage: React.FC<Props> = ({
  state,
  onStateUpdated,
  onNavigateTab,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [connectModal, setConnectModal] = useState(false);
  const [googleAccountEmail, setGoogleAccountEmail] = useState(
    state.googleAccounts.find((a) => a.status === 'Connected')?.email || ''
  );
  const [spreadsheetIdOrUrl, setSpreadsheetIdOrUrl] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [syncMode, setSyncMode] = useState<'two_way' | 'sheet_to_dashboard' | 'dashboard_to_sheet'>('two_way');
  const [discoveredFiles, setDiscoveredFiles] = useState<DiscoveredGoogleFile[]>([]);
  const [discovering, setDiscovering] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [confirmDisconnectId, setConfirmDisconnectId] = useState<string | null>(null);

  const filtered = state.spreadsheets.filter((s) =>
    `${s.title} ${s.googleAccountEmail} ${s.googleSpreadsheetId}`.toLowerCase().includes(search.toLowerCase())
  );

  const handleDiscoverDrive = async () => {
    if (!googleAccountEmail) {
      onNotify?.('warning', 'Select a connected Google account first.');
      return;
    }
    setDiscovering(true);
    try {
      const res = await sheetManagementApi.discoverGoogleFiles(googleAccountEmail);
      setDiscoveredFiles(res.files || []);
      onNotify?.('info', `Found ${res.files?.length || 0} Google Sheets / Docs in Drive.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to discover Drive files. Reconnect Google Account if token expired.');
    } finally {
      setDiscovering(false);
    }
  };

  const handleConnectSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleAccountEmail || !spreadsheetIdOrUrl.trim()) {
      onNotify?.('error', 'Select a Google account and enter a valid Google Spreadsheet URL or ID.');
      return;
    }
    setConnecting(true);
    try {
      const res = await sheetManagementApi.connectSpreadsheet({
        googleAccountEmail,
        spreadsheetIdOrUrl: spreadsheetIdOrUrl.trim(),
        title: customTitle.trim() || undefined,
        syncMode,
      });
      onStateUpdated(res.state);
      setConnectModal(false);
      setSpreadsheetIdOrUrl('');
      setCustomTitle('');
      onNotify?.('success', `Connected "${res.spreadsheet.title}" with ${res.spreadsheet.worksheetCount} tabs.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to connect Google Spreadsheet.');
    } finally {
      setConnecting(false);
    }
  };

  const handleToggleSync = async (id: string, currentEnabled: boolean) => {
    try {
      const res = await sheetManagementApi.updateSpreadsheetStatus(id, { syncEnabled: !currentEnabled });
      onStateUpdated(res.state);
      onNotify?.('success', `Sync ${!currentEnabled ? 'enabled' : 'disabled'}.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Unable to update spreadsheet status.');
    }
  };

  const handleConfirmDisconnect = async () => {
    if (!confirmDisconnectId) return;
    try {
      const res = await sheetManagementApi.disconnectSpreadsheet(confirmDisconnectId);
      onStateUpdated(res.state);
      setConfirmDisconnectId(null);
      onNotify?.('info', 'Spreadsheet disconnected from ALVINA (your Google Drive file was NOT deleted).');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to disconnect spreadsheet.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search spreadsheets by title, Google account, or ID..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none focus:border-[#0F2342]"
          />
        </div>

        <button
          type="button"
          onClick={() => setConnectModal(true)}
          className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Connect Google Spreadsheet</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((sheet) => (
          <div
            key={sheet.id}
            className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <FolderKanban className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
                  <h4 className="text-sm font-bold text-[var(--admin-text)]">{sheet.title}</h4>
                  {sheet.isDefaultWorkspace && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0F2342] text-white keep-white">
                      Primary
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--admin-text-muted)]">
                  Account: <span className="font-medium text-[var(--admin-text)]">{sheet.googleAccountEmail}</span>
                </p>
                <p className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                  ID: {sheet.googleSpreadsheetId}
                </p>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold shrink-0 ${getSyncStatusBadgeClass(sheet.syncStatus)}`}>
                {sheet.syncStatus}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center text-xs">
              <div>
                <div className="text-[10px] uppercase text-[var(--admin-text-muted)]">Tabs</div>
                <div className="font-bold font-mono tabular-nums text-[var(--admin-text)]">{sheet.worksheetCount}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[var(--admin-text-muted)]">Rows</div>
                <div className="font-bold font-mono tabular-nums text-[var(--admin-text)]">{sheet.rowCount}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[var(--admin-text-muted)]">Mode</div>
                <div className="font-bold text-[var(--admin-text)] capitalize">{sheet.syncMode.replace(/_/g, ' ')}</div>
              </div>
            </div>

            {sheet.lastError && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-600 dark:text-rose-400">
                {sheet.lastError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab('sm_workspace', sheet.id)}
                  className="px-3 py-1.5 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold cursor-pointer"
                >
                  Open Workspace
                </button>
                {sheet.spreadsheetUrl && (
                  <a
                    href={sheet.spreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Google
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleSync(sheet.id, sheet.syncEnabled)}
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] inline-flex items-center gap-1 cursor-pointer"
                >
                  {sheet.syncEnabled ? (
                    <ToggleRight className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <ToggleLeft className="w-4 h-4 text-slate-400" />
                  )}
                  {sheet.syncEnabled ? 'Sync On' : 'Disabled'}
                </button>
                {sheet.id !== 'sm-book-alvina-master' && (
                  <button
                    type="button"
                    onClick={() => setConfirmDisconnectId(sheet.id)}
                    className="p-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-500/20 cursor-pointer"
                    title="Disconnect spreadsheet (keeps Google Drive file)"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Connect Spreadsheet Modal */}
      {connectModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
                Connect Google Spreadsheet
              </h3>
              <button
                type="button"
                onClick={() => setConnectModal(false)}
                className="text-xs font-bold text-[var(--admin-text-muted)] cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleConnectSheet} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Google Account</label>
                <div className="flex gap-2">
                  <select
                    value={googleAccountEmail}
                    onChange={(e) => setGoogleAccountEmail(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  >
                    <option value="">Select Connected Google Account...</option>
                    {state.googleAccounts
                      .filter((a) => a.status !== 'Disconnected')
                      .map((acc) => (
                        <option key={acc.id} value={acc.email}>
                          {acc.displayName} ({acc.email}) [{acc.status}]
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    disabled={discovering || !googleAccountEmail}
                    onClick={handleDiscoverDrive}
                    className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold text-[var(--admin-text)] disabled:opacity-50 cursor-pointer flex items-center gap-1"
                  >
                    {discovering && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Browse Drive
                  </button>
                </div>
              </div>

              {discoveredFiles.length > 0 && (
                <div className="max-h-44 overflow-y-auto rounded-xl border border-[var(--admin-border)] divide-y divide-[var(--admin-border)]">
                  {discoveredFiles
                    .filter((f) => f.mimeType.includes('spreadsheet'))
                    .map((file) => (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => {
                          setSpreadsheetIdOrUrl(file.id);
                          setCustomTitle(file.name);
                        }}
                        className="w-full px-3 py-2 text-left hover:bg-[var(--admin-soft-bg)] flex items-center justify-between cursor-pointer"
                      >
                        <div>
                          <div className="font-bold text-[var(--admin-text)]">{file.name}</div>
                          <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{file.id}</div>
                        </div>
                        <span className="text-[10px] font-bold text-[#0F2342] dark:text-[#60A5FA]">Select</span>
                      </button>
                    ))}
                </div>
              )}

              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  Google Spreadsheet URL or ID *
                </label>
                <input
                  type="text"
                  required
                  value={spreadsheetIdOrUrl}
                  onChange={(e) => setSpreadsheetIdOrUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/... or Spreadsheet ID"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">Display Name (Optional)</label>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Auto-detect from Google Sheet"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">Sync Direction Mode</label>
                  <select
                    value={syncMode}
                    onChange={(e) => setSyncMode(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  >
                    <option value="two_way">Two-Way Live Sync</option>
                    <option value="sheet_to_dashboard">Google Sheet → Dashboard Only</option>
                    <option value="dashboard_to_sheet">Dashboard → Google Sheet Only</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setConnectModal(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={connecting}
                  className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {connecting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Connect & Import Tabs
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Safe Disconnect Confirmation */}
      {confirmDisconnectId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">Disconnect Spreadsheet?</h4>
            <p className="text-xs text-[var(--admin-text-muted)]">
              This safely unlinks the spreadsheet from ALVINA ERP. Your original Google Sheet file in Google Drive will NOT be modified or deleted.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDisconnectId(null)}
                className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDisconnect}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white keep-white text-xs font-bold cursor-pointer"
              >
                Disconnect Safely
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
