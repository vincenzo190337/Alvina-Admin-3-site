import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarCheck,
  CheckCircle2,
  Database,
  Layers,
  PauseCircle,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Users,
  Warehouse,
} from 'lucide-react';
import { integrationsApi } from '../../services/api/integrationsService';
import type {
  BeautyBooking,
  CrmCustomer,
  Order,
  Product,
  StoreSyncConfig,
  StoreSyncDataType,
  StoreSyncFailedRecord,
  StoreSyncJob,
  StoreSyncRule,
} from '../../types';
import {
  IntegrationPageHeader,
  PaginationBar,
  StatusBadge,
} from './IntegrationUiShared';

interface StoreSyncViewProps {
  products: Product[];
  orders: Order[];
  customers: CrmCustomer[];
  beautyBookings?: BeautyBooking[];
  initialTab?: string;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

type SyncTab = 'overview' | 'catalog_stock' | 'orders_customers' | 'beauty_parlour' | 'rules' | 'history' | 'failed';

export const StoreSyncView: React.FC<StoreSyncViewProps> = ({
  products,
  orders,
  customers,
  beautyBookings = [],
  initialTab,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<SyncTab>(initialTab === 'history' ? 'history' : 'overview');
  const [config, setConfig] = useState<StoreSyncConfig | null>(null);
  const [rules, setRules] = useState<StoreSyncRule[]>([]);
  const [jobs, setJobs] = useState<StoreSyncJob[]>([]);
  const [failedRecords, setFailedRecords] = useState<StoreSyncFailedRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  // Sync Trigger Controls
  const [selectedSection, setSelectedSection] = useState<'All' | 'Dress' | 'Skincare' | 'Beauty Parlour'>('All');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [selectedFailedIds, setSelectedFailedIds] = useState<string[]>([]);

  // History Filters & Pagination
  const [historyStatus, setHistoryStatus] = useState('All');
  const [historyType, setHistoryType] = useState('All');
  const [historyPage, setHistoryPage] = useState(1);

  const loadSync = useCallback(async () => {
    setLoading(true);
    const res = await integrationsApi.getStoreSync();
    if (res.ok && res.data) {
      setConfig(res.data.config);
      setRules(res.data.rules || []);
      setJobs(res.data.jobs || []);
      setFailedRecords(res.data.failedRecords || []);
    } else if (res.error) {
      onNotify?.('error', res.error);
    }
    setLoading(false);
  }, [onNotify]);

  useEffect(() => {
    loadSync();
  }, [loadSync]);

  const getProductSection = (p: Product): 'Dress' | 'Skincare' =>
    p.productDivision === 'Skincare' || p.mainDepartment === 'Skincare' || p.mainDepartment === 'Makeup & Beauty' || p.mainDepartment === 'Hair & Personal Care'
      ? 'Skincare'
      : 'Dress';

  const getOrderSection = useCallback((o: Order): 'Dress' | 'Skincare' => {
    const firstPid = o.items?.[0]?.productId;
    if (firstPid) {
      const matched = products.find((p) => p.id === firstPid);
      if (matched) return getProductSection(matched);
    }
    const itemsText = (o.items || []).map((i) => i.name.toLowerCase()).join(' ');
    if (itemsText.includes('serum') || itemsText.includes('cream') || itemsText.includes('cleanser') || itemsText.includes('skincare')) {
      return 'Skincare';
    }
    return 'Dress';
  }, [products]);

  // Real DB breakdown
  const stats = useMemo(() => {
    const activeOrders = orders.filter((o) => !o.deletedAt);
    const dressProducts = products.filter((p) => getProductSection(p) === 'Dress');
    const skincareProducts = products.filter((p) => getProductSection(p) === 'Skincare');
    const categoriesCount = new Set(products.map((p) => p.category).filter(Boolean)).size;
    const totalStockUnits = products.reduce((s, p) => s + Math.max(0, Number(p.stock || 0)), 0);
    const reservedUnits = activeOrders
      .filter((o) => ['Pending', 'Confirmed', 'Processing', 'Hold'].includes(o.status))
      .reduce((s, o) => s + (o.items || []).reduce((k, i) => k + Number(i.qty || 1), 0), 0);
    const unresolvedFailed = failedRecords.filter((f) => f.retryStatus !== 'Resolved').length;
    const lastJob = jobs[0];

    return {
      totalProducts: products.length,
      dressProducts: dressProducts.length,
      skincareProducts: skincareProducts.length,
      categoriesCount,
      totalStockUnits,
      reservedUnits,
      availableUnits: Math.max(0, totalStockUnits - reservedUnits),
      totalOrders: activeOrders.length,
      dressOrders: activeOrders.filter((o) => getOrderSection(o) === 'Dress').length,
      skincareOrders: activeOrders.filter((o) => getOrderSection(o) === 'Skincare').length,
      totalCustomers: customers.length,
      totalBookings: beautyBookings.length,
      unresolvedFailed,
      lastJob,
    };
  }, [products, orders, customers, beautyBookings, failedRecords, jobs, getOrderSection]);

  const handleRunSync = async (syncType: StoreSyncDataType, customSection?: string) => {
    setBusy(`sync-${syncType}`);
    const sec = customSection || selectedSection;
    const res = await integrationsApi.runStoreSync({
      syncType,
      businessSection: sec,
      categoryFilter: categoryFilter.trim() || undefined,
      selectedProductIds: selectedProductIds.length > 0 ? selectedProductIds : undefined,
      source: 'Manual Trigger',
    });
    setBusy(null);
    if (res.ok && res.data?.job) {
      const j = res.data.job;
      onNotify?.(
        j.failedCount > 0 ? 'warning' : 'success',
        `${syncType} sync (${sec}) finished: ${j.updatedCount} synced, ${j.skippedCount} skipped, ${j.failedCount} failed.`
      );
      await loadSync();
    } else {
      onNotify?.('error', res.error || `Failed to run ${syncType} sync.`);
    }
  };

  const handleTogglePause = async () => {
    if (!config) return;
    setBusy('pause');
    const nextPaused = !config.paused;
    const res = await integrationsApi.saveStoreSyncConfig({ paused: nextPaused });
    setBusy(null);
    if (res.ok) {
      onNotify?.('info', nextPaused ? 'Auto Store Sync paused.' : 'Auto Store Sync resumed.');
      await loadSync();
    } else {
      onNotify?.('error', res.error || 'Failed to update sync pause state.');
    }
  };

  const handleSaveAutoConfig = async () => {
    if (!config) return;
    setBusy('save-cfg');
    const res = await integrationsApi.saveStoreSyncConfig(config);
    setBusy(null);
    if (res.ok) {
      onNotify?.('success', 'Store Sync schedule and preferences saved.');
      await loadSync();
    } else {
      onNotify?.('error', res.error || 'Failed to save Store Sync configuration.');
    }
  };

  const handleSaveRule = async (rule: StoreSyncRule) => {
    setBusy('save-rule');
    const res = await integrationsApi.saveStoreSyncRule(rule);
    setBusy(null);
    if (res.ok) {
      onNotify?.('success', 'Sync conflict & validation rules updated.');
      await loadSync();
    } else {
      onNotify?.('error', res.error || 'Failed to save sync rules.');
    }
  };

  const handleRetryFailed = async (ids?: string[], retryAll = false) => {
    setBusy('retry');
    const res = await integrationsApi.retryFailedSync({ failedIds: ids, retryAll });
    setBusy(null);
    if (res.ok) {
      onNotify?.('success', `Re-queued and resolved ${res.data?.retriedCount || 0} failed record(s).`);
      setSelectedFailedIds([]);
      await loadSync();
    } else {
      onNotify?.('error', res.error || 'Retry failed.');
    }
  };

  const primaryRule = rules[0];

  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      if (historyStatus !== 'All' && j.status !== historyStatus) return false;
      if (historyType !== 'All' && j.syncType !== historyType) return false;
      return true;
    });
  }, [jobs, historyStatus, historyType]);

  const pagedJobs = filteredJobs.slice((historyPage - 1) * 10, historyPage * 10);

  return (
    <div className="space-y-6 pb-10">
      <IntegrationPageHeader
        title="Store Sync"
        subtitle="Synchronize Products (Dress & Skincare), Categories, Prices, Atomic Stock, Ecommerce Orders, CRM Customers & separated Beauty Parlour Bookings across the unified ALVINA website."
        badges={
          <>
            <StatusBadge status={config?.paused ? 'Paused' : 'Active'} size="sm" />
            <StatusBadge status={config?.autoSyncEnabled ? `Auto: ${config.frequency}` : 'Manual Only'} size="sm" />
            {stats.lastJob && <StatusBadge status={stats.lastJob.status} size="sm" />}
          </>
        }
        actions={
          <>
            <button
              type="button"
              onClick={loadSync}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={handleTogglePause}
              disabled={busy === 'pause'}
              className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {config?.paused ? <Play className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
              {config?.paused ? 'Resume Sync' : 'Pause Sync'}
            </button>
            <button
              type="button"
              onClick={() => handleRunSync('All')}
              disabled={Boolean(busy)}
              className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" /> {busy === 'sync-All' ? 'Syncing All...' : 'Sync All Now'}
            </button>
          </>
        }
      />

      {/* 10 Sync Overview KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Synced Products', value: stats.totalProducts, sub: `${stats.dressProducts} Dress · ${stats.skincareProducts} Skincare` },
          { label: 'Synced Categories', value: stats.categoriesCount, sub: 'Active catalog groups' },
          { label: 'Available / Total Stock', value: `${stats.availableUnits} / ${stats.totalStockUnits}`, sub: `${stats.reservedUnits} reserved in open orders` },
          { label: 'Synced Orders', value: stats.totalOrders, sub: `${stats.dressOrders} Dress · ${stats.skincareOrders} Skincare` },
          { label: 'Synced Customers', value: stats.totalCustomers, sub: 'Deduplicated CRM records' },
          { label: 'Beauty Parlour Bookings', value: stats.totalBookings, sub: 'Separated from ecommerce orders' },
          { label: 'Pending Sync Items', value: jobs.filter((j) => j.status === 'Pending' || j.status === 'Processing').length, sub: 'In active queue' },
          { label: 'Failed Sync Items', value: stats.unresolvedFailed, sub: 'Pending manual retry' },
          { label: 'Sync Success Rate', value: jobs.length > 0 ? `${Math.round((jobs.filter((j) => j.status === 'Success').length / jobs.length) * 100)}%` : '100%', sub: `${jobs.length} total job(s)` },
          { label: 'Last Sync Time', value: config?.lastSyncAt ? new Date(config.lastSyncAt).toLocaleTimeString() : 'Never', sub: config?.lastSyncAt ? new Date(config.lastSyncAt).toLocaleDateString() : 'Run manual or auto sync' },
        ].map((k) => (
          <div key={k.label} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-3.5">
            <div className="text-[11px] font-medium text-[var(--admin-text-muted)]">{k.label}</div>
            <div className="text-lg font-bold text-[var(--admin-text)] tabular-nums mt-0.5 truncate">{k.value}</div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 truncate">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Internal Section Navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Manual Triggers & Schedule', icon: RefreshCw },
          { id: 'catalog_stock', label: 'Products, Prices & Stock', icon: Warehouse },
          { id: 'orders_customers', label: 'Orders & Customers', icon: ShoppingBag },
          { id: 'beauty_parlour', label: 'Beauty Parlour Sync', icon: Sparkles },
          { id: 'rules', label: 'Sync Rules & Atomic Guard', icon: ShieldCheck },
          { id: 'history', label: `Sync History (${jobs.length})`, icon: Database },
          { id: 'failed', label: `Failed Records (${stats.unresolvedFailed})`, icon: AlertTriangle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as SyncTab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer ${
                activeTab === t.id
                  ? 'keep-white bg-[#831843] text-white border-[#831843]'
                  : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Manual Sync Triggers */}
          <div className="lg:col-span-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">Manual Sync Triggers</h2>
                <p className="text-xs text-[var(--admin-text-muted)]">Execute real database validation &amp; storefront reconciliation by scope.</p>
              </div>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value as any)}
                className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold"
              >
                <option value="All">All Sections (Dress, Skincare, Beauty)</option>
                <option value="Dress">Dress Only</option>
                <option value="Skincare">Skincare Only</option>
                <option value="Beauty Parlour">Beauty Parlour Only</option>
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  { type: 'Products', label: 'Sync Products', icon: ShoppingBag },
                  { type: 'Categories', label: 'Sync Categories', icon: Layers },
                  { type: 'Prices', label: 'Sync Prices', icon: Tag },
                  { type: 'Stock', label: 'Sync Stock', icon: Warehouse },
                  { type: 'Orders', label: 'Sync Orders', icon: ArrowLeftRight },
                  { type: 'Customers', label: 'Sync Customers', icon: Users },
                  { type: 'Beauty Services', label: 'Beauty Services', icon: Sparkles },
                  { type: 'Beauty Bookings', label: 'Beauty Bookings', icon: CalendarCheck },
                ] as const
              ).map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.type}
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => handleRunSync(btn.type)}
                    className="p-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:border-[#831843]/50 text-left space-y-1 cursor-pointer disabled:opacity-60"
                  >
                    <Icon className="w-4 h-4 text-[#831843]" />
                    <div className="text-xs font-bold">{busy === `sync-${btn.type}` ? 'Syncing...' : btn.label}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">Scope: {selectedSection}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Auto Sync Schedule */}
          {config && (
            <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-bold">Auto Sync Scheduler</h2>
              <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer">
                <span>Enable Auto Sync</span>
                <input
                  type="checkbox"
                  checked={config.autoSyncEnabled}
                  onChange={(e) => setConfig({ ...config, autoSyncEnabled: e.target.checked })}
                  className="accent-[#831843]"
                />
              </label>
              <div>
                <label className="text-[11px] font-semibold block mb-1">Sync Frequency</label>
                <select
                  value={config.frequency}
                  onChange={(e) => setConfig({ ...config, frequency: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                >
                  <option value="5m">Every 5 Minutes</option>
                  <option value="15m">Every 15 Minutes</option>
                  <option value="30m">Every 30 Minutes</option>
                  <option value="hourly">Hourly</option>
                  <option value="daily">Daily</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">Default Sync Direction</label>
                <select
                  value={config.direction}
                  onChange={(e) => setConfig({ ...config, direction: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                >
                  <option value="Two-Way">Two-Way</option>
                  <option value="ERP to Website">ERP to Website</option>
                  <option value="Website to ERP">Website to ERP</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleSaveAutoConfig}
                disabled={busy === 'save-cfg'}
                className="keep-white w-full py-2.5 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save Schedule Settings
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'catalog_stock' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold">Dress &amp; Skincare Product &amp; Atomic Stock Sync</h2>
              <p className="text-xs text-[var(--admin-text-muted)]">
                Only Dress &amp; Skincare physical products sync here. Beauty Parlour Services remain strictly isolated in the Beauty Parlour module.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="Filter by Category..."
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              />
              <button
                type="button"
                onClick={() => handleRunSync('Products')}
                className="keep-white px-3.5 py-1.5 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer"
              >
                Sync {selectedProductIds.length > 0 ? `Selected (${selectedProductIds.length})` : 'Filtered Catalog'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-2">
                    <input
                      type="checkbox"
                      checked={selectedProductIds.length > 0 && selectedProductIds.length === products.slice(0, 20).length}
                      onChange={(e) => setSelectedProductIds(e.target.checked ? products.slice(0, 20).map((p) => p.id) : [])}
                    />
                  </th>
                  <th className="py-2 pr-3">Product</th>
                  <th className="py-2 pr-3">Section</th>
                  <th className="py-2 pr-3">SKU</th>
                  <th className="py-2 pr-3">Price</th>
                  <th className="py-2 pr-3">Central Stock</th>
                  <th className="py-2 pr-3">Website Visible</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {products
                  .filter((p) => !categoryFilter || String(p.category || '').toLowerCase().includes(categoryFilter.toLowerCase()))
                  .slice(0, 25)
                  .map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-2">
                        <input
                          type="checkbox"
                          checked={selectedProductIds.includes(p.id)}
                          onChange={(e) =>
                            setSelectedProductIds((prev) => (e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)))
                          }
                        />
                      </td>
                      <td className="py-2.5 pr-3 font-semibold">{p.name}</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={getProductSection(p)} /></td>
                      <td className="py-2.5 pr-3 font-mono">{p.sku}</td>
                      <td className="py-2.5 pr-3 tabular-nums">৳{Number(p.price || 0).toLocaleString()}</td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums">{Number(p.stock || 0)}</td>
                      <td className="py-2.5 pr-3">{p.showOnWebsite !== false ? 'Visible' : 'Hidden'}</td>
                      <td className="py-2.5"><StatusBadge status={p.stock > 0 ? 'Active' : 'Failed'} /></td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'orders_customers' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Order Sync &amp; Preservation Guarantee</h2>
              <button
                type="button"
                onClick={() => handleRunSync('Orders')}
                className="keep-white px-3 py-1.5 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer"
              >
                Reconcile Orders
              </button>
            </div>
            <p className="text-xs text-[var(--admin-text-muted)]">
              Order sync preserves Order ID, Payment Status, Courier Tracking, Customer Data, and Order Source across Dress ({stats.dressOrders}) and Skincare ({stats.skincareOrders}) orders without overwriting or creating duplicates.
            </p>
            <div className="space-y-2">
              {orders.filter((o) => !o.deletedAt).slice(0, 6).map((o) => (
                <div key={o.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs">
                  <div>
                    <div className="font-semibold">{o.orderNumber || `ORD-${o.id}`} · {o.customer}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{getOrderSection(o)} · {o.source} · ৳{Number(o.total || 0).toLocaleString()}</div>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Customer Sync &amp; CRM Deduplication</h2>
              <button
                type="button"
                onClick={() => handleRunSync('Customers')}
                className="keep-white px-3 py-1.5 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer"
              >
                Sync Customers
              </button>
            </div>
            <p className="text-xs text-[var(--admin-text-muted)]">
              Matches customers safely by normalized mobile number to prevent duplicate CRM entries while linking multi-section purchase &amp; booking history.
            </p>
            <div className="space-y-2">
              {customers.slice(0, 6).map((c) => (
                <div key={c.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs">
                  <div>
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{c.phone} · Orders: {c.totalOrders}</div>
                  </div>
                  <StatusBadge status={c.status || 'Active'} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'beauty_parlour' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold">Beauty Parlour Sync (Separated Booking Engine)</h2>
              <p className="text-xs text-[var(--admin-text-muted)]">
                Beauty Parlour services, packages, specialists, branches, and time-slot bookings sync independently from Dress &amp; Skincare product orders with double-booking slot protection.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleRunSync('Beauty Services', 'Beauty Parlour')}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold cursor-pointer"
              >
                Sync Services
              </button>
              <button
                type="button"
                onClick={() => handleRunSync('Beauty Bookings', 'Beauty Parlour')}
                className="keep-white px-3.5 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer"
              >
                Validate &amp; Sync Bookings
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-3">Booking #</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Date &amp; Slot</th>
                  <th className="py-2 pr-3">Total Fee</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {beautyBookings.length === 0 ? (
                  <tr><td colSpan={5} className="py-6 text-center text-[var(--admin-text-muted)]">No Beauty Parlour bookings found yet.</td></tr>
                ) : (
                  beautyBookings.slice(0, 15).map((bk) => (
                    <tr key={bk.id}>
                      <td className="py-2.5 pr-3 font-mono">{bk.bookingNumber || bk.id}</td>
                      <td className="py-2.5 pr-3 font-semibold">{bk.customerName}</td>
                      <td className="py-2.5 pr-3">{bk.date} {bk.startTime}</td>
                      <td className="py-2.5 pr-3 tabular-nums">৳{Number(bk.totalAmount || 0).toLocaleString()}</td>
                      <td className="py-2.5"><StatusBadge status={bk.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'rules' && primaryRule && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">{primaryRule.name}</h2>
            <button
              type="button"
              onClick={() => handleSaveRule(primaryRule)}
              disabled={busy === 'save-rule'}
              className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Save Sync Rules
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="text-[11px] font-semibold block mb-1">Conflict Resolution Strategy</label>
              <select
                value={primaryRule.conflictResolution}
                onChange={(e) => setRules([{ ...primaryRule, conflictResolution: e.target.value as any }, ...rules.slice(1)])}
                className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              >
                <option value="ERP Wins">ERP Wins (Recommended)</option>
                <option value="Website Wins">Website Wins</option>
                <option value="Latest Timestamp Wins">Latest Timestamp Wins</option>
                <option value="Manual Review">Manual Review</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold block mb-1">Stock Reservation Hold (min)</label>
              <input
                type="number"
                value={primaryRule.stockReservationMinutes}
                onChange={(e) => setRules([{ ...primaryRule, stockReservationMinutes: Number(e.target.value) }, ...rules.slice(1)])}
                className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold block mb-1">Retry Attempts</label>
              <input
                type="number"
                min={0}
                max={5}
                value={primaryRule.retryAttempts}
                onChange={(e) => setRules([{ ...primaryRule, retryAttempts: Number(e.target.value) }, ...rules.slice(1)])}
                className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[
              ['duplicatePrevention', 'Prevent Duplicate Orders & Customers'],
              ['preventOversellingAtomicStock', 'Prevent Overselling with Atomic Stock'],
              ['keepBeautyBookingsSeparate', 'Keep Beauty Bookings Separate from Orders'],
              ['preventDoubleBooking', 'Prevent Beauty Parlour Double-Booking'],
              ['dataValidationStrict', 'Strict Schema & Price Validation'],
              ['autoSyncRule', 'Enable Automated Rule Enforcement'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between p-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-medium cursor-pointer">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean((primaryRule as any)[key])}
                  onChange={(e) => setRules([{ ...primaryRule, [key]: e.target.checked }, ...rules.slice(1)])}
                  className="accent-[#831843]"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            <select
              value={historyType}
              onChange={(e) => { setHistoryType(e.target.value); setHistoryPage(1); }}
              className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
            >
              <option value="All">All Sync Types</option>
              {['Products', 'Categories', 'Prices', 'Stock', 'Orders', 'Customers', 'Beauty Services', 'Beauty Bookings'].map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <select
              value={historyStatus}
              onChange={(e) => { setHistoryStatus(e.target.value); setHistoryPage(1); }}
              className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
            >
              <option value="All">All Statuses</option>
              <option value="Success">Success</option>
              <option value="Failed">Failed</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-3">Job ID</th>
                  <th className="py-2 pr-3">Sync Type</th>
                  <th className="py-2 pr-3">Section</th>
                  <th className="py-2 pr-3">Source</th>
                  <th className="py-2 pr-3">Records (Ok/Skip/Fail)</th>
                  <th className="py-2 pr-3">Duration</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Started At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {pagedJobs.length === 0 ? (
                  <tr><td colSpan={8} className="py-8 text-center text-[var(--admin-text-muted)]">No sync jobs recorded yet. Trigger a sync above.</td></tr>
                ) : (
                  pagedJobs.map((j) => (
                    <tr key={j.id}>
                      <td className="py-2.5 pr-3 font-mono">{j.id}</td>
                      <td className="py-2.5 pr-3 font-semibold">{j.syncType}</td>
                      <td className="py-2.5 pr-3">{j.businessSection}</td>
                      <td className="py-2.5 pr-3">{j.source}</td>
                      <td className="py-2.5 pr-3 tabular-nums">
                        {j.totalRecords} total ({j.updatedCount + j.createdCount} ok / {j.skippedCount} skip / {j.failedCount} fail)
                      </td>
                      <td className="py-2.5 pr-3 font-mono">{j.durationMs || 1} ms</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={j.status} /></td>
                      <td className="py-2.5 text-[var(--admin-text-muted)]">{new Date(j.startedAt).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar page={historyPage} pageSize={10} total={filteredJobs.length} onPageChange={setHistoryPage} />
        </div>
      )}

      {activeTab === 'failed' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Failed Sync Queue &amp; Conflict Retry</h2>
            <div className="flex gap-2">
              {selectedFailedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleRetryFailed(selectedFailedIds, false)}
                  className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold cursor-pointer"
                >
                  Retry Selected ({selectedFailedIds.length})
                </button>
              )}
              <button
                type="button"
                disabled={stats.unresolvedFailed === 0}
                onClick={() => handleRetryFailed(undefined, true)}
                className="keep-white px-3.5 py-1.5 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Retry All Failed
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-2" />
                  <th className="py-2 pr-3">Record</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Section</th>
                  <th className="py-2 pr-3">Error Reason</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {failedRecords.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[var(--admin-text-muted)]">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
                      Zero failed sync records.
                    </td>
                  </tr>
                ) : (
                  failedRecords.map((rec) => (
                    <tr key={rec.id}>
                      <td className="py-2.5 pr-2">
                        <input
                          type="checkbox"
                          disabled={rec.retryStatus === 'Resolved'}
                          checked={selectedFailedIds.includes(rec.id)}
                          onChange={(e) =>
                            setSelectedFailedIds((prev) => (e.target.checked ? [...prev, rec.id] : prev.filter((i) => i !== rec.id)))
                          }
                        />
                      </td>
                      <td className="py-2.5 pr-3 font-semibold">{rec.recordLabel}</td>
                      <td className="py-2.5 pr-3">{rec.recordType}</td>
                      <td className="py-2.5 pr-3">{rec.businessSection}</td>
                      <td className="py-2.5 pr-3 text-rose-600">{rec.errorMessage}</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={rec.retryStatus} /></td>
                      <td className="py-2.5">
                        {rec.retryStatus !== 'Resolved' && (
                          <button
                            type="button"
                            onClick={() => handleRetryFailed([rec.id], false)}
                            className="text-[#831843] font-bold hover:underline cursor-pointer"
                          >
                            Retry
                          </button>
                        )}
                      </td>
                    </tr>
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
