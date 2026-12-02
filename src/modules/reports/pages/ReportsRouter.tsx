/**
 * ALVINA ERP - REPORTS & ANALYTICS ROUTER (7-Page Architecture)
 * 1. Business Overview (reports_overview) — Combined Dress + Skincare + Beauty Parlour + Category Filter
 * 2. Sales & Orders (report_sales) — Sales Report, Order Report, POS Report (Strict Division Isolation)
 * 3. Finance (report_finance) — Profit & Loss Report, Financial Report (Strict Division Isolation)
 * 4. Products & Inventory (report_products_inventory) — Product Report, Inventory Report (Strict Stock Isolation)
 * 5. Customers & Growth (report_customers_growth) — Customer Report, Referral Report, Marketing Report, Landing Page Report
 * 6. Operations (report_operations) — Courier Report, Staff Performance Report
 * 7. Beauty Parlour (report_beauty_parlour) — Beauty Parlour Report (Isolated to Beauty Parlour)
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AttendanceEntry,
  BeautyBooking,
  BeautyBranch,
  BeautyPackage,
  BeautyService,
  BeautyServiceCategory,
  BeautySpecialist,
  BusinessCategoryScope,
  CashierSessionRecord,
  CodSettlement,
  CourierService,
  CrmCustomer,
  CustomerGroupRecord,
  CustomerImportBatch,
  CustomerReview,
  CustomerSegmentRecord,
  ExchangeRecord,
  ExpenseRecord,
  FinanceIncomeRecord,
  FinancialTransactionRecord,
  GuestCartSession,
  LandingAnalyticsEvent,
  LandingPage,
  MarketingCampaign,
  Order,
  Product,
  PromoCode,
  PurchaseOrder,
  ReferralCustomerRecord,
  ReferralOrderReward,
  RegisteredWebCustomer,
  ReturnInventoryHistoryRecord,
  ReturnRefund,
  StaffMember,
  StockAuditRecord,
  StockMovementRecord,
  WebsiteLead,
} from '../../../types';
import {
  BarChart3,
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  Package,
  Sparkles,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import { computeUnifiedCustomerRecords, exportRowsToCsv, exportRowsToXlsx } from '../../customers/utils/crmUtils';
import {
  exportReportToPdf,
  IsolatedDivision,
  ReportDateRange,
  ReportExportPayload,
} from '../utils/reportHelpers';
import { BusinessOverviewReport } from '../components/BusinessOverviewReport';
import { SalesAndOrdersReport, SalesOrdersSubPage } from '../components/SalesAndOrdersReport';
import { FinanceReport, FinanceSubPage } from '../components/FinanceReport';
import { ProductsInventoryReport, ProductsInventorySubPage } from '../components/ProductsInventoryReport';
import { CustomersGrowthReport, CustomersGrowthSubPage } from '../components/CustomersGrowthReport';
import { OperationsReport, OperationsSubPage } from '../components/OperationsReport';
import { BeautyParlourReportView } from '../components/BeautyParlourReportView';

export type CanonicalReportId =
  | 'reports_overview'
  | 'report_sales'
  | 'report_finance'
  | 'report_products_inventory'
  | 'report_customers_growth'
  | 'report_operations'
  | 'report_beauty_parlour';

interface ReportsRouterProps {
  pageId: string;
  rawPageId?: string;
  orders: Order[];
  products: Product[];
  expenses?: ExpenseRecord[];
  customers?: CrmCustomer[];
  registeredCustomers?: RegisteredWebCustomer[];
  customerGroups?: CustomerGroupRecord[];
  customerSegments?: CustomerSegmentRecord[];
  customerReviews?: CustomerReview[];
  customerImports?: CustomerImportBatch[];
  referrers?: ReferralCustomerRecord[];
  rewards?: ReferralOrderReward[];
  landings?: LandingPage[];
  landingAnalyticsEvents?: LandingAnalyticsEvent[];
  websiteLeads?: WebsiteLead[];
  coupons?: PromoCode[];
  campaigns?: MarketingCampaign[];
  returns?: ReturnRefund[];
  exchanges?: ExchangeRecord[];
  returnInventoryHistory?: ReturnInventoryHistoryRecord[];
  purchases?: PurchaseOrder[];
  stockMovements?: StockMovementRecord[];
  stockAudits?: StockAuditRecord[];
  couriers?: CourierService[];
  staff?: StaffMember[];
  attendanceRecords?: AttendanceEntry[];
  settlements?: CodSettlement[];
  financialTransactions?: FinancialTransactionRecord[];
  financeIncomeEntries?: FinanceIncomeRecord[];
  cashierSessions?: CashierSessionRecord[];
  beautyBookings?: BeautyBooking[];
  beautyServices?: BeautyService[];
  beautyCategories?: BeautyServiceCategory[];
  beautyPackages?: BeautyPackage[];
  beautyBranches?: BeautyBranch[];
  beautySpecialists?: BeautySpecialist[];
  guestCartSessions?: GuestCartSession[];
  userRole?: string;
  staffGrantedPermissions?: string[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
  lang?: 'en' | 'bn';
}

function resolveReportTarget(pageId: string, rawPageId?: string): {
  mainId: CanonicalReportId;
  salesSub: SalesOrdersSubPage;
  financeSub: FinanceSubPage;
  prodSub: ProductsInventorySubPage;
  custSub: CustomersGrowthSubPage;
  opsSub: OperationsSubPage;
} {
  const key = rawPageId || pageId;

  let mainId: CanonicalReportId = 'reports_overview';
  let salesSub: SalesOrdersSubPage = 'sales_report';
  let financeSub: FinanceSubPage = 'pnl_report';
  let prodSub: ProductsInventorySubPage = 'product_report';
  let custSub: CustomersGrowthSubPage = 'customer_report';
  let opsSub: OperationsSubPage = 'courier_report';

  if (key === 'report_sales' || key === 'report_sales_orders' || pageId === 'report_sales') {
    mainId = 'report_sales';
    salesSub = 'sales_report';
  } else if (key === 'report_website_vs_manual' || key === 'report_return_exchange') {
    mainId = 'report_sales';
    salesSub = 'order_report';
  } else if (key === 'report_showroom_sales') {
    mainId = 'report_sales';
    salesSub = 'pos_report';
  } else if (key === 'report_finance' || key === 'report_profit_loss' || pageId === 'report_finance') {
    mainId = 'report_finance';
    financeSub = 'pnl_report';
  } else if (key === 'report_expense') {
    mainId = 'report_finance';
    financeSub = 'financial_report';
  } else if (
    key === 'report_products_inventory' ||
    key === 'report_product_performance' ||
    pageId === 'report_products_inventory'
  ) {
    mainId = 'report_products_inventory';
    prodSub = 'product_report';
  } else if (key === 'report_inventory_valuation') {
    mainId = 'report_products_inventory';
    prodSub = 'inventory_report';
  } else if (
    key === 'report_customers_growth' ||
    key === 'report_customer_vip' ||
    pageId === 'report_customers_growth'
  ) {
    mainId = 'report_customers_growth';
    custSub = 'customer_report';
  } else if (key === 'report_referrals') {
    mainId = 'report_customers_growth';
    custSub = 'referral_report';
  } else if (key === 'report_marketing_roi') {
    mainId = 'report_customers_growth';
    custSub = 'marketing_report';
  } else if (key === 'report_landing_conversion') {
    mainId = 'report_customers_growth';
    custSub = 'landing_report';
  } else if (
    key === 'report_operations' ||
    key === 'report_courier_performance' ||
    key === 'report_cod_collection' ||
    pageId === 'report_operations'
  ) {
    mainId = 'report_operations';
    opsSub = 'courier_report';
  } else if (key === 'report_staff_performance') {
    mainId = 'report_operations';
    opsSub = 'staff_performance';
  } else if (key === 'report_beauty_parlour' || pageId === 'report_beauty_parlour') {
    mainId = 'report_beauty_parlour';
  }

  return { mainId, salesSub, financeSub, prodSub, custSub, opsSub };
}

export const ReportsRouter: React.FC<ReportsRouterProps> = ({
  pageId,
  rawPageId,
  orders,
  products,
  expenses = [],
  customers = [],
  registeredCustomers = [],
  customerGroups = [],
  customerReviews = [],
  referrers = [],
  rewards = [],
  landings = [],
  landingAnalyticsEvents = [],
  websiteLeads = [],
  coupons = [],
  campaigns = [],
  returns = [],
  exchanges = [],
  returnInventoryHistory = [],
  purchases = [],
  stockMovements = [],
  stockAudits = [],
  couriers = [],
  staff = [],
  attendanceRecords = [],
  settlements = [],
  financialTransactions = [],
  financeIncomeEntries = [],
  cashierSessions = [],
  beautyBookings = [],
  beautyServices = [],
  beautyCategories = [],
  beautyPackages = [],
  beautyBranches = [],
  beautySpecialists = [],
  guestCartSessions = [],
  userRole = 'Admin',
  staffGrantedPermissions = [],
  onNotify,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';

  const resolved = useMemo(() => resolveReportTarget(pageId, rawPageId), [pageId, rawPageId]);
  const activeMain = resolved.mainId;

  const [dateRange, setDateRange] = useState<ReportDateRange>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [overviewScope, setOverviewScope] = useState<BusinessCategoryScope>('All');
  const [isolatedDivision, setIsolatedDivision] = useState<IsolatedDivision>('Dress');
  const [exportPayload, setExportPayload] = useState<ReportExportPayload | null>(null);

  const canViewProfit = useMemo(() => {
    const allowedRoles = ['Founder', 'Super Admin', 'Admin', 'Accountant', 'Manager'];
    if (allowedRoles.includes(userRole)) return true;
    return (
      staffGrantedPermissions.includes('payments.manage') ||
      staffGrantedPermissions.includes('staff.manage')
    );
  }, [userRole, staffGrantedPermissions]);

  const unifiedCustomersCount = useMemo(
    () =>
      computeUnifiedCustomerRecords({
        crmCustomers: customers,
        registeredCustomers,
        orders: orders.filter((o) => !o.deletedAt),
        customerGroups,
        products,
      }).filter((c) => !c.isArchived).length,
    [customers, registeredCustomers, orders, customerGroups, products]
  );

  // Role-based report menu access filtering
  const reportMenus: { id: CanonicalReportId; en: string; bn: string; icon: React.ComponentType<{ className?: string }> }[] = useMemo(
    () => [
      { id: 'reports_overview', en: 'Business Overview', bn: 'বিজনেস ওভারভিউ', icon: BarChart3 },
      { id: 'report_sales', en: 'Sales & Orders', bn: 'সেলস ও অর্ডার', icon: TrendingUp },
      { id: 'report_finance', en: 'Finance', bn: 'ফাইন্যান্স', icon: Wallet },
      { id: 'report_products_inventory', en: 'Products & Inventory', bn: 'পণ্য ও ইনভেন্টরি', icon: Package },
      { id: 'report_customers_growth', en: 'Customers & Growth', bn: 'কাস্টমার ও গ্রোথ', icon: Users },
      { id: 'report_operations', en: 'Operations', bn: 'অপারেশনস', icon: Truck },
      { id: 'report_beauty_parlour', en: 'Beauty Parlour', bn: 'বিউটি পার্লার', icon: Sparkles },
    ],
    []
  );

  const activeMeta = reportMenus.find((m) => m.id === activeMain) || reportMenus[0];

  // Clear stale export payload when switching views cleanly
  useEffect(() => {
    setExportPayload(null);
  }, [activeMain]);

  const handleExportStateChange = useCallback((payload: ReportExportPayload) => {
    setExportPayload(payload);
  }, []);

  const handleDownloadCsv = () => {
    if (!exportPayload) return;
    exportRowsToCsv(
      `${exportPayload.filenameBase}_${new Date().toISOString().slice(0, 10)}.csv`,
      exportPayload.columns,
      exportPayload.rows
    );
    onNotify?.('success', isBn ? 'CSV রিপোর্ট ডাউনলোড হয়েছে' : 'CSV report exported');
  };

  const handleDownloadExcel = () => {
    if (!exportPayload) return;
    exportRowsToXlsx(
      `${exportPayload.filenameBase}_${new Date().toISOString().slice(0, 10)}.xlsx`,
      exportPayload.title,
      exportPayload.columns,
      exportPayload.rows
    );
    onNotify?.('success', isBn ? 'Excel (.xlsx) ডাউনলোড হয়েছে' : 'Excel (.xlsx) exported');
  };

  const handleExportPdf = () => {
    if (!exportPayload) {
      window.print();
      return;
    }
    exportReportToPdf(exportPayload);
    onNotify?.('info', isBn ? 'PDF প্রিন্ট ডায়ালগ খোলা হয়েছে' : 'PDF print preview opened');
  };

  const isOverview = activeMain === 'reports_overview';
  const isBeautyOnly = activeMain === 'report_beauty_parlour';

  return (
    <div className="space-y-4">
      {/* Top Report Header, Export Buttons & Filter Controls */}
      <div className="bg-[var(--admin-surface)] p-4 sm:p-5 rounded-xl border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--admin-text)] flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#831843] dark:text-[#F472B6]" />
              <span>{isBn ? activeMeta.bn : activeMeta.en}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              {isOverview
                ? isBn
                  ? 'Dress, Skincare ও Beauty Parlour-এর সমন্বিত বিজনেস পারফরম্যান্স ও লাইভ রিপোর্ট'
                  : 'Combined summary across Dress, Skincare & Beauty Parlour with division filtering'
                : isBeautyOnly
                ? isBn
                  ? 'শুধুমাত্র Beauty Parlour বুকিং, সার্ভিস রেভিনিউ ও স্পেশালিস্ট অ্যানালিটিক্স'
                  : 'Strictly isolated Beauty Parlour appointments, service revenue & specialist performance'
                : isBn
                ? `আইসোলেটেড রিপোর্ট — শুধুমাত্র ${isolatedDivision} ডেটা (অন্যান্য বিভাগের ডেটা আলাদা রাখা হয়েছে)`
                : `Strict Category Isolation Active — showing only ${isolatedDivision} metrics & records`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="px-3 py-2 rounded-lg bg-[var(--admin-surface-alt)] hover:border-[#831843] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadExcel}
              className="px-3 py-2 rounded-lg bg-[var(--admin-surface-alt)] hover:border-[#831843] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="px-3 py-2 rounded-lg bg-[#831843] hover:bg-[#9D174D] border border-[#831843] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{isBn ? 'PDF এক্সপোর্ট' : 'Export PDF'}</span>
            </button>
          </div>
        </div>

        {/* Division Isolation Selector + Date Range Controls */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-3 border-t border-[var(--admin-border)]">
          {/* Category Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-[var(--admin-text-muted)] mr-1">
              {isBn ? 'ব্যবসার বিভাগ:' : 'Category:'}
            </span>
            {isOverview ? (
              (['All', 'Dress', 'Skincare', 'Beauty Parlour'] as BusinessCategoryScope[]).map((sc) => {
                const active = overviewScope === sc;
                return (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setOverviewScope(sc)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#831843] border-[#831843] text-white keep-white font-bold'
                        : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] font-semibold'
                    }`}
                  >
                    {sc === 'All' ? (isBn ? 'সমন্বিত (All 3)' : 'Combined (All 3)') : sc}
                  </button>
                );
              })
            ) : isBeautyOnly ? (
              <button
                type="button"
                className="px-3 py-1.5 rounded-lg text-xs border bg-[#831843] border-[#831843] text-white keep-white font-bold cursor-default"
              >
                Beauty Parlour (Isolated)
              </button>
            ) : (
              (['Dress', 'Skincare', 'Beauty Parlour'] as IsolatedDivision[]).map((div) => {
                const active = isolatedDivision === div;
                return (
                  <button
                    key={div}
                    type="button"
                    onClick={() => setIsolatedDivision(div)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#831843] border-[#831843] text-white keep-white font-bold'
                        : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] font-semibold'
                    }`}
                  >
                    {div}
                  </button>
                );
              })
            )}
          </div>

          {/* Date Range Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 bg-[var(--admin-surface-alt)] p-1 rounded-lg border border-[var(--admin-border)]">
              {(
                [
                  { id: 'daily', en: 'Daily', bn: 'দৈনিক' },
                  { id: 'weekly', en: 'Weekly', bn: 'সাপ্তাহিক' },
                  { id: 'monthly', en: 'Monthly', bn: 'মাসিক' },
                  { id: 'yearly', en: 'Yearly', bn: 'বার্ষিক' },
                  { id: 'all', en: 'All Time', bn: 'সর্বমোট' },
                  { id: 'custom', en: 'Custom', bn: 'কাস্টম' },
                ] as const
              ).map((d) => {
                const active = dateRange === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDateRange(d.id)}
                    className={`px-2.5 py-1 rounded-md text-xs cursor-pointer border transition-colors ${
                      active
                        ? 'bg-[#831843] border-[#831843] text-white keep-white font-bold'
                        : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] font-semibold'
                    }`}
                  >
                    {isBn ? d.bn : d.en}
                  </button>
                );
              })}
            </div>

            {dateRange === 'custom' && (
              <div className="flex items-center gap-1.5 text-xs">
                <Calendar className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" />
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
                <span className="text-[var(--admin-text-muted)]">→</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 7-Page Direct Strip (mirrors the 7 Sidebar Submenus cleanly) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 print:hidden">
        {reportMenus.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === activeMain;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap flex items-center gap-1.5 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#831843] border-[#831843] text-white keep-white font-bold'
                  : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] font-semibold'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{isBn ? tab.bn : tab.en}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Business Overview */}
      {activeMain === 'reports_overview' && (
        <BusinessOverviewReport
          orders={orders}
          products={products}
          expenses={expenses}
          returns={returns}
          beautyBookings={beautyBookings}
          guestCartSessions={guestCartSessions}
          landings={landings}
          landingAnalyticsEvents={landingAnalyticsEvents}
          unifiedCustomersCount={unifiedCustomersCount}
          dateRange={dateRange}
          customFrom={customFrom}
          customTo={customTo}
          categoryScope={overviewScope}
          canViewProfit={canViewProfit}
          isBn={isBn}
          onExportStateChange={handleExportStateChange}
        />
      )}

      {/* 2. Sales & Orders (Sales Report, Order Report, POS Report) */}
      {activeMain === 'report_sales' && (
        <SalesAndOrdersReport
          initialSubPage={resolved.salesSub}
          orders={orders}
          products={products}
          coupons={coupons}
          returns={returns}
          exchanges={exchanges}
          beautyBookings={beautyBookings}
          cashierSessions={cashierSessions}
          division={isolatedDivision}
          dateRange={dateRange}
          customFrom={customFrom}
          customTo={customTo}
          isBn={isBn}
          onExportStateChange={handleExportStateChange}
        />
      )}

      {/* 3. Finance (Profit & Loss Report, Financial Report) */}
      {activeMain === 'report_finance' && (
        <FinanceReport
          initialSubPage={resolved.financeSub}
          orders={orders}
          products={products}
          expenses={expenses}
          returns={returns}
          settlements={settlements}
          financialTransactions={financialTransactions}
          financeIncomeEntries={financeIncomeEntries}
          beautyBookings={beautyBookings}
          division={isolatedDivision}
          dateRange={dateRange}
          customFrom={customFrom}
          customTo={customTo}
          canViewProfit={canViewProfit}
          isBn={isBn}
          onExportStateChange={handleExportStateChange}
        />
      )}

      {/* 4. Products & Inventory (Product Report, Inventory Report) */}
      {activeMain === 'report_products_inventory' && (
        <ProductsInventoryReport
          initialSubPage={resolved.prodSub}
          products={products}
          orders={orders}
          purchases={purchases}
          stockMovements={stockMovements}
          stockAudits={stockAudits}
          returns={returns}
          returnInventoryHistory={returnInventoryHistory}
          beautyServices={beautyServices}
          beautyPackages={beautyPackages}
          beautyBookings={beautyBookings}
          division={isolatedDivision}
          dateRange={dateRange}
          customFrom={customFrom}
          customTo={customTo}
          canViewProfit={canViewProfit}
          isBn={isBn}
          onExportStateChange={handleExportStateChange}
        />
      )}

      {/* 5. Customers & Growth (Customer, Referral, Marketing, Landing Page Reports) */}
      {activeMain === 'report_customers_growth' && (
        <CustomersGrowthReport
          initialSubPage={resolved.custSub}
          orders={orders}
          products={products}
          expenses={expenses}
          customers={customers}
          registeredCustomers={registeredCustomers}
          customerGroups={customerGroups}
          customerReviews={customerReviews}
          referrers={referrers}
          rewards={rewards}
          campaigns={campaigns}
          landings={landings}
          landingAnalyticsEvents={landingAnalyticsEvents}
          websiteLeads={websiteLeads}
          beautyBookings={beautyBookings}
          division={isolatedDivision}
          dateRange={dateRange}
          customFrom={customFrom}
          customTo={customTo}
          isBn={isBn}
          onExportStateChange={handleExportStateChange}
        />
      )}

      {/* 6. Operations (Courier Report, Staff Performance Report) */}
      {activeMain === 'report_operations' && (
        <OperationsReport
          initialSubPage={resolved.opsSub}
          orders={orders}
          products={products}
          couriers={couriers}
          settlements={settlements}
          staff={staff}
          attendanceRecords={attendanceRecords}
          beautyBookings={beautyBookings}
          beautySpecialists={beautySpecialists}
          division={isolatedDivision}
          dateRange={dateRange}
          customFrom={customFrom}
          customTo={customTo}
          isBn={isBn}
          onExportStateChange={handleExportStateChange}
        />
      )}

      {/* 7. Beauty Parlour (Beauty Parlour Report) */}
      {activeMain === 'report_beauty_parlour' && (
        <BeautyParlourReportView
          beautyBookings={beautyBookings}
          beautyServices={beautyServices}
          beautyCategories={beautyCategories}
          beautyPackages={beautyPackages}
          beautyBranches={beautyBranches}
          beautySpecialists={beautySpecialists}
          customerReviews={customerReviews}
          dateRange={dateRange}
          customFrom={customFrom}
          customTo={customTo}
          isBn={isBn}
          onExportStateChange={handleExportStateChange}
        />
      )}
    </div>
  );
};
