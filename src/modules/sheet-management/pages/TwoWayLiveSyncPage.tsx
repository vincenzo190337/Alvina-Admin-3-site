import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Check,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type { SheetConflictRecord, SheetManagementStateBundle } from '../../../types';
import { sheetManagementApi } from '../../../services/api/sheetManagementApi';
import { getSyncStatusBadgeClass } from '../utils/formulaEngine';

interface Props {
  state: SheetManagementStateBundle;
  onStateUpdated: (next: SheetManagementStateBundle) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const TwoWayLiveSyncPage: React.FC<Props> = ({ state, onStateUpdated, onNotify }) => {
  const [selectedSheetId, setSelectedSheetId] = useState(state.spreadsheets[0]?.id || '');
  const [running, setRunning] = useState(false);
  const [confirmPushModal, setConfirmPushModal] = useState<{
    direction: 'Two-Way' | 'Dashboard → Sheet';
  } | null>(null);

  const selectedSheet = state.spreadsheets.find((s) => s.id === selectedSheetId) || state.spreadsheets[0];
  const openConflicts = state.conflicts.filter((c) => c.status === 'Open');

  const triggerSync = async (
    direction: 'Two-Way' | 'Sheet → Dashboard' | 'Dashboard → Sheet',
    confirmedExternalWrite = false
  ) => {
    if (!selectedSheet) return;
    if (
      (direction === 'Two-Way' || direction === 'Dashboard → Sheet') &&
      selectedSheet.googleSpreadsheetId !== 'alvina-internal-master' &&
      !confirmedExternalWrite
    ) {
      setConfirmPushModal({ direction });
      return;
    }

    setRunning(true);
    try {
      const res = await sheetManagementApi.runSync({
        spreadsheetId: selectedSheet.id,
        direction,
        trigger: 'Manual',
        googleAccountEmail: selectedSheet.googleAccountEmail,
        confirmedExternalWrite,
      });
      onStateUpdated(res.state);
      setConfirmPushModal(null);
      if (res.history.conflictCount > 0) {
        onNotify?.('warning', `Sync completed with ${res.history.conflictCount} conflict(s) flagged below.`);
      } else {
        onNotify?.(
          'success',
          `${direction} sync finished (${res.history.createdCount} created, ${res.history.updatedCount} updated).`
        );
      }
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Live sync failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleResolveConflict = async (
    conflict: SheetConflictRecord,
    resolution: 'keep_sheet' | 'keep_dashboard' | 'merge'
  ) => {
    try {
      const res = await sheetManagementApi.resolveConflict(conflict.id, { resolution });
      onStateUpdated(res.state);
      onNotify?.('success', `Resolved conflict on ${conflict.worksheetTitle} Row #${conflict.rowNumber}.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to resolve conflict.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-[#0F2342] dark:text-[#60A5FA]" />
              Two-Way Live Sync Control Center
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)]">
              Synchronize row mappings and field edits bidirectionally between live Google Sheets and the ALVINA dashboard with deterministic conflict protection.
            </p>
          </div>
          {selectedSheet && (
            <span className={`px-3 py-1 rounded-full border text-xs font-bold ${getSyncStatusBadgeClass(selectedSheet.syncStatus)}`}>
              {selectedSheet.syncStatus}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">Target Workbook</label>
            <select
              value={selectedSheet?.id || ''}
              onChange={(e) => setSelectedSheetId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              {state.spreadsheets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.syncStatus})
                </option>
              ))}
            </select>
          </div>
          <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
            <div>
              <div className="text-[11px] text-[var(--admin-text-muted)]">Mapped Rows Tracked</div>
              <div className="text-sm font-bold font-mono tabular-nums text-[var(--admin-text)]">
                {state.rowMappings.filter((m) => m.spreadsheetId === selectedSheet?.id).length} mappings
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[var(--admin-text-muted)]">Last Synced</div>
              <div className="text-xs font-mono text-[var(--admin-text)]">
                {selectedSheet?.lastSyncedAt ? new Date(selectedSheet.lastSyncedAt).toLocaleString() : 'Never'}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <button
            type="button"
            disabled={running || !selectedSheet}
            onClick={() => triggerSync('Sheet → Dashboard', false)}
            className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] font-bold text-[var(--admin-text)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <ArrowDownToLine className="w-4 h-4 text-sky-600" />
            Pull: Google Sheet → Dashboard
          </button>

          <button
            type="button"
            disabled={running || !selectedSheet}
            onClick={() => triggerSync('Dashboard → Sheet', false)}
            className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] font-bold text-[var(--admin-text)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <ArrowUpFromLine className="w-4 h-4 text-emerald-600" />
            Push: Dashboard → Google Sheet
          </button>

          <button
            type="button"
            disabled={running || !selectedSheet}
            onClick={() => triggerSync('Two-Way', false)}
            className="p-3.5 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowLeftRight className="w-4 h-4" />}
            Run Full Two-Way Sync
          </button>
        </div>
      </div>

      {/* Conflict Resolution Panel */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--admin-border)] flex items-center justify-between">
          <h4 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <AlertTriangle className={`w-4 h-4 ${openConflicts.length > 0 ? 'text-amber-500' : 'text-emerald-500'}`} />
            Conflict Queue ({openConflicts.length} Open)
          </h4>
        </div>
        <div className="divide-y divide-[var(--admin-border)]">
          {openConflicts.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--admin-text-muted)]">
              No unresolved row conflicts. Both Google Sheet and Dashboard values match their mapped hashes.
            </div>
          ) : (
            openConflicts.map((c) => (
              <div key={c.id} className="p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-[var(--admin-text)]">{c.spreadsheetTitle}</span> ·{' '}
                    <span className="font-semibold text-[#0F2342] dark:text-[#60A5FA]">{c.worksheetTitle}</span> · Row #{c.rowNumber}
                  </div>
                  <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                    Fields: {c.conflictingFields.join(', ')}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-sky-500/5 border border-sky-500/20">
                    <div className="text-[11px] font-bold text-sky-700 dark:text-sky-300 mb-1.5">Google Sheet Version</div>
                    <pre className="text-[11px] font-mono whitespace-pre-wrap text-[var(--admin-text)]">
                      {JSON.stringify(c.sheetVersion, null, 2)}
                    </pre>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20">
                    <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300 mb-1.5">ALVINA Dashboard Version</div>
                    <pre className="text-[11px] font-mono whitespace-pre-wrap text-[var(--admin-text)]">
                      {JSON.stringify(c.dashboardVersion, null, 2)}
                    </pre>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleResolveConflict(c, 'keep_sheet')}
                    className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold cursor-pointer"
                  >
                    Keep Google Sheet Version
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolveConflict(c, 'keep_dashboard')}
                    className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold cursor-pointer"
                  >
                    Keep Dashboard Version
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolveConflict(c, 'merge')}
                    className="px-3 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Merge Both
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Explicit External Google Write Confirmation Modal */}
      {confirmPushModal && selectedSheet && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">Confirm Write to Live Google Sheet</h4>
            <p className="text-xs text-[var(--admin-text-muted)]">
              Running <strong>{confirmPushModal.direction}</strong> will update cells inside your live Google Spreadsheet{' '}
              <strong>"{selectedSheet.title}"</strong>. Proceed?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmPushModal(null)}
                className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => triggerSync(confirmPushModal.direction, true)}
                className="px-4 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white text-xs font-bold cursor-pointer"
              >
                Confirm & Sync Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
