/**
 * ALVINA ERP - MASTER ROOT APPLICATION COMPONENT
 * Coordinates Authentication, Storage, Supabase live sync, Sound effects, Modals,
 * and renders AdminLayout with the central AppRouter.
 */

import React, { useState, useEffect, useRef } from 'react';
import { AdminLayout } from '../layouts/AdminLayout';
import { AppRouter } from './router';
import { LoginView } from '../views/LoginView';
import { ToastContainer } from '../components/Toast';
import { ALVINA_BRAND_LOGO } from '../constants/brand';
import { WhatsAppTemplatesModal } from '../components/WhatsAppTemplatesModal';
import { KeyboardShortcutsModal } from '../components/KeyboardShortcutsModal';
import {
  applyAppearanceToDocument,
  DEFAULT_APPEARANCE_SETTINGS,
  loadStoredAppearanceSettings,
  saveStoredAppearanceSettings,
} from '../utils/appearanceTheme';

import {
  Product,
  Order,
  Store as StoreType,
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
  Language,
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
  AdminThemeMode,
  AppearanceSettings,
  CashierSessionRecord,
  CashDepositRecord,
  TrackingPixel,
  ReturnedInspectionRecord,
  ExchangePolicyConfig,
  ExchangePolicyAuditEntry,
  CustomLandingTemplate,
  ExchangeReceivingCheck,
  BankMfsAccount,
  CustomerNoteRecord,
  CustomerGroupRecord,
  DiscountReferenceRecord,
  RegisteredWebCustomer,
  GuestCartSession,
  SizeGuideEntry,
  PromotionalBannerItem,
  NewsletterSubscriber,
  ExternalConnectionConfig,
  ApiRequestLogEntry,
  ApiErrorLogEntry,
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
  IntegrationSyncLog,
  BeautyParlourConfig,
  BeautyBranch,
  BeautyServiceCategory,
  BeautyService,
  BeautyServiceAddon,
  BeautyPackage,
  BeautySpecialist,
  BeautyBooking,
  BeautyBookingStatus,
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
  PosTransaction,
  ProductAttributeGroup,
} from '../types';
import type { HeldPosBill } from '../views/PosBillingView';

import {
  getStoredData,
  setStoredData,
  initializeStorage,
  isDemoModeActive,
  setDemoModeFlag,
} from '../utils/storage';

import {
  INITIAL_CONFIG,
  INITIAL_MERCHANTS,
  INITIAL_WEBSITES,
  INITIAL_LANDINGS,
  INITIAL_PRODUCTS,
  INITIAL_ORDERS,
  INITIAL_COURIERS,
  INITIAL_STAFF,
  INITIAL_COD_SETTLEMENTS,
  INITIAL_EXPENSES,
  INITIAL_RECONCILIATION,
  INITIAL_CRM_CUSTOMERS,
  INITIAL_PROMO_CODES,
  INITIAL_FLASH_SALES,
  INITIAL_GIFT_CARDS,
  INITIAL_LOYALTY,
  INITIAL_AFFILIATES,
  INITIAL_CAMPAIGNS,
  INITIAL_TICKETS,
  INITIAL_APPROVALS,
  INITIAL_AUDIT_LOGS,
  INITIAL_WEBHOOKS,
  INITIAL_DOCUMENTS,
  INITIAL_DYNAMIC_CATEGORIES,
  INITIAL_REFERRAL_CONFIG,
  INITIAL_REFERRAL_CUSTOMERS,
  INITIAL_REFERRAL_REWARDS,
  INITIAL_CUSTOMER_REVIEWS,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_EXCHANGES,
  INITIAL_PREORDERS,
  INITIAL_RETURNS,
  INITIAL_VARIANTS,
  INITIAL_BUNDLES,
  INITIAL_STOCK_AUDITS,
  INITIAL_PRICE_HISTORY,
  INITIAL_SUPPLIERS,
  INITIAL_PURCHASES,
  INITIAL_WAREHOUSES,
  INITIAL_BRANDS,
  INITIAL_DELIVERY_MEN,
  INITIAL_CUSTOM_ORDER_SOURCES,
  INITIAL_THEME_SETTINGS,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_STOCK_TRANSFERS,
  INITIAL_API_TOKENS,
  INITIAL_PIXELS,
  INITIAL_SHOP_LOOK_CONFIG,
  INITIAL_WEBSITE_COLLECTIONS,
  INITIAL_MEMBERSHIP_TIERS,
  INITIAL_LOYALTY_RULES,
  INITIAL_OFFER_CAMPAIGNS,
  INITIAL_DELIVERY_CONFIG,
  INITIAL_PAYMENT_CONFIG,
  INITIAL_BANK_MFS_ACCOUNTS,
  INITIAL_AFFILIATE_CONFIG,
  INITIAL_PRODUCT_DISPLAY_CONFIG,
  INITIAL_NOTIFICATION_SETTINGS,
} from '../data/initialData';
import {
  INITIAL_BEAUTY_BRANCHES,
  INITIAL_BEAUTY_CATEGORIES,
  INITIAL_BEAUTY_ADDONS,
  INITIAL_BEAUTY_SERVICES,
  INITIAL_BEAUTY_PACKAGES,
  INITIAL_BEAUTY_SPECIALISTS,
  INITIAL_BEAUTY_GALLERY,
  INITIAL_BEAUTY_PARLOUR_CONFIG,
  INITIAL_BEAUTY_BOOKINGS,
  INITIAL_BEAUTY_REVIEWS,
} from '../data/beautyParlourSeed';
import { BEAUTY_PARLOUR_ROUTE_ALIASES } from './beautyParlourNavigation';
import {
  computeAvailableSlots,
  pickAssignedSpecialist,
  isValidStatusTransition,
  timeToMinutes,
  minutesToTime,
} from '../services/beauty/slotEngine';
import { createFreshDemoDataset } from '../data/demoDataset';

import {
  fetchProducts,
  saveProduct,
  deleteProduct,
} from '../lib/productsService';

import {
  getSupabaseConfig,
  fetchOrdersFromSupabase,
  fetchStoresFromSupabase,
  subscribeToOrders,
  subscribeToProducts,
} from '../utils/supabaseClient';

import { sounds } from '../utils/soundEffects';
import { notificationService } from '../services/notifications/notificationsService';
import { toastManager, ToastItem } from '../services/notifications/toastManager';
import { getToastMessage } from '../services/notifications/toastMessages';
import { auditService } from '../services/audit/auditService';
import { permissionService, UserRole } from '../services/permissions/permissionsService';
import { validateOrderTransition, normalizeOrderStatus } from '../services/workflow';
import { subscribeWebsiteCms, saveWebsiteCmsState } from '../services/website/websiteCmsService';
import { PublicStorefrontViewer } from '../components/storefront/PublicStorefrontViewer';
import { ProcessReturnPayload } from '../views/ReturnsRefundsView';
import {
  fetchServerState,
  seedServerStateIfEmpty,
  syncProductSaveToServer,
  syncProductDeleteToServer,
  syncOrderTransactionToServer,
  syncOrderStatusToServer,
  syncLandingSaveToServer,
  syncLandingDeleteToServer,
  syncLandingTemplateToServer,
  syncLandingTemplateDeleteToServer,
  recordLandingImportOnServer,
  trackStorefrontLandingEvent,
  syncWebsiteCmsToServer,
  syncExchangeSaveToServer,
  syncExchangeStatusToServer,
  syncExchangeReceiveAcceptToServer,
  syncExchangeInspectToServer,
  syncExchangePolicyToServer,
  syncErpCollectionsToServer,
  syncOrderSoftDeleteToServer,
  syncOrderRestoreToServer,
  syncOrderPurgeToServer,
  fetchExternalApiLogsFromServer,
  loginAdminSession,
  logoutAdminSession,
  fetchSessionStatus,
  setupInitialAdminAccount,
  enterUnlockedDashboard,
  syncPosExchangeToServer,
  syncCashierDepositApprovalToServer,
  syncStockTransferToServer,
  syncBatchStockAdjustToServer,
  deleteNewsletterSubscriberOnServer,
  verifyBankTransferOnServer,
  processAffiliatePayoutOnServer,
  importCustomersBatchOnServer,
  createAdminBeautyBooking,
  performAdminBeautyBookingAction,
  toggleBeautyBranchBlockedSlot,
  performBeautyReviewAction,
  fetchLiveGuestCartSessions,
  processAdminReturnAction,
  updateStaffStatusOnServer,
  resetStaffPasswordOnServer,
  savePaymentGatewayConfigOnServer,
  testPaymentGatewayOnServer,
  executeFinanceTransferOnServer,
  syncCatalogCategorySaveToServer,
  syncCatalogCategoryDeleteToServer,
  syncProductAttributesToServer,
  syncVariantsToServer,
  syncBrandsToServer,
  syncBundlesToServer,
  syncSizeGuidesToServer,
  syncPriceHistoryToServer,
  syncWarehousesToServer,
  syncStoresToServer,
  syncSuppliersToServer,
  syncPurchasesToServer,
  syncStockAuditsToServer,
  syncStockTransfersListToServer,
  syncCashierSessionsToServer,
  syncHeldBillParkToServer,
  syncHeldBillStatusToServer,
  syncPosSaleToServer,
  syncPreorderSaveToServer,
  syncPreorderDeleteToServer,
  syncReturnSaveToServer,
  syncReturnDeleteToServer,
  saveCourierOnServer,
  deleteCourierOnServer,
  saveCodSettlementOnServer,
  saveDeliveryMenOnServer,
  saveBankAccountsOnServer,
  savePaymentMethodsOnServer,
  saveExpensesOnServer,
  saveFinancialTransactionsOnServer,
  saveIncomeEntriesOnServer,
  saveFinanceCategoriesOnServer,
  saveFinancePayablesOnServer,
  saveFinanceReceivablesOnServer,
  saveFinanceAdvancesOnServer,
  saveFinanceCashMovementsOnServer,
  saveReconciliationsOnServer,
  saveChartOfAccountsOnServer,
  saveJournalEntriesOnServer,
  saveTaxRulesOnServer,
  saveTaxRecordsOnServer,
  saveFinanceBudgetsOnServer,
  saveCustomersOnServer,
  toggleCustomerBlockOnServer,
  saveCustomerNotesOnServer,
  saveCustomerGroupsOnServer,
  saveCustomerSegmentsOnServer,
  saveCustomerRiskLogsOnServer,
  saveCustomerRiskConfigOnServer,
  saveCustomerStatusRulesOnServer,
  saveDiscountReferencesOnServer,
  saveCouponOnServer,
  saveCouponsBatchOnServer,
  saveFlashSaleOnServer,
  deleteFlashSaleOnServer,
  saveGiftCardOnServer,
  saveLoyaltyOnServer,
  saveLoyaltyRulesOnServer,
  saveMembershipTiersOnServer,
  saveAffiliateOnServer,
  saveAffiliateConfigOnServer,
  saveReferrersOnServer,
  saveReferralConfigOnServer,
  actionReferralRewardOnServer,
  saveBeautyCatalogOnServer,
  saveStaffMemberOnServer,
  deleteStaffMemberOnServer,
  saveAttendanceOnServer,
  saveLeavesOnServer,
  savePayrollOnServer,
  saveHrCollectionOnServer,
  syncOperationalTasksOnServer,
} from '../services/api/backendSyncService';
import { courierService } from '../integrations/couriers/courierService';
import { landingV2Service } from '../services/api/landingService';

export const App: React.FC = () => {
  useEffect(() => {
    initializeStorage();
  }, []);

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(true);
  const [authSetupRequired, setAuthSetupRequired] = useState<boolean>(false);
  const [passwordProtectionEnabled, setPasswordProtectionEnabled] = useState<boolean>(false);

  const [showSplash, setShowSplash] = useState<boolean>(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 900);
    return () => clearTimeout(timer);
  }, []);

  interface ActiveSessionUser {
    id: string;
    name: string;
    account: string;
    role: UserRole | string;
    allowedPageIds?: string[];
    grantedPermissions?: string[];
  }

  const [activeUser, setActiveUser] = useState<ActiveSessionUser>(() => {
    try {
      const savedUser = sessionStorage.getItem('alvina_active_user');
      if (savedUser) return JSON.parse(savedUser);
      const savedRole = (sessionStorage.getItem('alvina_active_role') as UserRole | null) || 'Super Admin';
      return {
        id: 'superadmin',
        name: 'Super Admin',
        account: 'admin',
        role: savedRole,
      };
    } catch {
      return { id: 'superadmin', name: 'Super Admin', account: 'admin', role: 'Super Admin' };
    }
  });

  const activeRole = activeUser.role || 'Super Admin';

  useEffect(() => {
    sounds.setAccountScope(activeUser.account || activeRole);
    try {
      sessionStorage.setItem('alvina_active_role', String(activeRole));
      sessionStorage.setItem('alvina_staff_granted_perms', JSON.stringify(activeUser.grantedPermissions || []));
    } catch {}
  }, [activeUser, activeRole]);

  const [isPublicWebsiteOpen, setIsPublicWebsiteOpen] = useState<boolean>(() => {
    try {
      const p = window.location.pathname || '/';
      return (
        p.startsWith('/beauty-parlour') ||
        p.startsWith('/skincare') ||
        p.startsWith('/dress') ||
        p.startsWith('/store')
      );
    } catch {
      return false;
    }
  });

  // Preview mode URL route (#preview-landing/<slug>, #preview-page/<slug>, or /landing/<slug>)
  const [previewTarget, setPreviewTarget] = useState<{ type: 'landing' | 'page'; slug: string; previewToken?: string } | null>(() => {
    try {
      const hash = window.location.hash || '';
      const params = new URLSearchParams(window.location.search || '');
      const previewToken = params.get('previewToken') || undefined;
      if (hash.startsWith('#preview-landing/')) {
        const slug = hash.replace('#preview-landing/', '').split('?')[0];
        return { type: 'landing', slug, previewToken };
      }
      if (hash.startsWith('#preview-page/')) {
        const slug = hash.replace('#preview-page/', '').split('?')[0];
        return { type: 'page', slug, previewToken };
      }
      const pathname = window.location.pathname || '/';
      if (pathname.startsWith('/landing/')) {
        const slug = decodeURIComponent(pathname.replace(/^\/landing\//, '').split('/')[0] || '');
        if (slug) return { type: 'landing', slug, previewToken };
      }
      return null;
    } catch {
      return null;
    }
  });

  // Routing State (Supports ?page=..., #page, /admin/beauty/* paths, and Browser Back/Forward)
  const resolvePageFromUrl = (): string => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qPage = params.get('page');
      if (qPage) return qPage;
      const hash = window.location.hash.replace('#', '').split('?')[0];
      if (hash && !hash.startsWith('preview-')) return hash;
      const rawPath = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
      if (BEAUTY_PARLOUR_ROUTE_ALIASES[rawPath]) {
        return BEAUTY_PARLOUR_ROUTE_ALIASES[rawPath];
      }
      return localStorage.getItem('alvina_current_page') || 'dashboard';
    } catch {
      return 'dashboard';
    }
  };

  const [currentPage, setCurrentPage] = useState<string>(resolvePageFromUrl);

  const navigateToPage = (pageId: string) => {
    setPreviewTarget(null);
    setCurrentPage(pageId);
    try {
      localStorage.setItem('alvina_current_page', pageId);
      const url = new URL(window.location.href);
      url.searchParams.set('page', pageId);
      url.hash = pageId;
      window.history.pushState({ pageId }, '', url.toString());
    } catch {
      try {
        window.location.hash = pageId;
      } catch {}
    }
  };

  useEffect(() => {
    const syncFromLocation = () => {
      const pathname = window.location.pathname || '/';
      const params = new URLSearchParams(window.location.search || '');
      const previewToken = params.get('previewToken') || undefined;
      if (pathname.startsWith('/landing/')) {
        const slug = decodeURIComponent(pathname.replace(/^\/landing\//, '').split('/')[0] || '');
        if (slug) {
          setPreviewTarget({ type: 'landing', slug, previewToken });
          return;
        }
      }
      if (
        pathname.startsWith('/beauty-parlour') ||
        pathname.startsWith('/skincare') ||
        pathname.startsWith('/dress') ||
        pathname.startsWith('/store')
      ) {
        setIsPublicWebsiteOpen(true);
      }
      const hash = window.location.hash || '';
      if (hash.startsWith('#preview-landing/')) {
        setPreviewTarget({ type: 'landing', slug: hash.replace('#preview-landing/', '').split('?')[0], previewToken });
        return;
      }
      if (hash.startsWith('#preview-page/')) {
        setPreviewTarget({ type: 'page', slug: hash.replace('#preview-page/', '').split('?')[0], previewToken });
        return;
      }
      setPreviewTarget(null);
      const next = resolvePageFromUrl();
      setCurrentPage((prev) => (prev !== next ? next : prev));
    };

    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, []);

  // Core preferences
  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem('alvina_lang') as Language) || 'en';
  });
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>(() => toastManager.getSnapshot());

  useEffect(() => {
    const unsub = toastManager.subscribe(setToasts);
    return () => {
      unsub();
    };
  }, []);

  // Domain states
  const [config, setConfig] = useState<SystemConfig>(() => getStoredData('config', INITIAL_CONFIG));
  const [merchants, setMerchants] = useState<Merchant[]>(() => getStoredData('merchants', INITIAL_MERCHANTS));
  const [websites, setWebsites] = useState<Website[]>(() => getStoredData('websites', INITIAL_WEBSITES));
  const [landings, setLandings] = useState<LandingPage[]>(() => getStoredData('landings', INITIAL_LANDINGS));
  const [products, setProducts] = useState<Product[]>(() => getStoredData('products', INITIAL_PRODUCTS));
  const [orders, setOrders] = useState<Order[]>(() => {
    const raw = getStoredData<Order[]>('orders', INITIAL_ORDERS);
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const pruned = raw.filter((o) => !o.deletedAt || Date.parse(o.deletedAt) >= cutoff);
    if (pruned.length !== raw.length) {
      setStoredData('orders', pruned);
    }
    return pruned;
  });
  const [couriers, setCouriers] = useState<CourierServiceType[]>(() => getStoredData('couriers', INITIAL_COURIERS));
  const [staff, setStaff] = useState<StaffMember[]>(() => getStoredData('staff', INITIAL_STAFF));
  const [settlements, setSettlements] = useState<CodSettlement[]>(() => getStoredData('codSettlement', INITIAL_COD_SETTLEMENTS));
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(() => getStoredData('expenses', INITIAL_EXPENSES));
  const [reconciliations, setReconciliations] = useState<ReconciliationRecord[]>(() => getStoredData('reconciliation', INITIAL_RECONCILIATION));
  const [customers, setCustomers] = useState<CrmCustomer[]>(() => getStoredData('crm', INITIAL_CRM_CUSTOMERS));
  const [coupons, setCoupons] = useState<PromoCode[]>(() => getStoredData('coupons', INITIAL_PROMO_CODES));
  const [flashSales, setFlashSales] = useState<FlashSale[]>(() => getStoredData('flashSales', INITIAL_FLASH_SALES));
  const [giftCards, setGiftCards] = useState<GiftCard[]>(() => getStoredData('giftCards', INITIAL_GIFT_CARDS));
  const [loyalty, setLoyalty] = useState<LoyaltyAccount[]>(() => getStoredData('loyalty', INITIAL_LOYALTY));
  const [affiliates, setAffiliates] = useState<AffiliatePartner[]>(() => getStoredData('affiliates', INITIAL_AFFILIATES));
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>(() => getStoredData('marketing', INITIAL_CAMPAIGNS));
  const [tickets, setTickets] = useState<SupportTicket[]>(() => getStoredData('tickets', INITIAL_TICKETS));
  const [approvals, setApprovals] = useState<ApprovalRequest[]>(() => getStoredData('approvals', INITIAL_APPROVALS));
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => getStoredData('auditLogs', INITIAL_AUDIT_LOGS));
  const [webhooks, setWebhooks] = useState<ApiWebhook[]>(() => getStoredData('apiWebhooks', INITIAL_WEBHOOKS));
  const [documents, setDocuments] = useState<DocumentFile[]>(() => getStoredData('documents', INITIAL_DOCUMENTS));
  const [pixels, setPixels] = useState<TrackingPixel[]>(() => getStoredData('pixels', INITIAL_PIXELS));
  const [staffNotifications, setStaffNotifications] = useState<StaffActivityNotification[]>([]);
  const [websiteCustomerFeedback, setWebsiteCustomerFeedback] = useState<WebsiteCustomerFeedback[]>(() =>
    getStoredData('websiteCustomerFeedback', [])
  );
  const [websiteLeads, setWebsiteLeads] = useState<WebsiteLead[]>(() => getStoredData('websiteLeads', []));
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState<number>(
    () => notificationService.getNotifications().filter((n) => !n.isRead && !n.isArchived).length
  );
  const [demoMode, setDemoMode] = useState<boolean>(() => isDemoModeActive());
  const prodSnapshotRef = React.useRef<Record<string, any> | null>(null);

  const persistIfReal = <T,>(key: string, val: T) => {
    if (!isDemoModeActive()) {
      setStoredData(key, val);
    }
  };

  useEffect(() => {
    const unsub = notificationService.subscribe(() => {
      const list = notificationService.getNotifications();
      setUnreadNotificationsCount(list.filter((n) => !n.isRead && !n.isArchived).length);
    });
    return () => {
      unsub();
    };
  }, []);

  // Dynamic Categories, Referrals & Storefront CMS states
  const [dynamicCategories, setDynamicCategories] = useState<DynamicCategory[]>(() =>
    getStoredData('dynamicCategories', INITIAL_DYNAMIC_CATEGORIES)
  );
  const [referralConfig, setReferralConfig] = useState<ReferralCampaignConfig>(() =>
    getStoredData('referralConfig', INITIAL_REFERRAL_CONFIG)
  );
  const [referrers, setReferrers] = useState<ReferralCustomerRecord[]>(() =>
    getStoredData('referrers', INITIAL_REFERRAL_CUSTOMERS)
  );
  const [referralRewards, setReferralRewards] = useState<ReferralOrderReward[]>(() =>
    getStoredData('referralRewards', INITIAL_REFERRAL_REWARDS)
  );
  const [customerReviews, setCustomerReviews] = useState<CustomerReview[]>(() => {
    const stored = getStoredData<CustomerReview[]>('customerReviews', INITIAL_CUSTOMER_REVIEWS);
    const hasBeauty = stored.some(
      (r) => r.reviewSource === 'beauty_service' || r.division === 'Beauty Parlour' || Boolean(r.beautyServiceId)
    );
    if (!hasBeauty) {
      const existingIds = new Set(stored.map((r) => r.id));
      return [...INITIAL_BEAUTY_REVIEWS.filter((r) => !existingIds.has(r.id)), ...stored];
    }
    return stored;
  });
  const [homepageSections, setHomepageSections] = useState<HomepageSectionConfig[]>(() =>
    getStoredData('homepageSections', INITIAL_HOMEPAGE_SECTIONS)
  );

  // Beauty Parlour Domain States (strictly separated from Dress & Skincare e-commerce)
  const [beautyConfig, setBeautyConfig] = useState<BeautyParlourConfig>(() =>
    getStoredData('beautyParlourConfig', INITIAL_BEAUTY_PARLOUR_CONFIG)
  );
  const [beautyBranches, setBeautyBranches] = useState<BeautyBranch[]>(() =>
    getStoredData('beautyBranches', INITIAL_BEAUTY_BRANCHES)
  );
  const [beautyCategories, setBeautyCategories] = useState<BeautyServiceCategory[]>(() =>
    getStoredData('beautyServiceCategories', INITIAL_BEAUTY_CATEGORIES)
  );
  const [beautyServices, setBeautyServices] = useState<BeautyService[]>(() =>
    getStoredData('beautyServices', INITIAL_BEAUTY_SERVICES)
  );
  const [beautyAddons, setBeautyAddons] = useState<BeautyServiceAddon[]>(() =>
    getStoredData('beautyAddons', INITIAL_BEAUTY_ADDONS)
  );
  const [beautyPackages, setBeautyPackages] = useState<BeautyPackage[]>(() =>
    getStoredData('beautyPackages', INITIAL_BEAUTY_PACKAGES)
  );
  const [beautySpecialists, setBeautySpecialists] = useState<BeautySpecialist[]>(() =>
    getStoredData('beautySpecialists', INITIAL_BEAUTY_SPECIALISTS)
  );
  const [beautyBookings, setBeautyBookings] = useState<BeautyBooking[]>(() =>
    getStoredData('beautyBookings', INITIAL_BEAUTY_BOOKINGS)
  );
  const [beautyGallery, setBeautyGallery] = useState<BeautyGalleryItem[]>(() =>
    getStoredData('beautyGallery', INITIAL_BEAUTY_GALLERY)
  );

  // Extended persisted domain states
  const [exchanges, setExchanges] = useState<ExchangeRecord[]>(() => getStoredData('exchanges', INITIAL_EXCHANGES));
  const [inspections, setInspections] = useState<ReturnedInspectionRecord[]>(() => getStoredData('exchangeInspections', []));
  const [customLandingTemplates, setCustomLandingTemplates] = useState<CustomLandingTemplate[]>(() =>
    getStoredData('customLandingTemplates', [])
  );
  const [landingRedirects, setLandingRedirects] = useState<LandingRedirectRule[]>(() =>
    getStoredData('landingRedirects', [])
  );
  const [landingImportHistory, setLandingImportHistory] = useState<LandingImportRecord[]>(() =>
    getStoredData('landingImportHistory', [])
  );
  const [landingAnalyticsEvents, setLandingAnalyticsEvents] = useState<LandingAnalyticsEvent[]>(() =>
    getStoredData('landingAnalyticsEvents', [])
  );
  const [landingForms, setLandingForms] = useState<LandingFormDefinition[]>(() =>
    getStoredData('landingForms', [])
  );
  const [landingLeads, setLandingLeads] = useState<LandingLeadSubmission[]>(() =>
    getStoredData('landingLeads', [])
  );
  const [landingLeadSettings, setLandingLeadSettings] = useState<LandingLeadSettings>(() =>
    getStoredData('landingLeadSettings', {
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
    })
  );
  const [landingAbExperiments, setLandingAbExperiments] = useState<LandingAbExperiment[]>(() =>
    getStoredData('landingAbExperiments', [])
  );
  const [marketingAutomations, setMarketingAutomations] = useState<MarketingAutomation[]>(() =>
    getStoredData('marketingAutomations', [])
  );
  const [marketingAudiences, setMarketingAudiences] = useState<MarketingAudience[]>(() =>
    getStoredData('marketingAudiences', [])
  );
  const [marketingEmailCampaigns, setMarketingEmailCampaigns] = useState<MarketingEmailCampaign[]>(() =>
    getStoredData('marketingEmailCampaigns', [])
  );
  const [marketingForms, setMarketingForms] = useState<MarketingForm[]>(() =>
    getStoredData('marketingForms', [])
  );
  const [marketingChannels, setMarketingChannels] = useState<MarketingChannelConnection[]>(() =>
    getStoredData('marketingChannels', [])
  );
  const [marketingCalendarReminders, setMarketingCalendarReminders] = useState<MarketingCalendarReminder[]>(() =>
    getStoredData('marketingCalendarReminders', [])
  );
  const [savedMarketingReports, setSavedMarketingReports] = useState<SavedMarketingReport[]>(() =>
    getStoredData('savedMarketingReports', [])
  );
  const [chartOfAccounts, setChartOfAccounts] = useState<FinanceAccountRecord[]>(() =>
    getStoredData('chartOfAccounts', [])
  );
  const [journalEntries, setJournalEntries] = useState<FinanceJournalEntry[]>(() =>
    getStoredData('journalEntries', [])
  );
  const [taxRules, setTaxRules] = useState<FinanceTaxRule[]>(() =>
    getStoredData('taxRules', [])
  );
  const [taxRecords, setTaxRecords] = useState<FinanceTaxRecord[]>(() =>
    getStoredData('taxRecords', [])
  );
  const [financeBudgets, setFinanceBudgets] = useState<FinanceBudgetPlan[]>(() =>
    getStoredData('financeBudgets', [])
  );
  const [hrVacancies, setHrVacancies] = useState<HrJobVacancy[]>(() =>
    getStoredData('hrVacancies', [])
  );
  const [hrCandidates, setHrCandidates] = useState<HrCandidate[]>(() =>
    getStoredData('hrCandidates', [])
  );
  const [hrOnboardings, setHrOnboardings] = useState<HrOnboardingRecord[]>(() =>
    getStoredData('hrOnboardings', [])
  );
  const [hrTrainings, setHrTrainings] = useState<HrTrainingProgram[]>(() =>
    getStoredData('hrTrainings', [])
  );
  const [hrEmployeeDocuments, setHrEmployeeDocuments] = useState<HrEmployeeDocument[]>(() =>
    getStoredData('hrEmployeeDocuments', [])
  );
  const [hrProfileRequests, setHrProfileRequests] = useState<HrProfileUpdateRequest[]>(() =>
    getStoredData('hrProfileRequests', [])
  );
  const [hrNotices, setHrNotices] = useState<HrStaffNotice[]>(() =>
    getStoredData('hrNotices', [])
  );
  const [hrHolidays, setHrHolidays] = useState<HrHolidayItem[]>(() =>
    getStoredData('hrHolidays', [])
  );
  const [hrOffboardings, setHrOffboardings] = useState<HrOffboardingRecord[]>(() =>
    getStoredData('hrOffboardings', [])
  );
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(() =>
    getStoredData('paymentMethods', [])
  );
  const [financialTransactions, setFinancialTransactions] = useState<FinancialTransactionRecord[]>(() =>
    getStoredData('financialTransactions', [])
  );
  const [financeIncomeEntries, setFinanceIncomeEntries] = useState<FinanceIncomeRecord[]>(() =>
    getStoredData('financeIncomeEntries', [])
  );
  const [financeCategories, setFinanceCategories] = useState<FinanceCategoryRecord[]>(() =>
    getStoredData('financeCategories', [])
  );
  const [financePayables, setFinancePayables] = useState<FinancePayableRecord[]>(() =>
    getStoredData('financePayables', [])
  );
  const [financeReceivables, setFinanceReceivables] = useState<FinanceReceivableRecord[]>(() =>
    getStoredData('financeReceivables', [])
  );
  const [financeCashMovements, setFinanceCashMovements] = useState<FinanceCashMovement[]>(() =>
    getStoredData('financeCashMovements', [])
  );
  const [financeAccountTransfers, setFinanceAccountTransfers] = useState<FinanceAccountTransfer[]>(() =>
    getStoredData('financeAccountTransfers', [])
  );
  const [financeReconBatches, setFinanceReconBatches] = useState<FinanceReconciliationBatch[]>(() =>
    getStoredData('financeReconBatches', [])
  );
  const [financeAdvances, setFinanceAdvances] = useState<FinanceAdvanceRecord[]>(() =>
    getStoredData('financeAdvances', [])
  );
  const [hrCustomRoles, setHrCustomRoles] = useState<HrCustomRoleRecord[]>(() =>
    getStoredData('hrCustomRoles', [])
  );
  const [hrPerformanceReviews, setHrPerformanceReviews] = useState<HrPerformanceReview[]>(() =>
    getStoredData('hrPerformanceReviews', [])
  );
  const [hrActivityLogs, setHrActivityLogs] = useState<HrActivityLog[]>(() =>
    getStoredData('hrActivityLogs', [])
  );
  const [preorders, setPreorders] = useState<PreOrder[]>(() => getStoredData('preorders', INITIAL_PREORDERS));
  const [returns, setReturns] = useState<ReturnRefund[]>(() => getStoredData('returns', INITIAL_RETURNS));
  const [returnInventoryHistory, setReturnInventoryHistory] = useState<ReturnInventoryHistoryRecord[]>(() =>
    getStoredData('returnInventoryHistory', [])
  );
  const [variants, setVariants] = useState<ProductVariant[]>(() => getStoredData('variants', INITIAL_VARIANTS));
  const [bundles, setBundles] = useState<ProductBundle[]>(() => getStoredData('bundles', INITIAL_BUNDLES));
  const [stockAudits, setStockAudits] = useState<StockAuditRecord[]>(() => getStoredData('stockAudit', INITIAL_STOCK_AUDITS));
  const [priceHistory, setPriceHistory] = useState<PriceChangeRecord[]>(() => getStoredData('priceHistory', INITIAL_PRICE_HISTORY));
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => getStoredData('suppliers', INITIAL_SUPPLIERS));
  const [purchases, setPurchases] = useState<PurchaseOrder[]>(() => getStoredData('purchases', INITIAL_PURCHASES));
  const [warehouses, setWarehouses] = useState<Warehouse[]>(() => getStoredData('warehouses', INITIAL_WAREHOUSES));
  const [brands, setBrands] = useState<Brand[]>(() => getStoredData('brands', INITIAL_BRANDS));
  const [deliveryMen, setDeliveryMen] = useState<PersonalDeliveryMan[]>(() => getStoredData('deliveryMen', INITIAL_DELIVERY_MEN));
  const [customOrderSources, setCustomOrderSources] = useState<string[]>(() =>
    getStoredData('customOrderSources', INITIAL_CUSTOM_ORDER_SOURCES)
  );
  const [stockMovements, setStockMovements] = useState<StockMovementRecord[]>(() =>
    getStoredData('stockMovements', INITIAL_STOCK_MOVEMENTS)
  );
  const [stockTransfers, setStockTransfers] = useState<StockTransferRecord[]>(() =>
    getStoredData('stockTransfers', INITIAL_STOCK_TRANSFERS)
  );
  const [productAttributes, setProductAttributes] = useState<ProductAttributeGroup[]>(() =>
    getStoredData('productAttributes', [])
  );
  const [heldPosBills, setHeldPosBills] = useState<HeldPosBill[]>(() =>
    getStoredData('heldPosBills', [])
  );
  const [apiTokens, setApiTokens] = useState<ExternalApiToken[]>(() => getStoredData('apiTokens', INITIAL_API_TOKENS));
  const [osPrefersDark, setOsPrefersDark] = useState<boolean>(() => {
    try {
      return (
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
      );
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => setOsPrefersDark(e.matches);
    setOsPrefersDark(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const [adminThemeMode, setAdminThemeMode] = useState<AdminThemeMode>(() => {
    try {
      const saved = localStorage.getItem('alvina_admin_theme_mode');
      if (saved === 'white' || saved === 'dark') {
        return saved;
      }
      localStorage.setItem('alvina_admin_theme_mode', 'white');
      return 'white';
    } catch {
      return 'white';
    }
  });

  const [appearanceSettings, setAppearanceSettings] = useState<AppearanceSettings>(() =>
    loadStoredAppearanceSettings(adminThemeMode === 'dark' ? 'dark' : 'light')
  );

  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(() => {
    const stored = getStoredData<ThemeSettings>('themeSettings', INITIAL_THEME_SETTINGS);
    try {
      const resolvedId: AdminThemeMode =
        stored.themeId === 'dark' || stored.adminThemeMode === 'dark' ? 'dark' : 'white';
      if (stored.themeId !== resolvedId || stored.adminThemeMode !== resolvedId) {
        const isDark = resolvedId === 'dark';
        const updated: ThemeSettings = {
          ...INITIAL_THEME_SETTINGS,
          ...stored,
          themeId: resolvedId,
          adminThemeMode: resolvedId,
          primaryAccent: isDark ? '#F472B6' : '#EC4899',
          isLight: !isDark,
          surfaceBg: isDark ? '#1E293B' : '#FFFFFF',
          sidebarBg: isDark ? '#162032' : '#FFFFFF',
          headerBg: isDark ? '#162032' : '#FFFFFF',
        };
        setStoredData('themeSettings', updated);
        return updated;
      }
    } catch {}
    return stored;
  });
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceEntry[]>(() =>
    getStoredData('attendanceRecords', [])
  );
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestRecord[]>(() =>
    getStoredData('leaveRequests', [])
  );
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>(() =>
    getStoredData('payrollRecords', [])
  );
  const [operationalTasks, setOperationalTasks] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('alvina_operational_tasks_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [cashierSessions, setCashierSessions] = useState<CashierSessionRecord[]>(() =>
    getStoredData('cashierSessions', [
      {
        id: 'SES-001',
        cashierRole: 'Showroom Cashier #1',
        staffName: 'Showroom POS Cashier',
        staffType: 'Cashier',
        shiftLabel: 'Morning',
        openedAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
        openingCash: 5000,
        cashDeposits: [],
        adjustments: [],
        status: 'Open',
        soldOrderIds: [],
      },
    ])
  );
  const [bankMfsAccounts, setBankMfsAccounts] = useState<BankMfsAccount[]>(() =>
    getStoredData('bankMfsAccounts', INITIAL_BANK_MFS_ACCOUNTS)
  );
  const [customerNotes, setCustomerNotes] = useState<CustomerNoteRecord[]>(() => getStoredData('customerNotes', []));
  const [customerGroups, setCustomerGroups] = useState<CustomerGroupRecord[]>(() =>
    getStoredData('customerGroups', [
      { id: 'GRP-VIP', name: 'VIP Repeat Buyers', description: '5+ completed orders', discountPercent: 5, memberPhones: [], createdAt: new Date().toISOString() },
    ])
  );
  const [customerSegments, setCustomerSegments] = useState<CustomerSegmentRecord[]>(() =>
    getStoredData('customerSegments', [])
  );
  const [customerImports, setCustomerImports] = useState<CustomerImportBatch[]>(() =>
    getStoredData('customerImports', [])
  );
  const [customerRiskLogs, setCustomerRiskLogs] = useState<CustomerRiskLogEntry[]>(() =>
    getStoredData('customerRiskLogs', [])
  );
  const [customerRiskConfig, setCustomerRiskConfig] = useState<CustomerRiskConfig>(() =>
    getStoredData('customerRiskConfig', {
      minOrdersForAutoFlag: 3,
      highRiskReturnRatePercent: 50,
      mediumRiskReturnRatePercent: 30,
      criticalRiskReturnRatePercent: 75,
      flagMultipleFailedDeliveriesCount: 2,
      flagDuplicatePhoneDiffNamesCount: 3,
      flagHighCodCancellationThreshold: 2,
      autoAdvanceFeeOnHighRisk: true,
    })
  );
  const [customerStatusRules, setCustomerStatusRules] = useState<CustomerStatusRuleConfig>(() =>
    getStoredData('customerStatusRules', {
      newWithinDays: 30,
      returningMinOrders: 2,
      vipMinSpent: 15000,
      vipMinOrders: 5,
      inactiveAfterDays: 90,
      autoUpgradeVip: true,
    })
  );
  const [discountReferences, setDiscountReferences] = useState<DiscountReferenceRecord[]>(() =>
    getStoredData('discountReferences', [])
  );
  const [registeredCustomers, setRegisteredCustomers] = useState<RegisteredWebCustomer[]>(() =>
    getStoredData('registeredCustomers', [])
  );
  const [guestCartSessions, setGuestCartSessions] = useState<GuestCartSession[]>(() =>
    getStoredData('guestCartSessions', [])
  );
  const [sizeGuides, setSizeGuides] = useState<SizeGuideEntry[]>(() =>
    getStoredData('sizeGuides', [
      {
        id: 'SG-DEFAULT-1',
        title: 'Standard Women Ethnic & Three Piece Size Chart',
        category: 'Three Piece',
        unit: 'inches',
        showOnWebsite: true,
        internalNotes: 'Standard ALVINA boutique pattern tolerance +/- 0.5 inch.',
        rows: [
          { size: '36', chest: '36', waist: '32', hip: '38', length: '42', note: 'Small' },
          { size: '38', chest: '38', waist: '34', hip: '40', length: '43', note: 'Medium' },
          { size: '40', chest: '40', waist: '36', hip: '42', length: '44', note: 'Large' },
          { size: '42', chest: '42', waist: '38', hip: '44', length: '44', note: 'XL' },
          { size: '44', chest: '44', waist: '40', hip: '46', length: '45', note: '2XL' },
          { size: '46', chest: '46', waist: '42', hip: '48', length: '45', note: '3XL' },
        ],
        updatedAt: new Date().toISOString(),
      },
    ])
  );
  const [promotionalBanners, setPromotionalBanners] = useState<PromotionalBannerItem[]>(() =>
    getStoredData('promotionalBanners', [])
  );
  const [newsletterSubscribers, setNewsletterSubscribers] = useState<NewsletterSubscriber[]>(() =>
    getStoredData('newsletterSubscribers', [])
  );
  const [externalConnections, setExternalConnections] = useState<ExternalConnectionConfig[]>(() =>
    getStoredData('externalConnections', [])
  );
  const [apiRequestLogs, setApiRequestLogs] = useState<ApiRequestLogEntry[]>(() => getStoredData('apiRequestLogs', []));
  const [apiErrorLogs, setApiErrorLogs] = useState<ApiErrorLogEntry[]>(() => getStoredData('apiErrorLogs', []));
  const [integrationSyncLogs, setIntegrationSyncLogs] = useState<IntegrationSyncLog[]>(() =>
    getStoredData('integrationSyncLogs', [])
  );

  // Website Management Extended Storefront State
  const [shopLookConfig, setShopLookConfig] = useState<ShopLookConfig>(() =>
    getStoredData('shopLookConfig', INITIAL_SHOP_LOOK_CONFIG)
  );
  const [websiteCollections, setWebsiteCollections] = useState<WebsiteCollection[]>(() =>
    getStoredData('websiteCollections', INITIAL_WEBSITE_COLLECTIONS)
  );
  const [membershipTiers, setMembershipTiers] = useState<MembershipTier[]>(() =>
    getStoredData('membershipTiers', INITIAL_MEMBERSHIP_TIERS)
  );
  const [loyaltyRules, setLoyaltyRules] = useState<LoyaltyRuleConfig>(() =>
    getStoredData('loyaltyRules', INITIAL_LOYALTY_RULES)
  );
  const [offerCampaigns, setOfferCampaigns] = useState<WebsiteOfferCampaign[]>(() =>
    getStoredData('offerCampaigns', INITIAL_OFFER_CAMPAIGNS)
  );
  const [deliveryConfig, setDeliveryConfig] = useState<WebsiteDeliveryConfig>(() =>
    getStoredData('deliveryConfig', INITIAL_DELIVERY_CONFIG)
  );
  const [paymentConfig, setPaymentConfig] = useState<WebsitePaymentConfig>(() =>
    getStoredData('paymentConfig', INITIAL_PAYMENT_CONFIG)
  );
  const [productDisplayConfig, setProductDisplayConfig] = useState<ProductDisplayConfig>(() =>
    getStoredData('productDisplayConfig', INITIAL_PRODUCT_DISPLAY_CONFIG)
  );
  const [affiliateConfig, setAffiliateConfig] = useState<AffiliateConfig>(() =>
    getStoredData('affiliateConfig', INITIAL_AFFILIATE_CONFIG)
  );
  const [affiliateCommissions, setAffiliateCommissions] = useState<AffiliateCommissionRecord[]>(() =>
    getStoredData('affiliateCommissions', [])
  );
  const [affiliatePayouts, setAffiliatePayouts] = useState<AffiliatePayoutRecord[]>(() =>
    getStoredData('affiliatePayouts', [])
  );
  const [websiteCustomerMessages, setWebsiteCustomerMessages] = useState<WebsiteCustomerMessage[]>(() =>
    getStoredData('websiteCustomerMessages', [])
  );
  const [websiteNotificationLogs, setWebsiteNotificationLogs] = useState<WebsiteNotificationLog[]>(() =>
    getStoredData('websiteNotificationLogs', [])
  );
  const [websiteNotificationSettings, setWebsiteNotificationSettings] = useState<WebsiteNotificationSettings>(() =>
    getStoredData('websiteNotificationSettings', INITIAL_NOTIFICATION_SETTINGS)
  );
  const [searchQueryLogs, setSearchQueryLogs] = useState<SearchQueryLog[]>(() =>
    getStoredData('searchQueryLogs', [])
  );

  // Sync full Appearance Settings (mode, preset, accent, bg, text size, density, corners, font, accessibility)
  useEffect(() => {
    const resolvedDark = applyAppearanceToDocument(appearanceSettings, osPrefersDark);
    setIsDarkMode(resolvedDark);
  }, [appearanceSettings, osPrefersDark]);

  // Multi-store
  const [stores, setStores] = useState<StoreType[]>(() =>
    getStoredData('stores', [
      {
        id: 'store-main',
        name: 'ALVINA Central Showroom',
        code: 'ALV-DHK-01',
        type: 'Showroom',
        phone: '01956591199',
        address: 'Mohammadpur, Adabor, Dhaka-1207',
        currency: '৳',
        isDefault: true,
      },
      {
        id: 'store-dhanmondi',
        name: 'ALVINA Dhanmondi Outlet',
        code: 'ALV-DHM-02',
        type: 'Showroom',
        phone: '01844000111',
        address: 'Dhanmondi 27, Dhaka',
        currency: '৳',
        isDefault: false,
      },
      {
        id: 'store-online',
        name: 'ALVINA E-commerce Warehouse',
        code: 'ALV-ECOM-03',
        type: 'Online Boutique',
        phone: '01956591199',
        address: 'Mirpur DOHS, Dhaka',
        currency: '৳',
        isDefault: false,
      },
    ])
  );
  const [currentStoreId, setCurrentStoreId] = useState<string>(() => {
    try {
      return localStorage.getItem('alvina_current_store_id') || 'store-main';
    } catch {
      return 'store-main';
    }
  });

  const handleSwitchStore = (storeId: string) => {
    setCurrentStoreId(storeId);
    try {
      localStorage.setItem('alvina_current_store_id', storeId);
    } catch {}
    const targetStore = stores.find((s) => s.id === storeId);
    if (targetStore) {
      addToast('info', getToastMessage('store_switched', lang, { name: targetStore.name }));
    }
  };

  // Modals & Editing
  const [orderToEdit, setOrderToEdit] = useState<Order | null>(null);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);

  // Centralized Stacked Toast Helper (auto-dismisses independently in 2000ms)
  const addToast = (type: 'success' | 'error' | 'info' | 'warning', message: string) => {
    toastManager.show(type, message);
  };

  const removeToast = (id: string) => {
    toastManager.dismiss(id);
  };

  const applyDemoDataset = () => {
    const demo = createFreshDemoDataset();
    setProducts(demo.products);
    setOrders(demo.orders);
    setCustomers(demo.customers);
    setRegisteredCustomers(demo.registeredCustomers);
    setGuestCartSessions(demo.guestCartSessions);
    setLandings(demo.landings);
    setExchanges(demo.exchanges);
    setInspections(demo.inspections);
    setPreorders(demo.preorders);
    setCashierSessions(demo.cashierSessions);
    setReturns(demo.returns);
    setReturnInventoryHistory([]);
    setVariants(demo.variants);
    setBundles(demo.bundles);
    setStockAudits(demo.stockAudits);
    setStockMovements(demo.stockMovements);
    setStockTransfers(demo.stockTransfers);
    setWarehouses(demo.warehouses);
    setSuppliers(demo.suppliers);
    setPurchases(demo.purchases);
    setSettlements(demo.codSettlements);
    setExpenses(demo.expenses);
    setReconciliations(demo.reconciliation);
    setBankMfsAccounts(demo.bankMfsAccounts);
    setCoupons(demo.promoCodes);
    setFlashSales(demo.flashSales);
    setGiftCards(demo.giftCards);
    setLoyalty(demo.loyaltyAccounts);
    setAffiliates(demo.affiliates);
    setCampaigns(demo.campaigns);
    setTickets(demo.tickets);
    setPixels(demo.pixels);
    setApprovals(demo.approvals);
    setAuditLogs(demo.auditLogs);
    setWebhooks(demo.webhooks);
    setStaff(demo.staff);
    setAttendanceRecords(demo.attendanceRecords);
    setLeaveRequests(demo.leaveRequests);
    setCustomerNotes(demo.customerNotes);
    setCustomerGroups(demo.customerGroups);
    setDiscountReferences(demo.discountReferences);
    setSizeGuides(demo.sizeGuides);
    setPromotionalBanners(demo.promotionalBanners);
    setLandingRedirects([]);
    setLandingImportHistory([]);
    setLandingAnalyticsEvents([]);
    setMarketingAutomations([]);
    setMarketingAudiences([]);
    setMarketingEmailCampaigns([]);
    setMarketingForms([]);
    setMarketingChannels([]);
    setMarketingCalendarReminders([]);
    setSavedMarketingReports([]);
    setChartOfAccounts([]);
    setJournalEntries([]);
    setTaxRules([]);
    setTaxRecords([]);
    setFinanceBudgets([]);
    setHrVacancies([]);
    setHrCandidates([]);
    setHrOnboardings([]);
    setHrTrainings([]);
    setHrEmployeeDocuments([]);
    setHrProfileRequests([]);
    setHrNotices([]);
    setHrHolidays([]);
    setHrOffboardings([]);
    setPaymentMethods([]);
    setFinancialTransactions([]);
    setFinanceIncomeEntries([]);
    setFinanceCategories([]);
    setFinancePayables([]);
    setFinanceReceivables([]);
    setFinanceCashMovements([]);
    setFinanceAccountTransfers([]);
    setFinanceReconBatches([]);
    setHrCustomRoles([]);
    setHrPerformanceReviews([]);
    setHrActivityLogs([]);
    setIntegrationSyncLogs([]);
    setBeautyConfig(INITIAL_BEAUTY_PARLOUR_CONFIG);
    setBeautyBranches(INITIAL_BEAUTY_BRANCHES);
    setBeautyCategories(INITIAL_BEAUTY_CATEGORIES);
    setBeautyServices(INITIAL_BEAUTY_SERVICES);
    setBeautyAddons(INITIAL_BEAUTY_ADDONS);
    setBeautyPackages(INITIAL_BEAUTY_PACKAGES);
    setBeautySpecialists(INITIAL_BEAUTY_SPECIALISTS);
    setBeautyBookings(INITIAL_BEAUTY_BOOKINGS);
    setBeautyGallery(INITIAL_BEAUTY_GALLERY);
  };

  const applyServerSnapshot = (serverData: NonNullable<Awaited<ReturnType<typeof fetchServerState>>>) => {
    if (Array.isArray(serverData.products) && serverData.products.length > 0) {
      setProducts(serverData.products);
      setStoredData('products', serverData.products);
    }
    if (Array.isArray(serverData.dynamicCategories) && serverData.dynamicCategories.length > 0) {
      setDynamicCategories(serverData.dynamicCategories);
      setStoredData('dynamicCategories', serverData.dynamicCategories);
    }
    if (Array.isArray(serverData.productAttributes) && serverData.productAttributes.length > 0) {
      setProductAttributes(serverData.productAttributes);
      setStoredData('productAttributes', serverData.productAttributes);
    }
    if (Array.isArray(serverData.brands) && serverData.brands.length > 0) {
      setBrands(serverData.brands);
      setStoredData('brands', serverData.brands);
    }
    if (Array.isArray(serverData.variants)) {
      setVariants(serverData.variants);
      setStoredData('variants', serverData.variants);
    }
    if (Array.isArray(serverData.bundles)) {
      setBundles(serverData.bundles);
      setStoredData('bundles', serverData.bundles);
    }
    if (Array.isArray(serverData.priceHistory)) {
      setPriceHistory(serverData.priceHistory);
      setStoredData('priceHistory', serverData.priceHistory);
    }
    if (Array.isArray(serverData.warehouses) && serverData.warehouses.length > 0) {
      setWarehouses(serverData.warehouses);
      setStoredData('warehouses', serverData.warehouses);
    }
    if (Array.isArray(serverData.suppliers)) {
      setSuppliers(serverData.suppliers);
      setStoredData('suppliers', serverData.suppliers);
    }
    if (Array.isArray(serverData.purchases)) {
      setPurchases(serverData.purchases);
      setStoredData('purchases', serverData.purchases);
    }
    if (Array.isArray(serverData.stockAudits)) {
      setStockAudits(serverData.stockAudits);
      setStoredData('stockAudit', serverData.stockAudits);
    }
    if (Array.isArray(serverData.heldPosBills)) {
      setHeldPosBills(serverData.heldPosBills);
      setStoredData('heldPosBills', serverData.heldPosBills);
    }
    if (Array.isArray(serverData.orders)) {
      setOrders(serverData.orders);
      setStoredData('orders', serverData.orders);
    }
    if (Array.isArray(serverData.preorders)) {
      setPreorders(serverData.preorders);
      setStoredData('preorders', serverData.preorders);
    }
    if (Array.isArray(serverData.customers) && serverData.customers.length > 0) {
      setCustomers(serverData.customers);
      setStoredData('crm', serverData.customers);
    }
    if (Array.isArray(serverData.staff) && serverData.staff.length > 0) {
      setStaff(serverData.staff);
      setStoredData('staff', serverData.staff);
    }
    if (serverData.rolePermissionsOverrides) {
      permissionService.hydrateOverridesFromServer(serverData.rolePermissionsOverrides);
    }
    if (Array.isArray(serverData.adminNotifications) && serverData.adminNotifications.length > 0) {
      notificationService.saveNotifications(serverData.adminNotifications);
    }
    if (Array.isArray(serverData.websiteCustomerFeedback)) {
      setWebsiteCustomerFeedback(serverData.websiteCustomerFeedback);
      setStoredData('websiteCustomerFeedback', serverData.websiteCustomerFeedback);
    }
    if (Array.isArray(serverData.websiteLeads)) {
      setWebsiteLeads(serverData.websiteLeads);
      setStoredData('websiteLeads', serverData.websiteLeads);
    }
    if (Array.isArray(serverData.expenses)) {
      setExpenses(serverData.expenses);
      setStoredData('expenses', serverData.expenses);
    }
    if (Array.isArray(serverData.reconciliations)) {
      setReconciliations(serverData.reconciliations);
      setStoredData('reconciliation', serverData.reconciliations);
    }
    if (Array.isArray(serverData.returns)) {
      setReturns(serverData.returns);
      setStoredData('returns', serverData.returns);
    }
    if (Array.isArray(serverData.returnInventoryHistory)) {
      setReturnInventoryHistory(serverData.returnInventoryHistory);
      setStoredData('returnInventoryHistory', serverData.returnInventoryHistory);
    }
    if (Array.isArray(serverData.couriers) && serverData.couriers.length > 0) {
      setCouriers(serverData.couriers);
      setStoredData('couriers', serverData.couriers);
    }
    courierService.hydrateFromServerBootstrap(serverData);
    if (Array.isArray(serverData.deliveryMen)) {
      setDeliveryMen(serverData.deliveryMen);
      setStoredData('deliveryMen', serverData.deliveryMen);
    }
    if (Array.isArray(serverData.landings) && serverData.landings.length > 0) {
      setLandings(serverData.landings);
      setStoredData('landings', serverData.landings);
    }
    if (Array.isArray(serverData.customLandingTemplates)) {
      setCustomLandingTemplates(serverData.customLandingTemplates);
      setStoredData('customLandingTemplates', serverData.customLandingTemplates);
    }
    if (Array.isArray(serverData.exchanges)) {
      setExchanges(serverData.exchanges);
      setStoredData('exchanges', serverData.exchanges);
    }
    if (Array.isArray(serverData.inspections)) {
      setInspections(serverData.inspections);
      setStoredData('exchangeInspections', serverData.inspections);
    }
    if (serverData.config?.user || serverData.exchangePolicy || Array.isArray(serverData.exchangePolicyAudits)) {
      setConfig((prev) => {
        const nextCfg: SystemConfig = {
          ...prev,
          user: serverData.config?.user || prev.user,
          exchangePolicy: serverData.exchangePolicy || prev.exchangePolicy,
          exchangePolicyAudits: serverData.exchangePolicyAudits || prev.exchangePolicyAudits,
        };
        setStoredData('config', nextCfg);
        return nextCfg;
      });
    }
    if (Array.isArray(serverData.bankMfsAccounts) && serverData.bankMfsAccounts.length > 0) {
      setBankMfsAccounts(serverData.bankMfsAccounts);
      setStoredData('bankMfsAccounts', serverData.bankMfsAccounts);
    }
    if (Array.isArray(serverData.customerNotes)) {
      setCustomerNotes(serverData.customerNotes);
      setStoredData('customerNotes', serverData.customerNotes);
    }
    if (Array.isArray(serverData.customerGroups) && serverData.customerGroups.length > 0) {
      setCustomerGroups(serverData.customerGroups);
      setStoredData('customerGroups', serverData.customerGroups);
    }
    if (Array.isArray(serverData.discountReferences)) {
      setDiscountReferences(serverData.discountReferences);
      setStoredData('discountReferences', serverData.discountReferences);
    }
    if (Array.isArray(serverData.registeredCustomers)) {
      setRegisteredCustomers(serverData.registeredCustomers);
      setStoredData('registeredCustomers', serverData.registeredCustomers);
    }
    if (Array.isArray(serverData.guestCartSessions)) {
      setGuestCartSessions(serverData.guestCartSessions);
      setStoredData('guestCartSessions', serverData.guestCartSessions);
    }
    if (Array.isArray(serverData.sizeGuides) && serverData.sizeGuides.length > 0) {
      setSizeGuides(serverData.sizeGuides);
      setStoredData('sizeGuides', serverData.sizeGuides);
    }
    if (Array.isArray(serverData.promotionalBanners)) {
      setPromotionalBanners(serverData.promotionalBanners);
      setStoredData('promotionalBanners', serverData.promotionalBanners);
    }
    if (Array.isArray(serverData.newsletterSubscribers)) {
      setNewsletterSubscribers(serverData.newsletterSubscribers);
      setStoredData('newsletterSubscribers', serverData.newsletterSubscribers);
    }
    if (Array.isArray(serverData.externalConnections)) {
      setExternalConnections(serverData.externalConnections);
      setStoredData('externalConnections', serverData.externalConnections);
    }
    if (Array.isArray(serverData.apiRequestLogs)) {
      setApiRequestLogs(serverData.apiRequestLogs);
    }
    if (Array.isArray(serverData.apiErrorLogs)) {
      setApiErrorLogs(serverData.apiErrorLogs);
    }
    if (Array.isArray(serverData.integrationSyncLogs)) {
      setIntegrationSyncLogs(serverData.integrationSyncLogs);
      setStoredData('integrationSyncLogs', serverData.integrationSyncLogs);
    }
    if (Array.isArray(serverData.webhooks) && serverData.webhooks.length > 0) {
      setWebhooks(serverData.webhooks);
      setStoredData('apiWebhooks', serverData.webhooks);
    }
    if (Array.isArray(serverData.apiTokens) && serverData.apiTokens.length > 0) {
      setApiTokens(serverData.apiTokens);
      setStoredData('apiTokens', serverData.apiTokens);
    }
    if (Array.isArray(serverData.stores) && serverData.stores.length > 0) {
      setStores(serverData.stores);
      setStoredData('stores', serverData.stores);
    }
    if (Array.isArray(serverData.cashierSessions) && serverData.cashierSessions.length > 0) {
      setCashierSessions(serverData.cashierSessions);
      setStoredData('cashierSessions', serverData.cashierSessions);
    }
    if (Array.isArray(serverData.stockMovements)) {
      setStockMovements(serverData.stockMovements);
      setStoredData('stockMovements', serverData.stockMovements);
    }
    if (Array.isArray(serverData.stockTransfers)) {
      setStockTransfers(serverData.stockTransfers);
      setStoredData('stockTransfers', serverData.stockTransfers);
    }
    if (serverData.websiteCms) {
      saveWebsiteCmsState(serverData.websiteCms);
    }
    if (Array.isArray(serverData.coupons) && serverData.coupons.length > 0) {
      setCoupons(serverData.coupons);
      setStoredData('coupons', serverData.coupons);
    }
    if (Array.isArray(serverData.flashSales) && serverData.flashSales.length > 0) {
      setFlashSales(serverData.flashSales);
      setStoredData('flashSales', serverData.flashSales);
    }
    if (Array.isArray(serverData.giftCards) && serverData.giftCards.length > 0) {
      setGiftCards(serverData.giftCards);
      setStoredData('giftCards', serverData.giftCards);
    }
    if (Array.isArray(serverData.loyalty) && serverData.loyalty.length > 0) {
      setLoyalty(serverData.loyalty);
      setStoredData('loyalty', serverData.loyalty);
    }
    if (Array.isArray(serverData.affiliates) && serverData.affiliates.length > 0) {
      setAffiliates(serverData.affiliates);
      setStoredData('affiliates', serverData.affiliates);
    }
    if (Array.isArray(serverData.customerReviews) && serverData.customerReviews.length > 0) {
      const hasBeauty = serverData.customerReviews.some(
        (r) => r.reviewSource === 'beauty_service' || r.division === 'Beauty Parlour' || Boolean(r.beautyServiceId)
      );
      const mergedReviews = hasBeauty
        ? serverData.customerReviews
        : [
            ...INITIAL_BEAUTY_REVIEWS.filter(
              (br) => !serverData.customerReviews!.some((sr) => sr.id === br.id)
            ),
            ...serverData.customerReviews,
          ];
      setCustomerReviews(mergedReviews);
      setStoredData('customerReviews', mergedReviews);
    }
    if (Array.isArray(serverData.homepageSections) && serverData.homepageSections.length > 0) {
      setHomepageSections(serverData.homepageSections);
      setStoredData('homepageSections', serverData.homepageSections);
    }
    if (serverData.referralConfig) {
      setReferralConfig(serverData.referralConfig);
      setStoredData('referralConfig', serverData.referralConfig);
    }
    if (Array.isArray(serverData.referrers) && serverData.referrers.length > 0) {
      setReferrers(serverData.referrers);
      setStoredData('referrers', serverData.referrers);
    }
    if (Array.isArray(serverData.referralRewards) && serverData.referralRewards.length > 0) {
      setReferralRewards(serverData.referralRewards);
      setStoredData('referralRewards', serverData.referralRewards);
    }
    if (serverData.shopLookConfig) {
      setShopLookConfig(serverData.shopLookConfig);
      setStoredData('shopLookConfig', serverData.shopLookConfig);
    }
    if (Array.isArray(serverData.websiteCollections) && serverData.websiteCollections.length > 0) {
      setWebsiteCollections(serverData.websiteCollections);
      setStoredData('websiteCollections', serverData.websiteCollections);
    }
    if (Array.isArray(serverData.membershipTiers) && serverData.membershipTiers.length > 0) {
      setMembershipTiers(serverData.membershipTiers);
      setStoredData('membershipTiers', serverData.membershipTiers);
    }
    if (serverData.loyaltyRules) {
      setLoyaltyRules(serverData.loyaltyRules);
      setStoredData('loyaltyRules', serverData.loyaltyRules);
    }
    if (Array.isArray(serverData.offerCampaigns) && serverData.offerCampaigns.length > 0) {
      setOfferCampaigns(serverData.offerCampaigns);
      setStoredData('offerCampaigns', serverData.offerCampaigns);
    }
    if (serverData.deliveryConfig) {
      setDeliveryConfig(serverData.deliveryConfig);
      setStoredData('deliveryConfig', serverData.deliveryConfig);
    }
    if (serverData.paymentConfig) {
      setPaymentConfig(serverData.paymentConfig);
      setStoredData('paymentConfig', serverData.paymentConfig);
    }
    if (serverData.productDisplayConfig) {
      setProductDisplayConfig(serverData.productDisplayConfig);
      setStoredData('productDisplayConfig', serverData.productDisplayConfig);
    }
    if (serverData.affiliateConfig) {
      setAffiliateConfig(serverData.affiliateConfig);
      setStoredData('affiliateConfig', serverData.affiliateConfig);
    }
    if (Array.isArray(serverData.affiliateCommissions)) {
      setAffiliateCommissions(serverData.affiliateCommissions);
      setStoredData('affiliateCommissions', serverData.affiliateCommissions);
    }
    if (Array.isArray(serverData.affiliatePayouts)) {
      setAffiliatePayouts(serverData.affiliatePayouts);
      setStoredData('affiliatePayouts', serverData.affiliatePayouts);
    }
    if (Array.isArray(serverData.websiteCustomerMessages)) {
      setWebsiteCustomerMessages(serverData.websiteCustomerMessages);
      setStoredData('websiteCustomerMessages', serverData.websiteCustomerMessages);
    }
    if (Array.isArray(serverData.websiteNotificationLogs)) {
      setWebsiteNotificationLogs(serverData.websiteNotificationLogs);
      setStoredData('websiteNotificationLogs', serverData.websiteNotificationLogs);
    }
    if (serverData.websiteNotificationSettings) {
      setWebsiteNotificationSettings(serverData.websiteNotificationSettings);
      setStoredData('websiteNotificationSettings', serverData.websiteNotificationSettings);
    }
    if (Array.isArray(serverData.searchQueryLogs)) {
      setSearchQueryLogs(serverData.searchQueryLogs);
      setStoredData('searchQueryLogs', serverData.searchQueryLogs);
    }
    if (Array.isArray(serverData.customerSegments)) {
      setCustomerSegments(serverData.customerSegments);
      setStoredData('customerSegments', serverData.customerSegments);
    }
    if (Array.isArray(serverData.customerImports)) {
      setCustomerImports(serverData.customerImports);
      setStoredData('customerImports', serverData.customerImports);
    }
    if (Array.isArray(serverData.customerRiskLogs)) {
      setCustomerRiskLogs(serverData.customerRiskLogs);
      setStoredData('customerRiskLogs', serverData.customerRiskLogs);
    }
    if (serverData.customerRiskConfig) {
      setCustomerRiskConfig(serverData.customerRiskConfig);
      setStoredData('customerRiskConfig', serverData.customerRiskConfig);
    }
    if (serverData.customerStatusRules) {
      setCustomerStatusRules(serverData.customerStatusRules);
      setStoredData('customerStatusRules', serverData.customerStatusRules);
    }
    if (Array.isArray(serverData.landingRedirects)) {
      setLandingRedirects(serverData.landingRedirects);
      setStoredData('landingRedirects', serverData.landingRedirects);
    }
    if (Array.isArray(serverData.landingImportHistory)) {
      setLandingImportHistory(serverData.landingImportHistory);
      setStoredData('landingImportHistory', serverData.landingImportHistory);
    }
    if (Array.isArray(serverData.landingAnalyticsEvents)) {
      setLandingAnalyticsEvents(serverData.landingAnalyticsEvents);
      setStoredData('landingAnalyticsEvents', serverData.landingAnalyticsEvents);
    }
    if (Array.isArray(serverData.landingForms)) {
      setLandingForms(serverData.landingForms);
      setStoredData('landingForms', serverData.landingForms);
    }
    if (Array.isArray(serverData.landingLeads)) {
      setLandingLeads(serverData.landingLeads);
      setStoredData('landingLeads', serverData.landingLeads);
    }
    if (serverData.landingLeadSettings) {
      setLandingLeadSettings(serverData.landingLeadSettings);
      setStoredData('landingLeadSettings', serverData.landingLeadSettings);
    }
    if (Array.isArray(serverData.landingAbExperiments)) {
      setLandingAbExperiments(serverData.landingAbExperiments);
      setStoredData('landingAbExperiments', serverData.landingAbExperiments);
    }
    if (Array.isArray(serverData.campaigns)) {
      setCampaigns(serverData.campaigns);
      setStoredData('marketing', serverData.campaigns);
    }
    if (Array.isArray(serverData.marketingAutomations)) {
      setMarketingAutomations(serverData.marketingAutomations);
      setStoredData('marketingAutomations', serverData.marketingAutomations);
    }
    if (Array.isArray(serverData.marketingAudiences)) {
      setMarketingAudiences(serverData.marketingAudiences);
      setStoredData('marketingAudiences', serverData.marketingAudiences);
    }
    if (Array.isArray(serverData.marketingEmailCampaigns)) {
      setMarketingEmailCampaigns(serverData.marketingEmailCampaigns);
      setStoredData('marketingEmailCampaigns', serverData.marketingEmailCampaigns);
    }
    if (Array.isArray(serverData.marketingForms)) {
      setMarketingForms(serverData.marketingForms);
      setStoredData('marketingForms', serverData.marketingForms);
    }
    if (Array.isArray(serverData.marketingChannels)) {
      setMarketingChannels(serverData.marketingChannels);
      setStoredData('marketingChannels', serverData.marketingChannels);
    }
    if (Array.isArray(serverData.marketingCalendarReminders)) {
      setMarketingCalendarReminders(serverData.marketingCalendarReminders);
      setStoredData('marketingCalendarReminders', serverData.marketingCalendarReminders);
    }
    if (Array.isArray(serverData.savedMarketingReports)) {
      setSavedMarketingReports(serverData.savedMarketingReports);
      setStoredData('savedMarketingReports', serverData.savedMarketingReports);
    }
    if (Array.isArray(serverData.chartOfAccounts)) {
      setChartOfAccounts(serverData.chartOfAccounts);
      setStoredData('chartOfAccounts', serverData.chartOfAccounts);
    }
    if (Array.isArray(serverData.journalEntries)) {
      setJournalEntries(serverData.journalEntries);
      setStoredData('journalEntries', serverData.journalEntries);
    }
    if (Array.isArray(serverData.taxRules)) {
      setTaxRules(serverData.taxRules);
      setStoredData('taxRules', serverData.taxRules);
    }
    if (Array.isArray(serverData.taxRecords)) {
      setTaxRecords(serverData.taxRecords);
      setStoredData('taxRecords', serverData.taxRecords);
    }
    if (Array.isArray(serverData.financeBudgets)) {
      setFinanceBudgets(serverData.financeBudgets);
      setStoredData('financeBudgets', serverData.financeBudgets);
    }
    if (Array.isArray(serverData.attendanceRecords)) {
      setAttendanceRecords(serverData.attendanceRecords);
      setStoredData('attendanceRecords', serverData.attendanceRecords);
    }
    if (Array.isArray(serverData.leaveRequests)) {
      setLeaveRequests(serverData.leaveRequests);
      setStoredData('leaveRequests', serverData.leaveRequests);
    }
    if (Array.isArray(serverData.payrollRecords)) {
      setPayrollRecords(serverData.payrollRecords);
      setStoredData('payrollRecords', serverData.payrollRecords);
    }
    if (Array.isArray(serverData.operationalTasks)) {
      setOperationalTasks(serverData.operationalTasks);
      try {
        localStorage.setItem('alvina_operational_tasks_v1', JSON.stringify(serverData.operationalTasks));
      } catch {}
    }
    if (Array.isArray(serverData.hrVacancies)) {
      setHrVacancies(serverData.hrVacancies);
      setStoredData('hrVacancies', serverData.hrVacancies);
    }
    if (Array.isArray(serverData.hrCandidates)) {
      setHrCandidates(serverData.hrCandidates);
      setStoredData('hrCandidates', serverData.hrCandidates);
    }
    if (Array.isArray(serverData.hrOnboardings)) {
      setHrOnboardings(serverData.hrOnboardings);
      setStoredData('hrOnboardings', serverData.hrOnboardings);
    }
    if (Array.isArray(serverData.hrTrainings)) {
      setHrTrainings(serverData.hrTrainings);
      setStoredData('hrTrainings', serverData.hrTrainings);
    }
    if (Array.isArray(serverData.hrEmployeeDocuments)) {
      setHrEmployeeDocuments(serverData.hrEmployeeDocuments);
      setStoredData('hrEmployeeDocuments', serverData.hrEmployeeDocuments);
    }
    if (Array.isArray(serverData.hrProfileRequests)) {
      setHrProfileRequests(serverData.hrProfileRequests);
      setStoredData('hrProfileRequests', serverData.hrProfileRequests);
    }
    if (Array.isArray(serverData.hrNotices)) {
      setHrNotices(serverData.hrNotices);
      setStoredData('hrNotices', serverData.hrNotices);
    }
    if (Array.isArray(serverData.hrHolidays)) {
      setHrHolidays(serverData.hrHolidays);
      setStoredData('hrHolidays', serverData.hrHolidays);
    }
    if (Array.isArray(serverData.hrOffboardings)) {
      setHrOffboardings(serverData.hrOffboardings);
      setStoredData('hrOffboardings', serverData.hrOffboardings);
    }
    if (Array.isArray(serverData.paymentMethods)) {
      setPaymentMethods(serverData.paymentMethods);
      setStoredData('paymentMethods', serverData.paymentMethods);
    }
    if (Array.isArray(serverData.financialTransactions)) {
      setFinancialTransactions(serverData.financialTransactions);
      setStoredData('financialTransactions', serverData.financialTransactions);
    }
    if (Array.isArray(serverData.financeIncomeEntries)) {
      setFinanceIncomeEntries(serverData.financeIncomeEntries);
      setStoredData('financeIncomeEntries', serverData.financeIncomeEntries);
    }
    if (Array.isArray(serverData.financeCategories)) {
      setFinanceCategories(serverData.financeCategories);
      setStoredData('financeCategories', serverData.financeCategories);
    }
    if (Array.isArray(serverData.financePayables)) {
      setFinancePayables(serverData.financePayables);
      setStoredData('financePayables', serverData.financePayables);
    }
    if (Array.isArray(serverData.financeReceivables)) {
      setFinanceReceivables(serverData.financeReceivables);
      setStoredData('financeReceivables', serverData.financeReceivables);
    }
    if (Array.isArray(serverData.financeCashMovements)) {
      setFinanceCashMovements(serverData.financeCashMovements);
      setStoredData('financeCashMovements', serverData.financeCashMovements);
    }
    if (Array.isArray(serverData.financeAccountTransfers)) {
      setFinanceAccountTransfers(serverData.financeAccountTransfers);
      setStoredData('financeAccountTransfers', serverData.financeAccountTransfers);
    }
    if (Array.isArray(serverData.financeReconBatches)) {
      setFinanceReconBatches(serverData.financeReconBatches);
      setStoredData('financeReconBatches', serverData.financeReconBatches);
    }
    if (Array.isArray(serverData.financeAdvances)) {
      setFinanceAdvances(serverData.financeAdvances);
      setStoredData('financeAdvances', serverData.financeAdvances);
    }
    const nextSettlements = Array.isArray(serverData.codSettlements)
      ? serverData.codSettlements
      : Array.isArray(serverData.settlements)
      ? serverData.settlements
      : null;
    if (nextSettlements && nextSettlements.length > 0) {
      setSettlements(nextSettlements);
      setStoredData('codSettlement', nextSettlements);
    }
    if (Array.isArray(serverData.hrCustomRoles)) {
      setHrCustomRoles(serverData.hrCustomRoles);
      setStoredData('hrCustomRoles', serverData.hrCustomRoles);
    }
    if (Array.isArray(serverData.hrPerformanceReviews)) {
      setHrPerformanceReviews(serverData.hrPerformanceReviews);
      setStoredData('hrPerformanceReviews', serverData.hrPerformanceReviews);
    }
    if (Array.isArray(serverData.hrActivityLogs)) {
      setHrActivityLogs(serverData.hrActivityLogs);
      setStoredData('hrActivityLogs', serverData.hrActivityLogs);
    }
    if (serverData.beautyParlourConfig) {
      setBeautyConfig(serverData.beautyParlourConfig);
      setStoredData('beautyParlourConfig', serverData.beautyParlourConfig);
    }
    if (Array.isArray(serverData.beautyBranches) && serverData.beautyBranches.length > 0) {
      setBeautyBranches(serverData.beautyBranches);
      setStoredData('beautyBranches', serverData.beautyBranches);
    }
    if (Array.isArray(serverData.beautyServiceCategories) && serverData.beautyServiceCategories.length > 0) {
      setBeautyCategories(serverData.beautyServiceCategories);
      setStoredData('beautyServiceCategories', serverData.beautyServiceCategories);
    }
    if (Array.isArray(serverData.beautyServices) && serverData.beautyServices.length > 0) {
      setBeautyServices(serverData.beautyServices);
      setStoredData('beautyServices', serverData.beautyServices);
    }
    if (Array.isArray(serverData.beautyAddons) && serverData.beautyAddons.length > 0) {
      setBeautyAddons(serverData.beautyAddons);
      setStoredData('beautyAddons', serverData.beautyAddons);
    }
    if (Array.isArray(serverData.beautyPackages) && serverData.beautyPackages.length > 0) {
      setBeautyPackages(serverData.beautyPackages);
      setStoredData('beautyPackages', serverData.beautyPackages);
    }
    if (Array.isArray(serverData.beautySpecialists) && serverData.beautySpecialists.length > 0) {
      setBeautySpecialists(serverData.beautySpecialists);
      setStoredData('beautySpecialists', serverData.beautySpecialists);
    }
    if (Array.isArray(serverData.beautyBookings) && serverData.beautyBookings.length > 0) {
      setBeautyBookings(serverData.beautyBookings);
      setStoredData('beautyBookings', serverData.beautyBookings);
    }
    if (Array.isArray(serverData.beautyGallery) && serverData.beautyGallery.length > 0) {
      setBeautyGallery(serverData.beautyGallery);
      setStoredData('beautyGallery', serverData.beautyGallery);
    }
  };

  const captureProdSnapshot = () => {
    prodSnapshotRef.current = {
      products,
      orders,
      customers,
      registeredCustomers,
      guestCartSessions,
      landings,
      exchanges,
      inspections,
      preorders,
      cashierSessions,
      returns,
      variants,
      bundles,
      stockAudits,
      stockMovements,
      stockTransfers,
      warehouses,
      suppliers,
      purchases,
      settlements,
      expenses,
      reconciliations,
      bankMfsAccounts,
      coupons,
      flashSales,
      giftCards,
      loyalty,
      affiliates,
      campaigns,
      tickets,
      pixels,
      approvals,
      auditLogs,
      webhooks,
      staff,
      attendanceRecords,
      leaveRequests,
      customerNotes,
      customerGroups,
      discountReferences,
      sizeGuides,
      promotionalBanners,
      landingRedirects,
      landingImportHistory,
      landingAnalyticsEvents,
      landingForms,
      landingLeads,
      landingLeadSettings,
      landingAbExperiments,
      marketingAutomations,
      marketingAudiences,
      marketingEmailCampaigns,
      marketingForms,
      marketingChannels,
      marketingCalendarReminders,
      savedMarketingReports,
      chartOfAccounts,
      journalEntries,
      taxRules,
      taxRecords,
      financeBudgets,
      payrollRecords,
      hrVacancies,
      hrCandidates,
      hrOnboardings,
      hrTrainings,
      hrEmployeeDocuments,
      hrProfileRequests,
      hrNotices,
      hrHolidays,
      hrOffboardings,
      paymentMethods,
      financialTransactions,
      financeIncomeEntries,
      financeCategories,
      financePayables,
      financeReceivables,
      financeCashMovements,
      financeAccountTransfers,
      financeReconBatches,
      financeAdvances,
      hrCustomRoles,
      hrPerformanceReviews,
      hrActivityLogs,
      integrationSyncLogs,
      beautyConfig,
      beautyBranches,
      beautyCategories,
      beautyServices,
      beautyAddons,
      beautyPackages,
      beautySpecialists,
      beautyBookings,
      beautyGallery,
    };
  };

  const handleToggleDemoMode = (enable?: boolean) => {
    const next = typeof enable === 'boolean' ? enable : !demoMode;
    if (next === demoMode) return;
    if (next) {
      captureProdSnapshot();
      setDemoModeFlag(true);
      setDemoMode(true);
      applyDemoDataset();
      addToast('warning', lang === 'bn' ? 'ডেমো মোড চালু হয়েছে (প্রোডাকশন ডাটা সুরক্ষিত)।' : 'Demo Mode enabled — isolated sample dataset active.');
    } else {
      setDemoModeFlag(false);
      setDemoMode(false);
      const snap = prodSnapshotRef.current;
      if (snap) {
        setProducts(snap.products || getStoredData('products', INITIAL_PRODUCTS));
        setOrders(snap.orders || getStoredData('orders', INITIAL_ORDERS));
        setCustomers(snap.customers || getStoredData('crm', INITIAL_CRM_CUSTOMERS));
        setRegisteredCustomers(snap.registeredCustomers || getStoredData('registeredCustomers', []));
        setGuestCartSessions(snap.guestCartSessions || getStoredData('guestCartSessions', []));
        setLandings(snap.landings || getStoredData('landings', INITIAL_LANDINGS));
        setExchanges(snap.exchanges || getStoredData('exchanges', INITIAL_EXCHANGES));
        setInspections(snap.inspections || getStoredData('exchangeInspections', []));
        setPreorders(snap.preorders || getStoredData('preorders', INITIAL_PREORDERS));
        setCashierSessions(snap.cashierSessions || getStoredData('cashierSessions', []));
        setReturns(snap.returns || getStoredData('returns', INITIAL_RETURNS));
        setReturnInventoryHistory(snap.returnInventoryHistory || getStoredData('returnInventoryHistory', []));
        setVariants(snap.variants || getStoredData('variants', INITIAL_VARIANTS));
        setBundles(snap.bundles || getStoredData('bundles', INITIAL_BUNDLES));
        setStockAudits(snap.stockAudits || getStoredData('stockAudit', INITIAL_STOCK_AUDITS));
        setStockMovements(snap.stockMovements || getStoredData('stockMovements', INITIAL_STOCK_MOVEMENTS));
        setStockTransfers(snap.stockTransfers || getStoredData('stockTransfers', INITIAL_STOCK_TRANSFERS));
        setWarehouses(snap.warehouses || getStoredData('warehouses', INITIAL_WAREHOUSES));
        setSuppliers(snap.suppliers || getStoredData('suppliers', INITIAL_SUPPLIERS));
        setPurchases(snap.purchases || getStoredData('purchases', INITIAL_PURCHASES));
        setSettlements(snap.settlements || getStoredData('codSettlement', INITIAL_COD_SETTLEMENTS));
        setExpenses(snap.expenses || getStoredData('expenses', INITIAL_EXPENSES));
        setReconciliations(snap.reconciliations || getStoredData('reconciliation', INITIAL_RECONCILIATION));
        setBankMfsAccounts(snap.bankMfsAccounts || getStoredData('bankMfsAccounts', []));
        setCoupons(snap.coupons || getStoredData('coupons', INITIAL_PROMO_CODES));
        setFlashSales(snap.flashSales || getStoredData('flashSales', INITIAL_FLASH_SALES));
        setGiftCards(snap.giftCards || getStoredData('giftCards', INITIAL_GIFT_CARDS));
        setLoyalty(snap.loyalty || getStoredData('loyalty', INITIAL_LOYALTY));
        setAffiliates(snap.affiliates || getStoredData('affiliates', INITIAL_AFFILIATES));
        setCampaigns(snap.campaigns || getStoredData('marketing', INITIAL_CAMPAIGNS));
        setTickets(snap.tickets || getStoredData('tickets', INITIAL_TICKETS));
        setPixels(snap.pixels || getStoredData('pixels', INITIAL_PIXELS));
        setApprovals(snap.approvals || getStoredData('approvals', INITIAL_APPROVALS));
        setAuditLogs(snap.auditLogs || getStoredData('auditLogs', INITIAL_AUDIT_LOGS));
        setWebhooks(snap.webhooks || getStoredData('apiWebhooks', INITIAL_WEBHOOKS));
        setStaff(snap.staff || getStoredData('staff', INITIAL_STAFF));
        setAttendanceRecords(snap.attendanceRecords || getStoredData('attendanceRecords', []));
        setLeaveRequests(snap.leaveRequests || getStoredData('leaveRequests', []));
        setCustomerNotes(snap.customerNotes || getStoredData('customerNotes', []));
        setCustomerGroups(snap.customerGroups || getStoredData('customerGroups', []));
        setDiscountReferences(snap.discountReferences || getStoredData('discountReferences', []));
        setSizeGuides(snap.sizeGuides || getStoredData('sizeGuides', []));
        setPromotionalBanners(snap.promotionalBanners || getStoredData('promotionalBanners', []));
        setLandingRedirects(snap.landingRedirects || getStoredData('landingRedirects', []));
        setLandingImportHistory(snap.landingImportHistory || getStoredData('landingImportHistory', []));
        setLandingAnalyticsEvents(snap.landingAnalyticsEvents || getStoredData('landingAnalyticsEvents', []));
        setLandingForms(snap.landingForms || getStoredData('landingForms', []));
        setLandingLeads(snap.landingLeads || getStoredData('landingLeads', []));
        if (snap.landingLeadSettings) setLandingLeadSettings(snap.landingLeadSettings);
        setLandingAbExperiments(snap.landingAbExperiments || getStoredData('landingAbExperiments', []));
        setMarketingAutomations(snap.marketingAutomations || getStoredData('marketingAutomations', []));
        setMarketingAudiences(snap.marketingAudiences || getStoredData('marketingAudiences', []));
        setMarketingEmailCampaigns(snap.marketingEmailCampaigns || getStoredData('marketingEmailCampaigns', []));
        setMarketingForms(snap.marketingForms || getStoredData('marketingForms', []));
        setMarketingChannels(snap.marketingChannels || getStoredData('marketingChannels', []));
        setMarketingCalendarReminders(snap.marketingCalendarReminders || getStoredData('marketingCalendarReminders', []));
        setSavedMarketingReports(snap.savedMarketingReports || getStoredData('savedMarketingReports', []));
        setChartOfAccounts(snap.chartOfAccounts || getStoredData('chartOfAccounts', []));
        setJournalEntries(snap.journalEntries || getStoredData('journalEntries', []));
        setTaxRules(snap.taxRules || getStoredData('taxRules', []));
        setTaxRecords(snap.taxRecords || getStoredData('taxRecords', []));
        setFinanceBudgets(snap.financeBudgets || getStoredData('financeBudgets', []));
        setPayrollRecords(snap.payrollRecords || getStoredData('payrollRecords', []));
        setHrVacancies(snap.hrVacancies || getStoredData('hrVacancies', []));
        setHrCandidates(snap.hrCandidates || getStoredData('hrCandidates', []));
        setHrOnboardings(snap.hrOnboardings || getStoredData('hrOnboardings', []));
        setHrTrainings(snap.hrTrainings || getStoredData('hrTrainings', []));
        setHrEmployeeDocuments(snap.hrEmployeeDocuments || getStoredData('hrEmployeeDocuments', []));
        setHrProfileRequests(snap.hrProfileRequests || getStoredData('hrProfileRequests', []));
        setHrNotices(snap.hrNotices || getStoredData('hrNotices', []));
        setHrHolidays(snap.hrHolidays || getStoredData('hrHolidays', []));
        setHrOffboardings(snap.hrOffboardings || getStoredData('hrOffboardings', []));
        setPaymentMethods(snap.paymentMethods || getStoredData('paymentMethods', []));
        setFinancialTransactions(snap.financialTransactions || getStoredData('financialTransactions', []));
        setFinanceIncomeEntries(snap.financeIncomeEntries || getStoredData('financeIncomeEntries', []));
        setFinanceCategories(snap.financeCategories || getStoredData('financeCategories', []));
        setFinancePayables(snap.financePayables || getStoredData('financePayables', []));
        setFinanceReceivables(snap.financeReceivables || getStoredData('financeReceivables', []));
        setFinanceCashMovements(snap.financeCashMovements || getStoredData('financeCashMovements', []));
        setFinanceAccountTransfers(snap.financeAccountTransfers || getStoredData('financeAccountTransfers', []));
        setFinanceReconBatches(snap.financeReconBatches || getStoredData('financeReconBatches', []));
        setFinanceAdvances(snap.financeAdvances || getStoredData('financeAdvances', []));
        setHrCustomRoles(snap.hrCustomRoles || getStoredData('hrCustomRoles', []));
        setHrPerformanceReviews(snap.hrPerformanceReviews || getStoredData('hrPerformanceReviews', []));
        setHrActivityLogs(snap.hrActivityLogs || getStoredData('hrActivityLogs', []));
        setIntegrationSyncLogs(snap.integrationSyncLogs || getStoredData('integrationSyncLogs', []));
        setBeautyConfig(snap.beautyConfig || getStoredData('beautyParlourConfig', INITIAL_BEAUTY_PARLOUR_CONFIG));
        setBeautyBranches(snap.beautyBranches || getStoredData('beautyBranches', INITIAL_BEAUTY_BRANCHES));
        setBeautyCategories(snap.beautyCategories || getStoredData('beautyServiceCategories', INITIAL_BEAUTY_CATEGORIES));
        setBeautyServices(snap.beautyServices || getStoredData('beautyServices', INITIAL_BEAUTY_SERVICES));
        setBeautyAddons(snap.beautyAddons || getStoredData('beautyAddons', INITIAL_BEAUTY_ADDONS));
        setBeautyPackages(snap.beautyPackages || getStoredData('beautyPackages', INITIAL_BEAUTY_PACKAGES));
        setBeautySpecialists(snap.beautySpecialists || getStoredData('beautySpecialists', INITIAL_BEAUTY_SPECIALISTS));
        setBeautyBookings(snap.beautyBookings || getStoredData('beautyBookings', INITIAL_BEAUTY_BOOKINGS));
        setBeautyGallery(snap.beautyGallery || getStoredData('beautyGallery', INITIAL_BEAUTY_GALLERY));
      }
      fetchServerState().then((serverData) => {
        if (serverData && !isDemoModeActive()) {
          applyServerSnapshot(serverData);
        }
      });
      addToast('success', lang === 'bn' ? 'প্রোডাকশন মোডে ফিরে আসা হয়েছে।' : 'Returned to live Production data.');
    }
  };

  const handleResetDemoData = () => {
    if (!demoMode) return;
    applyDemoDataset();
    addToast('info', lang === 'bn' ? 'ডেমো ডাটা রিসেট হয়েছে।' : 'Fresh Demo sample data reloaded.');
  };

  const bootstrapPromiseRef = useRef<Promise<void> | null>(null);
  const notifiedCheckoutDraftsRef = useRef<Set<string>>(new Set());

  // Server Session Verification & ERP Bootstrap Hydration
  useEffect(() => {
    let mounted = true;
    const bootstrapServer = async () => {
      let sessionUser = null;
      let setupReq = false;
      let passwordProt = false;
      try {
        const status = await fetchSessionStatus();
        sessionUser = status.user;
        setupReq = status.setupRequired;
        passwordProt = Boolean(status.passwordProtectionEnabled);
      } catch {
        sessionUser = null;
      }
      if (!mounted) return;
      setAuthSetupRequired(setupReq);
      setPasswordProtectionEnabled(passwordProt);
      if (!sessionUser) {
        sessionStorage.removeItem('alvina_logged_in');
        sessionStorage.removeItem('alvina_active_user');
        sessionStorage.removeItem('alvina_staff_granted_perms');
        setIsLoggedIn(false);
        setIsCheckingAuth(false);
        return;
      }

      const mappedUser: ActiveSessionUser = {
        id: String(sessionUser.id),
        name: sessionUser.name,
        account: sessionUser.email,
        role: sessionUser.role,
        allowedPageIds: sessionUser.allowedPageIds,
        grantedPermissions: sessionUser.grantedPermissions,
      };
      sessionStorage.setItem('alvina_logged_in', 'yes');
      sessionStorage.setItem('alvina_active_user', JSON.stringify(mappedUser));
      setActiveUser(mappedUser);
      setIsLoggedIn(true);
      setIsCheckingAuth(false);

      const serverData = await fetchServerState();
      if (!mounted) return;
      if (isDemoModeActive()) {
        if (serverData) {
          prodSnapshotRef.current = { ...serverData };
        }
        applyDemoDataset();
        return;
      }
      const needsFullSeed = !serverData || !Array.isArray(serverData.products) || serverData.products.length === 0;
      const missingConfig = !serverData?.config?.user;
      const missingStaff = !Array.isArray(serverData?.staff) || serverData.staff.length === 0;

      if (!needsFullSeed) {
        applyServerSnapshot(serverData);
        if (missingConfig || missingStaff) {
          await seedServerStateIfEmpty({
            ...(missingConfig ? { config } : {}),
            ...(missingStaff ? { staff } : {}),
          });
        }
      } else {
        await seedServerStateIfEmpty({
          products,
          orders,
          customers,
          staff,
          config,
          landings,
          exchanges,
          coupons,
          flashSales,
          giftCards,
          loyalty,
          affiliates,
          customerReviews,
          homepageSections,
          referralConfig,
          referrers,
          referralRewards,
          shopLookConfig,
          websiteCollections,
          membershipTiers,
          loyaltyRules,
          offerCampaigns,
          deliveryConfig,
          paymentConfig,
          productDisplayConfig,
          affiliateConfig,
          bankMfsAccounts,
          websiteNotificationSettings,
          beautyParlourConfig: beautyConfig,
          beautyBranches,
          beautyServiceCategories: beautyCategories,
          beautyServices,
          beautyAddons,
          beautyPackages,
          beautySpecialists,
          beautyBookings,
          beautyGallery,
        });
      }
    };
    bootstrapPromiseRef.current = bootstrapServer();

    const unsubCms = subscribeWebsiteCms((nextCms) => {
      if (!isDemoModeActive()) {
        syncWebsiteCmsToServer(nextCms, config.user, activeRole);
      }
    });

    return () => {
      mounted = false;
      unsubCms();
    };
  }, []);

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === '/') {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Supabase Live Synchronization
  useEffect(() => {
    const cfg = getSupabaseConfig();
    if (!cfg.isConfigured || isDemoModeActive()) return;

    let isMounted = true;

    const loadLiveDb = async () => {
      if (isDemoModeActive()) return;
      try {
        const [prodRes, liveOrders, liveStores] = await Promise.all([
          fetchProducts(),
          fetchOrdersFromSupabase(),
          fetchStoresFromSupabase(),
        ]);

        if (!isMounted || isDemoModeActive()) return;

        if (prodRes.success && prodRes.data) {
          setProducts(prodRes.data);
          persistIfReal('products', prodRes.data);
        }
        if (liveOrders && liveOrders.length > 0) {
          setOrders(liveOrders);
          persistIfReal('orders', liveOrders);
        }
        if (liveStores && liveStores.length > 0) {
          setStores(liveStores);
        }
      } catch (err: any) {
        console.warn('Supabase initial fetch notice:', err?.message || err);
      }
    };

    loadLiveDb();

    // Subscribe to realtime orders
    const unsubOrders = subscribeToOrders((order, eventType) => {
      if (!isMounted || isDemoModeActive()) return;
      if (eventType === 'INSERT') {
        const currentLang: Language = localStorage.getItem('alvina_lang') === 'bn' ? 'bn' : 'en';
        addToast('success', getToastMessage('storefront_order_placed', currentLang, { id: order.id }));
        notificationService.addNotification({
          title: currentLang === 'bn' ? `নতুন অর্ডার #${order.id}` : `New Order #${order.id}`,
          message:
            currentLang === 'bn'
              ? `${order.customer} ৳${order.total} টাকার অর্ডার প্লেস করেছেন।`
              : `${order.customer} placed an order for ৳${order.total}.`,
          module: 'orders',
          severity: 'success',
        });
        setOrders((prev) => {
          if (prev.some((o) => o.id === order.id)) return prev;
          const next = [order, ...prev];
          persistIfReal('orders', next);
          return next;
        });
      } else if (eventType === 'UPDATE') {
        setOrders((prev) => {
          const next = prev.map((o) => (o.id === order.id ? order : o));
          persistIfReal('orders', next);
          return next;
        });
      }
    });

    // Subscribe to realtime products
    const unsubProducts = subscribeToProducts((prod, eventType) => {
      if (!isMounted || isDemoModeActive()) return;
      if (eventType === 'INSERT' || eventType === 'UPDATE') {
        setProducts((prev) => {
          const exists = prev.some((p) => p.id === prod.id);
          const next = exists ? prev.map((p) => (p.id === prod.id ? prod : p)) : [prod, ...prev];
          persistIfReal('products', next);
          return next;
        });
      }
    });

    return () => {
      isMounted = false;
      unsubOrders();
      unsubProducts();
    };
  }, [demoMode]);

  // Live 2.5s polling for storefront incomplete checkouts & cart activity across tabs/devices
  useEffect(() => {
    if (!isLoggedIn || demoMode) return;
    let active = true;
    const poll = async () => {
      if (!active || isDemoModeActive()) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      const liveSessions = await fetchLiveGuestCartSessions();
      if (!active || !Array.isArray(liveSessions)) return;
      setGuestCartSessions((prev) => {
        const prevSig = prev
          .slice(0, 20)
          .map((s) => `${s.sessionId}:${s.updatedAt || s.timestamp}:${s.customerPhone || ''}:${s.customerAddress || ''}:${s.cartStatus || ''}`)
          .join('|');
        const nextSig = liveSessions
          .slice(0, 20)
          .map((s) => `${s.sessionId}:${s.updatedAt || s.timestamp}:${s.customerPhone || ''}:${s.customerAddress || ''}:${s.cartStatus || ''}`)
          .join('|');
        if (prev.length === liveSessions.length && prevSig === nextSig) return prev;
        setStoredData('guestCartSessions', liveSessions);
        return liveSessions;
      });
    };
    const timer = window.setInterval(poll, 2500);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isLoggedIn, demoMode]);

  // Product Handlers (RBAC + Multi-target Server Sync + Store Stamping + Low-stock Alert)
  const handleSaveProduct = async (product: Product): Promise<{ success: boolean; error?: string }> => {
    const existingIds = new Set(products.map((p) => p.id));
    const isEdit = existingIds.has(product.id);
    const hasGranularProductPerm = permissionService.hasPermission(activeRole, 'products.manage', activeUser.grantedPermissions);
    const requiredAction = isEdit ? 'edit' : 'create';

    if (!hasGranularProductPerm && !permissionService.canPerformAction(activeRole, requiredAction)) {
      const msg = getToastMessage('product_perm_denied', lang, { role: activeRole });
      addToast('error', msg);
      return { success: false, error: msg };
    }

    const stampedProduct: Product = {
      ...product,
      storeId: product.storeId || currentStoreId,
    };

    let next: Product[];
    if (isEdit) {
      next = products.map((p) => (p.id === stampedProduct.id ? stampedProduct : p));
      addToast('success', getToastMessage('product_updated', lang, { name: stampedProduct.name }));
    } else {
      next = [stampedProduct, ...products];
      addToast('success', getToastMessage('product_created', lang, { name: stampedProduct.name }));
    }
    setProducts(next);
    persistIfReal('products', next);

    if (stampedProduct.stock <= 5) {
      addToast('warning', getToastMessage('low_stock_warning', lang, { name: stampedProduct.name, stock: stampedProduct.stock }));
      notificationService.addNotification({
        title: `Low Stock Warning: ${stampedProduct.name}`,
        message: `Current stock is ${stampedProduct.stock} units (Code: ${stampedProduct.sku}).`,
        module: 'stock',
        severity: stampedProduct.stock === 0 ? 'critical' : 'warning',
      });
    }

    auditService.logEvent({
      entityType: 'product',
      entityId: String(stampedProduct.id),
      action: isEdit ? 'UPDATE' : 'CREATE',
      changedBy: { userId: activeUser.account, userName: activeUser.name, role: activeRole },
      details: `${stampedProduct.name} (Code: ${stampedProduct.sku}) Price: ৳${stampedProduct.price}, Stock: ${stampedProduct.stock}`,
    });

    // Sync to Express Server DB
    syncProductSaveToServer(stampedProduct, activeUser.name, activeRole).then((res) => {
      if (res.ok && res.product && !isDemoModeActive()) {
        setProducts((prev) => {
          const synced = prev.map((p) => (p.id === stampedProduct.id ? res.product! : p));
          persistIfReal('products', synced);
          return synced;
        });
      }
    });

    // Sync to Supabase in background if configured
    const cfg = getSupabaseConfig();
    if (cfg.isConfigured && !isDemoModeActive()) {
      try {
        await saveProduct(stampedProduct, currentStoreId, existingIds);
      } catch (err: any) {
        console.warn('Supabase product background save notice:', err?.message || err);
      }
    }

    return { success: true };
  };

  const handleDeleteProduct = async (id: number): Promise<{ success: boolean; error?: string }> => {
    if (!permissionService.canPerformAction(activeRole, 'delete')) {
      const msg = getToastMessage('product_perm_denied', lang, { role: activeRole });
      addToast('error', msg);
      return { success: false, error: msg };
    }

    const target = products.find((p) => p.id === id);
    const next = products.filter((p) => p.id !== id);
    setProducts(next);
    persistIfReal('products', next);
    addToast('info', getToastMessage('product_deleted', lang));

    auditService.logEvent({
      entityType: 'product',
      entityId: String(id),
      action: 'DELETE',
      changedBy: { userId: config.user, userName: config.user, role: activeRole },
      details: target ? `${target.name} deleted` : `Product #${id} deleted`,
    });

    syncProductDeleteToServer(id, config.user, activeRole);

    const cfg = getSupabaseConfig();
    if (cfg.isConfigured && !isDemoModeActive()) {
      try {
        await deleteProduct(id);
      } catch (err: any) {
        console.warn('Supabase product delete notice:', err?.message || err);
      }
    }

    return { success: true };
  };

  // Order Handlers (Atomic Transaction: Store Stamp + Sequential ID + Stock Deduction + Delivered Lock + Server Sync)
  const handleSaveOrder = (rawSavedWithFlag: Order) => {
    const { _syncedOnServer, ...rawSaved } = rawSavedWithFlag as Order & { _syncedOnServer?: boolean };
    const exists = orders.some((o) => o.id === rawSaved.id);
    const existingOrder = exists ? orders.find((o) => o.id === rawSaved.id) : null;
    if (
      existingOrder?.status === 'Delivered' &&
      !permissionService.hasPermission(activeRole, 'orders.edit_delivered', activeUser.grantedPermissions)
    ) {
      addToast('error', getToastMessage('order_delivered_locked', lang));
      return;
    }
    if (
      !permissionService.canPerformAction(activeRole, exists ? 'edit' : 'create') &&
      !permissionService.hasPermission(activeRole, 'orders.approve', activeUser.grantedPermissions)
    ) {
      addToast('error', getToastMessage('order_perm_denied', lang, { role: activeRole }));
      return;
    }

    const saved: Order = {
      ...rawSaved,
      storeId: rawSaved.storeId || currentStoreId,
      enteredBy: rawSaved.enteredBy || activeUser.name,
    };

    let nextOrders: Order[];
    if (exists) {
      nextOrders = orders.map((o) => (o.id === saved.id ? saved : o));
      addToast('success', getToastMessage('order_updated', lang, { id: saved.orderNumber || saved.id }));
    } else {
      nextOrders = [saved, ...orders];
      addToast('success', getToastMessage('order_created', lang, { id: saved.orderNumber || saved.id }));

      // Deduct inventory stock atomically for new orders
      const nextProducts = products.map((p) => {
        const orderedQty = (saved.items || [])
          .filter((it) => Number(it.productId) === Number(p.id))
          .reduce((sum, it) => sum + Number(it.qty || 1), 0);
        if (orderedQty > 0) {
          const updatedStock = Math.max(0, Number(p.stock) - orderedQty);
          return { ...p, stock: updatedStock };
        }
        return p;
      });
      setProducts(nextProducts);
      persistIfReal('products', nextProducts);

      // Upsert CRM customer atomically
      const existingCust = customers.find((c) => c.phone === saved.phone);
      const nextCustomers: CrmCustomer[] = existingCust
        ? customers.map((c) =>
            c.phone === saved.phone
              ? {
                  ...c,
                  name: saved.customer || c.name,
                  address: saved.address || c.address,
                  totalOrders: (c.totalOrders || 0) + 1,
                  totalSpent: (c.totalSpent || 0) + Number(saved.total || 0),
                }
              : c
          )
        : [
            {
              id: Date.now(),
              name: saved.customer,
              phone: saved.phone,
              email: saved.email || '',
              address: saved.address,
              totalOrders: 1,
              deliveredCount: saved.status === 'Delivered' ? 1 : 0,
              cancelledCount: 0,
              totalSpent: Number(saved.total || 0),
              fraudRiskScore: 'Safe',
              tags: [saved.source || 'Order'],
              isBlacklisted: false,
            },
            ...customers,
          ];
      setCustomers(nextCustomers);
      persistIfReal('crm', nextCustomers);

      const isWebsiteOrder = saved.source === 'Website' || saved.channelType === 'Website';
      notificationService.addNotification({
        title: lang === 'bn' ? `নতুন ${isWebsiteOrder ? 'ওয়েবসাইট ' : ''}অর্ডার #${saved.orderNumber || saved.id}` : `New ${isWebsiteOrder ? 'Website ' : ''}Order #${saved.orderNumber || saved.id}`,
        message: `${saved.customer} (${saved.source || 'Website'}) — ৳${saved.total}`,
        module: 'orders',
        severity: 'success',
        actionUrl: isWebsiteOrder ? 'website_orders' : 'all_orders',
      });
      if (isWebsiteOrder) {
        sounds.playWebsiteOrderSound();
      }
    }
    setOrders(nextOrders);
    persistIfReal('orders', nextOrders);

    auditService.logEvent({
      entityType: 'order',
      entityId: String(saved.id),
      action: exists ? 'UPDATE' : 'CREATE',
      changedBy: { userId: activeUser.account, userName: activeUser.name, role: activeRole },
      details: `${saved.customer} (৳${saved.total}) Status: ${saved.status}`,
    });

    // Persistent backend multi-record transaction (skip if storefront checkout already committed to Laravel)
    if (!_syncedOnServer) {
      syncOrderTransactionToServer(saved, activeUser.name, activeRole).then((res) => {
        if (isDemoModeActive()) return;
        if (res.ok && res.order) {
          setOrders((prev) => {
            const updated = prev.map((o) => (o.id === saved.id ? res.order! : o));
            persistIfReal('orders', updated);
            return updated;
          });
        }
        if (res.ok && res.updatedProducts) {
          setProducts(res.updatedProducts);
          persistIfReal('products', res.updatedProducts);
        }
        if (res.ok && res.registeredCustomers) {
          setRegisteredCustomers(res.registeredCustomers);
          persistIfReal('registeredCustomers', res.registeredCustomers);
        }
        if (res.ok && res.affiliateCommissions) {
          setAffiliateCommissions(res.affiliateCommissions);
          persistIfReal('affiliateCommissions', res.affiliateCommissions);
        }
        if (res.ok && res.coupons) {
          setCoupons(res.coupons);
          persistIfReal('coupons', res.coupons);
        }
      });
    }
  };

  const handleCompletePosSale = (rawSaved: Order, _tx?: PosTransaction) => {
    const saved: Order = {
      ...rawSaved,
      storeId: rawSaved.storeId || currentStoreId,
      enteredBy: rawSaved.enteredBy || activeUser.name,
    };
    const nextOrders = [saved, ...orders];
    setOrders(nextOrders);
    persistIfReal('orders', nextOrders);
    addToast('success', getToastMessage('order_created', lang, { id: saved.orderNumber || saved.id }));

    const nextProducts = products.map((p) => {
      const orderedQty = (saved.items || [])
        .filter((it) => Number(it.productId) === Number(p.id))
        .reduce((sum, it) => sum + Number(it.qty || 1), 0);
      return orderedQty > 0 ? { ...p, stock: Math.max(0, Number(p.stock) - orderedQty) } : p;
    });
    setProducts(nextProducts);
    persistIfReal('products', nextProducts);

    if (saved.phone && saved.phone !== '01700000000') {
      const existingCust = customers.find((c) => c.phone === saved.phone);
      const nextCustomers: CrmCustomer[] = existingCust
        ? customers.map((c) =>
            c.phone === saved.phone
              ? {
                  ...c,
                  name: saved.customer || c.name,
                  totalOrders: (c.totalOrders || 0) + 1,
                  totalSpent: (c.totalSpent || 0) + Number(saved.total || 0),
                }
              : c
          )
        : [
            {
              id: Date.now(),
              name: saved.customer,
              phone: saved.phone,
              email: saved.email || '',
              address: saved.address,
              totalOrders: 1,
              deliveredCount: 1,
              cancelledCount: 0,
              totalSpent: Number(saved.total || 0),
              fraudRiskScore: 'Safe',
              tags: ['Showroom POS'],
              isBlacklisted: false,
            },
            ...customers,
          ];
      setCustomers(nextCustomers);
      persistIfReal('crm', nextCustomers);
    }

    auditService.logEvent({
      entityType: 'order',
      entityId: String(saved.id),
      action: 'CREATE',
      changedBy: { userId: activeUser.account, userName: activeUser.name, role: activeRole },
      details: `POS Counter Sale ${saved.invoiceNo || saved.id} (৳${saved.total})`,
    });

    if (isDemoModeActive()) return;

    const allHaveProductId =
      (saved.items || []).length > 0 &&
      (saved.items || []).every((it) => Number(it.productId || 0) > 0);

    if (allHaveProductId) {
      const numericStoreId = Number(saved.storeId);
      syncPosSaleToServer({
        store_id: Number.isFinite(numericStoreId) && numericStoreId > 0 ? numericStoreId : null,
        customer_name: saved.customer,
        customer_phone: saved.phone,
        payment_method: saved.paymentMethod || 'Cash',
        discount: Number(saved.discount || 0),
        tax_amount: 0,
        paid_amount: Number(saved.advance || saved.total || 0),
        items: (saved.items || []).map((it) => ({
          product_id: Number(it.productId),
          quantity: Math.max(1, Number(it.qty || 1)),
          size: it.size || 'Std',
          unit_price: Number(it.price || 0),
        })),
      }).then((res) => {
        if (!res.ok) {
          syncOrderTransactionToServer(saved, activeUser.name, activeRole);
          return;
        }
        if (Array.isArray(res.products)) {
          setProducts(res.products);
          persistIfReal('products', res.products);
        }
        if (res.sale?.invoice_no) {
          setOrders((prev) => {
            const updated = prev.map((o) =>
              o.id === saved.id
                ? { ...o, orderNumber: res.sale.invoice_no, invoiceNo: res.sale.invoice_no }
                : o
            );
            persistIfReal('orders', updated);
            return updated;
          });
        }
      });
    } else {
      syncOrderTransactionToServer(saved, activeUser.name, activeRole);
    }
  };

  const handleUpdateOrderStatus = (orderId: number, nextStatus: string, reason?: string) => {
    const existing = orders.find((o) => o.id === orderId);
    if (!existing) return;

    const validation = validateOrderTransition(
      existing.status,
      nextStatus,
      activeRole,
      activeUser.grantedPermissions || [],
      reason
    );
    if (!validation.valid) {
      addToast('error', validation.message);
      return;
    }

    const canonicalFrom = normalizeOrderStatus(existing.status);
    const canonicalTo = normalizeOrderStatus(nextStatus);
    const savedStatus = nextStatus as Order['status'];
    const nowIso = new Date().toISOString();
    const historyEntry = {
      id: `HIST-${Date.now()}`,
      fromStatus: existing.status,
      toStatus: savedStatus,
      changedBy: activeUser.name,
      changedByRole: activeRole,
      reason: reason?.trim() || undefined,
      timestamp: nowIso,
    };
    const updatedOrder: Order = {
      ...existing,
      status: savedStatus,
      previousStatus: existing.status,
      updatedAt: nowIso,
      statusHistory: [...(existing.statusHistory || []), historyEntry],
    };
    const nextOrders = orders.map((o) => (o.id === orderId ? updatedOrder : o));
    setOrders(nextOrders);
    persistIfReal('orders', nextOrders);

    const restoringStatuses = ['Cancelled', 'Returned'];
    const wasRestoring = restoringStatuses.includes(canonicalTo) && !restoringStatuses.includes(canonicalFrom);
    if (wasRestoring) {
      const nextProducts = products.map((p) => {
        const restoreQty = (existing.items || [])
          .filter((it) => Number(it.productId) === Number(p.id))
          .reduce((sum, it) => sum + Number(it.qty || 1), 0);
        return restoreQty > 0 ? { ...p, stock: Number(p.stock) + restoreQty } : p;
      });
      setProducts(nextProducts);
      persistIfReal('products', nextProducts);
    }

    auditService.logEvent({
      entityType: 'order',
      entityId: String(orderId),
      action: 'STATUS_CHANGE',
      changedBy: { userId: activeUser.account, userName: activeUser.name, role: activeRole },
      details: `Status: ${existing.status} → ${savedStatus}${reason ? ` | Reason: ${reason}` : ''}`,
    });

    notificationService.addNotification({
      title: lang === 'bn' ? `অর্ডার #${orderId} স্ট্যাটাস আপডেট` : `Order #${orderId} Status Updated`,
      message: `${existing.status} → ${savedStatus}`,
      module: 'orders',
      severity: restoringStatuses.includes(canonicalTo) || canonicalTo === 'Lost' ? 'warning' : 'info',
    });

    addToast('success', getToastMessage('order_status_updated', lang, { id: orderId, status: savedStatus }));

    syncOrderStatusToServer(orderId, savedStatus, activeUser.name, activeRole, reason).then((res) => {
      if (isDemoModeActive()) return;
      if (res.ok && res.updatedProducts) {
        setProducts(res.updatedProducts);
        persistIfReal('products', res.updatedProducts);
      }
      if (res.ok && res.affiliateCommissions) {
        setAffiliateCommissions(res.affiliateCommissions);
        persistIfReal('affiliateCommissions', res.affiliateCommissions);
      }
    });
  };

  const handleDeleteOrder = (id: number) => {
    const target = orders.find((o) => o.id === id);
    if (
      target?.status === 'Delivered' &&
      !permissionService.hasPermission(activeRole, 'orders.edit_delivered', activeUser.grantedPermissions)
    ) {
      addToast('error', getToastMessage('order_delivered_locked', lang));
      return;
    }
    if (
      !permissionService.canPerformAction(activeRole, 'delete') &&
      !permissionService.hasPermission(activeRole, 'orders.delete', activeUser.grantedPermissions)
    ) {
      addToast('error', getToastMessage('order_perm_denied', lang, { role: activeRole }));
      return;
    }
    const nowIso = new Date().toISOString();
    const next = orders.map((o) => (o.id === id ? { ...o, deletedAt: nowIso, deletedBy: activeUser.name } : o));
    setOrders(next);
    persistIfReal('orders', next);
    syncOrderSoftDeleteToServer(id, activeUser.name, activeRole);
    auditService.logEvent({
      entityType: 'order',
      entityId: String(id),
      action: 'DELETE',
      changedBy: { userId: activeUser.account, userName: activeUser.name, role: activeRole },
      details: `Order #${id} moved to Deleted Orders`,
    });
    addToast('info', getToastMessage('order_deleted_trash', lang, { id }));
  };

  const handleRestoreOrder = (id: number) => {
    if (
      !permissionService.canPerformAction(activeRole, 'edit') &&
      !permissionService.hasPermission(activeRole, 'orders.restore', activeUser.grantedPermissions)
    ) {
      addToast('error', getToastMessage('order_perm_denied', lang, { role: activeRole }));
      return;
    }
    const next = orders.map((o) => {
      if (o.id !== id) return o;
      const copy = { ...o };
      delete copy.deletedAt;
      delete copy.deletedBy;
      return copy;
    });
    setOrders(next);
    persistIfReal('orders', next);
    syncOrderRestoreToServer(id, activeUser.name, activeRole);
    auditService.logEvent({
      entityType: 'order',
      entityId: String(id),
      action: 'UPDATE',
      changedBy: { userId: activeUser.account, userName: activeUser.name, role: activeRole },
      details: `Order #${id} restored from Deleted Orders`,
    });
    addToast('success', getToastMessage('order_restored', lang, { id }));
  };

  const handlePermanentDeleteOrder = async (id: number) => {
    const canPermDelete =
      activeRole === 'Super Admin' ||
      permissionService.hasPermission(activeRole, 'orders.permanent_delete', activeUser.grantedPermissions);
    if (!canPermDelete) {
      addToast('error', getToastMessage('order_delivered_locked', lang));
      return;
    }
    const res = await syncOrderPurgeToServer(id, activeUser.name, activeRole);
    if (!res.ok && res.error) {
      addToast('error', res.error);
      return;
    }
    const next = orders.filter((o) => o.id !== id);
    setOrders(next);
    persistIfReal('orders', next);
    auditService.logEvent({
      entityType: 'order',
      entityId: String(id),
      action: 'DELETE',
      changedBy: { userId: activeUser.account, userName: activeUser.name, role: activeRole },
      details: `Order #${id} permanently purged`,
    });
    addToast('info', getToastMessage('order_purged', lang, { id }));
  };

  // Staff Handlers
  const handleSaveStaff = (member: StaffMember) => {
    const exists = staff.some((s) => s.id === member.id);
    const next = exists ? staff.map((s) => (s.id === member.id ? member : s)) : [member, ...staff];
    setStaff(next);
    persistIfReal('staff', next);
    if (!isDemoModeActive()) {
      void saveStaffMemberOnServer(member).then((res) => {
        if (res.ok && Array.isArray(res.staff)) {
          setStaff(res.staff);
          persistIfReal('staff', res.staff);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to save staff member.');
        }
      });
    }
    addToast('success', getToastMessage('staff_saved', lang, { name: member.name }));
  };

  const handleDeleteStaff = (id: number) => {
    const target = staff.find((s) => s.id === id);
    if (target?.role === 'Super Admin') {
      addToast('error', getToastMessage('staff_superadmin_locked', lang));
      return;
    }
    const next = staff.filter((s) => s.id !== id);
    setStaff(next);
    persistIfReal('staff', next);
    if (!isDemoModeActive()) {
      void deleteStaffMemberOnServer(id).then((res) => {
        if (res.ok && Array.isArray(res.staff)) {
          setStaff(res.staff);
          persistIfReal('staff', res.staff);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to delete staff member.');
        }
      });
    }
    addToast('info', getToastMessage('staff_deleted', lang));
  };

  const handleStaffStatusTransition = async (payload: {
    staffIds: number[];
    targetStatus: 'Active' | 'Inactive';
    reason: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (isDemoModeActive()) {
      const now = new Date().toISOString();
      const idSet = new Set(payload.staffIds.map((x) => Number(x)));
      const isActivating = payload.targetStatus === 'Active';
      const newLogs: HrActivityLog[] = [];
      const nextStaff = staff.map((s) => {
        if (!idSet.has(Number(s.id))) return s;
        newLogs.push({
          id: `HRLOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: now,
          actorName: activeUser.name || config.user,
          actorRole: activeRole,
          targetStaffId: Number(s.id),
          targetStaffName: s.name,
          actionType: isActivating ? 'Staff Reactivated' : 'Staff Deactivated',
          details: `${s.name} marked ${payload.targetStatus}${payload.reason ? ` (${payload.reason})` : ''}`,
          reason: payload.reason || undefined,
        });
        return {
          ...s,
          status: payload.targetStatus,
          isActiveStatus: isActivating,
          deactivationReason: isActivating ? undefined : payload.reason || 'Administrative action',
          deactivatedBy: isActivating ? s.deactivatedBy : activeUser.name,
          deactivatedAt: isActivating ? s.deactivatedAt : now,
          activatedBy: isActivating ? activeUser.name : s.activatedBy,
          activatedAt: isActivating ? now : s.activatedAt,
          updatedAt: now,
        };
      });
      setStaff(nextStaff);
      setHrActivityLogs((prev) => [...newLogs, ...prev].slice(0, 500));
      addToast('success', `Staff status updated to ${payload.targetStatus} (Demo Mode).`);
      if (!isActivating && idSet.has(Number(activeUser.id))) {
        handleLogout();
      }
      return { ok: true };
    }

    const res = await updateStaffStatusOnServer(payload);
    if (!res.ok) {
      addToast('error', res.error || 'Failed to update staff status.');
      return { ok: false, error: res.error };
    }
    if (Array.isArray(res.staff)) {
      setStaff(res.staff);
      persistIfReal('staff', res.staff);
      const currentTarget = res.staff.find(
        (s) =>
          String(s.id) === String(activeUser.id) ||
          (activeUser.account && s.email?.toLowerCase() === activeUser.account.toLowerCase())
      );
      if (currentTarget && String(currentTarget.status).toLowerCase() === 'inactive') {
        handleLogout();
      }
    }
    if (Array.isArray(res.hrActivityLogs)) {
      setHrActivityLogs(res.hrActivityLogs);
      persistIfReal('hrActivityLogs', res.hrActivityLogs);
    }
    addToast('success', `Staff updated to ${payload.targetStatus}.`);
    return { ok: true };
  };

  const handleResetStaffPassword = async (payload: {
    staffId: number;
    newPassword: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (isDemoModeActive()) {
      const target = staff.find((s) => Number(s.id) === Number(payload.staffId));
      const logEntry: HrActivityLog = {
        id: `HRLOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorName: activeUser.name || config.user,
        actorRole: activeRole,
        targetStaffId: Number(payload.staffId),
        targetStaffName: target?.name || `Staff #${payload.staffId}`,
        actionType: 'Password Reset',
        details: `Password reset performed for ${target?.name || payload.staffId}`,
      };
      setHrActivityLogs((prev) => [logEntry, ...prev].slice(0, 500));
      addToast('success', 'Staff password reset simulated in Demo Mode.');
      return { ok: true };
    }

    const res = await resetStaffPasswordOnServer(payload);
    if (!res.ok) {
      addToast('error', res.error || 'Failed to reset staff password.');
      return { ok: false, error: res.error };
    }
    if (Array.isArray(res.hrActivityLogs)) {
      setHrActivityLogs(res.hrActivityLogs);
      persistIfReal('hrActivityLogs', res.hrActivityLogs);
    }
    addToast('success', 'Staff password updated securely.');
    return { ok: true };
  };

  // Extended Two-Way Exchange, Receiving Lock & Inspection Handlers
  const handleSaveExchange = async (ex: ExchangeRecord, replacementOrder?: Order | null) => {
    const exists = exchanges.some((e) => e.id === ex.id);
    const optimistic = exists ? exchanges.map((e) => (e.id === ex.id ? ex : e)) : [ex, ...exchanges];
    setExchanges(optimistic);
    persistIfReal('exchanges', optimistic);

    const res = await syncExchangeSaveToServer(ex, replacementOrder || null, activeUser.name, activeRole);
    if (!res.ok) {
      addToast('error', res.error || getToastMessage('exchange_save_failed', lang));
      return;
    }
    if (!isDemoModeActive()) {
      if (res.exchange) {
        const synced = exchanges.some((e) => e.id === res.exchange!.id)
          ? exchanges.map((e) => (e.id === res.exchange!.id ? res.exchange! : e))
          : [res.exchange, ...exchanges];
        setExchanges(synced);
        persistIfReal('exchanges', synced);
      }
      if (res.orders) {
        setOrders(res.orders);
        persistIfReal('orders', res.orders);
      }
      if (res.products) {
        setProducts(res.products);
        persistIfReal('products', res.products);
      }
      if (res.inspections) {
        setInspections(res.inspections);
        persistIfReal('exchangeInspections', res.inspections);
      }
    }
    auditService.logEvent({
      entityType: 'order',
      entityId: String(ex.orderId),
      action: exists ? 'UPDATE' : 'CREATE',
      changedBy: { userId: activeUser.account, userName: activeUser.name, role: activeRole },
      details: `Two-Way Exchange ${ex.exchangeNumber || `#${ex.id}`} (${ex.twoWayStatus || ex.status})`,
    });
  };

  const handleUpdateExchangeStatus = async (exchangeId: number, twoWayStatus: string): Promise<{ ok: boolean; error?: string }> => {
    if (isDemoModeActive()) {
      const next = exchanges.map((e) => (e.id === exchangeId ? { ...e, twoWayStatus: twoWayStatus as any } : e));
      setExchanges(next);
      addToast('success', getToastMessage('exchange_status_updated', lang, { status: twoWayStatus }));
      return { ok: true };
    }
    const res = await syncExchangeStatusToServer(exchangeId, twoWayStatus, activeUser.name, activeRole);
    if (!res.ok) {
      addToast('error', res.error || getToastMessage('exchange_status_locked', lang));
      return { ok: false, error: res.error };
    }
    if (res.exchange) {
      const next = exchanges.map((e) => (e.id === res.exchange!.id ? res.exchange! : e));
      setExchanges(next);
      persistIfReal('exchanges', next);
    }
    addToast('success', getToastMessage('exchange_status_updated', lang, { status: twoWayStatus }));
    return { ok: true };
  };

  const handleReceiveAcceptExchange = async (exchangeId: number, receivingCheck: ExchangeReceivingCheck): Promise<{ ok: boolean; error?: string }> => {
    if (isDemoModeActive()) {
      const next = exchanges.map((e) =>
        e.id === exchangeId ? { ...e, receivingCheck, twoWayStatus: 'Received Accepted' as const } : e
      );
      setExchanges(next);
      addToast('success', 'Original product verified in Demo Mode.');
      return { ok: true };
    }
    const res = await syncExchangeReceiveAcceptToServer(exchangeId, receivingCheck, activeUser.name, activeRole);
    if (!res.ok) {
      addToast('error', res.error || getToastMessage('exchange_receive_failed', lang));
      return { ok: false, error: res.error };
    }
    if (res.exchange) {
      const next = exchanges.map((e) => (e.id === res.exchange!.id ? res.exchange! : e));
      setExchanges(next);
      persistIfReal('exchanges', next);
    }
    if (res.orders) {
      setOrders(res.orders);
      persistIfReal('orders', res.orders);
    }
    addToast(
      'success',
      lang === 'bn'
        ? 'রিটার্নকৃত মূল পণ্য গ্রহণ ও যাচাই সম্পন্ন — ডেলিভারি লক আনলক হয়েছে।'
        : 'Original product accepted & verified — delivery status lock unlocked.'
    );
    return { ok: true };
  };

  const handleInspectReturnedProduct = async (payload: {
    inspectionId: string;
    condition: ReturnedInspectionRecord['condition'];
    approveStockReentry: boolean;
    productId?: number | null;
    note?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (isDemoModeActive()) {
      const nextInsp = inspections.map((ins) =>
        ins.id === payload.inspectionId
          ? { ...ins, condition: payload.condition, approveStockReentry: payload.approveStockReentry, inspectionStatus: 'Completed' as const }
          : ins
      );
      setInspections(nextInsp);
      addToast('success', 'Demo inspection recorded.');
      return { ok: true };
    }
    const res = await syncExchangeInspectToServer(payload, activeUser.name, activeRole);
    if (!res.ok) {
      addToast('error', res.error || getToastMessage('exchange_inspection_failed', lang));
      return { ok: false, error: res.error };
    }
    if (res.inspection) {
      const nextInsp = inspections.map((ins) => (ins.id === res.inspection!.id ? res.inspection! : ins));
      setInspections(nextInsp);
      persistIfReal('exchangeInspections', nextInsp);
    }
    if (res.products) {
      setProducts(res.products);
      persistIfReal('products', res.products);
    }
    if (res.exchanges) {
      setExchanges(res.exchanges);
      persistIfReal('exchanges', res.exchanges);
    }
    addToast(
      'success',
      payload.approveStockReentry && payload.condition === 'Good / Resellable'
        ? (lang === 'bn' ? 'ইনস্পেকশন সম্পন্ন ও সেলযোগ্য স্টকে যুক্ত হয়েছে।' : 'Inspection passed & stock re-entered into Available Inventory.')
        : (lang === 'bn' ? `ইনস্পেকশন সম্পন্ন (${payload.condition}) — মূল স্টকে যোগ করা হয়নি।` : `Inspection logged as "${payload.condition}" (kept out of sellable stock).`)
    );
    return { ok: true };
  };

  const handleSaveExchangePolicy = async (policy: ExchangePolicyConfig): Promise<{ ok: boolean; error?: string }> => {
    const res = await syncExchangePolicyToServer(policy, activeUser.name, activeRole);
    if (!res.ok) {
      addToast('error', res.error || getToastMessage('exchange_policy_failed', lang));
      return { ok: false, error: res.error };
    }
    const nextCfg: SystemConfig = {
      ...config,
      exchangePolicy: res.exchangePolicy || policy,
      exchangePolicyAudits: res.exchangePolicyAudits || config.exchangePolicyAudits,
    };
    setConfig(nextCfg);
    persistIfReal('config', nextCfg);
    addToast('success', getToastMessage('exchange_policy_saved', lang));
    return { ok: true };
  };

  const handleSaveLandingTemplate = async (template: CustomLandingTemplate) => {
    const next = customLandingTemplates.some((t) => t.id === template.id)
      ? customLandingTemplates.map((t) => (t.id === template.id ? template : t))
      : [template, ...customLandingTemplates];
    setCustomLandingTemplates(next);
    persistIfReal('customLandingTemplates', next);
    await syncLandingTemplateToServer(template, config.user, activeRole);
    addToast('success', getToastMessage('template_saved', lang, { name: template.name }));
  };

  const handleDeleteLandingTemplate = async (templateId: string) => {
    const next = customLandingTemplates.filter((t) => t.id !== templateId);
    setCustomLandingTemplates(next);
    persistIfReal('customLandingTemplates', next);
    await syncLandingTemplateDeleteToServer(templateId);
    addToast('info', lang === 'bn' ? 'কাস্টম টেমপ্লেট মুছে ফেলা হয়েছে (বিদ্যমান পেজ অপরিবর্তিত রয়েছে)।' : 'Template deleted (existing landing pages remain intact).');
  };
  const handleSavePreOrder = (po: PreOrder) => {
    const exists = preorders.some((p) => p.id === po.id);
    const next = exists ? preorders.map((p) => (p.id === po.id ? po : p)) : [po, ...preorders];
    setPreorders(next);
    persistIfReal('preorders', next);
    if (!isDemoModeActive()) {
      void syncPreorderSaveToServer(po).then((res) => {
        if (res.ok && Array.isArray(res.preorders)) {
          setPreorders(res.preorders);
          persistIfReal('preorders', res.preorders);
        }
      });
    }
  };
  const handleDeletePreOrder = (id: number) => {
    const next = preorders.filter((p) => p.id !== id);
    setPreorders(next);
    persistIfReal('preorders', next);
    if (!isDemoModeActive()) {
      void syncPreorderDeleteToServer(id).then((res) => {
        if (res.ok && Array.isArray(res.preorders)) {
          setPreorders(res.preorders);
          persistIfReal('preorders', res.preorders);
        }
      });
    }
    addToast('info', lang === 'bn' ? 'প্রি-অর্ডার মুছে ফেলা হয়েছে।' : 'Pre-order deleted.');
  };
  const handleSaveReturn = (ret: ReturnRefund) => {
    const exists = returns.some((r) => r.id === ret.id);
    const next = exists ? returns.map((r) => (r.id === ret.id ? ret : r)) : [ret, ...returns];
    setReturns(next);
    persistIfReal('returns', next);
    if (!isDemoModeActive()) {
      void syncReturnSaveToServer(ret).then((res) => {
        if (res.ok && Array.isArray(res.returns)) {
          setReturns(res.returns);
          persistIfReal('returns', res.returns);
        }
      });
    }
  };
  const handleDeleteReturn = (id: number) => {
    const next = returns.filter((r) => r.id !== id);
    setReturns(next);
    persistIfReal('returns', next);
    if (!isDemoModeActive()) {
      void syncReturnDeleteToServer(id).then((res) => {
        if (res.ok && Array.isArray(res.returns)) {
          setReturns(res.returns);
          persistIfReal('returns', res.returns);
        }
      });
    }
    addToast('info', getToastMessage('return_removed', lang));
  };

  const handleProcessReturnAction = async (
    payload: ProcessReturnPayload
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!demoMode) {
      const res = await processAdminReturnAction(payload);
      if (!res.ok) {
        return { ok: false, error: res.error || 'Failed to process return action.' };
      }
      if (Array.isArray(res.returns)) {
        setReturns(res.returns);
        setStoredData('returns', res.returns);
      }
      if (Array.isArray(res.products)) {
        setProducts(res.products);
        setStoredData('products', res.products);
      }
      if (Array.isArray(res.stockMovements)) {
        setStockMovements(res.stockMovements);
        setStoredData('stockMovements', res.stockMovements);
      }
      if (Array.isArray(res.returnInventoryHistory)) {
        setReturnInventoryHistory(res.returnInventoryHistory);
        setStoredData('returnInventoryHistory', res.returnInventoryHistory);
      }
      if (payload.action === 'accept') {
        addToast('success', lang === 'bn' ? 'রিটার্ন অ্যাক্সেপ্ট ও ইনভেন্টরি আপডেট সম্পন্ন!' : 'Return accepted and inventory updated!');
      } else if (payload.action === 'reject') {
        addToast('info', lang === 'bn' ? 'রিটার্ন রিজেক্ট করা হয়েছে (স্টক পরিবর্তন হয়নি)।' : 'Return rejected with zero stock impact.');
      } else {
        addToast('success', lang === 'bn' ? 'রিটার্ন স্ট্যাটাস আপডেট হয়েছে।' : 'Return status updated.');
      }
      return { ok: true };
    }

    // Demo Mode atomic mirror with strict category isolation & idempotency
    const idx = returns.findIndex((r) => r.id === payload.returnId);
    if (idx < 0) return { ok: false, error: 'Return record not found.' };
    const ret = { ...returns[idx] };
    const now = new Date().toISOString();

    if (payload.action === 'review') {
      if (ret.workflowStatus === 'Completed' || ret.workflowStatus === 'Rejected') {
        return { ok: false, error: 'Return is already finalized.' };
      }
      ret.workflowStatus = 'Under Review';
      ret.status = 'Pending';
    } else if (payload.action === 'parcel_in_transit') {
      ret.workflowStatus = 'Parcel In Transit';
      ret.parcelStatus = 'In Transit';
    } else if (payload.action === 'receive_parcel') {
      ret.workflowStatus = 'Parcel Received';
      ret.parcelStatus = 'Received';
      ret.receivedAt = ret.receivedAt || now;
    } else if (payload.action === 'reject') {
      if (ret.inventoryProcessed || ret.workflowStatus === 'Completed') {
        return { ok: false, error: 'Cannot reject an already accepted return.' };
      }
      ret.workflowStatus = 'Rejected';
      ret.status = 'Rejected';
      ret.rejectedAt = now;
      ret.rejectionReason = payload.rejectionReason || 'Rejected by Admin';
      ret.approvedBy = activeUser.name;
    } else if (payload.action === 'accept') {
      if (ret.inventoryProcessed || ret.workflowStatus === 'Completed') {
        return { ok: false, error: 'Idempotency guard: inventory already processed for this return.' };
      }
      const returnRefId = ret.returnRefId || `RET-${ret.orderId}-${String(ret.id).slice(-4)}`;
      const items = Array.isArray(ret.items) && ret.items.length > 0
        ? ret.items
        : [
            {
              itemId: `${ret.id}-1`,
              productCode: ret.productCode || 'N/A',
              productName: ret.productName,
              category: ret.division || 'Dress',
              division: ret.division || ('Dress' as const),
              orderedQty: Math.max(1, Number(ret.quantity || 1)),
              returnQty: Math.max(1, Number(ret.quantity || 1)),
              unitPrice: ret.refundAmount,
              refundSubtotal: ret.refundAmount,
              condition: payload.productCondition || 'Restock',
            },
          ];

      const nextProducts = [...products];
      const nextMovements = [...stockMovements];
      const nextHistory: ReturnInventoryHistoryRecord[] = [];
      const updatedItems = items.map((it) => {
        const cond = payload.itemConditions?.[it.itemId] || it.condition || payload.productCondition || 'Restock';
        const pIdx = nextProducts.findIndex(
          (p) =>
            (it.productId && p.id === it.productId) ||
            (it.productCode && it.productCode !== 'N/A' && p.sku?.toLowerCase() === it.productCode.toLowerCase()) ||
            p.name.toLowerCase() === it.productName.toLowerCase()
        );
        const prod = pIdx >= 0 ? { ...nextProducts[pIdx] } : null;
        const skincareRegex = /skin|serum|cleanser|moistur|sunscreen|cream|toner|lotion|mask|lip|face\s*wash|glow/i;
        const division: 'Dress' | 'Skincare' | 'Beauty Parlour' =
          it.division === 'Beauty Parlour' || String(it.productCode).toUpperCase().startsWith('BK-')
            ? 'Beauty Parlour'
            : it.division === 'Skincare' || prod?.productDivision === 'Skincare' || prod?.mainDepartment === 'Skincare' || skincareRegex.test(prod?.category || '')
            ? 'Skincare'
            : 'Dress';
        const inventoryType: ReturnInventoryHistoryRecord['inventoryType'] =
          division === 'Beauty Parlour'
            ? 'Beauty Parlour Service'
            : division === 'Skincare'
            ? 'Skincare Inventory'
            : 'Dress Inventory';

        const returnQty = Math.min(Math.max(1, it.orderedQty || it.returnQty), Math.max(1, it.returnQty));
        const stockBefore = prod ? Number(prod.stock || 0) : 0;
        let stockAdded = 0;
        let stockAfter = stockBefore;
        let damagedAdded = 0;
        let quarantineAdded = 0;

        if (division !== 'Beauty Parlour' && prod) {
          if (cond === 'Restock') {
            stockAdded = returnQty;
            stockAfter = stockBefore + returnQty;
            prod.stock = stockAfter;
            if (it.size && prod.sizeStock) {
              prod.sizeStock = { ...prod.sizeStock, [it.size]: Number(prod.sizeStock[it.size] || 0) + returnQty };
            }
            nextMovements.unshift({
              id: `MV-RET-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              date: now.slice(0, 10),
              productId: prod.id,
              productName: prod.name,
              sku: prod.sku,
              type: 'Return Restock',
              quantityChange: returnQty,
              previousStock: stockBefore,
              newStock: stockAfter,
              referenceId: returnRefId,
              warehouseName: inventoryType,
              note: `Demo return ${returnRefId} accepted (${cond})`,
              performedBy: activeUser.name,
            });
          } else if (cond === 'Damaged') {
            damagedAdded = returnQty;
            prod.damagedStock = Number(prod.damagedStock || 0) + returnQty;
          } else {
            quarantineAdded = returnQty;
            prod.quarantineStock = Number(prod.quarantineStock || 0) + returnQty;
          }
          nextProducts[pIdx] = prod;
        }

        nextHistory.push({
          id: `RETHIST-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          returnId: ret.id,
          returnRefId,
          orderId: ret.orderId,
          productId: prod?.id,
          productName: it.productName,
          productCode: it.productCode || prod?.sku || 'N/A',
          category: it.category || prod?.category || division,
          inventoryType,
          returnQuantity: returnQty,
          stockBefore,
          stockAdded,
          stockAfter,
          damagedAdded,
          quarantineAdded,
          productCondition: cond,
          acceptedBy: activeUser.name,
          acceptedAt: now,
        });

        return { ...it, division, returnQty, condition: cond, stockProcessed: true };
      });

      setProducts(nextProducts);
      setStockMovements(nextMovements);
      setReturnInventoryHistory((prev) => [...nextHistory, ...prev]);

      ret.returnRefId = returnRefId;
      ret.items = updatedItems;
      ret.workflowStatus = 'Completed';
      ret.status = 'Approved';
      ret.parcelStatus = updatedItems.every((i) => i.division === 'Beauty Parlour') ? 'Not Applicable' : 'Received';
      ret.inventoryProcessed = true;
      ret.approvedBy = activeUser.name;
      ret.acceptedAt = now;
    }

    const nextReturns = returns.map((r) => (r.id === ret.id ? ret : r));
    setReturns(nextReturns);
    return { ok: true };
  };
  const handleSaveBrands = (next: Brand[]) => {
    setBrands(next);
    persistIfReal('brands', next);
    syncBrandsToServer(next);
  };
  const handleSaveProductAttributes = (next: ProductAttributeGroup[]) => {
    setProductAttributes(next);
    persistIfReal('productAttributes', next);
    syncProductAttributesToServer(next);
  };
  const handleSaveDeliveryMen = (next: PersonalDeliveryMan[]) => {
    setDeliveryMen(next);
    persistIfReal('deliveryMen', next);
    if (!isDemoModeActive()) {
      void saveDeliveryMenOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.deliveryMen)) {
          setDeliveryMen(res.deliveryMen);
          persistIfReal('deliveryMen', res.deliveryMen);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to save delivery personnel to server.');
        }
      });
    }
  };
  const handleAddOrderSource = (src: string) => {
    const trimmed = src.trim();
    if (!trimmed || customOrderSources.includes(trimmed)) return;
    const next = [...customOrderSources, trimmed];
    setCustomOrderSources(next);
    persistIfReal('customOrderSources', next);
  };
  const handleRemoveOrderSource = (src: string) => {
    const next = customOrderSources.filter((s) => s !== src);
    setCustomOrderSources(next);
    persistIfReal('customOrderSources', next);
  };
  const handleSavePriceHistory = (rec: PriceChangeRecord) => {
    const next = [rec, ...priceHistory];
    setPriceHistory(next);
    persistIfReal('priceHistory', next);
    syncPriceHistoryToServer(rec);
  };
  const handleSaveCampaign = (cmp: MarketingCampaign) => {
    const exists = campaigns.some((c) => c.id === cmp.id);
    const next = exists ? campaigns.map((c) => (c.id === cmp.id ? cmp : c)) : [cmp, ...campaigns];
    setCampaigns(next);
    persistIfReal('marketing', next);
    syncErpCollectionsToServer({ campaigns: next }, activeUser.name || config.user, activeRole);
    addToast('success', getToastMessage('campaign_saved', lang, { name: cmp.name }));
  };
  const handleSaveFlashSale = (fs: FlashSale) => {
    const exists = flashSales.some((f) => f.id === fs.id);
    const next = exists ? flashSales.map((f) => (f.id === fs.id ? fs : f)) : [fs, ...flashSales];
    setFlashSales(next);
    persistIfReal('flashSales', next);
    void saveFlashSaleOnServer(fs).then((res) => {
      if (!res.ok) {
        addToast('error', res.error || 'Failed to save flash sale.');
      } else if (Array.isArray(res.flashSales) && res.flashSales.length > 0 && !isDemoModeActive()) {
        setFlashSales(res.flashSales);
        persistIfReal('flashSales', res.flashSales);
      }
    });
    addToast('success', lang === 'bn' ? 'ফ্ল্যাশ সেল সংরক্ষিত হয়েছে' : `Flash sale "${fs.title}" saved.`);
  };
  const handleDeleteFlashSale = (id: number) => {
    const next = flashSales.filter((f) => f.id !== id);
    setFlashSales(next);
    persistIfReal('flashSales', next);
    void deleteFlashSaleOnServer(id).then((res) => {
      if (!res.ok) {
        addToast('error', res.error || 'Failed to delete flash sale.');
      } else if (Array.isArray(res.flashSales) && !isDemoModeActive()) {
        setFlashSales(res.flashSales);
        persistIfReal('flashSales', res.flashSales);
      }
    });
  };
  const handleSaveGiftCard = (gc: GiftCard) => {
    const exists = giftCards.some((g) => g.id === gc.id);
    const next = exists ? giftCards.map((g) => (g.id === gc.id ? gc : g)) : [gc, ...giftCards];
    setGiftCards(next);
    persistIfReal('giftCards', next);
    void saveGiftCardOnServer(gc).then((res) => {
      if (!res.ok) {
        addToast('error', res.error || 'Failed to save gift card.');
      } else if (Array.isArray(res.giftCards) && res.giftCards.length > 0 && !isDemoModeActive()) {
        setGiftCards(res.giftCards);
        persistIfReal('giftCards', res.giftCards);
      }
    });
    addToast('success', lang === 'bn' ? 'গিফট কার্ড সংরক্ষিত হয়েছে' : `Gift card ${gc.code} saved.`);
  };
  const handleSaveLoyalty = (ly: LoyaltyAccount) => {
    const exists = loyalty.some((l) => l.id === ly.id || l.customerPhone === ly.customerPhone);
    const next = exists
      ? loyalty.map((l) => (l.id === ly.id || l.customerPhone === ly.customerPhone ? ly : l))
      : [ly, ...loyalty];
    setLoyalty(next);
    persistIfReal('loyalty', next);
    void saveLoyaltyOnServer(ly).then((res) => {
      if (!res.ok) {
        addToast('error', res.error || 'Failed to update loyalty account.');
      } else if (Array.isArray(res.loyalty) && res.loyalty.length > 0 && !isDemoModeActive()) {
        setLoyalty(res.loyalty);
        persistIfReal('loyalty', res.loyalty);
      }
    });
    addToast('success', lang === 'bn' ? 'লয়ালটি পয়েন্ট আপডেট হয়েছে' : `Loyalty updated for ${ly.customerName}.`);
  };
  const handleSaveAffiliate = (af: AffiliatePartner) => {
    const exists = affiliates.some((a) => a.id === af.id);
    const next = exists ? affiliates.map((a) => (a.id === af.id ? af : a)) : [af, ...affiliates];
    setAffiliates(next);
    persistIfReal('affiliates', next);
    void saveAffiliateOnServer(af).then((res) => {
      if (!res.ok) {
        addToast('error', res.error || 'Failed to save affiliate partner.');
      } else if (Array.isArray(res.affiliates) && res.affiliates.length > 0 && !isDemoModeActive()) {
        setAffiliates(res.affiliates);
        persistIfReal('affiliates', res.affiliates);
      }
    });
    addToast('success', lang === 'bn' ? 'অ্যাফিলিয়েট তথ্য সংরক্ষিত হয়েছে' : `Affiliate ${af.name} saved.`);
  };
  const handleSavePixel = (tp: TrackingPixel) => {
    const exists = pixels.some((p) => p.id === tp.id);
    const next = exists ? pixels.map((p) => (p.id === tp.id ? tp : p)) : [tp, ...pixels];
    setPixels(next);
    persistIfReal('pixels', next);
    addToast('success', getToastMessage('pixel_saved', lang, { platform: tp.platform }));
  };
  const handleDeletePixel = (id: number) => {
    const next = pixels.filter((p) => p.id !== id);
    setPixels(next);
    persistIfReal('pixels', next);
    addToast('info', getToastMessage('pixel_removed', lang));
  };
  const handleDeleteNewsletterSubscriber = async (id: string) => {
    const next = newsletterSubscribers.filter((s) => s.id !== id);
    setNewsletterSubscribers(next);
    persistIfReal('newsletterSubscribers', next);
    await deleteNewsletterSubscriberOnServer(id);
    addToast('info', lang === 'bn' ? 'সাবস্ক্রাইবার তালিকা থেকে সরানো হয়েছে।' : 'Newsletter subscriber removed.');
  };
  const handleSaveWebsiteCustomerFeedback = (fb: WebsiteCustomerFeedback) => {
    const exists = websiteCustomerFeedback.some((item) => item.id === fb.id);
    const next = exists
      ? websiteCustomerFeedback.map((item) => (item.id === fb.id ? fb : item))
      : [fb, ...websiteCustomerFeedback];
    setWebsiteCustomerFeedback(next);
    persistIfReal('websiteCustomerFeedback', next);
    syncErpCollectionsToServer({ websiteCustomerFeedback: next }, activeUser.name, activeRole);
    addToast('success', lang === 'bn' ? 'কাস্টমার ফিডব্যাক আপডেট হয়েছে।' : 'Customer feedback updated.');
  };
  const handleSaveWebsiteLead = (lead: WebsiteLead) => {
    const exists = websiteLeads.some((item) => item.id === lead.id);
    const next = exists
      ? websiteLeads.map((item) => (item.id === lead.id ? lead : item))
      : [lead, ...websiteLeads];
    setWebsiteLeads(next);
    persistIfReal('websiteLeads', next);
    syncErpCollectionsToServer({ websiteLeads: next }, activeUser.name, activeRole);
    addToast('success', lang === 'bn' ? 'ওয়েবসাইট লিড আপডেট হয়েছে।' : 'Website lead updated.');
  };
  const handleApproveCashierDeposit = async (
    sessionId: string,
    depositId: string,
    decision: 'Approved' | 'Rejected'
  ): Promise<{ ok: boolean; error?: string }> => {
    const canApprove =
      activeRole === 'Super Admin' ||
      permissionService.hasPermission(activeRole, 'cashier.approve_deposit', activeUser.grantedPermissions);
    if (!canApprove) {
      const err = 'Permission denied: Deposit approval required.';
      addToast('error', err);
      return { ok: false, error: err };
    }
    if (isDemoModeActive()) {
      const next = cashierSessions.map((ses) => {
        if (ses.id !== sessionId) return ses;
        return {
          ...ses,
          cashDeposits: (ses.cashDeposits || []).map((dep: CashDepositRecord) =>
            dep.id === depositId
              ? { ...dep, status: decision, approvedBy: activeUser.name, approvalTime: new Date().toISOString() }
              : dep
          ),
        };
      });
      setCashierSessions(next);
      addToast('success', `Deposit ${decision.toLowerCase()} (Demo).`);
      return { ok: true };
    }
    const res = await syncCashierDepositApprovalToServer(sessionId, depositId, decision);
    if (!res.ok) {
      addToast('error', res.error || 'Failed to update deposit approval.');
      return { ok: false, error: res.error };
    }
    if (res.session) {
      const next = cashierSessions.map((ses) => (ses.id === res.session!.id ? res.session! : ses));
      setCashierSessions(next);
      persistIfReal('cashierSessions', next);
    }
    auditService.logEvent({
      entityType: 'order',
      entityId: sessionId,
      action: 'UPDATE',
      changedBy: { userId: activeUser.account, userName: activeUser.name, role: activeRole },
      details: `Cashier deposit ${depositId} marked as ${decision}`,
    });
    addToast('success', `Cashier deposit ${decision.toLowerCase()}.`);
    return { ok: true };
  };
  const handlePosExchange = async (payload: {
    originalOrderId: string;
    customer: string;
    phone: string;
    originalItems: any[];
    replacementItems: any[];
    reason?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    const oldTotal = (payload.originalItems || []).reduce((s, it) => s + Number(it.price || 0) * Number(it.qty || 1), 0);
    const newTotal = (payload.replacementItems || []).reduce((s, it) => s + Number(it.price || 0) * Number(it.qty || 1), 0);
    if (newTotal < oldTotal) {
      const err = `POS exchange blocked: Replacement total (৳${newTotal}) must be equal to or higher than returned total (৳${oldTotal}).`;
      addToast('error', err);
      return { ok: false, error: err };
    }
    if (isDemoModeActive()) {
      const demoEx: ExchangeRecord = {
        id: Date.now(),
        exchangeNumber: `POS-EX-${Date.now().toString().slice(-4)}`,
        orderId: payload.originalOrderId,
        originalOrderId: payload.originalOrderId,
        customer: payload.customer,
        phone: payload.phone,
        oldDress: (payload.originalItems || []).map((i) => i.name).join(', '),
        newDress: (payload.replacementItems || []).map((i) => i.name).join(', '),
        charge: Math.max(0, newTotal - oldTotal),
        priceDifference: Math.max(0, newTotal - oldTotal),
        status: 'Completed',
        twoWayStatus: 'Exchange Completed',
        note: payload.reason || 'POS Showroom Exchange',
        createdAt: new Date().toISOString(),
        originalTotal: oldTotal,
        replacementTotal: newTotal,
        originalItems: payload.originalItems,
        replacementItems: payload.replacementItems,
      };
      setExchanges([demoEx, ...exchanges]);
      addToast('success', 'POS exchange recorded (Demo).');
      return { ok: true };
    }
    const res = await syncPosExchangeToServer(payload);
    if (!res.ok) {
      addToast('error', res.error || 'Failed to save POS exchange.');
      return { ok: false, error: res.error };
    }
    if (res.exchange) {
      const nextEx = [res.exchange, ...exchanges];
      setExchanges(nextEx);
      persistIfReal('exchanges', nextEx);
    }
    if (res.products) {
      setProducts(res.products);
      persistIfReal('products', res.products);
    }
    if (res.stockMovements) {
      setStockMovements(res.stockMovements);
      persistIfReal('stockMovements', res.stockMovements);
    }
    auditService.logEvent({
      entityType: 'order',
      entityId: payload.originalOrderId,
      action: 'CREATE',
      changedBy: { userId: activeUser.account, userName: activeUser.name, role: activeRole },
      details: `POS exchange on #${payload.originalOrderId} (৳${oldTotal} → ৳${newTotal})`,
    });
    addToast('success', 'Showroom POS exchange completed cleanly.');
    return { ok: true };
  };
  const handleTransferStock = async (payload: {
    fromLocation: string;
    toLocation: string;
    items: { productId: number; productName: string; sku: string; qty: number }[];
    note?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!payload.fromLocation || !payload.toLocation || payload.fromLocation === payload.toLocation) {
      const err = 'Source and destination locations must be different.';
      addToast('error', err);
      return { ok: false, error: err };
    }
    if (isDemoModeActive()) {
      const transfer: StockTransferRecord = {
        id: `TRF-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        transferMode: 'Warehouse Transfer',
        fromLocation: payload.fromLocation,
        toLocation: payload.toLocation,
        items: payload.items,
        status: 'Completed',
        note: payload.note,
        createdBy: activeUser.name,
      };
      setStockTransfers([transfer, ...stockTransfers]);
      addToast('success', 'Stock transfer completed (Demo).');
      return { ok: true };
    }
    const res = await syncStockTransferToServer(payload);
    if (!res.ok) {
      addToast('error', res.error || 'Stock transfer failed.');
      return { ok: false, error: res.error };
    }
    if (res.transfer) {
      const nextTransfers = [res.transfer, ...stockTransfers];
      setStockTransfers(nextTransfers);
      persistIfReal('stockTransfers', nextTransfers);
    }
    if (res.products) {
      setProducts(res.products);
      persistIfReal('products', res.products);
    }
    if (res.stockMovements) {
      setStockMovements(res.stockMovements);
      persistIfReal('stockMovements', res.stockMovements);
    }
    addToast('success', `Transferred ${payload.items.length} product(s) from ${payload.fromLocation} to ${payload.toLocation}.`);
    return { ok: true };
  };
  const handleBatchStockAdjust = async (
    entries: { productId: number; adjustType: 'Add' | 'Deduct' | 'Set Exact'; qty: number; location: string; reason: string; note?: string }[]
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!entries.length) {
      return { ok: false, error: 'Select at least one product.' };
    }
    if (isDemoModeActive()) {
      const nextProducts = products.map((p) => {
        const match = entries.find((e) => Number(e.productId) === Number(p.id));
        if (!match) return p;
        let nextStock = Number(p.stock || 0);
        if (match.adjustType === 'Add') nextStock += Number(match.qty || 0);
        else if (match.adjustType === 'Deduct') nextStock = Math.max(0, nextStock - Number(match.qty || 0));
        else nextStock = Math.max(0, Number(match.qty || 0));
        return { ...p, stock: nextStock };
      });
      setProducts(nextProducts);
      addToast('success', `Adjusted ${entries.length} product(s) in Demo Mode.`);
      return { ok: true };
    }
    const res = await syncBatchStockAdjustToServer(entries);
    if (!res.ok) {
      addToast('error', res.error || 'Batch stock adjustment failed.');
      return { ok: false, error: res.error };
    }
    if (res.products) {
      setProducts(res.products);
      persistIfReal('products', res.products);
    }
    if (res.stockMovements) {
      setStockMovements(res.stockMovements);
      persistIfReal('stockMovements', res.stockMovements);
    }
    auditService.logEvent({
      entityType: 'product',
      entityId: String(entries.map((e) => e.productId).join(',')),
      action: 'UPDATE',
      changedBy: { userId: activeUser.account, userName: activeUser.name, role: activeRole },
      details: `Batch stock adjustment on ${entries.length} SKU(s)`,
    });
    addToast('success', `Adjusted stock for ${entries.length} product(s).`);
    return { ok: true };
  };
  const handleUpdateDocument = (doc: DocumentFile) => {
    const exists = documents.some((d) => d.id === doc.id);
    const next = exists ? documents.map((d) => (d.id === doc.id ? doc : d)) : [doc, ...documents];
    setDocuments(next);
    persistIfReal('documents', next);
    addToast('success', getToastMessage('document_saved', lang, { title: doc.title }));
  };
  const handleAddStockMovement = (mv: StockMovementRecord) => {
    const next = [mv, ...stockMovements];
    setStockMovements(next);
    persistIfReal('stockMovements', next);
    syncErpCollectionsToServer({ stockMovements: next }, activeUser.name, activeRole);
  };
  const handleSaveStockTransfers = (next: StockTransferRecord[]) => {
    setStockTransfers(next);
    persistIfReal('stockTransfers', next);
    syncStockTransfersListToServer(next);
  };
  const handleSaveWarehouses = (next: Warehouse[]) => {
    setWarehouses(next);
    persistIfReal('warehouses', next);
    syncWarehousesToServer(next);
  };
  const handleSaveSuppliers = (next: Supplier[]) => {
    setSuppliers(next);
    persistIfReal('suppliers', next);
    syncSuppliersToServer(next).then((res) => {
      if (res.ok && Array.isArray(res.suppliers) && res.suppliers.length > 0 && !isDemoModeActive()) {
        setSuppliers(res.suppliers);
        persistIfReal('suppliers', res.suppliers);
      }
    });
  };
  const handleSavePurchases = (next: PurchaseOrder[]) => {
    setPurchases(next);
    persistIfReal('purchases', next);
    syncPurchasesToServer(next).then((res) => {
      if (res.ok && Array.isArray(res.purchases) && res.purchases.length > 0 && !isDemoModeActive()) {
        setPurchases(res.purchases);
        persistIfReal('purchases', res.purchases);
      }
    });
  };
  const handleSaveVariants = (next: ProductVariant[]) => {
    setVariants(next);
    persistIfReal('variants', next);
    syncVariantsToServer(next);
  };
  const handleSaveBundles = (next: ProductBundle[]) => {
    setBundles(next);
    persistIfReal('bundles', next);
    syncBundlesToServer(next);
  };
  const handleSaveStockAudits = (next: StockAuditRecord[]) => {
    setStockAudits(next);
    persistIfReal('stockAudit', next);
    syncStockAuditsToServer(next);
  };
  const handleSaveApiTokens = (next: ExternalApiToken[]) => {
    setApiTokens(next);
    persistIfReal('apiTokens', next);
    syncErpCollectionsToServer({ apiTokens: next }, activeUser.name, activeRole);
  };
  const handleUpdateAppearance = (next: AppearanceSettings) => {
    const normalizedMode = next.mode === 'dark' ? 'dark' : 'light';
    const cleanNext: AppearanceSettings = { ...next, mode: normalizedMode };
    setAppearanceSettings(cleanNext);
    saveStoredAppearanceSettings(cleanNext);
    const mappedMode: AdminThemeMode = normalizedMode === 'dark' ? 'dark' : 'white';
    setAdminThemeMode(mappedMode);
    try {
      localStorage.setItem('alvina_admin_theme_mode', mappedMode);
    } catch {}
  };
  const handleResetAppearance = () => {
    setAppearanceSettings(DEFAULT_APPEARANCE_SETTINGS);
    saveStoredAppearanceSettings(DEFAULT_APPEARANCE_SETTINGS);
    setAdminThemeMode('white');
    try {
      localStorage.setItem('alvina_admin_theme_mode', 'white');
    } catch {}
    addToast('info', lang === 'bn' ? 'ডিফল্ট অ্যাপিয়ারেন্স রিসেট হয়েছে।' : 'Appearance reset to defaults');
  };
  const handleChangeAdminThemeMode = (mode: AdminThemeMode) => {
    const resolvedMode: AdminThemeMode = mode === 'dark' ? 'dark' : 'white';
    setAdminThemeMode(resolvedMode);
    try {
      localStorage.setItem('alvina_admin_theme_mode', resolvedMode);
    } catch {}
    const nextAppearance: AppearanceSettings = {
      ...appearanceSettings,
      mode: resolvedMode === 'dark' ? 'dark' : 'light',
    };
    setAppearanceSettings(nextAppearance);
    saveStoredAppearanceSettings(nextAppearance);
    const resolvedDark = resolvedMode === 'dark';
    const nextTheme: ThemeSettings = {
      ...themeSettings,
      themeId: resolvedMode,
      adminThemeMode: resolvedMode,
      primaryAccent: resolvedDark ? '#F472B6' : '#EC4899',
      isLight: !resolvedDark,
      surfaceBg: resolvedDark ? '#1E293B' : '#FFFFFF',
      sidebarBg: resolvedDark ? '#162032' : '#FFFFFF',
      headerBg: resolvedDark ? '#162032' : '#FFFFFF',
    };
    setThemeSettings(nextTheme);
    setStoredData('themeSettings', nextTheme);
    addToast('success', getToastMessage('theme_updated', lang));
  };
  const handleSaveThemeSettings = (next: ThemeSettings) => {
    const resolvedMode: AdminThemeMode =
      next.adminThemeMode === 'dark' || next.themeId === 'dark' ? 'dark' : 'white';
    const resolvedDark = resolvedMode === 'dark';
    setAdminThemeMode(resolvedMode);
    try {
      localStorage.setItem('alvina_admin_theme_mode', resolvedMode);
    } catch {}
    const nextAppearance: AppearanceSettings = {
      ...appearanceSettings,
      mode: resolvedDark ? 'dark' : 'light',
    };
    setAppearanceSettings(nextAppearance);
    saveStoredAppearanceSettings(nextAppearance);
    const syncedNext: ThemeSettings = {
      ...next,
      themeId: resolvedMode,
      adminThemeMode: resolvedMode,
      primaryAccent: resolvedDark ? '#F472B6' : '#EC4899',
      isLight: !resolvedDark,
      surfaceBg: resolvedDark ? '#1E293B' : '#FFFFFF',
      sidebarBg: resolvedDark ? '#162032' : '#FFFFFF',
      headerBg: resolvedDark ? '#162032' : '#FFFFFF',
    };
    setThemeSettings(syncedNext);
    setStoredData('themeSettings', syncedNext);
    addToast('success', getToastMessage('theme_updated', lang));
  };
  const handleSaveStores = (next: StoreType[]) => {
    setStores(next);
    persistIfReal('stores', next);
    syncStoresToServer(next).then((res) => {
      if (res.ok && Array.isArray(res.stores) && res.stores.length > 0 && !isDemoModeActive()) {
        setStores(res.stores);
        persistIfReal('stores', res.stores);
      }
    });
  };
  const handleSaveAttendance = (next: AttendanceEntry[]) => {
    setAttendanceRecords(next);
    persistIfReal('attendanceRecords', next);
    if (!isDemoModeActive()) {
      void saveAttendanceOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.attendanceRecords)) {
          setAttendanceRecords(res.attendanceRecords);
          persistIfReal('attendanceRecords', res.attendanceRecords);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to save attendance records.');
        }
      });
    }
  };
  const handleSaveLeaves = (next: LeaveRequestRecord[]) => {
    setLeaveRequests(next);
    persistIfReal('leaveRequests', next);
    if (!isDemoModeActive()) {
      void saveLeavesOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.leaveRequests)) {
          setLeaveRequests(res.leaveRequests);
          persistIfReal('leaveRequests', res.leaveRequests);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to save leave requests.');
        }
      });
    }
  };
  const handleSavePayroll = (next: PayrollRecord[]) => {
    setPayrollRecords(next);
    persistIfReal('payrollRecords', next);
    if (!isDemoModeActive()) {
      void savePayrollOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.payrollRecords)) {
          setPayrollRecords(res.payrollRecords);
          persistIfReal('payrollRecords', res.payrollRecords);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to save payroll records.');
        }
      });
    }
  };
  const handleSaveOperationalTasks = (next: any[]) => {
    setOperationalTasks(next);
    try {
      localStorage.setItem('alvina_operational_tasks_v1', JSON.stringify(next));
    } catch {}
    if (!isDemoModeActive()) {
      void syncOperationalTasksOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.operationalTasks)) {
          setOperationalTasks(res.operationalTasks);
          try {
            localStorage.setItem('alvina_operational_tasks_v1', JSON.stringify(res.operationalTasks));
          } catch {}
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync operational tasks.');
        }
      });
    }
  };
  const handleSaveCashierSessions = (next: CashierSessionRecord[]) => {
    setCashierSessions(next);
    persistIfReal('cashierSessions', next);
    syncCashierSessionsToServer(next);
  };
  const handleParkHeldBill = (bill: HeldPosBill) => {
    const next = [bill, ...heldPosBills.filter((b) => b.id !== bill.id)];
    setHeldPosBills(next);
    persistIfReal('heldPosBills', next);
    syncHeldBillParkToServer(bill).then((res) => {
      if (res.ok && Array.isArray(res.heldBills) && !isDemoModeActive()) {
        setHeldPosBills(res.heldBills);
        persistIfReal('heldPosBills', res.heldBills);
      }
    });
  };
  const handleResumeHeldBill = (bill: HeldPosBill) => {
    const next = heldPosBills.filter((b) => b.id !== bill.id);
    setHeldPosBills(next);
    persistIfReal('heldPosBills', next);
    syncHeldBillStatusToServer(bill.id, 'Resumed');
  };
  const handleDeleteHeldBill = (billId: string) => {
    const next = heldPosBills.filter((b) => b.id !== billId);
    setHeldPosBills(next);
    persistIfReal('heldPosBills', next);
    syncHeldBillStatusToServer(billId, 'Cancelled');
  };
  const handleSaveBankMfsAccounts = (next: BankMfsAccount[]) => {
    setBankMfsAccounts(next);
    persistIfReal('bankMfsAccounts', next);
    if (!isDemoModeActive()) {
      void saveBankAccountsOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.bankMfsAccounts)) {
          setBankMfsAccounts(res.bankMfsAccounts);
          persistIfReal('bankMfsAccounts', res.bankMfsAccounts);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync bank/MFS accounts.');
        }
      });
    }
  };
  const handleSaveCustomerNotes = (next: CustomerNoteRecord[]) => {
    setCustomerNotes(next);
    persistIfReal('customerNotes', next);
    void saveCustomerNotesOnServer(next).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to sync customer notes.');
    });
  };
  const handleSaveCustomerGroups = (next: CustomerGroupRecord[]) => {
    setCustomerGroups(next);
    persistIfReal('customerGroups', next);
    void saveCustomerGroupsOnServer(next).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to sync customer groups.');
    });
  };
  const handleSaveCustomerSegments = (next: CustomerSegmentRecord[]) => {
    setCustomerSegments(next);
    persistIfReal('customerSegments', next);
    void saveCustomerSegmentsOnServer(next).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to sync customer segments.');
    });
  };
  const handleSaveCustomerImports = (next: CustomerImportBatch[]) => {
    setCustomerImports(next);
    persistIfReal('customerImports', next);
    syncErpCollectionsToServer({ customerImports: next }, activeUser.name, activeRole);
  };
  const handleImportCustomersBatch = async (payload: {
    fileName: string;
    fileType: 'csv' | 'xlsx';
    conflictMode: 'create_only' | 'skip_duplicates' | 'update_existing';
    rows: any[];
  }): Promise<{ ok: boolean; batch?: CustomerImportBatch; customers?: CrmCustomer[]; error?: string }> => {
    if (isDemoModeActive()) {
      const nowIso = new Date().toISOString();
      const norm = (v?: string) => {
        const d = String(v || '').replace(/\D/g, '');
        return d.startsWith('8801') ? '0' + d.slice(3, 13) : d.slice(-11);
      };
      const nextMap = new Map<string, CrmCustomer>();
      customers.forEach((c) => nextMap.set(norm(c.phone) || String(c.id), c));
      let created = 0;
      let updated = 0;
      let skipped = 0;
      const errors: { rowIndex: number; phone?: string; reason: string }[] = [];
      const batchId = `IMP-${Date.now()}`;
      (payload.rows || []).forEach((r, idx) => {
        const ph = norm(r.phone);
        const nm = String(r.name || '').trim();
        if (!ph || ph.length < 10 || !nm) {
          errors.push({ rowIndex: idx + 1, phone: r.phone, reason: 'Invalid name or phone' });
          return;
        }
        const existing = nextMap.get(ph);
        if (existing) {
          if (payload.conflictMode === 'update_existing') {
            nextMap.set(ph, {
              ...existing,
              name: nm || existing.name,
              email: r.email || existing.email,
              address: r.address || existing.address,
              district: r.district || existing.district,
              area: r.area || existing.area,
              externalOrdersCount: Number(r.externalOrdersCount ?? existing.externalOrdersCount ?? 0),
              externalTotalSpent: Number(r.externalTotalSpent ?? existing.externalTotalSpent ?? 0),
              externalLastOrderDate: r.externalLastOrderDate || existing.externalLastOrderDate,
              externalNotes: r.notes || existing.externalNotes,
              importBatchId: batchId,
            });
            updated++;
          } else {
            skipped++;
          }
        } else {
          nextMap.set(ph, {
            id: Date.now() + idx,
            customerCode: `CUS-${String(1000 + nextMap.size + 1)}`,
            name: nm,
            phone: ph,
            email: r.email || undefined,
            address: r.address || 'Dhaka, Bangladesh',
            district: r.district || undefined,
            area: r.area || undefined,
            totalOrders: 0,
            deliveredCount: 0,
            cancelledCount: 0,
            totalSpent: 0,
            fraudRiskScore: 'Safe',
            isBlacklisted: false,
            status: 'Active',
            source: 'Imported',
            notes: r.notes || '',
            tags: ['Imported'],
            externalOrdersCount: Number(r.externalOrdersCount || 0),
            externalTotalSpent: Number(r.externalTotalSpent || 0),
            externalLastOrderDate: r.externalLastOrderDate || undefined,
            externalNotes: r.notes || undefined,
            importBatchId: batchId,
            registeredAt: nowIso,
          });
          created++;
        }
      });
      const nextCusts = Array.from(nextMap.values());
      const batch: CustomerImportBatch = {
        id: batchId,
        fileName: payload.fileName,
        fileType: payload.fileType,
        importedBy: activeUser.name,
        importedAt: nowIso,
        totalRows: (payload.rows || []).length,
        createdCount: created,
        updatedCount: updated,
        skippedCount: skipped,
        failedCount: errors.length,
        conflictMode: payload.conflictMode,
        status: errors.length > 0 && created === 0 && updated === 0 ? 'Failed' : errors.length > 0 ? 'Completed with Errors' : 'Completed',
        errors,
      };
      setCustomers(nextCusts);
      setCustomerImports([batch, ...customerImports]);
      return { ok: true, batch, customers: nextCusts };
    }
    const res = await importCustomersBatchOnServer(payload);
    if (res.ok && res.customers) {
      setCustomers(res.customers);
      persistIfReal('crm', res.customers);
    }
    if (res.ok && res.batch) {
      const nextBatches = [res.batch, ...customerImports];
      setCustomerImports(nextBatches);
      persistIfReal('customerImports', nextBatches);
    }
    if (res.ok) {
      auditService.logEvent({
        entityType: 'customer',
        entityId: res.batch?.id || 'IMPORT',
        action: 'CREATE',
        changedBy: { userId: activeUser.account, userName: activeUser.name, role: activeRole },
        details: `Customer import (${payload.fileName}): +${res.batch?.createdCount || 0} created, ${res.batch?.updatedCount || 0} updated`,
      });
    }
    return res;
  };
  const handleSaveCustomerRiskLogs = (next: CustomerRiskLogEntry[]) => {
    setCustomerRiskLogs(next);
    persistIfReal('customerRiskLogs', next);
    void saveCustomerRiskLogsOnServer(next).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to sync customer risk logs.');
    });
  };
  const handleSaveCustomerRiskConfig = (next: CustomerRiskConfig) => {
    setCustomerRiskConfig(next);
    persistIfReal('customerRiskConfig', next);
    void saveCustomerRiskConfigOnServer(next).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to sync risk rules.');
    });
  };
  const handleSaveCustomerStatusRules = (next: CustomerStatusRuleConfig) => {
    setCustomerStatusRules(next);
    persistIfReal('customerStatusRules', next);
    void saveCustomerStatusRulesOnServer(next).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to sync customer status rules.');
    });
  };
  const handleSaveDiscountReferences = (next: DiscountReferenceRecord[]) => {
    setDiscountReferences(next);
    persistIfReal('discountReferences', next);
    void saveDiscountReferencesOnServer(next).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to sync discount references.');
    });
  };
  const handleSaveCustomers = (next: CrmCustomer[]) => {
    setCustomers(next);
    persistIfReal('crm', next);
    void saveCustomersOnServer(next).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to sync customers.');
    });
  };
  const handleSaveSizeGuides = (next: SizeGuideEntry[]) => {
    setSizeGuides(next);
    persistIfReal('sizeGuides', next);
    syncSizeGuidesToServer(next);
  };
  const handleSavePromotionalBanners = (next: PromotionalBannerItem[]) => {
    setPromotionalBanners(next);
    persistIfReal('promotionalBanners', next);
    syncErpCollectionsToServer({ promotionalBanners: next }, activeUser.name, activeRole);
  };
  const handleCustomerRegistered = (customer: RegisteredWebCustomer) => {
    setRegisteredCustomers((prev) => {
      const next = [customer, ...prev.filter((c) => c.id !== customer.id)];
      persistIfReal('registeredCustomers', next);
      return next;
    });
  };
  const handleCartSessionUpdated = (session: GuestCartSession) => {
    setGuestCartSessions((prev) => {
      const next = [session, ...prev.filter((s) => s.sessionId !== session.sessionId)].slice(0, 200);
      persistIfReal('guestCartSessions', next);
      return next;
    });
    if (session.activityType === 'Converted') {
      notifiedCheckoutDraftsRef.current.delete(session.sessionId);
    } else if (
      session.isCheckoutDraft &&
      (session.customerPhone || session.customerName || session.customerAddress) &&
      !notifiedCheckoutDraftsRef.current.has(session.sessionId)
    ) {
      notifiedCheckoutDraftsRef.current.add(session.sessionId);
      notificationService.addNotification({
        title: lang === 'bn' ? 'লাইভ ইনকমপ্লিট চেকআউট' : 'Live Incomplete Checkout Captured',
        message:
          lang === 'bn'
            ? `${session.customerName || 'কাস্টমার'}${session.customerPhone ? ` (${session.customerPhone})` : ''} চেকআউট বক্সে তথ্য দিচ্ছেন — ৳${session.cartTotal}`
            : `${session.customerName || 'Customer'}${session.customerPhone ? ` (${session.customerPhone})` : ''} is filling checkout details — ৳${session.cartTotal}`,
        module: 'marketing',
        severity: 'info',
        actionUrl: 'website_cart_products',
      });
    }
    if (session.activityType === 'Added to Cart') {
      sounds.playWebsiteCartSound();
      const firstItem = session.items?.[0]?.name;
      notificationService.addNotification({
        title: lang === 'bn' ? 'ওয়েবসাইট কার্টে পণ্য যোগ হয়েছে' : 'Website Cart Updated',
        message:
          lang === 'bn'
            ? `${session.customerName || 'ভিজিটর'}${firstItem ? ` (${firstItem})` : ''} কার্টে পণ্য যোগ করেছেন — ৳${session.cartTotal}`
            : `${session.customerName || 'Visitor'} added${firstItem ? ` ${firstItem}` : ' item'} to cart — ৳${session.cartTotal}`,
        module: 'marketing',
        severity: 'info',
        actionUrl: 'website_cart_products',
      });
    }
  };
  const handleNewsletterSubscribed = (subscriber: NewsletterSubscriber) => {
    setNewsletterSubscribers((prev) => {
      const next = [subscriber, ...prev.filter((s) => s.email.toLowerCase() !== subscriber.email.toLowerCase())];
      persistIfReal('newsletterSubscribers', next);
      return next;
    });
  };
  const handleSaveExternalConnections = (next: ExternalConnectionConfig[]) => {
    setExternalConnections(next);
    persistIfReal('externalConnections', next);
    syncErpCollectionsToServer({ externalConnections: next }, activeUser.name, activeRole);
  };
  const handleSaveIntegrationSyncLogs = (next: IntegrationSyncLog[]) => {
    setIntegrationSyncLogs(next);
    persistIfReal('integrationSyncLogs', next);
    syncErpCollectionsToServer({ integrationSyncLogs: next }, activeUser.name, activeRole);
  };
  const handleSaveWebhooks = (next: ApiWebhook[]) => {
    setWebhooks(next);
    persistIfReal('apiWebhooks', next);
    syncErpCollectionsToServer({ webhooks: next }, activeUser.name, activeRole);
  };
  const handleSaveProductsBatch = (next: Product[]) => {
    setProducts(next);
    persistIfReal('products', next);
    syncErpCollectionsToServer({ products: next }, activeUser.name, activeRole);
  };
  const handleRefreshApiLogs = async () => {
    const res = await fetchExternalApiLogsFromServer();
    if (res) {
      setApiRequestLogs(res.requestLogs);
      setApiErrorLogs(res.errorLogs);
    }
  };

  // Website Management Extended Mutators
  const handleSaveShopLookConfig = (next: ShopLookConfig) => {
    setShopLookConfig(next);
    persistIfReal('shopLookConfig', next);
    syncErpCollectionsToServer({ shopLookConfig: next }, activeUser.name, activeRole);
    addToast('success', 'Shop the Look configuration saved.');
  };
  const handleSaveWebsiteCollections = (next: WebsiteCollection[]) => {
    setWebsiteCollections(next);
    persistIfReal('websiteCollections', next);
    syncErpCollectionsToServer({ websiteCollections: next }, activeUser.name, activeRole);
    addToast('success', 'Website collections updated.');
  };
  const handleSaveMembershipTiers = (next: MembershipTier[]) => {
    setMembershipTiers(next);
    persistIfReal('membershipTiers', next);
    void saveMembershipTiersOnServer(next).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to sync membership tiers.');
    });
    addToast('success', 'Membership tiers updated.');
  };
  const handleSaveLoyaltyRules = (next: LoyaltyRuleConfig) => {
    setLoyaltyRules(next);
    persistIfReal('loyaltyRules', next);
    void saveLoyaltyRulesOnServer(next).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to sync loyalty rules.');
    });
    addToast('success', 'Loyalty points rules updated.');
  };
  const handleSaveOfferCampaigns = (next: WebsiteOfferCampaign[]) => {
    setOfferCampaigns(next);
    persistIfReal('offerCampaigns', next);
    syncErpCollectionsToServer({ offerCampaigns: next }, activeUser.name, activeRole);
    addToast('success', 'Website offer campaigns updated.');
  };
  const handleSaveDeliveryConfig = (next: WebsiteDeliveryConfig) => {
    setDeliveryConfig(next);
    persistIfReal('deliveryConfig', next);
    syncErpCollectionsToServer({ deliveryConfig: next }, activeUser.name, activeRole);
    addToast('success', 'Delivery charges & area rules updated.');
  };
  const handleSavePaymentConfig = (next: WebsitePaymentConfig) => {
    setPaymentConfig(next);
    persistIfReal('paymentConfig', next);
    syncErpCollectionsToServer({ paymentConfig: next }, activeUser.name, activeRole);
    addToast('success', 'Website payment configuration saved.');
  };
  const handleSaveProductDisplayConfig = (next: ProductDisplayConfig) => {
    setProductDisplayConfig(next);
    persistIfReal('productDisplayConfig', next);
    syncErpCollectionsToServer({ productDisplayConfig: next }, activeUser.name, activeRole);
    addToast('success', 'Storefront product display rules updated.');
  };
  const handleSaveAffiliateConfig = (next: AffiliateConfig) => {
    setAffiliateConfig(next);
    persistIfReal('affiliateConfig', next);
    void saveAffiliateConfigOnServer(next).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to sync affiliate config.');
    });
    addToast('success', 'Affiliate & Share-and-Earn settings saved.');
  };
  const handleSaveRegisteredCustomers = (next: RegisteredWebCustomer[]) => {
    setRegisteredCustomers(next);
    persistIfReal('registeredCustomers', next);
    syncErpCollectionsToServer({ registeredCustomers: next }, activeUser.name, activeRole);
  };
  const handleSaveWebsiteCustomerMessages = (next: WebsiteCustomerMessage[]) => {
    setWebsiteCustomerMessages(next);
    persistIfReal('websiteCustomerMessages', next);
    syncErpCollectionsToServer({ websiteCustomerMessages: next }, activeUser.name, activeRole);
  };
  const handleSaveWebsiteNotificationSettings = (next: WebsiteNotificationSettings) => {
    setWebsiteNotificationSettings(next);
    persistIfReal('websiteNotificationSettings', next);
    syncErpCollectionsToServer({ websiteNotificationSettings: next }, activeUser.name, activeRole);
    addToast('success', 'Website notification channels & triggers saved.');
  };
  const handleVerifyBankTransfer = async (
    orderId: number,
    decision: 'Verified' | 'Rejected' | 'Refunded' | 'Awaiting Verification',
    note?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await verifyBankTransferOnServer({ orderId, decision, note });
    if (!res.ok) {
      addToast('error', res.error || 'Failed to update Bank Transfer status.');
      return { ok: false, error: res.error };
    }
    if (res.order) {
      const next = orders.map((o) => (Number(o.id) === Number(orderId) ? res.order! : o));
      setOrders(next);
      persistIfReal('orders', next);
    }
    if (Array.isArray(res.bankMfsAccounts)) {
      setBankMfsAccounts(res.bankMfsAccounts);
      persistIfReal('bankMfsAccounts', res.bankMfsAccounts);
    }
    if (Array.isArray(res.financialTransactions)) {
      setFinancialTransactions(res.financialTransactions);
      persistIfReal('financialTransactions', res.financialTransactions);
    }
    if (Array.isArray(res.journalEntries)) {
      setJournalEntries(res.journalEntries);
      persistIfReal('journalEntries', res.journalEntries);
    }
    addToast('success', `Bank Transfer marked ${decision}.`);
    return { ok: true };
  };
  const handleProcessAffiliatePayout = async (payload: {
    action: 'approve' | 'payout';
    commissionIds?: string[];
    affiliatePhone?: string;
    affiliateName?: string;
    method?: 'bKash' | 'Nagad' | 'Bank Transfer' | 'Store Credit';
    referenceId?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    const res = await processAffiliatePayoutOnServer(payload);
    if (!res.ok) {
      addToast('error', res.error || 'Affiliate payout operation failed.');
      return { ok: false, error: res.error };
    }
    if (res.affiliateCommissions) {
      setAffiliateCommissions(res.affiliateCommissions);
      persistIfReal('affiliateCommissions', res.affiliateCommissions);
    }
    if (res.affiliatePayouts) {
      setAffiliatePayouts(res.affiliatePayouts);
      persistIfReal('affiliatePayouts', res.affiliatePayouts);
    }
    if (res.affiliates) {
      setAffiliates(res.affiliates);
      persistIfReal('affiliates', res.affiliates);
    }
    if (res.loyalty) {
      setLoyalty(res.loyalty);
      persistIfReal('loyalty', res.loyalty);
    }
    addToast('success', payload.action === 'approve' ? 'Commissions approved.' : 'Affiliate payout completed.');
    return { ok: true };
  };

  // Beauty Parlour CRUD & Workflow Handlers
  const handleSaveBeautyConfig = (next: BeautyParlourConfig) => {
    setBeautyConfig(next);
    persistIfReal('beautyParlourConfig', next);
    if (!isDemoModeActive()) {
      void saveBeautyCatalogOnServer({ beautyParlourConfig: next }).then((res) => {
        if (res.ok && res.beautyParlourConfig) {
          setBeautyConfig(res.beautyParlourConfig);
          persistIfReal('beautyParlourConfig', res.beautyParlourConfig);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync Beauty Parlour settings.');
        }
      });
    }
    addToast('success', lang === 'bn' ? 'বিউটি পার্লার সেটিংস সংরক্ষিত হয়েছে।' : 'Beauty Parlour settings saved.');
  };

  const handleSaveBeautyBranches = (next: BeautyBranch[]) => {
    setBeautyBranches(next);
    persistIfReal('beautyBranches', next);
    if (!isDemoModeActive()) {
      void saveBeautyCatalogOnServer({ beautyBranches: next }).then((res) => {
        if (res.ok && Array.isArray(res.beautyBranches)) {
          setBeautyBranches(res.beautyBranches);
          persistIfReal('beautyBranches', res.beautyBranches);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync beauty branches.');
        }
      });
    }
    addToast('success', lang === 'bn' ? 'শাখার তথ্য সংরক্ষিত হয়েছে।' : 'Beauty branches updated.');
  };

  const handleSaveBeautyCategories = (next: BeautyServiceCategory[]) => {
    setBeautyCategories(next);
    persistIfReal('beautyServiceCategories', next);
    if (!isDemoModeActive()) {
      void saveBeautyCatalogOnServer({ beautyServiceCategories: next }).then((res) => {
        if (res.ok && Array.isArray(res.beautyServiceCategories)) {
          setBeautyCategories(res.beautyServiceCategories);
          persistIfReal('beautyServiceCategories', res.beautyServiceCategories);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync beauty categories.');
        }
      });
    }
    addToast('success', lang === 'bn' ? 'সার্ভিস ক্যাটাগরি সংরক্ষিত হয়েছে।' : 'Beauty categories updated.');
  };

  const handleSaveBeautyServices = (next: BeautyService[]) => {
    setBeautyServices(next);
    persistIfReal('beautyServices', next);
    if (!isDemoModeActive()) {
      void saveBeautyCatalogOnServer({ beautyServices: next }).then((res) => {
        if (res.ok && Array.isArray(res.beautyServices)) {
          setBeautyServices(res.beautyServices);
          persistIfReal('beautyServices', res.beautyServices);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync beauty services.');
        }
      });
    }
    addToast('success', lang === 'bn' ? 'বিউটি সার্ভিস সংরক্ষিত হয়েছে।' : 'Beauty services updated.');
  };

  const handleSaveBeautyAddons = (next: BeautyServiceAddon[]) => {
    setBeautyAddons(next);
    persistIfReal('beautyAddons', next);
    if (!isDemoModeActive()) {
      void saveBeautyCatalogOnServer({ beautyAddons: next }).then((res) => {
        if (res.ok && Array.isArray(res.beautyAddons)) {
          setBeautyAddons(res.beautyAddons);
          persistIfReal('beautyAddons', res.beautyAddons);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync beauty add-ons.');
        }
      });
    }
    addToast('success', lang === 'bn' ? 'সার্ভিস অ্যাড-অন সংরক্ষিত হয়েছে।' : 'Beauty add-ons updated.');
  };

  const handleSaveBeautyPackages = (next: BeautyPackage[]) => {
    setBeautyPackages(next);
    persistIfReal('beautyPackages', next);
    if (!isDemoModeActive()) {
      void saveBeautyCatalogOnServer({ beautyPackages: next }).then((res) => {
        if (res.ok && Array.isArray(res.beautyPackages)) {
          setBeautyPackages(res.beautyPackages);
          persistIfReal('beautyPackages', res.beautyPackages);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync beauty packages.');
        }
      });
    }
    addToast('success', lang === 'bn' ? 'বিউটি প্যাকেজ সংরক্ষিত হয়েছে।' : 'Beauty packages updated.');
  };

  const handleSaveBeautySpecialists = (next: BeautySpecialist[]) => {
    setBeautySpecialists(next);
    persistIfReal('beautySpecialists', next);
    if (!isDemoModeActive()) {
      void saveBeautyCatalogOnServer({ beautySpecialists: next }).then((res) => {
        if (res.ok && Array.isArray(res.beautySpecialists)) {
          setBeautySpecialists(res.beautySpecialists);
          persistIfReal('beautySpecialists', res.beautySpecialists);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync beauty specialists.');
        }
      });
    }
    addToast('success', lang === 'bn' ? 'বিউটি স্পেশালিস্ট তালিকা সংরক্ষিত হয়েছে।' : 'Beauty specialists updated.');
  };

  const handleSaveBeautyGallery = (next: BeautyGalleryItem[]) => {
    setBeautyGallery(next);
    persistIfReal('beautyGallery', next);
    if (!isDemoModeActive()) {
      void saveBeautyCatalogOnServer({ beautyGallery: next }).then((res) => {
        if (res.ok && Array.isArray(res.beautyGallery)) {
          setBeautyGallery(res.beautyGallery);
          persistIfReal('beautyGallery', res.beautyGallery);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync beauty gallery.');
        }
      });
    }
    addToast('success', lang === 'bn' ? 'বিউটি গ্যালারি সংরক্ষিত হয়েছে।' : 'Beauty gallery updated.');
  };

  const handleCreateBeautyBooking = async (
    payload: Record<string, any>
  ): Promise<{ ok: boolean; booking?: BeautyBooking; error?: string }> => {
    if (String(payload.serviceLocation || 'in_parlour') !== 'in_parlour') {
      const msg = 'Only In-Parlour appointments are supported. Home service is not permitted.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }

    if (!isDemoModeActive()) {
      const res = await createAdminBeautyBooking(payload);
      if (res.ok && res.booking) {
        const next = [res.booking, ...beautyBookings];
        setBeautyBookings(next);
        persistIfReal('beautyBookings', next);
        addToast('success', `Booking ${res.booking.bookingNumber} created.`);
        return { ok: true, booking: res.booking };
      }
      if (res.status === 400 || res.status === 404 || res.status === 409) {
        addToast('error', res.error || 'Unable to create booking.');
        return { ok: false, error: res.error };
      }
    }

    // Client-side / Demo fallback when server session is unauthenticated or offline
    const branchId = String(payload.branchId || '').trim();
    const date = String(payload.date || '').trim();
    const startTime = String(payload.startTime || '').trim();
    const customerName = String(payload.customerName || '').trim();
    const customerPhone = String(payload.customerPhone || '').trim();
    const branch = beautyBranches.find((b) => b.id === branchId);
    if (!branch || !branch.isActive) {
      const msg = 'Selected parlour branch not found or inactive.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }
    if (!date || !startTime || !customerName || customerPhone.length < 10) {
      const msg = 'Branch, date, time slot, customer name, and mobile number are required.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }

    const bookingType: 'service' | 'package' = payload.bookingType === 'package' ? 'package' : 'service';
    const serviceSnapshots: BeautyBooking['serviceSnapshots'] = [];
    let baseSubtotal = 0;
    let totalDuration = 0;
    let maxBuffer = 0;
    let advanceRequiredAmount = 0;
    let pkgRecord: BeautyPackage | undefined;
    const eligibleUnion = new Set<string>();
    let resolvedServiceIds: string[] = [];

    if (bookingType === 'package') {
      pkgRecord = beautyPackages.find((p) => p.id === String(payload.packageId || ''));
      if (!pkgRecord) {
        const msg = 'Selected beauty package not found.';
        addToast('error', msg);
        return { ok: false, error: msg };
      }
      resolvedServiceIds = pkgRecord.includedServiceIds || [];
      baseSubtotal = Number(pkgRecord.packagePrice || 0);
      totalDuration = Number(pkgRecord.totalDurationMinutes || 60);
      maxBuffer = Number(pkgRecord.bufferMinutes || 15);
      advanceRequiredAmount = pkgRecord.advancePaymentRequired ? Number(pkgRecord.advanceAmountValue || 0) : 0;
      resolvedServiceIds.forEach((sid) => {
        const srv = beautyServices.find((s) => s.id === sid);
        if (srv) {
          serviceSnapshots.push({
            serviceId: srv.id,
            nameEn: srv.nameEn,
            nameBn: srv.nameBn,
            price: Number(srv.price || 0),
            durationMinutes: Number(srv.durationMinutes || 30),
          });
          (srv.eligibleStaffIds || []).forEach((stId) => eligibleUnion.add(stId));
        }
      });
    } else {
      const reqIds: string[] = Array.isArray(payload.serviceIds) ? payload.serviceIds.map(String) : [];
      const selectedServices = beautyServices.filter((s) => reqIds.includes(s.id));
      if (selectedServices.length === 0) {
        const msg = 'Please select at least one valid beauty service.';
        addToast('error', msg);
        return { ok: false, error: msg };
      }
      resolvedServiceIds = selectedServices.map((s) => s.id);
      for (const srv of selectedServices) {
        const unitPrice = Number(srv.price || 0);
        baseSubtotal += unitPrice;
        totalDuration += Number(srv.durationMinutes || 30);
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
          durationMinutes: Number(srv.durationMinutes || 30),
        });
        (srv.eligibleStaffIds || []).forEach((stId) => eligibleUnion.add(stId));
      }
    }

    const addonIds: string[] = Array.isArray(payload.addonIds) ? payload.addonIds.map(String) : [];
    const selectedAddons = beautyAddons.filter((a) => addonIds.includes(a.id));
    const addonSnapshots = selectedAddons.map((a) => ({
      addonId: a.id,
      nameEn: a.nameEn,
      nameBn: a.nameBn,
      price: Number(a.price || 0),
      durationMinutes: Number(a.durationMinutes || 0),
    }));
    const addonTotal = addonSnapshots.reduce((s, a) => s + a.price, 0);
    totalDuration = Math.max(15, totalDuration + addonSnapshots.reduce((s, a) => s + a.durationMinutes, 0));

    const staffSelectionType: 'preferred' | 'any_available' =
      payload.preferredStaffId && payload.preferredStaffId !== 'any' ? 'preferred' : 'any_available';
    const preferredStaffId = staffSelectionType === 'preferred' ? String(payload.preferredStaffId) : undefined;

    const slotResult = computeAvailableSlots({
      branch,
      specialists: beautySpecialists,
      existingBookings: beautyBookings,
      date,
      totalDurationMinutes: totalDuration,
      bufferMinutes: maxBuffer,
      eligibleStaffIds: eligibleUnion.size > 0 ? Array.from(eligibleUnion) : undefined,
      preferredStaffId,
    });
    if (slotResult.dateStatus !== 'open') {
      const msg = slotResult.reason || 'Selected branch date is closed or has no available staff.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }
    const matchedSlot = slotResult.slots.find((s) => s.time === startTime);
    if (!matchedSlot || !matchedSlot.available || matchedSlot.availableStaffIds.length === 0) {
      const msg = matchedSlot?.reason || 'Selected time slot conflicts with an existing booking or schedule.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }
    const assignedStaff = pickAssignedSpecialist({
      availableStaffIds: matchedSlot.availableStaffIds,
      specialists: beautySpecialists,
      existingBookings: beautyBookings,
      date,
      preferredStaffId,
    });
    if (!assignedStaff) {
      const msg = 'No eligible specialist is free for the chosen slot.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }

    const discountAmount = Math.max(0, Number(payload.discountAmount || 0));
    const totalAmount = Math.max(0, baseSubtotal + addonTotal - discountAmount);
    const paidAmount = Math.min(totalAmount, Math.max(0, Number(payload.paidAmount || 0)));
    const remainingAmount = Math.max(0, totalAmount - paidAmount);
    const paymentStatus: BeautyBooking['paymentStatus'] =
      paidAmount >= totalAmount && totalAmount > 0
        ? 'Paid'
        : paidAmount > 0
        ? 'Partially Paid'
        : 'Pending Payment';
    const safeMethod = (['Pay at Parlour', 'Cash', 'bKash', 'Nagad', 'Rocket', 'Bank'].includes(String(payload.paymentMethod))
      ? payload.paymentMethod
      : 'Pay at Parlour') as 'Pay at Parlour' | 'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank';

    let maxNum = beautyBookings.length;
    beautyBookings.forEach((b) => {
      const m = /(\d+)$/.exec(String(b.bookingNumber || ''));
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    });
    const bookingNumber = `ALV-BK-${String(maxNum + 1).padStart(5, '0')}`;
    const nowIso = new Date().toISOString();
    const initialStatus: BeautyBookingStatus = payload.initialStatus === 'Requested' ? 'Requested' : 'Confirmed';
    const source = (['Website', 'Admin', 'Phone', 'Walk-in'].includes(String(payload.source))
      ? payload.source
      : 'Admin') as BeautyBooking['source'];

    const newBooking: BeautyBooking = {
      id: `bb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
      addonIds: selectedAddons.map((a) => a.id),
      addonSnapshots,
      staffSelectionType,
      assignedStaffId: assignedStaff.id,
      assignedStaffNameEn: assignedStaff.nameEn,
      assignedStaffNameBn: assignedStaff.nameBn,
      date,
      startTime,
      endTime: minutesToTime(timeToMinutes(startTime) + totalDuration),
      totalDurationMinutes: totalDuration,
      bufferMinutes: maxBuffer,
      subtotal: baseSubtotal,
      addonTotal,
      discountAmount,
      couponCode: payload.couponCode ? String(payload.couponCode).toUpperCase() : undefined,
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
      bookingMode: initialStatus === 'Requested' ? 'request' : 'instant',
      status: initialStatus,
      source,
      chairOrRoom: payload.chairOrRoom ? String(payload.chairOrRoom) : undefined,
      specialNotes: payload.specialNotes ? String(payload.specialNotes) : undefined,
      adminNote: payload.adminNote ? String(payload.adminNote) : undefined,
      statusHistory: [
        {
          id: `bhist-${Date.now()}`,
          previousStatus: null,
          newStatus: initialStatus,
          actor: activeUser.name,
          actorRole: 'staff',
          timestamp: nowIso,
          reason: `Created via Admin Desk (${source})`,
        },
      ],
      customerId: payload.customerId ? String(payload.customerId) : undefined,
      customerName,
      customerPhone,
      customerEmail: payload.customerEmail ? String(payload.customerEmail) : undefined,
      rescheduledCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const next = [newBooking, ...beautyBookings];
    setBeautyBookings(next);
    persistIfReal('beautyBookings', next);
    auditService.logEvent({
      entityType: 'order',
      entityId: newBooking.id,
      action: 'CREATE',
      changedBy: { userId: activeUser.account, userName: activeUser.name, role: activeRole },
      details: `Created in-parlour booking ${bookingNumber} for ${customerName} (${date} ${startTime})`,
    });
    notificationService.addNotification({
      title: `Beauty Booking ${bookingNumber} (${initialStatus})`,
      message: `${customerName} • ${date} at ${startTime} (${branch.nameEn})`,
      module: 'system',
      severity: 'success',
    });
    addToast('success', `Booking ${bookingNumber} created.`);
    return { ok: true, booking: newBooking };
  };

  const handleBeautyBookingAction = async (
    bookingId: string,
    payload: Record<string, any>
  ): Promise<{ ok: boolean; booking?: BeautyBooking; error?: string }> => {
    if (!isDemoModeActive()) {
      const res = await performAdminBeautyBookingAction(bookingId, payload);
      if (res.ok && res.booking) {
        const next = beautyBookings.map((b) => (b.id === bookingId ? res.booking! : b));
        setBeautyBookings(next);
        persistIfReal('beautyBookings', next);
        addToast('success', `Booking ${res.booking.bookingNumber} updated.`);
        return { ok: true, booking: res.booking };
      }
      if (res.status === 400 || res.status === 404 || res.status === 409) {
        addToast('error', res.error || 'Booking action rejected.');
        return { ok: false, error: res.error };
      }
    }

    const idx = beautyBookings.findIndex((b) => b.id === bookingId);
    if (idx < 0) {
      const msg = 'Beauty booking not found.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }
    const booking = beautyBookings[idx];
    const action = String(payload.action || '').trim();
    const nowIso = new Date().toISOString();
    const nextBooking: BeautyBooking = { ...booking, updatedAt: nowIso };
    const history = [...(booking.statusHistory || [])];

    const statusMap: Record<string, BeautyBookingStatus> = {
      confirm: 'Confirmed',
      reject: 'Rejected',
      cancel: 'Cancelled',
      checkin: 'Checked In',
      start_service: 'In Progress',
      complete: 'Completed',
      no_show: 'No Show',
    };

    if (action in statusMap) {
      const target = statusMap[action];
      if (!isValidStatusTransition(booking.status, target)) {
        const msg = `Invalid status transition from ${booking.status} to ${target}.`;
        addToast('error', msg);
        return { ok: false, error: msg };
      }
      nextBooking.status = target;
      if (action === 'cancel' || action === 'reject') {
        nextBooking.cancellationReason = payload.reason ? String(payload.reason) : `${action} by admin`;
        nextBooking.cancelledAt = nowIso;
      }
      history.push({
        id: `bhist-${Date.now()}`,
        previousStatus: booking.status,
        newStatus: target,
        actor: activeUser.name,
        actorRole: 'staff',
        timestamp: nowIso,
        reason: payload.reason ? String(payload.reason) : undefined,
      });
    } else if (action === 'reschedule') {
      if (!isValidStatusTransition(booking.status, 'Rescheduled')) {
        const msg = `Booking in ${booking.status} status cannot be rescheduled.`;
        addToast('error', msg);
        return { ok: false, error: msg };
      }
      const newDate = String(payload.date || booking.date);
      const newStart = String(payload.startTime || booking.startTime);
      const targetBranchId = String(payload.branchId || booking.branchId);
      const targetStaffId = payload.staffId ? String(payload.staffId) : booking.assignedStaffId;
      const branch = beautyBranches.find((b) => b.id === targetBranchId);
      if (!branch) return { ok: false, error: 'Target branch not found.' };
      const slotCheck = computeAvailableSlots({
        branch,
        specialists: beautySpecialists,
        existingBookings: beautyBookings,
        date: newDate,
        totalDurationMinutes: booking.totalDurationMinutes,
        bufferMinutes: booking.bufferMinutes,
        preferredStaffId: targetStaffId && targetStaffId !== 'any' ? targetStaffId : undefined,
        excludeBookingId: booking.id,
      });
      const slot = slotCheck.slots.find((s) => s.time === newStart);
      if (slotCheck.dateStatus !== 'open' || !slot || !slot.available) {
        const msg = slot?.reason || slotCheck.reason || 'Selected reschedule slot is unavailable.';
        addToast('error', msg);
        return { ok: false, error: msg };
      }
      const sp = pickAssignedSpecialist({
        availableStaffIds: slot.availableStaffIds,
        specialists: beautySpecialists,
        existingBookings: beautyBookings,
        date: newDate,
        preferredStaffId: targetStaffId,
      });
      if (!sp) return { ok: false, error: 'No specialist available for selected slot.' };
      nextBooking.branchId = branch.id;
      nextBooking.branchNameEn = branch.nameEn;
      nextBooking.branchNameBn = branch.nameBn;
      nextBooking.date = newDate;
      nextBooking.startTime = newStart;
      nextBooking.endTime = minutesToTime(timeToMinutes(newStart) + booking.totalDurationMinutes);
      nextBooking.assignedStaffId = sp.id;
      nextBooking.assignedStaffNameEn = sp.nameEn;
      nextBooking.assignedStaffNameBn = sp.nameBn;
      nextBooking.status = 'Confirmed';
      nextBooking.rescheduledCount = (booking.rescheduledCount || 0) + 1;
      history.push({
        id: `bhist-${Date.now()}`,
        previousStatus: booking.status,
        newStatus: 'Confirmed',
        actor: activeUser.name,
        actorRole: 'staff',
        timestamp: nowIso,
        reason: payload.reason ? String(payload.reason) : `Rescheduled to ${newDate} ${newStart}`,
      });
    } else if (action === 'assign_staff' || action === 'assign_branch') {
      const targetBranchId = String(payload.branchId || booking.branchId);
      const branch = beautyBranches.find((b) => b.id === targetBranchId);
      const sp = beautySpecialists.find((s) => s.id === String(payload.staffId || booking.assignedStaffId || ''));
      if (!branch || !sp) return { ok: false, error: 'Branch or specialist not found.' };
      nextBooking.branchId = branch.id;
      nextBooking.branchNameEn = branch.nameEn;
      nextBooking.branchNameBn = branch.nameBn;
      nextBooking.assignedStaffId = sp.id;
      nextBooking.assignedStaffNameEn = sp.nameEn;
      nextBooking.assignedStaffNameBn = sp.nameBn;
      history.push({
        id: `bhist-${Date.now()}`,
        previousStatus: booking.status,
        newStatus: booking.status,
        actor: activeUser.name,
        actorRole: 'staff',
        timestamp: nowIso,
        reason: `Assigned ${sp.nameEn} (${branch.nameEn})`,
      });
    } else if (action === 'add_payment') {
      const amount = Math.max(0, Number(payload.amount || 0));
      if (amount <= 0) return { ok: false, error: 'Payment amount must be greater than zero.' };
      const newPaid = Math.min(booking.totalAmount, Number(booking.paidAmount || 0) + amount);
      const newRem = Math.max(0, booking.totalAmount - newPaid);
      nextBooking.paidAmount = newPaid;
      nextBooking.remainingAmount = newRem;
      nextBooking.paymentStatus = newRem === 0 && booking.totalAmount > 0 ? 'Paid' : 'Partially Paid';
      nextBooking.paymentRecords = [
        ...(booking.paymentRecords || []),
        {
          id: `bpay-${Date.now()}`,
          method: (payload.method || 'Cash') as any,
          paymentOption: newRem === 0 ? 'full' : 'advance',
          amount,
          referenceTrxId: payload.referenceTrxId,
          senderNumber: payload.senderNumber,
          paidAt: nowIso,
          verified: true,
        },
      ];
    } else if (action === 'refund') {
      const refundAmt = Math.max(0, Number(payload.amount || booking.paidAmount || 0));
      nextBooking.refundAmount = refundAmt;
      nextBooking.paymentStatus = 'Refunded';
      nextBooking.refundStatus = refundAmt >= Number(booking.paidAmount || 0) ? 'Eligible Full Refund' : 'Partial After Fee';
      history.push({
        id: `bhist-${Date.now()}`,
        previousStatus: booking.status,
        newStatus: booking.status,
        actor: activeUser.name,
        actorRole: 'staff',
        timestamp: nowIso,
        reason: `Refunded ৳${refundAmt}`,
      });
    } else if (action === 'update_notes') {
      if (payload.adminNote !== undefined) nextBooking.adminNote = String(payload.adminNote);
      if (payload.staffNote !== undefined) nextBooking.staffNote = String(payload.staffNote);
      if (payload.chairOrRoom !== undefined) nextBooking.chairOrRoom = String(payload.chairOrRoom);
    }

    nextBooking.statusHistory = history;
    const next = beautyBookings.map((b) => (b.id === bookingId ? nextBooking : b));
    setBeautyBookings(next);
    persistIfReal('beautyBookings', next);
    addToast('success', `Booking ${nextBooking.bookingNumber} updated.`);
    return { ok: true, booking: nextBooking };
  };

  const handleToggleBeautyBlockedSlot = async (
    payload: Record<string, any>
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isDemoModeActive()) {
      const res = await toggleBeautyBranchBlockedSlot(payload);
      if (res.ok && res.branch) {
        const next = beautyBranches.map((b) => (b.id === res.branch!.id ? res.branch! : b));
        setBeautyBranches(next);
        persistIfReal('beautyBranches', next);
        addToast('success', payload.op === 'unblock' ? 'Slot unblocked.' : 'Slot blocked.');
        return { ok: true };
      }
      if (res.status === 400 || res.status === 404) {
        addToast('error', res.error || 'Failed to update blocked slot.');
        return { ok: false, error: res.error };
      }
    }

    const branchId = String(payload.branchId || '').trim();
    const branch = beautyBranches.find((b) => b.id === branchId);
    if (!branch) return { ok: false, error: 'Branch not found.' };
    const blocked = [...(branch.blockedSlots || [])];
    const nextBlocked =
      payload.op === 'unblock'
        ? blocked.filter((s) => s.id !== String(payload.blockId || ''))
        : [
            {
              id: `blk-${Date.now()}`,
              date: String(payload.date || ''),
              startTime: String(payload.startTime || ''),
              endTime: String(payload.endTime || ''),
              staffId: payload.staffId ? String(payload.staffId) : undefined,
              reason: payload.reason ? String(payload.reason) : 'Admin blocked slot',
            },
            ...blocked,
          ];
    const nextBranches = beautyBranches.map((b) => (b.id === branchId ? { ...b, blockedSlots: nextBlocked } : b));
    setBeautyBranches(nextBranches);
    persistIfReal('beautyBranches', nextBranches);
    addToast('success', payload.op === 'unblock' ? 'Slot unblocked.' : 'Slot blocked.');
    return { ok: true };
  };

  const handleBeautyReviewAction = async (
    reviewId: string,
    payload: { action: 'approve' | 'reject' | 'hide' | 'reply' | 'report' | 'delete'; reply?: string }
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isDemoModeActive()) {
      const res = await performBeautyReviewAction(reviewId, payload);
      if (res.ok) {
        const next =
          payload.action === 'delete'
            ? customerReviews.filter((r) => r.id !== reviewId)
            : customerReviews.map((r) => (r.id === reviewId && res.review ? res.review : r));
        setCustomerReviews(next);
        persistIfReal('customerReviews', next);
        addToast('success', 'Review updated.');
        return { ok: true };
      }
      if (res.status === 400 || res.status === 404) {
        addToast('error', res.error || 'Review action failed.');
        return { ok: false, error: res.error };
      }
    }

    const next =
      payload.action === 'delete'
        ? customerReviews.filter((r) => r.id !== reviewId)
        : customerReviews.map((r) => {
            if (r.id !== reviewId) return r;
            if (payload.action === 'approve') return { ...r, status: 'Approved' as const };
            if (payload.action === 'reject') return { ...r, status: 'Rejected' as const };
            if (payload.action === 'hide') return { ...r, status: 'Hidden' as const };
            if (payload.action === 'reply') return { ...r, reply: String(payload.reply || '').trim() };
            if (payload.action === 'report') return { ...r, reportedCount: Number(r.reportedCount || 0) + 1 };
            return r;
          });
    setCustomerReviews(next);
    persistIfReal('customerReviews', next);
    addToast('success', 'Review updated.');
    return { ok: true };
  };

  // Courier Handlers
  const handleSaveCourier = (c: CourierServiceType) => {
    const exists = couriers.some((item) => item.id === c.id);
    let next = exists ? couriers.map((item) => (item.id === c.id ? c : item)) : [...couriers, c];
    if (c.isDefault) {
      next = next.map((item) => ({ ...item, isDefault: item.id === c.id }));
    }
    setCouriers(next);
    persistIfReal('couriers', next);
    if (!isDemoModeActive()) {
      void saveCourierOnServer(c).then((res) => {
        if (res.ok && Array.isArray(res.couriers)) {
          setCouriers(res.couriers);
          persistIfReal('couriers', res.couriers);
          courierService.hydrateFromServerBootstrap({ couriers: res.couriers });
          addToast('success', getToastMessage('courier_saved', lang, { name: c.name }));
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to save courier on server.');
        }
      });
      return;
    }
    addToast('success', getToastMessage('courier_saved', lang, { name: c.name }));
  };

  const handleDeleteCourier = (id: number) => {
    const next = couriers.filter((c) => c.id !== id);
    setCouriers(next);
    persistIfReal('couriers', next);
    if (!isDemoModeActive()) {
      void deleteCourierOnServer(id).then((res) => {
        if (res.ok && Array.isArray(res.couriers)) {
          setCouriers(res.couriers);
          persistIfReal('couriers', res.couriers);
          courierService.hydrateFromServerBootstrap({ couriers: res.couriers });
          addToast('info', getToastMessage('courier_deleted', lang));
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to delete courier on server.');
        }
      });
      return;
    }
    addToast('info', getToastMessage('courier_deleted', lang));
  };

  // COD Settlement Handlers
  const handleSaveSettlement = (st: CodSettlement) => {
    const exists = settlements.some((s) => s.id === st.id);
    const next = exists ? settlements.map((s) => (s.id === st.id ? st : s)) : [st, ...settlements];
    setSettlements(next);
    persistIfReal('codSettlement', next);
    if (!isDemoModeActive()) {
      void saveCodSettlementOnServer(st).then((res) => {
        if (res.ok && res.settlement) {
          setSettlements((prev) => {
            const hasRow = prev.some((s) => s.id === res.settlement!.id);
            const updated = hasRow
              ? prev.map((s) => (s.id === res.settlement!.id ? res.settlement! : s))
              : [res.settlement!, ...prev];
            persistIfReal('codSettlement', updated);
            return updated;
          });
          addToast('success', getToastMessage('settlement_saved', lang));
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to save COD settlement on server.');
        }
      });
      return;
    }
    addToast('success', getToastMessage('settlement_saved', lang));
  };

  // Expenses & Reconciliation Handlers
  const handleSaveExpense = (exp: ExpenseRecord) => {
    const exists = expenses.some((e) => e.id === exp.id);
    const next = exists ? expenses.map((e) => (e.id === exp.id ? exp : e)) : [exp, ...expenses];
    setExpenses(next);
    persistIfReal('expenses', next);
    if (!isDemoModeActive()) {
      void saveExpensesOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.expenses)) {
          setExpenses(res.expenses);
          persistIfReal('expenses', res.expenses);
          if (Array.isArray(res.bankMfsAccounts)) {
            setBankMfsAccounts(res.bankMfsAccounts);
            persistIfReal('bankMfsAccounts', res.bankMfsAccounts);
          }
          if (Array.isArray(res.financialTransactions)) {
            setFinancialTransactions(res.financialTransactions);
            persistIfReal('financialTransactions', res.financialTransactions);
          }
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync expense.');
        }
      });
    }
    addToast('success', getToastMessage('expense_added', lang, { amount: exp.amount }));
  };

  const handleSaveExpenses = (next: ExpenseRecord[]) => {
    setExpenses(next);
    persistIfReal('expenses', next);
    if (!isDemoModeActive()) {
      void saveExpensesOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.expenses)) {
          setExpenses(res.expenses);
          persistIfReal('expenses', res.expenses);
          if (Array.isArray(res.bankMfsAccounts)) {
            setBankMfsAccounts(res.bankMfsAccounts);
            persistIfReal('bankMfsAccounts', res.bankMfsAccounts);
          }
          if (Array.isArray(res.financialTransactions)) {
            setFinancialTransactions(res.financialTransactions);
            persistIfReal('financialTransactions', res.financialTransactions);
          }
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to save expenses.');
        }
      });
    }
  };

  const handleSaveReconciliation = (rec: ReconciliationRecord) => {
    const exists = reconciliations.some((r) => r.id === rec.id);
    const next = exists ? reconciliations.map((r) => (r.id === rec.id ? rec : r)) : [rec, ...reconciliations];
    setReconciliations(next);
    persistIfReal('reconciliation', next);
    if (!isDemoModeActive()) {
      void saveReconciliationsOnServer({ reconciliations: next }).then((res) => {
        if (res.ok && Array.isArray(res.reconciliations)) {
          setReconciliations(res.reconciliations);
          persistIfReal('reconciliation', res.reconciliations);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync reconciliation record.');
        }
      });
    }
    addToast('success', getToastMessage('reconciliation_updated', lang));
  };

  // Website & Landing Handlers
  const handleSaveWebsite = (w: Website) => {
    const exists = websites.some((item) => item.id === w.id);
    const next = exists ? websites.map((item) => (item.id === w.id ? w : item)) : [...websites, w];
    setWebsites(next);
    persistIfReal('websites', next);
    addToast('success', getToastMessage('website_saved', lang, { name: w.name }));
  };

  const handleDeleteWebsite = (id: number) => {
    const next = websites.filter((w) => w.id !== id);
    setWebsites(next);
    persistIfReal('websites', next);
    addToast('info', getToastMessage('website_removed', lang));
  };

  const handleSaveLanding = async (l: LandingPage) => {
    const isPublishing = l.status === 'Published' || l.status === 'Active' || l.status === 'Scheduled';
    if (
      isPublishing &&
      !permissionService.hasPermission(activeRole, 'publish_landing_pages', activeUser.grantedPermissions) &&
      !permissionService.hasPermission(activeRole, 'landing_pages.publish', activeUser.grantedPermissions)
    ) {
      addToast('error', getToastMessage('landing_publish_denied', lang, { role: activeRole }));
      return;
    }

    const rawSlug =
      String(l.slug || l.name || '')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '') || `landing-${l.id}`;
    const conflict = landings.find(
      (item) => item.id !== l.id && String(item.slug || '').toLowerCase() === rawSlug
    );
    const uniqueSlug = conflict ? `${rawSlug}-${String(l.id).slice(-4)}` : rawSlug;

    const prevRecord = landings.find((item) => item.id === l.id);
    const nowDate = new Date().toISOString().slice(0, 10);
    const auditEntry = {
      id: `lp-aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      user: activeUser.name || config.user,
      role: activeRole,
      action: prevRecord ? `Updated (${l.status})` : `Created (${l.status})`,
      details: `${l.name} (/${uniqueSlug})`,
    };

    const prevHistory = prevRecord?.versionHistory || l.versionHistory || [];
    const nextVer = (l.version || prevRecord?.version || 0) + 1;
    const nowIso = new Date().toISOString();
    const versionEntry = {
      id: `lp-ver-${Date.now()}`,
      versionNumber: nextVer,
      savedAt: nowIso,
      savedBy: activeUser.name || activeRole,
      status: l.status,
      blocks: Array.isArray(l.blocks) ? l.blocks : undefined,
      importedCode: l.importedCode || undefined,
    };

    const enrichedLanding: LandingPage = {
      ...l,
      slug: uniqueSlug,
      version: nextVer,
      versionHistory: [versionEntry, ...prevHistory].slice(0, 5),
      draftPreviewToken: l.draftPreviewToken || prevRecord?.draftPreviewToken,
      createdAt: prevRecord?.createdAt || l.createdAt || nowDate,
      createdBy: prevRecord?.createdBy || l.createdBy || activeUser.name || activeRole,
      updatedBy: activeUser.name || activeRole,
      updatedAt: nowDate,
      lastPublishedAt:
        l.status === 'Published' || l.status === 'Active'
          ? l.lastPublishedAt || nowIso
          : l.lastPublishedAt,
      auditTrail: [auditEntry, ...(l.auditTrail || prevRecord?.auditTrail || [])].slice(0, 40),
    };

    // Auto-create 301 redirect if a published page changes its slug
    if (
      prevRecord &&
      prevRecord.slug &&
      prevRecord.slug !== uniqueSlug &&
      (prevRecord.status === 'Published' || prevRecord.status === 'Active')
    ) {
      const fromSlug = prevRecord.slug.toLowerCase();
      const newRule: LandingRedirectRule = {
        id: `redir-${Date.now()}`,
        fromSlug,
        toSlug: uniqueSlug,
        targetPageId: enrichedLanding.id,
        statusCode: 301,
        isActive: true,
        hits: 0,
        createdBy: activeUser.name || activeRole,
        createdAt: new Date().toISOString(),
      };
      const nextRedirects = landingRedirects.some((r) => r.fromSlug.toLowerCase() === fromSlug)
        ? landingRedirects.map((r) => (r.fromSlug.toLowerCase() === fromSlug ? { ...r, toSlug: uniqueSlug, targetPageId: enrichedLanding.id, isActive: true } : r))
        : [newRule, ...landingRedirects];
      setLandingRedirects(nextRedirects);
      persistIfReal('landingRedirects', nextRedirects);
    }

    const exists = Boolean(prevRecord);
    const next = exists ? landings.map((item) => (item.id === l.id ? enrichedLanding : item)) : [enrichedLanding, ...landings];
    setLandings(next);
    persistIfReal('landings', next);
    const res = await syncLandingSaveToServer(enrichedLanding, activeUser.name || config.user, activeRole);
    if (res.landing && !isDemoModeActive()) {
      const serverSynced = next.map((item) => (item.id === res.landing!.id ? res.landing! : item));
      setLandings(serverSynced);
      persistIfReal('landings', serverSynced);
    }
    if (res.landingRedirects && !isDemoModeActive()) {
      setLandingRedirects(res.landingRedirects);
      persistIfReal('landingRedirects', res.landingRedirects);
    }
    addToast(
      'success',
      l.status === 'Published' || l.status === 'Active'
        ? getToastMessage('landing_published', lang, { name: enrichedLanding.name })
        : getToastMessage('landing_saved', lang, { name: enrichedLanding.name, status: enrichedLanding.status })
    );
  };

  const handleDeleteLanding = async (id: number) => {
    if (
      !permissionService.canPerformAction(activeRole, 'delete') &&
      !permissionService.hasPermission(activeRole, 'landing_pages.delete', activeUser.grantedPermissions)
    ) {
      addToast('error', getToastMessage('landing_delete_denied', lang, { role: activeRole }));
      return;
    }
    const next = landings.filter((l) => l.id !== id);
    const nextRedirects = landingRedirects.filter((r) => r.targetPageId !== id);
    setLandings(next);
    setLandingRedirects(nextRedirects);
    persistIfReal('landings', next);
    persistIfReal('landingRedirects', nextRedirects);
    await syncLandingDeleteToServer(id, activeUser.name || config.user, activeRole);
    addToast('info', getToastMessage('landing_deleted', lang));
  };

  const handleSaveLandingRedirects = (next: LandingRedirectRule[]) => {
    setLandingRedirects(next);
    persistIfReal('landingRedirects', next);
    syncErpCollectionsToServer({ landingRedirects: next }, activeUser.name || config.user, activeRole);
    addToast('success', lang === 'bn' ? 'ইউআরএল রিডাইরেক্ট নিয়ম সংরক্ষিত হয়েছে।' : 'URL redirect rules updated.');
  };

  const handleSaveLandingForm = async (form: LandingFormDefinition) => {
    const exists = landingForms.some((f) => f.id === form.id);
    const next = exists ? landingForms.map((f) => (f.id === form.id ? form : f)) : [form, ...landingForms];
    setLandingForms(next);
    persistIfReal('landingForms', next);
    if (!isDemoModeActive()) {
      try {
        const res = await landingV2Service.saveForm(form);
        if (res.form) {
          const synced = next.map((f) => (f.id === res.form.id ? res.form : f));
          setLandingForms(synced);
          persistIfReal('landingForms', synced);
        }
      } catch (err: any) {
        addToast('error', err?.message || 'Failed to save landing form.');
        return;
      }
    }
    addToast('success', lang === 'bn' ? 'ফর্ম সংরক্ষিত হয়েছে।' : 'Landing form saved.');
  };

  const handleDeleteLandingForm = async (id: string) => {
    const next = landingForms.filter((f) => f.id !== id);
    setLandingForms(next);
    persistIfReal('landingForms', next);
    if (!isDemoModeActive()) {
      try {
        await landingV2Service.deleteForm(id);
      } catch (err: any) {
        addToast('error', err?.message || 'Failed to delete landing form.');
        return;
      }
    }
    addToast('info', lang === 'bn' ? 'ফর্ম মুছে ফেলা হয়েছে।' : 'Landing form deleted.');
  };

  const handleUpdateLandingLead = async (lead: LandingLeadSubmission) => {
    const exists = landingLeads.some((l) => l.id === lead.id);
    const next = exists ? landingLeads.map((l) => (l.id === lead.id ? lead : l)) : [lead, ...landingLeads];
    setLandingLeads(next);
    persistIfReal('landingLeads', next);
    if (!isDemoModeActive()) {
      try {
        const res = await landingV2Service.updateLead(lead);
        if (res.lead) {
          const synced = next.map((l) => (l.id === res.lead.id ? res.lead : l));
          setLandingLeads(synced);
          persistIfReal('landingLeads', synced);
        }
      } catch (err: any) {
        addToast('error', err?.message || 'Failed to update lead.');
        return;
      }
    }
    addToast('success', lang === 'bn' ? 'লিড আপডেট হয়েছে।' : 'Lead updated.');
  };

  const handleSaveLandingLeadSettings = async (settings: LandingLeadSettings) => {
    setLandingLeadSettings(settings);
    persistIfReal('landingLeadSettings', settings);
    if (!isDemoModeActive()) {
      try {
        await landingV2Service.saveLeadSettings(settings);
      } catch (err: any) {
        addToast('error', err?.message || 'Failed to save lead settings.');
        return;
      }
    }
    addToast('success', lang === 'bn' ? 'লিড সেটিংস সংরক্ষিত হয়েছে।' : 'Lead capture settings saved.');
  };

  const handleSaveLandingAbExperiment = async (exp: LandingAbExperiment) => {
    const exists = landingAbExperiments.some((e) => e.id === exp.id);
    const next = exists ? landingAbExperiments.map((e) => (e.id === exp.id ? exp : e)) : [exp, ...landingAbExperiments];
    setLandingAbExperiments(next);
    persistIfReal('landingAbExperiments', next);
    if (!isDemoModeActive()) {
      try {
        const res = await landingV2Service.saveAbExperiment(exp);
        if (res.experiment) {
          const synced = next.map((e) => (e.id === res.experiment.id ? res.experiment : e));
          setLandingAbExperiments(synced);
          persistIfReal('landingAbExperiments', synced);
        }
      } catch (err: any) {
        addToast('error', err?.message || 'Failed to save A/B test.');
        return;
      }
    }
    addToast('success', lang === 'bn' ? 'এ/বি টেস্ট সংরক্ষিত হয়েছে।' : 'A/B experiment saved.');
  };

  const handleUpdateLandingAbStatus = async (id: string, status: LandingAbExperiment['status']) => {
    if (!isDemoModeActive()) {
      try {
        const res = await landingV2Service.updateAbStatus(id, status);
        if (res.experiment) {
          const next = landingAbExperiments.map((e) => {
            if (e.id === res.experiment.id) return res.experiment;
            if (status === 'Running' && e.landingPageId === res.experiment.landingPageId && e.status === 'Running') {
              return { ...e, status: 'Paused' as const };
            }
            return e;
          });
          setLandingAbExperiments(next);
          persistIfReal('landingAbExperiments', next);
        }
      } catch (err: any) {
        addToast('error', err?.message || 'Failed to update A/B test status.');
        return;
      }
    } else {
      const next = landingAbExperiments.map((e) => (e.id === id ? { ...e, status } : e));
      setLandingAbExperiments(next);
    }
    addToast('success', lang === 'bn' ? 'এ/বি টেস্ট স্ট্যাটাস আপডেট হয়েছে।' : `Experiment marked ${status}.`);
  };

  const handleSelectLandingAbWinner = async (id: string, winner: 'A' | 'B', applyToPage = true) => {
    if (!isDemoModeActive()) {
      try {
        const res = await landingV2Service.selectAbWinner(id, winner, applyToPage);
        if (res.experiment) {
          const nextExp = landingAbExperiments.map((e) => (e.id === res.experiment.id ? res.experiment : e));
          setLandingAbExperiments(nextExp);
          persistIfReal('landingAbExperiments', nextExp);
        }
        if (res.landing) {
          const nextLp = landings.map((l) => (l.id === res.landing!.id ? res.landing! : l));
          setLandings(nextLp);
          persistIfReal('landings', nextLp);
        }
      } catch (err: any) {
        addToast('error', err?.message || 'Failed to apply A/B winner.');
        return;
      }
    } else {
      const nextExp = landingAbExperiments.map((e) => (e.id === id ? { ...e, winner, status: 'Completed' as const } : e));
      setLandingAbExperiments(nextExp);
    }
    addToast('success', lang === 'bn' ? `ভ্যারিয়েন্ট ${winner} বিজয়ী হিসেবে প্রয়োগ হয়েছে।` : `Winner Variant ${winner} selected and applied.`);
  };

  const handleRestoreLandingBackup = async (backupJson: unknown) => {
    if (isDemoModeActive()) {
      return { ok: false, error: 'Backup restore requires Live mode.' };
    }
    try {
      const res = await landingV2Service.restoreLandingBackup(backupJson);
      if (res.ok && res.landing) {
        const next = [res.landing, ...landings];
        setLandings(next);
        persistIfReal('landings', next);
        addToast('success', lang === 'bn' ? 'ব্যাকআপ থেকে ড্রাফট পেজ রিস্টোর হয়েছে।' : 'Landing page restored as Draft from backup.');
      }
      return res;
    } catch (err: any) {
      const msg = err?.message || 'Restore failed.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }
  };

  const handleSaveMarketingAutomations = (next: MarketingAutomation[]) => {
    setMarketingAutomations(next);
    persistIfReal('marketingAutomations', next);
    syncErpCollectionsToServer({ marketingAutomations: next }, activeUser.name || config.user, activeRole);
  };

  const handleSaveMarketingAudiences = (next: MarketingAudience[]) => {
    setMarketingAudiences(next);
    persistIfReal('marketingAudiences', next);
    syncErpCollectionsToServer({ marketingAudiences: next }, activeUser.name || config.user, activeRole);
  };

  const handleSaveMarketingEmailCampaigns = (next: MarketingEmailCampaign[]) => {
    setMarketingEmailCampaigns(next);
    persistIfReal('marketingEmailCampaigns', next);
    syncErpCollectionsToServer({ marketingEmailCampaigns: next }, activeUser.name || config.user, activeRole);
  };

  const handleSaveMarketingForms = (next: MarketingForm[]) => {
    setMarketingForms(next);
    persistIfReal('marketingForms', next);
    syncErpCollectionsToServer({ marketingForms: next }, activeUser.name || config.user, activeRole);
  };

  const handleSaveMarketingChannels = (next: MarketingChannelConnection[]) => {
    setMarketingChannels(next);
    persistIfReal('marketingChannels', next);
    syncErpCollectionsToServer({ marketingChannels: next }, activeUser.name || config.user, activeRole);
  };

  const handleSaveMarketingCalendarReminders = (next: MarketingCalendarReminder[]) => {
    setMarketingCalendarReminders(next);
    persistIfReal('marketingCalendarReminders', next);
    syncErpCollectionsToServer({ marketingCalendarReminders: next }, activeUser.name || config.user, activeRole);
  };

  const handleSaveSavedMarketingReports = (next: SavedMarketingReport[]) => {
    setSavedMarketingReports(next);
    persistIfReal('savedMarketingReports', next);
    syncErpCollectionsToServer({ savedMarketingReports: next }, activeUser.name || config.user, activeRole);
  };

  const handleSaveChartOfAccounts = (next: FinanceAccountRecord[]) => {
    setChartOfAccounts(next);
    persistIfReal('chartOfAccounts', next);
    if (!isDemoModeActive()) {
      void saveChartOfAccountsOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.chartOfAccounts)) {
          setChartOfAccounts(res.chartOfAccounts);
          persistIfReal('chartOfAccounts', res.chartOfAccounts);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync chart of accounts.');
        }
      });
    }
  };

  const handleSaveJournalEntries = (next: FinanceJournalEntry[]) => {
    setJournalEntries(next);
    persistIfReal('journalEntries', next);
    if (!isDemoModeActive()) {
      void saveJournalEntriesOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.journalEntries)) {
          setJournalEntries(res.journalEntries);
          persistIfReal('journalEntries', res.journalEntries);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to post journal entries.');
        }
      });
    }
  };

  const handleSaveTaxRules = (next: FinanceTaxRule[]) => {
    setTaxRules(next);
    persistIfReal('taxRules', next);
    if (!isDemoModeActive()) {
      void saveTaxRulesOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.taxRules)) {
          setTaxRules(res.taxRules);
          persistIfReal('taxRules', res.taxRules);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync tax rules.');
        }
      });
    }
  };

  const handleSaveTaxRecords = (next: FinanceTaxRecord[]) => {
    setTaxRecords(next);
    persistIfReal('taxRecords', next);
    if (!isDemoModeActive()) {
      void saveTaxRecordsOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.taxRecords)) {
          setTaxRecords(res.taxRecords);
          persistIfReal('taxRecords', res.taxRecords);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync tax filings.');
        }
      });
    }
  };

  const handleSaveFinanceBudgets = (next: FinanceBudgetPlan[]) => {
    setFinanceBudgets(next);
    persistIfReal('financeBudgets', next);
    if (!isDemoModeActive()) {
      void saveFinanceBudgetsOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.financeBudgets)) {
          setFinanceBudgets(res.financeBudgets);
          persistIfReal('financeBudgets', res.financeBudgets);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync budgets.');
        }
      });
    }
  };

  const handleSaveHrVacancies = (next: HrJobVacancy[]) => {
    setHrVacancies(next);
    persistIfReal('hrVacancies', next);
    if (!isDemoModeActive()) void saveHrCollectionOnServer({ hrVacancies: next });
  };
  const handleSaveHrCandidates = (next: HrCandidate[]) => {
    setHrCandidates(next);
    persistIfReal('hrCandidates', next);
    if (!isDemoModeActive()) void saveHrCollectionOnServer({ hrCandidates: next });
  };
  const handleSaveHrOnboardings = (next: HrOnboardingRecord[]) => {
    setHrOnboardings(next);
    persistIfReal('hrOnboardings', next);
    if (!isDemoModeActive()) void saveHrCollectionOnServer({ hrOnboardings: next });
  };
  const handleSaveHrTrainings = (next: HrTrainingProgram[]) => {
    setHrTrainings(next);
    persistIfReal('hrTrainings', next);
    if (!isDemoModeActive()) void saveHrCollectionOnServer({ hrTrainings: next });
  };
  const handleSaveHrEmployeeDocuments = (next: HrEmployeeDocument[]) => {
    setHrEmployeeDocuments(next);
    persistIfReal('hrEmployeeDocuments', next);
    if (!isDemoModeActive()) void saveHrCollectionOnServer({ hrEmployeeDocuments: next });
  };
  const handleSaveHrProfileRequests = (next: HrProfileUpdateRequest[]) => {
    setHrProfileRequests(next);
    persistIfReal('hrProfileRequests', next);
    if (!isDemoModeActive()) void saveHrCollectionOnServer({ hrProfileRequests: next });
  };
  const handleSaveHrNotices = (next: HrStaffNotice[]) => {
    setHrNotices(next);
    persistIfReal('hrNotices', next);
    if (!isDemoModeActive()) void saveHrCollectionOnServer({ hrNotices: next });
  };
  const handleSaveHrHolidays = (next: HrHolidayItem[]) => {
    setHrHolidays(next);
    persistIfReal('hrHolidays', next);
    if (!isDemoModeActive()) void saveHrCollectionOnServer({ hrHolidays: next });
  };
  const handleSaveHrOffboardings = (next: HrOffboardingRecord[]) => {
    setHrOffboardings(next);
    persistIfReal('hrOffboardings', next);
    if (!isDemoModeActive()) void saveHrCollectionOnServer({ hrOffboardings: next });
  };

  const handleSaveHrCustomRoles = (next: HrCustomRoleRecord[]) => {
    setHrCustomRoles(next);
    persistIfReal('hrCustomRoles', next);
    if (!isDemoModeActive()) void saveHrCollectionOnServer({ hrCustomRoles: next });
  };
  const handleSaveHrPerformanceReviews = (next: HrPerformanceReview[]) => {
    setHrPerformanceReviews(next);
    persistIfReal('hrPerformanceReviews', next);
    if (!isDemoModeActive()) void saveHrCollectionOnServer({ hrPerformanceReviews: next });
  };
  const handleSaveHrActivityLogs = (next: HrActivityLog[]) => {
    setHrActivityLogs(next);
    persistIfReal('hrActivityLogs', next);
    if (!isDemoModeActive()) void saveHrCollectionOnServer({ hrActivityLogs: next });
  };

  const handleSavePaymentMethods = (next: PaymentMethodConfig[]) => {
    setPaymentMethods(next);
    persistIfReal('paymentMethods', next);
    if (!isDemoModeActive()) {
      void savePaymentMethodsOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.paymentMethods)) {
          setPaymentMethods(res.paymentMethods);
          persistIfReal('paymentMethods', res.paymentMethods);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync payment methods.');
        }
      });
    }
    if (next.length > 0) {
      const findWebToggle = (pred: (m: PaymentMethodConfig) => boolean) => {
        const match = next.find(pred);
        return match ? match.enabled && match.showOnWebsiteCheckout : undefined;
      };
      const cod = findWebToggle((m) => m.category === 'Cash' || m.name.toLowerCase().includes('cod'));
      const bkash = findWebToggle((m) => m.type === 'bKash' || m.name.toLowerCase().includes('bkash'));
      const nagad = findWebToggle((m) => m.type === 'Nagad' || m.name.toLowerCase().includes('nagad'));
      const rocket = findWebToggle((m) => m.type === 'Rocket' || m.name.toLowerCase().includes('rocket'));
      const bank = findWebToggle((m) => m.type === 'Bank Transfer' || m.category === 'Bank');
      const bkashMethod = next.find((m) => m.type === 'bKash' || m.name.toLowerCase().includes('bkash'));
      const nagadMethod = next.find((m) => m.type === 'Nagad' || m.name.toLowerCase().includes('nagad'));
      const rocketMethod = next.find((m) => m.type === 'Rocket' || m.name.toLowerCase().includes('rocket'));
      if (cod !== undefined || bkash !== undefined || nagad !== undefined || rocket !== undefined || bank !== undefined) {
        const nextPayCfg: WebsitePaymentConfig = {
          ...paymentConfig,
          ...(cod !== undefined ? { codEnabled: cod } : {}),
          ...(bkash !== undefined ? { bkashEnabled: bkash } : {}),
          ...(nagad !== undefined ? { nagadEnabled: nagad } : {}),
          ...(rocket !== undefined ? { rocketEnabled: rocket } : {}),
          ...(bank !== undefined ? { bankTransferEnabled: bank } : {}),
          ...(bkashMethod?.accountNumber ? { bkashNumber: bkashMethod.accountNumber } : {}),
          ...(nagadMethod?.accountNumber ? { nagadNumber: nagadMethod.accountNumber } : {}),
          ...(rocketMethod?.accountNumber ? { rocketNumber: rocketMethod.accountNumber } : {}),
        };
        setPaymentConfig(nextPayCfg);
        persistIfReal('paymentConfig', nextPayCfg);
        syncErpCollectionsToServer({ paymentConfig: nextPayCfg }, activeUser.name || config.user, activeRole);
      }
    }
  };
  const handleSaveFinancialTransactions = (next: FinancialTransactionRecord[]) => {
    setFinancialTransactions(next);
    persistIfReal('financialTransactions', next);
    if (!isDemoModeActive()) {
      void saveFinancialTransactionsOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.financialTransactions)) {
          setFinancialTransactions(res.financialTransactions);
          persistIfReal('financialTransactions', res.financialTransactions);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync ledger transactions.');
        }
      });
    }
  };
  const handleSaveFinanceIncomeEntries = (next: FinanceIncomeRecord[]) => {
    setFinanceIncomeEntries(next);
    persistIfReal('financeIncomeEntries', next);
    if (!isDemoModeActive()) {
      void saveIncomeEntriesOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.financeIncomeEntries)) {
          setFinanceIncomeEntries(res.financeIncomeEntries);
          persistIfReal('financeIncomeEntries', res.financeIncomeEntries);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync income entries.');
        }
      });
    }
  };
  const handleSaveFinanceCategories = (next: FinanceCategoryRecord[]) => {
    setFinanceCategories(next);
    persistIfReal('financeCategories', next);
    if (!isDemoModeActive()) {
      void saveFinanceCategoriesOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.financeCategories)) {
          setFinanceCategories(res.financeCategories);
          persistIfReal('financeCategories', res.financeCategories);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync finance categories.');
        }
      });
    }
  };
  const handleSaveFinancePayables = (next: FinancePayableRecord[]) => {
    setFinancePayables(next);
    persistIfReal('financePayables', next);
    if (!isDemoModeActive()) {
      void saveFinancePayablesOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.financePayables)) {
          setFinancePayables(res.financePayables);
          persistIfReal('financePayables', res.financePayables);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync payables.');
        }
      });
    }
  };
  const handleSaveFinanceReceivables = (next: FinanceReceivableRecord[]) => {
    setFinanceReceivables(next);
    persistIfReal('financeReceivables', next);
    if (!isDemoModeActive()) {
      void saveFinanceReceivablesOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.financeReceivables)) {
          setFinanceReceivables(res.financeReceivables);
          persistIfReal('financeReceivables', res.financeReceivables);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync receivables.');
        }
      });
    }
  };
  const handleSaveFinanceCashMovements = (next: FinanceCashMovement[]) => {
    setFinanceCashMovements(next);
    persistIfReal('financeCashMovements', next);
    if (!isDemoModeActive()) {
      void saveFinanceCashMovementsOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.financeCashMovements)) {
          setFinanceCashMovements(res.financeCashMovements);
          persistIfReal('financeCashMovements', res.financeCashMovements);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync cash movements.');
        }
      });
    }
  };
  const handleSaveFinanceAccountTransfers = (next: FinanceAccountTransfer[]) => {
    setFinanceAccountTransfers(next);
    persistIfReal('financeAccountTransfers', next);
    syncErpCollectionsToServer({ financeAccountTransfers: next }, activeUser.name || config.user, activeRole);
  };
  const handleSaveFinanceReconBatches = (next: FinanceReconciliationBatch[]) => {
    setFinanceReconBatches(next);
    persistIfReal('financeReconBatches', next);
    if (!isDemoModeActive()) {
      void saveReconciliationsOnServer({ financeReconBatches: next }).then((res) => {
        if (res.ok && Array.isArray(res.financeReconBatches)) {
          setFinanceReconBatches(res.financeReconBatches);
          persistIfReal('financeReconBatches', res.financeReconBatches);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync reconciliation batches.');
        }
      });
    }
  };
  const handleSaveFinanceAdvances = (next: FinanceAdvanceRecord[]) => {
    setFinanceAdvances(next);
    persistIfReal('financeAdvances', next);
    if (!isDemoModeActive()) {
      void saveFinanceAdvancesOnServer(next).then((res) => {
        if (res.ok && Array.isArray(res.financeAdvances)) {
          setFinanceAdvances(res.financeAdvances);
          persistIfReal('financeAdvances', res.financeAdvances);
        } else if (!res.ok) {
          addToast('error', res.error || 'Failed to sync advances.');
        }
      });
    }
  };

  const handleSavePaymentGatewayCredentials = async (payload: {
    methodId: string;
    storeId?: string;
    apiKey?: string;
    secretKey?: string;
    sandboxMode?: boolean;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (isDemoModeActive()) {
      const mask = (v?: string) => (v && v.trim() ? `••••${v.trim().slice(-4)}` : undefined);
      const next = paymentMethods.map((m) =>
        m.id === payload.methodId
          ? {
              ...m,
              hasGatewayCredentials: true,
              maskedStoreId: mask(payload.storeId) || m.maskedStoreId,
              maskedApiKey: mask(payload.apiKey) || m.maskedApiKey,
              sandboxMode: payload.sandboxMode ?? m.sandboxMode,
              updatedAt: new Date().toISOString(),
            }
          : m
      );
      setPaymentMethods(next);
      addToast('success', 'Gateway credentials saved in Demo Mode.');
      return { ok: true };
    }
    const res = await savePaymentGatewayConfigOnServer(payload);
    if (!res.ok) {
      addToast('error', res.error || 'Failed to save payment gateway credentials.');
      return { ok: false, error: res.error };
    }
    if (Array.isArray(res.paymentMethods)) {
      setPaymentMethods(res.paymentMethods);
      persistIfReal('paymentMethods', res.paymentMethods);
    } else {
      const next = paymentMethods.map((m) =>
        m.id === payload.methodId
          ? {
              ...m,
              hasGatewayCredentials: res.hasGatewayCredentials ?? true,
              maskedStoreId: res.maskedStoreId ?? m.maskedStoreId,
              maskedApiKey: res.maskedApiKey ?? m.maskedApiKey,
              sandboxMode: payload.sandboxMode ?? m.sandboxMode,
              updatedAt: new Date().toISOString(),
            }
          : m
      );
      setPaymentMethods(next);
      persistIfReal('paymentMethods', next);
    }
    addToast('success', 'Payment gateway credentials encrypted and saved on server.');
    return { ok: true };
  };

  const handleTestPaymentGateway = async (
    methodId: string
  ): Promise<{ ok: boolean; connected?: boolean; message?: string; error?: string }> => {
    if (isDemoModeActive()) {
      const now = new Date().toISOString();
      setPaymentMethods((prev) =>
        prev.map((m) => (m.id === methodId ? { ...m, lastTestStatus: 'Connected', lastTestedAt: now } : m))
      );
      addToast('success', 'Demo gateway connection check passed.');
      return { ok: true, connected: true, message: 'Demo gateway connection verified.' };
    }
    const res = await testPaymentGatewayOnServer(methodId);
    const nextStatus: 'Connected' | 'Failed' = res.lastTestStatus || (res.connected ? 'Connected' : 'Failed');
    const now = res.lastTestedAt || new Date().toISOString();
    const next = paymentMethods.map((m) =>
      m.id === methodId ? { ...m, lastTestStatus: nextStatus, lastTestedAt: now } : m
    );
    setPaymentMethods(next);
    persistIfReal('paymentMethods', next);
    if (res.ok && res.connected) {
      addToast('success', res.message || 'Gateway connection verified.');
    } else {
      addToast('error', res.error || res.message || 'Gateway connection test failed.');
    }
    return { ok: res.ok, connected: res.connected, message: res.message, error: res.error };
  };

  const handleExecuteFinanceTransfer = async (payload: {
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    fee?: number;
    date?: string;
    referenceNo?: string;
    notes?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (isDemoModeActive()) {
      if (payload.fromAccountId === payload.toAccountId) {
        return { ok: false, error: 'Source and destination accounts must differ.' };
      }
      if (!(payload.amount > 0)) {
        return { ok: false, error: 'Transfer amount must be positive.' };
      }
      const fromAcc = bankMfsAccounts.find((a) => a.id === payload.fromAccountId);
      const toAcc = bankMfsAccounts.find((a) => a.id === payload.toAccountId);
      if (!fromAcc || !toAcc) return { ok: false, error: 'Invalid account selection.' };
      const fee = Number(payload.fee || 0);
      const nextAccounts = bankMfsAccounts.map((a) => {
        if (a.id === fromAcc.id) return { ...a, balance: Math.max(0, (a.balance || 0) - payload.amount - fee) };
        if (a.id === toAcc.id) return { ...a, balance: (a.balance || 0) + payload.amount };
        return a;
      });
      const transferRec: FinanceAccountTransfer = {
        id: `TRF-${Date.now()}`,
        transferCode: `TRF-${Date.now().toString().slice(-5)}`,
        fromAccountId: fromAcc.id,
        fromAccountName: fromAcc.accountTitle || fromAcc.provider,
        toAccountId: toAcc.id,
        toAccountName: toAcc.accountTitle || toAcc.provider,
        amount: payload.amount,
        fee,
        date: payload.date || new Date().toISOString().slice(0, 10),
        referenceNo: payload.referenceNo,
        notes: payload.notes,
        createdBy: activeUser.name || config.user,
        createdAt: new Date().toISOString(),
      };
      setBankMfsAccounts(nextAccounts);
      setFinanceAccountTransfers((prev) => [transferRec, ...prev]);
      addToast('success', 'Transfer completed (Demo Mode).');
      return { ok: true };
    }

    const res = await executeFinanceTransferOnServer(payload);
    if (!res.ok) {
      addToast('error', res.error || 'Transfer failed.');
      return { ok: false, error: res.error };
    }
    if (Array.isArray(res.bankMfsAccounts)) {
      setBankMfsAccounts(res.bankMfsAccounts);
      persistIfReal('bankMfsAccounts', res.bankMfsAccounts);
    }
    if (Array.isArray(res.financeAccountTransfers)) {
      setFinanceAccountTransfers(res.financeAccountTransfers);
      persistIfReal('financeAccountTransfers', res.financeAccountTransfers);
    }
    if (Array.isArray(res.financialTransactions)) {
      setFinancialTransactions(res.financialTransactions);
      persistIfReal('financialTransactions', res.financialTransactions);
    }
    addToast('success', 'Fund transfer recorded and account balances updated.');
    return { ok: true };
  };

  const handleRecordLandingImport = async (record: LandingImportRecord, page?: LandingPage) => {
    const nextHistory = [record, ...landingImportHistory].slice(0, 200);
    setLandingImportHistory(nextHistory);
    persistIfReal('landingImportHistory', nextHistory);
    if (page) {
      const safeDraft: LandingPage = { ...page, status: 'Draft' };
      const nextLandings = landings.some((l) => l.id === safeDraft.id)
        ? landings.map((l) => (l.id === safeDraft.id ? safeDraft : l))
        : [safeDraft, ...landings];
      setLandings(nextLandings);
      persistIfReal('landings', nextLandings);
      await recordLandingImportOnServer(record, safeDraft);
    } else {
      await recordLandingImportOnServer(record);
    }
  };

  const handleTrackLandingEvent = (ev: Omit<LandingAnalyticsEvent, 'id' | 'timestamp'>) => {
    const newEvent: LandingAnalyticsEvent = {
      ...ev,
      id: `lpe-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    setLandingAnalyticsEvents((prev) => {
      if (
        newEvent.eventType === 'purchase' &&
        (newEvent.orderId || newEvent.orderNumber) &&
        prev.some(
          (e) =>
            e.eventType === 'purchase' &&
            e.landingPageId === newEvent.landingPageId &&
            ((newEvent.orderId && e.orderId === newEvent.orderId) ||
              (newEvent.orderNumber && e.orderNumber === newEvent.orderNumber))
        )
      ) {
        return prev;
      }
      const next = [newEvent, ...prev].slice(0, 5000);
      persistIfReal('landingAnalyticsEvents', next);
      return next;
    });
    void trackStorefrontLandingEvent(newEvent);
  };

  // Automatic Scheduled Publication & Expiry transition evaluator
  useEffect(() => {
    const evaluateSchedules = () => {
      const now = Date.now();
      let changed = false;
      const updated = landings.map((lp) => {
        if (lp.status === 'Scheduled' && lp.scheduledAt) {
          const t = new Date(lp.scheduledAt).getTime();
          if (!isNaN(t) && t <= now) {
            changed = true;
            return {
              ...lp,
              status: 'Published' as const,
              lastPublishedAt: new Date().toISOString(),
              updatedAt: new Date().toISOString().slice(0, 10),
              auditTrail: [
                {
                  id: `lp-sched-${Date.now()}`,
                  timestamp: new Date().toISOString(),
                  user: 'Scheduler',
                  action: 'Auto-Published',
                  details: `Scheduled start reached (${lp.scheduledAt})`,
                },
                ...(lp.auditTrail || []),
              ].slice(0, 40),
            };
          }
        }
        if ((lp.status === 'Published' || lp.status === 'Active') && lp.expiryAt) {
          const exp = new Date(lp.expiryAt).getTime();
          if (!isNaN(exp) && exp <= now) {
            changed = true;
            return {
              ...lp,
              status: 'Unpublished' as const,
              updatedAt: new Date().toISOString().slice(0, 10),
              auditTrail: [
                {
                  id: `lp-exp-${Date.now()}`,
                  timestamp: new Date().toISOString(),
                  user: 'Scheduler',
                  action: 'Auto-Expired',
                  details: `Expiry date reached (${lp.expiryAt})`,
                },
                ...(lp.auditTrail || []),
              ].slice(0, 40),
            };
          }
        }
        return lp;
      });
      if (changed) {
        setLandings(updated);
        persistIfReal('landings', updated);
      }
    };
    evaluateSchedules();
    const timer = window.setInterval(evaluateSchedules, 60000);
    return () => window.clearInterval(timer);
  }, [landings]);

  // Merchant Outlets Handlers
  const handleSaveMerchant = (m: Merchant) => {
    const exists = merchants.some((item) => item.id === m.id);
    const next = exists ? merchants.map((item) => (item.id === m.id ? m : item)) : [...merchants, m];
    setMerchants(next);
    persistIfReal('merchants', next);
    addToast('success', getToastMessage('merchant_saved', lang, { name: m.name }));
  };

  const handleDeleteMerchant = (id: number) => {
    const next = merchants.filter((m) => m.id !== id);
    setMerchants(next);
    persistIfReal('merchants', next);
    addToast('info', getToastMessage('merchant_deleted', lang));
  };

  // Dynamic Categories Handlers
  const handleSaveCategory = (cat: DynamicCategory) => {
    const exists = dynamicCategories.some((c) => c.id === cat.id);
    const next = exists
      ? dynamicCategories.map((c) => (c.id === cat.id ? cat : c))
      : [...dynamicCategories, cat];
    setDynamicCategories(next);
    persistIfReal('dynamicCategories', next);
    syncCatalogCategorySaveToServer(cat).then((res) => {
      if (res.ok && res.category && !isDemoModeActive()) {
        setDynamicCategories((prev) => {
          const synced = prev.map((c) => (c.id === cat.id ? res.category! : c));
          persistIfReal('dynamicCategories', synced);
          return synced;
        });
      }
    });
    addToast('success', getToastMessage('category_saved', lang, { name: cat.name }));
  };

  const handleDeleteCategory = (id: string) => {
    const next = dynamicCategories.filter((c) => c.id !== id);
    setDynamicCategories(next);
    persistIfReal('dynamicCategories', next);
    syncCatalogCategoryDeleteToServer(id);
    addToast('info', getToastMessage('category_deleted', lang));
  };

  // Referral System Handlers
  const handleSaveReferralConfig = (cfg: ReferralCampaignConfig) => {
    setReferralConfig(cfg);
    persistIfReal('referralConfig', cfg);
    void saveReferralConfigOnServer(cfg).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to save referral policy.');
    });
    addToast('success', getToastMessage('referral_policy_saved', lang));
  };

  const handleCreateReferrer = (rec: ReferralCustomerRecord) => {
    const next = [rec, ...referrers];
    setReferrers(next);
    persistIfReal('referrers', next);
    void saveReferrersOnServer(next).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to save referrer.');
    });
    addToast('success', getToastMessage('referral_link_created', lang));
  };

  const handleApproveReward = (id: string) => {
    const targetReward = referralRewards.find((rw) => rw.id === id);
    if (!targetReward) return;

    const monthlyCap = Math.min(20, Number(referralConfig.usageLimitPerCustomer || 5));
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthlyUsed = referralRewards.filter(
      (rw) =>
        rw.referralCode === targetReward.referralCode &&
        (rw.status === 'Approved' || rw.status === 'Rewarded' || rw.status === 'Completed') &&
        (rw.createdAt || '').slice(0, 7) === currentMonth
    ).length;
    if (monthlyUsed >= monthlyCap) {
      addToast('error', getToastMessage('referral_limit_reached', lang));
      return;
    }

    const linkedOrder = orders.find((o) => o.id === targetReward.orderId);
    if (referralConfig.rewardAfterDelivery && linkedOrder && linkedOrder.status !== 'Delivered') {
      addToast('error', getToastMessage('referral_delivery_required', lang));
      return;
    }

    const next = referralRewards.map((rw) =>
      rw.id === id ? { ...rw, status: 'Approved' as const } : rw
    );
    setReferralRewards(next);
    persistIfReal('referralRewards', next);

    // Update referrer balance and persist
    const nextReferrers = referrers.map((r) =>
      r.referralCode === targetReward.referralCode
        ? {
            ...r,
            availableDiscount: r.availableDiscount + targetReward.discountAmount,
            totalDiscountEarned: r.totalDiscountEarned + targetReward.discountAmount,
            successfulReferrals: r.successfulReferrals + 1,
            pendingReferrals: Math.max(0, r.pendingReferrals - 1),
          }
        : r
    );
    setReferrers(nextReferrers);
    persistIfReal('referrers', nextReferrers);
    if (!isDemoModeActive()) {
      void actionReferralRewardOnServer(id, 'approve').then((res) => {
        if (!res.ok) addToast('error', res.error || 'Failed to approve referral reward.');
      });
    }
    addToast('success', getToastMessage('referral_approved', lang));
  };

  const handleRejectReward = (id: string, reason: string) => {
    const next = referralRewards.map((rw) =>
      rw.id === id ? { ...rw, status: 'Rejected' as const, rejectionReason: reason } : rw
    );
    setReferralRewards(next);
    persistIfReal('referralRewards', next);
    if (!isDemoModeActive()) {
      void actionReferralRewardOnServer(id, 'reject', reason).then((res) => {
        if (!res.ok) addToast('error', res.error || 'Failed to reject referral reward.');
      });
    }
    addToast('info', getToastMessage('referral_rejected', lang));
  };

  const handleAdjustDiscount = (referrerId: string, amount: number) => {
    const next = referrers.map((r) =>
      r.id === referrerId ? { ...r, availableDiscount: amount } : r
    );
    setReferrers(next);
    persistIfReal('referrers', next);
    void saveReferrersOnServer(next).then((res) => {
      if (!res.ok) addToast('error', res.error || 'Failed to update referrer balance.');
    });
    addToast('success', getToastMessage('referral_balance_updated', lang));
  };

  // Homepage CMS & Reviews Handlers
  const handleSaveHomepageSections = (sections: HomepageSectionConfig[]) => {
    setHomepageSections(sections);
    persistIfReal('homepageSections', sections);
    addToast('success', getToastMessage('homepage_sections_saved', lang));
  };

  const handleApproveReview = (id: string) => {
    const next = customerReviews.map((rev) =>
      rev.id === id ? { ...rev, status: 'Approved' as const } : rev
    );
    setCustomerReviews(next);
    persistIfReal('customerReviews', next);
    syncErpCollectionsToServer({ customerReviews: next }, activeUser.name, activeRole);
    addToast('success', getToastMessage('review_approved', lang));
  };

  const handleRejectReview = (id: string) => {
    const next = customerReviews.map((rev) =>
      rev.id === id ? { ...rev, status: 'Rejected' as const } : rev
    );
    setCustomerReviews(next);
    persistIfReal('customerReviews', next);
    syncErpCollectionsToServer({ customerReviews: next }, activeUser.name, activeRole);
    addToast('info', getToastMessage('review_rejected', lang));
  };

  const handleReplyReview = (id: string, reply: string) => {
    const next = customerReviews.map((rev) =>
      rev.id === id ? { ...rev, reply } : rev
    );
    setCustomerReviews(next);
    persistIfReal('customerReviews', next);
    syncErpCollectionsToServer({ customerReviews: next }, activeUser.name, activeRole);
    addToast('success', getToastMessage('review_replied', lang));
  };

  // Backup & JSON export
  const handleBackupJSON = () => {
    const data = {
      config,
      products,
      orders,
      merchants,
      websites,
      landings,
      couriers,
      staff,
      settlements,
      expenses,
      reconciliations,
      customers,
      coupons,
      beautyConfig,
      beautyBranches,
      beautyCategories,
      beautyServices,
      beautyAddons,
      beautyPackages,
      beautySpecialists,
      beautyBookings,
      beautyGallery,
      timestamp: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alvina_erp_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('success', getToastMessage('backup_downloaded', lang));
  };

  const handleRestoreJSON = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string);
        if (parsed.products) setProducts(parsed.products);
        if (parsed.orders) setOrders(parsed.orders);
        if (parsed.config) setConfig(parsed.config);
        if (parsed.beautyConfig) setBeautyConfig(parsed.beautyConfig);
        if (Array.isArray(parsed.beautyBranches)) setBeautyBranches(parsed.beautyBranches);
        if (Array.isArray(parsed.beautyCategories)) setBeautyCategories(parsed.beautyCategories);
        if (Array.isArray(parsed.beautyServices)) setBeautyServices(parsed.beautyServices);
        if (Array.isArray(parsed.beautyAddons)) setBeautyAddons(parsed.beautyAddons);
        if (Array.isArray(parsed.beautyPackages)) setBeautyPackages(parsed.beautyPackages);
        if (Array.isArray(parsed.beautySpecialists)) setBeautySpecialists(parsed.beautySpecialists);
        if (Array.isArray(parsed.beautyBookings)) setBeautyBookings(parsed.beautyBookings);
        if (Array.isArray(parsed.beautyGallery)) setBeautyGallery(parsed.beautyGallery);
        addToast('success', getToastMessage('backup_restored', lang));
      } catch {
        addToast('error', getToastMessage('backup_invalid', lang));
      }
    };
    reader.readAsText(file);
  };

  const handleExportCSV = () => {
    const rows = [
      ['Order ID', 'Customer', 'Phone', 'Total', 'Status', 'Courier', 'Date'],
      ...orders.map((o) => [
        o.id,
        `"${o.customer}"`,
        o.phone,
        o.total,
        o.status,
        o.courierService || 'Steadfast',
        o.date,
      ]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `alvina_orders_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('success', getToastMessage('csv_exported', lang));
  };

  const handleClearAllData = () => {
    setIsClearConfirmOpen(true);
  };

  // Auth Logout
  const handleLogout = () => {
    logoutAdminSession();
    sessionStorage.setItem('alvina_logged_in', 'no');
    sessionStorage.removeItem('alvina_active_user');
    sessionStorage.removeItem('alvina_staff_granted_perms');
    setIsLoggedIn(false);
    setIsPublicWebsiteOpen(false);
  };

  // Multi-store isolation helper (§21): legacy records without storeId belong to default/first store
  const defaultStoreId = stores[0]?.id || 'store-main';
  const matchesStore = (storeId?: string) => (!storeId ? currentStoreId === defaultStoreId : storeId === currentStoreId);

  const scopedProducts = products.filter((p) => matchesStore(p.storeId));
  const scopedCategories = dynamicCategories.filter((c) => matchesStore(c.storeId));
  const scopedOrders = orders.filter((o) => matchesStore(o.storeId));
  const scopedExchanges = exchanges.filter((e) => matchesStore(e.storeId));
  const scopedPreorders = preorders.filter((p) => matchesStore(p.storeId));
  const scopedExpenses = expenses.filter((e) => matchesStore(e.storeId));
  const scopedCashierSessions = cashierSessions.filter((s) => matchesStore(s.storeId));

  if (showSplash || isCheckingAuth) {
    return (
      <div className="alvina-admin-root fixed inset-0 z-50 bg-[var(--admin-bg)] flex flex-col items-center justify-center text-[var(--admin-text)]">
        <img
          src={ALVINA_BRAND_LOGO}
          alt="ALVINA"
          className="w-16 h-16 rounded-2xl object-cover border border-[var(--admin-border)] shadow-sm bg-white"
        />
        <h2 className="text-xl font-extrabold tracking-widest mt-4 text-[var(--admin-text)] uppercase">
          ALVINA
        </h2>
        <p className="text-xs text-[#2563EB] font-semibold mt-1">
          {lang === 'bn' ? 'লোড হচ্ছে...' : 'Loading...'}
        </p>
      </div>
    );
  }

  if (previewTarget || isPublicWebsiteOpen) {
    return (
      <div className="min-h-screen">
        <PublicStorefrontViewer
          products={scopedProducts}
          orders={scopedOrders}
          landings={landings}
          landingRedirects={landingRedirects}
          landingForms={landingForms}
          landingAbExperiments={landingAbExperiments}
          beautyServices={beautyServices}
          coupons={coupons}
          reviews={customerReviews}
          dynamicCategories={scopedCategories}
          promotionalBanners={promotionalBanners}
          sizeGuides={sizeGuides}
          homepageSections={homepageSections}
          shopLookConfig={shopLookConfig}
          websiteCollections={websiteCollections}
          membershipTiers={membershipTiers}
          loyaltyRules={loyaltyRules}
          offerCampaigns={offerCampaigns}
          deliveryConfig={deliveryConfig}
          paymentConfig={paymentConfig}
          productDisplayConfig={productDisplayConfig}
          bankMfsAccounts={bankMfsAccounts}
          affiliateConfig={affiliateConfig}
          affiliateCommissions={affiliateCommissions}
          websiteCustomerMessages={websiteCustomerMessages}
          websiteNotificationLogs={websiteNotificationLogs}
          searchQueryLogs={searchQueryLogs}
          storeId={currentStoreId}
          initialRoute={previewTarget ? (previewTarget.type === 'landing' ? 'landing' : 'page') : 'homepage'}
          initialSlug={previewTarget?.slug}
          previewToken={previewTarget?.previewToken}
          initialSection={
            typeof window !== 'undefined' && window.location.pathname.startsWith('/beauty-parlour')
              ? 'beauty_parlour'
              : typeof window !== 'undefined' && window.location.pathname.startsWith('/skincare')
              ? 'skincare'
              : 'dress'
          }
          initialBeautyPath={
            typeof window !== 'undefined' && window.location.pathname.startsWith('/beauty-parlour')
              ? window.location.pathname
              : undefined
          }
          allowDraftPreview={Boolean(previewTarget && isLoggedIn)}
          lang={lang}
          onNotify={addToast}
          onSaveOrder={handleSaveOrder}
          erpReturns={returns}
          onReturnRequested={(newRet) => {
            const next = [newRet, ...returns.filter((r) => r.id !== newRet.id)];
            setReturns(next);
            persistIfReal('returns', next);
            notificationService.addNotification({
              title: lang === 'bn' ? `নতুন রিটার্ন রিকোয়েস্ট (${newRet.returnRefId || newRet.orderId})` : `New Return Request (${newRet.returnRefId || newRet.orderId})`,
              message: `${newRet.customer} requested return for #${newRet.orderId}`,
              module: 'orders',
              severity: 'info',
            });
          }}
          onCustomerRegistered={handleCustomerRegistered}
          onCustomerUpdated={(cust) => {
            const next = registeredCustomers.some((c) => c.id === cust.id)
              ? registeredCustomers.map((c) => (c.id === cust.id ? cust : c))
              : [cust, ...registeredCustomers];
            setRegisteredCustomers(next);
            persistIfReal('registeredCustomers', next);
          }}
          onReviewSubmitted={(rev) => {
            const next = [rev, ...customerReviews];
            setCustomerReviews(next);
            persistIfReal('customerReviews', next);
          }}
          onSupportMessageSubmitted={(thread) => {
            const exists = websiteCustomerMessages.some((m) => m.id === thread.id);
            const next = exists
              ? websiteCustomerMessages.map((m) => (m.id === thread.id ? thread : m))
              : [thread, ...websiteCustomerMessages];
            setWebsiteCustomerMessages(next);
            persistIfReal('websiteCustomerMessages', next);
          }}
          onCartSessionUpdated={handleCartSessionUpdated}
          onNewsletterSubscribed={handleNewsletterSubscribed}
          onSaveWebsiteLead={handleSaveWebsiteLead}
          onTrackLandingEvent={handleTrackLandingEvent}
          onClose={() => {
            if (isPublicWebsiteOpen) {
              setIsPublicWebsiteOpen(false);
              if (
                typeof window !== 'undefined' &&
                (window.location.pathname.startsWith('/beauty-parlour') ||
                  window.location.pathname.startsWith('/skincare') ||
                  window.location.pathname.startsWith('/dress') ||
                  window.location.pathname.startsWith('/store'))
              ) {
                window.history.pushState({}, '', '/');
              }
            } else if (previewTarget) {
              navigateToPage(previewTarget.type === 'landing' ? 'all_landing_pages' : 'website_overview');
            }
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={removeToast} />
      </div>
    );
  }

  if (!isLoggedIn) {
    const completeSessionSignIn = async (userObj: {
      id: string | number;
      name: string;
      email: string;
      role: string;
      allowedPageIds?: string[];
      grantedPermissions?: string[];
    }, fallbackAccount: string) => {
      const mapped: ActiveSessionUser = {
        id: String(userObj.id),
        name: userObj.name,
        account: userObj.email || fallbackAccount,
        role: userObj.role,
        allowedPageIds: userObj.allowedPageIds,
        grantedPermissions: userObj.grantedPermissions,
      };
      sessionStorage.setItem('alvina_logged_in', 'yes');
      sessionStorage.setItem('alvina_active_user', JSON.stringify(mapped));
      setActiveUser(mapped);
      setAuthSetupRequired(false);
      setIsLoggedIn(true);
      const serverData = await fetchServerState();
      if (serverData && !isDemoModeActive()) {
        applyServerSnapshot(serverData);
      }
    };

    return (
      <LoginView
        lang={lang}
        setupRequired={authSetupRequired}
        passwordProtectionEnabled={passwordProtectionEnabled}
        onEnterWithoutPassword={async () => {
          if (bootstrapPromiseRef.current) {
            await bootstrapPromiseRef.current.catch(() => undefined);
          }
          const unlockedRes = await enterUnlockedDashboard();
          if (unlockedRes.ok && unlockedRes.user) {
            await completeSessionSignIn(unlockedRes.user, unlockedRes.user.email || 'admin');
            return { ok: true };
          }
          return { ok: false, error: unlockedRes.error };
        }}
        onSetupAdmin={async (userInput, pass) => {
          if (bootstrapPromiseRef.current) {
            await bootstrapPromiseRef.current.catch(() => undefined);
          }
          const clean = userInput.trim();
          const setupRes = await setupInitialAdminAccount(clean, pass);
          if (setupRes.ok && setupRes.user) {
            await completeSessionSignIn(setupRes.user, clean);
            return { ok: true };
          }
          return { ok: false, error: setupRes.error };
        }}
        onLogin={async (userInput, pass) => {
          if (bootstrapPromiseRef.current) {
            await bootstrapPromiseRef.current.catch(() => undefined);
          }
          const clean = userInput.trim();
          const serverRes = await loginAdminSession(clean, pass);
          if (serverRes.ok && serverRes.user) {
            await completeSessionSignIn(serverRes.user, clean);
            return { ok: true };
          }
          if (serverRes.setupRequired) {
            setAuthSetupRequired(true);
          }
          return { ok: false, error: serverRes.error, setupRequired: serverRes.setupRequired };
        }}
      />
    );
  }

  const pendingOrdersCount = scopedOrders.filter((o) => !o.deletedAt && o.status === 'Pending').length;
  const pendingApprovalsCount = approvals.filter((a) => a.status === 'Pending').length;
  const activeRoleAllowedPages = activeUser.allowedPageIds && activeUser.allowedPageIds.length > 0
    ? activeUser.allowedPageIds
    : permissionService.getRolePageOverridesFor(activeRole);

  return (
    <AdminLayout
      currentPage={currentPage}
      onNavigate={navigateToPage}
      lang={lang}
      onToggleLanguage={() => {
        const next = lang === 'bn' ? 'en' : 'bn';
        setLang(next);
        localStorage.setItem('alvina_lang', next);
      }}
      isDarkMode={isDarkMode}
      onToggleDarkMode={() => {
        handleChangeAdminThemeMode(adminThemeMode === 'dark' ? 'white' : 'dark');
      }}
      adminThemeMode={adminThemeMode}
      onChangeAdminThemeMode={handleChangeAdminThemeMode}
      userName={activeUser.name}
      userEmail={activeUser.account}
      userRole={activeRole}
      onLogout={handleLogout}
      stores={stores}
      currentStoreId={currentStoreId}
      onSwitchStore={handleSwitchStore}
      onOpenWhatsApp={() => setIsWhatsAppModalOpen(true)}
      onOpenPublicWebsite={() => setIsPublicWebsiteOpen(true)}
      products={scopedProducts}
      orders={scopedOrders}
      customers={customers}
      staff={staff}
      pendingOrdersCount={pendingOrdersCount}
      pendingApprovalsCount={pendingApprovalsCount}
      unreadNotificationsCount={unreadNotificationsCount}
      staffAllowedPages={activeRoleAllowedPages.length > 0 ? activeRoleAllowedPages : undefined}
      staffGrantedPermissions={activeUser.grantedPermissions}
      brandName="ALVINA"
      demoMode={demoMode}
      onToggleDemoMode={handleToggleDemoMode}
      onResetDemoData={handleResetDemoData}
      appearance={appearanceSettings}
      onChangeAppearance={handleUpdateAppearance}
      onResetAppearance={handleResetAppearance}
    >
      <AppRouter
        currentPage={currentPage}
        onNavigate={navigateToPage}
        lang={lang}
        userName={activeUser.name}
        userEmail={activeUser.account}
        userRole={activeRole}
        staffAllowedPages={activeRoleAllowedPages.length > 0 ? activeRoleAllowedPages : undefined}
        staffGrantedPermissions={activeUser.grantedPermissions}
        currentStoreId={currentStoreId}
        products={scopedProducts}
        orders={scopedOrders}
        stores={stores}
        merchants={merchants}
        staff={staff}
        couriers={couriers}
        settlements={settlements}
        expenses={scopedExpenses}
        reconciliations={reconciliations}
        config={config}
        customers={customers}
        coupons={coupons}
        flashSales={flashSales}
        giftCards={giftCards}
        loyalty={loyalty}
        affiliates={affiliates}
        campaigns={campaigns}
        tickets={tickets}
        websites={websites}
        landings={landings}
        approvals={approvals}
        auditLogs={auditLogs}
        webhooks={webhooks}
        documents={documents}
        pixels={pixels}
        staffNotifications={staffNotifications}
        websiteCustomerFeedback={websiteCustomerFeedback}
        websiteLeads={websiteLeads}
        dynamicCategories={scopedCategories}
        referralConfig={referralConfig}
        referrers={referrers}
        referralRewards={referralRewards}
        customerReviews={customerReviews}
        homepageSections={homepageSections}
        exchanges={scopedExchanges}
        inspections={inspections}
        customLandingTemplates={customLandingTemplates}
        preorders={scopedPreorders}
        returns={returns}
        returnInventoryHistory={returnInventoryHistory}
        variants={variants}
        bundles={bundles}
        stockAudits={stockAudits}
        priceHistory={priceHistory}
        suppliers={suppliers}
        purchases={purchases}
        warehouses={warehouses}
        brands={brands}
        deliveryMen={deliveryMen}
        customOrderSources={customOrderSources}
        stockMovements={stockMovements}
        stockTransfers={stockTransfers}
        apiTokens={apiTokens}
        themeSettings={themeSettings}
        adminThemeMode={adminThemeMode}
        onChangeAdminThemeMode={handleChangeAdminThemeMode}
        onChangeLanguage={(next) => {
          setLang(next);
          try {
            localStorage.setItem('alvina_lang', next);
          } catch {}
        }}
        onForceLogout={handleLogout}
        onOpenPublicSection={(section) => {
          const targetPath =
            section === 'beauty_parlour'
              ? '/beauty-parlour'
              : section === 'skincare'
              ? '/skincare'
              : '/dress';
          try {
            window.history.pushState({ section }, '', targetPath);
          } catch {}
          setIsPublicWebsiteOpen(true);
        }}
        attendanceRecords={attendanceRecords}
        leaveRequests={leaveRequests}
        payrollRecords={payrollRecords}
        cashierSessions={scopedCashierSessions}
        bankMfsAccounts={bankMfsAccounts}
        customerNotes={customerNotes}
        customerGroups={customerGroups}
        customerSegments={customerSegments}
        customerImports={customerImports}
        customerRiskLogs={customerRiskLogs}
        customerRiskConfig={customerRiskConfig}
        customerStatusRules={customerStatusRules}
        discountReferences={discountReferences}
        registeredCustomers={registeredCustomers}
        guestCartSessions={guestCartSessions}
        sizeGuides={sizeGuides}
        promotionalBanners={promotionalBanners}
        newsletterSubscribers={newsletterSubscribers}
        externalConnections={externalConnections}
        apiRequestLogs={apiRequestLogs}
        apiErrorLogs={apiErrorLogs}
        integrationSyncLogs={integrationSyncLogs}
        onSaveIntegrationSyncLogs={handleSaveIntegrationSyncLogs}
        onSaveWebhooks={handleSaveWebhooks}
        onSaveExchange={handleSaveExchange}
        onUpdateExchangeStatus={handleUpdateExchangeStatus}
        onReceiveAcceptExchange={handleReceiveAcceptExchange}
        onInspectReturnedProduct={handleInspectReturnedProduct}
        onSaveExchangePolicy={handleSaveExchangePolicy}
        onSaveLandingTemplate={handleSaveLandingTemplate}
        onDeleteLandingTemplate={handleDeleteLandingTemplate}
        landingRedirects={landingRedirects}
        landingImportHistory={landingImportHistory}
        landingAnalyticsEvents={landingAnalyticsEvents}
        landingForms={landingForms}
        landingLeads={landingLeads}
        landingLeadSettings={landingLeadSettings}
        landingAbExperiments={landingAbExperiments}
        onSaveLandingRedirects={handleSaveLandingRedirects}
        onRecordLandingImport={handleRecordLandingImport}
        onTrackLandingEvent={handleTrackLandingEvent}
        onSaveLandingForm={handleSaveLandingForm}
        onDeleteLandingForm={handleDeleteLandingForm}
        onUpdateLandingLead={handleUpdateLandingLead}
        onSaveLandingLeadSettings={handleSaveLandingLeadSettings}
        onSaveLandingAbExperiment={handleSaveLandingAbExperiment}
        onUpdateLandingAbStatus={handleUpdateLandingAbStatus}
        onSelectLandingAbWinner={handleSelectLandingAbWinner}
        onRestoreLandingBackup={handleRestoreLandingBackup}
        marketingAutomations={marketingAutomations}
        marketingAudiences={marketingAudiences}
        marketingEmailCampaigns={marketingEmailCampaigns}
        marketingForms={marketingForms}
        marketingChannels={marketingChannels}
        marketingCalendarReminders={marketingCalendarReminders}
        savedMarketingReports={savedMarketingReports}
        chartOfAccounts={chartOfAccounts}
        journalEntries={journalEntries}
        taxRules={taxRules}
        taxRecords={taxRecords}
        financeBudgets={financeBudgets}
        hrVacancies={hrVacancies}
        hrCandidates={hrCandidates}
        hrOnboardings={hrOnboardings}
        hrTrainings={hrTrainings}
        hrEmployeeDocuments={hrEmployeeDocuments}
        hrProfileRequests={hrProfileRequests}
        hrNotices={hrNotices}
        hrHolidays={hrHolidays}
        hrOffboardings={hrOffboardings}
        hrCustomRoles={hrCustomRoles}
        hrPerformanceReviews={hrPerformanceReviews}
        hrActivityLogs={hrActivityLogs}
        paymentMethods={paymentMethods}
        financialTransactions={financialTransactions}
        financeIncomeEntries={financeIncomeEntries}
        financeCategories={financeCategories}
        financePayables={financePayables}
        financeReceivables={financeReceivables}
        financeCashMovements={financeCashMovements}
        financeAccountTransfers={financeAccountTransfers}
        financeReconBatches={financeReconBatches}
        financeAdvances={financeAdvances}
        onSaveMarketingAutomations={handleSaveMarketingAutomations}
        onSaveMarketingAudiences={handleSaveMarketingAudiences}
        onSaveMarketingEmailCampaigns={handleSaveMarketingEmailCampaigns}
        onSaveMarketingForms={handleSaveMarketingForms}
        onSaveMarketingChannels={handleSaveMarketingChannels}
        onSaveMarketingCalendarReminders={handleSaveMarketingCalendarReminders}
        onSaveSavedMarketingReports={handleSaveSavedMarketingReports}
        onSaveChartOfAccounts={handleSaveChartOfAccounts}
        onSaveJournalEntries={handleSaveJournalEntries}
        onSaveTaxRules={handleSaveTaxRules}
        onSaveTaxRecords={handleSaveTaxRecords}
        onSaveFinanceBudgets={handleSaveFinanceBudgets}
        onSavePaymentMethods={handleSavePaymentMethods}
        onSaveFinancialTransactions={handleSaveFinancialTransactions}
        onSaveFinanceIncomeEntries={handleSaveFinanceIncomeEntries}
        onSaveFinanceCategories={handleSaveFinanceCategories}
        onSaveFinancePayables={handleSaveFinancePayables}
        onSaveFinanceReceivables={handleSaveFinanceReceivables}
        onSaveFinanceCashMovements={handleSaveFinanceCashMovements}
        onSaveFinanceAccountTransfers={handleSaveFinanceAccountTransfers}
        onSaveFinanceReconBatches={handleSaveFinanceReconBatches}
        onSaveFinanceAdvances={handleSaveFinanceAdvances}
        onSavePaymentGatewayCredentials={handleSavePaymentGatewayCredentials}
        onTestPaymentGateway={handleTestPaymentGateway}
        onExecuteFinanceTransfer={handleExecuteFinanceTransfer}
        onSaveHrVacancies={handleSaveHrVacancies}
        onSaveHrCandidates={handleSaveHrCandidates}
        onSaveHrOnboardings={handleSaveHrOnboardings}
        onSaveHrTrainings={handleSaveHrTrainings}
        onSaveHrEmployeeDocuments={handleSaveHrEmployeeDocuments}
        onSaveHrProfileRequests={handleSaveHrProfileRequests}
        onSaveHrNotices={handleSaveHrNotices}
        onSaveHrHolidays={handleSaveHrHolidays}
        onSaveHrOffboardings={handleSaveHrOffboardings}
        onSaveHrCustomRoles={handleSaveHrCustomRoles}
        onSaveHrPerformanceReviews={handleSaveHrPerformanceReviews}
        onSaveHrActivityLogs={handleSaveHrActivityLogs}
        onStaffStatusTransition={handleStaffStatusTransition}
        onResetStaffPassword={handleResetStaffPassword}
        onSavePreOrder={handleSavePreOrder}
        onDeletePreOrder={handleDeletePreOrder}
        onSaveReturn={handleSaveReturn}
        onDeleteReturn={handleDeleteReturn}
        onProcessReturn={handleProcessReturnAction}
        onSaveBrands={handleSaveBrands}
        onSaveDeliveryMen={handleSaveDeliveryMen}
        onAddOrderSource={handleAddOrderSource}
        onRemoveOrderSource={handleRemoveOrderSource}
        onAddStockMovement={handleAddStockMovement}
        onSaveStockTransfers={handleSaveStockTransfers}
        onSaveWarehouses={handleSaveWarehouses}
        onSaveSuppliers={handleSaveSuppliers}
        onSavePurchases={handleSavePurchases}
        onSaveVariants={handleSaveVariants}
        onSaveBundles={handleSaveBundles}
        onSaveStockAudits={handleSaveStockAudits}
        onSavePriceHistory={handleSavePriceHistory}
        onSaveApiTokens={handleSaveApiTokens}
        onSaveThemeSettings={handleSaveThemeSettings}
        onSaveStores={handleSaveStores}
        onSaveAttendance={handleSaveAttendance}
        onSaveLeaves={handleSaveLeaves}
        onSavePayroll={handleSavePayroll}
        operationalTasks={operationalTasks}
        onSaveOperationalTasks={handleSaveOperationalTasks}
        onSaveCashierSessions={handleSaveCashierSessions}
        onSaveBankMfsAccounts={handleSaveBankMfsAccounts}
        onSaveCustomerNotes={handleSaveCustomerNotes}
        onSaveCustomerGroups={handleSaveCustomerGroups}
        onSaveCustomerSegments={handleSaveCustomerSegments}
        onSaveCustomerImports={handleSaveCustomerImports}
        onImportCustomersBatch={handleImportCustomersBatch}
        onSaveCustomerRiskLogs={handleSaveCustomerRiskLogs}
        onSaveCustomerRiskConfig={handleSaveCustomerRiskConfig}
        onSaveCustomerStatusRules={handleSaveCustomerStatusRules}
        onSaveDiscountReferences={handleSaveDiscountReferences}
        onSaveCustomers={handleSaveCustomers}
        onSaveSizeGuides={handleSaveSizeGuides}
        productAttributes={productAttributes}
        onSaveProductAttributes={handleSaveProductAttributes}
        heldPosBills={heldPosBills}
        onParkHeldBill={handleParkHeldBill}
        onResumeHeldBill={handleResumeHeldBill}
        onDeleteHeldBill={handleDeleteHeldBill}
        onCompletePosSale={handleCompletePosSale}
        onSavePromotionalBanners={handleSavePromotionalBanners}
        onCustomerRegistered={handleCustomerRegistered}
        onCartSessionUpdated={handleCartSessionUpdated}
        onNewsletterSubscribed={handleNewsletterSubscribed}
        onSaveExternalConnections={handleSaveExternalConnections}
        onSaveProductsBatch={handleSaveProductsBatch}
        onRefreshApiLogs={handleRefreshApiLogs}
        onRefreshServerState={async () => {
          if (isDemoModeActive()) return;
          const serverData = await fetchServerState();
          if (serverData) applyServerSnapshot(serverData);
        }}
        onSaveCategory={handleSaveCategory}
        onDeleteCategory={handleDeleteCategory}
        onSaveReferralConfig={handleSaveReferralConfig}
        onCreateReferrer={handleCreateReferrer}
        onApproveReward={handleApproveReward}
        onRejectReward={handleRejectReward}
        onAdjustDiscount={handleAdjustDiscount}
        onSaveHomepageSections={handleSaveHomepageSections}
        onApproveReview={handleApproveReview}
        onRejectReview={handleRejectReview}
        onReplyReview={handleReplyReview}
        onSaveProduct={handleSaveProduct}
        onDeleteProduct={handleDeleteProduct}
        onSaveOrder={handleSaveOrder}
        onUpdateOrderStatus={handleUpdateOrderStatus}
        onDeleteOrder={handleDeleteOrder}
        onRestoreOrder={handleRestoreOrder}
        onPermanentDeleteOrder={handlePermanentDeleteOrder}
        onSaveStaff={handleSaveStaff}
        onDeleteStaff={handleDeleteStaff}
        onSaveCourier={handleSaveCourier}
        onDeleteCourier={handleDeleteCourier}
        onSaveSettlement={handleSaveSettlement}
        onSaveExpense={handleSaveExpense}
        onSaveExpenses={handleSaveExpenses}
        onSaveReconciliation={handleSaveReconciliation}
        onSaveConfig={(next) => {
          setConfig(next);
          persistIfReal('config', next);
          syncErpCollectionsToServer({ config: next }, activeUser.name, activeRole);
          addToast('success', getToastMessage('config_saved', lang));
        }}
        onSaveWebsite={handleSaveWebsite}
        onDeleteWebsite={handleDeleteWebsite}
        onSaveLanding={handleSaveLanding}
        onDeleteLanding={handleDeleteLanding}
        onSaveMerchant={handleSaveMerchant}
        onDeleteMerchant={handleDeleteMerchant}
        onSaveCoupon={(c) => {
          const exists = coupons.some((item) => item.id === c.id);
          const next = exists ? coupons.map((item) => (item.id === c.id ? c : item)) : [c, ...coupons];
          setCoupons(next);
          persistIfReal('coupons', next);
          void saveCouponOnServer(c).then((res) => {
            if (!res.ok) addToast('error', res.error || 'Failed to save coupon.');
            else if (Array.isArray(res.coupons) && res.coupons.length > 0 && !isDemoModeActive()) {
              setCoupons(res.coupons);
              persistIfReal('coupons', res.coupons);
            }
          });
          addToast('success', getToastMessage('coupon_saved', lang));
        }}
        onSaveCampaign={handleSaveCampaign}
        onSaveFlashSale={handleSaveFlashSale}
        onUpdateFlashSale={handleSaveFlashSale}
        onDeleteFlashSale={handleDeleteFlashSale}
        onSaveGiftCard={handleSaveGiftCard}
        onUpdateGiftCard={handleSaveGiftCard}
        onSaveLoyalty={handleSaveLoyalty}
        onSaveAffiliate={handleSaveAffiliate}
        onSavePixel={handleSavePixel}
        onDeletePixel={handleDeletePixel}
        onDeleteNewsletterSubscriber={handleDeleteNewsletterSubscriber}
        onSaveWebsiteCustomerFeedback={handleSaveWebsiteCustomerFeedback}
        onSaveWebsiteLead={handleSaveWebsiteLead}
        onApproveCashierDeposit={handleApproveCashierDeposit}
        onPosExchange={handlePosExchange}
        onTransferStock={handleTransferStock}
        onBatchStockAdjust={handleBatchStockAdjust}
        demoMode={demoMode}
        onToggleDemoMode={handleToggleDemoMode}
        onResetDemoData={handleResetDemoData}
        onToggleBlacklist={(cid) => {
          const target = customers.find((c) => c.id === cid);
          const next = customers.map((c) => (c.id === cid ? { ...c, isBlacklisted: !c.isBlacklisted } : c));
          setCustomers(next);
          persistIfReal('crm', next);
          if (!isDemoModeActive()) {
            void toggleCustomerBlockOnServer(cid).then((res) => {
              if (!res.ok) {
                addToast('error', res.error || 'Failed to update block status.');
              } else {
                if (res.customer) {
                  setCustomers((prev) => prev.map((c) => (c.id === cid ? res.customer! : c)));
                }
                if (res.riskLog) {
                  setCustomerRiskLogs((prev) => [res.riskLog!, ...prev]);
                }
              }
            });
          }
          addToast('success', getToastMessage('customer_updated', lang, { name: target?.name || '' }));
        }}
        onUpdateApproval={(id, status) => {
          const next = approvals.map((a) => (a.id === id ? { ...a, status, actionedBy: config.user } : a));
          setApprovals(next);
          persistIfReal('approvals', next);
          addToast('success', getToastMessage('approval_updated', lang, { id, status }));
        }}
        onDeleteDocument={(id) => {
          const next = documents.filter((d) => d.id !== id);
          setDocuments(next);
          persistIfReal('documents', next);
        }}
        onUpdateDocument={handleUpdateDocument}
        onUpdateCredentials={(user) => {
          const next = { ...config, user, password: '********' };
          setConfig(next);
          persistIfReal('config', next);
          addToast('success', getToastMessage('credentials_updated', lang));
          return true;
        }}
        onExportCSV={handleExportCSV}
        onClearAllData={handleClearAllData}
        onBackupJSON={handleBackupJSON}
        onRestoreJSON={handleRestoreJSON}
        onClearNotifications={() => setStaffNotifications([])}
        orderToEdit={orderToEdit}
        onCancelOrderEdit={() => setOrderToEdit(null)}
        onNotify={addToast}
        shopLookConfig={shopLookConfig}
        websiteCollections={websiteCollections}
        membershipTiers={membershipTiers}
        loyaltyRules={loyaltyRules}
        offerCampaigns={offerCampaigns}
        deliveryConfig={deliveryConfig}
        paymentConfig={paymentConfig}
        productDisplayConfig={productDisplayConfig}
        affiliateConfig={affiliateConfig}
        affiliateCommissions={affiliateCommissions}
        affiliatePayouts={affiliatePayouts}
        websiteCustomerMessages={websiteCustomerMessages}
        websiteNotificationLogs={websiteNotificationLogs}
        websiteNotificationSettings={websiteNotificationSettings}
        searchQueryLogs={searchQueryLogs}
        onSaveShopLookConfig={handleSaveShopLookConfig}
        onSaveWebsiteCollections={handleSaveWebsiteCollections}
        onSaveMembershipTiers={handleSaveMembershipTiers}
        onSaveLoyaltyRules={handleSaveLoyaltyRules}
        onSaveOfferCampaigns={handleSaveOfferCampaigns}
        onSaveDeliveryConfig={handleSaveDeliveryConfig}
        onSavePaymentConfig={handleSavePaymentConfig}
        onSaveProductDisplayConfig={handleSaveProductDisplayConfig}
        onSaveAffiliateConfig={handleSaveAffiliateConfig}
        onSaveRegisteredCustomers={handleSaveRegisteredCustomers}
        onSaveWebsiteCustomerMessages={handleSaveWebsiteCustomerMessages}
        onSaveWebsiteNotificationSettings={handleSaveWebsiteNotificationSettings}
        onVerifyBankTransfer={handleVerifyBankTransfer}
        onProcessAffiliatePayout={handleProcessAffiliatePayout}
        onSaveReviewsBatch={(next) => {
          setCustomerReviews(next);
          persistIfReal('customerReviews', next);
          syncErpCollectionsToServer({ customerReviews: next }, activeUser.name, activeRole);
        }}
        onSaveCouponsBatch={(next) => {
          setCoupons(next);
          persistIfReal('coupons', next);
          void saveCouponsBatchOnServer(next).then((res) => {
            if (!res.ok) addToast('error', res.error || 'Failed to sync coupons.');
          });
        }}
        beautyConfig={beautyConfig}
        beautyBranches={beautyBranches}
        beautyCategories={beautyCategories}
        beautyServices={beautyServices}
        beautyAddons={beautyAddons}
        beautyPackages={beautyPackages}
        beautySpecialists={beautySpecialists}
        beautyBookings={beautyBookings}
        beautyGallery={beautyGallery}
        onSaveBeautyConfig={handleSaveBeautyConfig}
        onSaveBeautyBranches={handleSaveBeautyBranches}
        onSaveBeautyCategories={handleSaveBeautyCategories}
        onSaveBeautyServices={handleSaveBeautyServices}
        onSaveBeautyAddons={handleSaveBeautyAddons}
        onSaveBeautyPackages={handleSaveBeautyPackages}
        onSaveBeautySpecialists={handleSaveBeautySpecialists}
        onSaveBeautyGallery={handleSaveBeautyGallery}
        onCreateBeautyBooking={handleCreateBeautyBooking}
        onBeautyBookingAction={handleBeautyBookingAction}
        onToggleBeautyBlockedSlot={handleToggleBeautyBlockedSlot}
        onBeautyReviewAction={handleBeautyReviewAction}
      />

      {/* Global Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />

      {/* Clear Data In-App Confirmation Modal */}
      {isClearConfirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setIsClearConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 shadow-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[var(--admin-text)]">
              {lang === 'bn' ? 'লোকাল ডাটা রিসেট নিশ্চিত করুন' : 'Confirm Local Data Reset'}
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {lang === 'bn'
                ? 'সতর্কতা: আপনি কি নিশ্চিত যে সমস্ত লোকাল ডাটা মুছে দিয়ে ডিফল্ট অবস্থায় ফিরিয়ে নিতে চান?'
                : 'Warning: Are you sure you want to clear local data and restore initial defaults?'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsClearConfirmOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  localStorage.clear();
                  window.location.reload();
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white keep-white cursor-pointer"
              >
                {lang === 'bn' ? 'রিসেট করুন' : 'Reset Data'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Modal */}
      {isWhatsAppModalOpen && (
        <WhatsAppTemplatesModal
          isOpen={isWhatsAppModalOpen}
          onClose={() => setIsWhatsAppModalOpen(false)}
          order={orders[0] || null}
          config={config}
        />
      )}

      {/* Keyboard Shortcuts Modal */}
      {isShortcutsOpen && (
        <KeyboardShortcutsModal
          isOpen={isShortcutsOpen}
          onClose={() => setIsShortcutsOpen(false)}
        />
      )}
    </AdminLayout>
  );
};
