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
  CourierFraudReport,
  CourierReturnRecord,
  CourierService,
  CrmCustomer,
  DeliveryExceptionRecord,
  FailedDeliveryCase,
  PickupRequestRecord,
  PersonalDeliveryMan,
  ShipmentManifestRecord,
  ShipmentRecord,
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
  ReconciliationRecord,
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
  Brand,
  PriceChangeRecord,
  ProductAttributeGroup,
  ProductBundle,
  ProductVariant,
  PurchaseOrder,
  StockAuditRecord,
  Supplier,
  Warehouse,
  AiTryOnLogEntry,
  AiTryOnMetrics,
  BeautyCalendarDayAvailability,
  SavedCustomerTryOnPhoto,
} from '../../types';
import type { HeldPosBill } from '../../views/PosBillingView';
import { ensureSanctumCsrfCookie, getCsrfToken, getXsrfCookieToken, resetCsrfToken } from '../security/securityService';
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
  reconciliations?: ReconciliationRecord[];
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
  productAttributes?: ProductAttributeGroup[];
  brands?: Brand[];
  variants?: ProductVariant[];
  bundles?: ProductBundle[];
  stockAudits?: StockAuditRecord[];
  priceHistory?: PriceChangeRecord[];
  warehouses?: Warehouse[];
  suppliers?: Supplier[];
  purchases?: PurchaseOrder[];
  heldPosBills?: HeldPosBill[];
  shipments?: ShipmentRecord[];
  courierPickups?: PickupRequestRecord[];
  courierManifests?: ShipmentManifestRecord[];
  courierReturns?: CourierReturnRecord[];
  failedDeliveries?: FailedDeliveryCase[];
  courierExceptions?: DeliveryExceptionRecord[];
  courierApiLogs?: any[];
  fraudChecks?: CourierFraudReport[];
  codSettlements?: CodSettlement[];
  deliveryMen?: PersonalDeliveryMan[];
}

const CUSTOMER_TOKEN_STORAGE_KEY = 'alvina_customer_sanctum_token';
let inMemoryCustomerToken: string | null = null;

export function getCustomerAuthToken(): string | null {
  if (inMemoryCustomerToken) return inMemoryCustomerToken;
  try {
    const t = sessionStorage.getItem(CUSTOMER_TOKEN_STORAGE_KEY);
    if (t) {
      inMemoryCustomerToken = t;
      return t;
    }
  } catch {
    // ignore sessionStorage failure
  }
  return null;
}

export function setCustomerAuthToken(token: string | null): void {
  inMemoryCustomerToken = token;
  try {
    if (token) {
      sessionStorage.setItem(CUSTOMER_TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore sessionStorage failure
  }
}

function buildAdminHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...extra,
  };
  const xsrf = getXsrfCookieToken();
  if (xsrf && !headers['X-XSRF-TOKEN']) {
    headers['X-XSRF-TOKEN'] = xsrf;
  }
  return headers;
}

function buildCustomerHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...extra,
  };
  const token = getCustomerAuthToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }
  const xsrf = getXsrfCookieToken();
  if (xsrf && !headers['X-XSRF-TOKEN']) {
    headers['X-XSRF-TOKEN'] = xsrf;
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
      credentials: 'include',
      headers: buildAdminHeaders(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, error: json?.error || json?.message || `Server responded with ${res.status}` };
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
        credentials: 'include',
        headers: buildAdminHeaders({
          'Content-Type': 'application/json',
          ...(token ? { 'X-XSRF-TOKEN': token, 'X-CSRF-Token': token } : {}),
        }),
        body: JSON.stringify(body),
      });

    let res = await doFetch(csrf);
    if (res.status === 419 || res.status === 403) {
      resetCsrfToken();
      csrf = (await ensureSanctumCsrfCookie(true)) || (await getCsrfToken());
      res = await doFetch(csrf);
    }

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, data: json as T, error: json?.error || json?.message || `Server responded with ${res.status}` };
    }
    return { ok: true, status: res.status, data: json };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function loginAdminSession(
  username: string,
  password: string
): Promise<{ ok: boolean; user?: ServerSessionUser; error?: string; setupRequired?: boolean }> {
  try {
    const xsrf = (await ensureSanctumCsrfCookie(true)) || (await getCsrfToken());
    const headers = buildAdminHeaders({
      'Content-Type': 'application/json',
      ...(xsrf ? { 'X-XSRF-TOKEN': xsrf, 'X-CSRF-Token': xsrf } : {}),
    });
    const body = JSON.stringify({ username, password });

    let res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers,
      body,
    });
    let contentType = res.headers.get('content-type') || '';
    if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
      res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers,
        body,
      });
      contentType = res.headers.get('content-type') || '';
    }
    if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
      return { ok: false, error: 'Authentication service unavailable' };
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        error: json?.error || json?.message || 'Login failed.',
        setupRequired: Boolean(json?.setupRequired),
      };
    }
    return { ok: true, user: json.user };
  } catch {
    return { ok: false, error: 'Network unavailable' };
  }
}

export async function setupInitialAdminAccount(
  username: string,
  password: string
): Promise<{ ok: boolean; user?: ServerSessionUser; error?: string }> {
  try {
    const xsrf = (await ensureSanctumCsrfCookie(true)) || (await getCsrfToken());
    const headers = buildAdminHeaders({
      'Content-Type': 'application/json',
      ...(xsrf ? { 'X-XSRF-TOKEN': xsrf, 'X-CSRF-Token': xsrf } : {}),
    });
    const body = JSON.stringify({ username, password });

    let res = await fetch('/api/auth/setup-admin', {
      method: 'POST',
      credentials: 'include',
      headers,
      body,
    });
    let contentType = res.headers.get('content-type') || '';
    if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
      res = await fetch('/api/v1/auth/setup-admin', {
        method: 'POST',
        credentials: 'include',
        headers,
        body,
      });
      contentType = res.headers.get('content-type') || '';
    }
    if (!contentType.includes('application/json')) {
      return { ok: false, error: 'Setup endpoint unavailable.' };
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: json?.error || json?.message || 'Admin setup failed.' };
    }
    return { ok: true, user: json.user };
  } catch {
    return { ok: false, error: 'Network unavailable' };
  }
}

export async function logoutAdminSession(): Promise<void> {
  try {
    const csrf = await getCsrfToken();
    const headers = buildAdminHeaders(csrf ? { 'X-XSRF-TOKEN': csrf, 'X-CSRF-Token': csrf } : {});
    const res = await fetch('/api/v1/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers,
    });
    const ct = res.headers.get('content-type') || '';
    if (res.status === 404 || res.status === 405 || !ct.includes('application/json')) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers,
      });
    }
  } catch {
    // ignore network failure
  } finally {
    resetCsrfToken();
  }
}

export async function fetchSessionStatus(): Promise<{
  user: ServerSessionUser | null;
  setupRequired: boolean;
  passwordProtectionEnabled?: boolean;
}> {
  try {
    let res = await fetch('/api/v1/auth/me', {
      credentials: 'include',
      headers: buildAdminHeaders(),
    });
    let ct = res.headers.get('content-type') || '';
    if (res.status === 404 || res.status === 405 || !ct.includes('application/json')) {
      res = await fetch('/api/auth/me', {
        credentials: 'include',
        headers: buildAdminHeaders(),
      });
      ct = res.headers.get('content-type') || '';
    }
    if (!res.ok || !ct.includes('application/json')) return { user: null, setupRequired: false };
    const json = await res.json();
    return {
      user: json?.user || null,
      setupRequired: Boolean(json?.setupRequired),
      passwordProtectionEnabled: Boolean(json?.passwordProtectionEnabled),
    };
  } catch {
    return { user: null, setupRequired: false };
  }
}

export async function enterUnlockedDashboard(): Promise<{ ok: boolean; user?: ServerSessionUser; error?: string }> {
  try {
    const res = await fetch('/api/auth/enter-unlocked', {
      method: 'POST',
      credentials: 'include',
      headers: buildAdminHeaders({ 'Content-Type': 'application/json' }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json?.error || 'Password login is required.' };
    return { ok: true, user: json.user };
  } catch {
    return { ok: false, error: 'Network unavailable' };
  }
}

export async function requestPasswordReset(
  identifier: string,
  reason?: string
): Promise<{ ok: boolean; request?: any; error?: string }> {
  try {
    const res = await fetch('/api/auth/password-reset/request', {
      method: 'POST',
      credentials: 'include',
      headers: buildAdminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ identifier, reason }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json?.error || 'Could not submit password reset request.' };
    return { ok: true, request: json.request };
  } catch {
    return { ok: false, error: 'Network unavailable' };
  }
}

export async function checkPasswordResetStatus(payload: {
  requestId?: string;
  identifier?: string;
}): Promise<{ ok: boolean; request?: any; error?: string }> {
  try {
    const res = await fetch('/api/auth/password-reset/status', {
      method: 'POST',
      credentials: 'include',
      headers: buildAdminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json?.error || 'Reset request not found.' };
    return { ok: true, request: json.request };
  } catch {
    return { ok: false, error: 'Network unavailable' };
  }
}

export async function completePasswordReset(
  requestId: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/password-reset/complete', {
      method: 'POST',
      credentials: 'include',
      headers: buildAdminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ requestId, newPassword }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json?.error || 'Failed to complete password reset.' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network unavailable' };
  }
}

export async function fetchPasswordResetRequests(): Promise<{ ok: boolean; requests?: any[]; error?: string }> {
  const res = await getSecureJson<{ requests?: any[] }>('/api/admin/password-reset-requests');
  return { ok: res.ok, requests: res.data?.requests, error: res.error };
}

export async function decidePasswordResetRequest(
  requestId: string,
  decision: 'Approved' | 'Rejected',
  note?: string
): Promise<{ ok: boolean; requests?: any[]; error?: string }> {
  const res = await postSecure<{ requests?: any[] }>(
    `/api/admin/password-reset-requests/${encodeURIComponent(requestId)}/decision`,
    { decision, note }
  );
  return { ok: res.ok, requests: res.data?.requests, error: res.error };
}

export async function revealStaffPassword(
  staffId: number
): Promise<{ ok: boolean; password?: string | null; revealable?: boolean; hasPassword?: boolean; message?: string; error?: string }> {
  try {
    const csrf = (await ensureSanctumCsrfCookie(true)) || (await getCsrfToken());
    const res = await fetch('/api/admin/staff/reveal-password', {
      method: 'POST',
      credentials: 'include',
      headers: buildAdminHeaders({
        'Content-Type': 'application/json',
        ...(csrf ? { 'X-XSRF-TOKEN': csrf, 'X-CSRF-Token': csrf } : {}),
      }),
      body: JSON.stringify({ staffId }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json?.error || 'Could not reveal password.' };
    return {
      ok: true,
      password: json.password ?? null,
      revealable: Boolean(json.revealable),
      hasPassword: Boolean(json.hasPassword),
      message: json.message,
    };
  } catch {
    return { ok: false, error: 'Network unavailable' };
  }
}

export async function updateDashboardPasswordProtection(payload: {
  enabled: boolean;
  username?: string;
  newPassword?: string;
}): Promise<{ ok: boolean; config?: any; passwordProtectionEnabled?: boolean; error?: string }> {
  try {
    const csrf = (await ensureSanctumCsrfCookie(true)) || (await getCsrfToken());
    const res = await fetch('/api/auth/password-protection', {
      method: 'POST',
      credentials: 'include',
      headers: buildAdminHeaders({
        'Content-Type': 'application/json',
        ...(csrf ? { 'X-XSRF-TOKEN': csrf, 'X-CSRF-Token': csrf } : {}),
      }),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json?.error || 'Failed to update dashboard password protection.' };
    return { ok: true, config: json.config, passwordProtectionEnabled: Boolean(json.passwordProtectionEnabled) };
  } catch {
    return { ok: false, error: 'Network unavailable' };
  }
}

export async function fetchCurrentSessionUser(): Promise<ServerSessionUser | null> {
  const status = await fetchSessionStatus();
  return status.user;
}

export async function fetchServerState(): Promise<ServerBootstrapPayload | null> {
  try {
    let res = await fetch('/api/v1/bootstrap', {
      credentials: 'include',
      headers: buildAdminHeaders(),
    });
    let ct = res.headers.get('content-type') || '';
    if (res.status === 404 || res.status === 405 || !ct.includes('application/json')) {
      res = await fetch('/api/state', {
        credentials: 'include',
        headers: buildAdminHeaders(),
      });
      ct = res.headers.get('content-type') || '';
    }
    if (!res.ok || !ct.includes('application/json')) return null;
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
  const res = await postSecure('/api/v1/products/save', { product, userName, autoGenerateCode });
  return { ok: res.ok, product: res.data?.product, error: res.error };
}

export async function syncProductDeleteToServer(
  id: number,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await postSecure('/api/v1/products/delete', { id, userName });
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
  const res = await postSecure('/api/v1/orders/save', { order, userName });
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
  const res = await postSecure('/api/v1/orders/status', { orderId, status, userName, reason });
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
  const res = await postSecure('/api/v1/orders/delete', { orderId, userName });
  return { ok: res.ok, order: res.data?.order, error: res.error };
}

export async function syncOrderRestoreToServer(
  orderId: number,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; order?: Order; error?: string }> {
  const res = await postSecure('/api/v1/orders/restore', { orderId, userName });
  return { ok: res.ok, order: res.data?.order, error: res.error };
}

export async function syncOrderPurgeToServer(
  orderId: number,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await postSecure('/api/v1/orders/purge', { orderId, userName });
  return { ok: res.ok, error: res.error };
}

export async function syncPreorderSaveToServer(
  preorder: PreOrder
): Promise<{ ok: boolean; preorder?: PreOrder; preorders?: PreOrder[]; error?: string }> {
  const res = await postSecure('/api/v1/preorders/save', { preorder });
  return {
    ok: res.ok,
    preorder: res.data?.preorder,
    preorders: res.data?.preorders,
    error: res.error,
  };
}

export async function syncPreorderDeleteToServer(
  id: number
): Promise<{ ok: boolean; preorders?: PreOrder[]; error?: string }> {
  const res = await postSecure('/api/v1/preorders/delete', { id });
  return {
    ok: res.ok,
    preorders: res.data?.preorders,
    error: res.error,
  };
}

export async function syncReturnSaveToServer(
  returnRecord: ReturnRefund
): Promise<{ ok: boolean; returnRecord?: ReturnRefund; returns?: ReturnRefund[]; error?: string }> {
  const res = await postSecure('/api/v1/returns/save', { returnRecord });
  return {
    ok: res.ok,
    returnRecord: res.data?.returnRecord,
    returns: res.data?.returns,
    error: res.error,
  };
}

export async function syncReturnDeleteToServer(
  id: number
): Promise<{ ok: boolean; returns?: ReturnRefund[]; error?: string }> {
  const res = await postSecure('/api/v1/returns/delete', { id });
  return {
    ok: res.ok,
    returns: res.data?.returns,
    error: res.error,
  };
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
  const res = await postSecure('/api/v1/exchanges/save', { exchange, replacementOrder, userName });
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
  const res = await postSecure('/api/v1/exchanges/status', { exchangeId, twoWayStatus, userName });
  return { ok: res.ok, exchange: res.data?.exchange, orders: res.data?.orders, error: res.error };
}

export async function syncExchangeReceiveAcceptToServer(
  exchangeId: number,
  receivingCheck: ExchangeReceivingCheck,
  userName: string,
  _userRole: string
): Promise<{ ok: boolean; exchange?: ExchangeRecord; orders?: Order[]; error?: string }> {
  const res = await postSecure('/api/v1/exchanges/receive-accept', { exchangeId, receivingCheck, userName });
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
  const res = await postSecure('/api/v1/exchanges/inspect', { ...payload, userName });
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
  const res = await postSecure('/api/v1/exchanges/policy', { policy, userName });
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
  const res = await postSecure('/api/v1/pos/exchange', payload);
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
  const res = await postSecure('/api/v1/pos/cashier/deposit-approve', { sessionId, depositId, decision });
  return { ok: res.ok, session: res.data?.session, error: res.error };
}

export async function syncStockTransferToServer(payload: {
  fromLocation: string;
  toLocation: string;
  items: { productId: number; productName: string; sku: string; qty: number }[];
  note?: string;
}): Promise<{ ok: boolean; transfer?: StockTransferRecord; products?: Product[]; stockMovements?: StockMovementRecord[]; error?: string }> {
  const res = await postSecure('/api/v1/inventory/transfer', payload);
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
  const res = await postSecure('/api/v1/inventory/adjust', { entries });
  return {
    ok: res.ok,
    products: res.data?.products,
    stockMovements: res.data?.stockMovements,
    error: res.error,
  };
}

export async function syncCatalogCategorySaveToServer(category: DynamicCategory): Promise<{ ok: boolean; category?: DynamicCategory; error?: string }> {
  const res = await postSecure('/api/v1/catalog/categories/save', category as Record<string, any>);
  return { ok: res.ok, category: res.data?.category, error: res.error };
}

export async function syncCatalogCategoryDeleteToServer(id: string): Promise<{ ok: boolean; error?: string }> {
  const res = await postSecure('/api/v1/catalog/categories/delete', { id });
  return { ok: res.ok, error: res.error };
}

export async function syncProductAttributesToServer(groups: ProductAttributeGroup[]): Promise<{ ok: boolean; attributes?: ProductAttributeGroup[]; error?: string }> {
  const res = await postSecure('/api/v1/catalog/attributes/save', { groups });
  return { ok: res.ok, attributes: res.data?.attributes, error: res.error };
}

export async function syncVariantsToServer(variants: ProductVariant[]): Promise<{ ok: boolean; variants?: ProductVariant[]; error?: string }> {
  const res = await postSecure('/api/v1/catalog/variants/save', { variants });
  return { ok: res.ok, variants: res.data?.variants, error: res.error };
}

export async function syncBrandsToServer(brands: Brand[]): Promise<{ ok: boolean; brands?: Brand[]; error?: string }> {
  const res = await postSecure('/api/v1/catalog/brands/save', { brands });
  return { ok: res.ok, brands: res.data?.brands, error: res.error };
}

export async function syncBundlesToServer(bundles: ProductBundle[]): Promise<{ ok: boolean; bundles?: ProductBundle[]; error?: string }> {
  const res = await postSecure('/api/v1/catalog/bundles/save', { bundles });
  return { ok: res.ok, bundles: res.data?.bundles, error: res.error };
}

export async function syncSizeGuidesToServer(sizeGuides: SizeGuideEntry[]): Promise<{ ok: boolean; sizeGuides?: SizeGuideEntry[]; error?: string }> {
  const res = await postSecure('/api/v1/catalog/size-guides/save', { sizeGuides });
  return { ok: res.ok, sizeGuides: res.data?.sizeGuides, error: res.error };
}

export async function syncPriceHistoryToServer(record: PriceChangeRecord): Promise<{ ok: boolean; priceHistory?: PriceChangeRecord[]; error?: string }> {
  const res = await postSecure('/api/v1/catalog/price-history/save', { record });
  return { ok: res.ok, priceHistory: res.data?.priceHistory, error: res.error };
}

export async function syncWarehousesToServer(warehouses: Warehouse[]): Promise<{ ok: boolean; error?: string }> {
  const res = await postSecure('/api/v1/inventory/warehouses/save', { warehouses });
  return { ok: res.ok, error: res.error };
}

export async function syncStoresToServer(stores: Store[]): Promise<{ ok: boolean; stores?: Store[]; error?: string }> {
  const res = await postSecure('/api/v1/inventory/stores/save', { stores });
  return { ok: res.ok, stores: res.data?.stores, error: res.error };
}

export async function syncSuppliersToServer(suppliers: Supplier[]): Promise<{ ok: boolean; suppliers?: Supplier[]; error?: string }> {
  const res = await postSecure('/api/v1/purchases/suppliers/save', { suppliers });
  return { ok: res.ok, suppliers: res.data?.suppliers, error: res.error };
}

export async function syncPurchasesToServer(purchases: PurchaseOrder[]): Promise<{ ok: boolean; purchases?: PurchaseOrder[]; error?: string }> {
  const res = await postSecure('/api/v1/purchases/save', { purchases });
  return { ok: res.ok, purchases: res.data?.purchases, error: res.error };
}

export async function syncStockAuditsToServer(audits: StockAuditRecord[]): Promise<{ ok: boolean; error?: string }> {
  const res = await postSecure('/api/v1/inventory/audits/save', { audits });
  return { ok: res.ok, error: res.error };
}

export async function syncStockTransfersListToServer(transfers: StockTransferRecord[]): Promise<{ ok: boolean; error?: string }> {
  const res = await postSecure('/api/v1/inventory/transfers/save', { transfers });
  return { ok: res.ok, error: res.error };
}

export async function syncCashierSessionsToServer(sessions: CashierSessionRecord[]): Promise<{ ok: boolean; cashierSessions?: CashierSessionRecord[]; error?: string }> {
  const res = await postSecure('/api/v1/pos/cashier-sessions/save', { sessions });
  return { ok: res.ok, cashierSessions: res.data?.cashierSessions, error: res.error };
}

export async function syncHeldBillParkToServer(bill: HeldPosBill): Promise<{ ok: boolean; heldBills?: HeldPosBill[]; error?: string }> {
  const res = await postSecure('/api/v1/pos/held-bills/save', { bill });
  return { ok: res.ok, heldBills: res.data?.heldBills, error: res.error };
}

export async function syncHeldBillStatusToServer(billRef: string, action: 'Resumed' | 'Cancelled'): Promise<{ ok: boolean; heldBills?: HeldPosBill[]; error?: string }> {
  const res = await postSecure(`/api/v1/pos/held-bills/${encodeURIComponent(billRef)}/status`, { action });
  return { ok: res.ok, heldBills: res.data?.heldBills, error: res.error };
}

export async function syncPosSaleToServer(payload: {
  store_id?: number | null;
  customer_name?: string;
  customer_phone?: string;
  customer_address?: string;
  payment_method: string;
  discount?: number;
  tax_amount?: number;
  paid_amount?: number;
  items: { product_id: number; quantity: number; size?: string; unit_price?: number }[];
}): Promise<{ ok: boolean; sale?: any; order?: any; products?: Product[]; error?: string }> {
  const res = await postSecure('/api/v1/pos/sales', payload);
  return { ok: res.ok, sale: res.data?.sale, order: res.data?.order, products: res.data?.products, error: res.error };
}

export async function deleteNewsletterSubscriberOnServer(id: string): Promise<{ ok: boolean; error?: string }> {
  const res = await postSecure('/api/v1/storefront/newsletter/delete', { id });
  return { ok: res.ok, error: res.error };
}

export async function subscribeStorefrontNewsletter(payload: {
  email?: string;
  contact?: string;
  name?: string;
  source?: 'website' | 'landing';
  slug?: string;
  storeId?: string;
}): Promise<{ ok: boolean; subscriber?: NewsletterSubscriber; error?: string }> {
  if (isDemoModeActive()) return { ok: true };
  try {
    const res = await fetch('/api/v1/storefront/newsletter', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, subscriber: json.subscriber, error: json.error };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function sendStorefrontOtpOnServer(payload: {
  phone: string;
  purpose?: 'register' | 'login' | 'reset' | 'verify';
}): Promise<{
  ok: boolean;
  message?: string;
  expiresInSeconds?: number;
  cooldownSeconds?: number;
  gatewayConfigured?: boolean;
  error?: string;
}> {
  if (isDemoModeActive()) {
    return { ok: false, error: 'OTP verification is disabled in Demo Mode.' };
  }
  try {
    const res = await fetch('/api/v1/storefront/customers/otp/send', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      message: json.message,
      expiresInSeconds: json.expiresInSeconds,
      cooldownSeconds: json.cooldownSeconds,
      gatewayConfigured: json.gatewayConfigured,
      error: json.error || json.message,
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function verifyStorefrontOtpOnServer(payload: {
  phone: string;
  code: string;
  purpose?: 'register' | 'login' | 'reset' | 'verify';
}): Promise<{
  ok: boolean;
  verified?: boolean;
  customer?: RegisteredWebCustomer;
  error?: string;
}> {
  if (isDemoModeActive()) {
    return { ok: false, error: 'OTP verification is disabled in Demo Mode.' };
  }
  try {
    const res = await fetch('/api/v1/storefront/customers/otp/verify', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.token) {
      setCustomerAuthToken(String(json.token));
    }
    return {
      ok: res.ok,
      verified: Boolean(json.verified),
      customer: json.customer,
      error: json.error || json.message,
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function registerStorefrontCustomer(payload: {
  name: string;
  phone: string;
  email?: string;
  password: string;
  address?: string;
  district?: string;
  area?: string;
  birthday?: string;
  weddingAnniversary?: string;
  storeId?: string;
  referralCode?: string;
  otpCode?: string;
}): Promise<{ ok: boolean; customer?: RegisteredWebCustomer; error?: string }> {
  if (isDemoModeActive()) return { ok: false, error: 'Live registration is disabled in Demo Mode.' };
  try {
    const res = await fetch('/api/v1/storefront/customers/register', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    const token = json.token || json.customerToken;
    if (res.ok && token) {
      setCustomerAuthToken(String(token));
    }
    return { ok: res.ok, customer: json.customer, error: json.error || json.message };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function loginStorefrontCustomer(payload: {
  phone: string;
  password: string;
}): Promise<{ ok: boolean; customer?: RegisteredWebCustomer; error?: string }> {
  if (isDemoModeActive()) return { ok: false, error: 'Live login is disabled in Demo Mode.' };
  try {
    const res = await fetch('/api/v1/storefront/customers/login', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    const token = json.token || json.customerToken;
    if (res.ok && token) {
      setCustomerAuthToken(String(token));
    }
    return { ok: res.ok, customer: json.customer, error: json.error || json.message };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function fetchStorefrontCustomerMe(): Promise<{
  ok: boolean;
  customer?: RegisteredWebCustomer;
  error?: string;
}> {
  if (isDemoModeActive()) return { ok: false };
  try {
    const res = await fetch('/api/v1/storefront/customers/me', {
      credentials: 'include',
      headers: buildCustomerHeaders(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401) setCustomerAuthToken(null);
      return { ok: false, error: json.error || json.message };
    }
    return { ok: true, customer: json.customer };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function logoutStorefrontCustomer(): Promise<void> {
  if (!isDemoModeActive()) {
    try {
      await fetch('/api/v1/storefront/customers/logout', {
        method: 'POST',
        credentials: 'include',
        headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      });
    } catch {
      // ignore network failure on logout
    }
  }
  setCustomerAuthToken(null);
}

export async function fetchStorefrontCustomerOrders(): Promise<{
  ok: boolean;
  orders?: Order[];
  returns?: ReturnRefund[];
  error?: string;
}> {
  if (isDemoModeActive()) return { ok: false };
  try {
    const res = await fetch('/api/v1/storefront/customers/orders', {
      credentials: 'include',
      headers: buildCustomerHeaders(),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, orders: json.orders, returns: json.returns, error: json.error };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function updateStorefrontCustomerProfile(payload: {
  customerId?: string;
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
    const res = await fetch('/api/v1/storefront/customers/profile', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, customer: json.customer, error: json.error || json.message };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function changeStorefrontPassword(payload: {
  customerId?: string;
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (isDemoModeActive()) return { ok: false, error: 'Password changes are disabled in Demo Mode.' };
  try {
    const res = await fetch('/api/v1/storefront/customers/change-password', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, error: json.error || json.message };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function forgotStorefrontPassword(payload: {
  phone: string;
  otpCode?: string;
  newPassword?: string;
}): Promise<{ ok: boolean; accountFound?: boolean; otpGatewayConfigured?: boolean; message?: string; error?: string }> {
  if (isDemoModeActive()) return { ok: false, error: 'Disabled in Demo Mode.' };
  try {
    const res = await fetch('/api/v1/storefront/customers/forgot-password', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      accountFound: json.accountFound,
      otpGatewayConfigured: json.otpGatewayConfigured,
      message: json.message,
      error: json.error || json.message,
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function validateStorefrontCoupon(payload: {
  code: string;
  subtotal: number;
  division?: string;
  customerId?: string;
  customerPhone?: string;
  productIds?: number[];
  categories?: string[];
  isMember?: boolean;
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
  if (isDemoModeActive()) {
    return { ok: false, error: 'Invalid coupon code.' };
  }
  try {
    const derivedProductIds =
      payload.productIds || (payload.items ? payload.items.map((i) => i.productId).filter(Boolean) : undefined);
    const derivedCategories =
      payload.categories ||
      (payload.items ? Array.from(new Set(payload.items.map((i) => i.category).filter(Boolean) as string[])) : undefined);
    const res = await fetch('/api/v1/storefront/coupon/validate', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        ...payload,
        productIds: derivedProductIds,
        categories: derivedCategories,
      }),
    });
    const json = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      code: json?.code,
      discountAmount: json?.discountAmount,
      freeDelivery: json?.freeDelivery,
      requiresAuth: json?.requiresAuth,
      type: json?.type,
      value: json?.value,
      error: json?.error || json?.message,
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function placeStorefrontCheckoutOrder(payload: {
  orderNumber?: string;
  storeId?: string | number;
  sessionId?: string;
  customerId?: string | number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress: string;
  district?: string;
  area?: string;
  deliveryZone: 'dhaka' | 'sub_dhaka' | 'outside' | string;
  note?: string;
  paymentMethod: string;
  paymentFromNumber?: string;
  transactionId?: string;
  bankTransferDetails?: Record<string, any>;
  couponCode?: string;
  referralCode?: string;
  loyaltyPointsRedeemed?: number;
  landingPageId?: number;
  landingPageSlug?: string;
  abVariant?: string;
  utmSource?: string;
  utmCampaign?: string;
  items: { productId?: number; name: string; sku?: string; size?: string; qty: number; price: number; image?: string }[];
}): Promise<{ ok: boolean; orderNumber?: string; order?: Order; error?: string }> {
  if (isDemoModeActive()) {
    return { ok: true };
  }
  const res = await postSecure('/api/v1/storefront/checkout', payload);
  return {
    ok: res.ok,
    orderNumber: res.data?.orderNumber || res.data?.order?.orderNumber,
    order: res.data?.order,
    error: res.error,
  };
}

export async function trackStorefrontOrder(
  orderNumber: string,
  phone: string
): Promise<{ ok: boolean; order?: Order; error?: string }> {
  const qs = `orderNumber=${encodeURIComponent(orderNumber.trim())}&phone=${encodeURIComponent(phone.trim())}`;
  const res = await getSecureJson<{ ok: boolean; order?: Order }>(`/api/v1/storefront/orders/track?${qs}`);
  return { ok: res.ok, order: res.data?.order, error: res.error };
}

export async function logStorefrontSearch(payload: {
  query: string;
  divisionFilter: 'All' | 'Dress' | 'Skincare';
  resultCount: number;
  customerPhone?: string;
}): Promise<{ ok: boolean }> {
  if (isDemoModeActive()) return { ok: true };
  try {
    const res = await fetch('/api/v1/storefront/search-log', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ ...payload, results: payload.resultCount }),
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
  photoConsentConfirmed?: boolean;
}): Promise<{ ok: boolean; review?: CustomerReview; error?: string }> {
  if (isDemoModeActive()) return { ok: false, error: 'Review submission is disabled in Demo Mode.' };
  try {
    const res = await fetch('/api/v1/storefront/reviews', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        ...payload,
        product_id: payload.productId,
        customer_name: payload.customerName,
      }),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, review: json.review, error: json.error || json.message };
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
    const res = await fetch('/api/v1/storefront/reviews', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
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
    const res = await fetch('/api/v1/storefront/support-message', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        ...payload,
        phone: payload.customerPhone,
        message: payload.message || payload.replyText || '',
      }),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, thread: json.thread || json.ticket, error: json.error || json.message };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function joinStorefrontAffiliate(
  input: string | { customerId?: string; phone?: string; name?: string }
): Promise<{
  ok: boolean;
  referralCode?: string;
  partner?: AffiliatePartner;
  error?: string;
}> {
  if (isDemoModeActive()) return { ok: false, error: 'Affiliate link generation is disabled in Demo Mode.' };
  const payload = typeof input === 'string' ? { customerId: input } : input;
  try {
    const res = await fetch('/api/v1/storefront/affiliate/join', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      referralCode: json.referral_code || json.affiliate?.affiliateCode,
      partner: json.affiliate || json.partner,
      error: json.error || json.message,
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export async function verifyBankTransferOnServer(payload: {
  orderId: number;
  decision: 'Verified' | 'Rejected' | 'Refunded' | 'Awaiting Verification';
  note?: string;
}): Promise<{
  ok: boolean;
  order?: Order;
  bankMfsAccounts?: BankMfsAccount[];
  financialTransactions?: FinancialTransactionRecord[];
  journalEntries?: FinanceJournalEntry[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/payments/bank-verify', payload);
  return {
    ok: res.ok,
    order: res.data?.order,
    bankMfsAccounts: res.data?.bankMfsAccounts,
    financialTransactions: res.data?.financialTransactions,
    journalEntries: res.data?.journalEntries,
    error: res.error,
  };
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
  affiliates?: AffiliatePartner[];
  loyalty?: LoyaltyAccount[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/affiliates/payout', payload);
  return {
    ok: res.ok,
    payout: res.data?.payout,
    affiliateCommissions: res.data?.affiliateCommissions,
    affiliatePayouts: res.data?.affiliatePayouts,
    affiliates: res.data?.affiliates,
    loyalty: res.data?.loyalty,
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
  const res = await postSecure('/api/v1/storefront/cart-activity', payload);
  return { ok: res.ok, session: res.data?.session };
}

export async function fetchLiveGuestCartSessions(): Promise<GuestCartSession[] | null> {
  if (isDemoModeActive()) return null;
  try {
    const res = await fetch('/api/v1/storefront/cart-sessions', {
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
  const res = await postSecure('/api/v1/orders/courier-refresh', { orderIds });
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
  const res = await postSecure('/api/v1/tasks/save', { task });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, task: res.data?.task };
}

export async function importCustomersBatchOnServer(payload: {
  fileName: string;
  fileType: 'csv' | 'xlsx';
  conflictMode: 'create_only' | 'skip_duplicates' | 'update_existing';
  rows: any[];
}): Promise<{ ok: boolean; batch?: CustomerImportBatch; customers?: CrmCustomer[]; error?: string }> {
  const res = await postSecure('/api/v1/customers/import', payload);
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
    const res = await fetch('/api/v1/storefront/customer-note', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, note: json.note, error: json.error || json.message };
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
    const res = await fetch('/api/v1/beauty/bootstrap');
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

    const res = await fetch(`/api/v1/beauty/slots?${qs.toString()}`);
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

export async function fetchBeautyCalendarAvailability(params: {
  month: string;
  branchId?: string;
  durationMinutes?: number;
  bufferMinutes?: number;
  staffId?: string;
  serviceIds?: string[];
}): Promise<{
  ok: boolean;
  month?: string;
  branchId?: string;
  days: BeautyCalendarDayAvailability[];
  error?: string;
}> {
  try {
    const qs = new URLSearchParams({
      month: params.month,
      durationMinutes: String(params.durationMinutes || 60),
      bufferMinutes: String(params.bufferMinutes || 0),
    });
    if (params.branchId) qs.set('branchId', params.branchId);
    if (params.staffId) qs.set('staffId', params.staffId);
    if (params.serviceIds && params.serviceIds.length > 0) {
      qs.set('serviceIds', params.serviceIds.join(','));
    }
    const res = await fetch(`/api/beauty-parlour/calendar?${qs.toString()}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      return { ok: false, days: [], error: json?.error || `HTTP ${res.status}` };
    }
    return {
      ok: true,
      month: json.month,
      branchId: json.branchId,
      days: Array.isArray(json.days) ? json.days : [],
    };
  } catch (err: any) {
    return { ok: false, days: [], error: err?.message || 'Unable to load booking calendar.' };
  }
}

export async function createBeautyBooking(payload: {
  bookingType: 'service' | 'package';
  serviceLocation: 'in_parlour';
  branchId?: string;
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
  customerAddress: string;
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
    const res = await fetch('/api/v1/beauty/bookings', {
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
    const res = await fetch(`/api/v1/beauty/my-bookings?${qs.toString()}`);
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
    const res = await fetch(`/api/v1/beauty/bookings/${encodeURIComponent(bookingId)}/reschedule`, {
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
    const res = await fetch(`/api/v1/beauty/bookings/${encodeURIComponent(bookingId)}/cancel`, {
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
  customerImages?: string[];
  photoConsentConfirmed?: boolean;
}): Promise<{ ok: boolean; review?: CustomerReview; error?: string }> {
  try {
    const res = await fetch('/api/v1/beauty/reviews', {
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
  const res = await postSecure('/api/v1/beauty/bookings/create', payload);
  return { ok: res.ok, booking: res.data?.booking, status: res.status, error: res.error };
}

export async function performAdminBeautyBookingAction(
  bookingId: string,
  payload: Record<string, any>,
): Promise<{ ok: boolean; booking?: BeautyBooking; status?: number; error?: string }> {
  const res = await postSecure(`/api/v1/beauty/bookings/${encodeURIComponent(bookingId)}/action`, payload);
  return { ok: res.ok, booking: res.data?.booking, status: res.status, error: res.error };
}

export async function toggleBeautyBranchBlockedSlot(
  payload: Record<string, any>,
): Promise<{ ok: boolean; branch?: BeautyBranch; status?: number; error?: string }> {
  const res = await postSecure('/api/v1/beauty/branches/slot-block', payload);
  return { ok: res.ok, branch: res.data?.branch, status: res.status, error: res.error };
}

export async function performBeautyReviewAction(
  reviewId: string,
  payload: { action: 'approve' | 'reject' | 'hide' | 'reply' | 'report' | 'delete'; reply?: string },
): Promise<{ ok: boolean; review?: CustomerReview | null; status?: number; error?: string }> {
  const res = await postSecure(`/api/v1/beauty/reviews/${encodeURIComponent(reviewId)}/action`, payload);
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
  if (isDemoModeActive()) {
    return { ok: true };
  }
  const res = await postSecure('/api/v1/storefront/returns', payload);
  if (!res.ok) {
    return { ok: false, error: res.error || 'Unable to submit return request.' };
  }
  return { ok: true, returnRecord: res.data?.returnRecord };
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
  const res = await postSecure('/api/v1/returns/process', payload);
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
  const res = await postSecure('/api/v1/hr/staff/status', payload);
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
  const res = await postSecure('/api/v1/hr/staff/reset-password', payload);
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
  const res = await postSecure('/api/v1/payments/gateway-config', payload);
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
  const res = await postSecure('/api/v1/payments/gateway-test', { methodId });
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
  financeCashMovements?: FinanceCashMovement[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/transfer', payload);
  return {
    ok: res.ok,
    transfer: res.data?.transfer,
    bankMfsAccounts: res.data?.bankMfsAccounts,
    financeAccountTransfers: res.data?.financeAccountTransfers,
    financialTransactions: res.data?.financialTransactions,
    financeCashMovements: res.data?.financeCashMovements,
    error: res.error,
  };
}

// =========================================================================
// PHASE 6 — LARAVEL COURIER, TRACKING, FRAUD CHECK & COD SETTLEMENT APIS
// =========================================================================

export async function fetchCourierStateFromServer(): Promise<{
  ok: boolean;
  couriers?: CourierService[];
  shipments?: ShipmentRecord[];
  courierPickups?: PickupRequestRecord[];
  courierManifests?: ShipmentManifestRecord[];
  courierReturns?: CourierReturnRecord[];
  failedDeliveries?: FailedDeliveryCase[];
  courierExceptions?: DeliveryExceptionRecord[];
  courierApiLogs?: any[];
  fraudChecks?: CourierFraudReport[];
  codSettlements?: CodSettlement[];
  deliveryMen?: PersonalDeliveryMan[];
  error?: string;
}> {
  if (isDemoModeActive()) return { ok: true };
  const res = await getSecureJson<any>('/api/v1/couriers/state');
  if (!res.ok || !res.data) {
    return { ok: false, error: res.error };
  }
  return {
    ok: true,
    couriers: res.data.couriers,
    shipments: res.data.shipments,
    courierPickups: res.data.courierPickups,
    courierManifests: res.data.courierManifests,
    courierReturns: res.data.courierReturns,
    failedDeliveries: res.data.failedDeliveries,
    courierExceptions: res.data.courierExceptions,
    courierApiLogs: res.data.courierApiLogs,
    fraudChecks: res.data.fraudChecks,
    codSettlements: res.data.codSettlements,
    deliveryMen: res.data.deliveryMen,
  };
}

export async function saveCourierOnServer(courier: Partial<CourierService>): Promise<{
  ok: boolean;
  courier?: CourierService;
  couriers?: CourierService[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/couriers/save', courier as Record<string, any>);
  return { ok: res.ok, courier: res.data?.courier, couriers: res.data?.couriers, error: res.error };
}

export async function deleteCourierOnServer(id: number): Promise<{
  ok: boolean;
  couriers?: CourierService[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/couriers/delete', { id });
  return { ok: res.ok, couriers: res.data?.couriers, error: res.error };
}

export async function testCourierOnServer(providerId: string): Promise<{
  ok: boolean;
  message?: string;
  couriers?: CourierService[];
  courierApiLogs?: any[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/couriers/test', { providerId, courier_code: providerId });
  return {
    ok: res.ok && Boolean(res.data?.ok ?? true),
    message: res.data?.message || res.error,
    couriers: res.data?.couriers,
    courierApiLogs: res.data?.courierApiLogs,
    error: res.error || res.data?.message,
  };
}

export async function checkCustomerFraudOnServer(phone: string): Promise<{
  ok: boolean;
  report?: CourierFraudReport;
  error?: string;
}> {
  const res = await postSecure('/api/v1/couriers/fraud-check', { phone });
  return {
    ok: res.ok,
    report: res.data?.report || res.data?.result,
    error: res.error,
  };
}

export async function dispatchCourierOnServer(payload: {
  orderId: number;
  providerId: string;
  courierName?: string;
  parcelWeightKg?: number;
  codAmount?: number;
  deliveryCharge?: number;
  district?: string;
  area?: string;
  specialInstructions?: string;
  manual_consignment_id?: string;
  manual_tracking_code?: string;
  allowRebook?: boolean;
}): Promise<{
  ok: boolean;
  shipment?: ShipmentRecord;
  order?: Order;
  error?: string;
}> {
  const res = await postSecure('/api/v1/couriers/dispatch', payload);
  return {
    ok: res.ok,
    shipment: res.data?.shipment,
    order: res.data?.order,
    error: res.error,
  };
}

export async function bulkDispatchCourierOnServer(payload: {
  orderIds: number[];
  providerId: string;
  parcelWeightKg?: number;
}): Promise<{
  ok: boolean;
  succeeded?: ShipmentRecord[];
  failed?: { orderId: number; orderNumber: string; reason: string }[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/couriers/bulk-dispatch', payload);
  return {
    ok: res.ok,
    succeeded: res.data?.succeeded || [],
    failed: res.data?.failed || [],
    error: res.error,
  };
}

export async function cancelShipmentOnServer(
  shipmentId: string,
  reason?: string
): Promise<{
  ok: boolean;
  shipment?: ShipmentRecord;
  message?: string;
  error?: string;
}> {
  const res = await postSecure(`/api/v1/couriers/shipments/${encodeURIComponent(shipmentId)}/cancel`, { reason });
  return { ok: res.ok, shipment: res.data?.shipment, message: res.data?.message, error: res.error };
}

export async function refreshCourierTrackingOnServer(payload: {
  shipmentIds?: string[];
  orderIds?: number[];
}): Promise<{
  ok: boolean;
  results?: CourierRefreshItemResult[];
  shipments?: ShipmentRecord[];
  updatedCount?: number;
  skippedCount?: number;
  errorCount?: number;
  error?: string;
}> {
  const res = await postSecure('/api/v1/couriers/refresh', payload);
  return {
    ok: res.ok,
    results: res.data?.results || [],
    shipments: res.data?.shipments,
    updatedCount: res.data?.updatedCount ?? 0,
    skippedCount: res.data?.skippedCount ?? 0,
    errorCount: res.data?.errorCount ?? 0,
    error: res.error,
  };
}

export async function recordCourierTrackingEventOnServer(payload: {
  shipmentId: string;
  rawStatus: string;
  location: string;
  note: string;
  source: 'api' | 'webhook' | 'manual';
  eventTimestamp?: string;
}): Promise<{
  ok: boolean;
  duplicate?: boolean;
  exchangeLocked?: boolean;
  shipment?: ShipmentRecord;
  order?: Order;
  message?: string;
  error?: string;
}> {
  const res = await postSecure('/api/v1/couriers/tracking-event', payload);
  return {
    ok: res.ok,
    duplicate: res.data?.duplicate,
    exchangeLocked: res.data?.exchangeLocked,
    shipment: res.data?.shipment,
    order: res.data?.order,
    message: res.data?.message,
    error: res.error,
  };
}

export async function saveCourierPickupOnServer(payload: {
  courierId: string;
  pickupLocation: string;
  pickupAddress: string;
  pickupContact: string;
  pickupPhone: string;
  shipmentIds: string[];
  pickupDate: string;
  notes?: string;
}): Promise<{ ok: boolean; pickup?: PickupRequestRecord; error?: string }> {
  const res = await postSecure('/api/v1/couriers/pickups/save', payload);
  return { ok: res.ok, pickup: res.data?.pickup, error: res.error };
}

export async function updateCourierPickupStatusOnServer(
  pickupId: string,
  status: PickupRequestRecord['status'],
  failureReason?: string
): Promise<{ ok: boolean; pickup?: PickupRequestRecord; error?: string }> {
  const res = await postSecure(`/api/v1/couriers/pickups/${encodeURIComponent(pickupId)}/status`, { status, failureReason });
  return { ok: res.ok, pickup: res.data?.pickup, error: res.error };
}

export async function saveCourierManifestOnServer(payload: {
  courierName: string;
  pickupLocation: string;
  shipmentIds: string[];
}): Promise<{ ok: boolean; manifest?: ShipmentManifestRecord; error?: string }> {
  const res = await postSecure('/api/v1/couriers/manifests/save', payload);
  return { ok: res.ok, manifest: res.data?.manifest, error: res.error };
}

export async function handoverCourierManifestOnServer(
  manifestId: string,
  staffName?: string
): Promise<{ ok: boolean; manifest?: ShipmentManifestRecord; error?: string }> {
  const res = await postSecure(`/api/v1/couriers/manifests/${encodeURIComponent(manifestId)}/handover`, { staffName });
  return { ok: res.ok, manifest: res.data?.manifest, error: res.error };
}

export async function saveCourierReturnOnServer(payload: {
  orderId: number;
  orderNumber: string;
  shipmentId?: string;
  courierName: string;
  originalConsignmentId: string;
  returnConsignmentId?: string;
  customerName: string;
  customerPhone: string;
  returnReason: string;
  assignedReceivingStaff?: string;
  linkedExchangeId?: number;
}): Promise<{ ok: boolean; courierReturn?: CourierReturnRecord; error?: string }> {
  const res = await postSecure('/api/v1/couriers/returns/save', payload);
  return { ok: res.ok, courierReturn: res.data?.courierReturn, error: res.error };
}

export async function updateCourierReturnStatusOnServer(
  returnId: string,
  returnStatus: CourierReturnRecord['returnStatus'],
  note?: string
): Promise<{ ok: boolean; courierReturn?: CourierReturnRecord; error?: string }> {
  const res = await postSecure(`/api/v1/couriers/returns/${encodeURIComponent(returnId)}/status`, { returnStatus, note });
  return { ok: res.ok, courierReturn: res.data?.courierReturn, error: res.error };
}

export async function updateFailedDeliveryOnServer(
  caseId: string,
  updates: Partial<FailedDeliveryCase>
): Promise<{ ok: boolean; failedCase?: FailedDeliveryCase; error?: string }> {
  const res = await postSecure(`/api/v1/couriers/failed/${encodeURIComponent(caseId)}`, updates as Record<string, any>);
  return { ok: res.ok, failedCase: res.data?.failedCase, error: res.error };
}

export async function saveCourierExceptionOnServer(payload: {
  orderId?: number;
  orderNumber: string;
  shipmentId?: string;
  courierName: string;
  exceptionType: string;
  description: string;
  assignedStaff: string;
}): Promise<{ ok: boolean; exception?: DeliveryExceptionRecord; error?: string }> {
  const res = await postSecure('/api/v1/couriers/exceptions/save', payload);
  return { ok: res.ok, exception: res.data?.exception, error: res.error };
}

export async function resolveCourierExceptionOnServer(
  exceptionId: string,
  resolutionStatus: DeliveryExceptionRecord['resolutionStatus'],
  note: string
): Promise<{ ok: boolean; exception?: DeliveryExceptionRecord; error?: string }> {
  const res = await postSecure(`/api/v1/couriers/exceptions/${encodeURIComponent(exceptionId)}/resolve`, { resolutionStatus, note });
  return { ok: res.ok, exception: res.data?.exception, error: res.error };
}

export async function retryCourierApiLogOnServer(logId: string): Promise<{
  ok: boolean;
  message?: string;
  courierApiLogs?: any[];
  error?: string;
}> {
  const res = await postSecure(`/api/v1/couriers/api-logs/${encodeURIComponent(logId)}/retry`, {});
  return {
    ok: res.ok && Boolean(res.data?.ok ?? true),
    message: res.data?.message || res.error,
    courierApiLogs: res.data?.courierApiLogs,
    error: res.error || res.data?.message,
  };
}

export async function saveCodSettlementOnServer(settlement: CodSettlement): Promise<{
  ok: boolean;
  settlement?: CodSettlement;
  error?: string;
}> {
  const res = await postSecure('/api/v1/couriers/settlements/save', settlement as Record<string, any>);
  return { ok: res.ok, settlement: res.data?.settlement, error: res.error };
}

export async function saveDeliveryMenOnServer(deliveryMen: PersonalDeliveryMan[]): Promise<{
  ok: boolean;
  deliveryMen?: PersonalDeliveryMan[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/couriers/delivery-men/save', { deliveryMen });
  return { ok: res.ok, deliveryMen: res.data?.deliveryMen, error: res.error };
}

// =========================================================================
// PHASE 7 — LARAVEL PAYMENT GATEWAYS, TREASURY & ACCOUNTING APIS
// =========================================================================

export async function saveBankAccountsOnServer(bankMfsAccounts: BankMfsAccount[]): Promise<{
  ok: boolean;
  bankMfsAccounts?: BankMfsAccount[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/bank-accounts/save', { bankMfsAccounts });
  return { ok: res.ok, bankMfsAccounts: res.data?.bankMfsAccounts, error: res.error };
}

export async function savePaymentMethodsOnServer(paymentMethods: PaymentMethodConfig[]): Promise<{
  ok: boolean;
  paymentMethods?: PaymentMethodConfig[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/payments/methods/save', { paymentMethods });
  return { ok: res.ok, paymentMethods: res.data?.paymentMethods, error: res.error };
}

export async function saveExpensesOnServer(expenses: ExpenseRecord[]): Promise<{
  ok: boolean;
  expenses?: ExpenseRecord[];
  bankMfsAccounts?: BankMfsAccount[];
  financialTransactions?: FinancialTransactionRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/expenses/save', { expenses });
  return {
    ok: res.ok,
    expenses: res.data?.expenses,
    bankMfsAccounts: res.data?.bankMfsAccounts,
    financialTransactions: res.data?.financialTransactions,
    error: res.error,
  };
}

export async function saveFinancialTransactionsOnServer(financialTransactions: FinancialTransactionRecord[]): Promise<{
  ok: boolean;
  financialTransactions?: FinancialTransactionRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/transactions/save', { financialTransactions });
  return { ok: res.ok, financialTransactions: res.data?.financialTransactions, error: res.error };
}

export async function saveIncomeEntriesOnServer(financeIncomeEntries: FinanceIncomeRecord[]): Promise<{
  ok: boolean;
  financeIncomeEntries?: FinanceIncomeRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/income-entries/save', { financeIncomeEntries });
  return { ok: res.ok, financeIncomeEntries: res.data?.financeIncomeEntries, error: res.error };
}

export async function saveFinanceCategoriesOnServer(financeCategories: FinanceCategoryRecord[]): Promise<{
  ok: boolean;
  financeCategories?: FinanceCategoryRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/categories/save', { financeCategories });
  return { ok: res.ok, financeCategories: res.data?.financeCategories, error: res.error };
}

export async function saveFinancePayablesOnServer(financePayables: FinancePayableRecord[]): Promise<{
  ok: boolean;
  financePayables?: FinancePayableRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/payables/save', { financePayables });
  return { ok: res.ok, financePayables: res.data?.financePayables, error: res.error };
}

export async function saveFinanceReceivablesOnServer(financeReceivables: FinanceReceivableRecord[]): Promise<{
  ok: boolean;
  financeReceivables?: FinanceReceivableRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/receivables/save', { financeReceivables });
  return { ok: res.ok, financeReceivables: res.data?.financeReceivables, error: res.error };
}

export async function saveFinanceAdvancesOnServer(financeAdvances: FinanceAdvanceRecord[]): Promise<{
  ok: boolean;
  financeAdvances?: FinanceAdvanceRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/advances/save', { financeAdvances });
  return { ok: res.ok, financeAdvances: res.data?.financeAdvances, error: res.error };
}

export async function saveFinanceCashMovementsOnServer(financeCashMovements: FinanceCashMovement[]): Promise<{
  ok: boolean;
  financeCashMovements?: FinanceCashMovement[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/cash-movements/save', { financeCashMovements });
  return { ok: res.ok, financeCashMovements: res.data?.financeCashMovements, error: res.error };
}

export async function saveReconciliationsOnServer(payload: {
  reconciliations?: ReconciliationRecord[];
  financeReconBatches?: FinanceReconciliationBatch[];
}): Promise<{
  ok: boolean;
  reconciliations?: ReconciliationRecord[];
  financeReconBatches?: FinanceReconciliationBatch[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/reconciliations/save', payload as Record<string, any>);
  return {
    ok: res.ok,
    reconciliations: res.data?.reconciliations,
    financeReconBatches: res.data?.financeReconBatches,
    error: res.error,
  };
}

export async function saveChartOfAccountsOnServer(chartOfAccounts: FinanceAccountRecord[]): Promise<{
  ok: boolean;
  chartOfAccounts?: FinanceAccountRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/chart-of-accounts/save', { chartOfAccounts });
  return { ok: res.ok, chartOfAccounts: res.data?.chartOfAccounts, error: res.error };
}

export async function saveJournalEntriesOnServer(journalEntries: FinanceJournalEntry[]): Promise<{
  ok: boolean;
  journalEntries?: FinanceJournalEntry[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/journal-entries/save', { journalEntries });
  return { ok: res.ok, journalEntries: res.data?.journalEntries, error: res.error };
}

export async function saveTaxRulesOnServer(taxRules: FinanceTaxRule[]): Promise<{
  ok: boolean;
  taxRules?: FinanceTaxRule[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/tax-rules/save', { taxRules });
  return { ok: res.ok, taxRules: res.data?.taxRules, error: res.error };
}

export async function saveTaxRecordsOnServer(taxRecords: FinanceTaxRecord[]): Promise<{
  ok: boolean;
  taxRecords?: FinanceTaxRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/tax-records/save', { taxRecords });
  return { ok: res.ok, taxRecords: res.data?.taxRecords, error: res.error };
}

export async function saveFinanceBudgetsOnServer(financeBudgets: FinanceBudgetPlan[]): Promise<{
  ok: boolean;
  financeBudgets?: FinanceBudgetPlan[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/finance/budgets/save', { financeBudgets });
  return { ok: res.ok, financeBudgets: res.data?.financeBudgets, error: res.error };
}

export async function initiateStorefrontGatewayPayment(payload: {
  orderId: number;
  provider: string;
}): Promise<{
  ok: boolean;
  redirectUrl?: string;
  trxRef?: string;
  error?: string;
}> {
  const res = await postSecure('/api/v1/storefront/payments/initiate', payload);
  return {
    ok: res.ok,
    redirectUrl: res.data?.redirectUrl,
    trxRef: res.data?.trxRef,
    error: res.error,
  };
}

// =========================================================================
// PHASE 8 — LARAVEL CRM, OTP, LOYALTY, COUPONS, GIFT CARDS, FLASH SALES & AFFILIATES
// =========================================================================

export async function saveCustomersOnServer(customers: CrmCustomer[]): Promise<{
  ok: boolean;
  customers?: CrmCustomer[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/customers/save', { customers });
  return { ok: res.ok, customers: res.data?.customers, error: res.error };
}

export async function toggleCustomerBlockOnServer(
  customerId: number,
  reason?: string
): Promise<{
  ok: boolean;
  customer?: CrmCustomer;
  riskLog?: CustomerRiskLogEntry;
  error?: string;
}> {
  const res = await postSecure(`/api/v1/customers/${customerId}/toggle-block`, { reason });
  return { ok: res.ok, customer: res.data?.customer, riskLog: res.data?.riskLog, error: res.error };
}

export async function saveCustomerNotesOnServer(customerNotes: CustomerNoteRecord[]): Promise<{
  ok: boolean;
  customerNotes?: CustomerNoteRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/customers/notes/save', { customerNotes });
  return { ok: res.ok, customerNotes: res.data?.customerNotes, error: res.error };
}

export async function saveCustomerGroupsOnServer(customerGroups: CustomerGroupRecord[]): Promise<{
  ok: boolean;
  customerGroups?: CustomerGroupRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/customers/groups/save', { customerGroups });
  return { ok: res.ok, customerGroups: res.data?.customerGroups, error: res.error };
}

export async function saveCustomerSegmentsOnServer(customerSegments: CustomerSegmentRecord[]): Promise<{
  ok: boolean;
  customerSegments?: CustomerSegmentRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/customers/segments/save', { customerSegments });
  return { ok: res.ok, customerSegments: res.data?.customerSegments, error: res.error };
}

export async function saveCustomerRiskLogsOnServer(customerRiskLogs: CustomerRiskLogEntry[]): Promise<{
  ok: boolean;
  customerRiskLogs?: CustomerRiskLogEntry[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/customers/risk-logs/save', { customerRiskLogs });
  return { ok: res.ok, customerRiskLogs: res.data?.customerRiskLogs, error: res.error };
}

export async function saveCustomerRiskConfigOnServer(customerRiskConfig: CustomerRiskConfig): Promise<{
  ok: boolean;
  customerRiskConfig?: CustomerRiskConfig;
  error?: string;
}> {
  const res = await postSecure('/api/v1/customers/risk-config/save', { customerRiskConfig });
  return { ok: res.ok, customerRiskConfig: res.data?.customerRiskConfig, error: res.error };
}

export async function saveCustomerStatusRulesOnServer(customerStatusRules: CustomerStatusRuleConfig): Promise<{
  ok: boolean;
  customerStatusRules?: CustomerStatusRuleConfig;
  error?: string;
}> {
  const res = await postSecure('/api/v1/customers/status-rules/save', { customerStatusRules });
  return { ok: res.ok, customerStatusRules: res.data?.customerStatusRules, error: res.error };
}

export async function saveDiscountReferencesOnServer(discountReferences: DiscountReferenceRecord[]): Promise<{
  ok: boolean;
  discountReferences?: DiscountReferenceRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/customers/discount-references/save', { discountReferences });
  return { ok: res.ok, discountReferences: res.data?.discountReferences, error: res.error };
}

export async function saveCouponOnServer(coupon: PromoCode): Promise<{
  ok: boolean;
  coupon?: PromoCode;
  coupons?: PromoCode[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/coupons/save', { coupon });
  return { ok: res.ok, coupon: res.data?.coupon, coupons: res.data?.coupons, error: res.error };
}

export async function saveCouponsBatchOnServer(coupons: PromoCode[]): Promise<{
  ok: boolean;
  coupons?: PromoCode[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/coupons/save', { coupons });
  return { ok: res.ok, coupons: res.data?.coupons, error: res.error };
}

export async function deleteCouponOnServer(payload: { id?: number | string; code?: string }): Promise<{
  ok: boolean;
  coupons?: PromoCode[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/coupons/delete', payload);
  return { ok: res.ok, coupons: res.data?.coupons, error: res.error };
}

export async function saveFlashSaleOnServer(flashSale: FlashSale): Promise<{
  ok: boolean;
  flashSale?: FlashSale;
  flashSales?: FlashSale[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/flash-sales/save', { flashSale });
  return { ok: res.ok, flashSale: res.data?.flashSale, flashSales: res.data?.flashSales, error: res.error };
}

export async function deleteFlashSaleOnServer(id: number): Promise<{
  ok: boolean;
  flashSales?: FlashSale[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/flash-sales/delete', { id });
  return { ok: res.ok, flashSales: res.data?.flashSales, error: res.error };
}

export async function saveGiftCardOnServer(giftCard: GiftCard): Promise<{
  ok: boolean;
  giftCard?: GiftCard;
  giftCards?: GiftCard[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/gift-cards/save', { giftCard });
  return { ok: res.ok, giftCard: res.data?.giftCard, giftCards: res.data?.giftCards, error: res.error };
}

export async function redeemGiftCardOnServer(payload: {
  code: string;
  amount: number;
  orderRef?: string;
}): Promise<{
  ok: boolean;
  giftCard?: GiftCard;
  giftCards?: GiftCard[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/gift-cards/redeem', payload);
  return { ok: res.ok, giftCard: res.data?.giftCard, giftCards: res.data?.giftCards, error: res.error };
}

export async function saveLoyaltyOnServer(account: LoyaltyAccount): Promise<{
  ok: boolean;
  account?: LoyaltyAccount;
  loyalty?: LoyaltyAccount[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/loyalty/save', { account });
  return { ok: res.ok, account: res.data?.account, loyalty: res.data?.loyalty, error: res.error };
}

export async function saveLoyaltyRulesOnServer(loyaltyRules: LoyaltyRuleConfig): Promise<{
  ok: boolean;
  loyaltyRules?: LoyaltyRuleConfig;
  error?: string;
}> {
  const res = await postSecure('/api/v1/loyalty/rules/save', { loyaltyRules });
  return { ok: res.ok, loyaltyRules: res.data?.loyaltyRules, error: res.error };
}

export async function saveMembershipTiersOnServer(membershipTiers: MembershipTier[]): Promise<{
  ok: boolean;
  membershipTiers?: MembershipTier[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/loyalty/tiers/save', { membershipTiers });
  return { ok: res.ok, membershipTiers: res.data?.membershipTiers, error: res.error };
}

export async function saveAffiliateOnServer(affiliate: AffiliatePartner): Promise<{
  ok: boolean;
  affiliate?: AffiliatePartner;
  affiliates?: AffiliatePartner[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/affiliates/save', { affiliate });
  return { ok: res.ok, affiliate: res.data?.affiliate, affiliates: res.data?.affiliates, error: res.error };
}

export async function saveAffiliateConfigOnServer(affiliateConfig: AffiliateConfig): Promise<{
  ok: boolean;
  affiliateConfig?: AffiliateConfig;
  error?: string;
}> {
  const res = await postSecure('/api/v1/affiliates/config/save', { affiliateConfig });
  return { ok: res.ok, affiliateConfig: res.data?.affiliateConfig, error: res.error };
}

export async function saveReferrersOnServer(referrers: ReferralCustomerRecord[]): Promise<{
  ok: boolean;
  referrers?: ReferralCustomerRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/referrals/referrers/save', { referrers });
  return { ok: res.ok, referrers: res.data?.referrers, error: res.error };
}

export async function saveReferralConfigOnServer(referralConfig: ReferralCampaignConfig): Promise<{
  ok: boolean;
  referralConfig?: ReferralCampaignConfig;
  error?: string;
}> {
  const res = await postSecure('/api/v1/referrals/config/save', { referralConfig });
  return { ok: res.ok, referralConfig: res.data?.referralConfig, error: res.error };
}

export async function saveReferralRewardsOnServer(referralRewards: ReferralOrderReward[]): Promise<{
  ok: boolean;
  referralRewards?: ReferralOrderReward[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/referrals/rewards/save', { referralRewards });
  return { ok: res.ok, referralRewards: res.data?.referralRewards, error: res.error };
}

export async function actionReferralRewardOnServer(
  rewardId: string,
  action: 'approve' | 'reward' | 'reject',
  reason?: string
): Promise<{
  ok: boolean;
  reward?: ReferralOrderReward;
  error?: string;
}> {
  const res = await postSecure(`/api/v1/referrals/rewards/${encodeURIComponent(rewardId)}/action`, {
    action,
    reason,
  });
  return { ok: res.ok, reward: res.data?.reward, error: res.error };
}

// =========================================================================
// PHASE 9 — LARAVEL BEAUTY PARLOUR, HR/STAFF & OPERATIONAL TASKS APIS
// =========================================================================

export async function saveBeautyCatalogOnServer(payload: {
  beautyParlourConfig?: BeautyParlourConfig;
  beautyBranches?: BeautyBranch[];
  beautyServiceCategories?: BeautyServiceCategory[];
  beautyServices?: BeautyService[];
  beautyAddons?: BeautyServiceAddon[];
  beautyPackages?: BeautyPackage[];
  beautySpecialists?: BeautySpecialist[];
  beautyGallery?: BeautyGalleryItem[];
}): Promise<{
  ok: boolean;
  beautyParlourConfig?: BeautyParlourConfig;
  beautyBranches?: BeautyBranch[];
  beautyServiceCategories?: BeautyServiceCategory[];
  beautyServices?: BeautyService[];
  beautyAddons?: BeautyServiceAddon[];
  beautyPackages?: BeautyPackage[];
  beautySpecialists?: BeautySpecialist[];
  beautyGallery?: BeautyGalleryItem[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/beauty/catalog/save', payload as Record<string, any>);
  return {
    ok: res.ok,
    beautyParlourConfig: res.data?.beautyParlourConfig,
    beautyBranches: res.data?.beautyBranches,
    beautyServiceCategories: res.data?.beautyServiceCategories,
    beautyServices: res.data?.beautyServices,
    beautyAddons: res.data?.beautyAddons,
    beautyPackages: res.data?.beautyPackages,
    beautySpecialists: res.data?.beautySpecialists,
    beautyGallery: res.data?.beautyGallery,
    error: res.error,
  };
}

export async function saveStaffMemberOnServer(member: StaffMember): Promise<{
  ok: boolean;
  member?: StaffMember;
  staff?: StaffMember[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/hr/staff', { member });
  return {
    ok: res.ok,
    member: res.data?.member,
    staff: res.data?.staff,
    error: res.error,
  };
}

export async function deleteStaffMemberOnServer(id: number): Promise<{
  ok: boolean;
  staff?: StaffMember[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/hr/staff/delete', { id });
  return { ok: res.ok, staff: res.data?.staff, error: res.error };
}

export async function saveAttendanceOnServer(attendanceRecords: AttendanceEntry[]): Promise<{
  ok: boolean;
  attendanceRecords?: AttendanceEntry[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/hr/attendance/save', { attendanceRecords });
  return { ok: res.ok, attendanceRecords: res.data?.attendanceRecords, error: res.error };
}

export async function saveLeavesOnServer(leaveRequests: LeaveRequestRecord[]): Promise<{
  ok: boolean;
  leaveRequests?: LeaveRequestRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/hr/leaves/save', { leaveRequests });
  return { ok: res.ok, leaveRequests: res.data?.leaveRequests, error: res.error };
}

export async function savePayrollOnServer(payrollRecords: PayrollRecord[]): Promise<{
  ok: boolean;
  payrollRecords?: PayrollRecord[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/hr/payroll/save', { payrollRecords });
  return { ok: res.ok, payrollRecords: res.data?.payrollRecords, error: res.error };
}

export async function saveHrCollectionOnServer(payload: {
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
}): Promise<{ ok: boolean; data?: Record<string, any>; error?: string }> {
  const res = await postSecure('/api/v1/hr/collections/save', payload as Record<string, any>);
  return { ok: res.ok, data: res.data, error: res.error };
}

export async function syncOperationalTasksOnServer(tasks: any[]): Promise<{
  ok: boolean;
  operationalTasks?: any[];
  error?: string;
}> {
  const res = await postSecure('/api/v1/tasks/save', { tasks });
  return { ok: res.ok, operationalTasks: res.data?.operationalTasks, error: res.error };
}

export async function fetchPublicWebsiteCms(): Promise<{
  ok: boolean;
  cmsState?: any;
  maxCampaignDiscountPercent?: number;
  error?: string;
}> {
  try {
    const res = await fetch('/api/storefront/cms', { credentials: 'include' });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `HTTP ${res.status}` };
    }
    return {
      ok: true,
      cmsState: json.cmsState,
      maxCampaignDiscountPercent: Number(json.maxCampaignDiscountPercent || 0),
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Unable to load storefront CMS configuration.' };
  }
}

export async function generateDressVirtualTryOn(payload: {
  productId: number;
  imageBase64: string;
  consentProcessing: boolean;
  saveToAccount?: boolean;
  saveConsentConfirmed?: boolean;
}): Promise<{
  ok: boolean;
  resultImageDataUrl?: string;
  savedPhotoId?: string;
  expiresAt?: string;
  disclaimer?: string;
  error?: string;
}> {
  if (isDemoModeActive()) {
    return { ok: false, error: 'Virtual Try-On requires a live backend session.' };
  }
  try {
    const res = await fetch('/api/storefront/tryon/generate', {
      method: 'POST',
      credentials: 'include',
      headers: buildCustomerHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      return { ok: false, error: json?.error || `Try-On failed (HTTP ${res.status})` };
    }
    return {
      ok: true,
      resultImageDataUrl: json.resultImageDataUrl,
      savedPhotoId: json.savedPhotoId,
      expiresAt: json.expiresAt,
      disclaimer: json.disclaimer,
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable while running Virtual Try-On.' };
  }
}

export async function fetchMySavedTryOnPhotos(): Promise<{
  ok: boolean;
  photos: SavedCustomerTryOnPhoto[];
  error?: string;
}> {
  if (isDemoModeActive()) return { ok: true, photos: [] };
  try {
    const res = await fetch('/api/storefront/tryon/my-photos', {
      credentials: 'include',
      headers: buildCustomerHeaders(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      return { ok: false, photos: [], error: json?.error || `HTTP ${res.status}` };
    }
    return { ok: true, photos: Array.isArray(json.photos) ? json.photos : [] };
  } catch (err: any) {
    return { ok: false, photos: [], error: err?.message || 'Unable to load saved try-on photos.' };
  }
}

export async function deleteSavedTryOnPhoto(photoId: string): Promise<{ ok: boolean; error?: string }> {
  if (isDemoModeActive()) return { ok: false, error: 'Disabled in Demo Mode.' };
  try {
    const res = await fetch(`/api/storefront/tryon/photo/${encodeURIComponent(photoId)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: buildCustomerHeaders(),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok && Boolean(json?.ok), error: json?.error };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Unable to delete photo.' };
  }
}

export async function fetchAiTryOnIntegrationStatus(): Promise<{
  ok: boolean;
  configured?: boolean;
  model?: string;
  metrics?: AiTryOnMetrics;
  recentLogs?: AiTryOnLogEntry[];
  savedPhotoCount?: number;
  error?: string;
}> {
  const res = await getSecureJson<any>('/api/integrations/ai-tryon-status');
  if (!res.ok || !res.data?.ok) {
    return { ok: false, error: res.error };
  }
  return {
    ok: true,
    configured: Boolean(res.data.configured),
    model: res.data.model,
    metrics: res.data.metrics,
    recentLogs: res.data.recentLogs || [],
    savedPhotoCount: res.data.savedPhotoCount || 0,
  };
}

export async function updateAiTryOnQuota(dailyQuotaLimit: number): Promise<{
  ok: boolean;
  metrics?: AiTryOnMetrics;
  error?: string;
}> {
  const res = await postSecure('/api/integrations/ai-tryon-settings', { dailyQuotaLimit });
  return { ok: res.ok, metrics: res.data?.metrics, error: res.error };
}

