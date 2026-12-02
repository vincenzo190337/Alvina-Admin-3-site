import React, { useMemo, useState } from 'react';
import {
  AffiliatePartner,
  AuditLogEntry,
  BeautyBooking,
  CrmCustomer,
  CustomerGroupRecord,
  CustomerImportBatch,
  CustomerNoteRecord,
  CustomerReview,
  CustomerRiskConfig,
  CustomerRiskLogEntry,
  CustomerSegmentRecord,
  CustomerStatusRuleConfig,
  DiscountReferenceRecord,
  ExchangeRecord,
  FlashSale,
  GiftCard,
  GuestCartSession,
  Language,
  LoyaltyAccount,
  MarketingCampaign,
  WebsiteOfferCampaign,
  Order,
  Product,
  PromoCode,
  ReferralCampaignConfig,
  ReferralCustomerRecord,
  ReferralOrderReward,
  RegisteredWebCustomer,
  ReturnRefund,
  StaffMember,
  WebsiteCustomerFeedback,
  WebsiteCustomerMessage,
} from '../../../types';
import { CrmMarketingView } from '../../../views/CrmMarketingView';
import { ReferralManagementView } from '../../../views/ReferralManagementView';
import { CustomerProfileDrawer } from '../../../components/CustomerProfileDrawer';
import {
  DEFAULT_RISK_CONFIG,
  DEFAULT_STATUS_RULES,
  computeUnifiedCustomerRecords,
  normalizeBdPhone,
} from '../utils/crmUtils';
import { AllCustomersSection } from '../components/AllCustomersSection';
import { CustomerGroupsSection } from '../components/CustomerGroupsSection';
import { CustomerSegmentsSection } from '../components/CustomerSegmentsSection';
import { Customer360Page } from '../components/Customer360Page';
import { CustomerNotesSection } from '../components/CustomerNotesSection';
import { PurchaseHistorySection } from '../components/PurchaseHistorySection';
import { CustomerReviewsSection } from '../components/CustomerReviewsSection';
import { CustomerDiscountsSection } from '../components/CustomerDiscountsSection';
import { CustomerImportSection } from '../components/CustomerImportSection';
import { CustomerFraudSection } from '../components/CustomerFraudSection';
import {
  Globe,
  ShoppingCart,
  FileSpreadsheet,
  Search,
  Award,
} from 'lucide-react';

export interface CustomersRouterProps {
  pageId: string;
  customers: CrmCustomer[];
  onSaveCustomers?: (next: CrmCustomer[]) => void;
  registeredCustomers?: RegisteredWebCustomer[];
  onSaveRegisteredCustomers?: (next: RegisteredWebCustomer[]) => void;
  guestCartSessions?: GuestCartSession[];
  customerNotes?: CustomerNoteRecord[];
  onSaveCustomerNotes?: (next: CustomerNoteRecord[]) => void;
  customerGroups?: CustomerGroupRecord[];
  onSaveCustomerGroups?: (next: CustomerGroupRecord[]) => void;
  customerSegments?: CustomerSegmentRecord[];
  onSaveCustomerSegments?: (next: CustomerSegmentRecord[]) => void;
  customerImports?: CustomerImportBatch[];
  onSaveCustomerImports?: (next: CustomerImportBatch[]) => void;
  onImportCustomersBatch?: (payload: {
    fileName: string;
    fileType: 'csv' | 'xlsx';
    conflictMode: 'create_only' | 'skip_duplicates' | 'update_existing';
    rows: Record<string, unknown>[];
  }) => Promise<{ ok: boolean; batch?: CustomerImportBatch; customers?: CrmCustomer[]; error?: string }>;
  customerRiskLogs?: CustomerRiskLogEntry[];
  onSaveCustomerRiskLogs?: (next: CustomerRiskLogEntry[]) => void;
  customerRiskConfig?: CustomerRiskConfig;
  onSaveCustomerRiskConfig?: (next: CustomerRiskConfig) => void;
  customerStatusRules?: CustomerStatusRuleConfig;
  onSaveCustomerStatusRules?: (next: CustomerStatusRuleConfig) => void;
  discountReferences?: DiscountReferenceRecord[];
  onSaveDiscountReferences?: (next: DiscountReferenceRecord[]) => void;
  referralConfig?: ReferralCampaignConfig;
  referrers?: ReferralCustomerRecord[];
  rewards?: ReferralOrderReward[];
  onSaveReferralConfig?: (cfg: ReferralCampaignConfig) => void;
  onCreateReferrer?: (rec: ReferralCustomerRecord) => void;
  onApproveReward?: (id: string) => void;
  onRejectReward?: (id: string, reason: string) => void;
  onAdjustDiscount?: (referrerId: string, amount: number) => void;
  coupons?: PromoCode[];
  flashSales?: FlashSale[];
  giftCards?: GiftCard[];
  loyalty?: LoyaltyAccount[];
  affiliates?: AffiliatePartner[];
  campaigns?: MarketingCampaign[];
  offerCampaigns?: WebsiteOfferCampaign[];
  onSaveOfferCampaigns?: (next: WebsiteOfferCampaign[]) => void;
  customerReviews?: CustomerReview[];
  onApproveReview?: (id: string) => void;
  onRejectReview?: (id: string) => void;
  onReplyReview?: (id: string, reply: string) => void;
  onSaveReviewsBatch?: (next: CustomerReview[]) => void;
  websiteCustomerFeedback?: WebsiteCustomerFeedback[];
  websiteCustomerMessages?: WebsiteCustomerMessage[];
  onSaveWebsiteCustomerMessages?: (next: WebsiteCustomerMessage[]) => void;
  orders?: Order[];
  products?: Product[];
  beautyBookings?: BeautyBooking[];
  exchanges?: ExchangeRecord[];
  returns?: ReturnRefund[];
  staff?: StaffMember[];
  auditLogs?: AuditLogEntry[];
  onSaveOrder?: (order: Order) => void;
  onToggleBlacklist: (customerId: number) => void;
  onSaveCoupon?: (c: PromoCode) => void;
  onSaveCouponsBatch?: (next: PromoCode[]) => void;
  onSaveFlashSale?: (fs: FlashSale) => void;
  onUpdateFlashSale?: (fs: FlashSale) => void;
  onDeleteFlashSale?: (id: number) => void;
  onSaveGiftCard?: (gc: GiftCard) => void;
  onUpdateGiftCard?: (gc: GiftCard) => void;
  onSaveLoyalty?: (ly: LoyaltyAccount) => void;
  onSaveAffiliate?: (af: AffiliatePartner) => void;
  onSaveCampaign?: (cmp: MarketingCampaign) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

export const CustomersRouter: React.FC<CustomersRouterProps> = ({
  pageId,
  customers,
  onSaveCustomers,
  registeredCustomers = [],
  guestCartSessions = [],
  customerNotes = [],
  onSaveCustomerNotes,
  customerGroups = [],
  onSaveCustomerGroups,
  customerSegments = [],
  onSaveCustomerSegments,
  customerImports = [],
  onSaveCustomerImports,
  onImportCustomersBatch,
  customerRiskLogs = [],
  onSaveCustomerRiskLogs,
  customerRiskConfig = DEFAULT_RISK_CONFIG,
  onSaveCustomerRiskConfig,
  customerStatusRules = DEFAULT_STATUS_RULES,
  onSaveCustomerStatusRules,
  discountReferences = [],
  onSaveDiscountReferences,
  referralConfig = {
    isEnabled: true,
    discountPercentage: 5,
    minimumOrderAmount: 1000,
    maximumDiscountAmount: 500,
    eligibleCategories: ['All Categories'],
    rewardAfterDelivery: true,
    allowCouponCombination: false,
    referrerRewardEnabled: true,
    referredCustomerRewardEnabled: false,
    usageLimitPerCustomer: 5,
  },
  referrers = [],
  rewards = [],
  onSaveReferralConfig = () => {},
  onCreateReferrer = () => {},
  onApproveReward = () => {},
  onRejectReward = () => {},
  onAdjustDiscount = () => {},
  coupons = [],
  flashSales = [],
  giftCards = [],
  loyalty = [],
  affiliates = [],
  campaigns = [],
  customerReviews = [],
  onApproveReview,
  onRejectReview,
  onReplyReview,
  onSaveReviewsBatch,
  websiteCustomerFeedback = [],
  websiteCustomerMessages = [],
  orders = [],
  products = [],
  beautyBookings = [],
  exchanges = [],
  returns = [],
  staff = [],
  onToggleBlacklist,
  onSaveCoupon = () => {},
  onSaveCouponsBatch,
  onSaveFlashSale,
  onUpdateFlashSale,
  onDeleteFlashSale,
  onSaveGiftCard,
  onUpdateGiftCard,
  onSaveLoyalty,
  onSaveAffiliate,
  onSaveCampaign = () => {},
  onNotify,
  onNavigate,
  userRole = 'Admin',
  userName = 'Admin',
  staffGrantedPermissions,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAt), [orders]);

  const [drawerPhone, setDrawerPhone] = useState<string | null>(null);
  const [selected360Phone, setSelected360Phone] = useState<string | null>(null);
  const [purchaseFilterPhone, setPurchaseFilterPhone] = useState<string | null>(null);

  // Legacy filter inputs
  const [webCustSearch, setWebCustSearch] = useState('');
  const [guestCartSearch, setGuestCartSearch] = useState('');
  const [statementFilter, setStatementFilter] = useState('');

  const unifiedCustomers = useMemo(
    () =>
      computeUnifiedCustomerRecords({
        crmCustomers: customers,
        registeredCustomers,
        orders: activeOrders,
        customerGroups,
        guestCartSessions,
        products,
        statusRules: customerStatusRules,
        riskConfig: customerRiskConfig,
      }),
    [
      customers,
      registeredCustomers,
      activeOrders,
      customerGroups,
      guestCartSessions,
      products,
      customerStatusRules,
      customerRiskConfig,
    ]
  );

  const openQuickDrawer = (phone?: string) => {
    if (!phone) return;
    setDrawerPhone(phone);
  };

  const open360 = (phone: string) => {
    if (!phone) return;
    setSelected360Phone(normalizeBdPhone(phone) || phone);
    setDrawerPhone(null);
    onNavigate('customer_360');
  };

  const openPurchaseHistory = (phone: string) => {
    setPurchaseFilterPhone(normalizeBdPhone(phone) || phone);
    setDrawerPhone(null);
    onNavigate('purchase_history');
  };

  const fallbackImportBatch = async (payload: {
    fileName: string;
    fileType: 'csv' | 'xlsx';
    conflictMode: 'create_only' | 'skip_duplicates' | 'update_existing';
    rows: Record<string, unknown>[];
  }) => {
    if (onImportCustomersBatch) {
      return onImportCustomersBatch(payload);
    }
    return { ok: false, error: 'Import handler is unavailable.' };
  };

  const renderDrawer = () => (
    <CustomerProfileDrawer
      customerPhone={drawerPhone}
      orders={activeOrders}
      crmCustomers={customers}
      registeredCustomers={registeredCustomers}
      guestCartSessions={guestCartSessions}
      customerNotes={customerNotes}
      customerGroups={customerGroups}
      onClose={() => setDrawerPhone(null)}
      onOpen360={open360}
      lang={lang}
    />
  );

  // 1. Customers (All Customers & Add Customer)
  if (pageId === 'all_customers' || pageId === 'customers' || pageId === 'add_customer') {
    return (
      <>
        <AllCustomersSection
          unifiedCustomers={unifiedCustomers}
          crmCustomers={customers}
          customerGroups={customerGroups}
          customerSegments={customerSegments}
          customerNotes={customerNotes}
          customerRiskLogs={customerRiskLogs}
          coupons={coupons}
          statusRules={customerStatusRules}
          onSaveCustomers={onSaveCustomers}
          onSaveCustomerGroups={onSaveCustomerGroups}
          onSaveCustomerSegments={onSaveCustomerSegments}
          onSaveCustomerNotes={onSaveCustomerNotes}
          onSaveCustomerRiskLogs={onSaveCustomerRiskLogs}
          onSaveCoupon={onSaveCoupon}
          onSaveStatusRules={onSaveCustomerStatusRules}
          onOpenQuickDrawer={openQuickDrawer}
          onOpen360={open360}
          onOpenPurchaseHistory={openPurchaseHistory}
          onNavigate={onNavigate}
          onNotify={onNotify}
          userRole={userRole}
          userName={userName}
          staffGrantedPermissions={staffGrantedPermissions}
          initialOpenAdd={pageId === 'add_customer'}
          lang={lang}
        />
        {renderDrawer()}
      </>
    );
  }

  // 2. Groups
  if (pageId === 'customer_groups') {
    return (
      <>
        <CustomerGroupsSection
          customerGroups={customerGroups}
          unifiedCustomers={unifiedCustomers}
          crmCustomers={customers}
          onSaveCustomerGroups={onSaveCustomerGroups}
          onSaveCustomers={onSaveCustomers}
          onSaveCoupon={onSaveCoupon}
          onOpen360={open360}
          onNotify={onNotify}
          userRole={userRole}
          userName={userName}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
        />
        {renderDrawer()}
      </>
    );
  }

  // 3. Segments
  if (pageId === 'customer_segments') {
    return (
      <>
        <CustomerSegmentsSection
          customerSegments={customerSegments}
          unifiedCustomers={unifiedCustomers}
          onSaveCustomerSegments={onSaveCustomerSegments}
          onSaveCoupon={onSaveCoupon}
          onOpen360={open360}
          onNavigate={onNavigate}
          onNotify={onNotify}
          userRole={userRole}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
        />
        {renderDrawer()}
      </>
    );
  }

  // 4. Customer 360
  if (pageId === 'customer_360') {
    return (
      <>
        <Customer360Page
          unifiedCustomers={unifiedCustomers}
          crmCustomers={customers}
          customerGroups={customerGroups}
          customerSegments={customerSegments}
          customerNotes={customerNotes}
          customerReviews={customerReviews}
          guestCartSessions={guestCartSessions}
          exchanges={exchanges}
          returns={returns}
          riskLogs={customerRiskLogs}
          websiteCustomerFeedback={websiteCustomerFeedback}
          websiteCustomerMessages={websiteCustomerMessages}
          products={products}
          beautyBookings={beautyBookings}
          selectedPhone={selected360Phone}
          onSelectPhone={(ph) => setSelected360Phone(ph)}
          onSaveCustomers={onSaveCustomers}
          onSaveCustomerGroups={onSaveCustomerGroups}
          onSaveCustomerNotes={onSaveCustomerNotes}
          onSaveCustomerRiskLogs={onSaveCustomerRiskLogs}
          onOpenPurchaseHistory={openPurchaseHistory}
          onNavigate={onNavigate}
          onNotify={onNotify}
          userRole={userRole}
          userName={userName}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
        />
        {renderDrawer()}
      </>
    );
  }

  // 5. Notes
  if (pageId === 'customer_notes') {
    return (
      <>
        <CustomerNotesSection
          customerNotes={customerNotes}
          unifiedCustomers={unifiedCustomers}
          staff={staff}
          websiteCustomerFeedback={websiteCustomerFeedback}
          websiteCustomerMessages={websiteCustomerMessages}
          onSaveCustomerNotes={onSaveCustomerNotes}
          onOpen360={open360}
          onNotify={onNotify}
          userRole={userRole}
          userName={userName}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
        />
        {renderDrawer()}
      </>
    );
  }

  // 6. Purchase History
  if (pageId === 'purchase_history') {
    return (
      <>
        <PurchaseHistorySection
          orders={activeOrders}
          products={products}
          beautyBookings={beautyBookings}
          unifiedCustomers={unifiedCustomers}
          initialCustomerPhone={purchaseFilterPhone}
          onOpen360={open360}
          onNotify={onNotify}
          userRole={userRole}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
        />
        {renderDrawer()}
      </>
    );
  }

  // 7. Reviews
  if (pageId === 'customer_reviews') {
    return (
      <>
        <CustomerReviewsSection
          customerReviews={customerReviews}
          orders={activeOrders}
          products={products}
          onApproveReview={onApproveReview}
          onRejectReview={onRejectReview}
          onReplyReview={onReplyReview}
          onSaveReviewsBatch={onSaveReviewsBatch}
          onOpen360={open360}
          onNotify={onNotify}
          userRole={userRole}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
        />
        {renderDrawer()}
      </>
    );
  }

  // 8. Discounts
  if (pageId === 'customer_discounts') {
    return (
      <>
        <CustomerDiscountsSection
          coupons={coupons}
          orders={activeOrders}
          customerGroups={customerGroups}
          customerSegments={customerSegments}
          unifiedCustomers={unifiedCustomers}
          discountReferences={discountReferences}
          onSaveCoupon={onSaveCoupon}
          onSaveCouponsBatch={onSaveCouponsBatch}
          onSaveDiscountReferences={onSaveDiscountReferences}
          onNotify={onNotify}
          userRole={userRole}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
        />
        {renderDrawer()}
      </>
    );
  }

  // 9. Referrals
  if (pageId === 'referral_management' || pageId === 'referrals') {
    return (
      <>
        <ReferralManagementView
          config={referralConfig}
          referrers={referrers}
          rewards={rewards}
          orders={activeOrders}
          customers={customers}
          onSaveConfig={onSaveReferralConfig}
          onCreateReferrer={onCreateReferrer}
          onApproveReward={onApproveReward}
          onRejectReward={onRejectReward}
          onAdjustDiscount={onAdjustDiscount}
          onNotify={onNotify}
          lang={lang}
        />
        {renderDrawer()}
      </>
    );
  }

  // 10. Import
  if (pageId === 'customer_import' || pageId === 'import_customers') {
    return (
      <>
        <CustomerImportSection
          unifiedCustomers={unifiedCustomers}
          customerImports={customerImports}
          onImportCustomersBatch={fallbackImportBatch}
          onSaveCustomerImports={onSaveCustomerImports}
          onNotify={onNotify}
          userRole={userRole}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
        />
        {renderDrawer()}
      </>
    );
  }

  // 11. Fraud Check
  if (pageId === 'fraud_checker' || pageId === 'fraud_check') {
    return (
      <>
        <CustomerFraudSection
          unifiedCustomers={unifiedCustomers}
          crmCustomers={customers}
          customerNotes={customerNotes}
          customerRiskLogs={customerRiskLogs}
          customerRiskConfig={customerRiskConfig}
          staff={staff}
          onSaveCustomers={onSaveCustomers}
          onSaveCustomerNotes={onSaveCustomerNotes}
          onSaveCustomerRiskLogs={onSaveCustomerRiskLogs}
          onSaveCustomerRiskConfig={onSaveCustomerRiskConfig}
          onOpen360={open360}
          onOpenPurchaseHistory={openPurchaseHistory}
          onNotify={onNotify}
          userRole={userRole}
          userName={userName}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
        />
        {renderDrawer()}
      </>
    );
  }

  // Legacy Compatibility: Website Registered Customers
  if (pageId === 'website_registered_customers') {
    const q = webCustSearch.trim().toLowerCase();
    const list = registeredCustomers.filter(
      (r) => !q || r.name.toLowerCase().includes(q) || r.phone.toLowerCase().includes(q) || r.email.toLowerCase().includes(q)
    );
    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'ওয়েবসাইট নিবন্ধিত কাস্টমার' : 'Website Registered Customers'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              Storefront registered customer accounts synced with unified Customer 360.
            </p>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={webCustSearch}
              onChange={(e) => setWebCustSearch(e.target.value)}
              placeholder={isBn ? 'নাম, ফোন বা ইমেইল...' : 'Search name, phone, email...'}
              className="pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs w-60"
            />
          </div>
        </div>
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Contact</th>
                <th className="p-3.5">Orders</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {list.map((reg) => {
                const cnt = activeOrders.filter((o) => normalizeBdPhone(o.phone) === normalizeBdPhone(reg.phone)).length;
                return (
                  <tr key={reg.id} className="hover:bg-[#FDF2F8]/50">
                    <td className="p-3.5 font-bold">{reg.name}</td>
                    <td className="p-3.5 font-mono">{reg.phone} · {reg.email}</td>
                    <td className="p-3.5 font-mono">{cnt}</td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => open360(reg.phone)}
                        className="px-2.5 py-1 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer"
                      >
                        Open 360
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {renderDrawer()}
      </div>
    );
  }

  // Legacy Compatibility: Guest & Abandoned Carts
  if (pageId === 'abandoned_carts') {
    const q = guestCartSearch.trim().toLowerCase();
    const list = guestCartSessions.filter(
      (s) => !q || (s.customerName || '').toLowerCase().includes(q) || (s.customerPhone || '').includes(q)
    );
    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'গেস্ট ও লাইভ ওয়েবসাইট কার্ট' : 'Guest & Live Storefront Carts'}</span>
            </h3>
          </div>
          <input
            type="text"
            value={guestCartSearch}
            onChange={(e) => setGuestCartSearch(e.target.value)}
            placeholder="Search phone or name..."
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs w-60"
          />
        </div>
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3.5">Visitor</th>
                <th className="p-3.5">Items</th>
                <th className="p-3.5 text-right">Total</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {list.map((s) => (
                <tr key={s.id} onClick={() => s.customerPhone && open360(s.customerPhone)} className="hover:bg-[#FDF2F8]/50 cursor-pointer">
                  <td className="p-3.5 font-bold">{s.customerName || 'Guest'} · <span className="font-mono">{s.customerPhone}</span></td>
                  <td className="p-3.5">{s.items.map((it) => `${it.name} ×${it.qty}`).join(', ')}</td>
                  <td className="p-3.5 text-right font-mono font-bold">৳{Number(s.cartTotal || 0).toLocaleString()}</td>
                  <td className="p-3.5">{s.cartStatus || s.activityType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {renderDrawer()}
      </div>
    );
  }

  // Legacy Compatibility: Customer Statements
  if (pageId === 'customer_statements') {
    const q = statementFilter.trim().toLowerCase();
    const statementRows = unifiedCustomers.filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q));
    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'কাস্টমার ফিন্যান্সিয়াল স্টেটমেন্ট' : 'Customer Financial Statements'}</span>
          </h3>
          <input
            type="text"
            value={statementFilter}
            onChange={(e) => setStatementFilter(e.target.value)}
            placeholder="Search customer..."
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs w-56"
          />
        </div>
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">ALVINA Orders</th>
                <th className="p-3.5 text-right">Total Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {statementRows.map((c) => (
                <tr key={c.normalizedPhone} onClick={() => open360(c.normalizedPhone)} className="hover:bg-[#FDF2F8]/50 cursor-pointer">
                  <td className="p-3.5 font-bold">{c.name} · <span className="font-mono text-[var(--admin-text-muted)]">{c.phone}</span></td>
                  <td className="p-3.5 font-mono">{c.alvinaTotalOrders}</td>
                  <td className="p-3.5 text-right font-mono font-bold text-[#831843]">৳{c.alvinaTotalSpent.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {renderDrawer()}
      </div>
    );
  }

  // Legacy Compatibility: VIP Customers / Marketing Views
  if (pageId === 'vip_customers') {
    const vipCustomers = customers.filter((c) => Number(c.totalSpent || 0) >= 5000 || Number(c.totalOrders || 0) >= 2);
    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex items-center justify-between">
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Award className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'ভিআইপি ও রিপিট কাস্টমার' : 'VIP & Repeat Customers'}</span>
          </h3>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-mono">
            {vipCustomers.length} VIP
          </span>
        </div>
        <CrmMarketingView
          customers={vipCustomers.length > 0 ? vipCustomers : customers}
          orders={activeOrders}
          coupons={coupons}
          flashSales={flashSales}
          giftCards={giftCards}
          loyalty={loyalty}
          affiliates={affiliates}
          campaigns={campaigns}
          userRole={userRole}
          onToggleBlacklist={onToggleBlacklist}
          onSaveCoupon={onSaveCoupon}
          onSaveFlashSale={onSaveFlashSale}
          onUpdateFlashSale={onUpdateFlashSale}
          onDeleteFlashSale={onDeleteFlashSale}
          onSaveGiftCard={onSaveGiftCard}
          onUpdateGiftCard={onUpdateGiftCard}
          onSaveLoyalty={onSaveLoyalty}
          onSaveAffiliate={onSaveAffiliate}
          onSaveCampaign={onSaveCampaign}
          onOpenCustomerProfile={openQuickDrawer}
          initialTab="crm"
          lang={lang}
        />
        {renderDrawer()}
      </div>
    );
  }

  const initialTabMap: Record<string, 'crm' | 'coupons' | 'flashSales' | 'giftCards' | 'loyalty' | 'affiliates' | 'marketing'> = {
    crm_flash_sales: 'flashSales',
    crm_gift_cards: 'giftCards',
    crm_loyalty: 'loyalty',
    crm_affiliates: 'affiliates',
    crm_campaigns: 'marketing',
  };
  const resolvedTab = initialTabMap[pageId] || 'crm';

  if (resolvedTab !== 'crm') {
    return (
      <>
        <CrmMarketingView
          customers={customers}
          orders={activeOrders}
          coupons={coupons}
          flashSales={flashSales}
          giftCards={giftCards}
          loyalty={loyalty}
          affiliates={affiliates}
          campaigns={campaigns}
          userRole={userRole}
          onToggleBlacklist={onToggleBlacklist}
          onSaveCoupon={onSaveCoupon}
          onSaveFlashSale={onSaveFlashSale}
          onUpdateFlashSale={onUpdateFlashSale}
          onDeleteFlashSale={onDeleteFlashSale}
          onSaveGiftCard={onSaveGiftCard}
          onUpdateGiftCard={onUpdateGiftCard}
          onSaveLoyalty={onSaveLoyalty}
          onSaveAffiliate={onSaveAffiliate}
          onSaveCampaign={onSaveCampaign}
          onOpenCustomerProfile={openQuickDrawer}
          initialTab={resolvedTab}
          lang={lang}
        />
        {renderDrawer()}
      </>
    );
  }

  // Default fallback renders All Customers
  return (
    <>
      <AllCustomersSection
        unifiedCustomers={unifiedCustomers}
        crmCustomers={customers}
        customerGroups={customerGroups}
        customerSegments={customerSegments}
        customerNotes={customerNotes}
        customerRiskLogs={customerRiskLogs}
        coupons={coupons}
        statusRules={customerStatusRules}
        onSaveCustomers={onSaveCustomers}
        onSaveCustomerGroups={onSaveCustomerGroups}
        onSaveCustomerSegments={onSaveCustomerSegments}
        onSaveCustomerNotes={onSaveCustomerNotes}
        onSaveCustomerRiskLogs={onSaveCustomerRiskLogs}
        onSaveCoupon={onSaveCoupon}
        onSaveStatusRules={onSaveCustomerStatusRules}
        onOpenQuickDrawer={openQuickDrawer}
        onOpen360={open360}
        onOpenPurchaseHistory={openPurchaseHistory}
        onNavigate={onNavigate}
        onNotify={onNotify}
        userRole={userRole}
        userName={userName}
        staffGrantedPermissions={staffGrantedPermissions}
        lang={lang}
      />
      {renderDrawer()}
    </>
  );
};
