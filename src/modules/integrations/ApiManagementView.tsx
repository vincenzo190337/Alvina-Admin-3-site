import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Gauge,
  Globe,
  KeyRound,
  Lock,
  Play,
  Plus,
  RefreshCw,
  RotateCw,
  Save,
  Server,
  ShieldCheck,
  Trash2,
  Webhook,
} from 'lucide-react';
import { integrationsApi } from '../../services/api/integrationsService';
import type {
  ApiErrorLogEntry,
  ApiGatewaySettings,
  ApiKeyRecord,
  ApiRequestLogEntry,
  ApiWebhook,
  CallbackUrlRecord,
  ExternalApiToken,
  WebhookDeliveryLog,
} from '../../types';
import {
  ConfirmModal,
  IntegrationPageHeader,
  PaginationBar,
  StatusBadge,
} from './IntegrationUiShared';

interface ApiManagementViewProps {
  initialTab?: string;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

type ApiTab =
  | 'tokens'
  | 'keys'
  | 'endpoints'
  | 'webhooks'
  | 'callbacks'
  | 'permissions'
  | 'ratelimits'
  | 'request_logs'
  | 'error_logs'
  | 'webhook_logs'
  | 'settings';

const AVAILABLE_SCOPES = [
  'products:read',
  'inventory:read',
  'orders:read',
  'orders:write',
  'customers:read',
  'bookings:read',
  'webhooks:write',
];

const WEBHOOK_EVENTS = [
  'Order Created',
  'Order Confirmed',
  'Order Updated',
  'Order Cancelled',
  'Order Delivered',
  'Order Returned',
  'Stock Updated',
  'Product Updated',
  'Customer Created',
  'Payment Confirmed',
  'Refund Issued',
  'Booking Created',
  'Booking Confirmed',
  'Courier Status Updated',
];

export const ApiManagementView: React.FC<ApiManagementViewProps> = ({ initialTab, onNotify }) => {
  const mapInitialTab = (raw?: string): ApiTab => {
    if (raw === 'webhooks') return 'webhooks';
    if (raw === 'request_logs') return 'request_logs';
    if (raw === 'error_logs') return 'error_logs';
    if (raw === 'keys') return 'keys';
    if (raw === 'settings') return 'settings';
    return 'tokens';
  };

  const [activeTab, setActiveTab] = useState<ApiTab>(() => mapInitialTab(initialTab));
  const [tokens, setTokens] = useState<(ExternalApiToken & { currentUsageMin?: number; remainingMin?: number; resetAt?: string })[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>([]);
  const [webhooks, setWebhooks] = useState<ApiWebhook[]>([]);
  const [callbacks, setCallbacks] = useState<CallbackUrlRecord[]>([]);
  const [settings, setSettings] = useState<ApiGatewaySettings | null>(null);
  const [requestLogs, setRequestLogs] = useState<ApiRequestLogEntry[]>([]);
  const [errorLogs, setErrorLogs] = useState<ApiErrorLogEntry[]>([]);
  const [webhookLogs, setWebhookLogs] = useState<WebhookDeliveryLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  // Reveal once banner
  const [revealSecretOnce, setRevealSecretOnce] = useState<{ label: string; value: string } | null>(null);

  // Token Form
  const [tokenName, setTokenName] = useState('');
  const [tokenDesc, setTokenDesc] = useState('');
  const [tokenScopes, setTokenScopes] = useState<string[]>(['products:read', 'inventory:read', 'orders:read']);
  const [tokenRpm, setTokenRpm] = useState(120);
  const [tokenIps, setTokenIps] = useState('');
  const [tokenExpiry, setTokenExpiry] = useState('');

  // Key Form
  const [keyName, setKeyName] = useState('');
  const [keyProvider, setKeyProvider] = useState('ALVINA Storefront');

  // Webhook Form
  const [whName, setWhName] = useState('');
  const [whUrl, setWhUrl] = useState('');
  const [whSecret, setWhSecret] = useState('');
  const [whEvents, setWhEvents] = useState<string[]>(['Order Created', 'Order Confirmed']);

  // Callback Form
  const [cbUrl, setCbUrl] = useState('');
  const [cbName, setCbName] = useState('');

  // Endpoint live tester
  const [testEndpointUrl, setTestEndpointUrl] = useState('/api/v1/health');
  const [testBearerToken, setTestBearerToken] = useState('');
  const [endpointTestOut, setEndpointTestOut] = useState<string>('');

  // Confirm delete modal
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'token' | 'webhook'; id: string | number; label: string } | null>(null);

  // Logs Filter
  const [reqFilter, setReqFilter] = useState('');
  const [logPage, setLogPage] = useState(1);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await integrationsApi.getApiManagement();
    if (res.ok && res.data) {
      setTokens(res.data.tokens || []);
      setApiKeys(res.data.apiKeys || []);
      setWebhooks(res.data.webhooks || []);
      setCallbacks(res.data.callbacks || []);
      setSettings(res.data.settings || null);
      setRequestLogs(res.data.requestLogs || []);
      setErrorLogs(res.data.errorLogs || []);
      setWebhookLogs(res.data.webhookLogs || []);
    } else if (res.error) {
      onNotify?.('error', res.error);
    }
    setLoading(false);
  }, [onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (initialTab) setActiveTab(mapInitialTab(initialTab));
  }, [initialTab]);

  const handleCopy = (txt: string, label: string) => {
    navigator.clipboard.writeText(txt);
    onNotify?.('success', `${label} copied to clipboard.`);
  };

  const handleCreateToken = async () => {
    if (!tokenName.trim()) {
      onNotify?.('error', 'Token Name is required.');
      return;
    }
    setBusy('create-tok');
    const res = await integrationsApi.manageToken({
      action: 'create',
      name: tokenName.trim(),
      description: tokenDesc.trim(),
      scopes: tokenScopes,
      rateLimitPerMin: tokenRpm,
      ipRestrictions: tokenIps.split(',').map((s) => s.trim()).filter(Boolean),
      expiresAt: tokenExpiry || undefined,
    });
    setBusy(null);
    if (res.ok && res.data?.plainTextToken) {
      setRevealSecretOnce({ label: `API Token (${tokenName.trim()})`, value: res.data.plainTextToken });
      setTokenName('');
      setTokenDesc('');
      onNotify?.('success', 'Hashed API Token issued. Copy it now — it will never be displayed again.');
      await loadData();
    } else {
      onNotify?.('error', res.error || res.data?.error || 'Failed to create token.');
    }
  };

  const handleTokenAction = async (id: string, action: 'regenerate' | 'revoke' | 'delete') => {
    setBusy(`tok-${id}`);
    const res = await integrationsApi.manageToken({ action, tokenId: id });
    setBusy(null);
    if (res.ok) {
      if (res.data?.plainTextToken) {
        setRevealSecretOnce({ label: 'Regenerated API Token', value: res.data.plainTextToken });
      }
      onNotify?.('info', `Token ${action} completed.`);
      await loadData();
    } else {
      onNotify?.('error', res.error || 'Token action failed.');
    }
  };

  const handleCreateKey = async () => {
    if (!keyName.trim()) {
      onNotify?.('error', 'Key Name is required.');
      return;
    }
    setBusy('create-key');
    const res = await integrationsApi.manageApiKey({
      action: 'create',
      keyName: keyName.trim(),
      provider: keyProvider.trim(),
    });
    setBusy(null);
    if (res.ok && res.data?.plainKeyOnce) {
      setRevealSecretOnce({ label: `API Key (${keyName.trim()})`, value: res.data.plainKeyOnce });
      setKeyName('');
      onNotify?.('success', 'API Key created and encrypted.');
      await loadData();
    } else {
      onNotify?.('error', res.error || 'Failed to create API Key.');
    }
  };

  const handleSaveWebhook = async () => {
    if (!whName.trim() || !whUrl.trim()) {
      onNotify?.('error', 'Webhook Name and HTTPS destination URL are required.');
      return;
    }
    setBusy('save-wh');
    const res = await integrationsApi.manageWebhook({
      action: 'save',
      webhook: {
        name: whName.trim(),
        endpointUrl: whUrl.trim(),
        apiKeyOrSecret: whSecret.trim() || undefined,
        events: whEvents,
      },
    });
    setBusy(null);
    if (res.ok) {
      setWhName('');
      setWhUrl('');
      setWhSecret('');
      onNotify?.('success', 'HTTPS Webhook registered with HMAC-SHA256 signing.');
      await loadData();
    } else {
      onNotify?.('error', res.error || 'Webhook save rejected (must be public HTTPS URL).');
    }
  };

  const handleTestWebhook = async (id: string | number) => {
    setBusy(`test-wh-${id}`);
    const res = await integrationsApi.manageWebhook({ action: 'test', webhookId: id });
    setBusy(null);
    if (res.ok) {
      onNotify?.('success', `Webhook delivered HTTP ${res.data?.deliveryLog?.responseCode || 200}.`);
    } else {
      onNotify?.('error', res.error || res.data?.error || 'Webhook test delivery failed.');
    }
    await loadData();
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    setBusy('save-gw');
    const res = await integrationsApi.saveApiSettings(settings);
    setBusy(null);
    if (res.ok) {
      onNotify?.('success', 'API Gateway rate limits, IP allow/block rules, permissions & settings saved.');
      await loadData();
    } else {
      onNotify?.('error', res.error || 'Failed to save API settings.');
    }
  };

  const handleLiveEndpointFetch = async () => {
    setBusy('ep-test');
    try {
      const res = await fetch(testEndpointUrl, {
        headers: testBearerToken.trim() ? { Authorization: `Bearer ${testBearerToken.trim()}` } : {},
      });
      const text = await res.text();
      setEndpointTestOut(`HTTP ${res.status} ${res.statusText}\n${text.slice(0, 1200)}`);
    } catch (err: any) {
      setEndpointTestOut(`Error: ${err?.message || 'Fetch failed'}`);
    }
    setBusy(null);
    await loadData();
  };

  const filteredRequests = useMemo(() => {
    const q = reqFilter.trim().toLowerCase();
    if (!q) return requestLogs;
    return requestLogs.filter(
      (l) =>
        l.endpoint.toLowerCase().includes(q) ||
        l.method.toLowerCase().includes(q) ||
        String(l.statusCode).includes(q) ||
        (l.tokenName || '').toLowerCase().includes(q)
    );
  }, [requestLogs, reqFilter]);

  const kpis = useMemo(() => {
    return {
      activeTokens: tokens.filter((t) => t.status === 'Active').length,
      totalRequests: requestLogs.length,
      failedRequests: requestLogs.filter((l) => l.statusCode >= 400).length,
      activeWebhooks: webhooks.filter((w) => w.enabled !== false).length,
      unresolvedErrors: errorLogs.filter((e) => !e.resolved).length,
    };
  }, [tokens, requestLogs, webhooks, errorLogs]);

  return (
    <div className="space-y-6 pb-10">
      <IntegrationPageHeader
        title="API Management"
        subtitle="Control Bearer API Tokens, Scoped API Keys, REST Endpoints, Outbound HTTPS Webhooks (HMAC-SHA256), Callbacks, Rate Limits, IP Allow/Block Rules, Request Logs & Error Handling."
        badges={
          <>
            <StatusBadge status={settings?.apiEnabled !== false ? 'Active' : 'Disabled'} size="sm" />
            <StatusBadge status={`Version ${settings?.currentVersion || 'v1'}`} size="sm" />
          </>
        }
        actions={
          <>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            {settings && (
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={busy === 'save-gw'}
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save Gateway Policy
              </button>
            )}
          </>
        }
      />

      {/* One-time reveal banner */}
      {revealSecretOnce && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {revealSecretOnce.label} — Copy Now (Shown Once Only)
            </div>
            <div className="font-mono text-xs mt-1 break-all">{revealSecretOnce.value}</div>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopy(revealSecretOnce.value, revealSecretOnce.label)}
              className="keep-white px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Copy
            </button>
            <button
              type="button"
              onClick={() => setRevealSecretOnce(null)}
              className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Header KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'API Status', value: settings?.apiEnabled !== false ? 'Operational' : 'Paused', sub: `Version ${settings?.currentVersion || 'v1'}` },
          { label: 'Active API Tokens', value: kpis.activeTokens, sub: `${apiKeys.filter((k) => k.status === 'Active').length} API keys` },
          { label: 'Total Requests Logged', value: kpis.totalRequests, sub: 'PII-redacted telemetry' },
          { label: 'Failed Requests', value: kpis.failedRequests, sub: `${kpis.unresolvedErrors} unresolved errors` },
          { label: 'Active Webhooks', value: kpis.activeWebhooks, sub: `${webhookLogs.length} delivery logs` },
        ].map((k) => (
          <div key={k.label} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-3.5">
            <div className="text-[11px] text-[var(--admin-text-muted)]">{k.label}</div>
            <div className="text-lg font-bold mt-0.5">{k.value}</div>
            <div className="text-[11px] text-[var(--admin-text-muted)]">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'tokens', label: 'API Tokens', icon: KeyRound },
          { id: 'keys', label: 'API Keys', icon: Lock },
          { id: 'endpoints', label: 'Endpoints & Tester', icon: Server },
          { id: 'webhooks', label: 'Webhooks', icon: Webhook },
          { id: 'callbacks', label: 'Callback URLs', icon: Globe },
          { id: 'permissions', label: 'Permissions', icon: ShieldCheck },
          { id: 'ratelimits', label: 'Rate Limits & IP', icon: Gauge },
          { id: 'request_logs', label: `Request Logs (${requestLogs.length})`, icon: Activity },
          { id: 'error_logs', label: `Error Logs (${errorLogs.length})`, icon: AlertTriangle },
          { id: 'webhook_logs', label: `Webhook Logs (${webhookLogs.length})`, icon: RefreshCw },
          { id: 'settings', label: 'Gateway Settings', icon: CheckCircle2 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => { setActiveTab(t.id as ApiTab); setLogPage(1); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer ${
                activeTab === t.id
                  ? 'keep-white bg-[#831843] text-white border-[#831843]'
                  : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'tokens' && (
        <div className="space-y-4">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold">Issue New Hashed Bearer Token</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input type="text" placeholder="Token Name (e.g. Storefront Web)" value={tokenName} onChange={(e) => setTokenName(e.target.value)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
              <input type="number" placeholder="Rate Limit / Min" value={tokenRpm} onChange={(e) => setTokenRpm(Number(e.target.value))} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
              <input type="text" placeholder="IP Allowlist (comma-separated)" value={tokenIps} onChange={(e) => setTokenIps(e.target.value)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
              <input type="date" value={tokenExpiry} onChange={(e) => setTokenExpiry(e.target.value)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
            </div>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_SCOPES.map((sc) => (
                <label key={sc} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] font-mono cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tokenScopes.includes(sc)}
                    onChange={(e) => setTokenScopes((prev) => (e.target.checked ? [...prev, sc] : prev.filter((s) => s !== sc)))}
                    className="accent-[#831843]"
                  />
                  {sc}
                </label>
              ))}
            </div>
            <button type="button" onClick={handleCreateToken} disabled={busy === 'create-tok'} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Create API Token
            </button>
          </div>

          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Prefix (SHA-256 Hashed)</th>
                  <th className="py-2 pr-3">Scopes</th>
                  <th className="py-2 pr-3">Rate Usage (Min)</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {tokens.length === 0 ? (
                  <tr><td colSpan={6} className="py-6 text-center text-[var(--admin-text-muted)]">No API tokens created yet.</td></tr>
                ) : (
                  tokens.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 pr-3 font-semibold">{t.name}</td>
                      <td className="py-2.5 pr-3 font-mono">{t.tokenPrefix || t.token}••••</td>
                      <td className="py-2.5 pr-3 font-mono text-[11px]">{(t.scopes || []).join(', ')}</td>
                      <td className="py-2.5 pr-3 font-mono">{t.currentUsageMin || 0} / {t.rateLimitPerMin || 120}</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={t.status} /></td>
                      <td className="py-2.5 space-x-2">
                        <button type="button" onClick={() => handleTokenAction(t.id, 'regenerate')} className="text-[#831843] font-semibold cursor-pointer">Regenerate</button>
                        {t.status === 'Active' && <button type="button" onClick={() => handleTokenAction(t.id, 'revoke')} className="text-amber-600 font-semibold cursor-pointer">Revoke</button>}
                        <button type="button" onClick={() => setDeleteTarget({ type: 'token', id: t.id, label: t.name })} className="text-rose-600 font-semibold cursor-pointer">Delete</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'keys' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            <input type="text" placeholder="Key Name" value={keyName} onChange={(e) => setKeyName(e.target.value)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
            <input type="text" placeholder="Target App / Provider" value={keyProvider} onChange={(e) => setKeyProvider(e.target.value)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
            <button type="button" onClick={handleCreateKey} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer">Generate API Key</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-3">Key Name</th>
                  <th className="py-2 pr-3">Target</th>
                  <th className="py-2 pr-3">Masked Value</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {apiKeys.map((k) => (
                  <tr key={k.id}>
                    <td className="py-2.5 pr-3 font-semibold">{k.keyName}</td>
                    <td className="py-2.5 pr-3">{k.provider}</td>
                    <td className="py-2.5 pr-3 font-mono">{k.keyMasked}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={k.status} /></td>
                    <td className="py-2.5 space-x-2">
                      <button type="button" onClick={() => integrationsApi.manageApiKey({ action: 'regenerate', keyId: k.id }).then((r) => { if (r.data?.plainKeyOnce) setRevealSecretOnce({ label: k.keyName, value: r.data.plainKeyOnce }); loadData(); })} className="text-[#831843] font-semibold cursor-pointer">Rotate</button>
                      <button type="button" onClick={() => integrationsApi.manageApiKey({ action: 'revoke', keyId: k.id }).then(() => loadData())} className="text-rose-600 font-semibold cursor-pointer">Revoke</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'endpoints' && settings && (
        <div className="space-y-4">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold">Live REST Endpoint Tester</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <select value={testEndpointUrl} onChange={(e) => setTestEndpointUrl(e.target.value)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-mono">
                <option value="/api/v1/health">/api/v1/health</option>
                <option value="/api/v1/products">/api/v1/products</option>
                <option value="/api/v1/inventory">/api/v1/inventory</option>
                <option value="/api/v1/orders">/api/v1/orders</option>
                <option value="/api/v1/customers">/api/v1/customers</option>
                <option value="/api/v1/beauty/bookings">/api/v1/beauty/bookings</option>
              </select>
              <input
                type="text"
                placeholder="Bearer token (required except /health)"
                value={testBearerToken}
                onChange={(e) => setTestBearerToken(e.target.value)}
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-mono"
              />
              <button type="button" onClick={handleLiveEndpointFetch} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <Play className="w-3.5 h-3.5" /> Execute GET
              </button>
            </div>
            {endpointTestOut && (
              <pre className="p-3 rounded-xl bg-slate-950 text-emerald-300 text-[11px] font-mono overflow-x-auto max-h-60">{endpointTestOut}</pre>
            )}
          </div>

          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-3">Module</th>
                  <th className="py-2 pr-3">Resource</th>
                  <th className="py-2 pr-3">Endpoint</th>
                  <th className="py-2 pr-3">Methods</th>
                  <th className="py-2 pr-3">Required Scope</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {settings.endpointPermissions.map((ep) => (
                  <tr key={ep.url}>
                    <td className="py-2.5 pr-3 font-semibold">{ep.module}</td>
                    <td className="py-2.5 pr-3">{ep.resource}</td>
                    <td className="py-2.5 pr-3 font-mono">{ep.url}</td>
                    <td className="py-2.5 pr-3 font-mono">{ep.methods.join(', ')}</td>
                    <td className="py-2.5 pr-3 font-mono">{ep.scope}</td>
                    <td className="py-2.5"><StatusBadge status={ep.active ? 'Active' : 'Disabled'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'webhooks' && (
        <div className="space-y-4">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold">Register Outbound HTTPS Webhook (HMAC-SHA256 Signed)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input type="text" placeholder="Webhook Name" value={whName} onChange={(e) => setWhName(e.target.value)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
              <input type="url" placeholder="https://example.com/webhooks/alvina" value={whUrl} onChange={(e) => setWhUrl(e.target.value)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
              <input type="password" placeholder="Signing Secret (optional auto-generated)" value={whSecret} onChange={(e) => setWhSecret(e.target.value)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {WEBHOOK_EVENTS.map((ev) => (
                <label key={ev} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={whEvents.includes(ev)}
                    onChange={(e) => setWhEvents((prev) => (e.target.checked ? [...prev, ev] : prev.filter((x) => x !== ev)))}
                    className="accent-[#831843]"
                  />
                  {ev}
                </label>
              ))}
            </div>
            <button type="button" onClick={handleSaveWebhook} disabled={busy === 'save-wh'} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer">Save HTTPS Webhook</button>
          </div>

          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Destination URL</th>
                  <th className="py-2 pr-3">Events</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {webhooks.length === 0 ? (
                  <tr><td colSpan={5} className="py-6 text-center text-[var(--admin-text-muted)]">No outbound webhooks registered yet.</td></tr>
                ) : (
                  webhooks.map((w) => (
                    <tr key={w.id}>
                      <td className="py-2.5 pr-3 font-semibold">{w.name}</td>
                      <td className="py-2.5 pr-3 font-mono">{w.endpointUrl}</td>
                      <td className="py-2.5 pr-3 text-[11px]">{(w.events || []).join(', ')}</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={w.status || 'Disconnected'} /></td>
                      <td className="py-2.5 space-x-2">
                        <button type="button" onClick={() => handleTestWebhook(w.id)} className="text-[#831843] font-semibold cursor-pointer">Test</button>
                        <button type="button" onClick={() => setDeleteTarget({ type: 'webhook', id: w.id, label: w.name })} className="text-rose-600 font-semibold cursor-pointer">Delete</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'callbacks' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            <input type="text" placeholder="Integration Name" value={cbName} onChange={(e) => setCbName(e.target.value)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
            <input type="url" placeholder="https://..." value={cbUrl} onChange={(e) => setCbUrl(e.target.value)} className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
            <button type="button" onClick={() => integrationsApi.manageCallback({ action: 'save', callback: { integrationName: cbName, callbackUrl: cbUrl } }).then(() => { setCbName(''); setCbUrl(''); loadData(); })} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer">Add Callback URL</button>
          </div>
          <div className="space-y-2">
            {callbacks.map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs">
                <div>
                  <div className="font-semibold">{c.integrationName}</div>
                  <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">{c.callbackUrl}</div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={c.verified ? 'Verified' : 'Pending'} />
                  {!c.verified && <button type="button" onClick={() => integrationsApi.manageCallback({ action: 'verify', callbackId: c.id }).then(() => loadData())} className="text-[#831843] font-semibold cursor-pointer">Verify</button>}
                  <button type="button" onClick={() => integrationsApi.manageCallback({ action: 'delete', callbackId: c.id }).then(() => loadData())} className="text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'permissions' && settings && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                <th className="py-2 pr-3">Module</th>
                <th className="py-2 pr-3">Read</th>
                <th className="py-2 pr-3">Create</th>
                <th className="py-2 pr-3">Update</th>
                <th className="py-2 pr-3">Delete</th>
                <th className="py-2">Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {settings.endpointPermissions.map((ep, idx) => (
                <tr key={ep.url}>
                  <td className="py-2.5 pr-3 font-semibold">{ep.module} ({ep.scope})</td>
                  {(['read', 'create', 'update', 'delete', 'active'] as const).map((field) => (
                    <td key={field} className="py-2.5 pr-3">
                      <input
                        type="checkbox"
                        checked={ep[field]}
                        onChange={(e) => {
                          const next = [...settings.endpointPermissions];
                          next[idx] = { ...ep, [field]: e.target.checked };
                          setSettings({ ...settings, endpointPermissions: next });
                        }}
                        className="accent-[#831843]"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(activeTab === 'ratelimits' || activeTab === 'settings') && settings && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold">Rate Limiting &amp; Gateway Controls</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold block mb-1">Default RPM</label>
                <input type="number" value={settings.defaultRateLimitPerMin} onChange={(e) => setSettings({ ...settings, defaultRateLimitPerMin: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">IP Rate Limit / Min</label>
                <input type="number" value={settings.ipRateLimitPerMin} onChange={(e) => setSettings({ ...settings, ipRateLimitPerMin: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
              </div>
            </div>
            <label className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] text-xs cursor-pointer">
              <span>API Gateway Enabled</span>
              <input type="checkbox" checked={settings.apiEnabled} onChange={(e) => setSettings({ ...settings, apiEnabled: e.target.checked })} className="accent-[#831843]" />
            </label>
            <label className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] text-xs cursor-pointer">
              <span>Require HTTPS for All Outbound Webhooks</span>
              <input type="checkbox" checked={settings.requireHttpsWebhooks} onChange={(e) => setSettings({ ...settings, requireHttpsWebhooks: e.target.checked })} className="accent-[#831843]" />
            </label>
          </div>

          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold">Global IP Allowlist &amp; Blocklist</h2>
            <div>
              <label className="text-[11px] font-semibold block mb-1">Allowed IPs (comma-separated, empty = all)</label>
              <input type="text" value={(settings.allowedIps || []).join(', ')} onChange={(e) => setSettings({ ...settings, allowedIps: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-mono" />
            </div>
            <div>
              <label className="text-[11px] font-semibold block mb-1">Blocked IPs (comma-separated)</label>
              <input type="text" value={(settings.blockedIps || []).join(', ')} onChange={(e) => setSettings({ ...settings, blockedIps: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-mono" />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'request_logs' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
          <input type="text" placeholder="Filter by endpoint, method, token or status code..." value={reqFilter} onChange={(e) => { setReqFilter(e.target.value); setLogPage(1); }} className="w-full max-w-md px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs" />
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-3">Method</th>
                  <th className="py-2 pr-3">Endpoint</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Client / Token</th>
                  <th className="py-2 pr-3">Latency</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredRequests.slice((logPage - 1) * 10, logPage * 10).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3 font-mono font-bold">{r.method}</td>
                    <td className="py-2 pr-3 font-mono">{r.endpoint}</td>
                    <td className="py-2 pr-3"><StatusBadge status={r.statusCode < 400 ? 'Success' : 'Failed'} /> <span className="font-mono ml-1">{r.statusCode}</span></td>
                    <td className="py-2 pr-3">{r.tokenName || 'System'}</td>
                    <td className="py-2 pr-3 font-mono">{r.responseTimeMs ? `${r.responseTimeMs}ms` : '—'}</td>
                    <td className="py-2 text-[var(--admin-text-muted)]">{new Date(r.timestamp).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar page={logPage} pageSize={10} total={filteredRequests.length} onPageChange={setLogPage} />
        </div>
      )}

      {activeTab === 'error_logs' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                <th className="py-2 pr-3">Endpoint</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Error Message</th>
                <th className="py-2 pr-3">State</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {errorLogs.length === 0 ? (
                <tr><td colSpan={5} className="py-6 text-center text-[var(--admin-text-muted)]">Zero API errors recorded.</td></tr>
              ) : (
                errorLogs.map((e) => (
                  <tr key={e.id}>
                    <td className="py-2.5 pr-3 font-mono">{e.endpoint}</td>
                    <td className="py-2.5 pr-3 font-mono">{e.statusCode}</td>
                    <td className="py-2.5 pr-3 text-rose-600">{e.error}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={e.resolved ? 'Resolved' : 'Error'} /></td>
                    <td className="py-2.5">
                      {!e.resolved && (
                        <button type="button" onClick={() => integrationsApi.resolveApiError(e.id, 'Marked resolved by admin').then(() => loadData())} className="text-[#831843] font-semibold cursor-pointer">Mark Resolved</button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'webhook_logs' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                <th className="py-2 pr-3">Webhook</th>
                <th className="py-2 pr-3">Event</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Code / Latency</th>
                <th className="py-2">Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {webhookLogs.length === 0 ? (
                <tr><td colSpan={5} className="py-6 text-center text-[var(--admin-text-muted)]">No webhook deliveries logged yet.</td></tr>
              ) : (
                webhookLogs.map((w) => (
                  <tr key={w.id}>
                    <td className="py-2.5 pr-3 font-semibold">{w.webhookName}</td>
                    <td className="py-2.5 pr-3">{w.event}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={w.status} /></td>
                    <td className="py-2.5 pr-3 font-mono">{w.responseCode || '—'} · {w.responseTimeMs ? `${w.responseTimeMs}ms` : '—'}</td>
                    <td className="py-2.5 text-rose-600">{w.error || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.label}?`}
        message="This action permanently deletes this API credential or webhook subscription."
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'token') await handleTokenAction(String(deleteTarget.id), 'delete');
          else await integrationsApi.manageWebhook({ action: 'delete', webhookId: deleteTarget.id }).then(() => loadData());
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
