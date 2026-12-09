import React, { useMemo, useState } from 'react';
import { Activity, Download, RefreshCw } from 'lucide-react';
import type { SheetManagementStateBundle } from '../../../types';
import { sheetManagementApi } from '../../../services/api/sheetManagementApi';
import { getSyncStatusBadgeClass } from '../utils/formulaEngine';

interface Props {
  state: SheetManagementStateBundle;
  onStateUpdated: (next: SheetManagementStateBundle) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const SyncMonitorHistoryPage: React.FC<Props> = ({ state, onStateUpdated, onNotify }) => {
  const [statusFilter, setStatusFilter] = useState('All');
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return state.syncHistories;
    return state.syncHistories.filter((h) => h.status === statusFilter);
  }, [state.syncHistories, statusFilter]);

  const handleRetry = async (spreadsheetId: string, historyId: string) => {
    setRetryingId(historyId);
    try {
      const sheet = state.spreadsheets.find((s) => s.id === spreadsheetId);
      const res = await sheetManagementApi.runSync({
        spreadsheetId,
        direction: 'Sheet → Dashboard',
        trigger: 'Manual',
        googleAccountEmail: sheet?.googleAccountEmail,
      });
      onStateUpdated(res.state);
      onNotify?.('success', 'Retry sync completed.');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Retry sync failed.');
    } finally {
      setRetryingId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Timestamp', 'Spreadsheet', 'Direction', 'Trigger', 'Created', 'Updated', 'Conflicts', 'Errors', 'Status', 'Actor', 'Error'];
    const lines = filtered.map((h) =>
      [
        h.completedAt,
        h.spreadsheetTitle,
        h.direction,
        h.trigger,
        h.createdCount,
        h.updatedCount,
        h.conflictCount,
        h.errorCount,
        h.status,
        h.actor,
        h.errorMessage || '',
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[headers.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alvina-sync-history-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-[#0F2342] dark:text-[#60A5FA]" />
          <h3 className="text-sm font-bold text-[var(--admin-text)]">Sync Monitor & Execution History</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">All Statuses</option>
            <option value="Successful">Successful</option>
            <option value="Conflict">Conflict</option>
            <option value="Failed">Failed</option>
            <option value="Authorization Expired">Authorization Expired</option>
          </select>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Log CSV
          </button>
        </div>
      </div>

      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="p-3.5">Time</th>
                <th className="p-3.5">Spreadsheet</th>
                <th className="p-3.5">Direction & Trigger</th>
                <th className="p-3.5 text-center">Created / Updated</th>
                <th className="p-3.5 text-center">Conflicts</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-[var(--admin-text-muted)]">
                    No sync history entries recorded yet.
                  </td>
                </tr>
              ) : (
                filtered.map((h) => (
                  <tr key={h.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3.5 font-mono text-[11px] text-[var(--admin-text-muted)]">
                      {new Date(h.completedAt).toLocaleString()}
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-[var(--admin-text)]">{h.spreadsheetTitle}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">{h.actor}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-[var(--admin-text)]">{h.direction}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">Trigger: {h.trigger}</div>
                    </td>
                    <td className="p-3.5 text-center font-mono tabular-nums">
                      +{h.createdCount} / ~{h.updatedCount}
                    </td>
                    <td className="p-3.5 text-center font-mono tabular-nums">{h.conflictCount}</td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${getSyncStatusBadgeClass(h.status)}`}>
                        {h.status}
                      </span>
                      {h.errorMessage && (
                        <div className="text-[11px] text-rose-600 dark:text-rose-400 mt-1 max-w-xs">{h.errorMessage}</div>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      {(h.status === 'Failed' || h.status === 'Authorization Expired') && (
                        <button
                          type="button"
                          disabled={retryingId === h.id}
                          onClick={() => handleRetry(h.spreadsheetId, h.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className={`w-3 h-3 ${retryingId === h.id ? 'animate-spin' : ''}`} />
                          Retry
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
