import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Check,
  Columns,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Image as ImageIcon,
  Plus,
  Redo2,
  Save,
  Search,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import type {
  SheetManagementStateBundle,
  SheetRowRecord,
  SpreadsheetColumnSchema,
} from '../../../types';
import { sheetManagementApi } from '../../../services/api/sheetManagementApi';
import {
  evaluateSheetCell,
  exportWorksheetsToWorkbook,
  getSyncStatusBadgeClass,
} from '../utils/formulaEngine';

interface Props {
  state: SheetManagementStateBundle;
  initialSpreadsheetId?: string;
  onStateUpdated: (next: SheetManagementStateBundle) => void;
  onOpenOrderBook?: () => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const SheetWorkspacePage: React.FC<Props> = ({
  state,
  initialSpreadsheetId,
  onStateUpdated,
  onOpenOrderBook,
  onNotify,
}) => {
  const [selectedSheetId, setSelectedSheetId] = useState(
    initialSpreadsheetId ||
      state.spreadsheets.find((s) => s.isDefaultWorkspace)?.id ||
      state.spreadsheets[0]?.id ||
      ''
  );
  const sheet = useMemo(
    () => state.spreadsheets.find((s) => s.id === selectedSheetId) || state.spreadsheets[0] || null,
    [state.spreadsheets, selectedSheetId]
  );

  const tabs = useMemo(
    () =>
      state.worksheets
        .filter((w) => w.spreadsheetId === sheet?.id)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [state.worksheets, sheet?.id]
  );

  const [selectedTabId, setSelectedTabId] = useState(tabs[0]?.id || '');
  useEffect(() => {
    if (initialSpreadsheetId) setSelectedSheetId(initialSpreadsheetId);
  }, [initialSpreadsheetId]);

  useEffect(() => {
    if (tabs.length && !tabs.some((t) => t.id === selectedTabId)) {
      setSelectedTabId(tabs[0].id);
    }
  }, [tabs, selectedTabId]);

  const activeWorksheet = useMemo(
    () => tabs.find((t) => t.id === selectedTabId) || tabs[0] || null,
    [tabs, selectedTabId]
  );

  const [search, setSearch] = useState('');
  const [sortColKey, setSortColKey] = useState<string>('');
  const [sortAsc, setSortAsc] = useState(true);
  const [activeCell, setActiveCell] = useState<{ rowId: string; colKey: string } | null>(null);
  const [formulaBarValue, setFormulaBarValue] = useState('');
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [undoStack, setUndoStack] = useState<SheetRowRecord[][]>([]);
  const [redoStack, setRedoStack] = useState<SheetRowRecord[][]>([]);
  const [saving, setSaving] = useState(false);

  // Column & Tab modals
  const [columnPanelOpen, setColumnPanelOpen] = useState(false);
  const [newColLabel, setNewColLabel] = useState('');
  const [newTabModal, setNewTabModal] = useState(false);
  const [newTabTitle, setNewTabTitle] = useState('');
  const [newTabDressCode, setNewTabDressCode] = useState('');
  const [renameTabTitle, setRenameTabTitle] = useState('');
  const [renameTabOpen, setRenameTabOpen] = useState(false);

  const [bulkColKey, setBulkColKey] = useState('');
  const [bulkValue, setBulkValue] = useState('');
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  const displayedRows = useMemo(() => {
    if (!activeWorksheet) return [];
    let list = [...activeWorksheet.rows];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((r) =>
        Object.values(r.cells || {}).some((v) => String(v ?? '').toLowerCase().includes(q))
      );
    }
    if (sortColKey) {
      list.sort((a, b) => {
        const va = String(a.cells?.[sortColKey] ?? '');
        const vb = String(b.cells?.[sortColKey] ?? '');
        const na = Number(va);
        const nb = Number(vb);
        if (Number.isFinite(na) && Number.isFinite(nb) && va !== '' && vb !== '') {
          return sortAsc ? na - nb : nb - na;
        }
        return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      });
    }
    return list;
  }, [activeWorksheet, search, sortColKey, sortAsc]);

  const selectCell = (row: SheetRowRecord, colKey: string) => {
    setActiveCell({ rowId: row.id, colKey });
    setFormulaBarValue(String(row.cells?.[colKey] ?? ''));
  };

  const pushUndoSnapshot = () => {
    if (!activeWorksheet) return;
    setUndoStack((prev) => [...prev.slice(-15), JSON.parse(JSON.stringify(activeWorksheet.rows))]);
    setRedoStack([]);
  };

  const commitCellValue = async (rowId: string, colKey: string, nextVal: string) => {
    if (!sheet || !activeWorksheet) return;
    const targetRow = activeWorksheet.rows.find((r) => r.id === rowId);
    if (!targetRow) return;
    const prevVal = String(targetRow.cells?.[colKey] ?? '');
    if (prevVal === nextVal) return;

    pushUndoSnapshot();
    const colDef = activeWorksheet.columns.find((c) => c.key === colKey);
    const parsedValue =
      colDef?.type === 'number' && !nextVal.startsWith('=') && nextVal.trim() !== '' && Number.isFinite(Number(nextVal))
        ? Number(nextVal)
        : nextVal;

    setSaving(true);
    try {
      const res = await sheetManagementApi.mutateWorksheetRows(sheet.id, {
        worksheetId: activeWorksheet.id,
        action: 'upsert',
        row: {
          id: rowId,
          cells: {
            ...targetRow.cells,
            [colKey]: parsedValue,
          },
        },
      });
      onStateUpdated(res.state);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Unable to save cell edit.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddBlankRow = async () => {
    if (!sheet || !activeWorksheet) return;
    pushUndoSnapshot();
    const cells: Record<string, string | number> = {};
    activeWorksheet.columns.forEach((c) => {
      if (c.key === 'col_B') cells[c.key] = new Date().toISOString().slice(0, 10);
      else if (c.key === 'col_F') cells[c.key] = 1;
      else cells[c.key] = '';
    });
    try {
      const res = await sheetManagementApi.mutateWorksheetRows(sheet.id, {
        worksheetId: activeWorksheet.id,
        action: 'upsert',
        row: { cells, source: 'Dashboard' },
      });
      onStateUpdated(res.state);
      onNotify?.('success', `Added new row in "${activeWorksheet.title}".`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Permission denied or failed to add row.');
    }
  };

  const handleDeleteSelectedRows = async () => {
    if (!sheet || !activeWorksheet || selectedRowIds.length === 0) return;
    pushUndoSnapshot();
    try {
      const res = await sheetManagementApi.mutateWorksheetRows(sheet.id, {
        worksheetId: activeWorksheet.id,
        action: 'delete',
        rowIds: selectedRowIds,
      });
      setSelectedRowIds([]);
      onStateUpdated(res.state);
      onNotify?.('info', `Deleted ${selectedRowIds.length} row(s).`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to delete rows.');
    }
  };

  const handleUndo = async () => {
    if (!sheet || !activeWorksheet || undoStack.length === 0) return;
    const prevRows = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, JSON.parse(JSON.stringify(activeWorksheet.rows))]);
    try {
      const res = await sheetManagementApi.mutateWorksheetRows(sheet.id, {
        worksheetId: activeWorksheet.id,
        action: 'bulk_upsert',
        rows: prevRows,
      });
      onStateUpdated(res.state);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Undo failed.');
    }
  };

  const handleRedo = async () => {
    if (!sheet || !activeWorksheet || redoStack.length === 0) return;
    const nextRows = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, JSON.parse(JSON.stringify(activeWorksheet.rows))]);
    try {
      const res = await sheetManagementApi.mutateWorksheetRows(sheet.id, {
        worksheetId: activeWorksheet.id,
        action: 'bulk_upsert',
        rows: nextRows,
      });
      onStateUpdated(res.state);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Redo failed.');
    }
  };

  const handleBulkFill = async () => {
    if (!sheet || !activeWorksheet || !bulkColKey || selectedRowIds.length === 0) return;
    pushUndoSnapshot();
    const updatedRows = activeWorksheet.rows
      .filter((r) => selectedRowIds.includes(r.id))
      .map((r) => ({ id: r.id, cells: { ...r.cells, [bulkColKey]: bulkValue } }));
    try {
      const res = await sheetManagementApi.mutateWorksheetRows(sheet.id, {
        worksheetId: activeWorksheet.id,
        action: 'bulk_upsert',
        rows: updatedRows,
      });
      onStateUpdated(res.state);
      setBulkValue('');
      onNotify?.('success', `Bulk updated ${updatedRows.length} selected rows.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Bulk edit failed.');
    }
  };

  const handleAddColumn = async () => {
    if (!sheet || !activeWorksheet || !newColLabel.trim()) return;
    const nextIdx = activeWorksheet.columns.length;
    const letter = String.fromCharCode(65 + Math.min(25, nextIdx));
    const nextCols: SpreadsheetColumnSchema[] = [
      ...activeWorksheet.columns,
      {
        key: `col_${letter}_${Date.now().toString().slice(-3)}`,
        letter,
        label: newColLabel.trim(),
        type: 'text',
        widthPx: 140,
        visible: true,
      },
    ];
    try {
      const res = await sheetManagementApi.saveWorksheetColumns(sheet.id, activeWorksheet.id, nextCols);
      onStateUpdated(res.state);
      setNewColLabel('');
      onNotify?.('success', 'Added custom column.');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Unable to add column.');
    }
  };

  const handleToggleColumnVisibility = async (colKey: string) => {
    if (!sheet || !activeWorksheet) return;
    const nextCols = activeWorksheet.columns.map((c) =>
      c.key === colKey ? { ...c, visible: !c.visible } : c
    );
    try {
      const res = await sheetManagementApi.saveWorksheetColumns(sheet.id, activeWorksheet.id, nextCols);
      onStateUpdated(res.state);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Unable to update columns.');
    }
  };

  const handleCreateTab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheet || !newTabTitle.trim()) return;
    try {
      const res = await sheetManagementApi.createWorksheetTab(sheet.id, {
        title: newTabTitle.trim(),
        dressCode: newTabDressCode.trim() || undefined,
        isDressCodeTab: Boolean(newTabDressCode.trim()),
        googleAccountEmail: sheet.googleAccountEmail,
      });
      onStateUpdated(res.state);
      setSelectedTabId(res.worksheet.id);
      setNewTabTitle('');
      setNewTabDressCode('');
      setNewTabModal(false);
      onNotify?.('success', `Added tab "${res.worksheet.title}".`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Unable to create tab.');
    }
  };

  const handleRenameTab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheet || !activeWorksheet || !renameTabTitle.trim()) return;
    try {
      const res = await sheetManagementApi.updateWorksheetTab(sheet.id, activeWorksheet.id, {
        action: 'rename',
        title: renameTabTitle.trim(),
        googleAccountEmail: sheet.googleAccountEmail,
      });
      onStateUpdated(res.state);
      setRenameTabOpen(false);
      onNotify?.('success', `Renamed tab to "${renameTabTitle.trim()}".`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to rename tab.');
    }
  };

  const handleImageFileUpload = (row: SheetRowRecord, colKey: string, file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        commitCellValue(row.id, colKey, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  if (!sheet || !activeWorksheet) {
    return (
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-10 text-center text-xs text-[var(--admin-text-muted)]">
        No accessible spreadsheets available for your account.
      </div>
    );
  }

  const visibleColumns = activeWorksheet.columns.filter((c) => c.visible !== false);

  return (
    <div className="space-y-4">
      {/* Spreadsheet Toolbar */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
            <select
              value={sheet.id}
              onChange={(e) => setSelectedSheetId(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-bold text-[var(--admin-text)]"
            >
              {state.spreadsheets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
            <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${getSyncStatusBadgeClass(sheet.syncStatus)}`}>
              {saving ? 'Saving...' : sheet.syncStatus}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              disabled={undoStack.length === 0}
              onClick={handleUndo}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer"
              title="Undo"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={redoStack.length === 0}
              onClick={handleRedo}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer"
              title="Redo"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setColumnPanelOpen((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Columns className="w-3.5 h-3.5" />
              Columns
            </button>
            <button
              type="button"
              onClick={() => exportWorksheetsToWorkbook([activeWorksheet], `${sheet.title}-${activeWorksheet.title}`, 'xlsx')}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              .xlsx
            </button>
            {onOpenOrderBook && (
              <button
                type="button"
                onClick={onOpenOrderBook}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Order Book
              </button>
            )}
            <button
              type="button"
              onClick={handleAddBlankRow}
              className="px-3.5 py-1.5 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Row
            </button>
          </div>
        </div>

        {/* Formula Bar & Search */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-center text-xs">
          <div className="lg:col-span-8 flex items-center gap-2">
            <span className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-bold text-[11px] min-w-[74px] text-center">
              {activeCell
                ? `${activeWorksheet.columns.find((c) => c.key === activeCell.colKey)?.letter || '?'}${(activeWorksheet.rows.findIndex((r) => r.id === activeCell.rowId) + 1) || ''}`
                : 'fx'}
            </span>
            <input
              type="text"
              value={formulaBarValue}
              onChange={(e) => setFormulaBarValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && activeCell) {
                  commitCellValue(activeCell.rowId, activeCell.colKey, formulaBarValue);
                }
              }}
              placeholder="Click any cell to edit text, number, or formula (=SUM(F1:F5), =F1*1200) then press Enter"
              className="flex-1 px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
            />
            {activeCell && (
              <button
                type="button"
                onClick={() => commitCellValue(activeCell.rowId, activeCell.colKey, formulaBarValue)}
                className="px-3 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Apply
              </button>
            )}
          </div>

          <div className="lg:col-span-4 relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter rows in active tab..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            />
          </div>
        </div>

        {/* Bulk Selection Bar */}
        {selectedRowIds.length > 0 && (
          <div className="p-2.5 rounded-xl bg-[#0F2342]/5 border border-[#0F2342]/20 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[var(--admin-text)]">{selectedRowIds.length} row(s) selected</span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bulkColKey}
                onChange={(e) => setBulkColKey(e.target.value)}
                className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              >
                <option value="">Bulk edit column...</option>
                {visibleColumns.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.letter} · {c.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={bulkValue}
                onChange={(e) => setBulkValue(e.target.value)}
                placeholder="New value..."
                className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              />
              <button
                type="button"
                onClick={handleBulkFill}
                className="px-3 py-1 rounded-lg bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
              >
                Bulk Apply
              </button>
              <button
                type="button"
                onClick={handleDeleteSelectedRows}
                className="px-3 py-1 rounded-lg bg-rose-600 text-white keep-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Selected
              </button>
            </div>
          </div>
        )}

        {/* Column Manager Drawer */}
        {columnPanelOpen && (
          <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-[var(--admin-text)]">Toggle Columns:</span>
              {activeWorksheet.columns.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => handleToggleColumnVisibility(c.key)}
                  className={`px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1 cursor-pointer ${
                    c.visible !== false
                      ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
                  }`}
                >
                  {c.visible !== false && <Check className="w-3 h-3" />}
                  {c.letter}: {c.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 max-w-md">
              <input
                type="text"
                value={newColLabel}
                onChange={(e) => setNewColLabel(e.target.value)}
                placeholder="Add new column header..."
                className="flex-1 px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              />
              <button
                type="button"
                onClick={handleAddColumn}
                className="px-3 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
              >
                Add Column
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Spreadsheet Interactive Grid */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="overflow-x-auto max-h-[60vh]">
          <table className="w-full border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="w-10 p-2 border-r border-[var(--admin-border)] text-center">
                  <input
                    type="checkbox"
                    checked={displayedRows.length > 0 && selectedRowIds.length === displayedRows.length}
                    onChange={(e) =>
                      setSelectedRowIds(e.target.checked ? displayedRows.map((r) => r.id) : [])
                    }
                  />
                </th>
                <th className="w-12 p-2 border-r border-[var(--admin-border)] text-center font-mono text-[10px] text-[var(--admin-text-muted)]">
                  #
                </th>
                {visibleColumns.map((col) => (
                  <th
                    key={col.key}
                    style={{ minWidth: col.widthPx || 130 }}
                    className="p-2 border-r border-[var(--admin-border)] text-left font-bold text-[var(--admin-text)]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (sortColKey === col.key) setSortAsc((a) => !a);
                        else {
                          setSortColKey(col.key);
                          setSortAsc(true);
                        }
                      }}
                      className="w-full flex items-center justify-between gap-1 cursor-pointer"
                    >
                      <span>
                        <span className="font-mono text-[10px] text-[var(--admin-text-muted)] mr-1">{col.letter}</span>
                        {col.label}
                      </span>
                      <ArrowDownUp className="w-3 h-3 text-[var(--admin-text-muted)] shrink-0" />
                    </button>
                  </th>
                ))}
                <th className="w-28 p-2 text-center text-[10px] uppercase text-[var(--admin-text-muted)]">
                  Sync
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {displayedRows.length === 0 ? (
                <tr>
                  <td colSpan={visibleColumns.length + 3} className="p-12 text-center text-[var(--admin-text-muted)]">
                    No rows in tab "{activeWorksheet.title}". Click "Add Row", confirm an AI Order, or import from Google Sheets / Excel.
                  </td>
                </tr>
              ) : (
                displayedRows.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-[var(--admin-soft-bg)]/50">
                    <td className="p-2 border-r border-[var(--admin-border)] text-center">
                      <input
                        type="checkbox"
                        checked={selectedRowIds.includes(row.id)}
                        onChange={(e) =>
                          setSelectedRowIds((prev) =>
                            e.target.checked ? [...prev, row.id] : prev.filter((id) => id !== row.id)
                          )
                        }
                      />
                    </td>
                    <td className="p-2 border-r border-[var(--admin-border)] text-center font-mono text-[11px] text-[var(--admin-text-muted)] tabular-nums">
                      {row.rowNumber || idx + 1}
                    </td>

                    {visibleColumns.map((col) => {
                      const rawVal = row.cells?.[col.key] ?? '';
                      const isFormula = typeof rawVal === 'string' && rawVal.startsWith('=');
                      const computed = isFormula ? evaluateSheetCell(rawVal, activeWorksheet.rows) : rawVal;
                      const isFocused = activeCell?.rowId === row.id && activeCell?.colKey === col.key;

                      if (col.type === 'image') {
                        const imgUrl = String(rawVal || '').trim();
                        return (
                          <td
                            key={col.key}
                            onClick={() => selectCell(row, col.key)}
                            className={`p-1.5 border-r border-[var(--admin-border)] ${isFocused ? 'ring-2 ring-[#0F2342] ring-inset' : ''}`}
                          >
                            <div className="flex items-center gap-2">
                              {imgUrl ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setImagePreviewUrl(imgUrl);
                                  }}
                                  className="w-9 h-9 rounded-lg overflow-hidden border border-[var(--admin-border)] shrink-0 cursor-pointer"
                                >
                                  <img src={imgUrl} alt="Dress" className="w-full h-full object-cover" />
                                </button>
                              ) : (
                                <div className="w-9 h-9 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-center shrink-0">
                                  <ImageIcon className="w-4 h-4 text-[var(--admin-text-muted)]" />
                                </div>
                              )}
                              <label className="text-[10px] font-bold text-[#0F2342] dark:text-[#60A5FA] cursor-pointer hover:underline">
                                Upload
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => handleImageFileUpload(row, col.key, e.target.files?.[0])}
                                />
                              </label>
                            </div>
                          </td>
                        );
                      }

                      if (col.type === 'select' && Array.isArray(col.options)) {
                        return (
                          <td
                            key={col.key}
                            onClick={() => selectCell(row, col.key)}
                            className={`p-0 border-r border-[var(--admin-border)] ${isFocused ? 'ring-2 ring-[#0F2342] ring-inset' : ''}`}
                          >
                            <select
                              value={String(rawVal)}
                              onChange={(e) => commitCellValue(row.id, col.key, e.target.value)}
                              className="w-full h-full px-2 py-2 bg-transparent outline-none text-[var(--admin-text)]"
                            >
                              <option value="">Select...</option>
                              {col.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </td>
                        );
                      }

                      return (
                        <td
                          key={col.key}
                          onClick={() => selectCell(row, col.key)}
                          className={`p-0 border-r border-[var(--admin-border)] ${isFocused ? 'ring-2 ring-[#0F2342] ring-inset' : ''}`}
                        >
                          <input
                            type="text"
                            defaultValue={String(isFocused ? rawVal : computed)}
                            key={`${row.id}-${col.key}-${rawVal}`}
                            onFocus={() => selectCell(row, col.key)}
                            onBlur={(e) => commitCellValue(row.id, col.key, e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                (e.target as HTMLInputElement).blur();
                              }
                            }}
                            className={`w-full px-2.5 py-2 bg-transparent outline-none text-[var(--admin-text)] ${
                              col.type === 'number' || isFormula ? 'font-mono tabular-nums text-right' : ''
                            }`}
                          />
                        </td>
                      );
                    })}

                    <td className="p-2 text-center">
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${getSyncStatusBadgeClass(row.syncStatus)}`}>
                        {row.syncStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Worksheet Tabs Strip (Excel / Google Sheets style) */}
        <div className="px-3 py-2 bg-[var(--admin-surface-alt)] border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((tab) => {
              const active = tab.id === activeWorksheet.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSelectedTabId(tab.id);
                    setSelectedRowIds([]);
                    setActiveCell(null);
                  }}
                  onDoubleClick={() => {
                    setRenameTabTitle(tab.title);
                    setRenameTabOpen(true);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#0F2342] text-white keep-white'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-text)] border border-[var(--admin-border)] hover:bg-[var(--admin-soft-bg)]'
                  }`}
                >
                  {tab.title} <span className="opacity-70 font-mono tabular-nums">({tab.rows.length})</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setNewTabModal(true)}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-dashed border-[var(--admin-border)] text-xs font-bold text-[var(--admin-text)] flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Tab
            </button>
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)]">
            Tip: Double-click any tab name to rename · Supports =SUM(), =AVERAGE(), =COUNT() formulas
          </div>
        </div>
      </div>

      {/* New Tab Modal */}
      {newTabModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTab}
            className="w-full max-w-md bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4 text-xs"
          >
            <h4 className="text-sm font-bold text-[var(--admin-text)]">Create New Worksheet Tab</h4>
            <div>
              <label className="block font-semibold mb-1">Tab Title *</label>
              <input
                type="text"
                required
                value={newTabTitle}
                onChange={(e) => setNewTabTitle(e.target.value)}
                placeholder="e.g. 52 KFT or Eid Collection"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Dress Code Tag (Optional)</label>
              <input
                type="text"
                value={newTabDressCode}
                onChange={(e) => setNewTabDressCode(e.target.value)}
                placeholder="e.g. 52 KFT"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewTabModal(false)}
                className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-bold cursor-pointer">
                Create Tab
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rename Tab Modal */}
      {renameTabOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRenameTab}
            className="w-full max-w-sm bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4 text-xs"
          >
            <h4 className="text-sm font-bold text-[var(--admin-text)]">Rename Worksheet Tab</h4>
            <input
              type="text"
              required
              value={renameTabTitle}
              onChange={(e) => setRenameTabTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRenameTabOpen(false)} className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)]">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-bold">
                Rename
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Image Lightbox */}
      {imagePreviewUrl && (
        <div
          onClick={() => setImagePreviewUrl(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="relative max-w-lg w-full bg-[var(--admin-surface)] rounded-2xl p-3">
            <button
              type="button"
              onClick={() => setImagePreviewUrl(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-black/60 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img src={imagePreviewUrl} alt="Dress preview" className="w-full max-h-[75vh] object-contain rounded-xl" />
          </div>
        </div>
      )}
    </div>
  );
};
