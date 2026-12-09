/**
 * ALVINA ERP - CENTRAL APPLICATION ROUTER
 * Routes any given pageId to its dedicated, modular page router.
 */

import React from 'react';
import { OverviewRouter } from '../modules/overview/pages/OverviewRouter';
import { OrdersRouter } from '../modules/orders/pages/OrdersRouter';
import { ProcessReturnPayload } from '../views/ReturnsRefundsView';
import { SalesPosRouter } from '../modules/sales-pos/pages/SalesPosRouter';
import { ProductsRouter } from '../modules/products/pages/ProductsRouter';
import { DivisionManagementRouter } from '../modules/products/pages/DivisionManagementRouter';
import { DeliveryRouter } from '../modules/delivery/pages/DeliveryRouter';
import { CustomersRouter } from '../modules/customers/pages/CustomersRouter';
import { MarketingRouter } from '../modules/marketing-website/pages/MarketingRouter';
import { PaymentsRouter } from '../modules/payments/pages/PaymentsRouter';
import { OperationsRouter } from '../modules/operations/pages/OperationsRouter';
import { HrStaffRouter } from '../modules/hr-staff/pages/HrStaffRouter';
import { ReportsRouter } from '../modules/reports/pages/ReportsRouter';
import { SettingsRouter } from '../modules/settings/pages/SettingsRouter';
import { IntegrationsRouter } from '../modules/integrations/IntegrationsRouter';
import { BeautyParlourRouter } from '../modules/beauty-parlour/pages/BeautyParlourRouter';
import { AppModule, permissionService, UserRole } from '../services/permissions/permissionsService';
import { resolveCanonicalPageId } from './navigation';
import { CUSTOM_DRESS_PAGE_IDS } from './customDressNavigation';
import {
  SHEET_MANAGEMENT_PAGE_IDS,
  isSheetManagementRoute,
} from './sheetManagementNavigation';
import {
  BEAUTY_PARLOUR_CANONICAL_PAGE_IDS,
  BEAUTY_PARLOUR_ROUTE_ALIASES,
} from './beautyParlourNavigation';
import {
  DRESS_PAGE_IDS,
  SKINCARE_PAGE_IDS,
} from './divisionNavigation';
import { INITIAL_BEAUTY_PARLOUR_CONFIG } from '../data/beautyParlourSeed';
import {
  WEBSITE_GROUP_ROUTE_IDS,
  getWebsiteGroupForPage,
  isWebsiteGroupRoute,
} from './websiteNavigation';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

import {
  Product,
  Order,
  OrderStatus,
  Store,
  Merchant,
  StaffMember,
  CourierService as CourierServiceType,
  CodSettlement,
  SystemConfig,
  ExpenseRecord,
  ReconciliationRecord,
  CrmCustomer,
  PromoCode,
  FlashSale,
  GiftCard,
  LoyaltyAccount,
  AffiliatePartner,
  MarketingCampaign,
  SupportTicket,
  Website,
  LandingPage,
  ApprovalRequest,
  AuditLogEntry,
  ApiWebhook,
  DocumentFile,
  StaffActivityNotification,
  DynamicCategory,
  ReferralCampaignConfig,
  ReferralCustomerRecord,
  ReferralOrderReward,
  CustomerReview,
  HomepageSectionConfig,
  ExchangeRecord,
  PreOrder,
  ReturnInventoryHistoryRecord,
  ReturnRefund,
  ProductVariant,
  ProductBundle,
  StockAuditRecord,
  PriceChangeRecord,
  Supplier,
  PurchaseOrder,
  Warehouse,
  Brand,
  PersonalDeliveryMan,
  StockMovementRecord,
  StockTransferRecord,
  AttendanceEntry,
  LeaveRequestRecord,
  PayrollRecord,
  ExternalApiToken,
  ThemeSettings,
  CashierSessionRecord,
  CashDepositRecord,
  TrackingPixel,
  ReturnedInspectionRecord,
  ExchangePolicyConfig,
  CustomLandingTemplate,
  ExchangeReceivingCheck,
  WebsiteCustomerFeedback,
  WebsiteLead,
  ShopLookConfig,
  WebsiteCollection,
  MembershipTier,
  LoyaltyRuleConfig,
  WebsiteOfferCampaign,
  WebsiteDeliveryConfig,
  WebsitePaymentConfig,
  ProductDisplayConfig,
  AffiliateConfig,
  AffiliateCommissionRecord,
  AffiliatePayoutRecord,
  WebsiteCustomerMessage,
  WebsiteNotificationLog,
  WebsiteNotificationSettings,
  SearchQueryLog,
  CustomerSegmentRecord,
  CustomerImportBatch,
  CustomerRiskLogEntry,
  CustomerRiskConfig,
  CustomerStatusRuleConfig,
  LandingRedirectRule,
  LandingImportRecord,
  LandingAnalyticsEvent,
  LandingFormDefinition,
  LandingLeadSubmission,
  LandingLeadSettings,
  LandingAbExperiment,
  MarketingAutomation,
  MarketingAudience,
  MarketingEmailCampaign,
  MarketingForm,
  MarketingChannelConnection,
  MarketingCalendarReminder,
  SavedMarketingReport,
  FinanceAccountRecord,
  FinanceJournalEntry,
  FinanceTaxRule,
  FinanceTaxRecord,
  FinanceBudgetPlan,
  HrJobVacancy,
  HrCandidate,
  HrOnboardingRecord,
  HrTrainingProgram,
  HrEmployeeDocument,
  HrProfileUpdateRequest,
  HrStaffNotice,
  HrHolidayItem,
  HrOffboardingRecord,
  BeautyParlourConfig,
  BeautyBranch,
  BeautyServiceCategory,
  BeautyService,
  BeautyServiceAddon,
  BeautyPackage,
  BeautySpecialist,
  BeautyBooking,
  BeautyGalleryItem,
  PaymentMethodConfig,
  FinancialTransactionRecord,
  FinanceIncomeRecord,
  FinanceCategoryRecord,
  FinancePayableRecord,
  FinanceReceivableRecord,
  FinanceCashMovement,
  FinanceAccountTransfer,
  FinanceReconciliationBatch,
  FinanceAdvanceRecord,
  HrCustomRoleRecord,
  HrPerformanceReview,
  HrActivityLog,
} from '../types';

export interface AppRouterProps {
  currentPage: string;
  onNavigate: (pageId: string) => void;
  lang: 'en' | 'bn';
  userName?: string;
  userEmail?: string;
  userRole?: UserRole | string;
  staffAllowedPages?: string[];
  staffGrantedPermissions?: string[];
  currentStoreId?: string;

  // Domain states
  products: Product[];
  orders: Order[];
  stores: Store[];
  merchants: Merchant[];
  staff: StaffMember[];
  couriers: CourierServiceType[];
  settlements: CodSettlement[];
  expenses: ExpenseRecord[];
  reconciliations: ReconciliationRecord[];
  config: SystemConfig;
  customers: CrmCustomer[];
  coupons: PromoCode[];
  flashSales: FlashSale[];
  giftCards: GiftCard[];
  loyalty: LoyaltyAccount[];
  affiliates: AffiliatePartner[];
  campaigns: MarketingCampaign[];
  tickets: SupportTicket[];
  websites: Website[];
  landings: LandingPage[];
  approvals: ApprovalRequest[];
  auditLogs: AuditLogEntry[];
  webhooks: ApiWebhook[];
  documents: DocumentFile[];
  pixels?: TrackingPixel[];
  staffNotifications?: StaffActivityNotification[];
  websiteCustomerFeedback?: WebsiteCustomerFeedback[];
  websiteLeads?: WebsiteLead[];

  // Extended persisted domain states
  exchanges?: ExchangeRecord[];
  inspections?: ReturnedInspectionRecord[];
  customLandingTemplates?: CustomLandingTemplate[];
  preorders?: PreOrder[];
  returns?: ReturnRefund[];
  returnInventoryHistory?: ReturnInventoryHistoryRecord[];
  variants?: ProductVariant[];
  bundles?: ProductBundle[];
  stockAudits?: StockAuditRecord[];
  priceHistory?: PriceChangeRecord[];
  suppliers?: Supplier[];
  purchases?: PurchaseOrder[];
  warehouses?: Warehouse[];
  brands?: Brand[];
  deliveryMen?: PersonalDeliveryMan[];
  customOrderSources?: string[];
  stockMovements?: StockMovementRecord[];
  stockTransfers?: StockTransferRecord[];
  apiTokens?: ExternalApiToken[];
  themeSettings?: ThemeSettings;
  adminThemeMode?: import('../types').AdminThemeMode;
  onChangeAdminThemeMode?: (mode: import('../types').AdminThemeMode) => void;
  onChangeLanguage?: (next: 'en' | 'bn') => void;
  onForceLogout?: () => void;
  attendanceRecords?: AttendanceEntry[];
  leaveRequests?: LeaveRequestRecord[];
  payrollRecords?: PayrollRecord[];
  operationalTasks?: any[];
  onSaveOperationalTasks?: (next: any[]) => void;
  cashierSessions?: CashierSessionRecord[];
  bankMfsAccounts?: import('../types').BankMfsAccount[];
  customerNotes?: import('../types').CustomerNoteRecord[];
  customerGroups?: import('../types').CustomerGroupRecord[];
  customerSegments?: CustomerSegmentRecord[];
  customerImports?: CustomerImportBatch[];
  customerRiskLogs?: CustomerRiskLogEntry[];
  customerRiskConfig?: CustomerRiskConfig;
  customerStatusRules?: CustomerStatusRuleConfig;
  discountReferences?: import('../types').DiscountReferenceRecord[];
  registeredCustomers?: import('../types').RegisteredWebCustomer[];
  guestCartSessions?: import('../types').GuestCartSession[];
  sizeGuides?: import('../types').SizeGuideEntry[];
  productAttributes?: import('../types').ProductAttributeGroup[];
  onSaveProductAttributes?: (next: import('../types').ProductAttributeGroup[]) => void;
  heldPosBills?: import('../views/PosBillingView').HeldPosBill[];
  onParkHeldBill?: (bill: import('../views/PosBillingView').HeldPosBill) => void;
  onResumeHeldBill?: (bill: import('../views/PosBillingView').HeldPosBill) => void;
  onDeleteHeldBill?: (billId: string) => void;
  onCompletePosSale?: (order: Order, tx?: import('../types').PosTransaction) => void;
  promotionalBanners?: import('../types').PromotionalBannerItem[];
  newsletterSubscribers?: import('../types').NewsletterSubscriber[];
  externalConnections?: import('../types').ExternalConnectionConfig[];
  apiRequestLogs?: import('../types').ApiRequestLogEntry[];
  apiErrorLogs?: import('../types').ApiErrorLogEntry[];
  integrationSyncLogs?: import('../types').IntegrationSyncLog[];
  onSaveIntegrationSyncLogs?: (next: import('../types').IntegrationSyncLog[]) => void;
  onSaveWebhooks?: (next: ApiWebhook[]) => void;

  // Extended Mutators
  onSaveExchange?: (ex: ExchangeRecord, replacementOrder?: Order | null) => void | Promise<void>;
  onUpdateExchangeStatus?: (exchangeId: number, twoWayStatus: string) => Promise<{ ok: boolean; error?: string }>;
  onReceiveAcceptExchange?: (exchangeId: number, receivingCheck: ExchangeReceivingCheck) => Promise<{ ok: boolean; error?: string }>;
  onInspectReturnedProduct?: (payload: {
    inspectionId: string;
    condition: ReturnedInspectionRecord['condition'];
    approveStockReentry: boolean;
    productId?: number | null;
    note?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSaveExchangePolicy?: (policy: ExchangePolicyConfig) => Promise<{ ok: boolean; error?: string }>;
  onSaveLandingTemplate?: (template: CustomLandingTemplate) => void | Promise<void>;
  onDeleteLandingTemplate?: (templateId: string) => void | Promise<void>;
  landingRedirects?: LandingRedirectRule[];
  landingImportHistory?: LandingImportRecord[];
  landingAnalyticsEvents?: LandingAnalyticsEvent[];
  landingForms?: LandingFormDefinition[];
  landingLeads?: LandingLeadSubmission[];
  landingLeadSettings?: LandingLeadSettings;
  landingAbExperiments?: LandingAbExperiment[];
  onSaveLandingRedirects?: (next: LandingRedirectRule[]) => void;
  onRecordLandingImport?: (record: LandingImportRecord, page?: LandingPage) => void | Promise<void>;
  onTrackLandingEvent?: (ev: Omit<LandingAnalyticsEvent, 'id' | 'timestamp'>) => void;
  onSaveLandingForm?: (form: LandingFormDefinition) => void | Promise<void>;
  onDeleteLandingForm?: (id: string) => void | Promise<void>;
  onUpdateLandingLead?: (lead: LandingLeadSubmission) => void | Promise<void>;
  onSaveLandingLeadSettings?: (settings: LandingLeadSettings) => void | Promise<void>;
  onSaveLandingAbExperiment?: (exp: LandingAbExperiment) => void | Promise<void>;
  onUpdateLandingAbStatus?: (id: string, status: LandingAbExperiment['status']) => void | Promise<void>;
  onSelectLandingAbWinner?: (id: string, winner: 'A' | 'B', applyToPage?: boolean) => void | Promise<void>;
  onRestoreLandingBackup?: (backupJson: unknown) => Promise<{ ok: boolean; landing?: LandingPage; error?: string }>;
  marketingAutomations?: MarketingAutomation[];
  marketingAudiences?: MarketingAudience[];
  marketingEmailCampaigns?: MarketingEmailCampaign[];
  marketingForms?: MarketingForm[];
  marketingChannels?: MarketingChannelConnection[];
  marketingCalendarReminders?: MarketingCalendarReminder[];
  savedMarketingReports?: SavedMarketingReport[];
  chartOfAccounts?: FinanceAccountRecord[];
  journalEntries?: FinanceJournalEntry[];
  taxRules?: FinanceTaxRule[];
  taxRecords?: FinanceTaxRecord[];
  financeBudgets?: FinanceBudgetPlan[];
  paymentMethods?: PaymentMethodConfig[];
  financialTransactions?: FinancialTransactionRecord[];
  financeIncomeEntries?: FinanceIncomeRecord[];
  financeCategories?: FinanceCategoryRecord[];
  financePayables?: FinancePayableRecord[];
  financeReceivables?: FinanceReceivableRecord[];
  financeCashMovements?: FinanceCashMovement[];
  financeAccountTransfers?: FinanceAccountTransfer[];
  financeReconBatches?: FinanceReconciliationBatch[];
  financeAdvances?: FinanceAdvanceRecord[];
  onSaveMarketingAutomations?: (next: MarketingAutomation[]) => void;
  onSaveMarketingAudiences?: (next: MarketingAudience[]) => void;
  onSaveMarketingEmailCampaigns?: (next: MarketingEmailCampaign[]) => void;
  onSaveMarketingForms?: (next: MarketingForm[]) => void;
  onSaveMarketingChannels?: (next: MarketingChannelConnection[]) => void;
  onSaveMarketingCalendarReminders?: (next: MarketingCalendarReminder[]) => void;
  onSaveSavedMarketingReports?: (next: SavedMarketingReport[]) => void;
  onSaveChartOfAccounts?: (next: FinanceAccountRecord[]) => void;
  onSaveJournalEntries?: (next: FinanceJournalEntry[]) => void;
  onSaveTaxRules?: (next: FinanceTaxRule[]) => void;
  onSaveTaxRecords?: (next: FinanceTaxRecord[]) => void;
  onSaveFinanceBudgets?: (next: FinanceBudgetPlan[]) => void;
  onSavePaymentMethods?: (next: PaymentMethodConfig[]) => void;
  onSaveFinancialTransactions?: (next: FinancialTransactionRecord[]) => void;
  onSaveFinanceIncomeEntries?: (next: FinanceIncomeRecord[]) => void;
  onSaveFinanceCategories?: (next: FinanceCategoryRecord[]) => void;
  onSaveFinancePayables?: (next: FinancePayableRecord[]) => void;
  onSaveFinanceReceivables?: (next: FinanceReceivableRecord[]) => void;
  onSaveFinanceCashMovements?: (next: FinanceCashMovement[]) => void;
  onSaveFinanceAccountTransfers?: (next: FinanceAccountTransfer[]) => void;
  onSaveFinanceReconBatches?: (next: FinanceReconciliationBatch[]) => void;
  onSaveFinanceAdvances?: (next: FinanceAdvanceRecord[]) => void;
  onSavePaymentGatewayCredentials?: (payload: {
    methodId: string;
    storeId?: string;
    apiKey?: string;
    secretKey?: string;
    sandboxMode?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  onTestPaymentGateway?: (methodId: string) => Promise<{ ok: boolean; connected?: boolean; message?: string; error?: string }>;
  onExecuteFinanceTransfer?: (payload: {
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    fee?: number;
    date?: string;
    referenceNo?: string;
    notes?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  hrVacancies?: HrJobVacancy[];
  hrCandidates?: HrCandidate[];
  hrOnboardings?: HrOnboardingRecord[];
  hrTrainings?: HrTrainingProgram[];
  hrEmployeeDocuments?: HrEmployeeDocument[];
  hrProfileRequests?: HrProfileUpdateRequest[];
  hrNotices?: HrStaffNotice[];
  hrHolidays?: HrHolidayItem[];
  hrOffboardings?: HrOffboardingRecord[];
  hrCustomRoles?: HrCustomRoleRecord[];
  hrPerformanceReviews?: HrPerformanceReview[];
  hrActivityLogs?: HrActivityLog[];
  onSaveHrVacancies?: (next: HrJobVacancy[]) => void;
  onSaveHrCandidates?: (next: HrCandidate[]) => void;
  onSaveHrOnboardings?: (next: HrOnboardingRecord[]) => void;
  onSaveHrTrainings?: (next: HrTrainingProgram[]) => void;
  onSaveHrEmployeeDocuments?: (next: HrEmployeeDocument[]) => void;
  onSaveHrProfileRequests?: (next: HrProfileUpdateRequest[]) => void;
  onSaveHrNotices?: (next: HrStaffNotice[]) => void;
  onSaveHrHolidays?: (next: HrHolidayItem[]) => void;
  onSaveHrOffboardings?: (next: HrOffboardingRecord[]) => void;
  onSaveHrCustomRoles?: (next: HrCustomRoleRecord[]) => void;
  onSaveHrPerformanceReviews?: (next: HrPerformanceReview[]) => void;
  onSaveHrActivityLogs?: (next: HrActivityLog[]) => void;
  onStaffStatusTransition?: (payload: {
    staffIds: number[];
    targetStatus: 'Active' | 'Inactive';
    reason: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onResetStaffPassword?: (payload: {
    staffId: number;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSavePreOrder?: (po: PreOrder) => void;
  onDeletePreOrder?: (id: number) => void;
  onSaveReturn?: (ret: ReturnRefund) => void;
  onDeleteReturn?: (id: number) => void;
  onProcessReturn?: (payload: ProcessReturnPayload) => Promise<{ ok: boolean; error?: string }>;
  onSaveBrands?: (next: Brand[]) => void;
  onSaveDeliveryMen?: (next: PersonalDeliveryMan[]) => void;
  onAddOrderSource?: (src: string) => void;
  onRemoveOrderSource?: (src: string) => void;
  onAddStockMovement?: (mv: StockMovementRecord) => void;
  onSaveStockTransfers?: (next: StockTransferRecord[]) => void;
  onSaveWarehouses?: (next: Warehouse[]) => void;
  onSaveSuppliers?: (next: Supplier[]) => void;
  onSavePurchases?: (next: PurchaseOrder[]) => void;
  onSaveVariants?: (next: ProductVariant[]) => void;
  onSaveBundles?: (next: ProductBundle[]) => void;
  onSaveStockAudits?: (next: StockAuditRecord[]) => void;
  onSavePriceHistory?: (rec: PriceChangeRecord) => void;
  onSaveApiTokens?: (next: ExternalApiToken[]) => void;
  onSaveThemeSettings?: (next: ThemeSettings) => void;
  onSaveStores?: (next: Store[]) => void;
  onSaveAttendance?: (next: AttendanceEntry[]) => void;
  onSaveLeaves?: (next: LeaveRequestRecord[]) => void;
  onSavePayroll?: (next: PayrollRecord[]) => void;
  onSaveCashierSessions?: (next: CashierSessionRecord[]) => void;
  onSaveCampaign?: (cmp: MarketingCampaign) => void;
  onSaveFlashSale?: (fs: FlashSale) => void;
  onUpdateFlashSale?: (fs: FlashSale) => void;
  onDeleteFlashSale?: (id: number) => void;
  onSaveGiftCard?: (gc: GiftCard) => void;
  onUpdateGiftCard?: (gc: GiftCard) => void;
  onSaveLoyalty?: (ly: LoyaltyAccount) => void;
  onSaveAffiliate?: (af: AffiliatePartner) => void;
  onSavePixel?: (tp: TrackingPixel) => void;
  onDeletePixel?: (id: number) => void;
  onDeleteNewsletterSubscriber?: (id: string) => Promise<void> | void;
  onSaveWebsiteCustomerFeedback?: (fb: WebsiteCustomerFeedback) => void;
  onSaveWebsiteLead?: (lead: WebsiteLead) => void;
  onApproveCashierDeposit?: (
    sessionId: string,
    depositId: string,
    decision: 'Approved' | 'Rejected'
  ) => Promise<{ ok: boolean; error?: string }>;
  onPosExchange?: (payload: {
    originalOrderId: string;
    customer: string;
    phone: string;
    originalItems: any[];
    replacementItems: any[];
    reason?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onTransferStock?: (payload: {
    fromLocation: string;
    toLocation: string;
    items: { productId: number; productName: string; sku: string; qty: number }[];
    note?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onBatchStockAdjust?: (
    entries: { productId: number; adjustType: 'Add' | 'Deduct' | 'Set Exact'; qty: number; location: string; reason: string; note?: string }[]
  ) => Promise<{ ok: boolean; error?: string }>;
  demoMode?: boolean;
  onToggleDemoMode?: (enabled?: boolean) => void;
  onResetDemoData?: () => void;
  onSaveBankMfsAccounts?: (next: import('../types').BankMfsAccount[]) => void;
  onSaveCustomerNotes?: (next: import('../types').CustomerNoteRecord[]) => void;
  onSaveCustomerGroups?: (next: import('../types').CustomerGroupRecord[]) => void;
  onSaveCustomerSegments?: (next: CustomerSegmentRecord[]) => void;
  onSaveCustomerImports?: (next: CustomerImportBatch[]) => void;
  onImportCustomersBatch?: (payload: {
    fileName: string;
    fileType: 'csv' | 'xlsx';
    conflictMode: 'create_only' | 'skip_duplicates' | 'update_existing';
    rows: any[];
  }) => Promise<{ ok: boolean; batch?: CustomerImportBatch; customers?: CrmCustomer[]; error?: string }>;
  onSaveCustomerRiskLogs?: (next: CustomerRiskLogEntry[]) => void;
  onSaveCustomerRiskConfig?: (next: CustomerRiskConfig) => void;
  onSaveCustomerStatusRules?: (next: CustomerStatusRuleConfig) => void;
  onSaveDiscountReferences?: (next: import('../types').DiscountReferenceRecord[]) => void;
  onSaveCustomers?: (next: CrmCustomer[]) => void;
  onSaveSizeGuides?: (next: import('../types').SizeGuideEntry[]) => void;
  onSavePromotionalBanners?: (next: import('../types').PromotionalBannerItem[]) => void;
  onCustomerRegistered?: (customer: import('../types').RegisteredWebCustomer) => void;
  onCartSessionUpdated?: (session: import('../types').GuestCartSession) => void;
  onNewsletterSubscribed?: (subscriber: import('../types').NewsletterSubscriber) => void;
  onSaveExternalConnections?: (next: import('../types').ExternalConnectionConfig[]) => void;
  onSaveProductsBatch?: (next: Product[]) => void;
  onRefreshApiLogs?: () => Promise<void>;
  onRefreshServerState?: () => Promise<void> | void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;

  // Dynamic Categories, Referrals & Storefront CMS
  dynamicCategories?: DynamicCategory[];
  referralConfig?: ReferralCampaignConfig;
  referrers?: ReferralCustomerRecord[];
  referralRewards?: ReferralOrderReward[];
  customerReviews?: CustomerReview[];
  homepageSections?: HomepageSectionConfig[];

  // Additional Mutators
  onSaveCategory?: (category: DynamicCategory) => void;
  onDeleteCategory?: (id: string) => void;
  onSaveReferralConfig?: (cfg: ReferralCampaignConfig) => void;
  onCreateReferrer?: (rec: ReferralCustomerRecord) => void;
  onApproveReward?: (id: string) => void;
  onRejectReward?: (id: string, reason: string) => void;
  onAdjustDiscount?: (referrerId: string, amount: number) => void;
  onSaveHomepageSections?: (sections: HomepageSectionConfig[]) => void;
  onApproveReview?: (id: string) => void;
  onRejectReview?: (id: string) => void;
  onReplyReview?: (id: string, reply: string) => void;

  // Extended Website Management Props
  shopLookConfig?: ShopLookConfig;
  websiteCollections?: WebsiteCollection[];
  membershipTiers?: MembershipTier[];
  loyaltyRules?: LoyaltyRuleConfig;
  offerCampaigns?: WebsiteOfferCampaign[];
  deliveryConfig?: WebsiteDeliveryConfig;
  paymentConfig?: WebsitePaymentConfig;
  productDisplayConfig?: ProductDisplayConfig;
  affiliateConfig?: AffiliateConfig;
  affiliateCommissions?: AffiliateCommissionRecord[];
  affiliatePayouts?: AffiliatePayoutRecord[];
  websiteCustomerMessages?: WebsiteCustomerMessage[];
  websiteNotificationLogs?: WebsiteNotificationLog[];
  websiteNotificationSettings?: WebsiteNotificationSettings;
  searchQueryLogs?: SearchQueryLog[];
  onSaveShopLookConfig?: (next: ShopLookConfig) => void;
  onSaveWebsiteCollections?: (next: WebsiteCollection[]) => void;
  onSaveMembershipTiers?: (next: MembershipTier[]) => void;
  onSaveLoyaltyRules?: (next: LoyaltyRuleConfig) => void;
  onSaveOfferCampaigns?: (next: WebsiteOfferCampaign[]) => void;
  onSaveDeliveryConfig?: (next: WebsiteDeliveryConfig) => void;
  onSavePaymentConfig?: (next: WebsitePaymentConfig) => void;
  onSaveProductDisplayConfig?: (next: ProductDisplayConfig) => void;
  onSaveAffiliateConfig?: (next: AffiliateConfig) => void;
  onSaveRegisteredCustomers?: (next: import('../types').RegisteredWebCustomer[]) => void;
  onSaveWebsiteCustomerMessages?: (next: WebsiteCustomerMessage[]) => void;
  onSaveWebsiteNotificationSettings?: (next: WebsiteNotificationSettings) => void;
  onVerifyBankTransfer?: (orderId: number, decision: 'Verified' | 'Rejected' | 'Refunded' | 'Awaiting Verification', note?: string) => Promise<{ ok: boolean; error?: string }>;
  onProcessAffiliatePayout?: (payload: {
    action: 'approve' | 'payout';
    commissionIds?: string[];
    affiliatePhone?: string;
    affiliateName?: string;
    method?: 'bKash' | 'Nagad' | 'Bank Transfer' | 'Store Credit';
    referenceId?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSaveReviewsBatch?: (next: CustomerReview[]) => void;
  onSaveCouponsBatch?: (next: PromoCode[]) => void;

  // Core Mutators
  onSaveProduct: (product: Product) => Promise<{ success: boolean; error?: string }>;
  onDeleteProduct: (id: number) => Promise<{ success: boolean; error?: string }>;
  onSaveOrder: (order: Order) => void;
  onUpdateOrderStatus?: (orderId: number, status: OrderStatus | string, reason?: string) => void;
  onDeleteOrder: (id: number) => void;
  onRestoreOrder?: (id: number) => void;
  onPermanentDeleteOrder?: (id: number) => void;
  onSaveStaff: (member: StaffMember) => void;
  onDeleteStaff: (id: number) => void;
  onSaveCourier: (courier: CourierServiceType) => void;
  onDeleteCourier: (id: number) => void;
  onSaveSettlement: (st: CodSettlement) => void;
  onSaveExpense: (exp: ExpenseRecord) => void;
  onSaveExpenses?: (next: ExpenseRecord[]) => void;
  onSaveReconciliation: (rec: ReconciliationRecord) => void;
  onSaveConfig: (cfg: SystemConfig) => void;
  onSaveWebsite: (w: Website) => void;
  onDeleteWebsite: (id: number) => void;
  onSaveLanding: (l: LandingPage) => void;
  onDeleteLanding: (id: number) => void;
  onSaveMerchant: (m: Merchant) => void;
  onDeleteMerchant: (id: number) => void;
  onSaveCoupon: (c: PromoCode) => void;
  onToggleBlacklist: (id: number) => void;
  onUpdateApproval: (id: number, status: 'Approved' | 'Rejected') => void;
  onDeleteDocument: (id: number) => void;
  onUpdateDocument?: (doc: DocumentFile) => void;
  onUpdateCredentials: (newUser: string, newPass: string) => boolean;
  onExportCSV: () => void;
  onClearAllData: () => void;
  onBackupJSON: () => void;
  onRestoreJSON: (file: File) => void;
  onClearNotifications?: () => void;
  onOpenPublicSection?: (section: 'dress' | 'skincare' | 'beauty_parlour') => void;

  // Beauty Parlour Domain State & Mutators
  beautyConfig?: BeautyParlourConfig;
  beautyBranches?: BeautyBranch[];
  beautyCategories?: BeautyServiceCategory[];
  beautyServices?: BeautyService[];
  beautyAddons?: BeautyServiceAddon[];
  beautyPackages?: BeautyPackage[];
  beautySpecialists?: BeautySpecialist[];
  beautyBookings?: BeautyBooking[];
  beautyGallery?: BeautyGalleryItem[];
  onSaveBeautyConfig?: (next: BeautyParlourConfig) => void;
  onSaveBeautyBranches?: (next: BeautyBranch[]) => void;
  onSaveBeautyCategories?: (next: BeautyServiceCategory[]) => void;
  onSaveBeautyServices?: (next: BeautyService[]) => void;
  onSaveBeautyAddons?: (next: BeautyServiceAddon[]) => void;
  onSaveBeautyPackages?: (next: BeautyPackage[]) => void;
  onSaveBeautySpecialists?: (next: BeautySpecialist[]) => void;
  onSaveBeautyGallery?: (next: BeautyGalleryItem[]) => void;
  onCreateBeautyBooking?: (payload: Record<string, any>) => Promise<{ ok: boolean; booking?: BeautyBooking; error?: string }>;
  onBeautyBookingAction?: (bookingId: string, payload: Record<string, any>) => Promise<{ ok: boolean; booking?: BeautyBooking; error?: string }>;
  onToggleBeautyBlockedSlot?: (payload: Record<string, any>) => Promise<{ ok: boolean; error?: string }>;
  onBeautyReviewAction?: (
    reviewId: string,
    payload: { action: 'approve' | 'reject' | 'hide' | 'reply' | 'report' | 'delete'; reply?: string }
  ) => Promise<{ ok: boolean; error?: string }>;

  // Selected entities for editing
  orderToEdit?: Order | null;
  onCancelOrderEdit?: () => void;
}

const OVERVIEW_PAGES = [
  'dashboard',
  'business_analytics',
  'sales_analytics',
  'live_activity_summary',
  'live_activity',
  'notification_center',
];

const BEAUTY_PARLOUR_PAGES = [
  ...BEAUTY_PARLOUR_CANONICAL_PAGE_IDS,
  ...Object.keys(BEAUTY_PARLOUR_ROUTE_ALIASES),
];

const WEBSITE_PAGES = [
  'website_overview',
  'website_orders',
  'website_customers',
  'website_domains',
  'homepage_management',
  'website_header',
  'website_navigation',
  'banners_sliders',
  'website_content',
  'website_pages',
  'website_policies',
  'category_page_design',
  'product_page_design',
  'checkout_design',
  'website_footer',
  'seo_management',
  'site_assets',
  'website_catalogue',
  'website_catalogue_mkt',
  'website_reviews',
  'customer_reviews_mkt',
  'website_leads',
  'websiteLeads',
  'website_customer_notes',
  'website_cart_products',
  'website_wishlist',
  'website_shop_the_look',
  'website_offers',
  'website_membership',
  'website_affiliates',
  'website_payments_delivery',
  'website_notifications',
  'website_seo_search',
  'website_newsletter',
  'analytics_tracking',
  'pixels',
  'website_settings',
  'website_preview',
  'publishing_history',
  'media_library',
  'image_manager',
  'imageManager',
  'website_registered_customers',
  'abandoned_carts',
  'websites',
  'theme',
  ...WEBSITE_GROUP_ROUTE_IDS,
];

const LANDING_PAGES = [
  'landing_overview',
  'landing_pages.overview',
  'landing_templates',
  'all_landing_pages',
  'landings',
  'create_landing_page',
  'visual_builder',
  'import_landing_page',
  'landing_forms_leads',
  'landing_forms',
  'landing_settings',
  'landing_leads',
  'landing_analytics',
  'landing_history',
  'landing_pages.all',
  'landing_pages.create',
  'landing_pages.import',
  'landing_pages.templates',
  'landing_pages.builder',
  'landing_pages.forms',
  'landing_pages.leads',
  'landing_pages.analytics',
];

const MARKETING_PAGES = [
  'marketing_dashboard',
  'marketing_overview',
  'marketing',
  'discount_campaigns',
  'campaigns',
  'marketing_campaigns',
  'promo_codes_coupons',
  'coupons',
  'marketing_automations',
  'automations',
  'marketing_audiences',
  'audiences',
  'marketing_newsletter',
  'marketing_email',
  'email_marketing',
  'marketing_referrals',
  'affiliates',
  'marketing_forms',
  'forms',
  'marketing_channels',
  'ads_channels',
  'marketing_ads_channels',
  'marketing_analytics',
  'marketing_calendar',
  'calendar',
  'marketing_reports',
  'flashSales',
  'giftCards',
  'loyalty',
  'sms_marketing',
  'social_inbox',
];

const ORDER_PAGES = [
  'all_orders',
  'orders',
  'manual_orders',
  'manualOrder',
  'create_order',
  'manual_order_list',
  'showroom_orders',
  'preorders',
  'return_requests',
  'returns',
  'exchange_requests',
  'exchange',
  'order_sources',
  'deleted_orders',
  'order_audit_history',
  'pending_orders',
  'confirmed_orders',
  'processing_orders',
  'ready_to_ship',
  'shipped_orders',
  'delivered_orders',
  'hold_orders',
  'cancelled_orders',
  'returned_orders',
  'failed_deliveries',
  'sheet_management',
  ...SHEET_MANAGEMENT_PAGE_IDS,
  'ai_order',
  'custom_dress_production',
  ...CUSTOM_DRESS_PAGE_IDS,
];

const POS_PAGES = [
  'pos_dashboard',
  'showroom_overview',
  'pos_terminal_dashboard',
  'pos_overview',
  'pos_reports',
  'new_sale',
  'new_showroom_sale',
  'new_pos_sale',
  'counter_billing',
  'pos',
  'sales_history',
  'showroom_sales',
  'held_bills',
  'pos_held_bills',
  'showroom_held_bills',
  'pos_returns',
  'showroom_returns',
  'cashier_sessions',
  'pos_sessions',
  'showroom_sessions',
  'cash_handover',
  'pos_cash_handover',
  'showroom_inventory',
  'stock_requests',
  'showroom_stock_requests',
  'pos_stock_requests',
  'showroom_customers',
];

const PRODUCT_PAGES = [
  'all_product_analysis',
  'products.all_analysis',
  'product_catalogue',
  'products',
  'products.catalog',
  'add_product',
  'products.create',
  'categories_brands',
  'products.categories_brands',
  'categories',
  'collections',
  'brands',
  'product_variants',
  'products.variants_sizes',
  'product_attributes',
  'variants',
  'bundles',
  'size_guide_management',
  'products.size_guides',
  'inventory_overview',
  'inventory.overview',
  'stock_ledger',
  'inventory.ledger',
  'low_stock_alerts',
  'inventory.low_stock',
  'stock_transfers',
  'inventory.transfer',
  'stock_adjustment',
  'inventory.adjustment',
  'warehouses',
  'locations',
  'inventory.locations',
  'stock_audit',
  'stockAudit',
  'price_history',
  'priceHistory',
];

const PURCHASE_PAGES = [
  'purchase_orders',
  'inventory.purchase_orders',
  'purchase.orders',
  'goods_received',
  'inventory.receiving',
  'purchase.receiving',
  'purchase_list',
  'purchase.list',
  'suppliers',
  'inventory.suppliers',
  'purchase.suppliers',
];

const CUSTOMER_PAGES = [
  'all_customers',
  'add_customer',
  'customers',
  'crm',
  'customer_groups',
  'customer_segments',
  'customer_statements',
  'customer_360',
  'customer_discounts',
  'vip_customers',
  'purchase_history',
  'referral_management',
  'referrals',
  'customer_import',
  'import_customers',
  'fraud_checker',
  'fraud_check',
  'customer_support',
  'tickets',
  'customer_notes',
  'customer_details',
  'customer_reviews',
  'crm_flash_sales',
  'crm_gift_cards',
  'crm_loyalty',
  'crm_affiliates',
  'crm_campaigns',
];

const DELIVERY_PAGES = [
  'courier_overview',
  'courier.overview',
  'courier_list',
  'courier.list',
  'courier_shipments',
  'courier.shipments',
  'courier_tracking',
  'courier.tracking',
  'personal_delivery',
  'courier.personal_delivery',
  'courier_returns',
  'courier.returns',
  'courier_cod',
  'courier.cod',
  'courier_api_logs',
  'courier.api_logs',
  'courier.delivery',
  // Legacy route IDs preserved cleanly
  'courier_dashboard',
  'courier_services',
  'add_courier',
  'couriers',
  'bulk_courier_booking',
  'courier_bookings',
  'parcel_tracking',
  'delivery_charges',
  'delivery',
  'cod_management',
  'codSettlement',
  'courier_settlements',
  'failed_deliveries_log',
  'return_shipments',
  'courier_reports',
];

const PAYMENT_PAGES = [
  'financial_dashboard',
  'payments_overview',
  'reports',
  'accounting',
  'reportsAccounting',
  'transactions',
  'payment_verification',
  'payment_methods',
  'bank_settlement_accounts',
  'reconciliation',
  'cod_settlements_pay',
  'receivables',
  'accounts_cashbook',
  'cash_management',
  'income_entries',
  'expense_entries',
  'expense_categories',
  'supplier_payments',
  'payables',
  'expenses',
  'customer_vendor_dues',
  'profit_loss',
  'financial_reports',
  'accounting_reports',
  'financial_audit_logs',
  'financial_ledger',
  'payouts_transfers',
  'receipts',
  'failed_payments',
  'refunds',
  'disputes_chargebacks',
  'chart_of_accounts',
  'coa',
  'journal_entries',
  'journal',
  'tax_management',
  'tax',
  'vat',
  'finance_budget',
  'budget',
  'courier_cod_settlement',
  'advance_payments',
  'accounting_ledger',
];

const HR_STAFF_PAGES = [
  'hr_dashboard',
  'hr_overview',
  'staff_directory',
  'staff',
  'add_staff',
  'hr_recruitment',
  'recruitment',
  'hr_onboarding',
  'onboarding',
  'roles_matrix',
  'roles_permissions',
  'attendance',
  'my_attendance',
  'leave_management',
  'shift_management',
  'payroll',
  'operational_tasks',
  'internal_approvals',
  'approvals',
  'staff_performance',
  'hr_training',
  'training',
  'hr_documents',
  'employee_documents',
  'hr_self_service',
  'self_service',
  'hr_offboarding',
  'offboarding',
  'staff_activity_logs',
  'hr_reports',
];

const REPORTS_PAGES = [
  'reports_overview',
  'report_sales',
  'report_sales_orders',
  'report_finance',
  'report_products_inventory',
  'report_customers_growth',
  'report_operations',
  'report_product_performance',
  'report_inventory_valuation',
  'report_showroom_sales',
  'report_website_vs_manual',
  'report_courier_performance',
  'report_cod_collection',
  'report_customer_vip',
  'report_referrals',
  'report_landing_conversion',
  'report_marketing_roi',
  'report_expense',
  'report_profit_loss',
  'report_return_exchange',
  'report_staff_performance',
  'report_beauty_parlour',
];

const INTEGRATION_PAGES = [
  'integration_management',
  'integrations',
  'integrations_overview',
  'integration_connections',
  'connections',
  'website_connect',
  'store_sync',
  'integration_sync_logs',
  'sync_logs',
  'tracking_analytics',
  'order_security',
  'api_management',
  'api_configuration',
  'endpoints',
  'api_key_management',
  'api_tokens',
  'webhooks',
  'apiWebhooks',
  'api_request_logs',
  'request_logs',
  'api_error_logs',
  'error_logs',
  'api_docs',
  'developer_documentation',
];

const LEGACY_OPERATIONS_PAGES = [
  'outlets_showrooms',
  'merchants',
  'business_activity_records',
];

export const AppRouter: React.FC<AppRouterProps> = (props) => {
  const { currentPage, userRole = 'Admin' } = props;
  const canonicalPage = resolveCanonicalPageId(currentPage);

  // Route-level RBAC module verification mapped to the active main menus
  const getModuleForPage = (rawId: string): AppModule => {
    const pageId = resolveCanonicalPageId(rawId);
    if (pageId === 'notification_center' || rawId === 'notification_center') return 'notifications';
    if (OVERVIEW_PAGES.includes(pageId) || OVERVIEW_PAGES.includes(rawId)) return 'overview';
    if (DRESS_PAGE_IDS.includes(pageId) || DRESS_PAGE_IDS.includes(rawId)) {
      return permissionService.canAccessModule(userRole, 'products') ? 'products' : 'dress';
    }
    if (SKINCARE_PAGE_IDS.includes(pageId) || SKINCARE_PAGE_IDS.includes(rawId)) {
      return permissionService.canAccessModule(userRole, 'products') ? 'products' : 'skincare';
    }
    if (BEAUTY_PARLOUR_PAGES.includes(pageId) || BEAUTY_PARLOUR_PAGES.includes(rawId)) return 'beauty-parlour';
    if (REPORTS_PAGES.includes(pageId) || REPORTS_PAGES.includes(rawId)) return 'reports';
    if (ORDER_PAGES.includes(pageId) || ORDER_PAGES.includes(rawId)) return 'orders';
    if (POS_PAGES.includes(pageId) || POS_PAGES.includes(rawId)) return 'sales-pos';
    if (PRODUCT_PAGES.includes(pageId) || PRODUCT_PAGES.includes(rawId)) return 'products';
    if (PURCHASE_PAGES.includes(pageId) || PURCHASE_PAGES.includes(rawId)) return 'purchase';
    if (CUSTOMER_PAGES.includes(pageId) || CUSTOMER_PAGES.includes(rawId)) return 'customers';
    if (DELIVERY_PAGES.includes(pageId) || DELIVERY_PAGES.includes(rawId)) return 'delivery';
    if (LANDING_PAGES.includes(pageId) || LANDING_PAGES.includes(rawId)) return 'landing-pages';
    if (MARKETING_PAGES.includes(pageId) || MARKETING_PAGES.includes(rawId)) return 'marketing';
    if (WEBSITE_PAGES.includes(pageId) || WEBSITE_PAGES.includes(rawId)) return 'website';
    if (PAYMENT_PAGES.includes(pageId) || PAYMENT_PAGES.includes(rawId)) return 'payments';
    if (HR_STAFF_PAGES.includes(pageId) || HR_STAFF_PAGES.includes(rawId)) return 'hr-staff';
    if (INTEGRATION_PAGES.includes(pageId) || INTEGRATION_PAGES.includes(rawId)) return 'integrations';
    return 'settings';
  };

  const resolvedModule = getModuleForPage(currentPage);
  const canAccessMod =
    canonicalPage === 'hr_self_service' ||
    (canonicalPage === 'all_product_analysis' &&
      permissionService.hasPermission(userRole, 'all_product_analysis.view', props.staffGrantedPermissions))
      ? true
      : permissionService.canAccessModule(userRole, resolvedModule);
  const websiteGroupForRoute = isWebsiteGroupRoute(canonicalPage)
    ? getWebsiteGroupForPage(canonicalPage)
    : isWebsiteGroupRoute(currentPage)
    ? getWebsiteGroupForPage(currentPage)
    : undefined;
  const canAccessPg = websiteGroupForRoute
    ? websiteGroupForRoute.items.some((item) =>
        permissionService.canAccessPage(userRole, item.id, props.staffAllowedPages)
      )
    : (permissionService.canAccessPage(userRole, canonicalPage, props.staffAllowedPages) ||
        permissionService.canAccessPage(userRole, currentPage, props.staffAllowedPages)) &&
      (resolvedModule !== 'beauty-parlour' ||
        permissionService.hasBeautyPagePermission(userRole, canonicalPage, props.staffGrantedPermissions)) &&
      (resolvedModule !== 'customers' ||
        permissionService.hasCrmPagePermission(userRole, canonicalPage, props.staffGrantedPermissions)) &&
      (resolvedModule !== 'landing-pages' ||
        permissionService.hasLandingPagePermission(userRole, canonicalPage, props.staffGrantedPermissions)) &&
      (resolvedModule !== 'marketing' ||
        permissionService.hasMarketingPagePermission(userRole, canonicalPage, props.staffGrantedPermissions)) &&
      (resolvedModule !== 'settings' ||
        permissionService.hasSettingsPagePermission(userRole, canonicalPage, props.staffGrantedPermissions)) &&
      (!isSheetManagementRoute(canonicalPage) ||
        permissionService.hasSheetManagementPagePermission(userRole, canonicalPage, props.staffGrantedPermissions)) &&
      (canonicalPage !== 'ai_order' ||
        permissionService.hasPermission(userRole, 'ai_order.view', props.staffGrantedPermissions)) &&
      (canonicalPage !== 'all_product_analysis' ||
        permissionService.hasPermission(userRole, 'all_product_analysis.view', props.staffGrantedPermissions));

  if (!canAccessMod || !canAccessPg) {
    const isBn = props.lang === 'bn';
    return (
      <div className="max-w-lg mx-auto my-12 p-6 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-error-border)] text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] mx-auto flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-[var(--admin-text)]">
          {isBn ? 'অনুমতি সীমাবদ্ধ' : 'Unauthorized Role Access Blocked'}
        </h3>
        <p className="text-xs text-[var(--admin-text-muted)] leading-relaxed">
          {isBn
            ? `আপনার বর্তমান রোল "${userRole}" এই পেজে (${currentPage}) প্রবেশের অনুমতি রাখে না। অনুগ্রহ করে অ্যাডমিনিস্ট্রেটরের সাথে যোগাযোগ করুন অথবা অনুমোদিত রোলে পরিবর্তন করুন।`
            : `Your current role "${userRole}" does not have permission to access page "${currentPage}". Switch to an authorized role or return to Dashboard.`}
        </p>
        <button
          type="button"
          onClick={() => props.onNavigate('dashboard')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] active:bg-[#0A1830] text-white keep-white text-xs font-bold cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isBn ? 'ড্যাশবোর্ডে ফিরে যান' : 'Return to Dashboard'}</span>
        </button>
      </div>
    );
  }

  // Active orders (exclude soft-deleted orders from analytics/reports/POS/finance/delivery)
  const activeOrders = props.orders.filter((o) => !o.deletedAt);

  // 1 & 13. OVERVIEW & NOTIFICATIONS
  if (OVERVIEW_PAGES.includes(currentPage) || OVERVIEW_PAGES.includes(canonicalPage)) {
    return (
      <OverviewRouter
        pageId={canonicalPage}
        orders={activeOrders}
        products={props.products}
        variants={props.variants}
        guestCartSessions={props.guestCartSessions}
        merchants={props.merchants}
        customers={props.customers}
        couriers={props.couriers}
        approvals={props.approvals}
        config={props.config}
        staff={props.staff}
        lang={props.lang}
        onNavigate={props.onNavigate}
        onUpdateOrderStatus={props.onUpdateOrderStatus as any}
        onSaveProduct={props.onSaveProduct as any}
      />
    );
  }

  // 12. REPORTS & ANALYTICS
  if (REPORTS_PAGES.includes(currentPage) || REPORTS_PAGES.includes(canonicalPage)) {
    return (
      <ReportsRouter
        pageId={canonicalPage}
        rawPageId={currentPage}
        orders={activeOrders}
        products={props.products}
        expenses={props.expenses}
        customers={props.customers}
        registeredCustomers={props.registeredCustomers}
        customerGroups={props.customerGroups}
        customerSegments={props.customerSegments}
        customerReviews={props.customerReviews}
        customerImports={props.customerImports}
        referrers={props.referrers}
        rewards={props.referralRewards}
        landings={props.landings}
        landingAnalyticsEvents={props.landingAnalyticsEvents}
        websiteLeads={props.websiteLeads}
        coupons={props.coupons}
        campaigns={props.campaigns}
        returns={props.returns}
        exchanges={props.exchanges}
        returnInventoryHistory={props.returnInventoryHistory}
        purchases={props.purchases}
        stockMovements={props.stockMovements}
        stockAudits={props.stockAudits}
        couriers={props.couriers}
        staff={props.staff}
        attendanceRecords={props.attendanceRecords}
        settlements={props.settlements}
        financialTransactions={props.financialTransactions}
        financeIncomeEntries={props.financeIncomeEntries}
        cashierSessions={props.cashierSessions}
        beautyBookings={props.beautyBookings}
        beautyServices={props.beautyServices}
        beautyCategories={props.beautyCategories}
        beautyPackages={props.beautyPackages}
        beautyBranches={props.beautyBranches}
        beautySpecialists={props.beautySpecialists}
        guestCartSessions={props.guestCartSessions}
        userRole={String(userRole)}
        staffGrantedPermissions={props.staffGrantedPermissions}
        onNotify={props.onNotify}
        onNavigate={props.onNavigate}
        lang={props.lang}
      />
    );
  }

  // DRESS & SKINCARE DIVISION MODULES
  if (DRESS_PAGE_IDS.includes(currentPage) || DRESS_PAGE_IDS.includes(canonicalPage)) {
    return (
      <DivisionManagementRouter
        division="Dress"
        pageId={canonicalPage}
        products={props.products}
        orders={activeOrders}
        dynamicCategories={props.dynamicCategories}
        suppliers={props.suppliers}
        stockMovements={props.stockMovements}
        config={props.config}
        promotionalBanners={props.promotionalBanners}
        offerCampaigns={props.offerCampaigns}
        customerReviews={props.customerReviews}
        userRole={String(userRole)}
        lang={props.lang}
        onSaveProduct={props.onSaveProduct}
        onSaveProductsBatch={props.onSaveProductsBatch}
        onDeleteProduct={props.onDeleteProduct}
        onSaveCategory={props.onSaveCategory}
        onDeleteCategory={props.onDeleteCategory}
        onSaveConfig={props.onSaveConfig}
        onSavePromotionalBanners={props.onSavePromotionalBanners}
        onSaveOfferCampaigns={props.onSaveOfferCampaigns}
        onApproveReview={props.onApproveReview}
        onRejectReview={props.onRejectReview}
        onReplyReview={props.onReplyReview}
        onOpenPublicSection={props.onOpenPublicSection}
        onNavigate={props.onNavigate}
        onNotify={props.onNotify}
      />
    );
  }

  if (SKINCARE_PAGE_IDS.includes(currentPage) || SKINCARE_PAGE_IDS.includes(canonicalPage)) {
    return (
      <DivisionManagementRouter
        division="Skincare"
        pageId={canonicalPage}
        products={props.products}
        orders={activeOrders}
        dynamicCategories={props.dynamicCategories}
        suppliers={props.suppliers}
        stockMovements={props.stockMovements}
        config={props.config}
        promotionalBanners={props.promotionalBanners}
        offerCampaigns={props.offerCampaigns}
        customerReviews={props.customerReviews}
        userRole={String(userRole)}
        lang={props.lang}
        onSaveProduct={props.onSaveProduct}
        onSaveProductsBatch={props.onSaveProductsBatch}
        onDeleteProduct={props.onDeleteProduct}
        onSaveCategory={props.onSaveCategory}
        onDeleteCategory={props.onDeleteCategory}
        onSaveConfig={props.onSaveConfig}
        onSavePromotionalBanners={props.onSavePromotionalBanners}
        onSaveOfferCampaigns={props.onSaveOfferCampaigns}
        onApproveReview={props.onApproveReview}
        onRejectReview={props.onRejectReview}
        onReplyReview={props.onReplyReview}
        onOpenPublicSection={props.onOpenPublicSection}
        onNavigate={props.onNavigate}
        onNotify={props.onNotify}
      />
    );
  }

  // BEAUTY PARLOUR MODULE
  if (BEAUTY_PARLOUR_PAGES.includes(currentPage) || BEAUTY_PARLOUR_PAGES.includes(canonicalPage)) {
    const noop = () => {};
    const noopAsync = async () => ({ ok: false, error: 'Handler not bound' });
    return (
      <BeautyParlourRouter
        pageId={currentPage}
        onNavigate={props.onNavigate}
        lang={props.lang}
        userRole={String(userRole)}
        staffGrantedPermissions={props.staffGrantedPermissions}
        beautyConfig={props.beautyConfig || INITIAL_BEAUTY_PARLOUR_CONFIG}
        beautyBranches={props.beautyBranches || []}
        beautyCategories={props.beautyCategories || []}
        beautyServices={props.beautyServices || []}
        beautyAddons={props.beautyAddons || []}
        beautyPackages={props.beautyPackages || []}
        beautySpecialists={props.beautySpecialists || []}
        beautyBookings={props.beautyBookings || []}
        beautyGallery={props.beautyGallery || []}
        products={props.products}
        hrStaff={props.staff}
        customers={props.customers}
        customerReviews={props.customerReviews || []}
        offerCampaigns={props.offerCampaigns || []}
        coupons={props.coupons}
        bankMfsAccounts={props.bankMfsAccounts}
        onSaveBeautyConfig={props.onSaveBeautyConfig || noop}
        onSaveBeautyBranches={props.onSaveBeautyBranches || noop}
        onSaveBeautyCategories={props.onSaveBeautyCategories || noop}
        onSaveBeautyServices={props.onSaveBeautyServices || noop}
        onSaveBeautyAddons={props.onSaveBeautyAddons || noop}
        onSaveBeautyPackages={props.onSaveBeautyPackages || noop}
        onSaveBeautySpecialists={props.onSaveBeautySpecialists || noop}
        onSaveBeautyGallery={props.onSaveBeautyGallery || noop}
        onCreateBeautyBooking={props.onCreateBeautyBooking || noopAsync}
        onBeautyBookingAction={props.onBeautyBookingAction || noopAsync}
        onToggleBeautyBlockedSlot={props.onToggleBeautyBlockedSlot || noopAsync}
        onBeautyReviewAction={props.onBeautyReviewAction || noopAsync}
        onSaveOfferCampaigns={props.onSaveOfferCampaigns}
        onSaveCoupon={props.onSaveCoupon}
        onSaveCouponsBatch={props.onSaveCouponsBatch}
        onSaveProduct={props.onSaveProduct}
        onNotify={props.onNotify}
      />
    );
  }

  // 3. ORDER MANAGEMENT (receives full orders so Deleted Orders 30-day trash can list soft-deleted records)
  if (ORDER_PAGES.includes(currentPage) || ORDER_PAGES.includes(canonicalPage)) {
    return (
      <OrdersRouter
        pageId={ORDER_PAGES.includes(currentPage) ? currentPage : canonicalPage}
        orders={props.orders}
        products={props.products}
        customers={props.customers}
        couriers={props.couriers}
        staff={props.staff}
        stores={props.stores}
        warehouses={props.warehouses}
        bankMfsAccounts={props.bankMfsAccounts}
        config={props.config}
        exchanges={props.exchanges}
        inspections={props.inspections}
        preorders={props.preorders}
        returns={props.returns}
        returnInventoryHistory={props.returnInventoryHistory}
        deliveryMen={props.deliveryMen}
        customOrderSources={props.customOrderSources}
        userRole={userRole}
        userName={props.userName || props.config.user}
        staffGrantedPermissions={props.staffGrantedPermissions}
        onSaveOrder={props.onSaveOrder}
        onSaveConfig={props.onSaveConfig}
        onUpdateStatus={props.onUpdateOrderStatus}
        onDeleteOrder={props.onDeleteOrder}
        onRestoreOrder={props.onRestoreOrder}
        onPermanentDeleteOrder={props.onPermanentDeleteOrder}
        onSaveExchange={props.onSaveExchange}
        onUpdateExchangeStatus={props.onUpdateExchangeStatus}
        onReceiveAcceptExchange={props.onReceiveAcceptExchange}
        onSavePreOrder={props.onSavePreOrder}
        onDeletePreOrder={props.onDeletePreOrder}
        onSaveReturn={props.onSaveReturn}
        onDeleteReturn={props.onDeleteReturn}
        onProcessReturn={props.onProcessReturn}
        onSaveDeliveryMen={props.onSaveDeliveryMen}
        onAddOrderSource={props.onAddOrderSource}
        onRemoveOrderSource={props.onRemoveOrderSource}
        onRefreshServerState={props.onRefreshServerState}
        onNotify={props.onNotify}
        orderToEdit={props.orderToEdit}
        onCancelEdit={props.onCancelOrderEdit}
        onNavigate={props.onNavigate}
        lang={props.lang}
      />
    );
  }

  // 4. SHOWROOM SALES / POS
  if (POS_PAGES.includes(currentPage) || POS_PAGES.includes(canonicalPage)) {
    return (
      <SalesPosRouter
        pageId={POS_PAGES.includes(currentPage) ? currentPage : canonicalPage}
        products={props.products}
        orders={activeOrders}
        exchanges={props.exchanges}
        config={props.config}
        cashierSessions={props.cashierSessions}
        warehouses={props.warehouses}
        stores={props.stores}
        stockTransfers={props.stockTransfers}
        onSaveStockTransfers={props.onSaveStockTransfers}
        onSaveCashierSessions={props.onSaveCashierSessions}
        onApproveCashierDeposit={props.onApproveCashierDeposit}
        onPosExchange={props.onPosExchange}
        onSaveOrder={props.onSaveOrder}
        onCompletePosSale={props.onCompletePosSale}
        heldBills={props.heldPosBills}
        onParkHeldBill={props.onParkHeldBill}
        onResumeHeldBill={props.onResumeHeldBill}
        onDeleteHeldBill={props.onDeleteHeldBill}
        onUpdateOrderStatus={props.onUpdateOrderStatus}
        onNotify={props.onNotify}
        onNavigate={props.onNavigate}
        userName={props.userName || props.config.user}
        userRole={userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
      />
    );
  }

  // 5 & 6. PRODUCTS, INVENTORY & PURCHASE
  if (
    PRODUCT_PAGES.includes(currentPage) ||
    PRODUCT_PAGES.includes(canonicalPage) ||
    PURCHASE_PAGES.includes(currentPage) ||
    PURCHASE_PAGES.includes(canonicalPage)
  ) {
    return (
      <ProductsRouter
        pageId={
          PRODUCT_PAGES.includes(currentPage) || PURCHASE_PAGES.includes(currentPage)
            ? currentPage
            : canonicalPage
        }
        products={props.products}
        categories={props.dynamicCategories}
        brands={props.brands}
        suppliers={props.suppliers}
        purchases={props.purchases}
        warehouses={props.warehouses}
        variants={props.variants}
        bundles={props.bundles}
        stockAudits={props.stockAudits}
        stockMovements={props.stockMovements}
        stockTransfers={props.stockTransfers}
        returnInventoryHistory={props.returnInventoryHistory}
        inspections={props.inspections}
        orders={activeOrders}
        stores={props.stores}
        priceHistory={props.priceHistory}
        onSavePriceHistory={props.onSavePriceHistory}
        onSaveProduct={props.onSaveProduct}
        onDeleteProduct={props.onDeleteProduct}
        onSaveCategory={props.onSaveCategory}
        onDeleteCategory={props.onDeleteCategory}
        onSaveBrands={props.onSaveBrands}
        onSaveSuppliers={props.onSaveSuppliers}
        onSavePurchases={props.onSavePurchases}
        onSaveWarehouses={props.onSaveWarehouses}
        onSaveVariants={props.onSaveVariants}
        onSaveBundles={props.onSaveBundles}
        onSaveStockAudits={props.onSaveStockAudits}
        onAddStockMovement={props.onAddStockMovement}
        onSaveStockTransfers={props.onSaveStockTransfers}
        onTransferStock={props.onTransferStock}
        onBatchStockAdjust={props.onBatchStockAdjust}
        onInspectReturnedProduct={props.onInspectReturnedProduct}
        config={props.config}
        onSaveConfig={props.onSaveConfig}
        sizeGuides={props.sizeGuides}
        onSaveSizeGuides={props.onSaveSizeGuides}
        productAttributes={props.productAttributes}
        onSaveProductAttributes={props.onSaveProductAttributes}
        onSaveProductsBatch={props.onSaveProductsBatch}
        onNotify={props.onNotify}
        onNavigate={props.onNavigate}
        userRole={userRole}
        userName={props.userName || props.config.user}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
      />
    );
  }

  // 7. COURIER & DELIVERY
  if (DELIVERY_PAGES.includes(currentPage) || DELIVERY_PAGES.includes(canonicalPage)) {
    return (
      <DeliveryRouter
        pageId={canonicalPage}
        rawPageId={currentPage}
        couriers={props.couriers}
        settlements={props.settlements}
        deliveryMen={props.deliveryMen}
        staff={props.staff}
        exchanges={props.exchanges}
        returns={props.returns}
        config={props.config}
        orders={activeOrders}
        userRole={userRole}
        userName={props.userName || props.config.user}
        onSaveCourier={props.onSaveCourier}
        onDeleteCourier={props.onDeleteCourier}
        onSaveSettlement={props.onSaveSettlement}
        onSaveOrder={props.onSaveOrder}
        onUpdateOrderStatus={props.onUpdateOrderStatus}
        onSaveDeliveryMen={props.onSaveDeliveryMen}
        onSaveConfig={props.onSaveConfig}
        onNotify={props.onNotify}
        onNavigate={props.onNavigate}
        lang={props.lang}
      />
    );
  }

  // 6. CUSTOMERS & CRM
  if (CUSTOMER_PAGES.includes(currentPage) || CUSTOMER_PAGES.includes(canonicalPage)) {
    return (
      <CustomersRouter
        pageId={CUSTOMER_PAGES.includes(currentPage) ? currentPage : canonicalPage}
        customers={props.customers}
        onSaveCustomers={props.onSaveCustomers}
        registeredCustomers={props.registeredCustomers}
        onSaveRegisteredCustomers={props.onSaveRegisteredCustomers}
        guestCartSessions={props.guestCartSessions}
        customerNotes={props.customerNotes}
        onSaveCustomerNotes={props.onSaveCustomerNotes}
        customerGroups={props.customerGroups}
        onSaveCustomerGroups={props.onSaveCustomerGroups}
        customerSegments={props.customerSegments}
        onSaveCustomerSegments={props.onSaveCustomerSegments}
        customerImports={props.customerImports}
        onSaveCustomerImports={props.onSaveCustomerImports}
        onImportCustomersBatch={props.onImportCustomersBatch}
        customerRiskLogs={props.customerRiskLogs}
        onSaveCustomerRiskLogs={props.onSaveCustomerRiskLogs}
        customerRiskConfig={props.customerRiskConfig}
        onSaveCustomerRiskConfig={props.onSaveCustomerRiskConfig}
        customerStatusRules={props.customerStatusRules}
        onSaveCustomerStatusRules={props.onSaveCustomerStatusRules}
        discountReferences={props.discountReferences}
        onSaveDiscountReferences={props.onSaveDiscountReferences}
        referralConfig={props.referralConfig}
        referrers={props.referrers}
        rewards={props.referralRewards}
        onSaveReferralConfig={props.onSaveReferralConfig}
        onCreateReferrer={props.onCreateReferrer}
        onApproveReward={props.onApproveReward}
        onRejectReward={props.onRejectReward}
        onAdjustDiscount={props.onAdjustDiscount}
        coupons={props.coupons}
        flashSales={props.flashSales}
        giftCards={props.giftCards}
        loyalty={props.loyalty}
        affiliates={props.affiliates}
        campaigns={props.campaigns}
        offerCampaigns={props.offerCampaigns}
        onSaveOfferCampaigns={props.onSaveOfferCampaigns}
        customerReviews={props.customerReviews}
        onApproveReview={props.onApproveReview}
        onRejectReview={props.onRejectReview}
        onReplyReview={props.onReplyReview}
        onSaveReviewsBatch={props.onSaveReviewsBatch}
        websiteCustomerFeedback={props.websiteCustomerFeedback}
        websiteCustomerMessages={props.websiteCustomerMessages}
        onSaveWebsiteCustomerMessages={props.onSaveWebsiteCustomerMessages}
        orders={activeOrders}
        products={props.products}
        beautyBookings={props.beautyBookings}
        exchanges={props.exchanges}
        returns={props.returns}
        staff={props.staff}
        auditLogs={props.auditLogs}
        onSaveOrder={props.onSaveOrder}
        onToggleBlacklist={props.onToggleBlacklist}
        onSaveCoupon={props.onSaveCoupon}
        onSaveCouponsBatch={props.onSaveCouponsBatch}
        onSaveFlashSale={props.onSaveFlashSale}
        onUpdateFlashSale={props.onUpdateFlashSale}
        onDeleteFlashSale={props.onDeleteFlashSale}
        onSaveGiftCard={props.onSaveGiftCard}
        onUpdateGiftCard={props.onUpdateGiftCard}
        onSaveLoyalty={props.onSaveLoyalty}
        onSaveAffiliate={props.onSaveAffiliate}
        onSaveCampaign={props.onSaveCampaign}
        onNotify={props.onNotify}
        onNavigate={props.onNavigate}
        userRole={userRole}
        userName={props.userName || props.config.user}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
      />
    );
  }

  // 2, 8, 9. WEBSITE MANAGEMENT, LANDING PAGES & MARKETING
  if (
    WEBSITE_PAGES.includes(currentPage) ||
    WEBSITE_PAGES.includes(canonicalPage) ||
    LANDING_PAGES.includes(currentPage) ||
    LANDING_PAGES.includes(canonicalPage) ||
    MARKETING_PAGES.includes(currentPage) ||
    MARKETING_PAGES.includes(canonicalPage)
  ) {
    return (
      <MarketingRouter
        pageId={currentPage}
        websites={props.websites}
        landings={props.landings}
        customLandingTemplates={props.customLandingTemplates}
        onSaveLandingTemplate={props.onSaveLandingTemplate}
        onDeleteLandingTemplate={props.onDeleteLandingTemplate}
        landingRedirects={props.landingRedirects}
        landingImportHistory={props.landingImportHistory}
        landingAnalyticsEvents={props.landingAnalyticsEvents}
        landingForms={props.landingForms}
        landingLeads={props.landingLeads}
        landingLeadSettings={props.landingLeadSettings}
        landingAbExperiments={props.landingAbExperiments}
        beautyServices={props.beautyServices}
        beautyPackages={props.beautyPackages}
        beautyBookings={props.beautyBookings}
        beautyGallery={props.beautyGallery}
        beautySpecialists={props.beautySpecialists}
        onSaveLandingRedirects={props.onSaveLandingRedirects}
        onRecordLandingImport={props.onRecordLandingImport}
        onTrackLandingEvent={props.onTrackLandingEvent}
        onSaveLandingForm={props.onSaveLandingForm}
        onDeleteLandingForm={props.onDeleteLandingForm}
        onUpdateLandingLead={props.onUpdateLandingLead}
        onSaveLandingLeadSettings={props.onSaveLandingLeadSettings}
        onSaveLandingAbExperiment={props.onSaveLandingAbExperiment}
        onUpdateLandingAbStatus={props.onUpdateLandingAbStatus}
        onSelectLandingAbWinner={props.onSelectLandingAbWinner}
        onRestoreLandingBackup={props.onRestoreLandingBackup}
        merchants={props.merchants}
        products={props.products}
        orders={activeOrders}
        couriers={props.couriers}
        customOrderSources={props.customOrderSources}
        staff={props.staff}
        config={props.config}
        pixels={props.pixels}
        homepageSections={props.homepageSections}
        reviews={props.customerReviews}
        registeredCustomers={props.registeredCustomers}
        guestCartSessions={props.guestCartSessions}
        newsletterSubscribers={props.newsletterSubscribers}
        websiteCustomerFeedback={props.websiteCustomerFeedback}
        websiteLeads={props.websiteLeads}
        sizeGuides={props.sizeGuides}
        promotionalBanners={props.promotionalBanners}
        onSavePromotionalBanners={props.onSavePromotionalBanners}
        storeId={props.currentStoreId}
        onCustomerRegistered={props.onCustomerRegistered}
        onCartSessionUpdated={props.onCartSessionUpdated}
        onNewsletterSubscribed={props.onNewsletterSubscribed}
        onDeleteNewsletterSubscriber={props.onDeleteNewsletterSubscriber}
        onSaveWebsiteCustomerFeedback={props.onSaveWebsiteCustomerFeedback}
        onSaveWebsiteLead={props.onSaveWebsiteLead}
        onSaveHomepageSections={props.onSaveHomepageSections}
        onApproveReview={props.onApproveReview}
        onRejectReview={props.onRejectReview}
        onReplyReview={props.onReplyReview}
        coupons={props.coupons}
        flashSales={props.flashSales}
        giftCards={props.giftCards}
        loyalty={props.loyalty}
        affiliates={props.affiliates}
        campaigns={props.campaigns}
        tickets={props.tickets}
        customers={props.customers}
        onSaveWebsite={props.onSaveWebsite}
        onDeleteWebsite={props.onDeleteWebsite}
        onSaveLanding={props.onSaveLanding}
        onDeleteLanding={props.onDeleteLanding}
        onSaveOrder={props.onSaveOrder}
        onUpdateOrderStatus={props.onUpdateOrderStatus}
        onDeleteOrder={props.onDeleteOrder}
        onSaveProduct={props.onSaveProduct}
        onSaveCoupon={props.onSaveCoupon}
        onSaveCampaign={props.onSaveCampaign}
        onSavePixel={props.onSavePixel}
        onDeletePixel={props.onDeletePixel}
        onSaveConfig={props.onSaveConfig}
        onToggleBlacklist={props.onToggleBlacklist}
        onNotify={props.onNotify}
        onNavigate={props.onNavigate}
        userRole={userRole}
        userName={props.userName || props.config.user}
        staffAllowedPages={props.staffAllowedPages}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
        dynamicCategories={props.dynamicCategories}
        bankMfsAccounts={props.bankMfsAccounts}
        onSaveBankMfsAccounts={props.onSaveBankMfsAccounts}
        onSaveProductsBatch={props.onSaveProductsBatch}
        shopLookConfig={props.shopLookConfig}
        websiteCollections={props.websiteCollections}
        membershipTiers={props.membershipTiers}
        loyaltyRules={props.loyaltyRules}
        offerCampaigns={props.offerCampaigns}
        deliveryConfig={props.deliveryConfig}
        paymentConfig={props.paymentConfig}
        productDisplayConfig={props.productDisplayConfig}
        affiliateConfig={props.affiliateConfig}
        affiliateCommissions={props.affiliateCommissions}
        affiliatePayouts={props.affiliatePayouts}
        websiteCustomerMessages={props.websiteCustomerMessages}
        websiteNotificationLogs={props.websiteNotificationLogs}
        websiteNotificationSettings={props.websiteNotificationSettings}
        searchQueryLogs={props.searchQueryLogs}
        onSaveShopLookConfig={props.onSaveShopLookConfig}
        onSaveWebsiteCollections={props.onSaveWebsiteCollections}
        onSaveMembershipTiers={props.onSaveMembershipTiers}
        onSaveLoyaltyRules={props.onSaveLoyaltyRules}
        onSaveOfferCampaigns={props.onSaveOfferCampaigns}
        onSaveDeliveryConfig={props.onSaveDeliveryConfig}
        onSavePaymentConfig={props.onSavePaymentConfig}
        onSaveProductDisplayConfig={props.onSaveProductDisplayConfig}
        onSaveAffiliateConfig={props.onSaveAffiliateConfig}
        onSaveRegisteredCustomers={props.onSaveRegisteredCustomers}
        onSaveWebsiteCustomerMessages={props.onSaveWebsiteCustomerMessages}
        onSaveWebsiteNotificationSettings={props.onSaveWebsiteNotificationSettings}
        onVerifyBankTransfer={props.onVerifyBankTransfer}
        onProcessAffiliatePayout={props.onProcessAffiliatePayout}
        onSaveReviewsBatch={props.onSaveReviewsBatch}
        onSaveCouponsBatch={props.onSaveCouponsBatch}
        customerGroups={props.customerGroups}
        customerSegments={props.customerSegments}
        referrers={props.referrers}
        referralRewards={props.referralRewards}
        referralConfig={props.referralConfig}
        externalConnections={props.externalConnections}
        marketingAutomations={props.marketingAutomations}
        marketingAudiences={props.marketingAudiences}
        marketingEmailCampaigns={props.marketingEmailCampaigns}
        marketingForms={props.marketingForms}
        marketingChannels={props.marketingChannels}
        marketingCalendarReminders={props.marketingCalendarReminders}
        savedMarketingReports={props.savedMarketingReports}
        onSaveMarketingAutomations={props.onSaveMarketingAutomations}
        onSaveMarketingAudiences={props.onSaveMarketingAudiences}
        onSaveMarketingEmailCampaigns={props.onSaveMarketingEmailCampaigns}
        onSaveMarketingForms={props.onSaveMarketingForms}
        onSaveMarketingChannels={props.onSaveMarketingChannels}
        onSaveMarketingCalendarReminders={props.onSaveMarketingCalendarReminders}
        onSaveSavedMarketingReports={props.onSaveSavedMarketingReports}
        onSaveFlashSale={props.onSaveFlashSale}
        onUpdateFlashSale={props.onUpdateFlashSale}
        onDeleteFlashSale={props.onDeleteFlashSale}
        onSaveGiftCard={props.onSaveGiftCard}
        onUpdateGiftCard={props.onUpdateGiftCard}
        onSaveLoyalty={props.onSaveLoyalty}
      />
    );
  }

  // 10. PAYMENTS & FINANCE
  if (PAYMENT_PAGES.includes(currentPage) || PAYMENT_PAGES.includes(canonicalPage)) {
    return (
      <PaymentsRouter
        pageId={PAYMENT_PAGES.includes(canonicalPage) ? canonicalPage : currentPage}
        rawPageId={currentPage}
        orders={activeOrders}
        products={props.products}
        customers={props.customers}
        staff={props.staff}
        auditLogs={props.auditLogs}
        expenses={props.expenses}
        reconciliations={props.reconciliations}
        settlements={props.settlements}
        bankMfsAccounts={props.bankMfsAccounts}
        onSaveBankMfsAccounts={props.onSaveBankMfsAccounts}
        purchases={props.purchases}
        suppliers={props.suppliers}
        returns={props.returns}
        beautyBookings={props.beautyBookings}
        chartOfAccounts={props.chartOfAccounts}
        journalEntries={props.journalEntries}
        taxRules={props.taxRules}
        taxRecords={props.taxRecords}
        financeBudgets={props.financeBudgets}
        paymentMethods={props.paymentMethods}
        financialTransactions={props.financialTransactions}
        financeIncomeEntries={props.financeIncomeEntries}
        financeCategories={props.financeCategories}
        financePayables={props.financePayables}
        financeReceivables={props.financeReceivables}
        financeCashMovements={props.financeCashMovements}
        financeAccountTransfers={props.financeAccountTransfers}
        financeReconBatches={props.financeReconBatches}
        financeAdvances={props.financeAdvances}
        onSaveChartOfAccounts={props.onSaveChartOfAccounts}
        onSaveJournalEntries={props.onSaveJournalEntries}
        onSaveTaxRules={props.onSaveTaxRules}
        onSaveTaxRecords={props.onSaveTaxRecords}
        onSaveFinanceBudgets={props.onSaveFinanceBudgets}
        onSavePaymentMethods={props.onSavePaymentMethods}
        onSaveFinancialTransactions={props.onSaveFinancialTransactions}
        onSaveFinanceIncomeEntries={props.onSaveFinanceIncomeEntries}
        onSaveFinanceCategories={props.onSaveFinanceCategories}
        onSaveFinancePayables={props.onSaveFinancePayables}
        onSaveFinanceReceivables={props.onSaveFinanceReceivables}
        onSaveFinanceCashMovements={props.onSaveFinanceCashMovements}
        onSaveFinanceReconBatches={props.onSaveFinanceReconBatches}
        onSaveFinanceAdvances={props.onSaveFinanceAdvances}
        onSavePaymentGatewayCredentials={props.onSavePaymentGatewayCredentials}
        onTestPaymentGateway={props.onTestPaymentGateway}
        onExecuteFinanceTransfer={props.onExecuteFinanceTransfer}
        onVerifyBankTransfer={props.onVerifyBankTransfer}
        paymentConfig={props.paymentConfig}
        onSavePaymentConfig={props.onSavePaymentConfig}
        config={props.config}
        onSaveConfig={props.onSaveConfig}
        userName={props.userName || props.config.user}
        userRole={userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        onSaveOrder={props.onSaveOrder}
        onSaveExpense={props.onSaveExpense}
        onSaveExpenses={props.onSaveExpenses}
        onSaveReconciliation={props.onSaveReconciliation}
        onSaveSettlement={props.onSaveSettlement}
        onSaveReturn={props.onSaveReturn}
        onNotify={props.onNotify}
        onNavigate={props.onNavigate}
        lang={props.lang}
      />
    );
  }

  // 11. STAFF & HR
  if (HR_STAFF_PAGES.includes(currentPage) || HR_STAFF_PAGES.includes(canonicalPage)) {
    const hrSpecificPage = HR_STAFF_PAGES.includes(canonicalPage)
      ? canonicalPage
      : currentPage;
    return (
      <HrStaffRouter
        pageId={hrSpecificPage}
        rawPageId={currentPage}
        staff={props.staff}
        orders={activeOrders}
        approvals={props.approvals}
        onUpdateApproval={props.onUpdateApproval}
        attendanceRecords={props.attendanceRecords}
        leaveRequests={props.leaveRequests}
        payrollRecords={props.payrollRecords}
        onSaveAttendance={props.onSaveAttendance}
        onSaveLeaves={props.onSaveLeaves}
        onSavePayroll={props.onSavePayroll}
        onSaveStaff={props.onSaveStaff}
        onDeleteStaff={props.onDeleteStaff}
        onStaffStatusTransition={props.onStaffStatusTransition}
        onResetStaffPassword={props.onResetStaffPassword}
        staffNotifications={props.staffNotifications}
        onClearNotifications={props.onClearNotifications}
        hrVacancies={props.hrVacancies}
        hrCandidates={props.hrCandidates}
        hrOnboardings={props.hrOnboardings}
        hrTrainings={props.hrTrainings}
        hrEmployeeDocuments={props.hrEmployeeDocuments}
        hrProfileRequests={props.hrProfileRequests}
        hrNotices={props.hrNotices}
        hrHolidays={props.hrHolidays}
        hrOffboardings={props.hrOffboardings}
        hrCustomRoles={props.hrCustomRoles}
        hrPerformanceReviews={props.hrPerformanceReviews}
        hrActivityLogs={props.hrActivityLogs}
        onSaveHrVacancies={props.onSaveHrVacancies}
        onSaveHrCandidates={props.onSaveHrCandidates}
        onSaveHrOnboardings={props.onSaveHrOnboardings}
        onSaveHrTrainings={props.onSaveHrTrainings}
        onSaveHrEmployeeDocuments={props.onSaveHrEmployeeDocuments}
        onSaveHrProfileRequests={props.onSaveHrProfileRequests}
        onSaveHrNotices={props.onSaveHrNotices}
        onSaveHrHolidays={props.onSaveHrHolidays}
        onSaveHrOffboardings={props.onSaveHrOffboardings}
        onSaveHrCustomRoles={props.onSaveHrCustomRoles}
        onSaveHrPerformanceReviews={props.onSaveHrPerformanceReviews}
        onSaveHrActivityLogs={props.onSaveHrActivityLogs}
        userName={props.userName || props.config.user}
        userEmail={props.userEmail}
        userRole={userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        companyName={props.config.storeName || 'ALVINA'}
        onNotify={props.onNotify}
        onNavigate={props.onNavigate}
        lang={props.lang}
      />
    );
  }

  // Legacy Outlets / Merchants fallback
  if (LEGACY_OPERATIONS_PAGES.includes(currentPage)) {
    return (
      <OperationsRouter
        pageId={currentPage}
        merchants={props.merchants}
        approvals={props.approvals}
        onUpdateApproval={props.onUpdateApproval}
        onSaveMerchant={props.onSaveMerchant}
        onDeleteMerchant={props.onDeleteMerchant}
        onNavigate={props.onNavigate}
        lang={props.lang}
        externalTasks={props.operationalTasks}
        onSaveTasks={props.onSaveOperationalTasks}
      />
    );
  }

  // 12. API & INTEGRATIONS (Exact 8-submenu unified router)
  if (INTEGRATION_PAGES.includes(canonicalPage) || INTEGRATION_PAGES.includes(currentPage)) {
    return (
      <IntegrationsRouter
        pageId={canonicalPage}
        rawPageId={currentPage}
        products={props.products}
        orders={activeOrders}
        customers={props.customers}
        beautyBookings={props.beautyBookings}
        webhooksCount={props.webhooks?.length}
        userRole={userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        onNavigate={props.onNavigate}
        onNotify={props.onNotify}
      />
    );
  }

  // 13. SYSTEM SETTINGS
  return (
    <SettingsRouter
      pageId={canonicalPage}
      rawPageId={currentPage}
      config={props.config}
      products={props.products}
      orders={activeOrders}
      stores={props.stores}
      merchants={props.merchants}
      staff={props.staff}
      customers={props.customers}
      expenses={props.expenses}
      settlements={props.settlements}
      deliveryMen={props.deliveryMen}
      customOrderSources={props.customOrderSources}
      approvals={props.approvals}
      auditLogs={props.auditLogs}
      webhooks={props.webhooks}
      documents={props.documents}
      apiTokens={props.apiTokens}
      externalConnections={props.externalConnections}
      apiRequestLogs={props.apiRequestLogs}
      apiErrorLogs={props.apiErrorLogs}
      integrationSyncLogs={props.integrationSyncLogs}
      couriers={props.couriers}
      pixels={props.pixels}
      paymentConfig={props.paymentConfig}
      deliveryConfig={props.deliveryConfig}
      productDisplayConfig={props.productDisplayConfig}
      websiteNotificationSettings={props.websiteNotificationSettings}
      marketingChannels={props.marketingChannels}
      themeSettings={props.themeSettings}
      adminThemeMode={props.adminThemeMode}
      userRole={userRole}
      userName={props.userName || props.config.user}
      staffGrantedPermissions={props.staffGrantedPermissions}
      onSaveExchangePolicy={props.onSaveExchangePolicy}
      onSaveApiTokens={props.onSaveApiTokens}
      onSaveExternalConnections={props.onSaveExternalConnections}
      onSaveIntegrationSyncLogs={props.onSaveIntegrationSyncLogs}
      onSaveWebhooks={props.onSaveWebhooks}
      onSaveCourier={props.onSaveCourier}
      onSavePixel={props.onSavePixel}
      onSavePaymentConfig={props.onSavePaymentConfig}
      onSaveDeliveryConfig={props.onSaveDeliveryConfig}
      onSaveProductDisplayConfig={props.onSaveProductDisplayConfig}
      onSaveWebsiteNotificationSettings={props.onSaveWebsiteNotificationSettings}
      onSaveMarketingChannels={props.onSaveMarketingChannels}
      onRefreshApiLogs={props.onRefreshApiLogs}
      onSaveThemeSettings={props.onSaveThemeSettings}
      onChangeAdminThemeMode={props.onChangeAdminThemeMode}
      onChangeLanguage={props.onChangeLanguage}
      onForceLogout={props.onForceLogout}
      onSaveStores={props.onSaveStores}
      onAddOrderSource={props.onAddOrderSource}
      onRemoveOrderSource={props.onRemoveOrderSource}
      onUpdateCredentials={props.onUpdateCredentials}
      onSaveConfig={props.onSaveConfig}
      onExportCSV={props.onExportCSV}
      onClearAllData={props.onClearAllData}
      onBackupJSON={props.onBackupJSON}
      onRestoreJSON={props.onRestoreJSON}
      onUpdateApproval={props.onUpdateApproval}
      onDeleteDocument={props.onDeleteDocument}
      onUpdateDocument={props.onUpdateDocument}
      onNotify={props.onNotify}
      onNavigate={props.onNavigate}
      lang={props.lang}
    />
  );
};
