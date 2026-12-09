import React, { useState } from 'react';
import { AlertTriangle, Check, Download, FileSpreadsheet, Upload } from 'lucide-react';
import type { SheetManagementStateBundle } from '../../../types';
import { sheetManagementApi } from '../../../services/api/sheetManagementApi';
import { exportWorksheetsToWorkbook, parseUploadedSpreadsheetFile } from '../utils/formulaEngine';

interface Props {
  state: SheetManagementStateBundle;
  onStateUpdated: (next: SheetManagementStateBundle) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const ImportExportPage: React.FC<Props> = ({ state, onStateUpdated, onNotify }) => {
  const [targetSheetId, setTargetSheetId] = useState(state.spreadsheets[0]?.id || '');
  const sheetTabs = state.worksheets.filter((w) => w.spreadsheetId === targetSheetId);
  const [targetTabId, setTargetTabId] = useState(sheetTabs[0]?.id || '');
  const activeTab = state.worksheets.find((w) => w.id === targetTabId) || sheetTabs[0];

  const [parsedHeaders, setParsedHeaders] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<any[][]>([]);
  const [colMapping, setColMapping] = useState<Record<string, number>>({});
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [importing, setImporting] = useState(false);

  const handleFileChange = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = await parseUploadedSpreadsheetFile(file);
      setParsedHeaders(parsed.headers);
      setParsedRows(parsed.rows);

      // Auto-map matching column headers
      const autoMap: Record<string, number> = {};
      if (activeTab) {
        activeTab.columns.forEach((col, cIdx) => {
          const matchIdx = parsed.headers.findIndex(
            (h) =>
              h.toLowerCase() === col.label.toLowerCase() ||
              h.toLowerCase().includes(col.label.split('/')[0].trim().toLowerCase())
          );
          autoMap[col.key] = matchIdx >= 0 ? matchIdx : cIdx < parsed.headers.length ? cIdx : -1;
        });
      }
      setColMapping(autoMap);
      setPreviewOpen(true);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Unable to read spreadsheet file.');
    }
  };

  const buildMappedRows = () => {
    if (!activeTab) return [];
    return parsedRows.map((raw) => {
      const cells: Record<string, any> = {};
      activeTab.columns.forEach((col) => {
        const srcIdx = colMapping[col.key];
        cells[col.key] = srcIdx !== undefined && srcIdx >= 0 ? raw[srcIdx] ?? '' : '';
      });
      return cells;
    });
  };

  const handleConfirmImport = async () => {
    if (!targetSheetId || !activeTab) return;
    setImporting(true);
    try {
      const mapped = buildMappedRows();
      const res = await sheetManagementApi.importRows({
        spreadsheetId: targetSheetId,
        worksheetId: activeTab.id,
        sourceLabel: 'Excel Import',
        rows: mapped,
        skipDuplicates,
      });
      onStateUpdated(res.state);
      setPreviewOpen(false);
      setParsedRows([]);
      onNotify?.(
        'success',
        `Imported ${res.importedCount} rows (${res.skippedDuplicates} duplicates skipped, ${res.errors.length} warnings).`
      );
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  const handleExport = async (format: 'xlsx' | 'csv', onlySelectedTab: boolean) => {
    try {
      const res = await sheetManagementApi.exportWorksheet(
        targetSheetId,
        onlySelectedTab && activeTab ? activeTab.id : undefined
      );
      exportWorksheetsToWorkbook(
        res.worksheets,
        onlySelectedTab && activeTab ? `${res.spreadsheetTitle}-${activeTab.title}` : res.spreadsheetTitle,
        format
      );
      onNotify?.('success', `Exported ${format.toUpperCase()} workbook.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Export failed.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Import Box */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4 text-xs">
        <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
          <Upload className="w-5 h-5 text-[#0F2342] dark:text-[#60A5FA]" />
          Import Excel (.xlsx) / CSV into Sheet Tab
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1">Target Workbook</label>
            <select
              value={targetSheetId}
              onChange={(e) => {
                setTargetSheetId(e.target.value);
                const firstTab = state.worksheets.find((w) => w.spreadsheetId === e.target.value);
                if (firstTab) setTargetTabId(firstTab.id);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              {state.spreadsheets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Target Tab</label>
            <select
              value={activeTab?.id || ''}
              onChange={(e) => setTargetTabId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              {sheetTabs.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.title} ({w.rows.length} rows)
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 font-semibold text-[var(--admin-text)] cursor-pointer">
          <input
            type="checkbox"
            checked={skipDuplicates}
            onChange={(e) => setSkipDuplicates(e.target.checked)}
          />
          Skip duplicate phone numbers already present in this tab
        </label>

        <label className="block border-2 border-dashed border-[var(--admin-border)] hover:border-[#0F2342] rounded-2xl p-8 text-center cursor-pointer transition-colors">
          <FileSpreadsheet className="w-8 h-8 mx-auto mb-2 text-[#0F2342] dark:text-[#60A5FA]" />
          <div className="font-bold text-[var(--admin-text)]">Click to upload .xlsx or .csv spreadsheet</div>
          <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
            Opens column mapping & validation preview before saving to database
          </div>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
        </label>
      </div>

      {/* Export Box */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4 text-xs">
        <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
          <Download className="w-5 h-5 text-[#0F2342] dark:text-[#60A5FA]" />
          Export Sheets to Excel (.xlsx) / CSV
        </h3>
        <p className="text-[var(--admin-text-muted)]">
          Download either the currently selected tab or the entire multi-tab workbook with formulas automatically evaluated into clean values.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={() => handleExport('xlsx', true)}
            className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] font-bold text-left cursor-pointer"
          >
            <div>Export Active Tab (.xlsx)</div>
            <div className="text-[11px] font-normal text-[var(--admin-text-muted)] mt-0.5">{activeTab?.title || 'Tab'}</div>
          </button>

          <button
            type="button"
            onClick={() => handleExport('csv', true)}
            className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] font-bold text-left cursor-pointer"
          >
            <div>Export Active Tab (.csv)</div>
            <div className="text-[11px] font-normal text-[var(--admin-text-muted)] mt-0.5">UTF-8 CSV format</div>
          </button>

          <button
            type="button"
            onClick={() => handleExport('xlsx', false)}
            className="sm:col-span-2 p-3.5 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white font-bold flex items-center justify-between cursor-pointer"
          >
            <span>Export Full Multi-Tab Workbook (.xlsx)</span>
            <span>{sheetTabs.length} tabs</span>
          </button>
        </div>
      </div>

      {/* Import Column Mapping & Preview Modal */}
      {previewOpen && activeTab && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-6 space-y-4 max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Import Preview & Column Mapping ({parsedRows.length} rows found)
              </h4>
              <button type="button" onClick={() => setPreviewOpen(false)} className="font-bold text-[var(--admin-text-muted)]">
                Close
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {activeTab.columns.map((col) => (
                <div key={col.key}>
                  <label className="block text-[10px] font-bold text-[var(--admin-text-muted)] mb-1">
                    {col.letter}: {col.label}
                  </label>
                  <select
                    value={colMapping[col.key] ?? -1}
                    onChange={(e) => setColMapping((prev) => ({ ...prev, [col.key]: Number(e.target.value) }))}
                    className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value={-1}>— Skip —</option>
                    {parsedHeaders.map((h, i) => (
                      <option key={`${h}-${i}`} value={i}>
                        {h || `Column ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto max-h-64 border border-[var(--admin-border)] rounded-xl">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)]">
                  <tr>
                    {activeTab.columns.map((col) => (
                      <th key={col.key} className="p-2 font-bold">
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {buildMappedRows()
                    .slice(0, 10)
                    .map((row, idx) => (
                      <tr key={idx}>
                        {activeTab.columns.map((col) => (
                          <td key={col.key} className="p-2">
                            {String(row[col.key] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={handleConfirmImport}
                className="px-4 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {importing ? 'Importing...' : `Confirm Import (${parsedRows.length} rows)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
