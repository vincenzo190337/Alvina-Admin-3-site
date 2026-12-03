import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';

const KEY_MATERIAL =
  process.env.ALVINA_ENCRYPTION_KEY ||
  process.env.ALVINA_SESSION_SECRET ||
  `alvina-erp-enc-${process.cwd()}`;

const AES_KEY = crypto.createHash('sha256').update(KEY_MATERIAL).digest();

export function encryptSecret(plain: string): string {
  if (!plain || typeof plain !== 'string') return '';
  if (plain.startsWith('enc:v1:')) return plain;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', AES_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(stored?: string): string {
  if (!stored || typeof stored !== 'string') return '';
  if (!stored.startsWith('enc:v1:')) return stored;
  try {
    const parts = stored.split(':');
    if (parts.length !== 5) return '';
    const [, , ivHex, tagHex, dataHex] = parts;
    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');
    const encrypted = Buffer.from(dataHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', AES_KEY, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}

export function maskSecret(val?: string): string {
  if (!val || typeof val !== 'string') return '';
  const raw = val.startsWith('enc:v1:') ? decryptSecret(val) : val;
  if (!raw) return '';
  if (raw.length <= 6) return '••••••';
  return `${raw.slice(0, 4)}••••${raw.slice(-4)}`;
}

export function normalizeBdMobile(raw: string): string {
  const digits = String(raw || '').replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (digits.startsWith('+880')) return `0${digits.slice(4)}`;
  if (digits.startsWith('880') && digits.length >= 13) return `0${digits.slice(3)}`;
  return digits.replace(/\+/g, '');
}

export function maskPhone(phone?: string): string {
  const clean = normalizeBdMobile(phone || '') || String(phone || '').trim();
  if (!clean) return '';
  if (clean.length <= 5) return '•••••';
  return `${clean.slice(0, 3)}••••${clean.slice(-4)}`;
}

export function hashMobile(phone: string): string {
  const normalized = normalizeBdMobile(phone);
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export function hashApiToken(raw: string): string {
  return crypto.createHash('sha256').update(String(raw || '')).digest('hex');
}

export function generateSecureOtp(length: 4 | 6 = 6): string {
  const max = length === 4 ? 10000 : 1000000;
  const min = length === 4 ? 1000 : 100000;
  return String(crypto.randomInt(min, max));
}

export function hashOtp(otp: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(otp, salt, 32).toString('hex');
  return `otp:v1:${salt}:${hash}`;
}

export function verifyHashedOtp(otp: string, storedHash: string): boolean {
  if (!otp || !storedHash || !storedHash.startsWith('otp:v1:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 4) return false;
  const [, , salt, origHex] = parts;
  if (!salt || !origHex) return false;
  const derived = crypto.scryptSync(otp, salt, 32);
  const orig = Buffer.from(origHex, 'hex');
  if (derived.length !== orig.length) return false;
  return crypto.timingSafeEqual(derived, orig);
}

export function signWebhookPayload(secret: string, payloadJson: string): string {
  return crypto.createHmac('sha256', secret).update(payloadJson).digest('hex');
}

const SENSITIVE_KEY_RE =
  /^(password|pass|secret|apiSecret|apiKey|apikey|api_key|accessToken|access_token|refreshToken|refresh_token|token|verifyToken|verify_token|webhookSecret|webhook_secret|apiKeyOrSecret|authorization|otp|code|otpCode|privateKey)$/i;

export function redactSensitiveData(value: any): any {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    if (value.startsWith('Bearer ')) return 'Bearer [REDACTED]';
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveData(item));
  }
  if (typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEY_RE.test(k)) {
        out[k] = v ? '[REDACTED]' : '';
      } else if (/^(phone|mobile|customerPhone|customerMobile)$/i.test(k) && typeof v === 'string') {
        out[k] = maskPhone(v);
      } else {
        out[k] = redactSensitiveData(v);
      }
    }
    return out;
  }
  return value;
}

function isPrivateOrBlockedIp(ip: string): boolean {
  const clean = ip.replace(/^::ffff:/, '').toLowerCase();
  if (
    clean === '::1' ||
    clean === '::' ||
    clean === '0.0.0.0' ||
    clean.startsWith('127.') ||
    clean.startsWith('10.') ||
    clean.startsWith('192.168.') ||
    clean.startsWith('169.254.') ||
    clean.startsWith('fe80:') ||
    clean.startsWith('fc00:') ||
    clean.startsWith('fd') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(clean)
  ) {
    return true;
  }
  return false;
}

export function isSafeExternalHttpUrl(rawUrl: string, requireHttps = false): URL | null {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (requireHttps) {
      if (parsed.protocol !== 'https:') return null;
    } else if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      isPrivateOrBlockedIp(host)
    ) {
      return null;
    }
    if (net.isIP(host) && isPrivateOrBlockedIp(host)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function resolveAndValidateExternalUrl(
  rawUrl: string,
  requireHttps = false
): Promise<{ ok: true; url: URL } | { ok: false; error: string }> {
  const parsed = isSafeExternalHttpUrl(rawUrl, requireHttps);
  if (!parsed) {
    return {
      ok: false,
      error: requireHttps
        ? 'Destination URL must be a valid public HTTPS URL (localhost/private IPs blocked).'
        : 'URL must be a valid public HTTP(S) endpoint (localhost/private IPs blocked).',
    };
  }
  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(host)) {
    return isPrivateOrBlockedIp(host)
      ? { ok: false, error: 'Blocked private or loopback IP address.' }
      : { ok: true, url: parsed };
  }
  try {
    const lookedUp = await dns.lookup(host, { all: true });
    if (!lookedUp || lookedUp.length === 0) {
      return { ok: false, error: `DNS resolution returned no records for ${host}.` };
    }
    if (lookedUp.some((entry) => isPrivateOrBlockedIp(entry.address))) {
      return { ok: false, error: `Blocked SSRF target: ${host} resolved to a private/loopback IP.` };
    }
    return { ok: true, url: parsed };
  } catch (err: any) {
    return { ok: false, error: `DNS lookup failed for ${host}: ${err?.code || err?.message || 'ENOTFOUND'}` };
  }
}

// Sliding-window in-memory rate limiter for API tokens, IPs & OTP endpoints
const rateLimitBuckets = new Map<string, number[]>();

export function checkRateLimit(
  bucketKey: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; currentUsage: number; resetAt: number } {
  const now = Date.now();
  const safeLimit = Math.max(1, Number(limit || 60));
  const safeWindow = Math.max(1000, Number(windowMs || 60000));
  const cutoff = now - safeWindow;
  const arr = (rateLimitBuckets.get(bucketKey) || []).filter((ts) => ts > cutoff);
  const resetAt = arr.length > 0 ? arr[0] + safeWindow : now + safeWindow;
  if (arr.length >= safeLimit) {
    rateLimitBuckets.set(bucketKey, arr);
    return {
      allowed: false,
      remaining: 0,
      currentUsage: arr.length,
      resetAt,
    };
  }
  arr.push(now);
  rateLimitBuckets.set(bucketKey, arr);
  if (rateLimitBuckets.size > 5000) {
    const firstKey = rateLimitBuckets.keys().next().value;
    if (firstKey) rateLimitBuckets.delete(firstKey);
  }
  return {
    allowed: true,
    remaining: Math.max(0, safeLimit - arr.length),
    currentUsage: arr.length,
    resetAt,
  };
}

export function getRateLimitUsageSnapshot(bucketKey: string, limit: number, windowMs: number) {
  const now = Date.now();
  const cutoff = now - Math.max(1000, windowMs);
  const arr = (rateLimitBuckets.get(bucketKey) || []).filter((ts) => ts > cutoff);
  return {
    currentUsage: arr.length,
    remaining: Math.max(0, limit - arr.length),
    resetAt: arr.length > 0 ? arr[0] + windowMs : now + windowMs,
  };
}

const ALL_INTEGRATION_PERMS = new Set([
  'integrations.view',
  'integrations.connections.manage',
  'integrations.website.manage',
  'integrations.sync.manage',
  'integrations.tracking.manage',
  'integrations.security.manage',
  'integrations.fraud.manage',
  'integrations.otp.manage',
  'integrations.tokens.manage',
  'integrations.keys.manage',
  'integrations.webhooks.manage',
  'integrations.endpoints.manage',
  'integrations.logs.view',
  'integrations.errors.view',
  'integrations.diagnostics.run',
  'integrations.rules.manage',
  'integrations.blocklists.manage',
  'integrations.reviews.approve',
]);

const ROLE_ALIAS_BACKEND: Record<string, string> = {
  'Showroom Staff': 'POS Cashier',
  'Sales Executive': 'POS Cashier',
  'Delivery Staff': 'Courier Operator',
  Staff: 'Support Staff',
  'General Staff': 'Support Staff',
  'Order Staff': 'Order Manager',
  'Technical Staff': 'Manager',
};

const DEFAULT_ROLE_INTEGRATION_PERMS: Record<string, Set<string>> = {
  Founder: ALL_INTEGRATION_PERMS,
  'Super Admin': ALL_INTEGRATION_PERMS,
  Admin: ALL_INTEGRATION_PERMS,
  Manager: ALL_INTEGRATION_PERMS,
  'Order Manager': new Set([
    'integrations.view',
    'integrations.security.manage',
    'integrations.fraud.manage',
    'integrations.otp.manage',
    'integrations.reviews.approve',
  ]),
};

export function hasServerIntegrationPermission(
  db: any,
  user: { id?: number | string; role?: string; grantedPermissions?: string[] } | null,
  requiredPermission: string
): boolean {
  if (!user) return false;
  const rawRole = String(user.role || '').trim();
  const normalizedRole = ROLE_ALIAS_BACKEND[rawRole] || rawRole;
  if (normalizedRole === 'Founder' || normalizedRole === 'Super Admin' || normalizedRole === 'Admin') {
    return true;
  }

  // Check explicit per-staff override on DB record or session
  if (Array.isArray(user.grantedPermissions) && user.grantedPermissions.includes(requiredPermission)) {
    return true;
  }
  if (Array.isArray(db?.staff) && user.id != null) {
    const staffRow = db.staff.find((s: any) => String(s.id) === String(user.id));
    if (staffRow && Array.isArray(staffRow.grantedPermissions) && staffRow.grantedPermissions.includes(requiredPermission)) {
      return true;
    }
  }

  // Check rolePermissionsOverrides saved in DB
  const roleOverrides = db?.rolePermissionsOverrides?.[normalizedRole] || db?.rolePermissionsOverrides?.[rawRole];
  if (Array.isArray(roleOverrides)) {
    return roleOverrides.includes(requiredPermission);
  }

  // Fallback to default role capability map
  const roleSet = DEFAULT_ROLE_INTEGRATION_PERMS[normalizedRole];
  return roleSet ? roleSet.has(requiredPermission) : false;
}
