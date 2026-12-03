import { getSecureJson, postSecureJson } from './backendSyncService';
import type {
  ApiErrorLogEntry,
  ApiGatewaySettings,
  ApiKeyRecord,
  ApiRequestLogEntry,
  ApiWebhook,
  CallbackUrlRecord,
  ConnectionRoutingSettings,
  ExternalApiToken,
  FraudCheckRecord,
  IntegrationConnectionLog,
  IntegrationProviderConnection,
  ManualReviewRecord,
  OrderSecuritySettings,
  OtpVerificationRecord,
  SecurityBlockAllowRule,
  SecurityEventLog,
  SmsBalanceRecord,
  SmsDeliveryLog,
  StoreSyncConfig,
  StoreSyncFailedRecord,
  StoreSyncJob,
  StoreSyncRule,
  TrackingAnalyticsConfig,
  TrackingEventLog,
  WebhookDeliveryLog,
  WebsiteConnectionConfig,
} from '../../types';

export const integrationsApi = {
  // 1. Overview
  getOverview: () => getSecureJson<any>('/api/integrations/overview'),

  // 2. Connections
  getProviders: () =>
    getSecureJson<{
      ok: boolean;
      providers: IntegrationProviderConnection[];
      routingSettings: ConnectionRoutingSettings;
      connectionLogs: IntegrationConnectionLog[];
      smsDeliveryLogs: SmsDeliveryLog[];
      fraudCheckLogs: FraudCheckRecord[];
    }>('/api/integrations/providers'),

  saveProvider: (provider: Partial<IntegrationProviderConnection>, credentials: Record<string, string>) =>
    postSecureJson<{ ok: boolean; provider: IntegrationProviderConnection }>('/api/integrations/providers/save', {
      provider,
      credentials,
    }),

  toggleProvider: (id: string, enabled?: boolean) =>
    postSecureJson<{ ok: boolean; provider: IntegrationProviderConnection }>(`/api/integrations/providers/${encodeURIComponent(id)}/toggle`, {
      enabled,
    }),

  disconnectProvider: (id: string) =>
    postSecureJson<{ ok: boolean; provider: IntegrationProviderConnection }>(`/api/integrations/providers/${encodeURIComponent(id)}/disconnect`, {}),

  testProvider: (id: string, testMobile?: string) =>
    postSecureJson<{ ok: boolean; testResult: any; provider: IntegrationProviderConnection }>(
      `/api/integrations/providers/${encodeURIComponent(id)}/test`,
      { testMobile }
    ),

  testAllProviders: () => postSecureJson<{ ok: boolean; testedCount: number; results: any[] }>('/api/integrations/providers/test-all', {}),

  saveRoutingSettings: (settings: Partial<ConnectionRoutingSettings>) =>
    postSecureJson<{ ok: boolean; routingSettings: ConnectionRoutingSettings }>('/api/integrations/routing-settings', settings),

  sendTestSms: (payload: { mobile: string; message?: string; smsType: string; providerId?: string }) =>
    postSecureJson<{ ok: boolean; log?: SmsDeliveryLog; error?: string; note?: string }>('/api/integrations/sms/test', payload),

  refreshSmsBalance: (providerId: string) =>
    postSecureJson<{ ok: boolean; balance: SmsBalanceRecord; error?: string }>('/api/integrations/sms/balance', { providerId }),

  // 3. Website Connect
  getWebsiteConnect: () => getSecureJson<{ ok: boolean; config: WebsiteConnectionConfig }>('/api/website-connect'),

  saveWebsiteConfig: (patch: Record<string, any>) =>
    postSecureJson<{ ok: boolean; config: WebsiteConnectionConfig }>('/api/website-connect/config', patch),

  websiteAction: (action: 'connect' | 'reconnect' | 'disconnect' | 'verify_auth' | 'rotate_token' | 'refresh_token') =>
    postSecureJson<{ ok: boolean; config: WebsiteConnectionConfig; generatedOnce?: { apiKey?: string; accessToken?: string } }>(
      '/api/website-connect/action',
      { action }
    ),

  runWebsiteDiagnostics: (selectedTests?: string[]) =>
    postSecureJson<{ ok: boolean; diagnostics: any[] }>('/api/website-connect/diagnostics', { selectedTests }),

  // 4. Store Sync
  getStoreSync: () =>
    getSecureJson<{
      ok: boolean;
      config: StoreSyncConfig;
      rules: StoreSyncRule[];
      jobs: StoreSyncJob[];
      failedRecords: StoreSyncFailedRecord[];
    }>('/api/store-sync'),

  saveStoreSyncConfig: (patch: Partial<StoreSyncConfig>) =>
    postSecureJson<{ ok: boolean; config: StoreSyncConfig }>('/api/store-sync/config', patch),

  saveStoreSyncRule: (rule: StoreSyncRule) =>
    postSecureJson<{ ok: boolean; rules: StoreSyncRule[] }>('/api/store-sync/rules', rule),

  runStoreSync: (payload: {
    syncType: string;
    businessSection?: string;
    categoryFilter?: string;
    selectedProductIds?: number[];
    source?: string;
  }) => postSecureJson<{ ok: boolean; job: StoreSyncJob; failedItems: StoreSyncFailedRecord[] }>('/api/store-sync/run', payload),

  retryFailedSync: (payload: { failedIds?: string[]; retryAll?: boolean }) =>
    postSecureJson<{ ok: boolean; retriedCount: number }>('/api/store-sync/retry', payload),

  // 5. Tracking & Analytics
  getTrackingOverview: () =>
    getSecureJson<{
      ok: boolean;
      config: TrackingAnalyticsConfig;
      events: TrackingEventLog[];
      summary: any;
    }>('/api/tracking/overview'),

  saveTrackingConfig: (configPatch: Record<string, any>, secrets: Record<string, string> = {}) =>
    postSecureJson<{ ok: boolean; config: TrackingAnalyticsConfig }>('/api/tracking/config', { configPatch, secrets }),

  sendTrackingTestEvent: (payload: { platform: string; eventName: string; businessSection: string; eventId?: string }) =>
    postSecureJson<{ ok: boolean; event: TrackingEventLog; error?: string }>('/api/tracking/test-event', payload),

  // 6. Order Security
  getOrderSecurity: () =>
    getSecureJson<{
      ok: boolean;
      settings: OrderSecuritySettings;
      fraudCheckRecords: FraudCheckRecord[];
      otpRecords: OtpVerificationRecord[];
      blockAllowRules: SecurityBlockAllowRule[];
      manualReviewQueue: ManualReviewRecord[];
      securityLogs: SecurityEventLog[];
    }>('/api/order-security/state'),

  saveOrderSecuritySettings: (patch: Record<string, any>) =>
    postSecureJson<{ ok: boolean; settings: OrderSecuritySettings }>('/api/order-security/settings', patch),

  runFraudCheck: (payload: { mobile: string; orderId?: number; orderNumber?: string; customerName?: string; providerId?: string }) =>
    postSecureJson<{ ok: boolean; record?: FraudCheckRecord; internalOrderCount?: number; error?: string }>(
      '/api/order-security/fraud-check',
      payload
    ),

  evaluateOrderRisk: (orderId: number) =>
    postSecureJson<{ ok: boolean; evaluation: ManualReviewRecord }>('/api/order-security/evaluate-order', { orderId }),

  sendCustomerOtp: (payload: { mobile: string; purpose: string; customerName?: string; customerId?: number }) =>
    postSecureJson<{ ok: boolean; record?: OtpVerificationRecord; error?: string }>('/api/order-security/otp/send', payload),

  verifyCustomerOtp: (payload: { otpId: string; code: string }) =>
    postSecureJson<{ ok: boolean; record?: OtpVerificationRecord; error?: string }>('/api/order-security/otp/verify', payload),

  saveBlockAllowRule: (action: 'save' | 'remove' | 'expire', rule: Partial<SecurityBlockAllowRule>) =>
    postSecureJson<{ ok: boolean; rules: SecurityBlockAllowRule[] }>('/api/order-security/blocklist', { action, rule }),

  reviewQueueAction: (id: string, action: 'approve' | 'hold' | 'reject' | 'verify_customer' | 'note', notes?: string) =>
    postSecureJson<{ ok: boolean; record: ManualReviewRecord }>(`/api/order-security/review-queue/${encodeURIComponent(id)}/action`, {
      action,
      notes,
    }),

  // 7. API Management & Docs
  getApiManagement: () =>
    getSecureJson<{
      ok: boolean;
      tokens: (ExternalApiToken & { currentUsageMin?: number; remainingMin?: number; resetAt?: string })[];
      apiKeys: ApiKeyRecord[];
      webhooks: ApiWebhook[];
      callbacks: CallbackUrlRecord[];
      settings: ApiGatewaySettings;
      requestLogs: ApiRequestLogEntry[];
      errorLogs: ApiErrorLogEntry[];
      webhookLogs: WebhookDeliveryLog[];
    }>('/api/api-management/state'),

  manageToken: (payload: {
    action: 'create' | 'regenerate' | 'revoke' | 'delete';
    tokenId?: string;
    name?: string;
    description?: string;
    scopes?: string[];
    scopeType?: string;
    expiresAt?: string;
    ipRestrictions?: string[];
    rateLimitPerMin?: number;
    rateLimitPerHour?: number;
    rateLimitPerDay?: number;
  }) =>
    postSecureJson<{ ok: boolean; id?: string; prefix?: string; plainTextToken?: string; error?: string }>(
      '/api/api-management/tokens',
      payload
    ),

  manageApiKey: (payload: {
    action: 'create' | 'regenerate' | 'revoke';
    keyId?: string;
    keyName?: string;
    provider?: string;
    permissions?: string[];
    expiresAt?: string;
  }) => postSecureJson<{ ok: boolean; apiKeys: ApiKeyRecord[]; plainKeyOnce?: string }>('/api/api-management/keys', payload),

  manageWebhook: (payload: {
    action: 'save' | 'test' | 'toggle' | 'delete';
    webhookId?: string | number;
    webhook?: Partial<ApiWebhook>;
    eventName?: string;
  }) =>
    postSecureJson<{ ok: boolean; webhook?: ApiWebhook; deliveryLog?: WebhookDeliveryLog; error?: string }>(
      '/api/api-management/webhooks',
      payload
    ),

  manageCallback: (payload: {
    action: 'save' | 'verify' | 'delete';
    callbackId?: string;
    callback?: Partial<CallbackUrlRecord>;
  }) => postSecureJson<{ ok: boolean; callbacks: CallbackUrlRecord[] }>('/api/api-management/callbacks', payload),

  saveApiSettings: (patch: Partial<ApiGatewaySettings>) =>
    postSecureJson<{ ok: boolean; settings: ApiGatewaySettings }>('/api/api-management/settings', patch),

  resolveApiError: (id: string, notes?: string) =>
    postSecureJson<{ ok: boolean }>(`/api/api-management/errors/${encodeURIComponent(id)}/resolve`, { notes }),
};
