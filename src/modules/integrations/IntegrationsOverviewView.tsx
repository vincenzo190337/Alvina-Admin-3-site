import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  KeyRound,
  Plug,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Webhook,
  Zap,
} from 'lucide-react';
import { integrationsApi } from '../../services/api/integrationsService';
import {
  IntegrationPageHeader,
  MiniStatBars,
  StatusBadge,
} from './IntegrationUiShared';

interface IntegrationsOverviewViewProps {
  onNavigate: (page: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  webhooksCount?: number;
}

export const IntegrationsOverviewView: React.FC<IntegrationsOverviewViewProps> = ({
  onNavigate,
  onNotify,
}) => {
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [overview, setOverview] = useState<any>(null);
  const [apiLogs, setApiLogs] = useState<any[]>([]);
  const [diagnosticsRun, setDiagnosticsRun] = useState<any[] | null>(null);

  // API Activity Filters
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [integrationFilter, setIntegrationFilter] = useState('All');
  const [endpointFilter, setEndpointFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Success' | 'Failed'>('All');
  const [methodFilter, setMethodFilter] = useState<'All' | 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'>('All');

  const loadData = useCallback(async () => {
    setLoading(true);
    const [ovRes, apiRes] = await Promise.all([
      integrationsApi.getOverview(),
      integrationsApi.getApiManagement(),
    ]);
    if (ovRes.ok && ovRes.data) {
      setOverview(ovRes.data);
    } else if (ovRes.error) {
      onNotify?.('error', ovRes.error);
    }
    if (apiRes.ok && apiRes.data) {
      setApiLogs(apiRes.data.requestLogs || []);
    }
    setLoading(false);
  }, [onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const runDiagnostics = async () => {
    setBusyAction('diagnostics');
    const res = await integrationsApi.runWebsiteDiagnostics();
    setBusyAction(null);
    if (res.ok && res.data?.diagnostics) {
      setDiagnosticsRun(res.data.diagnostics);
      const passed = res.data.diagnostics.filter((d: any) => d.status === 'Pass').length;
      onNotify?.('success', `Diagnostics completed: ${passed}/${res.data.diagnostics.length} checks passed.`);
      loadData();
    } else {
      onNotify?.('error', res.error || 'Diagnostics failed.');
    }
  };

  const handleQuickSync = async (syncType: string) => {
    setBusyAction(`sync-${syncType}`);
    const res = await integrationsApi.runStoreSync({ syncType, businessSection: 'All', source: 'Manual Trigger' });
    setBusyAction(null);
    if (res.ok && res.data?.job) {
      onNotify?.(
        res.data.job.failedCount > 0 ? 'warning' : 'success',
        `Sync (${syncType}): ${res.data.job.updatedCount} synced, ${res.data.job.skippedCount} skipped, ${res.data.job.failedCount} failed.`
      );
      loadData();
    } else {
      onNotify?.('error', res.error || `Failed to run ${syncType} sync.`);
    }
  };

  const handleTestProvider = async (providerId: string, name: string) => {
    setBusyAction(`test-${providerId}`);
    const res = await integrationsApi.testProvider(providerId);
    setBusyAction(null);
    if (res.ok) {
      onNotify?.('success', `${name}: Connection test succeeded.`);
    } else {
      onNotify?.('error', `${name}: ${res.data?.testResult?.error || res.error || 'Connection test failed.'}`);
    }
    loadData();
  };

  const handleTestAllConnections = async () => {
    setBusyAction('test-all');
    const res = await integrationsApi.testAllProviders();
    setBusyAction(null);
    if (res.ok && res.data) {
      onNotify?.('info', `Tested ${res.data.testedCount} configured connection(s).`);
      loadData();
    } else {
      onNotify?.('error', res.error || 'Test all connections failed.');
    }
  };

  const handleQuickTrackingTest = async () => {
    setBusyAction('track-test');
    const res = await integrationsApi.sendTrackingTestEvent({
      platform: 'Meta CAPI',
      eventName: 'PageView',
      businessSection: 'Dress',
    });
    setBusyAction(null);
    if (res.ok) {
      onNotify?.('success', 'Test tracking event delivered successfully.');
    } else {
      onNotify?.('warning', res.error || 'Tracking test failed (configure Pixel ID / Token first).');
    }
    loadData();
  };

  const filteredApiLogs = useMemo(() => {
    const now = Date.now();
    return apiLogs.filter((log) => {
      if (dateFilter !== 'all') {
        const ms = now - new Date(log.timestamp).getTime();
        if (dateFilter === 'today' && ms > 86_400_000) return false;
        if (dateFilter === '7d' && ms > 7 * 86_400_000) return false;
        if (dateFilter === '30d' && ms > 30 * 86_400_000) return false;
      }
      if (integrationFilter !== 'All' && (log.integration || 'REST API') !== integrationFilter) return false;
      if (endpointFilter && !String(log.endpoint || '').toLowerCase().includes(endpointFilter.toLowerCase())) return false;
      if (methodFilter !== 'All' && log.method !== methodFilter) return false;
      if (statusFilter === 'Success' && Number(log.statusCode) >= 400) return false;
      if (statusFilter === 'Failed' && Number(log.statusCode) < 400) return false;
      return true;
    });
  }, [apiLogs, dateFilter, integrationFilter, endpointFilter, methodFilter, statusFilter]);

  const summary = overview?.summary || {};
  const providers: any[] = overview?.providers || [];
  const syncSummary = overview?.syncSummary || {};
  const trackingSummary = overview?.trackingSummary || {};
  const securitySummary = overview?.securitySummary || {};
  const connectionActivity: any[] = overview?.connectionActivity || [];

  const summaryCards = [
    { label: 'Total Integrations', value: summary.totalIntegrations ?? 0, tone: 'text-[var(--admin-text)]', target: 'integration_connections' },
    { label: 'Connected Integrations', value: summary.connectedIntegrations ?? 0, tone: 'text-emerald-600', target: 'integration_connections' },
    { label: 'Disconnected / Pending', value: summary.disconnectedIntegrations ?? 0, tone: 'text-slate-500', target: 'integration_connections' },
    { label: 'Connection Errors', value: summary.connectionErrors ?? 0, tone: 'text-rose-600', target: 'integration_connections' },
    { label: 'Active API Connections', value: summary.activeApiConnections ?? 0, tone: 'text-cyan-600', target: 'website_connect' },
    { label: 'Total API Requests', value: summary.totalApiRequests ?? 0, tone: 'text-[var(--admin-text)]', target: 'api_management' },
    { label: 'Successful API Requests', value: summary.successfulApiRequests ?? 0, tone: 'text-emerald-600', target: 'api_management' },
    { label: 'Failed API Requests', value: summary.failedApiRequests ?? 0, tone: 'text-rose-600', target: 'api_management' },
    { label: 'Active Webhooks', value: summary.activeWebhooks ?? 0, tone: 'text-indigo-600', target: 'api_management' },
    { label: 'Failed Webhooks', value: summary.failedWebhooks ?? 0, tone: 'text-rose-600', target: 'api_management' },
    { label: 'Active Sync Jobs', value: summary.activeSyncJobs ?? 0, tone: 'text-sky-600', target: 'store_sync' },
    { label: 'Failed Sync Jobs', value: summary.failedSyncJobs ?? 0, tone: 'text-rose-600', target: 'store_sync' },
    { label: 'Tracking Events', value: summary.trackingEvents ?? 0, tone: 'text-purple-600', target: 'tracking_analytics' },
    { label: 'Tracking Failures', value: summary.trackingFailures ?? 0, tone: 'text-rose-600', target: 'tracking_analytics' },
    { label: 'Security Alerts', value: summary.securityAlerts ?? 0, tone: 'text-amber-600', target: 'order_security' },
    { label: 'Pending Manual Reviews', value: summary.pendingManualReviews ?? 0, tone: 'text-[#831843]', target: 'order_security' },
  ];

  const systemHealthy = (summary.connectionErrors || 0) === 0 && (summary.failedWebhooks || 0) === 0;

  // Chart series derived strictly from real filteredApiLogs
  const usageByIntegration = useMemo(() => {
    const map = new Map<string, { ok: number; err: number }>();
    for (const log of filteredApiLogs) {
      const k = log.integration || 'REST API';
      const cur = map.get(k) || { ok: 0, err: 0 };
      if (Number(log.statusCode) >= 400) cur.err++;
      else cur.ok++;
      map.set(k, cur);
    }
    return Array.from(map.entries()).map(([label, v]) => ({
      label,
      value: v.ok + v.err,
      secondary: v.err,
    }));
  }, [filteredApiLogs]);

  const requestsOverTime = useMemo(() => {
    const days = new Map<string, { ok: number; err: number }>();
    for (const log of filteredApiLogs) {
      const d = String(log.timestamp || '').slice(0, 10) || 'Unknown';
      const cur = days.get(d) || { ok: 0, err: 0 };
      if (Number(log.statusCode) >= 400) cur.err++;
      else cur.ok++;
      days.set(d, cur);
    }
    return Array.from(days.entries())
      .slice(0, 7)
      .map(([label, v]) => ({ label, value: v.ok + v.err, secondary: v.err, color: 'bg-cyan-600' }));
  }, [filteredApiLogs]);

  const recentFeed = useMemo(() => {
    const items: { id: string; category: string; title: string; detail: string; status: string; timestamp: string; page: string }[] = [];
    for (const act of connectionActivity.slice(0, 8)) {
      items.push({
        id: act.id,
        category: 'Connection Event',
        title: `${act.providerName} — ${act.activity}`,
        detail: act.details,
        status: act.status,
        timestamp: act.timestamp,
        page: 'integration_connections',
      });
    }
    for (const j of (syncSummary.jobs || []).slice(0, 5)) {
      items.push({
        id: j.id,
        category: 'Sync Event',
        title: `Store Sync (${j.syncType} · ${j.businessSection})`,
        detail: `${j.updatedCount} updated, ${j.skippedCount} skipped, ${j.failedCount} failed`,
        status: j.status,
        timestamp: j.startedAt,
        page: 'store_sync',
      });
    }
    for (const l of apiLogs.slice(0, 5)) {
      items.push({
        id: l.id,
        category: 'API Event',
        title: `${l.method} ${l.endpoint} (${l.statusCode})`,
        detail: l.summary,
        status: Number(l.statusCode) < 400 ? 'Success' : 'Failed',
        timestamp: l.timestamp,
        page: 'api_management',
      });
    }
    return items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 14);
  }, [connectionActivity, syncSummary.jobs, apiLogs]);

  return (
    <div className="space-y-5">
      <IntegrationPageHeader
        title="Overview"
        subtitle="Centralized operational health, live connections, Website Bridge, Store Sync, Tracking, Order Security, and API usage for Dress, Skincare & Beauty Parlour."
        badges={
          <>
            <StatusBadge status={systemHealthy ? 'Healthy' : 'Warning'} size="sm" />
            <span className="text-[11px] text-[var(--admin-text-muted)] font-mono">
              Last Check: {overview?.lastSystemCheck ? new Date(overview.lastSystemCheck).toLocaleTimeString() : '—'}
            </span>
          </>
        }
        actions={
          <>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Dashboard
            </button>
            <button
              type="button"
              onClick={runDiagnostics}
              disabled={busyAction === 'diagnostics'}
              className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5" /> {busyAction === 'diagnostics' ? 'Running...' : 'Run Diagnostics'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('integration_connections')}
              className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plug className="w-3.5 h-3.5" /> Add Connection
            </button>
            <button
              type="button"
              onClick={() => handleQuickSync('All')}
              disabled={busyAction === 'sync-All'}
              className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" /> {busyAction === 'sync-All' ? 'Syncing...' : 'Sync Now'}
            </button>
          </>
        }
      />

      {/* 16 Real DB KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        {summaryCards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => onNavigate(c.target)}
            className="text-left bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl p-3 hover:border-[#831843]/50 transition-colors cursor-pointer"
          >
            <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] line-clamp-1">{c.label}</div>
            <div className={`text-xl font-bold mt-1 tabular-nums ${c.tone}`}>
              {loading ? '—' : Number(c.value || 0).toLocaleString()}
            </div>
          </button>
        ))}
      </div>

      {/* Live Diagnostics Result Strip (if triggered) */}
      {diagnosticsRun && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase text-[var(--admin-text)]">Latest System Diagnostics</h3>
            <button
              type="button"
              onClick={() => onNavigate('website_connect')}
              className="text-xs font-bold text-[#831843] hover:underline cursor-pointer"
            >
              Open Diagnostics Center →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {diagnosticsRun.map((d) => (
              <div key={d.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold truncate">{d.testName}</span>
                  <StatusBadge status={d.status} />
                </div>
                <div className="text-[10px] text-[var(--admin-text-muted)] line-clamp-2">{d.error || d.result}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions Bar */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-2.5">
        <div className="text-xs font-bold text-[var(--admin-text)]">Quick Operational Actions</div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onNavigate('integration_connections')} className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"><Plug className="w-3.5 h-3.5" /> Add Connection</button>
          <button type="button" onClick={handleTestAllConnections} disabled={busyAction === 'test-all'} className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> {busyAction === 'test-all' ? 'Testing...' : 'Test Connections'}</button>
          <button type="button" onClick={() => handleQuickSync('All')} className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"><RefreshCw className="w-3.5 h-3.5" /> Run Sync</button>
          <button type="button" onClick={() => onNavigate('api_management')} className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"><KeyRound className="w-3.5 h-3.5" /> Create API Token</button>
          <button type="button" onClick={() => onNavigate('api_management')} className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"><Webhook className="w-3.5 h-3.5" /> Create Webhook</button>
          <button type="button" onClick={handleQuickTrackingTest} disabled={busyAction === 'track-test'} className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"><TrendingUp className="w-3.5 h-3.5" /> Run Tracking Test</button>
          <button type="button" onClick={() => onNavigate('order_security')} className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"><ShieldAlert className="w-3.5 h-3.5" /> Run Fraud Check</button>
          <button type="button" onClick={runDiagnostics} className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5" /> Run Diagnostics</button>
        </div>
      </div>

      {/* Integration Health Table */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[var(--admin-text)]">Integration Health Matrix</h2>
            <p className="text-[11px] text-[var(--admin-text-muted)]">Every registered provider reflects live encrypted config &amp; real test telemetry.</p>
          </div>
          <button type="button" onClick={() => onNavigate('integration_connections')} className="text-xs font-bold text-[#831843] hover:underline cursor-pointer">
            Manage All Providers ({providers.length}) →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                <th className="py-2 pr-3">Provider</th>
                <th className="py-2 px-2">Type</th>
                <th className="py-2 px-2">Connection</th>
                <th className="py-2 px-2">Health</th>
                <th className="py-2 px-2">Last Test</th>
                <th className="py-2 px-2">Last Success</th>
                <th className="py-2 px-2">Response</th>
                <th className="py-2 px-2">Usage</th>
                <th className="py-2 px-2">Last Error</th>
                <th className="py-2 pl-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {providers.slice(0, 12).map((p) => (
                <tr key={p.id} className="border-b border-[var(--admin-border)]/50 hover:bg-[var(--admin-surface-alt)]/50">
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2">
                      <span className={`w-7 h-7 rounded-lg inline-flex items-center justify-center text-[10px] font-bold shrink-0 ${p.logoColor || 'bg-slate-700 text-white'}`}>
                        {p.logoText}
                      </span>
                      <span className="font-bold text-[var(--admin-text)] whitespace-nowrap">{p.providerName}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-2 whitespace-nowrap text-[var(--admin-text-muted)]">{p.category}</td>
                  <td className="py-2.5 px-2"><StatusBadge status={p.connectionStatus} /></td>
                  <td className="py-2.5 px-2"><StatusBadge status={p.healthStatus} /></td>
                  <td className="py-2.5 px-2 font-mono text-[11px] whitespace-nowrap">{p.lastTestedAt ? new Date(p.lastTestedAt).toLocaleString() : 'Never'}</td>
                  <td className="py-2.5 px-2 font-mono text-[11px] whitespace-nowrap">{p.lastSuccessfulRequestAt ? new Date(p.lastSuccessfulRequestAt).toLocaleString() : '—'}</td>
                  <td className="py-2.5 px-2 font-mono text-[11px] tabular-nums">{p.lastResponseTimeMs ? `${p.lastResponseTimeMs}ms` : '—'}</td>
                  <td className="py-2.5 px-2 font-mono tabular-nums">{Number(p.usageCount || 0).toLocaleString()}</td>
                  <td className="py-2.5 px-2 max-w-[180px] truncate text-rose-500">{p.lastError || '—'}</td>
                  <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => onNavigate('integration_connections')} className="px-2 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[11px] font-semibold cursor-pointer">Configure</button>
                      <button type="button" onClick={() => handleTestProvider(p.id, p.providerName)} disabled={busyAction === `test-${p.id}`} className="px-2 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[11px] font-semibold cursor-pointer">Test</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Store Sync + Tracking + Security Summaries */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Store Sync Summary */}
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-1.5"><RefreshCw className="w-4 h-4 text-[#831843]" /> Store Sync Summary</h3>
            <button type="button" onClick={() => onNavigate('store_sync')} className="text-[11px] font-bold text-[#831843] cursor-pointer">View History →</button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)]">
              <div className="text-[10px] text-[var(--admin-text-muted)]">Last Sync</div>
              <div className="font-mono font-semibold text-[11px] mt-0.5">{syncSummary.config?.lastSyncAt ? new Date(syncSummary.config.lastSyncAt).toLocaleString() : 'Not run yet'}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)]">
              <div className="text-[10px] text-[var(--admin-text-muted)]">Auto Sync</div>
              <div className="font-bold mt-0.5">{syncSummary.config?.paused ? 'Paused' : syncSummary.config?.autoSyncEnabled ? `Every ${syncSummary.config.frequency}` : 'Disabled'}</div>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold">Success<div className="text-sm tabular-nums">{(syncSummary.jobs || []).filter((j: any) => j.status === 'Success').length}</div></div>
            <div className="p-2 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-300 font-bold">Failed<div className="text-sm tabular-nums">{syncSummary.failedCount || 0}</div></div>
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold">Pending<div className="text-sm tabular-nums">{(syncSummary.jobs || []).filter((j: any) => j.status === 'Pending').length}</div></div>
            <div className="p-2 rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-300 font-bold">Active<div className="text-sm tabular-nums">{(syncSummary.jobs || []).filter((j: any) => j.status === 'Processing').length}</div></div>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {['All', 'Products', 'Stock', 'Orders'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleQuickSync(t)}
                disabled={busyAction === `sync-${t}`}
                className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[11px] font-semibold cursor-pointer"
              >
                Sync {t}
              </button>
            ))}
          </div>
        </div>

        {/* Tracking Summary */}
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-1.5"><TrendingUp className="w-4 h-4 text-purple-600" /> Tracking Summary</h3>
            <button type="button" onClick={() => onNavigate('tracking_analytics')} className="text-[11px] font-bold text-[#831843] cursor-pointer">Open Tracking →</button>
          </div>
          <div className="space-y-1.5 text-xs">
            {[
              { name: 'Meta Pixel', st: trackingSummary.config?.metaPixel?.status },
              { name: 'Meta Conversions API', st: trackingSummary.config?.metaCapi?.status },
              { name: 'TikTok Pixel', st: trackingSummary.config?.tiktokPixel?.status },
              { name: 'TikTok Events API', st: trackingSummary.config?.tiktokEventsApi?.status },
              { name: 'Google Analytics 4', st: trackingSummary.config?.ga4?.status },
              { name: 'Google Tag Manager', st: trackingSummary.config?.gtm?.status },
            ].map((row) => (
              <div key={row.name} className="flex items-center justify-between py-1 border-b border-[var(--admin-border)]/40 last:border-0">
                <span>{row.name}</span>
                <StatusBadge status={row.st || 'Not Configured'} />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-[11px] pt-1">
            <div className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)]">Total <b className="block text-sm tabular-nums">{trackingSummary.totalEvents || 0}</b></div>
            <div className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)]">Deduplicated <b className="block text-sm tabular-nums text-emerald-600">{trackingSummary.deduplicatedEvents || 0}</b></div>
            <div className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)]">Purchases <b className="block text-sm tabular-nums text-[#831843]">{trackingSummary.purchaseEvents || 0}</b></div>
          </div>
        </div>

        {/* Security Summary */}
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-600" /> Order Security Summary</h3>
            <button type="button" onClick={() => onNavigate('order_security')} className="text-[11px] font-bold text-[#831843] cursor-pointer">Open Security →</button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]">Fraud Checks <b className="block text-base tabular-nums">{securitySummary.fraudChecks || 0}</b></div>
            <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]">High Risk / Suspicious <b className="block text-base tabular-nums text-rose-600">{(securitySummary.highRiskOrders || 0) + (securitySummary.suspiciousOrders || 0)}</b></div>
            <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]">OTP Verified / Sent <b className="block text-base tabular-nums text-emerald-600">{securitySummary.otpVerified || 0} / {securitySummary.otpSent || 0}</b></div>
            <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]">Manual Review Queue <b className="block text-base tabular-nums text-amber-600">{securitySummary.manualReviewPending || 0}</b></div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-[var(--admin-text-muted)] pt-1 border-t border-[var(--admin-border)]">
            <span>Blocked Requests: <b className="text-[var(--admin-text)]">{securitySummary.blockedRequests || 0}</b></span>
            <span>Duplicates: <b className="text-[var(--admin-text)]">{securitySummary.duplicateOrders || 0}</b></span>
            <span>OTP Failed: <b className="text-rose-500">{securitySummary.otpFailed || 0}</b></span>
          </div>
        </div>
      </div>

      {/* API Activity Summary + Filters + Charts */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-1.5"><Activity className="w-4 h-4 text-cyan-600" /> API Activity &amp; Traffic Analytics</h2>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              RPM: <b>{summary.rpm || 0}</b> · RPH: <b>{summary.rph || 0}</b> · RPD: <b>{summary.rpd || 0}</b> · Avg Latency: <b>{summary.avgResponseTimeMs || 0}ms</b> · Rate Limit Cap: <b>{summary.rateLimitCapPerMin || 120}/min</b>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value as any)} className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
            <select value={integrationFilter} onChange={(e) => setIntegrationFilter(e.target.value)} className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <option value="All">All Integrations</option>
              <option value="REST API">REST API</option>
              <option value="API v1">API v1</option>
            </select>
            <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value as any)} className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <option value="All">All Methods</option>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="PATCH">PATCH</option>
              <option value="DELETE">DELETE</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <option value="All">All Status</option>
              <option value="Success">Success (2xx-3xx)</option>
              <option value="Failed">Failed (4xx-5xx)</option>
            </select>
            <input
              type="text"
              value={endpointFilter}
              onChange={(e) => setEndpointFilter(e.target.value)}
              placeholder="Filter endpoint..."
              className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] w-36"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <MiniStatBars title="API Requests Over Time (By Date)" items={requestsOverTime} emptyText="No API traffic recorded yet for the selected filters." />
          <MiniStatBars title="API Usage By Integration" items={usageByIntegration} emptyText="No integration calls recorded yet." />
        </div>
      </div>

      {/* Connection Activity & Recent Integration Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">Connection Activity</h3>
          {connectionActivity.length === 0 ? (
            <div className="text-xs text-[var(--admin-text-muted)] py-6 text-center">No connection activity recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                    <th className="py-1.5 pr-2">Activity</th>
                    <th className="py-1.5 px-2">Provider</th>
                    <th className="py-1.5 px-2">User</th>
                    <th className="py-1.5 px-2">Status</th>
                    <th className="py-1.5 pl-2">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {connectionActivity.slice(0, 8).map((c) => (
                    <tr key={c.id} className="border-b border-[var(--admin-border)]/40">
                      <td className="py-2 pr-2 font-semibold">{c.activity}</td>
                      <td className="py-2 px-2">{c.providerName}</td>
                      <td className="py-2 px-2 text-[var(--admin-text-muted)]">{c.actor}</td>
                      <td className="py-2 px-2"><StatusBadge status={c.status} /></td>
                      <td className="py-2 pl-2 font-mono text-[10px] whitespace-nowrap">{new Date(c.timestamp).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">Recent Integration Activity Feed</h3>
          {recentFeed.length === 0 ? (
            <div className="text-xs text-[var(--admin-text-muted)] py-6 text-center flex flex-col items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> No recent integration events logged yet.
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {recentFeed.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onNavigate(ev.page)}
                  className="w-full text-left p-2.5 rounded-xl bg-[var(--admin-surface-alt)] hover:border-[#831843]/50 border border-transparent flex items-start justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)]">{ev.category}</div>
                    <div className="text-xs font-bold text-[var(--admin-text)] truncate">{ev.title}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)] truncate">{ev.detail}</div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <StatusBadge status={ev.status} />
                    <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{new Date(ev.timestamp).toLocaleTimeString()}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
