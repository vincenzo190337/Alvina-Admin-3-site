/**
 * ALVINA ERP & CMS - BACKEND API TRANSACTION SYNC CLIENT
 * Synchronizes all ERP domain entities, session auth, Order workflow mutations, Trash/Restore/Purge,
 * Exchange validations, POS exchanges, Cashier deposit approvals, Stock Transfer/Adjustment,
 * Storefront telemetry, and External API configurations with server.ts.
 *
 * Strictly enforces §8 Demo Data Isolation: when Demo Mode is active, NO real server mutation is executed.
 */

import {
  AffiliateCommissionRecord,
  AffiliateConfig,
  AffiliatePartner,
  AffiliatePayoutRecord,
  ApiErrorLogEntry,
  ApiRequestLogEntry,
  ApiWebhook,
  AttendanceEntry,
  BankMfsAccount,
  BeautyBooking,
  BeautyBranch,
  BeautyGalleryItem,
  BeautyPackage,
  BeautyParlourConfig,
  BeautyService,
  BeautyServiceAddon,
  BeautyServiceCategory,
  BeautySpecialist,
  CashierSessionRecord,
  CartStatusType,
  CourierService,
  CrmCustomer,
  CustomerGroupRecord,
  CustomerImportBatch,
  CustomerNoteRecord,
  CustomerNotificationPreferences,
  CustomerReview,
  CustomerRiskConfig,
  CustomerRiskLogEntry,
  CustomerSavedAddress,
  CustomerSegmentRecord,
  CustomerStatusRuleConfig,
  CustomLandingTemplate,
  DiscountReferenceRecord,
  DynamicCategory,
  ExchangePolicyAuditEntry,
  ExchangePolicyConfig,
  ExchangeReceivingCheck,
  ExchangeRecord,
  ExpenseRecord,
  ExternalApiToken,
  ExternalConnectionConfig,
  FlashSale,
  GiftCard,
  GuestCartSession,
  HomepageSectionConfig,
  LandingAnalyticsEvent,
  LandingImportRecord,
  LandingPage,
  LandingRedirectRule,
  LandingFormDefinition,
  LandingLeadSubmission,
  LandingLeadSettings,
  LandingAbExperiment,
  MediaRecord,
  LeaveRequestRecord,
  LoyaltyAccount,
  LoyaltyRuleConfig,
  MarketingAudience,
  MarketingAutomation,
  MarketingCalendarReminder,
  MarketingCampaign,
  MarketingChannelConnection,
  MarketingEmailCampaign,
  MarketingForm,
  MembershipTier,
  NewsletterSubscriber,
  Order,
  PreOrder,
  Product,
  ProductDisplayConfig,
  PromoCode,
  PromotionalBannerItem,
  ReferralCampaignConfig,
  ReferralCustomerRecord,
  ReferralOrderReward,
  RegisteredWebCustomer,
  ReturnedInspectionRecord,
  ReturnInventoryHistoryRecord,
  ReturnProductCondition,
  ReturnRefund,
  ReturnRequestItem,
  SavedMarketingReport,
  SearchQueryLog,
  ShopLookConfig,
  SizeGuideEntry,
  StaffMember,
  StockMovementRecord,
  StockTransferRecord,
  Store,
  SystemConfig,
  WebsiteCollection,
  WebsiteCustomerFeedback,
  WebsiteCustomerMessage,
  WebsiteDeliveryConfig,
  WebsiteLead,
  WebsiteNotificationLog,
  WebsiteNotificationSettings,
  WebsiteOfferCampaign,
  WebsitePaymentConfig,
  FinanceAccountRecord,
  FinanceJournalEntry,
  FinanceTaxRule,
  FinanceTaxRecord,
  FinanceBudgetPlan,
  PayrollRecord,
  HrJobVacancy,
  HrCandidate,
  HrOnboardingRecord,
  HrTrainingProgram,
  HrEmployeeDocument,
  HrProfileUpdateRequest,
  HrStaffNotice,
  HrHolidayItem,
  HrOffboardingRecord,
  IntegrationSyncLog,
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
  CodSettlement,
  HrCustomRoleRecord,
  HrPerformanceReview,
  HrActivityLog,
} from '../../types';
import { getCsrfToken, resetCsrfToken } from '../security/securityService';
import { isDemoModeActive } from '../../utils/storage';

export interface ServerSessionUser {
  id: number | string;
  name: string;
  email: string;
  role: string;
  grantedPermissions: string[];
  allowedPageIds?: string[];
  exp?: number;
}

export interface ServerBootstrapPayload {
  sessionUser?: ServerSessionUser | null;
  products?: Product[];
  orders?: Order[];
  customers?: CrmCustomer[];
  staff?: StaffMember[];
  rolePermissionsOverrides?: Record<string, any>;
  adminNotifications?: any[];
  websiteCustomerFeedback?: WebsiteCustomerFeedback[];
  websiteLeads?: WebsiteLead[];
  expenses?: ExpenseRecord[];
  returns?: ReturnRefund[];
  returnInventoryHistory?: ReturnInventoryHistoryRecord[];
  couriers?: CourierService[];
  operationalTasks?: any[];
  landings?: LandingPage[];
  customLandingTemplates?: CustomLandingTemplate[];
  exchanges?: ExchangeRecord[];
  inspections?: ReturnedInspectionRecord[];
  exchangePolicy?: ExchangePolicyConfig;
  exchangePolicyAudits?: ExchangePolicyAuditEntry[];
  websiteCms?: any;
  versions?: any[];
  auditLogs?: any[];
  config?: SystemConfig;
  stores?: Store[];
  dynamicCategories?: DynamicCategory[];
  preorders?: PreOrder[];
  stockMovements?: StockMovementRecord[];
  stockTransfers?: StockTransferRecord[];
  bankMfsAccounts?: BankMfsAccount[];
  customerNotes?: CustomerNoteRecord[];
  customerGroups?: CustomerGroupRecord[];
  customerSegments?: CustomerSegmentRecord[];
  customerImports?: CustomerImportBatch[];
  customerRiskLogs?: CustomerRiskLogEntry[];
  customerRiskConfig?: CustomerRiskConfig;
  customerStatusRules?: CustomerStatusRuleConfig;
  discountReferences?: DiscountReferenceRecord[];
  registeredCustomers?: RegisteredWebCustomer[];
  guestCartSessions?: GuestCartSession[];
  sizeGuides?: SizeGuideEntry[];
  promotionalBanners?: PromotionalBannerItem[];
  newsletterSubscribers?: NewsletterSubscriber[];
  attendanceRecords?: AttendanceEntry[];
  leaveRequests?: LeaveRequestRecord[];
  cashierSessions?: CashierSessionRecord[];
  apiTokens?: ExternalApiToken[];
  externalConnections?: ExternalConnectionConfig[];
  apiRequestLogs?: ApiRequestLogEntry[];
  apiErrorLogs?: ApiErrorLogEntry[];
  coupons?: PromoCode[];
  flashSales?: FlashSale[];
  giftCards?: GiftCard[];
  loyalty?: LoyaltyAccount[];
  affiliates?: AffiliatePartner[];
  customerReviews?: CustomerReview[];
  homepageSections?: HomepageSectionConfig[];
  referralConfig?: ReferralCampaignConfig;
  referrers?: ReferralCustomerRecord[];
  referralRewards?: ReferralOrderReward[];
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
  landingRedirects?: LandingRedirectRule[];
  landingImportHistory?: LandingImportRecord[];
  landingAnalyticsEvents?: LandingAnalyticsEvent[];
  mediaRecords?: MediaRecord[];
  landingForms?: LandingFormDefinition[];
  landingLeads?: LandingLeadSubmission[];
  landingLeadSettings?: LandingLeadSettings;
  landingAbExperiments?: LandingAbExperiment[];
  campaigns?: MarketingCampaign[];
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
  payrollRecords?: PayrollRecord[];
  hrVacancies?: HrJobVacancy[];
  hrCandidates?: HrCandidate[];
  hrOnboardings?: HrOnboardingRecord[];
  hrTrainings?: HrTrainingProgram[];
  hrEmployeeDocuments?: HrEmployeeDocument[];
  hrProfileRequests?: HrProfileUpdateRequest[];
  hrNotices?: HrStaffNotice[];
  hrHolidays?: HrHolidayItem[];
  hrOffboardings?: HrOffboardingRecord[];
  webhooks?: ApiWebhook[];
  integrationSyncLogs?: IntegrationSyncLog[];
  beautyParlourConfig?: BeautyParlourConfig;
  beautyBranches?: BeautyBranch[];
  beautyServiceCategories?: BeautyServiceCategory[];
  beautyServices?: BeautyService[];
  beautyAddons?: BeautyServiceAddon[];
  beautyPackages?: BeautyPackage[];
  beautySpecialists?: BeautySpecialist[];
  beautyBookings?: BeautyBooking[];
  beautyGallery?: BeautyGalleryItem[];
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
  settlements?: CodSettlement[];
  hrCustomRoles?: HrCustomRoleRecord[];
  hrPerformanceReviews?: HrPerformanceReview[];
  hrActivityLogs?: HrActivityLog[];
}

let inMemorySessionToken: string | null = null;

function buildAdminHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  if (inMemorySessionToken) {
    headers['X-Alvina-Session'] = inMemorySessionToken;
  }
  return headers;
}

export function getAdminAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return buildAdminHeaders(extra);
}

export async function getSecureJson<T = any>(
  url: string
): Promise<{ ok: boolean; data?: T; error?: string; status?: number }> {
  try {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: buildAdminHeaders(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, error: json?.error || `Server responded with ${res.status}` };
    }
    return { ok: true, status: res.status, data: json as T };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function postSecureJson<T = any>(
  url: string,
  body: Record<string, any>
): Promise<{ ok: boolean; data?: T; error?: string; status?: number }> {
  return postSecure<T>(url, body, { allowInDemo: false });
}

async function postSecure<T = any>(
  url: string,
  body: Record<string, any>,
  options?: { allowInDemo?: boolean }
): Promise<{ ok: boolean; data?: T; error?: string; status?: number }> {
  if (isDemoModeActive() && !options?.allowInDemo) {
    return { ok: true, data: {} as T };
  }
  try {
    let csrf = await getCsrfToken();
    const doFetch = (token: string) =>
      fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        headers: buildAdminHeaders({
          'Content-Type': 'application/json',
          'X-CSRF-Token': token,
        }),
        body: JSON.stringify(body),
      });

    let res = await doFetch(csrf);
    if (res.status === 403) {
      resetCsrfToken();
      csrf = await getCsrfToken();
      res = await doFetch(csrf);
    }

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, error: json?.error || `Server responded with ${res.status}` };
    }
    return { ok: true, status: res.status, data: json };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function loginAdminSession(
  username: string,
  password: string
): Promise<{ ok: boolean; user?: ServerSessionUser; error?: string }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
      return { ok: false, error: 'Network unavailable' };
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json?.error || 'Login failed.' };
    if (typeof json?.sessionToken === 'string' && json.sessionToken) {
      inMemorySessionToken = json.sessionToken;
    }
    return { ok: true, user: json.user };
  } catch {
    return { ok: false, error: 'Network unavailable' };
  }
}

export async function logoutAdminSession(): Promise<void> {
  inMemorySessionToken = null;
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
  } catch {
    // ignore network failure
  }
}

export async function fetchCurrentSessionUser(): Promise<ServerSessionUser | null> {
  try {
    const res = await fetch('/api/auth/me', {
      credentials: 'same-origin',
      headers: buildAdminHeaders(),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.user || null;
  } catch {
    return null;
  }
}

export async function fetchServerState(): Promise<ServerBootstrapPayload | null> {
  try {
    const res = await fetch('/api/state', {
      credentials: 'same-origin',
      headers: buildAdminHeaders(),
    });
    if (!res.ok) return null;
    return (await res.json()) as ServerBootstrapPayload;
  } catch {
    return null;
  }
}

export async function seedServerStateIfEmpty(payload: ServerBootstrapPayload): Promise<void> {
  if (isDemoModeActive()) return;
  await postSecure('/api/state/seed', payload as Record<string, any>);
}

export async function syncErpCollectionsToServer(
  patch: Partial<ServerBootstrapPayload>,
  _userName: string = 'Admin',
  _userRole: string = 'Admin'
): Promise<{ ok: boolean; error?: string }> {
  const res = await postSecure('/api/erp/sync', { patch });
  return { ok: res.ok, error: res.error };
}

export async function syncProductSaveToServer(
  product: Product,
  userName: string,
  _userRole: string,
  autoGenerateCode?: boolean
): Promise<{ ok: boolean; product?: Product; error?: string }> {
  const res = await postSecure('/api/products/save', { product, userName, autoGenerateCode });
  return { ok: res.ok, product: res.data?.product, error: res.error };
}

export async function syncProductDeleteToServer(
  id: number,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await postSecure('/api/products/delete', { id, userName });
  return { ok: res.ok, error: res.error };
}

export async function syncOrderTransactionToServer(
  order: Order,
  userName: string,
  _userRole: string
): Promise<{
  ok: boolean;
  order?: Order;
  updatedProducts?: Product[];
  customer?: CrmCustomer;
  registeredCustomers?: RegisteredWebCustomer[];
  affiliateCommissions?: AffiliateCommissionRecord[];
  coupons?: PromoCode[];
  config?: SystemConfig;
  error?: string;
}> {
  const res = await postSecure('/api/orders/save', { order, userName });
  return {
    ok: res.ok,
    order: res.data?.order,
    updatedProducts: res.data?.products,
    customer: res.data?.customer,
    registeredCustomers: res.data?.registeredCustomers,
    affiliateCommissions: res.data?.affiliateCommissions,
    coupons: res.data?.coupons,
    config: res.data?.config,
    error: res.error,
  };
}

export async function syncOrderStatusToServer(
  orderId: number,
  status: string,
  userName: string,
  _userRole: string,
  reason?: string
): Promise<{
  ok: boolean;
  order?: Order;
  updatedProducts?: Product[];
  affiliateCommissions?: AffiliateCommissionRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/orders/status', { orderId, status, userName, reason });
  return {
    ok: res.ok,
    order: res.data?.order,
    updatedProducts: res.data?.products,
    affiliateCommissions: res.data?.affiliateCommissions,
    error: res.error,
  };
}

export async function syncOrderSoftDeleteToServer(
  orderId: number,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; order?: Order; error?: string }> {
  const res = await postSecure('/api/orders/delete', { orderId, userName });
  return { ok: res.ok, order: res.data?.order, error: res.error };
}

export async function syncOrderRestoreToServer(
  orderId: number,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; order?: Order; error?: string }> {
  const res = await postSecure('/api/orders/restore', { orderId, userName });
  return { ok: res.ok, order: res.data?.order, error: res.error };
}

export async function syncOrderPurgeToServer(
  orderId: number,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await postSecure('/api/orders/purge', { orderId, userName });
  return { ok: res.ok, error: res.error };
}

export async function syncLandingSaveToServer(
  landing: LandingPage,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; landing?: LandingPage; landingRedirects?: LandingRedirectRule[]; error?: string }> {
  const res = await postSecure('/api/landings/save', { landing, userName });
  return { ok: res.ok, landing: res.data?.landing, landingRedirects: res.data?.landingRedirects, error: res.error };
}

export async function syncLandingDeleteToServer(
  id: number,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; landingRedirects?: LandingRedirectRule[]; error?: string }> {
  const res = await postSecure('/api/landings/delete', { id, userName });
  return { ok: res.ok, landingRedirects: res.data?.landingRedirects, error: res.error };
}

export async function syncLandingTemplateToServer(
  template: CustomLandingTemplate,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; template?: CustomLandingTemplate; error?: string }> {
  const res = await postSecure('/api/landings/templates/save', { template, userName });
  return { ok: res.ok, template: res.data?.template, error: res.error };
}

export async function syncLandingTemplateDeleteToServer(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await postSecure('/api/landings/templates/delete', { id });
  return { ok: res.ok, error: res.error };
}

export async function recordLandingImportOnServer(
  importRecord: LandingImportRecord,
  landing?: LandingPage
): Promise<{
  ok: boolean;
  importRecord?: LandingImportRecord;
  importHistory?: LandingImportRecord[];
  landing?: LandingPage;
  error?: string;
}> {
  const res = await postSecure('/api/landings/import', { importRecord, landing });
  return {
    ok: res.ok,
    importRecord: res.data?.importRecord,
    importHistory: res.data?.importHistory,
    landing: res.data?.landing,
    error: res.error,
  };
}

export async function trackStorefrontLandingEvent(
  ev: Omit<LandingAnalyticsEvent, 'id' | 'timestamp'> & { id?: string; timestamp?: string }
): Promise<{ ok: boolean; deduplicated?: boolean; event?: LandingAnalyticsEvent }> {
  if (isDemoModeActive()) return { ok: true };
  try {
    const res = await fetch('/api/storefront/landing-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ev),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, deduplicated: json.deduplicated, event: json.event };
  } catch {
    return { ok: false };
  }
}

export async function syncWebsiteCmsToServer(
  cmsState: any,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await postSecure('/api/website/cms', { cmsState, userName });
  return { ok: res.ok, error: res.error };
}

export async function syncExchangeSaveToServer(
  exchange: ExchangeRecord,
  replacementOrder: Order | null,
  userName: string,
  _userRole: string
): Promise<{
  ok: boolean;
  exchange?: ExchangeRecord;
  orders?: Order[];
  products?: Product[];
  inspections?: ReturnedInspectionRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/exchanges/save', { exchange, replacementOrder, userName });
  return {
    ok: res.ok,
    exchange: res.data?.exchange,
    orders: res.data?.orders,
    products: res.data?.products,
    inspections: res.data?.inspections,
    error: res.error,
  };
}

export async function syncExchangeStatusToServer(
  exchangeId: number,
  twoWayStatus: string,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; exchange?: ExchangeRecord; orders?: Order[]; error?: string }> {
  const res = await postSecure('/api/exchanges/status', { exchangeId, twoWayStatus, userName });
  return { ok: res.ok, exchange: res.data?.exchange, orders: res.data?.orders, error: res.error };
}

export async function syncExchangeReceiveAcceptToServer(
  exchangeId: number,
  receivingCheck: ExchangeReceivingCheck,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; exchange?: ExchangeRecord; orders?: Order[]; error?: string }> {
  const res = await postSecure('/api/exchanges/receive-accept', { exchangeId, receivingCheck, userName });
  return { ok: res.ok, exchange: res.data?.exchange, orders: res.data?.orders, error: res.error };
}

export async function syncExchangeInspectToServer(
  payload: {
    inspectionId: string;
    condition: ReturnedInspectionRecord['condition'];
    approveStockReentry: boolean;
    productId?: number | null;
    note?: string;
  },
  userName: string,
  _userRole: string
): Promise<{
  ok: boolean;
  inspection?: ReturnedInspectionRecord;
  products?: Product[];
  exchanges?: ExchangeRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/exchanges/inspect', { ...payload, userName });
  return {
    ok: res.ok,
    inspection: res.data?.inspection,
    products: res.data?.products,
    exchanges: res.data?.exchanges,
    error: res.error,
  };
}

export async function syncExchangePolicyToServer(
  policy: ExchangePolicyConfig,
  userName: string,
  _userRole: string
): Promise<{
  ok: boolean;
  exchangePolicy?: ExchangePolicyConfig;
  exchangePolicyAudits?: ExchangePolicyAuditEntry[];
  error?: string;
}> {
  const res = await postSecure('/api/exchanges/policy', { policy, userName });
  return {
    ok: res.ok,
    exchangePolicy: res.data?.exchangePolicy,
    exchangePolicyAudits: res.data?.exchangePolicyAudits,
    error: res.error,
  };
}

export async function syncPosExchangeToServer(payload: {
  originalOrderId: string;
  customer: string;
  phone: string;
  originalItems: any[];
  replacementItems: any[];
  reason?: string;
}): Promise<{ ok: boolean; exchange?: ExchangeRecord; products?: Product[]; stockMovements?: StockMovementRecord[]; error?: string }> {
  const res = await postSecure('/api/pos/exchange', payload);
  return {
    ok: res.ok,
    exchange: res.data?.exchange,
    products: res.data?.products,
    stockMovements: res.data?.stockMovements,
    error: res.error,
  };
}

export async function syncCashierDepositApprovalToServer(
  sessionId: string,
  depositId: string,
  decision: 'Approved' | 'Rejected'
): Promise<{ ok: boolean; session?: CashierSessionRecord; error?: string }> {
  const res = await postSecure('/api/cashier/deposit-approve', { sessionId, depositId, decision });
  return { ok: res.ok, session: res.data?.session, error: res.error };
}

export async function syncStockTransferToServer(payload: {
  fromLocation: string;
  toLocation: string;
  items: { productId: number; productName: string; sku: string; qty: number }[];
  note?: string;
}): Promise<{ ok: boolean; transfer?: StockTransferRecord; products?: Product[]; stockMovements?: StockMovementRecord[]; error?: string }> {
  const res = await postSecure('/api/inventory/transfer', payload);
  return {
    ok: res.ok,
    transfer: res.data?.transfer,
    products: res.data?.products,
    stockMovements: res.data?.stockMovements,
    error: res.error,
  };
}

export async function syncBatchStockAdjustToServer(
  entries: { productId: number; adjustType: 'Add' | 'Deduct' | 'Set Exact'; qty: number; location: string; reason: string; note?: string }[]
): Promise<{ ok: boolean; products?: Product[]; stockMovements?: StockMovementRecord[]; error?: string }> {
  const res = await postSecure('/api/inventory/adjust', { entries });
  return {
    ok: res.ok,
    products: res.data?.products,
    stockMovements: res.data?.stockMovements,
    error: res.error,
  };
}

export async function deleteNewsletterSubscriberOnServer(id: string): Promise<{ ok: boolean; error?: string }> {
  const res = await postSecure('/api/storefront/newsletter/delete', { id });
  return { ok: res.ok, error: res.error };
}

export async function updateStorefrontCustomerProfile(payload: {
  customerId: string;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  district?: string;
  area?: string;
  birthday?: string;
  weddingAnniversary?: string;
  savedAddresses?: CustomerSavedAddress[];
  wishlistProductIds?: number[];
  recentlyViewedProductIds?: number[];
  notificationPreferences?: Partial<CustomerNotificationPreferences>;
  avatarUrl?: string;
}): Promise<{ ok: boolean; customer?: RegisteredWebCustomer; error?: string }> {
  if (isDemoModeActive()) return { ok: false, error: 'Profile updates are disabled in Demo Mode.' };
  try {
    const res = await fetch('/api/storefront/customers/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, customer: json.customer, error: json.error };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function changeStorefrontPassword(payload: {
  customerId: string;
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (isDemoModeActive()) return { ok: false, error: 'Password changes are disabled in Demo Mode.' };
  try {
    const res = await fetch('/api/storefront/customers/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, error: json.error };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function forgotStorefrontPassword(payload: {
  phone: string;
  newPassword?: string;
}): Promise<{ ok: boolean; accountFound?: boolean; otpGatewayConfigured?: boolean; message?: string; error?: string }> {
  if (isDemoModeActive()) return { ok: false, error: 'Disabled in Demo Mode.' };
  try {
    const res = await fetch('/api/storefront/customers/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      accountFound: json.accountFound,
      otpGatewayConfigured: json.otpGatewayConfigured,
      message: json.message,
      error: json.error,
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function validateStorefrontCoupon(payload: {
  code: string;
  subtotal: number;
  customerId?: string;
  customerPhone?: string;
  items?: { productId: number; category?: string; price: number; qty: number }[];
}): Promise<{
  ok: boolean;
  code?: string;
  discountAmount?: number;
  freeDelivery?: boolean;
  requiresAuth?: boolean;
  type?: string;
  value?: number;
  error?: string;
}> {
  try {
    const res = await fetch('/api/storefront/coupon/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      code: json.code,
      discountAmount: json.discountAmount,
      freeDelivery: json.freeDelivery,
      requiresAuth: json.requiresAuth,
      type: json.type,
      value: json.value,
      error: json.error,
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function logStorefrontSearch(payload: {
  query: string;
  divisionFilter: 'All' | 'Dress' | 'Skincare';
  resultCount: number;
  customerPhone?: string;
}): Promise<{ ok: boolean }> {
  if (isDemoModeActive()) return { ok: true };
  try {
    const res = await fetch('/api/storefront/search-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return { ok: res.ok };
  } catch {
    return { ok: false };
  }
}

export async function submitStorefrontReview(payload: {
  productId: number;
  productName?: string;
  customerName: string;
  customerPhone?: string;
  rating: number;
  comment: string;
  customerImages?: string[];
}): Promise<{ ok: boolean; review?: CustomerReview; error?: string }> {
  if (isDemoModeActive()) return { ok: false, error: 'Review submission is disabled in Demo Mode.' };
  try {
    const res = await fetch('/api/storefront/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, review: json.review, error: json.error };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function voteOrReportReview(payload: {
  reviewId: string;
  action: 'helpful' | 'report';
}): Promise<{ ok: boolean; review?: CustomerReview; error?: string }> {
  if (isDemoModeActive()) return { ok: false };
  try {
    const res = await fetch('/api/storefront/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, review: json.review, error: json.error };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function submitSupportMessage(payload: {
  messageId?: string;
  replyText?: string;
  sender?: 'Customer' | 'Staff';
  senderName?: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  orderNumber?: string;
  category?: WebsiteCustomerMessage['category'];
  priority?: WebsiteCustomerMessage['priority'];
  subject?: string;
  message?: string;
}): Promise<{ ok: boolean; thread?: WebsiteCustomerMessage; error?: string }> {
  if (isDemoModeActive()) return { ok: false, error: 'Disabled in Demo Mode.' };
  try {
    const res = await fetch('/api/storefront/support-message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, thread: json.thread, error: json.error };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function joinStorefrontAffiliate(customerId: string): Promise<{
  ok: boolean;
  partner?: AffiliatePartner;
  error?: string;
}> {
  if (isDemoModeActive()) return { ok: false, error: 'Affiliate link generation is disabled in Demo Mode.' };
  try {
    const res = await fetch('/api/storefront/affiliate/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerId }),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, partner: json.partner, error: json.error };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function verifyBankTransferOnServer(payload: {
  orderId: number;
  decision: 'Verified' | 'Rejected' | 'Refunded' | 'Awaiting Verification';
  note?: string;
}): Promise<{ ok: boolean; order?: Order; error?: string }> {
  const res = await postSecure('/api/admin/bank-transfers/verify', payload);
  return { ok: res.ok, order: res.data?.order, error: res.error };
}

export async function processAffiliatePayoutOnServer(payload: {
  action: 'approve' | 'payout';
  commissionIds?: string[];
  affiliatePhone?: string;
  affiliateName?: string;
  method?: 'bKash' | 'Nagad' | 'Bank Transfer' | 'Store Credit';
  referenceId?: string;
}): Promise<{
  ok: boolean;
  payout?: AffiliatePayoutRecord;
  affiliateCommissions?: AffiliateCommissionRecord[];
  affiliatePayouts?: AffiliatePayoutRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/admin/affiliate/payout', payload);
  return {
    ok: res.ok,
    payout: res.data?.payout,
    affiliateCommissions: res.data?.affiliateCommissions,
    affiliatePayouts: res.data?.affiliatePayouts,
    error: res.error,
  };
}

export async function recordStorefrontCartActivity(payload: {
  sessionId: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  customerAddress?: string;
  district?: string;
  area?: string;
  deliveryZone?: 'dhaka' | 'outside';
  paymentMethod?: string;
  note?: string;
  isCheckoutDraft?: boolean;
  items: { productId: number; name: string; sku?: string; size?: string; variation?: string; price: number; qty: number; image?: string }[];
  cartTotal: number;
  activityType: 'Added to Cart' | 'Updated Cart' | 'Initiated Checkout' | 'Converted' | 'Cleared' | 'Expired';
  cartStatus?: CartStatusType;
  relatedOrderId?: number;
  storeId?: string;
}): Promise<{ ok: boolean; session?: GuestCartSession }> {
  if (isDemoModeActive()) return { ok: false };
  try {
    const res = await fetch('/api/storefront/cart-activity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, session: json.session };
  } catch {
    return { ok: false };
  }
}

export async function fetchLiveGuestCartSessions(): Promise<GuestCartSession[] | null> {
  if (isDemoModeActive()) return null;
  try {
    const res = await fetch('/api/storefront/cart-sessions', {
      credentials: 'include',
      headers: buildAdminHeaders(),
    });
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    return Array.isArray(json?.guestCartSessions) ? json.guestCartSessions : null;
  } catch {
    return null;
  }
}

export async function testCourierIntegrationOnServer(payload: {
  courierName: string;
  apiKey?: string;
  baseUrl?: string;
}): Promise<{ ok: boolean; message?: string }> {
  const res = await postSecure('/api/integrations/courier-test', payload);
  return { ok: res.ok, message: res.data?.message || res.error };
}

export async function testPixelIntegrationOnServer(payload: {
  platform: string;
  pixelId: string;
  eventName?: string;
}): Promise<{ ok: boolean; eventId?: string; deduplicated?: boolean }> {
  const res = await postSecure('/api/integrations/pixel-test', payload);
  return { ok: res.ok, eventId: res.data?.eventId, deduplicated: res.data?.deduplicated };
}

export async function fetchExternalApiLogsFromServer(): Promise<{
  connections: ExternalConnectionConfig[];
  requestLogs: ApiRequestLogEntry[];
  errorLogs: ApiErrorLogEntry[];
}> {
  try {
    const res = await fetch('/api/external/logs', {
      credentials: 'same-origin',
      headers: buildAdminHeaders(),
    });
    if (!res.ok) return { connections: [], requestLogs: [], errorLogs: [] };
    return await res.json();
  } catch {
    return { connections: [], requestLogs: [], errorLogs: [] };
  }
}

export interface CourierRefreshItemResult {
  orderId: number;
  outcome: 'updated' | 'skipped' | 'error';
  courierService?: string;
  courierStatus?: string;
  reason?: string;
  order?: Order;
}

export async function refreshOrdersCourierStatusOnServer(orderIds: number[]): Promise<{
  ok: boolean;
  results?: CourierRefreshItemResult[];
  updatedCount?: number;
  skippedCount?: number;
  errorCount?: number;
  error?: string;
}> {
  const res = await postSecure('/api/orders/courier-refresh', { orderIds });
  if (!res.ok) {
    return { ok: false, error: res.error };
  }
  return {
    ok: true,
    results: res.data?.results || [],
    updatedCount: res.data?.updatedCount ?? 0,
    skippedCount: res.data?.skippedCount ?? 0,
    errorCount: res.data?.errorCount ?? 0,
  };
}

export async function saveOperationalTaskOnServer(task: {
  id: string;
  title: string;
  description?: string;
  assignedTo: string;
  priority: 'High' | 'Medium' | 'Low';
  deadline: string;
  status: 'Todo' | 'In Progress' | 'Completed';
  orderId?: number | string;
  orderNumber?: string;
}): Promise<{ ok: boolean; task?: any; error?: string }> {
  const res = await postSecure('/api/tasks/save', { task });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, task: res.data?.task };
}

export async function importCustomersBatchOnServer(payload: {
  fileName: string;
  fileType: 'csv' | 'xlsx';
  conflictMode: 'create_only' | 'skip_duplicates' | 'update_existing';
  rows: any[];
}): Promise<{ ok: boolean; batch?: CustomerImportBatch; customers?: CrmCustomer[]; error?: string }> {
  const res = await postSecure('/api/crm/customers/import', payload);
  return {
    ok: res.ok,
    batch: res.data?.batch,
    customers: res.data?.customers,
    error: res.error,
  };
}

export async function submitStorefrontCustomerNote(payload: {
  customerName: string;
  phone: string;
  source?: 'Customer Feedback' | 'Customer Request' | 'Customer Complaint';
  orderNumber?: string;
  tags?: string[];
  note: string;
}): Promise<{ ok: boolean; note?: CustomerNoteRecord; error?: string }> {
  if (isDemoModeActive()) return { ok: false, error: 'Disabled in Demo Mode.' };
  try {
    const res = await fetch('/api/storefront/customer-note', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, note: json.note, error: json.error };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export interface ServerSystemDiagnostics {
  ok: boolean;
  appName: string;
  appVersion: string;
  runtime: string;
  platform: string;
  environment: string;
  serverTime: string;
  serverTimezone: string;
  uptimeSeconds: number;
  memoryRssMb: number;
  memoryHeapUsedMb: number;
  dbFileSizeBytes: number;
  csrfTokenCacheSize: number;
  collectionCounts: Record<string, number>;
  failedSyncCount: number;
  recentErrors: any[];
}

export async function fetchSystemDiagnostics(): Promise<{
  ok: boolean;
  diagnostics?: ServerSystemDiagnostics;
  error?: string;
}> {
  if (isDemoModeActive()) {
    return { ok: false, error: 'Demo mode uses local browser metrics' };
  }
  try {
    const res = await fetch('/api/system/diagnostics', {
      credentials: 'same-origin',
      headers: buildAdminHeaders(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }
    return { ok: true, diagnostics: json as ServerSystemDiagnostics };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Diagnostics unavailable' };
  }
}

export async function runMaintenanceAction(
  action: 'clear_csrf_cache' | 'clear_error_logs' | 'verify_database' | 'health_check'
): Promise<{
  ok: boolean;
  entry?: {
    id: string;
    action: string;
    status: 'Success' | 'Failed';
    actor: string;
    role: string;
    timestamp: string;
    details?: string;
  };
  details?: string;
  error?: string;
}> {
  const res = await postSecure('/api/maintenance/action', { action });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, entry: res.data?.entry, details: res.data?.details };
}

// =========================================================================
// BEAUTY PARLOUR STOREFRONT & BOOKING API CLIENT
// =========================================================================

export interface BeautyParlourBootstrapPayload {
  ok: boolean;
  config: BeautyParlourConfig;
  branches: BeautyBranch[];
  categories: BeautyServiceCategory[];
  services: BeautyService[];
  addons: BeautyServiceAddon[];
  packages: BeautyPackage[];
  specialists: BeautySpecialist[];
  gallery: BeautyGalleryItem[];
  reviews: CustomerReview[];
  promos: any[];
  campaigns: any[];
  paymentAccounts: {
    id: string;
    provider: string;
    accountType?: string;
    accountNumber: string;
    accountName?: string;
  }[];
}

export async function fetchBeautyParlourBootstrap(): Promise<{
  ok: boolean;
  data?: BeautyParlourBootstrapPayload;
  error?: string;
}> {
  try {
    const res = await fetch('/api/beauty-parlour/bootstrap');
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }
    return { ok: true, data: json as BeautyParlourBootstrapPayload };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Unable to load Beauty Parlour catalog.' };
  }
}

export interface BeautySlotItem {
  time: string;
  endTime: string;
  available: boolean;
  reason?: string;
  availableStaffIds: string[];
  period: 'morning' | 'afternoon' | 'evening';
}

export async function fetchBeautyAvailableSlots(params: {
  branchId: string;
  date: string;
  durationMinutes: number;
  bufferMinutes?: number;
  staffId?: string;
  serviceIds?: string[];
  excludeBookingId?: string;
}): Promise<{
  ok: boolean;
  dateStatus?: 'open' | 'holiday' | 'closed' | 'past' | 'no_staff';
  reason?: string;
  openTime?: string;
  closeTime?: string;
  slots: BeautySlotItem[];
  error?: string;
}> {
  try {
    const qs = new URLSearchParams({
      branchId: params.branchId,
      date: params.date,
      durationMinutes: String(params.durationMinutes || 60),
      bufferMinutes: String(params.bufferMinutes || 0),
    });
    if (params.staffId) qs.set('staffId', params.staffId);
    if (params.serviceIds && params.serviceIds.length > 0) {
      qs.set('serviceIds', params.serviceIds.join(','));
    }
    if (params.excludeBookingId) qs.set('excludeBookingId', params.excludeBookingId);

    const res = await fetch(`/api/beauty-parlour/slots?${qs.toString()}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      return { ok: false, slots: [], error: json?.error || `HTTP ${res.status}` };
    }
    return {
      ok: true,
      dateStatus: json.dateStatus,
      reason: json.reason,
      openTime: json.openTime,
      closeTime: json.closeTime,
      slots: json.slots || [],
    };
  } catch (err: any) {
    return { ok: false, slots: [], error: err?.message || 'Unable to fetch time slots.' };
  }
}

export async function createBeautyBooking(payload: {
  bookingType: 'service' | 'package';
  serviceLocation: 'in_parlour';
  branchId: string;
  serviceIds?: string[];
  packageId?: string;
  selectedTiers?: Record<string, string>;
  addonIds?: string[];
  staffSelectionType: 'preferred' | 'any_available';
  preferredStaffId?: string;
  date: string;
  startTime: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  specialNotes?: string;
  couponCode?: string;
  paymentOption: 'pay_at_parlour' | 'advance' | 'full';
  paymentMethod: 'Pay at Parlour' | 'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank';
  paidAmount?: number;
  referenceTrxId?: string;
  senderNumber?: string;
}): Promise<{ ok: boolean; booking?: BeautyBooking; error?: string }> {
  try {
    const res = await fetch('/api/beauty-parlour/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `Booking failed (HTTP ${res.status})` };
    }
    return { ok: true, booking: json.booking };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable while creating appointment.' };
  }
}

export async function fetchMyBeautyBookings(params: {
  phone?: string;
  customerId?: string;
  bookingNumber?: string;
}): Promise<{ ok: boolean; bookings: BeautyBooking[]; error?: string }> {
  try {
    const qs = new URLSearchParams();
    if (params.phone) qs.set('phone', params.phone);
    if (params.customerId) qs.set('customerId', params.customerId);
    if (params.bookingNumber) qs.set('bookingNumber', params.bookingNumber);
    const res = await fetch(`/api/beauty-parlour/my-bookings?${qs.toString()}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      return { ok: false, bookings: [], error: json?.error || `HTTP ${res.status}` };
    }
    return { ok: true, bookings: json.bookings || [] };
  } catch (err: any) {
    return { ok: false, bookings: [], error: err?.message || 'Unable to load your bookings.' };
  }
}

export async function rescheduleBeautyBooking(
  bookingId: string,
  payload: {
    date: string;
    startTime: string;
    staffSelectionType?: 'preferred' | 'any_available';
    preferredStaffId?: string;
    customerPhone?: string;
    customerId?: string;
    reason?: string;
  },
): Promise<{ ok: boolean; booking?: BeautyBooking; error?: string }> {
  try {
    const res = await fetch(`/api/beauty-parlour/bookings/${encodeURIComponent(bookingId)}/reschedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }
    return { ok: true, booking: json.booking };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Unable to reschedule appointment.' };
  }
}

export async function cancelBeautyBooking(
  bookingId: string,
  payload: {
    customerPhone?: string;
    customerId?: string;
    reason?: string;
  },
): Promise<{ ok: boolean; booking?: BeautyBooking; error?: string }> {
  try {
    const res = await fetch(`/api/beauty-parlour/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }
    return { ok: true, booking: json.booking };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Unable to cancel appointment.' };
  }
}

export async function submitBeautyServiceReview(payload: {
  beautyServiceId: string;
  beautyBookingId?: string;
  beautyBookingNumber?: string;
  customerId?: string;
  customerPhone?: string;
  customerName: string;
  rating: number;
  title?: string;
  comment: string;
}): Promise<{ ok: boolean; review?: CustomerReview; error?: string }> {
  try {
    const res = await fetch('/api/beauty-parlour/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }
    return { ok: true, review: json.review };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Unable to submit review.' };
  }
}

export async function createAdminBeautyBooking(payload: Record<string, any>): Promise<{
  ok: boolean;
  booking?: BeautyBooking;
  status?: number;
  error?: string;
}> {
  const res = await postSecure('/api/admin/beauty/bookings/create', payload);
  return { ok: res.ok, booking: res.data?.booking, status: res.status, error: res.error };
}

export async function performAdminBeautyBookingAction(
  bookingId: string,
  payload: Record<string, any>,
): Promise<{ ok: boolean; booking?: BeautyBooking; status?: number; error?: string }> {
  const res = await postSecure(`/api/admin/beauty/bookings/${encodeURIComponent(bookingId)}/action`, payload);
  return { ok: res.ok, booking: res.data?.booking, status: res.status, error: res.error };
}

export async function toggleBeautyBranchBlockedSlot(
  payload: Record<string, any>,
): Promise<{ ok: boolean; branch?: BeautyBranch; status?: number; error?: string }> {
  const res = await postSecure('/api/admin/beauty/branches/slot-block', payload);
  return { ok: res.ok, branch: res.data?.branch, status: res.status, error: res.error };
}

export async function performBeautyReviewAction(
  reviewId: string,
  payload: { action: 'approve' | 'reject' | 'hide' | 'reply' | 'report' | 'delete'; reply?: string },
): Promise<{ ok: boolean; review?: CustomerReview | null; status?: number; error?: string }> {
  const res = await postSecure(`/api/admin/beauty/reviews/${encodeURIComponent(reviewId)}/action`, payload);
  return { ok: res.ok, review: res.data?.review, status: res.status, error: res.error };
}

export async function submitStorefrontReturnRequest(payload: {
  orderNumber: string;
  orderId?: string;
  customerName: string;
  phone: string;
  refundMethod: ReturnRefund['refundMethod'];
  reason: string;
  refundAmount?: number;
  items: ReturnRequestItem[];
}): Promise<{ ok: boolean; returnRecord?: ReturnRefund; error?: string }> {
  try {
    const res = await fetch('/api/storefront/returns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }
    return { ok: true, returnRecord: json.returnRecord };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Unable to submit return request.' };
  }
}

export async function processAdminReturnAction(payload: {
  returnId: number;
  action: 'review' | 'parcel_in_transit' | 'receive_parcel' | 'update_condition' | 'reject' | 'accept';
  productCondition?: ReturnProductCondition;
  itemConditions?: Record<string, ReturnProductCondition>;
  rejectionReason?: string;
  returnRecord?: ReturnRefund;
}): Promise<{
  ok: boolean;
  status?: number;
  returnRecord?: ReturnRefund;
  returns?: ReturnRefund[];
  products?: Product[];
  stockMovements?: StockMovementRecord[];
  returnInventoryHistory?: ReturnInventoryHistoryRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/returns/process', payload);
  return {
    ok: res.ok,
    status: res.status,
    returnRecord: res.data?.returnRecord,
    returns: res.data?.returns,
    products: res.data?.products,
    stockMovements: res.data?.stockMovements,
    returnInventoryHistory: res.data?.returnInventoryHistory,
    error: res.error,
  };
}

export async function updateStaffStatusOnServer(payload: {
  staffIds: number[];
  targetStatus: 'Active' | 'Inactive';
  reason?: string;
}): Promise<{
  ok: boolean;
  status?: number;
  staff?: StaffMember[];
  hrActivityLogs?: HrActivityLog[];
  error?: string;
}> {
  const res = await postSecure('/api/admin/staff/status', payload);
  return {
    ok: res.ok,
    status: res.status,
    staff: res.data?.staff,
    hrActivityLogs: res.data?.hrActivityLogs,
    error: res.error,
  };
}

export async function resetStaffPasswordOnServer(payload: {
  staffId: number;
  newPassword: string;
}): Promise<{ ok: boolean; hrActivityLogs?: HrActivityLog[]; error?: string }> {
  const res = await postSecure('/api/admin/staff/reset-password', payload);
  return { ok: res.ok, hrActivityLogs: res.data?.hrActivityLogs, error: res.error };
}

export async function savePaymentGatewayConfigOnServer(payload: {
  methodId: string;
  storeId?: string;
  apiKey?: string;
  secretKey?: string;
  sandboxMode?: boolean;
}): Promise<{
  ok: boolean;
  hasGatewayCredentials?: boolean;
  maskedStoreId?: string;
  maskedApiKey?: string;
  paymentMethods?: PaymentMethodConfig[];
  error?: string;
}> {
  const res = await postSecure('/api/admin/payments/gateway-config', payload);
  return {
    ok: res.ok,
    hasGatewayCredentials: res.data?.hasGatewayCredentials,
    maskedStoreId: res.data?.maskedStoreId,
    maskedApiKey: res.data?.maskedApiKey,
    paymentMethods: res.data?.paymentMethods,
    error: res.error,
  };
}

export async function testPaymentGatewayOnServer(methodId: string): Promise<{
  ok: boolean;
  connected?: boolean;
  lastTestStatus?: 'Connected' | 'Failed';
  lastTestedAt?: string;
  message?: string;
  error?: string;
}> {
  const res = await postSecure('/api/admin/payments/gateway-test', { methodId });
  return {
    ok: res.ok,
    connected: res.data?.connected,
    lastTestStatus: res.data?.lastTestStatus,
    lastTestedAt: res.data?.lastTestedAt,
    message: res.data?.message,
    error: res.error,
  };
}

export async function executeFinanceTransferOnServer(payload: {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  fee?: number;
  date?: string;
  referenceNo?: string;
  notes?: string;
}): Promise<{
  ok: boolean;
  transfer?: FinanceAccountTransfer;
  bankMfsAccounts?: BankMfsAccount[];
  financeAccountTransfers?: FinanceAccountTransfer[];
  financialTransactions?: FinancialTransactionRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/admin/finance/transfer', payload);
  return {
    ok: res.ok,
    transfer: res.data?.transfer,
    bankMfsAccounts: res.data?.bankMfsAccounts,
    financeAccountTransfers: res.data?.financeAccountTransfers,
    financialTransactions: res.data?.financialTransactions,
    error: res.error,
  };
}




