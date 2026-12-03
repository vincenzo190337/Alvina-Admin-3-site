/**
 * ALVINA ERP - SETTINGS MODULE ROUTER (EXACT 10 CANONICAL DIRECT SUBMENUS)
 * 1. general_settings        -> GeneralSettingsView
 * 2. settings_website        -> WebsiteSettingsView
 * 3. order_settings          -> OrderSettingsView
 * 4. delivery_settings       -> DeliverySettingsView
 * 5. payment_settings        -> PaymentTaxSettingsView
 * 6. business_profile        -> BusinessInvoiceSettingsView (absorbs invoice_print_settings & documents)
 * 7. notification_settings   -> NotificationSettingsView
 * 8. backup_recovery         -> BackupRecoveryView (Exact 3 tabs, Zero Login Credentials form)
 * 9. authentication_security -> SecuritySettingsView (absorbs Admin Login Credentials + Staff RBAC link)
 * 10. system_health          -> SystemMaintenanceView (absorbs language_region_settings & maintenance_settings)
 */

import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { permissionService } from '../../../services/permissions/permissionsService';
import { DeliverySettingsView } from '../../../views/DeliverySettingsView';
import { SupabaseView } from '../../../views/SupabaseView';
import { GeneralSettingsView } from '../components/GeneralSettingsView';
import { WebsiteSettingsView } from '../components/WebsiteSettingsView';
import { OrderSettingsView } from '../components/OrderSettingsView';
import { PaymentTaxSettingsView } from '../components/PaymentTaxSettingsView';
import {
  BusinessInvoiceSettingsView,
  BusinessInvoiceTab,
} from '../components/BusinessInvoiceSettingsView';
import { NotificationSettingsView } from '../components/NotificationSettingsView';
import { BackupRecoveryView } from '../components/BackupRecoveryView';
import { SecuritySettingsView } from '../components/SecuritySettingsView';
import {
  SystemMaintenanceView,
  SystemMaintTab,
} from '../components/SystemMaintenanceView';
import {
  AdminThemeMode,
  ApiErrorLogEntry,
  ApiRequestLogEntry,
  ApiWebhook,
  ApprovalRequest,
  AuditLogEntry,
  CodSettlement,
  CourierService,
  CrmCustomer,
  DocumentFile,
  ExchangePolicyConfig,
  ExpenseRecord,
  ExternalApiToken,
  ExternalConnectionConfig,
  IntegrationSyncLog,
  Language,
  MarketingChannelConnection,
  Merchant,
  Order,
  PersonalDeliveryMan,
  Product,
  ProductDisplayConfig,
  StaffMember,
  Store,
  SystemConfig,
  ThemeSettings,
  TrackingPixel,
  WebsiteDeliveryConfig,
  WebsiteNotificationSettings,
  WebsitePaymentConfig,
} from '../../../types';

interface SettingsRouterProps {
  pageId: string;
  rawPageId?: string;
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
  staffGrantedPermissions?: string[];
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

export const SettingsRouter: React.FC<SettingsRouterProps> = ({
  pageId,
  rawPageId,
  config,
  products,
  orders,
  stores = [],
  merchants = [],
  staff = [],
  deliveryMen = [],
  customOrderSources = [],
  approvals = [],
  auditLogs = [],
  webhooks = [],
  documents = [],
  apiErrorLogs = [],
  integrationSyncLogs = [],
  paymentConfig,
  deliveryConfig,
  websiteNotificationSettings,
  themeSettings,
  adminThemeMode = 'system',
  userRole = 'Admin',
  userName,
  staffGrantedPermissions,
  onSaveExchangePolicy,
  onSavePaymentConfig,
  onSaveDeliveryConfig,
  onSaveWebsiteNotificationSettings,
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
  onUpdateApproval,
  onDeleteDocument,
  onUpdateDocument,
  onNotify,
  onNavigate,
  lang = 'en',
}) => {
  const actorName = userName || config.user || 'Admin';

  const canAccess = permissionService.hasSettingsPagePermission(
    userRole,
    pageId,
    staffGrantedPermissions
  );

  if (!canAccess) {
    return (
      <div className="max-w-xl mx-auto mt-10 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-6 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-base font-bold text-[var(--admin-text)]">Access Restricted</h2>
        <p className="text-xs text-[var(--admin-text-muted)]">
          Your role ({userRole}) does not have permission to access this Settings section. Request permission under Staff &amp; HR -&gt; Access Control.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const saveConfigWithAudit = (
    nextCfg: SystemConfig,
    summary = 'Updated Settings',
    sectionKey = 'general'
  ) => {
    const now = new Date().toISOString();
    const auditEntry = {
      id: `SET-${Date.now()}`,
      section: sectionKey,
      summary,
      updatedBy: actorName,
      role: userRole,
      timestamp: now,
    };
    const nextHistory = [
      auditEntry,
      ...(nextCfg.settingsAuditHistory || config.settingsAuditHistory || []),
    ].slice(0, 60);
    onSaveConfig({
      ...nextCfg,
      settingsUpdatedAt: now,
      settingsUpdatedBy: `${actorName} (${userRole})`,
      settingsAuditHistory: nextHistory,
    });
  };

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

  // 1. General Settings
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
      />
    );
  }

  // 2. Website Settings
  if (pageId === 'settings_website') {
    return (
      <WebsiteSettingsView
        config={config}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'website')}
        onNotify={onNotify}
        onNavigate={onNavigate}
      />
    );
  }

  // 3. Order Settings
  if (pageId === 'order_settings') {
    return (
      <OrderSettingsView
        config={config}
        customOrderSources={customOrderSources}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'orders')}
        onSaveExchangePolicy={onSaveExchangePolicy}
        onAddOrderSource={onAddOrderSource}
        onRemoveOrderSource={onRemoveOrderSource}
        onNotify={onNotify}
      />
    );
  }

  // 4. Delivery Settings
  if (pageId === 'delivery_settings') {
    return (
      <DeliverySettingsView
        config={config}
        deliveryConfig={deliveryConfig}
        deliveryMen={deliveryMen}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'delivery')}
        onSaveDeliveryConfig={onSaveDeliveryConfig}
        onNotify={onNotify}
        onNavigate={onNavigate}
      />
    );
  }

  // 5. Payment & Tax Settings
  if (pageId === 'payment_settings') {
    return (
      <PaymentTaxSettingsView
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

  // 6. Business & Invoice Settings (handles deep aliases cleanly)
  if (pageId === 'business_profile') {
    let initialTab: BusinessInvoiceTab = 'business';
    if (
      rawPageId === 'invoice_print_settings' ||
      rawPageId === 'invoice_settings' ||
      rawPageId === 'print_settings'
    ) {
      initialTab = rawPageId === 'print_settings' ? 'print' : 'invoice';
    } else if (rawPageId === 'documents' || rawPageId === 'business_documents') {
      initialTab = 'documents';
    }
    return (
      <BusinessInvoiceSettingsView
        config={config}
        stores={stores}
        documents={documents}
        initialTab={initialTab}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'business')}
        onSaveStores={onSaveStores}
        onDeleteDocument={onDeleteDocument}
        onUpdateDocument={onUpdateDocument}
        onNotify={onNotify}
      />
    );
  }

  // 7. Notification Settings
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

  // 8. Backup & Recovery (Exact 3 tabs, ZERO login credentials form)
  if (pageId === 'backup_recovery') {
    return (
      <BackupRecoveryView
        config={config}
        userRole={userRole}
        userName={actorName}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'backup')}
        onNotify={onNotify}
      />
    );
  }

  // 9. Security Settings
  if (pageId === 'authentication_security' || pageId === 'privacy') {
    return (
      <SecuritySettingsView
        config={config}
        auditLogs={auditLogs}
        userRole={userRole}
        userName={actorName}
        lang={lang}
        onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'security')}
        onUpdateCredentials={onUpdateCredentials}
        onForceLogout={onForceLogout}
        onNotify={onNotify}
        onNavigate={onNavigate}
      />
    );
  }

  // 10. System & Maintenance (handles locale / cache / logs / maintenance aliases)
  let initSystemTab: SystemMaintTab = 'system';
  if (
    rawPageId === 'language_region_settings' ||
    rawPageId === 'language_localization' ||
    rawPageId === 'language_region'
  ) {
    initSystemTab = 'locale';
  } else if (
    rawPageId === 'maintenance_settings' ||
    rawPageId === 'maintenance' ||
    rawPageId === 'maintenance_mode'
  ) {
    initSystemTab = 'maintenance';
  } else if (rawPageId === 'cache_settings') {
    initSystemTab = 'cache';
  } else if (rawPageId === 'system_logs' || rawPageId === 'activity_audit_logs') {
    initSystemTab = 'logs';
  }

  return (
    <SystemMaintenanceView
      config={config}
      approvals={approvals}
      auditLogs={auditLogs}
      webhooks={webhooks}
      documents={documents}
      apiErrorLogs={apiErrorLogs}
      integrationSyncLogs={integrationSyncLogs}
      initialTab={initSystemTab}
      userRole={userRole}
      userName={actorName}
      lang={lang}
      onSaveConfig={(next, summary) => saveConfigWithAudit(next, summary, 'system')}
      onChangeLanguage={onChangeLanguage}
      onUpdateApproval={onUpdateApproval}
      onRefreshApiLogs={onRefreshApiLogs}
      onNotify={onNotify}
    />
  );
};
