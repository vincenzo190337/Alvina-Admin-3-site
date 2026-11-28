import React, { useMemo, useState } from 'react';
import {
  FileCode,
  RefreshCw,
  Eye,
  X,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import { Language } from '../../types';
import {
  CourierApiLog,
  courierService,
  sanitizePayload,
} from '../../integrations/couriers/courierService';

interface CourierApiLogsViewProps {
  logs: CourierApiLog[];
  actorName: string;
  onRefreshData: () => void;
  onNotify?: (type: 'success' | 'error' | 'info', message: string) => void;
  lang?: Language;
}

export const CourierApiLogsView: React.FC<CourierApiLogsViewProps> = ({
  logs,
  actorName,
  onRefreshData,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [providerFilter, setProviderFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Success' | 'Failed'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectLog, setInspectLog] = useState<CourierApiLog | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const total = logs.length;
    const failed = logs.filter((l) => l.statusCode >= 400);
    const webhookErrors = failed.filter((l) => l.operation === 'webhook');
    const avgLatency =
      total > 0 ? Math.round(logs.reduce((s, l) => s + Number(l.durationMs || 0), 0) / total) : 0;
    const lastSuccess = logs.find((l) => l.statusCode >= 200 && l.statusCode < 300);
    const lastFailure = failed[0];
    const health =
      total === 0 ? 'Idle' : failed.length === 0 ? 'Healthy' : failed.length > total * 0.3 ? 'Degraded' : 'Attention';

    return {
      total,
      failedCount: failed.length,
      webhookErrorCount: webhookErrors.length,
      avgLatency,
      lastSuccessAt: lastSuccess ? new Date(lastSuccess.timestamp).toLocaleTimeString() : '—',
      lastFailureAt: lastFailure ? new Date(lastFailure.timestamp).toLocaleTimeString() : 'None',
      health,
    };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((l) => {
      if (providerFilter !== 'All' && l.provider !== providerFilter) return false;
      if (statusFilter === 'Success' && l.statusCode >= 400) return false;
      if (statusFilter === 'Failed' && l.statusCode < 400) return false;
      if (
        q &&
        !l.endpoint.toLowerCase().includes(q) &&
        !(l.orderNumber || '').toLowerCase().includes(q) &&
        !(l.errorMessage || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [logs, providerFilter, statusFilter, searchQuery]);

  const handleRetry = async (log: CourierApiLog) => {
    setRetryingId(log.id);
    const res = await courierService.retryFailedApiLog(log.id, actorName);
    setRetryingId(null);
    onRefreshData();
    onNotify?.(res.success ? 'success' : 'error', res.message);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <FileCode className="w-5 h-5 text-[var(--admin-text)]" />
            <span>{isBn ? 'কুরিয়ার API লগ ও মনিটরিং' : 'Courier API Logs & Health Diagnostics'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>
              {isBn
                ? 'সকল API কী ও টোকেন স্বয়ংক্রিয়ভাবে মাস্কড এবং রিট্রাই আইডেম্পোটেন্ট সুরক্ষিত'
                : 'Credentials & tokens are sanitized before storage; retries enforce duplicate booking guards'}
            </span>
          </p>
        </div>
      </div>

      {/* Monitoring Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Connection Health</div>
          <div className="text-lg font-bold text-[var(--admin-text)] mt-1">{metrics.health}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Total API Calls</div>
          <div className="text-lg font-bold font-mono tabular-nums text-[var(--admin-text)] mt-1">{metrics.total}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Failed Requests</div>
          <div className="text-lg font-bold font-mono tabular-nums text-rose-500 mt-1">{metrics.failedCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Avg Response Time</div>
          <div className="text-lg font-bold font-mono tabular-nums text-[var(--admin-text)] mt-1">{metrics.avgLatency}ms</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Webhook Errors</div>
          <div className="text-lg font-bold font-mono tabular-nums text-amber-500 mt-1">{metrics.webhookErrorCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Last Sync / Failure</div>
          <div className="text-[11px] font-mono text-[var(--admin-text)] mt-1">
            OK: {metrics.lastSuccessAt}
          </div>
          <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
            Err: {metrics.lastFailureAt}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap gap-2.5 text-xs">
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search endpoint, order #, error..."
          className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
        />
        <select
          value={providerFilter}
          onChange={(e) => setProviderFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
        >
          <option value="All">All Couriers</option>
          <option value="steadfast">Steadfast</option>
          <option value="pathao">Pathao</option>
          <option value="redx">REDX</option>
          <option value="paperfly">Paperfly</option>
          <option value="ecourier">eCourier</option>
          <option value="sundarban">Sundarban</option>
          <option value="carrybee">CarryBee</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Success' | 'Failed')}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
        >
          <option value="All">All Results</option>
          <option value="Success">2xx Success</option>
          <option value="Failed">4xx / 5xx Failed</option>
        </select>
      </div>

      {/* Logs Table */}
      <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[11px]">
              <tr>
                <th className="p-3">Time & Action</th>
                <th className="p-3">Courier & Order</th>
                <th className="p-3">Endpoint</th>
                <th className="p-3 text-right">HTTP & Latency</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[var(--admin-text-muted)]">
                    No courier API calls logged yet. Test a connection or book a parcel to inspect payloads.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((l) => {
                  const isOk = l.statusCode >= 200 && l.statusCode < 300;
                  return (
                    <tr key={l.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3 font-mono">
                        <div className="text-[var(--admin-text)]">{new Date(l.timestamp).toLocaleString()}</div>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">
                          {l.method} · {l.operation || 'api'}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="font-bold uppercase text-[var(--admin-text)]">{l.provider}</div>
                        {l.orderNumber && (
                          <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">Order #{l.orderNumber}</div>
                        )}
                      </td>
                      <td className="p-3 font-mono text-[11px] text-[var(--admin-text)] max-w-xs truncate">
                        <div>{l.endpoint}</div>
                        {l.errorMessage && <div className="text-rose-500">{l.errorMessage}</div>}
                      </td>
                      <td className="p-3 text-right font-mono tabular-nums">
                        <div className={`font-bold inline-flex items-center gap-1 ${isOk ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {isOk ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                          <span>{l.statusCode}</span>
                        </div>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">{l.durationMs}ms</div>
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectLog(l)}
                            className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold text-[var(--admin-text)] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Inspect</span>
                          </button>
                          {!isOk && (
                            <button
                              type="button"
                              disabled={retryingId === l.id}
                              onClick={() => handleRetry(l)}
                              className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw className={`w-3 h-3 ${retryingId === l.id ? 'animate-spin' : ''}`} />
                              <span>Retry</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payload Modal (Strictly Sanitized) */}
      {inspectLog && (
        <div
          onClick={() => setInspectLog(null)}
          className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <div className="font-bold text-sm text-[var(--admin-text)]">
                Sanitized Payload — {inspectLog.provider.toUpperCase()} ({inspectLog.statusCode})
              </div>
              <button
                type="button"
                onClick={() => setInspectLog(null)}
                className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <div className="font-semibold text-[var(--admin-text-muted)] mb-1">Request Payload (Secrets Masked)</div>
              <pre className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[11px] overflow-x-auto text-[var(--admin-text)]">
                {JSON.stringify(sanitizePayload(inspectLog.requestPayload), null, 2)}
              </pre>
            </div>
            <div>
              <div className="font-semibold text-[var(--admin-text-muted)] mb-1">Response Payload (Secrets Masked)</div>
              <pre className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[11px] overflow-x-auto text-[var(--admin-text)]">
                {JSON.stringify(sanitizePayload(inspectLog.responsePayload), null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
