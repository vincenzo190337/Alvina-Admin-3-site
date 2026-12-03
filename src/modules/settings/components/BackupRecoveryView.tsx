import React, { useEffect, useState } from 'react';
import {
  BackupAuditLogEntry,
  BackupRecord,
  Language,
  RestorePrecheckReport,
  StorageTargetSummary,
  SystemConfig,
} from '../../../types';
import { SettingsPanelShell } from './SettingsPanelShell';
import { SettingsServerState, settingsApiService } from '../../../services/api/settingsService';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  HardDrive,
  History,
  Lock,
  Pin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

interface BackupRecoveryViewProps {
  config: SystemConfig;
  userRole?: string;
  userName?: string;
  onSaveConfig: (updated: SystemConfig, summary?: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  lang?: Language;
}

type BackupTab = 'create_export' | 'schedule_history' | 'restore_danger';

const TABS: { id: BackupTab; label: string }[] = [
  { id: 'create_export', label: 'Create & Export' },
  { id: 'schedule_history', label: 'Schedule & History' },
  { id: 'restore_danger', label: 'Restore & Danger Zone' },
];

const SANITIZED_DATASETS = [
  { id: 'orders', label: 'Orders (All / Filtered)' },
  { id: 'manual_orders', label: 'Manual Orders' },
  { id: 'website_orders', label: 'Website Orders' },
  { id: 'pos_sales', label: 'Showroom / POS Sales' },
  { id: 'preorders', label: 'Pre-Orders' },
  { id: 'returns_refunds', label: 'Returns & Refunds' },
  { id: 'exchanges', label: 'Exchanges' },
  { id: 'products', label: 'Products & Dress Catalog' },
  { id: 'stock_inventory', label: 'Inventory & Stock Movements' },
  { id: 'customers', label: 'Customers CRM (Secrets Stripped)' },
  { id: 'beauty_bookings', label: 'Beauty Parlour Bookings' },
  { id: 'beauty_services', label: 'Beauty Parlour Services & Packages' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'income', label: 'Income' },
  { id: 'transactions', label: 'Financial Transactions' },
  { id: 'settlements', label: 'Courier COD Settlements' },
  { id: 'staff', label: 'Staff & HR Directory (Passwords Stripped)' },
  { id: 'attendance', label: 'Staff Attendance' },
  { id: 'payroll', label: 'Payroll Records' },
  { id: 'coupons', label: 'Promo Codes & Discounts' },
  { id: 'campaigns', label: 'Marketing Campaigns' },
  { id: 'suppliers', label: 'Suppliers & Purchase Orders' },
  { id: 'warehouses', label: 'Warehouses & Branches' },
  { id: 'reports_summary', label: 'Business Summary Report' },
  { id: 'full_sanitized', label: 'Combined Business Export (Sanitized)' },
];

const BACKUP_SCOPE_MODULES = ['orders', 'products', 'customers', 'finance', 'beauty_parlour', 'hr_staff', 'marketing', 'settings'];

export const BackupRecoveryView: React.FC<BackupRecoveryViewProps> = ({
  config,
  userRole = 'Admin',
  onSaveConfig,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const isFounder = userRole === 'Founder';
  const isPrivileged = userRole === 'Founder' || userRole === 'Super Admin';

  const [tab, setTab] = useState<BackupTab>('create_export');
  const [sched, setSched] = useState<NonNullable<SystemConfig['backupScheduleConfig']>>(() => ({
    ...(config.backupScheduleConfig || {}),
  }));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  // Server state
  const [serverState, setServerState] = useState<SettingsServerState | null>(null);
  const [loadingState, setLoadingState] = useState(false);

  // Create Backup form
  const [backupName, setBackupName] = useState('ALVINA Manual Encrypted Snapshot');
  const [backupType, setBackupType] = useState<'Full System' | 'Database Only' | 'Module Export'>('Full System');
  const [scopeModules, setScopeModules] = useState<string[]>(['orders', 'products', 'customers', 'finance']);
  const [storageTarget, setStorageTarget] = useState<string>(config.backupScheduleConfig?.storageTargetType || 'private_server');
  const [creatingBackup, setCreatingBackup] = useState(false);

  // Sanitized Export form
  const [exportDataset, setExportDataset] = useState('orders');
  const [exportFormat, setExportFormat] = useState<'CSV' | 'Excel' | 'JSON'>('CSV');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [exportPreview, setExportPreview] = useState<{ filename: string; content: string; rowCount: number } | null>(null);
  const [exporting, setExporting] = useState(false);

  // Storage target credential modal
  const [targetModal, setTargetModal] = useState<StorageTargetSummary | null>(null);
  const [targetEndpoint, setTargetEndpoint] = useState('');
  const [targetRegion, setTargetRegion] = useState('ap-southeast-1');
  const [targetAccessKey, setTargetAccessKey] = useState('');
  const [targetSecretKey, setTargetSecretKey] = useState('');
  const [targetEnabled, setTargetEnabled] = useState(true);

  // Restore & Precheck state
  const [selectedBackupId, setSelectedBackupId] = useState<string>('');
  const [uploadedPayload, setUploadedPayload] = useState<Record<string, any> | null>(null);
  const [precheckReport, setPrecheckReport] = useState<RestorePrecheckReport | null>(null);
  const [prodRestoreModal, setProdRestoreModal] = useState(false);
  const [restoreScope, setRestoreScope] = useState<'full' | 'database' | 'selective'>('database');
  const [restorePassword, setRestorePassword] = useState('');
  const [restore2FA, setRestore2FA] = useState('');
  const [restoreReason, setRestoreReason] = useState('');
  const [restorePhrase, setRestorePhrase] = useState('');
  const [restoring, setRestoring] = useState(false);
  const [testRestoreResult, setTestRestoreResult] = useState<string | null>(null);

  // Founder Danger Zone state
  const [dzAction, setDzAction] = useState<'delete_selected' | 'reset_module' | 'full_system_reset' | 'permanent_delete'>('reset_module');
  const [dzTargets, setDzTargets] = useState<string[]>(['logs']);
  const [dzImpact, setDzImpact] = useState<{
    impact: Record<string, number>;
    totalAffectedRows: number;
    involvesAccounting: boolean;
    accountingPolicyNote: string;
  } | null>(null);
  const [dzModalOpen, setDzModalOpen] = useState(false);
  const [dzPassword, setDzPassword] = useState('');
  const [dz2FA, setDz2FA] = useState('');
  const [dzReason, setDzReason] = useState('');
  const [dzPhrase, setDzPhrase] = useState('');
  const [dzAckAccounting, setDzAckAccounting] = useState(false);
  const [dzExecuting, setDzExecuting] = useState(false);

  const loadServerState = async () => {
    setLoadingState(true);
    try {
      const st = await settingsApiService.fetchState();
      setServerState(st);
      if (st.backupRecords.length > 0 && !selectedBackupId) {
        const firstEnc = st.backupRecords.find((r) => r.format === 'AES-256-GCM Bundle');
        if (firstEnc) setSelectedBackupId(firstEnc.id);
      }
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to load backup & audit state');
    } finally {
      setLoadingState(false);
    }
  };

  useEffect(() => {
    loadServerState();
  }, []);

  useEffect(() => {
    setSched({ ...(config.backupScheduleConfig || {}) });
    setDirty(false);
  }, [config]);

  const setField = <K extends keyof typeof sched>(k: K, v: (typeof sched)[K]) => {
    setSched((prev) => ({ ...prev, [k]: v }));
    setDirty(true);
  };

  const handleSaveSchedule = async () => {
    setSaving(true);
    try {
      const res = await settingsApiService.saveSettingsSection(
        { backupScheduleConfig: sched },
        'backup',
        'settings.backup.create',
        'Updated Backup Schedule & Retention Policies'
      );
      onSaveConfig(res.config, 'Updated Backup Schedule & Retention Policies');
      setDirty(false);
      onNotify?.('success', 'Backup schedule & retention settings saved');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to save schedule');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateBackup = async () => {
    setCreatingBackup(true);
    try {
      const res = await settingsApiService.createBackup({
        name: backupName.trim() || 'Manual Backup',
        type: backupType,
        scopeModules: backupType === 'Module Export' ? scopeModules : undefined,
        retentionCategory: 'manual',
        storageTarget,
        maskPhones: Boolean(config.securityPolicy?.maskSensitivePhones),
      });
      onNotify?.('success', `Encrypted AES-256-GCM backup created & verified (${res.record.id})`);
      setSelectedBackupId(res.record.id);
      await loadServerState();
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to create encrypted backup');
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleRunSanitizedExport = async (downloadImmediately: boolean) => {
    setExporting(true);
    try {
      const res = await settingsApiService.exportSanitized({
        dataset: exportDataset,
        format: exportFormat,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        category: catFilter || undefined,
        status: statusFilter || undefined,
      });
      setExportPreview({ filename: res.filename, content: res.content, rowCount: res.rowCount });
      if (downloadImmediately) {
        const blob = new Blob([res.content], { type: res.contentType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = res.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
      onNotify?.('success', `Exported ${res.rowCount} sanitized rows (${res.filename})`);
      await loadServerState();
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Sanitized export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleRunPrecheck = async () => {
    try {
      const res = await settingsApiService.restorePrecheck({
        backupId: uploadedPayload ? undefined : selectedBackupId,
        uploadedPayload: uploadedPayload || undefined,
      });
      setPrecheckReport(res.report);
      onNotify?.(res.report.compatible ? 'success' : 'warning', 'Restore pre-check completed');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Restore pre-check failed');
    }
  };

  const handleTestRestore = async () => {
    setRestoring(true);
    setTestRestoreResult(null);
    try {
      const res = await settingsApiService.executeRestore({
        backupId: uploadedPayload ? undefined : selectedBackupId,
        uploadedPayload: uploadedPayload || undefined,
        mode: 'test',
        scope: restoreScope,
      });
      setTestRestoreResult(
        `Isolated Sandbox Test Passed — Verified Collections: ${res.collectionsCount}, Total Simulated Rows: ${res.totalRecordsInSnapshot}. Live productionModified = ${String(res.productionModified)}`
      );
      onNotify?.('success', 'Isolated sandbox restore test succeeded (live DB untouched)');
      await loadServerState();
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Sandbox test restore failed');
    } finally {
      setRestoring(false);
    }
  };

  const handleProductionRestore = async () => {
    setRestoring(true);
    try {
      const res = await settingsApiService.executeRestore({
        backupId: uploadedPayload ? undefined : selectedBackupId,
        uploadedPayload: uploadedPayload || undefined,
        mode: 'production',
        scope: restoreScope,
        password: restorePassword,
        twoFactorCode: restore2FA || undefined,
        reason: restoreReason,
        confirmationText: restorePhrase,
      });
      setProdRestoreModal(false);
      setRestorePassword('');
      setRestore2FA('');
      setRestoreReason('');
      setRestorePhrase('');
      onNotify?.('success', `Production restore completed! Pinned Safety Backup created: ${res.safetyBackupId}`);
      await loadServerState();
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Production restore rejected');
    } finally {
      setRestoring(false);
    }
  };

  const handlePreviewDangerZone = async () => {
    try {
      const res = await settingsApiService.previewDangerZone({
        actionType: dzAction,
        targets: dzTargets,
      });
      setDzImpact(res);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Impact preview failed');
    }
  };

  const handleExecuteDangerZone = async () => {
    setDzExecuting(true);
    try {
      const res = await settingsApiService.executeDangerZone({
        actionType: dzAction,
        targets: dzTargets,
        password: dzPassword,
        twoFactorCode: dz2FA || undefined,
        reason: dzReason,
        confirmationText: dzPhrase,
        acknowledgeAccountingRetention: dzAckAccounting,
      });
      setDzModalOpen(false);
      setDzPassword('');
      setDz2FA('');
      setDzReason('');
      setDzPhrase('');
      onNotify?.('success', `Cleared ${res.clearedRecords} records. Safety Backup saved: ${res.safetyBackupId}`);
      await loadServerState();
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Danger Zone execution blocked');
    } finally {
      setDzExecuting(false);
    }
  };

  const backupRecords: BackupRecord[] = serverState?.backupRecords || [];
  const backupAuditLogs: BackupAuditLogEntry[] = serverState?.backupAuditLogs || [];
  const storageTargets: StorageTargetSummary[] = serverState?.storageTargets || [];
  const storageUsage = serverState?.storageUsage;

  return (
    <SettingsPanelShell
      title={isBn ? 'ব্যাকআপ ও রিকভারি (এনক্রিপ্টেড)' : 'Backup & Recovery'}
      subtitle={
        isBn
          ? 'AES-256-GCM এনক্রিপ্টেড ব্যাকআপ, স্যানিটাইজড এক্সপোর্ট, রিটেনশন শিডিউল, প্রি-চেক স্যান্ডবক্স এবং ফাউন্ডার ডেঞ্জার জোন'
          : 'AES-256-GCM encrypted snapshots, secret-free sanitized exports, scheduled retention, verified restore, and Founder-only Danger Zone'
      }
      icon={<Database className="w-5 h-5 text-[#831843]" />}
      lang={lang}
      tabs={TABS}
      activeTab={tab}
      onTabChange={(id) => setTab(id as BackupTab)}
      hasUnsavedChanges={dirty}
      isSaving={saving}
      onSave={handleSaveSchedule}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="backup"
      headerActions={
        <button
          type="button"
          onClick={loadServerState}
          disabled={loadingState}
          className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingState ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      }
    >
      {/* Storage Target Credential Modal */}
      {targetModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setTargetModal(null)}>
          <div className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 shadow-2xl space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{targetModal.label} Configuration</h3>
              <button type="button" onClick={() => setTargetModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-[11px] text-[var(--admin-text-muted)]">Credentials are AES-256-GCM encrypted on the server and never returned in plaintext.</p>
            <input
              value={targetEndpoint}
              onChange={(e) => setTargetEndpoint(e.target.value)}
              placeholder="Bucket / Endpoint / SFTP Host"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] outline-none"
            />
            <input
              value={targetRegion}
              onChange={(e) => setTargetRegion(e.target.value)}
              placeholder="Region (e.g. ap-southeast-1)"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] outline-none"
            />
            <input
              value={targetAccessKey}
              onChange={(e) => setTargetAccessKey(e.target.value)}
              placeholder="Access Key / Username (leave blank to keep existing)"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono outline-none"
            />
            <input
              type="password"
              value={targetSecretKey}
              onChange={(e) => setTargetSecretKey(e.target.value)}
              placeholder="Secret Key / Password"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono outline-none"
            />
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={targetEnabled} onChange={(e) => setTargetEnabled(e.target.checked)} className="accent-[#831843]" />
              <span>Enable Storage Target</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await settingsApiService.saveStorageTarget({
                      type: targetModal.type,
                      endpointOrBucket: targetEndpoint,
                      region: targetRegion,
                      accessKey: targetAccessKey || undefined,
                      secretKey: targetSecretKey || undefined,
                      enabled: targetEnabled,
                      testOnly: true,
                    });
                    onNotify?.('success', `${targetModal.label} connection check saved & tested`);
                    setTargetModal(null);
                    await loadServerState();
                  } catch (err: any) {
                    onNotify?.('error', err?.message || 'Target save failed');
                  }
                }}
                className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer"
              >
                Test &amp; Save Target
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Production Restore Guarded Modal */}
      {prodRestoreModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setProdRestoreModal(false)}>
          <div className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-rose-500/40 p-5 shadow-2xl space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between text-rose-500">
              <h3 className="text-sm font-bold flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Confirm Production Restore</h3>
              <button type="button" onClick={() => setProdRestoreModal(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              A verified pinned Pre-Restore Safety Backup will be automatically created and maintenance mode enabled during replacement.
            </p>
            <input
              type="password"
              value={restorePassword}
              onChange={(e) => setRestorePassword(e.target.value)}
              placeholder="Confirm your Admin/Founder Password *"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] outline-none"
            />
            <input
              value={restore2FA}
              onChange={(e) => setRestore2FA(e.target.value)}
              placeholder="6-Digit 2FA Code (required if 2FA enabled)"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono outline-none"
            />
            <input
              value={restoreReason}
              onChange={(e) => setRestoreReason(e.target.value)}
              placeholder="Audit Reason (min 6 chars) *"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] outline-none"
            />
            <input
              value={restorePhrase}
              onChange={(e) => setRestorePhrase(e.target.value)}
              placeholder='Type "RESTORE PRODUCTION" exactly *'
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-rose-500/40 font-mono outline-none"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setProdRestoreModal(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button
                type="button"
                disabled={restoring || restorePhrase !== 'RESTORE PRODUCTION'}
                onClick={handleProductionRestore}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white keep-white font-bold disabled:opacity-50 cursor-pointer"
              >
                {restoring ? 'Restoring...' : 'Execute Production Restore'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Founder Danger Zone Guarded Modal */}
      {dzModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setDzModalOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-rose-600 p-5 shadow-2xl space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between text-rose-500">
              <h3 className="text-sm font-bold flex items-center gap-2"><ShieldAlert className="w-4 h-4" /> Founder Danger Zone Execution</h3>
              <button type="button" onClick={() => setDzModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              Auto Pre-DangerZone Safety Backup will be saved before executing <b>{dzAction}</b> on [{dzTargets.join(', ')}].
            </p>
            {dzImpact?.involvesAccounting && (
              <label className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 cursor-pointer text-[11px]">
                <input
                  type="checkbox"
                  checked={dzAckAccounting}
                  onChange={(e) => setDzAckAccounting(e.target.checked)}
                  className="accent-rose-600 mt-0.5"
                />
                <span>{dzImpact.accountingPolicyNote} I confirm &amp; take responsibility.</span>
              </label>
            )}
            <input
              type="password"
              value={dzPassword}
              onChange={(e) => setDzPassword(e.target.value)}
              placeholder="Founder Password *"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] outline-none"
            />
            <input
              value={dz2FA}
              onChange={(e) => setDz2FA(e.target.value)}
              placeholder="6-Digit 2FA Code (if enabled)"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono outline-none"
            />
            <input
              value={dzReason}
              onChange={(e) => setDzReason(e.target.value)}
              placeholder="Mandatory Audit Reason (min 8 chars) *"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] outline-none"
            />
            <input
              value={dzPhrase}
              onChange={(e) => setDzPhrase(e.target.value)}
              placeholder='Type "FOUNDER CONFIRM DELETE" exactly *'
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-rose-500/40 font-mono outline-none"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDzModalOpen(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button
                type="button"
                disabled={dzExecuting || dzPhrase !== 'FOUNDER CONFIRM DELETE' || (dzImpact?.involvesAccounting && !dzAckAccounting)}
                onClick={handleExecuteDangerZone}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white keep-white font-bold disabled:opacity-50 cursor-pointer"
              >
                {dzExecuting ? 'Executing...' : 'Confirm & Wipe Selected'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: CREATE & EXPORT */}
      {tab === 'create_export' && (
        <div className="space-y-5 text-xs">
          {/* Encrypted Backup Generator */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#831843]" />
                  <span>Create Encrypted Server Backup (AES-256-GCM)</span>
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  Stored securely inside private non-public storage with SHA-256 checksum &amp; automatic integrity verification.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-mono text-[11px] font-bold">
                Targets: RPO {sched.rpoTargetMinutes ?? 15}m · RTO {sched.rtoTargetMinutes ?? 30}m (Operational Target)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Snapshot Label</label>
                <input
                  value={backupName}
                  onChange={(e) => setBackupName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Backup Type</label>
                <select
                  value={backupType}
                  onChange={(e) => setBackupType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                >
                  <option value="Full System">Full System Snapshot (Sanitized Secrets)</option>
                  <option value="Database Only">Database Collections Only</option>
                  <option value="Module Export">Selective Modules</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Storage Target</label>
                <select
                  value={storageTarget}
                  onChange={(e) => setStorageTarget(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                >
                  <option value="private_server">Server Private Encrypted Vault</option>
                  {storageTargets.filter((t) => t.type !== 'private_server').map((t) => (
                    <option key={t.type} value={t.type}>
                      {t.label} {t.hasCredentials ? '(Configured)' : '(Not Configured)'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {backupType === 'Module Export' && (
              <div className="flex flex-wrap gap-2">
                {BACKUP_SCOPE_MODULES.map((mod) => {
                  const active = scopeModules.includes(mod);
                  return (
                    <button
                      key={mod}
                      type="button"
                      onClick={() =>
                        setScopeModules((prev) => (active ? prev.filter((m) => m !== mod) : [...prev, mod]))
                      }
                      className={`px-3 py-1 rounded-lg border font-semibold cursor-pointer ${
                        active
                          ? 'bg-[#831843] text-white border-[#831843] keep-white'
                          : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'
                      }`}
                    >
                      {mod}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              disabled={creatingBackup}
              onClick={handleCreateBackup}
              className="px-4 py-2.5 rounded-xl bg-[#831843] text-white keep-white font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{creatingBackup ? 'Encrypting & Verifying...' : 'Create Encrypted Backup Now'}</span>
            </button>
          </div>

          {/* Sanitized Data Exporter (25+ Datasets) */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[#831843]" />
              <span>Sanitized Data Export (25 Datasets — Passwords, Hashes, Tokens &amp; API Keys Stripped)</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
              <div className="md:col-span-2">
                <label className="block text-[var(--admin-text-muted)] mb-1">Dataset</label>
                <select
                  value={exportDataset}
                  onChange={(e) => setExportDataset(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                >
                  {SANITIZED_DATASETS.map((ds) => (
                    <option key={ds.id} value={ds.id}>
                      {ds.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Format</label>
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                >
                  <option value="CSV">CSV (.csv)</option>
                  <option value="Excel">Excel (.xls)</option>
                  <option value="JSON">Sanitized JSON (.json)</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">From Date</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">To Date</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Category Filter</label>
                <input
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  placeholder="Dress / Skincare / Beauty"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Status Filter</label>
                <input
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  placeholder="Delivered / Active / Paid"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={() => handleRunSanitizedExport(false)}
                className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer"
              >
                Preview Before Export
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={() => handleRunSanitizedExport(true)}
                className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export &amp; Download</span>
              </button>
            </div>
            {exportPreview && (
              <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1.5">
                <div className="font-bold flex justify-between">
                  <span>{exportPreview.filename} ({exportPreview.rowCount} rows)</span>
                  <button type="button" onClick={() => setExportPreview(null)} className="text-rose-500 cursor-pointer">Close Preview</button>
                </div>
                <pre className="text-[11px] font-mono max-h-48 overflow-auto whitespace-pre-wrap text-[var(--admin-text-muted)]">
                  {exportPreview.content.slice(0, 3500)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SCHEDULE, STORAGE QUOTA & DB BACKUP HISTORY */}
      {tab === 'schedule_history' && (
        <div className="space-y-5 text-xs">
          {/* Storage Quota Meter */}
          {storageUsage && (
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-sm flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-[#831843]" />
                  <span>Private Vault Storage Quota ({storageUsage.usedLabel} / {storageUsage.quotaLabel})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                      storageUsage.thresholdLevel === 'ok'
                        ? 'bg-emerald-500/20 text-emerald-500'
                        : storageUsage.thresholdLevel === 'warning_80'
                        ? 'bg-amber-500/20 text-amber-500'
                        : 'bg-rose-500/20 text-rose-500'
                    }`}
                  >
                    {storageUsage.percentUsed}% ({storageUsage.thresholdLevel})
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await settingsApiService.cleanupRetentionNow();
                      onNotify?.('info', `Retention cleanup completed. Removed ${res.deletedCount} expired archives.`);
                      await loadServerState();
                    }}
                    className="px-3 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer"
                  >
                    Cleanup Now
                  </button>
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[var(--admin-surface)] overflow-hidden border border-[var(--admin-border)]">
                <div
                  className={`h-full transition-all ${
                    storageUsage.percentUsed >= 90 ? 'bg-rose-500' : storageUsage.percentUsed >= 80 ? 'bg-amber-500' : 'bg-[#831843]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, storageUsage.percentUsed))}%` }}
                />
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)]">
                Thresholds: 80% Warning Alert · 90% Critical Admin Alert · 95% Auto-Cleanup Expired Unpinned Archives · 100% Block Unpinned Writes.
              </div>
            </div>
          )}

          {/* Automated Schedules & Retention */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold">Automated Schedules &amp; 14d / 8w / 12m Retention</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                <label className="flex items-center justify-between font-bold cursor-pointer">
                  <span>Daily Backup</span>
                  <input type="checkbox" checked={sched.autoDailyBackup ?? true} onChange={(e) => setField('autoDailyBackup', e.target.checked)} className="accent-[#831843]" />
                </label>
                <input value={sched.dailyBackupTime || '02:00'} onChange={(e) => setField('dailyBackupTime', e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono outline-none" />
                <div className="text-[11px] text-[var(--admin-text-muted)]">Keep Last (Days): <input type="number" value={sched.retentionCount ?? 14} onChange={(e) => setField('retentionCount', Number(e.target.value))} className="w-16 px-1.5 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono ml-1" /></div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                <label className="flex items-center justify-between font-bold cursor-pointer">
                  <span>Weekly Backup</span>
                  <input type="checkbox" checked={sched.autoWeeklyBackup ?? true} onChange={(e) => setField('autoWeeklyBackup', e.target.checked)} className="accent-[#831843]" />
                </label>
                <input value={sched.weeklyBackupTime || '03:00'} onChange={(e) => setField('weeklyBackupTime', e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono outline-none" />
                <div className="text-[11px] text-[var(--admin-text-muted)]">Keep Last (Weeks): <input type="number" value={sched.weeklyRetentionWeeks ?? 8} onChange={(e) => setField('weeklyRetentionWeeks', Number(e.target.value))} className="w-16 px-1.5 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono ml-1" /></div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                <label className="flex items-center justify-between font-bold cursor-pointer">
                  <span>Monthly Backup</span>
                  <input type="checkbox" checked={sched.autoMonthlyBackup ?? true} onChange={(e) => setField('autoMonthlyBackup', e.target.checked)} className="accent-[#831843]" />
                </label>
                <input value={sched.monthlyBackupTime || '04:00'} onChange={(e) => setField('monthlyBackupTime', e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono outline-none" />
                <div className="text-[11px] text-[var(--admin-text-muted)]">Keep Last (Months): <input type="number" value={sched.monthlyRetentionMonths ?? 12} onChange={(e) => setField('monthlyRetentionMonths', Number(e.target.value))} className="w-16 px-1.5 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono ml-1" /></div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Retry Attempts on Failure</label>
                <input type="number" value={sched.retryAttempts ?? 3} onChange={(e) => setField('retryAttempts', Number(e.target.value))} className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none" />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">RPO Operational Target (Min)</label>
                <input type="number" value={sched.rpoTargetMinutes ?? 15} onChange={(e) => setField('rpoTargetMinutes', Number(e.target.value))} className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none" />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">RTO Operational Target (Min)</label>
                <input type="number" value={sched.rtoTargetMinutes ?? 30} onChange={(e) => setField('rtoTargetMinutes', Number(e.target.value))} className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none" />
              </div>
            </div>
          </div>

          {/* Remote & Local Storage Targets */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <h3 className="text-sm font-bold">Backup Storage Destinations</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {storageTargets.map((t) => (
                <div key={t.type} className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col justify-between gap-2">
                  <div>
                    <div className="font-bold flex items-center justify-between">
                      <span>{t.label}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${t.enabled ? 'bg-emerald-500/20 text-emerald-500' : 'bg-slate-500/20 text-slate-400'}`}>
                        {t.enabled ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[var(--admin-text-muted)] mt-1 truncate">{t.endpointOrBucket || 'Unconfigured'}</div>
                  </div>
                  {t.type !== 'private_server' && (
                    <button
                      type="button"
                      onClick={() => {
                        setTargetModal(t);
                        setTargetEndpoint(t.endpointOrBucket || '');
                        setTargetRegion(t.region || 'ap-southeast-1');
                        setTargetEnabled(t.enabled);
                        setTargetAccessKey('');
                        setTargetSecretKey('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold text-left cursor-pointer"
                    >
                      Configure Encrypted Credentials
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Real Database-Backed History Table */}
          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
            <div className="p-4 border-b border-[var(--admin-border)] font-bold text-sm">
              Backup &amp; Export Ledger ({backupRecords.length})
            </div>
            {backupRecords.length === 0 ? (
              <div className="p-8 text-center text-[var(--admin-text-muted)]">
                No manual backups logged in this session yet
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold text-[var(--admin-text-muted)]">
                  <tr>
                    <th className="p-3">ID &amp; Name</th>
                    <th className="p-3">Type &amp; Format</th>
                    <th className="p-3">Size &amp; Checksum</th>
                    <th className="p-3">Verification</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {backupRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3">
                        <div className="font-bold">{rec.name} {rec.pinned && <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 text-[10px]">PINNED</span>}</div>
                        <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{rec.id} · {new Date(rec.createdAt).toLocaleString()} · {rec.createdBy}</div>
                      </td>
                      <td className="p-3">
                        <div>{rec.type}</div>
                        <div className="text-[10px] text-[var(--admin-text-muted)]">{rec.encryptionStatus}</div>
                      </td>
                      <td className="p-3 font-mono">
                        <div>{rec.sizeLabel}</div>
                        <div className="text-[10px] text-[var(--admin-text-muted)]">{rec.checksumSha256.slice(0, 12)}...</div>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${rec.verificationStatus === 'Verified' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-rose-500/20 text-rose-500'}`}>
                          {rec.verificationStatus}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1.5">
                          {rec.format === 'AES-256-GCM Bundle' && (
                            <>
                              <button
                                type="button"
                                onClick={() => settingsApiService.verifyBackup(rec.id).then((r) => { onNotify?.(r.verified ? 'success' : 'error', r.detail); loadServerState(); })}
                                className="px-2 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
                              >
                                Verify
                              </button>
                              <button
                                type="button"
                                onClick={() => settingsApiService.pinBackup(rec.id, !rec.pinned).then(() => loadServerState())}
                                className="px-2 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Pin className="w-3 h-3" />
                                <span>{rec.pinned ? 'Unpin' : 'Pin'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => settingsApiService.downloadArchive(rec.id).catch((e) => onNotify?.('error', e.message))}
                                className="px-2 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3 h-3" />
                                <span>JSON</span>
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => settingsApiService.deleteBackup(rec.id).then(() => { onNotify?.('info', 'Backup deleted'); loadServerState(); }).catch((e) => onNotify?.('error', e.message))}
                            className="p-1 rounded text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                            title="Delete Archive"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: RESTORE & FOUNDER-ONLY DANGER ZONE */}
      {tab === 'restore_danger' && (
        <div className="space-y-5 text-xs">
          {/* Restore Verification & Execution */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#831843]" />
              <span>Verified Restore &amp; Isolated Sandbox Dry-Run</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Select Server Vault Backup</label>
                <select
                  value={selectedBackupId}
                  onChange={(e) => {
                    setSelectedBackupId(e.target.value);
                    setUploadedPayload(null);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                >
                  <option value="">-- Select Backup Archive --</option>
                  {backupRecords
                    .filter((b) => b.format === 'AES-256-GCM Bundle')
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.id} — {b.name} ({b.sizeLabel})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Restore Scope</label>
                <select
                  value={restoreScope}
                  onChange={(e) => setRestoreScope(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                >
                  <option value="database">Database Collections</option>
                  <option value="selective">Selective Modules</option>
                  <option value="full" disabled={!isPrivileged}>Full System (Founder / Super Admin Only)</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Or Upload JSON Snapshot</label>
                <label className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] inline-flex items-center gap-2 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#831843]" />
                  <span>{uploadedPayload ? 'Uploaded JSON Loaded' : 'Choose .json File'}</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        try {
                          const parsed = JSON.parse(String(reader.result || '{}'));
                          setUploadedPayload(parsed);
                          onNotify?.('info', `Loaded "${f.name}" for pre-check`);
                        } catch {
                          onNotify?.('error', 'Invalid JSON snapshot file');
                        }
                      };
                      reader.readAsText(f);
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleRunPrecheck} className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer">
                1. Run Pre-Check Report
              </button>
              <button type="button" disabled={restoring} onClick={handleTestRestore} className="px-3.5 py-2 rounded-xl bg-sky-600 text-white keep-white font-bold cursor-pointer">
                2. Test Restore (Isolated Sandbox)
              </button>
              <button type="button" onClick={() => setProdRestoreModal(true)} className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer">
                3. Production Restore (Guarded)
              </button>
            </div>

            {precheckReport && (
              <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                <div className="font-bold">Pre-Check Result: {precheckReport.compatible ? 'PASSED' : 'FAILED'}</div>
                {precheckReport.checks.map((c) => (
                  <div key={c.name} className="flex items-center justify-between text-[11px]">
                    <span>{c.name} — {c.detail}</span>
                    <span className={c.passed ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold'}>{c.passed ? 'OK' : 'FAIL'}</span>
                  </div>
                ))}
              </div>
            )}

            {testRestoreResult && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 font-semibold">
                {testRestoreResult}
              </div>
            )}
          </div>

          {/* FOUNDER-ONLY DANGER ZONE */}
          <div className="p-5 rounded-2xl bg-rose-500/5 border border-rose-500/35 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-rose-500 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4" />
                  <span>Danger Zone — Founder Only</span>
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  Permanent deletion or module resets strictly require the Founder role, password re-entry, 2FA (if enabled), audit reason, and an automatic safety backup.
                </p>
              </div>
              <span className={`px-2.5 py-1 rounded-lg font-bold ${isFounder ? 'bg-emerald-500/20 text-emerald-500' : 'bg-rose-500/20 text-rose-500'}`}>
                Current Role: {userRole}
              </span>
            </div>

            {!isFounder ? (
              <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-rose-500/30 text-rose-400 font-semibold">
                Restricted Access: Only the <b>Founder</b> account can preview or execute destructive Danger Zone actions. Server rejects all non-Founder requests with HTTP 403.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Action Scope</label>
                    <select
                      value={dzAction}
                      onChange={(e) => setDzAction(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                    >
                      <option value="reset_module">Reset Selected Module Data</option>
                      <option value="delete_selected">Delete Selected Datasets</option>
                      <option value="full_system_reset">Reset Non-Critical System Operational Data</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Target Datasets</label>
                    <div className="flex flex-wrap gap-1.5">
                      {['logs', 'orders', 'products', 'customers', 'finance', 'beauty_parlour', 'pos', 'all_operational'].map((t) => {
                        const active = dzTargets.includes(t);
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setDzTargets((prev) => (active ? prev.filter((x) => x !== t) : [...prev, t]))}
                            className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                              active ? 'bg-rose-600 text-white border-rose-600 keep-white' : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'
                            }`}
                          >
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={handlePreviewDangerZone} className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer">
                    Preview Exact Impact Count
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await handlePreviewDangerZone();
                      setDzModalOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-rose-600 text-white keep-white font-bold cursor-pointer"
                  >
                    Open Founder Execution Guard
                  </button>
                </div>

                {dzImpact && (
                  <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1">
                    <div className="font-bold">Impact Summary — Total Affected Rows: {dzImpact.totalAffectedRows}</div>
                    <div className="flex flex-wrap gap-3 text-[11px] font-mono">
                      {Object.entries(dzImpact.impact).map(([k, v]) => (
                        <span key={k}>{k}: {v}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Tamper-Resistant Backup & Danger Audit Log */}
          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
            <div className="p-4 border-b border-[var(--admin-border)] font-bold text-sm flex items-center gap-2">
              <History className="w-4 h-4 text-[#831843]" />
              <span>Append-Only Backup, Restore &amp; Danger Zone Audit Log ({backupAuditLogs.length})</span>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold text-[var(--admin-text-muted)]">
                <tr>
                  <th className="p-3">Time &amp; Actor</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Records / Reference</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {backupAuditLogs.length === 0 ? (
                  <tr><td colSpan={4} className="p-6 text-center text-[var(--admin-text-muted)]">No audit events recorded yet.</td></tr>
                ) : (
                  backupAuditLogs.slice(0, 30).map((log) => (
                    <tr key={log.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3">
                        <div className="font-bold">{log.userName} ({log.role})</div>
                        <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{new Date(log.timestamp).toLocaleString()} · {log.ipAddress}</div>
                      </td>
                      <td className="p-3">
                        <div className="font-semibold">{log.action}</div>
                        {log.reason && <div className="text-[11px] text-[var(--admin-text-muted)]">{log.reason}</div>}
                      </td>
                      <td className="p-3 font-mono text-[11px]">{log.affectedRecords || log.backupId || '—'}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${log.operationStatus === 'Success' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-rose-500/20 text-rose-500'}`}>
                          {log.operationStatus}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};
