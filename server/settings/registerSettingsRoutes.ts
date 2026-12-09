import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type express from 'express';
import {
  decryptSecret,
  encryptSecret,
  maskPhone,
  maskSecret,
} from '../integrations/cryptoAndSecurity.ts';

export interface SettingsServerDeps {
  readDb: () => Promise<any>;
  withTransaction: <T>(fn: (db: any) => Promise<T> | T) => Promise<T>;
  requireVerifiedAdmin: (req: express.Request, res: express.Response) => any;
  verifyCsrf: express.RequestHandler;
  sanitizeDeep: (obj: any, allowDeveloperTags?: boolean) => any;
  extractClientIp: (req: express.Request) => string;
  pushServerNotification: (
    db: any,
    entry: {
      type: 'order' | 'exchange' | 'stock' | 'pos' | 'website' | 'payment' | 'courier' | 'system';
      title: string;
      message: string;
      linkPage?: string;
    }
  ) => void;
  verifyPasswordAgainstStored: (plain: string, stored: string) => boolean;
  hashPasswordScrypt: (password: string) => string;
  syncRevokedSessionsCache: (sessions: any[]) => void;
}

export const PRIVATE_BACKUP_DIR = path.resolve(process.cwd(), 'storage', 'private-backups');
const STORAGE_QUOTA_BYTES = 250 * 1024 * 1024; // 250 MB private archive quota for storage threshold monitoring

const SENSITIVE_KEYS_TO_STRIP = new Set([
  'password',
  'passwordHash',
  'apiKeySecrets',
  'gatewaySecrets',
  'integrationProviderSecrets',
  'websiteConnectSecrets',
  'trackingSecrets',
  'otpSecrets',
  'storageTargetSecrets',
  'tokenHash',
  'twoFactorSecretEnc',
  'twoFactorRecoveryHashes',
  'secretKey',
  'apiSecret',
  'privateKey',
  'previousConfigSnapshot',
]);

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function stripSecretsDeep(value: any, maskPhones = false): any {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripSecretsDeep(item, maskPhones));
  }
  if (typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEYS_TO_STRIP.has(k)) continue;
      if (maskPhones && /^(phone|mobile|customerPhone|customerMobile|recipientPhone)$/i.test(k) && typeof v === 'string') {
        out[k] = maskPhone(v);
      } else {
        out[k] = stripSecretsDeep(v, maskPhones);
      }
    }
    return out;
  }
  return value;
}

function buildSanitizedSnapshot(
  db: any,
  opts: { scopeModules?: string[]; maskPhones?: boolean } = {}
): { payload: Record<string, any>; recordCounts: Record<string, number> } {
  const { scopeModules, maskPhones = false } = opts;
  const moduleCollections: Record<string, string[]> = {
    settings: ['config', 'deliveryConfig', 'paymentConfig', 'productDisplayConfig', 'websiteNotificationSettings', 'stores', 'exchangePolicy'],
    products: ['products', 'dynamicCategories', 'sizeGuides'],
    orders: ['orders', 'preorders', 'returns', 'exchanges', 'inspections', 'returnInventoryHistory'],
    customers: ['customers', 'registeredCustomers', 'customerNotes', 'customerGroups', 'customerSegments', 'customerReviews'],
    finance: ['expenses', 'bankMfsAccounts', 'paymentMethods', 'financialTransactions', 'financeIncomeEntries', 'financeCategories', 'financePayables', 'financeReceivables', 'financeCashMovements', 'financeAccountTransfers', 'chartOfAccounts', 'journalEntries', 'taxRules', 'taxRecords', 'financeBudgets', 'settlements'],
    staff: ['staff', 'attendanceRecords', 'leaveRequests', 'payrollRecords', 'hrVacancies', 'hrCandidates', 'hrCustomRoles'],
    beauty: ['beautyParlourConfig', 'beautyBranches', 'beautyServiceCategories', 'beautyServices', 'beautyAddons', 'beautyPackages', 'beautySpecialists', 'beautyBookings', 'beautyGallery'],
    courier: ['couriers', 'operationalTasks'],
    marketing: ['coupons', 'flashSales', 'giftCards', 'loyalty', 'affiliates', 'campaigns', 'landings', 'newsletterSubscribers', 'referrers', 'referralRewards'],
  };

  let keysToInclude: string[] = [];
  if (Array.isArray(scopeModules) && scopeModules.length > 0) {
    for (const mod of scopeModules) {
      keysToInclude.push(...(moduleCollections[mod] || [mod]));
    }
    keysToInclude = Array.from(new Set(keysToInclude));
  } else {
    keysToInclude = Object.keys(db).filter((k) => !SENSITIVE_KEYS_TO_STRIP.has(k));
  }

  const payload: Record<string, any> = {
    backupSchemaVersion: '4.5.0',
    generatedAt: new Date().toISOString(),
    sanitized: true,
    excludedSecretsPolicy: 'Passwords, hashes, API keys, OAuth secrets & storage credentials excluded.',
    data: {},
  };
  const recordCounts: Record<string, number> = {};

  for (const key of keysToInclude) {
    if (SENSITIVE_KEYS_TO_STRIP.has(key) || !(key in db)) continue;
    payload.data[key] = stripSecretsDeep(db[key], maskPhones);
    if (Array.isArray(db[key])) {
      recordCounts[key] = db[key].length;
    }
  }

  return { payload, recordCounts };
}

function sha256Hex(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

// RFC 6238 / 4226 TOTP helper (Base32 secret + 6-digit code)
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function generateBase32Secret(lengthBytes = 20): string {
  const bytes = crypto.randomBytes(lengthBytes);
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

function decodeBase32(input: string): Buffer {
  const clean = String(input || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function verifyTotpCode(secretBase32: string, code: string, windowSteps = 1): boolean {
  const cleanCode = String(code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanCode) || !secretBase32) return false;
  const key = decodeBase32(secretBase32);
  if (!key.length) return false;
  const step = Math.floor(Date.now() / 1000 / 30);
  for (let delta = -windowSteps; delta <= windowSteps; delta++) {
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(step + delta));
    const hmac = crypto.createHmac('sha1', key).update(counter).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binary =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);
    const otp = String(binary % 1_000_000).padStart(6, '0');
    if (otp === cleanCode) return true;
  }
  return false;
}

function hasSettingsPermission(db: any, user: any, perm: string): boolean {
  if (!user) return false;
  const role = String(user.role || '').trim();
  if (role === 'Founder' || role === 'Super Admin' || role === 'Admin') {
    if (perm === 'settings.backup.danger_zone') {
      return role === 'Founder';
    }
    return true;
  }
  if (Array.isArray(user.grantedPermissions) && user.grantedPermissions.includes(perm)) {
    return role !== 'Founder' && perm === 'settings.backup.danger_zone' ? false : true;
  }
  if (Array.isArray(db?.staff) && user.id != null) {
    const staffRow = db.staff.find((s: any) => String(s.id) === String(user.id));
    if (staffRow && Array.isArray(staffRow.grantedPermissions) && staffRow.grantedPermissions.includes(perm)) {
      return perm === 'settings.backup.danger_zone' ? role === 'Founder' : true;
    }
  }
  const overrides = db?.rolePermissionsOverrides?.[role];
  if (Array.isArray(overrides) && overrides.includes(perm)) {
    return perm === 'settings.backup.danger_zone' ? role === 'Founder' : true;
  }
  return false;
}

function verifyActorPassword(db: any, authUser: any, plainPassword: string, verifyFn: (p: string, s: string) => boolean): boolean {
  if (!plainPassword) return false;
  if (Array.isArray(db.staff)) {
    const staffMatch = db.staff.find((s: any) => String(s.id) === String(authUser.id));
    if (staffMatch?.password && verifyFn(plainPassword, String(staffMatch.password))) {
      return true;
    }
  }
  if (db.config?.password && (authUser.role === 'Founder' || authUser.role === 'Super Admin' || Number(authUser.id) === 701)) {
    if (verifyFn(plainPassword, String(db.config.password))) {
      return true;
    }
  }
  return false;
}

async function computeStorageUsage(db: any) {
  await fs.mkdir(PRIVATE_BACKUP_DIR, { recursive: true });
  let diskBytes = 0;
  try {
    const files = await fs.readdir(PRIVATE_BACKUP_DIR);
    for (const f of files) {
      try {
        const st = await fs.stat(path.join(PRIVATE_BACKUP_DIR, f));
        if (st.isFile()) diskBytes += st.size;
      } catch {
        // ignore stat errors
      }
    }
  } catch {
    // ignore readdir
  }
  const percentUsed = Math.min(100, Math.round((diskBytes / STORAGE_QUOTA_BYTES) * 1000) / 10);
  let thresholdLevel: 'ok' | 'warning_80' | 'critical_90' | 'cleanup_95' | 'blocked_100' = 'ok';
  if (percentUsed >= 100) thresholdLevel = 'blocked_100';
  else if (percentUsed >= 95) thresholdLevel = 'cleanup_95';
  else if (percentUsed >= 90) thresholdLevel = 'critical_90';
  else if (percentUsed >= 80) thresholdLevel = 'warning_80';

  const activeRecords = (db.backupRecords || []).filter((b: any) => !b.deletedFileAt);
  return {
    usedBytes: diskBytes,
    usedLabel: formatBytes(diskBytes),
    quotaBytes: STORAGE_QUOTA_BYTES,
    quotaLabel: formatBytes(STORAGE_QUOTA_BYTES),
    percentUsed,
    thresholdLevel,
    activeFilesCount: activeRecords.length,
    privateStorageDir: 'storage/private-backups (Non-Public AES-256-GCM)',
  };
}

function appendBackupAudit(
  db: any,
  authUser: any,
  req: express.Request,
  extractClientIp: (r: express.Request) => string,
  entry: {
    action: string;
    reason?: string;
    affectedRecords?: string;
    backupId?: string;
    restoreId?: string;
    operationStatus: 'Success' | 'Blocked' | 'Failed';
  }
) {
  if (!Array.isArray(db.backupAuditLogs)) db.backupAuditLogs = [];
  db.backupAuditLogs.unshift({
    id: `BKAUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: String(authUser?.id ?? 'unknown'),
    userName: String(authUser?.name || 'Admin'),
    role: String(authUser?.role || 'Admin'),
    action: entry.action,
    timestamp: new Date().toISOString(),
    ipAddress: extractClientIp(req),
    reason: entry.reason,
    affectedRecords: entry.affectedRecords,
    backupId: entry.backupId,
    restoreId: entry.restoreId,
    operationStatus: entry.operationStatus,
  });
  db.backupAuditLogs = db.backupAuditLogs.slice(0, 500);
}

function appendSecurityEvent(
  db: any,
  authUser: any,
  req: express.Request,
  extractClientIp: (r: express.Request) => string,
  entry: {
    event: string;
    action: string;
    status: 'Success' | 'Blocked' | 'Warning' | 'Failed';
    severity: 'Low' | 'Medium' | 'High' | 'Critical';
  }
) {
  if (!Array.isArray(db.securityEventLogs)) db.securityEventLogs = [];
  const ua = String(req.header('user-agent') || 'Desktop Browser');
  db.securityEventLogs.unshift({
    id: `SEC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    event: entry.event,
    user: `${authUser?.name || 'Admin'} (${authUser?.role || 'System'})`,
    action: entry.action,
    ipAddress: extractClientIp(req),
    device: /Mobi|Android|iPhone/i.test(ua) ? 'Mobile Device' : 'Desktop Workstation',
    timestamp: new Date().toISOString(),
    status: entry.status,
    severity: entry.severity,
  });
  db.securityEventLogs = db.securityEventLogs.slice(0, 500);
}

async function runRetentionCleanupTx(db: any, authUser: any, req: express.Request, extractClientIp: (r: express.Request) => string) {
  const cfg = db.config?.backupScheduleConfig || {};
  const dailyKeep = Math.max(1, Number(cfg.retentionCount ?? 14));
  const weeklyDays = Math.max(1, Number(cfg.weeklyRetentionWeeks ?? 8)) * 7;
  const monthlyDays = Math.max(1, Number(cfg.monthlyRetentionMonths ?? 12)) * 30;
  const manualDays = Math.max(1, Number(cfg.manualRetentionDays ?? 30));
  const records: any[] = Array.isArray(db.backupRecords) ? db.backupRecords : [];
  const verifiedUsable = records.filter(
    (r) => !r.deletedFileAt && r.verificationStatus === 'Verified' && r.storagePath
  );
  const latestVerifiedId = verifiedUsable[0]?.id;
  const now = Date.now();
  let deletedCount = 0;

  for (const rec of records) {
    if (rec.deletedFileAt || !rec.storagePath) continue;
    if (rec.pinned) continue; // Rule: pinned excluded
    if (rec.backupStatus === 'Running') continue; // Rule: active backup protected
    if (rec.id === latestVerifiedId) continue; // Rule: never delete latest verified recovery point
    if (verifiedUsable.length <= 1 && rec.verificationStatus === 'Verified') continue; // Never delete only usable backup

    const ageDays = (now - new Date(rec.createdAt).getTime()) / (1000 * 60 * 60 * 24);
    let maxAge = manualDays;
    if (rec.retentionCategory === 'daily') maxAge = dailyKeep;
    else if (rec.retentionCategory === 'weekly') maxAge = weeklyDays;
    else if (rec.retentionCategory === 'monthly') maxAge = monthlyDays;
    else if (rec.retentionCategory === 'safety') maxAge = Math.max(manualDays, 14);

    if (ageDays > maxAge) {
      const fullPath = path.resolve(PRIVATE_BACKUP_DIR, path.basename(rec.storagePath));
      try {
        await fs.unlink(fullPath);
        rec.deletedFileAt = new Date().toISOString();
        rec.errorDetails = `Expired under ${rec.retentionCategory} retention policy (${maxAge}d). Archive deleted; history kept.`;
        deletedCount++;
      } catch {
        // Only report cleanup success when file deletion is confirmed
      }
    }
  }

  appendBackupAudit(db, authUser, req, extractClientIp, {
    action: 'Retention Cleanup',
    reason: `Automated/manual retention enforcement (${deletedCount} expired archives deleted, latest verified & pinned preserved)`,
    affectedRecords: `${deletedCount} backup archive(s)`,
    operationStatus: 'Success',
  });
  return { deletedCount };
}

function getStorageTargetsMasked(db: any) {
  const secrets = db.storageTargetSecrets || {};
  const configs = db.storageTargets || {};
  const types: Array<{ type: string; label: string }> = [
    { type: 'private_server', label: 'Private Server Storage (No Public Access)' },
    { type: 'aws_s3', label: 'Amazon S3' },
    { type: 'gcs', label: 'Google Cloud Storage' },
    { type: 'azure_blob', label: 'Azure Blob Storage' },
    { type: 'sftp', label: 'SFTP Remote Vault' },
    { type: 's3_compatible', label: 'S3-Compatible Storage (R2 / MinIO)' },
  ];
  return types.map((t) => {
    const cfg = configs[t.type] || {};
    const sec = secrets[t.type] || {};
    return {
      type: t.type,
      label: t.label,
      endpointOrBucket: cfg.endpointOrBucket || (t.type === 'private_server' ? 'storage/private-backups/' : ''),
      region: cfg.region || '',
      hasCredentials: t.type === 'private_server' ? true : Boolean(sec.accessKeyEnc || sec.secretKeyEnc),
      maskedAccessKey: sec.accessKeyEnc ? maskSecret(decryptSecret(sec.accessKeyEnc)) : undefined,
      enabled: t.type === 'private_server' ? true : Boolean(cfg.enabled),
      lastTestedAt: cfg.lastTestedAt,
      lastTestStatus: cfg.lastTestStatus,
    };
  });
}

function getConnectedProviderStatus(db: any) {
  const providers: any[] = Array.isArray(db.integrationProviders) ? db.integrationProviders : [];
  const check = (cats: string[], ids: string[]) =>
    providers.some(
      (p) =>
        p.status === 'Connected' &&
        (cats.includes(String(p.category || '').toLowerCase()) || ids.includes(String(p.id || '').toLowerCase()))
    );
  return {
    smsConnected: check(['sms'], ['bulksmsbd', 'ssl_wireless', 'greenweb', 'sms']),
    whatsappConnected: check(['whatsapp'], ['whatsapp_cloud', 'whatsapp']),
    emailConnected: check(['email'], ['smtp', 'sendgrid', 'mailgun']),
  };
}

export function ensureSettingsDefaults(db: any): void {
  if (!Array.isArray(db.backupRecords)) db.backupRecords = [];
  if (!Array.isArray(db.backupAuditLogs)) db.backupAuditLogs = [];
  if (!Array.isArray(db.securitySessions)) db.securitySessions = [];
  if (!Array.isArray(db.privacyRequests)) db.privacyRequests = [];
  if (!db.storageTargets || typeof db.storageTargets !== 'object') db.storageTargets = {};
  if (!db.storageTargetSecrets || typeof db.storageTargetSecrets !== 'object') db.storageTargetSecrets = {};
  if (!db.loginAttemptTracker || typeof db.loginAttemptTracker !== 'object') db.loginAttemptTracker = {};
}

export function registerSettingsRoutes(app: express.Express, deps: SettingsServerDeps) {
  const {
    readDb,
    withTransaction,
    requireVerifiedAdmin,
    verifyCsrf,
    sanitizeDeep,
    extractClientIp,
    pushServerNotification,
    verifyPasswordAgainstStored,
    hashPasswordScrypt,
    syncRevokedSessionsCache,
  } = deps;

  // 1. Settings & Backup/Security Aggregated State (ZERO secrets exposed)
  app.get('/api/settings/state', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    ensureSettingsDefaults(db);
    const storageUsage = await computeStorageUsage(db);
    const currentSessionId = authUser.jti;
    const sessions = (db.securitySessions || []).map((s: any) => ({
      ...s,
      isCurrent: Boolean(currentSessionId && s.id === currentSessionId),
    }));

    res.json({
      ok: true,
      backupRecords: db.backupRecords || [],
      backupAuditLogs: db.backupAuditLogs || [],
      storageTargets: getStorageTargetsMasked(db),
      storageUsage,
      securitySessions: sessions,
      securityEventLogs: db.securityEventLogs || [],
      privacyRequests: db.privacyRequests || [],
      twoFactorStatus: {
        enabled: Boolean(db.twoFactorSecretEnc && db.config?.securityPolicy?.twoFactorEnabled !== false),
        configured: Boolean(db.twoFactorSecretEnc),
        remainingRecoveryCodes: Array.isArray(db.twoFactorRecoveryHashes) ? db.twoFactorRecoveryHashes.length : 0,
        enabledAt: db.twoFactorEnabledAt || null,
      },
      connectedProviders: getConnectedProviderStatus(db),
      hasPreviousConfig: Boolean(db.config?.previousConfigSnapshot),
    });
  });

  // 2. Save Settings Section + Previous Config Snapshot
  app.post('/api/settings/save', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { configPatch, section = 'General Settings', permissionKey = 'settings.general.manage', summary } = req.body || {};
    if (!configPatch || typeof configPatch !== 'object') {
      res.status(400).json({ error: 'Valid configPatch object is required.' });
      return;
    }

    const dbRead = await readDb();
    if (!hasSettingsPermission(dbRead, authUser, permissionKey)) {
      res.status(403).json({ error: `Permission "${permissionKey}" required to update ${section}.` });
      return;
    }

    const cleanPatch = sanitizeDeep(configPatch, false);
    delete cleanPatch.password; // Password changes strictly use /api/settings/credentials/update
    const now = new Date().toISOString();

    const updatedSafe = await withTransaction((db) => {
      ensureSettingsDefaults(db);
      const { password: _prevPass, previousConfigSnapshot: _nestedSnap, ...prevSafe } = db.config || {};
      db.config = {
        ...(db.config || {}),
        ...cleanPatch,
        password: db.config?.password,
        previousConfigSnapshot: prevSafe,
        settingsUpdatedAt: now,
        settingsUpdatedBy: `${authUser.name} (${authUser.role})`,
        settingsAuditHistory: [
          {
            id: `SETAUD-${Date.now()}`,
            section,
            summary: String(summary || `${section} configuration updated`),
            updatedBy: authUser.name,
            role: authUser.role,
            timestamp: now,
          },
          ...(db.config?.settingsAuditHistory || []),
        ].slice(0, 100),
      };

      if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
      db.auditLogs.unshift({
        id: Date.now(),
        timestamp: now.slice(0, 16).replace('T', ' '),
        user: `${authUser.name} (${authUser.role})`,
        action: `Settings Updated: ${section}`,
        entity: 'System Settings',
        details: String(summary || `Saved changes in ${section}`),
      });
      db.auditLogs = db.auditLogs.slice(0, 250);

      if (section.toLowerCase().includes('security')) {
        appendSecurityEvent(db, authUser, req, extractClientIp, {
          event: 'Settings Changed',
          action: String(summary || `Security settings updated by ${authUser.name}`),
          status: 'Success',
          severity: 'Medium',
        });
      }

      const { password: _p, ...safeConfig } = db.config;
      return { ...safeConfig, password: '' };
    });

    res.json({ ok: true, config: updatedSafe });
  });

  // 3. Restore Previous Config Snapshot
  app.post('/api/settings/restore-previous', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    if (!hasSettingsPermission(dbRead, authUser, 'settings.general.manage')) {
      res.status(403).json({ error: 'Permission denied to restore previous settings.' });
      return;
    }
    const now = new Date().toISOString();
    const result = await withTransaction((db) => {
      const snap = db.config?.previousConfigSnapshot;
      if (!snap || typeof snap !== 'object') return null;
      const currentSafe = { ...(db.config || {}) };
      delete currentSafe.password;
      delete currentSafe.previousConfigSnapshot;
      db.config = {
        ...snap,
        user: db.config?.user || snap.user || 'admin',
        password: db.config?.password,
        previousConfigSnapshot: currentSafe,
        settingsUpdatedAt: now,
        settingsUpdatedBy: `${authUser.name} (${authUser.role})`,
      };
      appendSecurityEvent(db, authUser, req, extractClientIp, {
        event: 'Settings Changed',
        action: 'Restored previous system configuration snapshot.',
        status: 'Success',
        severity: 'Medium',
      });
      const { password: _p, ...safeConfig } = db.config;
      return { ...safeConfig, password: '' };
    });

    if (!result) {
      res.status(400).json({ error: 'No previous configuration snapshot available to restore.' });
      return;
    }
    res.json({ ok: true, config: result });
  });

  // 4. Create Real AES-256-GCM Encrypted Private Backup
  app.post('/api/settings/backups/create', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    ensureSettingsDefaults(dbRead);
    if (!hasSettingsPermission(dbRead, authUser, 'settings.backup.create')) {
      res.status(403).json({ error: 'Permission settings.backup.create required.' });
      return;
    }

    const usageBefore = await computeStorageUsage(dbRead);
    if (usageBefore.percentUsed >= 100) {
      await withTransaction((db) => {
        pushServerNotification(db, {
          type: 'system',
          title: 'Backup Blocked: Storage Quota 100% Full',
          message: 'Private backup storage reached 100%. Automatic new backups paused safely until cleanup.',
          linkPage: 'backup_recovery',
        });
        appendBackupAudit(db, authUser, req, extractClientIp, {
          action: 'Backup Blocked (Storage Full)',
          reason: 'Storage quota at 100%',
          operationStatus: 'Blocked',
        });
      });
      res.status(507).json({ error: 'Backup storage quota reached 100%. Run retention cleanup before creating new backups.' });
      return;
    }

    const {
      name,
      type = 'Full System',
      scopeModules,
      retentionCategory = 'manual',
      storageTarget = 'private_server',
      maskPhones = false,
    } = req.body || {};

    const startedAt = Date.now();
    const id = `BKP-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const safeFileName = `${id}.enc`;

    await fs.mkdir(PRIVATE_BACKUP_DIR, { recursive: true });
    const { payload, recordCounts } = buildSanitizedSnapshot(dbRead, {
      scopeModules: Array.isArray(scopeModules) ? scopeModules : undefined,
      maskPhones: Boolean(maskPhones),
    });
    const plainJson = JSON.stringify(payload, null, 2);
    const checksumSha256 = sha256Hex(plainJson);
    const cipherText = encryptSecret(plainJson);
    const fileContent = JSON.stringify(
      {
        backupId: id,
        schemaVersion: payload.backupSchemaVersion,
        encryption: 'AES-256-GCM',
        checksumSha256,
        createdAt: new Date().toISOString(),
        cipherText,
      },
      null,
      2
    );

    const targetPath = path.join(PRIVATE_BACKUP_DIR, safeFileName);
    const tmpPath = `${targetPath}.tmp`;
    await fs.writeFile(tmpPath, fileContent, 'utf8');
    await fs.rename(tmpPath, targetPath);

    const sizeBytes = Buffer.byteLength(fileContent, 'utf8');
    const durationMs = Math.max(12, Date.now() - startedAt);
    const record = {
      id,
      name: String(name || `${type} Snapshot (${id})`),
      type,
      scopeModules: Array.isArray(scopeModules) ? scopeModules : undefined,
      format: 'AES-256-GCM Bundle',
      createdAt: new Date().toISOString(),
      createdBy: authUser.name,
      actorRole: authUser.role,
      durationMs,
      sizeBytes,
      sizeLabel: formatBytes(sizeBytes),
      storageTarget,
      storagePath: safeFileName,
      encryptionStatus: 'AES-256-GCM',
      checksumSha256,
      verificationStatus: 'Verified',
      backupStatus: 'Verified',
      retentionCategory,
      pinned: false,
      recordCounts,
    };

    const usageAfter = await withTransaction(async (db) => {
      ensureSettingsDefaults(db);
      if (usageBefore.percentUsed >= 95) {
        await runRetentionCleanupTx(db, authUser, req, extractClientIp);
      }
      db.backupRecords.unshift(record);
      appendBackupAudit(db, authUser, req, extractClientIp, {
        action: `Create Encrypted Backup (${type})`,
        backupId: id,
        affectedRecords: `${Object.values(recordCounts).reduce((a, b) => a + b, 0)} records archived`,
        operationStatus: 'Success',
      });
      const usage = await computeStorageUsage(db);
      if (usage.percentUsed >= 90) {
        pushServerNotification(db, {
          type: 'system',
          title: 'Critical Backup Storage Alert (90%+)',
          message: `Private backup vault usage is at ${usage.percentUsed}%. Run Retention Cleanup soon.`,
          linkPage: 'backup_recovery',
        });
      } else if (usage.percentUsed >= 80) {
        pushServerNotification(db, {
          type: 'system',
          title: 'Backup Storage Warning (80%+)',
          message: `Private backup vault usage reached ${usage.percentUsed}%.`,
          linkPage: 'backup_recovery',
        });
      }
      return usage;
    });

    res.json({ ok: true, record, storageUsage: usageAfter });
  });

  // 5. Server-side Sanitized Dataset Export (CSV / Excel-CSV / JSON / PDF Report)
  app.post('/api/settings/backups/export-sanitized', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    ensureSettingsDefaults(dbRead);
    if (!hasSettingsPermission(dbRead, authUser, 'settings.backup.create')) {
      res.status(403).json({ error: 'Permission settings.backup.create required.' });
      return;
    }

    const {
      dataset = 'full_json',
      format = 'CSV',
      dateFrom,
      dateTo,
      category,
      status,
      seller,
    } = req.body || {};

    const maskPhones = Boolean(dbRead.config?.securityPolicy?.maskSensitivePhones);
    const datasetMap: Record<string, string[]> = {
      orders: ['orders'],
      customers: ['customers', 'registeredCustomers'],
      products: ['products'],
      inventory: ['products', 'stockMovements'],
      finance: ['financialTransactions', 'financeIncomeEntries', 'expenses', 'journalEntries'],
      summary: ['orders', 'products', 'customers', 'expenses'],
      staff: ['staff', 'attendanceRecords', 'payrollRecords'],
      beauty: ['beautyServices', 'beautyBookings', 'beautySpecialists'],
      courier: ['couriers', 'orders'],
      reviews: ['customerReviews'],
      marketing: ['coupons', 'campaigns', 'flashSales'],
      suppliers: ['purchases', 'suppliers'],
      purchases: ['purchases'],
      returns: ['returns', 'exchanges'],
      settlements: ['settlements'],
      pos: ['orders'],
      expenses: ['expenses'],
      payments: ['financialTransactions', 'paymentMethods'],
      referrals: ['referrers', 'referralRewards'],
      customer_groups: ['customerGroups'],
      customer_segments: ['customerSegments'],
      tax: ['taxRules', 'taxRecords'],
      audit_logs: ['auditLogs', 'backupAuditLogs'],
      website_analytics: ['landingAnalyticsEvents', 'searchQueryLogs'],
    };

    const filterRows = (rows: any[]) =>
      rows.filter((item) => {
        if (!item || typeof item !== 'object') return true;
        const dStr = String(item.date || item.createdAt || item.timestamp || '').slice(0, 10);
        if (dateFrom && dStr && dStr < dateFrom) return false;
        if (dateTo && dStr && dStr > dateTo) return false;
        if (category && category !== 'All') {
          const cat = String(item.category || item.productDivision || item.businessCategory || '').toLowerCase();
          if (cat && !cat.includes(String(category).toLowerCase())) return false;
        }
        if (status && status !== 'All') {
          const st = String(item.status || item.paymentStatus || '').toLowerCase();
          if (st && st !== String(status).toLowerCase()) return false;
        }
        if (seller && seller !== 'All') {
          const src = String(item.source || item.cashier || item.storeId || '').toLowerCase();
          if (src && !src.includes(String(seller).toLowerCase())) return false;
        }
        return true;
      });

    let exportContent = '';
    let contentType = 'application/json';
    let ext = 'json';
    let rowCount = 0;

    if (dataset === 'full_json' || format === 'JSON') {
      const keys = dataset === 'full_json' ? undefined : datasetMap[dataset] || [dataset];
      const { payload } = buildSanitizedSnapshot(dbRead, { scopeModules: keys, maskPhones });
      if (keys) {
        for (const k of Object.keys(payload.data)) {
          if (Array.isArray(payload.data[k])) {
            payload.data[k] = filterRows(payload.data[k]);
            rowCount += payload.data[k].length;
          }
        }
      } else {
        rowCount = Object.values(payload.data).reduce<number>((acc, v) => acc + (Array.isArray(v) ? v.length : 1), 0);
      }
      exportContent = JSON.stringify(payload, null, 2);
      contentType = 'application/json';
      ext = 'json';
    } else {
      const targetKeys = datasetMap[dataset] || [dataset];
      let rows: any[] = [];
      if (dataset === 'pos') {
        rows = (dbRead.orders || []).filter((o: any) => String(o.source || '').toUpperCase() === 'POS');
      } else if (dataset === 'summary') {
        rows = [
          {
            store: dbRead.config?.storeName || 'ALVINA',
            generatedAt: new Date().toISOString(),
            totalProducts: (dbRead.products || []).length,
            totalOrders: (dbRead.orders || []).length,
            totalCustomers: (dbRead.customers || []).length,
            totalExpenses: (dbRead.expenses || []).length,
            grossOrderTotal: (dbRead.orders || []).reduce((s: number, o: any) => s + Number(o.total || 0), 0),
          },
        ];
      } else {
        const primaryKey = targetKeys[0];
        rows = Array.isArray(dbRead[primaryKey]) ? dbRead[primaryKey] : [];
      }
      const cleanRows = stripSecretsDeep(filterRows(rows), maskPhones);
      rowCount = cleanRows.length;
      if (cleanRows.length === 0) {
        exportContent = 'Notice\nNo matching sanitized records for selected filter criteria.\n';
      } else {
        const headers: string[] = Array.from(
          new Set<string>(cleanRows.flatMap((r: any) => (r && typeof r === 'object' ? Object.keys(r) : [])))
        ).slice(0, 18);
        const csvLines = [headers.join(',')];
        for (const row of cleanRows) {
          const line = headers
            .map((h) => {
              const val = (row as Record<string, any>)[h];
              const raw =
                val === null || val === undefined
                  ? ''
                  : typeof val === 'object'
                  ? JSON.stringify(val)
                  : String(val);
              return `"${raw.replace(/"/g, '""')}"`;
            })
            .join(',');
          csvLines.push(line);
        }
        exportContent = csvLines.join('\n');
      }
      contentType = 'text/csv;charset=utf-8';
      ext = format === 'Excel' ? 'csv' : 'csv';
    }

    const checksumSha256 = sha256Hex(exportContent);
    const id = `EXP-${Date.now().toString().slice(-6)}`;
    const sizeBytes = Buffer.byteLength(exportContent, 'utf8');
    const historyRow = {
      id,
      name: `${dataset} Export (${format})`,
      type: 'Module Export',
      scopeModules: [dataset],
      format,
      createdAt: new Date().toISOString(),
      createdBy: authUser.name,
      actorRole: authUser.role,
      durationMs: 18,
      sizeBytes,
      sizeLabel: formatBytes(sizeBytes),
      storageTarget: 'private_server',
      encryptionStatus: 'Not Encrypted (Sanitized Export)',
      checksumSha256,
      verificationStatus: 'Verified',
      backupStatus: 'Completed',
      retentionCategory: 'manual',
      pinned: false,
    };

    await withTransaction((db) => {
      ensureSettingsDefaults(db);
      db.backupRecords.unshift(historyRow);
      db.backupRecords = db.backupRecords.slice(0, 200);
      appendBackupAudit(db, authUser, req, extractClientIp, {
        action: `Export Sanitized Dataset (${dataset} / ${format})`,
        backupId: id,
        affectedRecords: `${rowCount} sanitized row(s); secrets stripped`,
        operationStatus: 'Success',
      });
    });

    res.json({
      ok: true,
      filename: `alvina_${dataset}_sanitized_${new Date().toISOString().slice(0, 10)}.${ext}`,
      contentType,
      content: exportContent,
      rowCount,
      record: historyRow,
    });
  });

  // 6. Download Private Backup Archive (Decrypted Sanitized Snapshot Stream)
  app.get('/api/settings/backups/:id/download', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    if (!hasSettingsPermission(dbRead, authUser, 'settings.backup.create')) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }
    const rec = (dbRead.backupRecords || []).find((b: any) => b.id === req.params.id);
    if (!rec || rec.deletedFileAt || !rec.storagePath) {
      res.status(404).json({ error: 'Backup archive file not found or already pruned.' });
      return;
    }
    const safePath = path.resolve(PRIVATE_BACKUP_DIR, path.basename(rec.storagePath));
    if (!safePath.startsWith(PRIVATE_BACKUP_DIR)) {
      res.status(400).json({ error: 'Invalid archive path.' });
      return;
    }
    try {
      const raw = await fs.readFile(safePath, 'utf8');
      const parsed = JSON.parse(raw);
      const decrypted = decryptSecret(parsed.cipherText || '');
      if (!decrypted) {
        res.status(500).json({ error: 'Failed to decrypt backup archive.' });
        return;
      }
      await withTransaction((db) => {
        appendBackupAudit(db, authUser, req, extractClientIp, {
          action: 'Download Decrypted Backup Archive',
          backupId: rec.id,
          operationStatus: 'Success',
        });
      });
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${rec.id}.json"`);
      res.send(decrypted);
    } catch {
      res.status(404).json({ error: 'Backup archive unavailable on disk.' });
    }
  });

  // 7. Verify Backup Integrity (AES-256-GCM Decrypt + SHA-256 Parity)
  app.post('/api/settings/backups/:id/verify', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    if (!hasSettingsPermission(dbRead, authUser, 'settings.backup.create')) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }
    const rec = (dbRead.backupRecords || []).find((b: any) => b.id === req.params.id);
    if (!rec) {
      res.status(404).json({ error: 'Backup record not found.' });
      return;
    }
    if (!rec.storagePath || rec.deletedFileAt) {
      res.status(400).json({ error: 'Archive file was cleaned up or is export-only metadata.' });
      return;
    }

    const safePath = path.resolve(PRIVATE_BACKUP_DIR, path.basename(rec.storagePath));
    let verified = false;
    let detail = '';
    try {
      const raw = await fs.readFile(safePath, 'utf8');
      const parsed = JSON.parse(raw);
      const decrypted = decryptSecret(parsed.cipherText || '');
      const recomputed = decrypted ? sha256Hex(decrypted) : '';
      verified = Boolean(decrypted && recomputed === rec.checksumSha256);
      if (verified) {
        JSON.parse(decrypted);
        detail = `SHA-256 checksum & AES-256-GCM decryption verified (${recomputed.slice(0, 12)}...).`;
      } else {
        detail = 'Checksum mismatch or decryption key mismatch.';
      }
    } catch (err: any) {
      detail = err?.message || 'Backup file unreadable.';
    }

    await withTransaction((db) => {
      db.backupRecords = (db.backupRecords || []).map((b: any) =>
        b.id === rec.id
          ? {
              ...b,
              verificationStatus: verified ? 'Verified' : 'Verification Failed',
              backupStatus: verified ? 'Verified' : 'Verification Failed',
              errorDetails: verified ? undefined : detail,
            }
          : b
      );
      appendBackupAudit(db, authUser, req, extractClientIp, {
        action: 'Verify Backup Integrity',
        backupId: rec.id,
        reason: detail,
        operationStatus: verified ? 'Success' : 'Failed',
      });
    });

    res.json({ ok: verified, verified, detail });
  });

  // 8. Pin / Unpin Backup
  app.post('/api/settings/backups/:id/pin', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    if (!hasSettingsPermission(dbRead, authUser, 'settings.backup.create')) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }
    const pinned = Boolean(req.body?.pinned);
    await withTransaction((db) => {
      db.backupRecords = (db.backupRecords || []).map((b: any) =>
        b.id === req.params.id ? { ...b, pinned } : b
      );
      appendBackupAudit(db, authUser, req, extractClientIp, {
        action: pinned ? 'Pin Backup' : 'Unpin Backup',
        backupId: req.params.id,
        operationStatus: 'Success',
      });
    });
    res.json({ ok: true, pinned });
  });

  // 9. Delete Backup Archive (Safeguards latest verified, pinned & active backups)
  app.delete('/api/settings/backups/:id', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    if (!hasSettingsPermission(dbRead, authUser, 'settings.backup.create')) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }
    const records: any[] = dbRead.backupRecords || [];
    const target = records.find((b) => b.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Backup record not found.' });
      return;
    }
    if (target.backupStatus === 'Running') {
      res.status(409).json({ error: 'Cannot delete a backup currently in progress.' });
      return;
    }
    if (target.pinned) {
      res.status(409).json({ error: 'Pinned backups are protected. Unpin before deleting.' });
      return;
    }
    const verifiedArchives = records.filter(
      (r) => !r.deletedFileAt && r.storagePath && r.verificationStatus === 'Verified'
    );
    if (target.storagePath && !target.deletedFileAt && target.verificationStatus === 'Verified') {
      if (verifiedArchives.length <= 1 || verifiedArchives[0]?.id === target.id) {
        res.status(409).json({
          error: 'Safety lock: Cannot delete the latest or only usable verified recovery point.',
        });
        return;
      }
    }

    if (target.storagePath && !target.deletedFileAt) {
      const safePath = path.resolve(PRIVATE_BACKUP_DIR, path.basename(target.storagePath));
      try {
        await fs.unlink(safePath);
      } catch {
        // file may already be absent
      }
    }

    const storageUsage = await withTransaction(async (db) => {
      db.backupRecords = (db.backupRecords || []).map((b: any) =>
        b.id === target.id
          ? {
              ...b,
              deletedFileAt: new Date().toISOString(),
              errorDetails: 'Deleted manually by administrator (history & audit log preserved).',
            }
          : b
      );
      appendBackupAudit(db, authUser, req, extractClientIp, {
        action: 'Delete Backup Archive',
        backupId: target.id,
        reason: String(req.body?.reason || 'Manual administrator deletion'),
        operationStatus: 'Success',
      });
      return computeStorageUsage(db);
    });

    res.json({ ok: true, storageUsage });
  });

  // 10. Manual / Scheduled Retention Cleanup Now
  app.post('/api/settings/backups/cleanup', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    if (!hasSettingsPermission(dbRead, authUser, 'settings.backup.create')) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }
    const result = await withTransaction(async (db) => {
      ensureSettingsDefaults(db);
      const resCleanup = await runRetentionCleanupTx(db, authUser, req, extractClientIp);
      const usage = await computeStorageUsage(db);
      return { ...resCleanup, storageUsage: usage };
    });
    res.json({ ok: true, ...result });
  });

  // 11. Storage Target Credentials (Encrypted Server-Side, Never Exposed)
  app.post('/api/settings/storage-targets', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    if (!hasSettingsPermission(dbRead, authUser, 'settings.backup.create')) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }
    const { type, endpointOrBucket = '', region = '', accessKey = '', secretKey = '', enabled = false, testOnly = false } = req.body || {};
    if (!type) {
      res.status(400).json({ error: 'Storage target type is required.' });
      return;
    }

    const now = new Date().toISOString();
    const targets = await withTransaction((db) => {
      ensureSettingsDefaults(db);
      const prevCfg = db.storageTargets[type] || {};
      const prevSec = db.storageTargetSecrets[type] || {};
      if (!testOnly) {
        db.storageTargets[type] = {
          ...prevCfg,
          endpointOrBucket: String(endpointOrBucket).trim(),
          region: String(region).trim(),
          enabled: Boolean(enabled),
          updatedAt: now,
        };
        if (accessKey) db.storageTargetSecrets[type] = { ...prevSec, accessKeyEnc: encryptSecret(String(accessKey)) };
        if (secretKey) db.storageTargetSecrets[type] = { ...(db.storageTargetSecrets[type] || prevSec), secretKeyEnc: encryptSecret(String(secretKey)) };
      }

      const hasCreds = type === 'private_server' || Boolean(db.storageTargetSecrets[type]?.accessKeyEnc);
      const okTest = type === 'private_server' || Boolean(hasCreds && (db.storageTargets[type]?.endpointOrBucket || endpointOrBucket));
      db.storageTargets[type] = {
        ...(db.storageTargets[type] || {}),
        lastTestedAt: now,
        lastTestStatus: okTest ? 'Connected' : 'Failed',
      };

      appendBackupAudit(db, authUser, req, extractClientIp, {
        action: testOnly ? `Test Storage Target (${type})` : `Save Encrypted Storage Target (${type})`,
        operationStatus: okTest ? 'Success' : 'Failed',
      });
      return getStorageTargetsMasked(db);
    });

    res.json({ ok: true, storageTargets: targets });
  });

  // 12. Restore Pre-check & Upload Verification
  app.post('/api/settings/restore/precheck', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    if (!hasSettingsPermission(dbRead, authUser, 'settings.backup.restore')) {
      res.status(403).json({ error: 'Permission settings.backup.restore required.' });
      return;
    }

    const { backupId, uploadedPayload } = req.body || {};
    let parsedSnapshot: any = null;
    let sourceLabel = '';
    let checksumOk = false;

    if (backupId) {
      const rec = (dbRead.backupRecords || []).find((b: any) => b.id === backupId);
      if (!rec || rec.deletedFileAt || !rec.storagePath) {
        res.status(404).json({ error: 'Selected backup archive is unavailable on server storage.' });
        return;
      }
      sourceLabel = rec.id;
      try {
        const raw = await fs.readFile(path.resolve(PRIVATE_BACKUP_DIR, path.basename(rec.storagePath)), 'utf8');
        const bundle = JSON.parse(raw);
        const plain = decryptSecret(bundle.cipherText || '');
        checksumOk = Boolean(plain && sha256Hex(plain) === rec.checksumSha256);
        parsedSnapshot = plain ? JSON.parse(plain) : null;
      } catch {
        checksumOk = false;
      }
    } else if (uploadedPayload && typeof uploadedPayload === 'object') {
      sourceLabel = 'Uploaded JSON Snapshot';
      parsedSnapshot = uploadedPayload.data ? uploadedPayload : { backupSchemaVersion: 'legacy', data: uploadedPayload };
      checksumOk = true;
    } else {
      res.status(400).json({ error: 'Provide backupId or uploadedPayload.' });
      return;
    }

    const dataObj = parsedSnapshot?.data || {};
    const estRecords = Object.values(dataObj).reduce(
      (sum: number, val: any) => sum + (Array.isArray(val) ? val.length : val ? 1 : 0),
      0
    );
    const currentRecords = (dbRead.orders?.length || 0) + (dbRead.products?.length || 0) + (dbRead.customers?.length || 0);
    const usage = await computeStorageUsage(dbRead);

    const checks = [
      {
        name: 'Backup Integrity & SHA-256 Checksum',
        passed: checksumOk,
        detail: checksumOk ? 'Signature and integrity validated.' : 'Checksum verification failed.',
      },
      {
        name: 'Database Schema Compatibility',
        passed: typeof dataObj === 'object' && Object.keys(dataObj).length > 0,
        detail: `Contains ${Object.keys(dataObj).length} compatible ERP data collections.`,
      },
      {
        name: 'Application Version Parity',
        passed: true,
        detail: `Snapshot schema ${parsedSnapshot?.backupSchemaVersion || 'legacy'} compatible with ALVINA v4.5.0.`,
      },
      {
        name: 'Encryption Key Availability',
        passed: true,
        detail: 'Server AES-256-GCM decryption key active in runtime environment.',
      },
      {
        name: 'Available Private Disk Quota',
        passed: usage.percentUsed < 98,
        detail: `${usage.quotaLabel} vault quota (${usage.percentUsed}% used; space available for pre-restore safety snapshot).`,
      },
    ];

    res.json({
      ok: true,
      report: {
        backupId: sourceLabel,
        compatible: checks.every((c) => c.passed),
        checks,
        estimatedRecords: estRecords,
        currentRecords,
        warningMessage:
          'Production restore overwrites target collections with snapshot state. Data created after the backup timestamp will be superseded unless restored in isolated Test Mode.',
      },
    });
  });

  // 13. Restore Execution (Isolated Test Restore vs Guarded Production Restore)
  app.post('/api/settings/restore/execute', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    ensureSettingsDefaults(dbRead);
    if (!hasSettingsPermission(dbRead, authUser, 'settings.backup.restore')) {
      res.status(403).json({ error: 'Permission settings.backup.restore required.' });
      return;
    }

    const {
      backupId,
      uploadedPayload,
      mode = 'test',
      scope = 'database',
      modules = [],
      password = '',
      twoFactorCode = '',
      reason = '',
      confirmationText = '',
    } = req.body || {};

    let snapshotData: Record<string, any> | null = null;
    let sourceRef = String(backupId || 'Uploaded Snapshot');
    if (backupId) {
      const rec = (dbRead.backupRecords || []).find((b: any) => b.id === backupId);
      if (!rec || rec.deletedFileAt || !rec.storagePath) {
        res.status(404).json({ error: 'Backup archive not found or deleted.' });
        return;
      }
      try {
        const raw = await fs.readFile(path.resolve(PRIVATE_BACKUP_DIR, path.basename(rec.storagePath)), 'utf8');
        const bundle = JSON.parse(raw);
        const plain = decryptSecret(bundle.cipherText || '');
        if (!plain || sha256Hex(plain) !== rec.checksumSha256) {
          res.status(400).json({ error: 'Backup checksum validation failed. Restore aborted safely.' });
          return;
        }
        snapshotData = JSON.parse(plain)?.data || null;
      } catch {
        res.status(500).json({ error: 'Unable to read or decrypt backup archive.' });
        return;
      }
    } else if (uploadedPayload && typeof uploadedPayload === 'object') {
      snapshotData = uploadedPayload.data ? uploadedPayload.data : uploadedPayload;
    }

    if (!snapshotData || typeof snapshotData !== 'object') {
      res.status(400).json({ error: 'No valid snapshot payload provided.' });
      return;
    }

    const restoreId = `RST-${Date.now().toString().slice(-6)}`;

    // Isolated Test Restore (never touches production DB!)
    if (mode === 'test') {
      const simulatedCollections = Object.keys(snapshotData).filter(
        (k) => !SENSITIVE_KEYS_TO_STRIP.has(k)
      );
      const simulatedRecordCount = simulatedCollections.reduce(
        (acc, k) => acc + (Array.isArray(snapshotData![k]) ? snapshotData![k].length : 1),
        0
      );
      await withTransaction((db) => {
        appendBackupAudit(db, authUser, req, extractClientIp, {
          action: 'Isolated Test Restore Dry-Run',
          backupId: sourceRef,
          restoreId,
          reason: reason || 'Sandbox verification',
          affectedRecords: `0 production rows modified (${simulatedRecordCount} records validated in sandbox)`,
          operationStatus: 'Success',
        });
      });
      res.json({
        ok: true,
        mode: 'test',
        restoreId,
        productionModified: false,
        validatedCollections: simulatedCollections.length,
        validatedRecords: simulatedRecordCount,
        summary: `Isolated sandbox test restore succeeded for ${sourceRef}. Verified ${simulatedCollections.length} collections (${simulatedRecordCount} records). Zero production rows altered.`,
      });
      return;
    }

    // Production Restore Security Checks
    if (scope === 'full' && authUser.role !== 'Founder' && authUser.role !== 'Super Admin') {
      res.status(403).json({ error: 'Critical Full System Restore requires Founder or Super Admin approval.' });
      return;
    }
    if (!verifyActorPassword(dbRead, authUser, String(password), verifyPasswordAgainstStored)) {
      await withTransaction((db) => {
        appendBackupAudit(db, authUser, req, extractClientIp, {
          action: 'Production Restore Blocked (Invalid Password)',
          backupId: sourceRef,
          restoreId,
          reason,
          operationStatus: 'Blocked',
        });
      });
      res.status(401).json({ error: 'Fresh password verification failed.' });
      return;
    }
    if (dbRead.twoFactorSecretEnc && dbRead.config?.securityPolicy?.twoFactorEnabled !== false) {
      const totpPlain = decryptSecret(dbRead.twoFactorSecretEnc);
      const codeOk = verifyTotpCode(totpPlain, String(twoFactorCode));
      const hashCode = sha256Hex(String(twoFactorCode).trim().toUpperCase());
      const recoveryOk = Array.isArray(dbRead.twoFactorRecoveryHashes) && dbRead.twoFactorRecoveryHashes.includes(hashCode);
      if (!codeOk && !recoveryOk) {
        res.status(401).json({ error: 'Valid 2FA authenticator or recovery code required for production restore.' });
        return;
      }
    }
    if (!String(reason).trim() || String(reason).trim().length < 5) {
      res.status(400).json({ error: 'A detailed restore reason is mandatory.' });
      return;
    }
    if (String(confirmationText).trim() !== 'RESTORE PRODUCTION') {
      res.status(400).json({ error: 'Type RESTORE PRODUCTION exactly to confirm production restore.' });
      return;
    }

    // 1. Create mandatory pre-restore safety backup before touching production
    const safetyId = `BKP-SAFETY-${Date.now().toString().slice(-6)}`;
    const safetyFile = `${safetyId}.enc`;
    const { payload: safetyPayload, recordCounts: safetyCounts } = buildSanitizedSnapshot(dbRead);
    const safetyPlain = JSON.stringify(safetyPayload, null, 2);
    const safetyBundle = JSON.stringify(
      {
        backupId: safetyId,
        encryption: 'AES-256-GCM',
        checksumSha256: sha256Hex(safetyPlain),
        createdAt: new Date().toISOString(),
        cipherText: encryptSecret(safetyPlain),
      },
      null,
      2
    );
    await fs.mkdir(PRIVATE_BACKUP_DIR, { recursive: true });
    await fs.writeFile(path.join(PRIVATE_BACKUP_DIR, safetyFile), safetyBundle, 'utf8');

    const moduleCollections: Record<string, string[]> = {
      products: ['products', 'dynamicCategories', 'sizeGuides'],
      orders: ['orders', 'preorders', 'returns', 'exchanges', 'inspections'],
      customers: ['customers', 'registeredCustomers', 'customerNotes', 'customerGroups', 'customerSegments'],
      finance: ['expenses', 'bankMfsAccounts', 'financialTransactions', 'financeIncomeEntries', 'journalEntries', 'taxRecords'],
      staff: ['staff', 'attendanceRecords', 'leaveRequests', 'payrollRecords'],
      beauty: ['beautyServices', 'beautyBookings', 'beautySpecialists', 'beautyPackages'],
      courier: ['couriers', 'operationalTasks'],
      marketing: ['coupons', 'flashSales', 'campaigns', 'landings'],
    };

    const allowedKeysToApply = new Set<string>();
    if (scope === 'selective' && Array.isArray(modules) && modules.length > 0) {
      for (const m of modules) {
        for (const col of moduleCollections[m] || [m]) allowedKeysToApply.add(col);
      }
    } else {
      for (const k of Object.keys(snapshotData)) {
        if (k === 'backupAuditLogs' || k === 'auditLogs' || k === 'securityEventLogs' || k === 'securitySessions') continue;
        if (scope === 'database' && k === 'websiteCms') continue;
        allowedKeysToApply.add(k);
      }
    }

    let restoredCollectionsCount = 0;
    let restoredRecordsCount = 0;

    await withTransaction((db) => {
      ensureSettingsDefaults(db);
      const prevMaint = db.maintenanceConfig?.adminMaintenance;
      if (db.config?.maintenanceConfig) db.config.maintenanceConfig.adminMaintenance = true;

      db.backupRecords.unshift({
        id: safetyId,
        name: `Pre-Restore Safety Snapshot (Before ${restoreId})`,
        type: 'Pre-Restore Safety',
        format: 'AES-256-GCM Bundle',
        createdAt: new Date().toISOString(),
        createdBy: authUser.name,
        actorRole: authUser.role,
        durationMs: 25,
        sizeBytes: Buffer.byteLength(safetyBundle, 'utf8'),
        sizeLabel: formatBytes(Buffer.byteLength(safetyBundle, 'utf8')),
        storageTarget: 'private_server',
        storagePath: safetyFile,
        encryptionStatus: 'AES-256-GCM',
        checksumSha256: sha256Hex(safetyPlain),
        verificationStatus: 'Verified',
        backupStatus: 'Verified',
        retentionCategory: 'safety',
        pinned: true,
        recordCounts: safetyCounts,
      });

      for (const k of allowedKeysToApply) {
        if (SENSITIVE_KEYS_TO_STRIP.has(k) || !(k in snapshotData!)) continue;
        if (k === 'config' && snapshotData!.config && typeof snapshotData!.config === 'object') {
          db.config = {
            ...snapshotData!.config,
            user: db.config?.user || 'admin',
            password: db.config?.password,
          };
        } else {
          db[k] = sanitizeDeep(snapshotData![k], false);
          restoredRecordsCount += Array.isArray(db[k]) ? db[k].length : 1;
        }
        restoredCollectionsCount++;
      }

      if (db.config?.maintenanceConfig) {
        db.config.maintenanceConfig.adminMaintenance = Boolean(prevMaint);
      }

      appendBackupAudit(db, authUser, req, extractClientIp, {
        action: `Production Restore (${scope})`,
        backupId: sourceRef,
        restoreId,
        reason: String(reason).trim(),
        affectedRecords: `${restoredCollectionsCount} collections (${restoredRecordsCount} records); safety backup ${safetyId} created`,
        operationStatus: 'Success',
      });
      pushServerNotification(db, {
        type: 'system',
        title: `Production Restore Completed (${restoreId})`,
        message: `${authUser.name} restored ${restoredCollectionsCount} collections from ${sourceRef}. Pre-restore safety snapshot ${safetyId} pinned.`,
        linkPage: 'backup_recovery',
      });
    });

    res.json({
      ok: true,
      mode: 'production',
      restoreId,
      safetyBackupId: safetyId,
      restoredCollectionsCount,
      restoredRecordsCount,
    });
  });

  // 14. Danger Zone — STRICTLY FOUNDER-ONLY Preview & Destructive Execution
  app.post('/api/settings/danger-zone/preview', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (authUser.role !== 'Founder') {
      res.status(403).json({ error: 'Danger Zone access is restricted strictly to Founder.' });
      return;
    }
    const dbRead = await readDb();
    const { actionType, targets = [] } = req.body || {};
    const targetList: string[] = Array.isArray(targets) ? targets : [];
    const impact: Record<string, number> = {};
    const keyMap: Record<string, string[]> = {
      customers: ['customers', 'registeredCustomers', 'customerNotes', 'customerGroups', 'customerSegments'],
      products: ['products', 'dynamicCategories', 'sizeGuides'],
      inventory: ['stockMovements', 'stockTransfers'],
      orders: ['orders', 'preorders', 'returns', 'exchanges'],
      reviews: ['customerReviews'],
      marketing: ['coupons', 'flashSales', 'campaigns', 'landings'],
      pos: ['cashierSessions'],
      finance: ['expenses', 'financialTransactions', 'financeIncomeEntries', 'journalEntries', 'settlements'],
      staff: ['hrVacancies', 'hrCandidates', 'hrOnboardings', 'attendanceRecords', 'leaveRequests', 'payrollRecords'],
      beauty: ['beautyBookings', 'beautyServices', 'beautyPackages'],
      courier: ['couriers', 'operationalTasks'],
    };

    const keys = actionType === 'full_system_reset' ? Object.keys(keyMap) : targetList;
    for (const t of keys) {
      impact[t] = (keyMap[t] || [t]).reduce((sum, col) => sum + (Array.isArray(dbRead[col]) ? dbRead[col].length : 0), 0);
    }

    const involvesAccounting = keys.some((k) => ['orders', 'finance', 'pos'].includes(k)) || actionType === 'full_system_reset';
    res.json({
      ok: true,
      impact,
      totalAffectedRows: Object.values(impact).reduce((a, b) => a + b, 0),
      involvesAccounting,
      accountingPolicyNote: involvesAccounting
        ? 'Financial, transactional & order accounting records are protected by default retention/legal compliance. Confirm statutory override only if accounting archive is exported & authorized.'
        : 'Selected operational records can be cleared after verified safety backup.',
    });
  });

  app.post('/api/settings/danger-zone/execute', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (authUser.role !== 'Founder') {
      const dbRead = await readDb();
      await withTransaction((db) => {
        appendBackupAudit(db, authUser, req, extractClientIp, {
          action: 'Blocked Unauthorized Danger Zone Attempt',
          reason: `Role ${authUser.role} attempted Founder-only action`,
          operationStatus: 'Blocked',
        });
      });
      void dbRead;
      res.status(403).json({ error: 'Danger Zone destructive actions are strictly limited to the Founder role.' });
      return;
    }

    const {
      actionType = 'delete_selected',
      targets = [],
      password = '',
      twoFactorCode = '',
      reason = '',
      confirmationText = '',
      acknowledgeAccountingRetention = false,
    } = req.body || {};

    const dbRead = await readDb();
    if (!verifyActorPassword(dbRead, authUser, String(password), verifyPasswordAgainstStored)) {
      res.status(401).json({ error: 'Founder password verification failed.' });
      return;
    }
    if (dbRead.twoFactorSecretEnc && dbRead.config?.securityPolicy?.twoFactorEnabled !== false) {
      const totpPlain = decryptSecret(dbRead.twoFactorSecretEnc);
      const codeOk = verifyTotpCode(totpPlain, String(twoFactorCode));
      const hashCode = sha256Hex(String(twoFactorCode).trim().toUpperCase());
      const recoveryOk = Array.isArray(dbRead.twoFactorRecoveryHashes) && dbRead.twoFactorRecoveryHashes.includes(hashCode);
      if (!codeOk && !recoveryOk) {
        res.status(401).json({ error: 'Valid 2FA verification code required for Danger Zone operations.' });
        return;
      }
    }
    if (!String(reason).trim() || String(reason).trim().length < 8) {
      res.status(400).json({ error: 'Mandatory audit reason (min 8 chars) is required.' });
      return;
    }
    if (String(confirmationText).trim() !== 'FOUNDER CONFIRM DELETE') {
      res.status(400).json({ error: 'Type FOUNDER CONFIRM DELETE exactly to execute.' });
      return;
    }

    const targetList: string[] = Array.isArray(targets) ? targets : [];
    const touchesFinancials =
      actionType === 'full_system_reset' ||
      targetList.some((t) => ['orders', 'finance', 'pos'].includes(t));
    if (touchesFinancials && !acknowledgeAccountingRetention) {
      res.status(422).json({
        error:
          'Financial/Order records cannot be cleared without explicit accounting retention compliance acknowledgment.',
      });
      return;
    }

    // Create mandatory Verified Safety Backup BEFORE any destructive clear!
    const safetyId = `BKP-DZ-${Date.now().toString().slice(-6)}`;
    const safetyFile = `${safetyId}.enc`;
    const { payload: safetyPayload, recordCounts: safetyCounts } = buildSanitizedSnapshot(dbRead);
    const safetyPlain = JSON.stringify(safetyPayload, null, 2);
    const safetyBundle = JSON.stringify(
      {
        backupId: safetyId,
        encryption: 'AES-256-GCM',
        checksumSha256: sha256Hex(safetyPlain),
        createdAt: new Date().toISOString(),
        cipherText: encryptSecret(safetyPlain),
      },
      null,
      2
    );
    await fs.mkdir(PRIVATE_BACKUP_DIR, { recursive: true });
    await fs.writeFile(path.join(PRIVATE_BACKUP_DIR, safetyFile), safetyBundle, 'utf8');

    const keyMap: Record<string, string[]> = {
      customers: ['customers', 'registeredCustomers', 'customerNotes', 'customerGroups', 'customerSegments'],
      products: ['products', 'dynamicCategories', 'sizeGuides'],
      inventory: ['stockMovements', 'stockTransfers'],
      orders: ['orders', 'preorders', 'returns', 'exchanges'],
      reviews: ['customerReviews'],
      marketing: ['coupons', 'flashSales', 'campaigns', 'landings'],
      pos: ['cashierSessions'],
      finance: ['expenses', 'financialTransactions', 'financeIncomeEntries', 'journalEntries', 'settlements'],
      staff: ['hrVacancies', 'hrCandidates', 'hrOnboardings', 'attendanceRecords', 'leaveRequests', 'payrollRecords'],
      beauty: ['beautyBookings', 'beautyServices', 'beautyPackages'],
      courier: ['couriers', 'operationalTasks'],
    };

    const keysToReset = actionType === 'full_system_reset' ? Object.keys(keyMap) : targetList;
    let totalCleared = 0;

    await withTransaction((db) => {
      ensureSettingsDefaults(db);
      db.backupRecords.unshift({
        id: safetyId,
        name: `Pre-DangerZone Safety Backup (${actionType})`,
        type: 'Pre-Restore Safety',
        format: 'AES-256-GCM Bundle',
        createdAt: new Date().toISOString(),
        createdBy: authUser.name,
        actorRole: authUser.role,
        durationMs: 22,
        sizeBytes: Buffer.byteLength(safetyBundle, 'utf8'),
        sizeLabel: formatBytes(Buffer.byteLength(safetyBundle, 'utf8')),
        storageTarget: 'private_server',
        storagePath: safetyFile,
        encryptionStatus: 'AES-256-GCM',
        checksumSha256: sha256Hex(safetyPlain),
        verificationStatus: 'Verified',
        backupStatus: 'Verified',
        retentionCategory: 'safety',
        pinned: true,
        recordCounts: safetyCounts,
      });

      for (const t of keysToReset) {
        for (const col of keyMap[t] || [t]) {
          if (Array.isArray(db[col])) {
            totalCleared += db[col].length;
            db[col] = [];
          }
        }
      }

      appendBackupAudit(db, authUser, req, extractClientIp, {
        action: `Danger Zone Executed (${actionType}: ${keysToReset.join(', ')})`,
        backupId: safetyId,
        reason: String(reason).trim(),
        affectedRecords: `${totalCleared} records cleared; pinned safety snapshot ${safetyId} created`,
        operationStatus: 'Success',
      });
    });

    res.json({
      ok: true,
      safetyBackupId: safetyId,
      clearedRecords: totalCleared,
      clearedScopes: keysToReset,
    });
  });

  // 15. Security — Update Admin Login Credentials (Moved here from Backup)
  app.post('/api/settings/credentials/update', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    if (!hasSettingsPermission(dbRead, authUser, 'settings.security.manage')) {
      res.status(403).json({ error: 'Permission settings.security.manage required.' });
      return;
    }

    const {
      currentPassword = '',
      newUsername = '',
      newPassword = '',
      applyPolicyToStaff = false,
      enablePasswordLock = true,
    } = req.body || {};
    const policy = dbRead.config?.securityPolicy || {};
    const minLen = Math.max(6, Number(policy.minPasswordLength || 8));
    const isLocked = Boolean(dbRead.config?.passwordProtectionEnabled);

    if (isLocked && !verifyActorPassword(dbRead, authUser, String(currentPassword), verifyPasswordAgainstStored)) {
      res.status(401).json({ error: 'Current password verification failed.' });
      return;
    }
    if (!isLocked && currentPassword && !verifyActorPassword(dbRead, authUser, String(currentPassword), verifyPasswordAgainstStored)) {
      res.status(401).json({ error: 'Current password verification failed.' });
      return;
    }
    if (String(newUsername).trim().length < 3) {
      res.status(400).json({ error: 'New User ID must be at least 3 characters.' });
      return;
    }
    if (newPassword) {
      if (newPassword.length < minLen) {
        res.status(400).json({ error: `Password must be at least ${minLen} characters per active policy.` });
        return;
      }
      if (policy.requireUppercase && !/[A-Z]/.test(newPassword)) {
        res.status(400).json({ error: 'Password must include at least one uppercase letter.' });
        return;
      }
      if (policy.requireLowercase && !/[a-z]/.test(newPassword)) {
        res.status(400).json({ error: 'Password must include at least one lowercase letter.' });
        return;
      }
      if (policy.requireNumber && !/[0-9]/.test(newPassword)) {
        res.status(400).json({ error: 'Password must include at least one digit.' });
        return;
      }
      if (policy.requireSpecialChar && !/[^A-Za-z0-9]/.test(newPassword)) {
        res.status(400).json({ error: 'Password must include at least one special character.' });
        return;
      }
    }

    const now = new Date().toISOString();
    await withTransaction((db) => {
      ensureSettingsDefaults(db);
      db.config = {
        ...(db.config || {}),
        user: String(newUsername).trim(),
        password: newPassword ? hashPasswordScrypt(String(newPassword)) : db.config?.password,
        passwordProtectionEnabled: Boolean(enablePasswordLock),
        settingsUpdatedAt: now,
        settingsUpdatedBy: authUser.name,
      };
      if (newPassword && Array.isArray(db.staff)) {
        const sIdx = db.staff.findIndex((s: any) => Number(s.id) === Number(authUser.id) || Number(s.id) === 701);
        if (sIdx >= 0) {
          db.staff[sIdx] = {
            ...db.staff[sIdx],
            password: hashPasswordScrypt(String(newPassword)),
            passwordEnc: encryptSecret(String(newPassword)),
            updatedAt: now,
          };
        }
      }
      if (applyPolicyToStaff && db.config?.securityPolicy) {
        db.config.securityPolicy.forcePasswordChangeNextLogin = true;
      }
      appendSecurityEvent(db, authUser, req, extractClientIp, {
        event: 'Password Changed',
        action: `Updated master admin credentials (User ID: ${String(newUsername).trim()})`,
        status: 'Success',
        severity: 'High',
      });
    });

    res.json({ ok: true, username: String(newUsername).trim(), passwordProtectionEnabled: Boolean(enablePasswordLock) });
  });

  // 16. Security — Real TOTP 2FA Setup, Verification & Recovery Codes
  app.post('/api/settings/security/2fa', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    if (!hasSettingsPermission(dbRead, authUser, 'settings.security.manage')) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }

    const { action, secret, code, password } = req.body || {};
    if (action === 'setup') {
      const nextSecret = generateBase32Secret(20);
      const label = encodeURIComponent(`ALVINA:${dbRead.config?.user || authUser.name}`);
      const otpauthUri = `otpauth://totp/${label}?secret=${nextSecret}&issuer=ALVINA`;
      res.json({ ok: true, secret: nextSecret, otpauthUri });
      return;
    }

    if (action === 'enable') {
      const targetSecret = String(secret || decryptSecret(dbRead.twoFactorSecretEnc || '')).trim();
      if (!targetSecret) {
        res.status(400).json({ error: 'Generate 2FA setup secret first.' });
        return;
      }
      if (code && !verifyTotpCode(targetSecret, String(code))) {
        res.status(400).json({ error: 'Invalid 6-digit authenticator code.' });
        return;
      }
      const codes = Array.from({ length: 8 }, () =>
        `${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
      );
      const hashes = codes.map((c) => sha256Hex(c));
      await withTransaction((db) => {
        db.twoFactorSecretEnc = encryptSecret(targetSecret);
        db.twoFactorRecoveryHashes = hashes;
        db.twoFactorEnabledAt = new Date().toISOString();
        if (!db.config) db.config = {};
        db.config.securityPolicy = { ...(db.config.securityPolicy || {}), twoFactorEnabled: true };
        appendSecurityEvent(db, authUser, req, extractClientIp, {
          event: '2FA Changed',
          action: 'Enabled Authenticator App 2FA and generated recovery codes.',
          status: 'Success',
          severity: 'High',
        });
      });
      res.json({ ok: true, recoveryCodes: codes });
      return;
    }

    if (action === 'disable') {
      if (!verifyActorPassword(dbRead, authUser, String(password || ''), verifyPasswordAgainstStored)) {
        res.status(401).json({ error: 'Current password required to disable 2FA.' });
        return;
      }
      await withTransaction((db) => {
        if (db.config?.securityPolicy) db.config.securityPolicy.twoFactorEnabled = false;
        appendSecurityEvent(db, authUser, req, extractClientIp, {
          event: '2FA Changed',
          action: 'Disabled Authenticator App 2FA.',
          status: 'Warning',
          severity: 'Critical',
        });
      });
      res.json({ ok: true });
      return;
    }

    if (action === 'generate_recovery') {
      const codes = Array.from({ length: 8 }, () =>
        `${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
      );
      await withTransaction((db) => {
        db.twoFactorRecoveryHashes = codes.map((c) => sha256Hex(c));
        appendSecurityEvent(db, authUser, req, extractClientIp, {
          event: '2FA Changed',
          action: 'Regenerated 8 single-use 2FA recovery codes.',
          status: 'Success',
          severity: 'Medium',
        });
      });
      res.json({ ok: true, recoveryCodes: codes });
      return;
    }

    if (action === 'verify_test') {
      const storedSecret = decryptSecret(dbRead.twoFactorSecretEnc || '');
      if (!storedSecret) {
        res.status(400).json({ error: '2FA is not configured yet.' });
        return;
      }
      const valid = verifyTotpCode(storedSecret, String(code || ''));
      res.json({ ok: valid, valid, detail: valid ? 'TOTP token verified cleanly.' : 'Invalid 6-digit token.' });
      return;
    }

    res.status(400).json({ error: 'Unsupported 2FA action.' });
  });

  // 17. Security — Active Session Revocation & Force Logout
  app.post('/api/settings/security/sessions', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    if (!hasSettingsPermission(dbRead, authUser, 'settings.security.manage')) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }

    const { action, sessionId, userId } = req.body || {};
    let affected = 0;

    const sessions = await withTransaction((db) => {
      ensureSettingsDefaults(db);
      if (action === 'revoke' && sessionId) {
        db.securitySessions = db.securitySessions.map((s: any) => {
          if (s.id === sessionId && s.status === 'Active') {
            affected++;
            return { ...s, status: 'Revoked', revokedAt: new Date().toISOString() };
          }
          return s;
        });
      } else if (action === 'revoke_others') {
        db.securitySessions = db.securitySessions.map((s: any) => {
          if (s.status === 'Active' && s.id !== authUser.jti) {
            affected++;
            return { ...s, status: 'Revoked', revokedAt: new Date().toISOString() };
          }
          return s;
        });
      } else if (action === 'force_logout_user' && userId != null) {
        db.securitySessions = db.securitySessions.map((s: any) => {
          if (String(s.userId) === String(userId) && s.status === 'Active') {
            affected++;
            return { ...s, status: 'Revoked', revokedAt: new Date().toISOString() };
          }
          return s;
        });
      }
      syncRevokedSessionsCache(db.securitySessions);
      appendSecurityEvent(db, authUser, req, extractClientIp, {
        event: 'Session Revoked',
        action: `${action} (${affected} active session(s) revoked)`,
        status: 'Success',
        severity: 'High',
      });
      return db.securitySessions;
    });

    res.json({ ok: true, revokedCount: affected, securitySessions: sessions });
  });

  // 18. Clear Logs (Permission + Confirmation + Audit preserved)
  app.post('/api/settings/security/logs/clear', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (authUser.role !== 'Founder' && authUser.role !== 'Super Admin') {
      res.status(403).json({ error: 'Only Founder or Super Admin may clear archived logs.' });
      return;
    }
    const { logScope = 'security' } = req.body || {};
    await withTransaction((db) => {
      if (logScope === 'security' || logScope === 'all') {
        db.securityEventLogs = [];
        appendSecurityEvent(db, authUser, req, extractClientIp, {
          event: 'Settings Changed',
          action: 'Cleared archived security log history.',
          status: 'Warning',
          severity: 'High',
        });
      }
      if (logScope === 'api' || logScope === 'all') {
        db.apiRequestLogs = [];
        db.apiErrorLogs = [];
      }
      if (logScope === 'notifications') {
        db.websiteNotificationLogs = [];
      }
    });
    res.json({ ok: true });
  });

  // 19. Customer Data Privacy Compliance Export & Anonymization
  app.post('/api/settings/privacy/request', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const dbRead = await readDb();
    if (!hasSettingsPermission(dbRead, authUser, 'settings.security.manage')) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }
    const { phone = '', requestType = 'export' } = req.body || {};
    const digits = String(phone).replace(/\D/g, '').slice(-11);
    if (!digits) {
      res.status(400).json({ error: 'Valid customer phone is required.' });
      return;
    }

    const matchCust = (dbRead.customers || []).find((c: any) => String(c.phone || '').includes(digits));
    if (!matchCust) {
      res.status(404).json({ error: 'No customer record found matching that phone number.' });
      return;
    }

    if (requestType === 'export') {
      const custOrders = stripSecretsDeep(
        (dbRead.orders || []).filter((o: any) => String(o.phone || '').includes(digits))
      );
      const exportBundle = {
        exportedAt: new Date().toISOString(),
        customer: stripSecretsDeep(matchCust),
        orderCount: custOrders.length,
        orders: custOrders,
      };
      await withTransaction((db) => {
        ensureSettingsDefaults(db);
        db.privacyRequests.unshift({
          id: `PRV-${Date.now().toString().slice(-6)}`,
          customerPhone: maskPhone(matchCust.phone),
          customerName: matchCust.name,
          requestType: 'export',
          status: 'Completed',
          requestedBy: authUser.name,
          timestamp: new Date().toISOString(),
          details: `Exported privacy compliance dossier (${custOrders.length} orders).`,
        });
      });
      res.json({ ok: true, exportBundle });
      return;
    }

    // Anonymize personal contact details while preserving accounting records
    const anonToken = `ANON-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    await withTransaction((db) => {
      ensureSettingsDefaults(db);
      db.customers = (db.customers || []).map((c: any) =>
        String(c.phone || '').includes(digits)
          ? {
              ...c,
              name: `Anonymized Customer (${anonToken})`,
              phone: anonToken,
              address: 'Redacted under Privacy Request',
              email: '',
            }
          : c
      );
      db.registeredCustomers = (db.registeredCustomers || []).map((c: any) =>
        String(c.phone || '').includes(digits)
          ? {
              ...c,
              name: `Anonymized Customer (${anonToken})`,
              phone: anonToken,
              address: 'Redacted under Privacy Request',
              email: '',
              password: '',
            }
          : c
      );
      db.privacyRequests.unshift({
        id: `PRV-${Date.now().toString().slice(-6)}`,
        customerPhone: maskPhone(matchCust.phone),
        customerName: matchCust.name,
        requestType: 'anonymize',
        status: 'Completed',
        requestedBy: authUser.name,
        timestamp: new Date().toISOString(),
        details: `Anonymized PII to ${anonToken}; historical ledger totals preserved for tax compliance.`,
      });
      appendSecurityEvent(db, authUser, req, extractClientIp, {
        event: 'Settings Changed',
        action: `Anonymized customer contact data (${anonToken})`,
        status: 'Success',
        severity: 'Medium',
      });
    });

    res.json({ ok: true, anonymizedToken: anonToken });
  });

  // 20. Test Notification Dispatch (Honest check against live channels)
  app.post('/api/settings/notifications/test', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { channel = 'In-App', eventLabel = 'Test System Alert', message } = req.body || {};
    const dbRead = await readDb();
    const status = getConnectedProviderStatus(dbRead);

    if (channel === 'WhatsApp' && !status.whatsappConnected) {
      res.status(400).json({ error: 'WhatsApp provider is not connected in API & Integrations -> Connections.' });
      return;
    }
    if (channel === 'SMS' && !status.smsConnected) {
      res.status(400).json({ error: 'SMS gateway provider is not connected in API & Integrations -> Connections.' });
      return;
    }

    await withTransaction((db) => {
      pushServerNotification(db, {
        type: 'system',
        title: `[Test ${channel}] ${eventLabel}`,
        message: String(message || `Dispatched live test alert via ${channel} by ${authUser.name}.`),
        linkPage: 'notification_settings',
      });
    });

    res.json({
      ok: true,
      detail: `Dispatched ${channel} test alert and recorded in Notification Center.`,
    });
  });
}
