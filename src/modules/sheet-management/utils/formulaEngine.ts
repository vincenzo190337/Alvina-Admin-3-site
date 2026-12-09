/**
 * ALVINA — SPREADSHEET FORMULA & EXCEL/CSV ENGINE
 * Supports Excel-style formulas (=SUM, =AVERAGE, =COUNT, =MIN, =MAX, A1 arithmetic)
 * and real XLSX/CSV import/export via SheetJS (`xlsx`).
 */

import * as XLSX from 'xlsx';
import type { SheetRowRecord, SheetSyncStatus, SpreadsheetColumnSchema, SpreadsheetWorksheet } from '../../../types';

function colLetterToIndex(letters: string): number {
  let idx = 0;
  const upper = letters.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    idx = idx * 26 + (upper.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function getNumericCell(
  rows: SheetRowRecord[],
  colLetter: string,
  rowOneBased: number,
  visited = new Set<string>()
): number {
  const targetRow = rows[rowOneBased - 1];
  if (!targetRow) return 0;
  const key = `col_${colLetter.toUpperCase()}`;
  const raw = targetRow.cells?.[key];
  if (raw === undefined || raw === null || raw === '') return 0;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  const s = String(raw).trim();
  const cellRef = `${colLetter.toUpperCase()}${rowOneBased}`;
  if (s.startsWith('=')) {
    if (visited.has(cellRef)) return 0;
    visited.add(cellRef);
    const val = evaluateSheetCell(s, rows, visited);
    const n = Number(val);
    return Number.isFinite(n) ? n : 0;
  }
  const n = Number(s.replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function expandRangeValues(rows: SheetRowRecord[], startRef: string, endRef: string, visited: Set<string>): number[] {
  const m1 = startRef.match(/^([A-Z]+)(\d+)$/i);
  const m2 = endRef.match(/^([A-Z]+)(\d+)$/i);
  if (!m1 || !m2) return [];
  const c1 = colLetterToIndex(m1[1]);
  const r1 = Math.max(1, Number(m1[2]));
  const c2 = colLetterToIndex(m2[1]);
  const r2 = Math.min(rows.length, Number(m2[2]));
  const nums: number[] = [];
  for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
    for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
      // Convert col index back to letter
      let n = c + 1;
      let letter = '';
      while (n > 0) {
        const rem = (n - 1) % 26;
        letter = String.fromCharCode(65 + rem) + letter;
        n = Math.floor((n - 1) / 26);
      }
      nums.push(getNumericCell(rows, letter, r, visited));
    }
  }
  return nums;
}

export function evaluateSheetCell(
  rawValue: string | number | undefined,
  rows: SheetRowRecord[],
  visited = new Set<string>()
): string | number {
  if (rawValue === undefined || rawValue === null) return '';
  if (typeof rawValue === 'number') return rawValue;
  const trimmed = String(rawValue).trim();
  if (!trimmed.startsWith('=')) return rawValue;

  try {
    let expr = trimmed.slice(1).trim();

    // Evaluate aggregate functions SUM, AVERAGE, AVG, COUNT, MIN, MAX
    expr = expr.replace(/\b(SUM|AVERAGE|AVG|COUNT|MIN|MAX)\(([^)]+)\)/gi, (_full, fn: string, argStr: string) => {
      const args = argStr.split(',').map((s) => s.trim());
      const vals: number[] = [];
      for (const arg of args) {
        if (arg.includes(':')) {
          const [start, end] = arg.split(':').map((x) => x.trim());
          vals.push(...expandRangeValues(rows, start, end, visited));
        } else {
          const cellM = arg.match(/^([A-Z]+)(\d+)$/i);
          if (cellM) {
            vals.push(getNumericCell(rows, cellM[1], Number(cellM[2]), visited));
          } else {
            const numVal = Number(arg);
            if (Number.isFinite(numVal)) vals.push(numVal);
          }
        }
      }
      const fnUpper = fn.toUpperCase();
      if (fnUpper === 'COUNT') return String(vals.filter((v) => Number.isFinite(v) && v !== 0).length);
      if (vals.length === 0) return '0';
      if (fnUpper === 'SUM') return String(vals.reduce((a, b) => a + b, 0));
      if (fnUpper === 'AVERAGE' || fnUpper === 'AVG') return String((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
      if (fnUpper === 'MIN') return String(Math.min(...vals));
      if (fnUpper === 'MAX') return String(Math.max(...vals));
      return '0';
    });

    // Replace standalone cell references like F2, C5
    expr = expr.replace(/\b([A-Z]+)(\d+)\b/gi, (_m, col: string, row: string) => {
      return String(getNumericCell(rows, col, Number(row), visited));
    });

    // Safe numeric expression evaluation (only digits, decimals, operators, spaces, parens)
    if (!/^[0-9+\-*/().\s]+$/.test(expr)) {
      return '#ERR';
    }
    const result = Function(`"use strict"; return (${expr});`)();
    if (typeof result === 'number' && Number.isFinite(result)) {
      return Math.round(result * 100) / 100;
    }
    return '#ERR';
  } catch {
    return '#ERR';
  }
}

export function getSyncStatusBadgeClass(status: SheetSyncStatus | string): string {
  switch (status) {
    case 'Successful':
    case 'Connected':
    case 'Synced':
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
    case 'Syncing':
    case 'Pending Push':
      return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30';
    case 'Conflict':
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
    case 'Authorization Expired':
    case 'Token Expired':
    case 'Failed':
      return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30';
    default:
      return 'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30';
  }
}

export function exportWorksheetsToWorkbook(
  worksheets: SpreadsheetWorksheet[],
  fileName: string,
  format: 'xlsx' | 'csv'
): void {
  const wb = XLSX.utils.book_new();
  worksheets.forEach((ws) => {
    const visibleCols = ws.columns;
    const headers = visibleCols.map((c: SpreadsheetColumnSchema) => c.label || c.letter);
    const body = ws.rows.map((r) =>
      visibleCols.map((c) => {
        const raw = r.cells?.[c.key] ?? '';
        return typeof raw === 'string' && raw.startsWith('=') ? evaluateSheetCell(raw, ws.rows) : raw;
      })
    );
    const sheet = XLSX.utils.aoa_to_sheet([headers, ...body]);
    const safeTabName = ws.title.replace(/[\\/*?:[\]]/g, '').slice(0, 31) || 'Sheet1';
    XLSX.utils.book_append_sheet(wb, sheet, safeTabName);
  });

  if (format === 'csv') {
    const firstSheetName = wb.SheetNames[0];
    const csv = XLSX.utils.sheet_to_csv(wb.Sheets[firstSheetName]);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName.replace(/\.(xlsx|csv)$/i, '')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  } else {
    XLSX.writeFile(wb, `${fileName.replace(/\.(xlsx|csv)$/i, '')}.xlsx`);
  }
}

export async function parseUploadedSpreadsheetFile(file: File): Promise<{
  headers: string[];
  rows: any[][];
  sheetNames: string[];
}> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const firstSheet = wb.SheetNames[0];
  const sheet = wb.Sheets[firstSheet];
  const matrix = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1, defval: '' });
  const headers = Array.isArray(matrix[0]) ? matrix[0].map((h) => String(h || '').trim()) : [];
  const rows = matrix.slice(1).filter((r) => Array.isArray(r) && r.some((cell) => String(cell ?? '').trim() !== ''));
  return { headers, rows, sheetNames: wb.SheetNames };
}
