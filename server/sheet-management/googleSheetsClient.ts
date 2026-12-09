/**
 * ALVINA — SERVER-SIDE GOOGLE DRIVE & SHEETS API v4 CLIENT
 * Pure native fetch wrapper using OAuth 2.0 Bearer access token forwarded per-request.
 * Zero tokens persisted on disk; surfaces real Google HTTP errors cleanly.
 */

export class GoogleAuthExpiredError extends Error {
  statusCode: number;
  constructor(message = 'Google OAuth access token expired or revoked. Please reconnect Google Account.') {
    super(message);
    this.name = 'GoogleAuthExpiredError';
    this.statusCode = 401;
  }
}

export class GoogleApiRequestError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'GoogleApiRequestError';
    this.statusCode = statusCode;
  }
}

export interface DiscoveredDriveFile {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  modifiedTime?: string;
  owners?: Array<{ displayName?: string; emailAddress?: string }>;
}

export interface GoogleSheetTabMeta {
  sheetId: number;
  title: string;
  index: number;
  rowCount: number;
  columnCount: number;
}

export interface GoogleSpreadsheetMeta {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  locale?: string;
  timeZone?: string;
  tabs: GoogleSheetTabMeta[];
}

export function extractSpreadsheetIdFromInput(input: string): string {
  const trimmed = String(input || '').trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  const docMatch = trimmed.match(/\/d\/([a-zA-Z0-9-_]+)/);
  if (docMatch && docMatch[1]) return docMatch[1];
  return trimmed;
}

export function colIndexToLetter(indexZeroBased: number): string {
  let n = indexZeroBased + 1;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result || 'A';
}

function escapeSheetNameForA1(title: string): string {
  return `'${String(title || 'Sheet1').replace(/'/g, "''")}'`;
}

async function googleFetchJson<T = any>(
  url: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<T> {
  const token = String(accessToken || '').trim();
  if (!token) {
    throw new GoogleAuthExpiredError('Google access token missing. Connect or reconnect your Google account.');
  }

  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  });

  const payload: any = await res.json().catch(() => ({}));
  if (res.status === 401 || res.status === 403) {
    const reason =
      payload?.error?.message ||
      (res.status === 401
        ? 'Google OAuth session expired. Reconnect your Google account.'
        : 'Google Drive/Sheets permission denied for this resource.');
    if (res.status === 401) {
      throw new GoogleAuthExpiredError(reason);
    }
    throw new GoogleApiRequestError(reason, 403);
  }

  if (!res.ok) {
    const msg = payload?.error?.message || `Google API returned HTTP ${res.status}`;
    throw new GoogleApiRequestError(msg, res.status);
  }

  return payload as T;
}

export async function fetchGoogleUserInfo(accessToken: string): Promise<{
  email: string;
  name: string;
  picture?: string;
}> {
  const info = await googleFetchJson<any>(
    'https://www.googleapis.com/oauth2/v3/userinfo',
    accessToken
  );
  return {
    email: String(info.email || '').trim().toLowerCase(),
    name: String(info.name || info.email || 'Google Account').trim(),
    picture: info.picture ? String(info.picture) : undefined,
  };
}

export async function discoverDriveSpreadsheetsAndDocs(
  accessToken: string,
  query?: string
): Promise<DiscoveredDriveFile[]> {
  const clauses = [
    'trashed = false',
    "(mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/pdf')",
  ];
  if (query && query.trim()) {
    const safeQ = query.trim().replace(/'/g, "\\'");
    clauses.push(`name contains '${safeQ}'`);
  }
  const params = new URLSearchParams({
    q: clauses.join(' and '),
    pageSize: '40',
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,webViewLink,modifiedTime,owners(displayName,emailAddress))',
  });
  const data = await googleFetchJson<{ files?: DiscoveredDriveFile[] }>(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    accessToken
  );
  return Array.isArray(data.files) ? data.files : [];
}

export async function fetchSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<GoogleSpreadsheetMeta> {
  const params = new URLSearchParams({
    fields:
      'spreadsheetId,spreadsheetUrl,properties(title,locale,timeZone),sheets(properties(sheetId,title,index,gridProperties(rowCount,columnCount)))',
  });
  const raw = await googleFetchJson<any>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?${params.toString()}`,
    accessToken
  );
  const tabs: GoogleSheetTabMeta[] = Array.isArray(raw.sheets)
    ? raw.sheets.map((s: any, idx: number) => ({
        sheetId: Number(s?.properties?.sheetId ?? idx),
        title: String(s?.properties?.title || `Sheet${idx + 1}`),
        index: Number(s?.properties?.index ?? idx),
        rowCount: Number(s?.properties?.gridProperties?.rowCount ?? 1000),
        columnCount: Number(s?.properties?.gridProperties?.columnCount ?? 26),
      }))
    : [];

  return {
    spreadsheetId: String(raw.spreadsheetId || spreadsheetId),
    title: String(raw?.properties?.title || 'Connected Google Sheet'),
    spreadsheetUrl: String(
      raw.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
    ),
    locale: raw?.properties?.locale,
    timeZone: raw?.properties?.timeZone,
    tabs,
  };
}

export async function readSpreadsheetTabValues(
  accessToken: string,
  spreadsheetId: string,
  tabTitles: string[]
): Promise<Record<string, any[][]>> {
  if (!tabTitles.length) return {};
  const params = new URLSearchParams({
    valueRenderOption: 'FORMULA',
    dateTimeRenderOption: 'FORMATTED_STRING',
  });
  tabTitles.forEach((title) => {
    params.append('ranges', `${escapeSheetNameForA1(title)}!A1:Z2000`);
  });

  const data = await googleFetchJson<{
    valueRanges?: Array<{ range?: string; values?: any[][] }>;
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchGet?${params.toString()}`,
    accessToken
  );

  const out: Record<string, any[][]> = {};
  (data.valueRanges || []).forEach((vr, idx) => {
    const title = tabTitles[idx];
    if (title) {
      out[title] = Array.isArray(vr.values) ? vr.values : [];
    }
  });
  return out;
}

export async function writeSpreadsheetTabValues(
  accessToken: string,
  spreadsheetId: string,
  tabTitle: string,
  values: any[][]
): Promise<void> {
  const safeRange = `${escapeSheetNameForA1(tabTitle)}!A1`;
  // First clear old content in target tab up to Z2000 so deleted rows don't leave stale ghosts
  await googleFetchJson(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${escapeSheetNameForA1(tabTitle)}!A1:Z2000`)}:clear`,
    accessToken,
    { method: 'POST', body: JSON.stringify({}) }
  );

  if (!values.length) return;

  await googleFetchJson(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(safeRange)}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: safeRange,
        majorDimension: 'ROWS',
        values,
      }),
    }
  );
}

export async function batchManageSpreadsheetTabs(
  accessToken: string,
  spreadsheetId: string,
  requests: any[]
): Promise<any> {
  if (!requests.length) return null;
  return googleFetchJson(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ requests }),
    }
  );
}
