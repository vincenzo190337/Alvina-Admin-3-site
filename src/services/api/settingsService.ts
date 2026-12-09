import { ensureSanctumCsrfCookie, getCsrfToken, getXsrfCookieToken, resetCsrfToken } from '../security/securityService';
import type {
  BackupAuditLogEntry,
  BackupRecord,
  PrivacyRequestRecord,
  RestorePrecheckReport,
  SecuritySessionRecord,
  StorageTargetSummary,
  SystemConfig,
} from '../../types';

export interface SettingsServerState {
  backupRecords: BackupRecord[];
  backupAuditLogs: BackupAuditLogEntry[];
  storageTargets: StorageTargetSummary[];
  storageUsage: {
    usedBytes: number;
    usedLabel: string;
    quotaBytes: number;
    quotaLabel: string;
    percentUsed: number;
    thresholdLevel: 'ok' | 'warning_80' | 'critical_90' | 'cleanup_95' | 'blocked_100';
    activeFilesCount: number;
    privateStorageDir: string;
  };
  securitySessions: SecuritySessionRecord[];
  securityEventLogs: any[];
  privacyRequests: PrivacyRequestRecord[];
  twoFactorStatus: {
    enabled: boolean;
    configured: boolean;
    remainingRecoveryCodes: number;
    enabledAt: string | null;
  };
  connectedProviders: {
    smsConnected: boolean;
    whatsappConnected: boolean;
    emailConnected: boolean;
  };
  hasPreviousConfig: boolean;
}

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const xsrf = getXsrfCookieToken();
  return {
    Accept: 'application/json',
    ...(xsrf ? { 'X-XSRF-TOKEN': xsrf } : {}),
    ...extra,
  };
}

async function postJson<T = any>(url: string, body: Record<string, any>): Promise<T> {
  let csrf = await getCsrfToken();
  const attempt = async (tok: string) =>
    fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders({
        'Content-Type': 'application/json',
        ...(tok ? { 'X-XSRF-TOKEN': tok, 'X-CSRF-Token': tok } : {}),
      }),
      body: JSON.stringify(body),
    });

  let res = await attempt(csrf);
  if (res.status === 419 || res.status === 403) {
    resetCsrfToken();
    csrf = (await ensureSanctumCsrfCookie(true)) || (await getCsrfToken());
    res = await attempt(csrf);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed (${res.status})`);
  }
  return data as T;
}

export const settingsApiService = {
  async fetchState(): Promise<SettingsServerState> {
    const res = await fetch('/api/settings/state', {
      credentials: 'include',
      headers: authHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Failed to load settings state.');
    return data as SettingsServerState;
  },

  async saveSettingsSection(
    configPatch: Partial<SystemConfig>,
    section: string,
    permissionKey: string,
    summary?: string
  ): Promise<{ ok: boolean; config: SystemConfig }> {
    return postJson('/api/settings/save', { configPatch, section, permissionKey, summary });
  },

  async restorePreviousConfig(): Promise<{ ok: boolean; config: SystemConfig }> {
    return postJson('/api/settings/restore-previous', {});
  },

  async createBackup(payload: {
    name?: string;
    type: 'Full System' | 'Database Only' | 'Module Export';
    scopeModules?: string[];
    retentionCategory?: 'daily' | 'weekly' | 'monthly' | 'manual';
    storageTarget?: string;
    maskPhones?: boolean;
  }): Promise<{ ok: boolean; record: BackupRecord; storageUsage: SettingsServerState['storageUsage'] }> {
    return postJson('/api/settings/backups/create', payload);
  },

  async exportSanitized(payload: {
    dataset: string;
    format: 'JSON' | 'CSV' | 'Excel';
    dateFrom?: string;
    dateTo?: string;
    category?: string;
    status?: string;
    seller?: string;
  }): Promise<{
    ok: boolean;
    filename: string;
    contentType: string;
    content: string;
    rowCount: number;
    record: BackupRecord;
  }> {
    return postJson('/api/settings/backups/export-sanitized', payload);
  },

  async downloadArchive(backupId: string): Promise<void> {
    const res = await fetch(`/api/settings/backups/${encodeURIComponent(backupId)}/download`, {
      credentials: 'include',
      headers: authHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to download backup archive.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${backupId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  async verifyBackup(backupId: string): Promise<{ ok: boolean; verified: boolean; detail: string }> {
    return postJson(`/api/settings/backups/${encodeURIComponent(backupId)}/verify`, {});
  },

  async pinBackup(backupId: string, pinned: boolean): Promise<{ ok: boolean; pinned: boolean }> {
    return postJson(`/api/settings/backups/${encodeURIComponent(backupId)}/pin`, { pinned });
  },

  async deleteBackup(backupId: string, reason?: string): Promise<{ ok: boolean; storageUsage: SettingsServerState['storageUsage'] }> {
    let csrf = await getCsrfToken();
    const res = await fetch(`/api/settings/backups/${encodeURIComponent(backupId)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: authHeaders({
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrf,
      }),
      body: JSON.stringify({ reason: reason || 'Manual deletion' }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Failed to delete backup.');
    return data;
  },

  async cleanupRetentionNow(): Promise<{ ok: boolean; deletedCount: number; storageUsage: SettingsServerState['storageUsage'] }> {
    return postJson('/api/settings/backups/cleanup', {});
  },

  async saveStorageTarget(payload: {
    type: string;
    endpointOrBucket?: string;
    region?: string;
    accessKey?: string;
    secretKey?: string;
    enabled?: boolean;
    testOnly?: boolean;
  }): Promise<{ ok: boolean; storageTargets: StorageTargetSummary[] }> {
    return postJson('/api/settings/storage-targets', payload);
  },

  async restorePrecheck(payload: {
    backupId?: string;
    uploadedPayload?: Record<string, any>;
  }): Promise<{ ok: boolean; report: RestorePrecheckReport }> {
    return postJson('/api/settings/restore/precheck', payload);
  },

  async executeRestore(payload: {
    backupId?: string;
    uploadedPayload?: Record<string, any>;
    mode: 'test' | 'production';
    scope?: 'full' | 'database' | 'selective';
    modules?: string[];
    password?: string;
    twoFactorCode?: string;
    reason?: string;
    confirmationText?: string;
  }): Promise<any> {
    return postJson('/api/settings/restore/execute', payload);
  },

  async previewDangerZone(payload: {
    actionType: 'delete_selected' | 'reset_module' | 'full_system_reset' | 'permanent_delete';
    targets: string[];
  }): Promise<{
    ok: boolean;
    impact: Record<string, number>;
    totalAffectedRows: number;
    involvesAccounting: boolean;
    accountingPolicyNote: string;
  }> {
    return postJson('/api/settings/danger-zone/preview', payload);
  },

  async executeDangerZone(payload: {
    actionType: 'delete_selected' | 'reset_module' | 'full_system_reset' | 'permanent_delete';
    targets: string[];
    password: string;
    twoFactorCode?: string;
    reason: string;
    confirmationText: string;
    acknowledgeAccountingRetention: boolean;
  }): Promise<{ ok: boolean; safetyBackupId: string; clearedRecords: number; clearedScopes: string[] }> {
    return postJson('/api/settings/danger-zone/execute', payload);
  },

  async updateCredentials(payload: {
    currentPassword: string;
    newUsername: string;
    newPassword?: string;
    applyPolicyToStaff?: boolean;
    enablePasswordLock?: boolean;
    passwordProtectionEnabled?: boolean;
  }): Promise<{ ok: boolean; username: string; passwordProtectionEnabled?: boolean }> {
    return postJson('/api/settings/credentials/update', payload);
  },

  async manage2FA(payload: {
    action: 'setup' | 'enable' | 'disable' | 'generate_recovery' | 'verify_test';
    secret?: string;
    code?: string;
    password?: string;
  }): Promise<any> {
    return postJson('/api/settings/security/2fa', payload);
  },

  async manageSessions(payload: {
    action: 'revoke' | 'revoke_others' | 'force_logout_user';
    sessionId?: string;
    userId?: string | number;
  }): Promise<{ ok: boolean; revokedCount: number; securitySessions: SecuritySessionRecord[] }> {
    return postJson('/api/settings/security/sessions', payload);
  },

  async clearSecurityLogs(logScope: 'security' | 'api' | 'notifications' | 'all'): Promise<{ ok: boolean }> {
    return postJson('/api/settings/security/logs/clear', { logScope });
  },

  async submitPrivacyRequest(phone: string, requestType: 'export' | 'anonymize'): Promise<any> {
    return postJson('/api/settings/privacy/request', { phone, requestType });
  },

  async sendTestNotification(channel: string, eventLabel: string, message?: string): Promise<{ ok: boolean; detail: string }> {
    return postJson('/api/settings/notifications/test', { channel, eventLabel, message });
  },
};
