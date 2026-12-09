import React, { useCallback, useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  fetchProductAnalysisOverview,
  lookupBarcodeOrQr,
  requestRbacExportRows,
  saveProductAnalysisSettings,
  submitDuplicateDecision,
  type ProductAnalysisOverviewSnapshot,
  type ProductAnalysisQueryFilters,
} from '../../../services/api/productAnalysisService';
import { AllProductAnalysisCentralDrawer } from './AllProductAnalysisCentralDrawer';
import { AllProductAnalysisFinancialTab } from './AllProductAnalysisFinancialTab';
import { AllProductAnalysisOperationsTab } from './AllProductAnalysisOperationsTab';
import {
  AlertTriangle,
  ArrowLeftRight,
  Barcode,
  BarChart3,
  Download,
  FileSpreadsheet,
  GitMerge,
  Layers,
  Link2,
  MapPin,
  Printer,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react';

interface AllProductAnalysisViewProps {
  userRole?: string;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate?: (pageId: string) => void;
  lang?: 'en' | 'bn';
}

type InternalTabId = 'overview' | 'tracking' | 'health' | 'finance' | 'operations';

export const AllProductAnalysisView: React.FC<AllProductAnalysisViewProps> = ({
  onNotify,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<InternalTabId>('overview');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<ProductAnalysisOverviewSnapshot | null>(null);

  // Global Filter State
  const [filters, setFilters] = useState<ProductAnalysisQueryFilters>({
    productType: 'All',
    locationId: 'All',
    category: 'All',
    brand: 'All',
    healthStatus: 'All',
    datePreset: '30d',
    startDate: '',
    endDate: '',
    q: '',
    abcMetric: 'salesValue',
    abcA: 80,
    abcB: 95,
  });
  const [searchDraft, setSearchDraft] = useState('');

  // Central Product 360 Drawer
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);

  // Barcode / QR Lookup (#13)
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeLookupResult, setBarcodeLookupResult] = useState<any | null>(null);
  const [barcodeNotFound, setBarcodeNotFound] = useState(false);

  // Settings Modal
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsDraft, setSettingsDraft] = useState({
    defaultMinStock: 5,
    defaultMaxStock: 120,
    defaultReorderPoint: 10,
    defaultLeadTimeDays: 7,
    fastMovingUnitsPer30d: 12,
    slowMovingDays: 45,
    nonMovingDays: 90,
    expiryWarningDays: 60,
  });

  const loadSnapshot = useCallback(async (overrideFilters?: ProductAnalysisQueryFilters, syncAlerts = false) => {
    setLoading(true);
    setErrorMsg(null);
    const activeFilters = overrideFilters || filters;
    const res = await fetchProductAnalysisOverview({ ...activeFilters, syncAlerts });
    setLoading(false);
    if (res.ok && res.data) {
      setSnapshot(res.data);
      if (res.data.settings) {
        setSettingsDraft({
          defaultMinStock: res.data.settings.defaultMinStock || 5,
          defaultMaxStock: res.data.settings.defaultMaxStock || 120,
          defaultReorderPoint: res.data.settings.defaultReorderPoint || 10,
          defaultLeadTimeDays: res.data.settings.defaultLeadTimeDays || 7,
          fastMovingUnitsPer30d: res.data.settings.fastMovingUnitsPer30d || 12,
          slowMovingDays: res.data.settings.slowMovingDays || 45,
          nonMovingDays: res.data.settings.nonMovingDays || 90,
          expiryWarningDays: res.data.settings.expiryWarningDays || 60,
        });
      }
      if (selectedProduct) {
        const refreshed = res.data.products.find((p) => p.productId === selectedProduct.productId);
        if (refreshed) setSelectedProduct(refreshed);
      }
    } else {
      setErrorMsg(res.error || 'Failed to load All Product Analysis data.');
    }
  }, [filters, selectedProduct]);

  useEffect(() => {
    void loadSnapshot(filters, true);
  }, [
    filters.productType,
    filters.locationId,
    filters.category,
    filters.brand,
    filters.healthStatus,
    filters.datePreset,
    filters.startDate,
    filters.endDate,
    filters.q,
    filters.abcMetric,
    filters.abcA,
    filters.abcB,
  ]);

  const handleBarcodeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;
    setBarcodeNotFound(false);
    setBarcodeLookupResult(null);
    const res = await lookupBarcodeOrQr(barcodeInput.trim());
    if (res.ok && res.data?.found) {
      setBarcodeLookupResult(res.data.match);
    } else if (res.ok) {
      setBarcodeNotFound(true);
    } else {
      onNotify?.('error', res.error || 'Lookup failed.');
    }
  };

  const handleDuplicateDecision = async (
    action: 'ignore' | 'link_central' | 'merge',
    dup: any
  ) => {
    const res = await submitDuplicateDecision({
      action,
      primaryProductId: dup.primaryProductId,
      candidateProductId: dup.candidateProductId,
      matchReasons: dup.matchReasons,
    });
    if (res.ok) {
      onNotify?.(
        'success',
        action === 'merge'
          ? `Merged duplicate into primary record (${res.data?.approvalRef || 'Audit Logged'}).`
          : action === 'link_central'
          ? 'Linked candidate to shared Central Product.'
          : 'Duplicate pair marked as Ignored.'
      );
      void loadSnapshot();
    } else {
      onNotify?.('error', res.error || 'Action failed.');
    }
  };

  const handleExport = async (format: 'csv' | 'xlsx' | 'print') => {
    const res = await requestRbacExportRows(filters);
    if (!res.ok || !res.data) {
      onNotify?.('error', res.error || 'Export unauthorized or failed.');
      return;
    }
    const rows = res.data.rows || [];
    if (rows.length === 0) {
      onNotify?.('warning', 'No matching products to export.');
      return;
    }

    if (format === 'print') {
      window.print();
      return;
    }

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'All Product Analysis');
    const filename = `alvina-product-analysis-${new Date().toISOString().slice(0, 10)}.${format}`;
    XLSX.writeFile(wb, filename, { bookType: format === 'csv' ? 'csv' : 'xlsx' });
    onNotify?.('success', `Exported ${rows.length} product rows to ${filename}`);
  };

  const handleSaveGlobalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    const res = await saveProductAnalysisSettings(settingsDraft);
    setSavingSettings(false);
    if (res.ok) {
      onNotify?.('success', 'Product analysis thresholds & alert settings updated.');
      setSettingsOpen(false);
      void loadSnapshot();
    } else {
      onNotify?.('error', res.error || 'Failed to save settings.');
    }
  };

  const stats = snapshot?.overviewStats;
  const maxLocStock = Math.max(1, ...(snapshot?.locationSummary || []).map((l) => l.onHand));

  return (
    <div className="space-y-4 text-xs">
      {/* Header Toolbar */}
      <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#DB2777]" />
            <span>
              {isBn
                ? 'অল প্রোডাক্ট অ্যানালাইসিস ও সেন্ট্রাল প্রোডাক্ট ম্যানেজমেন্ট (BOTH SYSTEM)'
                : 'All Product Analysis & Central Product Management'}
            </span>
          </h1>
          <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'ড্রেস, স্কিনকেয়ার, শোরুম ও ওয়্যারহাউজের কেন্দ্রীয় স্টক, ডুপ্লিকেট নিয়ন্ত্রণ, রিকনসিলিয়েশন ও সম্পূর্ণ ২০টি অ্যানালাইসিস রিপোর্ট'
              : 'Unified Central Product analytics across Dress, Skincare, Showroom & Warehouses · Zero double-counting · Real-time reservations'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {snapshot?.permissions?.canExport && (
            <>
              <button
                type="button"
                onClick={() => handleExport('csv')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold hover:border-[#F472B6] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('xlsx')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold hover:border-[#F472B6] cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('print')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold hover:border-[#F472B6] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / PDF</span>
              </button>
            </>
          )}
          {(snapshot?.permissions?.canManageLinks || snapshot?.permissions?.canManageReconciliation) && (
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold hover:border-[#F472B6] cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Thresholds</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => loadSnapshot(filters, true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Global Search & Multi-Faceted Filter Bar */}
      <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5 print:hidden">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFilters((f) => ({ ...f, q: searchDraft.trim() }));
            }}
            className="md:col-span-2 relative flex items-center"
          >
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5" />
            <input
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search Name, Central ID, SKU, Barcode..."
              className="w-full pl-8 pr-16 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
            />
            <button
              type="submit"
              className="absolute right-1 px-2 py-0.5 rounded bg-[#0F2342] text-white keep-white text-[10.5px] font-bold cursor-pointer"
            >
              Go
            </button>
          </form>

          <select
            value={filters.productType}
            onChange={(e) => setFilters((f) => ({ ...f, productType: e.target.value }))}
            className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
          >
            <option value="All">Type: All Divisions</option>
            <option value="Dress">Dress Products</option>
            <option value="Skincare">Skincare Products</option>
            <option value="Other">Other / General</option>
          </select>

          <select
            value={filters.locationId}
            onChange={(e) => setFilters((f) => ({ ...f, locationId: e.target.value }))}
            className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
          >
            <option value="All">Location: All Branches</option>
            {(snapshot?.locations || []).map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name} ({loc.locationType})
              </option>
            ))}
          </select>

          <select
            value={filters.category}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
            className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
          >
            <option value="All">Category: All</option>
            {(snapshot?.availableCategories || []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={filters.healthStatus}
            onChange={(e) => setFilters((f) => ({ ...f, healthStatus: e.target.value }))}
            className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
          >
            <option value="All">Status / Flag: All</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
            <option value="Overstock">Overstock</option>
            <option value="Same Product">Same Product (Multi-Loc)</option>
            <option value="Possible Duplicate">Possible Duplicate</option>
            <option value="Fast Moving">Fast Moving</option>
            <option value="Slow Moving">Slow Moving</option>
            <option value="Non-Moving">Non-Moving</option>
            <option value="Damaged">Damaged Stock</option>
            <option value="In-Transit">In-Transit Stock</option>
            <option value="Expiring Soon">Expiring Soon</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--admin-border)]">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['today', 'Today'],
                ['yesterday', 'Yesterday'],
                ['7d', 'Last 7 Days'],
                ['30d', 'Last 30 Days'],
                ['this_month', 'This Month'],
                ['last_month', 'Last Month'],
                ['all', 'All Time'],
                ['custom', 'Custom'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilters((f) => ({ ...f, datePreset: id }))}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                  filters.datePreset === id
                    ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                    : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                }`}
              >
                {label}
              </button>
            ))}
            {filters.datePreset === 'custom' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={filters.startDate || ''}
                  onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
                  className="px-2 py-1 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px]"
                />
                <span>to</span>
                <input
                  type="date"
                  value={filters.endDate || ''}
                  onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
                  className="px-2 py-1 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px]"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filters.brand}
              onChange={(e) => setFilters((f) => ({ ...f, brand: e.target.value }))}
              className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)]"
            >
              <option value="All">Brand: All</option>
              {(snapshot?.availableBrands || []).map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            {(filters.q ||
              filters.productType !== 'All' ||
              filters.locationId !== 'All' ||
              filters.category !== 'All' ||
              filters.brand !== 'All' ||
              filters.healthStatus !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchDraft('');
                  setFilters((f) => ({
                    ...f,
                    productType: 'All',
                    locationId: 'All',
                    category: 'All',
                    brand: 'All',
                    healthStatus: 'All',
                    q: '',
                  }));
                }}
                className="text-[11px] font-bold text-[#DB2777] hover:underline cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Internal Section Switcher (All 20 Features in 1 Unified Page — Zero Sidebar Submenus) */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--admin-border)] pb-2 print:hidden">
        {(
          [
            ['overview', '1·2·5·14 Overview, Locations & Distribution'],
            ['tracking', '3·4·13 Same Product, Duplicates & Barcode'],
            ['health', '6·7·10·11·15 Movements, Health, Aging & Forecast'],
            ['finance', '8·9·16·17·18 Sales, Valuation, ABC & Margins'],
            ['operations', '12·19·20 Reconciliation, Stock Count & Audit'],
          ] as Array<[InternalTabId, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors border cursor-pointer ${
              activeTab === id
                ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-[var(--admin-error-bg)] border border-[var(--admin-error-border)] text-[var(--admin-error-text)] font-semibold">
          {errorMsg}
        </div>
      )}

      {loading && !snapshot ? (
        <div className="p-10 text-center rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]">
          Loading real Central Product & Multi-Location analytics...
        </div>
      ) : snapshot && stats ? (
        <>
          {/* TAB 1: OVERVIEW, LOCATIONS, DISTRIBUTION & RESERVATIONS (#1, #2, #5, #14) */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              {/* 1. Product Overview KPI Grid (Zero Double Counting) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <div className="text-[11px] text-[var(--admin-text-muted)]">Unique Central Products</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-[var(--admin-text)] mt-0.5">
                    {stats.uniqueCentralProducts}
                  </div>
                  <div className="text-[10.5px] text-[var(--admin-text-muted)]">
                    {stats.totalVariants} variants · {stats.uniqueSkus} SKUs
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <div className="text-[11px] text-[var(--admin-text-muted)]">On-Hand vs Available</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {stats.totalAvailableStock.toLocaleString()}
                  </div>
                  <div className="text-[10.5px] text-[var(--admin-text-muted)] font-mono">
                    On-Hand: {stats.totalOnHandStock.toLocaleString()}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <div className="text-[11px] text-[var(--admin-text-muted)]">Reserved / In-Transit</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-[var(--admin-text)] mt-0.5">
                    {stats.totalReservedStock} / {stats.totalInTransitStock}
                  </div>
                  <div className="text-[10.5px] text-[var(--admin-text-muted)]">Excluded from Available</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <div className="text-[11px] text-[var(--admin-text-muted)]">Multi-Location Items</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-[var(--admin-text)] mt-0.5">
                    {stats.multiLocationProducts}
                  </div>
                  <div className="text-[10.5px] text-[var(--admin-text-muted)]">
                    Active {stats.activeCount} · Inactive {stats.inactiveCount}
                  </div>
                </div>
                <div
                  onClick={() => setActiveTab('tracking')}
                  className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[#F472B6] cursor-pointer"
                >
                  <div className="text-[11px] text-[var(--admin-text-muted)]">Possible Duplicates</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-amber-500 mt-0.5">
                    {stats.possibleDuplicateCount}
                  </div>
                  <div className="text-[10.5px] text-[var(--admin-text-muted)]">
                    {stats.unlinkedEntryCount} unlinked entries
                  </div>
                </div>
                <div
                  onClick={() => setActiveTab('health')}
                  className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[#F472B6] cursor-pointer"
                >
                  <div className="text-[11px] text-[var(--admin-text-muted)]">Stock Alerts</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-rose-500 mt-0.5">
                    {stats.lowStockCount + stats.outOfStockCount}
                  </div>
                  <div className="text-[10.5px] text-[var(--admin-text-muted)]">
                    Low {stats.lowStockCount} · Out {stats.outOfStockCount} · Dmg {stats.totalDamagedStock}
                  </div>
                </div>
              </div>

              {/* 2. Location Analysis & Visual Bar Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#DB2777]" />
                      <span>2. Location Analysis (Warehouse, Showroom & Branches)</span>
                    </h3>
                    <span className="text-[10.5px] text-[var(--admin-text-muted)]">
                      Category vs Channel vs Stock Location kept distinct
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[var(--admin-border)] text-[10.5px] uppercase text-[var(--admin-text-muted)]">
                          <th className="py-2 pr-2">Location</th>
                          <th className="py-2 px-2 text-right">SKUs</th>
                          <th className="py-2 px-2 text-right">On-Hand</th>
                          <th className="py-2 px-2 text-right">Reserved</th>
                          <th className="py-2 px-2 text-right">In-Transit</th>
                          <th className="py-2 px-2 text-right">Available</th>
                          <th className="py-2 pl-2 text-right">Retail Val</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--admin-border)]">
                        {snapshot.locationSummary.map((loc) => (
                          <tr
                            key={loc.locationId}
                            onClick={() => setFilters((f) => ({ ...f, locationId: loc.locationId }))}
                            className="hover:bg-[var(--admin-surface-alt)] cursor-pointer"
                          >
                            <td className="py-2 pr-2">
                              <div className="font-semibold text-[var(--admin-text)]">{loc.locationName}</div>
                              <div className="text-[10.5px] text-[var(--admin-text-muted)]">{loc.locationType}</div>
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">{loc.productCount}</td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">{loc.onHand}</td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">{loc.reserved}</td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">{loc.inTransit}</td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                              {loc.available}
                            </td>
                            <td className="py-2 pl-2 text-right font-mono tabular-nums">
                              ৳{loc.retailVal.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 5. Stock Distribution & Reservation Summary */}
                <div className="lg:col-span-5 p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
                  <h3 className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#DB2777]" />
                    <span>5 & 14. Stock Distribution & Reservation Split</span>
                  </h3>
                  <div className="space-y-2.5">
                    {snapshot.locationSummary.map((loc) => {
                      const pct = Math.round((loc.onHand / maxLocStock) * 100);
                      return (
                        <div key={loc.locationId} className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="font-semibold text-[var(--admin-text)]">{loc.locationName}</span>
                            <span className="font-mono tabular-nums text-[var(--admin-text-muted)]">
                              Avail {loc.available} / On-Hand {loc.onHand} (Res {loc.reserved})
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0F2342] dark:bg-[#EC4899]"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text-muted)] space-y-1">
                    <div>
                      <strong>Formula:</strong>{' '}
                      <span className="font-mono">Available = On-Hand − Reserved − Damaged − Quarantined</span>
                    </div>
                    <div>
                      Active Unfulfilled Orders reserve{' '}
                      <strong className="text-[var(--admin-text)] font-mono">{stats.totalReservedStock}</strong> units;{' '}
                      Transfers In-Transit hold{' '}
                      <strong className="text-[var(--admin-text)] font-mono">{stats.totalInTransitStock}</strong> units.
                    </div>
                  </div>
                </div>
              </div>

              {/* Master Catalog Analysis Table */}
              <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[var(--admin-text)]">
                    Central Product Master Snapshot ({snapshot.products.length} items · Click any row to manage locations & thresholds)
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--admin-border)] text-[10.5px] uppercase text-[var(--admin-text-muted)]">
                        <th className="py-2 pr-3">Central ID / Product</th>
                        <th className="py-2 px-2">Type / Category</th>
                        <th className="py-2 px-2 text-right">On-Hand</th>
                        <th className="py-2 px-2 text-right">Reserved</th>
                        <th className="py-2 px-2 text-right">Available</th>
                        <th className="py-2 px-2 text-right">Price</th>
                        <th className="py-2 pl-2">Health & Flags</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--admin-border)]">
                      {snapshot.products.slice(0, 80).map((p) => (
                        <tr
                          key={p.productId}
                          onClick={() => setSelectedProduct(p)}
                          className="hover:bg-[var(--admin-surface-alt)] cursor-pointer"
                        >
                          <td className="py-2 pr-3">
                            <div className="font-semibold text-[var(--admin-text)]">{p.name}</div>
                            <div className="text-[10.5px] text-[var(--admin-text-muted)] font-mono">
                              {p.centralProductId} · {p.sku} · Locs: {p.activeLocationCount}
                            </div>
                          </td>
                          <td className="py-2 px-2 text-[var(--admin-text-muted)]">
                            {p.productType} · {p.category}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">{p.totalOnHand}</td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">{p.totalReserved}</td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                            {p.totalAvailable}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">
                            ৳{Number(p.sellingPrice || 0).toLocaleString()}
                          </td>
                          <td className="py-2 pl-2 text-[11px] text-[var(--admin-text-muted)]">
                            {p.healthFlags.length > 0 ? p.healthFlags.join(' · ') : 'Healthy'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SAME PRODUCT TRACKING, DUPLICATE DETECTION & BARCODE/QR (#3, #4, #13) */}
          {activeTab === 'tracking' && (
            <div className="space-y-4">
              {/* 13. Barcode & QR Cross-Location Lookup */}
              <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
                <h3 className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                  <Barcode className="w-3.5 h-3.5 text-[#DB2777]" />
                  <span>13. Barcode, QR & Central Code Lookup</span>
                </h3>
                <form onSubmit={handleBarcodeSearch} className="flex flex-wrap gap-2">
                  <input
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    placeholder="Scan or type Barcode, QR ID, SKU, or ALV-CP-..."
                    className="flex-1 min-w-[220px] px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
                  >
                    Lookup Code
                  </button>
                </form>
                {barcodeNotFound && (
                  <p className="text-[11px] text-rose-500 font-semibold">No product found matching that Barcode / QR / SKU.</p>
                )}
                {barcodeLookupResult && (
                  <div className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                    <div className="font-bold text-[var(--admin-text)]">
                      {barcodeLookupResult.name} ({barcodeLookupResult.centralProductId} · SKU {barcodeLookupResult.sku})
                    </div>
                    <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                      Total Stock: {barcodeLookupResult.stock} · Locations:{' '}
                      {(barcodeLookupResult.locations || [])
                        .map((l: any) => `${l.locationName}: ${l.currentStock}`)
                        .join(' · ')}
                    </div>
                  </div>
                )}
              </div>

              {/* 4. Duplicate Detection & Safe Review Queue */}
              <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
                <div>
                  <h3 className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                    <GitMerge className="w-3.5 h-3.5 text-amber-500" />
                    <span>4. Duplicate Detection & Safe Consolidation Queue</span>
                  </h3>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">
                    Detects Exact (SKU / Barcode / Code) and Possible (Name / Brand / Image) matches. Zero auto-delete or auto-merge — merges require explicit authorization.
                  </p>
                </div>

                {snapshot.duplicates.length === 0 ? (
                  <div className="p-5 text-center rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    No duplicate product candidates or unlinked entries detected.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {snapshot.duplicates.map((d) => (
                      <div
                        key={d.id}
                        className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="font-bold text-[var(--admin-text)]">
                            {d.matchType} ({d.confidenceScore}% match) · Status: {d.status}
                          </div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">
                            Primary: <strong>{d.primaryProduct?.name || `#${d.primaryProductId}`}</strong> ({d.primaryProduct?.sku}, Stock {d.primaryProduct?.stock ?? 0})
                            {' '}↔{' '}
                            Candidate: <strong>{d.candidateProduct?.name || `#${d.candidateProductId}`}</strong> ({d.candidateProduct?.sku}, Stock {d.candidateProduct?.stock ?? 0})
                          </div>
                          <div className="text-[10.5px] font-mono text-[var(--admin-text-muted)]">
                            Reasons: {(d.matchReasons || []).join(' · ')}
                          </div>
                        </div>

                        {d.status === 'Pending' && d.matchType !== 'Unlinked' && (
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {snapshot.permissions.canManageLinks && (
                              <button
                                type="button"
                                onClick={() => handleDuplicateDecision('link_central', d)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0F2342] text-white keep-white text-[11px] font-bold cursor-pointer"
                              >
                                <Link2 className="w-3 h-3" />
                                <span>Link to Central</span>
                              </button>
                            )}
                            {snapshot.permissions.canReviewDuplicates && (
                              <button
                                type="button"
                                onClick={() => handleDuplicateDecision('ignore', d)}
                                className="px-2.5 py-1 rounded border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[11px] font-semibold cursor-pointer"
                              >
                                Ignore Match
                              </button>
                            )}
                            {snapshot.permissions.canApproveMerge ? (
                              <button
                                type="button"
                                onClick={() => handleDuplicateDecision('merge', d)}
                                className="px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Authorize Merge
                              </button>
                            ) : (
                              <span className="text-[10.5px] text-[var(--admin-text-muted)]">
                                Merge requires Approve Merge RBAC
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Same Product Tracking Across Locations Matrix */}
              <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
                <h3 className="text-xs font-bold text-[var(--admin-text)]">
                  3. Same Product Tracking Matrix (Central ID ↔ Warehouse / Showroom / Total)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--admin-border)] text-[10.5px] uppercase text-[var(--admin-text-muted)]">
                        <th className="py-2 pr-3">Product & Central ID</th>
                        {snapshot.locations.map((l) => (
                          <th key={l.id} className="py-2 px-2 text-right">
                            {l.name}
                          </th>
                        ))}
                        <th className="py-2 pl-2 text-right">Total On-Hand / Avail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--admin-border)]">
                      {snapshot.sameProductMatrix.slice(0, 80).map((row) => {
                        const fullProd = snapshot.products.find((p) => p.productId === row.productId);
                        return (
                          <tr
                            key={row.productId}
                            onClick={() => fullProd && setSelectedProduct(fullProd)}
                            className="hover:bg-[var(--admin-surface-alt)] cursor-pointer"
                          >
                            <td className="py-2 pr-3">
                              <div className="font-semibold text-[var(--admin-text)]">{row.name}</div>
                              <div className="text-[10.5px] text-[var(--admin-text-muted)] font-mono">
                                {row.centralProductId} · {row.sku}
                              </div>
                            </td>
                            {snapshot.locations.map((l) => {
                              const cell = row.byLoc?.[l.id];
                              return (
                                <td key={l.id} className="py-2 px-2 text-right font-mono tabular-nums">
                                  {cell ? `${cell.available} / ${cell.onHand}` : '0'}
                                </td>
                              );
                            })}
                            <td className="py-2 pl-2 text-right font-mono tabular-nums font-bold">
                              {row.totalOnHand} / {row.totalAvailable}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STOCK MOVEMENT, HEALTH, AGING, REORDER & DEMAND FORECASTING (#6, #7, #10, #11, #15) */}
          {activeTab === 'health' && (
            <div className="space-y-4">
              {/* Health Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <div className="text-[11px] text-[var(--admin-text-muted)]">Low / Out of Stock</div>
                  <div className="text-lg font-bold font-mono text-rose-500">
                    {stats.lowStockCount} / {stats.outOfStockCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <div className="text-[11px] text-[var(--admin-text-muted)]">Overstock Items</div>
                  <div className="text-lg font-bold font-mono text-amber-500">{stats.overstockCount}</div>
                </div>
                <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <div className="text-[11px] text-[var(--admin-text-muted)]">Reorder Recommended</div>
                  <div className="text-lg font-bold font-mono text-[var(--admin-text)]">{stats.reorderRequiredCount}</div>
                </div>
                <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <div className="text-[11px] text-[var(--admin-text-muted)]">Expiring Skincare</div>
                  <div className="text-lg font-bold font-mono text-rose-500">{stats.expiringSoonCount}</div>
                </div>
                <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <div className="text-[11px] text-[var(--admin-text-muted)]">In-Transit Transfers</div>
                  <div className="text-lg font-bold font-mono text-[var(--admin-text)]">
                    {snapshot.transfers.filter((t) => t.status === 'Pending' || t.status === 'In Transit').length}
                  </div>
                </div>
              </div>

              {/* 7 · 10 · 11 · 15 Comprehensive Health, Aging, Reorder & Forecast Table */}
              <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-[#DB2777]" />
                    <span>7 · 10 · 11 · 15 — Stock Health, Batch Aging, Advisory Reorder & Demand Forecast</span>
                  </h3>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('purchase_orders')}
                      className="text-[11px] font-bold text-[#DB2777] hover:underline cursor-pointer"
                    >
                      Open New Purchase Module →
                    </button>
                  )}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--admin-border)] text-[10.5px] uppercase text-[var(--admin-text-muted)]">
                        <th className="py-2 pr-3">Product</th>
                        <th className="py-2 px-2 text-right">Avail / Min-Max</th>
                        <th className="py-2 px-2 text-right">Pending PO</th>
                        <th className="py-2 px-2 text-right">Suggested Reorder</th>
                        <th className="py-2 px-2 text-center">Aging Bucket</th>
                        <th className="py-2 px-2 text-right">30d Forecast / Risk</th>
                        <th className="py-2 pl-2">Health & Expiry</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--admin-border)]">
                      {snapshot.products.slice(0, 80).map((p) => (
                        <tr
                          key={p.productId}
                          onClick={() => setSelectedProduct(p)}
                          className="hover:bg-[var(--admin-surface-alt)] cursor-pointer"
                        >
                          <td className="py-2 pr-3">
                            <div className="font-semibold text-[var(--admin-text)]">{p.name}</div>
                            <div className="text-[10.5px] font-mono text-[var(--admin-text-muted)]">
                              {p.sku} {p.batchNumber ? `· Batch ${p.batchNumber}` : ''}
                            </div>
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">
                            {p.totalAvailable} ({p.minStock}–{p.maxStock})
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">{p.pendingPoQty}</td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums font-bold">
                            {p.needsReorder ? `${p.suggestedReorderQty} pcs` : 'OK'}
                          </td>
                          <td className="py-2 px-2 text-center font-mono">
                            <div>{p.agingBucket} d ({p.agingDays}d)</div>
                            <div className="text-[10px] text-[var(--admin-text-muted)]">{p.agingDateSource}</div>
                          </td>
                          <td className="py-2 px-2 text-right font-mono">
                            {p.forecast?.dataSufficiency === 'Insufficient Data' ? (
                              <span className="text-[var(--admin-text-muted)]">Insufficient Data</span>
                            ) : (
                              <span>
                                ~{p.forecast.estDemand30d} pcs ({p.forecast.stockoutRisk})
                              </span>
                            )}
                          </td>
                          <td className="py-2 pl-2 text-[11px] text-[var(--admin-text-muted)]">
                            {p.healthFlags.join(' · ') || 'Healthy'}
                            {p.expiryDate ? ` · Exp ${p.expiryDate}` : ''}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 6. Recent Stock Movements & Transfers */}
              <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
                <h3 className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-[#DB2777]" />
                  <span>6. Recent Stock Movements & Warehouse Transfers</span>
                </h3>
                <div className="overflow-x-auto max-h-64 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--admin-border)] text-[10.5px] uppercase text-[var(--admin-text-muted)]">
                        <th className="py-2 pr-2">Date</th>
                        <th className="py-2 px-2">Type</th>
                        <th className="py-2 px-2">Product</th>
                        <th className="py-2 px-2">Location</th>
                        <th className="py-2 px-2 text-right">Delta</th>
                        <th className="py-2 pl-2">Reference / Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--admin-border)]">
                      {snapshot.recentMovements.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-4 text-center text-[var(--admin-text-muted)]">
                            No stock movements recorded.
                          </td>
                        </tr>
                      ) : (
                        snapshot.recentMovements.slice(0, 50).map((m: any) => (
                          <tr key={m.id}>
                            <td className="py-2 pr-2 font-mono text-[10.5px] text-[var(--admin-text-muted)]">
                              {String(m.date || '').slice(0, 10)}
                            </td>
                            <td className="py-2 px-2 font-semibold text-[var(--admin-text)]">{m.type}</td>
                            <td className="py-2 px-2">{m.productName}</td>
                            <td className="py-2 px-2 text-[var(--admin-text-muted)]">{m.warehouseName || '—'}</td>
                            <td className={`py-2 px-2 text-right font-mono font-bold ${Number(m.quantityChange) >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                              {Number(m.quantityChange) >= 0 ? `+${m.quantityChange}` : m.quantityChange}
                            </td>
                            <td className="py-2 pl-2 text-[11px] text-[var(--admin-text-muted)]">
                              {m.referenceId ? `${m.referenceId} · ` : ''}
                              {m.note || ''}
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

          {/* TAB 4: FINANCIAL, SALES, VALUATION, ABC, MARGINS & RETURNS (#8, #9, #16, #17, #18) */}
          {activeTab === 'finance' && (
            <AllProductAnalysisFinancialTab
              snapshot={snapshot}
              abcMetric={filters.abcMetric || 'salesValue'}
              abcA={filters.abcA || 80}
              abcB={filters.abcB || 95}
              onChangeAbc={(metric, a, b) => setFilters((f) => ({ ...f, abcMetric: metric, abcA: a, abcB: b }))}
              onSelectProduct={(p) => setSelectedProduct(p)}
            />
          )}

          {/* TAB 5: RECONCILIATION, STOCK COUNT & AUDIT TRAIL (#12, #19, #20) */}
          {activeTab === 'operations' && (
            <AllProductAnalysisOperationsTab
              snapshot={snapshot}
              onRefresh={() => void loadSnapshot()}
              onNotify={onNotify}
            />
          )}
        </>
      ) : (
        <div className="p-6 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center gap-3 text-[var(--admin-text-muted)]">
          <ShieldAlert className="w-5 h-5 text-amber-500" />
          <span>Unable to load Product Analysis snapshot. Verify admin session & permissions.</span>
        </div>
      )}

      {/* Central Product 360 Drawer */}
      <AllProductAnalysisCentralDrawer
        product={selectedProduct}
        locations={snapshot?.locations || []}
        permissions={
          snapshot?.permissions || {
            canViewCost: false,
            canViewProfit: false,
            canManageLinks: false,
            canManageReconciliation: false,
          }
        }
        onClose={() => setSelectedProduct(null)}
        onRefresh={() => void loadSnapshot()}
        onNotify={onNotify}
      />

      {/* Global Threshold & Alert Configuration Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveGlobalSettings}
            className="w-full max-w-lg rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#DB2777]" />
                <span>Product Analysis Thresholds & Alert Defaults</span>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="p-1 rounded border border-[var(--admin-border)] text-[var(--admin-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['defaultMinStock', 'Default Min Stock'],
                ['defaultMaxStock', 'Default Max Stock'],
                ['defaultReorderPoint', 'Default Reorder Point'],
                ['defaultLeadTimeDays', 'Default Lead Time (Days)'],
                ['fastMovingUnitsPer30d', 'Fast Moving (Units / 30d)'],
                ['slowMovingDays', 'Slow Moving (No Sale Days)'],
                ['nonMovingDays', 'Non-Moving (No Sale Days)'],
                ['expiryWarningDays', 'Skincare Expiry Warning (Days)'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">{label}</label>
                  <input
                    type="number"
                    min={1}
                    value={(settingsDraft as any)[key]}
                    onChange={(e) =>
                      setSettingsDraft((d) => ({ ...d, [key]: Math.max(1, Number(e.target.value) || 1) }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)]"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingSettings}
                className="px-4 py-1.5 rounded-lg bg-[#0F2342] text-white keep-white font-bold cursor-pointer disabled:opacity-50"
              >
                {savingSettings ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
