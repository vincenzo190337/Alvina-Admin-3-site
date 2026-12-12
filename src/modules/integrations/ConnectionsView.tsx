import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Coins,
  Link2,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TestTube2,
  Unplug,
  X,
} from 'lucide-react';
import { integrationsApi } from '../../services/api/integrationsService';
import {
  fetchAiTryOnIntegrationStatus,
  updateAiTryOnQuota,
} from '../../services/api/backendSyncService';
import type {
  AiTryOnLogEntry,
  AiTryOnMetrics,
  ConnectionRoutingSettings,
  FraudCheckRecord,
  IntegrationCategory,
  IntegrationConnectionLog,
  IntegrationProviderConnection,
  SmsBalanceRecord,
  SmsDeliveryLog,
  SmsTypeOption,
} from '../../types';
import {
  ConfirmModal,
  IntegrationPageHeader,
  PaginationBar,
  StatusBadge,
} from './IntegrationUiShared';

interface ConnectionsViewProps {
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  initialCategory?: IntegrationCategory | 'All';
}

const CATEGORIES: (IntegrationCategory | 'All')[] = [
  'All',
  'Telegram',
  'Fraud Checker',
  'SMS',
  'Courier',
  'Payment',
  'Meta',
  'Google',
  'TikTok',
  'WhatsApp',
  'Email',
  'Custom',
];

const SMS_TYPES: SmsTypeOption[] = [
  'Customer OTP',
  'Account Registration OTP',
  'Mobile Verification',
  'Password Reset OTP',
  'Account Recovery OTP',
  'Order Confirmation',
  'Order Status Updates',
  'Shipment Notification',
  'Delivery Notification',
  'Payment Notification',
  'Refund Notification',
  'Beauty Parlour Booking Confirmation',
  'Appointment Reminder',
  'Admin Notifications',
  'Test SMS',
];

export const ConnectionsView: React.FC<ConnectionsViewProps> = ({
  onNotify,
  initialCategory = 'All',
}) => {
  const [providers, setProviders] = useState<IntegrationProviderConnection[]>([]);
  const [routing, setRouting] = useState<ConnectionRoutingSettings | null>(null);
  const [connectionLogs, setConnectionLogs] = useState<IntegrationConnectionLog[]>([]);
  const [smsLogs, setSmsLogs] = useState<SmsDeliveryLog[]>([]);
  const [fraudLogs, setFraudLogs] = useState<FraudCheckRecord[]>([]);
  const [balances, setBalances] = useState<Record<string, SmsBalanceRecord>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Filters & search
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Connected' | 'Disconnected' | 'Failed' | 'Disabled' | 'Pending Setup'>('All');
  const [categoryFilter, setCategoryFilter] = useState<IntegrationCategory | 'All'>(initialCategory);

  // Drawer / Config state
  const [editing, setEditing] = useState<IntegrationProviderConnection | null>(null);
  const [credInputs, setCredInputs] = useState<Record<string, string>>({});
  const [headersText, setHeadersText] = useState('');
  const [paramsText, setParamsText] = useState('');
  const [mappingText, setMappingText] = useState('');
  const [testMobile, setTestMobile] = useState('');
  const [smsTestText, setSmsTestText] = useState('ALVINA test message: SMS gateway connectivity verification.');
  const [smsTestType, setSmsTestType] = useState<SmsTypeOption>('Test SMS');
  const [providerTestResult, setProviderTestResult] = useState<any>(null);

  // Disconnect confirm modal
  const [disconnectTarget, setDisconnectTarget] = useState<IntegrationProviderConnection | null>(null);

  // Logs filter & pagination
  const [activeBottomTab, setActiveBottomTab] = useState<'connection_logs' | 'sms_logs' | 'fraud_logs' | 'routing'>('connection_logs');
  const [logStatusFilter, setLogStatusFilter] = useState('All');
  const [logTypeFilter, setLogTypeFilter] = useState('All');
  const [logPage, setLogPage] = useState(1);

  // AI Virtual Try-On telemetry (read-only status + daily quota)
  const [tryOnConfigured, setTryOnConfigured] = useState(false);
  const [tryOnModel, setTryOnModel] = useState('gemini-3.1-flash-lite-image');
  const [tryOnMetrics, setTryOnMetrics] = useState<AiTryOnMetrics | null>(null);
  const [tryOnLogs, setTryOnLogs] = useState<AiTryOnLogEntry[]>([]);
  const [tryOnSavedCount, setTryOnSavedCount] = useState(0);
  const [tryOnQuotaInput, setTryOnQuotaInput] = useState('100');

  const loadData = useCallback(async () => {
    setLoading(true);
    const [res, tryOnRes] = await Promise.all([
      integrationsApi.getProviders(),
      fetchAiTryOnIntegrationStatus(),
    ]);
    if (res.ok && res.data) {
      setProviders(res.data.providers || []);
      setRouting(res.data.routingSettings || null);
      setConnectionLogs(res.data.connectionLogs || []);
      setSmsLogs(res.data.smsDeliveryLogs || []);
      setFraudLogs(res.data.fraudCheckLogs || []);
    } else if (res.error) {
      onNotify?.('error', res.error);
    }
    if (tryOnRes.ok) {
      setTryOnConfigured(Boolean(tryOnRes.configured));
      if (tryOnRes.model) setTryOnModel(tryOnRes.model);
      if (tryOnRes.metrics) {
        setTryOnMetrics(tryOnRes.metrics);
        setTryOnQuotaInput(String(tryOnRes.metrics.dailyQuotaLimit || 100));
      }
      setTryOnLogs(tryOnRes.recentLogs || []);
      setTryOnSavedCount(tryOnRes.savedPhotoCount || 0);
    }
    setLoading(false);
  }, [onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveTryOnQuota = async () => {
    const parsed = Math.max(1, Math.min(10000, Number(tryOnQuotaInput) || 100));
    setBusyId('tryon-quota');
    const res = await updateAiTryOnQuota(parsed);
    setBusyId(null);
    if (res.ok && res.metrics) {
      setTryOnMetrics(res.metrics);
      setTryOnQuotaInput(String(res.metrics.dailyQuotaLimit));
      onNotify?.('success', `Dress Virtual Try-On daily limit set to ${res.metrics.dailyQuotaLimit}.`);
    } else {
      onNotify?.('error', res.error || 'Could not update daily try-on quota.');
    }
  };

  const kpis = useMemo(() => {
    const total = providers.length;
    const connected = providers.filter((p) => p.connectionStatus === 'Connected').length;
    const disconnected = providers.filter((p) => ['Disconnected', 'Not Configured', 'Pending Setup', 'Disabled'].includes(p.connectionStatus)).length;
    const failed = providers.filter((p) => p.connectionStatus === 'Failed' || p.healthStatus === 'Error').length;
    return { total, connected, disconnected, failed };
  }, [providers]);

  const filteredProviders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return providers.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && p.connectionStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        p.providerName.toLowerCase().includes(q) ||
        p.connectionName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.connectionStatus.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [providers, categoryFilter, statusFilter, search]);

  const groupedCategories = useMemo(() => {
    const order: IntegrationCategory[] = ['Telegram', 'Fraud Checker', 'SMS', 'Courier', 'Payment', 'Meta', 'Google', 'TikTok', 'WhatsApp', 'Email', 'Custom'];
    return order
      .filter((cat) => categoryFilter === 'All' || categoryFilter === cat)
      .map((cat) => ({
        category: cat,
        items: filteredProviders.filter((p) => p.category === cat),
      }))
      .filter((g) => g.items.length > 0 || categoryFilter === g.category);
  }, [filteredProviders, categoryFilter]);

  const openEditor = (p: IntegrationProviderConnection) => {
    setEditing({ ...p });
    setCredInputs({});
    setHeadersText(JSON.stringify(p.requestHeaders || {}, null, 2));
    setParamsText(JSON.stringify(p.requestParams || {}, null, 2));
    setMappingText(JSON.stringify(p.responseMapping || {}, null, 2));
    setProviderTestResult(null);
  };

  const openNewCustomModal = () => {
    const blank: IntegrationProviderConnection = {
      id: '',
      providerSlug: '',
      providerName: '',
      connectionName: '',
      category: categoryFilter !== 'All' ? categoryFilter : 'Custom',
      description: 'Custom API / webhook provider connection',
      logoText: 'API',
      logoColor: 'bg-slate-700 text-white',
      isCustom: true,
      isBuiltIn: false,
      enabled: true,
      connectionStatus: 'Not Configured',
      healthStatus: 'Unknown',
      priority: 10,
      priorityRole: 'Standard',
      apiBaseUrl: '',
      apiEndpoint: '',
      httpMethod: 'POST',
      authMethod: 'API Key',
      phoneField: 'phone',
      phoneFormat: 'local_01',
      countryCode: '+880',
      messageField: 'message',
      timeoutMs: 5000,
      retryAttempts: 1,
      retryDelayMs: 400,
      rateLimitPerMin: 60,
      capabilities: ['Custom REST API'],
      requiredCredentialFields: ['apiKey', 'apiSecret', 'accessToken'],
      maskedCredentials: {},
      hasCredentials: false,
      usageCount: 0,
      createdBy: 'Admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    openEditor(blank);
  };

  const handleSaveProvider = async () => {
    if (!editing) return;
    if (!editing.providerName.trim()) {
      onNotify?.('error', 'Provider Name is required.');
      return;
    }
    let parsedHeaders = editing.requestHeaders || {};
    let parsedParams = editing.requestParams || {};
    let parsedMapping = editing.responseMapping || {};
    try {
      if (headersText.trim()) parsedHeaders = JSON.parse(headersText);
      if (paramsText.trim()) parsedParams = JSON.parse(paramsText);
      if (mappingText.trim()) parsedMapping = JSON.parse(mappingText);
    } catch {
      onNotify?.('error', 'Request Headers, Params, and Response Mapping must be valid JSON.');
      return;
    }

    setBusyId(editing.id || 'saving');
    const res = await integrationsApi.saveProvider(
      {
        ...editing,
        requestHeaders: parsedHeaders,
        requestParams: parsedParams,
        responseMapping: parsedMapping,
      },
      credInputs
    );
    setBusyId(null);
    if (res.ok && res.data?.provider) {
      onNotify?.('success', `${res.data.provider.providerName} saved with AES-256-GCM encrypted credentials.`);
      setEditing(res.data.provider);
      setCredInputs({});
      await loadData();
    } else {
      onNotify?.('error', res.error || 'Failed to save provider configuration.');
    }
  };

  const handleToggle = async (p: IntegrationProviderConnection) => {
    setBusyId(p.id);
    const res = await integrationsApi.toggleProvider(p.id, !p.enabled);
    setBusyId(null);
    if (res.ok) {
      onNotify?.('info', `${p.providerName} ${!p.enabled ? 'enabled' : 'disabled'}.`);
      await loadData();
    } else {
      onNotify?.('error', res.error || 'Toggle failed.');
    }
  };

  const handleTestProvider = async (p: IntegrationProviderConnection, customMobile?: string) => {
    setBusyId(`test-${p.id}`);
    const res = await integrationsApi.testProvider(p.id, customMobile || testMobile || undefined);
    setBusyId(null);
    if (res.data?.testResult) {
      setProviderTestResult(res.data.testResult);
    }
    if (res.ok) {
      onNotify?.('success', `${p.providerName} test passed (${res.data?.testResult?.responseCode || 200}).`);
    } else {
      onNotify?.('error', res.data?.testResult?.error || res.error || `${p.providerName} test failed.`);
    }
    await loadData();
  };

  const handleTestAll = async () => {
    setBusyId('test-all');
    const res = await integrationsApi.testAllProviders();
    setBusyId(null);
    if (res.ok && res.data) {
      onNotify?.('info', `Tested ${res.data.testedCount} configured integration(s).`);
      await loadData();
    } else {
      onNotify?.('error', res.error || 'Test all failed.');
    }
  };

  const handleDisconnectConfirm = async () => {
    if (!disconnectTarget) return;
    setBusyId(disconnectTarget.id);
    const res = await integrationsApi.disconnectProvider(disconnectTarget.id);
    setBusyId(null);
    setDisconnectTarget(null);
    if (res.ok) {
      onNotify?.('warning', `${disconnectTarget.providerName} disconnected and encrypted credentials cleared.`);
      await loadData();
    } else {
      onNotify?.('error', res.error || 'Failed to disconnect.');
    }
  };

  const handleRefreshSmsBalance = async (p: IntegrationProviderConnection) => {
    setBusyId(`bal-${p.id}`);
    const res = await integrationsApi.refreshSmsBalance(p.id);
    setBusyId(null);
    if (res.data?.balance) {
      setBalances((prev) => ({ ...prev, [p.id]: res.data!.balance }));
    }
    if (res.ok) {
      onNotify?.('success', `${p.providerName} balance updated.`);
    } else {
      onNotify?.('warning', res.data?.balance?.error || res.error || 'Balance API not supported or unconfigured.');
    }
  };

  const handleSendTestSms = async () => {
    if (!editing) return;
    if (!testMobile.trim()) {
      onNotify?.('error', 'Enter Test Mobile Number first.');
      return;
    }
    setBusyId('test-sms');
    const res = await integrationsApi.sendTestSms({
      mobile: testMobile.trim(),
      message: smsTestText,
      smsType: smsTestType,
      providerId: editing.id,
    });
    setBusyId(null);
    if (res.ok) {
      onNotify?.('success', res.data?.note || 'SMS submitted to gateway API (awaiting carrier delivery report).');
    } else {
      onNotify?.('error', res.error || res.data?.error || 'Test SMS failed.');
    }
    await loadData();
  };

  const handleSaveRouting = async () => {
    if (!routing) return;
    setBusyId('routing');
    const res = await integrationsApi.saveRoutingSettings(routing);
    setBusyId(null);
    if (res.ok) {
      onNotify?.('success', 'Routing, primary/backup failover & common connection settings saved.');
      await loadData();
    } else {
      onNotify?.('error', res.error || 'Failed to save routing settings.');
    }
  };

  const filteredLogs = useMemo(() => {
    return connectionLogs.filter((l) => {
      if (logStatusFilter !== 'All' && l.status !== logStatusFilter) return false;
      if (logTypeFilter !== 'All' && l.integrationType !== logTypeFilter) return false;
      return true;
    });
  }, [connectionLogs, logStatusFilter, logTypeFilter]);

  const pagedLogs = useMemo(() => {
    const start = (logPage - 1) * 10;
    return filteredLogs.slice(start, start + 10);
  }, [filteredLogs, logPage]);

  const fraudProviders = providers.filter((p) => p.category === 'Fraud Checker');
  const smsProviders = providers.filter((p) => p.category === 'SMS');

  return (
    <div className="space-y-6 pb-10">
      <IntegrationPageHeader
        title="Connections"
        subtitle="Manage Fraud Checker APIs, SMS Gateways, Couriers, Payment Gateways, Meta, Google Analytics/GTM, TikTok, WhatsApp, SMTP Email & Custom REST Integrations."
        badges={
          <>
            <StatusBadge status={`${kpis.connected} Connected`} size="sm" />
            {kpis.failed > 0 && <StatusBadge status={`${kpis.failed} Failed`} size="sm" />}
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
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Status
            </button>
            <button
              type="button"
              onClick={handleTestAll}
              disabled={busyId === 'test-all'}
              className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <TestTube2 className="w-3.5 h-3.5" /> {busyId === 'test-all' ? 'Testing...' : 'Test All Connections'}
            </button>
            <button
              type="button"
              onClick={openNewCustomModal}
              className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Custom Connection
            </button>
          </>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Connections', val: kpis.total, sub: '10 integration categories', tone: 'text-[var(--admin-text)]' },
          { label: 'Connected', val: kpis.connected, sub: 'Verified live connectivity', tone: 'text-emerald-600' },
          { label: 'Disconnected / Unconfigured', val: kpis.disconnected, sub: 'Never simulated connected', tone: 'text-slate-500' },
          { label: 'Failed / Error', val: kpis.failed, sub: 'Requires credential or endpoint fix', tone: 'text-rose-600' },
        ].map((k) => (
          <div key={k.label} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4">
            <div className="text-[11px] font-medium text-[var(--admin-text-muted)]">{k.label}</div>
            <div className={`text-2xl font-bold tabular-nums mt-1 ${k.tone}`}>{k.val}</div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Dress AI Virtual Try-On Server Telemetry (Read-Only Credentials) */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#C86D7E]/15 text-[#C86D7E] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <span>AI Virtual Try-On (Dress Storefront)</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    tryOnConfigured
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {tryOnConfigured ? 'Server Configured' : 'Needs Server Secret'}
                </span>
              </div>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                Model: <span className="font-mono font-semibold">{tryOnModel}</span> · Server-managed environment credentials (Dress only)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-[11px] text-[var(--admin-text-muted)] font-semibold">Daily Quota:</label>
            <input
              type="number"
              min={1}
              max={10000}
              value={tryOnQuotaInput}
              onChange={(e) => setTryOnQuotaInput(e.target.value)}
              className="w-20 px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-mono font-semibold text-xs"
            />
            <button
              type="button"
              disabled={busyId === 'tryon-quota'}
              onClick={handleSaveTryOnQuota}
              className="keep-white px-3 py-1.5 rounded-lg bg-[#831843] text-white font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3 h-3" /> Update Limit
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[10px] text-[var(--admin-text-muted)]">Calls Today</div>
            <div className="text-base font-bold tabular-nums mt-0.5">
              {tryOnMetrics?.callsToday ?? 0} / {tryOnMetrics?.dailyQuotaLimit ?? 100}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[10px] text-[var(--admin-text-muted)]">Success / Total</div>
            <div className="text-base font-bold tabular-nums text-emerald-600 mt-0.5">
              {tryOnMetrics?.successCount ?? 0} / {tryOnMetrics?.totalCalls ?? 0}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[10px] text-[var(--admin-text-muted)]">Failed Attempts</div>
            <div className="text-base font-bold tabular-nums text-rose-600 mt-0.5">
              {tryOnMetrics?.errorCount ?? 0}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[10px] text-[var(--admin-text-muted)]">Est. Spend (USD)</div>
            <div className="text-base font-bold tabular-nums mt-0.5">
              ${Number(tryOnMetrics?.estimatedCostUsd || 0).toFixed(2)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[10px] text-[var(--admin-text-muted)]">Saved Customer Looks</div>
            <div className="text-base font-bold tabular-nums mt-0.5">{tryOnSavedCount}</div>
          </div>
        </div>

        {tryOnLogs.length > 0 && (
          <div className="pt-2 border-t border-[var(--admin-border)]">
            <p className="text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1.5">Recent Virtual Try-On Runs</p>
            <div className="max-h-28 overflow-y-auto space-y-1 text-[11px]">
              {tryOnLogs.slice(0, 6).map((lg) => (
                <div key={lg.id} className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)]">
                  <span className="truncate font-medium">{lg.productName}</span>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className={lg.status === 'Success' ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold'}>
                      {lg.status}
                    </span>
                    <span className="opacity-65">{lg.latencyMs}ms</span>
                    <span className="opacity-65">{new Date(lg.createdAt).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search provider name, connection name, type or status..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Connected', 'Disconnected', 'Failed', 'Disabled', 'Pending Setup'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  statusFilter === st
                    ? 'keep-white bg-[#831843] text-white border-[#831843]'
                    : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--admin-border)]">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                categoryFilter === cat
                  ? 'keep-white bg-[#831843] text-white border-[#831843]'
                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Category Sections A-J */}
      {groupedCategories.map((group) => (
        <div key={group.category} className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#831843]" />
              {group.category} Integrations
              <span className="text-xs font-normal text-[var(--admin-text-muted)]">({group.items.length})</span>
            </h2>
            {group.category === 'Custom' && (
              <button
                type="button"
                onClick={openNewCustomModal}
                className="text-xs font-semibold text-[#831843] hover:underline cursor-pointer"
              >
                + New Custom Provider
              </button>
            )}
          </div>

          {group.items.length === 0 ? (
            <div className="bg-[var(--admin-surface)] border border-dashed border-[var(--admin-border)] rounded-2xl p-6 text-center text-xs text-[var(--admin-text-muted)]">
              No {group.category} connections match the active filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {group.items.map((p) => {
                const bal = balances[p.id];
                return (
                  <div
                    key={p.id}
                    className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${p.logoColor || 'bg-slate-700 text-white'}`}>
                            {p.logoText}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[var(--admin-text)] truncate">{p.providerName}</div>
                            <div className="text-[11px] text-[var(--admin-text-muted)] truncate">
                              {p.category} · {p.authMethod}
                            </div>
                          </div>
                        </div>
                        <StatusBadge status={p.connectionStatus} />
                      </div>

                      <p className="text-xs text-[var(--admin-text-muted)] line-clamp-2">{p.description}</p>

                      {p.category === 'Payment' && (
                        <div className="text-[11px] px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300">
                          Mode: <strong>{p.sandboxMode ? 'Sandbox / Test' : 'Live Production'}</strong>
                        </div>
                      )}

                      {p.category === 'SMS' && (
                        <div className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                          <span className="text-[var(--admin-text-muted)]">
                            SMS Balance:{' '}
                            <strong className="text-[var(--admin-text)]">
                              {bal
                                ? bal.supported
                                  ? bal.currentBalance !== undefined
                                    ? `৳${bal.currentBalance}`
                                    : bal.error || 'Unavailable'
                                  : 'Not Supported'
                                : p.supportsBalanceApi
                                ? 'Click Refresh'
                                : 'Not Supported'}
                            </strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRefreshSmsBalance(p)}
                            disabled={busyId === `bal-${p.id}`}
                            className="text-[#831843] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Coins className="w-3 h-3" /> Check
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[var(--admin-text-muted)] pt-1">
                        <div>Priority: <strong className="text-[var(--admin-text)]">#{p.priority} ({p.priorityRole || 'Standard'})</strong></div>
                        <div>Latency: <strong className="text-[var(--admin-text)]">{p.lastResponseTimeMs ? `${p.lastResponseTimeMs} ms` : '—'}</strong></div>
                        <div className="col-span-2 truncate">
                          Last Test: {p.lastTestedAt ? new Date(p.lastTestedAt).toLocaleString() : 'Not tested yet'}
                        </div>
                        {p.lastError && (
                          <div className="col-span-2 text-rose-600 truncate" title={p.lastError}>
                            Error: {p.lastError}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={p.enabled}
                          disabled={busyId === p.id}
                          onChange={() => handleToggle(p)}
                          className="accent-[#831843] w-3.5 h-3.5"
                        />
                        {p.enabled ? 'Enabled' : 'Disabled'}
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleTestProvider(p)}
                          disabled={busyId === `test-${p.id}`}
                          className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[11px] font-semibold cursor-pointer"
                        >
                          {busyId === `test-${p.id}` ? 'Testing...' : 'Test'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditor(p)}
                          className="keep-white px-2.5 py-1.5 rounded-lg bg-[#831843] text-white text-[11px] font-bold cursor-pointer"
                        >
                          Configure
                        </button>
                        {p.hasCredentials && (
                          <button
                            type="button"
                            onClick={() => setDisconnectTarget(p)}
                            className="px-2 py-1.5 rounded-lg border border-rose-500/30 text-rose-600 text-[11px] font-semibold cursor-pointer"
                            title="Disconnect & clear credentials"
                          >
                            <Unplug className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}

      {/* Bottom Tabs: Connection Logs, SMS Delivery Logs, Fraud Checker Logs, Routing Settings */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'connection_logs', label: `Connection Activity (${connectionLogs.length})`, icon: Activity },
              { id: 'sms_logs', label: `SMS Delivery Logs (${smsLogs.length})`, icon: MessageSquare },
              { id: 'fraud_logs', label: `Fraud Checker Logs (${fraudLogs.length})`, icon: ShieldCheck },
              { id: 'routing', label: 'Routing, Failover & Common Settings', icon: SlidersHorizontal },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveBottomTab(t.id as any);
                    setLogPage(1);
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer border ${
                    activeBottomTab === t.id
                      ? 'keep-white bg-[#831843] text-white border-[#831843]'
                      : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {activeBottomTab === 'connection_logs' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <select
                value={logTypeFilter}
                onChange={(e) => setLogTypeFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              >
                <option value="All">All Types</option>
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={logStatusFilter}
                onChange={(e) => setLogStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              >
                <option value="All">All Statuses</option>
                <option value="Success">Success</option>
                <option value="Failed">Failed</option>
                <option value="Warning">Warning</option>
                <option value="Info">Info</option>
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-2 pr-3">Provider</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Activity</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Latency</th>
                    <th className="py-2 pr-3">Actor</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {pagedLogs.length === 0 ? (
                    <tr><td colSpan={7} className="py-8 text-center text-[var(--admin-text-muted)]">No connection logs yet.</td></tr>
                  ) : (
                    pagedLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="py-2.5 pr-3 font-semibold">{l.providerName}</td>
                        <td className="py-2.5 pr-3">{l.integrationType}</td>
                        <td className="py-2.5 pr-3">
                          <div>{l.activity}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">{l.details}</div>
                        </td>
                        <td className="py-2.5 pr-3"><StatusBadge status={l.status} /></td>
                        <td className="py-2.5 pr-3 font-mono">{l.responseTimeMs ? `${l.responseTimeMs}ms` : '—'}</td>
                        <td className="py-2.5 pr-3">{l.actor}</td>
                        <td className="py-2.5 text-[var(--admin-text-muted)]">{new Date(l.timestamp).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <PaginationBar page={logPage} pageSize={10} total={filteredLogs.length} onPageChange={setLogPage} />
          </div>
        )}

        {activeBottomTab === 'sms_logs' && (
          <div className="space-y-3">
            <div className="text-xs px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                Note: Gateway API HTTP acceptance is logged as <strong>Submitted</strong> — it is never marked <strong>Delivered</strong> without a verified carrier delivery callback.
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-2 pr-3">Request ID</th>
                    <th className="py-2 pr-3">Mobile</th>
                    <th className="py-2 pr-3">SMS Type</th>
                    <th className="py-2 pr-3">Provider</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Response</th>
                    <th className="py-2">Sent Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {smsLogs.length === 0 ? (
                    <tr><td colSpan={7} className="py-8 text-center text-[var(--admin-text-muted)]">No SMS logs recorded yet.</td></tr>
                  ) : (
                    smsLogs.slice(0, 30).map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-3 font-mono">{s.requestId}</td>
                        <td className="py-2.5 pr-3 font-mono">{s.mobileMasked}</td>
                        <td className="py-2.5 pr-3">{s.smsType}</td>
                        <td className="py-2.5 pr-3">{s.providerName}</td>
                        <td className="py-2.5 pr-3"><StatusBadge status={s.status} /></td>
                        <td className="py-2.5 pr-3 text-[11px] text-[var(--admin-text-muted)]">{s.error || s.apiResponseSummary || '—'}</td>
                        <td className="py-2.5 text-[var(--admin-text-muted)]">{new Date(s.sentAt).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeBottomTab === 'fraud_logs' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-3">Request ID</th>
                  <th className="py-2 pr-3">Customer Mobile</th>
                  <th className="py-2 pr-3">Provider</th>
                  <th className="py-2 pr-3">Total / Delivered</th>
                  <th className="py-2 pr-3">Success Rate</th>
                  <th className="py-2 pr-3">Risk Level</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Checked At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {fraudLogs.length === 0 ? (
                  <tr><td colSpan={8} className="py-8 text-center text-[var(--admin-text-muted)]">No fraud checks executed yet.</td></tr>
                ) : (
                  fraudLogs.slice(0, 30).map((f) => (
                    <tr key={f.id}>
                      <td className="py-2.5 pr-3 font-mono">{f.requestId}</td>
                      <td className="py-2.5 pr-3 font-mono">{f.mobileMasked}</td>
                      <td className="py-2.5 pr-3">{f.providerName}</td>
                      <td className="py-2.5 pr-3 tabular-nums">{f.totalParcels} / {f.delivered}</td>
                      <td className="py-2.5 pr-3 tabular-nums">{f.dataAvailable ? `${f.successRate}%` : 'N/A'}</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={f.riskLevel} /></td>
                      <td className="py-2.5 pr-3"><StatusBadge status={f.status} /></td>
                      <td className="py-2.5 text-[var(--admin-text-muted)]">{new Date(f.checkedAt).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeBottomTab === 'routing' && routing && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
              <div className="text-xs font-bold">Fraud Checker Failover Priority</div>
              <div>
                <label className="text-[11px] font-medium block mb-1">Primary Fraud Provider</label>
                <select
                  value={routing.primaryFraudProviderId || ''}
                  onChange={(e) => setRouting({ ...routing, primaryFraudProviderId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                >
                  <option value="">Auto (by Priority)</option>
                  {fraudProviders.map((p) => (
                    <option key={p.id} value={p.id}>{p.providerName} ({p.connectionStatus})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium block mb-1">Secondary Fraud Provider</label>
                <select
                  value={routing.secondaryFraudProviderId || ''}
                  onChange={(e) => setRouting({ ...routing, secondaryFraudProviderId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                >
                  <option value="">None</option>
                  {fraudProviders.map((p) => (
                    <option key={p.id} value={p.id}>{p.providerName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium block mb-1">Backup Fraud Provider</label>
                <select
                  value={routing.backupFraudProviderId || ''}
                  onChange={(e) => setRouting({ ...routing, backupFraudProviderId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                >
                  <option value="">None</option>
                  {fraudProviders.map((p) => (
                    <option key={p.id} value={p.id}>{p.providerName}</option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={routing.fraudAutoFallback}
                  onChange={(e) => setRouting({ ...routing, fraudAutoFallback: e.target.checked })}
                  className="accent-[#831843]"
                />
                Enable automatic Fraud API failover
              </label>
            </div>

            <div className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
              <div className="text-xs font-bold">SMS Routing &amp; Failover</div>
              <div>
                <label className="text-[11px] font-medium block mb-1">OTP SMS Provider</label>
                <select
                  value={routing.smsRouting.otpPrimaryId || ''}
                  onChange={(e) => setRouting({ ...routing, smsRouting: { ...routing.smsRouting, otpPrimaryId: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                >
                  <option value="">Auto (Priority)</option>
                  {smsProviders.map((p) => <option key={p.id} value={p.id}>{p.providerName}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium block mb-1">Backup OTP SMS Provider</label>
                <select
                  value={routing.smsRouting.otpBackupId || ''}
                  onChange={(e) => setRouting({ ...routing, smsRouting: { ...routing.smsRouting, otpBackupId: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                >
                  <option value="">None</option>
                  {smsProviders.map((p) => <option key={p.id} value={p.id}>{p.providerName}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium block mb-1">Transactional / Order SMS Provider</label>
                <select
                  value={routing.smsRouting.transactionalPrimaryId || ''}
                  onChange={(e) => setRouting({ ...routing, smsRouting: { ...routing.smsRouting, transactionalPrimaryId: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                >
                  <option value="">Auto (Priority)</option>
                  {smsProviders.map((p) => <option key={p.id} value={p.id}>{p.providerName}</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={routing.smsRouting.autoFailover}
                  onChange={(e) => setRouting({ ...routing, smsRouting: { ...routing.smsRouting, autoFailover: e.target.checked } })}
                  className="accent-[#831843]"
                />
                Auto-failover to Backup SMS Gateway
              </label>
            </div>

            <div className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
              <div className="text-xs font-bold">Common Connection Defaults</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-medium block mb-1">Default Timeout (ms)</label>
                  <input
                    type="number"
                    value={routing.commonSettings.defaultTimeoutMs}
                    onChange={(e) => setRouting({ ...routing, commonSettings: { ...routing.commonSettings, defaultTimeoutMs: Number(e.target.value) } })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium block mb-1">Default Retries</label>
                  <input
                    type="number"
                    min={0}
                    max={3}
                    value={routing.commonSettings.defaultRetryAttempts}
                    onChange={(e) => setRouting({ ...routing, commonSettings: { ...routing.commonSettings, defaultRetryAttempts: Number(e.target.value) } })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium block mb-1">Retry Delay (ms)</label>
                  <input
                    type="number"
                    value={routing.commonSettings.defaultRetryDelayMs}
                    onChange={(e) => setRouting({ ...routing, commonSettings: { ...routing.commonSettings, defaultRetryDelayMs: Number(e.target.value) } })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium block mb-1">Health Check (min)</label>
                  <input
                    type="number"
                    value={routing.commonSettings.healthCheckFrequencyMin}
                    onChange={(e) => setRouting({ ...routing, commonSettings: { ...routing.commonSettings, healthCheckFrequencyMin: Number(e.target.value) } })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleSaveRouting}
                disabled={busyId === 'routing'}
                className="keep-white w-full py-2.5 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save Routing &amp; Defaults
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Configuration Drawer */}
      {editing && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
          <div className="w-full max-w-2xl bg-[var(--admin-surface)] border-l border-[var(--admin-border)] h-full overflow-y-auto p-5 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
              <div>
                <div className="text-[11px] font-semibold uppercase text-[#831843]">{editing.category} Configuration</div>
                <h2 className="text-lg font-bold text-[var(--admin-text)]">
                  {editing.providerName || 'New Custom Integration'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-2 rounded-xl hover:bg-[var(--admin-surface-alt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Identity & Auth */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold block mb-1">Provider Name</label>
                <input
                  type="text"
                  value={editing.providerName}
                  onChange={(e) => setEditing({ ...editing, providerName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">Connection Display Name</label>
                <input
                  type="text"
                  value={editing.connectionName}
                  onChange={(e) => setEditing({ ...editing, connectionName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">Category</label>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as IntegrationCategory })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">Authentication Method</label>
                <select
                  value={editing.authMethod}
                  onChange={(e) => setEditing({ ...editing, authMethod: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                >
                  {['API Key', 'Bearer Token', 'Basic Auth', 'Custom Header', 'OAuth2', 'Custom Auth', 'SMTP Auth'].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              {editing.category !== 'Email' ? (
                <>
                  <div>
                    <label className="text-[11px] font-semibold block mb-1">API Base URL</label>
                    <input
                      type="url"
                      placeholder="https://api.provider.com"
                      value={editing.apiBaseUrl}
                      onChange={(e) => setEditing({ ...editing, apiBaseUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold block mb-1">Endpoint Path</label>
                    <input
                      type="text"
                      placeholder="/v1/check or /api/sms"
                      value={editing.apiEndpoint}
                      onChange={(e) => setEditing({ ...editing, apiEndpoint: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-[11px] font-semibold block mb-1">SMTP Host</label>
                    <input
                      type="text"
                      placeholder="smtp.example.com"
                      value={editing.smtpHost || ''}
                      onChange={(e) => setEditing({ ...editing, smtpHost: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-semibold block mb-1">SMTP Port</label>
                      <input
                        type="number"
                        value={editing.smtpPort || 587}
                        onChange={(e) => setEditing({ ...editing, smtpPort: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold block mb-1">Encryption</label>
                      <select
                        value={editing.smtpEncryption || 'STARTTLS'}
                        onChange={(e) => setEditing({ ...editing, smtpEncryption: e.target.value as any })}
                        className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                      >
                        <option value="STARTTLS">STARTTLS</option>
                        <option value="SSL">SSL</option>
                        <option value="TLS">TLS</option>
                        <option value="None">None</option>
                      </select>
                    </div>
                  </div>
                </>
              )}
              <div>
                <label className="text-[11px] font-semibold block mb-1">HTTP Method</label>
                <select
                  value={editing.httpMethod}
                  onChange={(e) => setEditing({ ...editing, httpMethod: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="PATCH">PATCH</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">Priority (#1 = Highest)</label>
                <input
                  type="number"
                  min={1}
                  value={editing.priority}
                  onChange={(e) => setEditing({ ...editing, priority: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
            </div>

            {/* Category-Specific Metadata */}
            {(editing.category === 'SMS' || editing.category === 'Fraud Checker') && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[var(--admin-surface-alt)] p-3 rounded-xl border border-[var(--admin-border)]">
                <div>
                  <label className="text-[11px] font-semibold block mb-1">Mobile Param Field</label>
                  <input
                    type="text"
                    value={editing.phoneField || 'phone'}
                    onChange={(e) => setEditing({ ...editing, phoneField: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold block mb-1">Phone Format</label>
                  <select
                    value={editing.phoneFormat || 'local_01'}
                    onChange={(e) => setEditing({ ...editing, phoneFormat: e.target.value as any })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                  >
                    <option value="local_01">Local (01XXXXXXXXX)</option>
                    <option value="intl_880">8801XXXXXXXXX</option>
                    <option value="e164">E.164 (+880...)</option>
                    <option value="raw">Raw</option>
                  </select>
                </div>
                {editing.category === 'SMS' && (
                  <div>
                    <label className="text-[11px] font-semibold block mb-1">Sender ID / Mask</label>
                    <input
                      type="text"
                      value={editing.senderId || ''}
                      onChange={(e) => setEditing({ ...editing, senderId: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                    />
                  </div>
                )}
              </div>
            )}

            {(editing.category === 'Payment' || editing.category === 'Courier' || editing.category === 'Meta' || editing.category === 'Google' || editing.category === 'TikTok' || editing.category === 'WhatsApp' || editing.category === 'Telegram') && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[var(--admin-surface-alt)] p-3 rounded-xl border border-[var(--admin-border)]">
                {editing.category === 'Telegram' && (
                  <>
                    <div>
                      <label className="text-[11px] font-semibold block mb-1">Telegram Chat ID / Channel ID *</label>
                      <input
                        type="text"
                        placeholder="-1001234567890 or 123456789"
                        value={editing.telegramChatId || ''}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            telegramChatId: e.target.value,
                            apiBaseUrl: editing.apiBaseUrl || 'https://api.telegram.org',
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-mono"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs font-semibold pt-5 cursor-pointer sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={editing.notifyOnWebsiteOrder ?? true}
                        onChange={(e) => setEditing({ ...editing, notifyOnWebsiteOrder: e.target.checked })}
                        className="accent-[#831843]"
                      />
                      Auto-send Telegram alert whenever a new Website order is placed
                    </label>
                  </>
                )}
                {editing.category === 'Payment' && (
                  <>
                    <div>
                      <label className="text-[11px] font-semibold block mb-1">Store / Merchant ID</label>
                      <input
                        type="text"
                        value={editing.storeId || editing.merchantId || ''}
                        onChange={(e) => setEditing({ ...editing, storeId: e.target.value, merchantId: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs font-semibold pt-5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.sandboxMode)}
                        onChange={(e) => setEditing({ ...editing, sandboxMode: e.target.checked })}
                        className="accent-[#831843]"
                      />
                      Sandbox / Test Mode
                    </label>
                  </>
                )}
                {(editing.category === 'Meta' || editing.category === 'TikTok') && (
                  <div>
                    <label className="text-[11px] font-semibold block mb-1">Pixel ID</label>
                    <input
                      type="text"
                      value={editing.pixelId || ''}
                      onChange={(e) => setEditing({ ...editing, pixelId: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                    />
                  </div>
                )}
                {editing.category === 'Google' && (
                  <>
                    <div>
                      <label className="text-[11px] font-semibold block mb-1">Measurement ID</label>
                      <input
                        type="text"
                        value={editing.measurementId || ''}
                        onChange={(e) => setEditing({ ...editing, measurementId: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold block mb-1">Container ID (GTM)</label>
                      <input
                        type="text"
                        value={editing.containerId || ''}
                        onChange={(e) => setEditing({ ...editing, containerId: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                      />
                    </div>
                  </>
                )}
                {editing.category === 'WhatsApp' && (
                  <>
                    <div>
                      <label className="text-[11px] font-semibold block mb-1">Phone Number ID</label>
                      <input
                        type="text"
                        value={editing.phoneNumberId || ''}
                        onChange={(e) => setEditing({ ...editing, phoneNumberId: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold block mb-1">Business Account ID</label>
                      <input
                        type="text"
                        value={editing.businessId || ''}
                        onChange={(e) => setEditing({ ...editing, businessId: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                      />
                    </div>
                  </>
                )}
                <div>
                  <label className="text-[11px] font-semibold block mb-1">Webhook / Callback URL</label>
                  <input
                    type="text"
                    value={editing.webhookUrl || editing.callbackUrl || ''}
                    onChange={(e) => setEditing({ ...editing, webhookUrl: e.target.value, callbackUrl: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                  />
                </div>
              </div>
            )}

            {/* Encrypted Credentials */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-[var(--admin-text)]">Encrypted Credentials (AES-256-GCM at Rest)</div>
                <span className="text-[11px] text-[var(--admin-text-muted)]">Leave blank to keep existing secret</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(['apiKey', 'apiSecret', 'accessToken', 'username', 'password', 'verifyToken', 'webhookSecret'] as const)
                  .filter((f) => editing.requiredCredentialFields.includes(f) || editing.maskedCredentials?.[f])
                  .map((field) => (
                    <div key={field}>
                      <label className="text-[11px] font-semibold block mb-1 capitalize">
                        {editing.category === 'Telegram' && field === 'accessToken' ? 'Telegram Bot Token' : field}{' '}
                        {editing.maskedCredentials?.[field] && (
                          <span className="font-mono text-emerald-600 ml-1">({editing.maskedCredentials[field]})</span>
                        )}
                      </label>
                      <input
                        type="password"
                        autoComplete="new-password"
                        placeholder={
                          editing.maskedCredentials?.[field]
                            ? 'Enter new value to rotate...'
                            : editing.category === 'Telegram' && field === 'accessToken'
                            ? '123456789:ABCdefGHIjklmNOP...'
                            : `Enter ${field}`
                        }
                        value={credInputs[field] || ''}
                        onChange={(e) => setCredInputs({ ...credInputs, [field]: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                      />
                    </div>
                  ))}
              </div>
            </div>

            {/* Advanced Headers / Params / Mapping */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold block mb-1">Custom Auth Header Name (if Custom Header)</label>
                <input
                  type="text"
                  placeholder="X-API-KEY"
                  value={editing.customAuthHeaderName || ''}
                  onChange={(e) => setEditing({ ...editing, customAuthHeaderName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold block mb-1">Timeout (ms)</label>
                  <input
                    type="number"
                    value={editing.timeoutMs}
                    onChange={(e) => setEditing({ ...editing, timeoutMs: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold block mb-1">Retries</label>
                  <input
                    type="number"
                    min={0}
                    max={3}
                    value={editing.retryAttempts}
                    onChange={(e) => setEditing({ ...editing, retryAttempts: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-semibold block mb-1">Headers (JSON)</label>
                <textarea
                  rows={3}
                  value={headersText}
                  onChange={(e) => setHeadersText(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-mono text-[11px]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">Query Params (JSON)</label>
                <textarea
                  rows={3}
                  value={paramsText}
                  onChange={(e) => setParamsText(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-mono text-[11px]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">Response Mapping (JSON)</label>
                <textarea
                  rows={3}
                  value={mappingText}
                  onChange={(e) => setMappingText(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-mono text-[11px]"
                />
              </div>
            </div>

            {/* Live Connection / SMS / Fraud Test */}
            {editing.id && (
              <div className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
                <div className="text-xs font-bold">Live Connection &amp; Payload Test</div>
                {(editing.category === 'SMS' || editing.category === 'Fraud Checker') && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Test Mobile Number (e.g. 017XXXXXXXX)"
                      value={testMobile}
                      onChange={(e) => setTestMobile(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                    />
                    {editing.category === 'SMS' && (
                      <select
                        value={smsTestType}
                        onChange={(e) => setSmsTestType(e.target.value as SmsTypeOption)}
                        className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                      >
                        {SMS_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    )}
                  </div>
                )}
                {editing.category === 'SMS' && !smsTestType.includes('OTP') && (
                  <input
                    type="text"
                    value={smsTestText}
                    onChange={(e) => setSmsTestText(e.target.value)}
                    placeholder="Test SMS body..."
                    className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                  />
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleTestProvider(editing, testMobile)}
                    disabled={busyId === `test-${editing.id}`}
                    className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <TestTube2 className="w-3.5 h-3.5" /> Test Connection
                  </button>
                  {editing.category === 'SMS' && (
                    <button
                      type="button"
                      onClick={handleSendTestSms}
                      disabled={busyId === 'test-sms'}
                      className="px-3.5 py-2 rounded-xl border border-[#831843]/40 text-[#831843] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> {smsTestType.includes('OTP') ? 'Send Test OTP' : 'Send Test SMS'}
                    </button>
                  )}
                </div>

                {providerTestResult && (
                  <div className={`p-3 rounded-xl border text-xs ${providerTestResult.ok ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-rose-500/30 bg-rose-500/10'}`}>
                    <div className="font-bold flex items-center gap-1.5">
                      {providerTestResult.ok ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <ShieldAlert className="w-4 h-4 text-rose-600" />}
                      HTTP {providerTestResult.responseCode} ({providerTestResult.responseTimeMs} ms)
                    </div>
                    <div className="mt-1">{providerTestResult.summary || providerTestResult.error}</div>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-[var(--admin-border)]">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.enabled}
                  onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
                  className="accent-[#831843]"
                />
                Enable this connection
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleSaveProvider}
                  disabled={Boolean(busyId)}
                  className="keep-white px-5 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> Save Provider
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(disconnectTarget)}
        title={`Disconnect ${disconnectTarget?.providerName}?`}
        message="This will disable the integration, set its connection status to Disconnected, and permanently wipe stored encrypted credentials for this provider."
        confirmLabel="Disconnect Provider"
        loading={Boolean(disconnectTarget && busyId === disconnectTarget.id)}
        onConfirm={handleDisconnectConfirm}
        onCancel={() => setDisconnectTarget(null)}
      />
    </div>
  );
};
