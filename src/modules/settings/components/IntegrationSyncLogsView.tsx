import React, { useState, useMemo } from 'react';
import {
  IntegrationSyncLog,
  Order,
  ExternalApiToken,
  Language,
} from '../../../types';
import { getCsrfToken } from '../../../services/security/securityService';
import {
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Eye,
  AlertTriangle,
  Play,
} from 'lucide-react';

interface IntegrationSyncLogsViewProps {
  syncLogs: IntegrationSyncLog[];
  orders: Order[];
  apiTokens: ExternalApiToken[];
  onSaveSyncLogs: (next: IntegrationSyncLog[]) => void;
  onRefreshApiLogs?: () => Promise<void>;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

export const IntegrationSyncLogsView: React.FC<IntegrationSyncLogsViewProps> = ({
  syncLogs,
  orders,
  apiTokens,
  onSaveSyncLogs,
  onRefreshApiLogs,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';

  const [statusTab, setStatusTab] = useState<'ALL' | IntegrationSyncLog['status']>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | IntegrationSyncLog['integrationType']>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedLog, setSelectedLog] = useState<IntegrationSyncLog | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [runningBatchSync, setRunningBatchSync] = useState(false);

  const executeRealSync = async (
    payload: NonNullable<IntegrationSyncLog['retryPayload']>,
    existingLog?: IntegrationSyncLog
  ) => {
    const startIso = new Date().toISOString();
    const csrf = await getCsrfToken();

    try {
      if (payload.kind === 'courier_refresh') {
        const ids = payload.orderIds && payload.orderIds.length > 0
          ? payload.orderIds
          : orders
              .filter((o) => !o.deletedAt && o.courierService && (o.courierConsignmentId || o.courierTrackingCode))
              .slice(0, 20)
              .map((o) => o.id);

        if (ids.length === 0) {
          const failedLog: IntegrationSyncLog = {
            id: existingLog ? existingLog.id : `SYN-${Date.now()}`,
            integrationName: 'Courier Tracking Sync',
            integrationType: 'Courier',
            source: 'ALVINA Orders',
            destination: 'Courier Tracking APIs',
            syncType: 'Courier Tracking Sync',
            startTime: startIso,
            completionTime: new Date().toISOString(),
            recordsProcessed: 0,
            recordsSuccessful: 0,
            recordsFailed: 1,
            status: 'Failed',
            errorMessage: 'No active orders with courier consignment/tracking IDs found.',
            retryPayload: { kind: 'courier_refresh', orderIds: [] },
          };
          onSaveSyncLogs([failedLog, ...syncLogs.filter((l) => l.id !== failedLog.id)]);
          onNotify?.('warning', failedLog.errorMessage || 'No trackable orders');
          return;
        }

        const res = await fetch('/api/orders/courier-refresh', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
          body: JSON.stringify({ orderIds: ids }),
        });
        const data = await res.json().catch(() => ({}));
        const updated = Number(data.updatedCount || 0);
        const errors = Number(data.errorCount || 0);
        const skipped = Number(data.skippedCount || 0);
        const firstErr = (data.results || []).find((r: any) => r.outcome === 'error' || r.outcome === 'skipped')?.reason;
        const ok = res.ok && errors === 0 && updated > 0;

        const record: IntegrationSyncLog = {
          id: existingLog ? existingLog.id : `SYN-${Date.now()}`,
          integrationName: 'Multi-Carrier Courier Sync',
          integrationType: 'Courier',
          source: 'Courier Tracking APIs',
          destination: 'ALVINA Orders',
          syncType: 'Courier Tracking Sync',
          startTime: startIso,
          completionTime: new Date().toISOString(),
          recordsProcessed: ids.length,
          recordsSuccessful: updated,
          recordsFailed: errors + skipped,
          status: ok ? 'Success' : 'Failed',
          errorMessage: !res.ok
            ? data.error || `HTTP ${res.status}`
            : updated === 0
            ? firstErr || 'No tracking updates returned by courier APIs'
            : errors > 0
            ? `${errors} order(s) failed: ${firstErr || ''}`
            : undefined,
          errorDetails: JSON.stringify(data.results || data, null, 2),
          retryPayload: { kind: 'courier_refresh', orderIds: ids },
        };
        onSaveSyncLogs([record, ...syncLogs.filter((l) => l.id !== record.id)]);
        await onRefreshApiLogs?.();
        onNotify?.(ok ? 'success' : 'warning', ok ? `Synced ${updated} courier shipment(s)` : record.errorMessage || 'Sync completed with errors');
        return;
      }

      if (payload.kind === 'courier_test') {
        const res = await fetch('/api/integrations/courier-test', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
          body: JSON.stringify({
            courierName: payload.courierName || 'Courier',
            apiKey: payload.apiKey || '',
            baseUrl: payload.baseUrl || '',
          }),
        });
        const data = await res.json().catch(() => ({}));
        const ok = res.ok && Boolean(data.ok);
        const record: IntegrationSyncLog = {
          id: existingLog ? existingLog.id : `SYN-${Date.now()}`,
          integrationName: payload.courierName || 'Courier API',
          integrationType: 'Courier',
          source: 'ALVINA ERP',
          destination: payload.baseUrl || payload.courierName || 'Courier API',
          syncType: 'Credential Test',
          startTime: startIso,
          completionTime: new Date().toISOString(),
          recordsProcessed: 1,
          recordsSuccessful: ok ? 1 : 0,
          recordsFailed: ok ? 0 : 1,
          status: ok ? 'Success' : 'Failed',
          errorMessage: ok ? undefined : data.message || data.error || 'Credential check failed',
          errorDetails: JSON.stringify(data, null, 2),
          retryPayload: payload,
        };
        onSaveSyncLogs([record, ...syncLogs.filter((l) => l.id !== record.id)]);
        await onRefreshApiLogs?.();
        onNotify?.(ok ? 'success' : 'error', ok ? 'Courier credential sync succeeded' : record.errorMessage || 'Failed');
        return;
      }

      if (payload.kind === 'pixel_test') {
        const res = await fetch('/api/integrations/pixel-test', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
          body: JSON.stringify({
            platform: payload.platform || 'Pixel',
            pixelId: payload.pixelId || '',
            eventName: 'PageView',
          }),
        });
        const data = await res.json().catch(() => ({}));
        const ok = res.ok && Boolean(data.ok);
        const record: IntegrationSyncLog = {
          id: existingLog ? existingLog.id : `SYN-${Date.now()}`,
          integrationName: payload.platform || 'Pixel',
          integrationType: 'Pixel',
          source: 'ALVINA Storefront',
          destination: payload.platform || 'Pixel Endpoint',
          syncType: 'Pixel Event Test',
          startTime: startIso,
          completionTime: new Date().toISOString(),
          recordsProcessed: 1,
          recordsSuccessful: ok ? 1 : 0,
          recordsFailed: ok ? 0 : 1,
          status: ok ? 'Success' : 'Failed',
          errorMessage: ok ? undefined : data.error || 'Pixel ID missing or failed',
          errorDetails: JSON.stringify(data, null, 2),
          retryPayload: payload,
        };
        onSaveSyncLogs([record, ...syncLogs.filter((l) => l.id !== record.id)]);
        await onRefreshApiLogs?.();
        onNotify?.(ok ? 'success' : 'error', ok ? 'Pixel sync succeeded' : record.errorMessage || 'Failed');
        return;
      }

      if (payload.kind === 'external_products') {
        const tok = payload.token || apiTokens.find((t) => t.status === 'Active' && t.scopes.includes('products:read'))?.token || '';
        const res = await fetch('/api/external/products', {
          method: 'GET',
          headers: tok ? { Authorization: `Bearer ${tok}` } : {},
        });
        const data = await res.json().catch(() => ({}));
        const ok = res.ok && Boolean(data.ok);
        const record: IntegrationSyncLog = {
          id: existingLog ? existingLog.id : `SYN-${Date.now()}`,
          integrationName: 'External Product Feed API',
          integrationType: 'External API',
          source: 'ALVINA Catalog',
          destination: '/api/external/products',
          syncType: 'Catalog Export',
          startTime: startIso,
          completionTime: new Date().toISOString(),
          recordsProcessed: Number(data.count || 0),
          recordsSuccessful: ok ? Number(data.count || 0) : 0,
          recordsFailed: ok ? 0 : 1,
          status: ok ? 'Success' : 'Failed',
          errorMessage: ok ? undefined : data.error || `HTTP ${res.status}`,
          errorDetails: JSON.stringify({ status: res.status, count: data.count, error: data.error }, null, 2),
          retryPayload: { kind: 'external_products', token: tok },
        };
        onSaveSyncLogs([record, ...syncLogs.filter((l) => l.id !== record.id)]);
        await onRefreshApiLogs?.();
        onNotify?.(ok ? 'success' : 'error', ok ? `Catalog API verified (${data.count || 0} products)` : record.errorMessage || 'Failed');
      }
    } catch (err: any) {
      const record: IntegrationSyncLog = {
        id: existingLog ? existingLog.id : `SYN-${Date.now()}`,
        integrationName: existingLog?.integrationName || payload.kind,
        integrationType: existingLog?.integrationType || 'ERP Sync',
        source: existingLog?.source || 'ALVINA ERP',
        destination: existingLog?.destination || 'External Endpoint',
        syncType: existingLog?.syncType || 'ERP State Sync',
        startTime: startIso,
        completionTime: new Date().toISOString(),
        recordsProcessed: 1,
        recordsSuccessful: 0,
        recordsFailed: 1,
        status: 'Failed',
        errorMessage: String(err?.message || err),
        retryPayload: payload,
      };
      onSaveSyncLogs([record, ...syncLogs.filter((l) => l.id !== record.id)]);
      onNotify?.('error', String(err?.message || err));
    }
  };

  const handleRetrySync = async (log: IntegrationSyncLog) => {
    if (!log.retryPayload) {
      onNotify?.('warning', isBn ? 'এই সিঙ্ক এন্ট্রিতে পুনঃপ্রচেষ্টার পেলোড নেই' : 'No executable retry payload attached to this log');
      return;
    }
    setRetryingId(log.id);
    try {
      await executeRealSync(log.retryPayload, log);
    } finally {
      setRetryingId(null);
    }
  };

  const handleRunCourierSyncNow = async () => {
    setRunningBatchSync(true);
    try {
      await executeRealSync({ kind: 'courier_refresh' });
    } finally {
      setRunningBatchSync(false);
    }
  };

  const handleRunCatalogApiCheck = async () => {
    setRunningBatchSync(true);
    try {
      await executeRealSync({ kind: 'external_products' });
    } finally {
      setRunningBatchSync(false);
    }
  };

  const filteredLogs = useMemo(() => {
    return syncLogs.filter((log) => {
      if (statusTab !== 'ALL' && log.status !== statusTab) return false;
      if (typeFilter !== 'ALL' && log.integrationType !== typeFilter) return false;
      const dateStr = log.startTime.slice(0, 10);
      if (fromDate && dateStr < fromDate) return false;
      if (toDate && dateStr > toDate) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          log.id.toLowerCase().includes(q) ||
          log.integrationName.toLowerCase().includes(q) ||
          log.source.toLowerCase().includes(q) ||
          log.destination.toLowerCase().includes(q) ||
          (log.errorMessage || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [syncLogs, statusTab, typeFilter, fromDate, toDate, searchQuery]);

  const counts = useMemo(
    () => ({
      all: syncLogs.length,
      Success: syncLogs.filter((l) => l.status === 'Success').length,
      Failed: syncLogs.filter((l) => l.status === 'Failed').length,
      Pending: syncLogs.filter((l) => l.status === 'Pending').length,
      Processing: syncLogs.filter((l) => l.status === 'Processing').length,
    }),
    [syncLogs]
  );

  return (
    <div className="space-y-6">
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'ইন্টিগ্রেশন সিঙ্ক লগ ও ইতিহাস' : 'Integration Synchronization Logs'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'কুরিয়ার ট্র্যাকিং সিঙ্ক, ক্যাটালগ API ও কানেকশন পরীক্ষার আসল রেকর্ড এবং ব্যর্থ সিঙ্ক পুনরায় চালান'
              : 'Real execution logs for courier tracking syncs, API catalog feeds, and connection checks with live retry'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            disabled={runningBatchSync}
            onClick={handleRunCourierSyncNow}
            className="keep-white px-3.5 py-2 rounded-xl bg-[#2563EB] text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{isBn ? 'কুরিয়ার সিঙ্ক চালান' : 'Sync Courier Status'}</span>
          </button>
          <button
            type="button"
            disabled={runningBatchSync}
            onClick={handleRunCatalogApiCheck}
            className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${runningBatchSync ? 'animate-spin' : ''}`} />
            <span>{isBn ? 'ক্যাটালগ ফিড পরীক্ষা' : 'Verify Product Feed Sync'}</span>
          </button>
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { id: 'ALL' as const, label: `All Syncs (${counts.all})` },
          { id: 'Success' as const, label: `Successful Syncs (${counts.Success})` },
          { id: 'Failed' as const, label: `Failed Syncs (${counts.Failed})` },
          { id: 'Pending' as const, label: `Pending Syncs (${counts.Pending})` },
          { id: 'Processing' as const, label: `Processing Syncs (${counts.Processing})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setStatusTab(t.id)}
            className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              statusTab === t.id
                ? 'keep-white bg-[#2563EB] text-white'
                : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
          <input
            type="text"
            placeholder={isBn ? 'সিঙ্ক আইডি, ইন্টিগ্রেশন বা এরর খুঁজুন...' : 'Search Sync ID or integration...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'ALL' | IntegrationSyncLog['integrationType'])}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
        >
          <option value="ALL">All Types</option>
          <option value="Courier">Courier</option>
          <option value="Pixel">Pixel</option>
          <option value="External API">External API</option>
          <option value="Payment">Payment</option>
          <option value="ERP Sync">ERP Sync</option>
          <option value="Webhook">Webhook</option>
        </select>
        <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
        <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
      </div>

      {/* Sync History Table */}
      <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface)] text-[10px] uppercase font-bold text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3.5">Sync ID</th>
                <th className="p-3.5">Integration</th>
                <th className="p-3.5">Source → Destination</th>
                <th className="p-3.5">Timing</th>
                <th className="p-3.5 text-right">Processed / OK / Fail</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-[var(--admin-text-muted)]">
                    {isBn
                      ? 'কোনো সিঙ্ক লগ রেকর্ড নেই। উপরের বাটন দিয়ে আসল সিঙ্ক চালান।'
                      : 'No synchronization logs recorded yet. Run a real Courier Sync or Connection Test to record live sync history.'}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3.5 font-mono font-bold text-[#2563EB]">{log.id}</td>
                    <td className="p-3.5">
                      <div className="font-bold text-[var(--admin-text)]">{log.integrationName}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">{log.syncType}</div>
                    </td>
                    <td className="p-3.5 text-[11px] text-[var(--admin-text)]">
                      {log.source} → <span className="text-[var(--admin-text-muted)]">{log.destination}</span>
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-[var(--admin-text-muted)]">
                      <div>Start: {new Date(log.startTime).toLocaleTimeString()}</div>
                      {log.completionTime && <div>End: {new Date(log.completionTime).toLocaleTimeString()}</div>}
                    </td>
                    <td className="p-3.5 text-right font-mono tabular-nums">
                      <span className="text-[var(--admin-text)]">{log.recordsProcessed}</span> /{' '}
                      <span className="text-emerald-400">{log.recordsSuccessful}</span> /{' '}
                      <span className="text-rose-400">{log.recordsFailed}</span>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                          log.status === 'Success'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : log.status === 'Failed'
                            ? 'bg-rose-500/20 text-rose-300'
                            : log.status === 'Processing'
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {log.status === 'Success' && <CheckCircle2 className="w-3 h-3" />}
                        {log.status === 'Failed' && <XCircle className="w-3 h-3" />}
                        {log.status === 'Pending' && <Clock className="w-3 h-3" />}
                        {log.status === 'Processing' && <Loader2 className="w-3 h-3 animate-spin" />}
                        <span>{log.status}</span>
                      </span>
                      {log.errorMessage && (
                        <div className="text-[10px] text-rose-300 mt-0.5 truncate max-w-[180px]">{log.errorMessage}</div>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Details</span>
                        </button>
                        {log.status === 'Failed' && log.retryPayload && (
                          <button
                            type="button"
                            disabled={retryingId === log.id}
                            onClick={() => handleRetrySync(log)}
                            className="keep-white px-2.5 py-1 rounded-lg bg-[#2563EB] text-white font-bold cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3 h-3 ${retryingId === log.id ? 'animate-spin' : ''}`} />
                            <span>Retry</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sync & Error Details Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[var(--admin-text)]">
                Sync Log Details — <span className="font-mono text-[#2563EB]">{selectedLog.id}</span>
              </h4>
              <button type="button" onClick={() => setSelectedLog(null)} className="text-[var(--admin-text-muted)] cursor-pointer">Close</button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><span className="text-[var(--admin-text-muted)]">Integration:</span> <strong className="text-[var(--admin-text)]">{selectedLog.integrationName}</strong></div>
              <div><span className="text-[var(--admin-text-muted)]">Sync Type:</span> <strong className="text-[var(--admin-text)]">{selectedLog.syncType}</strong></div>
              <div><span className="text-[var(--admin-text-muted)]">Source:</span> <span className="text-[var(--admin-text)]">{selectedLog.source}</span></div>
              <div><span className="text-[var(--admin-text-muted)]">Destination:</span> <span className="text-[var(--admin-text)]">{selectedLog.destination}</span></div>
              <div><span className="text-[var(--admin-text-muted)]">Start:</span> <span className="font-mono text-[var(--admin-text)]">{selectedLog.startTime}</span></div>
              <div><span className="text-[var(--admin-text-muted)]">Completed:</span> <span className="font-mono text-[var(--admin-text)]">{selectedLog.completionTime || '—'}</span></div>
            </div>
            {selectedLog.errorMessage && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Error Message</div>
                  <div>{selectedLog.errorMessage}</div>
                </div>
              </div>
            )}
            {selectedLog.errorDetails && (
              <pre className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[11px] text-[var(--admin-text)] overflow-x-auto max-h-56">
                {selectedLog.errorDetails}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
