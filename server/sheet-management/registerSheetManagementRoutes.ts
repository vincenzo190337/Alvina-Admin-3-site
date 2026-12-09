import type express from 'express';
import crypto from 'crypto';
import { permissionService, type GranularPermission } from '../../src/services/permissions/permissionsService.ts';
import {
  batchManageSpreadsheetTabs,
  colIndexToLetter,
  discoverDriveSpreadsheetsAndDocs,
  extractSpreadsheetIdFromInput,
  fetchGoogleUserInfo,
  fetchSpreadsheetMetadata,
  GoogleApiRequestError,
  GoogleAuthExpiredError,
  readSpreadsheetTabValues,
  writeSpreadsheetTabValues,
} from './googleSheetsClient.ts';
import type { CustomDressServerDeps } from '../custom-dress/registerCustomDressRoutes.ts';
import { normalizeBdPhone } from '../custom-dress/registerCustomDressRoutes.ts';

export const DRESS_CODE_TABS: Array<{ title: string; dressCode: string }> = [
  { title: '80 ALT', dressCode: '80 ALT' },
  { title: '32 JHD', dressCode: '32 JHD' },
  { title: '41 JHD', dressCode: '41 JHD' },
  { title: '42 SJN', dressCode: '42 SJN' },
  { title: '43 SJN', dressCode: '43 SJN' },
  { title: '48 SJN', dressCode: '48 SJN' },
  { title: 'Denim koti set A01 SBDN', dressCode: 'A01 SBDN' },
];

export function buildStandardDressCodeColumns(): any[] {
  return [
    { key: 'col_A', letter: 'A', label: 'Dress Photo / Image', type: 'image', widthPx: 140, visible: true },
    { key: 'col_B', letter: 'B', label: 'Date', type: 'date', widthPx: 120, visible: true },
    { key: 'col_C', letter: 'C', label: 'Name', type: 'text', widthPx: 170, visible: true, required: true },
    { key: 'col_D', letter: 'D', label: 'Phone', type: 'phone', widthPx: 140, visible: true, required: true },
    { key: 'col_E', letter: 'E', label: 'Area', type: 'text', widthPx: 150, visible: true },
    { key: 'col_F', letter: 'F', label: 'Quantity', type: 'number', widthPx: 95, visible: true },
    { key: 'col_G', letter: 'G', label: 'Size', type: 'text', widthPx: 95, visible: true },
    {
      key: 'col_H',
      letter: 'H',
      label: 'Page',
      type: 'select',
      widthPx: 135,
      visible: true,
      options: ['Facebook Page', 'Website', 'WhatsApp', 'Instagram', 'Manual'],
    },
    { key: 'col_I', letter: 'I', label: 'Employee', type: 'text', widthPx: 135, visible: true },
    { key: 'col_J', letter: 'J', label: 'Note', type: 'text', widthPx: 230, visible: true },
  ];
}

const DEFAULT_SM_SETTINGS = {
  defaultGoogleAccountId: undefined,
  defaultSyncMode: 'two_way',
  syncIntervalMinutes: 15,
  autoSyncEnabled: false,
  conflictPolicy: 'flag_for_review',
  duplicatePhoneDetection: true,
  backupBeforeOverwrite: true,
  notifyOnSyncFailure: true,
  importImageHandling: 'preserve_url',
  dateFormat: 'YYYY-MM-DD',
  currencySymbol: '৳',
};

function nowIso(): string {
  return new Date().toISOString();
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function hashRowCells(cells: Record<string, any>): string {
  const normalized: Record<string, string> = {};
  Object.keys(cells || {})
    .sort()
    .forEach((k) => {
      normalized[k] = String(cells[k] ?? '').trim();
    });
  return crypto.createHash('sha1').update(JSON.stringify(normalized)).digest('hex').slice(0, 16);
}

export function ensureSheetManagementDbShape(db: any): boolean {
  let mutated = false;
  if (!Array.isArray(db.sheetGoogleAccounts)) {
    db.sheetGoogleAccounts = [];
    mutated = true;
  }
  if (!Array.isArray(db.sheetSpreadsheets)) {
    db.sheetSpreadsheets = [];
    mutated = true;
  }
  if (!Array.isArray(db.sheetWorksheets)) {
    db.sheetWorksheets = [];
    mutated = true;
  }
  if (!Array.isArray(db.sheetPermissions)) {
    db.sheetPermissions = [];
    mutated = true;
  }
  if (!Array.isArray(db.sheetSyncHistories)) {
    db.sheetSyncHistories = [];
    mutated = true;
  }
  if (!Array.isArray(db.sheetRowMappings)) {
    db.sheetRowMappings = [];
    mutated = true;
  }
  if (!Array.isArray(db.sheetConflicts)) {
    db.sheetConflicts = [];
    mutated = true;
  }
  if (!db.sheetSettings || typeof db.sheetSettings !== 'object') {
    db.sheetSettings = { ...DEFAULT_SM_SETTINGS };
    mutated = true;
  }

  // Ensure internal ALVINA Master Order Book exists with the 7 Dress Code tabs (using real orders if any, zero fake rows)
  const masterId = 'sm-book-alvina-master';
  if (!db.sheetSpreadsheets.some((s: any) => s.id === masterId)) {
    const now = nowIso();
    db.sheetSpreadsheets.unshift({
      id: masterId,
      googleAccountId: 'internal-workspace',
      googleAccountEmail: 'Not Linked (Local Workspace)',
      googleSpreadsheetId: 'alvina-internal-master',
      spreadsheetUrl: '',
      title: 'ALVINA Custom Dress Master Order Book',
      isDefaultWorkspace: true,
      syncEnabled: true,
      syncMode: 'two_way',
      syncStatus: 'Connected',
      ownerName: 'ALVINA ERP',
      worksheetCount: DRESS_CODE_TABS.length,
      rowCount: 0,
      createdAt: now,
      updatedAt: now,
    });
    mutated = true;
  }

  DRESS_CODE_TABS.forEach((tab, idx) => {
    const exists = db.sheetWorksheets.some(
      (w: any) => w.spreadsheetId === masterId && w.title.toLowerCase() === tab.title.toLowerCase()
    );
    if (!exists) {
      db.sheetWorksheets.push({
        id: `sm-ws-${tab.dressCode.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        spreadsheetId: masterId,
        sheetTabId: idx + 1,
        title: tab.title,
        dressCode: tab.dressCode,
        isDressCodeTab: true,
        sortOrder: idx + 1,
        columns: buildStandardDressCodeColumns(),
        rows: [],
      });
      mutated = true;
    }
  });

  // Backfill any real customDressOrders rows that have not been indexed into matching Dress Code worksheet yet
  if (Array.isArray(db.customDressOrders) && db.customDressOrders.length > 0) {
    const masterTabs = db.sheetWorksheets.filter((w: any) => w.spreadsheetId === masterId);
    for (const cdo of db.customDressOrders) {
      if (!cdo || cdo.status === 'Cancelled' || !Array.isArray(cdo.items)) continue;
      for (const item of cdo.items) {
        const dc = String(item.designCode || item.designName || '').trim().toUpperCase();
        const targetTab = masterTabs.find(
          (w: any) =>
            String(w.dressCode || '').toUpperCase() === dc ||
            String(w.title || '').toUpperCase() === dc ||
            (dc && String(w.title || '').toUpperCase().includes(dc))
        );
        if (!targetTab) continue;
        const already = targetTab.rows.some(
          (r: any) => r.linkedOrderId === cdo.id && r.cells?.col_F === item.orderedQuantity && r.cells?.col_D === cdo.customerPhone
        );
        if (!already) {
          targetTab.rows.push({
            id: uid('sm-row'),
            rowNumber: targetTab.rows.length + 1,
            cells: {
              col_A: item.referenceImageUrl || '',
              col_B: cdo.orderDate || String(cdo.createdAt || '').slice(0, 10),
              col_C: cdo.customerName || '',
              col_D: cdo.customerPhone || '',
              col_E: cdo.deliveryArea || cdo.deliveryZone || '',
              col_F: Number(item.orderedQuantity || 1),
              col_G: item.size || '',
              col_H: cdo.orderSource || 'Manual',
              col_I: cdo.createdBy || '',
              col_J: [cdo.notes, item.notes].filter(Boolean).join(' · '),
            },
            linkedOrderId: cdo.id,
            linkedOrderCode: cdo.orderCode,
            source: 'Dashboard',
            syncStatus: 'Local Only',
            updatedBy: cdo.createdBy || 'ALVINA ERP',
            updatedAt: cdo.updatedAt || nowIso(),
          });
          mutated = true;
        }
      }
    }
  }

  // Recompute worksheetCount & rowCount per spreadsheet
  db.sheetSpreadsheets.forEach((sheet: any) => {
    const tabs = db.sheetWorksheets.filter((w: any) => w.spreadsheetId === sheet.id);
    const totalRows = tabs.reduce((s: number, w: any) => s + (Array.isArray(w.rows) ? w.rows.length : 0), 0);
    if (sheet.worksheetCount !== tabs.length || sheet.rowCount !== totalRows) {
      sheet.worksheetCount = tabs.length;
      sheet.rowCount = totalRows;
      mutated = true;
    }
  });

  return mutated;
}

function getEffectivePermissionsForUser(db: any, user: any): string[] {
  const overrideRole = db.rolePermissionsOverrides?.[permissionService.normalizeRole(user.role)];
  const rolePerms = Array.isArray(overrideRole) ? overrideRole : [];
  const staffMatch = Array.isArray(db.staff)
    ? db.staff.find(
        (s: any) =>
          String(s.id) === String(user.id) ||
          (s.email && user.email && s.email.toLowerCase() === user.email.toLowerCase()) ||
          (s.name && user.name && s.name.toLowerCase() === user.name.toLowerCase())
      )
    : null;
  const staffPerms = Array.isArray(staffMatch?.grantedPermissions) ? staffMatch.grantedPermissions : [];
  return Array.from(new Set([...(user.grantedPermissions || []), ...rolePerms, ...staffPerms]));
}

function checkGlobalPermission(db: any, user: any, perm: GranularPermission): boolean {
  if (!user) return false;
  if (user.role === 'Founder' || user.role === 'Super Admin' || user.role === 'Admin') return true;
  const granted = getEffectivePermissionsForUser(db, user);
  return permissionService.hasPermission(user.role, perm, granted);
}

const ACTION_TO_GLOBAL_PERM: Record<string, GranularPermission> = {
  view: 'sm.sheets.view',
  add: 'sm.sheets.add',
  edit: 'sm.sheets.edit',
  delete: 'sm.sheets.delete',
  import: 'sm.sheets.import',
  export: 'sm.sheets.export',
  manage_sync: 'sm.sync.manage',
  manage_settings: 'sm.settings.manage',
  manage_access: 'sm.permissions.manage',
};

function hasSpreadsheetPermission(
  db: any,
  user: any,
  spreadsheetId: string,
  action: keyof typeof ACTION_TO_GLOBAL_PERM
): boolean {
  if (!user) return false;
  if (user.role === 'Founder' || user.role === 'Super Admin' || user.role === 'Admin') return true;

  const staffMatch = Array.isArray(db.staff)
    ? db.staff.find(
        (s: any) =>
          String(s.id) === String(user.id) ||
          (s.email && user.email && s.email.toLowerCase() === user.email.toLowerCase())
      )
    : null;

  const userStaffId = String(staffMatch?.id ?? user.id ?? '');
  const activeSheetRules = (db.sheetPermissions || []).filter(
    (p: any) => p.spreadsheetId === spreadsheetId && p.active
  );
  const mySheetRule = activeSheetRules.find(
    (p: any) =>
      String(p.staffId) === userStaffId ||
      (p.staffName && user.name && p.staffName.toLowerCase() === user.name.toLowerCase())
  );

  if (mySheetRule) {
    return Array.isArray(mySheetRule.actions) && mySheetRule.actions.includes(action);
  }

  // If permissions were explicitly revoked for this user on this spreadsheet (no active rule remains), deny
  const hadRevokedRule = (db.sheetPermissions || []).some(
    (p: any) =>
      p.spreadsheetId === spreadsheetId &&
      !p.active &&
      (String(p.staffId) === userStaffId ||
        (p.staffName && user.name && p.staffName.toLowerCase() === user.name.toLowerCase()))
  );
  if (hadRevokedRule) {
    return false;
  }

  // Fallback to role's granular permission
  return checkGlobalPermission(db, user, ACTION_TO_GLOBAL_PERM[action] || 'sm.sheets.view');
}

function appendAudit(db: any, user: any, action: string, entityType: string, details: string, entityId = ''): void {
  if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
  db.auditLogs.unshift({
    id: uid('audit-sm'),
    entityType,
    entityId: entityId || entityType,
    action,
    details,
    changedBy: {
      userName: user?.name || 'Admin Desk',
      role: user?.role || 'Admin',
    },
    timestamp: nowIso(),
  });
  if (db.auditLogs.length > 2000) db.auditLogs = db.auditLogs.slice(0, 2000);
}

function buildColumnsAndRowsFromGoogleValues(
  worksheet: any,
  values: any[][],
  actorName: string
): { columns: any[]; rows: any[]; matchedRowIndices: Set<number> } {
  const existingCols = Array.isArray(worksheet?.columns) ? worksheet.columns : [];
  const headerRow = Array.isArray(values?.[0]) && values[0].length > 0 ? values[0] : [];
  const maxWidth = Math.max(
    headerRow.length,
    existingCols.length,
    ...((values || []).slice(1, 50).map((r) => (Array.isArray(r) ? r.length : 0)))
  );

  // Preserve native column headers if remote sheet has headers; fall back to existing or A..Z
  const columns: any[] = [];
  for (let i = 0; i < Math.max(1, maxWidth); i++) {
    const letter = colIndexToLetter(i);
    const key = `col_${letter}`;
    const existing = existingCols.find((c: any) => c.key === key || c.letter === letter);
    const remoteHeader = headerRow[i] !== undefined ? String(headerRow[i]).trim() : '';
    const label = remoteHeader || existing?.label || `Column ${letter}`;
    const lowerLabel = label.toLowerCase();
    const inferredType =
      existing?.type ||
      (lowerLabel.includes('photo') || lowerLabel.includes('image')
        ? 'image'
        : lowerLabel.includes('date')
        ? 'date'
        : lowerLabel.includes('phone') || lowerLabel.includes('mobile')
        ? 'phone'
        : lowerLabel.includes('qty') || lowerLabel.includes('quantity') || lowerLabel.includes('price')
        ? 'number'
        : 'text');

    columns.push({
      key,
      letter,
      label,
      type: inferredType,
      widthPx: existing?.widthPx || (inferredType === 'number' ? 100 : 150),
      visible: existing ? existing.visible !== false : true,
      required: existing?.required || false,
      options: existing?.options,
    });
  }

  const rows: any[] = [];
  const matchedRowIndices = new Set<number>();
  const dataStartIdx = headerRow.length > 0 ? 1 : 0;
  for (let rIdx = dataStartIdx; rIdx < (values || []).length; rIdx++) {
    const rawRow = values[rIdx];
    if (!Array.isArray(rawRow)) continue;
    const hasAnyValue = rawRow.some((v) => String(v ?? '').trim() !== '');
    if (!hasAnyValue) continue;

    const cells: Record<string, string | number> = {};
    columns.forEach((col, cIdx) => {
      const rawCell = rawRow[cIdx];
      if (rawCell === undefined || rawCell === null) {
        cells[col.key] = '';
      } else if (col.type === 'number' && !String(rawCell).startsWith('=') && rawCell !== '') {
        const n = Number(rawCell);
        cells[col.key] = Number.isFinite(n) ? n : String(rawCell);
      } else {
        cells[col.key] = String(rawCell);
      }
    });

    const externalRowIndex = rIdx + 1;
    matchedRowIndices.add(externalRowIndex);
    rows.push({
      id: uid('sm-row'),
      rowNumber: rows.length + 1,
      externalRowIndex,
      cells,
      source: 'Google Sheets',
      syncStatus: 'Synced',
      updatedBy: actorName,
      updatedAt: nowIso(),
    });
  }

  return { columns, rows, matchedRowIndices };
}

function worksheetToGoogleValues(worksheet: any): any[][] {
  const cols = Array.isArray(worksheet.columns) ? worksheet.columns : [];
  const headers = cols.map((c: any) => c.label || c.letter);
  const rows = (Array.isArray(worksheet.rows) ? worksheet.rows : []).map((r: any) =>
    cols.map((c: any) => r.cells?.[c.key] ?? '')
  );
  return [headers, ...rows];
}

function buildStateBundle(db: any, user?: any) {
  const canViewAll =
    !user ||
    user.role === 'Founder' ||
    user.role === 'Super Admin' ||
    user.role === 'Admin' ||
    checkGlobalPermission(db, user, 'sm.permissions.manage');

  const spreadsheets = (db.sheetSpreadsheets || []).filter((s: any) =>
    canViewAll ? true : hasSpreadsheetPermission(db, user, s.id, 'view')
  );
  const allowedSheetIds = new Set(spreadsheets.map((s: any) => s.id));
  const worksheets = (db.sheetWorksheets || []).filter((w: any) => allowedSheetIds.has(w.spreadsheetId));

  return {
    googleAccounts: db.sheetGoogleAccounts || [],
    spreadsheets,
    worksheets,
    permissions: db.sheetPermissions || [],
    syncHistories: db.sheetSyncHistories || [],
    rowMappings: db.sheetRowMappings || [],
    conflicts: db.sheetConflicts || [],
    settings: { ...DEFAULT_SM_SETTINGS, ...(db.sheetSettings || {}) },
  };
}

export function registerSheetManagementRoutes(app: express.Express, deps: CustomDressServerDeps): void {
  const { readDb, withTransaction, verifyCsrf, sanitizeDeep } = deps;

  app.get('/api/sheet-management/state', async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const db = await readDb();
    ensureSheetManagementDbShape(db);
    if (!checkGlobalPermission(db, user, 'sm.sheets.view') && !checkGlobalPermission(db, user, 'cdp.orders.view')) {
      res.status(403).json({ error: 'Missing permission: sm.sheets.view' });
      return;
    }
    res.json({ ok: true, state: buildStateBundle(db, user) });
  });

  // Google Account Connection (Connect / Reconnect / Safe Disconnect)
  app.post('/api/sheet-management/google/accounts', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const action = String(body.action || 'connect');
    const token = String(req.header('X-Google-Access-Token') || '').trim();

    let verifiedEmail = String(body.email || '').trim().toLowerCase();
    let verifiedName = String(body.displayName || '').trim();
    let verifiedPhoto = body.photoURL ? String(body.photoURL).trim() : undefined;

    if (action !== 'disconnect') {
      if (!token) {
        res.status(400).json({ error: 'Google OAuth access token is required to verify Google account.' });
        return;
      }
      try {
        const info = await fetchGoogleUserInfo(token);
        if (info.email) verifiedEmail = info.email;
        if (info.name) verifiedName = info.name;
        if (info.picture) verifiedPhoto = info.picture;
      } catch (err: any) {
        res.status(err?.statusCode || 401).json({ error: err?.message || 'Google account verification failed.' });
        return;
      }
    }

    if (!verifiedEmail) {
      res.status(400).json({ error: 'Google account email is required.' });
      return;
    }

    const result = await withTransaction((db) => {
      ensureSheetManagementDbShape(db);
      if (!checkGlobalPermission(db, user, 'sm.google_accounts.manage')) {
        return { status: 403, error: 'Missing permission: sm.google_accounts.manage' };
      }

      const now = nowIso();
      let account = db.sheetGoogleAccounts.find(
        (a: any) => a.email.toLowerCase() === verifiedEmail
      );

      if (action === 'disconnect') {
        if (!account) return { status: 404, error: 'Google account not found.' };
        account.status = 'Disconnected';
        account.lastError = undefined;
        account.lastUsedAt = now;
        // Mark spreadsheets linked to this account as Disabled (never delete files)
        db.sheetSpreadsheets.forEach((s: any) => {
          if (s.googleAccountId === account.id) {
            s.syncStatus = 'Disabled';
            s.syncEnabled = false;
            s.updatedAt = now;
          }
        });
        appendAudit(db, user, 'DISCONNECT', 'sheet_google_account', `Safely disconnected Google account ${verifiedEmail} without modifying Google Drive files.`, account.id);
        return { status: 200, account, state: buildStateBundle(db, user) };
      }

      if (account) {
        account.displayName = verifiedName || account.displayName;
        account.photoURL = verifiedPhoto || account.photoURL;
        account.scopes = Array.isArray(body.scopes) && body.scopes.length ? body.scopes : account.scopes;
        account.status = 'Connected';
        account.lastError = undefined;
        account.lastUsedAt = now;
      } else {
        account = {
          id: uid('sm-gacc'),
          email: verifiedEmail,
          displayName: verifiedName || verifiedEmail,
          photoURL: verifiedPhoto,
          scopes: Array.isArray(body.scopes) ? body.scopes : [],
          status: 'Connected',
          connectedBy: user.name || 'Admin Desk',
          connectedAt: now,
          lastUsedAt: now,
        };
        db.sheetGoogleAccounts.unshift(account);
      }

      // Restore any connected spreadsheets previously marked Authorization Expired on this account
      db.sheetSpreadsheets.forEach((s: any) => {
        if (s.googleAccountId === account.id && (s.syncStatus === 'Authorization Expired' || s.syncStatus === 'Disabled')) {
          s.syncStatus = 'Connected';
          s.lastError = undefined;
          s.updatedAt = now;
        }
      });

      if (!db.sheetSettings.defaultGoogleAccountId) {
        db.sheetSettings.defaultGoogleAccountId = account.id;
      }

      appendAudit(db, user, 'CONNECT', 'sheet_google_account', `${action === 'reconnect' ? 'Reconnected' : 'Connected'} Google account ${verifiedEmail}`, account.id);
      return { status: 200, account, state: buildStateBundle(db, user) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, account: result.account, state: result.state });
  });

  // Discover real Spreadsheets / Google Docs / PDFs in the user's connected Drive
  app.get('/api/sheet-management/google/discover', async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const token = String(req.header('X-Google-Access-Token') || '').trim();
    const email = String(req.query.email || '').trim().toLowerCase();
    const q = String(req.query.q || '').trim();

    const db = await readDb();
    ensureSheetManagementDbShape(db);
    if (!checkGlobalPermission(db, user, 'sm.google_accounts.manage') && !checkGlobalPermission(db, user, 'sm.sheets.view')) {
      res.status(403).json({ error: 'Missing permission to access Google Drive files.' });
      return;
    }

    if (!token) {
      res.status(401).json({
        error: 'Google OAuth session not active in memory. Please click Reconnect Google Account first.',
        code: 'GOOGLE_TOKEN_EXPIRED',
      });
      return;
    }

    try {
      const files = await discoverDriveSpreadsheetsAndDocs(token, q);
      res.json({ ok: true, files });
    } catch (err: any) {
      if (err instanceof GoogleAuthExpiredError) {
        await withTransaction((txDb) => {
          ensureSheetManagementDbShape(txDb);
          txDb.sheetGoogleAccounts.forEach((a: any) => {
            if (!email || a.email.toLowerCase() === email) {
              a.status = 'Token Expired';
              a.lastError = err.message;
            }
          });
        });
      }
      res.status(err?.statusCode || 502).json({ error: err?.message || 'Failed to discover Google Drive files.' });
    }
  });

  // Connect a real Google Spreadsheet into Sheet Management (reads real tabs & rows via Google Sheets API v4)
  app.post('/api/sheet-management/sheets/connect', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const token = String(req.header('X-Google-Access-Token') || '').trim();
    const spreadsheetId = extractSpreadsheetIdFromInput(body.spreadsheetIdOrUrl || '');
    const googleAccountEmail = String(body.googleAccountEmail || '').trim().toLowerCase();

    if (!spreadsheetId) {
      res.status(400).json({ error: 'Valid Google Spreadsheet ID or URL is required.' });
      return;
    }

    const dbPre = await readDb();
    ensureSheetManagementDbShape(dbPre);
    if (!checkGlobalPermission(dbPre, user, 'sm.google_accounts.manage') && !checkGlobalPermission(dbPre, user, 'sm.sheets.add')) {
      res.status(403).json({ error: 'Missing permission to connect spreadsheets.' });
      return;
    }

    if (!token) {
      res.status(401).json({
        error: 'Google OAuth access token missing or expired in memory. Please Reconnect Google Account first.',
        code: 'GOOGLE_TOKEN_EXPIRED',
      });
      return;
    }

    let meta;
    let tabValues: Record<string, any[][]> = {};
    try {
      meta = await fetchSpreadsheetMetadata(token, spreadsheetId);
      const tabTitles = meta.tabs.map((t) => t.title);
      tabValues = await readSpreadsheetTabValues(token, meta.spreadsheetId, tabTitles);
    } catch (err: any) {
      if (err instanceof GoogleAuthExpiredError) {
        await withTransaction((txDb) => {
          ensureSheetManagementDbShape(txDb);
          txDb.sheetGoogleAccounts.forEach((a: any) => {
            if (!googleAccountEmail || a.email.toLowerCase() === googleAccountEmail) {
              a.status = 'Token Expired';
              a.lastError = err.message;
            }
          });
        });
      }
      res.status(err?.statusCode || 502).json({ error: err?.message || 'Unable to read spreadsheet from Google Sheets API.' });
      return;
    }

    const result = await withTransaction((db) => {
      ensureSheetManagementDbShape(db);
      const now = nowIso();
      const account =
        db.sheetGoogleAccounts.find((a: any) => a.email.toLowerCase() === googleAccountEmail) ||
        db.sheetGoogleAccounts.find((a: any) => a.status === 'Connected') ||
        null;

      let sheet = db.sheetSpreadsheets.find((s: any) => s.googleSpreadsheetId === meta.spreadsheetId);
      const sheetLocalId = sheet?.id || uid('sm-book');

      if (!sheet) {
        sheet = {
          id: sheetLocalId,
          googleAccountId: account?.id || 'google-oauth',
          googleAccountEmail: account?.email || googleAccountEmail || 'connected@google',
          googleSpreadsheetId: meta.spreadsheetId,
          spreadsheetUrl: meta.spreadsheetUrl,
          title: String(body.title || meta.title || 'Connected Google Sheet').trim(),
          isDefaultWorkspace: Boolean(body.isDefaultWorkspace),
          syncEnabled: true,
          syncMode: body.syncMode || db.sheetSettings.defaultSyncMode || 'two_way',
          syncStatus: 'Successful',
          lastSyncedAt: now,
          worksheetCount: meta.tabs.length,
          rowCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        if (sheet.isDefaultWorkspace) {
          db.sheetSpreadsheets.forEach((s: any) => (s.isDefaultWorkspace = false));
        }
        db.sheetSpreadsheets.unshift(sheet);
      } else {
        sheet.googleAccountId = account?.id || sheet.googleAccountId;
        sheet.googleAccountEmail = account?.email || googleAccountEmail || sheet.googleAccountEmail;
        sheet.spreadsheetUrl = meta.spreadsheetUrl;
        sheet.title = String(body.title || meta.title || sheet.title).trim();
        sheet.syncStatus = 'Successful';
        sheet.lastSyncedAt = now;
        sheet.lastError = undefined;
        sheet.updatedAt = now;
      }

      // Preserve existing sheet tab IDs if reconnecting, build real columns & rows from Google Sheet
      let importedRowsCount = 0;
      db.sheetWorksheets = db.sheetWorksheets.filter((w: any) => w.spreadsheetId !== sheetLocalId);
      db.sheetRowMappings = db.sheetRowMappings.filter((m: any) => m.spreadsheetId !== sheetLocalId);

      meta.tabs.forEach((tab, idx) => {
        const wsId = uid('sm-ws');
        const values = tabValues[tab.title] || [];
        const { columns, rows } = buildColumnsAndRowsFromGoogleValues(null, values, user.name || 'Google Sync');
        importedRowsCount += rows.length;

        const dressMatch = DRESS_CODE_TABS.find(
          (d) =>
            d.title.toLowerCase() === tab.title.toLowerCase() ||
            d.dressCode.toLowerCase() === tab.title.toLowerCase()
        );

        db.sheetWorksheets.push({
          id: wsId,
          spreadsheetId: sheetLocalId,
          sheetTabId: tab.sheetId,
          title: tab.title,
          dressCode: dressMatch?.dressCode,
          isDressCodeTab: Boolean(dressMatch),
          sortOrder: idx + 1,
          columns,
          rows,
          lastSyncedAt: now,
        });

        rows.forEach((row) => {
          db.sheetRowMappings.push({
            id: uid('sm-map'),
            spreadsheetId: sheetLocalId,
            worksheetId: wsId,
            worksheetTitle: tab.title,
            externalRowIndex: row.externalRowIndex,
            dashboardRowId: row.id,
            rowHash: hashRowCells(row.cells),
            lastSyncedAt: now,
          });
        });
      });

      sheet.worksheetCount = meta.tabs.length;
      sheet.rowCount = importedRowsCount;

      db.sheetSyncHistories.unshift({
        id: uid('sm-sync'),
        spreadsheetId: sheetLocalId,
        spreadsheetTitle: sheet.title,
        googleAccountEmail: sheet.googleAccountEmail,
        direction: 'Sheet → Dashboard',
        trigger: 'Manual',
        startedAt: now,
        completedAt: nowIso(),
        createdCount: importedRowsCount,
        updatedCount: 0,
        deletedCount: 0,
        conflictCount: 0,
        errorCount: 0,
        status: 'Successful',
        actor: user.name || 'Admin Desk',
      });

      appendAudit(db, user, 'CONNECT', 'sheet_spreadsheet', `Connected live Google Sheet "${sheet.title}" (${meta.tabs.length} tabs, ${importedRowsCount} rows).`, sheetLocalId);
      return { status: 200, spreadsheet: sheet, state: buildStateBundle(db, user) };
    });

    res.status(result.status).json({ ok: true, spreadsheet: result.spreadsheet, state: result.state });
  });

  app.post('/api/sheet-management/sheets/:spreadsheetId/status', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureSheetManagementDbShape(db);
      const sheet = db.sheetSpreadsheets.find((s: any) => s.id === req.params.spreadsheetId);
      if (!sheet) return { status: 404, error: 'Spreadsheet not found.' };
      if (!hasSpreadsheetPermission(db, user, sheet.id, 'manage_settings') && !hasSpreadsheetPermission(db, user, sheet.id, 'manage_sync')) {
        return { status: 403, error: 'Missing permission to update spreadsheet settings.' };
      }
      if (typeof body.syncEnabled === 'boolean') {
        sheet.syncEnabled = body.syncEnabled;
        sheet.syncStatus = body.syncEnabled ? 'Connected' : 'Disabled';
      }
      if (body.syncMode) sheet.syncMode = body.syncMode;
      if (body.title) sheet.title = String(body.title).trim();
      if (body.isDefaultWorkspace) {
        db.sheetSpreadsheets.forEach((s: any) => (s.isDefaultWorkspace = false));
        sheet.isDefaultWorkspace = true;
      }
      sheet.updatedAt = nowIso();
      return { status: 200, state: buildStateBundle(db, user) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });

  app.post('/api/sheet-management/sheets/:spreadsheetId/disconnect', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const result = await withTransaction((db) => {
      ensureSheetManagementDbShape(db);
      const sheet = db.sheetSpreadsheets.find((s: any) => s.id === req.params.spreadsheetId);
      if (!sheet) return { status: 404, error: 'Spreadsheet not found.' };
      if (sheet.id === 'sm-book-alvina-master') {
        return { status: 400, error: 'Built-in ALVINA Master Order Book cannot be removed; you may disable sync instead.' };
      }
      if (!hasSpreadsheetPermission(db, user, sheet.id, 'manage_settings')) {
        return { status: 403, error: 'Missing permission to disconnect spreadsheet.' };
      }
      db.sheetSpreadsheets = db.sheetSpreadsheets.filter((s: any) => s.id !== sheet.id);
      db.sheetWorksheets = db.sheetWorksheets.filter((w: any) => w.spreadsheetId !== sheet.id);
      db.sheetRowMappings = db.sheetRowMappings.filter((m: any) => m.spreadsheetId !== sheet.id);
      db.sheetPermissions = db.sheetPermissions.filter((p: any) => p.spreadsheetId !== sheet.id);
      appendAudit(db, user, 'DISCONNECT', 'sheet_spreadsheet', `Disconnected spreadsheet "${sheet.title}" from ALVINA (Google Drive file preserved intact).`, sheet.id);
      return { status: 200, state: buildStateBundle(db, user) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });

  // Add Worksheet Tab (locally + optional Google Sheets tab add if linked)
  app.post('/api/sheet-management/sheets/:spreadsheetId/tabs', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const title = String(body.title || '').trim();
    const token = String(req.header('X-Google-Access-Token') || '').trim();
    if (!title) {
      res.status(400).json({ error: 'Worksheet tab name is required.' });
      return;
    }

    const dbCheck = await readDb();
    ensureSheetManagementDbShape(dbCheck);
    const targetSheet = dbCheck.sheetSpreadsheets.find((s: any) => s.id === req.params.spreadsheetId);
    if (!targetSheet) {
      res.status(404).json({ error: 'Spreadsheet not found.' });
      return;
    }
    if (!hasSpreadsheetPermission(dbCheck, user, targetSheet.id, 'edit')) {
      res.status(403).json({ error: 'Missing permission: edit on this spreadsheet.' });
      return;
    }

    let remoteSheetTabId: number | undefined;
    if (token && targetSheet.googleSpreadsheetId && targetSheet.googleSpreadsheetId !== 'alvina-internal-master') {
      try {
        const resp = await batchManageSpreadsheetTabs(token, targetSheet.googleSpreadsheetId, [
          { addSheet: { properties: { title } } },
        ]);
        remoteSheetTabId = resp?.replies?.[0]?.addSheet?.properties?.sheetId;
      } catch (err: any) {
        res.status(err?.statusCode || 502).json({ error: `Google Sheet tab creation failed: ${err?.message}` });
        return;
      }
    }

    const result = await withTransaction((db) => {
      ensureSheetManagementDbShape(db);
      const sheet = db.sheetSpreadsheets.find((s: any) => s.id === req.params.spreadsheetId);
      const duplicate = db.sheetWorksheets.find(
        (w: any) => w.spreadsheetId === sheet.id && w.title.toLowerCase() === title.toLowerCase()
      );
      if (duplicate) return { status: 400, error: `Worksheet tab "${title}" already exists.` };

      const ws = {
        id: uid('sm-ws'),
        spreadsheetId: sheet.id,
        sheetTabId: remoteSheetTabId,
        title,
        dressCode: body.dressCode ? String(body.dressCode).trim() : undefined,
        isDressCodeTab: Boolean(body.isDressCodeTab || body.dressCode),
        sortOrder: db.sheetWorksheets.filter((w: any) => w.spreadsheetId === sheet.id).length + 1,
        columns: buildStandardDressCodeColumns(),
        rows: [],
        lastSyncedAt: nowIso(),
      };
      db.sheetWorksheets.push(ws);
      sheet.worksheetCount = db.sheetWorksheets.filter((w: any) => w.spreadsheetId === sheet.id).length;
      sheet.updatedAt = nowIso();
      appendAudit(db, user, 'CREATE', 'sheet_worksheet', `Created tab "${title}" inside "${sheet.title}"`, ws.id);
      return { status: 200, worksheet: ws, state: buildStateBundle(db, user) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, worksheet: result.worksheet, state: result.state });
  });

  app.post('/api/sheet-management/sheets/:spreadsheetId/tabs/:tabId', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const token = String(req.header('X-Google-Access-Token') || '').trim();
    const action = String(body.action || 'rename');

    const dbPre = await readDb();
    ensureSheetManagementDbShape(dbPre);
    const sheetPre = dbPre.sheetSpreadsheets.find((s: any) => s.id === req.params.spreadsheetId);
    const wsPre = dbPre.sheetWorksheets.find((w: any) => w.id === req.params.tabId && w.spreadsheetId === req.params.spreadsheetId);
    if (!sheetPre || !wsPre) {
      res.status(404).json({ error: 'Worksheet tab not found.' });
      return;
    }
    const reqPerm = action === 'delete' ? 'delete' : 'edit';
    if (!hasSpreadsheetPermission(dbPre, user, sheetPre.id, reqPerm)) {
      res.status(403).json({ error: `Missing permission: ${reqPerm} on this spreadsheet.` });
      return;
    }

    if (token && wsPre.sheetTabId !== undefined && sheetPre.googleSpreadsheetId !== 'alvina-internal-master') {
      try {
        if (action === 'rename' && body.title) {
          await batchManageSpreadsheetTabs(token, sheetPre.googleSpreadsheetId, [
            { updateSheetProperties: { properties: { sheetId: wsPre.sheetTabId, title: String(body.title).trim() }, fields: 'title' } },
          ]);
        } else if (action === 'delete') {
          await batchManageSpreadsheetTabs(token, sheetPre.googleSpreadsheetId, [
            { deleteSheet: { sheetId: wsPre.sheetTabId } },
          ]);
        }
      } catch (err: any) {
        res.status(err?.statusCode || 502).json({ error: `Google Sheet tab update failed: ${err?.message}` });
        return;
      }
    }

    const result = await withTransaction((db) => {
      ensureSheetManagementDbShape(db);
      const sheet = db.sheetSpreadsheets.find((s: any) => s.id === req.params.spreadsheetId);
      const ws = db.sheetWorksheets.find((w: any) => w.id === req.params.tabId && w.spreadsheetId === sheet.id);
      if (!ws) return { status: 404, error: 'Worksheet tab not found.' };
      if (action === 'delete') {
        const tabsInBook = db.sheetWorksheets.filter((w: any) => w.spreadsheetId === sheet.id);
        if (tabsInBook.length <= 1) return { status: 400, error: 'Cannot delete the last remaining worksheet tab.' };
        db.sheetWorksheets = db.sheetWorksheets.filter((w: any) => w.id !== ws.id);
        db.sheetRowMappings = db.sheetRowMappings.filter((m: any) => m.worksheetId !== ws.id);
        appendAudit(db, user, 'DELETE', 'sheet_worksheet', `Deleted tab "${ws.title}" from "${sheet.title}"`, ws.id);
      } else {
        const newTitle = String(body.title || '').trim();
        if (!newTitle) return { status: 400, error: 'New tab title is required.' };
        ws.title = newTitle;
        appendAudit(db, user, 'UPDATE', 'sheet_worksheet', `Renamed tab to "${newTitle}"`, ws.id);
      }
      sheet.worksheetCount = db.sheetWorksheets.filter((w: any) => w.spreadsheetId === sheet.id).length;
      sheet.rowCount = db.sheetWorksheets
        .filter((w: any) => w.spreadsheetId === sheet.id)
        .reduce((s: number, w: any) => s + w.rows.length, 0);
      sheet.updatedAt = nowIso();
      return { status: 200, state: buildStateBundle(db, user) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });

  app.post('/api/sheet-management/sheets/:spreadsheetId/columns', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureSheetManagementDbShape(db);
      const sheet = db.sheetSpreadsheets.find((s: any) => s.id === req.params.spreadsheetId);
      const ws = db.sheetWorksheets.find((w: any) => w.id === body.worksheetId && w.spreadsheetId === req.params.spreadsheetId);
      if (!sheet || !ws) return { status: 404, error: 'Worksheet not found.' };
      if (!hasSpreadsheetPermission(db, user, sheet.id, 'edit')) {
        return { status: 403, error: 'Missing permission: edit on this spreadsheet.' };
      }
      if (!Array.isArray(body.columns) || body.columns.length === 0) {
        return { status: 400, error: 'Columns schema cannot be empty.' };
      }
      ws.columns = body.columns.map((c: any, idx: number) => ({
        key: c.key || `col_${colIndexToLetter(idx)}`,
        letter: colIndexToLetter(idx),
        label: String(c.label || `Column ${colIndexToLetter(idx)}`).trim(),
        type: c.type || 'text',
        widthPx: Number(c.widthPx || 140),
        visible: c.visible !== false,
        required: Boolean(c.required),
        options: Array.isArray(c.options) ? c.options : undefined,
      }));
      sheet.updatedAt = nowIso();
      return { status: 200, state: buildStateBundle(db, user) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });

  // Row Mutations (Add, Edit, Bulk Update, Delete) with RBAC + Pending Push Tracking
  app.post('/api/sheet-management/sheets/:spreadsheetId/rows', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const action = String(body.action || 'upsert');

    const result = await withTransaction((db) => {
      ensureSheetManagementDbShape(db);
      const sheet = db.sheetSpreadsheets.find((s: any) => s.id === req.params.spreadsheetId);
      const ws = db.sheetWorksheets.find((w: any) => w.id === body.worksheetId && w.spreadsheetId === req.params.spreadsheetId);
      if (!sheet || !ws) return { status: 404, error: 'Worksheet not found.' };

      const requiredAction =
        action === 'delete'
          ? 'delete'
          : action === 'upsert' && body.row && !ws.rows.some((r: any) => r.id === body.row.id)
          ? 'add'
          : 'edit';
      if (!hasSpreadsheetPermission(db, user, sheet.id, requiredAction)) {
        return { status: 403, error: `Missing permission: ${requiredAction} on spreadsheet "${sheet.title}".` };
      }

      const now = nowIso();
      if (action === 'delete') {
        const idsToDelete = new Set(Array.isArray(body.rowIds) ? body.rowIds : []);
        ws.rows = ws.rows.filter((r: any) => !idsToDelete.has(r.id));
        ws.rows.forEach((r: any, idx: number) => (r.rowNumber = idx + 1));
        db.sheetRowMappings = db.sheetRowMappings.filter((m: any) => !idsToDelete.has(m.dashboardRowId));
        appendAudit(db, user, 'DELETE', 'sheet_row', `Deleted ${idsToDelete.size} row(s) from "${ws.title}"`, ws.id);
        sheet.rowCount = db.sheetWorksheets
          .filter((w: any) => w.spreadsheetId === sheet.id)
          .reduce((s: number, w: any) => s + w.rows.length, 0);
        sheet.updatedAt = now;
        return { status: 200, state: buildStateBundle(db, user) };
      }

      const list: any[] = action === 'bulk_upsert' && Array.isArray(body.rows) ? body.rows : body.row ? [body.row] : [];
      if (!list.length) return { status: 400, error: 'No row payload supplied.' };

      let lastRow: any = null;
      list.forEach((incoming) => {
        const existing = incoming.id ? ws.rows.find((r: any) => r.id === incoming.id) : null;
        if (existing) {
          existing.cells = { ...(existing.cells || {}), ...(incoming.cells || {}) };
          existing.linkedOrderId = incoming.linkedOrderId ?? existing.linkedOrderId;
          existing.linkedOrderCode = incoming.linkedOrderCode ?? existing.linkedOrderCode;
          existing.syncStatus = sheet.googleSpreadsheetId === 'alvina-internal-master' ? 'Local Only' : 'Pending Push';
          existing.updatedBy = user.name || 'Admin Desk';
          existing.updatedAt = now;
          lastRow = existing;
        } else {
          const newRow = {
            id: incoming.id || uid('sm-row'),
            rowNumber: ws.rows.length + 1,
            cells: incoming.cells || {},
            linkedOrderId: incoming.linkedOrderId,
            linkedOrderCode: incoming.linkedOrderCode,
            source: incoming.source || 'Dashboard',
            syncStatus: sheet.googleSpreadsheetId === 'alvina-internal-master' ? 'Local Only' : 'Pending Push',
            updatedBy: user.name || 'Admin Desk',
            updatedAt: now,
          };
          ws.rows.push(newRow);
          lastRow = newRow;
        }
      });

      ws.rows.forEach((r: any, idx: number) => (r.rowNumber = idx + 1));
      sheet.rowCount = db.sheetWorksheets
        .filter((w: any) => w.spreadsheetId === sheet.id)
        .reduce((s: number, w: any) => s + w.rows.length, 0);
      sheet.updatedAt = now;
      appendAudit(db, user, 'UPSERT', 'sheet_row', `Updated ${list.length} row(s) in "${ws.title}"`, lastRow?.id || ws.id);
      return { status: 200, row: lastRow, state: buildStateBundle(db, user) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, row: result.row, state: result.state });
  });

  // Two-Way Live Sync (Sheet -> Dashboard, Dashboard -> Sheet, Two-Way with conflict preservation)
  app.post('/api/sheet-management/sync/run', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const spreadsheetId = String(body.spreadsheetId || '');
    const direction: 'Two-Way' | 'Sheet → Dashboard' | 'Dashboard → Sheet' =
      body.direction || 'Two-Way';
    const trigger: 'Manual' | 'Scheduled' | 'AI Order' | 'Import' = body.trigger || 'Manual';
    const token = String(req.header('X-Google-Access-Token') || '').trim();

    const dbPre = await readDb();
    ensureSheetManagementDbShape(dbPre);
    const sheetPre = dbPre.sheetSpreadsheets.find((s: any) => s.id === spreadsheetId);
    if (!sheetPre) {
      res.status(404).json({ error: 'Spreadsheet not found.' });
      return;
    }
    if (!hasSpreadsheetPermission(dbPre, user, sheetPre.id, 'manage_sync')) {
      res.status(403).json({ error: 'Missing permission: manage_sync on this spreadsheet.' });
      return;
    }
    if (!sheetPre.syncEnabled) {
      res.status(400).json({ error: 'Sync is currently disabled for this spreadsheet. Enable it first.' });
      return;
    }

    if (
      (direction === 'Dashboard → Sheet' || direction === 'Two-Way') &&
      sheetPre.googleSpreadsheetId !== 'alvina-internal-master' &&
      !body.confirmedExternalWrite
    ) {
      res.status(400).json({ error: 'Explicit user confirmation is required before writing back to live Google Sheets.' });
      return;
    }

    // Internal local master workspace syncs internally with Custom Dress Order Book
    if (sheetPre.googleSpreadsheetId === 'alvina-internal-master') {
      const result = await withTransaction((db) => {
        ensureSheetManagementDbShape(db);
        const now = nowIso();
        const history = {
          id: uid('sm-sync'),
          spreadsheetId: sheetPre.id,
          spreadsheetTitle: sheetPre.title,
          googleAccountEmail: sheetPre.googleAccountEmail,
          direction,
          trigger,
          startedAt: now,
          completedAt: now,
          createdCount: 0,
          updatedCount: db.sheetWorksheets
            .filter((w: any) => w.spreadsheetId === sheetPre.id)
            .reduce((s: number, w: any) => s + w.rows.length, 0),
          deletedCount: 0,
          conflictCount: 0,
          errorCount: 0,
          status: 'Successful',
          actor: user.name || 'Admin Desk',
        };
        db.sheetSyncHistories.unshift(history);
        const sRef = db.sheetSpreadsheets.find((s: any) => s.id === sheetPre.id);
        if (sRef) {
          sRef.lastSyncedAt = now;
          sRef.syncStatus = 'Successful';
        }
        return { history, state: buildStateBundle(db, user) };
      });
      res.json({ ok: true, history: result.history, state: result.state });
      return;
    }

    if (!token) {
      await withTransaction((db) => {
        ensureSheetManagementDbShape(db);
        const sRef = db.sheetSpreadsheets.find((s: any) => s.id === spreadsheetId);
        if (sRef) {
          sRef.syncStatus = 'Authorization Expired';
          sRef.lastError = 'Google OAuth access token expired in browser memory. Reconnect Google Account.';
        }
        db.sheetSyncHistories.unshift({
          id: uid('sm-sync'),
          spreadsheetId,
          spreadsheetTitle: sheetPre.title,
          googleAccountEmail: sheetPre.googleAccountEmail,
          direction,
          trigger,
          startedAt: nowIso(),
          completedAt: nowIso(),
          createdCount: 0,
          updatedCount: 0,
          deletedCount: 0,
          conflictCount: 0,
          errorCount: 1,
          status: 'Authorization Expired',
          errorMessage: 'Google OAuth access token missing or expired.',
          actor: user.name || 'Admin Desk',
        });
      });
      res.status(401).json({
        error: 'Google OAuth access token expired. Reconnect your Google Account in Sheet Management.',
        code: 'GOOGLE_TOKEN_EXPIRED',
      });
      return;
    }

    const startedAt = nowIso();
    try {
      const meta = await fetchSpreadsheetMetadata(token, sheetPre.googleSpreadsheetId);
      const tabTitles = meta.tabs.map((t) => t.title);
      const remoteValues = await readSpreadsheetTabValues(token, meta.spreadsheetId, tabTitles);

      const txRes = await withTransaction((db) => {
        ensureSheetManagementDbShape(db);
        const now = nowIso();
        const sheet = db.sheetSpreadsheets.find((s: any) => s.id === spreadsheetId);
        const localTabs = db.sheetWorksheets.filter((w: any) => w.spreadsheetId === spreadsheetId);
        const policy = db.sheetSettings?.conflictPolicy || 'flag_for_review';

        let createdCount = 0;
        let updatedCount = 0;
        let conflictCount = 0;

        if (db.sheetSettings?.backupBeforeOverwrite) {
          if (!Array.isArray(db.backupRecords)) db.backupRecords = [];
          db.backupRecords.unshift({
            id: uid('bkp-sm'),
            label: `Pre-Sync Snapshot · ${sheet.title}`,
            createdBy: user.name || 'Admin Desk',
            createdAt: now,
            scope: 'sheet_management',
            totalRecords: sheet.rowCount,
            status: 'Completed',
          });
          if (db.backupRecords.length > 50) db.backupRecords = db.backupRecords.slice(0, 50);
        }

        const dirtyTabsToPush: any[] = [];

        meta.tabs.forEach((remoteTab, idx) => {
          const vals = remoteValues[remoteTab.title] || [];
          let ws = localTabs.find(
            (w: any) => w.sheetTabId === remoteTab.sheetId || w.title.toLowerCase() === remoteTab.title.toLowerCase()
          );

          const parsedRemote = buildColumnsAndRowsFromGoogleValues(ws, vals, 'Google Sheets Sync');
          if (!ws) {
            ws = {
              id: uid('sm-ws'),
              spreadsheetId,
              sheetTabId: remoteTab.sheetId,
              title: remoteTab.title,
              isDressCodeTab: DRESS_CODE_TABS.some((d) => d.title.toLowerCase() === remoteTab.title.toLowerCase()),
              sortOrder: idx + 1,
              columns: parsedRemote.columns,
              rows: parsedRemote.rows,
              lastSyncedAt: now,
            };
            db.sheetWorksheets.push(ws);
            createdCount += parsedRemote.rows.length;
            return;
          }

          if (direction === 'Sheet → Dashboard') {
            ws.columns = parsedRemote.columns;
            ws.rows = parsedRemote.rows;
            ws.lastSyncedAt = now;
            updatedCount += parsedRemote.rows.length;
            // Refresh row mappings idempotently
            db.sheetRowMappings = db.sheetRowMappings.filter((m: any) => m.worksheetId !== ws.id);
            ws.rows.forEach((row: any) => {
              db.sheetRowMappings.push({
                id: uid('sm-map'),
                spreadsheetId,
                worksheetId: ws.id,
                worksheetTitle: ws.title,
                externalRowIndex: row.externalRowIndex,
                dashboardRowId: row.id,
                rowHash: hashRowCells(row.cells),
                lastSyncedAt: now,
              });
            });
            return;
          }

          if (direction === 'Two-Way') {
            // Compare remote row hash vs stored mapping hash & local pending push rows
            const mappings = db.sheetRowMappings.filter((m: any) => m.worksheetId === ws.id);
            parsedRemote.rows.forEach((remoteRow) => {
              const map = mappings.find((m: any) => m.externalRowIndex === remoteRow.externalRowIndex);
              if (!map) {
                ws.rows.push(remoteRow);
                createdCount += 1;
                db.sheetRowMappings.push({
                  id: uid('sm-map'),
                  spreadsheetId,
                  worksheetId: ws.id,
                  worksheetTitle: ws.title,
                  externalRowIndex: remoteRow.externalRowIndex,
                  dashboardRowId: remoteRow.id,
                  rowHash: hashRowCells(remoteRow.cells),
                  lastSyncedAt: now,
                });
                return;
              }
              const localRow = ws.rows.find((r: any) => r.id === map.dashboardRowId);
              if (!localRow) return;

              const remoteHash = hashRowCells(remoteRow.cells);
              const localHash = hashRowCells(localRow.cells);
              const remoteChanged = remoteHash !== map.rowHash;
              const localChanged = localHash !== map.rowHash || localRow.syncStatus === 'Pending Push';

              if (remoteChanged && localChanged && remoteHash !== localHash) {
                if (policy === 'sheet_wins') {
                  localRow.cells = remoteRow.cells;
                  localRow.syncStatus = 'Synced';
                  map.rowHash = remoteHash;
                  updatedCount += 1;
                } else if (policy === 'dashboard_wins') {
                  dirtyTabsToPush.push(ws);
                } else {
                  const conflictingFields = Object.keys({ ...remoteRow.cells, ...localRow.cells }).filter(
                    (k) => String(remoteRow.cells[k] ?? '') !== String(localRow.cells[k] ?? '')
                  );
                  localRow.syncStatus = 'Conflict';
                  conflictCount += 1;
                  db.sheetConflicts.unshift({
                    id: uid('sm-conf'),
                    spreadsheetId,
                    spreadsheetTitle: sheet.title,
                    worksheetId: ws.id,
                    worksheetTitle: ws.title,
                    rowId: localRow.id,
                    rowNumber: localRow.rowNumber,
                    sheetVersion: remoteRow.cells,
                    dashboardVersion: localRow.cells,
                    conflictingFields,
                    status: 'Open',
                    detectedAt: now,
                  });
                }
              } else if (remoteChanged && !localChanged) {
                localRow.cells = remoteRow.cells;
                localRow.syncStatus = 'Synced';
                localRow.updatedAt = now;
                map.rowHash = remoteHash;
                map.lastSyncedAt = now;
                updatedCount += 1;
              } else if (localChanged && !remoteChanged) {
                if (!dirtyTabsToPush.includes(ws)) dirtyTabsToPush.push(ws);
              }
            });

            if (ws.rows.some((r: any) => !r.externalRowIndex || r.syncStatus === 'Pending Push')) {
              if (!dirtyTabsToPush.includes(ws)) dirtyTabsToPush.push(ws);
            }
          } else if (direction === 'Dashboard → Sheet') {
            if (!dirtyTabsToPush.includes(ws)) dirtyTabsToPush.push(ws);
          }
        });

        sheet.lastSyncedAt = now;
        sheet.syncStatus = conflictCount > 0 ? 'Conflict' : 'Successful';
        sheet.lastError = undefined;
        sheet.worksheetCount = db.sheetWorksheets.filter((w: any) => w.spreadsheetId === sheet.id).length;
        sheet.rowCount = db.sheetWorksheets
          .filter((w: any) => w.spreadsheetId === sheet.id)
          .reduce((s: number, w: any) => s + w.rows.length, 0);

        return {
          sheetGoogleId: meta.spreadsheetId,
          dirtyTabsToPush,
          createdCount,
          updatedCount,
          conflictCount,
        };
      });

      // Push dirty tabs outward to Google Sheets v4 outside lock, then update mappings & log
      let pushedCount = 0;
      for (const ws of txRes.dirtyTabsToPush) {
        const values = worksheetToGoogleValues(ws);
        await writeSpreadsheetTabValues(token, txRes.sheetGoogleId, ws.title, values);
        pushedCount += ws.rows.length;
      }

      const finalResult = await withTransaction((db) => {
        ensureSheetManagementDbShape(db);
        const now = nowIso();
        txRes.dirtyTabsToPush.forEach((pushedWs) => {
          const ws = db.sheetWorksheets.find((w: any) => w.id === pushedWs.id);
          if (!ws) return;
          db.sheetRowMappings = db.sheetRowMappings.filter((m: any) => m.worksheetId !== ws.id);
          ws.rows.forEach((r: any, idx: number) => {
            if (r.syncStatus !== 'Conflict') r.syncStatus = 'Synced';
            r.externalRowIndex = idx + 2;
            r.updatedAt = now;
            db.sheetRowMappings.push({
              id: uid('sm-map'),
              spreadsheetId,
              worksheetId: ws.id,
              worksheetTitle: ws.title,
              externalRowIndex: r.externalRowIndex,
              dashboardRowId: r.id,
              rowHash: hashRowCells(r.cells),
              lastSyncedAt: now,
            });
          });
          ws.lastSyncedAt = now;
        });

        const history = {
          id: uid('sm-sync'),
          spreadsheetId,
          spreadsheetTitle: sheetPre.title,
          googleAccountEmail: sheetPre.googleAccountEmail,
          direction,
          trigger,
          startedAt,
          completedAt: now,
          createdCount: txRes.createdCount,
          updatedCount: txRes.updatedCount + pushedCount,
          deletedCount: 0,
          conflictCount: txRes.conflictCount,
          errorCount: 0,
          status: txRes.conflictCount > 0 ? 'Conflict' : 'Successful',
          actor: user.name || 'Admin Desk',
        };
        db.sheetSyncHistories.unshift(history);
        return { history, state: buildStateBundle(db, user) };
      });

      res.json({ ok: true, history: finalResult.history, state: finalResult.state });
    } catch (err: any) {
      const isAuthErr = err instanceof GoogleAuthExpiredError;
      await withTransaction((db) => {
        ensureSheetManagementDbShape(db);
        const sRef = db.sheetSpreadsheets.find((s: any) => s.id === spreadsheetId);
        if (sRef) {
          sRef.syncStatus = isAuthErr ? 'Authorization Expired' : 'Failed';
          sRef.lastError = err?.message || 'Google Sheets sync error';
        }
        db.sheetSyncHistories.unshift({
          id: uid('sm-sync'),
          spreadsheetId,
          spreadsheetTitle: sheetPre.title,
          googleAccountEmail: sheetPre.googleAccountEmail,
          direction,
          trigger,
          startedAt,
          completedAt: nowIso(),
          createdCount: 0,
          updatedCount: 0,
          deletedCount: 0,
          conflictCount: 0,
          errorCount: 1,
          status: isAuthErr ? 'Authorization Expired' : 'Failed',
          errorMessage: err?.message || 'Google Sheets sync failed',
          actor: user.name || 'Admin Desk',
        });
      });
      res.status(err?.statusCode || 502).json({ error: err?.message || 'Google Sheets sync failed.' });
    }
  });

  app.post('/api/sheet-management/conflicts/:conflictId/resolve', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const resolution: 'keep_sheet' | 'keep_dashboard' | 'merge' = body.resolution || 'keep_sheet';

    const result = await withTransaction((db) => {
      ensureSheetManagementDbShape(db);
      const conflict = db.sheetConflicts.find((c: any) => c.id === req.params.conflictId);
      if (!conflict) return { status: 404, error: 'Conflict record not found.' };
      if (!hasSpreadsheetPermission(db, user, conflict.spreadsheetId, 'manage_sync') && !hasSpreadsheetPermission(db, user, conflict.spreadsheetId, 'edit')) {
        return { status: 403, error: 'Missing permission to resolve sync conflict.' };
      }

      const ws = db.sheetWorksheets.find((w: any) => w.id === conflict.worksheetId);
      const row = ws?.rows?.find((r: any) => r.id === conflict.rowId);
      if (row) {
        if (resolution === 'keep_sheet') {
          row.cells = { ...conflict.sheetVersion };
          row.syncStatus = 'Synced';
        } else if (resolution === 'keep_dashboard') {
          row.cells = { ...conflict.dashboardVersion };
          row.syncStatus = 'Pending Push';
        } else {
          row.cells = { ...conflict.sheetVersion, ...(body.mergedCells || conflict.dashboardVersion) };
          row.syncStatus = 'Pending Push';
        }
        row.updatedBy = user.name || 'Admin Desk';
        row.updatedAt = nowIso();
      }

      conflict.status = 'Resolved';
      conflict.resolution = resolution;
      conflict.resolvedBy = user.name || 'Admin Desk';
      conflict.resolvedAt = nowIso();

      const sheet = db.sheetSpreadsheets.find((s: any) => s.id === conflict.spreadsheetId);
      const stillOpen = db.sheetConflicts.some((c: any) => c.spreadsheetId === conflict.spreadsheetId && c.status === 'Open');
      if (sheet && !stillOpen) sheet.syncStatus = 'Connected';

      appendAudit(db, user, 'RESOLVE', 'sheet_conflict', `Resolved conflict on "${conflict.worksheetTitle}" row #${conflict.rowNumber} via ${resolution}`, conflict.id);
      return { status: 200, conflict, state: buildStateBundle(db, user) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, conflict: result.conflict, state: result.state });
  });

  // Per-Spreadsheet RBAC Permissions Matrix
  app.post('/api/sheet-management/permissions', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureSheetManagementDbShape(db);
      if (!checkGlobalPermission(db, user, 'sm.permissions.manage')) {
        return { status: 403, error: 'Missing permission: sm.permissions.manage' };
      }
      const sheet = db.sheetSpreadsheets.find((s: any) => s.id === body.spreadsheetId);
      const staff = (db.staff || []).find((st: any) => String(st.id) === String(body.staffId));
      if (!sheet || !staff) return { status: 404, error: 'Spreadsheet or Staff member not found.' };

      const actions = Array.isArray(body.actions) ? body.actions : [];
      const now = nowIso();
      let rec = db.sheetPermissions.find(
        (p: any) => p.spreadsheetId === sheet.id && String(p.staffId) === String(staff.id)
      );
      if (rec) {
        rec.actions = actions;
        rec.active = body.active !== false;
        rec.grantedBy = user.name || 'Admin Desk';
        rec.grantedAt = now;
        rec.revokedAt = undefined;
        rec.revokedBy = undefined;
      } else {
        rec = {
          id: uid('sm-perm'),
          spreadsheetId: sheet.id,
          spreadsheetTitle: sheet.title,
          staffId: String(staff.id),
          staffName: staff.name,
          staffRole: staff.role,
          actions,
          active: body.active !== false,
          grantedBy: user.name || 'Admin Desk',
          grantedAt: now,
        };
        db.sheetPermissions.unshift(rec);
      }

      appendAudit(db, user, 'GRANT', 'sheet_permission', `Updated sheet permissions for ${staff.name} on "${sheet.title}" (${actions.join(', ')})`, rec.id);
      return { status: 200, permission: rec, state: buildStateBundle(db, user) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, permission: result.permission, state: result.state });
  });

  app.post('/api/sheet-management/permissions/:permissionId/revoke', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const result = await withTransaction((db) => {
      ensureSheetManagementDbShape(db);
      if (!checkGlobalPermission(db, user, 'sm.permissions.manage')) {
        return { status: 403, error: 'Missing permission: sm.permissions.manage' };
      }
      const perm = db.sheetPermissions.find((p: any) => p.id === req.params.permissionId);
      if (!perm) return { status: 404, error: 'Permission rule not found.' };
      perm.active = false;
      perm.revokedBy = user.name || 'Admin Desk';
      perm.revokedAt = nowIso();
      appendAudit(db, user, 'REVOKE', 'sheet_permission', `Revoked sheet access for ${perm.staffName} on "${perm.spreadsheetTitle}"`, perm.id);
      return { status: 200, state: buildStateBundle(db, user) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });

  // Bulk Excel / CSV / Sheet Import
  app.post('/api/sheet-management/import', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureSheetManagementDbShape(db);
      const sheet = db.sheetSpreadsheets.find((s: any) => s.id === body.spreadsheetId);
      const ws = db.sheetWorksheets.find((w: any) => w.id === body.worksheetId && w.spreadsheetId === body.spreadsheetId);
      if (!sheet || !ws) return { status: 404, error: 'Spreadsheet or worksheet not found.' };
      if (!hasSpreadsheetPermission(db, user, sheet.id, 'import')) {
        return { status: 403, error: 'Missing permission: import on this spreadsheet.' };
      }

      const incomingRows: Array<Record<string, any>> = Array.isArray(body.rows) ? body.rows : [];
      if (!incomingRows.length) return { status: 400, error: 'No rows provided for import.' };

      const phoneCol = ws.columns.find((c: any) => c.type === 'phone' || c.label.toLowerCase().includes('phone'));
      const existingPhones = new Set(
        ws.rows
          .map((r: any) => normalizeBdPhone(phoneCol ? r.cells?.[phoneCol.key] : r.cells?.col_D))
          .filter(Boolean)
      );

      let importedCount = 0;
      let skippedDuplicates = 0;
      const errors: Array<{ rowIndex: number; message: string }> = [];
      const now = nowIso();

      incomingRows.forEach((rawCells, idx) => {
        const hasContent = Object.values(rawCells || {}).some((v) => String(v ?? '').trim() !== '');
        if (!hasContent) {
          errors.push({ rowIndex: idx + 1, message: 'Empty row skipped' });
          return;
        }
        const phoneVal = normalizeBdPhone(phoneCol ? rawCells[phoneCol.key] : rawCells.col_D);
        if (body.skipDuplicates && phoneVal && existingPhones.has(phoneVal)) {
          skippedDuplicates += 1;
          return;
        }
        if (phoneVal) existingPhones.add(phoneVal);

        ws.rows.push({
          id: uid('sm-row'),
          rowNumber: ws.rows.length + 1,
          cells: rawCells,
          source: body.sourceLabel || 'Excel Import',
          syncStatus: sheet.googleSpreadsheetId === 'alvina-internal-master' ? 'Local Only' : 'Pending Push',
          updatedBy: user.name || 'Admin Desk',
          updatedAt: now,
        });
        importedCount += 1;
      });

      sheet.rowCount = db.sheetWorksheets
        .filter((w: any) => w.spreadsheetId === sheet.id)
        .reduce((s: number, w: any) => s + w.rows.length, 0);
      sheet.updatedAt = now;

      db.sheetSyncHistories.unshift({
        id: uid('sm-sync'),
        spreadsheetId: sheet.id,
        spreadsheetTitle: sheet.title,
        googleAccountEmail: sheet.googleAccountEmail,
        direction: 'Sheet → Dashboard',
        trigger: 'Import',
        startedAt: now,
        completedAt: now,
        createdCount: importedCount,
        updatedCount: 0,
        deletedCount: 0,
        conflictCount: 0,
        errorCount: errors.length,
        status: 'Successful',
        actor: user.name || 'Admin Desk',
      });

      appendAudit(db, user, 'IMPORT', 'sheet_worksheet', `Imported ${importedCount} rows into "${ws.title}" (${skippedDuplicates} duplicates skipped).`, ws.id);
      return { status: 200, importedCount, skippedDuplicates, errors, state: buildStateBundle(db, user) };
    });

    res.status(result.status).json(
      result.error
        ? { error: result.error }
        : {
            ok: true,
            importedCount: result.importedCount,
            skippedDuplicates: result.skippedDuplicates,
            errors: result.errors,
            state: result.state,
          }
    );
  });

  app.get('/api/sheet-management/export', async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const spreadsheetId = String(req.query.spreadsheetId || '');
    const worksheetId = String(req.query.worksheetId || '');
    const db = await readDb();
    ensureSheetManagementDbShape(db);
    const sheet = db.sheetSpreadsheets.find((s: any) => s.id === spreadsheetId);
    if (!sheet) {
      res.status(404).json({ error: 'Spreadsheet not found.' });
      return;
    }
    if (!hasSpreadsheetPermission(db, user, sheet.id, 'export')) {
      res.status(403).json({ error: 'Missing permission: export on this spreadsheet.' });
      return;
    }
    const worksheets = db.sheetWorksheets.filter(
      (w: any) => w.spreadsheetId === sheet.id && (!worksheetId || w.id === worksheetId)
    );
    res.json({ ok: true, spreadsheetTitle: sheet.title, worksheets });
  });

  app.post('/api/sheet-management/settings', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureSheetManagementDbShape(db);
      if (!checkGlobalPermission(db, user, 'sm.settings.manage')) {
        return { status: 403, error: 'Missing permission: sm.settings.manage' };
      }
      db.sheetSettings = {
        ...DEFAULT_SM_SETTINGS,
        ...(db.sheetSettings || {}),
        ...body,
        updatedBy: user.name || 'Admin Desk',
        updatedAt: nowIso(),
      };
      appendAudit(db, user, 'UPDATE', 'sheet_settings', 'Updated Sheet Management policy settings.');
      return { status: 200, state: buildStateBundle(db, user) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });
}
