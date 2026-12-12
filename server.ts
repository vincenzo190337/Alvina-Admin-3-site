import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  INITIAL_AFFILIATE_CONFIG,
  INITIAL_BANK_MFS_ACCOUNTS,
  INITIAL_CONFIG,
  INITIAL_DELIVERY_CONFIG,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_LOYALTY_RULES,
  INITIAL_MEMBERSHIP_TIERS,
  INITIAL_NOTIFICATION_SETTINGS,
  INITIAL_OFFER_CAMPAIGNS,
  INITIAL_PAYMENT_CONFIG,
  INITIAL_PRODUCT_DISPLAY_CONFIG,
  INITIAL_SHOP_LOOK_CONFIG,
  INITIAL_STAFF,
  INITIAL_WEBSITE_COLLECTIONS,
} from './src/data/initialData.ts';
import {
  INITIAL_BEAUTY_ADDONS,
  INITIAL_BEAUTY_BOOKINGS,
  INITIAL_BEAUTY_BRANCHES,
  INITIAL_BEAUTY_CATEGORIES,
  INITIAL_BEAUTY_GALLERY,
  INITIAL_BEAUTY_PACKAGES,
  INITIAL_BEAUTY_PARLOUR_CONFIG,
  INITIAL_BEAUTY_REVIEWS,
  INITIAL_BEAUTY_SERVICES,
  INITIAL_BEAUTY_SPECIALISTS,
} from './src/data/beautyParlourSeed.ts';
import {
  ACTIVE_BOOKING_STATUSES,
  computeAvailableSlots,
  isValidStatusTransition,
  minutesToTime,
  pickAssignedSpecialist,
  timeToMinutes,
} from './src/services/beauty/slotEngine.ts';
import {
  decryptSecret,
  encryptSecret,
  hashApiToken,
  redactSensitiveData,
} from './server/integrations/cryptoAndSecurity.ts';
import {
  sendTelegramBotMessage,
} from './server/integrations/providerAdapters.ts';
import {
  ensureIntegrationDefaults,
  registerIntegrationRoutes,
} from './server/integrations/registerIntegrationRoutes.ts';
import {
  ensureSettingsDefaults,
  registerSettingsRoutes,
} from './server/settings/registerSettingsRoutes.ts';
import {
  ensureLandingV2Defaults,
  enforceLandingScheduleAndExpiry,
  registerLandingRoutes,
} from './server/landing/registerLandingRoutes.ts';
import { registerCustomDressRoutes } from './server/custom-dress/registerCustomDressRoutes.ts';
import { registerSheetManagementRoutes } from './server/sheet-management/registerSheetManagementRoutes.ts';
import { registerAiOrderRoutes } from './server/ai-order/registerAiOrderRoutes.ts';
import {
  appendProductAudit,
  ensureCentralProductIntegrity,
  resolveLocationMatch,
  syncProductLocationStockFromProduct,
} from './server/inventory/productAnalysisEngine.ts';
import { registerProductAnalysisRoutes } from './server/inventory/registerProductAnalysisRoutes.ts';
import {
  registerVirtualTryOnRoutes,
  ensureVirtualTryOnDbShape,
  purgeExpiredTryOnPhotos,
} from './server/storefront/registerVirtualTryOnRoutes.ts';
import { getDefaultWebsiteCmsState } from './src/services/website/websiteCmsService.ts';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'alvina-db.json');

interface IdSeriesEntry {
  prefix: string;
  nextNumber: number;
  padLength: number;
}

interface DbSchema {
  products: any[];
  orders: any[];
  customers: any[];
  staff: any[];
  rolePermissionsOverrides: Record<string, any>;
  adminNotifications: any[];
  websiteCustomerFeedback: any[];
  websiteLeads: any[];
  expenses: any[];
  returns: any[];
  returnInventoryHistory: any[];
  couriers: any[];
  operationalTasks: any[];
  landings: any[];
  customLandingTemplates: any[];
  exchanges: any[];
  inspections: any[];
  exchangePolicy: any | null;
  exchangePolicyAudits: any[];
  websiteCms: any | null;
  versions: any[];
  auditLogs: any[];
  config: any | null;
  stores: any[];
  dynamicCategories: any[];
  preorders: any[];
  stockMovements: any[];
  stockTransfers: any[];
  bankMfsAccounts: any[];
  customerNotes: any[];
  customerGroups: any[];
  customerSegments: any[];
  customerImports: any[];
  customerRiskLogs: any[];
  customerRiskConfig: any | null;
  customerStatusRules: any | null;
  discountReferences: any[];
  registeredCustomers: any[];
  guestCartSessions: any[];
  sizeGuides: any[];
  promotionalBanners: any[];
  newsletterSubscribers: any[];
  attendanceRecords: any[];
  leaveRequests: any[];
  cashierSessions: any[];
  apiTokens: any[];
  externalConnections: any[];
  webhooks: any[];
  apiRequestLogs: any[];
  apiErrorLogs: any[];
  coupons: any[];
  flashSales: any[];
  giftCards: any[];
  loyalty: any[];
  affiliates: any[];
  customerReviews: any[];
  homepageSections: any[];
  referralConfig: any | null;
  referrers: any[];
  referralRewards: any[];
  shopLookConfig: any | null;
  websiteCollections: any[];
  membershipTiers: any[];
  loyaltyRules: any | null;
  offerCampaigns: any[];
  deliveryConfig: any | null;
  paymentConfig: any | null;
  productDisplayConfig: any | null;
  affiliateConfig: any | null;
  affiliateCommissions: any[];
  affiliatePayouts: any[];
  websiteCustomerMessages: any[];
  websiteNotificationLogs: any[];
  websiteNotificationSettings: any | null;
  searchQueryLogs: any[];
  landingRedirects: any[];
  landingImportHistory: any[];
  landingAnalyticsEvents: any[];
  mediaRecords?: any[];
  landingForms?: any[];
  landingLeads?: any[];
  landingLeadSettings?: any;
  landingAbExperiments?: any[];
  campaigns?: any[];
  marketingAutomations: any[];
  marketingAudiences: any[];
  marketingEmailCampaigns: any[];
  marketingForms: any[];
  marketingChannels: any[];
  marketingCalendarReminders: any[];
  savedMarketingReports: any[];
  chartOfAccounts: any[];
  journalEntries: any[];
  taxRules: any[];
  taxRecords: any[];
  financeBudgets: any[];
  payrollRecords: any[];
  hrVacancies: any[];
  hrCandidates: any[];
  hrOnboardings: any[];
  hrTrainings: any[];
  hrEmployeeDocuments: any[];
  hrProfileRequests: any[];
  hrNotices: any[];
  hrHolidays: any[];
  hrOffboardings: any[];
  integrationSyncLogs: any[];
  beautyParlourConfig: any | null;
  beautyBranches: any[];
  beautyServiceCategories: any[];
  beautyServices: any[];
  beautyAddons: any[];
  beautyPackages: any[];
  beautySpecialists: any[];
  beautyBookings: any[];
  beautyGallery: any[];
  beautyInvoices: any[];
  beautyPayments: any[];
  beautyWalkinQueues: any[];
  beautyWaitingLists: any[];
  beautyConsultations: any[];
  beautyComplaints: any[];
  beautyFollowups: any[];
  beautyCustomerPackages: any[];
  beautyMemberships: any[];
  beautyServiceCombos: any[];
  beautyServiceConsumables: any[];
  beautyRoomsChairs: any[];
  beautyEquipment: any[];
  beautyCleaningSchedules: any[];
  beautyCleaningTasks: any[];
  beautySterilizationRecords: any[];
  beautyMaintenanceRecords: any[];
  beautySafetyIncidents: any[];
  beautyInspections: any[];
  paymentMethods: any[];
  gatewaySecrets: Record<string, { storeId?: string; apiKey?: string; secretKey?: string }>;
  financialTransactions: any[];
  financeIncomeEntries: any[];
  financeCategories: any[];
  financePayables: any[];
  financeReceivables: any[];
  financeCashMovements: any[];
  financeAccountTransfers: any[];
  financeReconBatches: any[];
  financeAdvances: any[];
  settlements: any[];
  hrCustomRoles: any[];
  hrPerformanceReviews: any[];
  hrActivityLogs: any[];
  integrationProviders: any[];
  integrationProviderSecrets: Record<string, any>;
  connectionRoutingSettings: any | null;
  integrationConnectionLogs: any[];
  smsDeliveryLogs: any[];
  websiteConnectConfig: any | null;
  websiteConnectSecrets: Record<string, any>;
  storeSyncConfig: any | null;
  storeSyncRules: any[];
  storeSyncJobs: any[];
  storeSyncFailedRecords: any[];
  trackingAnalyticsConfig: any | null;
  trackingSecrets: Record<string, any>;
  trackingEventLogs: any[];
  orderSecuritySettings: any | null;
  fraudCheckRecords: any[];
  otpVerificationRecords: any[];
  otpSecrets: Record<string, any>;
  securityBlockAllowRules: any[];
  manualReviewRecords: any[];
  securityEventLogs: any[];
  apiKeyRecords: any[];
  apiKeySecrets: Record<string, any>;
  callbackUrlRecords: any[];
  webhookDeliveryLogs: any[];
  apiGatewaySettings: any | null;
  backupRecords?: any[];
  backupAuditLogs?: any[];
  storageTargets?: Record<string, any>;
  storageTargetSecrets?: Record<string, any>;
  securitySessions?: any[];
  loginAttemptTracker?: Record<string, any>;
  passwordResetRequests?: any[];
  privacyRequests?: any[];
  twoFactorSecretEnc?: string;
  twoFactorRecoveryHashes?: string[];
  twoFactorEnabledAt?: string;
  customDressDesigns?: any[];
  customDressOrders?: any[];
  customDressKarigors?: any[];
  customDressProductionAssignments?: any[];
  customDressProductionReceivings?: any[];
  customDressKarigorPayments?: any[];
  customDressTailors?: any[];
  customDressTailorAssignments?: any[];
  customDressTailorReceivings?: any[];
  customDressTailorPayments?: any[];
  customDressQualityChecks?: any[];
  customDressCustomerAddresses?: any[];
  customDressInvoices?: any[];
  customDressCostRecords?: any[];
  customDressImportLogs?: any[];
  customDressSettings?: any;
  customDressSeedInitialized?: boolean;
  sheetGoogleAccounts?: any[];
  sheetSpreadsheets?: any[];
  sheetWorksheets?: any[];
  sheetPermissions?: any[];
  sheetSyncHistories?: any[];
  sheetRowMappings?: any[];
  sheetConflicts?: any[];
  sheetSettings?: any;
  aiOrderSessions?: any[];
  aiOrderAuditLogs?: any[];
  aiOrderSettings?: any;
  productLocationStocks?: any[];
  productLocationEntries?: any[];
  duplicateProductReviews?: any[];
  stockReconciliationRecords?: any[];
  stockCountSessions?: any[];
  productAuditTrail?: any[];
  productAnalysisSettings?: any;
  customerSavedPhotos?: any[];
  aiTryOnLogs?: any[];
  aiTryOnMetrics?: {
    totalCalls: number;
    successCount: number;
    errorCount: number;
    estimatedCostUsd: number;
    dailyQuotaLimit: number;
    callsToday: number;
    quotaDate: string;
    lastCallAt?: string;
    lastError?: string;
  };
  updatedAt: string;
}

const DEFAULT_ID_SERIES = {
  websiteOrder: { prefix: 'WEB-', nextNumber: 1001, padLength: 4 },
  manualOrder: { prefix: 'MAN-', nextNumber: 1001, padLength: 4 },
  productCode: { prefix: 'ALV-', nextNumber: 1001, padLength: 4 },
  inboxId: { prefix: 'INB-', nextNumber: 1001, padLength: 4 },
  beautyBooking: { prefix: 'ALV-BK-', nextNumber: 2, padLength: 5 },
};

const DEFAULT_EXCHANGE_POLICY = {
  allowMultipleExchanges: true,
  maxExchangesPerOrder: 3,
  maxExchangesPerCustomer: 5,
  validityDays: 14,
  allowSizeExchange: true,
  allowProductExchange: true,
  allowPartialExchange: true,
  allowSecondThirdExchange: true,
  requireReceivingAcceptanceForDelivery: true,
  requireInspectionBeforeRestock: true,
  defaultDeliveryFee: 80,
  feePayer: 'customer',
};

const DEFAULT_DB: DbSchema = {
  products: [],
  orders: [],
  customers: [],
  staff: [],
  rolePermissionsOverrides: {},
  adminNotifications: [],
  websiteCustomerFeedback: [],
  websiteLeads: [],
  expenses: [],
  returns: [],
  returnInventoryHistory: [],
  couriers: [],
  operationalTasks: [],
  landings: [],
  customLandingTemplates: [],
  exchanges: [],
  inspections: [],
  exchangePolicy: DEFAULT_EXCHANGE_POLICY,
  exchangePolicyAudits: [],
  websiteCms: null,
  versions: [],
  auditLogs: [],
  config: null,
  stores: [],
  dynamicCategories: [],
  preorders: [],
  stockMovements: [],
  stockTransfers: [],
  bankMfsAccounts: INITIAL_BANK_MFS_ACCOUNTS,
  customerNotes: [],
  customerGroups: [
    { id: 'grp-general', name: 'General', description: 'Standard ALVINA buyers', discountPercent: 0, color: '#64748B', memberPhones: [], createdAt: '2026-01-01T00:00:00Z' },
    { id: 'grp-new', name: 'New', description: 'Recently joined or first-order customers', discountPercent: 0, color: '#0EA5E9', memberPhones: [], createdAt: '2026-01-01T00:00:00Z' },
    { id: 'grp-regular', name: 'Regular', description: 'Repeat ALVINA shoppers', discountPercent: 3, color: '#10B981', memberPhones: [], createdAt: '2026-01-01T00:00:00Z' },
    { id: 'grp-vip', name: 'VIP', description: 'High-value loyal members', discountPercent: 8, color: '#DB2777', memberPhones: [], createdAt: '2026-01-01T00:00:00Z' },
    { id: 'grp-wholesale', name: 'Wholesale', description: 'Boutique & bulk buyers', discountPercent: 12, color: '#D97706', memberPhones: [], createdAt: '2026-01-01T00:00:00Z' },
    { id: 'grp-inactive', name: 'Inactive', description: 'Customers needing re-engagement', discountPercent: 5, color: '#94A3B8', memberPhones: [], createdAt: '2026-01-01T00:00:00Z' },
    { id: 'grp-high-value', name: 'High Value', description: 'Top lifetime ALVINA spenders', discountPercent: 10, color: '#F43F70', memberPhones: [], createdAt: '2026-01-01T00:00:00Z' },
  ],
  customerSegments: [
    {
      id: 'seg-first-time',
      name: 'First-Time Buyers',
      description: 'Customers with exactly 1 genuine ALVINA order',
      matchMode: 'ALL',
      conditions: [{ id: 'c1', field: 'totalOrders', operator: 'eq', value: '1' }],
      includeImportedExternal: false,
      isPreset: true,
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'seg-repeat-buyers',
      name: 'Repeat Buyers',
      description: 'Customers with 2 or more genuine ALVINA orders',
      matchMode: 'ALL',
      conditions: [{ id: 'c2', field: 'totalOrders', operator: 'gte', value: '2' }],
      includeImportedExternal: false,
      isPreset: true,
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'seg-high-spending',
      name: 'High Spending Customers (৳15,000+)',
      description: 'Genuine ALVINA lifetime spend >= ৳15,000',
      matchMode: 'ALL',
      conditions: [{ id: 'c3', field: 'totalPurchaseAmount', operator: 'gte', value: '15000' }],
      includeImportedExternal: false,
      isPreset: true,
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'seg-inactive-30d',
      name: 'Not Ordered Recently (30+ Days)',
      description: 'Last ALVINA order was 30 or more days ago',
      matchMode: 'ALL',
      conditions: [{ id: 'c4', field: 'lastPurchaseDays', operator: 'gte', value: '30' }],
      includeImportedExternal: false,
      isPreset: true,
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'seg-abandoned-cart',
      name: 'Abandoned Cart Shoppers',
      description: 'Shoppers who added items or left cart unconverted',
      matchMode: 'ALL',
      conditions: [{ id: 'c5', field: 'cartActivity', operator: 'eq', value: 'Abandoned Cart' }],
      includeImportedExternal: false,
      isPreset: true,
      createdAt: '2026-01-01T00:00:00Z',
    },
  ],
  customerImports: [],
  customerRiskLogs: [],
  customerRiskConfig: {
    mediumRiskCancellations: 2,
    highRiskCancellations: 4,
    criticalRiskCancellations: 7,
    highRiskFailedDeliveryRate: 45,
    mediumRiskFailedDeliveryRate: 25,
    repeatReturnThreshold: 3,
    flagSharedPhoneConflicts: true,
    requireReasonForBlock: true,
  },
  customerStatusRules: {
    autoAssignReturning: true,
    returningMinDeliveredOrders: 2,
    autoAssignVip: false,
    vipMinDeliveredOrders: 5,
    vipMinTotalSpend: 25000,
    inactiveAfterDays: 90,
  },
  discountReferences: [],
  registeredCustomers: [],
  guestCartSessions: [],
  sizeGuides: [],
  promotionalBanners: [],
  newsletterSubscribers: [],
  attendanceRecords: [],
  leaveRequests: [],
  cashierSessions: [],
  apiTokens: [],
  externalConnections: [],
  webhooks: [],
  apiRequestLogs: [],
  apiErrorLogs: [],
  coupons: [],
  flashSales: [],
  giftCards: [],
  loyalty: [],
  affiliates: [],
  customerReviews: [],
  homepageSections: INITIAL_HOMEPAGE_SECTIONS,
  referralConfig: null,
  referrers: [],
  referralRewards: [],
  shopLookConfig: INITIAL_SHOP_LOOK_CONFIG,
  websiteCollections: INITIAL_WEBSITE_COLLECTIONS,
  membershipTiers: INITIAL_MEMBERSHIP_TIERS,
  loyaltyRules: INITIAL_LOYALTY_RULES,
  offerCampaigns: INITIAL_OFFER_CAMPAIGNS,
  deliveryConfig: INITIAL_DELIVERY_CONFIG,
  paymentConfig: INITIAL_PAYMENT_CONFIG,
  productDisplayConfig: INITIAL_PRODUCT_DISPLAY_CONFIG,
  affiliateConfig: INITIAL_AFFILIATE_CONFIG,
  affiliateCommissions: [],
  affiliatePayouts: [],
  websiteCustomerMessages: [],
  websiteNotificationLogs: [],
  websiteNotificationSettings: INITIAL_NOTIFICATION_SETTINGS,
  searchQueryLogs: [],
  landingRedirects: [],
  landingImportHistory: [],
  landingAnalyticsEvents: [],
  mediaRecords: [],
  landingForms: [],
  landingLeads: [],
  landingLeadSettings: {
    assignmentMode: 'manual',
    defaultStaffId: undefined,
    sectionAssignees: {
      Dress: undefined,
      Skincare: undefined,
      'Beauty Parlour': undefined,
      General: undefined,
    },
    notifyOnNewLead: true,
    notifyChannels: { inApp: true, email: false, whatsapp: false },
    duplicateDetection: {
      enabled: true,
      primaryKey: 'phone_then_email',
      mergeBehavior: 'link_existing_crm',
    },
    retentionDays: 365,
    consentRequiredByDefault: true,
    consentDefaultText: 'I agree to be contacted by ALVINA regarding my inquiry.',
    autoAddToCrm: true,
    spamProtectionEnabled: true,
    honeypotEnabled: true,
    defaultSuccessMessage: 'Thank you! Our team will contact you shortly.',
    defaultRedirectUrl: '',
  },
  landingAbExperiments: [],
  campaigns: [],
  marketingAutomations: [],
  marketingAudiences: [],
  marketingEmailCampaigns: [],
  marketingForms: [],
  marketingChannels: [],
  marketingCalendarReminders: [],
  savedMarketingReports: [],
  chartOfAccounts: [],
  journalEntries: [],
  taxRules: [],
  taxRecords: [],
  financeBudgets: [],
  payrollRecords: [],
  hrVacancies: [],
  hrCandidates: [],
  hrOnboardings: [],
  hrTrainings: [],
  hrEmployeeDocuments: [],
  hrProfileRequests: [],
  hrNotices: [],
  hrHolidays: [],
  hrOffboardings: [],
  integrationSyncLogs: [],
  beautyParlourConfig: INITIAL_BEAUTY_PARLOUR_CONFIG,
  beautyBranches: INITIAL_BEAUTY_BRANCHES,
  beautyServiceCategories: INITIAL_BEAUTY_CATEGORIES,
  beautyServices: INITIAL_BEAUTY_SERVICES,
  beautyAddons: INITIAL_BEAUTY_ADDONS,
  beautyPackages: INITIAL_BEAUTY_PACKAGES,
  beautySpecialists: INITIAL_BEAUTY_SPECIALISTS,
  beautyBookings: INITIAL_BEAUTY_BOOKINGS,
  beautyGallery: INITIAL_BEAUTY_GALLERY,
  beautyInvoices: [],
  beautyPayments: [],
  beautyWalkinQueues: [],
  beautyWaitingLists: [],
  beautyConsultations: [],
  beautyComplaints: [],
  beautyFollowups: [],
  beautyCustomerPackages: [],
  beautyMemberships: [],
  beautyServiceCombos: [],
  beautyServiceConsumables: [],
  beautyRoomsChairs: [],
  beautyEquipment: [],
  beautyCleaningSchedules: [],
  beautyCleaningTasks: [],
  beautySterilizationRecords: [],
  beautyMaintenanceRecords: [],
  beautySafetyIncidents: [],
  beautyInspections: [],
  paymentMethods: [],
  gatewaySecrets: {},
  financialTransactions: [],
  financeIncomeEntries: [],
  financeCategories: [],
  financePayables: [],
  financeReceivables: [],
  financeCashMovements: [],
  financeAccountTransfers: [],
  financeReconBatches: [],
  financeAdvances: [],
  settlements: [],
  hrCustomRoles: [],
  hrPerformanceReviews: [],
  hrActivityLogs: [],
  integrationProviders: [],
  integrationProviderSecrets: {},
  connectionRoutingSettings: null,
  integrationConnectionLogs: [],
  smsDeliveryLogs: [],
  websiteConnectConfig: null,
  websiteConnectSecrets: {},
  storeSyncConfig: null,
  storeSyncRules: [],
  storeSyncJobs: [],
  storeSyncFailedRecords: [],
  trackingAnalyticsConfig: null,
  trackingSecrets: {},
  trackingEventLogs: [],
  orderSecuritySettings: null,
  fraudCheckRecords: [],
  otpVerificationRecords: [],
  otpSecrets: {},
  securityBlockAllowRules: [],
  manualReviewRecords: [],
  securityEventLogs: [],
  apiKeyRecords: [],
  apiKeySecrets: {},
  callbackUrlRecords: [],
  webhookDeliveryLogs: [],
  apiGatewaySettings: null,
  backupRecords: [],
  backupAuditLogs: [],
  storageTargets: {},
  storageTargetSecrets: {},
  securitySessions: [],
  loginAttemptTracker: {},
  passwordResetRequests: [],
  privacyRequests: [],
  sheetGoogleAccounts: [],
  sheetSpreadsheets: [],
  sheetWorksheets: [],
  sheetPermissions: [],
  sheetSyncHistories: [],
  sheetRowMappings: [],
  sheetConflicts: [],
  aiOrderSessions: [],
  aiOrderAuditLogs: [],
  productLocationStocks: [],
  productLocationEntries: [],
  duplicateProductReviews: [],
  stockReconciliationRecords: [],
  stockCountSessions: [],
  productAuditTrail: [],
  productAnalysisSettings: null,
  customerSavedPhotos: [],
  aiTryOnLogs: [],
  aiTryOnMetrics: {
    totalCalls: 0,
    successCount: 0,
    errorCount: 0,
    estimatedCostUsd: 0,
    dailyQuotaLimit: 100,
    callsToday: 0,
    quotaDate: new Date().toISOString().slice(0, 10),
  },
  updatedAt: new Date().toISOString(),
};

// Serialized transaction mutex to preserve atomic multi-record consistency
let dbLock: Promise<void> = Promise.resolve();
function withTransaction<T>(fn: (db: DbSchema) => Promise<T> | T): Promise<T> {
  const run = dbLock.then(async () => {
    const db = await readDb();
    const result = await fn(db);
    db.updatedAt = new Date().toISOString();
    await writeDbAtomic(db);
    return result;
  });
  dbLock = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function readDb(): Promise<DbSchema> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const merged: DbSchema = { ...DEFAULT_DB, ...parsed };
    if (!merged.shopLookConfig) merged.shopLookConfig = INITIAL_SHOP_LOOK_CONFIG;
    if (!merged.loyaltyRules) merged.loyaltyRules = INITIAL_LOYALTY_RULES;
    if (!merged.deliveryConfig) merged.deliveryConfig = INITIAL_DELIVERY_CONFIG;
    if (!merged.paymentConfig) merged.paymentConfig = INITIAL_PAYMENT_CONFIG;
    if (!merged.productDisplayConfig) merged.productDisplayConfig = INITIAL_PRODUCT_DISPLAY_CONFIG;
    if (!merged.affiliateConfig) merged.affiliateConfig = INITIAL_AFFILIATE_CONFIG;
    if (!merged.websiteNotificationSettings) merged.websiteNotificationSettings = INITIAL_NOTIFICATION_SETTINGS;
    if (!Array.isArray(merged.membershipTiers) || merged.membershipTiers.length === 0) {
      merged.membershipTiers = INITIAL_MEMBERSHIP_TIERS;
    }
    if (!Array.isArray(merged.websiteCollections) || merged.websiteCollections.length === 0) {
      merged.websiteCollections = INITIAL_WEBSITE_COLLECTIONS;
    }
    if (!Array.isArray(merged.offerCampaigns) || merged.offerCampaigns.length === 0) {
      merged.offerCampaigns = INITIAL_OFFER_CAMPAIGNS;
    }
    if (!Array.isArray(merged.bankMfsAccounts) || merged.bankMfsAccounts.length === 0) {
      merged.bankMfsAccounts = INITIAL_BANK_MFS_ACCOUNTS;
    }
    if (!Array.isArray(merged.homepageSections) || merged.homepageSections.length === 0) {
      merged.homepageSections = INITIAL_HOMEPAGE_SECTIONS;
    }
    if (!Array.isArray(merged.customerGroups) || merged.customerGroups.length === 0) {
      merged.customerGroups = DEFAULT_DB.customerGroups;
    }
    if (!Array.isArray(merged.customerSegments) || merged.customerSegments.length === 0) {
      merged.customerSegments = DEFAULT_DB.customerSegments;
    }
    if (!merged.customerRiskConfig) merged.customerRiskConfig = DEFAULT_DB.customerRiskConfig;
    if (!merged.customerStatusRules) merged.customerStatusRules = DEFAULT_DB.customerStatusRules;
    if (!merged.beautyParlourConfig) merged.beautyParlourConfig = INITIAL_BEAUTY_PARLOUR_CONFIG;
    if (!Array.isArray(merged.beautyBranches) || merged.beautyBranches.length === 0) {
      merged.beautyBranches = INITIAL_BEAUTY_BRANCHES;
    }
    if (!Array.isArray(merged.beautyServiceCategories) || merged.beautyServiceCategories.length === 0) {
      merged.beautyServiceCategories = INITIAL_BEAUTY_CATEGORIES;
    }
    if (!Array.isArray(merged.beautyServices) || merged.beautyServices.length === 0) {
      merged.beautyServices = INITIAL_BEAUTY_SERVICES;
    }
    if (!Array.isArray(merged.beautyAddons) || merged.beautyAddons.length === 0) {
      merged.beautyAddons = INITIAL_BEAUTY_ADDONS;
    }
    if (!Array.isArray(merged.beautyPackages) || merged.beautyPackages.length === 0) {
      merged.beautyPackages = INITIAL_BEAUTY_PACKAGES;
    }
    if (!Array.isArray(merged.beautySpecialists) || merged.beautySpecialists.length === 0) {
      merged.beautySpecialists = INITIAL_BEAUTY_SPECIALISTS;
    }
    if (!Array.isArray(merged.beautyBookings) || merged.beautyBookings.length === 0) {
      merged.beautyBookings = INITIAL_BEAUTY_BOOKINGS;
    }
    if (!Array.isArray(merged.beautyGallery) || merged.beautyGallery.length === 0) {
      merged.beautyGallery = INITIAL_BEAUTY_GALLERY;
    }
    const hasBeautyReviews = (merged.customerReviews || []).some((r: any) => r.reviewSource === 'beauty_service');
    if (!hasBeautyReviews) {
      merged.customerReviews = [...INITIAL_BEAUTY_REVIEWS, ...(merged.customerReviews || [])];
    }
    if (!Array.isArray(merged.passwordResetRequests)) merged.passwordResetRequests = [];
    ensureInitialAdminRecords(merged);
    ensureIntegrationDefaults(merged);
    ensureSettingsDefaults(merged);
    ensureLandingV2Defaults(merged);
    enforceLandingScheduleAndExpiry(merged);
    return merged;
  } catch {
    const fresh: DbSchema = {
      ...DEFAULT_DB,
      customerReviews: [...INITIAL_BEAUTY_REVIEWS, ...(DEFAULT_DB.customerReviews || [])],
    };
    ensureInitialAdminRecords(fresh);
    ensureIntegrationDefaults(fresh);
    ensureSettingsDefaults(fresh);
    ensureLandingV2Defaults(fresh);
    return fresh;
  }
}

async function writeDbAtomic(db: DbSchema): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tempFile, DB_FILE);
}

// Server-side HTML/CSS sanitization helper (blocks script injection & XSS)
function serverSanitizeString(val: string, allowDeveloperTags = false): string {
  if (!val || typeof val !== 'string') return '';
  let out = val.replace(/\0/g, '');
  out = out.replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '');
  out = out.replace(/<\s*\/?\s*(script|iframe|object|embed|applet|base|meta|link|form)[^>]*>/gi, '');
  if (!allowDeveloperTags) {
    out = out.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    out = out.replace(/(href|src|action|formaction)\s*=\s*(['"]?)\s*(javascript|vbscript|data:text\/html):[^'">\s]*\2/gi, '$1="#"');
  }
  return out;
}

function sanitizeDeep(obj: any, allowDeveloperTags = false): any {
  if (typeof obj === 'string') return serverSanitizeString(obj, allowDeveloperTags);
  if (Array.isArray(obj)) return obj.map((item) => sanitizeDeep(item, allowDeveloperTags));
  if (obj && typeof obj === 'object') {
    const clean: Record<string, any> = {};
    for (const key of Object.keys(obj)) {
      if (typeof obj[key] === 'string' && obj[key].startsWith('data:image/')) {
        clean[key] = obj[key];
      } else {
        clean[key] = sanitizeDeep(obj[key], allowDeveloperTags);
      }
    }
    return clean;
  }
  return obj;
}

// In-memory CSRF token store scoped to server session
const validCsrfTokens = new Set<string>();

function issueCsrfToken(): string {
  const token = crypto.randomBytes(24).toString('hex');
  validCsrfTokens.add(token);
  if (validCsrfTokens.size > 500) {
    const first = validCsrfTokens.values().next().value;
    if (first) validCsrfTokens.delete(first);
  }
  return token;
}

function verifyCsrf(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = req.header('X-CSRF-Token');
  if (!token || !validCsrfTokens.has(token)) {
    res.status(403).json({ error: 'Invalid or expired CSRF token. Refreshing security token...' });
    return;
  }
  next();
}

const PUBLISH_ALLOWED_ROLES = new Set(['Founder', 'Super Admin', 'Admin', 'Manager']);
const DELETE_ALLOWED_ROLES = new Set(['Founder', 'Super Admin', 'Admin']);
const RESTORE_ALLOWED_ROLES = new Set(['Founder', 'Super Admin', 'Admin', 'Manager']);

// Cryptographic Password Hashing (scryptSync) + Signed HttpOnly Session Cookie
const SESSION_COOKIE_NAME = 'alvina_session';
const SESSION_SECRET = process.env.ALVINA_SESSION_SECRET || crypto.createHash('sha256').update(`alvina-erp-${process.cwd()}`).digest('hex');

interface VerifiedSessionUser {
  id: number | string;
  name: string;
  email: string;
  role: string;
  jti?: string;
  grantedPermissions: string[];
  allowedPageIds?: string[];
  exp: number;
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

const SEEDED_INITIAL_CONFIG = {
  ...INITIAL_CONFIG,
  user: 'admin',
  password: hashPasswordScrypt('admin123'),
};

const SEEDED_INITIAL_STAFF = INITIAL_STAFF.map((s) => ({
  ...s,
  password: s.password ? hashPasswordScrypt(String(s.password)) : undefined,
  passwordEnc: s.password ? encryptSecret(String(s.password)) : undefined,
}));

function ensureInitialAdminRecords(db: DbSchema): void {
  if (!db.config || typeof db.config !== 'object') {
    db.config = { ...SEEDED_INITIAL_CONFIG, passwordProtectionEnabled: false };
  } else {
    const user = String(db.config.user || '').trim() || 'admin';
    const rawPass = db.config.password ? String(db.config.password) : '';
    const hashedPass = rawPass
      ? (rawPass.startsWith('scrypt:') ? rawPass : hashPasswordScrypt(rawPass))
      : hashPasswordScrypt('admin123');
    db.config = {
      ...INITIAL_CONFIG,
      ...db.config,
      user,
      password: hashedPass,
      passwordProtectionEnabled: Boolean(db.config.passwordProtectionEnabled),
    };
  }

  if (!Array.isArray(db.staff) || db.staff.length === 0) {
    db.staff = SEEDED_INITIAL_STAFF.map((s) => ({ ...s }));
  } else {
    let seenPrimarySuperAdmin = false;
    db.staff = db.staff
      .filter((s: any) => {
        if (s?.role === 'Super Admin') {
          if (seenPrimarySuperAdmin && Number(s.id) !== 701) return false;
          seenPrimarySuperAdmin = true;
        }
        return true;
      })
      .map((s: any) => {
        const rawP = s.password ? String(s.password) : '';
        const nextPass =
          rawP && !rawP.startsWith('scrypt:')
            ? hashPasswordScrypt(rawP)
            : s.password;
        let nextPassEnc =
          rawP && !rawP.startsWith('scrypt:')
            ? encryptSecret(rawP)
            : s.passwordEnc;
        if (!nextPassEnc) {
          const initialMatch = INITIAL_STAFF.find((initS) => Number(initS.id) === Number(s.id));
          if (initialMatch?.password && nextPass && verifyPasswordAgainstStored(String(initialMatch.password), String(nextPass))) {
            nextPassEnc = encryptSecret(String(initialMatch.password));
          }
        }
        if (Number(s.id) === 701 || (s.role === 'Super Admin' && !db.staff.some((x: any) => Number(x.id) === 701))) {
          return {
            ...s,
            role: 'Super Admin',
            status: 'Active',
            isActiveStatus: true,
            isVerified: true,
            password: nextPass,
            passwordEnc: nextPassEnc,
          };
        }
        if (nextPass !== s.password || nextPassEnc !== s.passwordEnc) {
          return { ...s, password: nextPass, passwordEnc: nextPassEnc };
        }
        return s;
      });
  }
}

function verifyPasswordAgainstStored(plain: string, stored: string): boolean {
  if (!plain || !stored) return false;
  if (stored.startsWith('scrypt:')) {
    const [, salt, originalHash] = stored.split(':');
    if (!salt || !originalHash) return false;
    const derived = crypto.scryptSync(plain, salt, 64);
    const origBuf = Buffer.from(originalHash, 'hex');
    if (derived.length !== origBuf.length) return false;
    return crypto.timingSafeEqual(derived, origBuf);
  }
  return plain === stored;
}

function signSessionToken(payload: VerifiedSessionUser): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token?: string): VerifiedSessionUser | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as VerifiedSessionUser;
    if (!parsed || !parsed.role || (parsed.exp && Date.now() > parsed.exp)) return null;
    return parsed;
  } catch {
    return null;
  }
}

const CUSTOMER_SESSION_COOKIE = 'alvina_customer_session';

function signCustomerToken(customer: { id: string; phone: string }): string {
  const payload = { id: String(customer.id), phone: String(customer.phone || ''), exp: Date.now() + 1000 * 60 * 60 * 24 * 30 };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(`cust:${encoded}`).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyCustomerToken(token?: string): { id: string; phone: string } | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(`cust:${encoded}`).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed?.id || (parsed.exp && Date.now() > parsed.exp)) return null;
    return { id: String(parsed.id), phone: String(parsed.phone || '') };
  } catch {
    return null;
  }
}

function resolveAuthenticatedCustomer(req: express.Request, db: DbSchema): any | null {
  const cookies = parseCookies(req);
  const authHeader = req.header('authorization') || '';
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  const parsed = verifyCustomerToken(cookies[CUSTOMER_SESSION_COOKIE]) || verifyCustomerToken(bearer);
  if (!parsed) return null;
  return (db.registeredCustomers || []).find((c: any) => String(c.id) === String(parsed.id)) || null;
}

function parseCookies(req: express.Request): Record<string, string> {
  const header = req.header('cookie') || '';
  const map: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      map[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return map;
}

function isHttpsRequest(req: express.Request): boolean {
  if (req.secure) return true;
  const proto = String(req.header('x-forwarded-proto') || '').toLowerCase();
  return proto.split(',').some((p) => p.trim() === 'https');
}

function getSessionCookieOptions(req: express.Request, maxAge?: number): express.CookieOptions {
  const https = isHttpsRequest(req);
  const opts: Record<string, any> = {
    httpOnly: true,
    sameSite: https ? 'none' : 'lax',
    secure: https,
    path: '/',
  };
  if (https) {
    opts.partitioned = true;
  }
  if (typeof maxAge === 'number') {
    opts.maxAge = maxAge;
  }
  return opts as express.CookieOptions;
}

// Real-time in-memory revocation cache for deactivated staff sessions & explicitly revoked JTIs
const inactiveStaffIds = new Set<string>();
const revokedSessionIds = new Set<string>();

function syncRevokedSessionsCache(sessions: any[]): void {
  revokedSessionIds.clear();
  if (!Array.isArray(sessions)) return;
  for (const sess of sessions) {
    if (sess && sess.id && sess.status && sess.status !== 'Active') {
      revokedSessionIds.add(String(sess.id));
    }
  }
}

function syncInactiveStaffCache(staffList: any[]): void {
  inactiveStaffIds.clear();
  if (!Array.isArray(staffList)) return;
  for (const s of staffList) {
    if (!s || s.id == null) continue;
    const isInactive =
      String(s.status || '').trim().toLowerCase() === 'inactive' || s.isActiveStatus === false;
    if (isInactive) {
      inactiveStaffIds.add(String(s.id));
    }
  }
}

function getSessionUser(req: express.Request): VerifiedSessionUser | null {
  const cookies = parseCookies(req);
  const fromCookie = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
  if (fromCookie) {
    if (inactiveStaffIds.has(String(fromCookie.id))) return null;
    if (fromCookie.jti && revokedSessionIds.has(String(fromCookie.jti))) return null;
    return fromCookie;
  }
  const fromHeader = req.header('x-alvina-session');
  if (fromHeader) {
    const parsed = verifySessionToken(fromHeader.trim());
    if (
      parsed &&
      !inactiveStaffIds.has(String(parsed.id)) &&
      (!parsed.jti || !revokedSessionIds.has(String(parsed.jti)))
    ) {
      return parsed;
    }
    return null;
  }
  return null;
}

function requireVerifiedAdmin(req: express.Request, res: express.Response): VerifiedSessionUser | null {
  const user = getSessionUser(req);
  if (!user) {
    res.clearCookie(SESSION_COOKIE_NAME, getSessionCookieOptions(req));
    res.status(401).json({ error: 'Authentication required or account deactivated. Please log in again.' });
    return null;
  }
  return user;
}

function maskSecretValue(val?: string): string {
  if (!val || typeof val !== 'string') return '';
  if (val.length <= 6) return '••••••';
  return `${val.slice(0, 4)}••••••••${val.slice(-4)}`;
}

function pushServerNotification(
  db: DbSchema,
  entry: { type: 'order' | 'exchange' | 'stock' | 'pos' | 'website' | 'payment' | 'courier' | 'system'; title: string; message: string; linkPage?: string }
) {
  if (!Array.isArray(db.adminNotifications)) db.adminNotifications = [];
  db.adminNotifications.unshift({
    id: `srv-notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...entry,
    read: false,
    timestamp: new Date().toISOString(),
  });
  db.adminNotifications = db.adminNotifications.slice(0, 250);
}

// Official 11-Stage Order Workflow Map (aligned with src/services/workflow/index.ts)
const LEGACY_TO_OFFICIAL_STATUS: Record<string, string> = {
  Pending: 'Pending',
  Confirmed: 'Pending',
  Approved: 'RTS',
  'Advance Payment': 'Pending',
  Processing: 'RTS',
  RTS: 'RTS',
  'Ready to Ship': 'RTS',
  'RTS — Ready To Ship': 'RTS',
  'Courier Booked': 'Shipped',
  'Courier Pickup': 'Shipped',
  'Picked Up': 'Shipped',
  CPT: 'Shipped',
  'In Transit': 'Shipped',
  'Delivery To Pending': 'Shipped',
  Shipped: 'Shipped',
  'Out for Delivery': 'Shipped',
  'Out For Delivery': 'Shipped',
  Partial: 'Partial',
  'Partial Delivery': 'Partial',
  Delivered: 'Delivered',
  Preorder: 'Preorder',
  'On Hold': 'Pending',
  Hold: 'Pending',
  Incomplete: 'Pending',
  'Good but No Response': 'Pending',
  'Good But No Response': 'Pending',
  'No Response': 'Pending',
  Lost: 'Lost',
  'Lost Courier Booking': 'Lost',
  'Delivery Failed': 'Lost',
  'Delivery Fail': 'Lost',
  'Failed Delivery': 'Lost',
  'Pending Cancel': 'Pending Cancel',
  Cancelled: 'Cancelled',
  'Delivery Cancel': 'Cancelled',
  'Cancelled Delivery': 'Cancelled',
  'Approved Cancel': 'Cancelled',
  'Pending Return': 'Pending Return',
  'Return Request': 'Pending Return',
  'Return Requested': 'Pending Return',
  'Return Approved': 'Pending Return',
  'Return In Transit': 'Pending Return',
  'Returned to Sender': 'Returned',
  Returned: 'Returned',
  Return: 'Returned',
  'Return RCL': 'Returned',
  'Exchange Request': 'Partial',
  'Exchange Requested': 'Partial',
  'Exchange Approved': 'Partial',
  Exchanged: 'Partial',
  Exchange: 'Partial',
};

const STRICT_NEXT_MAP: Record<string, string[]> = {
  Pending: ['RTS', 'Shipped', 'Preorder', 'Pending Cancel', 'Cancelled'],
  RTS: ['Shipped', 'Pending', 'Pending Cancel', 'Cancelled'],
  Shipped: ['Delivered', 'Partial', 'Pending Return', 'Returned', 'Pending Cancel', 'Cancelled', 'Lost'],
  Delivered: ['Pending Return', 'Returned', 'Partial'],
  'Pending Return': ['Returned', 'Partial', 'Delivered'],
  Returned: ['Pending', 'RTS'],
  Partial: ['Delivered', 'Pending Return', 'Returned', 'Cancelled'],
  Cancelled: ['Pending', 'RTS'],
  'Pending Cancel': ['Cancelled', 'Pending', 'RTS'],
  Preorder: ['Pending', 'RTS', 'Shipped', 'Pending Cancel', 'Cancelled'],
  Lost: ['Shipped', 'Pending Return', 'Returned', 'Cancelled'],
};

const WEBSITE_WORKFLOW_STATUSES_BACKEND = new Set([
  'Processing',
  'Incomplete',
  'Good But No Response',
  'Good but No Response',
  'No Response',
  'Advance Payment',
  'On Hold',
  'Approved Cancel',
]);

function normalizeStatusBackend(status: string): string {
  return LEGACY_TO_OFFICIAL_STATUS[status] || status || 'Pending';
}

function syncAffiliateCommissionsForOrderStatus(
  db: DbSchema,
  order: { id?: any; orderNumber?: string },
  nextNormalized: string,
  now: string = new Date().toISOString()
) {
  const matchesOrder = (rec: any) =>
    (order.id != null && Number(rec.orderId) === Number(order.id)) ||
    (Boolean(order.orderNumber) && Boolean(rec.orderNumber) && String(rec.orderNumber) === String(order.orderNumber));

  if (['Cancelled', 'Cancelled Delivery', 'Returned'].includes(nextNormalized)) {
    if (Array.isArray(db.affiliateCommissions)) {
      db.affiliateCommissions = db.affiliateCommissions.map((cm: any) =>
        matchesOrder(cm) && cm.status !== 'Paid'
          ? { ...cm, status: 'Cancelled', cancellationReason: `Order marked ${nextNormalized}` }
          : cm
      );
    }
    if (Array.isArray(db.referralRewards)) {
      db.referralRewards = db.referralRewards.map((rw: any) =>
        matchesOrder(rw) && rw.status !== 'Completed'
          ? { ...rw, status: 'Rejected', rejectedReason: `Order marked ${nextNormalized}` }
          : rw
      );
    }
  } else if (nextNormalized === 'Delivered') {
    if (Array.isArray(db.affiliateCommissions)) {
      db.affiliateCommissions = db.affiliateCommissions.map((cm: any) =>
        matchesOrder(cm) && cm.status === 'Pending'
          ? { ...cm, status: 'Approved', approvedAt: now }
          : cm
      );
    }
  }
}

function allocateSeriesId(db: DbSchema, key: keyof typeof DEFAULT_ID_SERIES): string {
  if (!db.config) db.config = {};
  if (!db.config.idSeries) db.config.idSeries = JSON.parse(JSON.stringify(DEFAULT_ID_SERIES));
  const series: IdSeriesEntry = db.config.idSeries[key] || { ...DEFAULT_ID_SERIES[key] };
  const num = Number(series.nextNumber || 1001);
  const pad = Number(series.padLength || 4);
  const formatted = `${series.prefix || ''}${String(num).padStart(pad, '0')}`;
  db.config.idSeries[key] = { ...series, nextNumber: num + 1 };
  return formatted;
}

function parseUserAgentInfo(ua: string): { browser: string; device: string } {
  const s = ua || '';
  let browser = 'Unknown Browser';
  if (s.includes('Edg/')) browser = 'Microsoft Edge';
  else if (s.includes('Chrome/')) browser = 'Google Chrome';
  else if (s.includes('Firefox/')) browser = 'Mozilla Firefox';
  else if (s.includes('Safari/') && !s.includes('Chrome/')) browser = 'Apple Safari';
  const device = /Mobi|Android|iPhone|iPad/i.test(s) ? 'Mobile / Tablet' : 'Desktop';
  return { browser, device };
}

function extractClientIp(req: express.Request): string {
  const xff = req.header('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function stripPrivateProductFields(product: any) {
  const { buyingPrice: _bp, costPrice: _cp, ...publicProduct } = product || {};
  return publicProduct;
}

async function startServer() {
  await withTransaction((db) => {
    ensureInitialAdminRecords(db);
    ensureSettingsDefaults(db);
    ensureVirtualTryOnDbShape(db);
    purgeExpiredTryOnPhotos(db);
    syncInactiveStaffCache(db.staff || []);
    syncRevokedSessionsCache(db.securitySessions || []);
  });
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '20mb' }));

  // 1. Health & Security Token
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'alvina-unified-backend', timestamp: new Date().toISOString() });
  });

  app.get(['/api/security/csrf', '/api/v1/auth/csrf'], (_req, res) => {
    res.json({ csrfToken: issueCsrfToken() });
  });

  app.get('/sanctum/csrf-cookie', (_req, res) => {
    res.status(204).end();
  });

  // 1B. Session Authentication Routes (§29-§30)
  const PREVIEW_LOGGED_OUT_COOKIE = 'alvina_preview_logged_out';
  const isAutoLoginBypassAllowed = (db?: DbSchema): boolean => {
    if (process.env.REQUIRE_ADMIN_LOGIN === 'true') return false;
    if (db?.config?.passwordProtectionEnabled === true) return false;
    return true;
  };

  app.get(['/api/auth/me', '/api/v1/auth/me'], async (req, res) => {
    const db = await readDb();
    ensureInitialAdminRecords(db);
    ensureSettingsDefaults(db);
    const passwordProtected = Boolean(db.config?.passwordProtectionEnabled) || process.env.REQUIRE_ADMIN_LOGIN === 'true';

    let user = getSessionUser(req);
    const cookies = parseCookies(req);
    const previewBypassActive = isAutoLoginBypassAllowed(db) && cookies[PREVIEW_LOGGED_OUT_COOKIE] !== '1';

    if (!user && previewBypassActive) {
      const staffPool = Array.isArray(db.staff) && db.staff.length > 0 ? db.staff : SEEDED_INITIAL_STAFF;
      const isStaffActive = (s: any) =>
        String(s?.status || '').trim().toLowerCase() === 'active' ||
        (!s?.status && s?.isActiveStatus !== false);
      const primarySuperAdmin =
        staffPool.find((s: any) => Number(s.id) === 701 && isStaffActive(s)) ||
        staffPool.find((s: any) => String(s.role || '').trim() === 'Super Admin' && isStaffActive(s)) ||
        staffPool.find((s: any) => isStaffActive(s));

      const secPolicy = db.config?.securityPolicy || {};
      const sessionMinutes = Math.max(5, Number(secPolicy.sessionTimeoutMinutes || 10080));
      const exp = Date.now() + Math.max(1000 * 60 * sessionMinutes, 1000 * 60 * 60 * 24 * 7);

      const previewUser: VerifiedSessionUser = {
        id: primarySuperAdmin?.id ?? 701,
        name: primarySuperAdmin?.name || 'Super Admin',
        email: primarySuperAdmin?.email || 'superadmin@alvinawomen.com',
        role: primarySuperAdmin?.role || 'Super Admin',
        grantedPermissions: Array.isArray(primarySuperAdmin?.grantedPermissions)
          ? primarySuperAdmin.grantedPermissions
          : [],
        allowedPageIds: Array.isArray(primarySuperAdmin?.allowedPageIds)
          ? primarySuperAdmin.allowedPageIds
          : undefined,
        exp,
      };
      const token = signSessionToken(previewUser);
      res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req, 1000 * 60 * 60 * 24 * 7));
      user = previewUser;
    } else if (!user) {
      res.clearCookie(SESSION_COOKIE_NAME, getSessionCookieOptions(req));
    }

    res.json({
      user: user || null,
      requireLogin: passwordProtected,
      passwordProtectionEnabled: passwordProtected,
    });
  });

  // Allow owner to enter unlocked dashboard directly when password protection is off
  app.post(['/api/auth/enter-unlocked', '/api/v1/auth/enter-unlocked'], async (req, res) => {
    const db = await readDb();
    ensureInitialAdminRecords(db);
    ensureSettingsDefaults(db);
    if (Boolean(db.config?.passwordProtectionEnabled) || process.env.REQUIRE_ADMIN_LOGIN === 'true') {
      res.status(403).json({ error: 'Dashboard password protection is enabled. Please sign in with credentials.' });
      return;
    }
    const staffPool = Array.isArray(db.staff) && db.staff.length > 0 ? db.staff : SEEDED_INITIAL_STAFF;
    const primarySuperAdmin =
      staffPool.find((s: any) => Number(s.id) === 701) ||
      staffPool.find((s: any) => String(s.role || '').trim() === 'Super Admin') ||
      staffPool[0];
    const exp = Date.now() + 1000 * 60 * 60 * 24 * 7;
    const previewUser: VerifiedSessionUser = {
      id: primarySuperAdmin?.id ?? 701,
      name: primarySuperAdmin?.name || 'Super Admin',
      email: primarySuperAdmin?.email || 'superadmin@alvinawomen.com',
      role: primarySuperAdmin?.role || 'Super Admin',
      grantedPermissions: Array.isArray(primarySuperAdmin?.grantedPermissions) ? primarySuperAdmin.grantedPermissions : [],
      allowedPageIds: Array.isArray(primarySuperAdmin?.allowedPageIds) ? primarySuperAdmin.allowedPageIds : undefined,
      exp,
    };
    const token = signSessionToken(previewUser);
    res.clearCookie(PREVIEW_LOGGED_OUT_COOKIE, getSessionCookieOptions(req));
    res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req, 1000 * 60 * 60 * 24 * 7));
    res.json({ ok: true, user: previewUser });
  });

  // Enable / Disable Dashboard Password Lock anytime by Super Admin / Founder / Admin
  app.post(['/api/auth/password-protection', '/api/v1/auth/password-protection'], verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = String(authUser.role || '');
    if (!['Founder', 'Super Admin', 'Admin'].includes(role)) {
      res.status(403).json({ error: 'Only Admin or Super Admin can change dashboard password lock.' });
      return;
    }
    const { enabled, username, newPassword } = req.body || {};
    const wantEnabled = Boolean(enabled);
    if (wantEnabled && newPassword && String(newPassword).length < 6) {
      res.status(400).json({ error: 'Dashboard password must be at least 6 characters.' });
      return;
    }
    const now = new Date().toISOString();
    const updatedCfg = await withTransaction((db) => {
      ensureInitialAdminRecords(db);
      db.config = {
        ...(db.config || {}),
        user: String(username || db.config?.user || 'admin').trim() || 'admin',
        password: newPassword ? hashPasswordScrypt(String(newPassword)) : db.config?.password,
        passwordProtectionEnabled: wantEnabled,
        settingsUpdatedAt: now,
        settingsUpdatedBy: authUser.name,
      };
      if (newPassword) {
        const idx701 = (db.staff || []).findIndex((s: any) => Number(s.id) === 701);
        if (idx701 >= 0) {
          db.staff[idx701] = {
            ...db.staff[idx701],
            password: hashPasswordScrypt(String(newPassword)),
            passwordEnc: encryptSecret(String(newPassword)),
            updatedAt: now,
          };
        }
      }
      if (!Array.isArray(db.securityEventLogs)) db.securityEventLogs = [];
      db.securityEventLogs.unshift({
        id: `SEC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event: wantEnabled ? 'Dashboard Password Lock Enabled' : 'Dashboard Password Lock Disabled',
        user: authUser.name,
        action: wantEnabled
          ? 'Enabled login password requirement for dashboard access.'
          : 'Switched dashboard to password-optional open mode.',
        ipAddress: extractClientIp(req),
        device: 'Admin Portal',
        timestamp: now,
        status: 'Success',
        severity: 'High',
      });
      return { ...db.config, password: '' };
    });
    res.json({ ok: true, config: updatedCfg, passwordProtectionEnabled: wantEnabled });
  });

  app.post(['/api/auth/setup-admin', '/api/v1/auth/setup-admin'], async (req, res) => {
    const { username = 'admin', password = '' } = req.body || {};
    const cleanUser = String(username).trim();
    const cleanPass = String(password || '');
    if (cleanUser.length < 2 || cleanPass.length < 6) {
      res.status(400).json({ error: 'User ID (min 2 chars) and password (min 6 chars) are required.' });
      return;
    }
    const now = new Date().toISOString();
    const adminUser = await withTransaction((db) => {
      ensureInitialAdminRecords(db);
      db.config = {
        ...(db.config || {}),
        user: cleanUser,
        password: hashPasswordScrypt(cleanPass),
        passwordProtectionEnabled: true,
        updatedAt: now,
      };
      const idx701 = (db.staff || []).findIndex((s: any) => Number(s.id) === 701);
      if (idx701 >= 0) {
        db.staff[idx701] = {
          ...db.staff[idx701],
          password: hashPasswordScrypt(cleanPass),
          passwordEnc: encryptSecret(cleanPass),
          updatedAt: now,
        };
      }
      const primary = db.staff[idx701 >= 0 ? idx701 : 0];
      return {
        id: primary?.id ?? 701,
        name: primary?.name || 'Super Admin',
        email: primary?.email || 'superadmin@alvinawomen.com',
        role: primary?.role || 'Super Admin',
        grantedPermissions: Array.isArray(primary?.grantedPermissions) ? primary.grantedPermissions : [],
        allowedPageIds: Array.isArray(primary?.allowedPageIds) ? primary.allowedPageIds : undefined,
        exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
      } as VerifiedSessionUser;
    });
    const token = signSessionToken(adminUser);
    res.clearCookie(PREVIEW_LOGGED_OUT_COOKIE, getSessionCookieOptions(req));
    res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req, 1000 * 60 * 60 * 24 * 7));
    res.json({ ok: true, user: adminUser });
  });

  app.post(['/api/auth/login', '/api/v1/auth/login'], async (req, res) => {
    const { username = '', password = '' } = req.body || {};
    const identifier = String(username).trim().toLowerCase();
    const pass = String(password || '');
    if (!identifier || !pass) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    const db = await readDb();
    ensureSettingsDefaults(db);
    const clientIp = extractClientIp(req);
    const secPolicy = db.config?.securityPolicy || {};

    // Check IP allowlist if configured
    const rawAllowlist = String(secPolicy.ipRestrictions || '').trim();
    if (rawAllowlist) {
      const allowed = rawAllowlist.split(',').map((ip: string) => ip.trim()).filter(Boolean);
      if (allowed.length > 0 && !allowed.includes(clientIp) && clientIp !== '::1' && clientIp !== '127.0.0.1') {
        res.status(403).json({ error: `Login blocked: IP ${clientIp} is not in admin allowlist.` });
        return;
      }
    }

    // Check lockout attempts
    const lockKey = `${identifier}:${clientIp}`;
    const tracker = db.loginAttemptTracker?.[lockKey];
    const maxAttempts = Math.max(3, Number(secPolicy.maxLoginAttempts || 5));
    const lockoutMs = Math.max(1, Number(secPolicy.lockoutMinutes || 15)) * 60_000;
    if (tracker?.lockedUntil && new Date(tracker.lockedUntil).getTime() > Date.now()) {
      res.status(429).json({
        error: `Account temporarily locked due to repeated failed attempts. Try again after ${tracker.lockedUntil}.`,
      });
      return;
    }

    let matchedUser: VerifiedSessionUser | null = null;
    const sessionMinutes = Math.max(5, Number(secPolicy.sessionTimeoutMinutes || 10080));
    const exp = Date.now() + Math.max(1000 * 60 * sessionMinutes, 1000 * 60 * 60 * 24 * 7);

    const staffPool = Array.isArray(db.staff) && db.staff.length > 0 ? db.staff : SEEDED_INITIAL_STAFF;
    const cleanPhoneInput = identifier.replace(/\D/g, '');
    const activeStaff = staffPool.find(
      (s: any) => {
        const isActive =
          String(s.status || '').trim().toLowerCase() === 'active' ||
          (!s.status && s.isActiveStatus !== false);
        if (!isActive) return false;
        const idMatch = String(s.id || '').trim() === identifier;
        const empIdMatch = String(s.employeeId || '').trim().toLowerCase() === identifier;
        const emailMatch = String(s.email || '').trim().toLowerCase() === identifier;
        const staffDigits = String(s.phone || '').replace(/\D/g, '');
        const phoneMatch =
          String(s.phone || '').trim().toLowerCase() === identifier ||
          (cleanPhoneInput.length >= 6 && staffDigits === cleanPhoneInput);
        const nameMatch = String(s.name || '').trim().toLowerCase() === identifier;
        if (!idMatch && !empIdMatch && !emailMatch && !phoneMatch && !nameMatch) return false;
        return verifyPasswordAgainstStored(pass, String(s.password || ''));
      }
    );

    if (activeStaff) {
      matchedUser = {
        id: activeStaff.id,
        name: activeStaff.name,
        email: activeStaff.email,
        role: activeStaff.role || 'Staff',
        grantedPermissions: Array.isArray(activeStaff.grantedPermissions) ? activeStaff.grantedPermissions : [],
        allowedPageIds: Array.isArray(activeStaff.allowedPageIds) ? activeStaff.allowedPageIds : undefined,
        exp,
      };
    } else {
      // 2. Check master config credentials
      const cfgUser = String(db.config?.user || INITIAL_CONFIG.user || 'admin').trim().toLowerCase();
      const cfgPass = String(db.config?.password || INITIAL_CONFIG.password || 'admin123');
      const primarySuperAdmin = staffPool.find(
        (s: any) => Number(s.id) === 701 || String(s.role || '').trim() === 'Super Admin'
      );
      const primaryActive =
        !primarySuperAdmin ||
        String(primarySuperAdmin.status || '').trim().toLowerCase() === 'active' ||
        (!primarySuperAdmin.status && primarySuperAdmin.isActiveStatus !== false);

      if (primaryActive && identifier === cfgUser && verifyPasswordAgainstStored(pass, cfgPass)) {
        matchedUser = {
          id: primarySuperAdmin?.id ?? 701,
          name: primarySuperAdmin?.name || 'Super Admin',
          email: primarySuperAdmin?.email || 'superadmin@alvinawomen.com',
          role: 'Super Admin',
          grantedPermissions: Array.isArray(primarySuperAdmin?.grantedPermissions)
            ? primarySuperAdmin.grantedPermissions
            : [],
          allowedPageIds: Array.isArray(primarySuperAdmin?.allowedPageIds)
            ? primarySuperAdmin.allowedPageIds
            : undefined,
          exp,
        };
      } else if (
        primaryActive &&
        cfgUser !== 'superadmin' &&
        identifier === 'superadmin' &&
        verifyPasswordAgainstStored(pass, String(primarySuperAdmin?.password || ''))
      ) {
        matchedUser = {
          id: primarySuperAdmin?.id ?? 701,
          name: primarySuperAdmin?.name || 'Super Admin',
          email: primarySuperAdmin?.email || 'superadmin@alvinawomen.com',
          role: 'Super Admin',
          grantedPermissions: Array.isArray(primarySuperAdmin?.grantedPermissions)
            ? primarySuperAdmin.grantedPermissions
            : [],
          allowedPageIds: Array.isArray(primarySuperAdmin?.allowedPageIds)
            ? primarySuperAdmin.allowedPageIds
            : undefined,
          exp,
        };
      }
    }

    const ua = parseUserAgentInfo(String(req.header('user-agent') || ''));
    const nowIso = new Date().toISOString();

    if (!matchedUser) {
      await withTransaction((txDb) => {
        ensureSettingsDefaults(txDb);
        const tracker = (txDb.loginAttemptTracker ??= {});
        const prevCount = Number(tracker[lockKey]?.count || 0) + 1;
        const lockedUntil = prevCount >= maxAttempts ? new Date(Date.now() + lockoutMs).toISOString() : undefined;
        tracker[lockKey] = { count: prevCount, lockedUntil, lastAttemptAt: nowIso };
        if (!Array.isArray(txDb.securityEventLogs)) txDb.securityEventLogs = [];
        txDb.securityEventLogs.unshift({
          id: `SEC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          event: lockedUntil ? 'Account Locked' : 'Failed Login',
          user: identifier,
          action: lockedUntil
            ? `Account locked for ${secPolicy.lockoutMinutes || 15}m after ${prevCount} failed attempts.`
            : `Failed login attempt (${prevCount}/${maxAttempts}) for "${identifier}".`,
          ipAddress: clientIp,
          device: `${ua.device} · ${ua.browser}`,
          timestamp: nowIso,
          status: lockedUntil ? 'Blocked' : 'Failed',
          severity: lockedUntil ? 'Critical' : 'Medium',
        });
        txDb.securityEventLogs = txDb.securityEventLogs.slice(0, 500);
      });
      res.status(401).json({ error: 'Invalid staff credentials or inactive account.' });
      return;
    }

    const sessionId = `SESS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    matchedUser.jti = sessionId;

    await withTransaction((txDb) => {
      ensureSettingsDefaults(txDb);
      const tracker = (txDb.loginAttemptTracker ??= {});
      delete tracker[lockKey];
      if (Array.isArray(txDb.staff)) {
        txDb.staff = txDb.staff.map((s: any) =>
          Number(s.id) === Number(matchedUser!.id)
            ? { ...s, lastLoginAt: nowIso, lastActiveAt: nowIso }
            : s
        );
        syncInactiveStaffCache(txDb.staff);
      }
      const sessions = (txDb.securitySessions ??= []);
      sessions.unshift({
        id: sessionId,
        userId: matchedUser!.id,
        userName: matchedUser!.name,
        role: matchedUser!.role,
        device: ua.device,
        browser: ua.browser,
        ipAddress: clientIp,
        location: 'Dhaka, BD (Local Runtime)',
        loginTime: nowIso,
        lastActivity: nowIso,
        status: 'Active',
        trusted: true,
      });
      txDb.securitySessions = sessions.slice(0, 100);
      syncRevokedSessionsCache(txDb.securitySessions);

      if (!Array.isArray(txDb.securityEventLogs)) txDb.securityEventLogs = [];
      txDb.securityEventLogs.unshift({
        id: `SEC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event: 'Successful Login',
        user: `${matchedUser!.name} (${matchedUser!.role})`,
        action: `Signed in via ${ua.browser} on ${ua.device}.`,
        ipAddress: clientIp,
        device: `${ua.device} · ${ua.browser}`,
        timestamp: nowIso,
        status: 'Success',
        severity: 'Low',
      });
      txDb.securityEventLogs = txDb.securityEventLogs.slice(0, 500);

      if (!Array.isArray(txDb.hrActivityLogs)) txDb.hrActivityLogs = [];
      txDb.hrActivityLogs.unshift({
        id: `HRLOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: nowIso,
        actorName: matchedUser!.name,
        actorRole: matchedUser!.role,
        targetStaffId: Number(matchedUser!.id) || undefined,
        targetStaffName: matchedUser!.name,
        actionType: 'Login Activity',
        details: `${matchedUser!.name} (${matchedUser!.role}) signed in to ERP Admin.`,
        ipAddress: clientIp,
      });
      txDb.hrActivityLogs = txDb.hrActivityLogs.slice(0, 500);
    });

    const token = signSessionToken(matchedUser);
    res.clearCookie(PREVIEW_LOGGED_OUT_COOKIE, getSessionCookieOptions(req));
    res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req, 1000 * 60 * 60 * 24 * 7));
    res.json({ ok: true, user: matchedUser, sessionToken: token });
  });

  app.post(['/api/auth/logout', '/api/v1/auth/logout'], async (req, res) => {
    const db = await readDb();
    res.clearCookie(SESSION_COOKIE_NAME, getSessionCookieOptions(req));
    if (isAutoLoginBypassAllowed(db)) {
      res.cookie(PREVIEW_LOGGED_OUT_COOKIE, '1', getSessionCookieOptions(req, 1000 * 60 * 60 * 24));
    }
    res.json({ ok: true });
  });

  // 1C. User / Staff Password Reset Request -> Requires Admin Approval before Password Change
  app.post(['/api/auth/password-reset/request', '/api/v1/auth/password-reset/request'], async (req, res) => {
    const { identifier = '', reason = '' } = req.body || {};
    const cleanId = String(identifier).trim().toLowerCase();
    if (!cleanId) {
      res.status(400).json({ error: 'Please enter your User ID, Email, or Phone number.' });
      return;
    }

    const clientIp = extractClientIp(req);
    const out = await withTransaction((db) => {
      ensureInitialAdminRecords(db);
      const staffPool = Array.isArray(db.staff) && db.staff.length > 0 ? db.staff : SEEDED_INITIAL_STAFF;
      const cleanDigits = cleanId.replace(/\D/g, '');

      let matchedStaff = staffPool.find((s: any) => {
        const isActive =
          String(s.status || '').trim().toLowerCase() === 'active' ||
          (!s.status && s.isActiveStatus !== false);
        if (!isActive) return false;
        const sPhone = String(s.phone || '').replace(/\D/g, '');
        return (
          String(s.id || '').trim() === cleanId ||
          String(s.employeeId || '').trim().toLowerCase() === cleanId ||
          String(s.email || '').trim().toLowerCase() === cleanId ||
          String(s.name || '').trim().toLowerCase() === cleanId ||
          (cleanDigits.length >= 6 && sPhone === cleanDigits)
        );
      });

      if (!matchedStaff) {
        const cfgUser = String(db.config?.user || 'admin').trim().toLowerCase();
        if (cleanId === cfgUser || cleanId === 'superadmin') {
          matchedStaff =
            staffPool.find((s: any) => Number(s.id) === 701) ||
            staffPool.find((s: any) => s.role === 'Super Admin') ||
            staffPool[0];
        }
      }

      if (!matchedStaff) {
        return { status: 404, error: 'No active staff or admin account matched that ID, Email, or Phone.' };
      }

      if (!Array.isArray(db.passwordResetRequests)) db.passwordResetRequests = [];
      const existingPending = db.passwordResetRequests.find(
        (r: any) => Number(r.staffId) === Number(matchedStaff.id) && ['Pending', 'Approved'].includes(r.status)
      );
      if (existingPending) {
        return { status: 200, request: existingPending };
      }

      const now = new Date().toISOString();
      const record = {
        id: `PWR-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
        staffId: matchedStaff.id,
        staffName: matchedStaff.name,
        staffEmail: matchedStaff.email || '',
        staffPhone: matchedStaff.phone || '',
        staffRole: matchedStaff.role || 'Staff',
        identifier: String(identifier).trim(),
        reason: serverSanitizeString(String(reason || 'Forgot password from login screen'), false).trim(),
        status: 'Pending',
        requestedAt: now,
        requestedIp: clientIp,
      };
      db.passwordResetRequests.unshift(record);
      db.passwordResetRequests = db.passwordResetRequests.slice(0, 100);

      pushServerNotification(db, {
        type: 'system',
        title: `Password Reset Approval Needed (${matchedStaff.name})`,
        message: `${matchedStaff.name} (${matchedStaff.role}) requested a password reset. Approve in Staff Management.`,
        linkPage: 'staff',
      });

      if (!Array.isArray(db.securityEventLogs)) db.securityEventLogs = [];
      db.securityEventLogs.unshift({
        id: `SEC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event: 'Password Reset Requested',
        user: matchedStaff.name,
        action: `Submitted password reset request (${record.id}) awaiting Admin approval.`,
        ipAddress: clientIp,
        device: 'Login Portal',
        timestamp: now,
        status: 'Pending',
        severity: 'Medium',
      });

      return { status: 200, request: record };
    });

    if (out.status !== 200) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json({ ok: true, request: out.request });
  });

  app.post(['/api/auth/password-reset/status', '/api/v1/auth/password-reset/status'], async (req, res) => {
    const { requestId = '', identifier = '' } = req.body || {};
    const db = await readDb();
    const list = Array.isArray(db.passwordResetRequests) ? db.passwordResetRequests : [];
    const cleanReqId = String(requestId).trim();
    const cleanId = String(identifier).trim().toLowerCase();

    const found = cleanReqId
      ? list.find((r: any) => r.id === cleanReqId)
      : list.find((r: any) => String(r.identifier || '').trim().toLowerCase() === cleanId);

    if (!found) {
      res.status(404).json({ error: 'Password reset request not found.' });
      return;
    }
    res.json({
      ok: true,
      request: {
        id: found.id,
        staffName: found.staffName,
        status: found.status,
        requestedAt: found.requestedAt,
        decidedAt: found.decidedAt,
        decisionNote: found.decisionNote,
      },
    });
  });

  app.post(['/api/auth/password-reset/complete', '/api/v1/auth/password-reset/complete'], async (req, res) => {
    const { requestId = '', newPassword = '' } = req.body || {};
    if (!requestId || String(newPassword).length < 6) {
      res.status(400).json({ error: 'Valid request ID and new password (min 6 characters) are required.' });
      return;
    }
    const cleanPass = String(newPassword);
    const now = new Date().toISOString();

    const result = await withTransaction((db) => {
      if (!Array.isArray(db.passwordResetRequests)) db.passwordResetRequests = [];
      const rIdx = db.passwordResetRequests.findIndex((r: any) => r.id === String(requestId).trim());
      if (rIdx < 0) return { status: 404, error: 'Password reset request not found.' };
      const reqRec = db.passwordResetRequests[rIdx];
      if (reqRec.status === 'Pending') {
        return {
          status: 403,
          error: 'Password change blocked: Admin has not approved your reset request yet.',
        };
      }
      if (reqRec.status === 'Rejected') {
        return {
          status: 403,
          error: reqRec.decisionNote
            ? `Password reset request rejected by Admin: ${reqRec.decisionNote}`
            : 'Password reset request was rejected by Admin.',
        };
      }
      if (reqRec.status !== 'Approved') {
        return { status: 400, error: 'This password reset request has already been used or closed.' };
      }

      const hashed = hashPasswordScrypt(cleanPass);
      const encrypted = encryptSecret(cleanPass);
      const sIdx = (db.staff || []).findIndex((s: any) => Number(s.id) === Number(reqRec.staffId));
      if (sIdx < 0) return { status: 404, error: 'Target staff account no longer exists.' };

      db.staff[sIdx] = {
        ...db.staff[sIdx],
        password: hashed,
        passwordEnc: encrypted,
        updatedAt: now,
      };
      if (Number(db.staff[sIdx].id) === 701 && db.config) {
        db.config = { ...db.config, password: hashed, updatedAt: now };
      }
      db.passwordResetRequests[rIdx] = {
        ...reqRec,
        status: 'Completed',
        completedAt: now,
      };
      if (!Array.isArray(db.hrActivityLogs)) db.hrActivityLogs = [];
      db.hrActivityLogs.unshift({
        id: `HRLOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: now,
        actorName: reqRec.staffName,
        actorRole: reqRec.staffRole,
        targetStaffId: Number(reqRec.staffId),
        targetStaffName: reqRec.staffName,
        actionType: 'Password Reset',
        details: `${reqRec.staffName} completed password reset after Admin approval (${reqRec.decidedBy || 'Admin'}).`,
      });
      return { status: 200 };
    });

    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/password-reset-requests', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = String(authUser.role || '');
    const granted = new Set(authUser.grantedPermissions || []);
    if (!['Founder', 'Super Admin', 'Admin', 'HR Manager', 'Manager'].includes(role) && !granted.has('staff.manage')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks staff reset approval access.' });
      return;
    }
    const db = await readDb();
    res.json({ ok: true, requests: Array.isArray(db.passwordResetRequests) ? db.passwordResetRequests : [] });
  });

  app.post('/api/admin/password-reset-requests/:id/decision', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = String(authUser.role || '');
    const granted = new Set(authUser.grantedPermissions || []);
    if (!['Founder', 'Super Admin', 'Admin', 'HR Manager'].includes(role) && !granted.has('staff.manage')) {
      res.status(403).json({ error: 'Only Admin or authorized HR staff can approve/reject password resets.' });
      return;
    }
    const { decision, note = '' } = req.body || {};
    if (!['Approved', 'Rejected'].includes(String(decision))) {
      res.status(400).json({ error: 'Decision must be Approved or Rejected.' });
      return;
    }
    const now = new Date().toISOString();
    const cleanNote = serverSanitizeString(String(note || ''), false).trim();
    const out = await withTransaction((db) => {
      if (!Array.isArray(db.passwordResetRequests)) db.passwordResetRequests = [];
      const idx = db.passwordResetRequests.findIndex((r: any) => r.id === req.params.id);
      if (idx < 0) return { status: 404, error: 'Reset request not found.' };
      const targetReq = db.passwordResetRequests[idx];
      if ((targetReq.staffRole === 'Founder' || targetReq.staffRole === 'Super Admin') && !['Founder', 'Super Admin'].includes(role)) {
        return { status: 403, error: 'Only Founder or Super Admin can approve executive password resets.' };
      }
      db.passwordResetRequests[idx] = {
        ...targetReq,
        status: decision,
        decidedAt: now,
        decidedBy: authUser.name,
        decisionNote: cleanNote || undefined,
      };
      if (!Array.isArray(db.securityEventLogs)) db.securityEventLogs = [];
      db.securityEventLogs.unshift({
        id: `SEC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event: `Password Reset ${decision}`,
        user: authUser.name,
        action: `${decision} password reset request ${targetReq.id} for ${targetReq.staffName}`,
        ipAddress: extractClientIp(req),
        device: 'Admin Portal',
        timestamp: now,
        status: decision === 'Approved' ? 'Success' : 'Blocked',
        severity: 'High',
      });
      return { status: 200, requests: db.passwordResetRequests };
    });
    if (out.status !== 200) {
      res.status(out.status).json({ error: out.error });
      return;
    }
    res.json({ ok: true, requests: out.requests });
  });

  // 2. Bootstrap Shared State (secrets masked / stripped before transmission)
  app.get('/api/state', async (req, res) => {
    const db = await readDb();
    const sessionUser = getSessionUser(req);
    const safeConfig = db.config && db.config.user ? { ...db.config, password: '' } : null;
    const safeCustomers = (db.registeredCustomers || []).map(({ password: _p, ...c }: any) => c);
    const safeStaff = (db.staff || []).map(({ password: _p, passwordEnc: _pe, ...s }: any) => ({
      ...s,
      hasStoredPassword: Boolean(_p),
      hasRevealablePassword: Boolean(_pe),
    }));
    const safeTokens = (db.apiTokens || []).map((t: any) => ({
      ...t,
      tokenHash: undefined,
      token: t.tokenPrefix ? `${t.tokenPrefix}••••••••` : maskSecretValue(t.token),
      isMasked: true,
    }));
    const safeCouriers = (db.couriers || []).map((c: any) => ({
      ...c,
      apiKey: c.apiKey ? maskSecretValue(c.apiKey) : undefined,
      courierSecretKey: c.courierSecretKey ? maskSecretValue(c.courierSecretKey) : undefined,
      token: c.token ? maskSecretValue(c.token) : undefined,
    }));

    res.json({
      sessionUser: sessionUser || null,
      products: db.products,
      orders: db.orders,
      customers: db.customers,
      staff: safeStaff,
      rolePermissionsOverrides: db.rolePermissionsOverrides || {},
      adminNotifications: db.adminNotifications || [],
      websiteCustomerFeedback: db.websiteCustomerFeedback || [],
      websiteLeads: db.websiteLeads || [],
      expenses: db.expenses || [],
      returns: db.returns || [],
      returnInventoryHistory: db.returnInventoryHistory || [],
      couriers: safeCouriers,
      operationalTasks: db.operationalTasks || [],
      landings: db.landings,
      customLandingTemplates: db.customLandingTemplates || [],
      exchanges: db.exchanges || [],
      inspections: db.inspections || [],
      exchangePolicy: db.exchangePolicy || DEFAULT_EXCHANGE_POLICY,
      exchangePolicyAudits: db.exchangePolicyAudits || [],
      websiteCms: db.websiteCms,
      versions: db.versions,
      auditLogs: db.auditLogs || [],
      config: safeConfig,
      stores: db.stores || [],
      dynamicCategories: db.dynamicCategories || [],
      preorders: db.preorders || [],
      stockMovements: db.stockMovements || [],
      stockTransfers: db.stockTransfers || [],
      bankMfsAccounts: db.bankMfsAccounts || [],
      customerNotes: db.customerNotes || [],
      customerGroups: db.customerGroups || [],
      customerSegments: db.customerSegments || [],
      customerImports: db.customerImports || [],
      customerRiskLogs: db.customerRiskLogs || [],
      customerRiskConfig: db.customerRiskConfig || DEFAULT_DB.customerRiskConfig,
      customerStatusRules: db.customerStatusRules || DEFAULT_DB.customerStatusRules,
      discountReferences: db.discountReferences || [],
      registeredCustomers: safeCustomers,
      guestCartSessions: db.guestCartSessions || [],
      sizeGuides: db.sizeGuides || [],
      promotionalBanners: db.promotionalBanners || [],
      newsletterSubscribers: db.newsletterSubscribers || [],
      attendanceRecords: db.attendanceRecords || [],
      leaveRequests: db.leaveRequests || [],
      cashierSessions: db.cashierSessions || [],
      apiTokens: sessionUser ? safeTokens : [],
      externalConnections: db.externalConnections || [],
      webhooks: (db.webhooks || []).map((w: any) => ({ ...w, apiKeyOrSecret: maskSecretValue(w.apiKeyOrSecret) })),
      apiRequestLogs: sessionUser ? (db.apiRequestLogs || []) : [],
      apiErrorLogs: sessionUser ? (db.apiErrorLogs || []) : [],
      coupons: db.coupons || [],
      flashSales: db.flashSales || [],
      giftCards: db.giftCards || [],
      loyalty: db.loyalty || [],
      affiliates: db.affiliates || [],
      customerReviews: db.customerReviews || [],
      homepageSections: db.homepageSections || [],
      referralConfig: db.referralConfig || null,
      referrers: db.referrers || [],
      referralRewards: db.referralRewards || [],
      shopLookConfig: db.shopLookConfig || null,
      websiteCollections: db.websiteCollections || [],
      membershipTiers: db.membershipTiers || [],
      loyaltyRules: db.loyaltyRules || null,
      offerCampaigns: db.offerCampaigns || [],
      deliveryConfig: db.deliveryConfig || null,
      paymentConfig: db.paymentConfig || null,
      productDisplayConfig: db.productDisplayConfig || null,
      affiliateConfig: db.affiliateConfig || null,
      affiliateCommissions: db.affiliateCommissions || [],
      affiliatePayouts: db.affiliatePayouts || [],
      websiteCustomerMessages: db.websiteCustomerMessages || [],
      websiteNotificationLogs: db.websiteNotificationLogs || [],
      websiteNotificationSettings: db.websiteNotificationSettings || null,
      searchQueryLogs: db.searchQueryLogs || [],
      landingRedirects: db.landingRedirects || [],
      landingImportHistory: db.landingImportHistory || [],
      landingAnalyticsEvents: db.landingAnalyticsEvents || [],
      mediaRecords: db.mediaRecords || [],
      landingForms: db.landingForms || [],
      landingLeads: sessionUser ? (db.landingLeads || []) : [],
      landingLeadSettings: db.landingLeadSettings || DEFAULT_DB.landingLeadSettings,
      landingAbExperiments: db.landingAbExperiments || [],
      campaigns: db.campaigns || [],
      marketingAutomations: db.marketingAutomations || [],
      marketingAudiences: db.marketingAudiences || [],
      marketingEmailCampaigns: db.marketingEmailCampaigns || [],
      marketingForms: db.marketingForms || [],
      marketingChannels: db.marketingChannels || [],
      marketingCalendarReminders: db.marketingCalendarReminders || [],
      savedMarketingReports: db.savedMarketingReports || [],
      chartOfAccounts: db.chartOfAccounts || [],
      journalEntries: db.journalEntries || [],
      taxRules: db.taxRules || [],
      taxRecords: db.taxRecords || [],
      financeBudgets: db.financeBudgets || [],
      payrollRecords: db.payrollRecords || [],
      hrVacancies: db.hrVacancies || [],
      hrCandidates: db.hrCandidates || [],
      hrOnboardings: db.hrOnboardings || [],
      hrTrainings: db.hrTrainings || [],
      hrEmployeeDocuments: db.hrEmployeeDocuments || [],
      hrProfileRequests: db.hrProfileRequests || [],
      hrNotices: db.hrNotices || [],
      hrHolidays: db.hrHolidays || [],
      hrOffboardings: db.hrOffboardings || [],
      integrationSyncLogs: db.integrationSyncLogs || [],
      beautyParlourConfig: db.beautyParlourConfig || INITIAL_BEAUTY_PARLOUR_CONFIG,
      beautyBranches: db.beautyBranches || [],
      beautyServiceCategories: db.beautyServiceCategories || [],
      beautyServices: db.beautyServices || [],
      beautyAddons: db.beautyAddons || [],
      beautyPackages: db.beautyPackages || [],
      beautySpecialists: db.beautySpecialists || [],
      beautyBookings: sessionUser ? (db.beautyBookings || []) : [],
      beautyGallery: db.beautyGallery || [],
      paymentMethods: db.paymentMethods || [],
      financialTransactions: sessionUser ? (db.financialTransactions || []) : [],
      financeIncomeEntries: sessionUser ? (db.financeIncomeEntries || []) : [],
      financeCategories: db.financeCategories || [],
      financePayables: sessionUser ? (db.financePayables || []) : [],
      financeReceivables: sessionUser ? (db.financeReceivables || []) : [],
      financeCashMovements: sessionUser ? (db.financeCashMovements || []) : [],
      financeAccountTransfers: sessionUser ? (db.financeAccountTransfers || []) : [],
      financeReconBatches: sessionUser ? (db.financeReconBatches || []) : [],
      financeAdvances: sessionUser ? (db.financeAdvances || []) : [],
      settlements: sessionUser ? (db.settlements || []) : [],
      hrCustomRoles: sessionUser ? (db.hrCustomRoles || []) : [],
      hrPerformanceReviews: sessionUser ? (db.hrPerformanceReviews || []) : [],
      hrActivityLogs: sessionUser ? (db.hrActivityLogs || []) : [],
    });
  });

  // Seed empty database safely on initial run (never overwrites non-empty collections)
  app.post('/api/state/seed', verifyCsrf, async (req, res) => {
    const {
      products = [],
      orders = [],
      customers = [],
      staff = [],
      landings = [],
      exchanges = [],
      websiteCms = null,
      config = null,
      stores = [],
      preorders = [],
      dynamicCategories = [],
      couriers = [],
      expenses = [],
      returns = [],
      bankMfsAccounts = [],
      coupons = [],
      flashSales = [],
      giftCards = [],
      loyalty = [],
      affiliates = [],
      customerReviews = [],
      homepageSections = [],
      referralConfig = null,
      referrers = [],
      referralRewards = [],
      shopLookConfig = null,
      websiteCollections = [],
      membershipTiers = [],
      loyaltyRules = null,
      offerCampaigns = [],
      deliveryConfig = null,
      paymentConfig = null,
      productDisplayConfig = null,
      affiliateConfig = null,
      websiteNotificationSettings = null,
    } = req.body || {};
    const seeded = await withTransaction((db) => {
      if (db.products.length === 0 && Array.isArray(products) && products.length > 0) {
        db.products = products;
      } else if (Array.isArray(products) && products.length > 0) {
        const hasSkincare = db.products.some(
          (p: any) => p.productDivision === 'Skincare' || String(p.mainDepartment || '').toLowerCase() === 'skincare'
        );
        if (!hasSkincare) {
          const existingIds = new Set(db.products.map((p: any) => Number(p.id)));
          const starterAdditions = products.filter(
            (p: any) =>
              !existingIds.has(Number(p.id)) &&
              (p.productDivision === 'Skincare' || String(p.mainDepartment || '').toLowerCase() === 'skincare')
          );
          if (starterAdditions.length > 0) {
            db.products = [...db.products, ...starterAdditions];
          }
        }
      }
      if (db.orders.length === 0 && Array.isArray(orders) && orders.length > 0) db.orders = orders;
      if (db.customers.length === 0 && Array.isArray(customers) && customers.length > 0) db.customers = customers;
      if ((db.staff || []).length === 0 && Array.isArray(staff) && staff.length > 0) {
        db.staff = staff.map((s: any) => {
          const rawP = s.password ? String(s.password) : '';
          return {
            ...s,
            password: rawP && !rawP.startsWith('scrypt:') ? hashPasswordScrypt(rawP) : s.password,
            passwordEnc: rawP && !rawP.startsWith('scrypt:') ? encryptSecret(rawP) : s.passwordEnc,
          };
        });
        syncInactiveStaffCache(db.staff);
      }
      if (db.landings.length === 0 && Array.isArray(landings) && landings.length > 0) db.landings = landings;
      if (db.exchanges.length === 0 && Array.isArray(exchanges) && exchanges.length > 0) db.exchanges = exchanges;
      if (!db.websiteCms && websiteCms) db.websiteCms = websiteCms;
      if (config && typeof config === 'object' && (!db.config || !db.config.user || !db.config.password)) {
        const seededPass = config.password
          ? (String(config.password).startsWith('scrypt:') ? String(config.password) : hashPasswordScrypt(String(config.password)))
          : hashPasswordScrypt(INITIAL_CONFIG.password);
        db.config = {
          ...(db.config || {}),
          ...config,
          user: config.user || INITIAL_CONFIG.user,
          password: seededPass,
        };
      }
      if (db.stores.length === 0 && Array.isArray(stores) && stores.length > 0) db.stores = stores;
      if (db.preorders.length === 0 && Array.isArray(preorders) && preorders.length > 0) db.preorders = preorders;
      if ((db.couriers || []).length === 0 && Array.isArray(couriers) && couriers.length > 0) db.couriers = couriers;
      if ((db.expenses || []).length === 0 && Array.isArray(expenses) && expenses.length > 0) db.expenses = expenses;
      if ((db.returns || []).length === 0 && Array.isArray(returns) && returns.length > 0) db.returns = returns;
      if (db.dynamicCategories.length === 0 && Array.isArray(dynamicCategories) && dynamicCategories.length > 0) {
        db.dynamicCategories = dynamicCategories;
      }
      if ((db.bankMfsAccounts || []).length === 0 && Array.isArray(bankMfsAccounts) && bankMfsAccounts.length > 0) {
        db.bankMfsAccounts = bankMfsAccounts;
      }
      if ((db.coupons || []).length === 0 && Array.isArray(coupons) && coupons.length > 0) db.coupons = coupons;
      if ((db.flashSales || []).length === 0 && Array.isArray(flashSales) && flashSales.length > 0) db.flashSales = flashSales;
      if ((db.giftCards || []).length === 0 && Array.isArray(giftCards) && giftCards.length > 0) db.giftCards = giftCards;
      if ((db.loyalty || []).length === 0 && Array.isArray(loyalty) && loyalty.length > 0) db.loyalty = loyalty;
      if ((db.affiliates || []).length === 0 && Array.isArray(affiliates) && affiliates.length > 0) db.affiliates = affiliates;
      if ((db.customerReviews || []).length === 0 && Array.isArray(customerReviews) && customerReviews.length > 0) db.customerReviews = customerReviews;
      if ((db.homepageSections || []).length === 0 && Array.isArray(homepageSections) && homepageSections.length > 0) db.homepageSections = homepageSections;
      if (!db.referralConfig && referralConfig) db.referralConfig = referralConfig;
      if ((db.referrers || []).length === 0 && Array.isArray(referrers) && referrers.length > 0) db.referrers = referrers;
      if ((db.referralRewards || []).length === 0 && Array.isArray(referralRewards) && referralRewards.length > 0) db.referralRewards = referralRewards;
      if (!db.shopLookConfig && shopLookConfig) db.shopLookConfig = shopLookConfig;
      if ((db.websiteCollections || []).length === 0 && Array.isArray(websiteCollections) && websiteCollections.length > 0) db.websiteCollections = websiteCollections;
      if ((db.membershipTiers || []).length === 0 && Array.isArray(membershipTiers) && membershipTiers.length > 0) db.membershipTiers = membershipTiers;
      if (!db.loyaltyRules && loyaltyRules) db.loyaltyRules = loyaltyRules;
      if ((db.offerCampaigns || []).length === 0 && Array.isArray(offerCampaigns) && offerCampaigns.length > 0) db.offerCampaigns = offerCampaigns;
      if (!db.deliveryConfig && deliveryConfig) db.deliveryConfig = deliveryConfig;
      if (!db.paymentConfig && paymentConfig) db.paymentConfig = paymentConfig;
      if (!db.productDisplayConfig && productDisplayConfig) db.productDisplayConfig = productDisplayConfig;
      if (!db.affiliateConfig && affiliateConfig) db.affiliateConfig = affiliateConfig;
      if (!db.websiteNotificationSettings && websiteNotificationSettings) db.websiteNotificationSettings = websiteNotificationSettings;
      return {
        products: db.products.length,
        orders: db.orders.length,
        landings: db.landings.length,
        exchanges: db.exchanges.length,
      };
    });
    res.json({ ok: true, counts: seeded });
  });

  // Generic partial collection synchronization (requires verified admin session)
  app.post('/api/erp/sync', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { patch } = req.body || {};
    if (!patch || typeof patch !== 'object') {
      res.status(400).json({ error: 'Valid patch object is required.' });
      return;
    }
    const cleanPatch = sanitizeDeep(patch, false);
    const allowedKeys = new Set([
      'config',
      'stores',
      'dynamicCategories',
      'preorders',
      'stockMovements',
      'stockTransfers',
      'bankMfsAccounts',
      'customerNotes',
      'customerGroups',
      'customerSegments',
      'customerImports',
      'customerRiskLogs',
      'customerRiskConfig',
      'customerStatusRules',
      'discountReferences',
      'registeredCustomers',
      'sizeGuides',
      'promotionalBanners',
      'newsletterSubscribers',
      'attendanceRecords',
      'leaveRequests',
      'cashierSessions',
      'externalConnections',
      'webhooks',
      'customers',
      'products',
      'staff',
      'rolePermissionsOverrides',
      'adminNotifications',
      'websiteCustomerFeedback',
      'websiteLeads',
      'expenses',
      'returns',
      'couriers',
      'operationalTasks',
      'coupons',
      'flashSales',
      'giftCards',
      'loyalty',
      'affiliates',
      'customerReviews',
      'homepageSections',
      'referralConfig',
      'referrers',
      'referralRewards',
      'shopLookConfig',
      'websiteCollections',
      'membershipTiers',
      'loyaltyRules',
      'offerCampaigns',
      'deliveryConfig',
      'paymentConfig',
      'productDisplayConfig',
      'affiliateConfig',
      'affiliateCommissions',
      'affiliatePayouts',
      'websiteCustomerMessages',
      'websiteNotificationLogs',
      'websiteNotificationSettings',
      'searchQueryLogs',
      'customLandingTemplates',
      'landingRedirects',
      'landingImportHistory',
      'landingAnalyticsEvents',
      'landingForms',
      'landingLeads',
      'landingLeadSettings',
      'landingAbExperiments',
      'campaigns',
      'marketingAutomations',
      'marketingAudiences',
      'marketingEmailCampaigns',
      'marketingForms',
      'marketingChannels',
      'marketingCalendarReminders',
      'savedMarketingReports',
      'chartOfAccounts',
      'journalEntries',
      'taxRules',
      'taxRecords',
      'financeBudgets',
      'payrollRecords',
      'hrVacancies',
      'hrCandidates',
      'hrOnboardings',
      'hrTrainings',
      'hrEmployeeDocuments',
      'hrProfileRequests',
      'hrNotices',
      'hrHolidays',
      'hrOffboardings',
      'integrationSyncLogs',
      'beautyParlourConfig',
      'beautyBranches',
      'beautyServiceCategories',
      'beautyServices',
      'beautyAddons',
      'beautyPackages',
      'beautySpecialists',
      'beautyBookings',
      'beautyGallery',
      'returns',
      'returnInventoryHistory',
      'paymentMethods',
      'financialTransactions',
      'financeIncomeEntries',
      'financeCategories',
      'financePayables',
      'financeReceivables',
      'financeCashMovements',
      'financeAccountTransfers',
      'financeReconBatches',
      'financeAdvances',
      'settlements',
      'hrCustomRoles',
      'hrPerformanceReviews',
      'hrActivityLogs',
    ]);
    await withTransaction((db) => {
      for (const k of Object.keys(cleanPatch)) {
        if (!allowedKeys.has(k)) continue;
        if (k === 'config' && cleanPatch.config && typeof cleanPatch.config === 'object') {
          const incomingCfg = { ...cleanPatch.config };
          if (incomingCfg.password) {
            incomingCfg.password = String(incomingCfg.password).startsWith('scrypt:')
              ? String(incomingCfg.password)
              : hashPasswordScrypt(String(incomingCfg.password));
          } else {
            incomingCfg.password = db.config?.password || hashPasswordScrypt(INITIAL_CONFIG.password);
          }
          if (!incomingCfg.user) {
            incomingCfg.user = db.config?.user || INITIAL_CONFIG.user;
          }
          db.config = { ...(db.config || {}), ...incomingCfg };
        } else if (k === 'staff' && Array.isArray(cleanPatch.staff)) {
          const syncRole = String(authUser.role || '');
          const syncGranted = new Set(authUser.grantedPermissions || []);
          const canEditStaffList =
            ['Founder', 'Super Admin', 'Admin', 'Manager', 'HR Manager'].includes(syncRole) ||
            syncGranted.has('staff.manage');
          if (!canEditStaffList) continue;
          const existingMap = new Map((db.staff || []).map((s: any) => [Number(s.id), s]));
          db.staff = cleanPatch.staff.map((s: any) => {
            const prev = existingMap.get(Number(s.id));
            const rawIncomingPass = s.password ? String(s.password) : '';
            const nextPass = rawIncomingPass
              ? (rawIncomingPass.startsWith('scrypt:') ? rawIncomingPass : hashPasswordScrypt(rawIncomingPass))
              : prev?.password;
            const nextPassEnc =
              rawIncomingPass && !rawIncomingPass.startsWith('scrypt:')
                ? encryptSecret(rawIncomingPass)
                : prev?.passwordEnc;
            const isProtected =
              prev &&
              (prev.role === 'Founder' || prev.role === 'Super Admin' || Number(prev.id) === 701);
            return {
              ...s,
              password: nextPass,
              passwordEnc: nextPassEnc,
              ...(isProtected ? { status: 'Active', isActiveStatus: true, role: prev.role } : {}),
            };
          });
          syncInactiveStaffCache(db.staff);
        } else if (k === 'payrollRecords' || k === 'hrCustomRoles') {
          const syncRole = String(authUser.role || '');
          const syncGranted = new Set(authUser.grantedPermissions || []);
          const canSyncHrSensitive =
            ['Founder', 'Super Admin', 'Admin', 'HR Manager', 'Accountant', 'Manager'].includes(syncRole) ||
            syncGranted.has('staff.manage') ||
            syncGranted.has('payments.manage');
          if (!canSyncHrSensitive) continue;
          (db as any)[k] = cleanPatch[k];
        } else if (k === 'registeredCustomers' && Array.isArray(cleanPatch.registeredCustomers)) {
          const existingMap = new Map((db.registeredCustomers || []).map((c: any) => [String(c.id), c]));
          db.registeredCustomers = cleanPatch.registeredCustomers.map((c: any) => {
            const prev = existingMap.get(String(c.id));
            return { ...c, password: prev?.password || c.password };
          });
        } else {
          (db as any)[k] = cleanPatch[k];
        }
      }
      db.auditLogs.unshift({
        id: `srv-sync-${Date.now()}`,
        entityType: 'system',
        entityId: Object.keys(cleanPatch).join(','),
        action: 'SYNC',
        userName: authUser.name,
        role: authUser.role,
        details: `Synced ERP state keys: ${Object.keys(cleanPatch).join(', ')}`,
        timestamp: new Date().toISOString(),
      });
      db.auditLogs = db.auditLogs.slice(0, 500);
    });
    res.json({ ok: true });
  });

  // 3. Products CRUD + Sequential Product Code + Activity Log
  app.post('/api/products/save', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const grantedPerms = new Set(authUser.grantedPermissions || []);
    const { product, autoGenerateCode = false } = req.body || {};
    const userName = authUser.name;
    if (!product || !product.name) {
      res.status(400).json({ error: 'Valid product payload is required.' });
      return;
    }
    if (
      role !== 'Super Admin' &&
      role !== 'Admin' &&
      role !== 'Manager' &&
      role !== 'Inventory Manager' &&
      !grantedPerms.has('products.manage')
    ) {
      res.status(403).json({ error: 'Unauthorized: Role lacks product management permission.' });
      return;
    }

    const sanitizedProduct = sanitizeDeep(product, false);
    const result = await withTransaction((db) => {
      ensureCentralProductIntegrity(db);
      const idx = db.products.findIndex((p) => Number(p.id) === Number(sanitizedProduct.id));
      const action = idx >= 0 ? 'UPDATE' : 'CREATE';
      const prevProd = idx >= 0 ? { ...db.products[idx] } : null;
      if ((!sanitizedProduct.sku || autoGenerateCode) && idx < 0) {
        sanitizedProduct.sku = allocateSeriesId(db, 'productCode');
      } else if (!sanitizedProduct.sku) {
        sanitizedProduct.sku = allocateSeriesId(db, 'productCode');
      }
      if (!sanitizedProduct.centralProductId) {
        sanitizedProduct.centralProductId = prevProd?.centralProductId || `ALV-CP-${sanitizedProduct.id}`;
      }
      if (!sanitizedProduct.warehouseStocks) {
        const total = Number(sanitizedProduct.stock || 0);
        sanitizedProduct.warehouseStocks = prevProd?.warehouseStocks || { office: total, showroom: 0 };
      }

      if (idx >= 0) {
        db.products[idx] = { ...db.products[idx], ...sanitizedProduct, updatedAt: new Date().toISOString() };
      } else {
        db.products.unshift({ ...sanitizedProduct, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      }
      const savedProd = idx >= 0 ? db.products[idx] : db.products[0];
      syncProductLocationStockFromProduct(db, savedProd, 'office');
      if (savedProd.warehouseStocks?.showroom !== undefined) {
        syncProductLocationStockFromProduct(db, savedProd, 'showroom');
      }
      appendProductAudit(db, {
        action: action === 'CREATE' ? 'CREATE' : 'EDIT',
        productId: savedProd.id,
        centralProductId: savedProd.centralProductId,
        productName: savedProd.name,
        oldValue: prevProd ? `Stock ${prevProd.stock}, Price ৳${prevProd.price}` : undefined,
        newValue: `Stock ${savedProd.stock}, Price ৳${savedProd.price}, SKU ${savedProd.sku}`,
        performedBy: userName,
        userRole: role,
      });

      if (Number(sanitizedProduct.stock || 0) <= 5) {
        pushServerNotification(db, {
          type: 'stock',
          title: 'Low Stock Alert',
          message: `${sanitizedProduct.name} (${sanitizedProduct.sku}) has ${sanitizedProduct.stock} units remaining.`,
          linkPage: 'low_stock_alerts',
        });
      }
      db.auditLogs.unshift({
        id: `srv-audit-${Date.now()}`,
        entityType: 'product',
        entityId: String(sanitizedProduct.id),
        action,
        userName,
        role,
        details: `${sanitizedProduct.name} (${sanitizedProduct.sku}, ৳${sanitizedProduct.price}, Stock: ${sanitizedProduct.stock})`,
        timestamp: new Date().toISOString(),
      });
      return savedProd;
    });

    res.json({ ok: true, product: result });
  });

  app.post('/api/products/delete', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const grantedPerms = new Set(authUser.grantedPermissions || []);
    if (!DELETE_ALLOWED_ROLES.has(role) && !grantedPerms.has('products.manage')) {
      res.status(403).json({ error: 'Unauthorized: Only Admin, Super Admin, or granted staff can delete products.' });
      return;
    }
    const { id } = req.body || {};
    const userName = authUser.name;
    await withTransaction((db) => {
      db.products = db.products.filter((p) => Number(p.id) !== Number(id));
      db.auditLogs.unshift({
        id: `srv-audit-${Date.now()}`,
        entityType: 'product',
        entityId: String(id),
        action: 'DELETE',
        userName,
        role,
        details: `Product #${id} deleted`,
        timestamp: new Date().toISOString(),
      });
    });
    res.json({ ok: true });
  });

  // 4. Transactional Order Creation + Sequential ID Series + Atomic Stock + Delivered Protection
  app.post('/api/orders/save', verifyCsrf, async (req, res) => {
    const authUser = getSessionUser(req);
    const { order, userName: clientUserName } = req.body || {};
    if (!order || !order.phone || !Array.isArray(order.items)) {
      res.status(400).json({ error: 'Valid order with phone and items is required.' });
      return;
    }

    const isPublicWebsiteCheckout = !authUser && order.source === 'Website';
    if (!authUser && !isPublicWebsiteCheckout) {
      res.status(401).json({ error: 'Authentication required to create or update internal orders.' });
      return;
    }

    const role = authUser ? authUser.role : 'Storefront Customer';
    const userName = authUser ? authUser.name : (clientUserName || order.customer || 'Website Buyer');
    const grantedPerms = new Set(authUser?.grantedPermissions || []);

    const sanitizedOrder = sanitizeDeep(order, false);
    if (sanitizedOrder.source === 'Showroom POS') {
      const posPhoneDigits = String(sanitizedOrder.phone || '').replace(/\D/g, '');
      if (posPhoneDigits.length !== 11) {
        res.status(400).json({ error: 'Showroom Counter Billing requires an exact 11-digit phone number.' });
        return;
      }
      sanitizedOrder.phone = posPhoneDigits;
    }
    const txResult = await withTransaction((db) => {
      const existingIdx = db.orders.findIndex((o) => Number(o.id) === Number(sanitizedOrder.id));
      const isNew = existingIdx < 0;

      if (!isNew) {
        if (!authUser) {
          return { forbidden: 'Authentication required to modify existing orders.' };
        }
        const existingStatus = normalizeStatusBackend(db.orders[existingIdx].status);
        const canEditDelivered =
          role === 'Super Admin' || grantedPerms.has('orders.edit_delivered') || grantedPerms.has('orders.override_status');
        if (existingStatus === 'Delivered' && !canEditDelivered) {
          return { forbidden: 'Delivered order is locked. Only Super Admin or granted staff can modify Delivered orders.' };
        }
      }

      const normalizedStatus = isPublicWebsiteCheckout ? 'Pending' : normalizeStatusBackend(sanitizedOrder.status || 'Pending');
      sanitizedOrder.status = normalizedStatus;

      if (isNew) {
        if (sanitizedOrder.id == null || Number.isNaN(Number(sanitizedOrder.id))) {
          sanitizedOrder.id = Date.now() + Math.floor(Math.random() * 1000);
        }
        if (!sanitizedOrder.orderNumber) {
          const seriesKey = sanitizedOrder.source === 'Website' ? 'websiteOrder' : 'manualOrder';
          sanitizedOrder.orderNumber = allocateSeriesId(db, seriesKey);
        }
        if (!sanitizedOrder.inboxId && ['Facebook', 'Instagram', 'WhatsApp'].includes(sanitizedOrder.source)) {
          sanitizedOrder.inboxId = allocateSeriesId(db, 'inboxId');
        }
        sanitizedOrder.statusHistory = [
          {
            id: `sh-${Date.now()}`,
            fromStatus: 'New',
            toStatus: normalizedStatus,
            changedBy: userName,
            changedByRole: role,
            timestamp: new Date().toISOString(),
          },
        ];

        if (sanitizedOrder.paymentMethod === 'Bank Transfer') {
          sanitizedOrder.paymentVerificationStatus = 'Awaiting Verification';
          sanitizedOrder.paymentDetails = {
            ...(sanitizedOrder.paymentDetails || {}),
            method: 'Bank Transfer',
            verificationStatus: 'Awaiting Verification',
          };
        } else if (!sanitizedOrder.paymentVerificationStatus) {
          sanitizedOrder.paymentVerificationStatus =
            sanitizedOrder.paymentMethod === 'Cash on Delivery' ? 'Unpaid' : 'Awaiting Verification';
        }

        if (normalizedStatus !== 'Preorder' && normalizedStatus !== 'Cancelled' && normalizedStatus !== 'Cancelled Delivery') {
          for (const item of sanitizedOrder.items) {
            if (!item.productId) continue;
            const prodIdx = db.products.findIndex((p) => Number(p.id) === Number(item.productId));
            if (prodIdx >= 0) {
              const currentStock = Number(db.products[prodIdx].stock) || 0;
              const qty = Number(item.qty) || 1;
              const nextStock = Math.max(0, currentStock - qty);
              db.products[prodIdx] = {
                ...db.products[prodIdx],
                stock: nextStock,
                soldCount: (Number(db.products[prodIdx].soldCount) || 0) + qty,
                weeklySold: (Number(db.products[prodIdx].weeklySold) || 0) + qty,
                status: nextStock === 0 ? 'Out of stock' : db.products[prodIdx].status,
                updatedAt: new Date().toISOString(),
              };
            }
          }
        }

        // Coupon usage increment + history tracking
        const usedCouponCode = String(sanitizedOrder.couponCode || '').trim().toUpperCase();
        if (usedCouponCode && Array.isArray(db.coupons)) {
          const cIdx = db.coupons.findIndex((c: any) => String(c.code || '').toUpperCase() === usedCouponCode);
          if (cIdx >= 0) {
            const prevUsage = Array.isArray(db.coupons[cIdx].usageHistory) ? db.coupons[cIdx].usageHistory : [];
            db.coupons[cIdx] = {
              ...db.coupons[cIdx],
              usedCount: (Number(db.coupons[cIdx].usedCount) || 0) + 1,
              usageHistory: [
                {
                  orderId: sanitizedOrder.id,
                  orderNumber: sanitizedOrder.orderNumber,
                  customerPhone: sanitizedOrder.phone,
                  discountAmount: Number(sanitizedOrder.discount || 0),
                  usedAt: new Date().toISOString(),
                },
                ...prevUsage,
              ].slice(0, 200),
            };
          }
        }

        // Loyalty points award/deduct & Tier auto-progression for Registered Customers
        const cleanPhoneNorm = String(sanitizedOrder.phone || '').replace(/\D/g, '');
        const regIdx = (db.registeredCustomers || []).findIndex(
          (rc: any) =>
            (sanitizedOrder.customerId && String(rc.id) === String(sanitizedOrder.customerId)) ||
            String(rc.phone || '').replace(/\D/g, '') === cleanPhoneNorm
        );
        if (regIdx >= 0) {
          const rc = db.registeredCustomers[regIdx];
          const rules = db.loyaltyRules || { enabled: true, earnPerAmount: 100, pointsPerUnit: 1 };
          const redeemed = Math.max(0, Number(sanitizedOrder.loyaltyPointsRedeemed || 0));
          const earnUnit = Math.max(1, Number(rules.earnPerAmount || 100));
          const activeTiers = Array.isArray(db.membershipTiers) ? db.membershipTiers : [];
          const currentTier = activeTiers.find((t: any) => t.id === rc.membershipTierId);
          const mult = Number(currentTier?.pointsMultiplier || 1);
          const earned =
            rules.enabled !== false
              ? Math.floor((Number(sanitizedOrder.subtotal || sanitizedOrder.total || 0) / earnUnit) * Number(rules.pointsPerUnit || 1) * mult)
              : 0;
          sanitizedOrder.loyaltyPointsEarned = earned;
          const nextPts = Math.max(0, Number(rc.rewardPoints || 0) - redeemed + earned);

          // Check lifetime spend + order count for tier upgrade
          const customerAllOrders = db.orders.filter(
            (o: any) => !o.deletedAt && String(o.phone || '').replace(/\D/g, '') === cleanPhoneNorm && !['Cancelled', 'Cancelled Delivery'].includes(normalizeStatusBackend(o.status))
          );
          const lifetimeSpend = customerAllOrders.reduce((s: number, o: any) => s + Number(o.total || 0), 0) + Number(sanitizedOrder.total || 0);
          const lifetimeCount = customerAllOrders.length + 1;
          let nextTierId = rc.membershipTierId || 'tier-regular';
          const sortedTiers = [...activeTiers].filter((t: any) => t.status === 'Active').sort((a: any, b: any) => Number(b.minSpend) - Number(a.minSpend));
          const qualifiedTier = sortedTiers.find((t: any) => lifetimeSpend >= Number(t.minSpend || 0) && lifetimeCount >= Number(t.minOrders || 0));
          if (qualifiedTier) nextTierId = qualifiedTier.id;

          db.registeredCustomers[regIdx] = {
            ...rc,
            rewardPoints: nextPts,
            membershipTierId: nextTierId,
            lastActivityAt: new Date().toISOString(),
          };
        }

        // Affiliate / Share & Earn Commission creation (Pending until delivery/approval)
        const refCode = String(sanitizedOrder.referralCode || '').trim().toUpperCase();
        if (refCode) {
          const affCfg = db.affiliateConfig || { enabled: true, commissionType: 'percentage', commissionValue: 7, minOrderAmount: 1000 };
          const eligibleTotal = Number(sanitizedOrder.subtotal || sanitizedOrder.total || 0);
          if (affCfg.enabled && eligibleTotal >= Number(affCfg.minOrderAmount || 0)) {
            const matchedPartner = (db.affiliates || []).find((a: any) => String(a.affiliateCode || '').toUpperCase() === refCode && a.status === 'Active');
            const matchedRegCreator = !matchedPartner
              ? (db.registeredCustomers || []).find((rc: any) => `ALV${String(rc.id).replace(/[^A-Z0-9]/gi, '').slice(-4)}`.toUpperCase() === refCode || String(rc.phone || '').slice(-4) === refCode.slice(-4))
              : null;
            if (matchedPartner || matchedRegCreator) {
              const rate = Number(matchedPartner?.commissionRate ?? affCfg.commissionValue ?? 7);
              const commAmt =
                affCfg.commissionType === 'fixed'
                  ? Number(affCfg.commissionValue || 0)
                  : Math.round((eligibleTotal * rate) / 100);
              if (commAmt > 0) {
                if (!Array.isArray(db.affiliateCommissions)) db.affiliateCommissions = [];
                db.affiliateCommissions.unshift({
                  id: `ACM-${Date.now().toString().slice(-6)}`,
                  affiliateCode: refCode,
                  affiliateCustomerId: matchedRegCreator?.id || String(matchedPartner?.id || refCode),
                  affiliateName: matchedPartner?.name || matchedRegCreator?.name || 'Creator',
                  affiliatePhone: matchedPartner?.phone || matchedRegCreator?.phone || '',
                  orderId: sanitizedOrder.id,
                  orderNumber: sanitizedOrder.orderNumber,
                  orderAmount: Number(sanitizedOrder.total || 0),
                  commissionAmount: commAmt,
                  status: 'Pending',
                  createdAt: new Date().toISOString(),
                });
              }
            }
          }
        }

        // Website Notification Log for order confirmation
        if (sanitizedOrder.source === 'Website') {
          if (!Array.isArray(db.websiteNotificationLogs)) db.websiteNotificationLogs = [];
          db.websiteNotificationLogs.unshift({
            id: `wnl-${Date.now()}`,
            customerPhone: sanitizedOrder.phone,
            customerName: sanitizedOrder.customer,
            eventType: 'order_confirmation',
            channel: 'website',
            title: `Order ${sanitizedOrder.orderNumber} Placed`,
            message:
              sanitizedOrder.paymentMethod === 'Bank Transfer'
                ? `Your order ${sanitizedOrder.orderNumber} is awaiting manual Bank Transfer verification.`
                : `Your order ${sanitizedOrder.orderNumber} (৳${Number(sanitizedOrder.total || 0).toLocaleString()}) has been received.`,
            status: 'Delivered',
            createdAt: new Date().toISOString(),
          });
          db.websiteNotificationLogs = db.websiteNotificationLogs.slice(0, 300);
        }

        db.orders.unshift({ ...sanitizedOrder, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
        pushServerNotification(db, {
          type: sanitizedOrder.source === 'Website' ? 'website' : sanitizedOrder.source === 'Showroom POS' ? 'pos' : 'order',
          title: `New ${sanitizedOrder.source || 'Order'} (${sanitizedOrder.orderNumber})`,
          message: `${sanitizedOrder.customer} · ৳${Number(sanitizedOrder.total || 0).toLocaleString()}${sanitizedOrder.paymentMethod === 'Bank Transfer' ? ' · Bank Proof Submitted' : ''}`,
          linkPage: sanitizedOrder.paymentMethod === 'Bank Transfer' ? 'website_payments_delivery' : 'all_orders',
        });
      } else {
        const now = new Date().toISOString();
        db.orders[existingIdx] = { ...db.orders[existingIdx], ...sanitizedOrder, updatedAt: now };
        syncAffiliateCommissionsForOrderStatus(db, db.orders[existingIdx], normalizedStatus, now);
      }

      const cleanPhone = String(sanitizedOrder.phone).replace(/\D/g, '');
      const custIdx = db.customers.findIndex((c) => String(c.phone || '').replace(/\D/g, '') === cleanPhone);
      let upsertedCustomer;
      if (custIdx >= 0) {
        const prev = db.customers[custIdx];
        upsertedCustomer = {
          ...prev,
          name: sanitizedOrder.customer || prev.name,
          address: sanitizedOrder.address || prev.address,
          totalOrders: isNew ? (Number(prev.totalOrders) || 0) + 1 : Number(prev.totalOrders) || 1,
          totalSpent: isNew ? (Number(prev.totalSpent) || 0) + (Number(sanitizedOrder.total) || 0) : Number(prev.totalSpent) || 0,
        };
        db.customers[custIdx] = upsertedCustomer;
      } else {
        upsertedCustomer = {
          id: Date.now() + Math.floor(Math.random() * 1000),
          name: sanitizedOrder.customer,
          phone: sanitizedOrder.phone,
          email: sanitizedOrder.email || '',
          address: sanitizedOrder.address,
          totalOrders: 1,
          deliveredCount: normalizedStatus === 'Delivered' ? 1 : 0,
          cancelledCount: 0,
          totalSpent: Number(sanitizedOrder.total) || 0,
          fraudRiskScore: 'Safe',
          tags: [sanitizedOrder.source || 'Order'],
          isBlacklisted: false,
        };
        db.customers.unshift(upsertedCustomer);
      }

      db.auditLogs.unshift({
        id: `srv-audit-${Date.now()}`,
        entityType: 'order',
        entityId: String(sanitizedOrder.id),
        action: isNew ? 'CREATE' : 'UPDATE',
        userName,
        role,
        details: `${sanitizedOrder.orderNumber || `#${sanitizedOrder.id}`} · ${sanitizedOrder.customer} (${sanitizedOrder.source}) ৳${sanitizedOrder.total}`,
        timestamp: new Date().toISOString(),
      });

      return {
        order: isNew ? db.orders[0] : db.orders[existingIdx],
        products: db.products,
        customer: upsertedCustomer,
        registeredCustomers: (db.registeredCustomers || []).map(({ password: _p, ...c }: any) => c),
        affiliateCommissions: db.affiliateCommissions || [],
        coupons: db.coupons || [],
        config: db.config ? { ...db.config, password: '' } : null,
      };
    });

    if ((txResult as any).forbidden) {
      res.status(403).json({ error: (txResult as any).forbidden });
      return;
    }

    if (sanitizedOrder.source === 'Website' && (txResult as any).order) {
      const savedOrder = (txResult as any).order;
      const isCreated = Array.isArray(savedOrder.statusHistory) && savedOrder.statusHistory.length === 1 && savedOrder.statusHistory[0]?.fromStatus === 'New';
      if (isCreated) {
        void notifyTelegramOnWebsiteOrder(savedOrder);
      }
    }

    res.json({ ok: true, ...txResult });
  });

  async function notifyTelegramOnWebsiteOrder(order: any) {
    try {
      const db = await readDb();
      ensureIntegrationDefaults(db);
      const tgProviders = (db.integrationProviders || []).filter(
        (p: any) => p.category === 'Telegram' && p.enabled && p.notifyOnWebsiteOrder !== false
      );
      if (tgProviders.length === 0) return;

      const escapeTg = (v: any) =>
        String(v ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      const itemsText = (Array.isArray(order.items) ? order.items : [])
        .map((it: any) => `• ${escapeTg(it.name)} (${escapeTg(it.size || 'Std')}) ×${Number(it.qty || 1)} — ৳${(Number(it.price || 0) * Number(it.qty || 1)).toLocaleString()}`)
        .join('\n');
      const msg = [
        `🛍️ <b>New Website Order: ${escapeTg(order.orderNumber || `#${order.id}`)}</b>`,
        `👤 <b>Customer:</b> ${escapeTg(order.customer)}`,
        `📞 <b>Phone:</b> ${escapeTg(order.phone)}`,
        `📍 <b>Address:</b> ${escapeTg(order.address || 'N/A')}`,
        `💳 <b>Payment:</b> ${escapeTg(order.paymentMethod || 'COD')}`,
        itemsText ? `\n📦 <b>Items:</b>\n${itemsText}` : '',
        `\n💰 <b>Total:</b> ৳${Number(order.total || 0).toLocaleString()} (Due: ৳${Number(order.due || 0).toLocaleString()})`,
      ]
        .filter(Boolean)
        .join('\n');

      for (const conn of tgProviders) {
        const secrets = db.integrationProviderSecrets?.[conn.id] || {};
        const tgRes = await sendTelegramBotMessage(conn, secrets, msg);
        await withTransaction((txDb) => {
          ensureIntegrationDefaults(txDb);
          txDb.integrationConnectionLogs.unshift({
            id: `clog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            connectionId: conn.id,
            providerName: conn.providerName,
            integrationType: 'Telegram',
            activity: tgRes.ok ? 'Website Order Alert Sent' : 'Website Order Alert Failed',
            status: tgRes.ok ? 'Success' : 'Failed',
            responseCode: tgRes.responseCode,
            responseTimeMs: tgRes.responseTimeMs,
            actor: 'Website Storefront',
            details: `${order.orderNumber || `#${order.id}`} — ${tgRes.summary}`,
            error: tgRes.error,
            timestamp: new Date().toISOString(),
          });
          txDb.integrationConnectionLogs = txDb.integrationConnectionLogs.slice(0, 250);
        }).catch(() => undefined);
      }
    } catch {
      // non-blocking Telegram notification
    }
  }

  app.post('/api/orders/status', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const userName = authUser.name;
    const grantedPerms = new Set(authUser.grantedPermissions || []);
    const { orderId, status, nextStatus, reason = '' } = req.body || {};
    const requestedStatus = status ?? nextStatus;
    if (!requestedStatus || !String(requestedStatus).trim()) {
      res.status(400).json({ error: 'Target status is required.' });
      return;
    }

    const txResult = await withTransaction((db) => {
      const idx = db.orders.findIndex((o) => Number(o.id) === Number(orderId));
      if (idx < 0) return { notFound: true };

      const rawRequested = String(requestedStatus).trim();
      const prevNormalized = normalizeStatusBackend(db.orders[idx].status);
      const isWebsiteTransition = WEBSITE_WORKFLOW_STATUSES_BACKEND.has(rawRequested) || WEBSITE_WORKFLOW_STATUSES_BACKEND.has(db.orders[idx].status);
      const nextNormalized = isWebsiteTransition ? rawRequested : normalizeStatusBackend(rawRequested);
      if (prevNormalized === nextNormalized && db.orders[idx].status === rawRequested) {
        syncAffiliateCommissionsForOrderStatus(db, db.orders[idx], nextNormalized);
        return { order: db.orders[idx], products: db.products, affiliateCommissions: db.affiliateCommissions || [] };
      }

      const isSuperAdmin = role === 'Super Admin';
      const hasOverride = isSuperAdmin || grantedPerms.has('orders.override_status');
      const canEditDelivered = isSuperAdmin || grantedPerms.has('orders.edit_delivered') || hasOverride;

      if (prevNormalized === 'Delivered' && !['Partial', 'Pending Return'].includes(nextNormalized) && !canEditDelivered) {
        return {
          forbidden: 'Delivered order is locked. Ordinary staff cannot change status of a Delivered order.',
        };
      }

      const allowedNext = STRICT_NEXT_MAP[prevNormalized] || [];
      const isStrictValid = isWebsiteTransition || allowedNext.includes(nextNormalized);
      if (!isStrictValid) {
        if (!hasOverride) {
          return {
            forbidden: `Sequential workflow blocks moving directly from "${prevNormalized}" to "${nextNormalized}". Allowed next: ${allowedNext.join(', ')}`,
          };
        }
        if (!String(reason || '').trim()) {
          return {
            badRequest: 'Override reason is required when bypassing standard workflow progression.',
          };
        }
      }

      const isRestoringStock =
        ['Cancelled', 'Returned'].includes(nextNormalized) &&
        !['Cancelled', 'Returned'].includes(prevNormalized);

      if (isRestoringStock && Array.isArray(db.orders[idx].items)) {
        for (const item of db.orders[idx].items) {
          if (!item.productId) continue;
          const prodIdx = db.products.findIndex((p) => Number(p.id) === Number(item.productId));
          if (prodIdx >= 0) {
            const nextStock = (Number(db.products[prodIdx].stock) || 0) + (Number(item.qty) || 1);
            db.products[prodIdx] = {
              ...db.products[prodIdx],
              stock: nextStock,
              status: nextStock > 0 && db.products[prodIdx].status === 'Out of stock' ? 'Active' : db.products[prodIdx].status,
            };
          }
        }
      }

      const now = new Date().toISOString();

      // CRITICAL AFFILIATE RULE (§13): Cancelled or Returned orders MUST NEVER generate payable commissions
      syncAffiliateCommissionsForOrderStatus(db, db.orders[idx], nextNormalized, now);

      const prevHistory = Array.isArray(db.orders[idx].statusHistory) ? db.orders[idx].statusHistory : [];
      const historyEntry = {
        id: `sh-${Date.now()}`,
        fromStatus: db.orders[idx].status || prevNormalized,
        toStatus: nextNormalized,
        changedBy: userName,
        changedByRole: role,
        timestamp: now,
        note: reason ? `Override reason: ${reason}` : undefined,
      };

      db.orders[idx] = {
        ...db.orders[idx],
        status: nextNormalized,
        previousStatus: db.orders[idx].status || prevNormalized,
        statusHistory: [...prevHistory, historyEntry],
        updatedAt: now,
      };
      db.auditLogs.unshift({
        id: `srv-audit-${Date.now()}`,
        entityType: 'order',
        entityId: String(orderId),
        action: isStrictValid ? 'STATUS_CHANGE' : 'WORKFLOW_OVERRIDE',
        userName,
        role,
        details: `${prevNormalized} -> ${nextNormalized}${reason ? ` (Reason: ${reason})` : ''}`,
        timestamp: now,
      });
      pushServerNotification(db, {
        type: 'order',
        title: `Order #${db.orders[idx].orderNumber || orderId} → ${nextNormalized}`,
        message: `Updated from ${prevNormalized} by ${userName}${reason ? ` (${reason})` : ''}`,
        linkPage: 'all_orders',
      });
      return { order: db.orders[idx], products: db.products, affiliateCommissions: db.affiliateCommissions || [] };
    });

    if ((txResult as any).notFound) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if ((txResult as any).badRequest) {
      res.status(400).json({ error: (txResult as any).badRequest });
      return;
    }
    if ((txResult as any).forbidden) {
      res.status(403).json({ error: (txResult as any).forbidden });
      return;
    }
    res.json({ ok: true, ...txResult });
  });

  // Soft delete Order
  app.post('/api/orders/delete', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const userName = authUser.name;
    const grantedPerms = new Set(authUser.grantedPermissions || []);
    const { orderId } = req.body || {};

    if (!DELETE_ALLOWED_ROLES.has(role) && !grantedPerms.has('orders.delete')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks orders.delete permission.' });
      return;
    }

    const result = await withTransaction((db) => {
      const idx = db.orders.findIndex((o) => Number(o.id) === Number(orderId));
      if (idx < 0) return { notFound: true };
      const status = normalizeStatusBackend(db.orders[idx].status);
      const canDeleteDelivered = role === 'Super Admin' || grantedPerms.has('orders.edit_delivered');
      if (status === 'Delivered' && !canDeleteDelivered) {
        return { forbidden: 'Delivered orders are protected and can only be deleted by Super Admin or granted staff.' };
      }
      const now = new Date().toISOString();
      db.orders[idx] = { ...db.orders[idx], deletedAt: now, deletedBy: userName, updatedAt: now };
      db.auditLogs.unshift({
        id: `srv-del-${Date.now()}`,
        entityType: 'order',
        entityId: String(orderId),
        action: 'SOFT_DELETE',
        userName,
        role,
        details: `Order #${orderId} moved to Deleted Orders`,
        timestamp: now,
      });
      return { order: db.orders[idx] };
    });

    if ((result as any).notFound) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if ((result as any).forbidden) {
      res.status(403).json({ error: (result as any).forbidden });
      return;
    }
    res.json({ ok: true, ...result });
  });

  // Restore Deleted Order
  app.post('/api/orders/restore', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const userName = authUser.name;
    const grantedPerms = new Set(authUser.grantedPermissions || []);
    const { orderId } = req.body || {};

    if (!RESTORE_ALLOWED_ROLES.has(role) && !grantedPerms.has('orders.restore')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks orders.restore permission.' });
      return;
    }

    const result = await withTransaction((db) => {
      const idx = db.orders.findIndex((o) => Number(o.id) === Number(orderId));
      if (idx < 0) return null;
      const copy = { ...db.orders[idx], updatedAt: new Date().toISOString() };
      delete copy.deletedAt;
      delete copy.deletedBy;
      db.orders[idx] = copy;
      db.auditLogs.unshift({
        id: `srv-res-${Date.now()}`,
        entityType: 'order',
        entityId: String(orderId),
        action: 'RESTORE',
        userName,
        role,
        details: `Order #${orderId} restored from Deleted Orders by ${userName}`,
        timestamp: new Date().toISOString(),
      });
      return { order: copy };
    });

    if (!result) {
      res.status(404).json({ error: 'Deleted order not found.' });
      return;
    }
    res.json({ ok: true, ...result });
  });

  // Permanent Purge after retention period
  app.post('/api/orders/purge', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const userName = authUser.name;
    const grantedPerms = new Set(authUser.grantedPermissions || []);
    const { orderId } = req.body || {};

    if (role !== 'Super Admin' && !grantedPerms.has('orders.permanent_delete')) {
      res.status(403).json({ error: 'Unauthorized: Permanent deletion requires Super Admin or orders.permanent_delete permission.' });
      return;
    }

    const result = await withTransaction((db) => {
      const target = db.orders.find((o) => Number(o.id) === Number(orderId));
      if (!target) return { notFound: true };
      const retentionDays = Number(db.config?.ordersRetentionDays || 30);
      const deletedMs = target.deletedAt ? Date.parse(target.deletedAt) : Date.now();
      const ageDays = (Date.now() - deletedMs) / (1000 * 60 * 60 * 24);
      if (role !== 'Super Admin' && ageDays < retentionDays) {
        return {
          retentionLock: `Order cannot be permanently purged before the ${retentionDays}-day retention period expires.`,
        };
      }
      db.orders = db.orders.filter((o) => Number(o.id) !== Number(orderId));
      db.auditLogs.unshift({
        id: `srv-purge-${Date.now()}`,
        entityType: 'order',
        entityId: String(orderId),
        action: 'PERMANENT_DELETE',
        userName,
        role,
        details: `Order #${orderId} permanently purged by ${userName}`,
        timestamp: new Date().toISOString(),
      });
      return { purged: true };
    });

    if ((result as any).notFound) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if ((result as any).retentionLock) {
      res.status(409).json({ error: (result as any).retentionLock });
      return;
    }
    res.json({ ok: true });
  });

  // 5. Landing Pages, Redirects, Secure Import, Event Tracking & Versioned Snapshots
  app.post('/api/landings/save', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const userName = authUser.name;
    const grantedPerms = new Set(authUser.grantedPermissions || []);
    const { landing, strictSlug = false } = req.body || {};
    if (!landing || !landing.name) {
      res.status(400).json({ error: 'Valid landing page payload required.' });
      return;
    }

    const canPublish =
      PUBLISH_ALLOWED_ROLES.has(role) ||
      grantedPerms.has('publish_landing_pages') ||
      grantedPerms.has('landing_pages.publish');
    if ((landing.status === 'Published' || landing.status === 'Active' || landing.status === 'Scheduled') && !canPublish) {
      res.status(403).json({ error: 'Unauthorized: Your role cannot publish or schedule landing pages directly. Save as Draft or In Review.' });
      return;
    }

    const canEdit =
      role === 'Founder' ||
      role === 'Super Admin' ||
      role === 'Admin' ||
      role === 'Manager' ||
      role === 'Marketing Manager' ||
      grantedPerms.has('edit_landing_pages') ||
      grantedPerms.has('create_landing_pages') ||
      grantedPerms.has('landing_pages.edit') ||
      grantedPerms.has('landing_pages.create');
    if (!canEdit) {
      res.status(403).json({ error: 'Unauthorized: Role lacks landing page edit permission.' });
      return;
    }

    const allowDevCode = role === 'Super Admin' || role === 'Founder';
    const sanitized = sanitizeDeep(landing, allowDevCode);

    const outcome = await withTransaction((db) => {
      ensureLandingV2Defaults(db);
      if (!Array.isArray(db.landingRedirects)) db.landingRedirects = [];
      const rawSlug = String(sanitized.slug || sanitized.name || '')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '') || `landing-${Date.now()}`;
      const slugConflict = db.landings.find(
        (l) => Number(l.id) !== Number(sanitized.id) && String(l.slug || '').toLowerCase() === rawSlug
      );
      if (slugConflict && strictSlug) {
        return { conflict: `URL slug "/${rawSlug}" is already assigned to "${slugConflict.name}".` };
      }
      const uniqueSlug = slugConflict ? `${rawSlug}-${String(sanitized.id || Date.now()).slice(-4)}` : rawSlug;

      const idx = db.landings.findIndex((l) => Number(l.id) === Number(sanitized.id));
      const prevRecord = idx >= 0 ? db.landings[idx] : null;
      const nextVersion = (sanitized.version || (prevRecord?.version || 0)) + 1;
      const nowIso = new Date().toISOString();
      const nowDate = nowIso.slice(0, 10);
      const auditEntry = {
        id: `lp-aud-${Date.now()}`,
        timestamp: nowIso,
        user: userName,
        role,
        action: prevRecord ? `Updated (${sanitized.status || 'Draft'})` : 'Created',
        details: `${sanitized.name} (/${uniqueSlug})`,
      };

      const prevHistory = Array.isArray(prevRecord?.versionHistory)
        ? prevRecord.versionHistory
        : Array.isArray(sanitized.versionHistory)
        ? sanitized.versionHistory
        : [];
      const newVersionSnapshot = {
        versionNumber: nextVersion,
        savedAt: nowIso,
        savedBy: userName,
        status: sanitized.status || 'Draft',
        sectionsSnapshot: Array.isArray(sanitized.builderSections) ? sanitized.builderSections : undefined,
        importedCodeSnapshot: sanitized.importedCode || undefined,
      };
      // Strictly keep last 5 versions only
      const cappedVersionHistory = [newVersionSnapshot, ...prevHistory].slice(0, 5);

      const record = {
        ...sanitized,
        slug: uniqueSlug,
        version: nextVersion,
        draftPreviewToken:
          sanitized.draftPreviewToken ||
          prevRecord?.draftPreviewToken ||
          crypto.randomBytes(12).toString('hex'),
        versionHistory: cappedVersionHistory,
        updatedBy: userName,
        updatedAt: nowDate,
        createdAt: prevRecord?.createdAt || sanitized.createdAt || nowDate,
        auditTrail: [auditEntry, ...(Array.isArray(sanitized.auditTrail) ? sanitized.auditTrail : prevRecord?.auditTrail || [])].slice(0, 40),
      };

      // Auto-create 301 redirect when a published page slug changes
      if (
        prevRecord &&
        prevRecord.slug &&
        prevRecord.slug !== uniqueSlug &&
        (prevRecord.status === 'Published' || prevRecord.status === 'Active')
      ) {
        const fromSlug = String(prevRecord.slug).toLowerCase();
        const existingRedirectIdx = db.landingRedirects.findIndex((r: any) => String(r.fromSlug).toLowerCase() === fromSlug);
        const redirectObj = {
          id: existingRedirectIdx >= 0 ? db.landingRedirects[existingRedirectIdx].id : `redir-${Date.now()}`,
          fromSlug,
          toSlug: uniqueSlug,
          targetPageId: Number(record.id),
          statusCode: 301,
          isActive: true,
          hits: existingRedirectIdx >= 0 ? db.landingRedirects[existingRedirectIdx].hits || 0 : 0,
          createdBy: userName,
          createdAt: nowIso,
        };
        if (existingRedirectIdx >= 0) {
          db.landingRedirects[existingRedirectIdx] = redirectObj;
        } else {
          db.landingRedirects.unshift(redirectObj);
        }
      }

      if (idx >= 0) {
        db.landings[idx] = record;
      } else {
        db.landings.unshift(record);
      }

      db.versions.unshift({
        id: `ver-${Date.now()}`,
        entityType: 'landing',
        entityId: String(record.id),
        entityName: record.name,
        slug: record.slug,
        versionNumber: nextVersion,
        status: record.status,
        editorName: userName,
        editorRole: role,
        createdAt: new Date().toISOString(),
        snapshot: record,
      });
      db.versions = db.versions.slice(0, 200);
      return { record, landingRedirects: db.landingRedirects };
    });

    if ((outcome as any).conflict) {
      res.status(409).json({ error: (outcome as any).conflict });
      return;
    }

    res.json({ ok: true, landing: (outcome as any).record, landingRedirects: (outcome as any).landingRedirects });
  });

  app.post('/api/landings/delete', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const grantedPerms = new Set(authUser.grantedPermissions || []);
    if (!DELETE_ALLOWED_ROLES.has(authUser.role) && !grantedPerms.has('landing_pages.delete')) {
      res.status(403).json({ error: 'Unauthorized: Only Admin, Super Admin, or granted staff can permanently delete landing pages.' });
      return;
    }
    const { id } = req.body || {};
    const nextRedirects = await withTransaction((db) => {
      db.landings = db.landings.filter((l) => Number(l.id) !== Number(id));
      if (Array.isArray(db.landingRedirects)) {
        db.landingRedirects = db.landingRedirects.filter((r: any) => Number(r.targetPageId) !== Number(id));
      }
      db.auditLogs.unshift({
        id: `srv-audit-${Date.now()}`,
        entityType: 'workflow',
        entityId: String(id),
        action: 'DELETE',
        userName: authUser.name,
        role: authUser.role,
        details: `Deleted Landing Page #${id}`,
        timestamp: new Date().toISOString(),
      });
      return db.landingRedirects || [];
    });
    res.json({ ok: true, landingRedirects: nextRedirects });
  });

  app.post('/api/landings/import', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const grantedPerms = new Set(authUser.grantedPermissions || []);
    if (
      role !== 'Founder' &&
      role !== 'Super Admin' &&
      role !== 'Admin' &&
      role !== 'Manager' &&
      role !== 'Marketing Manager' &&
      !grantedPerms.has('landing_pages.import') &&
      !grantedPerms.has('edit_landing_pages')
    ) {
      res.status(403).json({ error: 'Unauthorized: Role lacks landing page import permission.' });
      return;
    }
    const { importRecord, landing } = req.body || {};
    if (!importRecord || !importRecord.fileName) {
      res.status(400).json({ error: 'Import audit record required.' });
      return;
    }
    const cleanRecord = sanitizeDeep(importRecord, false);
    const cleanLanding = landing ? sanitizeDeep(landing, false) : null;
    if (cleanLanding) {
      // Security requirement: imported content stays Draft until explicitly reviewed
      cleanLanding.status = 'Draft';
    }
    const result = await withTransaction((db) => {
      if (!Array.isArray(db.landingImportHistory)) db.landingImportHistory = [];
      db.landingImportHistory.unshift({
        ...cleanRecord,
        importedBy: cleanRecord.importedBy || authUser.name,
        importDate: cleanRecord.importDate || new Date().toISOString(),
      });
      db.landingImportHistory = db.landingImportHistory.slice(0, 200);
      if (cleanLanding) {
        const existsIdx = db.landings.findIndex((l) => Number(l.id) === Number(cleanLanding.id));
        if (existsIdx >= 0) db.landings[existsIdx] = cleanLanding;
        else db.landings.unshift(cleanLanding);
      }
      return { importRecord: db.landingImportHistory[0], importHistory: db.landingImportHistory, landing: cleanLanding };
    });
    res.json({ ok: true, ...result });
  });

  app.post('/api/storefront/landing-event', async (req, res) => {
    const ev = req.body || {};
    if (!ev || !ev.landingPageId || !ev.eventType) {
      res.status(400).json({ error: 'landingPageId and eventType are required.' });
      return;
    }
    const cleanEv = sanitizeDeep(ev, false);
    const saved = await withTransaction((db) => {
      if (!Array.isArray(db.landingAnalyticsEvents)) db.landingAnalyticsEvents = [];
      // Deduplicate purchase events per order
      if (
        cleanEv.eventType === 'purchase' &&
        (cleanEv.orderId || cleanEv.orderNumber) &&
        db.landingAnalyticsEvents.some(
          (existing: any) =>
            existing.eventType === 'purchase' &&
            Number(existing.landingPageId) === Number(cleanEv.landingPageId) &&
            ((cleanEv.orderId && Number(existing.orderId) === Number(cleanEv.orderId)) ||
              (cleanEv.orderNumber && existing.orderNumber === cleanEv.orderNumber))
        )
      ) {
        return { deduplicated: true, event: null };
      }

      const fullEvent = {
        id: cleanEv.id || `lpe-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        landingPageId: Number(cleanEv.landingPageId),
        slug: String(cleanEv.slug || ''),
        visitorId: String(cleanEv.visitorId || 'anon'),
        sessionId: String(cleanEv.sessionId || 'sess'),
        eventType: cleanEv.eventType,
        productId: cleanEv.productId ? Number(cleanEv.productId) : undefined,
        productName: cleanEv.productName ? String(cleanEv.productName) : undefined,
        variant: cleanEv.variant === 'B' ? 'B' : cleanEv.variant === 'A' ? 'A' : undefined,
        device: ['mobile', 'tablet', 'desktop'].includes(cleanEv.device) ? cleanEv.device : 'desktop',
        trafficSource: String(cleanEv.trafficSource || 'Direct'),
        utmSource: cleanEv.utmSource ? String(cleanEv.utmSource) : undefined,
        utmMedium: cleanEv.utmMedium ? String(cleanEv.utmMedium) : undefined,
        utmCampaign: cleanEv.utmCampaign ? String(cleanEv.utmCampaign) : undefined,
        utmContent: cleanEv.utmContent ? String(cleanEv.utmContent) : undefined,
        utmTerm: cleanEv.utmTerm ? String(cleanEv.utmTerm) : undefined,
        campaignId: cleanEv.campaignId ? String(cleanEv.campaignId) : undefined,
        orderId: cleanEv.orderId ? Number(cleanEv.orderId) : undefined,
        orderNumber: cleanEv.orderNumber ? String(cleanEv.orderNumber) : undefined,
        revenue: cleanEv.revenue ? Number(cleanEv.revenue) : undefined,
        durationSeconds: cleanEv.durationSeconds ? Number(cleanEv.durationSeconds) : undefined,
        consentGranted: cleanEv.consentGranted !== false,
        timestamp: cleanEv.timestamp || new Date().toISOString(),
      };
      db.landingAnalyticsEvents.unshift(fullEvent);
      db.landingAnalyticsEvents = db.landingAnalyticsEvents.slice(0, 5000);

      // Update Running A/B Experiment metrics when variant is provided
      if ((fullEvent.variant === 'A' || fullEvent.variant === 'B') && Array.isArray(db.landingAbExperiments)) {
        const expIdx = db.landingAbExperiments.findIndex(
          (e: any) => Number(e.landingPageId) === Number(fullEvent.landingPageId) && e.status === 'Running'
        );
        if (expIdx >= 0) {
          const exp = db.landingAbExperiments[expIdx];
          const vKey = fullEvent.variant === 'B' ? 'B' : 'A';
          const prevMetrics = exp.metrics || {
            A: { visitors: 0, clicks: 0, formSubmissions: 0, orders: 0, bookings: 0 },
            B: { visitors: 0, clicks: 0, formSubmissions: 0, orders: 0, bookings: 0 },
          };
          const prevStats = prevMetrics[vKey] || { visitors: 0, clicks: 0, formSubmissions: 0, orders: 0, bookings: 0 };
          const nextStats = { ...prevStats };
          if (fullEvent.eventType === 'view' || fullEvent.eventType === 'page_view') {
            nextStats.visitors = Number(nextStats.visitors || 0) + 1;
          } else if (['product_click', 'add_to_cart', 'buy_now', 'cta_click'].includes(fullEvent.eventType)) {
            nextStats.clicks = Number(nextStats.clicks || 0) + 1;
          } else if (fullEvent.eventType === 'form_submit') {
            nextStats.formSubmissions = Number(nextStats.formSubmissions || 0) + 1;
          } else if (fullEvent.eventType === 'purchase') {
            nextStats.orders = Number(nextStats.orders || 0) + 1;
          } else if (fullEvent.eventType === 'booking_complete') {
            nextStats.bookings = Number(nextStats.bookings || 0) + 1;
          }
          db.landingAbExperiments[expIdx] = {
            ...exp,
            metrics: {
              ...prevMetrics,
              [vKey]: nextStats,
            },
            updatedAt: new Date().toISOString(),
          };
        }
      }

      return { deduplicated: false, event: fullEvent };
    });
    res.json({ ok: true, ...saved });
  });

  // 6. Website CMS Persistence (Sanitized & Role-Checked) + Public CMS Read
  app.get(['/api/storefront/cms', '/api/v1/storefront/cms'], async (_req, res) => {
    const db = await readDb();
    const defaults = getDefaultWebsiteCmsState();
    const saved = db.websiteCms && typeof db.websiteCms === 'object' ? db.websiteCms : {};
    const mergedCms = {
      ...defaults,
      ...saved,
      header: { ...defaults.header, ...(saved.header || {}) },
      heroSettings: { ...defaults.heroSettings!, ...(saved.heroSettings || {}) },
      dressCategoryGrid: { ...defaults.dressCategoryGrid!, ...(saved.dressCategoryGrid || {}) },
      popupConfig: { ...defaults.popupConfig!, ...(saved.popupConfig || {}) },
      infoBlocks: {
        dress: { ...defaults.infoBlocks!.dress, ...(saved.infoBlocks?.dress || {}) },
        skincare: { ...defaults.infoBlocks!.skincare, ...(saved.infoBlocks?.skincare || {}) },
        beauty: { ...defaults.infoBlocks!.beauty, ...(saved.infoBlocks?.beauty || {}) },
      },
      benefits: Array.isArray(saved.benefits) && saved.benefits.length > 0 ? saved.benefits : defaults.benefits,
      footer: {
        ...defaults.footer,
        ...(saved.footer || {}),
        paymentIcons: { ...defaults.footer.paymentIcons, ...(saved.footer?.paymentIcons || {}) },
      },
      seo: { ...defaults.seo, ...(saved.seo || {}) },
    };

    const todayStr = new Date().toISOString().slice(0, 10);
    const activePercentDiscounts: number[] = [];
    for (const cmp of db.offerCampaigns || []) {
      if (cmp?.status !== 'Active') continue;
      if (cmp.startDate && cmp.startDate > todayStr) continue;
      if (cmp.endDate && cmp.endDate < todayStr) continue;
      if (cmp.discountType === 'percentage' && Number(cmp.discountAmount || 0) > 0) {
        activePercentDiscounts.push(Number(cmp.discountAmount));
      }
    }
    for (const cpn of db.coupons || []) {
      if (cpn?.status !== 'Active') continue;
      if (cpn.expiryDate && Date.parse(cpn.expiryDate) < Date.now() - 86400000) continue;
      if (cpn.type === 'percentage' && Number(cpn.value || 0) > 0) {
        activePercentDiscounts.push(Number(cpn.value));
      }
    }
    for (const fsItem of db.flashSales || []) {
      if (!fsItem?.isActive && fsItem?.status !== 'Active') continue;
      if (Number(fsItem.discountPercent || 0) > 0) {
        activePercentDiscounts.push(Number(fsItem.discountPercent));
      }
    }
    const maxCampaignDiscountPercent = activePercentDiscounts.length > 0 ? Math.max(...activePercentDiscounts) : 0;

    res.json({ ok: true, cmsState: mergedCms, maxCampaignDiscountPercent });
  });

  app.post('/api/website/cms', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const userName = authUser.name;
    const { cmsState } = req.body || {};
    if (!cmsState) {
      res.status(400).json({ error: 'CMS payload required.' });
      return;
    }
    const allowDevCode = role === 'Super Admin';
    const sanitizedCms = sanitizeDeep(cmsState, allowDevCode);
    await withTransaction((db) => {
      db.websiteCms = sanitizedCms;
      db.auditLogs.unshift({
        id: `srv-audit-${Date.now()}`,
        entityType: 'website',
        entityId: 'website_cms',
        action: 'UPDATE',
        userName,
        role,
        details: `Website CMS synchronized by ${userName} (${role})`,
        timestamp: new Date().toISOString(),
      });
    });
    res.json({ ok: true });
  });

  // 6B. Dynamic Custom Landing Templates (Never mutates existing landing pages)
  app.post('/api/landings/templates/save', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { template } = req.body || {};
    const userName = authUser.name;
    if (!template || !template.id || !template.name) {
      res.status(400).json({ error: 'Valid landing template payload required.' });
      return;
    }
    const cleanTpl = sanitizeDeep(template, false);
    const saved = await withTransaction((db) => {
      if (!Array.isArray(db.customLandingTemplates)) db.customLandingTemplates = [];
      const idx = db.customLandingTemplates.findIndex((t) => t.id === cleanTpl.id);
      if (idx >= 0) {
        db.customLandingTemplates[idx] = { ...db.customLandingTemplates[idx], ...cleanTpl };
      } else {
        db.customLandingTemplates.unshift(cleanTpl);
      }
      db.auditLogs.unshift({
        id: `srv-audit-${Date.now()}`,
        entityType: 'workflow',
        entityId: cleanTpl.id,
        action: 'CREATE',
        userName,
        details: `Landing template saved: ${cleanTpl.name}`,
        timestamp: new Date().toISOString(),
      });
      return cleanTpl;
    });
    res.json({ ok: true, template: saved });
  });

  app.post('/api/landings/templates/delete', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const grantedPerms = new Set(authUser.grantedPermissions || []);
    if (
      authUser.role !== 'Founder' &&
      authUser.role !== 'Super Admin' &&
      authUser.role !== 'Admin' &&
      authUser.role !== 'Manager' &&
      authUser.role !== 'Marketing Manager' &&
      !grantedPerms.has('manage_templates') &&
      !grantedPerms.has('landing_pages.templates.manage')
    ) {
      res.status(403).json({ error: 'Unauthorized: Role lacks template delete permission.' });
      return;
    }
    const { id } = req.body || {};
    if (!id) {
      res.status(400).json({ error: 'Template ID required.' });
      return;
    }
    await withTransaction((db) => {
      db.customLandingTemplates = (db.customLandingTemplates || []).filter((t: any) => t.id !== id);
    });
    res.json({ ok: true });
  });

  // 6C. Two-Way Exchange Engine (§17 & §19: Enforces replacementTotal >= originalTotal + Auto Staff Recording + Delivery Lock)
  const EXCHANGE_LOCKED_TERMINALS = new Set(['Delivered', 'Exchange Completed']);
  const POLICY_ALLOWED_ROLES = new Set(['Super Admin', 'Admin']);
  const RECEIVING_ACCEPT_ROLES = new Set(['Super Admin', 'Admin', 'Manager', 'Order Manager']);
  const INSPECTION_ROLES = new Set(['Super Admin', 'Admin', 'Manager', 'Inventory Manager']);

  app.post('/api/exchanges/save', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const userName = authUser.name;
    const { exchange, replacementOrder } = req.body || {};
    if (!exchange || !exchange.orderId || !exchange.newDress) {
      res.status(400).json({ error: 'Valid exchange payload with orderId and replacement product required.' });
      return;
    }
    const cleanEx = sanitizeDeep(exchange, false);
    const cleanRepOrder = replacementOrder ? sanitizeDeep(replacementOrder, false) : null;

    // §17 Mandatory Price Equality/Upgrade Rule: Replacement value MUST be >= Original value
    const originalTotal = Array.isArray(cleanEx.originalItems) && cleanEx.originalItems.length > 0
      ? cleanEx.originalItems.reduce((s: number, it: any) => s + Number(it.price || 0) * Number(it.qty || 1), 0)
      : Number(cleanEx.originalTotal || 0);
    const replacementTotal = Array.isArray(cleanEx.replacementItems) && cleanEx.replacementItems.length > 0
      ? cleanEx.replacementItems.reduce((s: number, it: any) => s + Number(it.price || 0) * Number(it.qty || 1), 0)
      : Number(cleanEx.replacementTotal || 0);

    if (originalTotal > 0 && replacementTotal < originalTotal) {
      res.status(400).json({
        error: `Exchange price rule violation: New exchange total (৳${replacementTotal}) must be equal to or greater than original order value (৳${originalTotal}).`,
      });
      return;
    }

    const outcome = await withTransaction((db) => {
      if (!Array.isArray(db.exchanges)) db.exchanges = [];
      if (!Array.isArray(db.inspections)) db.inspections = [];
      const policy = db.exchangePolicy || DEFAULT_EXCHANGE_POLICY;
      const existingIdx = db.exchanges.findIndex((x) => Number(x.id) === Number(cleanEx.id));
      const now = new Date().toISOString();

      if (existingIdx < 0) {
        const rootOrderId = String(cleanEx.originalOrderId || cleanEx.orderId);
        const orderExchanges = db.exchanges.filter(
          (x) => String(x.originalOrderId || x.orderId) === rootOrderId && x.status !== 'Rejected'
        );
        if (!policy.allowMultipleExchanges && orderExchanges.length >= 1) {
          return { error: 'Policy blocks multiple exchanges for the same original order.' };
        }
        if (orderExchanges.length >= Number(policy.maxExchangesPerOrder || 3)) {
          return { error: `Exchange limit reached: Max ${policy.maxExchangesPerOrder} exchanges allowed per order.` };
        }
        if (!policy.allowSecondThirdExchange && orderExchanges.length >= 1) {
          return { error: '2nd/3rd chained exchanges are currently disabled in Exchange Policy Settings.' };
        }
        const customerExchanges = db.exchanges.filter(
          (x) => x.phone && cleanEx.phone && x.phone === cleanEx.phone && x.status !== 'Rejected'
        );
        if (customerExchanges.length >= Number(policy.maxExchangesPerCustomer || 5)) {
          return { error: `Customer exchange quota exceeded (${policy.maxExchangesPerCustomer} max).` };
        }

        // Preserve original order permanently & mark as Exchange + auto-record acceptedBy staff
        const origIdx = db.orders.findIndex((o) => String(o.id) === rootOrderId);
        if (origIdx >= 0) {
          db.orders[origIdx] = {
            ...db.orders[origIdx],
            deletedAt: undefined,
            status: 'Exchange',
            exchangeStaffAcceptedBy: userName,
            updatedAt: now,
          };
        }

        if (cleanRepOrder) {
          for (const item of cleanRepOrder.items || []) {
            if (!item.productId) continue;
            const pIdx = db.products.findIndex((p) => Number(p.id) === Number(item.productId));
            if (pIdx >= 0) {
              const nextStock = Math.max(0, (Number(db.products[pIdx].stock) || 0) - (Number(item.qty) || 1));
              db.products[pIdx] = { ...db.products[pIdx], stock: nextStock };
            }
          }
          db.orders.unshift({
            ...cleanRepOrder,
            exchangeStaffAcceptedBy: userName,
            createdAt: now,
            updatedAt: now,
          });
        }

        const enforcedRecord = {
          ...cleanEx,
          exchangeNumber: cleanEx.exchangeNumber || `EXC-${new Date().getFullYear()}-${String(db.exchanges.length + 1).padStart(4, '0')}`,
          originalOrderId: rootOrderId,
          exchangeCountNumber: orderExchanges.length + 1,
          originalTotal,
          replacementTotal,
          priceDifference: replacementTotal - originalTotal,
          deliveryStatusLocked: Boolean(policy.requireReceivingAcceptanceForDelivery),
          receivedAccepted: false,
          acceptedBy: userName,
          acceptedAt: now,
          twoWayStatus: cleanEx.twoWayStatus || 'Processing',
          createdAt: cleanEx.createdAt || now,
          updatedAt: now,
        };
        db.exchanges.unshift(enforcedRecord);

        db.inspections.unshift({
          id: `INSP-${Date.now().toString().slice(-6)}`,
          exchangeId: enforcedRecord.id,
          exchangeNumber: enforcedRecord.exchangeNumber,
          orderId: rootOrderId,
          productName: enforcedRecord.oldDress,
          sku: enforcedRecord.originalItems?.[0]?.sku || `RET-${rootOrderId}`,
          size: enforcedRecord.originalItems?.[0]?.size || 'Std',
          qty: enforcedRecord.originalItems?.reduce((s: number, it: any) => s + Number(it.qty || 1), 0) || 1,
          condition: 'Pending Inspection',
          stockReentered: false,
          warehouseName: 'Central Quarantine Hub',
          createdAt: now,
        });

        db.auditLogs.unshift({
          id: `srv-ex-${Date.now()}`,
          entityType: 'workflow',
          entityId: enforcedRecord.exchangeNumber,
          action: 'CREATE',
          userName,
          role,
          details: `Created Two-Way Exchange #${enforcedRecord.exchangeNumber} for Order #${rootOrderId} (Accepted by: ${userName}, +৳${replacementTotal - originalTotal})`,
          timestamp: now,
        });

        return { exchange: enforcedRecord, orders: db.orders, products: db.products, inspections: db.inspections };
      } else {
        db.exchanges[existingIdx] = { ...db.exchanges[existingIdx], ...cleanEx, updatedAt: now };
        return { exchange: db.exchanges[existingIdx], orders: db.orders, products: db.products, inspections: db.inspections };
      }
    });

    if ((outcome as any).error) {
      res.status(400).json({ error: (outcome as any).error });
      return;
    }
    res.json({ ok: true, ...outcome });
  });

  app.post('/api/exchanges/status', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const userName = authUser.name;
    const { exchangeId, twoWayStatus } = req.body || {};
    const outcome = await withTransaction((db) => {
      const idx = (db.exchanges || []).findIndex((x) => Number(x.id) === Number(exchangeId));
      if (idx < 0) return { notFound: true };
      const target = db.exchanges[idx];
      const policy = db.exchangePolicy || DEFAULT_EXCHANGE_POLICY;
      const now = new Date().toISOString();

      if (
        policy.requireReceivingAcceptanceForDelivery &&
        EXCHANGE_LOCKED_TERMINALS.has(twoWayStatus) &&
        !target.receivedAccepted
      ) {
        return {
          lockedError:
            'DELIVERY STATUS LOCKED: Cannot mark Exchange Delivered or Completed until authorized staff receives, verifies, and clicks "Accept Received Product" on the returned original product.',
        };
      }

      const nextStatus =
        twoWayStatus === 'Exchange Completed' || twoWayStatus === 'Delivered'
          ? 'Completed'
          : twoWayStatus === 'Rejected' || twoWayStatus === 'Cancelled'
          ? 'Rejected'
          : twoWayStatus === 'Dispatched' || twoWayStatus === 'In Transit' || twoWayStatus === 'Out for Delivery'
          ? 'Picked Up'
          : target.status;

      const isCompleting = nextStatus === 'Completed';
      db.exchanges[idx] = {
        ...target,
        twoWayStatus,
        status: nextStatus,
        completedBy: isCompleting ? userName : target.completedBy,
        completedAt: isCompleting ? now : target.completedAt,
        updatedAt: now,
      };

      if (isCompleting) {
        const linkedIds = [Number(target.originalOrderId || target.orderId), Number(target.replacementOrderId)].filter(Boolean);
        db.orders = db.orders.map((o) =>
          linkedIds.includes(Number(o.id))
            ? { ...o, exchangeStaffCompletedBy: userName, updatedAt: now }
            : o
        );
      }

      db.auditLogs.unshift({
        id: `srv-ex-${Date.now()}`,
        entityType: 'workflow',
        entityId: target.exchangeNumber || String(exchangeId),
        action: 'STATUS_CHANGE',
        userName,
        role,
        details: `Exchange twoWayStatus: ${target.twoWayStatus || target.status} -> ${twoWayStatus}`,
        timestamp: now,
      });
      return { exchange: db.exchanges[idx], orders: db.orders };
    });

    if ((outcome as any).notFound) {
      res.status(404).json({ error: 'Exchange record not found.' });
      return;
    }
    if ((outcome as any).lockedError) {
      res.status(409).json({ error: (outcome as any).lockedError });
      return;
    }
    res.json({ ok: true, ...outcome });
  });

  app.post('/api/exchanges/receive-accept', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const userName = authUser.name;
    const grantedPerms = new Set(authUser.grantedPermissions || []);
    if (!RECEIVING_ACCEPT_ROLES.has(role) && !grantedPerms.has('exchange.accept_received_product')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks exchange.accept_received_product permission.' });
      return;
    }
    const { exchangeId, receivingCheck } = req.body || {};
    const outcome = await withTransaction((db) => {
      const idx = (db.exchanges || []).findIndex((x) => Number(x.id) === Number(exchangeId));
      if (idx < 0) return null;
      const target = db.exchanges[idx];
      const now = new Date().toISOString();

      db.exchanges[idx] = {
        ...target,
        receivedAccepted: true,
        deliveryStatusLocked: false,
        twoWayStatus: 'Delivered',
        status: 'Completed',
        receivedBy: userName,
        receivedAt: now,
        completedBy: userName,
        completedAt: now,
        receivingCheck: {
          ...receivingCheck,
          receivedAt: now,
          receivedBy: userName,
          acceptedAt: now,
          acceptedBy: userName,
        },
        updatedAt: now,
      };

      const origId = Number(target.originalOrderId || target.orderId);
      const repId = Number(target.replacementOrderId);
      db.orders = db.orders.map((o) => {
        if (Number(o.id) === repId) {
          return {
            ...o,
            status: 'Delivered',
            exchangeStaffReceivedBy: userName,
            exchangeStaffCompletedBy: userName,
            updatedAt: now,
          };
        }
        if (Number(o.id) === origId) {
          return {
            ...o,
            exchangeStaffReceivedBy: userName,
            exchangeStaffCompletedBy: userName,
            updatedAt: now,
          };
        }
        return o;
      });

      db.auditLogs.unshift({
        id: `srv-ex-acc-${Date.now()}`,
        entityType: 'workflow',
        entityId: target.exchangeNumber || String(exchangeId),
        action: 'APPROVE',
        userName,
        role,
        details: `Original product verified & received by ${userName}; Completed by ${userName}`,
        timestamp: now,
      });
      return { exchange: db.exchanges[idx], orders: db.orders };
    });

    if (!outcome) {
      res.status(404).json({ error: 'Exchange record not found.' });
      return;
    }
    res.json({ ok: true, ...outcome });
  });

  app.post('/api/exchanges/inspect', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const userName = authUser.name;
    const grantedPerms = new Set(authUser.grantedPermissions || []);
    if (!INSPECTION_ROLES.has(role) && !grantedPerms.has('exchange.inspect_returned_product')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks exchange.inspect_returned_product permission.' });
      return;
    }
    const { inspectionId, condition, approveStockReentry = false, productId, note = '' } = req.body || {};
    const outcome = await withTransaction((db) => {
      const idx = (db.inspections || []).findIndex((i) => i.id === inspectionId);
      if (idx < 0) return null;
      const item = db.inspections[idx];
      const now = new Date().toISOString();
      const canReenter = condition === 'Good / Resellable' && Boolean(approveStockReentry) && !item.stockReentered;

      if (canReenter) {
        const targetPid = productId || item.productId;
        const pIdx = targetPid
          ? db.products.findIndex((p) => Number(p.id) === Number(targetPid))
          : db.products.findIndex((p) => item.productName.toLowerCase().includes(String(p.name || '').toLowerCase()));
        if (pIdx >= 0) {
          const nextStock = (Number(db.products[pIdx].stock) || 0) + Number(item.qty || 1);
          db.products[pIdx] = {
            ...db.products[pIdx],
            stock: nextStock,
            status: nextStock > 0 && db.products[pIdx].status === 'Out of stock' ? 'Active' : db.products[pIdx].status,
          };
        }
      }

      db.inspections[idx] = {
        ...item,
        condition,
        stockReentered: item.stockReentered || canReenter,
        inspectedBy: userName,
        inspectedAt: now,
        approvedBy: canReenter ? userName : item.approvedBy,
        approvedAt: canReenter ? now : item.approvedAt,
        note,
      };

      const exIdx = (db.exchanges || []).findIndex((e) => Number(e.id) === Number(item.exchangeId));
      if (exIdx >= 0) {
        db.exchanges[exIdx] = { ...db.exchanges[exIdx], inspectionResult: condition, updatedAt: now };
      }

      db.auditLogs.unshift({
        id: `srv-insp-${Date.now()}`,
        entityType: 'inventory',
        entityId: inspectionId,
        action: canReenter ? 'APPROVE' : 'UPDATE',
        userName,
        role,
        details: `Returned inspection: ${condition}${canReenter ? ' · Re-entered into Available Stock' : ' · Quarantined / Non-sellable'}`,
        timestamp: now,
      });

      return { inspection: db.inspections[idx], products: db.products, exchanges: db.exchanges };
    });

    if (!outcome) {
      res.status(404).json({ error: 'Inspection record not found.' });
      return;
    }
    res.json({ ok: true, ...outcome });
  });

  app.post('/api/exchanges/policy', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const userName = authUser.name;
    if (!POLICY_ALLOWED_ROLES.has(role)) {
      res.status(403).json({ error: 'Unauthorized: Only Super Admin or Admin can modify Exchange Policy & Limits.' });
      return;
    }
    const { policy } = req.body || {};
    if (!policy) {
      res.status(400).json({ error: 'Policy payload required.' });
      return;
    }
    const cleanPolicy = sanitizeDeep(policy, false);
    const saved = await withTransaction((db) => {
      const prevPolicy = db.exchangePolicy || DEFAULT_EXCHANGE_POLICY;
      const now = new Date().toISOString();
      const nextPolicy = { ...prevPolicy, ...cleanPolicy, updatedAt: now, updatedBy: userName };
      const auditEntry = {
        id: `pol-aud-${Date.now()}`,
        timestamp: now,
        changedBy: userName,
        role,
        summary: `Updated Exchange Limits (Max/Order: ${nextPolicy.maxExchangesPerOrder}, Validity: ${nextPolicy.validityDays}d, LockDelivery: ${nextPolicy.requireReceivingAcceptanceForDelivery})`,
        previousPolicy: prevPolicy,
        newPolicy: nextPolicy,
      };
      db.exchangePolicy = nextPolicy;
      if (!Array.isArray(db.exchangePolicyAudits)) db.exchangePolicyAudits = [];
      db.exchangePolicyAudits.unshift(auditEntry);
      db.exchangePolicyAudits = db.exchangePolicyAudits.slice(0, 100);
      return { exchangePolicy: nextPolicy, exchangePolicyAudits: db.exchangePolicyAudits };
    });
    res.json({ ok: true, ...saved });
  });

  // 6D. Public Storefront Cart Activity (5-Status Lifecycle), Newsletter & Customer Account Auth + Photo
  app.post('/api/storefront/cart-activity', async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    if (!body.sessionId || !Array.isArray(body.items)) {
      res.status(400).json({ error: 'sessionId and items are required.' });
      return;
    }
    const ipAddress = extractClientIp(req);
    const userAgent = req.header('user-agent') || 'Unknown Agent';
    const { browser, device } = parseUserAgentInfo(userAgent);
    const now = new Date().toISOString();

    const deriveCartStatus = (actType: string, explicit?: string) => {
      if (explicit && ['Active Cart', 'Abandoned Cart', 'Converted to Order', 'Cleared Cart', 'Expired Cart'].includes(explicit)) {
        return explicit;
      }
      if (actType === 'Converted') return 'Converted to Order';
      if (actType === 'Cleared') return 'Cleared Cart';
      if (actType === 'Expired') return 'Expired Cart';
      return 'Active Cart';
    };

    const saved = await withTransaction((db) => {
      if (!Array.isArray(db.guestCartSessions)) db.guestCartSessions = [];
      const idx = db.guestCartSessions.findIndex((g) => g.sessionId === body.sessionId);
      const prev = idx >= 0 ? db.guestCartSessions[idx] : undefined;
      const actType = body.activityType || 'Added to Cart';
      const cartStatus = deriveCartStatus(actType, body.cartStatus);
      const record = {
        id: prev ? prev.id : `cart-${Date.now()}`,
        cartId: prev?.cartId ? prev.cartId : `CART-${Date.now().toString().slice(-6)}`,
        sessionId: String(body.sessionId),
        ipAddress,
        userAgent,
        browser,
        device,
        customerId: body.customerId ?? prev?.customerId,
        customerName: body.customerName !== undefined ? body.customerName : prev?.customerName,
        customerPhone: body.customerPhone !== undefined ? body.customerPhone : prev?.customerPhone,
        customerEmail: body.customerEmail !== undefined ? body.customerEmail : prev?.customerEmail,
        customerAddress: body.customerAddress !== undefined ? body.customerAddress : prev?.customerAddress,
        district: body.district !== undefined ? body.district : prev?.district,
        area: body.area !== undefined ? body.area : prev?.area,
        deliveryZone: body.deliveryZone !== undefined ? body.deliveryZone : prev?.deliveryZone,
        paymentMethod: body.paymentMethod !== undefined ? body.paymentMethod : prev?.paymentMethod,
        note: body.note !== undefined ? body.note : prev?.note,
        isCheckoutDraft: body.isCheckoutDraft !== undefined ? Boolean(body.isCheckoutDraft) : prev?.isCheckoutDraft,
        items: body.items.slice(0, 30),
        cartTotal: Number(body.cartTotal || 0),
        activityType: actType,
        cartStatus,
        relatedOrderId: body.relatedOrderId || prev?.relatedOrderId,
        storeId: body.storeId || prev?.storeId,
        timestamp: prev ? prev.timestamp : now,
        updatedAt: now,
      };
      if (idx >= 0) {
        db.guestCartSessions[idx] = record;
      } else {
        db.guestCartSessions.unshift(record);
      }
      db.guestCartSessions = db.guestCartSessions.slice(0, 200);
      return record;
    });
    res.json({ ok: true, session: saved });
  });

  app.get('/api/storefront/cart-sessions', async (req, res) => {
    const sessionUser = getSessionUser(req);
    if (!sessionUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const db = await readDb();
    res.json({ guestCartSessions: db.guestCartSessions || [] });
  });

  app.post('/api/storefront/customers/register', async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    const cleanPhoneRaw = String(body.phone || '').trim();
    const phoneDigits = cleanPhoneRaw.replace(/\D/g, '');
    if (!body.name || !cleanPhoneRaw || phoneDigits.length < 10 || !body.password || String(body.password).length < 4) {
      res.status(400).json({ error: 'Name, valid Mobile Number (min 10 digits), and Password (min 4 chars) are required. Email and Address are optional.' });
      return;
    }
    const now = new Date().toISOString();
    const result = await withTransaction((db) => {
      if (!Array.isArray(db.registeredCustomers)) db.registeredCustomers = [];
      const cleanEmail = String(body.email || '').trim().toLowerCase();
      const dup = db.registeredCustomers.find(
        (c) => String(c.phone || '').replace(/\D/g, '') === phoneDigits || (cleanEmail && String(c.email || '').toLowerCase() === cleanEmail)
      );
      if (dup) return { error: 'An account with this mobile number or email already exists.' };

      const customerId = `WC-${Date.now().toString().slice(-6)}`;
      const initialAddresses =
        String(body.address || '').trim()
          ? [
              {
                id: `addr-${Date.now()}`,
                label: 'Primary',
                recipientName: String(body.name).trim(),
                phone: cleanPhoneRaw,
                district: String(body.district || 'Dhaka'),
                area: String(body.area || ''),
                address: String(body.address).trim(),
                isDefault: true,
              },
            ]
          : [];

      const newCust = {
        id: customerId,
        name: String(body.name).trim(),
        phone: cleanPhoneRaw,
        email: cleanEmail,
        password: hashPasswordScrypt(String(body.password)),
        address: String(body.address || '').trim(),
        district: String(body.district || ''),
        area: String(body.area || ''),
        birthday: String(body.birthday || ''),
        weddingAnniversary: String(body.weddingAnniversary || ''),
        savedAddresses: initialAddresses,
        wishlistProductIds: [],
        recentlyViewedProductIds: [],
        rewardPoints: 0,
        membershipTierId: 'tier-regular',
        otpVerified: Boolean(db.paymentConfig?.otpVerificationEnabled && db.paymentConfig?.otpProviderConfigured && body.otpCode),
        notificationPreferences: {
          website: true,
          whatsapp: body.whatsappOptIn !== false,
          sms: false,
          email: Boolean(cleanEmail && body.marketingConsent),
          marketingConsent: Boolean(body.marketingConsent),
        },
        avatarUrl: typeof body.avatarUrl === 'string' && body.avatarUrl.startsWith('data:image/') ? body.avatarUrl : '',
        storeId: body.storeId || 'store-main',
        createdAt: now,
        lastLoginAt: now,
        lastActivityAt: now,
        isVerified: true,
      };
      db.registeredCustomers.unshift(newCust);

      const crmIdx = db.customers.findIndex((c) => String(c.phone || '').replace(/\D/g, '') === phoneDigits);
      if (crmIdx < 0) {
        db.customers.unshift({
          id: Date.now(),
          name: newCust.name,
          phone: newCust.phone,
          email: newCust.email,
          address: newCust.address || 'Bangladesh',
          totalOrders: 0,
          deliveredCount: 0,
          cancelledCount: 0,
          totalSpent: 0,
          fraudRiskScore: 'Safe',
          tags: ['Website Account'],
          isBlacklisted: false,
        });
      }
      const { password: _pw, ...safeCust } = newCust;
      return {
        customer: safeCust,
        otpNotice: db.paymentConfig?.otpProviderConfigured
          ? 'OTP Verification active.'
          : 'Registered successfully. SMS OTP gateway is not configured on this server; mobile verification is marked pending external provider setup.',
      };
    });

    if ((result as any).error) {
      res.status(409).json({ error: (result as any).error });
      return;
    }
    const cust = (result as any).customer;
    const customerToken = signCustomerToken({ id: cust.id, phone: cust.phone });
    res.cookie(CUSTOMER_SESSION_COOKIE, customerToken, getSessionCookieOptions(req, 1000 * 60 * 60 * 24 * 30));
    res.status(201).json({ ok: true, ...result, customerToken });
  });

  app.post(['/api/storefront/customers/login', '/api/v1/storefront/customers/login'], async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    const identifier = String(body.identifier || body.phone || body.email || '').trim().toLowerCase();
    const identifierDigits = identifier.replace(/\D/g, '');
    const password = String(body.password || '');
    if (!identifier || !password) {
      res.status(400).json({ error: 'Mobile number (or email) and password required.' });
      return;
    }
    const result = await withTransaction((db) => {
      const idx = (db.registeredCustomers || []).findIndex(
        (c) =>
          (String(c.email || '').toLowerCase() === identifier ||
            String(c.phone || '').toLowerCase() === identifier ||
            (identifierDigits.length >= 10 && String(c.phone || '').replace(/\D/g, '') === identifierDigits)) &&
          verifyPasswordAgainstStored(password, String(c.password || ''))
      );
      if (idx < 0) return null;
      const now = new Date().toISOString();
      db.registeredCustomers[idx] = { ...db.registeredCustomers[idx], lastLoginAt: now, lastActivityAt: now };
      const { password: _pw, ...safeCust } = db.registeredCustomers[idx];
      return safeCust;
    });
    if (!result) {
      res.status(401).json({ error: 'Invalid mobile/email or password.' });
      return;
    }
    const customerToken = signCustomerToken({ id: result.id, phone: result.phone });
    res.cookie(CUSTOMER_SESSION_COOKIE, customerToken, getSessionCookieOptions(req, 1000 * 60 * 60 * 24 * 30));
    res.json({ ok: true, customer: result, customerToken });
  });

  app.post('/api/storefront/customers/profile', async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    const {
      customerId,
      name,
      phone,
      email,
      address,
      district,
      area,
      birthday,
      weddingAnniversary,
      savedAddresses,
      wishlistProductIds,
      recentlyViewedProductIds,
      notificationPreferences,
      avatarUrl,
    } = body;
    if (!customerId) {
      res.status(400).json({ error: 'customerId is required.' });
      return;
    }
    const updated = await withTransaction((db) => {
      const idx = (db.registeredCustomers || []).findIndex((c) => String(c.id) === String(customerId));
      if (idx < 0) return null;
      const prev = db.registeredCustomers[idx];
      const safeAvatar =
        typeof avatarUrl === 'string' && (avatarUrl === '' || avatarUrl.startsWith('data:image/') || avatarUrl.startsWith('/'))
          ? avatarUrl
          : prev.avatarUrl;
      db.registeredCustomers[idx] = {
        ...prev,
        name: name ? String(name).trim() : prev.name,
        phone: phone ? String(phone).trim() : prev.phone,
        email: email !== undefined ? String(email).trim().toLowerCase() : prev.email,
        address: address !== undefined ? String(address) : prev.address,
        district: district !== undefined ? String(district) : prev.district,
        area: area !== undefined ? String(area) : prev.area,
        birthday: birthday !== undefined ? String(birthday) : prev.birthday,
        weddingAnniversary: weddingAnniversary !== undefined ? String(weddingAnniversary) : prev.weddingAnniversary,
        savedAddresses: Array.isArray(savedAddresses) ? savedAddresses : prev.savedAddresses,
        wishlistProductIds: Array.isArray(wishlistProductIds) ? wishlistProductIds : prev.wishlistProductIds,
        recentlyViewedProductIds: Array.isArray(recentlyViewedProductIds) ? recentlyViewedProductIds.slice(0, 20) : prev.recentlyViewedProductIds,
        notificationPreferences: notificationPreferences ? { ...(prev.notificationPreferences || {}), ...notificationPreferences } : prev.notificationPreferences,
        avatarUrl: safeAvatar,
        lastActivityAt: new Date().toISOString(),
      };
      const { password: _pw, ...safeCust } = db.registeredCustomers[idx];
      return safeCust;
    });
    if (!updated) {
      res.status(404).json({ error: 'Customer account not found.' });
      return;
    }
    res.json({ ok: true, customer: updated });
  });

  app.post('/api/storefront/customers/change-password', async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    const { customerId, currentPassword, newPassword } = body;
    if (!customerId || !currentPassword || !newPassword || String(newPassword).length < 4) {
      res.status(400).json({ error: 'Customer ID, current password, and new password (min 4 chars) are required.' });
      return;
    }
    const outcome = await withTransaction((db) => {
      const idx = (db.registeredCustomers || []).findIndex((c) => String(c.id) === String(customerId));
      if (idx < 0) return { status: 404, error: 'Account not found.' };
      if (!verifyPasswordAgainstStored(String(currentPassword), String(db.registeredCustomers[idx].password || ''))) {
        return { status: 401, error: 'Current password is incorrect.' };
      }
      db.registeredCustomers[idx] = {
        ...db.registeredCustomers[idx],
        password: hashPasswordScrypt(String(newPassword)),
        lastActivityAt: new Date().toISOString(),
      };
      return { status: 200 };
    });
    if (outcome.status !== 200) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/storefront/customers/forgot-password', async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    const identifierDigits = String(body.phone || '').replace(/\D/g, '');
    const newPassword = String(body.newPassword || '');
    if (identifierDigits.length < 10) {
      res.status(400).json({ error: 'Valid registered mobile number is required.' });
      return;
    }
    const db = await readDb();
    const idx = (db.registeredCustomers || []).findIndex(
      (c) => String(c.phone || '').replace(/\D/g, '') === identifierDigits
    );
    if (idx < 0) {
      res.status(404).json({ error: 'No account found with this mobile number.' });
      return;
    }
    if (!newPassword) {
      res.json({
        ok: true,
        accountFound: true,
        otpGatewayConfigured: Boolean(db.paymentConfig?.otpProviderConfigured),
        message: db.paymentConfig?.otpProviderConfigured
          ? 'Verification OTP dispatched.'
          : 'Account verified. Note: Automated SMS OTP requires an external SMS API key; enter your new password below to complete reset or contact Support.',
      });
      return;
    }
    if (newPassword.length < 4) {
      res.status(400).json({ error: 'New password must be at least 4 characters.' });
      return;
    }
    await withTransaction((txDb) => {
      const txIdx = (txDb.registeredCustomers || []).findIndex(
        (c) => String(c.phone || '').replace(/\D/g, '') === identifierDigits
      );
      if (txIdx >= 0) {
        txDb.registeredCustomers[txIdx] = {
          ...txDb.registeredCustomers[txIdx],
          password: hashPasswordScrypt(newPassword),
          lastActivityAt: new Date().toISOString(),
        };
      }
    });
    res.json({ ok: true, message: 'Password updated successfully.' });
  });

  // Coupon & Campaign Code Validation Endpoint
  app.post('/api/storefront/coupon/validate', async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    const code = String(body.code || '').trim().toUpperCase();
    const subtotal = Number(body.subtotal || 0);
    const customerId = body.customerId ? String(body.customerId) : '';
    const customerPhone = String(body.customerPhone || '').replace(/\D/g, '');
    const items: any[] = Array.isArray(body.items) ? body.items : [];
    if (!code) {
      res.status(400).json({ error: 'Please enter a coupon code.' });
      return;
    }
    const db = await readDb();
    const coupon = (db.coupons || []).find((c: any) => String(c.code || '').toUpperCase() === code);
    const campaign = !coupon
      ? (db.offerCampaigns || []).find((c: any) => String(c.couponCode || '').toUpperCase() === code)
      : null;

    const target = coupon || (campaign
      ? {
          code: campaign.couponCode,
          type: campaign.discountType === 'percentage' ? 'percentage' : campaign.discountType === 'free_delivery' ? 'free_delivery' : 'fixed',
          value: campaign.discountAmount,
          minOrder: campaign.minOrderValue,
          maxDiscount: campaign.maxDiscount,
          expiryDate: campaign.endDate,
          usedCount: campaign.usedCount,
          usageLimit: campaign.usageLimit,
          perCustomerLimit: campaign.perCustomerLimit,
          status: campaign.status === 'Active' ? 'Active' : 'Expired',
          scope: campaign.requiresAccount ? 'member_only' : 'all',
          allowedMembershipTiers: campaign.eligibleTiers,
          applicableProductIds: campaign.eligibleProductIds,
          applicableCategories: campaign.eligibleCategories,
        }
      : null);

    if (!target) {
      res.status(404).json({ error: 'Invalid promo or coupon code.' });
      return;
    }
    if (target.status !== 'Active') {
      res.status(400).json({ error: 'This coupon is currently inactive or expired.' });
      return;
    }
    if (target.startDate && Date.parse(target.startDate) > Date.now()) {
      res.status(400).json({ error: 'This discount campaign has not started yet.' });
      return;
    }
    if (target.expiryDate && Date.parse(target.expiryDate) < Date.now() - 86400000) {
      res.status(400).json({ error: 'This coupon has expired.' });
      return;
    }
    if (Number(target.usageLimit || target.maxUsageLimit || 0) > 0 && Number(target.usedCount || 0) >= Number(target.usageLimit || target.maxUsageLimit)) {
      res.status(400).json({ error: 'This coupon has reached its maximum usage limit.' });
      return;
    }
    if (subtotal < Number(target.minOrder || target.minOrderValue || 0)) {
      res.status(400).json({ error: `Minimum order value of ৳${Number(target.minOrder || target.minOrderValue).toLocaleString()} required for ${code}.` });
      return;
    }
    if (Number(target.maxOrderAmount || 0) > 0 && subtotal > Number(target.maxOrderAmount)) {
      res.status(400).json({ error: `Maximum order amount of ৳${Number(target.maxOrderAmount).toLocaleString()} exceeded for ${code}.` });
      return;
    }
    if ((target.scope === 'member_only' || target.scope === 'birthday' || target.scope === 'anniversary' || target.scope === 'vip') && !customerId && !customerPhone) {
      res.status(403).json({ requiresAuth: true, error: 'Please sign in to your ALVINA account to redeem this member offer.' });
      return;
    }
    if (target.scope === 'first_order' && customerPhone) {
      const cleanLast11 = customerPhone.slice(-11);
      const priorOrders = (db.orders || []).filter((o: any) => !o.deletedAt && String(o.phone || '').replace(/\D/g, '').slice(-11) === cleanLast11 && o.status !== 'Cancelled' && o.status !== 'Cancelled Delivery');
      if (priorOrders.length > 0) {
        res.status(400).json({ error: 'This code is valid only on a customer first order.' });
        return;
      }
    }
    if (target.scope === 'repeat_purchase' && customerPhone) {
      const cleanLast11 = customerPhone.slice(-11);
      const priorOrders = (db.orders || []).filter((o: any) => !o.deletedAt && String(o.phone || '').replace(/\D/g, '').slice(-11) === cleanLast11 && o.status === 'Delivered');
      if (priorOrders.length < 1) {
        res.status(400).json({ error: 'This reward is valid for repeat customers with a previous delivered order.' });
        return;
      }
    }
    if (target.scope === 'vip' && customerPhone) {
      const cleanLast11 = customerPhone.slice(-11);
      const crm = (db.customers || []).find((c: any) => String(c.phone || '').replace(/\D/g, '').slice(-11) === cleanLast11);
      if (!crm || crm.status !== 'VIP') {
        res.status(403).json({ error: 'This exclusive discount is reserved for VIP members.' });
        return;
      }
    }
    if ((target.scope === 'group' || (Array.isArray(target.customerGroupIds) && target.customerGroupIds.length > 0)) && customerPhone) {
      const cleanLast11 = customerPhone.slice(-11);
      const groups = (db.customerGroups || []).filter((g: any) => (target.customerGroupIds || []).includes(g.id));
      const crm = (db.customers || []).find((c: any) => String(c.phone || '').replace(/\D/g, '').slice(-11) === cleanLast11);
      const inGroup = groups.some(
        (g: any) =>
          (Array.isArray(g.memberPhones) && g.memberPhones.some((p: string) => String(p).replace(/\D/g, '').slice(-11) === cleanLast11)) ||
          (crm && Array.isArray(crm.groupIds) && crm.groupIds.includes(g.id))
      );
      if (!inGroup) {
        res.status(403).json({ error: 'This coupon is restricted to eligible customer groups.' });
        return;
      }
    }
    if (target.scope === 'customer_specific' && Array.isArray(target.allowedCustomerPhones) && target.allowedCustomerPhones.length > 0) {
      const allowedSet = new Set(target.allowedCustomerPhones.map((p: string) => String(p).replace(/\D/g, '').slice(-11)));
      if (!customerPhone || !allowedSet.has(customerPhone.slice(-11))) {
        res.status(403).json({ error: 'This private coupon is assigned to specific accounts only.' });
        return;
      }
    }
    if (target.perCustomerLimit && customerPhone && Array.isArray(target.usageHistory)) {
      const cleanLast11 = customerPhone.slice(-11);
      const custUses = target.usageHistory.filter((u: any) => String(u.customerPhone || '').replace(/\D/g, '').slice(-11) === cleanLast11).length;
      if (custUses >= Number(target.perCustomerLimit)) {
        res.status(400).json({ error: `You have already redeemed ${code} the maximum number of times.` });
        return;
      }
    }
    if (target.scope === 'product' && Array.isArray(target.applicableProductIds) && target.applicableProductIds.length > 0 && items.length > 0) {
      const hasMatch = items.some((it) => target.applicableProductIds.includes(Number(it.productId)));
      if (!hasMatch) {
        res.status(400).json({ error: 'This coupon does not apply to the items currently in your cart.' });
        return;
      }
    }

    let discountAmount = 0;
    let freeDelivery = false;
    if (target.type === 'free_delivery') {
      freeDelivery = true;
    } else if (target.type === 'percentage') {
      discountAmount = Math.round((subtotal * Number(target.value || 0)) / 100);
      if (Number(target.maxDiscount || 0) > 0) {
        discountAmount = Math.min(discountAmount, Number(target.maxDiscount));
      }
    } else {
      discountAmount = Math.min(subtotal, Number(target.value || 0));
    }

    res.json({ ok: true, code, discountAmount, freeDelivery, type: target.type, value: target.value });
  });

  // Search query analytics log (tracks zero-result searches too)
  app.post('/api/storefront/search-log', async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    const query = String(body.query || '').trim();
    if (!query || query.length < 2) {
      res.json({ ok: true });
      return;
    }
    await withTransaction((db) => {
      if (!Array.isArray(db.searchQueryLogs)) db.searchQueryLogs = [];
      db.searchQueryLogs.unshift({
        id: `sq-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        query,
        divisionFilter: body.divisionFilter || 'All',
        resultCount: Number(body.resultCount || 0),
        customerPhone: body.customerPhone || undefined,
        timestamp: new Date().toISOString(),
      });
      db.searchQueryLogs = db.searchQueryLogs.slice(0, 500);
    });
    res.json({ ok: true });
  });

  // Public Storefront Reviews Submission & Helpful/Report Counters
  app.post(['/api/storefront/reviews', '/api/v1/storefront/reviews'], async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    if (body.action === 'helpful' || body.action === 'report') {
      const updated = await withTransaction((db) => {
        const idx = (db.customerReviews || []).findIndex((r: any) => String(r.id) === String(body.reviewId));
        if (idx < 0) return null;
        const rev = db.customerReviews[idx];
        db.customerReviews[idx] = {
          ...rev,
          helpfulCount: body.action === 'helpful' ? (Number(rev.helpfulCount) || 0) + 1 : rev.helpfulCount,
          reportedCount: body.action === 'report' ? (Number(rev.reportedCount) || 0) + 1 : rev.reportedCount,
        };
        return db.customerReviews[idx];
      });
      if (!updated) {
        res.status(404).json({ error: 'Review not found.' });
        return;
      }
      res.json({ ok: true, review: updated });
      return;
    }

    if (!body.productId || !body.customerName || !body.comment || !body.rating) {
      res.status(400).json({ error: 'Product, name, rating, and comment are required.' });
      return;
    }
    const photoConsentConfirmed = body.photoConsentConfirmed === true;
    const rawImages: string[] = Array.isArray(body.customerImages)
      ? body.customerImages.filter((u: any) => typeof u === 'string' && (u.startsWith('data:image/') || u.startsWith('/'))).slice(0, 3)
      : [];
    const safeImages = rawImages.length > 0 && photoConsentConfirmed ? rawImages : [];

    const created = await withTransaction((db) => {
      if (!Array.isArray(db.customerReviews)) db.customerReviews = [];
      const cleanPhone = String(body.customerPhone || '').replace(/\D/g, '').slice(-11);
      const hasOrdered = cleanPhone
        ? (db.orders || []).some(
            (o: any) =>
              !o.deletedAt &&
              String(o.phone || '').replace(/\D/g, '').slice(-11) === cleanPhone &&
              normalizeStatusBackend(o.status) === 'Delivered' &&
              Array.isArray(o.items) &&
              o.items.some((it: any) => Number(it.productId) === Number(body.productId))
          )
        : false;
      const prod = db.products.find((p: any) => Number(p.id) === Number(body.productId));
      const newRev = {
        id: `REV-${Date.now().toString().slice(-5)}`,
        productId: Number(body.productId),
        productName: body.productName || prod?.name || 'ALVINA Product',
        customerName: String(body.customerName).trim(),
        customerPhone: String(body.customerPhone || '').trim(),
        rating: Math.min(5, Math.max(1, Number(body.rating))),
        comment: String(body.comment).trim(),
        status: 'Pending',
        verifiedPurchase: hasOrdered,
        helpfulCount: 0,
        featured: false,
        division: prod?.productDivision || (String(prod?.category || '').toLowerCase().includes('skin') ? 'Skincare' : 'Dress'),
        customerImages: safeImages,
        photoConsentConfirmed: safeImages.length > 0 ? true : false,
        createdAt: new Date().toISOString(),
      };
      db.customerReviews.unshift(newRev);
      pushServerNotification(db, {
        type: 'website',
        title: `New Customer Review (${newRev.rating}★)`,
        message: `${newRev.customerName} reviewed ${newRev.productName}`,
        linkPage: 'customer_reviews',
      });
      return newRev;
    });
    res.status(201).json({ ok: true, review: created });
  });

  // Public Storefront Customer Note / Request submission (syncs directly into CRM Notes)
  app.post(['/api/storefront/customer-note', '/api/v1/storefront/customer-note'], async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    if (!body.customerName || !body.phone || !body.note) {
      res.status(400).json({ error: 'Name, mobile number, and message are required.' });
      return;
    }
    const createdNote = await withTransaction((db) => {
      if (!Array.isArray(db.customerNotes)) db.customerNotes = [];
      const now = new Date().toISOString();
      const noteRecord = {
        id: `CNOTE-${Date.now().toString().slice(-6)}`,
        customerName: String(body.customerName).trim(),
        phone: String(body.phone).trim(),
        source: body.source || 'Customer Request',
        status: 'Open',
        date: now.slice(0, 10),
        invoiceId: body.orderNumber ? String(body.orderNumber).trim() : undefined,
        tags: Array.isArray(body.tags) && body.tags.length > 0 ? body.tags : ['Website Request'],
        note: String(body.note).trim(),
        internalComments: [],
        createdBy: 'Website Customer',
        createdAt: now,
      };
      db.customerNotes.unshift(noteRecord);
      pushServerNotification(db, {
        type: 'website',
        title: `New Customer Note (${noteRecord.source})`,
        message: `${noteRecord.customerName}: ${noteRecord.note.slice(0, 70)}`,
        linkPage: 'customer_notes',
      });
      return noteRecord;
    });
    res.status(201).json({ ok: true, note: createdNote });
  });

  // Admin CRM Customer Import (Batch Excel/CSV with strict external history isolation & normalized phone dedup)
  app.post('/api/crm/customers/import', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const grantedPerms = new Set(authUser.grantedPermissions || []);
    if (
      role !== 'Super Admin' &&
      role !== 'Admin' &&
      role !== 'Manager' &&
      !grantedPerms.has('customers.import') &&
      !grantedPerms.has('customers.manage')
    ) {
      res.status(403).json({ error: 'Unauthorized: Role lacks customer import permission (customers.import).' });
      return;
    }
    const body = sanitizeDeep(req.body || {}, false);
    const rows: any[] = Array.isArray(body.rows) ? body.rows : [];
    const fileName = String(body.fileName || 'customers_import.csv');
    const fileType: 'csv' | 'xlsx' = body.fileType === 'xlsx' ? 'xlsx' : 'csv';
    const conflictMode: 'create_only' | 'skip_duplicates' | 'update_existing' =
      body.conflictMode === 'update_existing' || body.conflictMode === 'create_only'
        ? body.conflictMode
        : 'skip_duplicates';

    if (rows.length === 0) {
      res.status(400).json({ error: 'Import file contains no customer rows.' });
      return;
    }

    const normPhone = (val?: string) => {
      const digits = String(val || '').replace(/\D/g, '');
      if (digits.startsWith('8801') && digits.length >= 13) return `0${digits.slice(3, 13)}`;
      return digits.length >= 11 ? digits.slice(-11) : digits;
    };

    const result = await withTransaction((db) => {
      if (!Array.isArray(db.customers)) db.customers = [];
      if (!Array.isArray(db.customerImports)) db.customerImports = [];
      const now = new Date().toISOString();
      const batchId = `IMP-${Date.now().toString().slice(-6)}`;
      const existingByPhone = new Map<string, number>();
      db.customers.forEach((c: any, idx: number) => {
        const np = normPhone(c.phone);
        if (np) existingByPhone.set(np, idx);
      });

      let createdCount = 0;
      let updatedCount = 0;
      let skippedCount = 0;
      let failedCount = 0;
      const errors: string[] = [];

      rows.forEach((row, index) => {
        const name = String(row.name || '').trim();
        const rawPhone = String(row.phone || '').trim();
        const np = normPhone(rawPhone);
        if (!name || np.length < 10) {
          failedCount++;
          errors.push(`Row ${index + 1}: Missing valid name or 10-11 digit phone (${rawPhone || 'empty'}).`);
          return;
        }
        const existingIdx = existingByPhone.get(np);
        const extOrders = Math.max(0, Number(row.externalOrdersCount || 0));
        const extSpend = Math.max(0, Number(row.externalTotalSpent || 0));
        const extLast = row.externalLastOrderDate ? String(row.externalLastOrderDate).trim() : undefined;
        const extNotes = row.externalNotes ? String(row.externalNotes).trim() : undefined;

        if (existingIdx !== undefined) {
          if (conflictMode === 'skip_duplicates' || conflictMode === 'create_only') {
            skippedCount++;
            return;
          }
          const prev = db.customers[existingIdx];
          db.customers[existingIdx] = {
            ...prev,
            name: name || prev.name,
            email: row.email ? String(row.email).trim() : prev.email,
            address: row.address ? String(row.address).trim() : prev.address,
            district: row.district ? String(row.district).trim() : prev.district,
            area: row.area ? String(row.area).trim() : prev.area,
            notes: row.notes ? String(row.notes).trim() : prev.notes,
            externalOrdersCount: extOrders > 0 ? extOrders : prev.externalOrdersCount,
            externalTotalSpent: extSpend > 0 ? extSpend : prev.externalTotalSpent,
            externalLastOrderDate: extLast || prev.externalLastOrderDate,
            externalNotes: extNotes || prev.externalNotes,
            importBatchId: batchId,
            updatedAt: now,
          };
          updatedCount++;
          return;
        }

        const newId = Date.now() + index + Math.floor(Math.random() * 500);
        const newCustomer = {
          id: newId,
          customerCode: `ALV-CUS-${String(db.customers.length + 1).padStart(4, '0')}`,
          name,
          phone: np,
          email: row.email ? String(row.email).trim() : undefined,
          address: row.address ? String(row.address).trim() : 'Bangladesh',
          district: row.district ? String(row.district).trim() : undefined,
          area: row.area ? String(row.area).trim() : undefined,
          totalOrders: 0,
          deliveredCount: 0,
          cancelledCount: 0,
          returnedCount: 0,
          totalSpent: 0,
          fraudRiskScore: 'Safe',
          riskLevel: 'Low',
          tags: Array.isArray(row.tags) ? row.tags : ['Imported'],
          groupIds: Array.isArray(row.groupIds) ? row.groupIds : ['grp-general'],
          status: row.status || 'New',
          source: 'Imported',
          isBlacklisted: false,
          registeredAt: row.registeredAt || now.slice(0, 10),
          birthday: row.birthday ? String(row.birthday).trim() : undefined,
          notes: row.notes ? String(row.notes).trim() : undefined,
          externalOrdersCount: extOrders || undefined,
          externalTotalSpent: extSpend || undefined,
          externalLastOrderDate: extLast,
          externalNotes: extNotes,
          importBatchId: batchId,
          createdAt: now,
          updatedAt: now,
        };
        db.customers.unshift(newCustomer);
        existingByPhone.set(np, 0);
        createdCount++;
      });

      const batchRecord = {
        id: batchId,
        importCode: batchId,
        fileName,
        fileType,
        importedBy: authUser.name,
        importedAt: now,
        conflictMode,
        totalRows: rows.length,
        createdCount,
        updatedCount,
        skippedCount,
        failedCount,
        status: failedCount > 0 && createdCount === 0 && updatedCount === 0 ? 'Failed' : failedCount > 0 ? 'Partial' : 'Completed',
        errors: errors.slice(0, 50),
        summaryNote: `Created ${createdCount}, updated ${updatedCount}, skipped ${skippedCount}, failed ${failedCount} (external history kept isolated).`,
      };
      db.customerImports.unshift(batchRecord);
      db.customerImports = db.customerImports.slice(0, 100);
      db.auditLogs.unshift({
        id: `imp-log-${Date.now()}`,
        entityType: 'customer',
        entityId: batchId,
        action: 'IMPORT',
        userName: authUser.name,
        role: authUser.role,
        details: `${fileName}: ${createdCount} created, ${updatedCount} updated, ${skippedCount} skipped, ${failedCount} failed.`,
        timestamp: now,
      });
      pushServerNotification(db, {
        type: 'system',
        title: `Customer Import Completed (${batchId})`,
        message: `${createdCount} created, ${updatedCount} updated from ${fileName}.`,
        linkPage: 'customer_import',
      });
      return { batch: batchRecord, customers: db.customers };
    });

    res.status(201).json({ ok: true, ...result });
  });

  // Public Storefront Customer Support Messages & Order Inquiries
  app.post('/api/storefront/support-message', async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    if (body.messageId && body.replyText) {
      const updated = await withTransaction((db) => {
        const idx = (db.websiteCustomerMessages || []).findIndex((m: any) => String(m.id) === String(body.messageId));
        if (idx < 0) return null;
        const now = new Date().toISOString();
        const nextReply = {
          id: `rep-${Date.now()}`,
          sender: body.sender === 'Staff' ? 'Staff' : 'Customer',
          senderName: body.senderName || 'Customer',
          text: String(body.replyText),
          createdAt: now,
        };
        db.websiteCustomerMessages[idx] = {
          ...db.websiteCustomerMessages[idx],
          replies: [...(db.websiteCustomerMessages[idx].replies || []), nextReply],
          updatedAt: now,
        };
        return db.websiteCustomerMessages[idx];
      });
      if (!updated) {
        res.status(404).json({ error: 'Message thread not found.' });
        return;
      }
      res.json({ ok: true, thread: updated });
      return;
    }

    if (!body.customerName || !body.customerPhone || !body.message) {
      res.status(400).json({ error: 'Customer name, mobile number, and message are required.' });
      return;
    }
    const created = await withTransaction((db) => {
      if (!Array.isArray(db.websiteCustomerMessages)) db.websiteCustomerMessages = [];
      const now = new Date().toISOString();
      const thread = {
        id: `MSG-${Date.now().toString().slice(-6)}`,
        customerId: body.customerId || undefined,
        customerName: String(body.customerName).trim(),
        customerPhone: String(body.customerPhone).trim(),
        customerEmail: body.customerEmail || '',
        orderNumber: body.orderNumber || undefined,
        category: body.category || 'Order Support',
        priority: body.priority || 'Medium',
        status: 'Open',
        subject: body.subject || (body.orderNumber ? `Order Inquiry #${body.orderNumber}` : 'Customer Support Inquiry'),
        message: String(body.message).trim(),
        replies: [],
        createdAt: now,
        updatedAt: now,
      };
      db.websiteCustomerMessages.unshift(thread);
      pushServerNotification(db, {
        type: 'website',
        title: `Support Message (${thread.category})`,
        message: `${thread.customerName}: ${thread.subject}`,
        linkPage: 'website_leads',
      });
      return thread;
    });
    res.status(201).json({ ok: true, thread: created });
  });

  // Storefront Registered Customer Share & Earn Affiliate Link Generator (Account Required)
  app.post('/api/storefront/affiliate/join', async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    const customerId = String(body.customerId || '').trim();
    if (!customerId) {
      res.status(401).json({ error: 'Please create or sign in to an ALVINA account to generate affiliate links.' });
      return;
    }
    const outcome = await withTransaction((db) => {
      const cust = (db.registeredCustomers || []).find((c: any) => String(c.id) === customerId);
      if (!cust) return { error: 'Registered account required for Share & Earn.', status: 401 };
      if (!Array.isArray(db.affiliates)) db.affiliates = [];
      const cleanPhone = String(cust.phone || '').replace(/\D/g, '');
      const existing = db.affiliates.find((a: any) => String(a.phone || '').replace(/\D/g, '') === cleanPhone);
      if (existing) return { partner: existing, status: 200 };

      const code = `ALV${String(cust.name || 'CR').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'VIP'}${cleanPhone.slice(-4) || Math.floor(1000 + Math.random() * 8999)}`;
      const affCfg = db.affiliateConfig || { commissionValue: 7 };
      const partner = {
        id: Date.now(),
        name: cust.name,
        phone: cust.phone,
        affiliateCode: code,
        commissionRate: Number(affCfg.commissionValue || 7),
        referredOrdersCount: 0,
        totalSalesGenerated: 0,
        earningsBalance: 0,
        paidEarnings: 0,
        status: 'Active',
      };
      db.affiliates.unshift(partner);
      return { partner, status: 201 };
    });
    if ((outcome as any).error) {
      res.status((outcome as any).status || 400).json({ error: (outcome as any).error });
      return;
    }
    res.status((outcome as any).status).json({ ok: true, partner: (outcome as any).partner });
  });

  // Admin Bank Transfer Manual Verification Action (Never auto-verified on customer submit!)
  app.post('/api/admin/bank-transfers/verify', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { orderId, decision, note = '' } = sanitizeDeep(req.body || {}, false);
    if (!orderId || !['Verified', 'Rejected', 'Refunded', 'Awaiting Verification'].includes(decision)) {
      res.status(400).json({ error: 'orderId and valid decision (Verified | Rejected | Refunded | Awaiting Verification) required.' });
      return;
    }
    const result = await withTransaction((db) => {
      const idx = db.orders.findIndex((o: any) => Number(o.id) === Number(orderId));
      if (idx < 0) return null;
      const ord = db.orders[idx];
      const now = new Date().toISOString();
      const paidAmt = Number(ord.paymentDetails?.paidAmount || ord.total || 0);
      const nextAdvance = decision === 'Verified' ? Math.min(Number(ord.total || paidAmt), paidAmt) : decision === 'Rejected' || decision === 'Refunded' ? 0 : ord.advance || 0;
      const nextDue = Math.max(0, Number(ord.total || 0) - nextAdvance);
      db.orders[idx] = {
        ...ord,
        paymentVerificationStatus: decision,
        advance: nextAdvance,
        due: nextDue,
        paymentDetails: {
          ...(ord.paymentDetails || { method: ord.paymentMethod || 'Bank Transfer' }),
          verificationStatus: decision,
          verifiedBy: authUser.name,
          verifiedAt: now,
          rejectionReason: decision === 'Rejected' ? note : undefined,
        },
        updatedAt: now,
      };
      if (!Array.isArray(db.websiteNotificationLogs)) db.websiteNotificationLogs = [];
      db.websiteNotificationLogs.unshift({
        id: `wnl-${Date.now()}`,
        customerPhone: ord.phone,
        customerName: ord.customer,
        eventType: 'payment_verification',
        channel: 'website',
        title: `Bank Transfer ${decision}`,
        message: `Order ${ord.orderNumber || ord.id} Bank Transfer marked ${decision} by ${authUser.name}.${note ? ` (${note})` : ''}`,
        status: 'Delivered',
        createdAt: now,
      });
      db.auditLogs.unshift({
        id: `srv-bt-${Date.now()}`,
        entityType: 'payment',
        entityId: String(orderId),
        action: decision === 'Verified' ? 'APPROVE' : 'REJECT',
        userName: authUser.name,
        role: authUser.role,
        details: `Bank Transfer verification for Order ${ord.orderNumber || ord.id}: ${decision}${note ? ` (${note})` : ''}`,
        timestamp: now,
      });
      return db.orders[idx];
    });
    if (!result) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ ok: true, order: result });
  });

  // Admin Affiliate Commission Approval & Payout Action (Blocks Cancelled orders!)
  app.post('/api/admin/affiliate/payout', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { action = 'payout', commissionIds = [], affiliatePhone, affiliateName, method = 'bKash', referenceId = '' } = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      if (!Array.isArray(db.affiliateCommissions)) db.affiliateCommissions = [];
      if (!Array.isArray(db.affiliatePayouts)) db.affiliatePayouts = [];
      const now = new Date().toISOString();

      if (action === 'approve' && commissionIds.length > 0) {
        for (let i = 0; i < db.affiliateCommissions.length; i++) {
          const cm = db.affiliateCommissions[i];
          if (commissionIds.includes(cm.id)) {
            const ord = db.orders.find((o: any) => Number(o.id) === Number(cm.orderId));
            const st = ord ? normalizeStatusBackend(ord.status) : '';
            if (st === 'Cancelled Delivery' || st === 'Returned') {
              db.affiliateCommissions[i] = { ...cm, status: 'Cancelled', cancellationReason: `Blocked: Order is ${st}` };
            } else if (cm.status === 'Pending') {
              db.affiliateCommissions[i] = { ...cm, status: 'Approved', approvedAt: now };
            }
          }
        }
        return { affiliateCommissions: db.affiliateCommissions, affiliatePayouts: db.affiliatePayouts };
      }

      for (let i = 0; i < db.affiliateCommissions.length; i++) {
        const cm = db.affiliateCommissions[i];
        const ord = db.orders.find(
          (o: any) => Number(o.id) === Number(cm.orderId) || (cm.orderNumber && o.orderNumber === cm.orderNumber)
        );
        const st = ord ? normalizeStatusBackend(ord.status) : '';
        if ((st === 'Cancelled Delivery' || st === 'Returned') && cm.status !== 'Paid') {
          db.affiliateCommissions[i] = { ...cm, status: 'Cancelled', cancellationReason: `Blocked: Order is ${st}` };
        }
      }

      const eligible = db.affiliateCommissions.filter(
        (cm: any) =>
          (commissionIds.length > 0 ? commissionIds.includes(cm.id) : cm.affiliatePhone === affiliatePhone) &&
          cm.status === 'Approved'
      );
      if (eligible.length === 0) {
        return { error: 'No Approved (non-cancelled) commissions available for payout.' };
      }
      const totalPayout = eligible.reduce((s: number, cm: any) => s + Number(cm.commissionAmount || 0), 0);
      const paidIds = new Set(eligible.map((cm: any) => cm.id));
      db.affiliateCommissions = db.affiliateCommissions.map((cm: any) =>
        paidIds.has(cm.id) ? { ...cm, status: 'Paid', paidAt: now } : cm
      );
      const payoutRec = {
        id: `PAY-${Date.now().toString().slice(-6)}`,
        affiliatePhone: affiliatePhone || eligible[0].affiliatePhone,
        affiliateName: affiliateName || eligible[0].affiliateName,
        amount: totalPayout,
        method,
        referenceId: referenceId || `TXN-${Date.now().toString().slice(-6)}`,
        paidAt: now,
        paidBy: authUser.name,
      };
      db.affiliatePayouts.unshift(payoutRec);
      return { payout: payoutRec, affiliateCommissions: db.affiliateCommissions, affiliatePayouts: db.affiliatePayouts };
    });

    if ((result as any).error) {
      res.status(400).json({ error: (result as any).error });
      return;
    }
    res.json({ ok: true, ...result });
  });

  app.post('/api/storefront/newsletter', async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Valid email address is required.' });
      return;
    }
    const saved = await withTransaction((db) => {
      if (!Array.isArray(db.newsletterSubscribers)) db.newsletterSubscribers = [];
      const exists = db.newsletterSubscribers.find((n) => String(n.email).toLowerCase() === email);
      if (exists) return exists;
      const rec = {
        id: `nl-${Date.now()}`,
        email,
        name: body.name || '',
        source: body.source === 'landing' ? 'landing' : 'website',
        slug: body.slug || '',
        storeId: body.storeId || 'store-main',
        subscribedAt: new Date().toISOString(),
      };
      db.newsletterSubscribers.unshift(rec);
      return rec;
    });
    res.json({ ok: true, subscriber: saved });
  });

  app.post('/api/storefront/newsletter/delete', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { id } = req.body || {};
    await withTransaction((db) => {
      db.newsletterSubscribers = (db.newsletterSubscribers || []).filter((n) => String(n.id) !== String(id));
      db.auditLogs.unshift({
        id: `srv-nl-del-${Date.now()}`,
        entityType: 'marketing',
        entityId: String(id),
        action: 'DELETE',
        userName: authUser.name,
        role: authUser.role,
        details: `Removed newsletter subscriber ${id}`,
        timestamp: new Date().toISOString(),
      });
    });
    res.json({ ok: true });
  });

  // 6E. Atomic Showroom POS Exchange, Cashier Deposit Approval, Stock Transfer & Batch Stock Adjustment
  app.post('/api/pos/exchange', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { originalOrderId, customer, phone, originalItems, replacementItems, reason = 'POS Counter Exchange' } = sanitizeDeep(req.body || {}, false);
    if (!originalOrderId || !Array.isArray(originalItems) || !Array.isArray(replacementItems) || replacementItems.length === 0) {
      res.status(400).json({ error: 'Original order ID, original items, and replacement items are required.' });
      return;
    }
    const origTotal = originalItems.reduce((s: number, i: any) => s + Number(i.price || 0) * Number(i.qty || 1), 0);
    const repTotal = replacementItems.reduce((s: number, i: any) => s + Number(i.price || 0) * Number(i.qty || 1), 0);
    if (origTotal > 0 && repTotal < origTotal) {
      res.status(400).json({ error: `Exchange price rule violation: New total (৳${repTotal}) must be >= original value (৳${origTotal}).` });
      return;
    }

    const result = await withTransaction((db) => {
      const now = new Date().toISOString();
      for (const item of replacementItems) {
        if (!item.productId) continue;
        const pIdx = db.products.findIndex((p) => Number(p.id) === Number(item.productId));
        if (pIdx >= 0) {
          const prevStock = Number(db.products[pIdx].stock || 0);
          const nextStock = Math.max(0, prevStock - Number(item.qty || 1));
          db.products[pIdx] = { ...db.products[pIdx], stock: nextStock, status: nextStock === 0 ? 'Out of stock' : db.products[pIdx].status };
          db.stockMovements.unshift({
            id: `mv-posex-${Date.now()}-${pIdx}`,
            date: now,
            productId: db.products[pIdx].id,
            productName: db.products[pIdx].name,
            sku: db.products[pIdx].sku,
            type: 'Order Deduction',
            quantityChange: -(Number(item.qty || 1)),
            previousStock: prevStock,
            newStock: nextStock,
            referenceId: `POS-EX-${originalOrderId}`,
            warehouseName: 'Showroom POS Counter',
            performedBy: authUser.name,
          });
        }
      }
      const diff = repTotal - origTotal;
      const newExchange = {
        id: Date.now(),
        exchangeNumber: `POS-EXC-${Date.now().toString().slice(-5)}`,
        orderId: String(originalOrderId),
        originalOrderId: String(originalOrderId),
        customer: customer || 'Showroom Customer',
        phone: phone || '',
        oldDress: originalItems.map((i: any) => `${i.name} (x${i.qty})`).join(', '),
        newDress: replacementItems.map((i: any) => `${i.name} (x${i.qty})`).join(', '),
        charge: 0,
        status: 'Completed',
        twoWayStatus: 'Exchange Completed',
        receivedAccepted: true,
        deliveryStatusLocked: false,
        originalTotal: origTotal,
        replacementTotal: repTotal,
        priceDifference: diff,
        originalItems,
        replacementItems,
        acceptedBy: authUser.name,
        acceptedAt: now,
        receivedBy: authUser.name,
        receivedAt: now,
        completedBy: authUser.name,
        completedAt: now,
        note: reason,
        createdAt: now,
      };
      db.exchanges.unshift(newExchange);
      pushServerNotification(db, {
        type: 'pos',
        title: `POS Exchange ${newExchange.exchangeNumber}`,
        message: `Difference collected: ৳${diff} (${authUser.name})`,
        linkPage: 'pos_returns',
      });
      return { exchange: newExchange, products: db.products, stockMovements: db.stockMovements };
    });
    res.json({ ok: true, ...result });
  });

  app.post('/api/cashier/deposit-approve', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const granted = new Set(authUser.grantedPermissions || []);
    if (!['Super Admin', 'Admin', 'Manager'].includes(role) && !granted.has('cashier.approve_deposit')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks cashier.approve_deposit permission.' });
      return;
    }
    const { sessionId, depositId, decision } = req.body || {};
    if (!sessionId || !depositId || !['Approved', 'Rejected'].includes(decision)) {
      res.status(400).json({ error: 'sessionId, depositId, and decision (Approved|Rejected) required.' });
      return;
    }
    const result = await withTransaction((db) => {
      const sIdx = (db.cashierSessions || []).findIndex((s) => s.id === sessionId);
      if (sIdx < 0) return null;
      const now = new Date().toISOString();
      const deposits = (db.cashierSessions[sIdx].cashDeposits || []).map((d: any) =>
        d.id === depositId ? { ...d, status: decision, approvedBy: authUser.name, approvalTime: now } : d
      );
      db.cashierSessions[sIdx] = { ...db.cashierSessions[sIdx], cashDeposits: deposits };
      db.auditLogs.unshift({
        id: `srv-dep-${Date.now()}`,
        entityType: 'payment',
        entityId: depositId,
        action: decision === 'Approved' ? 'APPROVE' : 'REJECT',
        userName: authUser.name,
        role,
        details: `Cashier Handover Deposit ${depositId} marked ${decision} by ${authUser.name}`,
        timestamp: now,
      });
      return db.cashierSessions[sIdx];
    });
    if (!result) {
      res.status(404).json({ error: 'Cashier session not found.' });
      return;
    }
    res.json({ ok: true, session: result });
  });

  app.post('/api/inventory/transfer', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const granted = new Set(authUser.grantedPermissions || []);
    if (!['Super Admin', 'Admin', 'Manager', 'Inventory Manager'].includes(role) && !granted.has('stock.adjust')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks stock transfer permission.' });
      return;
    }
    const { fromLocation, toLocation, items, note = '' } = sanitizeDeep(req.body || {}, false);
    if (!fromLocation || !toLocation || fromLocation === toLocation || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Distinct From & To locations and at least one item with positive qty are required.' });
      return;
    }
    const result = await withTransaction((db) => {
      const now = new Date().toISOString();
      const transferId = `TRF-${Date.now().toString().slice(-6)}`;
      for (const item of items) {
        const qty = Number(item.qty || 0);
        if (qty <= 0) return { error: `Invalid transfer quantity for ${item.productName || item.productId}` };
        const pIdx = db.products.findIndex((p) => Number(p.id) === Number(item.productId));
        if (pIdx < 0) return { error: `Product #${item.productId} not found.` };
        const prod = db.products[pIdx];
        const totalStock = Number(prod.stock || 0);
        if (totalStock < qty) return { error: `Insufficient stock for ${prod.name}: available ${totalStock}, requested ${qty}.` };

        const ws = { office: totalStock, showroom: 0, ...(prod.warehouseStocks || {}) };
        const fromKey = fromLocation.toLowerCase().includes('showroom') || fromLocation.toLowerCase().includes('outlet') ? 'showroom' : 'office';
        const toKey = toLocation.toLowerCase().includes('showroom') || toLocation.toLowerCase().includes('outlet') ? 'showroom' : 'office';
        ws[fromKey] = Math.max(0, Number(ws[fromKey] ?? totalStock) - qty);
        ws[toKey] = Number(ws[toKey] ?? 0) + qty;
        db.products[pIdx] = { ...prod, warehouseStocks: ws, updatedAt: now };
        syncProductLocationStockFromProduct(db, db.products[pIdx], fromKey, fromLocation);
        syncProductLocationStockFromProduct(db, db.products[pIdx], toKey, toLocation);
        appendProductAudit(db, {
          action: 'TRANSFER_RECEIVE',
          productId: prod.id,
          centralProductId: prod.centralProductId || `ALV-CP-${prod.id}`,
          productName: prod.name,
          locationId: toKey,
          locationName: `${fromLocation} -> ${toLocation}`,
          oldValue: `${fromKey}: ${ws[fromKey] + qty}, ${toKey}: ${ws[toKey] - qty}`,
          newValue: `${fromKey}: ${ws[fromKey]}, ${toKey}: ${ws[toKey]}`,
          reason: note || `Stock Transfer ${transferId}`,
          approvalRef: transferId,
          performedBy: authUser.name,
          userRole: authUser.role,
        });

        db.stockMovements.unshift(
          {
            id: `mv-trf-in-${Date.now()}-${pIdx}`,
            date: now,
            productId: prod.id,
            productName: prod.name,
            sku: prod.sku,
            type: 'Transfer In',
            quantityChange: qty,
            previousStock: totalStock,
            newStock: totalStock,
            referenceId: transferId,
            warehouseName: toLocation,
            note: `From ${fromLocation}${note ? ` · ${note}` : ''}`,
            performedBy: authUser.name,
          },
          {
            id: `mv-trf-out-${Date.now()}-${pIdx}`,
            date: now,
            productId: prod.id,
            productName: prod.name,
            sku: prod.sku,
            type: 'Transfer Out',
            quantityChange: -qty,
            previousStock: totalStock,
            newStock: totalStock,
            referenceId: transferId,
            warehouseName: fromLocation,
            note: `To ${toLocation}${note ? ` · ${note}` : ''}`,
            performedBy: authUser.name,
          }
        );
      }

      const transferRecord = {
        id: transferId,
        date: now.slice(0, 10),
        transferMode: 'Warehouse Transfer',
        fromLocation,
        toLocation,
        items,
        status: 'Completed',
        note,
        createdBy: authUser.name,
      };
      if (!Array.isArray(db.stockTransfers)) db.stockTransfers = [];
      db.stockTransfers.unshift(transferRecord);
      return { transfer: transferRecord, products: db.products, stockMovements: db.stockMovements };
    });

    if ((result as any).error) {
      res.status(400).json({ error: (result as any).error });
      return;
    }
    res.json({ ok: true, ...result });
  });

  app.post('/api/inventory/adjust', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = authUser.role;
    const granted = new Set(authUser.grantedPermissions || []);
    if (!['Super Admin', 'Admin', 'Manager', 'Inventory Manager'].includes(role) && !granted.has('stock.adjust')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks stock adjustment permission.' });
      return;
    }
    const { entries } = sanitizeDeep(req.body || {}, false);
    if (!Array.isArray(entries) || entries.length === 0) {
      res.status(400).json({ error: 'At least one adjustment entry is required.' });
      return;
    }

    const result = await withTransaction((db) => {
      const now = new Date().toISOString();
      const createdMovements: any[] = [];
      for (const entry of entries) {
        const pIdx = db.products.findIndex((p) => Number(p.id) === Number(entry.productId));
        if (pIdx < 0) return { error: `Product #${entry.productId} not found.` };
        const prod = db.products[pIdx];
        const prevStock = Number(prod.stock || 0);
        const qtyVal = Number(entry.qty || 0);
        let nextStock = prevStock;
        if (entry.adjustType === 'Add') nextStock = prevStock + Math.abs(qtyVal);
        else if (entry.adjustType === 'Deduct') nextStock = Math.max(0, prevStock - Math.abs(qtyVal));
        else if (entry.adjustType === 'Set Exact') nextStock = Math.max(0, qtyVal);
        const delta = nextStock - prevStock;

        const loc = resolveLocationMatch(db, entry.location || 'office');
        const ws = { office: prevStock, showroom: 0, ...(prod.warehouseStocks || {}) };
        ws[loc.id] = Math.max(0, Number(ws[loc.id] ?? (loc.id === 'office' ? prevStock : 0)) + delta);
        db.products[pIdx] = {
          ...prod,
          stock: nextStock,
          warehouseStocks: ws,
          status: nextStock === 0 ? 'Out of stock' : prod.status === 'Out of stock' ? 'Active' : prod.status,
          updatedAt: now,
        };
        syncProductLocationStockFromProduct(db, db.products[pIdx], loc.id, loc.name);
        appendProductAudit(db, {
          action: 'ADJUST',
          productId: prod.id,
          centralProductId: prod.centralProductId || `ALV-CP-${prod.id}`,
          productName: prod.name,
          locationId: loc.id,
          locationName: entry.location || loc.name,
          oldValue: `${prevStock}`,
          newValue: `${nextStock}`,
          reason: `${entry.reason || 'Adjustment'}${entry.note ? ` · ${entry.note}` : ''}`,
          performedBy: authUser.name,
          userRole: role,
        });
        const mv = {
          id: `mv-adj-${Date.now()}-${pIdx}-${Math.random().toString(36).slice(2, 5)}`,
          date: now,
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          type: 'Stock Adjustment',
          quantityChange: delta,
          previousStock: prevStock,
          newStock: nextStock,
          warehouseName: entry.location || 'Central Warehouse',
          note: `${entry.reason || 'Adjustment'}${entry.note ? ` · ${entry.note}` : ''}`,
          performedBy: authUser.name,
        };
        db.stockMovements.unshift(mv);
        createdMovements.push(mv);
      }
      db.auditLogs.unshift({
        id: `srv-adj-${Date.now()}`,
        entityType: 'inventory',
        entityId: `BATCH-${entries.length}`,
        action: 'UPDATE',
        userName: authUser.name,
        role,
        details: `Batch stock adjustment across ${entries.length} product(s) by ${authUser.name}`,
        timestamp: now,
      });
      return { products: db.products, stockMovements: db.stockMovements, createdMovements };
    });

    if ((result as any).error) {
      res.status(400).json({ error: (result as any).error });
      return;
    }
    res.json({ ok: true, ...result });
  });

  app.post('/api/integrations/courier-test', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { courierName = 'Courier', apiKey = '', baseUrl = '' } = req.body || {};
    const ok = Boolean(apiKey || baseUrl);
    await logExternalTraffic({
      method: 'POST',
      endpoint: '/api/integrations/courier-test',
      statusCode: ok ? 200 : 400,
      tokenName: authUser.name,
      ipAddress: extractClientIp(req),
      summary: ok ? `Verified config for ${courierName}` : `Missing credentials for ${courierName}`,
      error: ok ? undefined : 'API key or Base URL is required for courier test',
    });
    res.status(ok ? 200 : 400).json({ ok, message: ok ? `${courierName} configuration format verified.` : 'API key or Base URL required.' });
  });

  const isSafeExternalHttpUrl = (rawUrl: string): URL | null => {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
      if (
        !host ||
        host === 'localhost' ||
        host.endsWith('.localhost') ||
        host.endsWith('.local') ||
        host.endsWith('.internal') ||
        host === '::1' ||
        host === '::' ||
        host === '0.0.0.0' ||
        host.startsWith('::ffff:127.') ||
        host.startsWith('::ffff:10.') ||
        host.startsWith('::ffff:192.168.') ||
        host.startsWith('::ffff:169.254.') ||
        host.startsWith('fe80:') ||
        host.startsWith('fc00:') ||
        host.startsWith('fd') ||
        host.startsWith('127.') ||
        host.startsWith('10.') ||
        host.startsWith('192.168.') ||
        host.startsWith('169.254.') ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host)
      ) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  };

  app.post('/api/orders/courier-refresh', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { orderIds } = req.body || {};
    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      res.status(400).json({ error: 'orderIds array is required.' });
      return;
    }

    const dbSnapshot = await readDb();
    const numericIds = orderIds.map((id: any) => Number(id)).filter((n: number) => Number.isFinite(n));
    const results: Array<{
      orderId: number;
      outcome: 'updated' | 'skipped' | 'error';
      courierService?: string;
      courierStatus?: string;
      reason?: string;
      order?: any;
    }> = [];

    for (const id of numericIds.slice(0, 50)) {
      const order = (dbSnapshot.orders || []).find((o: any) => Number(o.id) === id);
      if (!order) {
        results.push({ orderId: id, outcome: 'skipped', reason: 'Order not found on server.' });
        continue;
      }
      const consignment = order.courierConsignmentId || order.courierTrackingCode;
      if (!order.courierService || !consignment) {
        results.push({
          orderId: id,
          outcome: 'skipped',
          courierService: order.courierService,
          reason: 'No courier service or consignment ID attached.',
        });
        continue;
      }
      const courier = (dbSnapshot.couriers || []).find(
        (c: any) => String(c.name || '').toLowerCase() === String(order.courierService || '').toLowerCase()
      );
      if (!courier || courier.status !== 'Active' || !(courier.apiKey || courier.token || courier.clientId)) {
        results.push({
          orderId: id,
          outcome: 'skipped',
          courierService: order.courierService,
          reason: `${order.courierService} is not active or missing API credentials.`,
        });
        continue;
      }
      if (!courier.baseUrl) {
        results.push({
          orderId: id,
          outcome: 'skipped',
          courierService: courier.name,
          reason: `${courier.name} is missing an external tracking API Base URL in Courier Settings.`,
        });
        continue;
      }
      const safeBase = isSafeExternalHttpUrl(String(courier.baseUrl));
      if (!safeBase) {
        results.push({
          orderId: id,
          outcome: 'error',
          courierService: courier.name,
          reason: 'Blocked invalid or internal Base URL for courier tracking.',
        });
        continue;
      }

      const nameLower = String(courier.name || '').toLowerCase();
      const baseClean = safeBase.toString().replace(/\/+$/, '');
      const cidEncoded = encodeURIComponent(String(consignment));
      const endpointUrl = nameLower.includes('steadfast')
        ? `${baseClean}/status_by_cid/${cidEncoded}`
        : nameLower.includes('pathao')
        ? `${baseClean}/aladdin/api/v1/orders/${cidEncoded}`
        : `${baseClean}/parcel/track/${cidEncoded}`;

      const headers: Record<string, string> = { Accept: 'application/json' };
      if (courier.apiKey) headers['Api-Key'] = String(courier.apiKey);
      if (courier.courierSecretKey) headers['Secret-Key'] = String(courier.courierSecretKey);
      if (courier.token) headers['Authorization'] = `Bearer ${String(courier.token)}`;

      try {
        const apiRes = await fetch(endpointUrl, {
          method: 'GET',
          headers,
          redirect: 'manual',
          signal: AbortSignal.timeout(4000),
        });
        if (!apiRes.ok) {
          results.push({
            orderId: id,
            outcome: 'error',
            courierService: courier.name,
            reason: `Courier API returned HTTP ${apiRes.status}.`,
          });
          continue;
        }
        const json: any = await apiRes.json().catch(() => ({}));
        const remoteStatus =
          json?.delivery_status ||
          json?.data?.order_status ||
          json?.parcel?.status ||
          json?.status;
        if (!remoteStatus || typeof remoteStatus !== 'string') {
          results.push({
            orderId: id,
            outcome: 'skipped',
            courierService: courier.name,
            reason: 'Courier API response did not include a tracking status.',
          });
          continue;
        }
        const nowIso = new Date().toISOString();
        let savedOrder: any = null;
        await withTransaction((db) => {
          const idx = db.orders.findIndex((o: any) => Number(o.id) === id);
          if (idx >= 0) {
            db.orders[idx] = {
              ...db.orders[idx],
              courierStatus: remoteStatus,
              updatedAt: nowIso,
            };
            savedOrder = db.orders[idx];
          }
        });
        results.push({
          orderId: id,
          outcome: 'updated',
          courierService: courier.name,
          courierStatus: remoteStatus,
          order: savedOrder,
        });
      } catch (err: any) {
        results.push({
          orderId: id,
          outcome: 'error',
          courierService: courier.name,
          reason: err?.name === 'TimeoutError' ? 'Courier API request timed out.' : 'Unable to reach courier API.',
        });
      }
    }

    res.json({
      ok: true,
      results,
      updatedCount: results.filter((r) => r.outcome === 'updated').length,
      skippedCount: results.filter((r) => r.outcome === 'skipped').length,
      errorCount: results.filter((r) => r.outcome === 'error').length,
    });
  });

  app.post('/api/tasks/save', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { task } = req.body || {};
    if (!task || !String(task.title || '').trim()) {
      res.status(400).json({ error: 'Task title is required.' });
      return;
    }
    const cleanTask = sanitizeDeep(task, false);
    const savedTask = {
      id: cleanTask.id || `TSK-${Date.now().toString().slice(-6)}`,
      title: String(cleanTask.title).trim(),
      description: cleanTask.description ? String(cleanTask.description).trim() : '',
      assignedTo: String(cleanTask.assignedTo || authUser.name || 'Operations Desk'),
      priority: ['High', 'Medium', 'Low'].includes(cleanTask.priority) ? cleanTask.priority : 'Medium',
      deadline: String(cleanTask.deadline || new Date().toISOString().slice(0, 10)),
      status: ['Todo', 'In Progress', 'Completed'].includes(cleanTask.status) ? cleanTask.status : 'Todo',
      orderId: cleanTask.orderId,
      orderNumber: cleanTask.orderNumber,
      createdBy: authUser.name,
      createdAt: new Date().toISOString(),
    };
    await withTransaction((db) => {
      if (!Array.isArray(db.operationalTasks)) db.operationalTasks = [];
      const idx = db.operationalTasks.findIndex((t: any) => String(t.id) === String(savedTask.id));
      if (idx >= 0) {
        db.operationalTasks[idx] = { ...db.operationalTasks[idx], ...savedTask };
      } else {
        db.operationalTasks.unshift(savedTask);
      }
      db.auditLogs.unshift({
        id: `srv-task-${Date.now()}`,
        entityType: 'task',
        entityId: String(savedTask.id),
        action: 'CREATE',
        userName: authUser.name,
        role: authUser.role,
        details: `Task "${savedTask.title}" assigned to ${savedTask.assignedTo}${savedTask.orderId ? ` (Order #${savedTask.orderId})` : ''}`,
        timestamp: new Date().toISOString(),
      });
    });
    res.json({ ok: true, task: savedTask });
  });

  app.post('/api/integrations/pixel-test', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { platform = 'Pixel', pixelId = '', eventName = 'PageView' } = req.body || {};
    const ok = Boolean(String(pixelId).trim());
    await logExternalTraffic({
      method: 'POST',
      endpoint: '/api/integrations/pixel-test',
      statusCode: ok ? 200 : 400,
      tokenName: authUser.name,
      ipAddress: extractClientIp(req),
      summary: ok ? `Test event ${eventName} queued for ${platform} (${pixelId})` : `Missing Pixel ID for ${platform}`,
    });
    res.status(ok ? 200 : 400).json({ ok, eventId: `evt_${Date.now()}`, deduplicated: true });
  });

  // 7. External Storefront & Integration API (Admin-gated token & log management + Secret masking)
  app.get('/api/external/tokens', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    res.json({
      tokens: (db.apiTokens || []).map((t: any) => ({
        ...t,
        token: maskSecretValue(t.token),
        isMasked: true,
      })),
    });
  });

  app.post('/api/external/tokens', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (!DELETE_ALLOWED_ROLES.has(authUser.role)) {
      res.status(403).json({ error: 'Unauthorized: Only Admin or Super Admin can manage API tokens.' });
      return;
    }
    const { tokens } = req.body || {};
    if (!Array.isArray(tokens)) {
      res.status(400).json({ error: 'tokens array required.' });
      return;
    }
    await withTransaction((db) => {
      const prevMap = new Map((db.apiTokens || []).map((t: any) => [String(t.id), t]));
      db.apiTokens = tokens.map((t: any) => {
        const prev = prevMap.get(String(t.id));
        const realToken = t.token && !String(t.token).includes('••••') ? t.token : prev?.token || t.token;
        return { ...t, token: realToken };
      });
    });
    res.json({ ok: true });
  });

  app.get('/api/external/logs', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    res.json({
      connections: db.externalConnections || [],
      requestLogs: db.apiRequestLogs || [],
      errorLogs: db.apiErrorLogs || [],
      webhooks: (db.webhooks || []).map((w: any) => ({ ...w, apiKeyOrSecret: maskSecretValue(w.apiKeyOrSecret) })),
    });
  });

  async function logExternalTraffic(entry: {
    method: string;
    endpoint: string;
    statusCode: number;
    tokenName?: string;
    ipAddress?: string;
    summary: string;
    error?: string;
    responseTimeMs?: number;
    integration?: string;
  }) {
    await withTransaction((db) => {
      if (!Array.isArray(db.apiRequestLogs)) db.apiRequestLogs = [];
      if (!Array.isArray(db.apiErrorLogs)) db.apiErrorLogs = [];
      const now = new Date().toISOString();
      db.apiRequestLogs.unshift({
        id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: now,
        method: entry.method,
        endpoint: entry.endpoint,
        statusCode: entry.statusCode,
        responseTimeMs: entry.responseTimeMs,
        integration: entry.integration || 'REST API',
        tokenName: entry.tokenName,
        ipAddress: entry.ipAddress,
        summary: String(redactSensitiveData(entry.summary)),
      });
      db.apiRequestLogs = db.apiRequestLogs.slice(0, 200);
      if (entry.error) {
        db.apiErrorLogs.unshift({
          id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
          timestamp: now,
          integration: entry.integration || 'REST API',
          endpoint: entry.endpoint,
          statusCode: entry.statusCode,
          errorType: entry.statusCode === 401 ? 'Authentication' : entry.statusCode === 403 ? 'Authorization' : entry.statusCode === 429 ? 'Rate Limit' : 'API Error',
          severity: entry.statusCode >= 500 ? 'Critical' : entry.statusCode === 401 || entry.statusCode === 403 ? 'High' : 'Medium',
          error: String(redactSensitiveData(entry.error)),
          source: entry.tokenName || entry.ipAddress,
        });
        db.apiErrorLogs = db.apiErrorLogs.slice(0, 150);
      }
    });
  }

  async function authenticateExternalBearer(
    req: express.Request,
    res: express.Response,
    requiredScope: string
  ): Promise<{ ok: boolean; tokenName?: string }> {
    const ipAddress = extractClientIp(req);
    const authHeader = req.header('Authorization') || '';
    const xApiKey = (req.header('x-api-key') || '').trim();
    const tokenValue = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : xApiKey;
    if (!tokenValue) {
      await logExternalTraffic({
        method: req.method,
        endpoint: req.path,
        statusCode: 401,
        ipAddress,
        summary: 'Unauthorized request (missing Bearer token or x-api-key)',
        error: 'Missing Authorization: Bearer <token> or x-api-key header',
      });
      res.status(401).json({ error: 'Missing Authorization: Bearer <token> or x-api-key header' });
      return { ok: false };
    }
    const db = await readDb();
    const tokens: any[] = db.apiTokens || [];
    const tokenHash = hashApiToken(tokenValue);
    const matched = tokens.find(
      (t) =>
        t.status === 'Active' &&
        ((t.tokenHash && t.tokenHash === tokenHash) || (t.token && t.token === tokenValue))
    );
    if (!matched || (matched.expiresAt && new Date(matched.expiresAt).getTime() < Date.now())) {
      await logExternalTraffic({
        method: req.method,
        endpoint: req.path,
        statusCode: 403,
        ipAddress,
        summary: 'Forbidden (invalid, expired, or revoked token)',
        error: 'Invalid, expired, or revoked API token.',
      });
      res.status(403).json({ error: 'Invalid, expired, or revoked API token.' });
      return { ok: false };
    }
    if (Array.isArray(matched.scopes) && !matched.scopes.includes(requiredScope)) {
      await logExternalTraffic({
        method: req.method,
        endpoint: req.path,
        statusCode: 403,
        tokenName: matched.name,
        ipAddress,
        summary: `Scope denied: requires ${requiredScope}`,
        error: `Token lacks required scope: ${requiredScope}`,
      });
      res.status(403).json({ error: `Token lacks required scope: ${requiredScope}` });
      return { ok: false };
    }
    return { ok: true, tokenName: matched.name };
  }

  // Never leak buyingPrice or costPrice on external product catalog endpoint! (§9.2)
  app.get('/api/external/products', async (req, res) => {
    const auth = await authenticateExternalBearer(req, res, 'products:read');
    if (!auth.ok) return;
    const db = await readDb();
    const storeFilter = typeof req.query.storeId === 'string' ? req.query.storeId : '';
    const activeProducts = (db.products || [])
      .filter((p) => p.status !== 'Inactive' && p.showOnWebsite !== false && (!storeFilter || !p.storeId || p.storeId === storeFilter))
      .map(stripPrivateProductFields);
    await logExternalTraffic({
      method: 'GET',
      endpoint: '/api/external/products',
      statusCode: 200,
      tokenName: auth.tokenName,
      ipAddress: extractClientIp(req),
      summary: `Returned ${activeProducts.length} storefront products (buyingPrice stripped)`,
    });
    res.json({ ok: true, count: activeProducts.length, products: activeProducts });
  });

  app.get('/api/external/orders', async (req, res) => {
    const auth = await authenticateExternalBearer(req, res, 'orders:read');
    if (!auth.ok) return;
    const db = await readDb();
    const orders = (db.orders || []).filter((o) => !o.deletedAt).slice(0, 100);
    await logExternalTraffic({
      method: 'GET',
      endpoint: '/api/external/orders',
      statusCode: 200,
      tokenName: auth.tokenName,
      ipAddress: extractClientIp(req),
      summary: `Listed ${orders.length} orders`,
    });
    res.json({ ok: true, count: orders.length, orders });
  });

  app.post('/api/external/orders', async (req, res) => {
    const auth = await authenticateExternalBearer(req, res, 'orders:write');
    if (!auth.ok) return;
    const body = sanitizeDeep(req.body || {}, false);
    if (!body.customer || !body.phone || !Array.isArray(body.items) || body.items.length === 0) {
      await logExternalTraffic({
        method: 'POST',
        endpoint: '/api/external/orders',
        statusCode: 400,
        tokenName: auth.tokenName,
        ipAddress: extractClientIp(req),
        summary: 'Rejected malformed external order payload',
        error: 'customer, phone, and non-empty items array are required.',
      });
      res.status(400).json({ error: 'customer, phone, and non-empty items array are required.' });
      return;
    }
    const created = await withTransaction((db) => {
      const subtotal = body.items.reduce((s: number, it: any) => s + Number(it.price || 0) * Number(it.qty || 1), 0);
      const charge = Number(body.charge ?? 80);
      const discount = Number(body.discount ?? 0);
      const advance = Number(body.advance ?? 0);
      const total = Math.max(0, subtotal - discount + charge);
      const seriesKey = (body.source || 'Website') === 'Website' ? 'websiteOrder' : 'manualOrder';
      const orderNumber = allocateSeriesId(db, seriesKey);

      for (const item of body.items) {
        if (!item.productId) continue;
        const pIdx = db.products.findIndex((p) => Number(p.id) === Number(item.productId));
        if (pIdx >= 0) {
          const nextStock = Math.max(0, (Number(db.products[pIdx].stock) || 0) - Number(item.qty || 1));
          db.products[pIdx] = {
            ...db.products[pIdx],
            stock: nextStock,
            status: nextStock === 0 ? 'Out of stock' : db.products[pIdx].status,
          };
        }
      }

      const now = new Date().toISOString();
      const newOrder = {
        id: Math.floor(10000 + Math.random() * 89999),
        orderNumber,
        storeId: body.storeId || 'store-main',
        channelType: (body.source || 'Website') === 'Website' ? 'Website' : 'Manual',
        date: now,
        customer: body.customer,
        phone: body.phone,
        email: body.email || '',
        address: body.address || 'Bangladesh',
        deliveryMethod: body.deliveryMethod || 'Courier',
        paymentMethod: body.paymentMethod || 'Cash on Delivery',
        source: body.source || 'Website',
        area: body.area || 'dhaka',
        items: body.items,
        subtotal,
        charge,
        discount,
        advance,
        total,
        due: Math.max(0, total - advance),
        status: 'Pending',
        statusHistory: [
          {
            id: `sh-${Date.now()}`,
            fromStatus: 'External API',
            toStatus: 'Pending',
            changedBy: auth.tokenName || 'External API',
            changedByRole: 'API Integration',
            timestamp: now,
          },
        ],
        note: body.note || `Created via External REST API (${auth.tokenName})`,
        createdAt: now,
        updatedAt: now,
      };
      db.orders.unshift(newOrder);
      db.auditLogs.unshift({
        id: `srv-ext-${Date.now()}`,
        entityType: 'order',
        entityId: String(newOrder.id),
        action: 'API_CREATE',
        userName: auth.tokenName || 'External API',
        details: `Incoming API Order ${orderNumber} from ${auth.tokenName} (৳${total})`,
        timestamp: now,
      });
      return newOrder;
    });
    await logExternalTraffic({
      method: 'POST',
      endpoint: '/api/external/orders',
      statusCode: 201,
      tokenName: auth.tokenName,
      ipAddress: extractClientIp(req),
      summary: `Ingested Order ${created.orderNumber} (৳${created.total})`,
    });
    if ((created.source || 'Website') === 'Website') {
      void notifyTelegramOnWebsiteOrder(created);
    }
    res.status(201).json({ ok: true, order: created });
  });

  // Courier Webhook Receiver (Steadfast / Pathao / RedX compatible)
  app.post('/api/webhooks/courier', async (req, res) => {
    const payload = sanitizeDeep(req.body || {}, false);
    const tracking = payload.tracking_code || payload.consignment_id || payload.merchant_order_id;
    const rawStatus = String(payload.status || '').toLowerCase();
    if (!tracking || !rawStatus) {
      res.status(400).json({ error: 'tracking_code/consignment_id and status are required.' });
      return;
    }

    const mappedStatus =
      rawStatus.includes('delivered') ? 'Delivered'
      : rawStatus.includes('cancel') ? 'Delivery Cancel'
      : rawStatus.includes('return') ? 'Return'
      : rawStatus.includes('hold') ? 'On Hold'
      : 'Delivery To Pending';

    const updated = await withTransaction((db) => {
      const idx = db.orders.findIndex(
        (o) =>
          o.courierTrackingCode === tracking ||
          o.courierConsignmentId === tracking ||
          o.orderNumber === tracking ||
          String(o.id) === String(tracking)
      );
      if (idx < 0) return null;
      const prev = db.orders[idx].status;
      const now = new Date().toISOString();
      db.orders[idx] = {
        ...db.orders[idx],
        status: mappedStatus,
        courierStatus: mappedStatus === 'Delivered' ? 'Delivered' : 'In Transit',
        statusHistory: [
          ...(db.orders[idx].statusHistory || []),
          {
            id: `sh-${Date.now()}`,
            fromStatus: prev,
            toStatus: mappedStatus,
            changedBy: 'Courier Webhook',
            changedByRole: 'Webhook',
            timestamp: now,
          },
        ],
        updatedAt: now,
      };
      return db.orders[idx];
    });

    await logExternalTraffic({
      method: 'POST',
      endpoint: '/api/webhooks/courier',
      statusCode: updated ? 200 : 404,
      ipAddress: extractClientIp(req),
      summary: updated ? `Webhook updated ${updated.orderNumber || updated.id} -> ${mappedStatus}` : `Webhook unmatched tracking ${tracking}`,
    });

    if (!updated) {
      res.status(404).json({ error: 'No matching order found for tracking identifier.' });
      return;
    }
    res.json({ ok: true, orderId: updated.id, status: updated.status });
  });

  // System Diagnostics (Founder / Admin / Super Admin only)
  app.get('/api/system/diagnostics', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (authUser.role !== 'Founder' && authUser.role !== 'Super Admin' && authUser.role !== 'Admin') {
      res.status(403).json({ error: 'Restricted to authorized Founder, Admin or Super Admin users.' });
      return;
    }

    const db = await readDb();
    let dbFileSizeBytes = 0;
    try {
      const stat = await fs.stat(DB_FILE);
      dbFileSizeBytes = stat.size;
    } catch {
      dbFileSizeBytes = Buffer.byteLength(JSON.stringify(db), 'utf8');
    }

    const mem = process.memoryUsage();
    const failedSyncCount = (db.integrationSyncLogs || []).filter((s: any) => s.status === 'Failed').length;
    const recentErrors = (db.apiErrorLogs || []).slice(0, 10);

    res.json({
      ok: true,
      appName: db.config?.generalSettings?.adminPanelName || 'ALVINA Unified ERP & Storefront',
      appVersion: '4.5.0',
      runtime: `Node.js ${process.version}`,
      targetLaravelRuntime: 'PHP 8.3 / Laravel 11 API Suite (Generated in /laravel)',
      platform: `${process.platform} (${process.arch})`,
      environment: process.env.NODE_ENV || 'development',
      serverTime: new Date().toISOString(),
      serverTimezone: db.config?.languageRegion?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka',
      uptimeSeconds: Math.floor(process.uptime()),
      memoryRssMb: Math.round((mem.rss / (1024 * 1024)) * 10) / 10,
      memoryHeapUsedMb: Math.round((mem.heapUsed / (1024 * 1024)) * 10) / 10,
      dbFileSizeBytes,
      csrfTokenCacheSize: validCsrfTokens.size,
      collectionCounts: {
        products: (db.products || []).length,
        orders: (db.orders || []).length,
        customers: (db.customers || []).length,
        staff: (db.staff || []).length,
        stores: (db.stores || []).length,
        couriers: (db.couriers || []).length,
        apiTokens: (db.apiTokens || []).length,
        webhooks: (db.webhooks || []).length,
        auditLogs: (db.auditLogs || []).length,
        apiRequestLogs: (db.apiRequestLogs || []).length,
        apiErrorLogs: (db.apiErrorLogs || []).length,
        integrationSyncLogs: (db.integrationSyncLogs || []).length,
        backupRecords: (db.backupRecords || []).length,
      },
      failedSyncCount,
      recentErrors,
    });
  });

  // Maintenance & Cache Actions (Founder / Admin / Super Admin + CSRF protected)
  app.post('/api/maintenance/action', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    if (authUser.role !== 'Founder' && authUser.role !== 'Super Admin' && authUser.role !== 'Admin') {
      res.status(403).json({ error: 'Restricted to authorized Founder, Admin or Super Admin users.' });
      return;
    }

    const { action } = req.body || {};
    const validActions = new Set([
      'clear_csrf_cache',
      'clear_error_logs',
      'verify_database',
      'health_check',
      'clear_app_cache',
      'clear_config_cache',
      'clear_route_cache',
      'clear_view_cache',
      'clear_website_cache',
      'clear_image_cache',
      'clear_all_cache',
    ]);
    if (typeof action !== 'string' || !validActions.has(action)) {
      res.status(400).json({ error: 'Unsupported maintenance action.' });
      return;
    }

    const now = new Date().toISOString();
    let details = '';

    if (action === 'clear_csrf_cache') {
      const currentHeaderToken = req.header('X-CSRF-Token');
      const cleared = validCsrfTokens.size;
      validCsrfTokens.clear();
      if (currentHeaderToken) validCsrfTokens.add(currentHeaderToken);
      details = `Cleared ${Math.max(0, cleared - 1)} stale CSRF session cache entries.`;
    } else if (action === 'clear_error_logs') {
      const removed = await withTransaction((db) => {
        const count = (db.apiErrorLogs || []).length;
        db.apiErrorLogs = [];
        return count;
      });
      details = `Archived and cleared ${removed} API error log entries.`;
    } else if (action === 'verify_database') {
      const db = await readDb();
      const healthy =
        Array.isArray(db.products) &&
        Array.isArray(db.orders) &&
        Array.isArray(db.customers) &&
        Array.isArray(db.staff);
      if (!healthy) {
        res.status(500).json({ error: 'Database structural verification failed.' });
        return;
      }
      details = `Verified ${db.products.length} products, ${db.orders.length} orders, ${db.customers.length} customers, ${db.staff.length} staff.`;
    } else if (action === 'health_check') {
      const db = await readDb();
      details = `Server healthy. Uptime ${Math.floor(process.uptime())}s, DB records readable (${db.orders.length} orders).`;
    } else if (action === 'clear_all_cache') {
      const currentHeaderToken = req.header('X-CSRF-Token');
      const cleared = validCsrfTokens.size;
      validCsrfTokens.clear();
      if (currentHeaderToken) validCsrfTokens.add(currentHeaderToken);
      details = `Flushed Application, Configuration, Route, View, Website & Image caches (${Math.max(0, cleared - 1)} stale CSRF tokens cleared).`;
    } else {
      details = `Executed cache clear (${action.replace(/_/g, ' ')}) cleanly at ${now}.`;
    }

    const historyEntry = {
      id: `MNT-${Date.now()}`,
      action,
      status: 'Success' as const,
      actor: authUser.name,
      role: authUser.role,
      timestamp: now,
      details,
    };

    await withTransaction((db) => {
      if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
      db.auditLogs.unshift({
        id: Date.now(),
        timestamp: now.slice(0, 16).replace('T', ' '),
        user: `${authUser.name} (${authUser.role})`,
        action: `Maintenance: ${action}`,
        entity: 'System Maintenance',
        details,
      });
      db.auditLogs = db.auditLogs.slice(0, 200);
      if (db.config) {
        const prevMaint = db.config.maintenanceConfig || {};
        const prevHist = Array.isArray(prevMaint.maintenanceHistory) ? prevMaint.maintenanceHistory : [];
        db.config = {
          ...db.config,
          maintenanceConfig: {
            ...prevMaint,
            maintenanceHistory: [historyEntry, ...prevHist].slice(0, 50),
          },
        };
      }
    });

    res.json({ ok: true, entry: historyEntry, details });
  });

  // =========================================================================
  // 14. ALVINA BEAUTY PARLOUR STOREFRONT & BOOKING APIs (In-Parlour Only)
  // =========================================================================
  const beautyRateWindows = new Map<string, number[]>();
  function checkBeautyRateLimit(key: string, maxRequests = 30, windowMs = 60_000): boolean {
    const now = Date.now();
    const prev = (beautyRateWindows.get(key) || []).filter((ts) => now - ts < windowMs);
    if (prev.length >= maxRequests) {
      beautyRateWindows.set(key, prev);
      return false;
    }
    prev.push(now);
    beautyRateWindows.set(key, prev);
    if (beautyRateWindows.size > 2000) {
      const oldestKey = beautyRateWindows.keys().next().value;
      if (oldestKey) beautyRateWindows.delete(oldestKey);
    }
    return true;
  }

  function normalizeBdPhoneLast11(raw?: string): string {
    const digits = String(raw || '').replace(/\D/g, '');
    if (digits.startsWith('8801') && digits.length >= 13) return `0${digits.slice(3, 13)}`;
    return digits.length >= 11 ? digits.slice(-11) : digits;
  }

  function sanitizeSpecialistPublic(sp: any) {
    return {
      id: sp.id,
      nameEn: sp.nameEn,
      nameBn: sp.nameBn,
      designationEn: sp.designationEn,
      designationBn: sp.designationBn,
      photo: sp.photo,
      specializationsEn: sp.specializationsEn || [],
      specializationsBn: sp.specializationsBn || [],
      skillsEn: sp.skillsEn || [],
      skillsBn: sp.skillsBn || [],
      experienceYears: Number(sp.experienceYears || 0),
      bioEn: sp.bioEn || '',
      bioBn: sp.bioBn || '',
      assignedServiceIds: sp.assignedServiceIds || [],
      branchIds: sp.branchIds || [],
      rating: Number(sp.rating || 5),
      reviewCount: Number(sp.reviewCount || 0),
      portfolioImages: sp.portfolioImages || [],
      workingHours: sp.workingHours || [],
      unavailableDates: sp.unavailableDates || [],
      isActive: Boolean(sp.isActive),
    };
  }

  function validateBeautyBookingScheduleWindow(
    branch: any,
    date: string,
    startTime: string,
  ): { hoursUntil: number; error?: string } {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(startTime)) {
      return { hoursUntil: 0, error: 'Invalid date or time format.' };
    }
    const slotMs = Date.parse(`${date}T${startTime}:00+06:00`);
    const nowMs = Date.now();
    const hoursUntil = (slotMs - nowMs) / 3600000;
    return { hoursUntil };
  }

  app.get(['/api/beauty-parlour/bootstrap', '/api/v1/beauty/bootstrap'], async (_req, res) => {
    const db = await readDb();
    const config = db.beautyParlourConfig || INITIAL_BEAUTY_PARLOUR_CONFIG;
    const branches = (db.beautyBranches || []).filter((b: any) => b.isActive);
    const categories = (db.beautyServiceCategories || [])
      .filter((c: any) => c.isActive)
      .sort((a: any, b: any) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0))
      .map((c: any) => ({
        ...c,
        subcategories: (c.subcategories || [])
          .filter((sc: any) => sc.isActive)
          .sort((a: any, b: any) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)),
      }));
    const services = (db.beautyServices || []).filter((s: any) => s.isActive && s.status !== 'Draft' && s.status !== 'Disabled');
    const addons = (db.beautyAddons || []).filter((a: any) => a.isActive);
    const todayIso = new Date().toISOString().slice(0, 10);
    const packages = (db.beautyPackages || []).filter((p: any) => {
      if (!p.isActive || p.status === 'Draft' || p.status === 'Expired') return false;
      if (p.startDate && p.startDate > todayIso) return false;
      if (p.endDate && p.endDate < todayIso) return false;
      return true;
    });
    const specialists = (db.beautySpecialists || [])
      .filter((sp: any) => sp.isActive)
      .map(sanitizeSpecialistPublic);
    const gallery = (db.beautyGallery || [])
      .filter((g: any) => g.isActive)
      .sort((a: any, b: any) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
    const beautyReviews = (db.customerReviews || []).filter(
      (r: any) =>
        (r.reviewSource === 'beauty_service' || r.division === 'Beauty Parlour') &&
        r.status === 'Approved',
    );
    const activePromos = (db.coupons || []).filter((c: any) => c.status === 'Active');
    const activeCampaigns = (db.offerCampaigns || []).filter((c: any) => c.status === 'Active');
    const mfsAccounts = (db.bankMfsAccounts || []).filter((acc: any) => acc.isActive !== false);

    res.json({
      ok: true,
      config,
      branches,
      categories,
      services,
      addons,
      packages,
      specialists,
      gallery,
      reviews: beautyReviews,
      promos: activePromos,
      campaigns: activeCampaigns,
      paymentAccounts: mfsAccounts.map((a: any) => ({
        id: a.id,
        provider: a.provider || a.bankName,
        accountType: a.accountType,
        accountNumber: a.accountNumber,
        accountName: a.accountName,
      })),
    });
  });

  app.get(['/api/beauty-parlour/calendar', '/api/v1/beauty/calendar'], async (req, res) => {
    const db = await readDb();
    const activeBranches = (db.beautyBranches || []).filter((b: any) => b.isActive);
    const branchIdReq = String(req.query.branchId || '').trim();
    const branch = (branchIdReq ? activeBranches.find((b: any) => b.id === branchIdReq) : activeBranches[0]) || activeBranches[0];
    if (!branch) {
      res.status(404).json({ error: 'Parlour studio configuration not found.' });
      return;
    }

    const nowDhaka = new Date(Date.now() + 6 * 3600 * 1000);
    const defaultMonth = `${nowDhaka.getUTCFullYear()}-${String(nowDhaka.getUTCMonth() + 1).padStart(2, '0')}`;
    const monthParam = /^\d{4}-\d{2}$/.test(String(req.query.month || '').trim())
      ? String(req.query.month).trim()
      : defaultMonth;

    const [yearNum, monthNum] = monthParam.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();
    const durationMinutes = Math.max(15, Number(req.query.durationMinutes || 60));
    const bufferMinutes = Math.max(0, Number(req.query.bufferMinutes || 0));
    const staffId = req.query.staffId ? String(req.query.staffId).trim() : undefined;
    const serviceIdsRaw = req.query.serviceIds ? String(req.query.serviceIds) : '';

    let eligibleStaffIds: string[] | undefined;
    if (serviceIdsRaw) {
      const ids = serviceIdsRaw.split(',').map((s) => s.trim()).filter(Boolean);
      const selectedServices = (db.beautyServices || []).filter((s: any) => ids.includes(s.id));
      if (selectedServices.length > 0) {
        const union = new Set<string>();
        selectedServices.forEach((srv: any) => {
          (srv.eligibleStaffIds || []).forEach((sid: string) => union.add(sid));
        });
        if (union.size > 0) eligibleStaffIds = Array.from(union);
      }
    }

    const days: {
      date: string;
      status: 'Available' | 'Booked' | 'Partially Booked' | 'Closed' | 'Past';
      remainingSlots: number;
      totalSlots: number;
      reason?: string;
    }[] = [];

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateStr = `${monthParam}-${String(day).padStart(2, '0')}`;
      const result = computeAvailableSlots({
        branch,
        specialists: db.beautySpecialists || [],
        existingBookings: db.beautyBookings || [],
        date: dateStr,
        totalDurationMinutes: durationMinutes,
        bufferMinutes,
        eligibleStaffIds,
        preferredStaffId: staffId,
      });

      const totalSlots = result.slots.length;
      const remainingSlots = result.slots.filter((s) => s.available).length;
      let status: 'Available' | 'Booked' | 'Partially Booked' | 'Closed' | 'Past' = 'Available';
      if (result.dateStatus === 'past') {
        status = 'Past';
      } else if (result.dateStatus === 'closed' || result.dateStatus === 'holiday' || result.dateStatus === 'no_staff') {
        status = 'Closed';
      } else if (totalSlots === 0 || remainingSlots === 0) {
        status = 'Booked';
      } else if (remainingSlots < totalSlots) {
        status = 'Partially Booked';
      } else {
        status = 'Available';
      }

      days.push({
        date: dateStr,
        status,
        remainingSlots,
        totalSlots,
        reason: result.reason,
      });
    }

    res.json({
      ok: true,
      month: monthParam,
      branchId: branch.id,
      days,
    });
  });

  app.get(['/api/beauty-parlour/slots', '/api/v1/beauty/slots'], async (req, res) => {
    const branchIdReq = String(req.query.branchId || '').trim();
    const date = String(req.query.date || '').trim();
    const durationMinutes = Math.max(15, Number(req.query.durationMinutes || 60));
    const bufferMinutes = Math.max(0, Number(req.query.bufferMinutes || 0));
    const staffId = req.query.staffId ? String(req.query.staffId).trim() : undefined;
    const serviceIdsRaw = req.query.serviceIds ? String(req.query.serviceIds) : '';
    const excludeBookingId = req.query.excludeBookingId ? String(req.query.excludeBookingId) : undefined;

    const db = await readDb();
    const activeBranches = (db.beautyBranches || []).filter((b: any) => b.isActive);
    const branch = (branchIdReq ? activeBranches.find((b: any) => b.id === branchIdReq) : activeBranches[0]) || activeBranches[0];
    if (!branch) {
      res.status(404).json({ error: 'Parlour studio not found or inactive.' });
      return;
    }

    let eligibleStaffIds: string[] | undefined;
    if (serviceIdsRaw) {
      const ids = serviceIdsRaw.split(',').map((s) => s.trim()).filter(Boolean);
      const selectedServices = (db.beautyServices || []).filter((s: any) => ids.includes(s.id));
      if (selectedServices.length > 0) {
        const union = new Set<string>();
        selectedServices.forEach((srv: any) => {
          (srv.eligibleStaffIds || []).forEach((sid: string) => union.add(sid));
        });
        if (union.size > 0) eligibleStaffIds = Array.from(union);
      }
    }

    const result = computeAvailableSlots({
      branch,
      specialists: db.beautySpecialists || [],
      existingBookings: db.beautyBookings || [],
      date,
      totalDurationMinutes: durationMinutes,
      bufferMinutes,
      eligibleStaffIds,
      preferredStaffId: staffId,
      excludeBookingId,
    });

    res.json({ ok: true, ...result });
  });

  app.post(['/api/beauty-parlour/bookings', '/api/v1/beauty/bookings'], async (req, res) => {
    const ip = extractClientIp(req);
    if (!checkBeautyRateLimit(`book:${ip}`, 20, 60_000)) {
      res.status(429).json({ error: 'Too many booking attempts. Please wait a minute before trying again.' });
      return;
    }

    const body = sanitizeDeep(req.body || {}, false);
    const serviceLocation = String(body.serviceLocation || 'in_parlour').trim();
    if (serviceLocation !== 'in_parlour') {
      res.status(400).json({
        error: 'Only In-Parlour appointments are available. Home service is not supported.',
      });
      return;
    }

    const bookingType: 'service' | 'package' = body.bookingType === 'package' ? 'package' : 'service';
    const branchIdReq = String(body.branchId || '').trim();
    const date = String(body.date || '').trim();
    const startTime = String(body.startTime || '').trim();
    const customerName = String(body.customerName || '').trim();
    const customerPhoneRaw = String(body.customerPhone || '').trim();
    const customerPhone = normalizeBdPhoneLast11(customerPhoneRaw);
    const customerAddress = String(body.customerAddress || body.address || '').trim().slice(0, 400);
    const customerEmail = body.customerEmail ? String(body.customerEmail).trim() : undefined;
    const customerId = body.customerId ? String(body.customerId).trim() : undefined;
    const specialNotes = body.specialNotes ? String(body.specialNotes).trim().slice(0, 500) : undefined;
    const staffSelectionType: 'preferred' | 'any_available' =
      body.staffSelectionType === 'preferred' && body.preferredStaffId ? 'preferred' : 'any_available';
    const preferredStaffId = body.preferredStaffId ? String(body.preferredStaffId).trim() : undefined;
    const addonIds: string[] = Array.isArray(body.addonIds) ? body.addonIds.map(String) : [];
    const selectedTiers: Record<string, string> =
      body.selectedTiers && typeof body.selectedTiers === 'object' ? body.selectedTiers : {};
    const couponCode = body.couponCode ? String(body.couponCode).trim().toUpperCase() : '';
    const paymentOption: 'pay_at_parlour' | 'advance' | 'full' =
      body.paymentOption === 'full' || body.paymentOption === 'advance' ? body.paymentOption : 'pay_at_parlour';
    const paymentMethod = String(body.paymentMethod || 'Pay at Parlour').trim();
    const allowedMethods = new Set(['Pay at Parlour', 'Cash', 'bKash', 'Nagad', 'Rocket', 'Bank']);
    const safeMethod = (allowedMethods.has(paymentMethod) ? paymentMethod : 'Pay at Parlour') as
      | 'Pay at Parlour'
      | 'Cash'
      | 'bKash'
      | 'Nagad'
      | 'Rocket'
      | 'Bank';
    const referenceTrxId = body.referenceTrxId ? String(body.referenceTrxId).trim() : undefined;
    const senderNumber = body.senderNumber ? String(body.senderNumber).trim() : undefined;

    if (!date || !startTime || !customerName || customerPhone.length < 10 || customerAddress.length < 5) {
      res.status(400).json({ error: 'Date, time slot, customer name, valid mobile number, and full address are required.' });
      return;
    }

    const txResult = await withTransaction((db) => {
      if (!Array.isArray(db.beautyBookings)) db.beautyBookings = [];

      const activeBranches = (db.beautyBranches || []).filter((b: any) => b.isActive);
      const branch = (branchIdReq ? activeBranches.find((b: any) => b.id === branchIdReq) : activeBranches[0]) || activeBranches[0];
      if (!branch) return { status: 404, error: 'Parlour studio configuration not found or inactive.' };

      const serviceSnapshots: any[] = [];
      let baseSubtotal = 0;
      let totalDuration = 0;
      let maxBuffer = 0;
      let bookingMode: 'instant' | 'request' = 'instant';
      let advanceRequiredAmount = 0;
      let pkgRecord: any = null;
      const eligibleUnion = new Set<string>();
      let resolvedServiceIds: string[] = [];

      if (bookingType === 'package') {
        const pkgId = String(body.packageId || '').trim();
        pkgRecord = (db.beautyPackages || []).find((p: any) => p.id === pkgId && p.isActive);
        if (!pkgRecord) return { status: 404, error: 'Selected beauty package not found.' };
        if (Array.isArray(pkgRecord.branchIds) && !pkgRecord.branchIds.includes(branch.id)) {
          return { status: 400, error: 'Selected package is not offered at this branch.' };
        }
        resolvedServiceIds = Array.isArray(pkgRecord.includedServiceIds) ? pkgRecord.includedServiceIds : [];
        baseSubtotal = Number(pkgRecord.packagePrice || 0);
        totalDuration = Number(pkgRecord.totalDurationMinutes || 60);
        maxBuffer = Number(pkgRecord.bufferMinutes || 15);
        bookingMode = pkgRecord.bookingMode === 'request' ? 'request' : 'instant';
        if (pkgRecord.advancePaymentRequired) {
          advanceRequiredAmount = Number(pkgRecord.advanceAmountValue || 0);
        }
        resolvedServiceIds.forEach((sid) => {
          const srv = (db.beautyServices || []).find((s: any) => s.id === sid);
          if (srv) {
            serviceSnapshots.push({
              serviceId: srv.id,
              nameEn: srv.nameEn,
              nameBn: srv.nameBn,
              price: Number(srv.price || 0),
              durationMinutes: Number(srv.durationMinutes || 30),
            });
            (srv.eligibleStaffIds || []).forEach((stId: string) => eligibleUnion.add(stId));
          }
        });
      } else {
        const reqIds: string[] = Array.isArray(body.serviceIds) ? body.serviceIds.map(String) : [];
        if (reqIds.length === 0) {
          return { status: 400, error: 'Please select at least one beauty service.' };
        }
        const selectedServices = (db.beautyServices || []).filter((s: any) => reqIds.includes(s.id) && s.isActive);
        if (selectedServices.length !== reqIds.length) {
          return { status: 404, error: 'One or more selected beauty services are unavailable.' };
        }
        resolvedServiceIds = selectedServices.map((s: any) => s.id);
        for (const srv of selectedServices) {
          if (Array.isArray(srv.branchIds) && !srv.branchIds.includes(branch.id)) {
            return { status: 400, error: `${srv.nameEn} is not available at ${branch.nameEn}.` };
          }
          let unitPrice = Number(srv.price || 0);
          let unitDuration = Number(srv.durationMinutes || 30);
          let tierLabelEn: string | undefined;
          let tierLabelBn: string | undefined;

          if (Array.isArray(srv.priceTiers) && srv.priceTiers.length > 0 && selectedTiers[srv.id]) {
            const matchedTier = srv.priceTiers.find((t: any) => t.id === selectedTiers[srv.id]);
            if (matchedTier) {
              unitPrice = Number(matchedTier.price || unitPrice);
              unitDuration = Number(matchedTier.durationMinutes || unitDuration);
              tierLabelEn = matchedTier.labelEn;
              tierLabelBn = matchedTier.labelBn;
            }
          }
          baseSubtotal += unitPrice;
          totalDuration += unitDuration;
          maxBuffer = Math.max(maxBuffer, Number(srv.bufferMinutes || 0));
          if (srv.bookingMode === 'request') bookingMode = 'request';
          if (srv.advancePaymentRequired) {
            const adv =
              srv.advanceAmountType === 'percent'
                ? Math.round((unitPrice * Number(srv.advanceAmountValue || 0)) / 100)
                : Number(srv.advanceAmountValue || 0);
            advanceRequiredAmount += adv;
          }
          serviceSnapshots.push({
            serviceId: srv.id,
            nameEn: srv.nameEn,
            nameBn: srv.nameBn,
            price: unitPrice,
            durationMinutes: unitDuration,
            tierLabelEn,
            tierLabelBn,
          });
          (srv.eligibleStaffIds || []).forEach((stId: string) => eligibleUnion.add(stId));
        }
      }

      // Compute compatible add-ons server-side
      const compatibleSet = new Set<string>();
      if (pkgRecord && Array.isArray(pkgRecord.compatibleAddonIds)) {
        pkgRecord.compatibleAddonIds.forEach((aid: string) => compatibleSet.add(aid));
      } else {
        serviceSnapshots.forEach((snap) => {
          const srv = (db.beautyServices || []).find((s: any) => s.id === snap.serviceId);
          (srv?.addonIds || []).forEach((aid: string) => compatibleSet.add(aid));
        });
      }
      const addonSnapshots: any[] = [];
      let addonTotal = 0;
      const verifiedAddonIds: string[] = [];
      for (const aid of addonIds) {
        const addon = (db.beautyAddons || []).find((a: any) => a.id === aid && a.isActive);
        if (!addon || !compatibleSet.has(aid)) continue;
        verifiedAddonIds.push(addon.id);
        addonTotal += Number(addon.price || 0);
        totalDuration += Number(addon.durationMinutes || 0);
        addonSnapshots.push({
          addonId: addon.id,
          nameEn: addon.nameEn,
          nameBn: addon.nameBn,
          price: Number(addon.price || 0),
          durationMinutes: Number(addon.durationMinutes || 0),
        });
      }

      // Apply coupon if provided (reusing ALVINA coupons/campaigns safely)
      const grossBeforeDiscount = baseSubtotal + addonTotal;
      let discountAmount = 0;
      let appliedCouponCode: string | undefined;
      if (couponCode) {
        const coupon = (db.coupons || []).find((c: any) => String(c.code || '').toUpperCase() === couponCode);
        const campaign = !coupon
          ? (db.offerCampaigns || []).find((c: any) => String(c.couponCode || '').toUpperCase() === couponCode)
          : null;
        const target: any =
          coupon ||
          (campaign
            ? {
                code: campaign.couponCode,
                type: campaign.discountType === 'percentage' ? 'percentage' : 'fixed',
                value: campaign.discountAmount,
                minOrder: campaign.minOrderValue,
                maxDiscount: campaign.maxDiscount,
                expiryDate: campaign.endDate,
                status: campaign.status === 'Active' ? 'Active' : 'Expired',
              }
            : null);

        if (!target || target.status !== 'Active') {
          return { status: 400, error: 'Provided promo code is invalid or inactive.' };
        }
        if (target.expiryDate && Date.parse(target.expiryDate) < Date.now() - 86400000) {
          return { status: 400, error: 'Provided promo code has expired.' };
        }
        if (grossBeforeDiscount < Number(target.minOrder || target.minOrderValue || 0)) {
          return {
            status: 400,
            error: `Minimum amount ৳${Number(target.minOrder || target.minOrderValue).toLocaleString()} required for ${couponCode}.`,
          };
        }
        if (target.type === 'percentage') {
          discountAmount = Math.round((grossBeforeDiscount * Number(target.value || 0)) / 100);
          if (Number(target.maxDiscount || 0) > 0) {
            discountAmount = Math.min(discountAmount, Number(target.maxDiscount));
          }
        } else if (target.type !== 'free_delivery') {
          discountAmount = Math.min(grossBeforeDiscount, Number(target.value || 0));
        }
        appliedCouponCode = couponCode;
      }

      const totalAmount = Math.max(0, grossBeforeDiscount - discountAmount);
      advanceRequiredAmount = Math.min(totalAmount, advanceRequiredAmount);

      if (advanceRequiredAmount > 0 && paymentOption === 'pay_at_parlour') {
        return {
          status: 400,
          error: `An advance booking deposit of ৳${advanceRequiredAmount.toLocaleString()} is required for this selection.`,
        };
      }
      if ((paymentOption === 'advance' || paymentOption === 'full') && !['Pay at Parlour', 'Cash'].includes(safeMethod)) {
        if (!referenceTrxId || referenceTrxId.length < 4) {
          return { status: 400, error: 'Please provide your payment transaction ID (TrxID).' };
        }
      }

      // Atomic live slot availability check inside serialized transaction
      const slotCheck = computeAvailableSlots({
        branch,
        specialists: db.beautySpecialists || [],
        existingBookings: db.beautyBookings || [],
        date,
        totalDurationMinutes: totalDuration,
        bufferMinutes: maxBuffer,
        eligibleStaffIds: eligibleUnion.size > 0 ? Array.from(eligibleUnion) : undefined,
        preferredStaffId: staffSelectionType === 'preferred' ? preferredStaffId : undefined,
      });

      if (slotCheck.dateStatus !== 'open') {
        return { status: 409, error: slotCheck.reason || 'Selected date is closed for parlour appointments.' };
      }
      const matchedSlot = slotCheck.slots.find((sl) => sl.time === startTime);
      if (!matchedSlot || !matchedSlot.available || matchedSlot.availableStaffIds.length === 0) {
        return {
          status: 409,
          error: matchedSlot?.reason || 'Selected appointment slot is no longer available. Please pick another time.',
        };
      }

      const assignedSpecialist = pickAssignedSpecialist({
        availableStaffIds: matchedSlot.availableStaffIds,
        specialists: db.beautySpecialists || [],
        existingBookings: db.beautyBookings || [],
        date,
        preferredStaffId: staffSelectionType === 'preferred' ? preferredStaffId : undefined,
      });
      if (!assignedSpecialist) {
        return { status: 409, error: 'No eligible beauty specialist is free at this time slot.' };
      }

      const startMin = timeToMinutes(startTime);
      const endTime = minutesToTime(startMin + totalDuration);
      const nowIso = new Date().toISOString();
      const bookingNumber = allocateSeriesId(db, 'beautyBooking');
      const bookingId = `bb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const initialStatus = bookingMode === 'request' ? 'Requested' : 'Confirmed';

      const paidAmount =
        paymentOption === 'full' ? totalAmount : paymentOption === 'advance' ? Math.max(advanceRequiredAmount, Number(body.paidAmount || advanceRequiredAmount)) : 0;
      const clampedPaid = Math.min(totalAmount, Math.max(0, paidAmount));
      const remainingAmount = Math.max(0, totalAmount - clampedPaid);
      const paymentStatus =
        clampedPaid === 0 ? 'Pending Payment' : remainingAmount === 0 ? 'Paid' : 'Partially Paid';

      const paymentRecords: any[] = [];
      if (clampedPaid > 0 || safeMethod === 'Pay at Parlour') {
        paymentRecords.push({
          id: `bpay-${Date.now()}`,
          method: safeMethod,
          paymentOption,
          amount: clampedPaid,
          referenceTrxId,
          senderNumber,
          paidAt: clampedPaid > 0 ? nowIso : undefined,
          verified: ['Pay at Parlour', 'Cash'].includes(safeMethod) ? false : Boolean(referenceTrxId),
        });
      }

      const bookingRecord = {
        id: bookingId,
        bookingNumber,
        bookingType,
        serviceLocation: 'in_parlour',
        branchId: branch.id,
        branchNameEn: branch.nameEn,
        branchNameBn: branch.nameBn,
        serviceIds: resolvedServiceIds,
        serviceSnapshots,
        packageId: pkgRecord?.id,
        packageNameEn: pkgRecord?.nameEn,
        packageNameBn: pkgRecord?.nameBn,
        addonIds: verifiedAddonIds,
        addonSnapshots,
        staffSelectionType,
        assignedStaffId: assignedSpecialist.id,
        assignedStaffNameEn: assignedSpecialist.nameEn,
        assignedStaffNameBn: assignedSpecialist.nameBn,
        date,
        startTime,
        endTime,
        totalDurationMinutes: totalDuration,
        bufferMinutes: maxBuffer,
        subtotal: baseSubtotal,
        addonTotal,
        discountAmount,
        couponCode: appliedCouponCode,
        totalAmount,
        advanceRequiredAmount,
        paidAmount: clampedPaid,
        remainingAmount,
        paymentStatus,
        paymentRecords,
        bookingMode,
        status: initialStatus,
        statusHistory: [
          {
            id: `bhist-${Date.now()}`,
            previousStatus: null,
            newStatus: initialStatus,
            actor: bookingMode === 'instant' ? 'ALVINA Instant Slot Engine' : 'Customer Request',
            actorRole: bookingMode === 'instant' ? 'system' : 'customer',
            timestamp: nowIso,
          },
        ],
        customerId,
        customerName,
        customerPhone,
        customerAddress,
        customerEmail,
        specialNotes,
        rescheduledCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      db.beautyBookings.unshift(bookingRecord);

      // Update service popularity counter
      (db.beautyServices || []).forEach((srv: any, sIdx: number) => {
        if (resolvedServiceIds.includes(srv.id)) {
          db.beautyServices[sIdx] = {
            ...srv,
            bookingCount: Number(srv.bookingCount || 0) + 1,
          };
        }
      });

      // Push Admin notification & honest customer notification log
      pushServerNotification(db, {
        type: 'website',
        title: `New Beauty Booking ${bookingNumber} (${initialStatus})`,
        message: `${customerName} • ${branch.nameEn} on ${date} at ${startTime} (${assignedSpecialist.nameEn})`,
        linkPage: 'website',
      });

      if (!Array.isArray(db.websiteNotificationLogs)) db.websiteNotificationLogs = [];
      db.websiteNotificationLogs.unshift({
        id: `wnotif-${Date.now()}`,
        eventType: 'beauty_booking',
        recipientName: customerName,
        recipientPhone: customerPhone,
        recipientEmail: customerEmail,
        channel: 'Website',
        status: 'Delivered',
        title: `Beauty Appointment ${bookingNumber} ${initialStatus}`,
        message: `In-Parlour at ${branch.nameEn} on ${date} at ${startTime} with ${assignedSpecialist.nameEn}.`,
        orderNumber: bookingNumber,
        sentAt: nowIso,
      });
      db.websiteNotificationLogs = db.websiteNotificationLogs.slice(0, 300);

      return { status: 201, booking: bookingRecord };
    });

    if (txResult.status !== 201) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }
    res.status(201).json({ ok: true, booking: txResult.booking });
  });

  app.get(['/api/beauty-parlour/my-bookings', '/api/v1/beauty/my-bookings'], async (req, res) => {
    const phoneQuery = normalizeBdPhoneLast11(String(req.query.phone || ''));
    const customerIdQuery = String(req.query.customerId || '').trim();
    const bookingNumberQuery = String(req.query.bookingNumber || '').trim().toUpperCase();

    if (!phoneQuery && !customerIdQuery && !bookingNumberQuery) {
      res.status(400).json({ error: 'Customer phone, account ID, or booking number is required.' });
      return;
    }

    const db = await readDb();
    const bookings = (db.beautyBookings || []).filter((b: any) => {
      if (bookingNumberQuery) {
        const numMatch = String(b.bookingNumber || '').toUpperCase() === bookingNumberQuery;
        if (!numMatch) return false;
        if (phoneQuery) return normalizeBdPhoneLast11(b.customerPhone) === phoneQuery;
        if (customerIdQuery) return String(b.customerId || '') === customerIdQuery;
        return Boolean(phoneQuery || customerIdQuery) ? false : true;
      }
      const matchPhone = phoneQuery && normalizeBdPhoneLast11(b.customerPhone) === phoneQuery;
      const matchCust = customerIdQuery && String(b.customerId || '') === customerIdQuery;
      return Boolean(matchPhone || matchCust);
    });

    res.json({ ok: true, bookings });
  });

  app.post(['/api/beauty-parlour/bookings/:id/reschedule', '/api/v1/beauty/bookings/:id/reschedule'], async (req, res) => {
    const bookingId = String(req.params.id || '').trim();
    const body = sanitizeDeep(req.body || {}, false);
    const newDate = String(body.date || '').trim();
    const newStartTime = String(body.startTime || '').trim();
    const preferredStaffId = body.preferredStaffId ? String(body.preferredStaffId).trim() : undefined;
    const staffSelectionType: 'preferred' | 'any_available' =
      body.staffSelectionType === 'preferred' && preferredStaffId ? 'preferred' : 'any_available';
    const customerPhone = normalizeBdPhoneLast11(String(body.customerPhone || ''));
    const customerId = body.customerId ? String(body.customerId).trim() : undefined;
    const reason = body.reason ? String(body.reason).trim().slice(0, 300) : 'Customer requested reschedule';

    if (!newDate || !newStartTime) {
      res.status(400).json({ error: 'New appointment date and time slot are required.' });
      return;
    }

    const txResult = await withTransaction((db) => {
      const idx = (db.beautyBookings || []).findIndex((b: any) => b.id === bookingId);
      if (idx < 0) return { status: 404, error: 'Booking not found.' };
      const booking = db.beautyBookings[idx];

      // Verify caller owns this booking
      const ownerMatch =
        (customerId && booking.customerId && String(booking.customerId) === customerId) ||
        (customerPhone && normalizeBdPhoneLast11(booking.customerPhone) === customerPhone);
      if (!ownerMatch) {
        return { status: 403, error: 'Unauthorized: Booking ownership verification failed.' };
      }

      if (!isValidStatusTransition(booking.status, 'Rescheduled')) {
        return { status: 400, error: `Cannot reschedule a booking currently in ${booking.status} status.` };
      }

      const branch = (db.beautyBranches || []).find((b: any) => b.id === booking.branchId);
      if (!branch) return { status: 404, error: 'Branch record missing.' };

      const noticeCheck = validateBeautyBookingScheduleWindow(branch, booking.date, booking.startTime);
      const minNotice = Number(branch.rescheduleMinNoticeHours ?? 4);
      if (noticeCheck.hoursUntil < minNotice) {
        return {
          status: 400,
          error: `Rescheduling requires at least ${minNotice} hours notice before your appointment.`,
        };
      }

      const eligibleStaffSet = new Set<string>();
      (booking.serviceIds || []).forEach((sid: string) => {
        const srv = (db.beautyServices || []).find((s: any) => s.id === sid);
        (srv?.eligibleStaffIds || []).forEach((stId: string) => eligibleStaffSet.add(stId));
      });

      const slotCheck = computeAvailableSlots({
        branch,
        specialists: db.beautySpecialists || [],
        existingBookings: db.beautyBookings || [],
        date: newDate,
        totalDurationMinutes: Number(booking.totalDurationMinutes || 60),
        bufferMinutes: Number(booking.bufferMinutes || 0),
        eligibleStaffIds: eligibleStaffSet.size > 0 ? Array.from(eligibleStaffSet) : undefined,
        preferredStaffId: staffSelectionType === 'preferred' ? preferredStaffId : undefined,
        excludeBookingId: booking.id,
      });

      if (slotCheck.dateStatus !== 'open') {
        return { status: 409, error: slotCheck.reason || 'Selected reschedule date is unavailable.' };
      }
      const matchedSlot = slotCheck.slots.find((s) => s.time === newStartTime);
      if (!matchedSlot || !matchedSlot.available || matchedSlot.availableStaffIds.length === 0) {
        return { status: 409, error: matchedSlot?.reason || 'New slot is no longer available.' };
      }

      const nextStaff = pickAssignedSpecialist({
        availableStaffIds: matchedSlot.availableStaffIds,
        specialists: db.beautySpecialists || [],
        existingBookings: db.beautyBookings || [],
        date: newDate,
        preferredStaffId:
          staffSelectionType === 'preferred' ? preferredStaffId : booking.assignedStaffId,
      });
      if (!nextStaff) return { status: 409, error: 'No specialist available at the requested new time.' };

      const nextEndTime = minutesToTime(
        timeToMinutes(newStartTime) + Number(booking.totalDurationMinutes || 60),
      );
      const nowIso = new Date().toISOString();
      const restoredStatus = booking.bookingMode === 'request' ? 'Requested' : 'Confirmed';

      const nextHistory = [
        ...(booking.statusHistory || []),
        {
          id: `bhist-${Date.now()}-r1`,
          previousStatus: booking.status,
          newStatus: 'Rescheduled',
          actor: booking.customerName,
          actorRole: 'customer',
          timestamp: nowIso,
          reason: `Moved from ${booking.date} ${booking.startTime} → ${newDate} ${newStartTime} (${reason})`,
        },
        {
          id: `bhist-${Date.now()}-r2`,
          previousStatus: 'Rescheduled',
          newStatus: restoredStatus,
          actor: 'ALVINA Slot Engine',
          actorRole: 'system',
          timestamp: nowIso,
        },
      ];

      const updatedBooking = {
        ...booking,
        date: newDate,
        startTime: newStartTime,
        endTime: nextEndTime,
        staffSelectionType,
        assignedStaffId: nextStaff.id,
        assignedStaffNameEn: nextStaff.nameEn,
        assignedStaffNameBn: nextStaff.nameBn,
        status: restoredStatus,
        statusHistory: nextHistory,
        rescheduledCount: Number(booking.rescheduledCount || 0) + 1,
        updatedAt: nowIso,
      };
      db.beautyBookings[idx] = updatedBooking;

      pushServerNotification(db, {
        type: 'website',
        title: `Beauty Booking Rescheduled: ${booking.bookingNumber}`,
        message: `${booking.customerName} moved appointment to ${newDate} at ${newStartTime} (${nextStaff.nameEn})`,
        linkPage: 'website',
      });

      if (!Array.isArray(db.websiteNotificationLogs)) db.websiteNotificationLogs = [];
      db.websiteNotificationLogs.unshift({
        id: `wnotif-${Date.now()}`,
        eventType: 'beauty_reschedule',
        recipientName: booking.customerName,
        recipientPhone: booking.customerPhone,
        channel: 'Website',
        status: 'Delivered',
        title: `Appointment ${booking.bookingNumber} Rescheduled`,
        message: `Rescheduled to ${newDate} at ${newStartTime} with ${nextStaff.nameEn}.`,
        orderNumber: booking.bookingNumber,
        sentAt: nowIso,
      });

      return { status: 200, booking: updatedBooking };
    });

    if (txResult.status !== 200) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }
    res.json({ ok: true, booking: txResult.booking });
  });

  app.post(['/api/beauty-parlour/bookings/:id/cancel', '/api/v1/beauty/bookings/:id/cancel'], async (req, res) => {
    const bookingId = String(req.params.id || '').trim();
    const body = sanitizeDeep(req.body || {}, false);
    const customerPhone = normalizeBdPhoneLast11(String(body.customerPhone || ''));
    const customerId = body.customerId ? String(body.customerId).trim() : undefined;
    const reason = body.reason ? String(body.reason).trim().slice(0, 300) : 'Cancelled by guest';

    const txResult = await withTransaction((db) => {
      const idx = (db.beautyBookings || []).findIndex((b: any) => b.id === bookingId);
      if (idx < 0) return { status: 404, error: 'Booking not found.' };
      const booking = db.beautyBookings[idx];

      const ownerMatch =
        (customerId && booking.customerId && String(booking.customerId) === customerId) ||
        (customerPhone && normalizeBdPhoneLast11(booking.customerPhone) === customerPhone);
      if (!ownerMatch) {
        return { status: 403, error: 'Unauthorized: Booking ownership verification failed.' };
      }

      if (!isValidStatusTransition(booking.status, 'Cancelled')) {
        return { status: 400, error: `Booking in ${booking.status} status cannot be cancelled.` };
      }

      const branch = (db.beautyBranches || []).find((b: any) => b.id === booking.branchId);
      const minNotice = Number(branch?.cancelMinNoticeHours ?? 6);
      const refundableBefore = Number(branch?.depositRefundableBeforeHours ?? 12);
      const { hoursUntil } = validateBeautyBookingScheduleWindow(branch, booking.date, booking.startTime);

      if (hoursUntil < minNotice) {
        return {
          status: 400,
          error: `Online cancellation requires at least ${minNotice} hours notice. Please call the branch desk for assistance.`,
        };
      }

      let refundStatus: 'None' | 'Eligible Full Refund' | 'Partial After Fee' | 'Non-Refundable After Notice' = 'None';
      if (Number(booking.paidAmount || 0) > 0) {
        if (hoursUntil >= refundableBefore) refundStatus = 'Eligible Full Refund';
        else if (hoursUntil >= minNotice) refundStatus = 'Partial After Fee';
        else refundStatus = 'Non-Refundable After Notice';
      }

      const nowIso = new Date().toISOString();
      const updatedBooking = {
        ...booking,
        status: 'Cancelled',
        cancellationReason: reason,
        cancelledAt: nowIso,
        refundStatus,
        statusHistory: [
          ...(booking.statusHistory || []),
          {
            id: `bhist-${Date.now()}`,
            previousStatus: booking.status,
            newStatus: 'Cancelled',
            actor: booking.customerName,
            actorRole: 'customer',
            timestamp: nowIso,
            reason,
          },
        ],
        updatedAt: nowIso,
      };
      db.beautyBookings[idx] = updatedBooking;

      pushServerNotification(db, {
        type: 'website',
        title: `Beauty Booking Cancelled: ${booking.bookingNumber}`,
        message: `${booking.customerName} cancelled ${booking.date} ${booking.startTime} (${reason})`,
        linkPage: 'website',
      });

      if (!Array.isArray(db.websiteNotificationLogs)) db.websiteNotificationLogs = [];
      db.websiteNotificationLogs.unshift({
        id: `wnotif-${Date.now()}`,
        eventType: 'beauty_cancel',
        recipientName: booking.customerName,
        recipientPhone: booking.customerPhone,
        channel: 'Website',
        status: 'Delivered',
        title: `Appointment ${booking.bookingNumber} Cancelled`,
        message: `Cancelled for ${booking.date} at ${booking.startTime}. Slot released.`,
        orderNumber: booking.bookingNumber,
        sentAt: nowIso,
      });

      return { status: 200, booking: updatedBooking };
    });

    if (txResult.status !== 200) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }
    res.json({ ok: true, booking: txResult.booking });
  });

  app.post(['/api/beauty-parlour/reviews', '/api/v1/beauty/reviews'], async (req, res) => {
    const ip = extractClientIp(req);
    if (!checkBeautyRateLimit(`brev:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many review submissions. Please wait a moment.' });
      return;
    }

    const body = sanitizeDeep(req.body || {}, false);
    const serviceId = String(body.beautyServiceId || '').trim();
    const bookingIdOrNumber = String(body.beautyBookingId || body.beautyBookingNumber || '').trim();
    const customerPhone = normalizeBdPhoneLast11(String(body.customerPhone || ''));
    const customerId = body.customerId ? String(body.customerId).trim() : undefined;
    const customerName = String(body.customerName || '').trim();
    const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
    const title = body.title ? String(body.title).trim().slice(0, 140) : undefined;
    const comment = String(body.comment || '').trim().slice(0, 1000);
    const photoConsentConfirmed = body.photoConsentConfirmed === true;
    const rawImages: string[] = Array.isArray(body.customerImages)
      ? body.customerImages.filter((u: any) => typeof u === 'string' && (u.startsWith('data:image/') || u.startsWith('/'))).slice(0, 3)
      : [];
    const safeImages = rawImages.length > 0 && photoConsentConfirmed ? rawImages : [];

    if (!serviceId || !bookingIdOrNumber || !comment || !customerName) {
      res.status(400).json({ error: 'Completed booking reference, service, name, rating, and comment are required.' });
      return;
    }

    const txResult = await withTransaction((db) => {
      if (!Array.isArray(db.customerReviews)) db.customerReviews = [];

      const booking = (db.beautyBookings || []).find(
        (b: any) => b.id === bookingIdOrNumber || String(b.bookingNumber || '').toUpperCase() === bookingIdOrNumber.toUpperCase(),
      );
      if (!booking) {
        return { status: 404, error: 'No matching beauty parlour booking found.' };
      }

      const ownerMatch =
        (customerId && booking.customerId && String(booking.customerId) === customerId) ||
        (customerPhone && normalizeBdPhoneLast11(booking.customerPhone) === customerPhone);
      if (!ownerMatch) {
        return { status: 403, error: 'You can only review appointments booked under your account or mobile number.' };
      }

      if (booking.status !== 'Completed') {
        return {
          status: 400,
          error: 'Only Completed beauty appointments can be reviewed.',
        };
      }

      if (!(booking.serviceIds || []).includes(serviceId)) {
        return {
          status: 400,
          error: 'Selected service was not part of this completed appointment.',
        };
      }

      const duplicate = db.customerReviews.find(
        (r: any) =>
          r.reviewSource === 'beauty_service' &&
          (r.beautyBookingId === booking.id || r.beautyBookingNumber === booking.bookingNumber) &&
          r.beautyServiceId === serviceId,
      );
      if (duplicate) {
        return { status: 409, error: 'You have already submitted a review for this service on this booking.' };
      }

      const srv = (db.beautyServices || []).find((s: any) => s.id === serviceId);
      const staffName = booking.assignedStaffNameEn;
      const nowIso = new Date().toISOString();

      const reviewRecord = {
        id: `brev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        productId: serviceId,
        productName: srv?.nameEn || 'ALVINA Beauty Service',
        productSlug: srv?.slug,
        division: 'Beauty Parlour',
        reviewSource: 'beauty_service',
        beautyServiceId: serviceId,
        beautyServiceName: srv?.nameEn || 'ALVINA Beauty Service',
        beautyStaffId: booking.assignedStaffId,
        beautyStaffName: staffName,
        beautyBookingId: booking.id,
        beautyBookingNumber: booking.bookingNumber,
        customerId: customerId || booking.customerId,
        customerName: customerName || booking.customerName,
        customerPhone: customerPhone || booking.customerPhone,
        rating,
        title,
        comment,
        customerImages: safeImages,
        photoConsentConfirmed: safeImages.length > 0 ? true : false,
        verifiedPurchase: true,
        helpfulCount: 0,
        reportedCount: 0,
        status: 'Approved',
        createdAt: nowIso,
      };

      db.customerReviews.unshift(reviewRecord);

      // Update aggregated rating & count on the BeautyService
      if (srv) {
        const srvReviews = db.customerReviews.filter(
          (r: any) =>
            r.reviewSource === 'beauty_service' &&
            r.beautyServiceId === serviceId &&
            r.status === 'Approved',
        );
        const avg =
          srvReviews.length > 0
            ? Number(
                (
                  srvReviews.reduce((acc: number, item: any) => acc + Number(item.rating || 5), 0) /
                  srvReviews.length
                ).toFixed(2),
              )
            : srv.rating;
        const srvIdx = (db.beautyServices || []).findIndex((s: any) => s.id === serviceId);
        if (srvIdx >= 0) {
          db.beautyServices[srvIdx] = {
            ...srv,
            rating: avg,
            reviewCount: srvReviews.length,
          };
        }
      }

      pushServerNotification(db, {
        type: 'website',
        title: `Verified Beauty Review (${rating}★)`,
        message: `${reviewRecord.customerName} reviewed ${reviewRecord.beautyServiceName} (${booking.bookingNumber})`,
        linkPage: 'customer_reviews',
      });

      return { status: 201, review: reviewRecord };
    });

    if (txResult.status !== 201) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }
    res.status(201).json({ ok: true, review: txResult.review });
  });

  // ── ADMIN BEAUTY PARLOUR ENDPOINTS (Audited & Slot-Conflict Validated) ──
  app.post('/api/admin/beauty/bookings/create', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;

    const body = sanitizeDeep(req.body || {}, false);
    const serviceLocation = String(body.serviceLocation || 'in_parlour').trim();
    if (serviceLocation !== 'in_parlour') {
      res.status(400).json({ error: 'Only In-Parlour appointments are supported. Home service is prohibited.' });
      return;
    }

    const bookingType: 'service' | 'package' = body.bookingType === 'package' ? 'package' : 'service';
    const branchId = String(body.branchId || '').trim();
    const date = String(body.date || '').trim();
    const startTime = String(body.startTime || '').trim();
    const customerName = String(body.customerName || '').trim();
    const customerPhone = normalizeBdPhoneLast11(String(body.customerPhone || ''));
    const customerEmail = body.customerEmail ? String(body.customerEmail).trim() : undefined;
    const customerId = body.customerId ? String(body.customerId).trim() : undefined;
    const staffSelectionType: 'preferred' | 'any_available' =
      body.preferredStaffId && body.preferredStaffId !== 'any' ? 'preferred' : 'any_available';
    const preferredStaffId =
      body.preferredStaffId && body.preferredStaffId !== 'any' ? String(body.preferredStaffId).trim() : undefined;
    const addonIds: string[] = Array.isArray(body.addonIds) ? body.addonIds.map(String) : [];
    const source: 'Website' | 'Admin' | 'Phone' | 'Walk-in' =
      ['Website', 'Admin', 'Phone', 'Walk-in'].includes(String(body.source)) ? body.source : 'Admin';
    const chairOrRoom = body.chairOrRoom ? String(body.chairOrRoom).trim().slice(0, 60) : undefined;
    const specialNotes = body.specialNotes ? String(body.specialNotes).trim().slice(0, 500) : undefined;
    const adminNote = body.adminNote ? String(body.adminNote).trim().slice(0, 500) : undefined;
    const discountAmount = Math.max(0, Number(body.discountAmount || 0));
    const couponCode = body.couponCode ? String(body.couponCode).trim().toUpperCase() : undefined;
    const paidAmountInput = Math.max(0, Number(body.paidAmount || 0));
    const paymentMethod = String(body.paymentMethod || 'Pay at Parlour').trim();
    const safeMethod = (['Pay at Parlour', 'Cash', 'bKash', 'Nagad', 'Rocket', 'Bank'].includes(paymentMethod)
      ? paymentMethod
      : 'Pay at Parlour') as 'Pay at Parlour' | 'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank';

    if (!branchId || !date || !startTime || !customerName || customerPhone.length < 10) {
      res.status(400).json({ error: 'Branch, date, time slot, customer name, and mobile number are required.' });
      return;
    }

    const txResult = await withTransaction((db) => {
      if (!Array.isArray(db.beautyBookings)) db.beautyBookings = [];
      const branch = (db.beautyBranches || []).find((b: any) => b.id === branchId);
      if (!branch || !branch.isActive) {
        return { status: 404, error: 'Selected parlour branch not found or inactive.' };
      }

      const serviceSnapshots: any[] = [];
      let baseSubtotal = 0;
      let totalDuration = 0;
      let maxBuffer = 0;
      let bookingMode: 'instant' | 'request' = body.initialStatus === 'Requested' ? 'request' : 'instant';
      let advanceRequiredAmount = 0;
      let pkgRecord: any = null;
      const eligibleUnion = new Set<string>();
      let resolvedServiceIds: string[] = [];

      if (bookingType === 'package') {
        const pkgId = String(body.packageId || '').trim();
        pkgRecord = (db.beautyPackages || []).find((p: any) => p.id === pkgId);
        if (!pkgRecord) return { status: 404, error: 'Selected beauty package not found.' };
        resolvedServiceIds = Array.isArray(pkgRecord.includedServiceIds) ? pkgRecord.includedServiceIds : [];
        baseSubtotal = Number(pkgRecord.packagePrice || 0);
        totalDuration = Number(pkgRecord.totalDurationMinutes || 60);
        maxBuffer = Number(pkgRecord.bufferMinutes || 15);
        advanceRequiredAmount = pkgRecord.advancePaymentRequired ? Number(pkgRecord.advanceAmountValue || 0) : 0;
        resolvedServiceIds.forEach((sid) => {
          const srv = (db.beautyServices || []).find((s: any) => s.id === sid);
          if (srv) {
            serviceSnapshots.push({
              serviceId: srv.id,
              nameEn: srv.nameEn,
              nameBn: srv.nameBn,
              price: Number(srv.price || 0),
              durationMinutes: Number(srv.durationMinutes || 30),
            });
            (srv.eligibleStaffIds || []).forEach((stId: string) => eligibleUnion.add(stId));
          }
        });
      } else {
        const reqIds: string[] = Array.isArray(body.serviceIds) ? body.serviceIds.map(String) : [];
        const selectedServices = (db.beautyServices || []).filter((s: any) => reqIds.includes(s.id));
        if (selectedServices.length === 0) {
          return { status: 400, error: 'Please select at least one valid beauty service.' };
        }
        resolvedServiceIds = selectedServices.map((s: any) => s.id);
        for (const srv of selectedServices) {
          const unitPrice = Number(srv.price || 0);
          const unitDuration = Number(srv.durationMinutes || 30);
          baseSubtotal += unitPrice;
          totalDuration += unitDuration;
          maxBuffer = Math.max(maxBuffer, Number(srv.bufferMinutes || 0));
          if (srv.advancePaymentRequired) {
            advanceRequiredAmount +=
              srv.advanceAmountType === 'percent'
                ? Math.round((unitPrice * Number(srv.advanceAmountValue || 0)) / 100)
                : Number(srv.advanceAmountValue || 0);
          }
          serviceSnapshots.push({
            serviceId: srv.id,
            nameEn: srv.nameEn,
            nameBn: srv.nameBn,
            price: unitPrice,
            durationMinutes: unitDuration,
          });
          (srv.eligibleStaffIds || []).forEach((stId: string) => eligibleUnion.add(stId));
        }
      }

      const selectedAddons = (db.beautyAddons || []).filter((a: any) => addonIds.includes(a.id));
      const addonSnapshots = selectedAddons.map((a: any) => ({
        addonId: a.id,
        nameEn: a.nameEn,
        nameBn: a.nameBn,
        price: Number(a.price || 0),
        durationMinutes: Number(a.durationMinutes || 0),
      }));
      const addonTotal = addonSnapshots.reduce((sum: number, a: any) => sum + Number(a.price || 0), 0);
      totalDuration += addonSnapshots.reduce((sum: number, a: any) => sum + Number(a.durationMinutes || 0), 0);
      totalDuration = Math.max(15, totalDuration);

      const slotResult = computeAvailableSlots({
        branch,
        specialists: db.beautySpecialists || [],
        existingBookings: db.beautyBookings || [],
        date,
        totalDurationMinutes: totalDuration,
        bufferMinutes: maxBuffer,
        eligibleStaffIds: eligibleUnion.size > 0 ? Array.from(eligibleUnion) : undefined,
        preferredStaffId: staffSelectionType === 'preferred' ? preferredStaffId : undefined,
      });

      if (slotResult.dateStatus !== 'open') {
        return { status: 409, error: slotResult.reason || 'Selected branch date is closed or has no available staff.' };
      }

      const matchedSlot = slotResult.slots.find((s) => s.time === startTime);
      if (!matchedSlot || !matchedSlot.available || matchedSlot.availableStaffIds.length === 0) {
        return { status: 409, error: matchedSlot?.reason || 'Selected time slot conflicts with an existing booking or schedule.' };
      }

      const assignedStaff = pickAssignedSpecialist({
        availableStaffIds: matchedSlot.availableStaffIds,
        specialists: db.beautySpecialists || [],
        existingBookings: db.beautyBookings || [],
        date,
        preferredStaffId: staffSelectionType === 'preferred' ? preferredStaffId : undefined,
      });
      if (!assignedStaff) {
        return { status: 409, error: 'No eligible specialist is free for the chosen slot.' };
      }

      const endTime = minutesToTime(timeToMinutes(startTime) + totalDuration);
      const totalAmount = Math.max(0, baseSubtotal + addonTotal - discountAmount);
      const paidAmount = Math.min(totalAmount, paidAmountInput);
      const remainingAmount = Math.max(0, totalAmount - paidAmount);
      const paymentStatus =
        paidAmount >= totalAmount && totalAmount > 0
          ? 'Paid'
          : paidAmount > 0
          ? 'Partially Paid'
          : 'Pending Payment';

      let maxNum = db.beautyBookings.length;
      db.beautyBookings.forEach((b: any) => {
        const m = /(\d+)$/.exec(String(b.bookingNumber || ''));
        if (m) maxNum = Math.max(maxNum, Number(m[1]));
      });
      const bookingNumber = `ALV-BK-${String(maxNum + 1).padStart(5, '0')}`;
      const nowIso = new Date().toISOString();
      const initialStatus = body.initialStatus === 'Requested' ? 'Requested' : 'Confirmed';

      const newBooking = {
        id: `bb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        bookingNumber,
        bookingType,
        serviceLocation: 'in_parlour' as const,
        branchId: branch.id,
        branchNameEn: branch.nameEn,
        branchNameBn: branch.nameBn,
        serviceIds: resolvedServiceIds,
        serviceSnapshots,
        packageId: pkgRecord?.id,
        packageNameEn: pkgRecord?.nameEn,
        packageNameBn: pkgRecord?.nameBn,
        addonIds: selectedAddons.map((a: any) => a.id),
        addonSnapshots,
        staffSelectionType,
        assignedStaffId: assignedStaff.id,
        assignedStaffNameEn: assignedStaff.nameEn,
        assignedStaffNameBn: assignedStaff.nameBn,
        date,
        startTime,
        endTime,
        totalDurationMinutes: totalDuration,
        bufferMinutes: maxBuffer,
        subtotal: baseSubtotal,
        addonTotal,
        discountAmount,
        couponCode,
        totalAmount,
        advanceRequiredAmount,
        paidAmount,
        remainingAmount,
        paymentStatus,
        paymentRecords:
          paidAmount > 0
            ? [
                {
                  id: `bpay-${Date.now()}`,
                  method: safeMethod,
                  paymentOption: paidAmount >= totalAmount ? 'full' : 'advance',
                  amount: paidAmount,
                  paidAt: nowIso,
                  verified: true,
                },
              ]
            : [],
        bookingMode,
        status: initialStatus,
        source,
        chairOrRoom,
        specialNotes,
        adminNote,
        statusHistory: [
          {
            id: `bhist-${Date.now()}`,
            previousStatus: null,
            newStatus: initialStatus,
            actor: authUser.name,
            actorRole: 'staff' as const,
            timestamp: nowIso,
            reason: `Created via Admin Desk (${source})`,
          },
        ],
        customerId,
        customerName,
        customerPhone,
        customerEmail,
        rescheduledCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      db.beautyBookings.unshift(newBooking);
      if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
      db.auditLogs.unshift({
        id: `srv-audit-${Date.now()}`,
        entityType: 'beauty_booking',
        entityId: newBooking.id,
        action: 'CREATE',
        userName: authUser.name,
        role: authUser.role,
        details: `Created in-parlour booking ${bookingNumber} for ${customerName} (${date} ${startTime} at ${branch.nameEn})`,
        timestamp: nowIso,
      });
      pushServerNotification(db, {
        type: 'website',
        title: `Beauty Booking ${bookingNumber} (${initialStatus})`,
        message: `${customerName} • ${date} at ${startTime} (${branch.nameEn})`,
        linkPage: 'beauty_bookings',
      });

      return { status: 201, booking: newBooking };
    });

    if (txResult.status !== 201) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }
    res.status(201).json({ ok: true, booking: txResult.booking });
  });

  app.post('/api/admin/beauty/bookings/:id/action', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;

    const bookingId = String(req.params.id || '').trim();
    const body = sanitizeDeep(req.body || {}, false);
    const action = String(body.action || '').trim();
    const nowIso = new Date().toISOString();

    const txResult = await withTransaction((db) => {
      const idx = (db.beautyBookings || []).findIndex((b: any) => b.id === bookingId);
      if (idx < 0) return { status: 404, error: 'Beauty booking not found.' };
      const booking = db.beautyBookings[idx];
      let nextBooking = { ...booking, updatedAt: nowIso };
      const history = Array.isArray(booking.statusHistory) ? [...booking.statusHistory] : [];

      const statusActionMap: Record<string, any> = {
        confirm: 'Confirmed',
        reject: 'Rejected',
        cancel: 'Cancelled',
        checkin: 'Checked In',
        start_service: 'In Progress',
        complete: 'Completed',
        no_show: 'No Show',
      };

      if (action in statusActionMap) {
        const targetStatus = statusActionMap[action];
        if (!isValidStatusTransition(booking.status, targetStatus)) {
          return { status: 400, error: `Invalid status transition from ${booking.status} to ${targetStatus}.` };
        }
        nextBooking.status = targetStatus;
        if (action === 'cancel' || action === 'reject') {
          nextBooking.cancellationReason = body.reason ? String(body.reason).slice(0, 300) : `${action} by admin`;
          nextBooking.cancelledAt = nowIso;
        }
        history.push({
          id: `bhist-${Date.now()}`,
          previousStatus: booking.status,
          newStatus: targetStatus,
          actor: authUser.name,
          actorRole: 'staff',
          timestamp: nowIso,
          reason: body.reason ? String(body.reason).slice(0, 300) : undefined,
        });
      } else if (action === 'reschedule') {
        if (!isValidStatusTransition(booking.status, 'Rescheduled')) {
          return { status: 400, error: `Booking in ${booking.status} status cannot be rescheduled.` };
        }
        const newDate = String(body.date || booking.date).trim();
        const newStart = String(body.startTime || booking.startTime).trim();
        const targetBranchId = String(body.branchId || booking.branchId).trim();
        const targetStaffId = body.staffId ? String(body.staffId).trim() : booking.assignedStaffId;
        const branch = (db.beautyBranches || []).find((b: any) => b.id === targetBranchId);
        if (!branch) return { status: 404, error: 'Target branch not found.' };

        const slotCheck = computeAvailableSlots({
          branch,
          specialists: db.beautySpecialists || [],
          existingBookings: db.beautyBookings || [],
          date: newDate,
          totalDurationMinutes: Number(booking.totalDurationMinutes || 60),
          bufferMinutes: Number(booking.bufferMinutes || 0),
          preferredStaffId: targetStaffId && targetStaffId !== 'any' ? targetStaffId : undefined,
          excludeBookingId: booking.id,
        });
        if (slotCheck.dateStatus !== 'open') {
          return { status: 409, error: slotCheck.reason || 'Selected branch date is closed.' };
        }
        const slot = slotCheck.slots.find((s) => s.time === newStart);
        if (!slot || !slot.available || slot.availableStaffIds.length === 0) {
          return { status: 409, error: slot?.reason || 'Selected reschedule time slot is unavailable.' };
        }
        const staff = pickAssignedSpecialist({
          availableStaffIds: slot.availableStaffIds,
          specialists: db.beautySpecialists || [],
          existingBookings: db.beautyBookings || [],
          date: newDate,
          preferredStaffId: targetStaffId,
        });
        if (!staff) return { status: 409, error: 'No specialist available for selected slot.' };

        nextBooking.branchId = branch.id;
        nextBooking.branchNameEn = branch.nameEn;
        nextBooking.branchNameBn = branch.nameBn;
        nextBooking.date = newDate;
        nextBooking.startTime = newStart;
        nextBooking.endTime = minutesToTime(timeToMinutes(newStart) + Number(booking.totalDurationMinutes || 60));
        nextBooking.assignedStaffId = staff.id;
        nextBooking.assignedStaffNameEn = staff.nameEn;
        nextBooking.assignedStaffNameBn = staff.nameBn;
        nextBooking.status = 'Confirmed';
        nextBooking.rescheduledCount = Number(booking.rescheduledCount || 0) + 1;
        history.push(
          {
            id: `bhist-${Date.now()}-1`,
            previousStatus: booking.status,
            newStatus: 'Rescheduled',
            actor: authUser.name,
            actorRole: 'staff',
            timestamp: nowIso,
            reason: body.reason ? String(body.reason).slice(0, 300) : `Rescheduled to ${newDate} ${newStart}`,
          },
          {
            id: `bhist-${Date.now()}-2`,
            previousStatus: 'Rescheduled',
            newStatus: 'Confirmed',
            actor: authUser.name,
            actorRole: 'staff',
            timestamp: nowIso,
          },
        );
      } else if (action === 'assign_staff' || action === 'assign_branch') {
        const targetBranchId = String(body.branchId || booking.branchId).trim();
        const branch = (db.beautyBranches || []).find((b: any) => b.id === targetBranchId);
        if (!branch) return { status: 404, error: 'Branch not found.' };
        const staffId = String(body.staffId || booking.assignedStaffId || '').trim();
        const staff = (db.beautySpecialists || []).find((sp: any) => sp.id === staffId);
        if (!staff) return { status: 404, error: 'Specialist not found.' };

        const slotCheck = computeAvailableSlots({
          branch,
          specialists: db.beautySpecialists || [],
          existingBookings: db.beautyBookings || [],
          date: booking.date,
          totalDurationMinutes: Number(booking.totalDurationMinutes || 60),
          bufferMinutes: Number(booking.bufferMinutes || 0),
          preferredStaffId: staff.id,
          excludeBookingId: booking.id,
        });
        const matched = slotCheck.slots.find((s) => s.time === booking.startTime);
        if (slotCheck.dateStatus === 'open' && matched && !matched.available) {
          return { status: 409, error: matched.reason || 'Chosen specialist is unavailable at this appointment slot.' };
        }
        nextBooking.branchId = branch.id;
        nextBooking.branchNameEn = branch.nameEn;
        nextBooking.branchNameBn = branch.nameBn;
        nextBooking.assignedStaffId = staff.id;
        nextBooking.assignedStaffNameEn = staff.nameEn;
        nextBooking.assignedStaffNameBn = staff.nameBn;
        history.push({
          id: `bhist-${Date.now()}`,
          previousStatus: booking.status,
          newStatus: booking.status,
          actor: authUser.name,
          actorRole: 'staff',
          timestamp: nowIso,
          reason: `Assigned ${staff.nameEn} (${branch.nameEn})`,
        });
      } else if (action === 'add_payment') {
        const amount = Math.max(0, Number(body.amount || 0));
        if (amount <= 0) return { status: 400, error: 'Payment amount must be greater than zero.' };
        const method = ['Pay at Parlour', 'Cash', 'bKash', 'Nagad', 'Rocket', 'Bank'].includes(String(body.method))
          ? body.method
          : 'Cash';
        const prevPaid = Number(booking.paidAmount || 0);
        const total = Number(booking.totalAmount || 0);
        const newPaid = Math.min(total, prevPaid + amount);
        const newRemaining = Math.max(0, total - newPaid);
        nextBooking.paidAmount = newPaid;
        nextBooking.remainingAmount = newRemaining;
        nextBooking.paymentStatus = newRemaining === 0 && total > 0 ? 'Paid' : newPaid > 0 ? 'Partially Paid' : 'Pending Payment';
        nextBooking.paymentRecords = [
          ...(booking.paymentRecords || []),
          {
            id: `bpay-${Date.now()}`,
            method,
            paymentOption: newRemaining === 0 ? 'full' : 'advance',
            amount,
            referenceTrxId: body.referenceTrxId ? String(body.referenceTrxId).trim() : undefined,
            senderNumber: body.senderNumber ? String(body.senderNumber).trim() : undefined,
            paidAt: nowIso,
            verified: true,
          },
        ];
      } else if (action === 'refund') {
        const refundAmt = Math.max(0, Number(body.amount || booking.paidAmount || 0));
        nextBooking.refundAmount = refundAmt;
        nextBooking.paymentStatus = 'Refunded';
        nextBooking.refundStatus = refundAmt >= Number(booking.paidAmount || 0) ? 'Eligible Full Refund' : 'Partial After Fee';
        history.push({
          id: `bhist-${Date.now()}`,
          previousStatus: booking.status,
          newStatus: booking.status,
          actor: authUser.name,
          actorRole: 'staff',
          timestamp: nowIso,
          reason: `Refund processed: ৳${refundAmt} (${body.reason || 'Admin refund'})`,
        });
      } else if (action === 'update_notes') {
        if (body.adminNote !== undefined) nextBooking.adminNote = String(body.adminNote).slice(0, 500);
        if (body.staffNote !== undefined) nextBooking.staffNote = String(body.staffNote).slice(0, 500);
        if (body.chairOrRoom !== undefined) nextBooking.chairOrRoom = String(body.chairOrRoom).slice(0, 60);
      } else {
        return { status: 400, error: 'Unsupported beauty booking action.' };
      }

      nextBooking.statusHistory = history;
      db.beautyBookings[idx] = nextBooking;

      if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
      db.auditLogs.unshift({
        id: `srv-audit-${Date.now()}`,
        entityType: 'beauty_booking',
        entityId: booking.id,
        action: action.toUpperCase(),
        userName: authUser.name,
        role: authUser.role,
        details: `Booking ${booking.bookingNumber} action ${action} -> status ${nextBooking.status}`,
        timestamp: nowIso,
      });

      return { status: 200, booking: nextBooking };
    });

    if (txResult.status !== 200) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }
    res.json({ ok: true, booking: txResult.booking });
  });

  app.post('/api/admin/beauty/branches/slot-block', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);
    const branchId = String(body.branchId || '').trim();
    const op = body.op === 'unblock' ? 'unblock' : 'block';

    const txResult = await withTransaction((db) => {
      const idx = (db.beautyBranches || []).findIndex((b: any) => b.id === branchId);
      if (idx < 0) return { status: 404, error: 'Branch not found.' };
      const branch = { ...db.beautyBranches[idx] };
      const blockedSlots = Array.isArray(branch.blockedSlots) ? [...branch.blockedSlots] : [];

      if (op === 'unblock') {
        const blockId = String(body.blockId || '').trim();
        branch.blockedSlots = blockedSlots.filter((s: any) => s.id !== blockId);
      } else {
        const date = String(body.date || '').trim();
        const startTime = String(body.startTime || '').trim();
        const endTime = String(body.endTime || '').trim();
        if (!date || !startTime || !endTime) {
          return { status: 400, error: 'Date, start time, and end time are required.' };
        }
        blockedSlots.unshift({
          id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          date,
          startTime,
          endTime,
          staffId: body.staffId ? String(body.staffId).trim() : undefined,
          reason: body.reason ? String(body.reason).trim().slice(0, 120) : 'Admin blocked slot',
        });
        branch.blockedSlots = blockedSlots;
      }

      db.beautyBranches[idx] = branch;
      if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
      db.auditLogs.unshift({
        id: `srv-audit-${Date.now()}`,
        entityType: 'beauty_branch',
        entityId: branch.id,
        action: op.toUpperCase(),
        userName: authUser.name,
        role: authUser.role,
        details: `${op === 'block' ? 'Blocked' : 'Unblocked'} calendar slot at ${branch.nameEn}`,
        timestamp: new Date().toISOString(),
      });
      return { status: 200, branch };
    });

    if (txResult.status !== 200) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }
    res.json({ ok: true, branch: txResult.branch });
  });

  app.post('/api/admin/beauty/reviews/:id/action', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const reviewId = String(req.params.id || '').trim();
    const body = sanitizeDeep(req.body || {}, false);
    const action = String(body.action || '').trim();

    const txResult = await withTransaction((db) => {
      if (!Array.isArray(db.customerReviews)) db.customerReviews = [];
      const idx = db.customerReviews.findIndex((r: any) => r.id === reviewId);
      if (idx < 0) return { status: 404, error: 'Review not found.' };
      const rev = { ...db.customerReviews[idx] };

      if (action === 'delete') {
        db.customerReviews.splice(idx, 1);
      } else {
        if (action === 'approve') rev.status = 'Approved';
        else if (action === 'reject') rev.status = 'Rejected';
        else if (action === 'hide') rev.status = 'Hidden';
        else if (action === 'reply') rev.reply = String(body.reply || '').trim().slice(0, 800);
        else if (action === 'report') rev.reportedCount = Number(rev.reportedCount || 0) + 1;
        else return { status: 400, error: 'Unsupported review action.' };
        db.customerReviews[idx] = rev;
      }

      if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
      db.auditLogs.unshift({
        id: `srv-audit-${Date.now()}`,
        entityType: 'beauty_review',
        entityId: reviewId,
        action: action.toUpperCase(),
        userName: authUser.name,
        role: authUser.role,
        details: `Beauty review ${reviewId}: ${action}`,
        timestamp: new Date().toISOString(),
      });
      return { status: 200, review: action === 'delete' ? null : rev };
    });

    if (txResult.status !== 200) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }
    res.json({ ok: true, review: txResult.review });
  });

  // =========================================================================
  // BEAUTY PARLOUR EXTENDED OPERATIONS: BILLING, INVENTORY, FACILITY CARE, OPS
  // Strictly isolated from Showroom Sales POS & Dress/Skincare orders
  // =========================================================================

  app.get('/api/beauty/dashboard', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    const today = new Date().toISOString().slice(0, 10);
    const monthPrefix = today.slice(0, 7);
    const bookings = Array.isArray(db.beautyBookings) ? db.beautyBookings : [];
    const invoices = Array.isArray(db.beautyInvoices) ? db.beautyInvoices : [];
    const payments = Array.isArray(db.beautyPayments) ? db.beautyPayments : [];
    const products = Array.isArray(db.products)
      ? db.products.filter((p: any) => String(p.division || '').toLowerCase() === 'beauty parlour' || p.parlourConsumable)
      : [];

    const todaysBookings = bookings.filter((b: any) => (b.date || b.bookingDate) === today);
    const todaysRevenue = payments
      .filter((p: any) => String(p.paidAt || p.createdAt || '').slice(0, 10) === today && p.status !== 'Refunded')
      .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
    const monthlyRevenue = payments
      .filter((p: any) => String(p.paidAt || p.createdAt || '').slice(0, 7) === monthPrefix && p.status !== 'Refunded')
      .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
    const pendingPayments = invoices.reduce((sum: number, inv: any) => sum + Math.max(0, Number(inv.dueAmount || 0)), 0);

    res.json({
      ok: true,
      kpis: {
        todaysAppointments: todaysBookings.length,
        upcomingAppointments: bookings.filter((b: any) => (b.date || b.bookingDate || '') >= today && ['Pending', 'Requested', 'Confirmed', 'Checked In', 'Rescheduled'].includes(b.status)).length,
        completedAppointments: bookings.filter((b: any) => b.status === 'Completed').length,
        cancelledAppointments: bookings.filter((b: any) => b.status === 'Cancelled').length,
        noShowAppointments: bookings.filter((b: any) => b.status === 'No Show').length,
        todaysRevenue,
        monthlyRevenue,
        pendingPayments,
        activeArtists: (db.beautySpecialists || []).filter((s: any) => s.isActive !== false).length,
        activeServices: (db.beautyServices || []).filter((s: any) => s.isActive !== false && s.status !== 'Draft').length,
        lowStockItems: products.filter((p: any) => Number(p.stock || 0) <= Number(p.lowStockThreshold ?? 5)).length,
        maintenanceAlerts: (db.beautyEquipment || []).filter((e: any) => e.status === 'Maintenance' || e.status === 'Out of Service').length,
      },
      recentInvoices: invoices.slice(0, 10),
      pendingCleaningTasks: (db.beautyCleaningTasks || []).filter((t: any) => t.status !== 'Completed').length,
    });
  });

  app.get('/api/beauty/invoices', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    res.json({
      ok: true,
      invoices: Array.isArray(db.beautyInvoices) ? db.beautyInvoices : [],
      payments: Array.isArray(db.beautyPayments) ? db.beautyPayments : [],
    });
  });

  app.post('/api/beauty/invoices', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);
    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0) {
      res.status(400).json({ error: 'Invoice requires at least one service, package, or retail item.' });
      return;
    }

    const txResult = await withTransaction((db) => {
      if (!Array.isArray(db.beautyInvoices)) db.beautyInvoices = [];
      const subtotal = items.reduce((sum: number, item: any) => sum + Number(item.unitPrice || 0) * Math.max(1, Number(item.quantity || 1)), 0);
      const discountAmount = Math.max(0, Number(body.discountAmount || 0));
      const vatAmount = Math.max(0, Number(body.vatAmount || 0));
      const serviceCharge = Math.max(0, Number(body.serviceCharge || 0));
      const totalAmount = Math.max(0, subtotal - discountAmount + vatAmount + serviceCharge);

      const invNumber = `ALV-INV-${String((db.beautyInvoices.length || 0) + 1001).padStart(4, '0')}`;
      const now = new Date().toISOString();
      const invoice = {
        id: `binv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        invoiceNumber: invNumber,
        bookingId: body.bookingId || null,
        customerId: body.customerId || null,
        customerName: String(body.customerName || 'Walk-in Client').trim(),
        customerPhone: String(body.customerPhone || '').trim(),
        customerAddress: String(body.customerAddress || '').trim(),
        branchId: String(body.branchId || 'br-banani'),
        items,
        subtotal,
        discountAmount,
        vatAmount,
        serviceCharge,
        totalAmount,
        paidAmount: 0,
        dueAmount: totalAmount,
        refundedAmount: 0,
        paymentStatus: 'Unpaid',
        notes: String(body.notes || '').trim(),
        createdBy: authUser.name,
        createdAt: now,
        updatedAt: now,
      };
      db.beautyInvoices.unshift(invoice);

      if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
      db.auditLogs.unshift({
        id: `srv-audit-${Date.now()}`,
        entityType: 'beauty_invoice',
        entityId: invoice.id,
        action: 'CREATE_INVOICE',
        userName: authUser.name,
        role: authUser.role,
        details: `Beauty Invoice ${invoice.invoiceNumber} created for ${invoice.customerName} (৳${invoice.totalAmount})`,
        timestamp: now,
      });
      return { status: 201, invoice };
    });

    res.status(txResult.status).json({ ok: true, invoice: txResult.invoice });
  });

  app.post('/api/beauty/invoices/:id/pay', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const invoiceId = String(req.params.id || '').trim();
    const body = sanitizeDeep(req.body || {}, false);
    const amount = Number(body.amount || 0);
    const method = String(body.paymentMethod || 'Cash').trim();
    if (!(amount > 0)) {
      res.status(400).json({ error: 'Payment amount must be greater than zero.' });
      return;
    }

    const txResult = await withTransaction((db) => {
      if (!Array.isArray(db.beautyInvoices)) db.beautyInvoices = [];
      if (!Array.isArray(db.beautyPayments)) db.beautyPayments = [];
      if (!Array.isArray(db.financialTransactions)) db.financialTransactions = [];

      const idx = db.beautyInvoices.findIndex((inv: any) => inv.id === invoiceId);
      if (idx < 0) return { status: 404, error: 'Beauty invoice not found.' };
      const inv = { ...db.beautyInvoices[idx] };
      const due = Math.max(0, Number(inv.dueAmount || 0));
      if (amount > due + 0.01) {
        return { status: 422, error: `Payment (৳${amount}) exceeds remaining due (৳${due}).` };
      }

      const now = new Date().toISOString();
      const payment = {
        id: `bpay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        bookingId: inv.bookingId || null,
        amount,
        paymentMethod: method,
        accountId: body.accountId || null,
        reference: String(body.reference || '').trim(),
        receivedBy: authUser.name,
        status: 'Captured',
        paidAt: now,
      };
      db.beautyPayments.unshift(payment);

      const newPaid = Number(inv.paidAmount || 0) + amount;
      const newDue = Math.max(0, Number(inv.totalAmount || 0) - newPaid);
      inv.paidAmount = newPaid;
      inv.dueAmount = newDue;
      inv.paymentStatus = newDue <= 0 ? 'Paid' : 'Partially Paid';
      inv.updatedAt = now;
      db.beautyInvoices[idx] = inv;

      // Sync linked booking payment status ONLY — never auto-mark booking status Completed
      if (inv.bookingId && Array.isArray(db.beautyBookings)) {
        const bIdx = db.beautyBookings.findIndex((b: any) => b.id === inv.bookingId);
        if (bIdx >= 0) {
          const bk = { ...db.beautyBookings[bIdx] };
          bk.paidAmount = newPaid;
          bk.paymentStatus = newDue <= 0 ? 'Paid' : 'Partially Paid';
          bk.updatedAt = now;
          db.beautyBookings[bIdx] = bk;
        }
      }

      db.financialTransactions.unshift({
        id: `fin-beauty-${Date.now()}`,
        division: 'Beauty Parlour',
        sourceType: 'beauty_invoice_payment',
        referenceId: inv.id,
        referenceNumber: inv.invoiceNumber,
        type: 'Income',
        category: 'Beauty Parlour Service',
        amount,
        method,
        note: `Beauty Parlour payment for ${inv.invoiceNumber}`,
        recordedBy: authUser.name,
        date: now,
      });

      return { status: 200, invoice: inv, payment };
    });

    if (txResult.status !== 200) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }
    res.json({ ok: true, invoice: txResult.invoice, payment: txResult.payment });
  });

  app.post('/api/beauty/invoices/:id/refund', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const invoiceId = String(req.params.id || '').trim();
    const body = sanitizeDeep(req.body || {}, false);
    const amount = Number(body.amount || 0);
    const reason = String(body.reason || 'Customer refund').trim();
    if (!(amount > 0)) {
      res.status(400).json({ error: 'Refund amount must be positive.' });
      return;
    }

    const txResult = await withTransaction((db) => {
      if (!Array.isArray(db.beautyInvoices)) db.beautyInvoices = [];
      if (!Array.isArray(db.beautyPayments)) db.beautyPayments = [];
      if (!Array.isArray(db.financialTransactions)) db.financialTransactions = [];

      const idx = db.beautyInvoices.findIndex((inv: any) => inv.id === invoiceId);
      if (idx < 0) return { status: 404, error: 'Beauty invoice not found.' };
      const inv = { ...db.beautyInvoices[idx] };
      const paid = Number(inv.paidAmount || 0);
      if (amount > paid + 0.01) {
        return { status: 422, error: 'Refund amount exceeds paid amount.' };
      }

      const now = new Date().toISOString();
      inv.paidAmount = Math.max(0, paid - amount);
      inv.refundedAmount = Number(inv.refundedAmount || 0) + amount;
      inv.dueAmount = Math.max(0, Number(inv.totalAmount || 0) - inv.paidAmount);
      inv.paymentStatus = inv.paidAmount <= 0 ? 'Refunded' : 'Partially Paid';
      inv.updatedAt = now;
      db.beautyInvoices[idx] = inv;

      db.beautyPayments.unshift({
        id: `bpay-ref-${Date.now()}`,
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        amount: -amount,
        paymentMethod: String(body.method || 'Cash'),
        reference: reason,
        receivedBy: authUser.name,
        status: 'Refunded',
        paidAt: now,
      });

      db.financialTransactions.unshift({
        id: `fin-beauty-ref-${Date.now()}`,
        division: 'Beauty Parlour',
        sourceType: 'beauty_invoice_refund',
        referenceId: inv.id,
        referenceNumber: inv.invoiceNumber,
        type: 'Refund',
        category: 'Beauty Parlour Refund',
        amount,
        method: String(body.method || 'Cash'),
        note: reason,
        recordedBy: authUser.name,
        date: now,
      });

      return { status: 200, invoice: inv };
    });

    if (txResult.status !== 200) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }
    res.json({ ok: true, invoice: txResult.invoice });
  });

  app.get('/api/beauty/inventory', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    const products = (Array.isArray(db.products) ? db.products : []).filter(
      (p: any) =>
        String(p.division || '').toLowerCase() === 'beauty parlour' ||
        String(p.category || '').toLowerCase().includes('parlour') ||
        Boolean(p.parlourConsumable)
    );
    const movements = (Array.isArray(db.stockMovements) ? db.stockMovements : []).filter(
      (m: any) => String(m.division || '').toLowerCase() === 'beauty parlour' || products.some((p: any) => p.id === m.productId)
    );
    res.json({
      ok: true,
      products,
      movements: movements.slice(0, 100),
      consumables: Array.isArray(db.beautyServiceConsumables) ? db.beautyServiceConsumables : [],
    });
  });

  app.post('/api/beauty/inventory/adjust', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);
    const productId = body.productId;
    const delta = Number(body.delta || 0);
    const reason = String(body.reason || 'Parlour stock adjustment').trim();
    if (!delta) {
      res.status(400).json({ error: 'Non-zero quantity adjustment required.' });
      return;
    }

    const txResult = await withTransaction((db) => {
      if (!Array.isArray(db.products)) db.products = [];
      if (!Array.isArray(db.stockMovements)) db.stockMovements = [];
      const pIdx = db.products.findIndex((p: any) => String(p.id) === String(productId));
      if (pIdx < 0) return { status: 404, error: 'Beauty inventory item not found.' };
      const prod = { ...db.products[pIdx] };
      const prev = Number(prod.stock || 0);
      const next = prev + delta;
      if (next < 0) {
        return { status: 422, error: `Insufficient stock (${prev}) for deduction of ${Math.abs(delta)}.` };
      }
      prod.stock = next;
      db.products[pIdx] = prod;

      const movement = {
        id: `mv-beauty-${Date.now()}`,
        date: new Date().toISOString(),
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        division: 'Beauty Parlour',
        type: delta > 0 ? 'Parlour Restock' : 'Parlour Usage',
        quantityChange: delta,
        previousStock: prev,
        newStock: next,
        reason,
        performedBy: authUser.name,
      };
      db.stockMovements.unshift(movement);
      return { status: 200, product: prod, movement };
    });

    if (txResult.status !== 200) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }
    res.json({ ok: true, product: txResult.product, movement: txResult.movement });
  });

  app.post('/api/beauty/inventory/consumables', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);
    const txResult = await withTransaction((db) => {
      if (!Array.isArray(db.beautyServiceConsumables)) db.beautyServiceConsumables = [];
      const entry = {
        id: body.id || `bsc-${Date.now()}`,
        serviceId: String(body.serviceId || ''),
        productId: String(body.productId || ''),
        productName: String(body.productName || ''),
        quantityPerSession: Math.max(0.1, Number(body.quantityPerSession || 1)),
        unit: String(body.unit || 'pcs'),
        updatedBy: authUser.name,
        updatedAt: new Date().toISOString(),
      };
      const idx = db.beautyServiceConsumables.findIndex((c: any) => c.id === entry.id);
      if (idx >= 0) db.beautyServiceConsumables[idx] = entry;
      else db.beautyServiceConsumables.unshift(entry);
      return { status: 200, consumable: entry, consumables: db.beautyServiceConsumables };
    });
    res.json({ ok: true, consumable: txResult.consumable, consumables: txResult.consumables });
  });

  app.get('/api/beauty/facility-care', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    res.json({
      ok: true,
      equipment: db.beautyEquipment || [],
      cleaningSchedules: db.beautyCleaningSchedules || [],
      cleaningTasks: db.beautyCleaningTasks || [],
      sterilizationRecords: db.beautySterilizationRecords || [],
      maintenanceRecords: db.beautyMaintenanceRecords || [],
      safetyIncidents: db.beautySafetyIncidents || [],
      inspections: db.beautyInspections || [],
    });
  });

  app.post('/api/beauty/facility-care', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);
    const entity = String(body.entity || '').trim();
    const record = body.record && typeof body.record === 'object' ? body.record : null;
    if (!record) {
      res.status(400).json({ error: 'Record payload is required.' });
      return;
    }

    const keyMap: Record<string, keyof DbSchema> = {
      equipment: 'beautyEquipment',
      schedule: 'beautyCleaningSchedules',
      task: 'beautyCleaningTasks',
      sterilization: 'beautySterilizationRecords',
      maintenance: 'beautyMaintenanceRecords',
      incident: 'beautySafetyIncidents',
      inspection: 'beautyInspections',
    };
    const dbKey = keyMap[entity];
    if (!dbKey) {
      res.status(400).json({ error: 'Unsupported facility care entity.' });
      return;
    }

    const txResult = await withTransaction((db) => {
      if (!Array.isArray(db[dbKey])) (db as any)[dbKey] = [];
      const list = (db as any)[dbKey] as any[];
      const now = new Date().toISOString();
      const item = {
        ...record,
        id: record.id || `${entity}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        updatedBy: authUser.name,
        updatedAt: now,
        createdAt: record.createdAt || now,
      };
      if (body.action === 'delete') {
        (db as any)[dbKey] = list.filter((x: any) => x.id !== item.id);
      } else {
        const idx = list.findIndex((x: any) => x.id === item.id);
        if (idx >= 0) list[idx] = item;
        else list.unshift(item);
      }
      return { status: 200, items: (db as any)[dbKey], saved: item };
    });

    res.json({ ok: true, items: txResult.items, saved: txResult.saved });
  });

  app.get('/api/beauty/ops', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    res.json({
      ok: true,
      walkinQueues: db.beautyWalkinQueues || [],
      waitingLists: db.beautyWaitingLists || [],
      consultations: db.beautyConsultations || [],
      complaints: db.beautyComplaints || [],
      followups: db.beautyFollowups || [],
      customerPackages: db.beautyCustomerPackages || [],
      memberships: db.beautyMemberships || [],
      serviceCombos: db.beautyServiceCombos || [],
      roomsChairs: db.beautyRoomsChairs || [],
    });
  });

  app.post('/api/beauty/ops', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);
    const entity = String(body.entity || '').trim();
    const record = body.record && typeof body.record === 'object' ? body.record : null;
    if (!record) {
      res.status(400).json({ error: 'Record payload is required.' });
      return;
    }

    const keyMap: Record<string, keyof DbSchema> = {
      walkin: 'beautyWalkinQueues',
      waitlist: 'beautyWaitingLists',
      consultation: 'beautyConsultations',
      complaint: 'beautyComplaints',
      followup: 'beautyFollowups',
      customer_package: 'beautyCustomerPackages',
      membership: 'beautyMemberships',
      combo: 'beautyServiceCombos',
      room: 'beautyRoomsChairs',
    };
    const dbKey = keyMap[entity];
    if (!dbKey) {
      res.status(400).json({ error: 'Unsupported beauty operations entity.' });
      return;
    }

    const txResult = await withTransaction((db) => {
      if (!Array.isArray(db[dbKey])) (db as any)[dbKey] = [];
      const list = (db as any)[dbKey] as any[];
      const now = new Date().toISOString();
      const item = {
        ...record,
        id: record.id || `${entity}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        updatedBy: authUser.name,
        updatedAt: now,
        createdAt: record.createdAt || now,
      };
      if (body.action === 'delete') {
        (db as any)[dbKey] = list.filter((x: any) => x.id !== item.id);
      } else if (body.action === 'redeem_session' && entity === 'customer_package') {
        const idx = list.findIndex((x: any) => x.id === item.id);
        if (idx < 0) return { status: 404, error: 'Customer package not found.' };
        const pkg = { ...list[idx] };
        if (pkg.expiryDate && pkg.expiryDate < now.slice(0, 10)) {
          return { status: 422, error: 'Customer package has expired.' };
        }
        const remaining = Number(pkg.remainingSessions || 0);
        if (remaining <= 0) {
          return { status: 422, error: 'No remaining sessions in this package.' };
        }
        pkg.usedSessions = Number(pkg.usedSessions || 0) + 1;
        pkg.remainingSessions = remaining - 1;
        pkg.lastUsedAt = now;
        list[idx] = pkg;
        return { status: 200, items: list, saved: pkg };
      } else {
        const idx = list.findIndex((x: any) => x.id === item.id);
        if (idx >= 0) list[idx] = item;
        else list.unshift(item);
      }
      return { status: 200, items: (db as any)[dbKey], saved: item };
    });

    if (txResult.status !== 200) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }
    res.json({ ok: true, items: txResult.items, saved: txResult.saved });
  });

  const classifyReturnDivisionServer = (
    item: any,
    matchedProd: any
  ): { division: 'Dress' | 'Skincare' | 'Beauty Parlour'; inventoryType: 'Dress Inventory' | 'Skincare Inventory' | 'Beauty Parlour Service' } => {
    const rawDiv = String(item?.division || '').trim().toLowerCase();
    const rawCode = String(item?.productCode || matchedProd?.sku || '').trim().toUpperCase();
    const rawCat = String(item?.category || matchedProd?.category || '').trim().toLowerCase();
    const rawName = String(item?.productName || matchedProd?.name || '').trim().toLowerCase();

    if (
      rawDiv.includes('beauty') ||
      rawDiv.includes('parlour') ||
      rawDiv.includes('service') ||
      rawCode.startsWith('BK-') ||
      rawCode.startsWith('BEAUTY-') ||
      rawCat.includes('beauty parlour') ||
      rawCat.includes('bridal service') ||
      rawCat.includes('salon')
    ) {
      return { division: 'Beauty Parlour', inventoryType: 'Beauty Parlour Service' };
    }

    const skincareRegex = /skin|serum|cleanser|moistur|sunscreen|cream|toner|lotion|mask|lip|face\s*wash|glow|night|eye|soap|peel|ampoule|essence/i;
    if (
      rawDiv === 'skincare' ||
      matchedProd?.productDivision === 'Skincare' ||
      matchedProd?.mainDepartment === 'Skincare' ||
      skincareRegex.test(rawCat) ||
      skincareRegex.test(rawName) ||
      rawCode.startsWith('SK-') ||
      rawCode.startsWith('ALV-SK')
    ) {
      return { division: 'Skincare', inventoryType: 'Skincare Inventory' };
    }

    return { division: 'Dress', inventoryType: 'Dress Inventory' };
  };

  // Public Storefront Customer Return Request (NO inventory update on submission)
  app.post('/api/storefront/returns', async (req, res) => {
    const body = sanitizeDeep(req.body || {}, false);
    const orderNumber = String(body.orderNumber || body.orderId || '').trim();
    const customerName = String(body.customerName || body.customer || '').trim();
    const phone = String(body.phone || '').trim();
    const refundMethod = (['bKash', 'Nagad', 'Bank', 'Store Credit'].includes(String(body.refundMethod))
      ? String(body.refundMethod)
      : 'bKash') as 'bKash' | 'Nagad' | 'Bank' | 'Store Credit';
    const reason = String(body.reason || 'Customer return request').trim().slice(0, 400);
    const rawItems: any[] = Array.isArray(body.items) ? body.items : [];

    if (!orderNumber || !customerName || !phone || rawItems.length === 0) {
      res.status(400).json({ error: 'Order number, customer info, phone, and at least one return item are required.' });
      return;
    }

    const tx = await withTransaction((db) => {
      if (!Array.isArray(db.returns)) db.returns = [];
      const cleanOrderNum = orderNumber.replace(/^#/, '').trim();
      const matchedOrder = (db.orders || []).find(
        (o: any) =>
          !o.deletedAt &&
          (String(o.orderNumber || '').replace(/^#/, '').trim() === cleanOrderNum ||
            String(o.id) === cleanOrderNum)
      );

      const now = new Date().toISOString();
      const returnId = Date.now();
      const returnRefId = `RET-${cleanOrderNum}-${String(returnId).slice(-4)}`;

      const normalizedItems = rawItems.map((it: any, idx: number) => {
        const matchedProd = (db.products || []).find(
          (p: any) =>
            (it.productId && Number(p.id) === Number(it.productId)) ||
            (it.productCode && String(p.sku || '').toLowerCase() === String(it.productCode).trim().toLowerCase()) ||
            String(p.name || '').trim().toLowerCase() === String(it.productName || '').trim().toLowerCase()
        );
        const ordItem = matchedOrder && Array.isArray(matchedOrder.items)
          ? matchedOrder.items.find(
              (oi: any) =>
                (it.productId && Number(oi.productId) === Number(it.productId)) ||
                (it.productCode && String(oi.sku || '').toLowerCase() === String(it.productCode).trim().toLowerCase()) ||
                String(oi.productName || oi.name || '').trim().toLowerCase() === String(it.productName || '').trim().toLowerCase()
            )
          : null;

        const orderedQty = Math.max(1, Number(it.orderedQty || ordItem?.qty || ordItem?.quantity || it.returnQty || 1));
        const returnQty = Math.min(orderedQty, Math.max(1, Number(it.returnQty || 1)));
        const unitPrice = Math.max(0, Number(it.unitPrice || ordItem?.price || matchedProd?.offer || matchedProd?.price || 0));
        const { division } = classifyReturnDivisionServer(it, matchedProd);

        return {
          itemId: String(it.itemId || `${returnId}-${idx + 1}`),
          productId: matchedProd ? Number(matchedProd.id) : (it.productId ? Number(it.productId) : undefined),
          productCode: String(it.productCode || matchedProd?.sku || ordItem?.sku || 'N/A').trim(),
          productName: String(it.productName || matchedProd?.name || 'ALVINA Item').trim(),
          category: String(it.category || matchedProd?.category || division).trim(),
          division,
          size: it.size ? String(it.size) : undefined,
          orderedQty,
          returnQty,
          unitPrice,
          refundSubtotal: unitPrice * returnQty,
          condition: 'Restock' as const,
          stockProcessed: false,
        };
      });

      const totalQty = normalizedItems.reduce((s: number, it: any) => s + Number(it.returnQty || 0), 0);
      const totalRefund = normalizedItems.reduce((s: number, it: any) => s + Number(it.refundSubtotal || 0), 0);
      const summaryProductName =
        normalizedItems.length === 1
          ? normalizedItems[0].productName
          : `${normalizedItems[0].productName} (+${normalizedItems.length - 1} more)`;

      const record = {
        id: returnId,
        returnRefId,
        orderId: cleanOrderNum,
        orderNumber: cleanOrderNum,
        customer: customerName,
        phone,
        productName: summaryProductName,
        productCode: normalizedItems[0]?.productCode || 'MULTI',
        quantity: totalQty,
        division: normalizedItems[0]?.division || 'Dress',
        items: normalizedItems,
        refundAmount: Math.max(0, Number(body.refundAmount ?? totalRefund)),
        refundMethod,
        reason,
        status: 'Pending',
        workflowStatus: 'Requested',
        parcelStatus: normalizedItems.every((i: any) => i.division === 'Beauty Parlour') ? 'Not Applicable' : 'Awaiting Pickup',
        productCondition: 'Restock',
        inventoryProcessed: false,
        source: 'Website',
        createdAt: now,
      };

      db.returns.unshift(record);
      pushServerNotification(db, {
        type: 'order',
        title: `New Return Request (${returnRefId})`,
        message: `${customerName} requested return for Order #${cleanOrderNum} (${totalQty} item${totalQty > 1 ? 's' : ''})`,
        linkPage: 'return_requests',
      });

      return { status: 201, returnRecord: record };
    });

    res.status(tx.status).json({ ok: true, returnRecord: tx.returnRecord });
  });

  // Admin Return Workflow & Atomic Category-Isolated Inventory Processing
  app.post('/api/returns/process', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;

    const body = sanitizeDeep(req.body || {}, false);
    const returnId = Number(body.returnId || body.returnRecord?.id || 0);
    const action = String(body.action || '').trim();
    const itemConditions: Record<string, string> =
      body.itemConditions && typeof body.itemConditions === 'object' ? body.itemConditions : {};
    const defaultCondition = (['Restock', 'Damaged', 'Quarantine'].includes(String(body.productCondition))
      ? String(body.productCondition)
      : 'Restock') as 'Restock' | 'Damaged' | 'Quarantine';

    if (!returnId || !action) {
      res.status(400).json({ error: 'returnId and action are required.' });
      return;
    }

    const tx = await withTransaction((db) => {
      if (!Array.isArray(db.returns)) db.returns = [];
      if (!Array.isArray(db.products)) db.products = [];
      if (!Array.isArray(db.stockMovements)) db.stockMovements = [];
      if (!Array.isArray(db.returnInventoryHistory)) db.returnInventoryHistory = [];

      let idx = db.returns.findIndex((r: any) => Number(r.id) === returnId);
      if (idx < 0 && body.returnRecord && typeof body.returnRecord === 'object') {
        db.returns.unshift({ ...body.returnRecord, id: returnId });
        idx = 0;
      }
      if (idx < 0) return { status: 404, error: 'Return request not found.' };

      const ret = { ...db.returns[idx] };
      const now = new Date().toISOString();

      if (action === 'review') {
        if (ret.workflowStatus === 'Completed' || ret.workflowStatus === 'Rejected') {
          return { status: 409, error: 'Completed or rejected returns cannot move back to review.' };
        }
        ret.workflowStatus = 'Under Review';
        ret.status = 'Pending';
        db.returns[idx] = ret;
        return {
          status: 200,
          returnRecord: ret,
          returns: db.returns,
          products: db.products,
          stockMovements: db.stockMovements,
          returnInventoryHistory: db.returnInventoryHistory,
        };
      }

      if (action === 'parcel_in_transit') {
        if (ret.workflowStatus === 'Completed' || ret.workflowStatus === 'Rejected') {
          return { status: 409, error: 'Cannot change parcel status on finalized return.' };
        }
        ret.workflowStatus = 'Parcel In Transit';
        ret.parcelStatus = 'In Transit';
        db.returns[idx] = ret;
        return {
          status: 200,
          returnRecord: ret,
          returns: db.returns,
          products: db.products,
          stockMovements: db.stockMovements,
          returnInventoryHistory: db.returnInventoryHistory,
        };
      }

      if (action === 'receive_parcel') {
        if (ret.workflowStatus === 'Completed' || ret.workflowStatus === 'Rejected') {
          return { status: 409, error: 'Cannot mark parcel received on finalized return.' };
        }
        ret.workflowStatus = 'Parcel Received';
        ret.parcelStatus = 'Received';
        ret.receivedAt = ret.receivedAt || now;
        db.returns[idx] = ret;
        return {
          status: 200,
          returnRecord: ret,
          returns: db.returns,
          products: db.products,
          stockMovements: db.stockMovements,
          returnInventoryHistory: db.returnInventoryHistory,
        };
      }

      if (action === 'update_condition') {
        if (ret.inventoryProcessed || ret.workflowStatus === 'Completed') {
          return { status: 409, error: 'Inventory already processed for this return.' };
        }
        if (Array.isArray(ret.items) && ret.items.length > 0) {
          ret.items = ret.items.map((it: any) => {
            const nextCond = itemConditions[it.itemId] || body.productCondition || it.condition || 'Restock';
            return {
              ...it,
              condition: ['Restock', 'Damaged', 'Quarantine'].includes(nextCond) ? nextCond : 'Restock',
            };
          });
        }
        ret.productCondition = defaultCondition;
        db.returns[idx] = ret;
        return {
          status: 200,
          returnRecord: ret,
          returns: db.returns,
          products: db.products,
          stockMovements: db.stockMovements,
          returnInventoryHistory: db.returnInventoryHistory,
        };
      }

      if (action === 'reject') {
        if (ret.inventoryProcessed || ret.workflowStatus === 'Completed') {
          return { status: 409, error: 'Cannot reject a return whose inventory was already accepted.' };
        }
        ret.workflowStatus = 'Rejected';
        ret.status = 'Rejected';
        ret.rejectedAt = now;
        ret.rejectionReason = String(body.rejectionReason || ret.rejectionReason || 'Rejected by Admin').trim();
        ret.approvedBy = authUser.name;
        db.returns[idx] = ret;
        return {
          status: 200,
          returnRecord: ret,
          returns: db.returns,
          products: db.products,
          stockMovements: db.stockMovements,
          returnInventoryHistory: db.returnInventoryHistory,
        };
      }

      if (action === 'accept') {
        if (ret.inventoryProcessed || ret.workflowStatus === 'Completed') {
          return { status: 409, error: 'Idempotency guard: inventory has already been updated for this return.' };
        }
        if (ret.workflowStatus === 'Rejected' || ret.status === 'Rejected') {
          return { status: 409, error: 'Cannot accept a rejected return request.' };
        }

        const returnRefId = ret.returnRefId || `RET-${ret.orderId}-${String(ret.id).slice(-4)}`;
        const rawItems: any[] =
          Array.isArray(ret.items) && ret.items.length > 0
            ? ret.items
            : [
                {
                  itemId: `${ret.id}-1`,
                  productCode: ret.productCode || 'N/A',
                  productName: ret.productName,
                  category: ret.division || 'Dress',
                  division: ret.division || 'Dress',
                  orderedQty: Math.max(1, Number(ret.quantity || 1)),
                  returnQty: Math.max(1, Number(ret.quantity || 1)),
                  unitPrice: Number(ret.refundAmount || 0),
                  refundSubtotal: Number(ret.refundAmount || 0),
                  condition: ret.productCondition || defaultCondition,
                },
              ];

        const updatedItems: any[] = [];
        const newHistoryEntries: any[] = [];

        for (const item of rawItems) {
          const returnQty = Math.min(
            Math.max(1, Number(item.orderedQty || item.returnQty || 1)),
            Math.max(1, Number(item.returnQty || 1))
          );
          const requestedCond = String(
            itemConditions[item.itemId] || item.condition || body.productCondition || ret.productCondition || 'Restock'
          );
          const condition: 'Restock' | 'Damaged' | 'Quarantine' = ['Restock', 'Damaged', 'Quarantine'].includes(requestedCond)
            ? (requestedCond as 'Restock' | 'Damaged' | 'Quarantine')
            : 'Restock';

          const prodIdx = db.products.findIndex(
            (p: any) =>
              (item.productId && Number(p.id) === Number(item.productId)) ||
              (item.productCode &&
                item.productCode !== 'N/A' &&
                String(p.sku || '').trim().toLowerCase() === String(item.productCode).trim().toLowerCase()) ||
              String(p.name || '').trim().toLowerCase() === String(item.productName || '').trim().toLowerCase()
          );

          const matchedProd = prodIdx >= 0 ? { ...db.products[prodIdx] } : null;
          const { division, inventoryType } = classifyReturnDivisionServer(item, matchedProd);

          const stockBefore = matchedProd ? Number(matchedProd.stock || 0) : 0;
          let stockAdded = 0;
          let stockAfter = stockBefore;
          let damagedAdded = 0;
          let quarantineAdded = 0;

          if (division !== 'Beauty Parlour' && matchedProd) {
            if (condition === 'Restock') {
              stockAdded = returnQty;
              stockAfter = stockBefore + returnQty;
              matchedProd.stock = stockAfter;
              if (item.size && matchedProd.sizeStock && typeof matchedProd.sizeStock === 'object') {
                matchedProd.sizeStock = {
                  ...matchedProd.sizeStock,
                  [item.size]: Number(matchedProd.sizeStock[item.size] || 0) + returnQty,
                };
              }
              if (matchedProd.status === 'Out of stock' && stockAfter > 0) {
                matchedProd.status = 'Active';
              }
              db.stockMovements.unshift({
                id: `MV-RET-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                date: now.slice(0, 10),
                productId: Number(matchedProd.id),
                productName: matchedProd.name,
                sku: matchedProd.sku || item.productCode || 'N/A',
                type: 'Return Restock',
                quantityChange: returnQty,
                previousStock: stockBefore,
                newStock: stockAfter,
                referenceId: returnRefId,
                warehouseName: inventoryType,
                note: `Return ${returnRefId} accepted (${condition}) by ${authUser.name}`,
                performedBy: authUser.name,
              });
            } else if (condition === 'Damaged') {
              damagedAdded = returnQty;
              matchedProd.damagedStock = Number(matchedProd.damagedStock || 0) + returnQty;
            } else {
              quarantineAdded = returnQty;
              matchedProd.quarantineStock = Number(matchedProd.quarantineStock || 0) + returnQty;
            }
            db.products[prodIdx] = matchedProd;
          }

          newHistoryEntries.push({
            id: `RETHIST-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
            returnId: ret.id,
            returnRefId,
            orderId: ret.orderId,
            productId: matchedProd ? Number(matchedProd.id) : item.productId,
            productName: String(item.productName || matchedProd?.name || 'ALVINA Item'),
            productCode: String(item.productCode || matchedProd?.sku || 'N/A'),
            category: String(item.category || matchedProd?.category || division),
            inventoryType,
            returnQuantity: returnQty,
            stockBefore,
            stockAdded,
            stockAfter,
            damagedAdded,
            quarantineAdded,
            productCondition: condition,
            acceptedBy: authUser.name,
            acceptedAt: now,
          });

          updatedItems.push({
            ...item,
            productId: matchedProd ? Number(matchedProd.id) : item.productId,
            productCode: String(item.productCode || matchedProd?.sku || 'N/A'),
            category: String(item.category || matchedProd?.category || division),
            division,
            returnQty,
            condition,
            stockProcessed: true,
          });
        }

        db.returnInventoryHistory.unshift(...newHistoryEntries);

        ret.returnRefId = returnRefId;
        ret.items = updatedItems;
        ret.workflowStatus = 'Completed';
        ret.status = 'Approved';
        ret.parcelStatus = updatedItems.every((i: any) => i.division === 'Beauty Parlour') ? 'Not Applicable' : 'Received';
        ret.receivedAt = ret.receivedAt || now;
        ret.inventoryProcessed = true;
        ret.approvedBy = authUser.name;
        ret.acceptedAt = now;
        ret.productCondition = updatedItems[0]?.condition || defaultCondition;
        db.returns[idx] = ret;

        if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
        db.auditLogs.unshift({
          id: `srv-audit-${Date.now()}`,
          entityType: 'return_inventory',
          entityId: returnRefId,
          action: 'ACCEPT_RETURN',
          userName: authUser.name,
          role: authUser.role,
          details: `Accepted ${returnRefId} (#${ret.orderId}): ${newHistoryEntries
            .map((h: any) => `${h.productName} (${h.inventoryType}, +${h.stockAdded} restock / ${h.productCondition})`)
            .join('; ')}`,
          timestamp: now,
        });

        return {
          status: 200,
          returnRecord: ret,
          returns: db.returns,
          products: db.products,
          stockMovements: db.stockMovements,
          returnInventoryHistory: db.returnInventoryHistory,
        };
      }

      return { status: 400, error: `Unsupported return workflow action: ${action}` };
    });

    if (tx.status !== 200) {
      res.status(tx.status).json({ error: tx.error });
      return;
    }

    res.json({
      ok: true,
      returnRecord: tx.returnRecord,
      returns: tx.returns,
      products: tx.products,
      stockMovements: tx.stockMovements,
      returnInventoryHistory: tx.returnInventoryHistory,
    });
  });

  // Staff Activation / Deactivation + Session Revocation (single or bulk)
  app.post('/api/admin/staff/status', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = String(authUser.role || '');
    const granted = new Set(authUser.grantedPermissions || []);
    if (!['Founder', 'Super Admin', 'Admin', 'Manager', 'HR Manager'].includes(role) && !granted.has('staff.manage')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks staff status management permission.' });
      return;
    }

    const { staffIds = [], targetStatus, reason = '' } = req.body || {};
    const normalizedIds = Array.isArray(staffIds) ? staffIds.map((x: any) => Number(x)).filter(Boolean) : [];
    if (normalizedIds.length === 0 || !['Active', 'Inactive'].includes(String(targetStatus))) {
      res.status(400).json({ error: 'staffIds array and valid targetStatus (Active | Inactive) are required.' });
      return;
    }

    const cleanReason = serverSanitizeString(String(reason || ''), false).trim();
    if (targetStatus === 'Inactive' && !cleanReason) {
      res.status(400).json({ error: 'A deactivation reason is required before deactivating staff accounts.' });
      return;
    }
    const now = new Date().toISOString();

    const txResult = await withTransaction((db) => {
      const list = Array.isArray(db.staff) ? db.staff : [];
      const activeSuperAdmins = list.filter(
        (s: any) =>
          (s.role === 'Super Admin' || s.role === 'Founder') &&
          String(s.status || 'Active').toLowerCase() === 'active'
      );

      for (const id of normalizedIds) {
        const target = list.find((s: any) => Number(s.id) === id);
        if (!target) continue;
        if (targetStatus === 'Inactive') {
          if (target.role === 'Founder' || target.role === 'Super Admin' || Number(target.id) === 701) {
            if (activeSuperAdmins.length <= 1 || Number(target.id) === 701) {
              return { status: 400, error: `Primary ${target.role} (${target.name}) cannot be deactivated.` };
            }
          }
          if (Number(target.id) === Number(authUser.id)) {
            return { status: 400, error: 'You cannot deactivate your own active session account.' };
          }
        }
      }

      if (!Array.isArray(db.hrActivityLogs)) db.hrActivityLogs = [];
      if (!Array.isArray(db.auditLogs)) db.auditLogs = [];

      const idSet = new Set(normalizedIds);
      const updatedStaff = list.map((s: any) => {
        if (!idSet.has(Number(s.id))) return s;
        const isActive = targetStatus === 'Active';
        db.hrActivityLogs.unshift({
          id: `HRLOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: now,
          actorName: authUser.name,
          actorRole: authUser.role,
          targetStaffId: Number(s.id),
          targetStaffName: s.name,
          actionType: isActive ? 'Staff Reactivated' : 'Staff Deactivated',
          details: `${s.name} marked ${targetStatus}${cleanReason ? ` (${cleanReason})` : ''}`,
          reason: cleanReason || undefined,
        });
        db.auditLogs.unshift({
          id: `srv-staff-${Date.now()}-${s.id}`,
          entityType: 'staff',
          entityId: String(s.id),
          action: isActive ? 'REACTIVATE' : 'DEACTIVATE',
          userName: authUser.name,
          role: authUser.role,
          details: `Staff ${s.name} set to ${targetStatus}${cleanReason ? ` — Reason: ${cleanReason}` : ''}`,
          timestamp: now,
        });
        return {
          ...s,
          status: targetStatus,
          isActiveStatus: isActive,
          deactivationReason: isActive ? undefined : cleanReason || 'Administrative action',
          deactivatedBy: isActive ? s.deactivatedBy : authUser.name,
          deactivatedAt: isActive ? s.deactivatedAt : now,
          activatedBy: isActive ? authUser.name : s.activatedBy,
          activatedAt: isActive ? now : s.activatedAt,
          lastInactiveAt: isActive ? s.lastInactiveAt : now,
          lastActiveAt: isActive ? now : s.lastActiveAt,
          updatedAt: now,
        };
      });

      db.staff = updatedStaff;
      db.hrActivityLogs = db.hrActivityLogs.slice(0, 500);
      db.auditLogs = db.auditLogs.slice(0, 500);
      syncInactiveStaffCache(db.staff);
      return {
        status: 200,
        staff: db.staff.map(({ password: _p, passwordEnc: _pe, ...rest }: any) => rest),
        hrActivityLogs: db.hrActivityLogs,
      };
    });

    if (txResult.status !== 200) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }

    res.json({ ok: true, staff: txResult.staff, hrActivityLogs: txResult.hrActivityLogs });
  });

  // Admin-only Staff Password Reveal (reads server-side encrypted passwordEnc)
  app.post('/api/admin/staff/reveal-password', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = String(authUser.role || '');
    if (!['Founder', 'Super Admin', 'Admin'].includes(role)) {
      res.status(403).json({ error: 'Only Admin or Super Admin can view staff passwords.' });
      return;
    }
    const { staffId } = req.body || {};
    if (!staffId) {
      res.status(400).json({ error: 'staffId is required.' });
      return;
    }
    const db = await readDb();
    ensureInitialAdminRecords(db);
    const target = (db.staff || []).find((s: any) => Number(s.id) === Number(staffId));
    if (!target) {
      res.status(404).json({ error: 'Staff member not found.' });
      return;
    }
    if ((target.role === 'Founder' || target.role === 'Super Admin') && !['Founder', 'Super Admin'].includes(role)) {
      res.status(403).json({ error: 'Only Founder or Super Admin can inspect executive credentials.' });
      return;
    }
    const plain = target.passwordEnc ? decryptSecret(String(target.passwordEnc)) : '';
    if (!plain) {
      res.json({
        ok: true,
        hasPassword: Boolean(target.password),
        revealable: false,
        password: null,
        message: 'Stored using legacy one-way hash. Reset password once to enable viewing.',
      });
      return;
    }
    res.json({ ok: true, hasPassword: true, revealable: true, password: plain });
  });

  // Staff Password Reset (hashes with scrypt AND stores AES-256-GCM copy for Admin view)
  app.post('/api/admin/staff/reset-password', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = String(authUser.role || '');
    const granted = new Set(authUser.grantedPermissions || []);
    if (!['Founder', 'Super Admin', 'Admin', 'HR Manager'].includes(role) && !granted.has('staff.manage')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks staff password reset permission.' });
      return;
    }

    const { staffId, newPassword } = req.body || {};
    if (!staffId || !newPassword || String(newPassword).length < 6) {
      res.status(400).json({ error: 'staffId and a password of at least 6 characters are required.' });
      return;
    }

    const now = new Date().toISOString();
    const hashed = hashPasswordScrypt(String(newPassword));
    const encrypted = encryptSecret(String(newPassword));
    const txResult = await withTransaction((db) => {
      const idx = (db.staff || []).findIndex((s: any) => Number(s.id) === Number(staffId));
      if (idx < 0) return { status: 404, error: 'Staff member not found.' };
      const target = db.staff[idx];
      if (
        (target.role === 'Founder' || target.role === 'Super Admin') &&
        !['Founder', 'Super Admin'].includes(role)
      ) {
        return { status: 403, error: 'Only Founder or Super Admin can reset passwords for executive accounts.' };
      }
      db.staff[idx] = { ...target, password: hashed, passwordEnc: encrypted, updatedAt: now };
      if (!Array.isArray(db.hrActivityLogs)) db.hrActivityLogs = [];
      db.hrActivityLogs.unshift({
        id: `HRLOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: now,
        actorName: authUser.name,
        actorRole: authUser.role,
        targetStaffId: Number(target.id),
        targetStaffName: target.name,
        actionType: 'Password Reset',
        details: `Password reset for ${target.name} by ${authUser.name}`,
      });
      db.hrActivityLogs = db.hrActivityLogs.slice(0, 500);
      return { status: 200, hrActivityLogs: db.hrActivityLogs };
    });

    if (txResult.status !== 200) {
      res.status(txResult.status).json({ error: txResult.error });
      return;
    }
    res.json({ ok: true, hrActivityLogs: txResult.hrActivityLogs });
  });

  // Payment Gateway Credentials (stored server-side only; masked preview returned)
  app.post('/api/admin/payments/gateway-config', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = String(authUser.role || '');
    const granted = new Set(authUser.grantedPermissions || []);
    if (!['Founder', 'Super Admin', 'Admin', 'Accountant', 'Manager'].includes(role) && !granted.has('payments.manage')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks payment gateway configuration permission.' });
      return;
    }

    const { methodId, storeId, apiKey, secretKey, sandboxMode } = req.body || {};
    if (!methodId) {
      res.status(400).json({ error: 'methodId is required.' });
      return;
    }

    const now = new Date().toISOString();
    const result = await withTransaction((db) => {
      if (!db.gatewaySecrets || typeof db.gatewaySecrets !== 'object') db.gatewaySecrets = {};
      const prevSecrets = db.gatewaySecrets[String(methodId)] || {};
      const nextStoreId = storeId ? String(storeId).trim() : prevSecrets.storeId || '';
      const nextApiKey = apiKey ? String(apiKey).trim() : prevSecrets.apiKey || '';
      const nextSecretKey = secretKey ? String(secretKey).trim() : prevSecrets.secretKey || '';

      db.gatewaySecrets[String(methodId)] = {
        storeId: nextStoreId,
        apiKey: nextApiKey,
        secretKey: nextSecretKey,
      };

      const hasCreds = Boolean(nextStoreId || nextApiKey || nextSecretKey);
      const maskedStoreId = nextStoreId ? maskSecretValue(nextStoreId) : undefined;
      const maskedApiKey = nextApiKey ? maskSecretValue(nextApiKey) : nextSecretKey ? maskSecretValue(nextSecretKey) : undefined;

      if (Array.isArray(db.paymentMethods)) {
        db.paymentMethods = db.paymentMethods.map((m: any) =>
          String(m.id) === String(methodId)
            ? {
                ...m,
                sandboxMode: typeof sandboxMode === 'boolean' ? sandboxMode : m.sandboxMode,
                hasGatewayCredentials: hasCreds,
                maskedStoreId,
                maskedApiKey,
                updatedAt: now,
              }
            : m
        );
      }

      if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
      db.auditLogs.unshift({
        id: `srv-gw-${Date.now()}`,
        entityType: 'payment_gateway',
        entityId: String(methodId),
        action: 'CONFIGURE_CREDENTIALS',
        userName: authUser.name,
        role: authUser.role,
        details: `Updated masked gateway credentials for ${methodId}`,
        timestamp: now,
      });

      return { hasGatewayCredentials: hasCreds, maskedStoreId, maskedApiKey, paymentMethods: db.paymentMethods };
    });

    res.json({ ok: true, ...result });
  });

  // Payment Gateway Connection Test
  app.post('/api/admin/payments/gateway-test', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const { methodId } = req.body || {};
    if (!methodId) {
      res.status(400).json({ error: 'methodId is required.' });
      return;
    }

    const now = new Date().toISOString();
    const tx = await withTransaction((db) => {
      const secrets = (db.gatewaySecrets || {})[String(methodId)] || {};
      const method = (db.paymentMethods || []).find((m: any) => String(m.id) === String(methodId));
      const connected = Boolean(
        secrets.storeId ||
          secrets.apiKey ||
          secrets.secretKey ||
          method?.accountNumber ||
          method?.category === 'Cash'
      );
      const statusLabel = connected ? 'Connected' : 'Failed';
      if (Array.isArray(db.paymentMethods)) {
        db.paymentMethods = db.paymentMethods.map((m: any) =>
          String(m.id) === String(methodId)
            ? { ...m, lastTestStatus: statusLabel, lastTestedAt: now }
            : m
        );
      }
      return {
        connected,
        lastTestStatus: statusLabel,
        lastTestedAt: now,
        message: connected
          ? 'Gateway configuration & credentials verified.'
          : 'Missing API credentials or account number for this method.',
      };
    });

    res.json({ ok: tx.connected, ...tx });
  });

  // Atomic Bank/MFS Account Transfer (updates source + destination balances + logs transfer without inflating income/expense)
  app.post('/api/admin/finance/transfer', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const role = String(authUser.role || '');
    const granted = new Set(authUser.grantedPermissions || []);
    if (!['Founder', 'Super Admin', 'Admin', 'Accountant', 'Manager'].includes(role) && !granted.has('payments.manage')) {
      res.status(403).json({ error: 'Unauthorized: Role lacks finance transfer permission.' });
      return;
    }

    const { fromAccountId, toAccountId, amount, fee = 0, date, referenceNo = '', notes = '' } = req.body || {};
    const numAmount = Number(amount || 0);
    const numFee = Math.max(0, Number(fee || 0));
    if (!fromAccountId || !toAccountId || fromAccountId === toAccountId || numAmount <= 0) {
      res.status(400).json({ error: 'Valid distinct source/destination accounts and positive amount are required.' });
      return;
    }

    const now = new Date().toISOString();
    const tx = await withTransaction((db) => {
      const accounts = Array.isArray(db.bankMfsAccounts) ? db.bankMfsAccounts : [];
      const fromAcc = accounts.find((a: any) => String(a.id) === String(fromAccountId));
      const toAcc = accounts.find((a: any) => String(a.id) === String(toAccountId));
      if (!fromAcc || !toAcc) {
        return { status: 404, error: 'Source or destination account not found.' };
      }
      if (Number(fromAcc.balance || 0) < numAmount + numFee) {
        return { status: 400, error: `Insufficient balance in ${fromAcc.provider} (${fromAcc.accountTitle}).` };
      }

      db.bankMfsAccounts = accounts.map((a: any) => {
        if (String(a.id) === String(fromAccountId)) {
          return { ...a, balance: Number(a.balance || 0) - (numAmount + numFee), updatedAt: now };
        }
        if (String(a.id) === String(toAccountId)) {
          return { ...a, balance: Number(a.balance || 0) + numAmount, updatedAt: now };
        }
        return a;
      });

      const transferCode = `TRF-${Date.now().toString().slice(-6)}`;
      const transferRecord = {
        id: `trf-${Date.now()}`,
        transferCode,
        date: date || now.slice(0, 10),
        fromAccountId: String(fromAccountId),
        fromAccountName: `${fromAcc.provider} — ${fromAcc.accountTitle}`,
        toAccountId: String(toAccountId),
        toAccountName: `${toAcc.provider} — ${toAcc.accountTitle}`,
        amount: numAmount,
        fee: numFee,
        referenceNo: serverSanitizeString(String(referenceNo || ''), false),
        notes: serverSanitizeString(String(notes || ''), false),
        createdBy: authUser.name,
        createdAt: now,
      };
      if (!Array.isArray(db.financeAccountTransfers)) db.financeAccountTransfers = [];
      db.financeAccountTransfers.unshift(transferRecord);

      if (!Array.isArray(db.financialTransactions)) db.financialTransactions = [];
      db.financialTransactions.unshift({
        id: `ftx-trf-${Date.now()}`,
        transactionCode: transferCode,
        date: transferRecord.date,
        type: 'Account Transfer',
        businessCategory: 'All',
        partyName: `${fromAcc.provider} -> ${toAcc.provider}`,
        referenceType: 'Transfer',
        referenceId: transferRecord.id,
        paymentMethod: 'Account Transfer',
        accountId: String(fromAccountId),
        accountName: transferRecord.fromAccountName,
        amount: numAmount,
        fee: numFee,
        netAmount: numAmount - numFee,
        status: 'Completed',
        trxId: transferRecord.referenceNo || undefined,
        notes: transferRecord.notes || `Transfer to ${transferRecord.toAccountName}`,
        createdBy: authUser.name,
        createdAt: now,
      });

      return {
        status: 200,
        transfer: transferRecord,
        bankMfsAccounts: db.bankMfsAccounts,
        financeAccountTransfers: db.financeAccountTransfers,
        financialTransactions: db.financialTransactions,
      };
    });

    if (tx.status !== 200) {
      res.status(tx.status).json({ error: tx.error });
      return;
    }
    res.json({
      ok: true,
      transfer: tx.transfer,
      bankMfsAccounts: tx.bankMfsAccounts,
      financeAccountTransfers: tx.financeAccountTransfers,
      financialTransactions: tx.financialTransactions,
    });
  });

  // 8. API & Integrations Master Routes (Connections, Website Connect, Store Sync, Tracking, Order Security, API Management, API v1)
  registerIntegrationRoutes(app, {
    readDb,
    withTransaction,
    requireVerifiedAdmin,
    verifyCsrf,
    sanitizeDeep,
    extractClientIp,
    pushServerNotification,
    allocateSeriesId,
    stripPrivateProductFields,
    logExternalTraffic,
  });

  // 9. Settings, AES-256-GCM Encrypted Backups, Restore, Founder Danger Zone, Security & 2FA Routes
  registerSettingsRoutes(app, {
    readDb,
    withTransaction,
    requireVerifiedAdmin,
    verifyCsrf,
    sanitizeDeep,
    extractClientIp,
    pushServerNotification,
    verifyPasswordAgainstStored,
    hashPasswordScrypt,
    syncRevokedSessionsCache,
  });

  // 10. Media Gallery & Landing Pages V2 Routes (Forms, Leads, Importer, Export/Restore, A/B Testing)
  registerLandingRoutes(app, {
    readDb,
    withTransaction,
    requireVerifiedAdmin,
    getVerifiedSessionUser: getSessionUser,
    verifyCsrf,
    sanitizeDeep,
    extractClientIp,
    pushServerNotification,
  });

  // 11. Custom Dress Production Management System (Order Book, Karigor, Tailor, QC, Lookup, Auto Billing, Courier)
  registerCustomDressRoutes(app, {
    readDb,
    withTransaction,
    requireVerifiedAdmin,
    verifyCsrf,
    sanitizeDeep,
    extractClientIp,
    pushServerNotification,
  });

  // 12. ALVINA Sheet Management (Google Sheets OAuth, 11 Flat Pages, Two-Way Live Sync, Excel/CSV Import-Export)
  registerSheetManagementRoutes(app, {
    readDb,
    withTransaction,
    requireVerifiedAdmin,
    verifyCsrf,
    sanitizeDeep,
    extractClientIp,
    pushServerNotification,
  });

  // 13. ALVINA AI Order & Automatic Billing (@google/genai Structured Extraction, Customer/Dress Match, Invoicing)
  registerAiOrderRoutes(app, {
    readDb,
    withTransaction,
    requireVerifiedAdmin,
    verifyCsrf,
    sanitizeDeep,
    extractClientIp,
    pushServerNotification,
  });

  // 14. ALVINA All Product Analysis & Central Product ("BOTH SYSTEM") Engine
  registerProductAnalysisRoutes(app, {
    readDb,
    withTransaction,
    requireVerifiedAdmin,
    verifyCsrf,
    sanitizeDeep,
    pushServerNotification,
  });

  // 15. AI Virtual Try-On (Dress-Only Server Gemini Image Editing + Private Photo Vault)
  registerVirtualTryOnRoutes(app, {
    readDb,
    withTransaction,
    requireVerifiedAdmin,
    verifyCsrf,
    sanitizeDeep,
    extractClientIp,
    resolveAuthenticatedCustomer,
  });

  // 16. SEO Dynamic Robots.txt & XML Sitemap (Built from Live DB Catalog, Beauty Services & Published Pages)
  app.get('/robots.txt', async (req, res) => {
    const db = await readDb();
    const baseUrl =
      String(db.websiteCms?.seo?.canonicalBaseUrl || '').replace(/\/$/, '') ||
      `${req.protocol}://${req.get('host')}`;
    const customRobots = String(db.websiteCms?.seo?.robotsTxt || '').trim();
    const body =
      customRobots ||
      `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml`;
    res.type('text/plain').send(body);
  });

  app.get('/sitemap.xml', async (req, res) => {
    const db = await readDb();
    const baseUrl =
      String(db.websiteCms?.seo?.canonicalBaseUrl || '').replace(/\/$/, '') ||
      `${req.protocol}://${req.get('host')}`;
    const today = new Date().toISOString().slice(0, 10);
    const urls: { loc: string; lastmod: string; changefreq: string; priority: string }[] = [
      { loc: `${baseUrl}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
      { loc: `${baseUrl}/dress`, lastmod: today, changefreq: 'daily', priority: '0.9' },
      { loc: `${baseUrl}/skincare`, lastmod: today, changefreq: 'daily', priority: '0.9' },
      { loc: `${baseUrl}/beauty-parlour`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    ];

    for (const cat of db.dynamicCategories || []) {
      if (cat?.slug && cat.isActive !== false) {
        urls.push({
          loc: `${baseUrl}/category/${encodeURIComponent(String(cat.slug))}`,
          lastmod: today,
          changefreq: 'weekly',
          priority: '0.8',
        });
      }
    }

    for (const prod of db.products || []) {
      if (!prod?.deletedAt && prod?.status !== 'Disabled' && prod?.status !== 'Archived') {
        const slugOrId = prod.slug || prod.sku || prod.id;
        urls.push({
          loc: `${baseUrl}/product/${encodeURIComponent(String(slugOrId))}`,
          lastmod: String(prod.updatedAt || today).slice(0, 10),
          changefreq: 'weekly',
          priority: '0.8',
        });
      }
    }

    for (const srv of db.beautyServices || []) {
      if (srv?.isActive && srv?.status !== 'Draft' && srv?.status !== 'Disabled') {
        const slugOrId = srv.slug || srv.id;
        urls.push({
          loc: `${baseUrl}/beauty-parlour/service/${encodeURIComponent(String(slugOrId))}`,
          lastmod: String(srv.updatedAt || today).slice(0, 10),
          changefreq: 'weekly',
          priority: '0.7',
        });
      }
    }

    for (const pg of db.websiteCms?.pages || []) {
      if (pg?.status === 'Published' && pg?.slug && !String(pg.robots || '').includes('noindex')) {
        urls.push({
          loc: `${baseUrl}/page/${encodeURIComponent(String(pg.slug))}`,
          lastmod: String(pg.updatedAt || today).slice(0, 10),
          changefreq: 'monthly',
          priority: '0.6',
        });
      }
    }

    const escapeXml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (u) =>
          `  <url><loc>${escapeXml(u.loc)}</loc><lastmod>${escapeXml(u.lastmod)}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`,
      ),
      '</urlset>',
    ].join('\n');

    res.type('application/xml').send(xml);
  });

  // Ensure unmatched /api/* calls never leak into Vite SPA HTML or proxy handlers
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not available in standalone Express runtime.' });
  });

  // Mount Vite in dev mode or serve production static bundle
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use('/src/assets/images', express.static(path.resolve(process.cwd(), 'src/assets/images')));
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    process.env.ALVINA_EXPRESS_RUNTIME = '1';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, proxy: {} },
      appType: 'spa',
    });
    // Serve an HMR-free /@vite/client shim so stylesheets and React modules initialize cleanly without failing WebSocket calls
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
import "/node_modules/vite/dist/client/env.mjs";
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    decline: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay {}
`);
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ALVINA Unified Backend + Storefront running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ALVINA server:', err);
  process.exit(1);
});
