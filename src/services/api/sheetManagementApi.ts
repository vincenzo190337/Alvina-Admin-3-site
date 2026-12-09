/**
 * ALVINA — SHEET MANAGEMENT CLIENT API SERVICE
 * Connects the 11 flat Sheet Management pages to /api/sheet-management/* endpoints.
 * Forwards in-memory Google OAuth access token via X-Google-Access-Token header when needed.
 */

import type {
  ConnectedSpreadsheet,
  GoogleAccountRecord,
  SheetConflictRecord,
  SheetManagementSettings,
  SheetManagementStateBundle,
  SheetPermissionAction,
  SheetPermissionRecord,
  SheetRowRecord,
  SheetSyncHistoryRecord,
  SpreadsheetColumnSchema,
  SpreadsheetWorksheet,
} from '../../types';
import { getAdminAuthHeaders } from './backendSyncService';
import { ensureSanctumCsrfCookie, getCsrfToken, resetCsrfToken } from '../security/securityService';
import { getGoogleAccessToken } from '../google/googleWorkspaceAuth';

export interface DiscoveredGoogleFile {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  modifiedTime?: string;
}

async function smRequest<T = any>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  body?: Record<string, any>,
  googleAccountEmail?: string
): Promise<T> {
  const extraHeaders: Record<string, string> = {};
  const token = getGoogleAccessToken(googleAccountEmail);
  if (token) {
    extraHeaders['X-Google-Access-Token'] = token;
  }
  if (method !== 'GET') {
    extraHeaders['Content-Type'] = 'application/json';
  }

  let csrf = method !== 'GET' ? await getCsrfToken() : '';
  const doFetch = (tok: string) =>
    fetch(url, {
      method,
      credentials: 'include',
      headers: getAdminAuthHeaders({
        ...extraHeaders,
        ...(tok ? { 'X-XSRF-TOKEN': tok, 'X-CSRF-Token': tok } : {}),
      }),
      ...(method !== 'GET' ? { body: JSON.stringify(body || {}) } : {}),
    });

  let res = await doFetch(csrf);
  if (method !== 'GET' && (res.status === 419 || res.status === 403)) {
    // Retry CSRF refresh once only when server signals invalid CSRF (not permission rejection)
    const cloneJson = await res.clone().json().catch(() => ({}));
    if (res.status === 419 || String(cloneJson?.error || '').toLowerCase().includes('csrf')) {
      resetCsrfToken();
      csrf = (await ensureSanctumCsrfCookie(true)) || (await getCsrfToken());
      res = await doFetch(csrf);
    }
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json?.error || json?.message || `HTTP ${res.status}`) as Error & {
      status?: number;
      code?: string;
    };
    err.status = res.status;
    err.code = json?.code;
    throw err;
  }
  return json as T;
}

export const sheetManagementApi = {
  async fetchState(): Promise<{ state: SheetManagementStateBundle }> {
    return smRequest('GET', '/api/sheet-management/state');
  },

  async saveGoogleAccount(payload: {
    email: string;
    displayName: string;
    photoURL?: string;
    scopes: string[];
    action?: 'connect' | 'reconnect' | 'disconnect';
  }): Promise<{ account: GoogleAccountRecord; state: SheetManagementStateBundle }> {
    return smRequest('POST', '/api/sheet-management/google/accounts', payload, payload.email);
  },

  async discoverGoogleFiles(
    googleAccountEmail: string,
    query?: string
  ): Promise<{ files: DiscoveredGoogleFile[] }> {
    const qs = new URLSearchParams({
      email: googleAccountEmail,
      ...(query ? { q: query } : {}),
    }).toString();
    return smRequest('GET', `/api/sheet-management/google/discover?${qs}`, undefined, googleAccountEmail);
  },

  async connectSpreadsheet(payload: {
    googleAccountEmail: string;
    spreadsheetIdOrUrl: string;
    title?: string;
    syncMode?: 'two_way' | 'sheet_to_dashboard' | 'dashboard_to_sheet';
    isDefaultWorkspace?: boolean;
  }): Promise<{ spreadsheet: ConnectedSpreadsheet; state: SheetManagementStateBundle }> {
    return smRequest('POST', '/api/sheet-management/sheets/connect', payload, payload.googleAccountEmail);
  },

  async updateSpreadsheetStatus(
    spreadsheetId: string,
    payload: {
      syncEnabled?: boolean;
      syncMode?: 'two_way' | 'sheet_to_dashboard' | 'dashboard_to_sheet';
      isDefaultWorkspace?: boolean;
      title?: string;
    }
  ): Promise<{ state: SheetManagementStateBundle }> {
    return smRequest('POST', `/api/sheet-management/sheets/${encodeURIComponent(spreadsheetId)}/status`, payload);
  },

  async disconnectSpreadsheet(spreadsheetId: string): Promise<{ state: SheetManagementStateBundle }> {
    return smRequest('POST', `/api/sheet-management/sheets/${encodeURIComponent(spreadsheetId)}/disconnect`, {});
  },

  async createWorksheetTab(
    spreadsheetId: string,
    payload: { title: string; dressCode?: string; isDressCodeTab?: boolean; googleAccountEmail?: string }
  ): Promise<{ worksheet: SpreadsheetWorksheet; state: SheetManagementStateBundle }> {
    return smRequest(
      'POST',
      `/api/sheet-management/sheets/${encodeURIComponent(spreadsheetId)}/tabs`,
      payload,
      payload.googleAccountEmail
    );
  },

  async updateWorksheetTab(
    spreadsheetId: string,
    tabId: string,
    payload: { action: 'rename' | 'delete'; title?: string; googleAccountEmail?: string }
  ): Promise<{ state: SheetManagementStateBundle }> {
    return smRequest(
      'POST',
      `/api/sheet-management/sheets/${encodeURIComponent(spreadsheetId)}/tabs/${encodeURIComponent(tabId)}`,
      payload,
      payload.googleAccountEmail
    );
  },

  async saveWorksheetColumns(
    spreadsheetId: string,
    worksheetId: string,
    columns: SpreadsheetColumnSchema[]
  ): Promise<{ state: SheetManagementStateBundle }> {
    return smRequest('POST', `/api/sheet-management/sheets/${encodeURIComponent(spreadsheetId)}/columns`, {
      worksheetId,
      columns,
    });
  },

  async mutateWorksheetRows(
    spreadsheetId: string,
    payload: {
      worksheetId: string;
      action: 'upsert' | 'bulk_upsert' | 'delete';
      row?: Partial<SheetRowRecord>;
      rows?: Array<Partial<SheetRowRecord>>;
      rowIds?: string[];
    }
  ): Promise<{ row?: SheetRowRecord; state: SheetManagementStateBundle }> {
    return smRequest('POST', `/api/sheet-management/sheets/${encodeURIComponent(spreadsheetId)}/rows`, payload);
  },

  async runSync(payload: {
    spreadsheetId: string;
    direction: 'Two-Way' | 'Sheet → Dashboard' | 'Dashboard → Sheet';
    trigger?: 'Manual' | 'Scheduled' | 'AI Order' | 'Import';
    googleAccountEmail?: string;
    confirmedExternalWrite?: boolean;
  }): Promise<{ history: SheetSyncHistoryRecord; state: SheetManagementStateBundle }> {
    return smRequest('POST', '/api/sheet-management/sync/run', payload, payload.googleAccountEmail);
  },

  async resolveConflict(
    conflictId: string,
    payload: {
      resolution: 'keep_sheet' | 'keep_dashboard' | 'merge';
      mergedCells?: Record<string, string | number>;
    }
  ): Promise<{ state: SheetManagementStateBundle; conflict: SheetConflictRecord }> {
    return smRequest('POST', `/api/sheet-management/conflicts/${encodeURIComponent(conflictId)}/resolve`, payload);
  },

  async savePermission(payload: {
    spreadsheetId: string;
    staffId: string;
    actions: SheetPermissionAction[];
    active?: boolean;
  }): Promise<{ permission: SheetPermissionRecord; state: SheetManagementStateBundle }> {
    return smRequest('POST', '/api/sheet-management/permissions', payload);
  },

  async revokePermission(permissionId: string): Promise<{ state: SheetManagementStateBundle }> {
    return smRequest('POST', `/api/sheet-management/permissions/${encodeURIComponent(permissionId)}/revoke`, {});
  },

  async importRows(payload: {
    spreadsheetId: string;
    worksheetId: string;
    sourceLabel: 'Excel Import' | 'Google Sheets';
    rows: Array<Record<string, any>>;
    skipDuplicates?: boolean;
  }): Promise<{
    importedCount: number;
    skippedDuplicates: number;
    errors: Array<{ rowIndex: number; message: string }>;
    state: SheetManagementStateBundle;
  }> {
    return smRequest('POST', '/api/sheet-management/import', payload);
  },

  async exportWorksheet(spreadsheetId: string, worksheetId?: string): Promise<{
    spreadsheetTitle: string;
    worksheets: SpreadsheetWorksheet[];
  }> {
    const qs = new URLSearchParams({
      spreadsheetId,
      ...(worksheetId ? { worksheetId } : {}),
    }).toString();
    return smRequest('GET', `/api/sheet-management/export?${qs}`);
  },

  async saveSettings(
    settings: Partial<SheetManagementSettings>
  ): Promise<{ state: SheetManagementStateBundle }> {
    return smRequest('POST', '/api/sheet-management/settings', settings);
  },
};
