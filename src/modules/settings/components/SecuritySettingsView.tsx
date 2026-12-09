import React, { useEffect, useState } from 'react';
import {
  AuditLogEntry,
  Language,
  PrivacyRequestRecord,
  SecuritySessionRecord,
  SystemConfig,
} from '../../../types';
import { SettingsPanelShell } from './SettingsPanelShell';
import { settingsApiService } from '../../../services/api/settingsService';
import {
  fetchSessionStatus,
  updateDashboardPasswordProtection,
} from '../../../services/api/backendSyncService';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Monitor,
  Shield,
  ShieldCheck,
  Smartphone,
  Trash2,
  Unlock,
  UserCheck,
  Users,
} from 'lucide-react';

interface SecuritySettingsViewProps {
  config: SystemConfig;
  auditLogs?: AuditLogEntry[];
  userRole?: string;
  userName?: string;
  onSaveConfig: (updated: SystemConfig, summary?: string) => void;
  onUpdateCredentials?: (newUser: string, newPass: string) => boolean;
  onForceLogout?: () => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  onNavigate: (pageId: string) => void;
  lang?: Language;
}

type SecurityTab = 'login' | 'password' | 'twofa' | 'sessions' | 'access_control' | 'logs' | 'privacy';

const TABS: { id: SecurityTab; label: string }[] = [
  { id: 'login', label: 'Login' },
  { id: 'password', label: 'Password' },
  { id: 'twofa', label: '2FA' },
  { id: 'sessions', label: 'Sessions' },
  { id: 'access_control', label: 'Access Control' },
  { id: 'logs', label: 'Security Logs' },
  { id: 'privacy', label: 'Privacy & Protection' },
];

export const SecuritySettingsView: React.FC<SecuritySettingsViewProps> = ({
  config,
  userRole = 'Admin',
  onSaveConfig,
  onUpdateCredentials,
  onForceLogout,
  onNotify,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<SecurityTab>('login');
  const [pol, setPol] = useState<NonNullable<SystemConfig['securityPolicy']>>(() => ({
    ...(config.securityPolicy || {}),
  }));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  // Live security state
  const [sessions, setSessions] = useState<SecuritySessionRecord[]>([]);
  const [eventLogs, setEventLogs] = useState<any[]>([]);
  const [privacyRequests, setPrivacyRequests] = useState<PrivacyRequestRecord[]>([]);
  const [twoFA, setTwoFA] = useState({ enabled: false, configured: false, remainingRecoveryCodes: 0 });
  const [smsConnected, setSmsConnected] = useState(true);

  // Credentials update form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState(config.user || 'admin');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordLockEnabled, setPasswordLockEnabled] = useState(false);
  const [lockToggling, setLockToggling] = useState(false);
  const [credSaving, setCredSaving] = useState(false);

  // 2FA setup state
  const [setupSecret, setSetupSecret] = useState('');
  const [setupUri, setSetupUri] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);

  // Logs & Privacy form
  const [logSearch, setLogSearch] = useState('');
  const [privacyPhone, setPrivacyPhone] = useState('');

  const loadState = async () => {
    try {
      const [st, sessStatus] = await Promise.all([
        settingsApiService.fetchState(),
        fetchSessionStatus().catch(() => ({ user: null, setupRequired: false, passwordProtectionEnabled: false })),
      ]);
      setSessions(st.securitySessions || []);
      setEventLogs(st.securityEventLogs || []);
      setPrivacyRequests(st.privacyRequests || []);
      setTwoFA(st.twoFactorStatus);
      setSmsConnected(Boolean(st.connectedProviders?.smsConnected));
      setPasswordLockEnabled(Boolean(sessStatus.passwordProtectionEnabled));
    } catch {}
  };

  useEffect(() => {
    loadState();
  }, []);

  useEffect(() => {
    setPol({ ...(config.securityPolicy || {}) });
    setNewUsername(config.user || 'admin');
    setDirty(false);
  }, [config]);

  const setField = <K extends keyof typeof pol>(k: K, v: (typeof pol)[K]) => {
    setPol((prev) => ({ ...prev, [k]: v }));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await settingsApiService.saveSettingsSection(
        { securityPolicy: pol },
        'security',
        'settings.security.manage',
        'Updated Security, Session & Privacy Policies'
      );
      onSaveConfig(res.config, 'Updated Security, Session & Privacy Policies');
      setDirty(false);
      onNotify?.('success', 'Security settings saved');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to save security settings');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePasswordLock = async (enable: boolean) => {
    if (enable && (!newPassword || newPassword.length < 6)) {
      onNotify?.(
        'info',
        isBn
          ? 'পাসওয়ার্ড লক চালু করতে নিচে কমপক্ষে ৬ অক্ষরের নতুন পাসওয়ার্ড দিন এবং সাবমিট করুন।'
          : 'Enter at least a 6-character New Password below and submit to enable Dashboard Password Lock.'
      );
      return;
    }
    setLockToggling(true);
    try {
      const res = await updateDashboardPasswordProtection({
        enabled: enable,
        username: newUsername.trim() || undefined,
        newPassword: enable ? newPassword : undefined,
      });
      if (!res.ok) {
        onNotify?.('error', res.error || 'Failed to update password lock setting');
        return;
      }
      setPasswordLockEnabled(Boolean(res.passwordProtectionEnabled));
      if (res.config) {
        onSaveConfig(res.config, enable ? 'Enabled dashboard login password' : 'Disabled dashboard login password lock');
      }
      onNotify?.(
        'success',
        enable
          ? isBn
            ? 'ড্যাশবোর্ড লগইন পাসওয়ার্ড চালু হয়েছে।'
            : 'Dashboard login password lock enabled.'
          : isBn
          ? 'ড্যাশবোর্ড পাসওয়ার্ড ছাড়া খোলা মোডে রাখা হয়েছে।'
          : 'Dashboard password lock disabled (open entry mode).'
      );
      await loadState();
    } finally {
      setLockToggling(false);
    }
  };

  const handleUpdateCreds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordLockEnabled && (!newPassword || newPassword.length < 6)) {
      onNotify?.(
        'error',
        isBn ? 'কমপক্ষে ৬ অক্ষরের নতুন পাসওয়ার্ড লিখুন।' : 'Please enter a new password (at least 6 characters).'
      );
      return;
    }
    setCredSaving(true);
    try {
      const res = await settingsApiService.updateCredentials({
        currentPassword: passwordLockEnabled ? currentPassword : '',
        newUsername: newUsername.trim(),
        newPassword: newPassword || undefined,
        enablePasswordLock: true,
        passwordProtectionEnabled: true,
      });
      if (onUpdateCredentials && newPassword) {
        onUpdateCredentials(res.username, newPassword);
      }
      setCurrentPassword('');
      setNewPassword('');
      setPasswordLockEnabled(true);
      onNotify?.('success', `Admin credentials updated & password lock enabled for "${res.username}"`);
      await loadState();
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Credential update failed');
    } finally {
      setCredSaving(false);
    }
  };

  const filteredLogs = eventLogs.filter(
    (l) =>
      !logSearch.trim() ||
      JSON.stringify(l).toLowerCase().includes(logSearch.toLowerCase())
  );

  return (
    <SettingsPanelShell
      title={isBn ? 'সিকিউরিটি ও অথেনটিকেশন সেটিংস' : 'Security Settings'}
      subtitle={
        isBn
          ? 'লগইন নিরাপত্তা, পাসওয়ার্ড পলিসি ও অ্যাডমিন ক্রেডেনশিয়াল, ২-ধাপ (2FA), সেশন ম্যানেজমেন্ট, অডিট ও প্রাইভেসি'
          : 'Login guard, password policy & admin credentials, real TOTP 2FA, live sessions, RBAC access shortcut, logs & privacy'
      }
      icon={<Shield className="w-5 h-5 text-[#831843]" />}
      lang={lang}
      tabs={TABS}
      activeTab={tab}
      onTabChange={(id) => setTab(id as SecurityTab)}
      hasUnsavedChanges={dirty}
      isSaving={saving}
      onSave={handleSave}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="security"
    >
      {/* TAB 1: LOGIN */}
      {tab === 'login' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <h3 className="text-sm font-bold flex items-center gap-2"><Lock className="w-4 h-4 text-[#831843]" /> Login Protection &amp; Lockout Rules</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Max Failed Attempts</label>
              <input type="number" value={pol.maxLoginAttempts ?? 5} onChange={(e) => setField('maxLoginAttempts', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none" />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Lockout Duration (Minutes)</label>
              <input type="number" value={pol.lockoutMinutes ?? 15} onChange={(e) => setField('lockoutMinutes', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none" />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Idle Session Timeout (Minutes)</label>
              <input type="number" value={pol.sessionTimeoutMinutes ?? 120} onChange={(e) => setField('sessionTimeoutMinutes', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none" />
            </div>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span>Login Attempt Monitoring</span>
              <input type="checkbox" checked={pol.loginAttemptMonitoring ?? true} onChange={(e) => setField('loginAttemptMonitoring', e.target.checked)} className="accent-[#831843]" />
            </label>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span>Suspicious Login Detection</span>
              <input type="checkbox" checked={pol.suspiciousLoginDetection ?? true} onChange={(e) => setField('suspiciousLoginDetection', e.target.checked)} className="accent-[#831843]" />
            </label>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span>Protect Primary Admin Account</span>
              <input type="checkbox" checked={pol.protectPrimaryAdmin ?? true} onChange={(e) => setField('protectPrimaryAdmin', e.target.checked)} className="accent-[#831843]" />
            </label>
          </div>
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">Admin IP Allowlist (comma-separated, leave blank to allow all IPs)</label>
            <input value={pol.ipRestrictions || ''} onChange={(e) => setField('ipRestrictions', e.target.value)} placeholder="e.g. 103.10.22.5, 192.168.1.1" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none" />
          </div>
        </div>
      )}

      {/* TAB 2: PASSWORD POLICY + MIGRATED ADMIN CREDENTIALS FORM */}
      {tab === 'password' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <h3 className="text-sm font-bold flex items-center gap-2"><KeyRound className="w-4 h-4 text-[#831843]" /> Password Strength Policy</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Minimum Length</label>
                <input type="number" value={pol.minPasswordLength ?? 8} onChange={(e) => setField('minPasswordLength', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none" />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Expiry Days (0 = Never)</label>
                <input type="number" value={pol.passwordExpiryDays ?? 0} onChange={(e) => setField('passwordExpiryDays', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none" />
              </div>
            </div>
            {([
              ['requireUppercase', 'Require Uppercase Letter (A–Z)'],
              ['requireLowercase', 'Require Lowercase Letter (a–z)'],
              ['requireNumber', 'Require Numeric Digit (0–9)'],
              ['requireSpecialChar', 'Require Special Character (!@#$)'],
              ['forcePasswordChangeNextLogin', 'Force Password Change on Next Login'],
            ] as const).map(([k, lbl]) => (
              <label key={k} className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                <span>{lbl}</span>
                <input type="checkbox" checked={Boolean(pol[k])} onChange={(e) => setField(k, e.target.checked)} className="accent-[#831843]" />
              </label>
            ))}
          </div>

          <form onSubmit={handleUpdateCreds} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold flex items-center gap-2"><UserCheck className="w-4 h-4 text-[var(--admin-accent)]" /> {isBn ? 'ড্যাশবোর্ড পাসওয়ার্ড ও অ্যাডমিন অ্যাকাউন্ট' : 'Dashboard Password Lock & Admin Credentials'}</h3>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                  passwordLockEnabled
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600'
                    : 'bg-amber-500/15 border-amber-500/30 text-amber-600'
                }`}
              >
                {passwordLockEnabled ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                <span>
                  {passwordLockEnabled
                    ? isBn
                      ? 'পাসওয়ার্ড লক চালু'
                      : 'Password Lock: ON'
                    : isBn
                    ? 'পাসওয়ার্ড ছাড়া খোলা (Unlocked)'
                    : 'Password Lock: OFF (Open Entry)'}
                </span>
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] text-[var(--admin-text-muted)]">
                {passwordLockEnabled
                  ? isBn
                    ? 'বর্তমানে ড্যাশবোর্ডে ঢুকতে পাসওয়ার্ড লাগবে। চাইলে পাসওয়ার্ড লক বন্ধ করতে পারেন।'
                    : 'Login password is currently required to open the dashboard.'
                  : isBn
                  ? 'বর্তমানে কোনো পাসওয়ার্ড লাগছে না। নিচে নতুন পাসওয়ার্ড সেট করলে লক চালু হবে।'
                  : 'Currently unlocked (no password required). Set a New Password below whenever you want to lock it.'}
              </div>
              {passwordLockEnabled && (
                <button
                  type="button"
                  disabled={lockToggling}
                  onClick={() => handleTogglePasswordLock(false)}
                  className="px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-600 font-bold text-[11px] cursor-pointer disabled:opacity-50"
                >
                  {isBn ? 'পাসওয়ার্ড লক বন্ধ করুন' : 'Disable Password Lock'}
                </button>
              )}
            </div>

            {passwordLockEnabled && (
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Current Password *</label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3 py-2 pr-9 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] cursor-pointer"
                    aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
                  >
                    {showCurrentPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">
                {passwordLockEnabled ? 'New Admin Username' : 'Admin User ID / Username'}
              </label>
              <input required value={newUsername} onChange={(e) => setNewUsername(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none" />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">
                {passwordLockEnabled ? 'New Password (leave blank to keep current)' : 'Set New Password (minimum 6 chars) *'}
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required={!passwordLockEnabled}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 pr-9 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] cursor-pointer"
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                >
                  {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={credSaving} className="px-4 py-2 rounded-xl bg-[var(--admin-accent)] hover:bg-[var(--admin-accent-hover)] text-white keep-white font-bold cursor-pointer disabled:opacity-50">
              {credSaving
                ? 'Updating...'
                : passwordLockEnabled
                ? 'Update Credentials Securely'
                : 'Set Password & Enable Lock'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: REAL 2FA (TOTP + Recovery Codes + Honest SMS OTP) */}
      {tab === 'twofa' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2"><Smartphone className="w-4 h-4 text-[#831843]" /> Two-Factor Authentication (TOTP Authenticator)</h3>
              <p className="text-[11px] text-[var(--admin-text-muted)]">Status: <b>{twoFA.enabled ? 'ENABLED' : 'Disabled'}</b> · Remaining Recovery Codes: {twoFA.remainingRecoveryCodes}</p>
            </div>
            {!twoFA.enabled ? (
              <button
                type="button"
                onClick={async () => {
                  const res = await settingsApiService.manage2FA({ action: 'setup' });
                  setSetupSecret(res.secret);
                  setSetupUri(res.otpauthUrl);
                  onNotify?.('info', 'TOTP secret generated. Scan or enter secret in Authenticator app, then verify.');
                }}
                className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer"
              >
                Generate 2FA Secret
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  const res = await settingsApiService.manage2FA({ action: 'generate_recovery' });
                  setRecoveryCodes(res.recoveryCodes || []);
                  onNotify?.('success', '8 new one-time recovery codes generated');
                  loadState();
                }}
                className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer"
              >
                Regenerate 8 Recovery Codes
              </button>
            )}
          </div>

          {setupSecret && !twoFA.enabled && (
            <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
              <div className="font-mono text-[11px]">Secret Key: <b>{setupSecret}</b></div>
              <div className="font-mono text-[10px] break-all text-[var(--admin-text-muted)]">{setupUri}</div>
              <div className="flex gap-2">
                <input value={totpCode} onChange={(e) => setTotpCode(e.target.value)} placeholder="Enter 6-digit code from app" className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono outline-none" />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await settingsApiService.manage2FA({ action: 'enable', secret: setupSecret, code: totpCode });
                      setRecoveryCodes(res.recoveryCodes || []);
                      setSetupSecret('');
                      setTotpCode('');
                      onNotify?.('success', '2FA Enabled! Save your 8 one-time recovery codes immediately.');
                      loadState();
                    } catch (err: any) {
                      onNotify?.('error', err?.message || 'Invalid 6-digit code');
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white keep-white font-bold cursor-pointer"
                >
                  Verify &amp; Enable 2FA
                </button>
              </div>
            </div>
          )}

          {recoveryCodes.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
              <div className="font-bold text-amber-500">Save These One-Time Recovery Codes Now (Shown Once):</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono font-bold">
                {recoveryCodes.map((c) => <div key={c} className="p-2 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center">{c}</div>)}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[var(--admin-border)]">
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span>Require 2FA for Super Admin / Founder</span>
              <input type="checkbox" checked={pol.twoFactorRequiredSuperAdmin ?? false} onChange={(e) => setField('twoFactorRequiredSuperAdmin', e.target.checked)} className="accent-[#831843]" />
            </label>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span>Optional 2FA for Staff</span>
              <input type="checkbox" checked={pol.twoFactorOptionalStaff ?? true} onChange={(e) => setField('twoFactorOptionalStaff', e.target.checked)} className="accent-[#831843]" />
            </label>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span>SMS OTP Fallback ({smsConnected ? 'Connected' : 'Provider Offline'})</span>
              <input type="checkbox" disabled={!smsConnected} checked={smsConnected ? Boolean(pol.smsOtp2faEnabled) : false} onChange={(e) => setField('smsOtp2faEnabled', e.target.checked)} className="accent-[#831843]" />
            </label>
          </div>
        </div>
      )}

      {/* TAB 4: LIVE SESSIONS */}
      {tab === 'sessions' && (
        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2"><Monitor className="w-4 h-4 text-[#831843]" /> Active Device Sessions ({sessions.length})</h3>
              <p className="text-[11px] text-[var(--admin-text-muted)]">Revoked sessions are rejected immediately on the backend API.</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await settingsApiService.manageSessions({ action: 'revoke_others' });
                  onNotify?.('info', 'All other sessions revoked');
                  loadState();
                }}
                className="px-3.5 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer"
              >
                Logout All Other Devices
              </button>
              {onForceLogout && (
                <button type="button" onClick={onForceLogout} className="px-3 py-2 rounded-xl border border-rose-500/40 text-rose-500 font-semibold cursor-pointer">
                  Sign Out Current Session
                </button>
              )}
            </div>
          </div>

          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold text-[var(--admin-text-muted)]">
                <tr>
                  <th className="p-3">User &amp; Role</th>
                  <th className="p-3">Device &amp; Browser</th>
                  <th className="p-3">IP &amp; Time</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {sessions.length === 0 ? (
                  <tr><td colSpan={5} className="p-6 text-center text-[var(--admin-text-muted)]">No active sessions recorded yet.</td></tr>
                ) : (
                  sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3">
                        <div className="font-bold">{s.userName} {s.isCurrent && <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-500 text-[10px]">CURRENT</span>}</div>
                        <div className="text-[10px] text-[var(--admin-text-muted)]">{s.role}</div>
                      </td>
                      <td className="p-3">{s.device} · {s.browser}</td>
                      <td className="p-3 font-mono text-[11px]">{s.ipAddress}<div className="text-[10px] text-[var(--admin-text-muted)]">{new Date(s.lastActivity).toLocaleString()}</div></td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${s.status === 'Active' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-rose-500/20 text-rose-500'}`}>{s.status}</span>
                      </td>
                      <td className="p-3">
                        {s.status === 'Active' && !s.isCurrent && (
                          <button
                            type="button"
                            onClick={async () => {
                              await settingsApiService.manageSessions({ action: 'revoke', sessionId: s.id });
                              onNotify?.('info', `Session ${s.id} revoked`);
                              loadState();
                            }}
                            className="px-2.5 py-1 rounded bg-rose-500/15 text-rose-500 font-bold cursor-pointer"
                          >
                            Revoke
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
      )}

      {/* TAB 5: ACCESS CONTROL SHORTCUT */}
      {tab === 'access_control' && (
        <div className="p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <h3 className="text-sm font-bold flex items-center gap-2"><Users className="w-4 h-4 text-[#831843]" /> Staff Roles &amp; Permissions Matrix</h3>
          <p className="text-[var(--admin-text-muted)]">
            Single source of truth for all role permissions across Orders, Products, Finance, Reports, Beauty Parlour, Staff &amp; HR, Integrations, and Settings lives inside <b>Staff &amp; HR -&gt; Access Control</b>.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('roles_matrix')}
              className="px-4 py-2.5 rounded-xl bg-[#831843] text-white keep-white font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Manage Permissions (Staff &amp; HR -&gt; Access Control)</span>
            </button>
            <div className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold">
              Your Active Role: <b>{userRole}</b>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: SECURITY LOGS */}
      {tab === 'logs' && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input value={logSearch} onChange={(e) => setLogSearch(e.target.value)} placeholder="Filter security events, actors, IPs..." className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none w-72" />
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([JSON.stringify(filteredLogs, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `alvina-security-logs-${Date.now()}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
              }}
              className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Security Logs</span>
            </button>
          </div>

          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold text-[var(--admin-text-muted)]">
                <tr><th className="p-3">Time</th><th className="p-3">Action</th><th className="p-3">Actor</th><th className="p-3">Detail</th></tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredLogs.length === 0 ? (
                  <tr><td colSpan={4} className="p-6 text-center text-[var(--admin-text-muted)]">No security events logged yet.</td></tr>
                ) : (
                  filteredLogs.slice(0, 40).map((ev) => (
                    <tr key={ev.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3 font-mono text-[11px]">{new Date(ev.timestamp).toLocaleString()}</td>
                      <td className="p-3 font-bold">{ev.action}</td>
                      <td className="p-3">{ev.actor}</td>
                      <td className="p-3 text-[var(--admin-text-muted)]">{ev.detail}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 7: PRIVACY & PROTECTION */}
      {tab === 'privacy' && (
        <div className="space-y-5 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-[#831843]" /> Data Protection &amp; Rate Limits</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">API Rate Limit (Req / Min)</label>
                <input type="number" value={pol.apiRateLimitPerMin ?? 120} onChange={(e) => setField('apiRateLimitPerMin', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none" />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Max Upload File Size (MB)</label>
                <input type="number" value={pol.maxUploadMb ?? 10} onChange={(e) => setField('maxUploadMb', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none" />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Log Data Retention (Days)</label>
                <input type="number" value={pol.dataRetentionDays ?? 365} onChange={(e) => setField('dataRetentionDays', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none" />
              </div>
              <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer md:col-span-2">
                <span>Mask Customer Phone Numbers in Sanitized Exports</span>
                <input type="checkbox" checked={pol.maskSensitivePhones ?? false} onChange={(e) => setField('maskSensitivePhones', e.target.checked)} className="accent-[#831843]" />
              </label>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <h3 className="text-sm font-bold">Customer Privacy Compliance (Export / Anonymize)</h3>
            <div className="flex flex-wrap gap-2">
              <input value={privacyPhone} onChange={(e) => setPrivacyPhone(e.target.value)} placeholder="Customer Phone Number (e.g. 017XXXXXXXX)" className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none flex-1" />
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await settingsApiService.submitPrivacyRequest(privacyPhone, 'export');
                    const blob = new Blob([JSON.stringify(res.exportBundle, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `customer-privacy-${privacyPhone}.json`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    onNotify?.('success', 'Customer privacy data bundle exported');
                    loadState();
                  } catch (err: any) {
                    onNotify?.('error', err?.message || 'Privacy export failed');
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer"
              >
                Export Customer JSON
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await settingsApiService.submitPrivacyRequest(privacyPhone, 'anonymize');
                    onNotify?.('warning', 'Customer PII anonymized while retaining accounting invoice totals');
                    loadState();
                  } catch (err: any) {
                    onNotify?.('error', err?.message || 'Anonymization failed');
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-600 text-white keep-white font-bold cursor-pointer"
              >
                Anonymize Customer PII
              </button>
            </div>
            {privacyRequests.length > 0 && (
              <div className="space-y-1 pt-2">
                {privacyRequests.slice(0, 5).map((r) => (
                  <div key={r.id} className="p-2 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] flex justify-between text-[11px]">
                    <span>{r.requestType.toUpperCase()} · {r.customerPhone} ({r.customerName})</span>
                    <span className="font-mono text-[var(--admin-text-muted)]">{new Date(r.timestamp).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};
