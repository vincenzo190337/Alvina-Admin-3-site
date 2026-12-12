import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BankMfsAccount,
  CustomerReview,
  GuestCartSession,
  LoyaltyRuleConfig,
  NewsletterSubscriber,
  Order,
  Product,
  ProductDisplayConfig,
  PromoCode,
  PromotionalBannerItem,
  RegisteredWebCustomer,
  ReturnRefund,
  ReturnRequestItem,
  ShopLookConfig,
  WebsiteDeliveryConfig,
  WebsiteOfferCampaign,
  WebsitePaymentConfig,
} from '../../types';
import {
  fetchPublicWebsiteCms,
  fetchStorefrontCustomerMe,
  forgotStorefrontPassword,
  getCustomerAuthToken,
  joinStorefrontAffiliate,
  loginStorefrontCustomer,
  logoutStorefrontCustomer,
  logStorefrontSearch,
  placeStorefrontCheckoutOrder,
  recordStorefrontCartActivity,
  registerStorefrontCustomer,
  sendStorefrontOtpOnServer,
  subscribeStorefrontNewsletter,
  submitStorefrontReturnRequest,
  submitStorefrontReview,
  syncOrderTransactionToServer,
  updateStorefrontCustomerProfile,
  validateStorefrontCoupon,
  verifyStorefrontOtpOnServer,
} from '../../services/api/backendSyncService';
import {
  getWebsiteCmsState,
  subscribeWebsiteCms,
  WebsiteCmsState,
} from '../../services/website/websiteCmsService';
import { isDemoModeActive } from '../../utils/storage';
import { decryptVaultData, encryptVaultData, getOrCreateDeviceSalt, registerDeviceBiometric, verifyDeviceBiometric } from './alvinaSecurity';
import { sounds } from '../../utils/soundEffects';
import {
  AlvinaProduct,
  buildMergedLooks,
  buildMergedOffers,
  buildMergedStorefrontCatalog,
  buildReceivingBanks,
  INITIAL_COUPONS,
  INITIAL_REVIEWS,
  isNotExpired,
  LookBundle,
  OfferBanner,
  ReceivingBank,
  STORE_PAYMENT_CONFIG,
  StoreCoupon,
  StoreLanguage,
  StoreReview,
  validateBdPhone11,
} from './alvinaWebsiteData';

export interface CheckoutDraftInput {
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  customerAddress?: string;
  district?: string;
  area?: string;
  deliveryZone?: 'dhaka' | 'outside';
  paymentMethod?: string;
  note?: string;
  items?: CartItem[];
  convertedOrderId?: number;
}

export interface CartItem {
  productId: string;
  erpProductId?: number;
  sku?: string;
  name: string;
  brand: string;
  department: 'dress' | 'skincare';
  image: string;
  price: number;
  originalPrice?: number;
  size: string;
  color?: string;
  quantity: number;
}

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  address: string;
  district?: string;
  area?: string;
  deliveryZone: 'dhaka' | 'outside';
  isDefault?: boolean;
}

export interface NotificationPrefs {
  orders: boolean;
  offers: boolean;
  wishlistAlerts: boolean;
  skincareReminders: boolean;
}

export interface StoreNotification {
  id: string;
  title: string;
  body: string;
  category: 'order' | 'offer' | 'security' | 'stock';
  read: boolean;
  createdAt: string;
}

export interface LocalOrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress: string;
  district?: string;
  area?: string;
  note?: string;
  deliveryZone: 'dhaka' | 'outside';
  items: CartItem[];
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  total: number;
  couponCode?: string;
  referralCodeUsed?: string;
  paymentMethod: 'COD' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank';
  prepaidProvider?: string;
  paymentFromNumber?: string;
  transactionId?: string;
  receiptName?: string;
  bankTransferDetails?: {
    bankId: string;
    bankName: string;
    senderAccountName: string;
    transferReference: string;
    receiptName?: string;
    receiptPreviewLocal?: string;
  };
  paymentStatus: 'Pending' | 'Paid' | 'Pending Verification';
  orderStatus: 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  createdAt: string;
  syncedToCloud?: boolean;
}

export interface StoreUserProfile {
  uid: string;
  displayName: string;
  phone: string;
  email?: string;
  membershipLevel: 'Bronze' | 'Silver' | 'Gold';
  points: number;
  totalSpent: number;
  referralCode: string;
  welcomeOfferClaimed: boolean;
  biometricEnabled: boolean;
  biometricCredentialId?: string;
  darkMode: boolean;
  batterySaver: boolean;
  notificationPrefs: NotificationPrefs;
  birthday?: string;
  anniversary?: string;
  isLocalOnly?: boolean;
}

interface EncryptedVaultState {
  addresses: SavedAddress[];
  orders: LocalOrderRecord[];
  cart: CartItem[];
  wishlist: string[];
  recentSearches: string[];
  recentlyViewed: string[];
  notificationPrefs: NotificationPrefs;
  skincareReminderDismissedIds: string[];
  affiliateLinks: Record<string, string>;
  helpfulReviewIds: string[];
  usedCoupons: string[];
  birthday?: string;
  anniversary?: string;
}

interface MobileAccountRecord {
  uid: string;
  displayName: string;
  phone: string;
  address: string;
  email?: string;
  password: string;
  birthday?: string;
  anniversary?: string;
  createdAt: string;
}

export interface PlaceOrderInput {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress: string;
  district?: string;
  area?: string;
  note?: string;
  deliveryZone: 'dhaka' | 'outside';
  couponCode?: string;
  paymentMethod: 'COD' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank';
  paymentFromNumber?: string;
  transactionId?: string;
  bankTransferDetails?: {
    bankId: string;
    bankName: string;
    senderAccountName: string;
    transferReference: string;
    receiptName?: string;
    receiptPreviewLocal?: string;
  };
  saveAddressForFuture?: boolean;
  landingPageId?: number;
  landingPageSlug?: string;
  abVariant?: 'A' | 'B';
  utmSource?: string;
  utmCampaign?: string;
}

export interface LiveDeliverySettings {
  insideDhakaCharge: number;
  outsideDhakaCharge: number;
  freeDeliveryThreshold: number;
  memberFreeDeliveryMin: number;
  estimatedInsideDhaka: string;
  estimatedOutsideDhaka: string;
  deliveryInstructions?: string;
}

export interface LivePaymentSettings {
  codEnabled: boolean;
  bkashEnabled: boolean;
  nagadEnabled: boolean;
  rocketEnabled: boolean;
  bankTransferEnabled: boolean;
  bkashNumber: string;
  nagadNumber: string;
  rocketNumber: string;
}

export interface AlvinaWebsiteBridgeProps {
  erpProducts?: Product[];
  erpOrders?: Order[];
  erpReturns?: ReturnRefund[];
  erpCoupons?: PromoCode[];
  erpReviews?: CustomerReview[];
  erpBankAccounts?: BankMfsAccount[];
  erpOfferCampaigns?: WebsiteOfferCampaign[];
  erpPromotionalBanners?: PromotionalBannerItem[];
  erpDeliveryConfig?: WebsiteDeliveryConfig;
  erpPaymentConfig?: WebsitePaymentConfig;
  erpShopLookConfig?: ShopLookConfig;
  erpLoyaltyRules?: LoyaltyRuleConfig;
  erpProductDisplayConfig?: ProductDisplayConfig;
  initialLang?: StoreLanguage;
  storeId?: string;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onSaveOrder?: (order: Order) => void;
  onReturnRequested?: (ret: ReturnRefund) => void;
  onCustomerRegistered?: (customer: RegisteredWebCustomer) => void;
  onCustomerUpdated?: (customer: RegisteredWebCustomer) => void;
  onReviewSubmitted?: (review: CustomerReview) => void;
  onCartSessionUpdated?: (session: GuestCartSession) => void;
  onNewsletterSubscribed?: (subscriber: NewsletterSubscriber) => void;
}

interface AlvinaWebsiteContextValue {
  isOnline: boolean;
  language: StoreLanguage;
  toggleLanguage: () => void;
  setLanguage: (l: StoreLanguage) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  batterySaver: boolean;
  toggleBatterySaver: () => void;
  prefersReducedMotion: boolean;
  toastMessage: string | null;
  showToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  vaultReady: boolean;
  keyFingerprint: string;
  syncStatus: 'local-encrypted' | 'syncing' | 'synced' | 'offline-queued';
  lastSyncTime: string | null;
  isLoggedIn: boolean;
  userProfile: StoreUserProfile | null;
  catalog: AlvinaProduct[];
  cmsState: WebsiteCmsState;
  maxCampaignDiscountPercent: number;
  receivingBanks: ReceivingBank[];
  deliverySettings: LiveDeliverySettings;
  paymentSettings: LivePaymentSettings;
  displayConfig: ProductDisplayConfig;
  lookbookSettings: { enabled: boolean; looks: LookBundle[] };
  heroBannerOverride: PromotionalBannerItem | null;
  heroBannerOverrides: {
    dress: PromotionalBannerItem | null;
    skincare: PromotionalBannerItem | null;
  };
  promotionalBanners: PromotionalBannerItem[];
  activeOffers: OfferBanner[];
  activeCoupons: StoreCoupon[];
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, 'quantity'> & { quantity?: number }, silent?: boolean) => void;
  addMultipleToCart: (items: Array<Omit<CartItem, 'quantity'> & { quantity?: number }>, msg?: string) => void;
  triggerFlyToCart: (imageUrl: string, sourceEl?: HTMLElement | null) => void;
  updateCartQuantity: (productId: string, size: string, delta: number) => void;
  removeFromCart: (productId: string, size: string) => void;
  clearCart: () => void;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  compareSkincareIds: string[];
  toggleCompareSkincare: (productId: string) => void;
  clearCompareSkincare: () => void;
  customerReturns: ReturnRefund[];
  submitReturnRequest: (input: {
    orderNumber: string;
    orderId?: string;
    customerName: string;
    phone: string;
    refundMethod: ReturnRefund['refundMethod'];
    reason: string;
    refundAmount?: number;
    items: ReturnRequestItem[];
  }) => Promise<{ ok: boolean; returnRecord?: ReturnRefund; error?: string }>;
  recentSearches: string[];
  addSearchHistory: (query: string) => void;
  recentlyViewed: AlvinaProduct[];
  markProductViewed: (productId: string) => void;
  orders: LocalOrderRecord[];
  lastPlacedOrder: LocalOrderRecord | null;
  placeOrder: (input: PlaceOrderInput) => Promise<LocalOrderRecord>;
  syncCheckoutDraft: (draft: CheckoutDraftInput) => void;
  addresses: SavedAddress[];
  addAddress: (addr: Omit<SavedAddress, 'id'>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  notifications: StoreNotification[];
  unreadNotifCount: number;
  markAllNotificationsRead: () => void;
  updateNotificationPrefs: (prefs: Partial<NotificationPrefs>) => void;
  dismissSkincareReminder: (productId: string) => void;
  skincareReminderDismissedIds: string[];
  getEffectiveStock: (product: AlvinaProduct) => number;
  getProductSoldCount: (productId: string) => number;
  validateCoupon: (
    code: string,
    subtotal: number,
    deliveryZone: 'dhaka' | 'outside'
  ) => Promise<{ ok: boolean; discount: number; freeDelivery: boolean; message: string; coupon?: StoreCoupon }>;
  reviewsByProduct: Record<string, StoreReview[]>;
  allReviews: StoreReview[];
  loadProductReviews: (productId: string) => void;
  submitProductReview: (
    productId: string,
    rating: number,
    comment: string,
    authorName?: string,
    customerImages?: string[],
    photoConsentConfirmed?: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  helpfulReviewIds: string[];
  toggleReviewHelpful: (reviewId: string) => void;
  subscribedStockAlerts: string[];
  subscribeStockAlert: (productId: string, size: string, contact?: string) => Promise<boolean>;
  generateAffiliateLink: (productId: string) => Promise<string>;
  getAffiliateLink: (productId: string) => string | undefined;
  updatePersonalDates: (birthday?: string, anniversary?: string) => Promise<void>;
  enableBiometricLogin: () => Promise<boolean>;
  disableBiometricLogin: () => Promise<void>;
  hasBiometricSetup: boolean;
  loginWithBiometric: () => Promise<boolean>;
  sendCustomerOtp: (
    phone: string,
    purpose?: 'register' | 'login' | 'reset' | 'verify'
  ) => Promise<{ ok: boolean; message?: string; expiresInSeconds?: number; cooldownSeconds?: number; error?: string }>;
  verifyCustomerOtp: (
    phone: string,
    code: string,
    purpose?: 'register' | 'login' | 'reset' | 'verify'
  ) => Promise<{ ok: boolean; error?: string }>;
  registerWithMobileAccount: (data: {
    name: string;
    phone: string;
    address: string;
    email?: string;
    password: string;
    birthday?: string;
    anniversary?: string;
    otpCode?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  loginWithMobileAccount: (phone: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  resetMobilePassword: (phone: string, newPassword: string, otpCode?: string) => Promise<{ ok: boolean; error?: string }>;
  loginDemoMember: () => Promise<boolean>;
  logout: () => Promise<void>;
  subscribeNewsletter: (contact: string) => Promise<void>;
}

const VAULT_STORAGE_KEY = 'alvina_encrypted_vault_v2';
const PROFILE_STORAGE_KEY = 'alvina_local_profile_v2';
const NOTIFS_STORAGE_KEY = 'alvina_local_notifs_v2';
const UI_PREFS_STORAGE_KEY = 'alvina_ui_prefs_v2';
const WEBSITE_THEME_STORAGE_KEY = 'alvina_website_theme';
const MOBILE_ACCOUNTS_KEY = 'alvina_mobile_accounts_v2';
const REVIEWS_STORAGE_KEY = 'alvina_local_reviews_v2';
const STOCK_ALERTS_KEY = 'alvina_stock_alerts_v2';

function resolveInitialWebsiteTheme(): { darkMode: boolean; isManual: boolean } {
  try {
    const explicit = localStorage.getItem(WEBSITE_THEME_STORAGE_KEY);
    if (explicit === 'dark') return { darkMode: true, isManual: true };
    if (explicit === 'light') return { darkMode: false, isManual: true };
    const saved = localStorage.getItem(UI_PREFS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.themeSource === 'manual' && typeof parsed.darkMode === 'boolean') {
        return { darkMode: parsed.darkMode, isManual: true };
      }
    }
  } catch {}
  return { darkMode: false, isManual: false };
}

const DEFAULT_PREFS: NotificationPrefs = {
  orders: true,
  offers: true,
  wishlistAlerts: true,
  skincareReminders: true,
};

const EMPTY_VAULT: EncryptedVaultState = {
  addresses: [],
  orders: [],
  cart: [],
  wishlist: [],
  recentSearches: [],
  recentlyViewed: [],
  notificationPrefs: DEFAULT_PREFS,
  skincareReminderDismissedIds: [],
  affiliateLinks: {},
  helpfulReviewIds: [],
  usedCoupons: [],
};

const AlvinaWebsiteContext = createContext<AlvinaWebsiteContextValue | null>(null);

export const useAlvinaWebsite = (): AlvinaWebsiteContextValue => {
  const ctx = useContext(AlvinaWebsiteContext);
  if (!ctx) {
    throw new Error('useAlvinaWebsite must be used within AlvinaWebsiteProvider');
  }
  return ctx;
};

export const AlvinaWebsiteProvider: React.FC<AlvinaWebsiteBridgeProps & { children: React.ReactNode }> = ({
  children,
  erpProducts = [],
  erpOrders = [],
  erpReturns = [],
  erpCoupons = [],
  erpReviews = [],
  erpBankAccounts = [],
  erpOfferCampaigns = [],
  erpPromotionalBanners = [],
  erpDeliveryConfig,
  erpPaymentConfig,
  erpShopLookConfig,
  erpLoyaltyRules,
  erpProductDisplayConfig,
  initialLang = 'en',
  storeId,
  onNotify,
  onSaveOrder,
  onReturnRequested,
  onCustomerRegistered,
  onCustomerUpdated,
  onReviewSubmitted,
  onCartSessionUpdated,
  onNewsletterSubscribed,
}) => {
  const [isOnline, setIsOnline] = useState<boolean>(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const [language, setLanguageState] = useState<StoreLanguage>(() => {
    try {
      const saved = localStorage.getItem(UI_PREFS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.language === 'bn' || parsed.language === 'en') return parsed.language;
      }
    } catch {}
    return initialLang === 'bn' ? 'bn' : 'en';
  });

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'en' ? 'bn' : 'en'));
  }, []);

  const initialThemeRef = useRef<{ darkMode: boolean; isManual: boolean } | null>(null);
  if (initialThemeRef.current === null) {
    initialThemeRef.current = resolveInitialWebsiteTheme();
  }
  const hasManualThemeRef = useRef<boolean>(initialThemeRef.current.isManual);
  const [darkMode, setDarkMode] = useState<boolean>(initialThemeRef.current.darkMode);

  const [batterySaver, setBatterySaver] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(UI_PREFS_STORAGE_KEY);
      if (saved) return Boolean(JSON.parse(saved).batterySaver);
    } catch {}
    return false;
  });

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useLayoutEffect(() => {
    try {
      const roots = document.querySelectorAll('.alvina-website-root');
      roots.forEach((el) => {
        el.classList.toggle('dark', darkMode);
        (el as HTMLElement).style.colorScheme = darkMode ? 'dark' : 'light';
      });
      if (!document.querySelector('.alvina-admin-root')) {
        document.documentElement.style.colorScheme = darkMode ? 'dark' : 'light';
        document.body.style.backgroundColor = darkMode ? '#121211' : '#FAF8F4';
        document.body.style.color = darkMode ? '#F5F2EA' : '#171717';
      }
    } catch {}
  }, [darkMode]);

  useEffect(() => {
    return () => {
      try {
        if (!document.querySelector('.alvina-admin-root')) {
          document.documentElement.style.colorScheme = '';
          document.body.style.backgroundColor = '';
          document.body.style.color = '';
        }
      } catch {}
    };
  }, []);

  useEffect(() => {
    try {
      if (hasManualThemeRef.current) {
        localStorage.setItem(WEBSITE_THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
      }
      localStorage.setItem(
        UI_PREFS_STORAGE_KEY,
        JSON.stringify({
          darkMode,
          themeSource: hasManualThemeRef.current ? 'manual' : 'system',
          batterySaver,
          language,
        })
      );
    } catch {}
  }, [darkMode, batterySaver, language]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback(
    (msg: string, type: 'success' | 'error' | 'info' | 'warning' = 'success') => {
      setToastMessage(msg);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
      if (onNotify) onNotify(type, msg);
    },
    [onNotify]
  );

  const [isCartOpen, setIsCartOpen] = useState(false);
  const lastAddGuardRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });
  const [vault, setVault] = useState<EncryptedVaultState>(EMPTY_VAULT);
  const vaultRef = useRef<EncryptedVaultState>(EMPTY_VAULT);
  const [vaultReady, setVaultReady] = useState(false);
  const [keyFingerprint, setKeyFingerprint] = useState('AES-256-INIT');
  const [syncStatus, setSyncStatus] = useState<'local-encrypted' | 'syncing' | 'synced' | 'offline-queued'>(
    'local-encrypted'
  );
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [profile, setProfile] = useState<StoreUserProfile | null>(null);
  const [notifications, setNotifications] = useState<StoreNotification[]>([]);
  const [localReviews, setLocalReviews] = useState<StoreReview[]>([]);
  const [subscribedStockAlerts, setSubscribedStockAlerts] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STOCK_ALERTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [lastPlacedOrder, setLastPlacedOrder] = useState<LocalOrderRecord | null>(null);
  const [cmsState, setCmsState] = useState<WebsiteCmsState>(() => getWebsiteCmsState());
  const [maxCampaignDiscountPercent, setMaxCampaignDiscountPercent] = useState<number>(0);

  useEffect(() => {
    const unsub = subscribeWebsiteCms((next) => {
      setCmsState(next);
    });
    if (!isDemoModeActive()) {
      void fetchPublicWebsiteCms().then((res) => {
        if (res.ok && res.cmsState) {
          const remoteCms = res.cmsState as Partial<WebsiteCmsState>;
          setCmsState((prev) => ({
            ...prev,
            ...remoteCms,
            heroSettings: { ...prev.heroSettings!, ...(remoteCms.heroSettings || {}) },
            dressCategoryGrid: { ...prev.dressCategoryGrid!, ...(remoteCms.dressCategoryGrid || {}) },
            popupConfig: { ...prev.popupConfig!, ...(remoteCms.popupConfig || {}) },
            infoBlocks: {
              dress: { ...prev.infoBlocks!.dress, ...(remoteCms.infoBlocks?.dress || {}) },
              skincare: { ...prev.infoBlocks!.skincare, ...(remoteCms.infoBlocks?.skincare || {}) },
              beauty: { ...prev.infoBlocks!.beauty, ...(remoteCms.infoBlocks?.beauty || {}) },
            },
            benefits:
              Array.isArray(remoteCms.benefits) && remoteCms.benefits.length > 0
                ? remoteCms.benefits
                : prev.benefits,
            footer: { ...prev.footer, ...(remoteCms.footer || {}) },
          }));
          if (typeof res.maxCampaignDiscountPercent === 'number') {
            setMaxCampaignDiscountPercent(res.maxCampaignDiscountPercent);
          }
        }
      });
    }
    return unsub;
  }, []);

  const [sessionId] = useState<string>(() => {
    try {
      const existing = localStorage.getItem('alvina_storefront_session_id');
      if (existing) return existing;
      const created = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem('alvina_storefront_session_id', created);
      return created;
    } catch {
      return `sess-${Date.now()}`;
    }
  });

  const deviceSalt = useMemo(() => getOrCreateDeviceSalt(), []);
  const passphrase = useMemo(
    () => (profile?.uid ? `ALVINA:${profile.uid}:${deviceSalt}` : `ALVINA:GUEST:${deviceSalt}`),
    [profile?.uid, deviceSalt]
  );

  const persistVault = useCallback(
    async (next: EncryptedVaultState) => {
      try {
        const encrypted = await encryptVaultData(next, passphrase);
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(encrypted));
        setKeyFingerprint(encrypted.keyFingerprint);
        setLastSyncTime(new Date().toISOString());
        setSyncStatus(isOnline ? (profile ? 'synced' : 'local-encrypted') : 'offline-queued');
      } catch {
        setSyncStatus('local-encrypted');
      }
    },
    [passphrase, isOnline, profile]
  );

  const mutateVault = useCallback(
    (updater: (prev: EncryptedVaultState) => EncryptedVaultState): EncryptedVaultState => {
      const next = updater(vaultRef.current);
      vaultRef.current = next;
      setVault(next);
      void persistVault(next);
      return next;
    },
    [persistVault]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const savedProfileRaw = localStorage.getItem(PROFILE_STORAGE_KEY);
        let parsedProfile: StoreUserProfile | null = null;
        if (savedProfileRaw) {
          parsedProfile = JSON.parse(savedProfileRaw);
          if (active && parsedProfile) setProfile(parsedProfile);
        }
        const savedVaultRaw = localStorage.getItem(VAULT_STORAGE_KEY);
        if (savedVaultRaw) {
          const blob = JSON.parse(savedVaultRaw);
          setKeyFingerprint(blob.keyFingerprint || 'AES-256');
          const key = parsedProfile?.uid
            ? `ALVINA:${parsedProfile.uid}:${deviceSalt}`
            : `ALVINA:GUEST:${deviceSalt}`;
          const decrypted = await decryptVaultData<Partial<EncryptedVaultState>>(blob, key);
          if (decrypted && active) {
            const hydrated: EncryptedVaultState = {
              ...EMPTY_VAULT,
              ...decrypted,
              affiliateLinks: decrypted.affiliateLinks || {},
              helpfulReviewIds: decrypted.helpfulReviewIds || [],
              usedCoupons: decrypted.usedCoupons || [],
            };
            vaultRef.current = hydrated;
            setVault(hydrated);
          }
        }
        const notifsRaw = localStorage.getItem(NOTIFS_STORAGE_KEY);
        if (notifsRaw && active) {
          setNotifications(JSON.parse(notifsRaw));
        } else if (active) {
          setNotifications([
            {
              id: 'welcome-info',
              title: language === 'bn' ? 'ALVINA স্টোরে স্বাগতম!' : 'Welcome to ALVINA!',
              body:
                language === 'bn'
                  ? 'ড্রেস ও স্কিনকেয়ার একই ব্যাগে অর্ডার করুন — অফলাইন ক্যাশ ও ক্লাউড সিংক সক্রিয়।'
                  : 'Shop Dress & Skincare in one shared bag with offline & cloud sync.',
              category: 'security',
              read: false,
              createdAt: new Date().toISOString(),
            },
          ]);
        }
        const revRaw = localStorage.getItem(REVIEWS_STORAGE_KEY);
        if (revRaw && active) {
          setLocalReviews(JSON.parse(revRaw));
        }
      } catch {
        // Ignore parse failures
      } finally {
        if (active) setVaultReady(true);
      }
    })();

    // Capture ?ref=ALV-... affiliate query parameter
    try {
      const ref = new URLSearchParams(window.location.search).get('ref');
      if (ref && ref.toUpperCase().startsWith('ALV-')) {
        sessionStorage.setItem('alvina_pending_ref', ref.toUpperCase());
      }
    } catch {}

    // Verify existing Sanctum customer session/token on live mode
    if (!isDemoModeActive() && (getCustomerAuthToken() || localStorage.getItem(PROFILE_STORAGE_KEY))) {
      void fetchStorefrontCustomerMe().then((res) => {
        if (!active || !res.ok || !res.customer) return;
        const c = res.customer;
        setProfile((prev) => {
          const synced: StoreUserProfile = {
            uid: String(c.id),
            displayName: c.name,
            phone: c.phone,
            email: c.email || undefined,
            membershipLevel: prev?.membershipLevel || 'Bronze',
            points: c.rewardPoints || 0,
            totalSpent: prev?.totalSpent || 0,
            referralCode: c.referralCode || `ALV-${c.phone.slice(-5)}`,
            welcomeOfferClaimed: prev?.welcomeOfferClaimed ?? false,
            biometricEnabled: prev?.biometricEnabled ?? false,
            biometricCredentialId: prev?.biometricCredentialId,
            darkMode,
            batterySaver,
            notificationPrefs: DEFAULT_PREFS,
            birthday: c.birthday,
            anniversary: c.weddingAnniversary,
          };
          try {
            localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(synced));
          } catch {}
          return synced;
        });
        if (onCustomerUpdated) onCustomerUpdated(c);
      });
    }

    return () => {
      active = false;
    };
  }, [deviceSalt]);

  const catalog = useMemo(() => buildMergedStorefrontCatalog(erpProducts), [erpProducts]);
  const receivingBanks = useMemo(() => buildReceivingBanks(erpBankAccounts), [erpBankAccounts]);

  const deliverySettings = useMemo<LiveDeliverySettings>(() => {
    const inside = erpDeliveryConfig?.insideDhakaCharge ?? STORE_PAYMENT_CONFIG.deliveryChargeDhaka;
    const outside = erpDeliveryConfig?.outsideDhakaCharge ?? STORE_PAYMENT_CONFIG.deliveryChargeOutsideDhaka;
    const threshold = erpDeliveryConfig?.freeDeliveryThreshold ?? STORE_PAYMENT_CONFIG.freeDeliveryThreshold;
    const memberMin =
      erpDeliveryConfig?.memberFreeDeliveryEnabled === false
        ? threshold
        : Math.min(threshold, STORE_PAYMENT_CONFIG.memberFreeDeliveryMin);
    return {
      insideDhakaCharge: inside,
      outsideDhakaCharge: outside,
      freeDeliveryThreshold: threshold,
      memberFreeDeliveryMin: memberMin,
      estimatedInsideDhaka: erpDeliveryConfig?.estimatedInsideDhaka || '1–2 business days',
      estimatedOutsideDhaka: erpDeliveryConfig?.estimatedOutsideDhaka || '2–4 business days',
      deliveryInstructions: erpDeliveryConfig?.deliveryInstructions,
    };
  }, [erpDeliveryConfig]);

  const paymentSettings = useMemo<LivePaymentSettings>(() => {
    const findMfsNum = (providerKeyword: string, fallback: string) => {
      const mfsAcc = erpBankAccounts.find(
        (a) =>
          a.kind === 'MFS' &&
          a.status === 'Active' &&
          a.showOnWebsite !== false &&
          a.provider.toLowerCase().includes(providerKeyword)
      );
      return mfsAcc?.accountNumber || fallback;
    };
    return {
      codEnabled: erpPaymentConfig?.codEnabled ?? true,
      bkashEnabled: erpPaymentConfig?.bkashEnabled ?? true,
      nagadEnabled: erpPaymentConfig?.nagadEnabled ?? true,
      rocketEnabled: erpPaymentConfig?.rocketEnabled ?? true,
      bankTransferEnabled: erpPaymentConfig?.bankTransferEnabled ?? true,
      bkashNumber: findMfsNum(
        'bkash',
        erpPaymentConfig?.bkashNumber || STORE_PAYMENT_CONFIG.mobileBanking.bKash.number
      ),
      nagadNumber: findMfsNum(
        'nagad',
        erpPaymentConfig?.nagadNumber || STORE_PAYMENT_CONFIG.mobileBanking.Nagad.number
      ),
      rocketNumber: findMfsNum(
        'rocket',
        erpPaymentConfig?.rocketNumber || STORE_PAYMENT_CONFIG.mobileBanking.Rocket.number
      ),
    };
  }, [erpBankAccounts, erpPaymentConfig]);

  const displayConfig = useMemo<ProductDisplayConfig>(
    () => ({
      showAvailableStock: erpProductDisplayConfig?.showAvailableStock ?? true,
      showSoldCount: erpProductDisplayConfig?.showSoldCount ?? true,
      showWeeklySold: erpProductDisplayConfig?.showWeeklySold ?? true,
      showRating: erpProductDisplayConfig?.showRating ?? true,
      showReviewCount: erpProductDisplayConfig?.showReviewCount ?? true,
      showDiscountBadge: erpProductDisplayConfig?.showDiscountBadge ?? true,
      showTrendingBadge: erpProductDisplayConfig?.showTrendingBadge ?? true,
      showBestSellerBadge: erpProductDisplayConfig?.showBestSellerBadge ?? true,
      showNewBadge: erpProductDisplayConfig?.showNewBadge ?? true,
      showLimitedStockWarning: erpProductDisplayConfig?.showLimitedStockWarning ?? true,
      limitedStockThreshold: erpProductDisplayConfig?.limitedStockThreshold ?? 5,
      showOutOfStockStatus: erpProductDisplayConfig?.showOutOfStockStatus ?? true,
    }),
    [erpProductDisplayConfig]
  );

  const lookbookSettings = useMemo(
    () => ({
      enabled: erpShopLookConfig?.enabled ?? true,
      looks: buildMergedLooks(erpShopLookConfig, catalog),
    }),
    [erpShopLookConfig, catalog]
  );

  const heroBannerOverrides = useMemo(() => {
    const active = [...erpPromotionalBanners]
      .filter((b) => b.isActive)
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));

    const dressHero =
      active.find((b) => b.placement === 'hero_banner' && b.targetPage === 'dress') ||
      active.find(
        (b) =>
          b.placement === 'hero_banner' &&
          (!b.targetPage || b.targetPage === 'all' || b.targetPage === 'home')
      ) ||
      active.find((b) => b.targetPage === 'dress') ||
      null;

    const skincareHero =
      active.find((b) => b.placement === 'hero_banner' && b.targetPage === 'skincare') ||
      active.find((b) => b.targetPage === 'skincare') ||
      null;

    return {
      dress: dressHero,
      skincare: skincareHero,
    };
  }, [erpPromotionalBanners]);

  const heroBannerOverride = heroBannerOverrides.dress;

  const activePromotionalBanners = useMemo(
    () =>
      [...erpPromotionalBanners]
        .filter((b) => b.isActive)
        .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999)),
    [erpPromotionalBanners]
  );

  const activeOffers = useMemo(
    () => buildMergedOffers(erpOfferCampaigns),
    [erpOfferCampaigns]
  );

  const activeCoupons = useMemo(() => {
    const base = INITIAL_COUPONS.filter((c) => isNotExpired(c.expiresAt));
    const codes = new Set(base.map((c) => c.code.toUpperCase()));
    const merged = [...base];
    for (const ec of erpCoupons) {
      if (ec.status !== 'Active') continue;
      if (ec.expiryDate && !isNotExpired(ec.expiryDate)) continue;
      const upper = ec.code.toUpperCase();
      if (codes.has(upper)) continue;
      merged.push({
        code: upper,
        title: ec.title || ec.code,
        description:
          ec.discountType === 'percentage'
            ? `${ec.discountValue}% ছাড় (সর্বনিম্ন অর্ডার ৳${ec.minOrderValue || 0})`
            : ec.discountType === 'free_delivery'
            ? `ফ্রি ডেলিভারি (সর্বনিম্ন অর্ডার ৳${ec.minOrderValue || 0})`
            : `৳${ec.discountValue} ছাড় (সর্বনিম্ন অর্ডার ৳${ec.minOrderValue || 0})`,
        type:
          ec.discountType === 'percentage'
            ? 'percent'
            : ec.discountType === 'free_delivery'
            ? 'free-delivery'
            : 'fixed',
        value: ec.discountValue,
        minOrder: ec.minOrderValue || 0,
        maxDiscount: ec.maxDiscountAmount,
        membersOnly:
          ec.scope === 'member_only' ||
          Boolean(ec.allowedMembershipTiers && ec.allowedMembershipTiers.length > 0),
        expiresAt: ec.expiryDate || '2027-12-31T23:59:59Z',
      });
    }
    return merged;
  }, [erpCoupons]);

  const orders = useMemo(() => {
    const erpByOrderNum = new Map<string, Order>();
    for (const eo of erpOrders) {
      if (eo.orderNumber) erpByOrderNum.set(eo.orderNumber.toUpperCase(), eo);
    }
    const mapErpStatus = (status: Order['status']): LocalOrderRecord['orderStatus'] => {
      if (status === 'Delivered') return 'Delivered';
      if (status === 'Cancelled' || status === 'Cancelled Delivery' || status === 'Delivery Cancel' || status === 'Returned' || status === 'Return') return 'Cancelled';
      if (status === 'Shipped' || status === 'Out for Delivery' || status === 'Out For Delivery' || status === 'Courier Booked' || status === 'Picked Up') return 'Shipped';
      if (status === 'Processing' || status === 'Ready to Ship' || status === 'RTS — Ready To Ship') return 'Processing';
      return 'Confirmed';
    };
    return [...vault.orders]
      .map((ord) => {
        const erpMatch = erpByOrderNum.get(ord.orderNumber.toUpperCase());
        if (!erpMatch) return ord;
        return {
          ...ord,
          orderStatus: mapErpStatus(erpMatch.status),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [vault.orders, erpOrders]);

  const loyaltyPointsMultiplier = useMemo(() => {
    if (erpLoyaltyRules?.enabled === false) return 0;
    const perAmt = erpLoyaltyRules?.earnPerAmount || 100;
    const perUnit = erpLoyaltyRules?.pointsPerUnit ?? STORE_PAYMENT_CONFIG.pointsPerHundredTaka;
    return perUnit / Math.max(1, perAmt);
  }, [erpLoyaltyRules]);

  const userProfile = useMemo<StoreUserProfile | null>(() => {
    if (!profile) return null;
    const spent = orders.filter((o) => o.orderStatus !== 'Cancelled').reduce((sum, o) => sum + o.total, 0);
    const pts = Math.floor(spent * loyaltyPointsMultiplier);
    const level: StoreUserProfile['membershipLevel'] = spent >= 25000 ? 'Gold' : spent >= 10000 ? 'Silver' : 'Bronze';
    return {
      ...profile,
      totalSpent: spent,
      points: pts,
      membershipLevel: level,
      birthday: vault.birthday ?? profile.birthday,
      anniversary: vault.anniversary ?? profile.anniversary,
      notificationPrefs: vault.notificationPrefs,
    };
  }, [profile, orders, loyaltyPointsMultiplier, vault.birthday, vault.anniversary, vault.notificationPrefs]);

  const isLoggedIn = Boolean(userProfile);

  const getProductSoldCount = useCallback(
    (productId: string) =>
      orders
        .filter((o) => o.orderStatus !== 'Cancelled')
        .reduce((sum, o) => sum + o.items.filter((i) => i.productId === productId).reduce((s, x) => s + x.quantity, 0), 0),
    [orders]
  );

  const getEffectiveStock = useCallback(
    (product: AlvinaProduct) => {
      const sold = getProductSoldCount(product.id);
      return Math.max(0, (product.stock ?? 20) - sold);
    },
    [getProductSoldCount]
  );

  const toggleDarkMode = useCallback(() => {
    hasManualThemeRef.current = true;
    setDarkMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(WEBSITE_THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {}
      return next;
    });
  }, []);
  const toggleBatterySaver = useCallback(() => {
    const next = !batterySaver;
    setBatterySaver(next);
    showToast(
      language === 'bn'
        ? next
          ? 'ব্যাটারি সাশ্রয়ী মোড চালু হয়েছে।'
          : 'ব্যাটারি সাশ্রয়ী মোড বন্ধ হয়েছে।'
        : next
        ? 'Battery Saver enabled.'
        : 'Battery Saver disabled.',
      'info'
    );
  }, [batterySaver, language, showToast]);

  const addNotification = useCallback((notif: Omit<StoreNotification, 'id' | 'createdAt' | 'read'>) => {
    const item: StoreNotification = {
      ...notif,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      read: false,
      createdAt: new Date().toISOString(),
    };
    setNotifications((prev) => {
      const next = [item, ...prev].slice(0, 30);
      try {
        localStorage.setItem(NOTIFS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const syncCartActivity = useCallback(
    (nextCart: CartItem[], activityType: GuestCartSession['activityType'], relatedOrderId?: number) => {
      const cartTotal = nextCart.reduce((sum, i) => sum + i.price * i.quantity, 0);
      const mappedItems = nextCart.map((i) => ({
        productId: i.erpProductId || Number(i.productId.replace(/\D/g, '')) || 101,
        name: i.name,
        sku: i.sku,
        size: i.size,
        price: i.price,
        qty: i.quantity,
        image: i.image,
      }));
      if (onCartSessionUpdated) {
        onCartSessionUpdated({
          id: sessionId,
          sessionId,
          ipAddress: '103.0.0.1',
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Browser',
          browser: 'Web',
          device: typeof window !== 'undefined' && window.innerWidth < 768 ? 'Mobile' : 'Desktop',
          customerId: profile?.uid,
          customerName: profile?.displayName,
          customerPhone: profile?.phone,
          customerEmail: profile?.email,
          items: mappedItems,
          cartTotal,
          activityType,
          cartStatus: activityType === 'Converted' ? 'Converted to Order' : undefined,
          relatedOrderId,
          timestamp: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          storeId,
        });
      }
      void recordStorefrontCartActivity({
        sessionId,
        customerId: profile?.uid,
        customerName: profile?.displayName,
        customerPhone: profile?.phone,
        customerEmail: profile?.email,
        items: mappedItems,
        cartTotal,
        activityType,
        cartStatus: activityType === 'Converted' ? 'Converted to Order' : undefined,
        relatedOrderId,
        storeId,
      });
    },
    [onCartSessionUpdated, sessionId, profile, storeId]
  );

  const syncCheckoutDraft = useCallback(
    (draft: CheckoutDraftInput) => {
      const activeItems = draft.items ?? vaultRef.current.cart;
      const mappedItems = activeItems.map((i) => ({
        productId: i.erpProductId || Number(i.productId.replace(/\D/g, '')) || 101,
        name: i.name,
        sku: i.sku,
        size: i.size,
        price: i.price,
        qty: i.quantity,
        image: i.image,
      }));
      const cartTotal = mappedItems.reduce((sum, i) => sum + i.price * i.qty, 0);
      const isConverted = Boolean(draft.convertedOrderId);
      const activityType: GuestCartSession['activityType'] = isConverted ? 'Converted' : 'Initiated Checkout';
      const cartStatus: GuestCartSession['cartStatus'] = isConverted ? 'Converted to Order' : 'Active Cart';
      const nowIso = new Date().toISOString();

      const sessionPayload: GuestCartSession = {
        id: sessionId,
        sessionId,
        ipAddress: '103.0.0.1',
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Browser',
        browser: 'Web',
        device: typeof window !== 'undefined' && window.innerWidth < 768 ? 'Mobile' : 'Desktop',
        customerId: profile?.uid,
        customerName: draft.customerName?.trim() || profile?.displayName,
        customerPhone: draft.customerPhone?.trim() || profile?.phone,
        customerEmail: draft.customerEmail?.trim() || profile?.email,
        customerAddress: draft.customerAddress?.trim() || undefined,
        district: draft.district?.trim() || undefined,
        area: draft.area?.trim() || undefined,
        deliveryZone: draft.deliveryZone,
        paymentMethod: draft.paymentMethod,
        note: draft.note?.trim() || undefined,
        isCheckoutDraft: !isConverted,
        items: mappedItems,
        cartTotal,
        activityType,
        cartStatus,
        relatedOrderId: draft.convertedOrderId,
        timestamp: nowIso,
        updatedAt: nowIso,
        storeId,
      };

      if (onCartSessionUpdated) {
        onCartSessionUpdated(sessionPayload);
      }
      void recordStorefrontCartActivity({
        sessionId,
        customerId: profile?.uid,
        customerName: sessionPayload.customerName,
        customerPhone: sessionPayload.customerPhone,
        customerEmail: sessionPayload.customerEmail,
        customerAddress: sessionPayload.customerAddress,
        district: sessionPayload.district,
        area: sessionPayload.area,
        deliveryZone: sessionPayload.deliveryZone,
        paymentMethod: sessionPayload.paymentMethod,
        note: sessionPayload.note,
        isCheckoutDraft: !isConverted,
        items: mappedItems,
        cartTotal,
        activityType,
        cartStatus,
        relatedOrderId: draft.convertedOrderId,
        storeId,
      });
    },
    [onCartSessionUpdated, sessionId, profile, storeId]
  );

  const addToCart = useCallback(
    (item: Omit<CartItem, 'quantity'> & { quantity?: number }, silent = false) => {
      const qty = Math.max(1, item.quantity || 1);
      const now = Date.now();
      const guardKey = `${item.productId}::${item.size}::${qty}`;
      if (!silent && lastAddGuardRef.current.key === guardKey && now - lastAddGuardRef.current.ts < 240) {
        return;
      }
      lastAddGuardRef.current = { key: guardKey, ts: now };

      const nextVault = mutateVault((prev) => {
        const idx = prev.cart.findIndex((c) => c.productId === item.productId && c.size === item.size);
        const nextCart =
          idx >= 0
            ? prev.cart.map((c, i) => (i === idx ? { ...c, quantity: c.quantity + qty } : c))
            : [...prev.cart, { ...item, quantity: qty }];
        return { ...prev, cart: nextCart };
      });
      try {
        syncCartActivity(nextVault.cart, 'Added to Cart');
      } catch {}
      try {
        if (!onCartSessionUpdated) {
          sounds.playWebsiteCartSound();
        }
      } catch {}
      if (!silent) {
        showToast(language === 'bn' ? `“${item.name}” ব্যাগে যোগ করা হয়েছে।` : `Added to Cart — ${item.name}`);
      }
    },
    [mutateVault, syncCartActivity, onCartSessionUpdated, showToast, language]
  );

  const addMultipleToCart = useCallback(
    (items: Array<Omit<CartItem, 'quantity'> & { quantity?: number }>, msg?: string) => {
      const nextVault = mutateVault((prev) => {
        const nextCart = [...prev.cart];
        for (const item of items) {
          const qty = Math.max(1, item.quantity || 1);
          const idx = nextCart.findIndex((c) => c.productId === item.productId && c.size === item.size);
          if (idx >= 0) {
            nextCart[idx] = { ...nextCart[idx], quantity: nextCart[idx].quantity + qty };
          } else {
            nextCart.push({ ...item, quantity: qty });
          }
        }
        return { ...prev, cart: nextCart };
      });
      try {
        syncCartActivity(nextVault.cart, 'Added to Cart');
      } catch {}
      try {
        if (!onCartSessionUpdated) {
          sounds.playWebsiteCartSound();
        }
      } catch {}
      showToast(msg || (language === 'bn' ? 'আইটেমগুলো ব্যাগে যোগ হয়েছে।' : 'Added to Cart'));
    },
    [mutateVault, syncCartActivity, onCartSessionUpdated, showToast, language]
  );

  const triggerFlyToCart = useCallback(
    (imageUrl: string, sourceEl?: HTMLElement | null) => {
      try {
        if (typeof window === 'undefined' || typeof document === 'undefined' || !imageUrl) return;
        if (prefersReducedMotion || batterySaver) {
          window.dispatchEvent(new CustomEvent('alvina-cart-pop'));
          return;
        }

        const candidates = Array.from(document.querySelectorAll<HTMLElement>('[data-alvina-cart-target]'));
        const targetEl = candidates.find((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
        const targetRect = targetEl
          ? targetEl.getBoundingClientRect()
          : new DOMRect(window.innerWidth - 56, 20, 32, 32);

        const srcRect = sourceEl
          ? sourceEl.getBoundingClientRect()
          : new DOMRect(window.innerWidth / 2 - 36, window.innerHeight / 2 - 36, 72, 72);

        const size = Math.min(Math.max(Math.min(srcRect.width || 72, srcRect.height || 72) * 0.45, 56), 84);
        const startX = srcRect.left + srcRect.width / 2 - size / 2;
        const startY = srcRect.top + srcRect.height / 2 - size / 2;
        const endX = targetRect.left + targetRect.width / 2 - size / 2;
        const endY = targetRect.top + targetRect.height / 2 - size / 2;
        const deltaX = endX - startX;
        const deltaY = endY - startY;
        const midX = deltaX * 0.46;
        const midY = Math.min(deltaY * 0.35, -76);

        const flyer = document.createElement('div');
        flyer.setAttribute('aria-hidden', 'true');
        flyer.style.position = 'fixed';
        flyer.style.left = `${startX}px`;
        flyer.style.top = `${startY}px`;
        flyer.style.width = `${size}px`;
        flyer.style.height = `${size}px`;
        flyer.style.zIndex = '220';
        flyer.style.pointerEvents = 'none';
        flyer.style.borderRadius = '14px';
        flyer.style.overflow = 'hidden';
        flyer.style.border = '2px solid #C86D7E';
        flyer.style.boxShadow = '0 14px 32px rgba(200, 109, 126, 0.42), 0 4px 12px rgba(0, 0, 0, 0.25)';
        flyer.style.backgroundColor = '#F5F2EA';
        flyer.style.willChange = 'transform, opacity';

        const img = document.createElement('img');
        img.src = imageUrl;
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        img.style.objectPosition = 'top center';
        flyer.appendChild(img);

        document.body.appendChild(flyer);

        if (typeof flyer.animate !== 'function') {
          flyer.remove();
          window.dispatchEvent(new CustomEvent('alvina-cart-pop'));
          return;
        }

        const anim = flyer.animate(
          [
            { transform: 'translate3d(0px, 0px, 0) scale(1) rotate(0deg)', opacity: 0.98 },
            {
              transform: `translate3d(${midX}px, ${midY}px, 0) scale(0.84) rotate(-6deg)`,
              opacity: 0.95,
              offset: 0.45,
            },
            { transform: `translate3d(${deltaX}px, ${deltaY}px, 0) scale(0.24) rotate(8deg)`, opacity: 0.15 },
          ],
          {
            duration: 640,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'forwards',
          }
        );

        let cleaned = false;
        const cleanup = () => {
          if (cleaned) return;
          cleaned = true;
          try {
            flyer.remove();
            window.dispatchEvent(new CustomEvent('alvina-cart-pop'));
          } catch {}
        };
        anim.onfinish = cleanup;
        anim.oncancel = cleanup;
        window.setTimeout(cleanup, 760);
      } catch {
        try {
          window.dispatchEvent(new CustomEvent('alvina-cart-pop'));
        } catch {}
      }
    },
    [prefersReducedMotion, batterySaver]
  );

  const updateCartQuantity = useCallback(
    (productId: string, size: string, delta: number) => {
      const nextVault = mutateVault((prev) => {
        const nextCart = prev.cart
          .map((c) => (c.productId === productId && c.size === size ? { ...c, quantity: c.quantity + delta } : c))
          .filter((c) => c.quantity > 0);
        return { ...prev, cart: nextCart };
      });
      syncCartActivity(nextVault.cart, nextVault.cart.length ? 'Updated Cart' : 'Cleared');
    },
    [mutateVault, syncCartActivity]
  );

  const removeFromCart = useCallback(
    (productId: string, size: string) => {
      const nextVault = mutateVault((prev) => {
        const nextCart = prev.cart.filter((c) => !(c.productId === productId && c.size === size));
        return { ...prev, cart: nextCart };
      });
      syncCartActivity(nextVault.cart, nextVault.cart.length ? 'Updated Cart' : 'Cleared');
    },
    [mutateVault, syncCartActivity]
  );

  const clearCart = useCallback(() => {
    mutateVault((prev) => ({ ...prev, cart: [] }));
    syncCartActivity([], 'Cleared');
  }, [mutateVault, syncCartActivity]);

  const cartCount = useMemo(() => vault.cart.reduce((s, c) => s + c.quantity, 0), [vault.cart]);
  const cartSubtotal = useMemo(() => vault.cart.reduce((s, c) => s + c.price * c.quantity, 0), [vault.cart]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const exists = vaultRef.current.wishlist.includes(productId);
      const nextVault = mutateVault((prev) => ({
        ...prev,
        wishlist: prev.wishlist.includes(productId)
          ? prev.wishlist.filter((id) => id !== productId)
          : [productId, ...prev.wishlist],
      }));
      if (profile?.uid && !isDemoModeActive()) {
        const erpIds = nextVault.wishlist
          .map((id) => catalog.find((p) => p.id === id)?.erpId ?? Number(id.replace(/\D/g, '')))
          .filter((n) => Number.isFinite(n) && n > 0);
        void updateStorefrontCustomerProfile({
          customerId: profile.uid,
          wishlistProductIds: erpIds,
        });
      }
      showToast(
        language === 'bn'
          ? exists
            ? 'উইশলিস্ট থেকে সরানো হয়েছে।'
            : 'উইশলিস্টে যোগ করা হয়েছে!'
          : exists
          ? 'Removed from wishlist.'
          : 'Saved to wishlist!',
        'info'
      );
    },
    [mutateVault, profile?.uid, catalog, language, showToast]
  );

  const [compareSkincareIds, setCompareSkincareIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('alvina_compare_skincare_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.slice(0, 4);
      }
    } catch {}
    return [];
  });

  const toggleCompareSkincare = useCallback(
    (productId: string) => {
      const target = catalog.find((p) => p.id === productId);
      if (target && target.department !== 'skincare') {
        showToast(
          language === 'bn'
            ? 'শুধুমাত্র স্কিনকেয়ার পণ্য তুলনা করা যাবে।'
            : 'Only skincare products can be added to skincare comparison.',
          'warning'
        );
        return;
      }
      setCompareSkincareIds((prev) => {
        if (prev.includes(productId)) {
          const next = prev.filter((id) => id !== productId);
          try {
            localStorage.setItem('alvina_compare_skincare_v1', JSON.stringify(next));
          } catch {}
          showToast(
            language === 'bn' ? 'তুলনা তালিকা থেকে সরানো হয়েছে।' : 'Removed from skincare comparison.',
            'info'
          );
          return next;
        }
        if (prev.length >= 4) {
          showToast(
            language === 'bn'
              ? 'সর্বোচ্চ ৪টি স্কিনকেয়ার পণ্য একসাথে তুলনা করা যাবে।'
              : 'You can compare up to 4 skincare products at a time.',
            'warning'
          );
          return prev;
        }
        const next = [...prev, productId];
        try {
          localStorage.setItem('alvina_compare_skincare_v1', JSON.stringify(next));
        } catch {}
        showToast(
          language === 'bn'
            ? `তুলনায় যোগ হয়েছে (${next.length}/৪)`
            : `Added to compare (${next.length}/4)`,
          'info'
        );
        return next;
      });
    },
    [catalog, language, showToast]
  );

  const clearCompareSkincare = useCallback(() => {
    setCompareSkincareIds([]);
    try {
      localStorage.removeItem('alvina_compare_skincare_v1');
    } catch {}
  }, []);

  const [localReturnRequests, setLocalReturnRequests] = useState<ReturnRefund[]>(() => {
    try {
      const raw = localStorage.getItem('alvina_local_returns_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const customerReturns = useMemo<ReturnRefund[]>(() => {
    const cleanPhone = (p?: string) => String(p || '').replace(/\D/g, '').slice(-11);
    const myPhone = cleanPhone(profile?.phone);
    const myOrderNums = new Set(
      vault.orders.map((o) => String(o.orderNumber || o.id).replace(/^#/, '').trim())
    );
    const map = new Map<number, ReturnRefund>();
    for (const r of localReturnRequests) map.set(Number(r.id), r);
    for (const r of erpReturns || []) {
      const rOrd = String(r.orderNumber || r.orderId || '').replace(/^#/, '').trim();
      const phoneMatch = Boolean(myPhone && cleanPhone(r.phone) === myPhone);
      const orderMatch = Boolean(rOrd && myOrderNums.has(rOrd));
      if (phoneMatch || orderMatch || map.has(Number(r.id))) {
        map.set(Number(r.id), r);
      }
    }
    return Array.from(map.values()).sort((a, b) => Number(b.id) - Number(a.id));
  }, [localReturnRequests, erpReturns, profile?.phone, vault.orders]);

  const submitReturnRequest = useCallback(
    async (input: {
      orderNumber: string;
      orderId?: string;
      customerName: string;
      phone: string;
      refundMethod: ReturnRefund['refundMethod'];
      reason: string;
      refundAmount?: number;
      items: ReturnRequestItem[];
    }): Promise<{ ok: boolean; returnRecord?: ReturnRefund; error?: string }> => {
      if (!input.items.length) {
        return {
          ok: false,
          error: language === 'bn' ? 'অন্তত ১টি পণ্য সিলেক্ট করুন।' : 'Please select at least one item to return.',
        };
      }
      const apiRes = await submitStorefrontReturnRequest(input);
      const fallbackRecord: ReturnRefund = apiRes.returnRecord || {
        id: Date.now(),
        returnRefId: `RET-${input.orderNumber.replace(/^#/, '')}-${String(Date.now()).slice(-4)}`,
        orderId: input.orderNumber.replace(/^#/, ''),
        orderNumber: input.orderNumber.replace(/^#/, ''),
        customer: input.customerName,
        phone: input.phone,
        productName:
          input.items.length === 1
            ? input.items[0].productName
            : `${input.items[0].productName} (+${input.items.length - 1} more)`,
        productCode: input.items[0].productCode,
        quantity: input.items.reduce((s, i) => s + i.returnQty, 0),
        division: input.items[0].division,
        items: input.items,
        refundAmount:
          input.refundAmount ?? input.items.reduce((s, i) => s + i.refundSubtotal, 0),
        refundMethod: input.refundMethod,
        reason: input.reason || 'Customer Return Request',
        status: 'Pending',
        workflowStatus: 'Requested',
        parcelStatus: input.items.every((i) => i.division === 'Beauty Parlour') ? 'Not Applicable' : 'Awaiting Pickup',
        productCondition: 'Restock',
        inventoryProcessed: false,
        source: 'Website',
        createdAt: new Date().toISOString(),
      };

      setLocalReturnRequests((prev) => {
        const next = [fallbackRecord, ...prev.filter((r) => r.id !== fallbackRecord.id)];
        try {
          localStorage.setItem('alvina_local_returns_v1', JSON.stringify(next));
        } catch {}
        return next;
      });
      if (onReturnRequested) onReturnRequested(fallbackRecord);
      showToast(
        language === 'bn'
          ? `রিটার্ন রিকোয়েস্ট জমা হয়েছে (${fallbackRecord.returnRefId})।`
          : `Return request submitted (${fallbackRecord.returnRefId}).`
      );
      return { ok: true, returnRecord: fallbackRecord };
    },
    [language, onReturnRequested, showToast]
  );

  const addSearchHistory = useCallback(
    (query: string) => {
      const clean = query.trim();
      if (!clean) return;
      mutateVault((prev) => ({
        ...prev,
        recentSearches: [clean, ...prev.recentSearches.filter((q) => q !== clean)].slice(0, 6),
      }));
      void logStorefrontSearch({
        query: clean,
        divisionFilter: 'All',
        resultCount: catalog.filter((p) =>
          `${p.name} ${p.sku} ${p.categoryLabel} ${(p.keywords || []).join(' ')}`.toLowerCase().includes(clean.toLowerCase())
        ).length,
        customerPhone: profile?.phone,
      });
    },
    [mutateVault, catalog, profile?.phone]
  );

  const markProductViewed = useCallback(
    (productId: string) => {
      mutateVault((prev) => ({
        ...prev,
        recentlyViewed: [productId, ...prev.recentlyViewed.filter((id) => id !== productId)].slice(0, 8),
      }));
    },
    [mutateVault]
  );

  const recentlyViewed = useMemo(
    () =>
      vault.recentlyViewed
        .map((id) => catalog.find((p) => p.id === id))
        .filter((p): p is AlvinaProduct => Boolean(p)),
    [vault.recentlyViewed, catalog]
  );

  const validateCoupon = useCallback(
    async (
      codeInput: string,
      subtotal: number,
      deliveryZone: 'dhaka' | 'outside'
    ): Promise<{ ok: boolean; discount: number; freeDelivery: boolean; message: string; coupon?: StoreCoupon }> => {
      const code = codeInput.trim().toUpperCase();
      if (!code) {
        return {
          ok: false,
          discount: 0,
          freeDelivery: false,
          message: language === 'bn' ? 'কুপন কোড লিখুন।' : 'Enter a coupon code.',
        };
      }

      const local = activeCoupons.find((c) => c.code.toUpperCase() === code);
      if (local) {
        if (local.membersOnly && !isLoggedIn) {
          return {
            ok: false,
            discount: 0,
            freeDelivery: false,
            message:
              language === 'bn'
                ? 'এই কুপনটি শুধুমাত্র লগইনকৃত মেম্বারদের জন্য। ফ্রি অ্যাকাউন্টে লগইন করুন।'
                : 'Sign in or create a free member account to use this coupon.',
          };
        }
        if (local.usageLimitPerCustomer && vault.usedCoupons.includes(code)) {
          return {
            ok: false,
            discount: 0,
            freeDelivery: false,
            message: language === 'bn' ? 'এই কুপনটি আপনি ইতোমধ্যে ব্যবহার করেছেন।' : 'You have already redeemed this coupon.',
          };
        }
        if (subtotal < local.minOrder) {
          return {
            ok: false,
            discount: 0,
            freeDelivery: false,
            message:
              language === 'bn'
                ? `ন্যূনতম ৳${local.minOrder} অর্ডার প্রয়োজন।`
                : `Minimum order of ৳${local.minOrder} required.`,
          };
        }
        if (local.department === 'skincare') {
          const skincareSum = vault.cart
            .filter((i) => i.department === 'skincare')
            .reduce((s, i) => s + i.price * i.quantity, 0);
          if (skincareSum < local.minOrder) {
            return {
              ok: false,
              discount: 0,
              freeDelivery: false,
              message:
                language === 'bn'
                  ? `স্কিনকেয়ার পণ্যে ন্যূনতম ৳${local.minOrder} অর্ডার প্রয়োজন।`
                  : `Minimum ৳${local.minOrder} on Skincare items required.`,
            };
          }
        }
        if (local.type === 'free-delivery') {
          const charge =
            deliveryZone === 'dhaka'
              ? deliverySettings.insideDhakaCharge
              : deliverySettings.outsideDhakaCharge;
          return {
            ok: true,
            discount: 0,
            freeDelivery: true,
            coupon: local,
            message:
              language === 'bn'
                ? `${code} প্রয়োগ হয়েছে! ডেলিভারি চার্জ ৳${charge} ফ্রি।`
                : `${code} applied! Free delivery unlocked.`,
          };
        }
        const rawDiscount = local.type === 'percent' ? Math.round((subtotal * local.value) / 100) : local.value;
        const discount = local.maxDiscount ? Math.min(rawDiscount, local.maxDiscount) : rawDiscount;
        return {
          ok: true,
          discount,
          freeDelivery: false,
          coupon: local,
          message:
            language === 'bn' ? `${code} কুপনে ৳${discount} ছাড় প্রয়োগ হয়েছে!` : `${code} applied! Saved ৳${discount}.`,
        };
      }

      // Server fallback validation for ERP-created coupons
      const serverCheck = await validateStorefrontCoupon({
        code,
        subtotal,
        customerId: profile?.uid,
        customerPhone: profile?.phone,
        items: vault.cart.map((c) => ({
          productId: c.erpProductId || 101,
          category: c.department,
          price: c.price,
          qty: c.quantity,
        })),
      });
      if (serverCheck.ok) {
        return {
          ok: true,
          discount: serverCheck.discountAmount || 0,
          freeDelivery: Boolean(serverCheck.freeDelivery),
          message:
            language === 'bn'
              ? `${code} প্রয়োগ হয়েছে!`
              : `${code} applied!`,
        };
      }
      return {
        ok: false,
        discount: 0,
        freeDelivery: false,
        message: serverCheck.error || (language === 'bn' ? 'সঠিক কুপন কোড নয়।' : 'Invalid coupon code.'),
      };
    },
    [activeCoupons, isLoggedIn, vault.usedCoupons, vault.cart, language, profile, deliverySettings]
  );

  const placeOrder = useCallback(
    async (input: PlaceOrderInput): Promise<LocalOrderRecord> => {
      const phoneCheck = validateBdPhone11(input.customerPhone);
      if (!phoneCheck.valid) {
        throw new Error(
          language === 'bn'
            ? 'অনুগ্রহ করে ১১ ডিজিটের সঠিক বাংলাদেশী মোবাইল নম্বর দিন (01XXXXXXXXX)।'
            : 'Please enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).'
        );
      }
      const subtotal = vaultRef.current.cart.reduce((s, i) => s + i.price * i.quantity, 0);
      const codeUpper = input.couponCode?.trim().toUpperCase();
      let discount = 0;
      let freeDeliveryByCoupon = false;

      if (codeUpper) {
        const res = await validateCoupon(codeUpper, subtotal, input.deliveryZone);
        if (res.ok) {
          discount = res.discount;
          freeDeliveryByCoupon = res.freeDelivery;
        }
      }

      const threshold = isLoggedIn
        ? deliverySettings.memberFreeDeliveryMin
        : deliverySettings.freeDeliveryThreshold;
      const baseShipping =
        input.deliveryZone === 'dhaka'
          ? deliverySettings.insideDhakaCharge
          : deliverySettings.outsideDhakaCharge;
      const deliveryCharge = subtotal >= threshold || freeDeliveryByCoupon ? 0 : baseShipping;
      const total = Math.max(0, subtotal - discount + deliveryCharge);
      const numId = Date.now();
      const orderNumber = `ALV-${String(numId).slice(-6)}`;
      let referralCodeUsed: string | undefined;
      try {
        referralCodeUsed = sessionStorage.getItem('alvina_pending_ref') || undefined;
      } catch {}

      const paymentStatus: LocalOrderRecord['paymentStatus'] =
        input.paymentMethod === 'COD'
          ? 'Pending'
          : input.paymentMethod === 'Bank'
          ? 'Pending Verification'
          : input.transactionId
          ? 'Pending Verification'
          : 'Pending';

      const newOrder: LocalOrderRecord = {
        id: `ord_${numId}`,
        orderNumber,
        customerName: input.customerName.trim(),
        customerPhone: phoneCheck.normalized,
        customerEmail: input.customerEmail?.trim() || undefined,
        customerAddress: input.customerAddress.trim(),
        district: input.district?.trim() || (input.deliveryZone === 'dhaka' ? 'Dhaka' : undefined),
        area: input.area?.trim() || undefined,
        note: input.note?.trim() || undefined,
        deliveryZone: input.deliveryZone,
        items: [...vaultRef.current.cart],
        subtotal,
        discount,
        deliveryCharge,
        total,
        couponCode: discount > 0 || freeDeliveryByCoupon ? codeUpper : undefined,
        referralCodeUsed,
        paymentMethod: input.paymentMethod,
        prepaidProvider:
          input.paymentMethod === 'bKash' || input.paymentMethod === 'Nagad' || input.paymentMethod === 'Rocket'
            ? input.paymentMethod
            : undefined,
        paymentFromNumber: input.paymentFromNumber?.trim(),
        transactionId: input.transactionId?.trim(),
        receiptName: input.bankTransferDetails?.receiptName,
        bankTransferDetails: input.bankTransferDetails,
        paymentStatus,
        orderStatus: 'Confirmed',
        createdAt: new Date().toISOString(),
        syncedToCloud: isOnline,
      };

      // Map to ERP Order structure and dispatch to ERP backend / state
      const erpOrder: Order = {
        id: numId,
        storeId,
        orderNumber,
        channelType: 'Website',
        date: new Date().toISOString().slice(0, 10),
        customer: newOrder.customerName,
        customerId: profile?.uid,
        phone: newOrder.customerPhone,
        email: newOrder.customerEmail,
        address: newOrder.customerAddress,
        district: newOrder.district || (input.deliveryZone === 'dhaka' ? 'Dhaka' : 'Other'),
        deliveryZone: input.deliveryZone === 'dhaka' ? 'Inside Dhaka' : 'Outside Dhaka',
        shippingNote: newOrder.note,
        couponCode: newOrder.couponCode,
        referralCode: referralCodeUsed,
        loyaltyPointsEarned: Math.floor(total * loyaltyPointsMultiplier),
        deliveryMethod: input.deliveryZone === 'dhaka' ? 'Home Delivery' : 'Courier',
        paymentMethod:
          input.paymentMethod === 'COD'
            ? 'Cash on Delivery'
            : input.paymentMethod === 'Bank'
            ? 'Bank Transfer'
            : input.paymentMethod,
        paymentDetails:
          input.paymentMethod === 'COD'
            ? undefined
            : {
                provider: input.bankTransferDetails?.bankName || input.paymentMethod,
                customerPhone: input.paymentFromNumber,
                trxId: input.transactionId || input.bankTransferDetails?.transferReference,
                senderAccountName: input.bankTransferDetails?.senderAccountName,
                senderBankName: input.bankTransferDetails?.bankName,
                receivingBankName: input.bankTransferDetails?.bankName,
                paidAmount: total,
                paidAt: newOrder.createdAt,
                receiptImageUrl: input.bankTransferDetails?.receiptPreviewLocal,
                verificationStatus: input.paymentMethod === 'Bank' ? 'Awaiting Verification' : undefined,
              },
        paymentVerificationStatus: input.paymentMethod === 'Bank' ? 'Awaiting Verification' : undefined,
        source: 'Website',
        area: input.deliveryZone === 'dhaka' ? 'dhaka' : 'outside',
        items: vaultRef.current.cart.map((c) => ({
          productId: c.erpProductId || Number(c.productId.replace(/\D/g, '')) || 101,
          name: c.name,
          sku: c.sku || c.productId,
          size: c.size,
          qty: c.quantity,
          price: c.price,
          image: c.image,
        })),
        subtotal,
        charge: deliveryCharge,
        discount,
        advance: input.paymentMethod === 'COD' ? 0 : total,
        total,
        due: input.paymentMethod === 'COD' ? total : 0,
        status: 'Pending',
        webStatus: 'Processing',
        paymentApprovalStatus: input.paymentMethod === 'COD' ? 'Approved' : 'On Hold',
        note: newOrder.note,
        enteredBy: 'Website Storefront',
        createdAt: newOrder.createdAt,
        landingPageId: input.landingPageId,
        landingPageSlug: input.landingPageSlug,
        abVariant: input.abVariant,
        utmSource: input.utmSource,
        utmCampaign: input.utmCampaign,
      };

      // Authoritative Laravel MySQL storefront checkout when not in Demo Mode
      let syncedServerOrder: Order | undefined;
      if (!isDemoModeActive()) {
        const checkoutRes = await placeStorefrontCheckoutOrder({
          orderNumber,
          storeId,
          sessionId,
          customerId: profile?.uid,
          customerName: newOrder.customerName,
          customerPhone: newOrder.customerPhone,
          customerEmail: newOrder.customerEmail,
          customerAddress: newOrder.customerAddress,
          district: newOrder.district || (input.deliveryZone === 'dhaka' ? 'Dhaka' : 'Other'),
          area: newOrder.area,
          deliveryZone: input.deliveryZone,
          note: newOrder.note,
          paymentMethod: erpOrder.paymentMethod,
          paymentFromNumber: input.paymentFromNumber,
          transactionId: input.transactionId,
          bankTransferDetails: input.bankTransferDetails,
          couponCode: newOrder.couponCode,
          referralCode: referralCodeUsed,
          landingPageId: input.landingPageId,
          landingPageSlug: input.landingPageSlug,
          abVariant: input.abVariant,
          utmSource: input.utmSource,
          utmCampaign: input.utmCampaign,
          items: erpOrder.items.map((it) => ({
            productId: it.productId ?? undefined,
            name: it.name,
            sku: it.sku,
            size: it.size,
            qty: it.qty,
            price: it.price,
            image: it.image,
          })),
        });
        if (!checkoutRes.ok) {
          throw new Error(
            checkoutRes.error ||
              (language === 'bn'
                ? 'অর্ডার জমা দেওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
                : 'Unable to submit order. Please verify stock and details.')
          );
        }
        if (checkoutRes.order) {
          syncedServerOrder = checkoutRes.order;
          newOrder.id = `ord_${checkoutRes.order.id}`;
          newOrder.orderNumber = checkoutRes.order.orderNumber || newOrder.orderNumber;
          newOrder.subtotal = Number(checkoutRes.order.subtotal ?? newOrder.subtotal);
          newOrder.discount = Number(checkoutRes.order.discount ?? newOrder.discount);
          newOrder.deliveryCharge = Number(checkoutRes.order.charge ?? newOrder.deliveryCharge);
          newOrder.total = Number(checkoutRes.order.total ?? newOrder.total);
          newOrder.syncedToCloud = true;
        }
      }

      const finalErpOrder: Order & { _syncedOnServer?: boolean } = syncedServerOrder
        ? { ...erpOrder, ...syncedServerOrder, _syncedOnServer: true }
        : { ...erpOrder, _syncedOnServer: !isDemoModeActive() };

      if (onSaveOrder) {
        onSaveOrder(finalErpOrder);
      } else if (isDemoModeActive()) {
        sounds.playWebsiteOrderSound();
      } else {
        sounds.playWebsiteOrderSound();
        if (!syncedServerOrder) {
          void syncOrderTransactionToServer(erpOrder, newOrder.customerName, 'Customer');
        }
      }

      mutateVault((prev) => {
        let nextAddresses = prev.addresses;
        if (input.saveAddressForFuture && input.customerAddress.trim()) {
          const exists = prev.addresses.some((a) => a.address === input.customerAddress.trim());
          if (!exists) {
            nextAddresses = [
              {
                id: `addr-${numId}`,
                label: input.area || (input.deliveryZone === 'dhaka' ? 'Dhaka Address' : 'Delivery Address'),
                recipientName: input.customerName.trim(),
                phone: input.customerPhone.trim(),
                address: input.customerAddress.trim(),
                district: input.district?.trim(),
                area: input.area?.trim(),
                deliveryZone: input.deliveryZone,
                isDefault: prev.addresses.length === 0,
              },
              ...prev.addresses,
            ];
          }
        }
        return {
          ...prev,
          orders: [newOrder, ...prev.orders],
          cart: [],
          addresses: nextAddresses,
          usedCoupons:
            newOrder.couponCode && !prev.usedCoupons.includes(newOrder.couponCode)
              ? [...prev.usedCoupons, newOrder.couponCode]
              : prev.usedCoupons,
        };
      });

      setLastPlacedOrder(newOrder);
      addNotification({
        title: language === 'bn' ? `অর্ডার #${newOrder.orderNumber} নিশ্চিত হয়েছে!` : `Order #${newOrder.orderNumber} Confirmed!`,
        body:
          language === 'bn'
            ? `মোট ${newOrder.total} টাকা — আমাদের টিম শীঘ্রই কল করে কনফার্ম করবে।`
            : `Total ৳${newOrder.total} — our team will reach out shortly to confirm dispatch.`,
        category: 'order',
      });
      syncCartActivity([], 'Converted', Number(syncedServerOrder?.id || numId));
      return newOrder;
    },
    [validateCoupon, isLoggedIn, isOnline, storeId, sessionId, profile?.uid, deliverySettings, loyaltyPointsMultiplier, onSaveOrder, mutateVault, addNotification, language, syncCartActivity]
  );

  const addAddress = useCallback(
    (addr: Omit<SavedAddress, 'id'>) => {
      const id = `addr-${Date.now()}`;
      const nextVault = mutateVault((prev) => {
        const list = addr.isDefault ? prev.addresses.map((a) => ({ ...a, isDefault: false })) : prev.addresses;
        return {
          ...prev,
          addresses: [{ ...addr, id, isDefault: addr.isDefault ?? list.length === 0 }, ...list],
        };
      });
      if (profile?.uid && !isDemoModeActive()) {
        void updateStorefrontCustomerProfile({
          customerId: profile.uid,
          savedAddresses: nextVault.addresses as any,
        });
      }
      showToast(language === 'bn' ? 'নতুন ঠিকানা সংরক্ষণ হয়েছে।' : 'Address saved.');
    },
    [mutateVault, profile?.uid, showToast, language]
  );

  const deleteAddress = useCallback(
    (id: string) => {
      const nextVault = mutateVault((prev) => ({ ...prev, addresses: prev.addresses.filter((a) => a.id !== id) }));
      if (profile?.uid && !isDemoModeActive()) {
        void updateStorefrontCustomerProfile({
          customerId: profile.uid,
          savedAddresses: nextVault.addresses as any,
        });
      }
    },
    [mutateVault, profile?.uid]
  );

  const setDefaultAddress = useCallback(
    (id: string) => {
      const nextVault = mutateVault((prev) => ({
        ...prev,
        addresses: prev.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
      }));
      if (profile?.uid && !isDemoModeActive()) {
        void updateStorefrontCustomerProfile({
          customerId: profile.uid,
          savedAddresses: nextVault.addresses as any,
        });
      }
    },
    [mutateVault, profile?.uid]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      try {
        localStorage.setItem(NOTIFS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const unreadNotifCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const updateNotificationPrefs = useCallback(
    (prefs: Partial<NotificationPrefs>) => {
      mutateVault((prev) => ({
        ...prev,
        notificationPrefs: { ...prev.notificationPrefs, ...prefs },
      }));
    },
    [mutateVault]
  );

  const dismissSkincareReminder = useCallback(
    (productId: string) => {
      mutateVault((prev) => ({
        ...prev,
        skincareReminderDismissedIds: prev.skincareReminderDismissedIds.includes(productId)
          ? prev.skincareReminderDismissedIds
          : [...prev.skincareReminderDismissedIds, productId],
      }));
    },
    [mutateVault]
  );

  // Reviews aggregation (Seed + Approved ERP Reviews only)
  const allReviews = useMemo<StoreReview[]>(() => {
    const map = new Map<string, StoreReview>();
    for (const r of INITIAL_REVIEWS) map.set(r.id, r);
    for (const r of erpReviews) {
      if (r.status !== 'Approved') continue;
      const matchedProd =
        catalog.find((p) => p.erpId === r.productId || p.name === r.productName) || catalog[0];
      if (!matchedProd) continue;
      map.set(r.id, {
        id: r.id,
        productId: matchedProd.id,
        authorName: r.customerName,
        rating: r.rating,
        comment: r.comment,
        reply: r.reply,
        images: r.customerImages,
        verifiedPurchase: Boolean(r.verifiedPurchase),
        helpfulCount: r.helpfulCount || 0,
        createdAt: r.createdAt,
      });
    }
    for (const r of localReviews) {
      map.set(r.id, r);
    }
    return Array.from(map.values()).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [erpReviews, localReviews, catalog]);

  const reviewsByProduct = useMemo<Record<string, StoreReview[]>>(() => {
    const grouped: Record<string, StoreReview[]> = {};
    for (const r of allReviews) {
      if (!grouped[r.productId]) grouped[r.productId] = [];
      grouped[r.productId].push(r);
    }
    return grouped;
  }, [allReviews]);

  const loadProductReviews = useCallback((_productId: string) => {
    // All reviews are preloaded from approved ERP records
  }, []);

  const submitProductReview = useCallback(
    async (
      productId: string,
      rating: number,
      comment: string,
      authorName?: string,
      customerImages?: string[],
      photoConsentConfirmed?: boolean
    ): Promise<{ ok: boolean; error?: string }> => {
      const cleanComment = comment.trim();
      const author = (authorName || userProfile?.displayName || '').trim();
      if (!author || cleanComment.length < 4) {
        return {
          ok: false,
          error:
            language === 'bn'
              ? 'অনুগ্রহ করে আপনার নাম ও কমপক্ষে ৪ অক্ষরের মতামত লিখুন।'
              : 'Please enter your name and a brief review.',
        };
      }
      const consentedImages =
        photoConsentConfirmed && Array.isArray(customerImages) && customerImages.length > 0
          ? customerImages.slice(0, 4)
          : undefined;
      const prod = catalog.find((p) => p.id === productId);
      const revId = `rev-${Date.now()}`;
      const verified = orders.some((o) => o.items.some((i) => i.productId === productId));
      const createdAt = new Date().toISOString();

      if (onReviewSubmitted && prod) {
        onReviewSubmitted({
          id: revId,
          productId: prod.erpId || 101,
          productName: prod.name,
          customerName: author,
          customerPhone: userProfile?.phone,
          rating,
          comment: cleanComment,
          customerImages: consentedImages,
          photoConsentConfirmed: Boolean(consentedImages && photoConsentConfirmed),
          status: 'Pending',
          verifiedPurchase: verified,
          division: prod.department === 'skincare' ? 'Skincare' : 'Dress',
          createdAt,
        });
      }
      void submitStorefrontReview({
        productId: prod?.erpId || 101,
        productName: prod?.name,
        customerName: author,
        customerPhone: userProfile?.phone,
        rating,
        comment: cleanComment,
        customerImages: consentedImages,
        photoConsentConfirmed: Boolean(consentedImages && photoConsentConfirmed),
      });
      showToast(
        language === 'bn'
          ? 'ধন্যবাদ! আপনার রিভিউটি অনুমোদনের জন্য জমা হয়েছে।'
          : 'Thank you! Your review has been submitted for approval.'
      );
      return { ok: true };
    },
    [userProfile, catalog, orders, onReviewSubmitted, language, showToast]
  );

  const toggleReviewHelpful = useCallback(
    (reviewId: string) => {
      mutateVault((prev) => {
        const exists = prev.helpfulReviewIds.includes(reviewId);
        return {
          ...prev,
          helpfulReviewIds: exists
            ? prev.helpfulReviewIds.filter((id) => id !== reviewId)
            : [...prev.helpfulReviewIds, reviewId],
        };
      });
    },
    [mutateVault]
  );

  const subscribeStockAlert = useCallback(
    async (productId: string, size: string, _contact?: string) => {
      const key = `${productId}_${size}`;
      setSubscribedStockAlerts((prev) => {
        const next = prev.includes(key) ? prev : [...prev, key];
        try {
          localStorage.setItem(STOCK_ALERTS_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
      showToast(
        language === 'bn'
          ? 'স্টক এলেই নোটিফিকেশন পাঠানো হবে।'
          : 'You will be notified as soon as this size restocks.',
        'info'
      );
      return true;
    },
    [language, showToast]
  );

  const generateAffiliateLink = useCallback(
    async (productId: string) => {
      let refCode = userProfile?.referralCode || `ALV-${(userProfile?.uid || 'GUEST').slice(0, 5).toUpperCase()}`;
      if (userProfile?.uid && !isDemoModeActive()) {
        const res = await joinStorefrontAffiliate({
          customerId: userProfile.uid,
          phone: userProfile.phone,
          name: userProfile.displayName,
        });
        if (res.ok && res.referralCode) {
          refCode = res.referralCode;
        }
      }
      const url =
        typeof window !== 'undefined'
          ? `${window.location.origin}${window.location.pathname}?ref=${refCode}&item=${productId}`
          : `https://alvina.bd/?ref=${refCode}&item=${productId}`;
      mutateVault((prev) => ({
        ...prev,
        affiliateLinks: { ...prev.affiliateLinks, [productId]: url },
      }));
      return url;
    },
    [userProfile, mutateVault]
  );

  const getAffiliateLink = useCallback((productId: string) => vault.affiliateLinks[productId], [vault.affiliateLinks]);

  const updatePersonalDates = useCallback(
    async (birthday?: string, anniversary?: string) => {
      mutateVault((prev) => ({ ...prev, birthday, anniversary }));
      if (profile?.uid) {
        const nextProf = { ...profile, birthday, anniversary };
        setProfile(nextProf);
        try {
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProf));
        } catch {}
        void updateStorefrontCustomerProfile({
          customerId: profile.uid,
          birthday,
          weddingAnniversary: anniversary,
        });
      }
    },
    [mutateVault, profile]
  );

  const enableBiometricLogin = useCallback(async () => {
    const res = await registerDeviceBiometric(profile?.displayName || 'ALVINA Member');
    if (res.ok && profile) {
      const next = { ...profile, biometricEnabled: true, biometricCredentialId: res.credentialId };
      setProfile(next);
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      showToast(language === 'bn' ? 'বায়োমেট্রিক লগইন চালু হয়েছে।' : 'Biometric login enabled.');
      return true;
    }
    return false;
  }, [profile, language, showToast]);

  const disableBiometricLogin = useCallback(async () => {
    if (!profile) return;
    const next = { ...profile, biometricEnabled: false };
    setProfile(next);
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    showToast(language === 'bn' ? 'বায়োমেট্রিক লগইন বন্ধ হয়েছে।' : 'Biometric login disabled.', 'info');
  }, [profile, language, showToast]);

  const hasBiometricSetup = Boolean(profile?.biometricEnabled);

  const loginWithBiometric = useCallback(async () => {
    const ok = await verifyDeviceBiometric(profile?.biometricCredentialId);
    if (ok) {
      showToast(language === 'bn' ? 'বায়োমেট্রিক যাচাই সফল হয়েছে!' : 'Biometric unlock verified!');
      return true;
    }
    return false;
  }, [profile?.biometricCredentialId, language, showToast]);

  const sendCustomerOtp = useCallback(
    async (
      phone: string,
      purpose: 'register' | 'login' | 'reset' | 'verify' = 'verify'
    ): Promise<{ ok: boolean; message?: string; expiresInSeconds?: number; cooldownSeconds?: number; error?: string }> => {
      const phoneCheck = validateBdPhone11(phone);
      if (!phoneCheck.valid) {
        return {
          ok: false,
          error:
            language === 'bn'
              ? 'সঠিক বাংলাদেশী ১১-সংখ্যার মোবাইল নম্বর দিন (01XXXXXXXXX)।'
              : 'Enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).',
        };
      }
      if (isDemoModeActive()) {
        return {
          ok: true,
          message: language === 'bn' ? 'ডেমো মোডে OTP যাচাই ছাড়াই এগিয়ে যান।' : 'Demo mode: proceed without SMS OTP.',
        };
      }
      return sendStorefrontOtpOnServer({ phone: phoneCheck.normalized, purpose });
    },
    [language]
  );

  const verifyCustomerOtp = useCallback(
    async (
      phone: string,
      code: string,
      purpose: 'register' | 'login' | 'reset' | 'verify' = 'verify'
    ): Promise<{ ok: boolean; error?: string }> => {
      const phoneCheck = validateBdPhone11(phone);
      if (!phoneCheck.valid) {
        return {
          ok: false,
          error:
            language === 'bn'
              ? 'সঠিক বাংলাদেশী ১১-সংখ্যার মোবাইল নম্বর দিন (01XXXXXXXXX)।'
              : 'Enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).',
        };
      }
      if (isDemoModeActive()) {
        return { ok: true };
      }
      const res = await verifyStorefrontOtpOnServer({ phone: phoneCheck.normalized, code: code.trim(), purpose });
      if (res.ok && res.customer) {
        const c = res.customer;
        const nextProf: StoreUserProfile = {
          uid: String(c.id),
          displayName: c.name,
          phone: c.phone,
          email: c.email || undefined,
          membershipLevel: 'Bronze',
          points: c.rewardPoints || 0,
          totalSpent: 0,
          referralCode: c.referralCode || `ALV-${c.phone.slice(-5)}`,
          welcomeOfferClaimed: false,
          biometricEnabled: false,
          darkMode,
          batterySaver,
          notificationPrefs: DEFAULT_PREFS,
          birthday: c.birthday,
          anniversary: c.weddingAnniversary,
        };
        setProfile(nextProf);
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProf));
        if (onCustomerUpdated) onCustomerUpdated(c);
      }
      return { ok: res.ok, error: res.error };
    },
    [language, darkMode, batterySaver, onCustomerUpdated]
  );

  const registerWithMobileAccount = useCallback(
    async (data: {
      name: string;
      phone: string;
      address: string;
      email?: string;
      password: string;
      birthday?: string;
      anniversary?: string;
      otpCode?: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const phoneCheck = validateBdPhone11(data.phone);
      const cleanPhone = phoneCheck.normalized;
      if (!phoneCheck.valid) {
        return {
          ok: false,
          error:
            language === 'bn'
              ? 'সঠিক বাংলাদেশী ১১-সংখ্যার মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)।'
              : 'Enter a valid 11-digit Bangladesh mobile number (e.g., 01XXXXXXXXX).',
        };
      }
      const minLen = isDemoModeActive() ? 4 : 8;
      if (data.password.length < minLen) {
        return {
          ok: false,
          error:
            language === 'bn'
              ? `পাসওয়ার্ড কমপক্ষে ${minLen} অক্ষরের হতে হবে।`
              : `Password must be at least ${minLen} characters.`,
        };
      }

      if (isDemoModeActive()) {
        const rawList = localStorage.getItem(MOBILE_ACCOUNTS_KEY);
        const list: MobileAccountRecord[] = rawList ? JSON.parse(rawList) : [];
        if (list.some((a) => a.phone === cleanPhone)) {
          return {
            ok: false,
            error:
              language === 'bn'
                ? 'এই মোবাইল নম্বরে ইতোমধ্যে অ্যাকাউন্ট আছে। অনুগ্রহ করে লগইন করুন।'
                : 'An account with this mobile number already exists. Please sign in.',
          };
        }
        const uid = `cust-${Date.now()}`;
        const record: MobileAccountRecord = {
          uid,
          displayName: data.name.trim(),
          phone: cleanPhone,
          address: data.address.trim(),
          email: data.email?.trim() || `${cleanPhone}@member.alvina.bd`,
          password: data.password,
          birthday: data.birthday,
          anniversary: data.anniversary,
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem(MOBILE_ACCOUNTS_KEY, JSON.stringify([record, ...list]));
        const newProfile: StoreUserProfile = {
          uid,
          displayName: record.displayName,
          phone: cleanPhone,
          email: record.email,
          membershipLevel: 'Bronze',
          points: 0,
          totalSpent: 0,
          referralCode: `ALV-${cleanPhone.slice(-5)}`,
          welcomeOfferClaimed: false,
          biometricEnabled: false,
          darkMode,
          batterySaver,
          notificationPrefs: DEFAULT_PREFS,
          birthday: data.birthday,
          anniversary: data.anniversary,
          isLocalOnly: true,
        };
        setProfile(newProfile);
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(newProfile));
        showToast(language === 'bn' ? 'স্বাগতম! ডেমো অ্যাকাউন্ট তৈরি হয়েছে।' : 'Welcome! Demo account created.');
        return { ok: true };
      }

      let pendingRef: string | undefined;
      try {
        pendingRef = sessionStorage.getItem('alvina_pending_ref') || undefined;
      } catch {}

      const regRes = await registerStorefrontCustomer({
        name: data.name.trim(),
        phone: cleanPhone,
        email: data.email?.trim() || undefined,
        password: data.password,
        address: data.address.trim(),
        birthday: data.birthday || undefined,
        weddingAnniversary: data.anniversary || undefined,
        storeId,
        referralCode: pendingRef,
        otpCode: data.otpCode?.trim() || undefined,
      });

      if (!regRes.ok || !regRes.customer) {
        return {
          ok: false,
          error:
            regRes.error ||
            (language === 'bn' ? 'অ্যাকাউন্ট তৈরি করা যায়নি।' : 'Could not create customer account.'),
        };
      }

      const c = regRes.customer;
      const newProfile: StoreUserProfile = {
        uid: String(c.id),
        displayName: c.name,
        phone: c.phone,
        email: c.email || undefined,
        membershipLevel: 'Bronze',
        points: c.rewardPoints || 0,
        totalSpent: 0,
        referralCode: c.referralCode || `ALV-${c.phone.slice(-5)}`,
        welcomeOfferClaimed: false,
        biometricEnabled: false,
        darkMode,
        batterySaver,
        notificationPrefs: DEFAULT_PREFS,
        birthday: c.birthday,
        anniversary: c.weddingAnniversary,
        isLocalOnly: false,
      };
      setProfile(newProfile);
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(newProfile));

      if (data.address.trim()) {
        const defaultAddr: SavedAddress = {
          id: `addr-${Date.now()}`,
          label: language === 'bn' ? 'মূল ঠিকানা' : 'Primary Address',
          recipientName: c.name,
          phone: c.phone,
          address: data.address.trim(),
          deliveryZone:
            data.address.toLowerCase().includes('dhaka') || data.address.includes('ঢাকা') ? 'dhaka' : 'outside',
          isDefault: true,
        };
        mutateVault((prev) => ({
          ...prev,
          birthday: data.birthday,
          anniversary: data.anniversary,
          addresses: prev.addresses.length ? prev.addresses : [defaultAddr],
        }));
      }

      if (onCustomerRegistered) {
        onCustomerRegistered(c);
      }

      addNotification({
        title: language === 'bn' ? 'ওয়েলকাম অফার আনলক হয়েছে!' : 'Welcome Offer Unlocked!',
        body:
          language === 'bn'
            ? 'নতুন মেম্বার হিসেবে প্রথম অর্ডারে WELCOME100 কুপন ব্যবহার করে ৳১০০ ছাড় পান।'
            : 'Use code WELCOME100 on your first order for ৳100 off!',
        category: 'offer',
      });
      showToast(language === 'bn' ? 'স্বাগতম! আপনার ALVINA অ্যাকাউন্ট তৈরি হয়েছে।' : 'Welcome! Member account created.');
      return { ok: true };
    },
    [language, darkMode, batterySaver, mutateVault, storeId, onCustomerRegistered, addNotification, showToast]
  );

  const loginWithMobileAccount = useCallback(
    async (phone: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const phoneCheck = validateBdPhone11(phone);
      const cleanPhone = phoneCheck.valid ? phoneCheck.normalized : phone.replace(/[\s-]/g, '');

      if (isDemoModeActive()) {
        const rawList = localStorage.getItem(MOBILE_ACCOUNTS_KEY);
        const list: MobileAccountRecord[] = rawList ? JSON.parse(rawList) : [];
        const found = list.find((a) => a.phone === cleanPhone && a.password === password);
        if (found) {
          const nextProf: StoreUserProfile = {
            uid: found.uid,
            displayName: found.displayName,
            phone: found.phone,
            email: found.email,
            membershipLevel: 'Bronze',
            points: 0,
            totalSpent: 0,
            referralCode: `ALV-${found.phone.slice(-5)}`,
            welcomeOfferClaimed: false,
            biometricEnabled: false,
            darkMode,
            batterySaver,
            notificationPrefs: DEFAULT_PREFS,
            birthday: found.birthday,
            anniversary: found.anniversary,
            isLocalOnly: true,
          };
          setProfile(nextProf);
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProf));
          showToast(language === 'bn' ? `স্বাগতম, ${found.displayName}!` : `Welcome back, ${found.displayName}!`);
          return { ok: true };
        }
        return {
          ok: false,
          error:
            language === 'bn' ? 'মোবাইল নম্বর বা পাসওয়ার্ড মেলেনি।' : 'Mobile number or password did not match.',
        };
      }

      const res = await loginStorefrontCustomer({ phone: cleanPhone, password });
      if (res.ok && res.customer) {
        const c = res.customer;
        const nextProf: StoreUserProfile = {
          uid: String(c.id),
          displayName: c.name,
          phone: c.phone,
          email: c.email || undefined,
          membershipLevel: 'Bronze',
          points: c.rewardPoints || 0,
          totalSpent: 0,
          referralCode: c.referralCode || `ALV-${c.phone.slice(-5)}`,
          welcomeOfferClaimed: false,
          biometricEnabled: false,
          darkMode,
          batterySaver,
          notificationPrefs: DEFAULT_PREFS,
          birthday: c.birthday,
          anniversary: c.weddingAnniversary,
        };
        setProfile(nextProf);
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProf));
        if (Array.isArray(c.savedAddresses) && c.savedAddresses.length > 0) {
          mutateVault((prev) => ({
            ...prev,
            birthday: c.birthday ?? prev.birthday,
            anniversary: c.weddingAnniversary ?? prev.anniversary,
            addresses: prev.addresses.length > 0 ? prev.addresses : (c.savedAddresses as any),
          }));
        }
        if (onCustomerUpdated) onCustomerUpdated(c);
        showToast(language === 'bn' ? `স্বাগতম, ${c.name}!` : `Welcome back, ${c.name}!`);
        return { ok: true };
      }

      return {
        ok: false,
        error:
          res.error ||
          (language === 'bn' ? 'মোবাইল নম্বর বা পাসওয়ার্ড মেলেনি।' : 'Mobile number or password did not match.'),
      };
    },
    [darkMode, batterySaver, language, showToast, mutateVault, onCustomerUpdated]
  );

  const resetMobilePassword = useCallback(
    async (phone: string, newPassword: string, otpCode?: string): Promise<{ ok: boolean; error?: string }> => {
      const phoneCheck = validateBdPhone11(phone);
      const cleanPhone = phoneCheck.valid ? phoneCheck.normalized : phone.replace(/[\s-]/g, '');
      const minLen = isDemoModeActive() ? 4 : 8;
      if (newPassword.length < minLen) {
        return {
          ok: false,
          error:
            language === 'bn'
              ? `নতুন পাসওয়ার্ড কমপক্ষে ${minLen} অক্ষরের দিন।`
              : `Password must be at least ${minLen} characters.`,
        };
      }
      if (isDemoModeActive()) {
        const rawList = localStorage.getItem(MOBILE_ACCOUNTS_KEY);
        const list: MobileAccountRecord[] = rawList ? JSON.parse(rawList) : [];
        const idx = list.findIndex((a) => a.phone === cleanPhone);
        if (idx >= 0) {
          list[idx] = { ...list[idx], password: newPassword };
          localStorage.setItem(MOBILE_ACCOUNTS_KEY, JSON.stringify(list));
          showToast(language === 'bn' ? 'পাসওয়ার্ড আপডেট হয়েছে। এখন লগইন করুন।' : 'Password updated. Please sign in.');
          return { ok: true };
        }
        return {
          ok: false,
          error: language === 'bn' ? 'এই নম্বরে কোনো অ্যাকাউন্ট পাওয়া যায়নি।' : 'No account found with this number.',
        };
      }

      if (!otpCode || !otpCode.trim()) {
        return {
          ok: false,
          error:
            language === 'bn'
              ? 'রিসেট সম্পন্ন করতে অনুগ্রহ করে SMS OTP কোড দিন।'
              : 'Please enter the SMS OTP verification code.',
        };
      }

      const serverRes = await forgotStorefrontPassword({
        phone: cleanPhone,
        otpCode: otpCode.trim(),
        newPassword,
      });
      if (serverRes.ok) {
        showToast(language === 'bn' ? 'পাসওয়ার্ড আপডেট হয়েছে। এখন লগইন করুন।' : 'Password updated. Please sign in.');
        return { ok: true };
      }
      return {
        ok: false,
        error:
          serverRes.error ||
          (language === 'bn' ? 'পাসওয়ার্ড আপডেট করা যায়নি।' : 'Could not update password.'),
      };
    },
    [language, showToast]
  );

  const loginDemoMember = useCallback(async () => {
    if (!isDemoModeActive()) {
      showToast(
        language === 'bn' ? 'অনুগ্রহ করে আপনার মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে লগইন করুন।' : 'Please sign in with your mobile number and password.',
        'info'
      );
      return false;
    }
    const demoProfile: StoreUserProfile = {
      uid: 'cust-member-alvina',
      displayName: language === 'bn' ? 'তানহা চৌধুরী' : 'Tanha Chowdhury',
      phone: '01711223344',
      email: 'tanha@alvina.bd',
      membershipLevel: 'Silver',
      points: 125,
      totalSpent: 12500,
      referralCode: 'ALV-TANHA',
      welcomeOfferClaimed: false,
      biometricEnabled: false,
      darkMode,
      batterySaver,
      notificationPrefs: DEFAULT_PREFS,
    };
    setProfile(demoProfile);
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(demoProfile));
    showToast(language === 'bn' ? 'ALVINA মেম্বার হিসেবে লগইন হয়েছে!' : 'Signed in as ALVINA Member!');
    return true;
  }, [language, darkMode, batterySaver, showToast]);

  const logout = useCallback(async () => {
    await logoutStorefrontCustomer();
    setProfile(null);
    localStorage.removeItem(PROFILE_STORAGE_KEY);
    showToast(language === 'bn' ? 'সফলভাবে লগআউট হয়েছে।' : 'Signed out cleanly.', 'info');
  }, [language, showToast]);

  const subscribeNewsletter = useCallback(
    async (contact: string) => {
      const clean = contact.trim().slice(0, 120);
      if (!clean) return;
      const res = await subscribeStorefrontNewsletter({
        contact: clean,
        email: clean,
        source: 'website',
        storeId,
      });
      if (onNewsletterSubscribed) {
        onNewsletterSubscribed(
          res.subscriber || {
            id: `sub-${Date.now()}`,
            email: clean,
            source: 'website',
            subscribedAt: new Date().toISOString(),
            storeId,
          }
        );
      }
      showToast(language === 'bn' ? 'নিউজলেটারে সফলভাবে সাবস্ক্রাইব করেছেন!' : 'Subscribed to updates!');
    },
    [storeId, onNewsletterSubscribed, language, showToast]
  );

  const value: AlvinaWebsiteContextValue = {
    isOnline,
    language,
    toggleLanguage,
    setLanguage: setLanguageState,
    darkMode,
    toggleDarkMode,
    batterySaver,
    toggleBatterySaver,
    prefersReducedMotion,
    toastMessage,
    showToast,
    vaultReady,
    keyFingerprint,
    syncStatus,
    lastSyncTime,
    isLoggedIn,
    userProfile,
    catalog,
    cmsState,
    maxCampaignDiscountPercent,
    receivingBanks,
    deliverySettings,
    paymentSettings,
    displayConfig,
    lookbookSettings,
    heroBannerOverride,
    heroBannerOverrides,
    promotionalBanners: activePromotionalBanners,
    activeOffers,
    activeCoupons,
    cart: vault.cart,
    cartCount,
    cartSubtotal,
    isCartOpen,
    setIsCartOpen,
    addToCart,
    addMultipleToCart,
    triggerFlyToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    wishlist: vault.wishlist,
    toggleWishlist,
    compareSkincareIds,
    toggleCompareSkincare,
    clearCompareSkincare,
    customerReturns,
    submitReturnRequest,
    recentSearches: vault.recentSearches,
    addSearchHistory,
    recentlyViewed,
    markProductViewed,
    orders,
    lastPlacedOrder,
    placeOrder,
    syncCheckoutDraft,
    addresses: vault.addresses,
    addAddress,
    deleteAddress,
    setDefaultAddress,
    notifications,
    unreadNotifCount,
    markAllNotificationsRead,
    updateNotificationPrefs,
    dismissSkincareReminder,
    skincareReminderDismissedIds: vault.skincareReminderDismissedIds,
    getEffectiveStock,
    getProductSoldCount,
    validateCoupon,
    reviewsByProduct,
    allReviews,
    loadProductReviews,
    submitProductReview,
    helpfulReviewIds: vault.helpfulReviewIds,
    toggleReviewHelpful,
    subscribedStockAlerts,
    subscribeStockAlert,
    generateAffiliateLink,
    getAffiliateLink,
    updatePersonalDates,
    enableBiometricLogin,
    disableBiometricLogin,
    hasBiometricSetup,
    loginWithBiometric,
    sendCustomerOtp,
    verifyCustomerOtp,
    registerWithMobileAccount,
    loginWithMobileAccount,
    resetMobilePassword,
    loginDemoMember,
    logout,
    subscribeNewsletter,
  };

  return <AlvinaWebsiteContext.Provider value={value}>{children}</AlvinaWebsiteContext.Provider>;
};
