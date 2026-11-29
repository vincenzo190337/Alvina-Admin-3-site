/**
 * ALVINA ERP - SETTINGS & INTEGRATIONS MODULE ROUTER
 * Handles General Settings, Multi-Branch Stores, 6-Preset Theme Customizer,
 * External Bearer API Token Generator & Integration Docs, Supabase, Security Audit, and Health Monitor.
 */

import React, { useEffect, useState } from 'react';
import { SettingsView } from '../../../views/SettingsView';
import { SupabaseView } from '../../../views/SupabaseView';
import { SecuritySystemView } from '../../../views/SecuritySystemView';
import { DeliverySettingsView } from '../../../views/DeliverySettingsView';
import { IntegrationConnectionsView } from '../components/IntegrationConnectionsView';
import { IntegrationSyncLogsView } from '../components/IntegrationSyncLogsView';
import { ApiDocsView } from '../components/ApiDocsView';
import { GeneralSettingsView, WebsiteSettingsGlobalView } from '../components/SettingsGeneralWebsiteViews';
import {
  OrderSettingsView,
  PaymentSettingsView,
  BusinessProfileView,
} from '../components/SettingsOrdersPaymentsBusinessView';
import {
  InvoicePrintSettingsView,
  NotificationSettingsView,
  BackupRecoveryView,
} from '../components/SettingsInvoiceNotificationsBackupView';
import {
  SystemSettingsView,
  SecuritySettingsView,
  LanguageRegionSettingsView,
  MaintenanceSettingsView,
} from '../components/SettingsSystemSecurityLocaleMaintView';
import { courierService, CourierApiLog } from '../../../integrations/couriers/courierService';
import { notificationService, NotificationPreferences } from '../../../services/notifications/notificationsService';
import { permissionService } from '../../../services/permissions/permissionsService';
import { sounds } from '../../../utils/soundEffects';
import { INITIAL_CONFIG } from '../../../data/initialData';
import {
  SystemConfig,
  Product,
  Order,
  Store,
  Merchant,
  StaffMember,
  ApprovalRequest,
  AuditLogEntry,
  ApiWebhook,
  DocumentFile,
  ExternalApiToken,
  ThemeSettings,
  AdminThemeMode,
  ExchangePolicyConfig,
  IdSeriesConfig,
  InvoicePrintSettings,
  PrintFormatType,
  ExternalConnectionConfig,
  ApiRequestLogEntry,
  ApiErrorLogEntry,
  IntegrationSyncLog,
  CourierService,
  TrackingPixel,
  WebsitePaymentConfig,
  WebsiteDeliveryConfig,
  ProductDisplayConfig,
  WebsiteNotificationSettings,
  MarketingChannelConnection,
  PersonalDeliveryMan,
  CrmCustomer,
  ExpenseRecord,
  CodSettlement,
  SidebarMode,
  Language,
} from '../../../types';
import {
  Palette,
  Building2,
  Key,
  Copy,
  Check,
  Plus,
  ShieldOff,
  RefreshCw,
  Terminal,
  Star,
  CreditCard,
  Truck,
  Bell,
  Shield,
  Sliders,
  Sparkles,
  Globe,
  Save,
  Trash2,
  AlertTriangle,
  Play,
  Link2,
  Plug,
  Webhook,
  BookOpen,
  Activity,
  LayoutDashboard,
  FileText,
  CheckCircle2,
} from 'lucide-react';

interface SettingsRouterProps {
  pageId: string;
  config: SystemConfig;
  products: Product[];
  orders: Order[];
  stores?: Store[];
  merchants?: Merchant[];
  staff?: StaffMember[];
  customers?: CrmCustomer[];
  expenses?: ExpenseRecord[];
  settlements?: CodSettlement[];
  deliveryMen?: PersonalDeliveryMan[];
  customOrderSources?: string[];
  approvals?: ApprovalRequest[];
  auditLogs?: AuditLogEntry[];
  webhooks?: ApiWebhook[];
  documents?: DocumentFile[];
  apiTokens?: ExternalApiToken[];
  externalConnections?: ExternalConnectionConfig[];
  apiRequestLogs?: ApiRequestLogEntry[];
  apiErrorLogs?: ApiErrorLogEntry[];
  integrationSyncLogs?: IntegrationSyncLog[];
  couriers?: CourierService[];
  pixels?: TrackingPixel[];
  paymentConfig?: WebsitePaymentConfig;
  deliveryConfig?: WebsiteDeliveryConfig;
  productDisplayConfig?: ProductDisplayConfig;
  websiteNotificationSettings?: WebsiteNotificationSettings;
  marketingChannels?: MarketingChannelConnection[];
  themeSettings?: ThemeSettings;
  adminThemeMode?: AdminThemeMode;
  userRole?: string;
  userName?: string;
  onSaveExchangePolicy?: (policy: ExchangePolicyConfig) => Promise<{ ok: boolean; error?: string }>;
  onSaveApiTokens?: (next: ExternalApiToken[]) => void;
  onSaveExternalConnections?: (next: ExternalConnectionConfig[]) => void;
  onSaveIntegrationSyncLogs?: (next: IntegrationSyncLog[]) => void;
  onSaveWebhooks?: (next: ApiWebhook[]) => void;
  onSaveCourier?: (courier: CourierService) => void;
  onSavePixel?: (tp: TrackingPixel) => void;
  onSavePaymentConfig?: (next: WebsitePaymentConfig) => void;
  onSaveDeliveryConfig?: (next: WebsiteDeliveryConfig) => void;
  onSaveProductDisplayConfig?: (next: ProductDisplayConfig) => void;
  onSaveWebsiteNotificationSettings?: (next: WebsiteNotificationSettings) => void;
  onSaveMarketingChannels?: (channels: MarketingChannelConnection[]) => void;
  onRefreshApiLogs?: () => Promise<void>;
  onSaveThemeSettings?: (next: ThemeSettings) => void;
  onChangeAdminThemeMode?: (mode: AdminThemeMode) => void;
  onChangeLanguage?: (next: Language) => void;
  onForceLogout?: () => void;
  onSaveStores?: (next: Store[]) => void;
  onAddOrderSource?: (src: string) => void;
  onRemoveOrderSource?: (src: string) => void;
  onUpdateCredentials: (newUser: string, newPass: string) => boolean;
  onSaveConfig: (cfg: SystemConfig) => void;
  onExportCSV: () => void;
  onClearAllData: () => void;
  onBackupJSON: () => void;
  onRestoreJSON: (file: File) => void;
  onUpdateApproval?: (id: number, status: 'Approved' | 'Rejected') => void;
  onDeleteDocument?: (id: number) => void;
  onUpdateDocument?: (doc: DocumentFile) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
  lang?: Language;
}

const THEME_PRESETS: {
  id: 'white' | 'system';
  labelEn: string;
  labelBn: string;
  descEn: string;
  descBn: string;
  primaryAccent: string;
  surfaceBg: string;
  sidebarBg: string;
  headerBg: string;
  isLight: boolean;
}[] = [
  {
    id: 'system',
    labelEn: 'System Color',
    labelBn: 'সিস্টেম কালার',
    descEn: 'Follows your OS / device light or slate system theme with soft light-pink highlights',
    descBn: 'ডিভাইসের সিস্টেম কালার এবং হালকা গোলাপি হাইলাইট অনুযায়ী প্রদর্শিত হয়',
    primaryAccent: '#EC4899',
    surfaceBg: '#FFFFFF',
    sidebarBg: '#FFFFFF',
    headerBg: '#FFFFFF',
    isLight: true,
  },
  {
    id: 'white',
    labelEn: 'Light White Theme',
    labelBn: 'হোয়াইট থিম',
    descEn: 'Clean White (#FFFFFF / #F8FAFC) surface with crisp Slate text & soft pink accents',
    descBn: 'সাদা (#FFFFFF) ব্যাকগ্রাউন্ড ও হালকা গোলাপি অ্যাকসেন্ট',
    primaryAccent: '#EC4899',
    surfaceBg: '#FFFFFF',
    sidebarBg: '#FFFFFF',
    headerBg: '#FFFFFF',
    isLight: true,
  },
];

export const SettingsRouter: React.FC<SettingsRouterProps> = ({
  pageId,
  config,
  products,
  orders,
  stores = [],
  merchants = [],
  staff = [],
  customers = [],
  expenses = [],
  settlements = [],
  deliveryMen = [],
  customOrderSources = [],
  approvals = [],
  auditLogs = [],
  webhooks = [],
  documents = [],
  apiTokens = [],
  externalConnections = [],
  apiRequestLogs = [],
  apiErrorLogs = [],
  integrationSyncLogs = [],
  couriers = [],
  pixels = [],
  paymentConfig,
  deliveryConfig,
  productDisplayConfig,
  websiteNotificationSettings,
  marketingChannels = [],
  themeSettings,
  adminThemeMode = 'system',
  userRole = 'Admin',
  userName,
  onSaveExchangePolicy,
  onSaveApiTokens,
  onSaveExternalConnections,
  onSaveIntegrationSyncLogs,
  onSaveWebhooks,
  onSaveCourier,
  onSavePixel,
  onSavePaymentConfig,
  onSaveDeliveryConfig,
  onSaveProductDisplayConfig,
  onSaveWebsiteNotificationSettings,
  onSaveMarketingChannels,
  onRefreshApiLogs,
  onSaveThemeSettings,
  onChangeAdminThemeMode,
  onChangeLanguage,
  onForceLogout,
  onSaveStores,
  onAddOrderSource,
  onRemoveOrderSource,
  onUpdateCredentials,
  onSaveConfig,
  onExportCSV,
  onClearAllData,
  onBackupJSON,
  onRestoreJSON,
  onUpdateApproval = () => {},
  onDeleteDocument = () => {},
  onUpdateDocument,
  onNotify,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const actorName = userName || config.user || 'Admin';
  const saveConfigWithAudit = (nextCfg: SystemConfig, summary = 'Updated Settings', sectionKey = 'general') => {
    const now = new Date().toISOString();
    const auditEntry = {
      id: `SET-${Date.now()}`,
      section: sectionKey,
      summary,
      updatedBy: actorName,
      role: userRole,
      timestamp: now,
    };
    const nextHistory = [auditEntry, ...(nextCfg.settingsAuditHistory || config.settingsAuditHistory || [])].slice(0, 60);
    onSaveConfig({
      ...nextCfg,
      settingsUpdatedAt: now,
      settingsUpdatedBy: `${actorName} (${userRole})`,
      settingsAuditHistory: nextHistory,
    });
  };

  // Bearer API Token Generator & External Connections state
  const [tokenName, setTokenName] = useState('');
  const [selectedScopes, setSelectedScopes] = useState<ExternalApiToken['scopes']>([
    'products:read',
    'orders:write',
    'orders:read',
    'inventory:read',
  ]);
  const [copiedTokenId, setCopiedTokenId] = useState<string | null>(null);
  const [connName, setConnName] = useState('');
  const [connPlatform, setConnPlatform] = useState('Laravel Storefront / API');
  const [connUrl, setConnUrl] = useState('https://shop.example.com');
  const [connApiKey, setConnApiKey] = useState('');
  const [apiTesterResult, setApiTesterResult] = useState<string | null>(null);
  const [apiTesterLoading, setApiTesterLoading] = useState(false);

  // Webhook creation state
  const [webhookName, setWebhookName] = useState('');
  const [webhookService, setWebhookService] = useState<ApiWebhook['service']>('Steadfast Courier API');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');

  // Store & Branch Manager state
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchType, setBranchType] = useState<Store['type']>('Showroom');
  const [branchPhone, setBranchPhone] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [sidebarModePref, setSidebarModePref] = useState<SidebarMode>(() => {
    try {
      return (localStorage.getItem('alvina_sidebar_mode') as SidebarMode | null) || 'auto-hide';
    } catch {
      return 'auto-hide';
    }
  });

  // Theme brand name input
  const [brandNameInput, setBrandNameInput] = useState(
    themeSettings?.brandName || config.storeName || "ALVINA Women's Collection"
  );

  // Notification preferences persisted
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() => notificationService.getPreferences());

  // Payment Gateways & Social Login persisted configuration
  const [gatewayState, setGatewayState] = useState(() => {
    try {
      const saved = localStorage.getItem('alvina_payment_gateways_v1');
      return saved
        ? JSON.parse(saved)
        : {
            bkash: { enabled: true, mode: 'Live', merchantNumber: '01956591199', appKey: 'alv_bkash_live' },
            nagad: { enabled: true, mode: 'Live', merchantNumber: '01956591199', merchantId: '6830020071' },
            sslcommerz: { enabled: false, mode: 'Sandbox', storeId: 'alvinabd0live', storePass: '' },
            cod: { enabled: true, insideDhakaFee: config.dhakaFee || 80, outsideDhakaFee: config.outsideFee || 150 },
          };
    } catch {
      return {
        bkash: { enabled: true, mode: 'Live', merchantNumber: '01956591199', appKey: '' },
        nagad: { enabled: true, mode: 'Live', merchantNumber: '01956591199', merchantId: '' },
        sslcommerz: { enabled: false, mode: 'Sandbox', storeId: '', storePass: '' },
        cod: { enabled: true, insideDhakaFee: 80, outsideDhakaFee: 150 },
      };
    }
  });

  const [socialAuthState, setSocialAuthState] = useState(() => {
    try {
      const saved = localStorage.getItem('alvina_social_auth_v1');
      return saved
        ? JSON.parse(saved)
        : {
            googleEnabled: true,
            googleClientId: 'alvina-web-oauth.apps.googleusercontent.com',
            facebookEnabled: true,
            facebookAppId: '982411029384',
            otpSmsEnabled: true,
          };
    } catch {
      return { googleEnabled: true, googleClientId: '', facebookEnabled: false, facebookAppId: '', otpSmsEnabled: true };
    }
  });

  // Order settings & Sequential ID Series draft
  const [orderCfgDraft, setOrderCfgDraft] = useState({
    orderPrefix: config.orderPrefix || 'ALV',
    taxRate: config.taxRate ?? 0,
    dhakaFee: config.dhakaFee ?? 80,
    outsideFee: config.outsideFee ?? 150,
    whatsapp: config.whatsapp || '8801956591199',
    ordersRetentionDays: (config.ordersRetentionDays === 90 ? 90 : 30) as 30 | 90,
  });

  const [idSeriesDraft, setIdSeriesDraft] = useState<IdSeriesConfig>(
    () =>
      config.idSeries ||
      INITIAL_CONFIG.idSeries || {
        websiteOrder: { prefix: 'WEB-', nextNumber: 1001, padLength: 5 },
        manualOrder: { prefix: 'MAN-', nextNumber: 1001, padLength: 5 },
        productCode: { prefix: 'ALV-', nextNumber: 1001, padLength: 4 },
        inboxId: { prefix: 'INB-', nextNumber: 1001, padLength: 5 },
      }
  );

  // Exchange policy draft + audit status
  const [policyDraft, setPolicyDraft] = useState<ExchangePolicyConfig>(
    () => config.exchangePolicy || INITIAL_CONFIG.exchangePolicy!
  );
  const [policySaving, setPolicySaving] = useState(false);

  useEffect(() => {
    if (config.exchangePolicy) {
      setPolicyDraft(config.exchangePolicy);
    }
  }, [config.exchangePolicy]);

  // Invoice & Print settings draft persisted into config.printSettings
  const [printDraft, setPrintDraft] = useState<InvoicePrintSettings>(
    () =>
      config.printSettings ||
      INITIAL_CONFIG.printSettings || {
        defaultFormat: '80mm',
        customWidthMm: 80,
        customHeightMm: 120,
        showLogo: true,
        showFooter: true,
        showBarcode: true,
        headerNote: 'Exclusive Boutique & Fashion House',
        footerNote: '7-Day Boutique Exchange with Original Tag',
      }
  );

  useEffect(() => {
    if (config.printSettings) setPrintDraft(config.printSettings);
    if (config.idSeries) setIdSeriesDraft(config.idSeries);
  }, [config.printSettings, config.idSeries]);

  // 1. Settings — General
  if (pageId === 'general_settings' || pageId === 'settings') {
    return (
      <GeneralSettingsView
        config={config}
        themeSettings={themeSettings}
        adminThemeMode={adminThemeMode}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'general')}
        onSaveThemeSettings={onSaveThemeSettings}
        onChangeAdminThemeMode={onChangeAdminThemeMode}
        onNotify={onNotify}
        onNavigate={onNavigate}
      />
    );
  }

  // 2. Settings — Website (Global Storefront Behavior)
  if (pageId === 'settings_website') {
    return (
      <WebsiteSettingsGlobalView
        config={config}
        productDisplayConfig={productDisplayConfig}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'website')}
        onSaveProductDisplayConfig={onSaveProductDisplayConfig}
        onNotify={onNotify}
        onNavigate={onNavigate}
      />
    );
  }

  // 12. Settings — Language & Region
  if (pageId === 'language_region_settings' || pageId === 'language_localization' || pageId === 'language_region') {
    return (
      <LanguageRegionSettingsView
        config={config}
        lang={lang}
        onChangeLanguage={onChangeLanguage}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'locale')}
      />
    );
  }

  // 13. Settings — Maintenance (Admin / Super Admin gated)
  if (pageId === 'maintenance_settings' || pageId === 'maintenance' || pageId === 'maintenance_mode') {
    return (
      <MaintenanceSettingsView
        config={config}
        integrationSyncLogs={integrationSyncLogs}
        apiErrorLogs={apiErrorLogs}
        userRole={userRole}
        userName={actorName}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'maintenance')}
        onRefreshApiLogs={onRefreshApiLogs}
        onNotify={onNotify}
        onNavigate={onNavigate}
      />
    );
  }

  // Database & Storage (Supabase) subpage
  if (pageId === 'database_storage' || pageId === 'supabase') {
    return (
      <SupabaseView
        stores={stores}
        products={products}
        orders={orders}
        merchants={merchants}
        staff={staff}
      />
    );
  }

  // 4. Settings — Delivery
  if (pageId === 'delivery_settings') {
    return (
      <DeliverySettingsView
        config={config}
        deliveryConfig={deliveryConfig}
        deliveryMen={deliveryMen}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'delivery')}
        onSaveDeliveryConfig={onSaveDeliveryConfig}
        onNavigate={onNavigate}
        lang={lang}
      />
    );
  }

  // 5. Settings — Payments & Tax
  if (pageId === 'payment_settings') {
    return (
      <PaymentSettingsView
        config={config}
        paymentConfig={paymentConfig}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'payments')}
        onSavePaymentConfig={onSavePaymentConfig}
        onNotify={onNotify}
        onNavigate={onNavigate}
      />
    );
  }

  // 6. Settings — Business Profile
  if (pageId === 'business_profile') {
    return (
      <BusinessProfileView
        config={config}
        stores={stores}
        approvals={approvals}
        auditLogs={auditLogs}
        webhooks={webhooks}
        documents={documents}
        userRole={userRole}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'business')}
        onSaveStores={onSaveStores}
        onUpdateApproval={onUpdateApproval}
        onDeleteDocument={onDeleteDocument}
        onUpdateDocument={onUpdateDocument}
        onNotify={onNotify}
      />
    );
  }

  // Legacy Payment Gateways route
  if (pageId === 'payment_gateways' || pageId === 'payment_methods_gateways') {
    const saveGateways = (next: any) => {
      setGatewayState(next);
      try {
        localStorage.setItem('alvina_payment_gateways_v1', JSON.stringify(next));
      } catch {}
      onNotify?.('success', isBn ? 'পেমেন্ট গেটওয়ে কনফিগারেশন সংরক্ষিত হয়েছে' : 'Payment gateway settings saved');
    };

    return (
      <div className="space-y-6">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'পেমেন্ট গেটওয়ে ও MFS সেটিংস' : 'Payment Gateways & Settlement Methods'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'bKash, Nagad, SSLCommerz ও Cash on Delivery কনফিগারেশন পরিচালনা করুন'
                : 'Configure bKash Merchant, Nagad MFS, SSLCommerz card rails, and COD defaults'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => saveGateways(gatewayState)}
            className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isBn ? 'সেভ করুন' : 'Save Gateways'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* bKash */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-pink-400">bKash Merchant / Tokenized</span>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gatewayState.bkash.enabled}
                  onChange={(e) => saveGateways({ ...gatewayState, bkash: { ...gatewayState.bkash, enabled: e.target.checked } })}
                  className="accent-[#2563EB]"
                />
                <span className="text-[var(--admin-text)] font-semibold">{gatewayState.bkash.enabled ? 'Active' : 'Disabled'}</span>
              </label>
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Merchant / Personal bKash No</label>
              <input
                value={gatewayState.bkash.merchantNumber}
                onChange={(e) => setGatewayState({ ...gatewayState, bkash: { ...gatewayState.bkash, merchantNumber: e.target.value } })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">API App Key</label>
              <input
                value={gatewayState.bkash.appKey}
                onChange={(e) => setGatewayState({ ...gatewayState, bkash: { ...gatewayState.bkash, appKey: e.target.value } })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
          </div>

          {/* Nagad */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-orange-400">Nagad Merchant API</span>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gatewayState.nagad.enabled}
                  onChange={(e) => saveGateways({ ...gatewayState, nagad: { ...gatewayState.nagad, enabled: e.target.checked } })}
                  className="accent-[#2563EB]"
                />
                <span className="text-[var(--admin-text)] font-semibold">{gatewayState.nagad.enabled ? 'Active' : 'Disabled'}</span>
              </label>
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Nagad Wallet Number</label>
              <input
                value={gatewayState.nagad.merchantNumber}
                onChange={(e) => setGatewayState({ ...gatewayState, nagad: { ...gatewayState.nagad, merchantNumber: e.target.value } })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Merchant ID</label>
              <input
                value={gatewayState.nagad.merchantId}
                onChange={(e) => setGatewayState({ ...gatewayState, nagad: { ...gatewayState.nagad, merchantId: e.target.value } })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
          </div>

          {/* SSLCommerz */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-sky-400">SSLCommerz Cards & NetBanking</span>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gatewayState.sslcommerz.enabled}
                  onChange={(e) => saveGateways({ ...gatewayState, sslcommerz: { ...gatewayState.sslcommerz, enabled: e.target.checked } })}
                  className="accent-[#2563EB]"
                />
                <span className="text-[var(--admin-text)] font-semibold">{gatewayState.sslcommerz.enabled ? 'Active' : 'Disabled'}</span>
              </label>
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Store ID</label>
              <input
                value={gatewayState.sslcommerz.storeId}
                onChange={(e) => setGatewayState({ ...gatewayState, sslcommerz: { ...gatewayState.sslcommerz, storeId: e.target.value } })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
          </div>

          {/* COD Rules */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-emerald-400">Cash on Delivery (COD)</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">Default BD</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Inside Dhaka Charge (৳)</label>
                <input
                  type="number"
                  value={gatewayState.cod.insideDhakaFee}
                  onChange={(e) => setGatewayState({ ...gatewayState, cod: { ...gatewayState.cod, insideDhakaFee: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Outside Dhaka Charge (৳)</label>
                <input
                  type="number"
                  value={gatewayState.cod.outsideDhakaFee}
                  onChange={(e) => setGatewayState({ ...gatewayState, cod: { ...gatewayState.cod, outsideDhakaFee: Number(e.target.value) } })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Menu 14: Courier API Logs
  if (pageId === 'courier_api_logs') {
    const apiLogs = courierService.getApiLogs();
    return (
      <div className="space-y-6">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Truck className="w-5 h-5 text-sky-400" />
              <span>{isBn ? 'কুরিয়ার এপিআই ও ওয়েবহুক লগ' : 'Courier Carrier API & Webhook Logs'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'Steadfast, Pathao, RedX ও CarryBee এপিআই রিকোয়েস্ট এবং রেসপন্স হিস্ট্রি'
                : 'Inspect outbound carrier booking dispatches and HTTP payload responses'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('courier_list')}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-soft-text)] text-xs font-semibold cursor-pointer"
          >
            {isBn ? 'কুরিয়ার কনফিগারেশন' : 'Open Courier Hub'}
          </button>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] divide-y divide-[var(--admin-border)]">
          {apiLogs.length === 0 ? (
            <div className="p-10 text-center text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'এখনো কোনো কুরিয়ার এপিআই কল রেকর্ড হয়নি' : 'No carrier API calls recorded yet. Dispatch an order or test a courier connection.'}
            </div>
          ) : (
            apiLogs.map((l: CourierApiLog) => (
              <div key={l.id} className="p-4 text-xs space-y-1.5 hover:bg-[var(--admin-soft-bg)]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-bold uppercase text-[10px]">
                      {l.provider}
                    </span>
                    <span className="font-mono text-[var(--admin-text)]">{l.endpoint}</span>
                  </div>
                  <span className="font-mono text-emerald-400 font-bold">{l.statusCode} OK ({l.durationMs}ms)</span>
                </div>
                <div className="font-mono text-[11px] text-[var(--admin-text-muted)] truncate">
                  {JSON.stringify(l.requestPayload)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Menu 14: Social Login / OAuth Identity Providers
  if (pageId === 'social_login') {
    const saveSocialAuth = (next: typeof socialAuthState) => {
      setSocialAuthState(next);
      try {
        localStorage.setItem('alvina_social_auth_v1', JSON.stringify(next));
      } catch {}
      onNotify?.('success', isBn ? 'সোশ্যাল লগইন সেটিংস আপডেট হয়েছে' : 'Social login settings saved');
    };

    return (
      <div className="space-y-6 max-w-4xl">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'সোশ্যাল লগইন ও ওটিপি অথেনটিকেশন' : 'Social Login & Customer OAuth Providers'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn ? 'ওয়েবসাইট চেকআউটে Google, Facebook ও মোবাইল OTP লগইন সক্রিয় করুন' : 'Configure storefront customer sign-in via Google OAuth, Facebook Login, and BD SMS OTP'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => saveSocialAuth(socialAuthState)}
            className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
          >
            {isBn ? 'সেভ করুন' : 'Save Providers'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[var(--admin-text)] text-sm">Google OAuth 2.0</span>
              <input
                type="checkbox"
                checked={socialAuthState.googleEnabled}
                onChange={(e) => saveSocialAuth({ ...socialAuthState, googleEnabled: e.target.checked })}
                className="accent-[#2563EB]"
              />
            </div>
            <input
              value={socialAuthState.googleClientId}
              onChange={(e) => setSocialAuthState({ ...socialAuthState, googleClientId: e.target.value })}
              placeholder="Google Client ID"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
            />
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[var(--admin-text)] text-sm">Facebook Login</span>
              <input
                type="checkbox"
                checked={socialAuthState.facebookEnabled}
                onChange={(e) => saveSocialAuth({ ...socialAuthState, facebookEnabled: e.target.checked })}
                className="accent-[#2563EB]"
              />
            </div>
            <input
              value={socialAuthState.facebookAppId}
              onChange={(e) => setSocialAuthState({ ...socialAuthState, facebookAppId: e.target.value })}
              placeholder="Facebook App ID"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
            />
          </div>
        </div>
      </div>
    );
  }

  // 3. Settings — Orders Configuration
  if (pageId === 'order_settings') {
    return (
      <OrderSettingsView
        config={config}
        customOrderSources={customOrderSources}
        userRole={userRole}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'orders')}
        onSaveExchangePolicy={onSaveExchangePolicy}
        onAddOrderSource={onAddOrderSource}
        onRemoveOrderSource={onRemoveOrderSource}
        onNotify={onNotify}
      />
    );
  }

  // 8. Settings — Notifications & Alert Rules
  if (pageId === 'notification_settings' || pageId === 'notification_communication') {
    return (
      <NotificationSettingsView
        config={config}
        websiteNotificationSettings={websiteNotificationSettings}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'notifications')}
        onSaveWebsiteNotificationSettings={onSaveWebsiteNotificationSettings}
        onNotify={onNotify}
        onNavigate={onNavigate}
      />
    );
  }

  // Menu 15: Business Documents
  if (pageId === 'business_documents' || pageId === 'documents') {
    return (
      <SecuritySystemView
        approvals={approvals}
        auditLogs={auditLogs}
        webhooks={webhooks}
        documents={documents}
        config={config}
        onUpdateApproval={onUpdateApproval}
        onDeleteDocument={onDeleteDocument}
        onUpdateDocument={onUpdateDocument}
        initialTab="documents"
        lang={lang}
      />
    );
  }

  // Menu 15: What's New & Release Notes
  if (pageId === 'whats_new_release_notes') {
    const releases = [
      {
        version: 'ALVINA ERP v4.5',
        date: '2026-11-15',
        badge: 'Current',
        highlights: [
          'Restructured navigation into the 15-Menu Boutique ERP architecture with zero broken legacy routes',
          'Added Boutique Size Guide (Chest 34–56) CMS matrix synchronization',
          'Added Soft-Delete 30-Day Order Trash & Restore, Personal Rider CRM sync, and Custom Order Sources',
          'Added 14 real-time Report Views, Financial Audit Logs, Payment Gateways & Courier API Logs',
        ],
      },
      {
        version: 'ALVINA ERP v4.2',
        date: '2026-11-12',
        badge: 'Stable',
        highlights: [
          '80mm Thermal Sticker printing + full invoice layout across Manual & Website Orders',
          '20 original responsive Bangla/English Landing Page templates in Visual Builder',
          '7 National Bangladesh Courier Integrations (Steadfast, Pathao, RedX, eCourier, Sundarban, CarryBee, Paperfly)',
        ],
      },
    ];

    return (
      <div className="space-y-6 max-w-4xl">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'হোয়াটস নিউ ও রিলিজ নোট' : "What's New & Platform Release Notes"}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn ? 'আলভিনা ইআরপি সিস্টেমের সর্বশেষ আপডেট ও নতুন ফিচারসমূহ' : 'Latest architecture upgrades and verified module enhancements'}
          </p>
        </div>

        <div className="space-y-4">
          {releases.map((rel) => (
            <div key={rel.version} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-[var(--admin-text)]">{rel.version}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
                    {rel.badge}
                  </span>
                </div>
                <span className="text-xs font-mono text-[var(--admin-text-muted)]">{rel.date}</span>
              </div>
              <ul className="space-y-1.5 text-xs text-[var(--admin-text)] list-disc pl-5">
                {rel.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 9. Settings — Backup & Recovery
  if (pageId === 'backup_recovery') {
    return (
      <BackupRecoveryView
        config={config}
        orders={orders}
        products={products}
        customers={customers}
        expenses={expenses}
        settlements={settlements}
        userName={actorName}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'backup')}
        onUpdateCredentials={onUpdateCredentials}
        onExportCSV={onExportCSV}
        onClearAllData={onClearAllData}
        onBackupJSON={onBackupJSON}
        onRestoreJSON={onRestoreJSON}
        onNotify={onNotify}
      />
    );
  }

  // 11. Settings — Security & Authentication
  if (pageId === 'authentication_security') {
    return (
      <SecuritySettingsView
        config={config}
        approvals={approvals}
        auditLogs={auditLogs}
        webhooks={webhooks}
        documents={documents}
        userRole={userRole}
        userName={actorName}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'security')}
        onUpdateCredentials={onUpdateCredentials}
        onExportCSV={onExportCSV}
        onClearAllData={onClearAllData}
        onBackupJSON={onBackupJSON}
        onRestoreJSON={onRestoreJSON}
        onUpdateApproval={onUpdateApproval}
        onDeleteDocument={onDeleteDocument}
        onForceLogout={onForceLogout}
        onNotify={onNotify}
        onNavigate={onNavigate}
      />
    );
  }

  // Database & Storage (Supabase) subpage — keep reachable if fell through
  if (pageId === 'privacy') {
    return (
      <SecuritySystemView
        approvals={approvals}
        auditLogs={auditLogs}
        webhooks={webhooks}
        documents={documents}
        config={config}
        onUpdateApproval={onUpdateApproval}
        onDeleteDocument={onDeleteDocument}
        onUpdateDocument={onUpdateDocument}
        initialTab="privacy"
        lang={lang}
      />
    );
  }

  // 1. API & Integrations — Overview
  if (pageId === 'integration_management') {
    const activeTokensCount = apiTokens.filter((t) => t.status === 'Active').length;
    const connectedCouriersCount = couriers.filter(
      (c) => c.status === 'Active' && Boolean(c.apiKey && !c.apiKey.includes('demo') && c.apiKey.trim().length > 2)
    ).length;
    const connectedPixelsCount = pixels.filter((p) => p.status === 'Active' && Boolean(p.pixelId?.trim())).length;
    const connectedExternalCount = externalConnections.filter((c) => c.status === 'Connected').length;
    const totalConnectionsCount =
      connectedCouriersCount + connectedPixelsCount + connectedExternalCount +
      (paymentConfig?.bkashEnabled && paymentConfig?.bkashNumber ? 1 : 0) +
      (paymentConfig?.nagadEnabled && paymentConfig?.nagadNumber ? 1 : 0) +
      (paymentConfig?.rocketEnabled && paymentConfig?.rocketNumber ? 1 : 0);
    const connectedWebhooksCount = webhooks.filter((w) => w.status === 'Connected').length;
    const failedSyncsCount = integrationSyncLogs.filter((s) => s.status === 'Failed').length;

    const quickNavCards = [
      {
        id: 'integration_connections',
        title: isBn ? 'কানেকশনস' : 'Connections',
        desc: isBn ? 'কুরিয়ার, পেমেন্ট, SMS, হোয়াটসঅ্যাপ ও পিক্সেল কানেকশন' : 'Couriers, Payments, SMS, WhatsApp, Email & Pixels',
        icon: Plug,
        metric: `${totalConnectionsCount} ${isBn ? 'টি যুক্ত' : 'connected'}`,
      },
      {
        id: 'api_key_management',
        title: isBn ? 'API টোকেন' : 'API Tokens',
        desc: isBn ? 'স্কোপভিত্তিক Bearer ও x-api-key টোকেন' : 'Issue and revoke scoped Bearer & x-api-key tokens',
        icon: Key,
        metric: `${activeTokensCount} ${isBn ? 'টি সক্রিয়' : 'active'}`,
      },
      {
        id: 'api_configuration',
        title: isBn ? 'এন্ডপয়েন্ট' : 'Endpoints',
        desc: isBn ? 'এক্সটার্নাল স্টোরফ্রন্ট ও অর্ডার ইনজেশন টেস্টার' : 'External storefronts & live REST order tester',
        icon: Terminal,
        metric: `${externalConnections.length} ${isBn ? 'টি স্টোর' : 'endpoints'}`,
      },
      {
        id: 'webhooks',
        title: isBn ? 'ওয়েবহুকস' : 'Webhooks',
        desc: isBn ? 'ইনবাউন্ড কুরিয়ার ও মার্চেন্ট ওয়েবহুক' : 'Inbound courier callbacks & webhook configurations',
        icon: Webhook,
        metric: `${connectedWebhooksCount}/${webhooks.length} ${isBn ? 'টি' : 'connected'}`,
      },
      {
        id: 'api_request_logs',
        title: isBn ? 'রিকোয়েস্ট লগ' : 'Request Logs',
        desc: isBn ? 'সকল /api/external/* ও ওয়েবহুক কল' : 'Live audit of inbound API & webhook requests',
        icon: FileText,
        metric: `${apiRequestLogs.length} ${isBn ? 'টি লগ' : 'logs'}`,
      },
      {
        id: 'api_error_logs',
        title: isBn ? 'এরর লগ' : 'Error Logs',
        desc: isBn ? '৪০১/৪০৩ অনুমোদন ও ৪০০ ভ্যালিডেশন ব্যর্থতা' : 'Unauthorized 401/403 & validation 400 rejections',
        icon: AlertTriangle,
        metric: `${apiErrorLogs.length} ${isBn ? 'টি এরর' : 'errors'}`,
      },
      {
        id: 'integration_sync_logs',
        title: isBn ? 'সিঙ্ক লগ' : 'Sync Logs',
        desc: isBn ? 'ব্যাচ সিঙ্ক রান, রিট্রাই ও রেকর্ড অডিট' : 'Run real sync checks, view failures & retry',
        icon: RefreshCw,
        metric: `${integrationSyncLogs.length} ${isBn ? 'টি সিঙ্ক' : 'runs'}`,
      },
      {
        id: 'api_docs',
        title: isBn ? 'API ডকুমেন্টেশন' : 'API Docs',
        desc: isBn ? 'অথেনটিকেশন, এন্ডপয়েন্ট ও পেলোড উদাহরণ' : 'REST specs, cURL examples & webhook schemas',
        icon: BookOpen,
        metric: 'v1.0',
      },
    ];

    return (
      <div className="space-y-6">
        <div className="p-5 sm:p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <LayoutDashboard className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'API ও ইন্টিগ্রেশন ওভারভিউ' : 'API & Integrations Overview'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'কুরিয়ার, পেমেন্ট গেটওয়ে, ওয়েবহুক, API টোকেন এবং এক্সটার্নাল সিঙ্ক অবস্থার সার্বিক চিত্র'
                : 'Centralized status of connected external services, active Bearer tokens, webhooks, and API telemetry'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onRefreshApiLogs?.()}
              className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>{isBn ? 'লগ রিফ্রেশ' : 'Refresh Telemetry'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('integration_connections')}
              className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plug className="w-3.5 h-3.5" />
              <span>{isBn ? 'কানেকশন পরিচালনা' : 'Manage Connections'}</span>
            </button>
          </div>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[11px] font-semibold text-[var(--admin-text-muted)]">
              {isBn ? 'সক্রিয় কানেকশন' : 'Connected Services'}
            </div>
            <div className="text-2xl font-bold text-[var(--admin-text)] font-mono mt-1 tabular-nums">
              {totalConnectionsCount}
            </div>
            <div className="text-[11px] text-emerald-500 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isBn ? 'বৈধ ক্রেডেনশিয়ালসহ' : 'With configured credentials'}</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[11px] font-semibold text-[var(--admin-text-muted)]">
              {isBn ? 'সক্রিয় API টোকেন' : 'Active API Tokens'}
            </div>
            <div className="text-2xl font-bold text-[#2563EB] font-mono mt-1 tabular-nums">
              {activeTokensCount}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
              {isBn ? `মোট ${apiTokens.length} টি ইস্যুকৃত` : `${apiTokens.length} total issued`}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[11px] font-semibold text-[var(--admin-text-muted)]">
              {isBn ? 'API রিকোয়েস্ট' : 'API Requests'}
            </div>
            <div className="text-2xl font-bold text-[var(--admin-text)] font-mono mt-1 tabular-nums">
              {apiRequestLogs.length}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
              {isBn ? 'সার্ভার রিকোয়েস্ট লগ' : 'Recorded inbound calls'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[11px] font-semibold text-[var(--admin-text-muted)]">
              {isBn ? 'API ত্রুটি' : 'API Errors'}
            </div>
            <div className={`text-2xl font-bold font-mono mt-1 tabular-nums ${apiErrorLogs.length > 0 ? 'text-rose-500' : 'text-[var(--admin-text)]'}`}>
              {apiErrorLogs.length}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
              {isBn ? '৪০১/৪০৩ ও ভ্যালিডেশন এরর' : '401/403 & validation errors'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[11px] font-semibold text-[var(--admin-text-muted)]">
              {isBn ? 'ব্যর্থ সিঙ্ক' : 'Failed Syncs'}
            </div>
            <div className={`text-2xl font-bold font-mono mt-1 tabular-nums ${failedSyncsCount > 0 ? 'text-amber-500' : 'text-[var(--admin-text)]'}`}>
              {failedSyncsCount}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
              {isBn ? `মোট ${integrationSyncLogs.length} সিঙ্ক রান` : `${integrationSyncLogs.length} total sync runs`}
            </div>
          </div>
        </div>

        {/* Navigation Modules Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {quickNavCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onNavigate(card.id)}
                className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[#2563EB]/60 hover:bg-[var(--admin-soft-bg)] text-left transition-all flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="p-2 rounded-xl bg-[#2563EB]/10 text-[#2563EB]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px] font-mono font-semibold text-[var(--admin-text-muted)]">
                    {card.metric}
                  </span>
                </div>
                <div>
                  <div className="text-sm font-bold text-[var(--admin-text)]">{card.title}</div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 leading-relaxed">{card.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Recent Sync & Request Snapshot */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#2563EB]" />
                <span>{isBn ? 'সাম্প্রতিক API রিকোয়েস্ট' : 'Recent API Requests'}</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('api_request_logs')}
                className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                {isBn ? 'সব দেখুন' : 'View All'}
              </button>
            </div>
            {apiRequestLogs.length === 0 ? (
              <p className="text-xs text-[var(--admin-text-muted)] py-4 text-center">
                {isBn ? 'এখনো কোনো API রিকোয়েস্ট রেকর্ড হয়নি।' : 'No API requests recorded yet.'}
              </p>
            ) : (
              <div className="space-y-2">
                {apiRequestLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 font-mono truncate text-[var(--admin-text)]">
                      <span className="text-[#2563EB] font-bold mr-1.5">{log.method}</span>
                      {log.endpoint}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0 ${
                        log.statusCode >= 200 && log.statusCode < 300
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-rose-500/15 text-rose-500'
                      }`}
                    >
                      {log.statusCode}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#2563EB]" />
                <span>{isBn ? 'সাম্প্রতিক সিঙ্ক রান' : 'Recent Integration Syncs'}</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('integration_sync_logs')}
                className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                {isBn ? 'সব দেখুন' : 'View All'}
              </button>
            </div>
            {integrationSyncLogs.length === 0 ? (
              <p className="text-xs text-[var(--admin-text-muted)] py-4 text-center">
                {isBn ? 'এখনো কোনো সিঙ্ক লগ তৈরি হয়নি।' : 'No integration sync logs yet.'}
              </p>
            ) : (
              <div className="space-y-2">
                {integrationSyncLogs.slice(0, 5).map((sync) => (
                  <div
                    key={sync.id}
                    className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--admin-text)] truncate">{sync.integrationName}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] truncate">{sync.syncType}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                        sync.status === 'Success'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : sync.status === 'Failed'
                          ? 'bg-rose-500/15 text-rose-500'
                          : 'bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {sync.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 2. API & Integrations — Connections
  if (pageId === 'integration_connections' || pageId === 'connections') {
    return (
      <IntegrationConnectionsView
        couriers={couriers}
        paymentConfig={paymentConfig}
        websiteNotificationSettings={websiteNotificationSettings}
        config={config}
        pixels={pixels}
        marketingChannels={marketingChannels}
        externalConnections={externalConnections}
        apiTokens={apiTokens}
        integrationSyncLogs={integrationSyncLogs}
        onSaveCourier={onSaveCourier}
        onSavePaymentConfig={onSavePaymentConfig}
        onSaveWebsiteNotificationSettings={onSaveWebsiteNotificationSettings}
        onSaveConfig={onSaveConfig}
        onSavePixel={onSavePixel}
        onSaveExternalConnections={onSaveExternalConnections}
        onSaveIntegrationSyncLogs={onSaveIntegrationSyncLogs}
        onRefreshApiLogs={onRefreshApiLogs}
        onNavigate={onNavigate}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 3. API & Integrations — API Tokens
  if (pageId === 'api_key_management' || pageId === 'api_tokens') {
    const allScopes: ExternalApiToken['scopes'] = [
      'products:read',
      'orders:read',
      'orders:write',
      'inventory:read',
    ];

    const toggleScope = (scope: ExternalApiToken['scopes'][number]) => {
      setSelectedScopes((prev) =>
        prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
      );
    };

    const handleCreateToken = (e: React.FormEvent) => {
      e.preventDefault();
      if (!tokenName.trim()) {
        onNotify?.('error', isBn ? 'অনুগ্রহ করে টোকেনের নাম লিখুন।' : 'Please provide a token name.');
        return;
      }
      const rawToken =
        'alv_live_' +
        Math.random().toString(36).slice(2, 10) +
        Math.random().toString(36).slice(2, 10);
      const nextToken: ExternalApiToken = {
        id: 'tok-' + Date.now(),
        name: tokenName.trim(),
        token: rawToken,
        scopes: selectedScopes.length > 0 ? selectedScopes : ['products:read'],
        status: 'Active',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      onSaveApiTokens?.([nextToken, ...apiTokens]);
      setTokenName('');
      onNotify?.('success', isBn ? 'নতুন Bearer API টোকেন তৈরি হয়েছে।' : 'Bearer API token generated.');
    };

    const handleToggleTokenStatus = (tok: ExternalApiToken) => {
      const nextStatus: 'Active' | 'Revoked' = tok.status === 'Active' ? 'Revoked' : 'Active';
      const next = apiTokens.map((t) => (t.id === tok.id ? { ...t, status: nextStatus } : t));
      onSaveApiTokens?.(next);
      onNotify?.(
        nextStatus === 'Revoked' ? 'warning' : 'info',
        isBn
          ? `টোকেন "${tok.name}" এখন ${nextStatus}।`
          : `Token "${tok.name}" marked ${nextStatus}.`
      );
    };

    const handleCopy = (id: string, val: string) => {
      navigator.clipboard?.writeText(val);
      setCopiedTokenId(id);
      onNotify?.('info', isBn ? 'API টোকেন ক্লিপবোর্ডে কপি হয়েছে।' : 'API token copied to clipboard.');
      setTimeout(() => setCopiedTokenId(null), 2000);
    };

    return (
      <div className="space-y-6">
        <div className="p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Key className="w-5 h-5 text-[#2563EB]" />
                <span>
                  {isBn
                    ? 'এক্সটার্নাল Bearer / API-Key টোকেন জেনারেটর'
                    : 'External Website Bearer / API-Key Token Generator'}
                </span>
              </h3>
              <p className="text-xs text-[var(--admin-text-muted)] mt-1">
                {isBn
                  ? 'বহিরাগত ওয়েবসাইট, ওয়ার্ডপ্রেস/উকমার্স বা মোবাইল অ্যাপ থেকে প্রোডাক্ট ও অর্ডার সিঙ্ক করার জন্য নিরাপদ টোকেন তৈরি করুন'
                  : 'Issue scoped Bearer / x-api-key tokens to sync live products and push orders from external storefronts'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('api_docs')}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>{isBn ? 'API ডকুমেন্টেশন' : 'View API Docs'}</span>
            </button>
          </div>

          <form onSubmit={handleCreateToken} className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <input
              type="text"
              value={tokenName}
              onChange={(e) => setTokenName(e.target.value)}
              placeholder={isBn ? 'টোকেনের নাম (যেমন: Public Storefront)' : 'Token label (e.g. Main Storefront)'}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              {allScopes.map((sc) => (
                <label key={sc} className="flex items-center gap-1 text-[11px] text-[var(--admin-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedScopes.includes(sc)}
                    onChange={() => toggleScope(sc)}
                    className="accent-[#2563EB]"
                  />
                  <span className="font-mono">{sc}</span>
                </label>
              ))}
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white keep-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'টোকেন তৈরি করুন' : 'Generate Bearer Token'}</span>
            </button>
          </form>

          {apiTokens.length === 0 ? (
            <div className="p-6 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'এখনো কোনো API টোকেন তৈরি হয়নি।' : 'No API tokens issued yet.'}
            </div>
          ) : (
            <div className="space-y-2">
              {apiTokens.map((tok) => (
                <div
                  key={tok.id}
                  className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--admin-text)]">{tok.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          tok.status === 'Active'
                            ? 'bg-emerald-500/20 text-emerald-500'
                            : 'bg-rose-500/20 text-rose-500'
                        }`}
                      >
                        {tok.status}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--admin-text-muted)]">{tok.createdAt}</span>
                    </div>
                    <div className="font-mono text-[11px] text-[#2563EB] break-all">{tok.token}</div>
                    <div className="flex flex-wrap gap-1">
                      {tok.scopes.map((sc) => (
                        <span key={sc} className="px-1.5 py-0.5 rounded bg-[var(--admin-surface-alt)] text-[10px] font-mono text-[var(--admin-text)]">
                          {sc}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(tok.id, tok.token)}
                      className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] flex items-center gap-1 cursor-pointer"
                    >
                      {copiedTokenId === tok.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedTokenId === tok.id ? (isBn ? 'কপি হয়েছে' : 'Copied') : isBn ? 'কপি' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleTokenStatus(tok)}
                      className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] flex items-center gap-1 cursor-pointer"
                    >
                      {tok.status === 'Active' ? (
                        <>
                          <ShieldOff className="w-3.5 h-3.5 text-rose-500" />
                          <span>{isBn ? 'বাতিল করুন' : 'Revoke'}</span>
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{isBn ? 'সক্রিয় করুন' : 'Reactivate'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. API & Integrations — Endpoints
  if (pageId === 'api_configuration' || pageId === 'endpoints') {
    const handleAddConnection = (e: React.FormEvent) => {
      e.preventDefault();
      if (!connName.trim() || !connUrl.trim()) return;
      const nextConn: ExternalConnectionConfig = {
        id: 'conn-' + Date.now(),
        name: connName.trim(),
        platform: connPlatform,
        baseUrl: connUrl.trim(),
        apiKey: connApiKey.trim() || apiTokens.find((t) => t.status === 'Active')?.token || 'alv_key_pending',
        status: 'Connected',
        lastSyncAt: new Date().toISOString(),
      };
      onSaveExternalConnections?.([nextConn, ...externalConnections]);
      setConnName('');
      setConnApiKey('');
      onNotify?.('success', isBn ? 'এক্সটার্নাল এন্ডপয়েন্ট যুক্ত হয়েছে' : `Connected storefront "${nextConn.name}"`);
    };

    const handleRunIncomingOrderTest = async () => {
      const activeTok = apiTokens.find((t) => t.status === 'Active' && t.scopes.includes('orders:write'))
        || apiTokens.find((t) => t.status === 'Active');
      if (!activeTok) {
        onNotify?.('warning', isBn ? 'প্রথমে একটি সক্রিয় Bearer টোকেন তৈরি করুন' : 'Generate an active Bearer token first');
        return;
      }
      setApiTesterLoading(true);
      setApiTesterResult(null);
      try {
        const sampleProd = products[0];
        const res = await fetch('/api/external/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': activeTok.token,
          },
          body: JSON.stringify({
            customer: 'API Integration Test Buyer',
            phone: '01799001122',
            address: 'Banani, Dhaka',
            source: 'Website',
            items: [
              {
                productId: sampleProd?.id || 1,
                name: sampleProd?.name || 'Boutique Test Dress',
                price: sampleProd?.price || 1850,
                qty: 1,
              },
            ],
          }),
        });
        const data = await res.json();
        setApiTesterResult(JSON.stringify(data, null, 2));
        await onRefreshApiLogs?.();
        onNotify?.(res.ok ? 'success' : 'error', res.ok ? 'Incoming Order API test succeeded (201 Created)' : data.error || 'API test returned error');
      } catch (err: any) {
        setApiTesterResult(String(err?.message || err));
      } finally {
        setApiTesterLoading(false);
      }
    };

    return (
      <div className="space-y-6">
        <div className="p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Link2 className="w-5 h-5 text-[#2563EB]" />
                <span>{isBn ? 'এক্সটার্নাল API এন্ডপয়েন্ট ও স্টোরফ্রন্ট' : 'External API Endpoints & Connected Storefronts'}</span>
              </h3>
              <p className="text-xs text-[var(--admin-text-muted)] mt-1">
                {isBn
                  ? 'কানেক্টেড স্টোরফ্রন্ট পরিচালনা এবং লাইভ অর্ডার ইনজেশন এন্ডপয়েন্ট পরীক্ষা করুন'
                  : 'Register external storefront endpoints and run live tests against /api/external/* REST endpoints'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('api_key_management')}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] flex items-center gap-1.5 cursor-pointer"
              >
                <Key className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{isBn ? 'টোকেন' : 'API Tokens'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('api_docs')}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{isBn ? 'ডকুমেন্টেশন' : 'API Docs'}</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleAddConnection} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
            <input
              value={connName}
              onChange={(e) => setConnName(e.target.value)}
              placeholder={isBn ? 'কানেকশনের নাম *' : 'Storefront Label *'}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <select
              value={connPlatform}
              onChange={(e) => setConnPlatform(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="Laravel Storefront / API">Laravel Storefront / API</option>
              <option value="Laravel Sanctum Webhook">Laravel Sanctum Webhook</option>
              <option value="Next.js Storefront">Next.js Storefront</option>
              <option value="Mobile App (iOS/Android)">Mobile App (iOS/Android)</option>
            </select>
            <input
              value={connUrl}
              onChange={(e) => setConnUrl(e.target.value)}
              placeholder="https://store.example.com"
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white keep-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'এন্ডপয়েন্ট যোগ' : 'Add Endpoint'}</span>
            </button>
          </form>

          {externalConnections.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {externalConnections.map((conn) => (
                <div key={conn.id} className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold text-[var(--admin-text)] truncate">{conn.name}</div>
                    <div className="text-[11px] font-mono text-[var(--admin-text-muted)] truncate">{conn.platform} · {conn.baseUrl}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveExternalConnections?.(
                          externalConnections.map((c) =>
                            c.id === conn.id ? { ...c, status: c.status === 'Connected' ? 'Paused' : 'Connected' } : c
                          )
                        )
                      }
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                        conn.status === 'Connected' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-500/20 text-amber-500'
                      }`}
                    >
                      {conn.status}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveExternalConnections?.(externalConnections.filter((c) => c.id !== conn.id))}
                      className="p-1 rounded text-rose-500 hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Live Integration Documentation & Incoming Order Simulator */}
          <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-500" />
                <span>{isBn ? 'লাইভ এক্সটার্নাল এপিআই এন্ডপয়েন্ট ও টেস্টার' : 'External REST Endpoints & Live Order Ingestion Tester'}</span>
              </div>
              <button
                type="button"
                disabled={apiTesterLoading}
                onClick={handleRunIncomingOrderTest}
                className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white keep-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{apiTesterLoading ? '...' : isBn ? 'টেস্ট অর্ডার পাঠান' : 'Send Test Order (POST /api/external/orders)'}</span>
              </button>
            </div>
            <pre className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] font-mono text-[var(--admin-soft-text)] overflow-x-auto">
{`GET /api/external/products
Authorization: Bearer ${apiTokens.find((t) => t.status === 'Active')?.token || 'YOUR_BEARER_TOKEN'}  (or x-api-key header)

GET /api/external/orders
Authorization: Bearer ${apiTokens.find((t) => t.status === 'Active')?.token || 'YOUR_BEARER_TOKEN'}

POST /api/external/orders
x-api-key: ${apiTokens.find((t) => t.status === 'Active')?.token || 'YOUR_BEARER_TOKEN'}
Content-Type: application/json
{"customer":"Customer Name","phone":"017XXXXXXXX","address":"Dhaka","items":[{"productId":1,"qty":1}]}`}
            </pre>
            {apiTesterResult && (
              <pre className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-emerald-500/30 text-[11px] font-mono text-emerald-500 overflow-x-auto max-h-48">
                {apiTesterResult}
              </pre>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 5. API & Integrations — Webhooks
  if (pageId === 'webhooks' || pageId === 'apiWebhooks') {
    const handleAddWebhook = (e: React.FormEvent) => {
      e.preventDefault();
      if (!webhookName.trim() || !webhookUrl.trim()) {
        onNotify?.('error', isBn ? 'ওয়েবহুক নাম এবং URL দিন।' : 'Provide webhook name and URL.');
        return;
      }
      const nextWebhook: ApiWebhook = {
        id: Date.now(),
        name: webhookName.trim(),
        service: webhookService,
        endpointUrl: webhookUrl.trim(),
        apiKeyOrSecret: webhookSecret.trim() || 'whsec_' + Math.random().toString(36).slice(2, 12),
        status: 'Connected',
        lastTriggered: 'Never',
      };
      onSaveWebhooks?.([nextWebhook, ...webhooks]);
      setWebhookName('');
      setWebhookUrl('');
      setWebhookSecret('');
      onNotify?.('success', isBn ? 'নতুন ওয়েবহুক যুক্ত হয়েছে।' : `Webhook "${nextWebhook.name}" registered.`);
    };

    return (
      <div className="space-y-6">
        <div className="p-5 sm:p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Webhook className="w-5 h-5 text-[#2563EB]" />
                <span>{isBn ? 'ওয়েবহুকস ও ইভেন্ট কলব্যাক' : 'Webhooks & Event Callbacks'}</span>
              </h3>
              <p className="text-xs text-[var(--admin-text-muted)] mt-1">
                {isBn
                  ? 'কুরিয়ার ডেলিভারি স্ট্যাটাস আপডেট ও বহিরাগত সিস্টেম ওয়েবহুক কনফিগার করুন'
                  : 'Manage outbound webhook targets and copy your live inbound courier webhook endpoint'}
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px] font-mono text-[var(--admin-text)]">
              POST /api/webhooks/courier
            </div>
          </div>

          {onSaveWebhooks && (
            <form onSubmit={handleAddWebhook} className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
              <input
                value={webhookName}
                onChange={(e) => setWebhookName(e.target.value)}
                placeholder={isBn ? 'ওয়েবহুক নাম *' : 'Webhook label *'}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
              <select
                value={webhookService}
                onChange={(e) => setWebhookService(e.target.value as ApiWebhook['service'])}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value="Steadfast Courier API">Steadfast Courier API</option>
                <option value="Pathao Logistics API">Pathao Logistics API</option>
                <option value="bKash Merchant Webhook">bKash Merchant Webhook</option>
                <option value="SMS Gateway API">SMS Gateway API</option>
              </select>
              <input
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://..."
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
              <input
                type="password"
                value={webhookSecret}
                onChange={(e) => setWebhookSecret(e.target.value)}
                placeholder={isBn ? 'সিক্রেট (ঐচ্ছিক)' : 'Secret (optional)'}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white keep-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isBn ? 'যোগ করুন' : 'Add Webhook'}</span>
              </button>
            </form>
          )}
        </div>

        <SecuritySystemView
          approvals={approvals}
          auditLogs={auditLogs}
          webhooks={webhooks}
          documents={documents}
          config={config}
          onUpdateApproval={onUpdateApproval}
          onDeleteDocument={onDeleteDocument}
          initialTab="apiWebhooks"
          lang={lang}
        />
      </div>
    );
  }

  // 8. API & Integrations — Sync Logs
  if (pageId === 'integration_sync_logs' || pageId === 'sync_logs') {
    return (
      <IntegrationSyncLogsView
        syncLogs={integrationSyncLogs}
        orders={orders}
        apiTokens={apiTokens}
        onSaveSyncLogs={(next) => onSaveIntegrationSyncLogs?.(next)}
        onRefreshApiLogs={onRefreshApiLogs}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 9. API & Integrations — API Docs
  if (pageId === 'api_docs' || pageId === 'developer_documentation') {
    return (
      <ApiDocsView
        apiTokens={apiTokens}
        onNavigate={onNavigate}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 10. Settings — System Information & Health (Admin / Super Admin gated)
  if (pageId === 'system_health') {
    return (
      <SystemSettingsView
        config={config}
        products={products}
        orders={orders}
        stores={stores}
        merchants={merchants}
        staff={staff}
        approvals={approvals}
        auditLogs={auditLogs}
        webhooks={webhooks}
        documents={documents}
        apiErrorLogs={apiErrorLogs}
        integrationSyncLogs={integrationSyncLogs}
        userRole={userRole}
        lang={lang}
        onUpdateApproval={onUpdateApproval}
        onDeleteDocument={onDeleteDocument}
        onRefreshApiLogs={onRefreshApiLogs}
        onNavigate={onNavigate}
      />
    );
  }

  // API Request Logs (§20)
  if (pageId === 'api_request_logs') {
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Terminal className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'এপিআই রিকোয়েস্ট লগ' : 'External API Request Logs'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'বহিরাগত ওয়েবসাইট, প্রোডাক্ট ফিড ও অর্ডার ইনজেশন কলের লাইভ রেকর্ড'
                : 'Real-time log of inbound Bearer / x-api-key calls to /api/external/* and webhooks'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRefreshApiLogs?.()}
            className="px-3.5 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isBn ? 'রিফ্রেশ করুন' : 'Refresh Logs'}</span>
          </button>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold text-[var(--admin-text-muted)]">
              <tr>
                <th className="p-3">{isBn ? 'সময়' : 'Timestamp'}</th>
                <th className="p-3">{isBn ? 'মেথড ও এন্ডপয়েন্ট' : 'Method & Endpoint'}</th>
                <th className="p-3">{isBn ? 'টোকেন' : 'Token'}</th>
                <th className="p-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="p-3">{isBn ? 'সারাংশ' : 'Summary'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {apiRequestLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'এখনো কোনো API রিকোয়েস্ট রেকর্ড হয়নি।' : 'No API request logs recorded yet.'}
                  </td>
                </tr>
              ) : (
                apiRequestLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3 font-mono text-[11px] text-[var(--admin-text-muted)]">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="p-3 font-mono font-bold text-[var(--admin-text)]">
                      <span className="text-[#2563EB] mr-1.5">{log.method}</span>
                      {log.endpoint}
                    </td>
                    <td className="p-3 text-[var(--admin-text-muted)]">{log.tokenName || log.ipAddress || 'Anonymous'}</td>
                    <td className="p-3 font-mono">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          log.statusCode >= 200 && log.statusCode < 300
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {log.statusCode}
                      </span>
                    </td>
                    <td className="p-3 text-[var(--admin-text)]">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // API Error Logs (§20)
  if (pageId === 'api_error_logs') {
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
              <span>{isBn ? 'এপিআই এরর ও অ্যাক্সেস রিজেকশন লগ' : 'External API Error Logs'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? '৪০১/৪০৩ টোকেন ত্রুটি এবং ৪০০ ভ্যালিডেশন ব্যর্থতার ইতিহাস'
                : 'Audit trail of 401/403 unauthorized requests and 400 payload rejections'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRefreshApiLogs?.()}
            className="px-3.5 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isBn ? 'রিফ্রেশ করুন' : 'Refresh Errors'}</span>
          </button>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold text-[var(--admin-text-muted)]">
              <tr>
                <th className="p-3">{isBn ? 'সময়' : 'Timestamp'}</th>
                <th className="p-3">{isBn ? 'এন্ডপয়েন্ট' : 'Endpoint'}</th>
                <th className="p-3">{isBn ? 'কোড' : 'Status'}</th>
                <th className="p-3">{isBn ? 'উৎস' : 'Source'}</th>
                <th className="p-3">{isBn ? 'ত্রুটির বিবরণ' : 'Error Message'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {apiErrorLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'কোনো API এরর রেকর্ড পাওয়া যায়নি।' : 'No API error logs recorded.'}
                  </td>
                </tr>
              ) : (
                apiErrorLogs.map((err) => (
                  <tr key={err.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3 font-mono text-[11px] text-[var(--admin-text-muted)]">
                      {new Date(err.timestamp).toLocaleString()}
                    </td>
                    <td className="p-3 font-mono font-bold text-[var(--admin-text)]">{err.endpoint}</td>
                    <td className="p-3 font-mono">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300">
                        {err.statusCode}
                      </span>
                    </td>
                    <td className="p-3 text-[var(--admin-text-muted)]">{err.source || 'Unknown'}</td>
                    <td className="p-3 text-rose-300 font-medium">{err.error}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Activity Audit Logs
  if (pageId === 'activity_audit_logs') {
    return (
      <SecuritySystemView
        approvals={approvals}
        auditLogs={auditLogs}
        webhooks={webhooks}
        documents={documents}
        config={config}
        onUpdateApproval={onUpdateApproval}
        onDeleteDocument={onDeleteDocument}
        initialTab="auditLogs"
        lang={lang}
      />
    );
  }

  // 7. Settings — Invoice & Print Preferences
  if (pageId === 'invoice_print_settings') {
    return (
      <InvoicePrintSettingsView
        config={config}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'invoice')}
      />
    );
  }

  // Default & General / Business Profile / Theme / Store Branch Settings
  const handleAddBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim()) return;
    const newStore: Store = {
      id: 'store-' + Date.now(),
      name: branchName.trim(),
      code: branchCode.trim().toUpperCase() || 'BR-' + Math.floor(10 + Math.random() * 89),
      type: branchType,
      phone: branchPhone.trim(),
      address: branchAddress.trim(),
      currency: 'BDT',
      isDefault: stores.length === 0,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onSaveStores?.([...stores, newStore]);
    setBranchName('');
    setBranchCode('');
    setBranchPhone('');
    setBranchAddress('');
    onNotify?.('success', isBn ? 'নতুন শাখা যোগ করা হয়েছে' : `Added branch "${newStore.name}"`);
  };

  const handleSetDefaultStore = (id: string) => {
    const next = stores.map((s) => ({ ...s, isDefault: s.id === id }));
    onSaveStores?.(next);
    onNotify?.('info', isBn ? 'ডিফল্ট ব্রাঞ্চ আপডেট হয়েছে' : 'Default branch updated');
  };

  const handleApplyThemePreset = (preset: typeof THEME_PRESETS[number]) => {
    onSaveThemeSettings?.({
      themeId: preset.id,
      adminThemeMode: preset.id,
      brandName: brandNameInput.trim() || "ALVINA Women's Collection",
      primaryAccent: preset.primaryAccent,
      surfaceBg: preset.surfaceBg,
      sidebarBg: preset.sidebarBg,
      headerBg: preset.headerBg,
      isLight: preset.isLight,
    });
  };

  const handleUpdateStoreColor = (id: string, accent: string) => {
    const next = stores.map((s) =>
      s.id === id
        ? {
            ...s,
            brandColors: {
              primaryAccent: accent,
              surfaceBg: s.brandColors?.surfaceBg || '#FFFFFF',
              sidebarBg: s.brandColors?.sidebarBg || '#F8FAFC',
              headerBg: s.brandColors?.headerBg || '#FFFFFF',
              isLight: s.brandColors?.isLight ?? true,
            },
          }
        : s
    );
    onSaveStores?.(next);
    onNotify?.('info', isBn ? 'স্টোর ব্র্যান্ড কালার আপডেট হয়েছে (শুধুমাত্র এই স্টোর)' : 'Store-isolated accent color updated');
  };

  const handleResetStoreColors = (id: string) => {
    const next = stores.map((s) => (s.id === id ? { ...s, brandColors: undefined } : s));
    onSaveStores?.(next);
    onNotify?.('info', isBn ? 'স্টোর কালার ডিফল্টে রিসেট হয়েছে' : 'Store colors reset to global theme');
  };

  const handleDeleteBranch = (id: string) => {
    if (stores.length <= 1) return;
    onSaveStores?.(stores.filter((s) => s.id !== id));
    onNotify?.('info', isBn ? 'ব্রাঞ্চ মুছে ফেলা হয়েছে' : 'Branch removed');
  };

  const handleSidebarModeChange = (mode: SidebarMode) => {
    setSidebarModePref(mode);
    try {
      localStorage.setItem('alvina_sidebar_mode', mode);
      if (mode === 'always-expanded') {
        localStorage.setItem('alvina_sidebar_pinned', 'true');
      } else if (mode === 'compact' || mode === 'auto-hide') {
        localStorage.setItem('alvina_sidebar_pinned', 'false');
      }
      window.dispatchEvent(new CustomEvent('alvina:sidebar-prefs-changed'));
    } catch {}
    onNotify?.('success', isBn ? 'সাইডবার মোড সংরক্ষিত হয়েছে' : `Sidebar mode updated to ${mode}`);
  };

  return (
    <div className="space-y-6">
      {/* Store & Branch Manager (With Multi-Store Isolated Brand Colors §21) */}
      <div className="p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
        <div>
          <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'মাল্টি-ব্রাঞ্চ শোরুম ও আইসোলেটেড স্টোর থিম' : 'Store & Branch Manager (Isolated Per-Store Branding)'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'প্রতিটি শোরুম/ব্রাঞ্চের আলাদা অ্যাকসেন্ট কালার সেট করুন — এক স্টোরের পরিবর্তন অন্য স্টোরকে প্রভাবিত করবে না'
              : 'Configure physical showrooms, online outlets, and store-isolated accent colors that never overwrite other branches'}
          </p>
        </div>

        <form onSubmit={handleAddBranch} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
          <input
            type="text"
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
            placeholder={isBn ? 'ব্রাঞ্চের নাম *' : 'Branch Name *'}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          />
          <input
            type="text"
            value={branchCode}
            onChange={(e) => setBranchCode(e.target.value)}
            placeholder={isBn ? 'কোড (যেমন: DHK-01)' : 'Code (e.g. DHK-01)'}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
          />
          <select
            value={branchType}
            onChange={(e) => setBranchType(e.target.value as Store['type'])}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          >
            <option value="Showroom">Showroom</option>
            <option value="Online Boutique">Online Boutique</option>
            <option value="FB Page Store">FB Page Store</option>
            <option value="Warehouse Outlet">Warehouse Outlet</option>
          </select>
          <input
            type="text"
            value={branchAddress}
            onChange={(e) => setBranchAddress(e.target.value)}
            placeholder={isBn ? 'ঠিকানা / ফোন' : 'Address / Phone'}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'ব্রাঞ্চ যোগ' : 'Add Branch'}</span>
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {stores.map((s) => (
            <div
              key={s.id}
              className={`p-3.5 rounded-xl border text-xs space-y-2.5 ${
                s.isDefault
                  ? 'bg-[var(--admin-surface)] border-[#2563EB]/60'
                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                    <span>{s.name}</span>
                    <span className="text-[10px] font-mono text-[#2563EB]">({s.code})</span>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                    {s.type} {s.address ? `• ${s.address}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSetDefaultStore(s.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                      s.isDefault
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-[var(--admin-surface)] text-[var(--admin-text)]'
                    }`}
                  >
                    <Star className="w-3 h-3" />
                    <span>{s.isDefault ? (isBn ? 'ডিফল্ট' : 'Default') : isBn ? 'সেট' : 'Default'}</span>
                  </button>
                  {!s.isDefault && stores.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteBranch(s.id)}
                      className="p-1 rounded-lg text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                      title="Delete Branch"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--admin-border)] flex items-center justify-between gap-2 text-[11px]">
                <label className="flex items-center gap-1.5 text-[var(--admin-text-muted)] cursor-pointer">
                  <span>{isBn ? 'স্টোর কালার:' : 'Accent:'}</span>
                  <input
                    type="color"
                    value={s.brandColors?.primaryAccent || '#2563EB'}
                    onChange={(e) => handleUpdateStoreColor(s.id, e.target.value)}
                    className="w-6 h-5 rounded border border-[var(--admin-border)] bg-transparent cursor-pointer"
                  />
                </label>
                {s.brandColors?.primaryAccent && (
                  <button
                    type="button"
                    onClick={() => handleResetStoreColors(s.id)}
                    className="text-[10px] text-[#2563EB] hover:underline cursor-pointer"
                  >
                    {isBn ? 'রিসেট' : 'Reset'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dashboard Theme, Brand Title & Sidebar Behavior Settings */}
      <div className="p-6 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Palette className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'ড্যাশবোর্ড থিম, ব্র্যান্ড ও সাইডবার সেটিংস' : 'Dashboard Theme, Brand & Sidebar Behavior'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn
                ? 'সিস্টেম কালার অথবা হোয়াইট থিম বেছে নিন এবং সাইডবার আচরণ নির্ধারণ করুন'
                : 'Choose System Color or Light White Admin theme, ERP brand title, and Sidebar navigation behavior'}
            </p>
          </div>
          <input
            type="text"
            value={brandNameInput}
            onChange={(e) => setBrandNameInput(e.target.value)}
            placeholder="ALVINA"
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs outline-none w-full sm:w-64"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {THEME_PRESETS.map((preset) => {
            const currentMode =
              themeSettings?.adminThemeMode === 'white' || themeSettings?.themeId === 'white'
                ? 'white'
                : 'system';
            const active = currentMode === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyThemePreset(preset)}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#F472B6] bg-[#FDF2F8]'
                    : 'border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:border-[#F9A8D4]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-5 h-5 rounded-full border border-[var(--admin-border)]"
                      style={{ backgroundColor: preset.primaryAccent }}
                    />
                    <span
                      className="w-5 h-5 rounded-full border border-[var(--admin-border)]"
                      style={{ backgroundColor: preset.surfaceBg }}
                    />
                  </div>
                  {active && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#FBCFE8] text-[#831843] border border-[#F472B6]">
                      {isBn ? 'সক্রিয়' : 'Active'}
                    </span>
                  )}
                </div>
                <div className="text-xs font-bold text-[var(--admin-text)] leading-tight">
                  {isBn ? preset.labelBn : preset.labelEn}
                </div>
                <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                  {isBn ? preset.descBn : preset.descEn}
                </div>
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t border-[var(--admin-border)] space-y-2">
          <div className="text-xs font-bold text-[var(--admin-text)]">
            {isBn ? 'সাইডবার নেভিগেশন মোড' : 'Sidebar Navigation Mode'}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {(
              [
                { id: 'auto-hide', en: 'Auto Hide', bn: 'অটো হাইড' },
                { id: 'always-expanded', en: 'Always Expanded', bn: 'সবসময় খোলা' },
                { id: 'click-to-pin', en: 'Click to Pin', bn: 'ক্লিক টু পিন' },
                { id: 'compact', en: 'Compact Rail', bn: 'কম্প্যাক্ট মোড' },
              ] as { id: SidebarMode; en: string; bn: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSidebarModeChange(opt.id)}
                className={`px-3 py-2 rounded-xl border font-semibold cursor-pointer transition-colors ${
                  sidebarModePref === opt.id
                    ? 'bg-[#2563EB] text-white border-[#2563EB]'
                    : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)] hover:border-[#2563EB]'
                }`}
              >
                {isBn ? opt.bn : opt.en}
              </button>
            ))}
          </div>
        </div>
      </div>

      <SettingsView
        config={config}
        onUpdateCredentials={onUpdateCredentials}
        onExportCSV={onExportCSV}
        onClearAllData={onClearAllData}
        onBackupJSON={onBackupJSON}
        onRestoreJSON={onRestoreJSON}
        onNotify={onNotify}
        lang={lang}
      />
    </div>
  );
};
