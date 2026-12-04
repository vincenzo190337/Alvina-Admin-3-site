import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type express from 'express';

export interface LandingServerDeps {
  readDb: () => Promise<any>;
  withTransaction: <T>(fn: (db: any) => Promise<T> | T) => Promise<T>;
  requireVerifiedAdmin: (req: express.Request, res: express.Response) => any;
  getVerifiedSessionUser?: (req: express.Request) => any;
  verifyCsrf: express.RequestHandler;
  sanitizeDeep: (obj: any, allowDeveloperTags?: boolean) => any;
  extractClientIp: (req: express.Request) => string;
  pushServerNotification?: (
    db: any,
    entry: {
      type: 'order' | 'exchange' | 'stock' | 'pos' | 'website' | 'payment' | 'courier' | 'system';
      title: string;
      message: string;
      linkPage?: string;
    }
  ) => void;
}

const MEDIA_DIR = path.resolve(process.cwd(), 'storage', 'media');
const MAX_MEDIA_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIME_EXT: Record<string, { ext: string; mime: string }> = {
  'image/png': { ext: 'png', mime: 'image/png' },
  'image/jpeg': { ext: 'jpg', mime: 'image/jpeg' },
  'image/jpg': { ext: 'jpg', mime: 'image/jpeg' },
  'image/webp': { ext: 'webp', mime: 'image/webp' },
  'image/gif': { ext: 'gif', mime: 'image/gif' },
};

const EXT_TO_MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

const LEGACY_DEMO_MEDIA_IDS = new Set(['media-demo-1', 'media-demo-2', 'media-demo-3']);

const DEFAULT_LEAD_SETTINGS = {
  assignmentMode: 'manual' as const,
  defaultStaffId: undefined as number | undefined,
  sectionAssignees: {
    Dress: undefined as number | undefined,
    Skincare: undefined as number | undefined,
    'Beauty Parlour': undefined as number | undefined,
    General: undefined as number | undefined,
  },
  notifyOnNewLead: true,
  notifyChannels: {
    inApp: true,
    email: false,
    whatsapp: false,
  },
  duplicateDetection: {
    enabled: true,
    primaryKey: 'phone_then_email' as const,
    mergeBehavior: 'link_existing_crm' as const,
  },
  retentionDays: 365,
  consentRequiredByDefault: true,
  consentDefaultText: 'I agree to be contacted by ALVINA regarding my inquiry.',
  autoAddToCrm: true,
  spamProtectionEnabled: true,
  honeypotEnabled: true,
  defaultSuccessMessage: 'Thank you! Our team will contact you shortly.',
  defaultRedirectUrl: '',
};

function mapWebsiteSectionLabel(raw?: string): 'Dress' | 'Skincare' | 'Beauty Parlour' | 'General' {
  const v = String(raw || '').toLowerCase();
  if (v === 'dress') return 'Dress';
  if (v === 'skincare') return 'Skincare';
  if (v === 'beauty_parlour' || v === 'beauty parlour') return 'Beauty Parlour';
  return 'General';
}

const LANDING_EDITOR_ROLES = new Set(['Founder', 'Super Admin', 'Admin', 'Manager', 'Marketing Manager']);

function canManageLandingRole(authUser: any, permKey: string): boolean {
  if (!authUser) return false;
  if (LANDING_EDITOR_ROLES.has(authUser.role)) return true;
  const granted = new Set(authUser.grantedPermissions || []);
  return granted.has(permKey) || granted.has('manage_landing_pages') || granted.has('landing_pages.view');
}

function normalizePhoneDigits(raw: string): string {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (digits.startsWith('880') && digits.length >= 13) return digits.slice(2);
  if (digits.startsWith('88') && digits.length >= 13) return digits.slice(2);
  return digits;
}

function slugifySafe(raw: string, fallbackPrefix = 'landing'): string {
  const clean = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || `${fallbackPrefix}-${Date.now()}`;
}

export function enforceLandingScheduleAndExpiry(db: any): boolean {
  if (!Array.isArray(db.landings)) return false;
  const now = Date.now();
  let changed = false;

  db.landings = db.landings.map((lp: any) => {
    if (!lp || typeof lp !== 'object') return lp;
    if (lp.status === 'Scheduled' && lp.scheduledAt) {
      const schedMs = new Date(lp.scheduledAt).getTime();
      if (!Number.isNaN(schedMs) && schedMs <= now) {
        changed = true;
        return {
          ...lp,
          status: 'Published',
          lastPublishedAt: lp.lastPublishedAt || new Date().toISOString(),
          updatedAt: new Date().toISOString().slice(0, 10),
          auditTrail: [
            {
              id: `lp-sched-${Date.now()}`,
              timestamp: new Date().toISOString(),
              user: 'System Scheduler',
              action: 'Auto-Published',
              details: `Scheduled start reached (${lp.scheduledAt})`,
            },
            ...(Array.isArray(lp.auditTrail) ? lp.auditTrail : []),
          ].slice(0, 40),
        };
      }
    }
    if ((lp.status === 'Published' || lp.status === 'Active') && lp.expiryAt) {
      const expMs = new Date(lp.expiryAt).getTime();
      if (!Number.isNaN(expMs) && expMs <= now) {
        changed = true;
        return {
          ...lp,
          status: 'Unpublished',
          updatedAt: new Date().toISOString().slice(0, 10),
          auditTrail: [
            {
              id: `lp-exp-${Date.now()}`,
              timestamp: new Date().toISOString(),
              user: 'System Scheduler',
              action: 'Auto-Expired',
              details: `Expiry date reached (${lp.expiryAt})`,
            },
            ...(Array.isArray(lp.auditTrail) ? lp.auditTrail : []),
          ].slice(0, 40),
        };
      }
    }
    return lp;
  });

  return changed;
}

export function sanitizeImportedCodePayload(input: {
  html?: string;
  css?: string;
  js?: string;
}): {
  html: string;
  css: string;
  js: string;
  securityWarnings: string[];
  blockedPatternsCount: number;
  externalDependencies: string[];
} {
  let html = String(input.html || '');
  let css = String(input.css || '');
  let js = String(input.js || '');
  const securityWarnings: string[] = [];
  let blockedPatternsCount = 0;

  // Detect external dependencies honestly (Google Fonts, CDNs, Tailwind, Bootstrap, etc.)
  const deps = new Set<string>();
  const urlMatches = `${html}\n${css}`.matchAll(/(?:https?:)?\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}[^\s"'`<>)]*/g);
  for (const m of urlMatches) {
    deps.add(m[0]);
  }

  // Strip dangerous HTML tags & inline handlers
  const htmlRules: Array<[RegExp, string, string]> = [
    [/<script[\s\S]*?<\/script>/gi, '', 'Inline <script> tags in HTML were moved/stripped for sandbox enforcement'],
    [/<iframe[\s\S]*?<\/iframe>/gi, '', 'Embedded <iframe> tags were stripped'],
    [/<(object|embed|applet|base)[^>]*>/gi, '', 'Unsafe plugin/base tag stripped'],
    [/<meta[^>]+http-equiv\s*=\s*["']?refresh["']?[^>]*>/gi, '', 'Meta refresh redirect stripped'],
    [/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '', 'Inline DOM event handler (on*) stripped'],
    [/javascript\s*:/gi, 'blocked:', 'javascript: URI scheme blocked'],
  ];

  for (const [pattern, replacement, label] of htmlRules) {
    const matches = html.match(pattern);
    if (matches && matches.length > 0) {
      blockedPatternsCount += matches.length;
      securityWarnings.push(`${label} (${matches.length})`);
      html = html.replace(pattern, replacement);
    }
  }

  // Strip dangerous CSS expressions / behavior / @import javascript
  const cssRules: Array<[RegExp, string, string]> = [
    [/expression\s*\([^)]*\)/gi, 'none', 'CSS expression() stripped'],
    [/javascript\s*:/gi, 'blocked:', 'CSS javascript: URI stripped'],
    [/@import\s+url\s*\(\s*["']?javascript:[^)]*\)/gi, '', 'Unsafe CSS @import stripped'],
  ];
  for (const [pattern, replacement, label] of cssRules) {
    const matches = css.match(pattern);
    if (matches && matches.length > 0) {
      blockedPatternsCount += matches.length;
      securityWarnings.push(`${label} (${matches.length})`);
      css = css.replace(pattern, replacement);
    }
  }

  // Block exfiltration & parent-frame escalation in imported JS
  const jsRules: Array<[RegExp, string, string]> = [
    [/\bdocument\s*\.\s*cookie\b/g, '/* blocked:cookie */""', 'Blocked access to document.cookie'],
    [/\b(?:window\s*\.\s*)?localStorage\b/g, '/* blocked:localStorage */({})', 'Blocked access to localStorage'],
    [/\b(?:window\s*\.\s*)?sessionStorage\b/g, '/* blocked:sessionStorage */({})', 'Blocked access to sessionStorage'],
    [/\b(?:window\s*\.\s*)?(?:parent|top|opener)\b/g, '/* blocked:frame */window', 'Blocked parent/top/opener frame access'],
    [/\b(?:eval|Function)\s*\(/g, '/* blocked:eval */(function(){})(', 'Blocked dynamic eval/Function execution'],
    [/fetch\s*\(\s*['"`]\/api/gi, 'Promise.reject("Blocked internal API fetch")(', 'Blocked internal /api fetch call'],
    [/XMLHttpRequest/g, '/* blocked:xhr */Object', 'Blocked XMLHttpRequest'],
    [/navigator\s*\.\s*sendBeacon/g, '/* blocked:beacon */(function(){return false;})', 'Blocked navigator.sendBeacon'],
  ];
  for (const [pattern, replacement, label] of jsRules) {
    const matches = js.match(pattern);
    if (matches && matches.length > 0) {
      blockedPatternsCount += matches.length;
      securityWarnings.push(`${label} (${matches.length})`);
      js = js.replace(pattern, replacement);
    }
  }

  return {
    html,
    css,
    js,
    securityWarnings,
    blockedPatternsCount,
    externalDependencies: Array.from(deps),
  };
}

export function ensureLandingV2Defaults(db: any) {
  if (!Array.isArray(db.mediaRecords)) db.mediaRecords = [];
  db.mediaRecords = db.mediaRecords.filter((r: any) => r && !LEGACY_DEMO_MEDIA_IDS.has(r.id));
  if (!Array.isArray(db.landingForms)) db.landingForms = [];
  if (!Array.isArray(db.landingLeads)) db.landingLeads = [];
  if (!db.landingLeadSettings) db.landingLeadSettings = { ...DEFAULT_LEAD_SETTINGS };
  if (!Array.isArray(db.landingAbExperiments)) db.landingAbExperiments = [];
}

export function registerLandingRoutes(app: express.Express, deps: LandingServerDeps) {
  const {
    readDb,
    withTransaction,
    requireVerifiedAdmin,
    getVerifiedSessionUser,
    verifyCsrf,
    sanitizeDeep,
    pushServerNotification,
  } = deps;

  // =========================================================================
  // 1. REAL MEDIA GALLERY ENDPOINTS (No Fake/Demo Images)
  // =========================================================================
  app.get('/media/:filename', async (req, res) => {
    const rawName = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
      res.status(400).send('Invalid media filename');
      return;
    }
    const resolved = path.resolve(MEDIA_DIR, rawName);
    if (!resolved.startsWith(MEDIA_DIR + path.sep)) {
      res.status(403).send('Forbidden');
      return;
    }
    const ext = path.extname(rawName).toLowerCase();
    const mime = EXT_TO_MIME[ext];
    if (!mime) {
      res.status(415).send('Unsupported media type');
      return;
    }
    try {
      const buf = await fs.readFile(resolved);
      res.setHeader('Content-Type', mime);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(buf);
    } catch {
      res.status(404).send('Media file not found');
    }
  });

  app.get('/api/media', async (_req, res) => {
    const db = await readDb();
    ensureLandingV2Defaults(db);
    res.json({
      ok: true,
      media: db.mediaRecords.filter((r: any) => r && !LEGACY_DEMO_MEDIA_IDS.has(r.id)),
    });
  });

  app.post('/api/media/upload', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { record } = req.body || {};
    if (!record || !record.originalFileName) {
      res.status(400).json({ error: 'Valid media record is required.' });
      return;
    }

    const rawDataUrl = String(record.dataUrl || record.storagePath || '');
    let finalStoragePath = String(record.storagePath || '');
    let computedSize = Number(record.fileSizeBytes || 0);

    if (rawDataUrl.startsWith('data:image/')) {
      const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(rawDataUrl);
      if (!match) {
        res.status(400).json({ error: 'Invalid image data URL.' });
        return;
      }
      const mimeType = match[1].toLowerCase();
      const allowed = ALLOWED_MIME_EXT[mimeType];
      if (!allowed) {
        res.status(415).json({ error: 'Unsupported image format. Allowed: JPG, PNG, WEBP, GIF.' });
        return;
      }
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > MAX_MEDIA_BYTES) {
        res.status(413).json({ error: 'Image exceeds 8MB upload limit.' });
        return;
      }
      computedSize = buffer.length;
      await fs.mkdir(MEDIA_DIR, { recursive: true });
      const fileName = `media-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${allowed.ext}`;
      const targetPath = path.resolve(MEDIA_DIR, fileName);
      if (!targetPath.startsWith(MEDIA_DIR + path.sep)) {
        res.status(403).json({ error: 'Invalid target storage path.' });
        return;
      }
      await fs.writeFile(targetPath, buffer);
      finalStoragePath = `/media/${fileName}`;
    }

    const cleanRecord = sanitizeDeep(
      {
        ...record,
        id: String(record.id || `media-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`),
        storagePath: finalStoragePath,
        thumbnailUrl: finalStoragePath,
        fileSizeBytes: computedSize,
        uploadedBy: record.uploadedBy || authUser.name || 'Admin',
        createdAt: record.createdAt || new Date().toISOString(),
        deletedAt: null,
      },
      false
    );
    delete cleanRecord.dataUrl;

    await withTransaction((db) => {
      ensureLandingV2Defaults(db);
      const idx = db.mediaRecords.findIndex((r: any) => r.id === cleanRecord.id);
      if (idx >= 0) db.mediaRecords[idx] = cleanRecord;
      else db.mediaRecords.unshift(cleanRecord);
      db.mediaRecords = db.mediaRecords.slice(0, 1000);
    });

    res.json({ ok: true, record: cleanRecord });
  });

  app.post('/api/media/delete', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { id } = req.body || {};
    if (!id) {
      res.status(400).json({ error: 'Media ID is required.' });
      return;
    }

    let removedPath = '';
    await withTransaction((db) => {
      ensureLandingV2Defaults(db);
      const target = db.mediaRecords.find((r: any) => r.id === id);
      if (target?.storagePath && String(target.storagePath).startsWith('/media/')) {
        removedPath = String(target.storagePath);
      }
      db.mediaRecords = db.mediaRecords.filter((r: any) => r.id !== id);
    });

    if (removedPath) {
      const fileName = path.basename(removedPath);
      if (/^[a-zA-Z0-9._-]+$/.test(fileName)) {
        const targetFile = path.resolve(MEDIA_DIR, fileName);
        if (targetFile.startsWith(MEDIA_DIR + path.sep)) {
          await fs.unlink(targetFile).catch(() => undefined);
        }
      }
    }

    res.json({ ok: true });
  });

  // =========================================================================
  // 2. LANDING V2 EXPORT / RESTORE / SECURE CODE IMPORTER
  // =========================================================================
  app.get('/api/landings/:id/export', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    const lp = (db.landings || []).find((l: any) => Number(l.id) === Number(req.params.id));
    if (!lp) {
      res.status(404).json({ error: 'Landing page not found.' });
      return;
    }
    res.json({
      ok: true,
      backup: {
        format: 'alvina-landing-backup-v2',
        exportedAt: new Date().toISOString(),
        exportedBy: authUser.name,
        landing: lp,
      },
    });
  });

  app.post('/api/landings/restore', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (!canManageLandingRole(authUser, 'landing_pages.create')) {
      res.status(403).json({ error: 'Unauthorized: Role cannot restore landing page backups.' });
      return;
    }
    const { backup } = req.body || {};
    const candidate = backup?.landing || backup;
    if (!candidate || !candidate.name) {
      res.status(400).json({ error: 'Invalid landing backup JSON. Missing landing name.' });
      return;
    }
    const sanitized = sanitizeDeep(candidate, authUser.role === 'Super Admin');
    if (sanitized.renderMode === 'imported_code' && sanitized.importedCode) {
      const safeCode = sanitizeImportedCodePayload(sanitized.importedCode);
      sanitized.importedCode = {
        ...sanitized.importedCode,
        html: safeCode.html,
        css: safeCode.css,
        js: safeCode.js,
        securityWarnings: safeCode.securityWarnings,
        externalDependencies: safeCode.externalDependencies,
      };
    }

    const restored = await withTransaction((db) => {
      if (!Array.isArray(db.landings)) db.landings = [];
      const newId = Date.now();
      const baseSlug = slugifySafe(sanitized.slug || sanitized.name);
      const conflict = db.landings.some((l: any) => String(l.slug || '').toLowerCase() === baseSlug);
      const uniqueSlug = conflict ? `${baseSlug}-restored-${String(newId).slice(-4)}` : baseSlug;
      const nowDate = new Date().toISOString().slice(0, 10);
      const record = {
        ...sanitized,
        id: newId,
        slug: uniqueSlug,
        status: 'Draft',
        draftPreviewToken: crypto.randomBytes(12).toString('hex'),
        createdAt: nowDate,
        updatedAt: nowDate,
        createdBy: authUser.name,
        updatedBy: authUser.name,
        version: 1,
        versionHistory: [
          {
            versionNumber: 1,
            savedAt: new Date().toISOString(),
            savedBy: authUser.name,
            status: 'Draft',
            note: 'Restored from JSON backup',
            sectionsSnapshot: sanitized.sections || [],
            importedCodeSnapshot: sanitized.importedCode,
          },
        ],
        auditTrail: [
          {
            id: `lp-restore-${Date.now()}`,
            timestamp: new Date().toISOString(),
            user: authUser.name,
            role: authUser.role,
            action: 'Restored Backup (Draft)',
            details: `Restored "${sanitized.name}" as /${uniqueSlug}`,
          },
        ],
      };
      db.landings.unshift(record);
      return record;
    });

    res.json({ ok: true, landing: restored });
  });

  app.post('/api/landings/import-code', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (!canManageLandingRole(authUser, 'landing_pages.import')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks code import permission.' });
      return;
    }

    const body = req.body || {};
    const name = String(body.name || 'Imported Landing Page').trim();
    const rawSlug = slugifySafe(body.slug || name, 'imported');
    const scan = sanitizeImportedCodePayload({
      html: body.html,
      css: body.css,
      js: body.js,
    });
    const cleanAssets = Array.isArray(body.assets) ? sanitizeDeep(body.assets, false) : [];
    const pageCategory = String(body.pageCategory || 'General / Brand');
    const websiteSection = ['dress', 'skincare', 'beauty_parlour', 'general'].includes(body.websiteSection)
      ? body.websiteSection
      : 'general';

    const outcome = await withTransaction((db) => {
      if (!Array.isArray(db.landings)) db.landings = [];
      if (!Array.isArray(db.landingImportHistory)) db.landingImportHistory = [];

      const existingIdx = body.targetPageId
        ? db.landings.findIndex((l: any) => Number(l.id) === Number(body.targetPageId))
        : -1;
      const existing = existingIdx >= 0 ? db.landings[existingIdx] : null;
      const id = existing ? existing.id : Date.now();
      const slugConflict = db.landings.find(
        (l: any) => Number(l.id) !== Number(id) && String(l.slug || '').toLowerCase() === rawSlug
      );
      const uniqueSlug = slugConflict ? `${rawSlug}-${String(id).slice(-4)}` : rawSlug;
      const nowIso = new Date().toISOString();
      const nowDate = nowIso.slice(0, 10);

      const importedCode = {
        html: scan.html,
        css: scan.css,
        js: scan.js,
        assets: cleanAssets,
        sourceType: body.sourceType || 'paste',
        externalDependencies: scan.externalDependencies,
        securityWarnings: scan.securityWarnings,
        lastImportedAt: nowIso,
      };

      const nextVer = (existing?.version || 0) + 1;
      const prevHist = Array.isArray(existing?.versionHistory) ? existing.versionHistory : [];
      const versionEntry = {
        versionNumber: nextVer,
        savedAt: nowIso,
        savedBy: authUser.name,
        status: 'Draft',
        note: 'Code Importer update',
        importedCodeSnapshot: importedCode,
      };

      const landing = {
        ...(existing || {}),
        id,
        name,
        slug: uniqueSlug,
        type: 'Custom Import',
        pageCategory,
        websiteSection,
        renderMode: 'imported_code',
        status: 'Draft', // Always forces Draft on code import until reviewed
        draftPreviewToken: existing?.draftPreviewToken || crypto.randomBytes(12).toString('hex'),
        title: existing?.title || name,
        subtitle: existing?.subtitle || 'Imported HTML/CSS/JS Page',
        importedCode,
        sections: existing?.sections || [],
        views: existing?.views || 0,
        conversions: existing?.conversions || 0,
        conversionRate: existing?.conversionRate || 0,
        version: nextVer,
        versionHistory: [versionEntry, ...prevHist].slice(0, 5),
        createdAt: existing?.createdAt || nowDate,
        createdBy: existing?.createdBy || authUser.name,
        updatedAt: nowDate,
        updatedBy: authUser.name,
        auditTrail: [
          {
            id: `lp-imp-${Date.now()}`,
            timestamp: nowIso,
            user: authUser.name,
            role: authUser.role,
            action: existing ? 'Updated Imported Code (Draft)' : 'Imported Code (Draft)',
            details: `${name} (/${uniqueSlug}) · Warnings: ${scan.securityWarnings.length}`,
          },
          ...(Array.isArray(existing?.auditTrail) ? existing.auditTrail : []),
        ].slice(0, 40),
      };

      if (existingIdx >= 0) db.landings[existingIdx] = landing;
      else db.landings.unshift(landing);

      const importRecord = {
        id: `imp-${Date.now()}`,
        fileName: String(body.fileName || `${uniqueSlug}.html`),
        fileType: String(body.sourceType || 'paste').toUpperCase(),
        landingPageId: landing.id,
        landingPageName: landing.name,
        importedBy: authUser.name,
        importDate: nowIso,
        sanitizationStatus: scan.blockedPatternsCount > 0 ? 'Sanitized (Warnings)' : 'Clean',
        warnings: scan.securityWarnings,
        blockedScriptsCount: scan.blockedPatternsCount,
      };
      db.landingImportHistory.unshift(importRecord);
      db.landingImportHistory = db.landingImportHistory.slice(0, 200);

      return { landing, importRecord, importHistory: db.landingImportHistory, scan };
    });

    res.json({ ok: true, ...outcome });
  });

  // =========================================================================
  // 3. FORMS & LEADS + CRM DUPLICATE PREVENTION (Phone First, Then Email)
  // =========================================================================
  app.post('/api/landings/forms/save', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (!canManageLandingRole(authUser, 'landing_pages.forms.manage')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks forms management permission.' });
      return;
    }
    const { form } = req.body || {};
    const resolvedName = String(form?.name || form?.title || '').trim();
    if (!form || !resolvedName) {
      res.status(400).json({ error: 'Form name is required.' });
      return;
    }
    const cleanForm = sanitizeDeep(form, false);
    const nowIso = new Date().toISOString();
    const saved = await withTransaction((db) => {
      ensureLandingV2Defaults(db);
      const validStatus = ['Active', 'Draft', 'Inactive'].includes(cleanForm.status) ? cleanForm.status : 'Active';
      const record = {
        ...cleanForm,
        id: String(cleanForm.id || `lform-${Date.now()}`),
        name: resolvedName,
        formType: cleanForm.formType || 'Contact Form',
        websiteSection: mapWebsiteSectionLabel(cleanForm.websiteSection),
        linkedLandingPageIds: Array.isArray(cleanForm.linkedLandingPageIds)
          ? cleanForm.linkedLandingPageIds.map((x: any) => Number(x)).filter(Boolean)
          : [],
        fields: Array.isArray(cleanForm.fields)
          ? cleanForm.fields.map((f: any, idx: number) => ({
              ...f,
              id: String(f.id || `fld-${Date.now()}-${idx}`),
              name: String(f.name || f.key || f.label || `field_${idx}`).trim(),
              label: String(f.label || f.name || `Field ${idx + 1}`).trim(),
              type: f.type || 'text',
              required: Boolean(f.required),
            }))
          : [],
        consentEnabled: Boolean(cleanForm.consentEnabled),
        consentText: String(cleanForm.consentText || DEFAULT_LEAD_SETTINGS.consentDefaultText),
        consentRequired: Boolean(cleanForm.consentRequired),
        successMessage: String(cleanForm.successMessage || DEFAULT_LEAD_SETTINGS.defaultSuccessMessage),
        redirectUrl: cleanForm.redirectUrl ? String(cleanForm.redirectUrl) : '',
        spamProtection: {
          honeypotEnabled: cleanForm.spamProtection?.honeypotEnabled !== false,
          rateLimitSeconds: Number(cleanForm.spamProtection?.rateLimitSeconds ?? 30),
          blockDisposableEmails: Boolean(cleanForm.spamProtection?.blockDisposableEmails),
        },
        status: validStatus,
        submissionsCount: Number(cleanForm.submissionsCount || 0),
        createdBy: cleanForm.createdBy || authUser.name,
        createdAt: cleanForm.createdAt || nowIso,
        updatedAt: nowIso,
        updatedBy: authUser.name,
      };
      const idx = db.landingForms.findIndex((f: any) => f.id === record.id);
      if (idx >= 0) db.landingForms[idx] = record;
      else db.landingForms.unshift(record);
      return record;
    });
    res.json({ ok: true, form: saved });
  });

  app.post('/api/landings/forms/delete', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (!canManageLandingRole(authUser, 'landing_pages.forms.manage')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks forms management permission.' });
      return;
    }
    const { id } = req.body || {};
    if (!id) {
      res.status(400).json({ error: 'Form ID required.' });
      return;
    }
    await withTransaction((db) => {
      ensureLandingV2Defaults(db);
      db.landingForms = db.landingForms.filter((f: any) => f.id !== id);
    });
    res.json({ ok: true });
  });

  app.post('/api/landings/lead-settings/save', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (!canManageLandingRole(authUser, 'landing_pages.forms.manage')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks lead settings permission.' });
      return;
    }
    const cleanSettings = sanitizeDeep(req.body?.settings || {}, false);
    const saved = await withTransaction((db) => {
      ensureLandingV2Defaults(db);
      db.landingLeadSettings = {
        ...DEFAULT_LEAD_SETTINGS,
        ...db.landingLeadSettings,
        ...cleanSettings,
      };
      return db.landingLeadSettings;
    });
    res.json({ ok: true, settings: saved });
  });

  app.post('/api/landings/leads/update', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (!canManageLandingRole(authUser, 'landing_pages.forms.manage')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks lead management permission.' });
      return;
    }
    const cleanLead = sanitizeDeep(req.body?.lead || {}, false);
    if (!cleanLead.id) {
      res.status(400).json({ error: 'Lead ID required.' });
      return;
    }
    const updated = await withTransaction((db) => {
      ensureLandingV2Defaults(db);
      const idx = db.landingLeads.findIndex((l: any) => l.id === cleanLead.id);
      if (idx < 0) return null;
      db.landingLeads[idx] = {
        ...db.landingLeads[idx],
        ...cleanLead,
        updatedAt: new Date().toISOString(),
        updatedBy: authUser.name,
      };
      return db.landingLeads[idx];
    });
    if (!updated) {
      res.status(404).json({ error: 'Lead record not found.' });
      return;
    }
    res.json({ ok: true, lead: updated });
  });

  // Public Storefront Form Submit with Server Validation + Spam Honeypot + Phone-First/Email-Second CRM Dedup
  app.post('/api/storefront/landing-form-submit', async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    // Honeypot check
    if (body._hp && String(body._hp).trim().length > 0) {
      res.status(400).json({ error: 'Spam detected.' });
      return;
    }

    const dbSnapshot = await readDb();
    ensureLandingV2Defaults(dbSnapshot);

    const formDef = body.formId
      ? (dbSnapshot.landingForms || []).find((f: any) => f.id === body.formId)
      : null;

    if (formDef && formDef.status === 'Inactive') {
      res.status(400).json({ error: 'This form is currently inactive.' });
      return;
    }

    const values: Record<string, any> =
      body.payload && typeof body.payload === 'object'
        ? body.payload
        : body.values && typeof body.values === 'object'
          ? body.values
          : {};

    if (formDef && formDef.consentEnabled && formDef.consentRequired && body.consentAccepted === false) {
      res.status(400).json({ error: 'Please accept the consent agreement to submit this form.' });
      return;
    }

    const DISPOSABLE_DOMAINS = new Set(['mailinator.com', 'tempmail.com', '10minutemail.com', 'guerrillamail.com', 'yopmail.com']);

    if (formDef && Array.isArray(formDef.fields)) {
      for (const f of formDef.fields) {
        const fieldKey = f.name || f.key || f.label;
        const val = values[fieldKey] ?? values[f.label] ?? body[fieldKey];
        const strVal = val === undefined || val === null ? '' : String(val).trim();
        if (f.required && (!strVal || strVal === 'false')) {
          res.status(400).json({ error: `${f.label || fieldKey} is required.` });
          return;
        }
        if (strVal && f.type === 'email') {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strVal)) {
            res.status(400).json({ error: `Invalid email format for ${f.label || fieldKey}.` });
            return;
          }
          if (formDef.spamProtection?.blockDisposableEmails) {
            const domain = strVal.split('@')[1]?.toLowerCase() || '';
            if (DISPOSABLE_DOMAINS.has(domain)) {
              res.status(400).json({ error: 'Disposable email addresses are not accepted.' });
              return;
            }
          }
        }
        if (strVal && f.type === 'phone' && normalizePhoneDigits(strVal).length < 7) {
          res.status(400).json({ error: `Invalid phone number for ${f.label || fieldKey}.` });
          return;
        }
        if (strVal && f.validationRegex) {
          try {
            const rx = new RegExp(String(f.validationRegex));
            if (!rx.test(strVal)) {
              res.status(400).json({ error: f.validationHint || `Invalid value for ${f.label || fieldKey}.` });
              return;
            }
          } catch {
            // ignore invalid custom regex pattern
          }
        }
      }
    }

    const name = String(body.name || values.name || values.full_name || '').trim() || 'Landing Lead';
    const phone = String(body.phone || values.phone || values.mobile || '').trim();
    const email = String(body.email || values.email || '').trim().toLowerCase();

    if (!phone && !email) {
      res.status(400).json({ error: 'Phone number or email address is required.' });
      return;
    }

    const outcome = await withTransaction((db) => {
      ensureLandingV2Defaults(db);
      if (!Array.isArray(db.customers)) db.customers = [];
      if (!Array.isArray(db.landingAnalyticsEvents)) db.landingAnalyticsEvents = [];

      const settings = { ...DEFAULT_LEAD_SETTINGS, ...(db.landingLeadSettings || {}) };
      const landing = (db.landings || []).find(
        (l: any) =>
          (body.landingPageId && Number(l.id) === Number(body.landingPageId)) ||
          (body.landingSlug && String(l.slug).toLowerCase() === String(body.landingSlug).toLowerCase())
      );

      const websiteSection = mapWebsiteSectionLabel(landing?.websiteSection || body.websiteSection || body.businessSection || formDef?.websiteSection);
      const dedupEnabled = settings.duplicateDetection?.enabled !== false;
      const normPhone = normalizePhoneDigits(phone);
      let matchedCustomer: any = null;
      let duplicateMatchReason: 'phone' | 'email' | undefined;

      // Strict order: check Phone FIRST, then Email
      if (dedupEnabled && normPhone) {
        matchedCustomer = db.customers.find(
          (c: any) => normalizePhoneDigits(c.phone || '') === normPhone
        );
        if (matchedCustomer) duplicateMatchReason = 'phone';
      }
      if (dedupEnabled && !matchedCustomer && email) {
        matchedCustomer = db.customers.find(
          (c: any) => String(c.email || '').trim().toLowerCase() === email
        );
        if (matchedCustomer) duplicateMatchReason = 'email';
      }

      let crmCustomerId: number | undefined = matchedCustomer ? Number(matchedCustomer.id) : undefined;
      const duplicateDetected = Boolean(matchedCustomer);

      if (!matchedCustomer && settings.autoAddToCrm !== false) {
        const nextCustId =
          db.customers.reduce((max: number, c: any) => Math.max(max, Number(c.id || 0)), 1000) + 1;
        const scope =
          websiteSection === 'Beauty Parlour'
            ? 'Beauty Parlour'
            : websiteSection === 'Skincare'
              ? 'Skincare'
              : 'Dress';
        const newCust = {
          id: nextCustId,
          name,
          phone: phone || undefined,
          email: email || undefined,
          ordersCount: 0,
          totalSpent: 0,
          loyaltyPoints: 0,
          segment: 'New',
          status: 'Active',
          source: 'Landing Page Lead',
          businessScope: scope,
          createdAt: new Date().toISOString().slice(0, 10),
          tags: ['Landing Lead', ...(landing?.name ? [landing.name] : [])],
        };
        db.customers.unshift(newCust);
        crmCustomerId = nextCustId;
      } else if (matchedCustomer && settings.duplicateDetection?.mergeBehavior !== 'flag_duplicate') {
        // Merge non-empty details into existing CRM customer without duplicating record
        if (!matchedCustomer.email && email) matchedCustomer.email = email;
        if (!matchedCustomer.phone && phone) matchedCustomer.phone = phone;
        const tags = Array.isArray(matchedCustomer.tags) ? matchedCustomer.tags : [];
        if (!tags.includes('Landing Lead')) {
          matchedCustomer.tags = [...tags, 'Landing Lead'];
        }
      }

      // Resolve staff assignment based on assignmentMode
      const staffList = Array.isArray(db.staff) ? db.staff.filter((s: any) => s && s.status !== 'Inactive') : [];
      let assignedStaffId: number | undefined = settings.defaultStaffId ? Number(settings.defaultStaffId) : undefined;
      if (settings.assignmentMode === 'section_owner' && settings.sectionAssignees?.[websiteSection]) {
        assignedStaffId = Number(settings.sectionAssignees[websiteSection]);
      } else if (settings.assignmentMode === 'round_robin' && staffList.length > 0) {
        const rrIdx = db.landingLeads.length % staffList.length;
        assignedStaffId = Number(staffList[rrIdx].id);
      }
      const matchedStaff = assignedStaffId
        ? staffList.find((s: any) => Number(s.id) === Number(assignedStaffId))
        : undefined;

      const nowIso = new Date().toISOString();
      const leadRecord = {
        id: `lead-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        formId: formDef?.id || body.formId || 'default-lead-form',
        formName: formDef?.name || formDef?.title || body.formName || body.formTitle || 'Landing Page Lead Form',
        landingPageId: landing?.id || (body.landingPageId ? Number(body.landingPageId) : undefined),
        sourcePageTitle: landing?.name || body.sourcePageTitle || body.landingPageName || 'Landing Page',
        sourceSlug: landing?.slug || body.sourceSlug || body.landingSlug,
        websiteSection,
        name,
        phone,
        email,
        status: 'New',
        assignedStaffId: matchedStaff ? Number(matchedStaff.id) : assignedStaffId,
        assignedStaffName: matchedStaff?.name || undefined,
        matchedCrmCustomerId: crmCustomerId,
        matchedBy: matchedCustomer ? duplicateMatchReason : ('created_new' as const),
        payload: values,
        consentAccepted: body.consentAccepted !== false,
        utmSource: body.utmSource,
        utmMedium: body.utmMedium,
        utmCampaign: body.utmCampaign,
        notes: '',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.landingLeads.unshift(leadRecord);
      db.landingLeads = db.landingLeads.slice(0, 5000);

      if (formDef) {
        const fIdx = db.landingForms.findIndex((f: any) => f.id === formDef.id);
        if (fIdx >= 0) {
          db.landingForms[fIdx].submissionsCount = Number(db.landingForms[fIdx].submissionsCount || 0) + 1;
        }
      }

      if (landing) {
        db.landingAnalyticsEvents.unshift({
          id: `lpe-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          landingPageId: Number(landing.id),
          slug: String(landing.slug || ''),
          visitorId: String(body.visitorId || 'anon'),
          sessionId: String(body.sessionId || 'sess'),
          eventType: 'form_submit',
          variant: body.variant === 'B' ? 'B' : body.variant === 'A' ? 'A' : undefined,
          device: ['mobile', 'tablet', 'desktop'].includes(body.device) ? body.device : 'desktop',
          trafficSource: String(body.trafficSource || (body.utmSource ? 'Campaign' : 'Direct')),
          utmSource: body.utmSource,
          utmMedium: body.utmMedium,
          utmCampaign: body.utmCampaign,
          consentGranted: true,
          timestamp: nowIso,
        });
        db.landingAnalyticsEvents = db.landingAnalyticsEvents.slice(0, 5000);
        landing.conversions = Number(landing.conversions || 0) + 1;
        landing.leadsCount = Number(landing.leadsCount || 0) + 1;

        if (body.variant === 'A' || body.variant === 'B') {
          const expIdx = db.landingAbExperiments.findIndex(
            (e: any) => Number(e.landingPageId) === Number(landing.id) && e.status === 'Running'
          );
          if (expIdx >= 0) {
            const exp = db.landingAbExperiments[expIdx];
            const m = exp.metrics || {
              A: { visitors: 0, clicks: 0, formSubmissions: 0, orders: 0, bookings: 0 },
              B: { visitors: 0, clicks: 0, formSubmissions: 0, orders: 0, bookings: 0 },
            };
            const vKey = body.variant === 'B' ? 'B' : 'A';
            db.landingAbExperiments[expIdx] = {
              ...exp,
              metrics: {
                ...m,
                [vKey]: {
                  ...m[vKey],
                  formSubmissions: Number(m[vKey]?.formSubmissions || 0) + 1,
                },
              },
              updatedAt: nowIso,
            };
          }
        }
      }

      if (pushServerNotification && settings.notifyOnNewLead !== false) {
        pushServerNotification(db, {
          type: 'website',
          title: 'New Landing Page Lead',
          message: `${name} (${phone || email})${duplicateDetected ? ' [Matched Existing CRM]' : ''}`,
          linkPage: 'landing_forms_leads',
        });
      }

      return {
        lead: leadRecord,
        duplicateDetected,
        crmCustomerId,
        customers: db.customers,
        successMessage: formDef?.successMessage || settings.defaultSuccessMessage || DEFAULT_LEAD_SETTINGS.defaultSuccessMessage,
        redirectUrl: formDef?.redirectUrl || settings.defaultRedirectUrl || '',
      };
    });

    res.json({ ok: true, ...outcome });
  });

  // =========================================================================
  // 4. SIMPLIFIED A/B TESTING ENDPOINTS (Manual Winner Only)
  // =========================================================================
  app.post('/api/landings/ab-experiments/save', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (!canManageLandingRole(authUser, 'landing_pages.ab_testing.manage')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks A/B testing permission.' });
      return;
    }
    const cleanExp = sanitizeDeep(req.body?.experiment || {}, false);
    if (!cleanExp.name || !cleanExp.landingPageId) {
      res.status(400).json({ error: 'Experiment name and landingPageId are required.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const saved = await withTransaction((db) => {
      ensureLandingV2Defaults(db);
      const lp = (db.landings || []).find((l: any) => Number(l.id) === Number(cleanExp.landingPageId));
      const existing = db.landingAbExperiments.find((e: any) => e.id === cleanExp.id);
      const emptyStats = { visitors: 0, clicks: 0, formSubmissions: 0, orders: 0, bookings: 0 };
      const record = {
        ...cleanExp,
        id: String(cleanExp.id || `ab-${Date.now()}`),
        landingPageId: Number(cleanExp.landingPageId),
        landingPageName: cleanExp.landingPageName || lp?.name || 'Landing Page',
        landingPageSlug: cleanExp.landingPageSlug || lp?.slug || '',
        websiteSection: mapWebsiteSectionLabel(cleanExp.websiteSection || lp?.websiteSection),
        testableElement: cleanExp.testableElement || 'Headline',
        versionALabel: cleanExp.versionALabel || 'Version A (Original)',
        versionBLabel: cleanExp.versionBLabel || 'Version B (Variant)',
        versionASummary: cleanExp.versionASummary || '',
        versionBSummary: cleanExp.versionBSummary || '',
        variantBBlocks: Array.isArray(cleanExp.variantBBlocks) ? cleanExp.variantBBlocks : existing?.variantBBlocks || [],
        trafficSplitPercent: Math.min(90, Math.max(10, Number(cleanExp.trafficSplitPercent ?? cleanExp.trafficSplitA ?? 50))),
        startDate: cleanExp.startDate || nowIso.slice(0, 10),
        endDate: cleanExp.endDate || '',
        targetAudience: cleanExp.targetAudience || 'All Visitors',
        conversionGoal: cleanExp.conversionGoal || 'Order Completed',
        status: cleanExp.status || existing?.status || 'Draft',
        winner: cleanExp.winner ?? existing?.winner ?? null,
        winnerApplied: Boolean(cleanExp.winnerApplied ?? existing?.winnerApplied),
        metrics: cleanExp.metrics || existing?.metrics || {
          A: { ...emptyStats },
          B: { ...emptyStats },
        },
        createdBy: cleanExp.createdBy || existing?.createdBy || authUser.name,
        createdAt: cleanExp.createdAt || existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      const idx = db.landingAbExperiments.findIndex((e: any) => e.id === record.id);
      if (idx >= 0) db.landingAbExperiments[idx] = record;
      else db.landingAbExperiments.unshift(record);
      return record;
    });

    res.json({ ok: true, experiment: saved });
  });

  app.post('/api/landings/ab-experiments/status', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (!canManageLandingRole(authUser, 'landing_pages.ab_testing.manage')) {
      res.status(403).json({ error: 'Unauthorized.' });
      return;
    }
    const { id, status } = req.body || {};
    if (!id || !['Draft', 'Running', 'Paused', 'Completed'].includes(status)) {
      res.status(400).json({ error: 'Valid experiment id and status required.' });
      return;
    }
    const updated = await withTransaction((db) => {
      ensureLandingV2Defaults(db);
      const idx = db.landingAbExperiments.findIndex((e: any) => e.id === id);
      if (idx < 0) return null;
      const targetPageId = Number(db.landingAbExperiments[idx].landingPageId);
      if (status === 'Running') {
        db.landingAbExperiments = db.landingAbExperiments.map((e: any) =>
          e.id !== id && Number(e.landingPageId) === targetPageId && e.status === 'Running'
            ? { ...e, status: 'Paused', updatedAt: new Date().toISOString() }
            : e
        );
      }
      db.landingAbExperiments[idx] = {
        ...db.landingAbExperiments[idx],
        status,
        updatedAt: new Date().toISOString(),
      };
      return db.landingAbExperiments[idx];
    });
    if (!updated) {
      res.status(404).json({ error: 'Experiment not found.' });
      return;
    }
    res.json({ ok: true, experiment: updated });
  });

  app.post('/api/landings/ab-experiments/winner', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (!canManageLandingRole(authUser, 'landing_pages.ab_testing.manage')) {
      res.status(403).json({ error: 'Unauthorized.' });
      return;
    }
    const { id, winner, applyToPage = true } = req.body || {};
    if (!id || (winner !== 'A' && winner !== 'B')) {
      res.status(400).json({ error: 'Experiment id and winner (A or B) required.' });
      return;
    }
    const result = await withTransaction((db) => {
      ensureLandingV2Defaults(db);
      const idx = db.landingAbExperiments.findIndex((e: any) => e.id === id);
      if (idx < 0) return null;
      const exp = db.landingAbExperiments[idx];
      const nowIso = new Date().toISOString();
      const updatedExp = {
        ...exp,
        winner,
        status: 'Completed',
        winnerApplied: Boolean(applyToPage),
        updatedAt: nowIso,
      };
      db.landingAbExperiments[idx] = updatedExp;

      let updatedLanding: any = null;
      if (applyToPage && winner === 'B') {
        const lpIdx = (db.landings || []).findIndex((l: any) => Number(l.id) === Number(exp.landingPageId));
        if (lpIdx >= 0) {
          const lp = db.landings[lpIdx];
          const nextVer = Number(lp.version || 1) + 1;
          const prevHist = Array.isArray(lp.versionHistory) ? lp.versionHistory : [];
          const hasVariantBBlocks = Array.isArray(exp.variantBBlocks) && exp.variantBBlocks.length > 0;
          const nextBlocks = hasVariantBBlocks ? exp.variantBBlocks : lp.blocks;
          const cfg = exp.variantBConfig || {};
          const versionSnapshot = {
            id: `lpv-ab-${Date.now()}`,
            versionNumber: nextVer,
            savedAt: nowIso,
            savedBy: authUser.name,
            note: `Applied A/B winner Variant B (${exp.name})`,
            status: lp.status || 'Draft',
            blocks: nextBlocks,
            importedCode: lp.importedCode,
          };
          const patched = {
            ...lp,
            ...(cfg.heroHeadline ? { title: cfg.heroHeadline } : {}),
            ...(cfg.heroSubheadline ? { subtitle: cfg.heroSubheadline } : {}),
            ...(cfg.bannerImage ? { thumbnail: cfg.bannerImage } : {}),
            ...(cfg.ctaText ? { ctaText: cfg.ctaText } : {}),
            blocks: nextBlocks,
            version: nextVer,
            versionHistory: [versionSnapshot, ...prevHist].slice(0, 5),
            updatedAt: nowIso.slice(0, 10),
            updatedBy: authUser.name,
            auditTrail: [
              {
                id: `lp-ab-${Date.now()}`,
                timestamp: nowIso,
                user: authUser.name,
                role: authUser.role,
                action: 'Applied A/B Winner (Variant B)',
                details: `Experiment "${exp.name}" applied to page`,
              },
              ...(Array.isArray(lp.auditTrail) ? lp.auditTrail : []),
            ].slice(0, 40),
          };
          db.landings[lpIdx] = patched;
          updatedLanding = patched;
        }
      }
      return { experiment: updatedExp, landing: updatedLanding };
    });

    if (!result) {
      res.status(404).json({ error: 'Experiment not found.' });
      return;
    }
    res.json({ ok: true, ...result });
  });

  // =========================================================================
  // 5. PUBLIC STOREFRONT LANDING RESOLVE (301 Redirect + Expiry + PreviewToken)
  // =========================================================================
  app.get('/api/storefront/landing/:slug', async (req, res) => {
    const rawSlug = String(req.params.slug || '').trim().toLowerCase();
    const previewToken = String(req.query.previewToken || '').trim();
    const sessionUser = getVerifiedSessionUser ? getVerifiedSessionUser(req) : null;

    const outcome = await withTransaction((db) => {
      ensureLandingV2Defaults(db);
      enforceLandingScheduleAndExpiry(db);

      let targetSlug = rawSlug;
      let redirectedFrom: string | null = null;
      const redirectRule = (db.landingRedirects || []).find(
        (r: any) => r.isActive !== false && String(r.fromSlug || '').toLowerCase() === rawSlug
      );

      let landing = (db.landings || []).find(
        (l: any) => !l.deletedAt && String(l.slug || '').toLowerCase() === rawSlug
      );

      if (!landing && redirectRule) {
        redirectRule.hits = Number(redirectRule.hits || 0) + 1;
        targetSlug = String(redirectRule.toSlug || '').toLowerCase();
        redirectedFrom = rawSlug;
        landing = (db.landings || []).find(
          (l: any) =>
            !l.deletedAt &&
            (Number(l.id) === Number(redirectRule.targetPageId) ||
              String(l.slug || '').toLowerCase() === targetSlug)
        );
      }

      if (!landing) return { status: 404, error: 'Landing page not found.' };

      const isPublished = landing.status === 'Published' || landing.status === 'Active';
      const hasValidPreviewToken =
        Boolean(previewToken) &&
        Boolean(landing.draftPreviewToken) &&
        previewToken === landing.draftPreviewToken;
      const isAdminSession = Boolean(sessionUser);

      if (!isPublished && !hasValidPreviewToken && !isAdminSession) {
        return { status: 404, error: 'This landing page is not currently published.' };
      }

      const activeExperiment = (db.landingAbExperiments || []).find(
        (e: any) => Number(e.landingPageId) === Number(landing.id) && e.status === 'Running'
      );

      return {
        status: 200,
        landing,
        redirectedFrom,
        redirectTo: redirectedFrom ? landing.slug : null,
        activeExperiment: activeExperiment || null,
        forms: (db.landingForms || []).filter((f: any) => f.status === 'Active'),
        leadSettings: {
          spamProtectionEnabled: db.landingLeadSettings?.spamProtectionEnabled !== false,
          defaultSuccessMessage:
            db.landingLeadSettings?.defaultSuccessMessage || DEFAULT_LEAD_SETTINGS.defaultSuccessMessage,
        },
      };
    });

    if (outcome.status !== 200) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }

    res.json({ ok: true, ...outcome });
  });
}
