import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  CrmCustomer,
  CustomerImportBatch,
  Language,
} from '../../../types';
import {
  UnifiedCustomerRecord,
  isValidBdPhone,
  normalizeBdPhone,
} from '../utils/crmUtils';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  Info,
  History,
  X,
} from 'lucide-react';

interface CustomerImportSectionProps {
  unifiedCustomers: UnifiedCustomerRecord[];
  customerImports: CustomerImportBatch[];
  onImportCustomersBatch: (payload: {
    fileName: string;
    fileType: 'csv' | 'xlsx';
    conflictMode: 'create_only' | 'skip_duplicates' | 'update_existing';
    rows: Record<string, unknown>[];
  }) => Promise<{ ok: boolean; batch?: CustomerImportBatch; customers?: CrmCustomer[]; error?: string }>;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: Language;
}

type MappedField =
  | 'ignore'
  | 'name'
  | 'phone'
  | 'email'
  | 'address'
  | 'district'
  | 'area'
  | 'externalOrdersCount'
  | 'externalTotalSpent'
  | 'externalLastOrderDate'
  | 'notes';

const FIELD_OPTIONS: { value: MappedField; label: string }[] = [
  { value: 'ignore', label: 'Skip Column' },
  { value: 'name', label: 'Customer Name *' },
  { value: 'phone', label: 'Mobile Number *' },
  { value: 'email', label: 'Email' },
  { value: 'address', label: 'Address' },
  { value: 'district', label: 'District' },
  { value: 'area', label: 'Area' },
  { value: 'externalOrdersCount', label: 'External Order Count (Isolated)' },
  { value: 'externalTotalSpent', label: 'External Total Spend (Isolated)' },
  { value: 'externalLastOrderDate', label: 'External Last Order Date' },
  { value: 'notes', label: 'Historical / Customer Notes' },
];

function autoDetectField(header: string): MappedField {
  const h = header.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (h.includes('name') || h === 'customer') return 'name';
  if (h.includes('phone') || h.includes('mobile') || h.includes('contact')) return 'phone';
  if (h.includes('email') || h.includes('mail')) return 'email';
  if (h.includes('district') || h.includes('city')) return 'district';
  if (h.includes('area') || h.includes('thana') || h.includes('zone')) return 'area';
  if (h.includes('address') || h.includes('location')) return 'address';
  if ((h.includes('order') && h.includes('count')) || h.includes('externalorder') || h === 'orders') return 'externalOrdersCount';
  if (h.includes('spend') || h.includes('spent') || h.includes('amount') || h.includes('total')) return 'externalTotalSpent';
  if (h.includes('lastorder') || h.includes('orderdate')) return 'externalLastOrderDate';
  if (h.includes('note') || h.includes('remark')) return 'notes';
  return 'ignore';
}

export const CustomerImportSection: React.FC<CustomerImportSectionProps> = ({
  unifiedCustomers,
  customerImports,
  onImportCustomersBatch,
  onNotify,
  userRole,
  staffGrantedPermissions,
  lang,
}) => {
  const isBn = lang === 'bn';
  const canImport = permissionService.hasPermission(userRole, 'customers.import', staffGrantedPermissions);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'import' | 'history'>('import');
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState<'csv' | 'xlsx'>('csv');
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, unknown>[]>([]);
  const [columnMap, setColumnMap] = useState<Record<string, MappedField>>({});
  const [conflictMode, setConflictMode] = useState<'create_only' | 'skip_duplicates' | 'update_existing'>('skip_duplicates');
  const [isImporting, setIsImporting] = useState(false);
  const [lastBatch, setLastBatch] = useState<CustomerImportBatch | null>(null);
  const [expandedBatchId, setExpandedBatchId] = useState<string | null>(null);

  const existingPhoneMap = useMemo(() => {
    const m = new Map<string, UnifiedCustomerRecord>();
    unifiedCustomers.forEach((c) => m.set(c.normalizedPhone, c));
    return m;
  }, [unifiedCustomers]);

  const handleDownloadSample = (type: 'csv' | 'xlsx') => {
    const sampleData = [
      {
        Name: 'Nusrat Jahan',
        Mobile: '01711223344',
        Email: 'nusrat@example.com',
        Address: 'House 14, Road 7, Banani',
        District: 'Dhaka',
        Area: 'Banani',
        'External Order Count': 4,
        'External Total Spend': 11500,
        'External Last Order Date': '2026-08-19',
        Notes: 'Imported from legacy boutique POS',
      },
      {
        Name: 'Sadia Afrin',
        Mobile: '01819334455',
        Email: '',
        Address: 'GEC Circle, Chittagong',
        District: 'Chattogram',
        Area: 'GEC',
        'External Order Count': 2,
        'External Total Spend': 4800,
        'External Last Order Date': '2026-09-02',
        Notes: 'Prefers pastel lawn kurtis',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Customers');
    if (type === 'csv') {
      XLSX.writeFile(wb, 'alvina-customer-import-template.csv', { bookType: 'csv' });
    } else {
      XLSX.writeFile(wb, 'alvina-customer-import-template.xlsx');
    }
    onNotify?.('success', `Sample ${type.toUpperCase()} template downloaded.`);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const firstSheet = wb.SheetNames[0];
      if (!firstSheet) {
        onNotify?.('error', 'No readable sheet found inside file.');
        return;
      }
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet], { defval: '' });
      if (rows.length === 0) {
        onNotify?.('error', 'Uploaded file contains 0 rows.');
        return;
      }
      const headers = Object.keys(rows[0]);
      const autoMap: Record<string, MappedField> = {};
      headers.forEach((h) => {
        autoMap[h] = autoDetectField(h);
      });
      setFileName(file.name);
      setFileType(file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls') ? 'xlsx' : 'csv');
      setRawHeaders(headers);
      setRawRows(rows);
      setColumnMap(autoMap);
      setLastBatch(null);
      setStep(2);
    } catch (err) {
      onNotify?.('error', err instanceof Error ? err.message : 'Failed to parse CSV/Excel file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const mappedPreview = useMemo(() => {
    const seenPhonesInFile = new Set<string>();
    return rawRows.map((row, idx) => {
      const mapped: Record<string, unknown> = {};
      rawHeaders.forEach((h) => {
        const target = columnMap[h];
        if (target && target !== 'ignore') {
          mapped[target] = row[h];
        }
      });
      const name = String(mapped.name || '').trim();
      const rawPhone = String(mapped.phone || '').trim();
      const normPhone = normalizeBdPhone(rawPhone);
      const validPhone = isValidBdPhone(rawPhone);
      const existing = normPhone ? existingPhoneMap.get(normPhone) : undefined;
      const inFileDup = Boolean(normPhone && seenPhonesInFile.has(normPhone));
      if (normPhone) seenPhonesInFile.add(normPhone);

      let rowStatus: 'valid_new' | 'duplicate_db' | 'duplicate_file' | 'invalid' = 'valid_new';
      if (!name || !validPhone) rowStatus = 'invalid';
      else if (inFileDup) rowStatus = 'duplicate_file';
      else if (existing) rowStatus = 'duplicate_db';

      return {
        rowIndex: idx + 1,
        name,
        phone: normPhone || rawPhone,
        email: String(mapped.email || '').trim(),
        address: String(mapped.address || '').trim(),
        district: String(mapped.district || '').trim(),
        area: String(mapped.area || '').trim(),
        externalOrdersCount: Number(mapped.externalOrdersCount || 0) || 0,
        externalTotalSpent: Number(mapped.externalTotalSpent || 0) || 0,
        externalLastOrderDate: String(mapped.externalLastOrderDate || '').trim(),
        notes: String(mapped.notes || '').trim(),
        externalNotes: String(mapped.notes || '').trim(),
        existingCustomer: existing,
        rowStatus,
      };
    });
  }, [rawRows, rawHeaders, columnMap, existingPhoneMap]);

  const previewSummary = useMemo(() => {
    return {
      total: mappedPreview.length,
      validNew: mappedPreview.filter((r) => r.rowStatus === 'valid_new').length,
      duplicateDb: mappedPreview.filter((r) => r.rowStatus === 'duplicate_db').length,
      duplicateFile: mappedPreview.filter((r) => r.rowStatus === 'duplicate_file').length,
      invalid: mappedPreview.filter((r) => r.rowStatus === 'invalid').length,
    };
  }, [mappedPreview]);

  const handleRunImport = async () => {
    if (!canImport || isImporting) return;
    setIsImporting(true);
    try {
      const payloadRows = mappedPreview.map((r) => ({
        name: r.name,
        phone: r.phone,
        email: r.email,
        address: r.address,
        district: r.district,
        area: r.area,
        externalOrdersCount: r.externalOrdersCount,
        externalTotalSpent: r.externalTotalSpent,
        externalLastOrderDate: r.externalLastOrderDate,
        externalNotes: r.externalNotes,
        notes: r.notes,
      }));
      const res = await onImportCustomersBatch({
        fileName,
        fileType,
        conflictMode,
        rows: payloadRows,
      });
      if (res.ok && res.batch) {
        setLastBatch(res.batch);
        setStep(4);
        onNotify?.(
          'success',
          `Import complete: ${res.batch.createdCount} created, ${res.batch.updatedCount} updated.`
        );
      } else {
        onNotify?.('error', res.error || 'Import failed.');
      }
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers & CRM / Import
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <Upload className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'কাস্টমার ইমপোর্ট (CSV / Excel)' : 'Customer Import'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'CSV ও Excel (.xlsx) ইমপোর্ট, কলাম ম্যাপিং, ডুপ্লিকেট প্রিভিউ এবং এক্সটার্নাল ডাটা আইসোলেশন'
              : 'Upload CSV or Excel (.xlsx) customer lists with column mapping, normalized phone dedup, and isolated external history'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => handleDownloadSample('csv')}
            className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Sample CSV
          </button>
          <button
            type="button"
            onClick={() => handleDownloadSample('xlsx')}
            className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Sample Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-[var(--admin-surface)] p-2 rounded-2xl border border-[var(--admin-border)]">
        <button
          type="button"
          onClick={() => setActiveTab('import')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'import'
              ? 'bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843]'
              : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] border border-transparent'
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{isBn ? 'কাস্টমার ইমপোর্ট' : 'Import Customers'}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'history'
              ? 'bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843]'
              : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] border border-transparent'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>{isBn ? `ইমপোর্ট হিস্ট্রি (${customerImports.length})` : `Import History (${customerImports.length})`}</span>
        </button>
      </div>

      {/* Tab 1: Import Customers */}
      {activeTab === 'import' && (
        <div className="space-y-4">
          {/* Isolation Policy Notice */}
          <div className="p-3.5 rounded-2xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">ALVINA Data Integrity Guardrail:</span> Imported historical order counts and external spend are saved in isolated external metadata fields and <span className="underline">never</span> inflate genuine ALVINA Sales Reports, Profit &amp; Loss, AOV/CLV, or automatic VIP tiers.
            </div>
          </div>

          {/* Stepper Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              { num: 1, title: '1. Upload File' },
              { num: 2, title: '2. Map Columns' },
              { num: 3, title: '3. Validate & Preview' },
              { num: 4, title: '4. Import Summary' },
            ].map((s) => (
              <div
                key={s.num}
                className={`px-3 py-2 rounded-xl border font-semibold text-center ${
                  step === s.num
                    ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                    : step > s.num
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700'
                    : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                }`}
              >
                {s.title}
              </div>
            ))}
          </div>

          {/* Step 1: Upload */}
          {step === 1 && (
            <div className="bg-[var(--admin-surface)] p-8 rounded-2xl border border-dashed border-[#F9A8D4] text-center space-y-3">
              <Upload className="w-10 h-10 mx-auto text-[#EC4899]" />
              <div className="text-sm font-bold text-[var(--admin-text)]">
                Select a CSV or Excel (.xlsx / .xls) Customer File
              </div>
              <p className="text-xs text-[var(--admin-text-muted)] max-w-md mx-auto">
                Required fields: Customer Name &amp; Mobile Number. Optional fields: Email, Address, District, Area, External Order Count, External Total Spend, Last Order Date, and Notes.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileChange}
                disabled={!canImport}
                className="hidden"
              />
              <button
                type="button"
                disabled={!canImport}
                onClick={() => fileInputRef.current?.click()}
                className="px-5 py-2.5 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Choose File to Upload
              </button>
            </div>
          )}

          {/* Step 2: Column Mapper */}
          {step === 2 && (
            <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-[var(--admin-text)]">
                    Map Columns from <span className="text-[#831843]">{fileName}</span> ({rawRows.length} rows)
                  </h3>
                  <p className="text-[var(--admin-text-muted)]">Match file headers to ALVINA CRM fields.</p>
                </div>
                <button type="button" onClick={() => setStep(1)} className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">
                  Change File
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {rawHeaders.map((h) => (
                  <div key={h} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                    <div className="font-bold text-[var(--admin-text)] truncate">{h}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)] truncate font-mono">
                      Sample: {String(rawRows[0]?.[h] ?? '—')}
                    </div>
                    <select
                      value={columnMap[h] || 'ignore'}
                      onChange={(e) => setColumnMap({ ...columnMap, [h]: e.target.value as MappedField })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                    >
                      {FIELD_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] font-bold cursor-pointer"
                >
                  Continue to Validation &amp; Preview →
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Preview & Conflict Mode */}
          {step === 3 && (
            <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 font-bold">New: {previewSummary.validNew}</span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-700 font-bold">Existing Phone Match: {previewSummary.duplicateDb}</span>
                  <span className="px-2.5 py-1 rounded-lg bg-orange-500/10 text-orange-700 font-bold">In-File Dup: {previewSummary.duplicateFile}</span>
                  <span className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-700 font-bold">Invalid Rows: {previewSummary.invalid}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[var(--admin-text-muted)]">Duplicate Handling:</span>
                  <select
                    value={conflictMode}
                    onChange={(e) => setConflictMode(e.target.value as 'create_only' | 'skip_duplicates' | 'update_existing')}
                    className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
                  >
                    <option value="skip_duplicates">Skip Existing Customers</option>
                    <option value="create_only">Create New Only (Skip All Matches)</option>
                    <option value="update_existing">Update Matching Customers</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto max-h-80 border border-[var(--admin-border)] rounded-xl">
                <table className="w-full text-left">
                  <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                    <tr>
                      <th className="p-2.5">#</th>
                      <th className="p-2.5">Name</th>
                      <th className="p-2.5">Normalized Phone</th>
                      <th className="p-2.5">Address / District</th>
                      <th className="p-2.5 text-right">Ext. Orders</th>
                      <th className="p-2.5 text-right">Ext. Spend</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {mappedPreview.slice(0, 100).map((r) => (
                      <tr key={r.rowIndex}>
                        <td className="p-2.5 font-mono">{r.rowIndex}</td>
                        <td className="p-2.5 font-semibold">{r.name || '—'}</td>
                        <td className="p-2.5 font-mono">{r.phone || '—'}</td>
                        <td className="p-2.5">{[r.address, r.district].filter(Boolean).join(', ') || '—'}</td>
                        <td className="p-2.5 text-right font-mono">{r.externalOrdersCount}</td>
                        <td className="p-2.5 text-right font-mono">৳{r.externalTotalSpent.toLocaleString()}</td>
                        <td className="p-2.5">
                          {r.rowStatus === 'valid_new' && <span className="text-emerald-600 font-bold">Ready (New)</span>}
                          {r.rowStatus === 'duplicate_db' && (
                            <span className="text-amber-600 font-bold">
                              Match ({r.existingCustomer?.name})
                            </span>
                          )}
                          {r.rowStatus === 'duplicate_file' && <span className="text-orange-600 font-bold">Duplicate in file</span>}
                          {r.rowStatus === 'invalid' && <span className="text-rose-600 font-bold">Invalid Name/Phone</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-between pt-2 border-t border-[var(--admin-border)]">
                <button type="button" onClick={() => setStep(2)} className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">
                  ← Back to Mapping
                </button>
                <button
                  type="button"
                  disabled={isImporting}
                  onClick={handleRunImport}
                  className="px-5 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] font-bold cursor-pointer disabled:opacity-50"
                >
                  {isImporting ? 'Importing...' : `Confirm & Import ${mappedPreview.length} Rows`}
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Result Summary */}
          {step === 4 && lastBatch && (
            <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm text-emerald-600">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Import Completed — Batch {lastBatch.importCode || lastBatch.id}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setRawRows([]);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer"
                >
                  Import Another File
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  { label: 'Total Rows', val: lastBatch.totalRows },
                  { label: 'Created', val: lastBatch.createdCount, tone: 'text-emerald-600' },
                  { label: 'Updated', val: lastBatch.updatedCount, tone: 'text-sky-600' },
                  { label: 'Skipped', val: lastBatch.skippedCount, tone: 'text-amber-600' },
                  { label: 'Failed', val: lastBatch.failedCount, tone: 'text-rose-600' },
                ].map((k) => (
                  <div key={k.label} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                    <div className="text-[10px] text-[var(--admin-text-muted)] uppercase">{k.label}</div>
                    <div className={`text-lg font-bold font-mono ${k.tone || ''}`}>{k.val}</div>
                  </div>
                ))}
              </div>
              {lastBatch.errors && lastBatch.errors.length > 0 && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-1 text-rose-700 dark:text-rose-300">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" /> Failed Rows ({lastBatch.errors.length})
                  </div>
                  <ul className="space-y-0.5 text-[11px] font-mono max-h-40 overflow-y-auto">
                    {lastBatch.errors.map((err, i) => (
                      <li key={i}>
                        {typeof err === 'string' ? err : `Row ${err.rowIndex} (${err.phone || 'empty'}): ${err.reason}`}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Import History */}
      {activeTab === 'history' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center gap-2 font-bold text-sm">
            <History className="w-4 h-4 text-[#EC4899]" />
            <span>Customer Import History ({customerImports.length})</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">Batch ID</th>
                  <th className="p-3">File Name</th>
                  <th className="p-3">Imported By</th>
                  <th className="p-3">Date</th>
                  <th className="p-3 text-right">Total</th>
                  <th className="p-3 text-right">Created</th>
                  <th className="p-3 text-right">Updated</th>
                  <th className="p-3 text-right">Skipped</th>
                  <th className="p-3 text-right">Failed</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {customerImports.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="p-8 text-center text-[var(--admin-text-muted)]">
                      No customer import batches recorded yet.
                    </td>
                  </tr>
                ) : (
                  customerImports.map((b) => (
                    <React.Fragment key={b.id}>
                      <tr className="hover:bg-[#FDF2F8]/40">
                        <td className="p-3 font-mono font-bold">{b.importCode || b.id}</td>
                        <td className="p-3 font-semibold">{b.fileName}</td>
                        <td className="p-3">{b.importedBy}</td>
                        <td className="p-3 font-mono text-[11px]">{(b.importedAt || '').slice(0, 16).replace('T', ' ')}</td>
                        <td className="p-3 text-right font-mono">{b.totalRows}</td>
                        <td className="p-3 text-right font-mono text-emerald-600 font-bold">{b.createdCount}</td>
                        <td className="p-3 text-right font-mono text-sky-600">{b.updatedCount}</td>
                        <td className="p-3 text-right font-mono text-amber-600">{b.skippedCount}</td>
                        <td className="p-3 text-right font-mono text-rose-600">{b.failedCount}</td>
                        <td className="p-3 font-bold">{b.status}</td>
                        <td className="p-3 text-right">
                          {b.errors && b.errors.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => setExpandedBatchId(expandedBatchId === b.id ? null : b.id)}
                              className="px-2 py-1 rounded border border-[var(--admin-border)] text-[10px] font-bold cursor-pointer"
                            >
                              {expandedBatchId === b.id ? 'Hide Errors' : 'Errors'}
                            </button>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                      {expandedBatchId === b.id && b.errors && (
                        <tr>
                          <td colSpan={11} className="p-3 bg-rose-500/5 text-[11px] font-mono text-rose-700 dark:text-rose-300">
                            <div className="flex items-center justify-between mb-1 font-bold">
                              <span>Row Error Log</span>
                              <button type="button" onClick={() => setExpandedBatchId(null)} className="cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                            </div>
                            {b.errors.map((err, i) => (
                              <div key={i}>
                                {typeof err === 'string' ? err : `Row ${err.rowIndex} (${err.phone || ''}): ${err.reason}`}
                              </div>
                            ))}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
