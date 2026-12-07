import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const SESSION_COOKIE_NAME = 'alvina_session';
const CLAIMED_ADMIN_FILE = path.join('/tmp', 'alvina-vercel-admin.json');
const RUNTIME_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.ALVINA_SESSION_SECRET || RUNTIME_FALLBACK_SECRET;
}

function getCsrfSecret(): string {
  return process.env.ALVINA_CSRF_SECRET || getSessionSecret();
}

interface VerifiedSessionUser {
  id: number | string;
  name: string;
  email: string;
  role: string;
  grantedPermissions: string[];
  allowedPageIds?: string[];
  exp: number;
}

interface ClaimedAdminRecord {
  username: string;
  passwordHash: string;
  claimedAt: string;
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

function verifyPasswordScrypt(plain: string, stored: string): boolean {
  if (!plain || !stored || !stored.startsWith('scrypt:')) return false;
  const [, salt, originalHash] = stored.split(':');
  if (!salt || !originalHash) return false;
  const derived = crypto.scryptSync(plain, salt, 64);
  const origBuf = Buffer.from(originalHash, 'hex');
  if (derived.length !== origBuf.length) return false;
  return crypto.timingSafeEqual(derived, origBuf);
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signToken(payload: object, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken<T>(token: string | undefined, secret: string): T | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

function issueStatelessCsrfToken(): string {
  return signToken(
    { nonce: crypto.randomBytes(12).toString('hex'), exp: Date.now() + 1000 * 60 * 60 * 12 },
    getCsrfSecret()
  );
}

function verifyStatelessCsrfToken(token?: string): boolean {
  const parsed = verifyToken<{ exp?: number }>(token, getCsrfSecret());
  return Boolean(parsed && typeof parsed.exp === 'number' && Date.now() <= parsed.exp);
}

function parseCookies(req: any): Record<string, string> {
  const header = String(req.headers?.cookie || '');
  const map: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      try {
        map[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        map[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
      }
    }
  }
  return map;
}

function isHttpsRequest(req: any): boolean {
  const proto = String(req.headers?.['x-forwarded-proto'] || '').toLowerCase();
  if (proto.split(',').some((p) => p.trim() === 'https')) return true;
  return Boolean(req.socket?.encrypted);
}

function serializeCookie(name: string, value: string, req: any, maxAgeSeconds?: number): string {
  const https = isHttpsRequest(req);
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    `SameSite=${https ? 'None' : 'Lax'}`,
  ];
  if (https) {
    parts.push('Secure', 'Partitioned');
  }
  if (typeof maxAgeSeconds === 'number') {
    parts.push(`Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`);
  }
  return parts.join('; ');
}

function isAllowedOrigin(req: any): boolean {
  const origin = String(req.headers?.origin || '').trim();
  if (!origin) return true;
  const host = String(req.headers?.['x-forwarded-host'] || req.headers?.host || '').split(',')[0].trim();
  if (!host) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host === host;
  } catch {
    return false;
  }
}

async function readJsonBody(req: any): Promise<Record<string, any>> {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function readClaimedAdmin(): Promise<ClaimedAdminRecord | null> {
  try {
    const raw = await fs.readFile(CLAIMED_ADMIN_FILE, 'utf8');
    const parsed = JSON.parse(raw) as ClaimedAdminRecord;
    if (parsed?.username && parsed?.passwordHash) return parsed;
    return null;
  } catch {
    return null;
  }
}

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const password = String(process.env.ALVINA_ADMIN_PASSWORD || '');
  if (!password) return null;
  const username = String(process.env.ALVINA_ADMIN_USER || 'admin').trim() || 'admin';
  return { username, password };
}

function getVerifiedSessionUser(req: any): VerifiedSessionUser | null {
  const cookies = parseCookies(req);
  const parsed = verifyToken<VerifiedSessionUser>(cookies[SESSION_COOKIE_NAME], getSessionSecret());
  if (!parsed || !parsed.role || (parsed.exp && Date.now() > parsed.exp)) return null;
  return parsed;
}

function sendJson(res: any, status: number, payload: unknown, extraHeaders: Record<string, string | string[]> = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(payload));
}

export default async function handler(req: any, res: any) {
  const pathname = new URL(req.url || '/', 'http://localhost').pathname;
  const method = String(req.method || 'GET').toUpperCase();

  if (pathname === '/api/health') {
    return sendJson(res, 200, { status: 'ok', service: 'alvina-vercel-api', timestamp: new Date().toISOString() });
  }

  if (pathname === '/sanctum/csrf-cookie') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (pathname === '/api/security/csrf' || pathname === '/api/v1/auth/csrf') {
    return sendJson(res, 200, { csrfToken: issueStatelessCsrfToken() });
  }

  if (pathname === '/api/auth/me' || pathname === '/api/v1/auth/me') {
    const envCreds = getEnvAdminCredentials();
    const claimed = envCreds ? null : await readClaimedAdmin();
    const setupRequired = !envCreds && !claimed;
    const user = getVerifiedSessionUser(req);

    if (!user) {
      return sendJson(
        res,
        200,
        { user: null, requireLogin: true, setupRequired },
        { 'Set-Cookie': serializeCookie(SESSION_COOKIE_NAME, '', req, 0) }
      );
    }

    return sendJson(res, 200, { user, requireLogin: true, setupRequired: false });
  }

  if (method !== 'GET' && !isAllowedOrigin(req)) {
    return sendJson(res, 403, { error: 'Origin mismatch.' });
  }

  if (method !== 'GET') {
    const csrfToken = String(req.headers?.['x-csrf-token'] || req.headers?.['x-xsrf-token'] || '').trim();
    if (!verifyStatelessCsrfToken(csrfToken)) {
      return sendJson(res, 403, { error: 'Invalid or expired security token. Please refresh and try again.' });
    }
  }

  if ((pathname === '/api/auth/setup-admin' || pathname === '/api/v1/auth/setup-admin') && method === 'POST') {
    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      return sendJson(res, 409, { error: 'Admin credentials are already configured via environment variables.' });
    }

    const body = await readJsonBody(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    if (username.length < 2 || password.length < 6) {
      return sendJson(res, 400, { error: 'User ID (min 2 chars) and Password (min 6 chars) are required.' });
    }

    const record: ClaimedAdminRecord = {
      username,
      passwordHash: hashPasswordScrypt(password),
      claimedAt: new Date().toISOString(),
    };

    try {
      await fs.writeFile(CLAIMED_ADMIN_FILE, JSON.stringify(record), { flag: 'wx', mode: 0o600 });
    } catch (err: any) {
      if (err?.code === 'EEXIST') {
        return sendJson(res, 409, { error: 'Admin account has already been claimed. Please sign in.' });
      }
      return sendJson(res, 500, { error: 'Unable to save initial admin credentials.' });
    }

    const sessionUser: VerifiedSessionUser = {
      id: 701,
      name: username,
      email: username.includes('@') ? username : `${username}@alvinawomen.com`,
      role: 'Super Admin',
      grantedPermissions: [],
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    };
    const token = signToken(sessionUser, getSessionSecret());

    return sendJson(
      res,
      200,
      { ok: true, user: sessionUser },
      { 'Set-Cookie': serializeCookie(SESSION_COOKIE_NAME, token, req, 60 * 60 * 24 * 7) }
    );
  }

  if ((pathname === '/api/auth/login' || pathname === '/api/v1/auth/login') && method === 'POST') {
    const body = await readJsonBody(req);
    const identifier = String(body.username ?? body.email ?? '').trim().toLowerCase();
    const pass = String(body.password ?? '');
    if (!identifier || !pass) {
      return sendJson(res, 400, { error: 'User ID and password are required.' });
    }

    const envCreds = getEnvAdminCredentials();
    let matchedName: string | null = null;

    if (envCreds) {
      const envUserLower = envCreds.username.toLowerCase();
      if (timingSafeTextEqual(identifier, envUserLower) && timingSafeTextEqual(pass, envCreds.password)) {
        matchedName = envCreds.username;
      }
    } else {
      const claimed = await readClaimedAdmin();
      if (!claimed) {
        return sendJson(res, 428, { error: 'First-time admin setup is required before signing in.', setupRequired: true });
      }
      if (timingSafeTextEqual(identifier, claimed.username.toLowerCase()) && verifyPasswordScrypt(pass, claimed.passwordHash)) {
        matchedName = claimed.username;
      }
    }

    if (!matchedName) {
      return sendJson(res, 401, { error: 'Invalid User ID or password.' });
    }

    const sessionUser: VerifiedSessionUser = {
      id: 701,
      name: matchedName === 'admin' ? 'Super Admin' : matchedName,
      email: matchedName.includes('@') ? matchedName : `${matchedName}@alvinawomen.com`,
      role: 'Super Admin',
      grantedPermissions: [],
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    };
    const token = signToken(sessionUser, getSessionSecret());

    return sendJson(
      res,
      200,
      { ok: true, user: sessionUser },
      { 'Set-Cookie': serializeCookie(SESSION_COOKIE_NAME, token, req, 60 * 60 * 24 * 7) }
    );
  }

  if ((pathname === '/api/auth/logout' || pathname === '/api/v1/auth/logout') && method === 'POST') {
    return sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': serializeCookie(SESSION_COOKIE_NAME, '', req, 0) }
    );
  }

  // Protected ERP Bootstrap / Sync acknowledgment routes for Vercel serverless mode
  const sessionUser = getVerifiedSessionUser(req);
  if (!sessionUser) {
    return sendJson(res, 401, { error: 'Authentication required. Please sign in.' });
  }

  if (pathname === '/api/state' || pathname === '/api/v1/bootstrap') {
    return sendJson(res, 200, { sessionUser, products: [] });
  }

  if (pathname === '/api/state/seed' || pathname === '/api/erp/sync' || pathname.startsWith('/api/v1/')) {
    return sendJson(res, 200, { ok: true, mode: 'vercel-client-storage' });
  }

  return sendJson(res, 404, { error: 'API endpoint not found.' });
}
