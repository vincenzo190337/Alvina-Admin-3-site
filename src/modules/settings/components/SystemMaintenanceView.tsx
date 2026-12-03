import React, { useEffect, useState } from 'react';
import {
  ApiErrorLogEntry,
  ApprovalRequest,
  AuditLogEntry,
  ApiWebhook,
  DocumentFile,
  IntegrationSyncLog,
  Language,
  SystemConfig,
} from '../../../types';
import { SettingsPanelShell } from './SettingsPanelShell';
import { settingsApiService } from '../../../services/api/settingsService';
import { getCsrfToken } from '../../../services/security/securityService';
import {
  Activity,
  CheckCircle2,
  Cpu,
  Download,
  Globe,
  HardDrive,
  RefreshCw,
  Server,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';

export type SystemMaintTab = 'system' | 'locale' | 'cache' | 'logs' | 'maintenance';

interface SystemMaintenanceViewProps {
  config: SystemConfig;
  approvals?: ApprovalRequest[];
  auditLogs?: AuditLogEntry[];
  webhooks?: ApiWebhook[];
  documents?: DocumentFile[];
  apiErrorLogs?: ApiErrorLogEntry[];
  integrationSyncLogs?: IntegrationSyncLog[];
  initialTab?: SystemMaintTab;
  userRole?: string;
  userName?: string;
  onSaveConfig: (updated: SystemConfig, summary?: string) => void;
  onChangeLanguage?: (next: Language) => void;
  onUpdateApproval?: (id: number, status: 'Approved' | 'Rejected') => void;
  onRefreshApiLogs?: () => Promise<void>;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  lang?: Language;
}

const TABS: { id: SystemMaintTab; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'locale', label: 'Language & Region' },
  { id: 'cache', label: 'Cache' },
  { id: 'logs', label: 'Logs' },
  { id: 'maintenance', label: 'Maintenance' },
];

export const SystemMaintenanceView: React.FC<SystemMaintenanceViewProps> = ({
  config,
  approvals = [],
  auditLogs = [],
  webhooks = [],
  documents = [],
  apiErrorLogs = [],
  integrationSyncLogs = [],
  initialTab = 'system',
  userRole = 'Admin',
  userName = 'Admin',
  onSaveConfig,
  onChangeLanguage,
  onUpdateApproval,
  onRefreshApiLogs,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<SystemMaintTab>(initialTab);
  const [lr, setLr] = useState<NonNullable<SystemConfig['languageRegion']>>(() => ({
    ...(config.languageRegion || {}),
  }));
  const [maint, setMaint] = useState<NonNullable<SystemConfig['maintenanceConfig']>>(() => ({
    ...(config.maintenanceConfig || {}),
  }));
  const [diagnostics, setDiagnostics] = useState<any>(null);
  const [diagLoading, setDiagLoading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  // Cache confirmation modal
  const [cacheConfirmAction, setCacheConfirmAction] = useState<{ action: string; label: string } | null>(null);
  const [maintPreviewOpen, setMaintPreviewOpen] = useState(false);

  // Logs inner tabs & filters
  const [logInnerTab, setLogInnerTab] = useState<'audit' | 'approvals' | 'webhooks' | 'errors' | 'sync' | 'documents' | 'security'>('audit');
  const [logSearch, setLogSearch] = useState('');
  const [securityEvents, setSecurityEvents] = useState<any[]>([]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setLr({ ...(config.languageRegion || {}) });
    setMaint({ ...(config.maintenanceConfig || {}) });
    setDirty(false);
  }, [config]);

  const loadDiagnostics = async () => {
    setDiagLoading(true);
    try {
      const tok = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('alvina_session_token') || '' : '';
      const res = await fetch('/api/system/diagnostics', {
        credentials: 'include',
        headers: tok ? { 'x-alvina-session': tok } : {},
      });
      if (res.ok) {
        setDiagnostics(await res.json());
      }
      const st = await settingsApiService.fetchState().catch(() => null);
      if (st) setSecurityEvents(st.securityEventLogs || []);
    } catch {}
    setDiagLoading(false);
  };

  useEffect(() => {
    loadDiagnostics();
  }, []);

  const runMaintenanceAction = async (action: string, label: string) => {
    try {
      const csrf = await getCsrfToken();
      const tok = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('alvina_session_token') || '' : '';
      const res = await fetch('/api/maintenance/action', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrf,
          ...(tok ? { 'x-alvina-session': tok } : {}),
        },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Action failed');

      const entry = {
        id: 'MAINT-' + Date.now(),
        action: label,
        status: 'Success' as const,
        actor: userName,
        role: userRole,
        timestamp: new Date().toISOString(),
        details: data.message,
      };
      const nextMaint = {
        ...maint,
        maintenanceHistory: [entry, ...(maint.maintenanceHistory || [])].slice(0, 40),
      };
      setMaint(nextMaint);
      onSaveConfig({ ...config, maintenanceConfig: nextMaint }, label);
      onNotify?.('success', data.message || `${label} completed`);
      await loadDiagnostics();
      await onRefreshApiLogs?.();
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Maintenance action failed');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await settingsApiService.saveSettingsSection(
        {
          languageRegion: lr,
          maintenanceConfig: maint,
          websiteConfig: {
            ...(config.websiteConfig || {}),
            maintenanceMode: Boolean(maint.websiteMaintenance),
            maintenanceMessage: maint.maintenanceMessage,
            allowedAdminIp: maint.allowedIps,
          },
        },
        'system',
        'settings.system.manage',
        'Updated System, Language & Maintenance Settings'
      );
      onSaveConfig(res.config, 'Updated System, Language & Maintenance Settings');
      if (lr.adminLanguage && lr.adminLanguage !== lang) {
        onChangeLanguage?.(lr.adminLanguage);
      }
      setDirty(false);
      onNotify?.('success', 'System & Maintenance settings saved');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const formatSampleMoney = (amt: number) => {
    const sym = lr.currencySymbol || '৳';
    const num = (lr.numberFormat || 'south_asian') === 'south_asian' ? amt.toLocaleString('en-IN') : amt.toLocaleString('en-US');
    return (lr.currencyPosition || 'before') === 'before' ? `${sym}${num}` : `${num}${sym}`;
  };

  return (
    <SettingsPanelShell
      title={isBn ? 'সিস্টেম, ভাষা ও মেইনটেন্যান্স' : 'System & Maintenance'}
      subtitle={
        isBn
          ? 'লাইভ সার্ভার ডায়াগনস্টিকস, ভাষা ও লোকেল ফরম্যাটিং, ক্যাশ ক্লিয়ার, অডিট লগ এবং মেইনটেন্যান্স মোড'
          : 'Server diagnostics & collection counts, language/locale preview, cache flush, centralized audit logs, and maintenance mode'
      }
      icon={<Server className="w-5 h-5 text-[#831843]" />}
      lang={lang}
      tabs={TABS}
      activeTab={tab}
      onTabChange={(id) => setTab(id as SystemMaintTab)}
      hasUnsavedChanges={dirty}
      isSaving={saving}
      onSave={handleSave}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="system"
    >
      {/* Cache Confirmation Modal */}
      {cacheConfirmAction && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setCacheConfirmAction(null)}>
          <div className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold">Confirm Cache &amp; Diagnostic Action</h3>
            <p className="text-[var(--admin-text-muted)]">Execute <b>{cacheConfirmAction.label}</b> now? Action will be logged in execution history.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCacheConfirmAction(null)} className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button
                type="button"
                onClick={async () => {
                  const act = cacheConfirmAction;
                  setCacheConfirmAction(null);
                  await runMaintenanceAction(act.action, act.label);
                }}
                className="px-4 py-1.5 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer"
              >
                Confirm Execute
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Maintenance Preview Modal */}
      {maintPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setMaintPreviewOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-6 text-center space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end"><button type="button" onClick={() => setMaintPreviewOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button></div>
            <Wrench className="w-10 h-10 text-[#831843] mx-auto" />
            <h3 className="text-lg font-extrabold text-[var(--admin-text)]">{maint.maintenanceTitle || "ALVINA — Scheduled Maintenance"}</h3>
            <p className="text-xs text-[var(--admin-text-muted)]">{maint.maintenanceMessage || 'Our boutique storefront is receiving scheduled upgrades and will return shortly.'}</p>
            {maint.scheduledMaintenanceEnabled && maint.scheduledEnd && (
              <div className="text-[11px] font-mono text-[#831843]">Estimated Return: {maint.scheduledEnd}</div>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: LIVE SYSTEM DIAGNOSTICS */}
      {tab === 'system' && (
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2"><Cpu className="w-4 h-4 text-[#831843]" /> System Runtime &amp; Diagnostics</h3>
              <p className="text-[11px] text-[var(--admin-text-muted)]">Live runtime stats from /api/system/diagnostics + Laravel 11 architecture readiness.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={loadDiagnostics} className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] inline-flex items-center gap-1 cursor-pointer">
                <RefreshCw className={`w-3.5 h-3.5 ${diagLoading ? 'animate-spin' : ''}`} />
                <span>Refresh Info</span>
              </button>
              <button type="button" onClick={() => runMaintenanceAction('health_check', 'System Health Check')} className="px-3.5 py-1.5 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer">
                Run System Check
              </button>
              <button
                type="button"
                onClick={() => {
                  const blob = new Blob([JSON.stringify(diagnostics || {}, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `alvina-diagnostics-${Date.now()}.json`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                }}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>

          {diagnostics && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                <div className="font-bold text-sm">Application &amp; Server</div>
                <div>App: <b>ALVINA ERP v{diagnostics.app?.version}</b></div>
                <div>Live Engine: <span className="font-mono">{diagnostics.server?.nodeVersion}</span></div>
                <div>Laravel Suite: <span className="font-mono">/laravel (PHP 8.3 / Laravel 11)</span></div>
                <div>Environment: <span className="font-mono">{diagnostics.app?.environment}</span></div>
                <div>Uptime: <span className="font-mono">{diagnostics.server?.uptimeFormatted}</span></div>
              </div>
              <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                <div className="font-bold text-sm">Memory &amp; Persistence</div>
                <div>Heap Used: <span className="font-mono">{diagnostics.server?.memory?.heapUsedMb} MB / {diagnostics.server?.memory?.heapTotalMb} MB</span></div>
                <div>Database File: <span className="font-mono">{diagnostics.database?.fileSizeFormatted}</span></div>
                <div>Active CSRF Tokens: <span className="font-mono">{diagnostics.security?.activeCsrfTokens}</span></div>
                <div>Last Sync: <span className="font-mono">{diagnostics.database?.lastSync ? new Date(diagnostics.database.lastSync).toLocaleTimeString() : 'Now'}</span></div>
              </div>
              <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                <div className="font-bold text-sm">Live Collection Counts</div>
                <div className="grid grid-cols-2 gap-1 font-mono text-[11px]">
                  {Object.entries(diagnostics.database?.collections || {}).map(([k, v]) => (
                    <div key={k} className="flex justify-between pr-2"><span>{k}:</span><b>{String(v)}</b></div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LANGUAGE & REGION */}
      {tab === 'locale' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold flex items-center gap-2"><Globe className="w-4 h-4 text-[#831843]" /> Language, Timezone &amp; Number Format</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Admin Panel Language</label>
                <select
                  value={lr.adminLanguage || lang}
                  onChange={(e) => {
                    const next = e.target.value as 'en' | 'bn';
                    setLr((p) => ({ ...p, adminLanguage: next, defaultLanguage: next }));
                    setDirty(true);
                    onChangeLanguage?.(next);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                >
                  <option value="en">English (EN)</option>
                  <option value="bn">বাংলা (BN)</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Website Language</label>
                <select value={lr.websiteLanguage || 'en'} onChange={(e) => { setLr((p) => ({ ...p, websiteLanguage: e.target.value as any })); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none">
                  <option value="en">English (EN)</option>
                  <option value="bn">বাংলা (BN)</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Timezone</label>
                <select value={lr.timezone || 'Asia/Dhaka'} onChange={(e) => { setLr((p) => ({ ...p, timezone: e.target.value })); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none">
                  <option value="Asia/Dhaka">Asia/Dhaka (UTC+6)</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Date Format</label>
                <select value={lr.dateFormat || 'DD/MM/YYYY'} onChange={(e) => { setLr((p) => ({ ...p, dateFormat: e.target.value })); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none">
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  <option value="DD MMM YYYY">DD MMM YYYY</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Number Grouping</label>
                <select value={lr.numberFormat || 'south_asian'} onChange={(e) => { setLr((p) => ({ ...p, numberFormat: e.target.value as any })); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none">
                  <option value="south_asian">South Asian (1,25,000)</option>
                  <option value="intl">International (125,000)</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Measurement Units</label>
                <select value={lr.measurementUnit || 'cm/kg'} onChange={(e) => { setLr((p) => ({ ...p, measurementUnit: e.target.value as any })); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none">
                  <option value="cm/kg">cm / kg / ml</option>
                  <option value="inch/lb">inch / lb / oz</option>
                </select>
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <h3 className="text-sm font-bold">Live Regional Formatting Preview</h3>
            <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2 font-mono">
              <div>Currency Sample: <b>{formatSampleMoney(125450)}</b></div>
              <div>Timezone: <b>{lr.timezone || 'Asia/Dhaka'}</b></div>
              <div>Week Starts On: <b>{lr.weekStartDay || 'Saturday'}</b></div>
              <div>Date Sample ({lr.dateFormat || 'DD/MM/YYYY'}): <b>02/12/2026</b></div>
              <div>Measurement Unit: <b>{lr.measurementUnit || 'cm/kg'}</b></div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CACHE MANAGEMENT */}
      {tab === 'cache' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2"><HardDrive className="w-4 h-4 text-[#831843]" /> Cache &amp; Diagnostics Controls</h3>
            <button
              type="button"
              onClick={() => setCacheConfirmAction({ action: 'clear_all_cache', label: 'Clear All System Caches' })}
              className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer"
            >
              Clear All Cache
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {[
              { action: 'clear_app_cache', label: 'Clear App Cache' },
              { action: 'clear_config_cache', label: 'Clear Config Cache' },
              { action: 'clear_route_cache', label: 'Clear Route Cache' },
              { action: 'clear_view_cache', label: 'Clear View Cache' },
              { action: 'clear_website_cache', label: 'Clear Website Cache' },
              { action: 'clear_image_cache', label: 'Clear Image Cache' },
              { action: 'clear_stale_csrf', label: 'Clear Stale CSRF Tokens' },
              { action: 'verify_db', label: 'Verify JSON Database' },
              { action: 'health_check', label: 'Run Health Check' },
              { action: 'clear_error_logs', label: 'Clear API Error Logs' },
            ].map((item) => (
              <button
                key={item.action}
                type="button"
                onClick={() => setCacheConfirmAction(item)}
                className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[#831843] text-left font-semibold cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: LOGS */}
      {tab === 'logs' && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {([
                ['audit', `Audit Trail (${auditLogs.length})`],
                ['approvals', `Approvals (${approvals.length})`],
                ['security', `Security (${securityEvents.length})`],
                ['webhooks', `Webhooks (${webhooks.length})`],
                ['errors', `API Errors (${apiErrorLogs.length})`],
                ['sync', `Sync Logs (${integrationSyncLogs.length})`],
                ['documents', `Documents (${documents.length})`],
              ] as const).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLogInnerTab(id)}
                  className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer ${
                    logInnerTab === id
                      ? 'bg-[#831843] text-white keep-white'
                      : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <input value={logSearch} onChange={(e) => setLogSearch(e.target.value)} placeholder="Search logs..." className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none" />
          </div>

          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] p-4 max-h-96 overflow-y-auto space-y-2">
            {logInnerTab === 'audit' &&
              auditLogs
                .filter((a) => !logSearch || JSON.stringify(a).toLowerCase().includes(logSearch.toLowerCase()))
                .slice(0, 40)
                .map((a) => (
                  <div key={a.id} className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex justify-between gap-2">
                    <div><b>{a.action}</b> ({a.entity}) — {a.details}</div>
                    <div className="font-mono text-[10px] text-[var(--admin-text-muted)]">{a.user} · {a.timestamp}</div>
                  </div>
                ))}
            {logInnerTab === 'approvals' &&
              approvals.map((ap) => (
                <div key={ap.id} className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between">
                  <div><b>{ap.requestType}</b>: {ap.amountOrDetails} ({ap.requestedBy})</div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold">{ap.status}</span>
                    {ap.status === 'Pending' && onUpdateApproval && (
                      <>
                        <button type="button" onClick={() => onUpdateApproval(ap.id, 'Approved')} className="px-2 py-0.5 rounded bg-emerald-600 text-white keep-white cursor-pointer">Approve</button>
                        <button type="button" onClick={() => onUpdateApproval(ap.id, 'Rejected')} className="px-2 py-0.5 rounded bg-rose-600 text-white keep-white cursor-pointer">Reject</button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            {logInnerTab === 'security' &&
              securityEvents.map((s) => (
                <div key={s.id} className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex justify-between">
                  <div><b>{s.action}</b> — {s.detail}</div>
                  <div className="font-mono text-[10px] text-[var(--admin-text-muted)]">{s.actor}</div>
                </div>
              ))}
            {logInnerTab === 'errors' &&
              (apiErrorLogs.length === 0 ? (
                <div className="text-center text-[var(--admin-text-muted)] py-6">No API errors logged.</div>
              ) : (
                apiErrorLogs.map((e) => (
                  <div key={e.id} className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex justify-between">
                    <div><b>{e.statusCode} {e.endpoint}</b> — {e.error}</div>
                    <div className="font-mono text-[10px]">{e.timestamp}</div>
                  </div>
                ))
              ))}
            {logInnerTab === 'sync' &&
              integrationSyncLogs.map((s) => (
                <div key={s.id} className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex justify-between">
                  <div><b>{s.integrationName}</b> — {s.syncType}{s.errorMessage ? `: ${s.errorMessage}` : ''}</div>
                  <span className="font-bold">{s.status}</span>
                </div>
              ))}
            {logInnerTab === 'webhooks' &&
              webhooks.map((w) => (
                <div key={w.id} className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex justify-between">
                  <div><b>{w.name}</b> ({w.endpointUrl})</div>
                  <span>{w.status}</span>
                </div>
              ))}
            {logInnerTab === 'documents' &&
              documents.map((d) => (
                <div key={d.id} className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex justify-between">
                  <div><b>{d.title}</b> ({d.category})</div>
                  <span>{d.date}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 5: MAINTENANCE MODE */}
      {tab === 'maintenance' && (
        <div className="space-y-5 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold flex items-center gap-2"><Wrench className="w-4 h-4 text-[#831843]" /> Maintenance Mode &amp; Bypass Controls</h3>
              <button type="button" onClick={() => setMaintPreviewOpen(true)} className="px-3.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer">
                Preview Maintenance Page
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                <span className="font-bold">Website Maintenance Mode</span>
                <input type="checkbox" checked={maint.websiteMaintenance ?? false} onChange={(e) => { setMaint((p) => ({ ...p, websiteMaintenance: e.target.checked })); setDirty(true); }} className="accent-[#831843]" />
              </label>
              <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                <span className="font-bold">Admin Panel Maintenance</span>
                <input type="checkbox" checked={maint.adminMaintenance ?? false} onChange={(e) => { setMaint((p) => ({ ...p, adminMaintenance: e.target.checked })); setDirty(true); }} className="accent-[#831843]" />
              </label>
              <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                <span className="font-bold">Allow Super Admin / Founder Access</span>
                <input type="checkbox" checked={maint.allowedAdminAccess ?? true} onChange={(e) => { setMaint((p) => ({ ...p, allowedAdminAccess: e.target.checked })); setDirty(true); }} className="accent-[#831843]" />
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Maintenance Title</label>
                <input value={maint.maintenanceTitle || ''} onChange={(e) => { setMaint((p) => ({ ...p, maintenanceTitle: e.target.value })); setDirty(true); }} placeholder="ALVINA — Scheduled Maintenance" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none" />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Bypass Allowed IPs (comma-separated)</label>
                <input value={maint.allowedIps || ''} onChange={(e) => { setMaint((p) => ({ ...p, allowedIps: e.target.value })); setDirty(true); }} placeholder="127.0.0.1, 103.x.x.x" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[var(--admin-text-muted)] mb-1">Customer Maintenance Notice Message</label>
                <textarea rows={2} value={maint.maintenanceMessage || ''} onChange={(e) => { setMaint((p) => ({ ...p, maintenanceMessage: e.target.value })); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none" />
              </div>
            </div>
          </div>

          {(maint.maintenanceHistory || []).length > 0 && (
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <div className="font-bold">Execution History</div>
              {maint.maintenanceHistory!.slice(0, 12).map((h) => (
                <div key={h.id} className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex justify-between">
                  <span><b>{h.action}</b> — {h.details}</span>
                  <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">{h.actor} · {new Date(h.timestamp).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </SettingsPanelShell>
  );
};
