import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  CrmCustomer,
  CustomerImportBatch,
  Language,
} from '../../../types';
import {
  CrmDatePreset,
  UnifiedCustomerRecord,
  exportRowsToCsv,
  exportRowsToXlsx,
  isValidBdPhone,
  matchesCrmDateRange,
  normalizeBdPhone,
} from '../utils/crmUtils';
import {
  CrmDateRangeBar,
  DEEP_ACTIVE_BTN,
  DEEP_TAB_ACTIVE,
  DEEP_TAB_INACTIVE,
  INACTIVE_BTN,
} from './CrmCommonControls';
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
  Eye,
  RotateCcw,
  Search,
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
  onSaveCustomerImports?: (next: CustomerImportBatch[]) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: Language;
}

type MappedField =
  | 'ignore'
  | 'name'
  | 'phone'
  | 'altPhone'
  | 'customerCode'
  | 'email'
  | 'address'
  | 'district'
  | 'city'
  | 'area'
  | 'postalCode'
  | 'customerType'
  | 'status'
  | 'group'
  | 'tags'
  | 'source'
  | 'externalOrdersCount'
  | 'externalTotalSpent'
  | 'externalLastOrderDate'
  | 'notes';

const FIELD_OPTIONS: { value: MappedField; label: string }[] = [
  { value: 'ignore', label: 'Skip Column' },
  { value: 'name', label: 'Customer Name *' },
  { value: 'phone', label: 'Mobile Number *' },
  { value: 'altPhone', label: 'Alternative Phone' },
  { value: 'customerCode', label: 'Customer ID / Code' },
  { value: 'email', label: 'Email' },
  { value: 'address', label: 'Address' },
  { value: 'district', label: 'District' },
  { value: 'city', label: 'City' },
  { value: 'area', label: 'Area' },
  { value: 'postalCode', label: 'Postal Code' },
  { value: 'customerType', label: 'Customer Type' },
  { value: 'status', label: 'Status' },
  { value: 'group', label: 'Group Name' },
  { value: 'tags', label: 'Tags (comma separated)' },
  { value: 'source', label: 'Acquisition Source' },
  { value: 'externalOrdersCount', label: 'External Order Count (Isolated)' },
  { value: 'externalTotalSpent', label: 'External Total Spend (Isolated)' },
  { value: 'externalLastOrderDate', label: 'External Last Order Date' },
  { value: 'notes', label: 'Historical / Customer Notes' },
];

const IMPORT_TYPE_OPTIONS: {
  id: NonNullable<CustomerImportBatch['importType']>;
  label: string;
  defaultConflict: 'create_only' | 'skip_duplicates' | 'update_existing';
}[] = [
  { id: 'New & Update', label: 'New & Update', defaultConflict: 'update_existing' },
  { id: 'New Customers Only', label: 'New Customers Only', defaultConflict: 'create_only' },
  { id: 'Update Existing', label: 'Update Existing', defaultConflict: 'update_existing' },
  { id: 'External History', label: 'External History (Isolated)', defaultConflict: 'update_existing' },
];

function autoDetectField(header: string): MappedField {
  const h = header.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (h.includes('altphone') || h.includes('altmobile') || h.includes('secondaryphone')) return 'altPhone';
  if (h.includes('customercode') || h === 'customerid' || h === 'code') return 'customerCode';
  if (h.includes('name') || h === 'customer') return 'name';
  if (h.includes('phone') || h.includes('mobile') || h.includes('contact')) return 'phone';
  if (h.includes('email') || h.includes('mail')) return 'email';
  if (h.includes('postal') || h.includes('zip')) return 'postalCode';
  if (h === 'city') return 'city';
  if (h.includes('district')) return 'district';
  if (h.includes('area') || h.includes('thana') || h.includes('zone')) return 'area';
  if (h.includes('address') || h.includes('location')) return 'address';
  if (h.includes('customertype') || h === 'type') return 'customerType';
  if (h === 'status') return 'status';
  if (h.includes('group')) return 'group';
  if (h.includes('tag')) return 'tags';
  if (h.includes('source')) return 'source';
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
  onSaveCustomerImports,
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
  const [importType, setImportType] = useState<NonNullable<CustomerImportBatch['importType']>>('New & Update');
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState<'csv' | 'xlsx'>('csv');
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, unknown>[]>([]);
  const [columnMap, setColumnMap] = useState<Record<string, MappedField>>({});
  const [conflictMode, setConflictMode] = useState<'create_only' | 'skip_duplicates' | 'update_existing'>('skip_duplicates');
  const [isImporting, setIsImporting] = useState(false);
  const [lastBatch, setLastBatch] = useState<CustomerImportBatch | null>(null);

  // History filters & details modal
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<'All' | 'Completed' | 'Completed with Errors' | 'Failed'>('All');
  const [historyDatePreset, setHistoryDatePreset] = useState<CrmDatePreset>('all');
  const [historyFromDate, setHistoryFromDate] = useState('');
  const [historyToDate, setHistoryToDate] = useState('');
  const [detailBatch, setDetailBatch] = useState<CustomerImportBatch | null>(null);

  const existingPhoneMap = useMemo(() => {
    const m = new Map<string, UnifiedCustomerRecord>();
    unifiedCustomers.forEach((c) => m.set(c.normalizedPhone, c));
    return m;
  }, [unifiedCustomers]);

  const historyKpis = useMemo(() => {
    return {
      total: customerImports.length,
      completed: customerImports.filter((b) => b.status === 'Completed').length,
      withErrors: customerImports.filter((b) => b.status === 'Completed with Errors' || b.status === 'Partial').length,
      failed: customerImports.filter((b) => b.status === 'Failed').length,
    };
  }, [customerImports]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return customerImports.filter((b) => {
      if (historyStatusFilter !== 'All') {
        if (historyStatusFilter === 'Completed with Errors') {
          if (b.status !== 'Completed with Errors' && b.status !== 'Partial') return false;
        } else if (b.status !== historyStatusFilter) {
          return false;
        }
      }
      if (!matchesCrmDateRange(b.importedAt, historyDatePreset, historyFromDate, historyToDate)) return false;
      if (q) {
        const hit =
          (b.fileName || '').toLowerCase().includes(q) ||
          (b.importCode || b.id).toLowerCase().includes(q) ||
          (b.importedBy || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [customerImports, historyStatusFilter, historyDatePreset, historyFromDate, historyToDate, historySearch]);

  const handleDownloadSample = (type: 'csv' | 'xlsx') => {
    const sampleData = [
      {
        Name: 'Nusrat Jahan',
        Mobile: '01711223344',
        'Alt Phone': '01911223344',
        Email: 'nusrat@example.com',
        Address: 'House 14, Road 7, Banani',
        District: 'Dhaka',
        City: 'Dhaka',
        Area: 'Banani',
        'Postal Code': '1213',
        'Customer Type': 'VIP',
        Tags: 'Eid Buyer, VIP',
        'External Order Count': 4,
        'External Total Spend': 11500,
        'External Last Order Date': '2026-08-19',
        Notes: 'Imported from legacy boutique POS',
      },
      {
        Name: 'Sadia Afrin',
        Mobile: '01819334455',
        'Alt Phone': '',
        Email: '',
        Address: 'GEC Circle, Chittagong',
        District: 'Chattogram',
        City: 'Chattogram',
        Area: 'GEC',
        'Postal Code': '4000',
        'Customer Type': 'Regular',
        Tags: 'Skincare',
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
        altPhone: normalizeBdPhone(String(mapped.altPhone || '')) || String(mapped.altPhone || '').trim(),
        customerCode: String(mapped.customerCode || '').trim(),
        email: String(mapped.email || '').trim(),
        address: String(mapped.address || '').trim(),
        district: String(mapped.district || '').trim(),
        city: String(mapped.city || '').trim(),
        area: String(mapped.area || '').trim(),
        postalCode: String(mapped.postalCode || '').trim(),
        customerType: String(mapped.customerType || '').trim(),
        status: String(mapped.status || '').trim(),
        group: String(mapped.group || '').trim(),
        tags: String(mapped.tags || '').trim(),
        source: String(mapped.source || '').trim(),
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
        altPhone: r.altPhone || undefined,
        customerCode: r.customerCode || undefined,
        email: r.email,
        address: r.address,
        district: r.district,
        city: r.city || undefined,
        area: r.area,
        postalCode: r.postalCode || undefined,
        customerType: r.customerType || undefined,
        status: r.status || undefined,
        group: r.group || undefined,
        tags: r.tags || undefined,
        source: r.source || undefined,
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
        const enrichedBatch: CustomerImportBatch = {
          ...res.batch,
          importType,
          columnMapping: columnMap,
          importedCustomerCodes: mappedPreview
            .filter((r) => r.rowStatus === 'valid_new' || r.rowStatus === 'duplicate_db')
            .slice(0, 200)
            .map((r) => r.customerCode || r.phone),
          rawRows: rawRows.slice(0, 500),
        };
        if (onSaveCustomerImports) {
          const exists = customerImports.some((b) => b.id === enrichedBatch.id);
          const nextImports = exists
            ? customerImports.map((b) => (b.id === enrichedBatch.id ? enrichedBatch : b))
            : [enrichedBatch, ...customerImports];
          onSaveCustomerImports(nextImports);
        }
        setLastBatch(enrichedBatch);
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

  const handleDownloadBatchErrors = (b: CustomerImportBatch) => {
    if (!b.errors || b.errors.length === 0) return;
    const cols = [
      { key: 'row', label: 'Row Index' },
      { key: 'phone', label: 'Phone' },
      { key: 'reason', label: 'Error Reason' },
    ];
    const rows = b.errors.map((err, i) =>
      typeof err === 'string'
        ? { row: i + 1, phone: '', reason: err }
        : { row: err.rowIndex, phone: err.phone || '', reason: err.reason }
    );
    exportRowsToCsv(`import-errors-${b.importCode || b.id}.csv`, cols, rows);
    onNotify?.('success', 'Error report CSV downloaded.');
  };

  const handleDownloadOriginalBatch = (b: CustomerImportBatch) => {
    if (!b.rawRows || b.rawRows.length === 0) {
      onNotify?.('warning', 'Original file snapshot is not stored for this legacy batch.');
      return;
    }
    const headers = Object.keys(b.rawRows[0] || {});
    const cols = headers.map((h) => ({ key: h, label: h }));
    const exportRows: Record<string, string | number | boolean | null | undefined>[] = b.rawRows.map((row) => {
      const clean: Record<string, string | number | boolean | null | undefined> = {};
      headers.forEach((h) => {
        const val = row[h];
        clean[h] =
          typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean' || val === null || val === undefined
            ? val
            : String(val);
      });
      return clean;
    });
    if (b.fileType === 'xlsx') {
      exportRowsToXlsx(b.fileName || `import-${b.id}.xlsx`, 'Customers', cols, exportRows);
    } else {
      exportRowsToCsv(b.fileName || `import-${b.id}.csv`, cols, exportRows);
    }
  };

  const handleRetryBatch = (b: CustomerImportBatch) => {
    if (!b.rawRows || b.rawRows.length === 0) {
      onNotify?.('warning', 'No raw rows stored on this batch to retry. Please re-upload the CSV/Excel file.');
      setActiveTab('import');
      setStep(1);
      return;
    }
    const headers = Object.keys(b.rawRows[0] || {});
    const restoredMap: Record<string, MappedField> = {};
    headers.forEach((h) => {
      const prev = b.columnMapping?.[h] as MappedField | undefined;
      restoredMap[h] = prev || autoDetectField(h);
    });
    setFileName(b.fileName);
    setFileType(b.fileType);
    if (b.importType) setImportType(b.importType);
    setConflictMode(b.conflictMode || 'update_existing');
    setRawHeaders(headers);
    setRawRows(b.rawRows);
    setColumnMap(restoredMap);
    setLastBatch(null);
    setDetailBatch(null);
    setActiveTab('import');
    setStep(3);
    onNotify?.('info', `Loaded ${b.rawRows.length} rows from ${b.fileName} for retry.`);
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers &amp; CRM / Import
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
            className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Sample CSV
          </button>
          <button
            type="button"
            onClick={() => handleDownloadSample('xlsx')}
            className="px-3 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Sample Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs — Deep Contrast */}
      <div className="flex flex-wrap items-center gap-2 bg-[var(--admin-surface)] p-2 rounded-2xl border border-[var(--admin-border)]">
        <button
          type="button"
          onClick={() => setActiveTab('import')}
          className={`px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer border ${
            activeTab === 'import' ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{isBn ? 'কাস্টমার ইমপোর্ট' : 'Import Customers'}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer border ${
            activeTab === 'history' ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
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

          {/* Import Type Selector */}
          <div className="bg-[var(--admin-surface)] p-3.5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[var(--admin-text-muted)] mr-1">Import Type:</span>
            {IMPORT_TYPE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setImportType(opt.id);
                  setConflictMode(opt.defaultConflict);
                }}
                className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                  importType === opt.id ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                }`}
              >
                {opt.label}
              </button>
            ))}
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
                className={`px-3 py-2 rounded-xl border text-center transition-all ${
                  step === s.num
                    ? DEEP_ACTIVE_BTN
                    : step > s.num
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 font-bold'
                    : INACTIVE_BTN
                }`}
              >
                {s.title}
              </div>
            ))}
          </div>

          {/* Step 1: Upload */}
          {step === 1 && (
            <div className="bg-[var(--admin-surface)] p-8 rounded-2xl border border-dashed border-[#831843]/40 text-center space-y-3">
              <Upload className="w-10 h-10 mx-auto text-[#EC4899]" />
              <div className="text-sm font-bold text-[var(--admin-text)]">
                Select a CSV or Excel (.xlsx / .xls) Customer File
              </div>
              <p className="text-xs text-[var(--admin-text-muted)] max-w-lg mx-auto">
                Required fields: Customer Name &amp; Mobile Number. Optional fields: Alt Phone, Customer ID, Email, Address, District, City, Area, Postal Code, Customer Type, Status, Group, Tags, Source, External History, and Notes.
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
                className="px-5 py-2.5 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white text-xs font-bold cursor-pointer disabled:opacity-50 shadow-sm"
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
                  className="px-4 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold cursor-pointer"
                >
                  Continue to Validation &amp; Preview →
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Preview & Conflict Mode */}
          {step === 3 && (
            <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4 text-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 font-bold">New: {previewSummary.validNew}</span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-700 font-bold">Existing Phone Match: {previewSummary.duplicateDb}</span>
                  <span className="px-2.5 py-1 rounded-lg bg-orange-500/10 text-orange-700 font-bold">In-File Dup: {previewSummary.duplicateFile}</span>
                  <span className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-700 font-bold">Invalid Rows: {previewSummary.invalid}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-[var(--admin-text-muted)] mr-1">Duplicate Handling:</span>
                  {[
                    { id: 'skip_duplicates' as const, label: 'Skip Existing' },
                    { id: 'create_only' as const, label: 'Create New Only' },
                    { id: 'update_existing' as const, label: 'Update Matching' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setConflictMode(mode.id)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                        conflictMode === mode.id ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto max-h-80 border border-[var(--admin-border)] rounded-xl">
                <table className="w-full text-left">
                  <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                    <tr>
                      <th className="p-2.5">#</th>
                      <th className="p-2.5">Name</th>
                      <th className="p-2.5">Normalized Phone</th>
                      <th className="p-2.5">Location</th>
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
                        <td className="p-2.5">{[r.address, r.area, r.city || r.district].filter(Boolean).join(', ') || '—'}</td>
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
                  className="px-5 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {isImporting ? 'Importing...' : `Confirm & Import ${mappedPreview.length} Rows`}
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Result Summary */}
          {step === 4 && lastBatch && (
            <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4 text-xs">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 font-bold text-sm text-emerald-600">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Import Completed — Batch {lastBatch.importCode || lastBatch.id} ({lastBatch.importType || importType})</span>
                </div>
                <div className="flex items-center gap-2">
                  {lastBatch.errors && lastBatch.errors.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleDownloadBatchErrors(lastBatch)}
                      className="px-3 py-1.5 rounded-xl border border-rose-500/40 text-rose-600 font-bold cursor-pointer flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Download Error Report
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setRawRows([]);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
                  >
                    Import Another File
                  </button>
                </div>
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
        <div className="space-y-4">
          {/* 4 Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total Imports', val: historyKpis.total, filter: 'All' as const, tone: 'text-[var(--admin-text)]' },
              { label: 'Successful', val: historyKpis.completed, filter: 'Completed' as const, tone: 'text-emerald-600' },
              { label: 'With Errors', val: historyKpis.withErrors, filter: 'Completed with Errors' as const, tone: 'text-amber-600' },
              { label: 'Failed', val: historyKpis.failed, filter: 'Failed' as const, tone: 'text-rose-600' },
            ].map((k) => {
              const active = historyStatusFilter === k.filter;
              return (
                <button
                  key={k.label}
                  type="button"
                  onClick={() => setHistoryStatusFilter(k.filter)}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[#831843] border-[#831843] text-white shadow-sm'
                      : 'bg-[var(--admin-surface)] border-[var(--admin-border)] hover:border-[#831843]/50'
                  }`}
                >
                  <div className={`text-[11px] font-semibold uppercase ${active ? 'text-white/80' : 'text-[var(--admin-text-muted)]'}`}>
                    {k.label}
                  </div>
                  <div className={`text-2xl font-bold font-mono tabular-nums mt-0.5 ${active ? 'text-white' : k.tone}`}>
                    {k.val}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search file name, batch ID, or staff..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', 'Completed', 'Completed with Errors', 'Failed'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setHistoryStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                      historyStatusFilter === st ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
            <CrmDateRangeBar
              preset={historyDatePreset}
              onPresetChange={setHistoryDatePreset}
              fromDate={historyFromDate}
              toDate={historyToDate}
              onFromDateChange={setHistoryFromDate}
              onToDateChange={setHistoryToDate}
              onReset={() => {
                setHistorySearch('');
                setHistoryStatusFilter('All');
                setHistoryDatePreset('all');
                setHistoryFromDate('');
                setHistoryToDate('');
              }}
              isBn={isBn}
            />
          </div>

          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
            <div className="p-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center gap-2 font-bold text-sm">
              <History className="w-4 h-4 text-[#EC4899]" />
              <span>Customer Import History ({filteredHistory.length})</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">Batch ID</th>
                    <th className="p-3">File Name &amp; Type</th>
                    <th className="p-3">Imported By</th>
                    <th className="p-3">Date</th>
                    <th className="p-3 text-right">Total</th>
                    <th className="p-3 text-right">Created</th>
                    <th className="p-3 text-right">Updated</th>
                    <th className="p-3 text-right">Skipped</th>
                    <th className="p-3 text-right">Failed</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredHistory.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="p-8 text-center text-[var(--admin-text-muted)]">
                        No customer import batches match your active filters.
                      </td>
                    </tr>
                  ) : (
                    filteredHistory.map((b) => (
                      <tr key={b.id} className="hover:bg-[#FDF2F8]/35">
                        <td className="p-3 font-mono font-bold text-[#831843]">{b.importCode || b.id}</td>
                        <td className="p-3">
                          <div className="font-semibold">{b.fileName}</div>
                          {b.importType && (
                            <div className="text-[10px] text-[var(--admin-text-muted)]">{b.importType}</div>
                          )}
                        </td>
                        <td className="p-3">{b.importedBy}</td>
                        <td className="p-3 font-mono text-[11px]">{(b.importedAt || '').slice(0, 16).replace('T', ' ')}</td>
                        <td className="p-3 text-right font-mono">{b.totalRows}</td>
                        <td className="p-3 text-right font-mono text-emerald-600 font-bold">{b.createdCount}</td>
                        <td className="p-3 text-right font-mono text-sky-600">{b.updatedCount}</td>
                        <td className="p-3 text-right font-mono text-amber-600">{b.skippedCount}</td>
                        <td className="p-3 text-right font-mono text-rose-600">{b.failedCount}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                              b.status === 'Completed'
                                ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30'
                                : b.status === 'Failed'
                                ? 'bg-rose-500/10 text-rose-700 border-rose-500/30'
                                : 'bg-amber-500/10 text-amber-700 border-amber-500/30'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setDetailBatch(b)}
                              title="View Details"
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {b.errors && b.errors.length > 0 && (
                              <button
                                type="button"
                                onClick={() => handleDownloadBatchErrors(b)}
                                title="Download Error Report"
                                className="p-1.5 rounded-lg border border-rose-500/40 text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {b.rawRows && b.rawRows.length > 0 && (
                              <button
                                type="button"
                                onClick={() => handleDownloadOriginalBatch(b)}
                                title="Download Original File"
                                className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                              >
                                <FileSpreadsheet className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {(b.status === 'Failed' || b.status === 'Completed with Errors' || b.failedCount > 0) && (
                              <button
                                type="button"
                                onClick={() => handleRetryBatch(b)}
                                title="Retry Import"
                                className="px-2 py-1 rounded-lg bg-[#831843] hover:bg-[#6B1236] text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" /> Retry
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Batch Detail Modal */}
      {detailBatch && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDetailBatch(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs shadow-xl max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h3 className="font-bold text-sm text-[#831843]">
                  Import Batch Details — {detailBatch.importCode || detailBatch.id}
                </h3>
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  {detailBatch.fileName} · {detailBatch.importType || 'New & Update'} · {detailBatch.importedBy}
                </div>
              </div>
              <button type="button" onClick={() => setDetailBatch(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">Total</div>
                <div className="font-mono font-bold text-sm">{detailBatch.totalRows}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">Created</div>
                <div className="font-mono font-bold text-sm text-emerald-600">{detailBatch.createdCount}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">Updated</div>
                <div className="font-mono font-bold text-sm text-sky-600">{detailBatch.updatedCount}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">Skipped</div>
                <div className="font-mono font-bold text-sm text-amber-600">{detailBatch.skippedCount}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">Failed</div>
                <div className="font-mono font-bold text-sm text-rose-600">{detailBatch.failedCount}</div>
              </div>
            </div>

            {detailBatch.columnMapping && Object.keys(detailBatch.columnMapping).length > 0 && (
              <div className="space-y-1.5">
                <div className="font-bold">Column Mapping Used</div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(detailBatch.columnMapping).map(([col, field]) => (
                    <span
                      key={col}
                      className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[10px]"
                    >
                      {col} → <span className="font-bold text-[#831843]">{field}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {detailBatch.importedCustomerCodes && detailBatch.importedCustomerCodes.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-bold">Sample Imported Customer Phones / Codes ({detailBatch.importedCustomerCodes.length})</div>
                <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[11px] max-h-24 overflow-y-auto">
                  {detailBatch.importedCustomerCodes.join(', ')}
                </div>
              </div>
            )}

            {detailBatch.errors && detailBatch.errors.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-bold text-rose-600">Error Log ({detailBatch.errors.length})</div>
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 font-mono text-[11px] space-y-1 max-h-40 overflow-y-auto text-rose-700 dark:text-rose-300">
                  {detailBatch.errors.map((err, i) => (
                    <div key={i}>
                      {typeof err === 'string' ? err : `Row ${err.rowIndex} (${err.phone || 'empty'}): ${err.reason}`}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              {detailBatch.errors && detailBatch.errors.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleDownloadBatchErrors(detailBatch)}
                  className="px-3 py-1.5 rounded-xl border border-rose-500/40 text-rose-600 font-bold cursor-pointer"
                >
                  Download Error Report
                </button>
              )}
              {detailBatch.rawRows && detailBatch.rawRows.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => handleDownloadOriginalBatch(detailBatch)}
                    className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer"
                  >
                    Download Original File
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRetryBatch(detailBatch)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
                  >
                    Retry Import
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setDetailBatch(null)}
                className="px-4 py-1.5 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
