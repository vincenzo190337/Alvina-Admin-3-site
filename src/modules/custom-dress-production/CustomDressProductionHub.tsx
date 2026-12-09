import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calculator,
  ChartNoAxesCombined,
  ClipboardCheck,
  ContactRound,
  Factory,
  PackageCheck,
  Receipt,
  RefreshCw,
  Scissors,
  Settings2,
  Shirt,
  ShieldAlert,
  UserRoundCog,
  Users,
} from 'lucide-react';
import type {
  BankMfsAccount,
  CourierService,
  CustomDressStateBundle,
  SystemConfig,
} from '../../types';
import {
  CUSTOM_DRESS_PAGES,
  type CustomDressIconKey,
  type CustomDressPageId,
  resolveCustomDressInitialTab,
} from '../../app/customDressNavigation';
import { customDressApi } from '../../services/api/customDressApi';
import { permissionService } from '../../services/permissions/permissionsService';
import { OrderBookPage } from './pages/OrderBookPage';
import { DesignCatalogPage } from './pages/DesignCatalogPage';
import { ProductionPage } from './pages/ProductionPage';
import { KarigorManagementPage } from './pages/KarigorManagementPage';
import { TailoringPage } from './pages/TailoringPage';
import { TailorManagementPage } from './pages/TailorManagementPage';
import { QualityCheckPage } from './pages/QualityCheckPage';
import { ReadyToShipPage } from './pages/ReadyToShipPage';
import { CustomerLookupPage } from './pages/CustomerLookupPage';
import { AutomaticBillingPage } from './pages/AutomaticBillingPage';
import { ProductionCostsPage } from './pages/ProductionCostsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

interface CustomDressProductionHubProps {
  initialPageId: string;
  couriers: CourierService[];
  bankMfsAccounts: BankMfsAccount[];
  config: SystemConfig;
  userRole: string;
  staffGrantedPermissions?: string[];
  onRefreshServerState?: () => Promise<void> | void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

const ICON_COMPONENTS: Record<CustomDressIconKey, React.ComponentType<{ className?: string }>> = {
  'book-open': BookOpen,
  shirt: Shirt,
  factory: Factory,
  users: Users,
  scissors: Scissors,
  'user-round-cog': UserRoundCog,
  'clipboard-check': ClipboardCheck,
  'package-check': PackageCheck,
  'contact-round': ContactRound,
  receipt: Receipt,
  calculator: Calculator,
  'chart-no-axes-combined': ChartNoAxesCombined,
  'settings-2': Settings2,
};

export const CustomDressProductionHub: React.FC<CustomDressProductionHubProps> = ({
  initialPageId,
  couriers,
  bankMfsAccounts,
  config,
  userRole,
  staffGrantedPermissions,
  onRefreshServerState,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<CustomDressPageId>(() =>
    resolveCustomDressInitialTab(initialPageId)
  );
  const [focusOrderId, setFocusOrderId] = useState<string | undefined>(undefined);
  const [state, setState] = useState<CustomDressStateBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialPageId && initialPageId !== 'custom_dress_production') {
      setActiveTab(resolveCustomDressInitialTab(initialPageId));
    }
  }, [initialPageId]);

  const permittedPages = useMemo(
    () =>
      CUSTOM_DRESS_PAGES.filter((page) =>
        permissionService.hasCustomDressPagePermission(userRole, page.id, staffGrantedPermissions)
      ),
    [userRole, staffGrantedPermissions]
  );

  useEffect(() => {
    if (permittedPages.length > 0 && !permittedPages.some((p) => p.id === activeTab)) {
      setActiveTab(permittedPages[0].id);
    }
  }, [permittedPages, activeTab]);

  const loadState = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const data = await customDressApi.fetchState();
      setState(data.state);
    } catch (err: any) {
      const message = err?.message || 'Failed to load Custom Dress Production data.';
      setError(message);
      if (!silent) {
        onNotify?.('error', message);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void loadState(false);
  }, [loadState]);

  const handleNavigateTab = useCallback((tab: CustomDressPageId, targetOrderId?: string) => {
    setFocusOrderId(targetOrderId);
    setActiveTab(tab);
  }, []);

  const handleStateUpdated = useCallback((next: CustomDressStateBundle) => {
    setState(next);
  }, []);

  const deliveryFees = useMemo(
    () => ({
      dhakaFee: Number(config.dhakaFee || 80),
      subDhakaFee: Number(config.subDhakaFee || 100),
      outsideFee: Number(config.outsideFee || 150),
    }),
    [config.dhakaFee, config.subDhakaFee, config.outsideFee]
  );

  // Live queue counters for the 13 flat 1-click navigation items
  const badgeCounts = useMemo<Partial<Record<CustomDressPageId, number>>>(() => {
    if (!state) return {};
    const activeOrders = state.orders.filter((o) => o.status !== 'Cancelled');
    const pendingProductionQty = activeOrders.reduce(
      (sum, o) =>
        sum +
        o.items.reduce(
          (iSum, i) => iSum + Math.max(0, i.quantity - i.karigorReceivedQty),
          0
        ),
      0
    );
    const pendingTailorQty = activeOrders.reduce(
      (sum, o) =>
        sum +
        o.items.reduce(
          (iSum, i) => iSum + Math.max(0, i.karigorReceivedQty - i.tailorReceivedQty),
          0
        ),
      0
    );
    const pendingQcQty = activeOrders.reduce(
      (sum, o) =>
        sum +
        o.items.reduce(
          (iSum, i) => iSum + Math.max(0, i.tailorReceivedQty - i.qcApprovedQty),
          0
        ),
      0
    );
    const pendingBillingOrders = activeOrders.filter((o) =>
      o.items.some((i) => i.qcApprovedQty > i.invoicedQty)
    ).length;
    const readyToShipCount = activeOrders.filter(
      (o) => Boolean(o.latestInvoiceId) && o.courierStatus === 'Not Booked'
    ).length;

    return {
      cdp_order_book: activeOrders.length,
      cdp_design_catalog: state.designs.filter((d) => d.isActive && !d.isArchived).length,
      cdp_production: pendingProductionQty,
      cdp_tailoring: pendingTailorQty,
      cdp_quality_check: pendingQcQty,
      cdp_automatic_billing: pendingBillingOrders,
      cdp_ready_to_ship: readyToShipCount,
    };
  }, [state]);

  if (permittedPages.length === 0) {
    return (
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-8 text-center">
        <ShieldAlert className="w-8 h-8 mx-auto mb-3 text-rose-500" />
        <h3 className="text-base font-bold text-[var(--admin-text)]">Access Restricted</h3>
        <p className="text-xs text-[var(--admin-text-muted)] mt-1">
          You do not have permission to view Custom Dress Production pages.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header + Strictly Flat 13-Page 1-Click Navigation Bar (NO nested submenus, NO dropdowns) */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Scissors className="w-4 h-4 text-pink-600" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
                Orders → Custom Dress Production
              </span>
            </div>
            <h1 className="text-lg font-extrabold text-[var(--admin-text)] mt-0.5">
              {isBn ? 'কাস্টম ড্রেস প্রোডাকশন সিস্টেম' : 'Custom Dress Production Management'}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {focusOrderId && (
              <button
                type="button"
                onClick={() => setFocusOrderId(undefined)}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                Clear Order Filter
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadState(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {/* Exact 13 Flat Pages — Same Level, 1-Click Direct Navigation */}
        <nav
          aria-label="Custom Dress Production Pages"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 border-t border-[var(--admin-border)] custom-scrollbar"
        >
          {permittedPages.map((item) => {
            const IconComp = ICON_COMPONENTS[item.iconKey];
            const isActive = activeTab === item.id;
            const count = badgeCounts[item.id];
            return (
              <button
                key={item.id}
                type="button"
                data-cdp-page={item.id}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  setActiveTab(item.id);
                }}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                    : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] border-transparent'
                }`}
              >
                <IconComp className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">{isBn ? item.titleBn : item.titleEn}</span>
                {typeof count === 'number' && count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--admin-surface)] text-[var(--admin-text)] border border-[var(--admin-border)]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Loading / Error State */}
      {loading && !state ? (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-12 text-center text-xs text-[var(--admin-text-muted)]">
          Loading Custom Dress Production workspace...
        </div>
      ) : error && !state ? (
        <div className="bg-[var(--admin-surface)] border border-rose-300 dark:border-rose-900 rounded-2xl p-6 text-center space-y-3">
          <p className="text-xs font-semibold text-rose-600">{error}</p>
          <button
            type="button"
            onClick={() => void loadState(false)}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-semibold cursor-pointer"
          >
            Retry Load
          </button>
        </div>
      ) : state ? (
        <div>
          {activeTab === 'cdp_order_book' && (
            <OrderBookPage
              state={state}
              userRole={userRole}
              staffGrantedPermissions={staffGrantedPermissions}
              onStateUpdated={handleStateUpdated}
              onNavigateTab={handleNavigateTab}
              onNotify={onNotify}
            />
          )}
          {activeTab === 'cdp_design_catalog' && (
            <DesignCatalogPage
              state={state}
              userRole={userRole}
              staffGrantedPermissions={staffGrantedPermissions}
              onStateUpdated={handleStateUpdated}
              onNotify={onNotify}
            />
          )}
          {activeTab === 'cdp_production' && (
            <ProductionPage
              state={state}
              focusOrderId={focusOrderId}
              userRole={userRole}
              staffGrantedPermissions={staffGrantedPermissions}
              onStateUpdated={handleStateUpdated}
              onNavigateTab={handleNavigateTab}
              onNotify={onNotify}
            />
          )}
          {activeTab === 'cdp_karigors' && (
            <KarigorManagementPage
              state={state}
              bankMfsAccounts={bankMfsAccounts}
              userRole={userRole}
              staffGrantedPermissions={staffGrantedPermissions}
              onStateUpdated={handleStateUpdated}
              onSyncFinances={onRefreshServerState}
              onNotify={onNotify}
            />
          )}
          {activeTab === 'cdp_tailoring' && (
            <TailoringPage
              state={state}
              focusOrderId={focusOrderId}
              userRole={userRole}
              staffGrantedPermissions={staffGrantedPermissions}
              onStateUpdated={handleStateUpdated}
              onNavigateTab={handleNavigateTab}
              onNotify={onNotify}
            />
          )}
          {activeTab === 'cdp_tailors' && (
            <TailorManagementPage
              state={state}
              bankMfsAccounts={bankMfsAccounts}
              userRole={userRole}
              staffGrantedPermissions={staffGrantedPermissions}
              onStateUpdated={handleStateUpdated}
              onSyncFinances={onRefreshServerState}
              onNotify={onNotify}
            />
          )}
          {activeTab === 'cdp_quality_check' && (
            <QualityCheckPage
              state={state}
              focusOrderId={focusOrderId}
              userRole={userRole}
              staffGrantedPermissions={staffGrantedPermissions}
              onStateUpdated={handleStateUpdated}
              onNavigateTab={handleNavigateTab}
              onNotify={onNotify}
            />
          )}
          {activeTab === 'cdp_ready_to_ship' && (
            <ReadyToShipPage
              state={state}
              couriers={couriers}
              userRole={userRole}
              staffGrantedPermissions={staffGrantedPermissions}
              onStateUpdated={handleStateUpdated}
              onSyncOrders={onRefreshServerState}
              onNavigateTab={handleNavigateTab}
              onNotify={onNotify}
            />
          )}
          {activeTab === 'cdp_customer_lookup' && (
            <CustomerLookupPage
              state={state}
              focusOrderId={focusOrderId}
              userRole={userRole}
              staffGrantedPermissions={staffGrantedPermissions}
              onStateUpdated={handleStateUpdated}
              onNavigateTab={handleNavigateTab}
              onNotify={onNotify}
            />
          )}
          {activeTab === 'cdp_automatic_billing' && (
            <AutomaticBillingPage
              state={state}
              focusOrderId={focusOrderId}
              deliveryFees={deliveryFees}
              userRole={userRole}
              staffGrantedPermissions={staffGrantedPermissions}
              onStateUpdated={handleStateUpdated}
              onSyncOrders={onRefreshServerState}
              onNavigateTab={handleNavigateTab}
              onNotify={onNotify}
            />
          )}
          {activeTab === 'cdp_production_costs' && (
            <ProductionCostsPage
              state={state}
              onStateUpdated={handleStateUpdated}
              onNotify={onNotify}
            />
          )}
          {activeTab === 'cdp_reports' && <ReportsPage state={state} />}
          {activeTab === 'cdp_settings' && (
            <SettingsPage
              state={state}
              userRole={userRole}
              staffGrantedPermissions={staffGrantedPermissions}
              onStateUpdated={handleStateUpdated}
              onNotify={onNotify}
            />
          )}
        </div>
      ) : null}
    </div>
  );
};
