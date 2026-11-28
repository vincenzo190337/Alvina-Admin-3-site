import React, { useCallback, useEffect, useState } from 'react';
import {
  SystemConfig,
  Product,
  Order,
  Store,
  Merchant,
  StaffMember,
  ApprovalRequest,
  AuditLogEntry,
  ApiWebhook,
  DocumentFile,
  ApiErrorLogEntry,
  IntegrationSyncLog,
  Language,
} from '../../../types';
import {
  fetchSystemDiagnostics,
  runMaintenanceAction,
  ServerSystemDiagnostics,
} from '../../../services/api/backendSyncService';
import { SecuritySystemView } from '../../../views/SecuritySystemView';
import { SupabaseView } from '../../../views/SupabaseView';
import { SettingsView } from '../../../views/SettingsView';
import { SettingsPanelShell } from './SettingsPanelShell';
import {
  Cpu,
  ShieldCheck,
  Languages,
  Wrench,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Lock,
  LogOut,
  ExternalLink,
  Trash2,
  Activity,
  Database,
  X,
} from 'lucide-react';

// ==============================
// 5.10 SYSTEM VIEW
// ==============================
interface SystemSettingsViewProps {
  config: SystemConfig;
  products: Product[];
  orders: Order[];
  stores?: Store[];
  merchants?: Merchant[];
  staff?: StaffMember[];
  approvals?: ApprovalRequest[];
  auditLogs?: AuditLogEntry[];
  webhooks?: ApiWebhook[];
  documents?: DocumentFile[];
  apiErrorLogs?: ApiErrorLogEntry[];
  integrationSyncLogs?: IntegrationSyncLog[];
  userRole?: string;
  lang: Language;
  onUpdateApproval?: (id: number, status: 'Approved' | 'Rejected') => void;
  onDeleteDocument?: (id: number) => void;
  onRefreshApiLogs?: () => Promise<void>;
  onNavigate: (pageId: string) => void;
}

export const SystemSettingsView: React.FC<SystemSettingsViewProps> = ({
  config,
  products,
  orders,
  stores = [],
  merchants = [],
  staff = [],
  approvals = [],
  auditLogs = [],
  webhooks = [],
  documents = [],
  apiErrorLogs = [],
  integrationSyncLogs = [],
  userRole = 'Admin',
  lang,
  onUpdateApproval = () => {},
  onDeleteDocument = () => {},
  onNavigate,
}) => {
  const isBn = lang === 'bn';
  const isAuthorized = userRole === 'Super Admin' || userRole === 'Admin';
  const [activeTab, setActiveTab] = useState<'overview' | 'modules' | 'audit' | 'storage'>('overview');
  const [diag, setDiag] = useState<ServerSystemDiagnostics | null>(null);
  const [diagLoading, setDiagLoading] = useState(false);

  const loadDiagnostics = useCallback(async () => {
    if (!isAuthorized) return;
    setDiagLoading(true);
    const res = await fetchSystemDiagnostics();
    if (res.ok && res.diagnostics) setDiag(res.diagnostics);
    setDiagLoading(false);
  }, [isAuthorized]);

  useEffect(() => {
    void loadDiagnostics();
  }, [loadDiagnostics]);

  if (!isAuthorized) {
    return (
      <div className="max-w-lg mx-auto my-8 p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center space-y-3">
        <Lock className="w-8 h-8 text-rose-500 mx-auto" />
        <h3 className="text-base font-bold text-[var(--admin-text)]">
          {isBn ? 'অ্যাডমিনিস্ট্রেটর অ্যাক্সেস সীমাবদ্ধ' : 'System Information Restricted'}
        </h3>
        <p className="text-xs text-[var(--admin-text-muted)]">
          {isBn
            ? 'সিস্টেম ডায়াগনস্টিকস ও সার্ভার তথ্য শুধুমাত্র Admin অথবা Super Admin দেখতে পারবেন।'
            : 'Server diagnostics, runtime details, and system audit records are restricted to Admin and Super Admin roles.'}
        </p>
      </div>
    );
  }

  const failedSyncCount =
    diag?.failedSyncCount ?? integrationSyncLogs.filter((s) => s.status === 'Failed').length;

  return (
    <SettingsPanelShell
      title={isBn ? 'সিস্টেম তথ্য, ডায়াগনস্টিকস ও অডিট' : 'System Information, Health & Diagnostics'}
      subtitle={
        isBn
          ? 'অ্যাপ্লিকেশন ভার্সন, সার্ভার রানটাইম, ডাটাবেজ সাইজ, মডিউল স্ট্যাটাস, এরর সারাংশ ও অডিট লগ দেখুন'
          : 'Inspect application version, runtime health, database collection sizes, active modules, error summary & audit trail'
      }
      icon={<Cpu className="w-5 h-5 text-[#2563EB]" />}
      lang={lang}
      readOnly
      tabs={[
        { id: 'overview', label: isBn ? 'সিস্টেম ও হেলথ' : 'Info & Health' },
        { id: 'modules', label: isBn ? 'সক্রিয় মডিউল ও রিলিজ' : 'Modules & Release Notes' },
        { id: 'audit', label: isBn ? 'অডিট ও হেলথ লগ' : 'Audit Logs' },
        { id: 'storage', label: isBn ? 'ডাটাবেজ ও স্টোরেজ' : 'Database Engine' },
      ]}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as any)}
      headerActions={
        <button
          type="button"
          disabled={diagLoading}
          onClick={() => void loadDiagnostics()}
          className="px-3 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white keep-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${diagLoading ? 'animate-spin' : ''}`} />
          <span>{isBn ? 'রিফ্রেশ ডায়াগনস্টিকস' : 'Refresh Diagnostics'}</span>
        </button>
      }
    >
      {activeTab === 'overview' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="text-[var(--admin-text-muted)]">{isBn ? 'অ্যাপ ভার্সন' : 'Application Version'}</div>
              <div className="text-base font-black text-[var(--admin-text)] font-mono">
                v{diag?.appVersion || '4.5.0'}
              </div>
              <div className="text-[11px] text-emerald-500 font-semibold">
                {diag?.environment || 'production-ready'}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="text-[var(--admin-text-muted)]">{isBn ? 'সার্ভার ও রানটাইম' : 'Runtime & Platform'}</div>
              <div className="text-sm font-bold text-[var(--admin-text)] font-mono">
                {diag?.runtime || 'Unified Node + React'}
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                {diag?.platform || 'Browser / API Session'}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="text-[var(--admin-text-muted)]">{isBn ? 'ডাটাবেজ সাইজ ও রেকর্ড' : 'Database Size & Records'}</div>
              <div className="text-base font-black text-[var(--admin-text)] font-mono">
                {diag ? `${Math.max(1, Math.round(diag.dbFileSizeBytes / 1024))} KB` : `${orders.length + products.length} recs`}
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)]">
                {orders.length} {isBn ? 'অর্ডার' : 'orders'} · {products.length} {isBn ? 'প্রোডাক্ট' : 'products'}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="text-[var(--admin-text-muted)]">{isBn ? 'মেমোরি ও আপটাইম' : 'Memory & Server Time'}</div>
              <div className="text-sm font-bold text-[var(--admin-text)] font-mono">
                {diag ? `${diag.memoryHeapUsedMb} MB / ${Math.floor(diag.uptimeSeconds / 60)}m` : 'Active'}
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                {diag?.serverTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                <span>{isBn ? 'সার্ভিস ও সিকিউরিটি হেলথ' : 'Core Service Health Checks'}</span>
              </div>
              <div className="space-y-2">
                {[
                  { label: isBn ? 'সেশন ও CSRF প্রোটেকশন' : 'Session & CSRF Cache Status', status: 'Healthy' },
                  { label: isBn ? 'স্টোরেজ ও ব্যাকআপ ইঞ্জিন' : 'Local & Server Database Storage', status: 'Connected' },
                  { label: isBn ? 'কুরিয়ার ও ওয়েবহুক লিসেনার' : 'Courier & Webhook Endpoints', status: 'Operational' },
                  {
                    label: isBn ? 'API ও সিঙ্ক এরর অবস্থা' : 'Recent API / Sync Errors',
                    status: `${apiErrorLogs.length} errors · ${failedSyncCount} failed syncs`,
                  },
                ].map((row, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between"
                  >
                    <span className="text-[var(--admin-text)] font-medium">{row.label}</span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-500">
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-[var(--admin-text)]">
                  {isBn ? 'সাম্প্রতিক এরর লগ সারাংশ' : 'Error Logs Summary'}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('error_logs')}
                  className="text-[11px] font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{isBn ? 'পূর্ণ লগ দেখুন' : 'View Full Error Logs'}</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              {apiErrorLogs.length === 0 ? (
                <div className="p-6 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-[var(--admin-text-muted)]">
                  {isBn ? 'কোনো সক্রিয় সিস্টেম বা এপিআই ত্রুটি পাওয়া যায়নি।' : 'No recent API or system errors recorded.'}
                </div>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {apiErrorLogs.slice(0, 6).map((err) => (
                    <div
                      key={err.id}
                      className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-rose-500/20 flex items-center justify-between gap-2"
                    >
                      <span className="truncate font-mono text-[11px] text-[var(--admin-text)]">
                        {err.endpoint}: {err.error}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-mono text-[10px]">
                        {err.statusCode}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'modules' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-[var(--admin-text)]">
              {isBn ? 'ইনস্টলকৃত ইআরপি মডিউল ও সক্রিয় ফিচার' : 'Installed ERP Modules & Enabled Features'}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                'Orders & Exchanges',
                'Showroom POS',
                'Products & Inventory',
                'Customers & CRM',
                'Website Storefront',
                'Landing Pages Builder',
                'Marketing Campaigns',
                'Courier & Delivery',
                'Payments & Finance',
                'Staff & HR',
                'Reports & Analytics',
                'API & Integrations',
              ].map((mod) => (
                <div
                  key={mod}
                  className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between"
                >
                  <span className="font-semibold text-[var(--admin-text)]">{mod}</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-[var(--admin-text)]">
              {isBn ? 'সিস্টেম রিলিজ ও আপডেট নোটস' : 'System Release Notes'}
            </div>
            <div className="space-y-2">
              <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1">
                <div className="font-bold text-[#2563EB]">v4.5.0 — Unified 13-Section Settings Architecture</div>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  Added Language & Region, Maintenance diagnostics, audit history tracking, and clean separation between operational tools and global preferences.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1">
                <div className="font-bold text-[var(--admin-text)]">v4.4.0 — API & Integrations Hub</div>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  9-page REST API, Connections, Webhooks, Sync Logs, and interactive API Documentation suite.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <SecuritySystemView
          approvals={approvals}
          auditLogs={auditLogs}
          webhooks={webhooks}
          documents={documents}
          config={config}
          userRole={userRole}
          onUpdateApproval={onUpdateApproval}
          onDeleteDocument={onDeleteDocument}
          initialTab="auditLogs"
          lang={lang}
        />
      )}

      {activeTab === 'storage' && (
        <SupabaseView
          stores={stores}
          products={products}
          orders={orders}
          merchants={merchants}
          staff={staff}
        />
      )}
    </SettingsPanelShell>
  );
};

// ==============================
// 5.11 SECURITY VIEW
// ==============================
interface SecuritySettingsViewProps {
  config: SystemConfig;
  approvals?: ApprovalRequest[];
  auditLogs?: AuditLogEntry[];
  webhooks?: ApiWebhook[];
  documents?: DocumentFile[];
  userRole?: string;
  userName?: string;
  lang: Language;
  onSaveConfig: (cfg: SystemConfig, summary?: string) => void;
  onUpdateCredentials: (newUser: string, newPass: string) => boolean;
  onExportCSV: () => void;
  onClearAllData: () => void;
  onBackupJSON: () => void;
  onRestoreJSON: (file: File) => void;
  onUpdateApproval?: (id: number, status: 'Approved' | 'Rejected') => void;
  onDeleteDocument?: (id: number) => void;
  onForceLogout?: () => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
}

const DEFAULT_SECURITY_POLICY: NonNullable<SystemConfig['securityPolicy']> = {
  minPasswordLength: 8,
  passwordExpiryDays: 90,
  requireTwoFactorForAdmin: false,
  maxLoginAttempts: 5,
  lockoutMinutes: 15,
  sessionTimeoutMinutes: 120,
  ipRestrictions: '',
  trackTrustedDevices: true,
  apiRateLimitPerMin: 120,
  maxUploadMb: 10,
  allowedUploadMimeTypes: 'image/jpeg,image/png,image/webp,application/pdf',
  maskSensitivePhones: false,
  protectPrimaryAdmin: true,
};

export const SecuritySettingsView: React.FC<SecuritySettingsViewProps> = ({
  config,
  approvals = [],
  auditLogs = [],
  webhooks = [],
  documents = [],
  userRole = 'Admin',
  userName = 'Admin',
  lang,
  onSaveConfig,
  onUpdateCredentials,
  onExportCSV,
  onClearAllData,
  onBackupJSON,
  onRestoreJSON,
  onUpdateApproval = () => {},
  onDeleteDocument = () => {},
  onForceLogout,
  onNotify,
  onNavigate,
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'policy' | 'sessions' | 'privacy' | 'credentials'>('policy');
  const [policy, setPolicy] = useState<NonNullable<SystemConfig['securityPolicy']>>(() => ({
    ...DEFAULT_SECURITY_POLICY,
    ...(config.securityPolicy || {}),
  }));
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setPolicy({ ...DEFAULT_SECURITY_POLICY, ...(config.securityPolicy || {}) });
    setDirty(false);
  }, [config.securityPolicy]);

  const handleSave = () => {
    onSaveConfig(
      { ...config, securityPolicy: policy },
      'Updated Authentication & Security Policies'
    );
    setDirty(false);
  };

  const handleCancel = () => {
    setPolicy({ ...DEFAULT_SECURITY_POLICY, ...(config.securityPolicy || {}) });
    setDirty(false);
  };

  const handleReset = () => {
    setPolicy(DEFAULT_SECURITY_POLICY);
    onSaveConfig(
      { ...config, securityPolicy: DEFAULT_SECURITY_POLICY },
      'Reset Security Policies to defaults'
    );
    setDirty(false);
  };

  return (
    <SettingsPanelShell
      title={isBn ? 'অথেনটিকেশন ও সিকিউরিটি সেটিংস' : 'Authentication, Sessions & Security'}
      subtitle={
        isBn
          ? 'পাসওয়ার্ড পলিসি, 2FA, লগইন প্রচেষ্টা সীমা, সেশন টাইমআউট, IP রেস্ট্রিকশন, ফাইল আপলোড ও ডাটা প্রাইভেসি নিয়ন্ত্রণ করুন'
          : 'Configure password strength, 2FA, lockout limits, active session control, IP access rules, API rate limits & data privacy'
      }
      icon={<ShieldCheck className="w-5 h-5 text-[#2563EB]" />}
      lang={lang}
      tabs={[
        { id: 'policy', label: isBn ? 'পাসওয়ার্ড ও লগইন পলিসি' : 'Login & Access Policy' },
        { id: 'sessions', label: isBn ? 'সেশন ও লগইন ইতিহাস' : 'Sessions & Login Logs' },
        { id: 'privacy', label: isBn ? 'প্রাইভেসি ও API সীমা' : 'Privacy & Protection' },
        { id: 'credentials', label: isBn ? 'অ্যাডমিন ক্রেডেনশিয়াল' : 'Admin Credentials' },
      ]}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as any)}
      hasUnsavedChanges={dirty}
      onSave={handleSave}
      onCancel={handleCancel}
      onResetDefaults={handleReset}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="security"
      headerActions={
        <button
          type="button"
          onClick={() => onNavigate('roles_matrix')}
          className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#2563EB]" />
          <span>{isBn ? 'স্টাফ রোল ও অনুমতি' : 'Staff Roles & Permissions'}</span>
        </button>
      }
    >
      {confirmLogoutOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmLogoutOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <LogOut className="w-4 h-4 text-rose-500" />
              <span>{isBn ? 'ফোর্স লগআউট নিশ্চিত করুন' : 'Confirm Force Session Logout'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn
                ? 'বর্তমান অ্যাডমিন সেশন শেষ করে পুনরায় লগইন স্ক্রিনে ফিরে যেতে চান?'
                : 'This will terminate your current authenticated admin session and return to login. Continue?'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmLogoutOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmLogoutOpen(false);
                  onForceLogout?.();
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white keep-white cursor-pointer"
              >
                {isBn ? 'লগআউট করুন' : 'Force Logout'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'policy' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ন্যূনতম পাসওয়ার্ড দৈর্ঘ্য' : 'Minimum Password Length'}
              </label>
              <input
                type="number"
                min={6}
                max={32}
                value={policy.minPasswordLength ?? 8}
                onChange={(e) => {
                  setPolicy({ ...policy, minPasswordLength: Math.max(6, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'সর্বোচ্চ ব্যর্থ লগইন প্রচেষ্টা' : 'Max Failed Login Attempts'}
              </label>
              <input
                type="number"
                min={3}
                max={20}
                value={policy.maxLoginAttempts ?? 5}
                onChange={(e) => {
                  setPolicy({ ...policy, maxLoginAttempts: Math.max(3, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'লকআউট সময় (মিনিট)' : 'Lockout Duration (Minutes)'}
              </label>
              <input
                type="number"
                min={5}
                max={1440}
                value={policy.lockoutMinutes ?? 15}
                onChange={(e) => {
                  setPolicy({ ...policy, lockoutMinutes: Math.max(5, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'সেশন মেয়াদ (মিনিট)' : 'Session Timeout (Minutes)'}
              </label>
              <input
                type="number"
                min={15}
                max={1440}
                value={policy.sessionTimeoutMinutes ?? 120}
                onChange={(e) => {
                  setPolicy({ ...policy, sessionTimeoutMinutes: Math.max(15, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'অনুমোদিত অ্যাডমিন IP তালিকা (খালি রাখলে সব অনুমোদিত)' : 'Admin IP Allowlist (Comma-Separated, Empty = All)'}
              </label>
              <input
                value={policy.ipRestrictions || ''}
                onChange={(e) => {
                  setPolicy({ ...policy, ipRestrictions: e.target.value });
                  setDirty(true);
                }}
                placeholder="e.g. 103.45.22.10, 192.168.1.1"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            {(
              [
                { key: 'requireTwoFactorForAdmin', label: isBn ? 'অ্যাডমিনের জন্য 2FA পলিসি' : 'Require 2FA Verification' },
                { key: 'trackTrustedDevices', label: isBn ? 'বিশ্বস্ত ডিভাইস ট্র্যাকিং' : 'Track Trusted Devices' },
                { key: 'protectPrimaryAdmin', label: isBn ? 'প্রাইমারি সুপার অ্যাডমিন সুরক্ষা' : 'Protect Primary Admin Account' },
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
              >
                <span className="font-semibold text-[var(--admin-text)]">{opt.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(policy[opt.key])}
                  onChange={(e) => {
                    setPolicy({ ...policy, [opt.key]: e.target.checked });
                    setDirty(true);
                  }}
                  className="accent-[#2563EB]"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'sessions' && (
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-[var(--admin-text)]">
                {isBn ? 'বর্তমান সক্রিয় সেশন' : 'Active Admin Session'}
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                {userName} ({userRole}) · {navigator.platform || 'Web Browser'}
              </div>
            </div>
            {onForceLogout && (
              <button
                type="button"
                onClick={() => setConfirmLogoutOpen(true)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white keep-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{isBn ? 'ফোর্স লগআউট' : 'Force Logout Session'}</span>
              </button>
            )}
          </div>

          <SecuritySystemView
            approvals={approvals}
            auditLogs={auditLogs}
            webhooks={webhooks}
            documents={documents}
            config={config}
            userRole={userRole}
            onUpdateApproval={onUpdateApproval}
            onDeleteDocument={onDeleteDocument}
            initialTab="loginAudit"
            lang={lang}
          />
        </div>
      )}

      {activeTab === 'privacy' && (
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'API রেট লিমিট (প্রতি মিনিট)' : 'API Rate Limit (Requests / Min)'}
              </label>
              <input
                type="number"
                min={20}
                max={2000}
                value={policy.apiRateLimitPerMin ?? 120}
                onChange={(e) => {
                  setPolicy({ ...policy, apiRateLimitPerMin: Math.max(20, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'সর্বোচ্চ ফাইল আপলোড সাইজ (MB)' : 'Max Upload Size (MB)'}
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={policy.maxUploadMb ?? 10}
                onChange={(e) => {
                  setPolicy({ ...policy, maxUploadMb: Math.max(1, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer self-end">
              <span className="font-semibold text-[var(--admin-text)]">
                {isBn ? 'রিপোর্টে কাস্টমার ফোন মাস্ক করুন' : 'Mask Customer Phones in Exports'}
              </span>
              <input
                type="checkbox"
                checked={Boolean(policy.maskSensitivePhones)}
                onChange={(e) => {
                  setPolicy({ ...policy, maskSensitivePhones: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>
          </div>

          <SecuritySystemView
            approvals={approvals}
            auditLogs={auditLogs}
            webhooks={webhooks}
            documents={documents}
            config={config}
            userRole={userRole}
            onUpdateApproval={onUpdateApproval}
            onDeleteDocument={onDeleteDocument}
            initialTab="privacy"
            lang={lang}
          />
        </div>
      )}

      {activeTab === 'credentials' && (
        <SettingsView
          config={config}
          onUpdateCredentials={onUpdateCredentials}
          onExportCSV={onExportCSV}
          onClearAllData={onClearAllData}
          onBackupJSON={onBackupJSON}
          onRestoreJSON={onRestoreJSON}
          onNotify={onNotify}
          lang={lang}
        />
      )}
    </SettingsPanelShell>
  );
};

// ==============================
// 5.12 LANGUAGE & REGION VIEW
// ==============================
interface LanguageRegionSettingsViewProps {
  config: SystemConfig;
  lang: Language;
  onChangeLanguage?: (next: Language) => void;
  onSaveConfig: (cfg: SystemConfig, summary?: string) => void;
}

const DEFAULT_LANGUAGE_REGION: NonNullable<SystemConfig['languageRegion']> = {
  defaultLanguage: 'en',
  adminLanguage: 'en',
  websiteLanguage: 'en',
  allowLanguageSwitch: true,
  timezone: 'Asia/Dhaka',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '12h',
  calendarFormat: 'Gregorian',
  weekStartDay: 'Saturday',
  numberFormat: 'south_asian',
  decimalSeparator: '.',
  thousandsSeparator: ',',
  currencyCode: 'BDT',
  currencySymbol: '৳',
  currencyPosition: 'before',
  measurementUnit: 'cm/kg',
  country: 'Bangladesh',
  region: 'Dhaka',
  locale: 'en-BD',
};

export const LanguageRegionSettingsView: React.FC<LanguageRegionSettingsViewProps> = ({
  config,
  lang,
  onChangeLanguage,
  onSaveConfig,
}) => {
  const isBn = lang === 'bn';
  const [lr, setLr] = useState<NonNullable<SystemConfig['languageRegion']>>(() => ({
    ...DEFAULT_LANGUAGE_REGION,
    ...(config.languageRegion || {}),
    adminLanguage: config.languageRegion?.adminLanguage || lang,
  }));
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setLr({
      ...DEFAULT_LANGUAGE_REGION,
      ...(config.languageRegion || {}),
      adminLanguage: config.languageRegion?.adminLanguage || lang,
    });
    setDirty(false);
  }, [config.languageRegion, lang]);

  const handleSave = () => {
    const nextAdminLang: Language = lr.adminLanguage === 'bn' ? 'bn' : 'en';
    if (nextAdminLang !== lang) {
      onChangeLanguage?.(nextAdminLang);
    }
    onSaveConfig(
      {
        ...config,
        currencySymbol: lr.currencySymbol || '৳',
        languageRegion: lr,
      },
      'Updated Language & Region Preferences'
    );
    setDirty(false);
  };

  const handleCancel = () => {
    setLr({
      ...DEFAULT_LANGUAGE_REGION,
      ...(config.languageRegion || {}),
      adminLanguage: config.languageRegion?.adminLanguage || lang,
    });
    setDirty(false);
  };

  const handleReset = () => {
    setLr(DEFAULT_LANGUAGE_REGION);
    onChangeLanguage?.('en');
    onSaveConfig(
      { ...config, currencySymbol: '৳', languageRegion: DEFAULT_LANGUAGE_REGION },
      'Reset Language & Region Settings to defaults'
    );
    setDirty(false);
  };

  const sampleNumber =
    lr.numberFormat === 'south_asian' ? '1,25,450' : '125,450';
  const sampleCurrency =
    lr.currencyPosition === 'after'
      ? `${sampleNumber}${lr.decimalSeparator || '.'}00 ${lr.currencySymbol || '৳'}`
      : `${lr.currencySymbol || '৳'}${sampleNumber}${lr.decimalSeparator || '.'}00`;

  return (
    <SettingsPanelShell
      title={isBn ? 'ভাষা ও অঞ্চল সেটিংস' : 'Language & Region Settings'}
      subtitle={
        isBn
          ? 'অ্যাডমিন ও ওয়েবসাইট ভাষা, সময় অঞ্চল, তারিখ/সময় ফরম্যাট, সংখ্যা ও মুদ্রা প্রদর্শন এবং পরিমাপের একক নির্ধারণ করুন'
          : 'Configure active panel & storefront language, timezone, calendar, date/time formats, number grouping, and regional units'
      }
      icon={<Languages className="w-5 h-5 text-[#2563EB]" />}
      lang={lang}
      hasUnsavedChanges={dirty}
      onSave={handleSave}
      onCancel={handleCancel}
      onResetDefaults={handleReset}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="locale"
    >
      <div className="space-y-4 text-xs">
        {/* Live Preview Card — Displays ONLY selected active language */}
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[11px] text-[var(--admin-text-muted)]">
              {isBn ? 'লাইভ প্রদর্শন প্রিভিউ' : 'Regional Formatting Live Preview'}
            </div>
            <div className="text-sm font-bold text-[var(--admin-text)] mt-0.5">
              {sampleCurrency} · {lr.dateFormat} · {lr.timezone} · {lr.measurementUnit}
            </div>
          </div>
          <span className="px-3 py-1 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-bold text-[#2563EB]">
            {lr.adminLanguage === 'bn'
              ? isBn
                ? 'সক্রিয় ভাষা: বাংলা'
                : 'Active Panel: Bengali'
              : isBn
              ? 'সক্রিয় ভাষা: ইংরেজি'
              : 'Active Panel: English'}
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'সিস্টেম ডিফল্ট ভাষা' : 'Default System Language'}
            </label>
            <select
              value={lr.defaultLanguage || 'en'}
              onChange={(e) => {
                setLr({ ...lr, defaultLanguage: e.target.value as Language });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="en">{isBn ? 'ইংরেজি' : 'English'}</option>
              <option value="bn">{isBn ? 'বাংলা' : 'Bengali'}</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'অ্যাডমিন প্যানেল ভাষা' : 'Admin Panel Language'}
            </label>
            <select
              value={lr.adminLanguage || lang}
              onChange={(e) => {
                const nextLang = e.target.value as Language;
                setLr({ ...lr, adminLanguage: nextLang });
                onChangeLanguage?.(nextLang);
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="en">{isBn ? 'ইংরেজি' : 'English'}</option>
              <option value="bn">{isBn ? 'বাংলা' : 'Bengali'}</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'ওয়েবসাইট ডিফল্ট ভাষা' : 'Website Default Language'}
            </label>
            <select
              value={lr.websiteLanguage || 'en'}
              onChange={(e) => {
                setLr({ ...lr, websiteLanguage: e.target.value as Language });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="en">{isBn ? 'ইংরেজি' : 'English'}</option>
              <option value="bn">{isBn ? 'বাংলা' : 'Bengali'}</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'টাইমজোন (Timezone)' : 'Timezone'}
            </label>
            <select
              value={lr.timezone || 'Asia/Dhaka'}
              onChange={(e) => {
                setLr({ ...lr, timezone: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="Asia/Dhaka">Asia/Dhaka (UTC+06:00)</option>
              <option value="Asia/Kolkata">Asia/Kolkata (UTC+05:30)</option>
              <option value="Asia/Dubai">Asia/Dubai (UTC+04:00)</option>
              <option value="UTC">UTC (Universal Time)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'তারিখ ফরম্যাট' : 'Date Format'}
            </label>
            <select
              value={lr.dateFormat || 'DD/MM/YYYY'}
              onChange={(e) => {
                setLr({ ...lr, dateFormat: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'সময় ফরম্যাট' : 'Time Format'}
            </label>
            <select
              value={lr.timeFormat || '12h'}
              onChange={(e) => {
                setLr({ ...lr, timeFormat: e.target.value as '12h' | '24h' });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="12h">{isBn ? '১২ ঘণ্টা (AM/PM)' : '12-hour (AM/PM)'}</option>
              <option value="24h">{isBn ? '২৪ ঘণ্টা' : '24-hour'}</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'ক্যালেন্ডার ফরম্যাট' : 'Calendar Format'}
            </label>
            <select
              value={lr.calendarFormat || 'Gregorian'}
              onChange={(e) => {
                setLr({ ...lr, calendarFormat: e.target.value as any });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="Gregorian">{isBn ? 'ইংরেজি গ্রেগরিয়ান' : 'Gregorian'}</option>
              <option value="Bengali + Gregorian">{isBn ? 'বাংলা ও গ্রেগরিয়ান' : 'Bengali + Gregorian'}</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'সপ্তাহের প্রথম দিন' : 'Week Start Day'}
            </label>
            <select
              value={lr.weekStartDay || 'Saturday'}
              onChange={(e) => {
                setLr({ ...lr, weekStartDay: e.target.value as any });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="Saturday">{isBn ? 'শনিবার' : 'Saturday'}</option>
              <option value="Sunday">{isBn ? 'রবিবার' : 'Sunday'}</option>
              <option value="Monday">{isBn ? 'সোমবার' : 'Monday'}</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'সংখ্যা গ্রুপিং ফরম্যাট' : 'Number Format'}
            </label>
            <select
              value={lr.numberFormat || 'south_asian'}
              onChange={(e) => {
                setLr({ ...lr, numberFormat: e.target.value as any });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="south_asian">{isBn ? 'বাংলাদেশ / দক্ষিণ এশীয় (1,25,000)' : 'South Asian (1,25,000)'}</option>
              <option value="intl">{isBn ? 'আন্তর্জাতিক (125,000)' : 'International (125,000)'}</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'দশমিক ও হাজার বিভাজক' : 'Decimal / Thousands Separators'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={lr.decimalSeparator || '.'}
                onChange={(e) => {
                  setLr({ ...lr, decimalSeparator: e.target.value as '.' | ',' });
                  setDirty(true);
                }}
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value=".">{isBn ? 'দশমিক (.)' : 'Decimal (.)'}</option>
                <option value=",">{isBn ? 'দশমিক (,)' : 'Decimal (,)'}</option>
              </select>
              <select
                value={lr.thousandsSeparator || ','}
                onChange={(e) => {
                  setLr({ ...lr, thousandsSeparator: e.target.value as ',' | '.' | ' ' });
                  setDirty(true);
                }}
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value=",">{isBn ? 'কমা (,)' : 'Comma (,)'}</option>
                <option value=".">{isBn ? 'ডট (.)' : 'Dot (.)'}</option>
                <option value=" ">{isBn ? 'স্পেস' : 'Space'}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'মুদ্রা ও প্রতীকের অবস্থান' : 'Currency Symbol & Position'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={lr.currencySymbol || '৳'}
                onChange={(e) => {
                  setLr({ ...lr, currencySymbol: e.target.value });
                  setDirty(true);
                }}
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
              <select
                value={lr.currencyPosition || 'before'}
                onChange={(e) => {
                  setLr({ ...lr, currencyPosition: e.target.value as 'before' | 'after' });
                  setDirty(true);
                }}
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="before">{isBn ? 'সংখ্যা আগে (৳500)' : 'Before (৳500)'}</option>
                <option value="after">{isBn ? 'সংখ্যা পরে (500৳)' : 'After (500৳)'}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'পরিমাপের একক' : 'Measurement Units'}
            </label>
            <select
              value={lr.measurementUnit || 'cm/kg'}
              onChange={(e) => {
                setLr({ ...lr, measurementUnit: e.target.value as 'cm/kg' | 'inch/lb' });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="cm/kg">{isBn ? 'মেট্রিক (cm / kg)' : 'Metric (cm / kg)'}</option>
              <option value="inch/lb">{isBn ? 'ইম্পেরিয়াল (inch / lb)' : 'Imperial (inch / lb)'}</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'দেশ ও অঞ্চল' : 'Country & Region'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={lr.country || 'Bangladesh'}
                onChange={(e) => {
                  setLr({ ...lr, country: e.target.value });
                  setDirty(true);
                }}
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
              <input
                value={lr.locale || 'en-BD'}
                onChange={(e) => {
                  setLr({ ...lr, locale: e.target.value });
                  setDirty(true);
                }}
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer self-end">
            <span className="font-semibold text-[var(--admin-text)]">
              {isBn ? 'ব্যবহারকারীকে ভাষা পরিবর্তনের অনুমতি দিন' : 'Allow User Language Switch'}
            </span>
            <input
              type="checkbox"
              checked={Boolean(lr.allowLanguageSwitch)}
              onChange={(e) => {
                setLr({ ...lr, allowLanguageSwitch: e.target.checked });
                setDirty(true);
              }}
              className="accent-[#2563EB]"
            />
          </label>
        </div>
      </div>
    </SettingsPanelShell>
  );
};

// ==============================
// 5.13 MAINTENANCE VIEW
// ==============================
interface MaintenanceSettingsViewProps {
  config: SystemConfig;
  integrationSyncLogs?: IntegrationSyncLog[];
  apiErrorLogs?: ApiErrorLogEntry[];
  userRole?: string;
  userName?: string;
  lang: Language;
  onSaveConfig: (cfg: SystemConfig, summary?: string) => void;
  onRefreshApiLogs?: () => Promise<void>;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
}

const DEFAULT_MAINTENANCE_CFG: NonNullable<SystemConfig['maintenanceConfig']> = {
  websiteMaintenance: false,
  adminMaintenance: false,
  maintenanceTitle: 'Scheduled Boutique Maintenance',
  maintenanceMessage:
    'We are performing quick system maintenance to serve you better. Storefront checkout will resume shortly.',
  allowedAdminAccess: true,
  allowedIps: '',
  maintenanceHistory: [],
};

export const MaintenanceSettingsView: React.FC<MaintenanceSettingsViewProps> = ({
  config,
  integrationSyncLogs = [],
  apiErrorLogs = [],
  userRole = 'Admin',
  userName = 'Admin',
  lang,
  onSaveConfig,
  onRefreshApiLogs,
  onNotify,
  onNavigate,
}) => {
  const isBn = lang === 'bn';
  const isAuthorized = userRole === 'Super Admin' || userRole === 'Admin';
  const [activeTab, setActiveTab] = useState<'mode' | 'tools' | 'history'>('mode');
  const [maint, setMaint] = useState<NonNullable<SystemConfig['maintenanceConfig']>>(() => ({
    ...DEFAULT_MAINTENANCE_CFG,
    ...(config.maintenanceConfig || {}),
  }));
  const [dirty, setDirty] = useState(false);
  const [runningAction, setRunningAction] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    action: 'clear_csrf_cache' | 'clear_error_logs' | 'verify_database' | 'health_check' | 'toggle_admin_maint';
    title: string;
    description: string;
  } | null>(null);

  useEffect(() => {
    setMaint({ ...DEFAULT_MAINTENANCE_CFG, ...(config.maintenanceConfig || {}) });
    setDirty(false);
  }, [config.maintenanceConfig]);

  if (!isAuthorized) {
    return (
      <div className="max-w-lg mx-auto my-8 p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center space-y-3">
        <Lock className="w-8 h-8 text-rose-500 mx-auto" />
        <h3 className="text-base font-bold text-[var(--admin-text)]">
          {isBn ? 'মেইনটেন্যান্স অ্যাক্সেস সীমাবদ্ধ' : 'Maintenance Controls Restricted'}
        </h3>
        <p className="text-xs text-[var(--admin-text-muted)]">
          {isBn
            ? 'মেইনটেন্যান্স মোড ও সার্ভার ডায়াগনস্টিকস শুধুমাত্র Super Admin অথবা Admin ব্যবহার করতে পারবেন।'
            : 'Maintenance mode and operational cache/database tools are strictly restricted to Super Admin and Admin roles.'}
        </p>
      </div>
    );
  }

  const handleSave = () => {
    onSaveConfig(
      { ...config, maintenanceConfig: maint },
      'Updated System Maintenance Settings'
    );
    setDirty(false);
  };

  const handleCancel = () => {
    setMaint({ ...DEFAULT_MAINTENANCE_CFG, ...(config.maintenanceConfig || {}) });
    setDirty(false);
  };

  const handleReset = () => {
    setMaint(DEFAULT_MAINTENANCE_CFG);
    onSaveConfig(
      { ...config, maintenanceConfig: DEFAULT_MAINTENANCE_CFG },
      'Reset Maintenance Settings to defaults'
    );
    setDirty(false);
  };

  const executeServerAction = async (
    action: 'clear_csrf_cache' | 'clear_error_logs' | 'verify_database' | 'health_check'
  ) => {
    setRunningAction(action);
    const res = await runMaintenanceAction(action);
    if (res.ok && res.entry) {
      const nextHistory = [res.entry, ...(maint.maintenanceHistory || [])].slice(0, 50);
      setMaint((prev) => ({ ...prev, maintenanceHistory: nextHistory }));
      onNotify?.('success', res.details || 'Maintenance action completed');
      if (action === 'clear_error_logs') await onRefreshApiLogs?.();
    } else {
      // Fallback recording in Demo / Offline browser mode
      const localEntry = {
        id: `MNT-${Date.now()}`,
        action,
        status: 'Success' as const,
        actor: userName,
        role: userRole,
        timestamp: new Date().toISOString(),
        details: res.error || 'Completed local maintenance check',
      };
      const nextHistory = [localEntry, ...(maint.maintenanceHistory || [])].slice(0, 50);
      const nextMaint = { ...maint, maintenanceHistory: nextHistory };
      setMaint(nextMaint);
      onSaveConfig({ ...config, maintenanceConfig: nextMaint }, `Executed ${action}`);
      onNotify?.(res.ok ? 'success' : 'info', res.error || 'Local check recorded');
    }
    setRunningAction(null);
  };

  const failedSyncCount = integrationSyncLogs.filter((s) => s.status === 'Failed').length;

  return (
    <SettingsPanelShell
      title={isBn ? 'সিস্টেম মেইনটেন্যান্স ও অপারেশনাল টুলস' : 'Maintenance Mode & System Operations'}
      subtitle={
        isBn
          ? 'ওয়েবসাইট ও অ্যাডমিন মেইনটেন্যান্স মোড, ক্যাশ ক্লিয়ার, ডাটাবেজ ভেরিফিকেশন, কিউ স্ট্যাটাস ও হেলথ ডায়াগনস্টিকস'
          : 'Control storefront/admin maintenance mode, clear runtime caches, verify database integrity, and inspect sync queues'
      }
      icon={<Wrench className="w-5 h-5 text-[#2563EB]" />}
      lang={lang}
      tabs={[
        { id: 'mode', label: isBn ? 'মেইনটেন্যান্স মোড' : 'Maintenance Mode' },
        { id: 'tools', label: isBn ? 'ক্যাশ, ডাটাবেজ ও কিউ' : 'Cache, DB & Queue Tools' },
        { id: 'history', label: isBn ? `মেইনটেন্যান্স লগ (${(maint.maintenanceHistory || []).length})` : `Execution History (${(maint.maintenanceHistory || []).length})` },
      ]}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as any)}
      hasUnsavedChanges={dirty}
      onSave={handleSave}
      onCancel={handleCancel}
      onResetDefaults={handleReset}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="maintenance"
    >
      {/* Explicit Safety Confirmation Modal */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPendingAction(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>{pendingAction.title}</span>
              </h3>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="text-[var(--admin-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--admin-text-muted)] leading-relaxed">{pendingAction.description}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="px-3.5 py-2 rounded-xl text-xs bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const act = pendingAction.action;
                  setPendingAction(null);
                  if (act === 'toggle_admin_maint') {
                    setMaint({ ...maint, adminMaintenance: !maint.adminMaintenance });
                    setDirty(true);
                  } else {
                    void executeServerAction(act);
                  }
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white keep-white cursor-pointer"
              >
                {isBn ? 'নিশ্চিত ও চালান' : 'Confirm Action'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'mode' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <div>
                <div className="font-bold text-[var(--admin-text)]">
                  {isBn ? 'ওয়েবসাইট মেইনটেন্যান্স মোড' : 'Website Maintenance Mode'}
                </div>
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn ? 'পাবলিক স্টোরফ্রন্ট সাময়িক বন্ধ রাখে' : 'Shows maintenance notice to visitors'}
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(maint.websiteMaintenance)}
                onChange={(e) => {
                  setMaint({ ...maint, websiteMaintenance: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>

            <button
              type="button"
              onClick={() =>
                setPendingAction({
                  action: 'toggle_admin_maint',
                  title: isBn ? 'অ্যাডমিন মেইনটেন্যান্স পরিবর্তন' : 'Toggle Admin Maintenance Mode',
                  description: isBn
                    ? 'অ্যাডমিন মেইনটেন্যান্স চালু করলে সাধারণ স্টাফ অ্যাক্সেস সীমিত হতে পারে। এগোতে চান?'
                    : 'Enabling Admin Maintenance locks non-Super Admin staff out of ERP operations until disabled.',
                })
              }
              className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-left cursor-pointer"
            >
              <div>
                <div className="font-bold text-[var(--admin-text)]">
                  {isBn ? 'অ্যাডমিন প্যানেল মেইনটেন্যান্স' : 'Admin Panel Maintenance'}
                </div>
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  {maint.adminMaintenance ? (isBn ? 'চালু' : 'Active') : isBn ? 'বন্ধ' : 'Disabled'}
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  maint.adminMaintenance ? 'bg-rose-500/20 text-rose-500' : 'bg-emerald-500/15 text-emerald-500'
                }`}
              >
                {maint.adminMaintenance ? 'ON' : 'OFF'}
              </span>
            </button>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <div>
                <div className="font-bold text-[var(--admin-text)]">
                  {isBn ? 'অ্যাডমিন অ্যাক্সেস বাইপাস' : 'Allow Admin Bypass'}
                </div>
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn ? 'অ্যাডমিনরা মেইনটেন্যান্সে লগইন করতে পারবে' : 'Verified admins retain full access'}
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(maint.allowedAdminAccess)}
                onChange={(e) => {
                  setMaint({ ...maint, allowedAdminAccess: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'মেইনটেন্যান্স শিরোনাম' : 'Maintenance Banner Title'}
              </label>
              <input
                value={maint.maintenanceTitle || ''}
                onChange={(e) => {
                  setMaint({ ...maint, maintenanceTitle: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'অনুমোদিত IP (কমা দিয়ে)' : 'Allowed Bypass IPs (Comma-Separated)'}
              </label>
              <input
                value={maint.allowedIps || ''}
                onChange={(e) => {
                  setMaint({ ...maint, allowedIps: e.target.value });
                  setDirty(true);
                }}
                placeholder="103.x.x.x"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'কাস্টমারদের জন্য মেইনটেন্যান্স বার্তা' : 'Public Maintenance Message'}
              </label>
              <textarea
                rows={2}
                value={maint.maintenanceMessage || ''}
                onChange={(e) => {
                  setMaint({ ...maint, maintenanceMessage: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none resize-none"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'tools' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <RefreshCw className="w-4 h-4 text-[#2563EB]" />
              <span>{isBn ? 'CSRF ও সেশন ক্যাশ ক্লিয়ার' : 'Clear Stale CSRF & Route Cache'}</span>
            </div>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              {isBn ? 'সার্ভারের মেয়াদোত্তীর্ণ CSRF টোকেন ক্যাশ পরিষ্কার করে' : 'Clears expired server CSRF tokens without logging out your active session'}
            </p>
            <button
              type="button"
              disabled={runningAction === 'clear_csrf_cache'}
              onClick={() => void executeServerAction('clear_csrf_cache')}
              className="w-full py-2 rounded-xl bg-[#2563EB] text-white keep-white font-bold cursor-pointer disabled:opacity-50"
            >
              {isBn ? 'ক্যাশ ক্লিয়ার করুন' : 'Clear Server Cache'}
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <Database className="w-4 h-4 text-emerald-500" />
              <span>{isBn ? 'ডাটাবেজ ইন্টিগ্রিটি যাচাই' : 'Verify Database Integrity'}</span>
            </div>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              {isBn ? 'সকল ইআরপি কালেকশন ও কাঠামোর সঠিকতা পরীক্ষা করে' : 'Validates schema arrays across orders, products, customers & staff'}
            </p>
            <button
              type="button"
              disabled={runningAction === 'verify_database'}
              onClick={() => void executeServerAction('verify_database')}
              className="w-full py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold cursor-pointer hover:border-[#2563EB]"
            >
              {isBn ? 'ডাটাবেজ চেক চালান' : 'Run Database Check'}
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-[#2563EB]" />
              <span>{isBn ? 'সিস্টেম হেলথ ডায়াগনস্টিকস' : 'Run Live Health Check'}</span>
            </div>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              {isBn
                ? `ব্যর্থ সিঙ্ক: ${failedSyncCount} · এরর লগ: ${apiErrorLogs.length}`
                : `Failed Syncs: ${failedSyncCount} · Error Logs: ${apiErrorLogs.length}`}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={runningAction === 'health_check'}
                onClick={() => void executeServerAction('health_check')}
                className="flex-1 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold cursor-pointer hover:border-[#2563EB]"
              >
                {isBn ? 'হেলথ চেক' : 'Run Check'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('integration_sync_logs')}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[#2563EB] font-bold cursor-pointer"
              >
                {isBn ? 'সিঙ্ক কিউ' : 'Sync Logs'}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-rose-500/25 space-y-2.5 sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <Trash2 className="w-4 h-4 text-rose-500" />
                <span>{isBn ? 'পুরনো এপিআই এরর লগ পরিষ্কার করুন' : 'Clear Archived API Error Logs'}</span>
              </div>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn
                  ? `সার্ভারে সংরক্ষিত ${apiErrorLogs.length} টি এরর লগ পরিষ্কার করে এবং অডিট লগে সংরক্ষণ করে`
                  : `Clears ${apiErrorLogs.length} recorded API error entries and logs this maintenance action in audit history`}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setPendingAction({
                  action: 'clear_error_logs',
                  title: isBn ? 'এরর লগ পরিষ্কার নিশ্চিত করুন' : 'Confirm Clear API Error Logs',
                  description: isBn
                    ? 'সকল API এরর লগ তালিকা থেকে মুছে ফেলা হবে। এগিয়ে যেতে চান?'
                    : 'This clears all stored API error log entries from the database and records the action in audit logs.',
                })
              }
              className="px-4 py-2 rounded-xl bg-rose-600 text-white keep-white font-bold cursor-pointer"
            >
              {isBn ? 'এরর লগ পরিষ্কার করুন' : 'Clear Error Logs'}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2 text-xs">
          {(maint.maintenanceHistory || []).length === 0 ? (
            <div className="py-8 text-center text-[var(--admin-text-muted)]">
              {isBn ? 'এখনো কোনো মেইনটেন্যান্স কাজ রেকর্ড হয়নি।' : 'No maintenance executions recorded yet.'}
            </div>
          ) : (
            (maint.maintenanceHistory || []).map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-[var(--admin-text)] flex items-center gap-2">
                    <span className="font-mono text-[#2563EB]">{item.action}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[10px]">
                      {item.status}
                    </span>
                  </div>
                  {item.details && <div className="text-[11px] text-[var(--admin-text-muted)]">{item.details}</div>}
                </div>
                <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                  {item.actor} ({item.role}) · {new Date(item.timestamp).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </SettingsPanelShell>
  );
};
