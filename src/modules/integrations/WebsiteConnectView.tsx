import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Copy,
  Download,
  Globe,
  KeyRound,
  Lock,
  RefreshCw,
  Save,
  Settings2,
  ShieldCheck,
  Sparkles,
  Unplug,
} from 'lucide-react';
import { integrationsApi } from '../../services/api/integrationsService';
import type { WebsiteConnectionConfig } from '../../types';
import {
  ConfirmModal,
  IntegrationPageHeader,
  StatusBadge,
} from './IntegrationUiShared';

interface WebsiteConnectViewProps {
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

type TabId = 'connection' | 'settings' | 'security' | 'diagnostics' | 'sites_data';

export const WebsiteConnectView: React.FC<WebsiteConnectViewProps> = ({ onNotify }) => {
  const [activeTab, setActiveTab] = useState<TabId>('connection');
  const [config, setConfig] = useState<WebsiteConnectionConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [runningDiag, setRunningDiag] = useState(false);
  const [generatedOnce, setGeneratedOnce] = useState<{ apiKey?: string; accessToken?: string } | null>(null);
  const [disconnectOpen, setDisconnectOpen] = useState(false);

  // Editable secret input (blank unless rotating/updating)
  const [newApiKey, setNewApiKey] = useState('');
  const [newApiSecret, setNewApiSecret] = useState('');
  const [newAccessToken, setNewAccessToken] = useState('');
  const [newIpInput, setNewIpInput] = useState('');

  const loadConfig = useCallback(async () => {
    setLoading(true);
    const res = await integrationsApi.getWebsiteConnect();
    if (res.ok && res.data?.config) {
      setConfig(res.data.config);
    } else if (res.error) {
      onNotify?.('error', res.error);
    }
    setLoading(false);
  }, [onNotify]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleAction = async (action: 'connect' | 'reconnect' | 'disconnect' | 'verify_auth' | 'rotate_token' | 'refresh_token') => {
    setSaving(true);
    const res = await integrationsApi.websiteAction(action);
    setSaving(false);
    setDisconnectOpen(false);
    if (res.ok && res.data?.config) {
      setConfig(res.data.config);
      if (res.data.generatedOnce) {
        setGeneratedOnce(res.data.generatedOnce);
        onNotify?.('success', 'New Website API credentials generated. Copy them now — they will be masked afterward.');
      } else {
        onNotify?.('success', `Website action (${action.replace('_', ' ')}) completed.`);
      }
    } else {
      onNotify?.('error', res.error || 'Action failed.');
    }
  };

  const handleSaveConfig = async () => {
    if (!config) return;
    setSaving(true);
    const res = await integrationsApi.saveWebsiteConfig({
      websiteName: config.websiteName,
      websiteUrl: config.websiteUrl,
      domain: config.domain,
      apiBaseUrl: config.apiBaseUrl,
      apiVersion: config.apiVersion,
      connectionMethod: config.connectionMethod,
      authMethod: config.authMethod,
      environment: config.environment,
      defaultCurrency: config.defaultCurrency,
      timezone: config.timezone,
      language: config.language,
      websiteIdentifier: config.websiteIdentifier,
      applicationIdentifier: config.applicationIdentifier,
      connectionMode: config.connectionMode,
      syncPreferences: config.syncPreferences,
      rules: config.rules,
      security: config.security,
      sections: config.sections,
      credentials: {
        apiKey: newApiKey,
        apiSecret: newApiSecret,
        accessToken: newAccessToken,
      },
    });
    setSaving(false);
    if (res.ok && res.data?.config) {
      setConfig(res.data.config);
      setNewApiKey('');
      setNewApiSecret('');
      setNewAccessToken('');
      onNotify?.('success', 'Website Connect settings & encrypted credentials saved.');
    } else {
      onNotify?.('error', res.error || 'Failed to save Website Connect config.');
    }
  };

  const handleRunDiagnostics = async (selectedTests?: string[]) => {
    setRunningDiag(true);
    const res = await integrationsApi.runWebsiteDiagnostics(selectedTests);
    setRunningDiag(false);
    if (res.ok && res.data?.diagnostics) {
      setConfig((prev) => (prev ? { ...prev, diagnostics: res.data!.diagnostics } : prev));
      const failed = res.data.diagnostics.filter((d: any) => d.status === 'Fail').length;
      onNotify?.(failed > 0 ? 'warning' : 'success', `Diagnostics completed (${res.data.diagnostics.length} checks, ${failed} failed).`);
    } else {
      onNotify?.('error', res.error || 'Diagnostics execution failed.');
    }
  };

  const handleExportDiagnostics = () => {
    if (!config?.diagnostics?.length) return;
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), website: config.websiteUrl, diagnostics: config.diagnostics }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alvina-website-diagnostics-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !config) {
    return <div className="p-8 text-center text-xs text-[var(--admin-text-muted)]">Loading Website Connect configuration...</div>;
  }

  return (
    <div className="space-y-5">
      <IntegrationPageHeader
        title="Website Connect"
        subtitle="Manage the single unified connection between the ALVINA Website (Dress, Skincare & Beauty Parlour sections) and Admin Dashboard."
        badges={
          <>
            <StatusBadge status={config?.connectionStatus || 'Not Configured'} size="sm" />
            <span className="text-[11px] font-mono text-[var(--admin-text-muted)]">{config?.websiteUrl}</span>
            <span className="text-[11px] text-[var(--admin-text-muted)]">
              Last Connected: {config?.lastConnectedAt ? new Date(config.lastConnectedAt).toLocaleString() : 'Never'}
            </span>
          </>
        }
        actions={
          <>
            <button type="button" onClick={() => handleAction('connect')} disabled={saving} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" /> Connect Website
            </button>
            <button type="button" onClick={() => handleRunDiagnostics()} disabled={runningDiag} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" /> {runningDiag ? 'Testing...' : 'Test Connection'}
            </button>
            <button type="button" onClick={() => handleAction('reconnect')} disabled={saving} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" /> Reconnect
            </button>
            <button type="button" onClick={() => setDisconnectOpen(true)} disabled={saving} className="px-3 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
              <Unplug className="w-3.5 h-3.5" /> Disconnect
            </button>
          </>
        }
      />

      {/* Tabs inside page ONLY */}
      <div className="flex flex-wrap gap-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-2">
        {[
          { id: 'connection', label: 'Connection', icon: Globe },
          { id: 'settings', label: 'Settings', icon: Settings2 },
          { id: 'security', label: 'Security', icon: ShieldCheck },
          { id: 'diagnostics', label: 'Diagnostics', icon: Activity },
          { id: 'sites_data', label: 'Sites & Data (3 Sections)', icon: Sparkles },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as TabId)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                active ? 'keep-white bg-[#831843] text-white font-bold' : 'text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-alt)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Generated Once Alert */}
      {generatedOnce && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-2 text-xs">
          <div className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
            <span>New Website API Credentials Issued (Copy Now — Shown Once)</span>
            <button type="button" onClick={() => setGeneratedOnce(null)} className="underline cursor-pointer">Dismiss</button>
          </div>
          {generatedOnce.apiKey && (
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono">
              <span className="truncate">API Key: {generatedOnce.apiKey}</span>
              <button type="button" onClick={() => { navigator.clipboard.writeText(generatedOnce.apiKey!); onNotify?.('info', 'API Key copied.'); }} className="px-2 py-1 rounded bg-[var(--admin-surface-alt)] inline-flex items-center gap-1 cursor-pointer"><Copy className="w-3 h-3" /> Copy</button>
            </div>
          )}
          {generatedOnce.accessToken && (
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono">
              <span className="truncate">Access Token: {generatedOnce.accessToken}</span>
              <button type="button" onClick={() => { navigator.clipboard.writeText(generatedOnce.accessToken!); onNotify?.('info', 'Access Token copied.'); }} className="px-2 py-1 rounded bg-[var(--admin-surface-alt)] inline-flex items-center gap-1 cursor-pointer"><Copy className="w-3 h-3" /> Copy</button>
            </div>
          )}
        </div>
      )}

      {/* TAB A: CONNECTION */}
      {activeTab === 'connection' && config && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-bold">Connection Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Website Name</label>
                <input value={config.websiteName} onChange={(e) => setConfig({ ...config, websiteName: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Website URL</label>
                <input value={config.websiteUrl} onChange={(e) => setConfig({ ...config, websiteUrl: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Domain</label>
                <input value={config.domain} onChange={(e) => setConfig({ ...config, domain: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Website ID</label>
                <input value={config.websiteId} readOnly className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono opacity-80" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">External API Base URL (optional)</label>
                <input value={config.apiBaseUrl} onChange={(e) => setConfig({ ...config, apiBaseUrl: e.target.value })} placeholder="Leave blank for integrated server" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">API Version</label>
                <input value={config.apiVersion} onChange={(e) => setConfig({ ...config, apiVersion: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Connection Method</label>
                <select value={config.connectionMethod} onChange={(e) => setConfig({ ...config, connectionMethod: e.target.value as any })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="REST API + Shared Unified Server">REST API + Shared Unified Server</option>
                  <option value="Headless Webhook Bridge">Headless Webhook Bridge</option>
                  <option value="Custom API Gateway">Custom API Gateway</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Environment</label>
                <select value={config.environment} onChange={(e) => setConfig({ ...config, environment: e.target.value as any })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="Production">Production</option>
                  <option value="Staging">Staging</option>
                </select>
              </div>
            </div>
            <div className="pt-2 flex flex-wrap gap-2">
              <button type="button" onClick={handleSaveConfig} disabled={saving} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <Save className="w-3.5 h-3.5" /> Save Connection Info
              </button>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-1.5"><KeyRound className="w-4 h-4 text-[#831843]" /> Encrypted Authentication</h3>
              <StatusBadge status={config.tokenStatus} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">Stored API Key</div>
                <div className="font-mono font-bold mt-0.5">{config.maskedCredentials?.apiKey || 'Not Issued'}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">Stored Access Token</div>
                <div className="font-mono font-bold mt-0.5">{config.maskedCredentials?.accessToken || 'Not Issued'}</div>
              </div>
            </div>
            <div className="space-y-2">
              <input type="password" value={newApiKey} onChange={(e) => setNewApiKey(e.target.value)} placeholder="Enter new API Key (leave blank to keep existing)" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              <input type="password" value={newApiSecret} onChange={(e) => setNewApiSecret(e.target.value)} placeholder="Enter new API Secret (encrypted at rest)" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              <input type="password" value={newAccessToken} onChange={(e) => setNewAccessToken(e.target.value)} placeholder="Enter custom Access Token (optional)" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="button" onClick={() => handleAction('verify_auth')} disabled={saving} className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verify Authentication
              </button>
              <button type="button" onClick={() => handleAction('rotate_token')} disabled={saving} className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer inline-flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" /> Refresh / Rotate Credentials
              </button>
              <button type="button" onClick={handleSaveConfig} disabled={saving} className="keep-white px-3.5 py-1.5 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">
                Save Encrypted Credentials
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB B: SETTINGS */}
      {activeTab === 'settings' && config && (
        <div className="space-y-4 text-xs">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-bold">Website Configuration &amp; Rules</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">Default Currency</label>
                <input value={config.defaultCurrency} onChange={(e) => setConfig({ ...config, defaultCurrency: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">Timezone</label>
                <input value={config.timezone} onChange={(e) => setConfig({ ...config, timezone: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">Connection Mode</label>
                <select value={config.connectionMode} onChange={(e) => setConfig({ ...config, connectionMode: e.target.value as any })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="Integrated">Integrated</option>
                  <option value="External Storefront">External Storefront</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">Request Limit / min</label>
                <input type="number" value={config.rules.rateLimitPerMin} onChange={(e) => setConfig({ ...config, rules: { ...config.rules, rateLimitPerMin: Number(e.target.value) } })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">Timeout (ms)</label>
                <input type="number" value={config.rules.timeoutMs} onChange={(e) => setConfig({ ...config, rules: { ...config.rules, timeoutMs: Number(e.target.value) } })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">Retry Attempts</label>
                <input type="number" value={config.rules.retryAttempts} onChange={(e) => setConfig({ ...config, rules: { ...config.rules, retryAttempts: Number(e.target.value) } })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
            </div>

            <h4 className="text-xs font-bold pt-2">Per-Entity Sync Configuration</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                    <th className="py-2">Entity</th>
                    <th className="py-2">Enabled</th>
                    <th className="py-2">Sync Direction</th>
                    <th className="py-2">Auto Sync</th>
                    <th className="py-2">Frequency (min)</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(config.syncPreferences).map(([key, pref]) => (
                    <tr key={key} className="border-b border-[var(--admin-border)]/40">
                      <td className="py-2 font-semibold capitalize">{key.replace('Sync', ' Sync')}</td>
                      <td className="py-2">
                        <input
                          type="checkbox"
                          checked={pref.enabled}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              syncPreferences: {
                                ...config.syncPreferences,
                                [key]: { ...pref, enabled: e.target.checked },
                              },
                            })
                          }
                        />
                      </td>
                      <td className="py-2">
                        <select
                          value={pref.direction}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              syncPreferences: {
                                ...config.syncPreferences,
                                [key]: { ...pref, direction: e.target.value as any },
                              },
                            })
                          }
                          className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                        >
                          <option value="Two-Way">Two-Way</option>
                          <option value="ERP to Website">ERP to Website</option>
                          <option value="Website to ERP">Website to ERP</option>
                        </select>
                      </td>
                      <td className="py-2">
                        <input
                          type="checkbox"
                          checked={pref.autoSync}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              syncPreferences: {
                                ...config.syncPreferences,
                                [key]: { ...pref, autoSync: e.target.checked },
                              },
                            })
                          }
                        />
                      </td>
                      <td className="py-2">
                        <input
                          type="number"
                          value={pref.frequencyMin}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              syncPreferences: {
                                ...config.syncPreferences,
                                [key]: { ...pref, frequencyMin: Number(e.target.value) },
                              },
                            })
                          }
                          className="w-20 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pt-2">
              <button type="button" onClick={handleSaveConfig} disabled={saving} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <Save className="w-3.5 h-3.5" /> Save Website Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB C: SECURITY */}
      {activeTab === 'security' && config && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-bold flex items-center gap-1.5"><Lock className="w-4 h-4 text-[#831843]" /> Website API Security Controls</h3>
            <div className="space-y-2">
              {[
                { key: 'requestSignatureRequired', label: 'Require Request HMAC Signature' },
                { key: 'sslVerificationEnabled', label: 'Enforce SSL / TLS Verification' },
                { key: 'webhookSignatureVerificationEnabled', label: 'Verify Inbound Webhook Signatures' },
                { key: 'ipRestrictionsEnabled', label: 'Enforce Allowed IP Whitelist' },
              ].map((item) => (
                <label key={item.key} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] cursor-pointer">
                  <span className="font-semibold">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean((config.security as any)[item.key])}
                    onChange={(e) =>
                      setConfig({ ...config, security: { ...config.security, [item.key]: e.target.checked } })
                    }
                  />
                </label>
              ))}
            </div>
            <div className="space-y-2 pt-2">
              <label className="block font-semibold">Allowed Website IPs</label>
              <div className="flex gap-2">
                <input value={newIpInput} onChange={(e) => setNewIpInput(e.target.value)} placeholder="e.g. 103.145.22.10" className="flex-1 px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
                <button
                  type="button"
                  onClick={() => {
                    if (!newIpInput.trim()) return;
                    setConfig({
                      ...config,
                      security: { ...config.security, allowedIps: [...config.security.allowedIps, newIpInput.trim()] },
                    });
                    setNewIpInput('');
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-bold cursor-pointer"
                >
                  Add IP
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {config.security.allowedIps.map((ip) => (
                  <span key={ip} className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono inline-flex items-center gap-1.5">
                    {ip}
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          security: { ...config.security, allowedIps: config.security.allowedIps.filter((x) => x !== ip) },
                        })
                      }
                      className="text-rose-500 font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-bold">Data Access Scope Controls</h3>
            <div className="space-y-2">
              {Object.entries(config.security.accessControls).map(([k, val]) => (
                <label key={k} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] cursor-pointer">
                  <span className="font-semibold capitalize">{k.replace('Access', ' Access')}</span>
                  <input
                    type="checkbox"
                    checked={val}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        security: {
                          ...config.security,
                          accessControls: { ...config.security.accessControls, [k]: e.target.checked },
                        },
                      })
                    }
                  />
                </label>
              ))}
            </div>
            <button type="button" onClick={handleSaveConfig} disabled={saving} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <Save className="w-3.5 h-3.5" /> Save Security Policy
            </button>
          </div>
        </div>
      )}

      {/* TAB D: DIAGNOSTICS */}
      {activeTab === 'diagnostics' && config && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">Live Website &amp; API Diagnostics</h3>
              <p className="text-[11px] text-[var(--admin-text-muted)]">Runs real DNS lookups, SSL/TLS reachability checks, authentication, permission, webhook &amp; sync verification.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => handleRunDiagnostics()} disabled={runningDiag} className="keep-white px-3.5 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer inline-flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" /> {runningDiag ? 'Running...' : 'Run All Diagnostics'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const failed = (config.diagnostics || []).filter((d) => d.status === 'Fail' || d.status === 'Warning').map((d) => d.testName);
                  if (failed.length) handleRunDiagnostics(failed);
                }}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer"
              >
                Retry Failed
              </button>
              <button type="button" onClick={handleExportDiagnostics} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Download className="w-3.5 h-3.5" /> Export Report
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-2">Test Name</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Code</th>
                  <th className="py-2 px-2">Latency</th>
                  <th className="py-2 px-2">Result</th>
                  <th className="py-2 px-2">Error / Fix</th>
                  <th className="py-2 pl-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {(config.diagnostics || []).length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-[var(--admin-text-muted)]">Click "Run All Diagnostics" to verify DNS, SSL, API, and Sync readiness.</td>
                  </tr>
                ) : (
                  config.diagnostics.map((d) => (
                    <tr key={d.id} className="border-b border-[var(--admin-border)]/40">
                      <td className="py-2.5 pr-2 font-bold">{d.testName}</td>
                      <td className="py-2.5 px-2"><StatusBadge status={d.status} /></td>
                      <td className="py-2.5 px-2 font-mono">{d.responseCode ?? '—'}</td>
                      <td className="py-2.5 px-2 font-mono">{d.responseTimeMs ? `${d.responseTimeMs}ms` : '—'}</td>
                      <td className="py-2.5 px-2">{d.result}</td>
                      <td className="py-2.5 px-2 text-rose-500">{d.error ? `${d.error}${d.recommendedFix ? ` — Fix: ${d.recommendedFix}` : ''}` : d.recommendedFix || '—'}</td>
                      <td className="py-2.5 pl-2 text-right">
                        <button type="button" onClick={() => handleRunDiagnostics([d.testName])} className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] font-semibold cursor-pointer">Run</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB E: SITES & DATA (3 Independent Business Sections inside 1 Shared Website) */}
      {activeTab === 'sites_data' && config && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Dress */}
            <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#831843]">1. Dress Section</h3>
                <StatusBadge status={config.sections.dress.status} />
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)]">{config.sections.dress.dataSource}</div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]">Orders: <b className="tabular-nums">{config.sections.dress.ordersCount ?? 0}</b></div>
                <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]">Stock Units: <b className="tabular-nums">{config.sections.dress.stockCount ?? 0}</b></div>
              </div>
              <div className="space-y-1.5">
                {(['productSync', 'categorySync', 'bannerSync', 'contentSync'] as const).map((k) => (
                  <label key={k} className="flex items-center justify-between p-2 rounded-xl bg-[var(--admin-surface-alt)] cursor-pointer">
                    <span className="capitalize">{k.replace('Sync', ' Sync')}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(config.sections.dress[k])}
                      onChange={(e) =>
                        setConfig({ ...config, sections: { ...config.sections, dress: { ...config.sections.dress, [k]: e.target.checked } } })
                      }
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Skincare */}
            <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-teal-600">2. Skincare Section</h3>
                <StatusBadge status={config.sections.skincare.status} />
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)]">{config.sections.skincare.dataSource}</div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]">Orders: <b className="tabular-nums">{config.sections.skincare.ordersCount ?? 0}</b></div>
                <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]">Stock Units: <b className="tabular-nums">{config.sections.skincare.stockCount ?? 0}</b></div>
              </div>
              <div className="space-y-1.5">
                {(['productSync', 'categorySync', 'brandSync', 'ingredientsSync', 'skinTypesSync', 'bannerSync', 'contentSync'] as const).map((k) => (
                  <label key={k} className="flex items-center justify-between p-2 rounded-xl bg-[var(--admin-surface-alt)] cursor-pointer">
                    <span className="capitalize">{k.replace('Sync', ' Sync')}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(config.sections.skincare[k])}
                      onChange={(e) =>
                        setConfig({ ...config, sections: { ...config.sections, skincare: { ...config.sections.skincare, [k]: e.target.checked } } })
                      }
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Beauty Parlour */}
            <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-pink-600">3. Beauty Parlour Section</h3>
                <StatusBadge status={config.sections.beautyParlour.status} />
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)]">{config.sections.beautyParlour.dataSource}</div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]">Bookings: <b className="tabular-nums">{config.sections.beautyParlour.bookingsCount ?? 0}</b></div>
                <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)]">Services: <b className="tabular-nums">{(config.sections.beautyParlour as any).servicesCount ?? 0}</b></div>
              </div>
              <div className="space-y-1.5">
                {(['servicesSync', 'categorySync', 'packagesSync', 'bookingsSync', 'staffSync', 'branchesSync', 'gallerySync', 'bannerSync', 'contentSync'] as const).map((k) => (
                  <label key={k} className="flex items-center justify-between p-2 rounded-xl bg-[var(--admin-surface-alt)] cursor-pointer">
                    <span className="capitalize">{k.replace('Sync', ' Sync')}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(config.sections.beautyParlour[k])}
                      onChange={(e) =>
                        setConfig({ ...config, sections: { ...config.sections, beautyParlour: { ...config.sections.beautyParlour, [k]: e.target.checked } } })
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          <button type="button" onClick={handleSaveConfig} disabled={saving} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Save className="w-3.5 h-3.5" /> Save Section Visibility &amp; Sync Settings
          </button>
        </div>
      )}

      {/* Website Connection Logs */}
      {config && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3 text-xs">
          <h3 className="text-sm font-bold">Website Connection Logs</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-2">Request ID</th>
                  <th className="py-2 px-2">Event</th>
                  <th className="py-2 px-2">Section</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Details</th>
                  <th className="py-2 pl-2">Date &amp; Time</th>
                </tr>
              </thead>
              <tbody>
                {(config.logs || []).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-[var(--admin-text-muted)]">No website connection events logged yet.</td>
                  </tr>
                ) : (
                  config.logs.slice(0, 20).map((l) => (
                    <tr key={l.id} className="border-b border-[var(--admin-border)]/40">
                      <td className="py-2 pr-2 font-mono text-[11px]">{l.requestId}</td>
                      <td className="py-2 px-2 font-semibold">{l.event}</td>
                      <td className="py-2 px-2">{l.section}</td>
                      <td className="py-2 px-2"><StatusBadge status={l.status} /></td>
                      <td className="py-2 px-2 text-[var(--admin-text-muted)]">{l.error || l.details}</td>
                      <td className="py-2 pl-2 font-mono text-[10px] whitespace-nowrap">{new Date(l.timestamp).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={disconnectOpen}
        title="Disconnect Website Bridge?"
        message="This marks the unified ALVINA website connection as Disconnected and revokes active website tokens until reconnected."
        confirmLabel="Disconnect Website"
        loading={saving}
        onConfirm={() => handleAction('disconnect')}
        onCancel={() => setDisconnectOpen(false)}
      />
    </div>
  );
};
