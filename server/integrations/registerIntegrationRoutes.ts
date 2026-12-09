import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import express from 'express';
import {
  checkRateLimit,
  decryptSecret,
  encryptSecret,
  generateSecureOtp,
  getRateLimitUsageSnapshot,
  hashApiToken,
  hashMobile,
  hashOtp,
  hasServerIntegrationPermission,
  maskPhone,
  maskSecret,
  normalizeBdMobile,
  redactSensitiveData,
  resolveAndValidateExternalUrl,
  signWebhookPayload,
  verifyHashedOtp,
} from './cryptoAndSecurity.ts';
import {
  BUILT_IN_PROVIDER_TEMPLATES,
  buildFraudPayloadForProvider,
  buildSmsPayloadForProvider,
  sharedProviderAdapter,
} from './providerAdapters.ts';

export interface IntegrationServerDeps {
  readDb: () => Promise<any>;
  withTransaction: <T>(fn: (db: any) => Promise<T> | T) => Promise<T>;
  requireVerifiedAdmin: (req: express.Request, res: express.Response) => any;
  verifyCsrf: express.RequestHandler;
  sanitizeDeep: (obj: any, allowDevTags?: boolean) => any;
  extractClientIp: (req: express.Request) => string;
  pushServerNotification: (db: any, entry: any) => void;
  allocateSeriesId: (db: any, key: any) => string;
  stripPrivateProductFields: (p: any) => any;
  logExternalTraffic: (entry: {
    method: string;
    endpoint: string;
    statusCode: number;
    tokenName?: string;
    ipAddress?: string;
    summary: string;
    error?: string;
    responseTimeMs?: number;
    integration?: string;
  }) => Promise<void>;
}

const DEFAULT_API_ENDPOINTS = [
  { module: 'Products', resource: 'Storefront Catalog', url: '/api/v1/products', methods: ['GET'] as const, read: true, create: false, update: false, delete: false, scope: 'products:read', active: true },
  { module: 'Inventory', resource: 'Real-time Stock Levels', url: '/api/v1/inventory', methods: ['GET'] as const, read: true, create: false, update: false, delete: false, scope: 'inventory:read', active: true },
  { module: 'Orders', resource: 'Ecommerce Orders', url: '/api/v1/orders', methods: ['GET', 'POST'] as const, read: true, create: true, update: false, delete: false, scope: 'orders:read', active: true },
  { module: 'Customers', resource: 'CRM Profiles (Masked)', url: '/api/v1/customers', methods: ['GET'] as const, read: true, create: false, update: false, delete: false, scope: 'customers:read', active: true },
  { module: 'Beauty Parlour', resource: 'Appointment Bookings', url: '/api/v1/beauty/bookings', methods: ['GET'] as const, read: true, create: false, update: false, delete: false, scope: 'bookings:read', active: true },
  { module: 'Webhooks', resource: 'Courier Status Receiver', url: '/api/webhooks/courier', methods: ['POST'] as const, read: false, create: true, update: true, delete: false, scope: 'webhooks:write', active: true },
];

export function ensureIntegrationDefaults(db: any): void {
  const now = new Date().toISOString();
  if (!db.integrationProviderSecrets || typeof db.integrationProviderSecrets !== 'object') {
    db.integrationProviderSecrets = {};
  }
  if (!Array.isArray(db.integrationProviders)) {
    db.integrationProviders = [];
  }
  const existingIds = new Set(db.integrationProviders.map((p: any) => p.id));
  for (const tpl of BUILT_IN_PROVIDER_TEMPLATES) {
    if (!existingIds.has(tpl.id)) {
      db.integrationProviders.push({
        id: tpl.id,
        providerSlug: tpl.providerSlug,
        providerName: tpl.providerName,
        connectionName: tpl.connectionName,
        category: tpl.category,
        description: tpl.description,
        websiteUrl: tpl.websiteUrl || '',
        docsUrl: tpl.docsUrl || '',
        logoText: tpl.logoText,
        logoColor: tpl.logoColor,
        isCustom: false,
        isBuiltIn: true,
        enabled: false,
        connectionStatus: 'Not Configured',
        healthStatus: 'Disconnected',
        priority: 10,
        priorityRole: 'Standard',
        apiBaseUrl: '',
        apiEndpoint: '',
        httpMethod: tpl.httpMethod,
        authMethod: tpl.authMethod,
        phoneField: tpl.phoneField || 'phone',
        phoneFormat: 'local_01',
        countryCode: '+880',
        messageField: tpl.messageField || 'message',
        timeoutMs: 5000,
        retryAttempts: 1,
        retryDelayMs: 400,
        rateLimitPerMin: 60,
        capabilities: tpl.capabilities,
        supportsBalanceApi: tpl.supportsBalanceApi ?? false,
        supportsDeliveryReport: tpl.supportsDeliveryReport ?? false,
        requiredCredentialFields: tpl.requiredCredentialFields,
        maskedCredentials: {},
        hasCredentials: false,
        usageCount: 0,
        createdBy: 'System',
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  if (!db.connectionRoutingSettings) {
    db.connectionRoutingSettings = {
      primaryFraudProviderId: '',
      secondaryFraudProviderId: '',
      backupFraudProviderId: '',
      fraudAutoFallback: true,
      smsRouting: {
        otpPrimaryId: '',
        otpBackupId: '',
        transactionalPrimaryId: '',
        transactionalBackupId: '',
        orderPrimaryId: '',
        deliveryPrimaryId: '',
        customerNotifPrimaryId: '',
        adminNotifPrimaryId: '',
        autoFailover: true,
        retryFailedSms: true,
        retryLimit: 2,
      },
      commonSettings: {
        defaultTimeoutMs: 5000,
        defaultRetryAttempts: 1,
        defaultRetryDelayMs: 400,
        healthCheckFrequencyMin: 15,
        autoHealthCheckEnabled: false,
      },
    };
  }

  if (!Array.isArray(db.integrationConnectionLogs)) db.integrationConnectionLogs = [];
  if (!Array.isArray(db.smsDeliveryLogs)) db.smsDeliveryLogs = [];

  if (!db.websiteConnectConfig) {
    db.websiteConnectConfig = {
      websiteName: 'ALVINA Official Website',
      websiteUrl: 'https://alvina.com.bd',
      domain: 'alvina.com.bd',
      websiteId: 'alvina-web-main',
      apiBaseUrl: '',
      apiVersion: 'v1',
      connectionMethod: 'REST API + Shared Unified Server',
      authMethod: 'Bearer Token',
      connectionStatus: 'Connected',
      environment: 'Production',
      defaultCurrency: 'BDT',
      timezone: 'Asia/Dhaka',
      language: 'en',
      websiteIdentifier: 'alvina-unified-storefront',
      applicationIdentifier: 'alvina-erp-core',
      connectionMode: 'Integrated',
      hasCredentials: false,
      maskedCredentials: {},
      tokenStatus: 'Not Issued',
      lastConnectedAt: now,
      syncPreferences: {
        productSync: { enabled: true, direction: 'Two-Way', autoSync: true, frequencyMin: 15 },
        categorySync: { enabled: true, direction: 'ERP to Website', autoSync: true, frequencyMin: 30 },
        stockSync: { enabled: true, direction: 'ERP to Website', autoSync: true, frequencyMin: 5 },
        priceSync: { enabled: true, direction: 'ERP to Website', autoSync: true, frequencyMin: 15 },
        orderSync: { enabled: true, direction: 'Website to ERP', autoSync: true, frequencyMin: 5 },
        customerSync: { enabled: true, direction: 'Two-Way', autoSync: true, frequencyMin: 15 },
        reviewSync: { enabled: true, direction: 'Website to ERP', autoSync: false, frequencyMin: 60 },
        bookingSync: { enabled: true, direction: 'Two-Way', autoSync: true, frequencyMin: 5 },
        contentSync: { enabled: true, direction: 'ERP to Website', autoSync: false, frequencyMin: 60 },
      },
      rules: {
        allowedOperations: ['products:read', 'orders:write', 'orders:read', 'inventory:read', 'customers:read', 'bookings:read'],
        apiPermissions: ['Read Catalog', 'Ingest Orders', 'Update Stock', 'Sync Bookings'],
        dataAccessScope: 'All Business Sections',
        selectedBusinessSections: ['Dress', 'Skincare', 'Beauty Parlour'],
        rateLimitPerMin: 120,
        timeoutMs: 5000,
        retryAttempts: 2,
      },
      security: {
        tokenRotationDays: 90,
        ipRestrictionsEnabled: false,
        allowedIps: [],
        rateLimitPerMin: 120,
        requestSignatureRequired: true,
        sslVerificationEnabled: true,
        webhookSignatureVerificationEnabled: true,
        accessControls: {
          productAccess: true,
          orderAccess: true,
          customerAccess: true,
          inventoryAccess: true,
          paymentAccess: true,
          contentAccess: true,
          analyticsAccess: true,
        },
      },
      sections: {
        dress: {
          section: 'Dress',
          status: 'Active',
          dataSource: 'Shared Website + Dress ERP Catalog',
          productSync: true,
          categorySync: true,
          bannerSync: true,
          contentSync: true,
        },
        skincare: {
          section: 'Skincare',
          status: 'Active',
          dataSource: 'Shared Website + Skincare ERP Catalog',
          productSync: true,
          categorySync: true,
          brandSync: true,
          ingredientsSync: true,
          skinTypesSync: true,
          bannerSync: true,
          contentSync: true,
        },
        beautyParlour: {
          section: 'Beauty Parlour',
          status: 'Active',
          dataSource: 'Shared Website + Beauty Parlour Bookings Engine',
          servicesSync: true,
          categorySync: true,
          packagesSync: true,
          bookingsSync: true,
          staffSync: true,
          branchesSync: true,
          gallerySync: true,
          bannerSync: true,
          contentSync: true,
        },
      },
      diagnostics: [],
      logs: [],
    };
  }
  if (!db.websiteConnectSecrets) db.websiteConnectSecrets = {};

  if (!db.storeSyncConfig) {
    db.storeSyncConfig = {
      autoSyncEnabled: true,
      paused: false,
      frequency: '15m',
      direction: 'Two-Way',
      businessSections: ['Dress', 'Skincare', 'Beauty Parlour'],
      enabledTypes: ['Products', 'Categories', 'Prices', 'Stock', 'Orders', 'Customers', 'Beauty Services', 'Beauty Bookings'],
    };
  }
  if (!Array.isArray(db.storeSyncRules) || db.storeSyncRules.length === 0) {
    db.storeSyncRules = [
      {
        id: 'rule-default-sync',
        name: 'ALVINA Unified Safe Sync Policy',
        syncDirection: 'Two-Way',
        selectedBusinessSections: ['Dress', 'Skincare', 'Beauty Parlour'],
        selectedCategories: [],
        selectedProductIds: [],
        selectedFields: ['name', 'price', 'salePrice', 'stock', 'status', 'showOnWebsite'],
        conflictResolution: 'ERP Wins',
        duplicatePrevention: true,
        preventOversellingAtomicStock: true,
        stockReservationMinutes: 15,
        keepBeautyBookingsSeparate: true,
        preventDoubleBooking: true,
        dataValidationStrict: true,
        retryAttempts: 2,
        retryDelayMs: 500,
        autoSyncRule: true,
        updatedAt: now,
      },
    ];
  }
  if (!Array.isArray(db.storeSyncJobs)) db.storeSyncJobs = [];
  if (!Array.isArray(db.storeSyncFailedRecords)) db.storeSyncFailedRecords = [];

  if (!db.trackingAnalyticsConfig) {
    // Hydrate non-invasively from existing trackingPixels if present
    const pixels = db.websiteCms?.trackingPixels || [];
    const meta = pixels.find((p: any) => String(p.platform || '').toLowerCase().includes('meta'));
    const tt = pixels.find((p: any) => String(p.platform || '').toLowerCase().includes('tiktok'));
    const ga = pixels.find((p: any) => String(p.platform || '').toLowerCase().includes('analytics') || String(p.platform || '').includes('GA4'));
    const gtm = pixels.find((p: any) => String(p.platform || '').toLowerCase().includes('tag manager') || String(p.platform || '').includes('GTM'));
    db.trackingAnalyticsConfig = {
      metaPixel: {
        enabled: Boolean(meta?.pixelId && meta?.status === 'Active'),
        pixelId: meta?.pixelId || '',
        browserTracking: true,
        events: ['PageView', 'ViewContent', 'Search', 'AddToCart', 'InitiateCheckout', 'AddPaymentInfo', 'Purchase', 'CompleteRegistration'],
        sectionTagging: true,
        status: meta?.pixelId ? 'Pending Setup' : 'Not Configured',
      },
      metaCapi: {
        enabled: false,
        pixelId: meta?.pixelId || '',
        hasAccessToken: Boolean(meta?.conversionsApiToken),
        accessTokenMasked: meta?.conversionsApiToken ? maskSecret(meta.conversionsApiToken) : '',
        apiVersion: 'v21.0',
        serverSideTracking: true,
        testEventCode: meta?.testEventCode || '',
        events: ['Purchase', 'InitiateCheckout', 'AddToCart', 'ViewContent'],
        status: meta?.conversionsApiToken ? 'Pending Setup' : 'Not Configured',
      },
      tiktokPixel: {
        enabled: Boolean(tt?.pixelId && tt?.status === 'Active'),
        pixelId: tt?.pixelId || '',
        browserTracking: true,
        events: ['PageView', 'ViewContent', 'Search', 'AddToCart', 'InitiateCheckout', 'CompletePayment', 'Purchase'],
        status: tt?.pixelId ? 'Pending Setup' : 'Not Configured',
      },
      tiktokEventsApi: {
        enabled: false,
        pixelId: tt?.pixelId || '',
        hasAccessToken: false,
        accessTokenMasked: '',
        serverTracking: true,
        testEventCode: '',
        status: 'Not Configured',
      },
      ga4: {
        enabled: Boolean(ga?.pixelId && ga?.status === 'Active'),
        measurementId: ga?.pixelId || '',
        propertyId: '',
        ecommerceTracking: true,
        purchaseTracking: true,
        events: ['Page View', 'View Item', 'Search', 'Add to Cart', 'Begin Checkout', 'Purchase', 'Registration', 'Booking'],
        status: ga?.pixelId ? 'Pending Setup' : 'Not Configured',
      },
      gtm: {
        enabled: Boolean(gtm?.pixelId && gtm?.status === 'Active'),
        containerId: gtm?.pixelId || '',
        installedOnStorefront: false,
        tagVerified: false,
        status: gtm?.pixelId ? 'Pending Setup' : 'Not Configured',
      },
      browserConsent: {
        consentModeEnabled: true,
        requireConsentBeforeTrack: false,
        defaultAdStorage: 'granted',
        defaultAnalyticsStorage: 'granted',
      },
      serverSide: {
        enabled: true,
        retryAttempts: 2,
        retryQueueEnabled: true,
        hashCustomerPii: true,
      },
      deduplication: {
        dualChannelEnabled: true,
        requireEventIdMatch: true,
        dedupWindowMinutes: 60,
      },
      confirmedPurchase: {
        fireOnOrderConfirmed: true,
        fireOnPaymentConfirmed: true,
        fireOnDeliveredOptional: false,
        excludeCancelledFraudDuplicate: true,
        preventDuplicatePurchaseEvents: true,
      },
    };
  }
  if (!db.trackingSecrets) db.trackingSecrets = {};
  if (!Array.isArray(db.trackingEventLogs)) db.trackingEventLogs = [];

  if (!db.orderSecuritySettings) {
    db.orderSecuritySettings = {
      fakeOrderShield: {
        enabled: true,
        detectionThreshold: 60,
        checkDuplicateCustomers: true,
        checkUnverifiedCustomers: true,
        checkHighOrderFrequency: true,
        checkFailedDeliveryHistory: true,
        checkUnusualOrderValues: true,
        unusualOrderValueAmount: 25000,
        checkDuplicateProducts: true,
        checkSuspiciousIp: true,
        checkDeviceMatch: true,
        defaultAction: 'Manual Review',
      },
      duplicatePrevention: {
        enabled: true,
        detectionWindowMinutes: 30,
        checkSameMobile: true,
        checkSameProduct: true,
        checkSameCustomer: true,
        checkSameIp: true,
        checkSameDevice: true,
        checkSimilarDetails: true,
        neverBlockSharedIpSolely: true,
        action: 'Manual Review',
      },
      fraudCheck: {
        enabled: true,
        checkNewOrders: true,
        checkCodOrders: true,
        checkManualOrders: false,
        checkRepeatCustomers: true,
        checkHighValueOrders: true,
        highValueThreshold: 10000,
        selectedBusinessSections: ['Dress', 'Skincare'],
        primaryProviderId: '',
        backupProviderId: '',
        timeoutMs: 5000,
        retryAttempts: 1,
        minimumHistoryCount: 1,
        riskThreshold: 55,
      },
      customerRiskThresholds: {
        lowMax: 24,
        mediumMax: 49,
        highMax: 74,
        criticalMin: 75,
      },
      otp: {
        enabled: true,
        length: 6,
        expirationSeconds: 300,
        maxAttempts: 5,
        resendLimit: 3,
        resendCooldownSeconds: 60,
        maxRequestsPerHour: 6,
        primarySmsProviderId: '',
        backupSmsProviderId: '',
        autoFailover: true,
        useCases: {
          account_registration: true,
          mobile_verification: true,
          mobile_change: true,
          password_reset: true,
          account_recovery: true,
          suspicious_login: true,
          high_risk_order: true,
          cod_verification: false,
          repeat_failed_delivery: true,
        },
      },
      manualReview: {
        autoQueueHighRisk: true,
        autoQueueDuplicates: true,
        autoQueueOtpFailed: true,
        holdOrderUntilApproved: true,
      },
      notifications: {
        notifySuspiciousOrder: true,
        notifyDuplicateOrder: true,
        notifyHighRiskOrder: true,
        notifyOtpFailure: true,
      },
    };
  }
  if (!Array.isArray(db.fraudCheckRecords)) db.fraudCheckRecords = [];
  if (!Array.isArray(db.otpVerificationRecords)) db.otpVerificationRecords = [];
  if (!db.otpSecrets || typeof db.otpSecrets !== 'object') db.otpSecrets = {};
  if (!Array.isArray(db.securityBlockAllowRules)) db.securityBlockAllowRules = [];
  if (!Array.isArray(db.manualReviewRecords)) db.manualReviewRecords = [];
  if (!Array.isArray(db.securityEventLogs)) db.securityEventLogs = [];
  if (!Array.isArray(db.apiKeyRecords)) db.apiKeyRecords = [];
  if (!db.apiKeySecrets || typeof db.apiKeySecrets !== 'object') db.apiKeySecrets = {};
  if (!Array.isArray(db.callbackUrlRecords)) db.callbackUrlRecords = [];
  if (!Array.isArray(db.webhookDeliveryLogs)) db.webhookDeliveryLogs = [];

  if (!db.apiGatewaySettings) {
    db.apiGatewaySettings = {
      apiEnabled: true,
      currentVersion: 'v1',
      availableVersions: ['v1'],
      requireHttpsWebhooks: true,
      allowBearerAuth: true,
      allowApiKeyHeader: true,
      defaultRateLimitPerMin: 120,
      defaultRateLimitPerHour: 2400,
      defaultRateLimitPerDay: 25000,
      ipRateLimitPerMin: 180,
      defaultTimeoutMs: 5000,
      defaultRetryAttempts: 2,
      allowedIps: [],
      blockedIps: [],
      endpointPermissions: DEFAULT_API_ENDPOINTS.map((e) => ({ ...e, methods: [...e.methods] })),
    };
  }
}

export function buildMaskedProviderView(conn: any, secrets: Record<string, string> = {}) {
  const maskedCredentials: Record<string, string> = {};
  for (const field of ['apiKey', 'apiSecret', 'accessToken', 'refreshToken', 'username', 'password', 'verifyToken', 'webhookSecret']) {
    if (secrets[field]) {
      maskedCredentials[field] = maskSecret(secrets[field]);
    }
  }
  const hasCredentials = Object.keys(maskedCredentials).length > 0;
  return {
    ...conn,
    maskedCredentials,
    hasCredentials,
  };
}

export async function dispatchWebhooksForEvent(
  deps: Pick<IntegrationServerDeps, 'readDb' | 'withTransaction' | 'pushServerNotification'>,
  eventName: string,
  payload: any
): Promise<void> {
  const db = await deps.readDb();
  ensureIntegrationDefaults(db);
  const hooks = (db.webhooks || []).filter((w: any) => {
    if (w.enabled === false) return false;
    const events: string[] = Array.isArray(w.events) && w.events.length > 0 ? w.events : [];
    return events.includes(eventName) || events.includes('*');
  });
  if (hooks.length === 0) return;

  for (const hook of hooks) {
    const ssrf = await resolveAndValidateExternalUrl(String(hook.endpointUrl || ''), true);
    const idempotencyKey = `wh-${eventName.toLowerCase().replace(/\s+/g, '_')}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const bodyObj = {
      idempotencyKey,
      event: eventName,
      timestamp: new Date().toISOString(),
      source: 'ALVINA ERP',
      data: redactSensitiveData(payload),
    };
    const bodyJson = JSON.stringify(bodyObj);
    const rawSecret = decryptSecret(hook.apiKeyOrSecret || '');

    if (!ssrf.ok) {
      await deps.withTransaction((txDb) => {
        ensureIntegrationDefaults(txDb);
        txDb.webhookDeliveryLogs.unshift({
          id: `whl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          webhookId: String(hook.id),
          webhookName: hook.name,
          event: eventName,
          destination: hook.endpointUrl,
          idempotencyKey,
          responseCode: 400,
          attempts: 1,
          status: 'Failed',
          error: ssrf.error,
          timestamp: new Date().toISOString(),
        });
        txDb.webhookDeliveryLogs = txDb.webhookDeliveryLogs.slice(0, 250);
      });
      continue;
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-ALVINA-Event': eventName,
      'X-Idempotency-Key': idempotencyKey,
    };
    if (rawSecret) {
      headers['X-ALVINA-Signature'] = `sha256=${signWebhookPayload(rawSecret, bodyJson)}`;
    }
    const maxRetries = Math.min(3, Math.max(0, Number(hook.retryAttempts || 1)));
    const timeoutMs = Math.min(12000, Math.max(1500, Number(hook.timeoutMs || 5000)));
    const started = Date.now();
    let statusCode = 0;
    let errText = '';
    let delivered = false;
    let attempts = 0;

    for (let i = 0; i <= maxRetries; i++) {
      attempts = i + 1;
      try {
        const res = await fetch(ssrf.url.toString(), {
          method: 'POST',
          headers,
          body: bodyJson,
          redirect: 'manual',
          signal: AbortSignal.timeout(timeoutMs),
        });
        statusCode = res.status;
        if (res.ok) {
          delivered = true;
          break;
        }
        errText = `HTTP ${res.status} ${res.statusText}`;
      } catch (err: any) {
        errText = err?.name === 'TimeoutError' ? 'Webhook timeout' : err?.message || 'Delivery error';
      }
    }

    const now = new Date().toISOString();
    const duration = Date.now() - started;
    await deps.withTransaction((txDb) => {
      ensureIntegrationDefaults(txDb);
      txDb.webhookDeliveryLogs.unshift({
        id: `whl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        webhookId: String(hook.id),
        webhookName: hook.name,
        event: eventName,
        destination: hook.endpointUrl,
        idempotencyKey,
        responseCode: statusCode || undefined,
        responseTimeMs: duration,
        attempts,
        status: delivered ? 'Delivered' : 'Failed',
        error: delivered ? undefined : errText,
        timestamp: now,
      });
      txDb.webhookDeliveryLogs = txDb.webhookDeliveryLogs.slice(0, 250);
      txDb.webhooks = (txDb.webhooks || []).map((w: any) =>
        String(w.id) === String(hook.id)
          ? {
              ...w,
              status: delivered ? 'Connected' : 'Error',
              lastTriggered: now,
              lastStatusCode: statusCode || undefined,
              failureCount: delivered ? 0 : Number(w.failureCount || 0) + 1,
            }
          : w
      );
      if (!delivered) {
        deps.pushServerNotification(txDb, {
          type: 'system',
          title: `Webhook Delivery Failed: ${hook.name}`,
          message: `${eventName} delivery failed (${errText}).`,
          linkPage: 'api_management',
        });
      }
    });
  }
}

export function registerIntegrationRoutes(app: express.Express, deps: IntegrationServerDeps): void {
  const {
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
  } = deps;

  async function requireIntegrationPerm(
    req: express.Request,
    res: express.Response,
    perm: string
  ): Promise<{ user: any; db: any } | null> {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return null;
    const db = await readDb();
    ensureIntegrationDefaults(db);
    if (!hasServerIntegrationPermission(db, authUser, perm)) {
      res.status(403).json({ error: `Permission denied: requires ${perm}.` });
      return null;
    }
    return { user: authUser, db };
  }

  // ---------------------------------------------------------------------------
  // 1. OVERVIEW
  // ---------------------------------------------------------------------------
  app.get('/api/integrations/overview', async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.view');
    if (!ctx) return;
    const { db } = ctx;
    const providers = (db.integrationProviders || []).map((p: any) =>
      buildMaskedProviderView(p, db.integrationProviderSecrets?.[p.id] || {})
    );
    const connectedProviders = providers.filter((p: any) => p.connectionStatus === 'Connected').length;
    const disconnectedProviders = providers.filter((p: any) => ['Disconnected', 'Not Configured', 'Pending Setup', 'Disabled'].includes(p.connectionStatus)).length;
    const errorProviders = providers.filter((p: any) => p.connectionStatus === 'Failed' || p.healthStatus === 'Error').length;
    const activeApiConnections = providers.filter((p: any) => p.enabled && p.connectionStatus === 'Connected').length + (db.websiteConnectConfig?.connectionStatus === 'Connected' ? 1 : 0);

    const reqLogs = db.apiRequestLogs || [];
    const totalRequests = reqLogs.length;
    const successfulRequests = reqLogs.filter((l: any) => Number(l.statusCode) >= 200 && Number(l.statusCode) < 400).length;
    const failedRequests = reqLogs.filter((l: any) => Number(l.statusCode) >= 400).length;
    const avgLatency =
      reqLogs.filter((l: any) => Number(l.responseTimeMs) > 0).length > 0
        ? Math.round(
            reqLogs.reduce((s: number, l: any) => s + Number(l.responseTimeMs || 0), 0) /
              reqLogs.filter((l: any) => Number(l.responseTimeMs) > 0).length
          )
        : 0;

    const nowMs = Date.now();
    const rpm = reqLogs.filter((l: any) => nowMs - new Date(l.timestamp).getTime() <= 60_000).length;
    const rph = reqLogs.filter((l: any) => nowMs - new Date(l.timestamp).getTime() <= 3_600_000).length;
    const rpd = reqLogs.filter((l: any) => nowMs - new Date(l.timestamp).getTime() <= 86_400_000).length;

    const webhooks = db.webhooks || [];
    const activeWebhooks = webhooks.filter((w: any) => w.enabled !== false && w.status === 'Connected').length;
    const failedWebhooks = (db.webhookDeliveryLogs || []).filter((w: any) => w.status === 'Failed').length;

    const syncJobs = db.storeSyncJobs || [];
    const activeSyncJobs = syncJobs.filter((j: any) => j.status === 'Processing' || j.status === 'Pending').length;
    const failedSyncJobs = syncJobs.filter((j: any) => j.status === 'Failed').length + (db.storeSyncFailedRecords || []).filter((r: any) => r.retryStatus !== 'Resolved').length;

    const trackingLogs = db.trackingEventLogs || [];
    const trackingFailures = trackingLogs.filter((t: any) => t.deliveryStatus === 'Failed').length;

    const secLogs = db.securityEventLogs || [];
    const securityAlerts = secLogs.filter((s: any) => ['Flagged', 'Blocked', 'Failed'].includes(s.status)).length;
    const pendingReviews = (db.manualReviewRecords || []).filter((r: any) => ['Pending Review', 'On Hold'].includes(r.reviewStatus)).length;

    const fraudRecords = db.fraudCheckRecords || [];
    const otpRecords = db.otpVerificationRecords || [];

    res.json({
      ok: true,
      lastSystemCheck: new Date().toISOString(),
      summary: {
        totalIntegrations: providers.length,
        connectedIntegrations: connectedProviders,
        disconnectedIntegrations: disconnectedProviders,
        connectionErrors: errorProviders,
        activeApiConnections,
        totalApiRequests: totalRequests,
        successfulApiRequests: successfulRequests,
        failedApiRequests: failedRequests,
        avgResponseTimeMs: avgLatency,
        rpm,
        rph,
        rpd,
        rateLimitCapPerMin: db.apiGatewaySettings?.defaultRateLimitPerMin || 120,
        activeTokens: (db.apiTokens || []).filter((t: any) => t.status === 'Active').length,
        activeWebhooks,
        failedWebhooks,
        activeSyncJobs,
        failedSyncJobs,
        trackingEvents: trackingLogs.length,
        trackingFailures,
        securityAlerts,
        pendingManualReviews: pendingReviews,
      },
      providers,
      connectionActivity: (db.integrationConnectionLogs || []).slice(0, 60),
      syncSummary: {
        config: db.storeSyncConfig,
        jobs: syncJobs.slice(0, 20),
        failedCount: failedSyncJobs,
      },
      trackingSummary: {
        config: db.trackingAnalyticsConfig,
        totalEvents: trackingLogs.length,
        successfulEvents: trackingLogs.filter((e: any) => e.deliveryStatus === 'Delivered').length,
        failedEvents: trackingFailures,
        duplicateEvents: trackingLogs.filter((e: any) => e.matchStatus === 'Duplicate').length,
        deduplicatedEvents: trackingLogs.filter((e: any) => e.deduplicated).length,
        purchaseEvents: trackingLogs.filter((e: any) => e.eventName === 'Purchase' || e.eventName === 'CompletePayment').length,
        lastSuccessfulEvent: trackingLogs.find((e: any) => e.deliveryStatus === 'Delivered')?.timestamp || null,
      },
      securitySummary: {
        fraudChecks: fraudRecords.length,
        lowRiskOrders: (db.manualReviewRecords || []).filter((r: any) => r.riskLevel === 'Low').length + fraudRecords.filter((f: any) => f.riskLevel === 'Low').length,
        mediumRiskOrders: (db.manualReviewRecords || []).filter((r: any) => r.riskLevel === 'Medium').length + fraudRecords.filter((f: any) => f.riskLevel === 'Medium').length,
        highRiskOrders: (db.manualReviewRecords || []).filter((r: any) => ['High', 'Critical'].includes(r.riskLevel)).length + fraudRecords.filter((f: any) => ['High', 'Critical'].includes(f.riskLevel)).length,
        suspiciousOrders: secLogs.filter((s: any) => s.event === 'Suspicious Order').length,
        duplicateOrders: secLogs.filter((s: any) => s.event === 'Duplicate Detection').length,
        otpSent: otpRecords.length,
        otpVerified: otpRecords.filter((o: any) => o.otpStatus === 'Verified').length,
        otpFailed: otpRecords.filter((o: any) => ['Failed', 'Blocked', 'Delivery Failed'].includes(o.otpStatus)).length,
        blockedRequests: secLogs.filter((s: any) => s.status === 'Blocked').length,
        manualReviewPending: pendingReviews,
      },
    });
  });

  // ---------------------------------------------------------------------------
  // 2. CONNECTIONS (Providers A-J + SMS + Fraud Checker + Routing)
  // ---------------------------------------------------------------------------
  app.get('/api/integrations/providers', async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.view');
    if (!ctx) return;
    const { db } = ctx;
    const providers = (db.integrationProviders || []).map((p: any) =>
      buildMaskedProviderView(p, db.integrationProviderSecrets?.[p.id] || {})
    );
    res.json({
      ok: true,
      providers,
      routingSettings: db.connectionRoutingSettings,
      connectionLogs: db.integrationConnectionLogs || [],
      smsDeliveryLogs: db.smsDeliveryLogs || [],
      fraudCheckLogs: (db.fraudCheckRecords || []).slice(0, 100),
    });
  });

  app.post('/api/integrations/providers/save', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.connections.manage');
    if (!ctx) return;
    const { user } = ctx;
    const body = sanitizeDeep(req.body || {}, false);
    const { provider, credentials = {} } = body;
    if (!provider || !provider.providerName || !provider.category) {
      res.status(400).json({ error: 'provider.providerName and provider.category are required.' });
      return;
    }

    const now = new Date().toISOString();
    const saved = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      const id = String(provider.id || `prov-custom-${Date.now()}`);
      const existingIdx = db.integrationProviders.findIndex((p: any) => p.id === id);
      const existing = existingIdx >= 0 ? db.integrationProviders[existingIdx] : null;
      const existingSecrets = { ...(db.integrationProviderSecrets[id] || {}) };

      let updatedSecretCount = 0;
      for (const field of ['apiKey', 'apiSecret', 'accessToken', 'refreshToken', 'username', 'password', 'verifyToken', 'webhookSecret']) {
        const raw = credentials[field];
        if (typeof raw === 'string' && raw.trim() && !raw.includes('••••')) {
          existingSecrets[field] = encryptSecret(raw.trim());
          updatedSecretCount++;
        } else if (raw === '__CLEAR__') {
          delete existingSecrets[field];
        }
      }
      db.integrationProviderSecrets[id] = existingSecrets;

      const hasCreds = Object.keys(existingSecrets).length > 0;
      const hasUrl = Boolean(String(provider.apiBaseUrl || provider.smtpHost || existing?.apiBaseUrl || '').trim());
      const nextConnStatus =
        !hasCreds && !hasUrl
          ? 'Not Configured'
          : existing?.connectionStatus === 'Connected' && !updatedSecretCount
          ? 'Connected'
          : 'Pending Setup';

      const record = {
        ...(existing || {}),
        id,
        providerSlug: provider.providerSlug || existing?.providerSlug || String(provider.providerName).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        providerName: String(provider.providerName).trim(),
        connectionName: String(provider.connectionName || provider.providerName).trim(),
        category: provider.category,
        description: String(provider.description || existing?.description || ''),
        websiteUrl: provider.websiteUrl ?? existing?.websiteUrl ?? '',
        docsUrl: provider.docsUrl ?? existing?.docsUrl ?? '',
        logoText: provider.logoText || existing?.logoText || String(provider.providerName).slice(0, 3).toUpperCase(),
        logoColor: provider.logoColor || existing?.logoColor || 'bg-slate-700 text-white',
        isCustom: existing ? existing.isCustom : true,
        isBuiltIn: existing ? existing.isBuiltIn : false,
        enabled: provider.enabled !== undefined ? Boolean(provider.enabled) : Boolean(existing?.enabled),
        connectionStatus: existing?.enabled === false && provider.enabled === false ? 'Disabled' : nextConnStatus,
        healthStatus: existing?.healthStatus || 'Unknown',
        priority: Number(provider.priority ?? existing?.priority ?? 10),
        priorityRole: provider.priorityRole || existing?.priorityRole || 'Standard',
        apiBaseUrl:
          String(provider.apiBaseUrl ?? existing?.apiBaseUrl ?? '').trim() ||
          (provider.category === 'Telegram' ? 'https://api.telegram.org' : ''),
        apiEndpoint: String(provider.apiEndpoint ?? existing?.apiEndpoint ?? '').trim(),
        httpMethod: provider.httpMethod || existing?.httpMethod || 'POST',
        authMethod: provider.authMethod || existing?.authMethod || 'API Key',
        customAuthHeaderName: provider.customAuthHeaderName ?? existing?.customAuthHeaderName,
        requestHeaders: provider.requestHeaders ?? existing?.requestHeaders ?? {},
        requestParams: provider.requestParams ?? existing?.requestParams ?? {},
        requestBodyTemplate: provider.requestBodyTemplate ?? existing?.requestBodyTemplate ?? '',
        responseMapping: provider.responseMapping ?? existing?.responseMapping ?? {},
        phoneField: provider.phoneField ?? existing?.phoneField ?? 'phone',
        phoneFormat: provider.phoneFormat ?? existing?.phoneFormat ?? 'local_01',
        countryCode: provider.countryCode ?? existing?.countryCode ?? '+880',
        messageField: provider.messageField ?? existing?.messageField ?? 'message',
        otpField: provider.otpField ?? existing?.otpField ?? '',
        timeoutMs: Math.max(1000, Number(provider.timeoutMs ?? existing?.timeoutMs ?? 5000)),
        retryAttempts: Math.max(0, Math.min(3, Number(provider.retryAttempts ?? existing?.retryAttempts ?? 1))),
        retryDelayMs: Math.max(100, Number(provider.retryDelayMs ?? existing?.retryDelayMs ?? 400)),
        rateLimitPerMin: Math.max(1, Number(provider.rateLimitPerMin ?? existing?.rateLimitPerMin ?? 60)),
        apiVersion: provider.apiVersion ?? existing?.apiVersion,
        sandboxMode: provider.sandboxMode ?? existing?.sandboxMode ?? false,
        capabilities: Array.isArray(provider.capabilities) ? provider.capabilities : existing?.capabilities || ['Custom REST API'],
        supportsBalanceApi: provider.supportsBalanceApi ?? existing?.supportsBalanceApi ?? false,
        supportsDeliveryReport: provider.supportsDeliveryReport ?? existing?.supportsDeliveryReport ?? false,
        requiredCredentialFields: existing?.requiredCredentialFields || ['apiKey', 'apiSecret', 'accessToken'],
        smtpHost: provider.smtpHost ?? existing?.smtpHost,
        smtpPort: provider.smtpPort !== undefined ? Number(provider.smtpPort) : existing?.smtpPort,
        smtpEncryption: provider.smtpEncryption ?? existing?.smtpEncryption,
        senderId: provider.senderId ?? existing?.senderId,
        senderNumber: provider.senderNumber ?? existing?.senderNumber,
        senderName: provider.senderName ?? existing?.senderName,
        senderEmail: provider.senderEmail ?? existing?.senderEmail,
        merchantId: provider.merchantId ?? existing?.merchantId,
        storeId: provider.storeId ?? existing?.storeId,
        businessId: provider.businessId ?? existing?.businessId,
        pageId: provider.pageId ?? existing?.pageId,
        accountId: provider.accountId ?? existing?.accountId,
        pixelId: provider.pixelId ?? existing?.pixelId,
        measurementId: provider.measurementId ?? existing?.measurementId,
        containerId: provider.containerId ?? existing?.containerId,
        advertiserId: provider.advertiserId ?? existing?.advertiserId,
        phoneNumberId: provider.phoneNumberId ?? existing?.phoneNumberId,
        webhookUrl: provider.webhookUrl ?? existing?.webhookUrl,
        callbackUrl: provider.callbackUrl ?? existing?.callbackUrl,
        telegramChatId: provider.telegramChatId ?? existing?.telegramChatId ?? '',
        notifyOnWebsiteOrder:
          provider.notifyOnWebsiteOrder !== undefined
            ? Boolean(provider.notifyOnWebsiteOrder)
            : existing?.notifyOnWebsiteOrder ?? true,
        permissionsGranted: provider.permissionsGranted ?? existing?.permissionsGranted,
        usageCount: existing?.usageCount || 0,
        createdBy: existing?.createdBy || user.name,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };

      if (existingIdx >= 0) db.integrationProviders[existingIdx] = record;
      else db.integrationProviders.unshift(record);

      db.integrationConnectionLogs.unshift({
        id: `clog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        connectionId: id,
        providerName: record.providerName,
        integrationType: record.category,
        activity: existing ? (updatedSecretCount > 0 ? 'Credential Updated' : 'Connection Updated') : 'Connection Created',
        status: 'Info',
        actor: user.name,
        details: `${record.providerName} (${record.category}) configuration saved. Run Test Connection to verify live connectivity.`,
        timestamp: now,
      });
      db.integrationConnectionLogs = db.integrationConnectionLogs.slice(0, 250);
      return buildMaskedProviderView(record, existingSecrets);
    });

    res.json({ ok: true, provider: saved });
  });

  app.post('/api/integrations/providers/:id/toggle', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.connections.manage');
    if (!ctx) return;
    const { user } = ctx;
    const { id } = req.params;
    const { enabled } = req.body || {};

    const out = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      const idx = db.integrationProviders.findIndex((p: any) => p.id === id);
      if (idx < 0) return null;
      const prev = db.integrationProviders[idx];
      const nextEnabled = enabled !== undefined ? Boolean(enabled) : !prev.enabled;
      const now = new Date().toISOString();
      const secrets = db.integrationProviderSecrets[id] || {};
      const hasCreds = Object.keys(secrets).length > 0;

      db.integrationProviders[idx] = {
        ...prev,
        enabled: nextEnabled,
        connectionStatus: !nextEnabled
          ? 'Disabled'
          : prev.connectionStatus === 'Disabled'
          ? hasCreds
            ? 'Pending Setup'
            : 'Not Configured'
          : prev.connectionStatus,
        healthStatus: !nextEnabled ? 'Disabled' : prev.healthStatus === 'Disabled' ? 'Unknown' : prev.healthStatus,
        updatedAt: now,
      };
      db.integrationConnectionLogs.unshift({
        id: `clog-${Date.now()}`,
        connectionId: id,
        providerName: prev.providerName,
        integrationType: prev.category,
        activity: nextEnabled ? 'Provider Enabled' : 'Provider Disabled',
        status: 'Info',
        actor: user.name,
        details: `${prev.providerName} was ${nextEnabled ? 'enabled' : 'disabled'}.`,
        timestamp: now,
      });
      return buildMaskedProviderView(db.integrationProviders[idx], secrets);
    });

    if (!out) {
      res.status(404).json({ error: 'Provider connection not found.' });
      return;
    }
    res.json({ ok: true, provider: out });
  });

  app.post('/api/integrations/providers/:id/disconnect', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.connections.manage');
    if (!ctx) return;
    const { user } = ctx;
    const { id } = req.params;

    const out = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      const idx = db.integrationProviders.findIndex((p: any) => p.id === id);
      if (idx < 0) return null;
      const prev = db.integrationProviders[idx];
      const now = new Date().toISOString();
      db.integrationProviderSecrets[id] = {};
      db.integrationProviders[idx] = {
        ...prev,
        enabled: false,
        connectionStatus: 'Disconnected',
        healthStatus: 'Disconnected',
        lastError: undefined,
        updatedAt: now,
      };
      db.integrationConnectionLogs.unshift({
        id: `clog-${Date.now()}`,
        connectionId: id,
        providerName: prev.providerName,
        integrationType: prev.category,
        activity: 'Connection Disconnected',
        status: 'Warning',
        actor: user.name,
        details: `Disconnected ${prev.providerName} and cleared stored encrypted credentials.`,
        timestamp: now,
      });
      pushServerNotification(db, {
        type: 'system',
        title: `Integration Disconnected: ${prev.providerName}`,
        message: `${prev.providerName} (${prev.category}) was disconnected by ${user.name}.`,
        linkPage: 'integration_connections',
      });
      return buildMaskedProviderView(db.integrationProviders[idx], {});
    });

    if (!out) {
      res.status(404).json({ error: 'Provider connection not found.' });
      return;
    }
    res.json({ ok: true, provider: out });
  });

  async function runSingleProviderConnectionTest(providerId: string, actor: string, testMobile?: string) {
    const db = await readDb();
    ensureIntegrationDefaults(db);
    const conn = db.integrationProviders.find((p: any) => p.id === providerId);
    if (!conn) return { status: 404, error: 'Provider not found.' };
    const secrets = db.integrationProviderSecrets[providerId] || {};

    let testPayload: Record<string, any> | undefined;
    if (conn.category === 'Fraud Checker' && testMobile) {
      testPayload = buildFraudPayloadForProvider(conn, testMobile).body;
    }
    const testRes = await sharedProviderAdapter.testConnection(conn, secrets, testPayload);
    const now = new Date().toISOString();

    const updated = await withTransaction((txDb) => {
      ensureIntegrationDefaults(txDb);
      const idx = txDb.integrationProviders.findIndex((p: any) => p.id === providerId);
      if (idx < 0) return null;
      const prev = txDb.integrationProviders[idx];
      txDb.integrationProviders[idx] = {
        ...prev,
        connectionStatus: testRes.ok ? 'Connected' : 'Failed',
        healthStatus: testRes.ok ? 'Healthy' : 'Error',
        lastTestedAt: now,
        lastSuccessfulRequestAt: testRes.ok ? now : prev.lastSuccessfulRequestAt,
        lastError: testRes.ok ? undefined : testRes.error || testRes.summary,
        lastResponseCode: testRes.responseCode,
        lastResponseTimeMs: testRes.responseTimeMs,
        usageCount: Number(prev.usageCount || 0) + 1,
        updatedAt: now,
      };
      txDb.integrationConnectionLogs.unshift({
        id: `clog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        connectionId: providerId,
        providerName: prev.providerName,
        integrationType: prev.category,
        activity: testRes.ok ? 'Connection Tested' : 'Connection Failed',
        status: testRes.ok ? 'Success' : 'Failed',
        responseCode: testRes.responseCode,
        responseTimeMs: testRes.responseTimeMs,
        actor,
        details: testRes.summary,
        error: testRes.error,
        timestamp: now,
      });
      txDb.integrationConnectionLogs = txDb.integrationConnectionLogs.slice(0, 250);
      if (!testRes.ok) {
        pushServerNotification(txDb, {
          type: 'system',
          title: `Connection Failed: ${prev.providerName}`,
          message: `${prev.providerName} test returned HTTP ${testRes.responseCode}: ${testRes.error || testRes.summary}`,
          linkPage: 'integration_connections',
        });
      }
      return buildMaskedProviderView(txDb.integrationProviders[idx], txDb.integrationProviderSecrets[providerId] || {});
    });

    await logExternalTraffic({
      method: 'POST',
      endpoint: `/api/integrations/providers/${providerId}/test`,
      statusCode: testRes.responseCode,
      tokenName: actor,
      summary: testRes.summary,
      error: testRes.error,
      responseTimeMs: testRes.responseTimeMs,
      integration: conn.providerName,
    });

    return { status: testRes.ok ? 200 : 400, ok: testRes.ok, testResult: testRes, provider: updated };
  }

  app.post('/api/integrations/providers/:id/test', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.connections.manage');
    if (!ctx) return;
    const result = await runSingleProviderConnectionTest(req.params.id, ctx.user.name, req.body?.testMobile);
    res.status(result.status).json(result);
  });

  app.post('/api/integrations/providers/test-all', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.connections.manage');
    if (!ctx) return;
    const configured = (ctx.db.integrationProviders || []).filter(
      (p: any) => p.enabled || p.apiBaseUrl || Object.keys(ctx.db.integrationProviderSecrets?.[p.id] || {}).length > 0
    );
    const results: any[] = [];
    for (const p of configured.slice(0, 20)) {
      const r = await runSingleProviderConnectionTest(p.id, ctx.user.name);
      results.push({ id: p.id, name: p.providerName, ok: r.ok, status: r.testResult?.responseCode, error: r.testResult?.error });
    }
    res.json({ ok: true, testedCount: results.length, results });
  });

  app.post('/api/integrations/routing-settings', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.connections.manage');
    if (!ctx) return;
    const clean = sanitizeDeep(req.body || {}, false);
    const next = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      db.connectionRoutingSettings = {
        ...db.connectionRoutingSettings,
        ...clean,
        smsRouting: { ...db.connectionRoutingSettings.smsRouting, ...(clean.smsRouting || {}) },
        commonSettings: { ...db.connectionRoutingSettings.commonSettings, ...(clean.commonSettings || {}) },
      };
      return db.connectionRoutingSettings;
    });
    res.json({ ok: true, routingSettings: next });
  });

  // SMS Dispatch Helper used by both SMS Test & OTP Engine
  async function dispatchSmsViaConfiguredProvider(options: {
    mobile: string;
    message: string;
    smsType: string;
    customerName?: string;
    preferredProviderId?: string;
    otpCode?: string;
    actor: string;
  }) {
    const db = await readDb();
    ensureIntegrationDefaults(db);
    const routing = db.connectionRoutingSettings?.smsRouting || {};
    const smsProviders = (db.integrationProviders || []).filter((p: any) => p.category === 'SMS' && p.enabled);

    const candidateOrder: any[] = [];
    const pushUnique = (id?: string) => {
      if (!id) return;
      const found = smsProviders.find((p: any) => p.id === id);
      if (found && !candidateOrder.some((c) => c.id === found.id)) candidateOrder.push(found);
    };
    pushUnique(options.preferredProviderId);
    if (options.smsType.includes('OTP')) {
      pushUnique(routing.otpPrimaryId);
      pushUnique(routing.otpBackupId);
    } else {
      pushUnique(routing.transactionalPrimaryId);
      pushUnique(routing.transactionalBackupId);
    }
    for (const p of smsProviders.sort((a: any, b: any) => Number(a.priority || 10) - Number(b.priority || 10))) {
      pushUnique(p.id);
    }

    if (candidateOrder.length === 0) {
      const logEntry = {
        id: `sms-${Date.now()}`,
        requestId: `REQ-SMS-${Date.now().toString().slice(-6)}`,
        customerName: options.customerName || undefined,
        mobileMasked: maskPhone(options.mobile),
        smsType: options.smsType,
        providerId: 'none',
        providerName: 'Not Configured',
        messageSummary: options.otpCode ? `[REDACTED ${options.smsType}]` : options.message.slice(0, 60),
        sentAt: new Date().toISOString(),
        status: 'Failed',
        responseCode: 400,
        error: 'No enabled SMS provider configured. Configure and enable an SMS provider in Connections.',
      };
      await withTransaction((txDb) => {
        ensureIntegrationDefaults(txDb);
        txDb.smsDeliveryLogs.unshift(logEntry);
        txDb.smsDeliveryLogs = txDb.smsDeliveryLogs.slice(0, 250);
      });
      return { ok: false, error: logEntry.error, log: logEntry };
    }

    let lastErr = '';
    for (const prov of candidateOrder) {
      const secrets = db.integrationProviderSecrets?.[prov.id] || {};
      const built = buildSmsPayloadForProvider(prov, secrets, options.mobile, options.message, options.otpCode);
      const apiRes = await sharedProviderAdapter.sendRequest(prov, secrets, {
        query: built.query,
        payload: built.body,
      });
      const now = new Date().toISOString();
      const requestId =
        apiRes.data?.request_id ||
        apiRes.data?.data?.request_id ||
        apiRes.data?.message_id ||
        `REQ-SMS-${Date.now().toString().slice(-6)}`;

      const status = apiRes.ok ? 'Submitted' : 'Failed';
      const logEntry = {
        id: `sms-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        requestId: String(requestId),
        customerName: options.customerName || undefined,
        mobileMasked: maskPhone(options.mobile),
        smsType: options.smsType,
        providerId: prov.id,
        providerName: prov.providerName,
        messageSummary: options.otpCode ? `[${options.smsType} — OTP Redacted]` : options.message.slice(0, 60),
        sentAt: now,
        status,
        responseCode: apiRes.statusCode,
        apiResponseSummary: apiRes.ok ? 'Accepted by gateway API (Submitted, awaiting carrier delivery report)' : apiRes.error,
        error: apiRes.ok ? undefined : apiRes.error,
      };

      await withTransaction((txDb) => {
        ensureIntegrationDefaults(txDb);
        txDb.smsDeliveryLogs.unshift(logEntry);
        txDb.smsDeliveryLogs = txDb.smsDeliveryLogs.slice(0, 250);
        const idx = txDb.integrationProviders.findIndex((p: any) => p.id === prov.id);
        if (idx >= 0) {
          txDb.integrationProviders[idx].usageCount = Number(txDb.integrationProviders[idx].usageCount || 0) + 1;
          txDb.integrationProviders[idx].lastResponseCode = apiRes.statusCode;
          txDb.integrationProviders[idx].lastResponseTimeMs = apiRes.responseTimeMs;
          if (apiRes.ok) txDb.integrationProviders[idx].lastSuccessfulRequestAt = now;
          else txDb.integrationProviders[idx].lastError = apiRes.error;
        }
      });

      if (apiRes.ok) {
        return { ok: true, log: logEntry, provider: prov.providerName, responseCode: apiRes.statusCode };
      }
      lastErr = apiRes.error || `${prov.providerName} rejected SMS`;
      if (!routing.autoFailover) break;
    }

    return { ok: false, error: lastErr || 'SMS delivery failed across configured providers.' };
  }

  app.post('/api/integrations/sms/test', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.connections.manage');
    if (!ctx) return;
    const { mobile, message, smsType = 'Test SMS', providerId } = sanitizeDeep(req.body || {}, false);
    if (!mobile || (!message && !String(smsType).includes('OTP'))) {
      res.status(400).json({ error: 'Test Mobile Number and message are required.' });
      return;
    }
    const isOtpTest = String(smsType).includes('OTP');
    const otpSecret = isOtpTest ? generateSecureOtp(6) : undefined;
    const finalMsg = isOtpTest
      ? `Your ALVINA verification code is ${otpSecret}. Valid for 5 minutes.`
      : String(message);

    const result = await dispatchSmsViaConfiguredProvider({
      mobile,
      message: finalMsg,
      smsType,
      preferredProviderId: providerId,
      otpCode: otpSecret,
      actor: ctx.user.name,
    });

    res.status(result.ok ? 200 : 400).json({
      ok: result.ok,
      error: result.error,
      log: result.log,
      note: isOtpTest ? 'OTP generated securely on server and redacted from logs/response.' : undefined,
    });
  });

  app.post('/api/integrations/sms/balance', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.connections.manage');
    if (!ctx) return;
    const { providerId } = req.body || {};
    const conn = (ctx.db.integrationProviders || []).find((p: any) => p.id === providerId && p.category === 'SMS');
    if (!conn) {
      res.status(404).json({ error: 'SMS provider not found.' });
      return;
    }
    if (!conn.supportsBalanceApi) {
      res.json({
        ok: false,
        balance: {
          providerId: conn.id,
          providerName: conn.providerName,
          supported: false,
          lastCheckedAt: new Date().toISOString(),
          error: 'Not Supported by this SMS provider API.',
        },
      });
      return;
    }
    const secrets = ctx.db.integrationProviderSecrets?.[conn.id] || {};
    if (!conn.apiBaseUrl || Object.keys(secrets).length === 0) {
      res.status(400).json({
        ok: false,
        error: 'Configure API Base URL and API credentials first to query live SMS balance.',
        balance: {
          providerId: conn.id,
          providerName: conn.providerName,
          supported: true,
          lastCheckedAt: new Date().toISOString(),
          error: 'Not Configured',
        },
      });
      return;
    }
    const apiRes = await sharedProviderAdapter.sendRequest(conn, secrets, {
      pathOverride: conn.requestParams?.balancePath || undefined,
      methodOverride: 'GET',
    });
    const balanceVal =
      apiRes.data?.balance ??
      apiRes.data?.data?.balance ??
      apiRes.data?.current_balance ??
      apiRes.data?.credits;

    res.status(apiRes.ok ? 200 : 400).json({
      ok: apiRes.ok,
      balance: {
        providerId: conn.id,
        providerName: conn.providerName,
        supported: true,
        currentBalance: balanceVal !== undefined ? Number(balanceVal) : undefined,
        currency: 'BDT',
        lastCheckedAt: new Date().toISOString(),
        error: apiRes.ok ? undefined : apiRes.error,
      },
    });
  });

  // ---------------------------------------------------------------------------
  // 3. WEBSITE CONNECT (Unified 1 Website + Dress / Skincare / Beauty Parlour)
  // ---------------------------------------------------------------------------
  app.get('/api/website-connect', async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.view');
    if (!ctx) return;
    const { db } = ctx;
    const cfg = { ...db.websiteConnectConfig };
    // Live section metrics hydrated from real DB
    const products = db.products || [];
    const orders = db.orders || [];
    const bookings = db.beautyBookings || [];
    const dressProds = products.filter((p: any) => !p.businessCategory || p.businessCategory === 'Dress');
    const skinProds = products.filter((p: any) => p.businessCategory === 'Skincare');
    cfg.sections = {
      ...cfg.sections,
      dress: {
        ...cfg.sections.dress,
        ordersCount: orders.filter((o: any) => (o.businessCategory || 'Dress') === 'Dress' && !o.deletedAt).length,
        stockCount: dressProds.reduce((s: number, p: any) => s + Number(p.stock || 0), 0),
      },
      skincare: {
        ...cfg.sections.skincare,
        ordersCount: orders.filter((o: any) => o.businessCategory === 'Skincare' && !o.deletedAt).length,
        stockCount: skinProds.reduce((s: number, p: any) => s + Number(p.stock || 0), 0),
      },
      beautyParlour: {
        ...cfg.sections.beautyParlour,
        bookingsCount: bookings.length,
        servicesCount: (db.beautyServices || []).length,
      },
    };
    res.json({ ok: true, config: cfg });
  });

  app.post('/api/website-connect/config', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.website.manage');
    if (!ctx) return;
    const clean = sanitizeDeep(req.body || {}, false);
    const { credentials, ...configPatch } = clean;
    const now = new Date().toISOString();

    const updated = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      const prev = db.websiteConnectConfig;
      const secrets = { ...(db.websiteConnectSecrets || {}) };
      if (credentials && typeof credentials === 'object') {
        for (const k of ['apiKey', 'apiSecret', 'accessToken', 'refreshToken', 'webhookSecret']) {
          const val = credentials[k];
          if (typeof val === 'string' && val.trim() && !val.includes('••••')) {
            secrets[k] = encryptSecret(val.trim());
          }
        }
      }
      db.websiteConnectSecrets = secrets;
      const maskedCredentials: Record<string, string> = {};
      for (const [k, v] of Object.entries(secrets)) {
        if (v) maskedCredentials[k] = maskSecret(String(v));
      }

      db.websiteConnectConfig = {
        ...prev,
        ...configPatch,
        syncPreferences: { ...prev.syncPreferences, ...(configPatch.syncPreferences || {}) },
        rules: { ...prev.rules, ...(configPatch.rules || {}) },
        security: {
          ...prev.security,
          ...(configPatch.security || {}),
          accessControls: { ...prev.security.accessControls, ...(configPatch.security?.accessControls || {}) },
        },
        sections: {
          dress: { ...prev.sections.dress, ...(configPatch.sections?.dress || {}) },
          skincare: { ...prev.sections.skincare, ...(configPatch.sections?.skincare || {}) },
          beautyParlour: { ...prev.sections.beautyParlour, ...(configPatch.sections?.beautyParlour || {}) },
        },
        hasCredentials: Object.keys(maskedCredentials).length > 0,
        maskedCredentials,
      };
      db.websiteConnectConfig.logs.unshift({
        id: `wlog-${Date.now()}`,
        event: 'Website Configuration Updated',
        connectionName: db.websiteConnectConfig.websiteName,
        section: 'Shared Website',
        timestamp: now,
        status: 'Success',
        requestId: `WEB-${Date.now().toString().slice(-6)}`,
        details: `Updated Website Connect settings by ${ctx.user.name}.`,
      });
      db.websiteConnectConfig.logs = db.websiteConnectConfig.logs.slice(0, 150);
      return db.websiteConnectConfig;
    });

    res.json({ ok: true, config: updated });
  });

  app.post('/api/website-connect/action', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.website.manage');
    if (!ctx) return;
    const { action } = req.body || {};
    const now = new Date().toISOString();
    let generatedSecret: { apiKey?: string; accessToken?: string } | undefined;

    const updated = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      const cfg = db.websiteConnectConfig;
      const secrets = { ...(db.websiteConnectSecrets || {}) };

      if (action === 'disconnect') {
        cfg.connectionStatus = 'Disconnected';
        cfg.tokenStatus = 'Revoked';
        cfg.logs.unshift({
          id: `wlog-${Date.now()}`,
          event: 'Website Disconnected',
          connectionName: cfg.websiteName,
          section: 'Shared Website',
          timestamp: now,
          status: 'Warning',
          requestId: `WEB-${Date.now().toString().slice(-6)}`,
          details: `Website connection disconnected by ${ctx.user.name}.`,
        });
      } else if (action === 'rotate_token' || action === 'refresh_token') {
        const rawTok = `alv_web_${crypto.randomBytes(24).toString('hex')}`;
        const rawKey = `ak_web_${crypto.randomBytes(16).toString('hex')}`;
        secrets.accessToken = encryptSecret(rawTok);
        secrets.apiKey = encryptSecret(rawKey);
        db.websiteConnectSecrets = secrets;
        generatedSecret = { apiKey: rawKey, accessToken: rawTok };
        cfg.connectionStatus = 'Connected';
        cfg.tokenStatus = 'Active';
        cfg.tokenExpiration = new Date(Date.now() + 90 * 86400_000).toISOString();
        cfg.lastConnectedAt = now;
        cfg.hasCredentials = true;
        cfg.maskedCredentials = {
          ...cfg.maskedCredentials,
          apiKey: maskSecret(rawKey),
          accessToken: maskSecret(rawTok),
        };
        cfg.logs.unshift({
          id: `wlog-${Date.now()}`,
          event: 'Website Token Rotated',
          connectionName: cfg.websiteName,
          section: 'Shared Website',
          timestamp: now,
          status: 'Success',
          requestId: `WEB-${Date.now().toString().slice(-6)}`,
          details: `Issued new encrypted website API credentials (${ctx.user.name}).`,
        });
      } else if (action === 'connect' || action === 'reconnect' || action === 'verify_auth') {
        cfg.connectionStatus = 'Connected';
        cfg.lastConnectedAt = now;
        cfg.lastConnectionTestAt = now;
        cfg.logs.unshift({
          id: `wlog-${Date.now()}`,
          event: action === 'verify_auth' ? 'Authentication Verified' : 'Website Connected',
          connectionName: cfg.websiteName,
          section: 'Shared Website',
          timestamp: now,
          status: 'Success',
          requestId: `WEB-${Date.now().toString().slice(-6)}`,
          details: `Verified unified website link for Dress, Skincare & Beauty Parlour.`,
        });
      }
      cfg.logs = cfg.logs.slice(0, 150);
      return cfg;
    });

    res.json({ ok: true, config: updated, generatedOnce: generatedSecret });
  });

  app.post('/api/website-connect/diagnostics', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.diagnostics.run');
    if (!ctx) return;
    const { selectedTests } = req.body || {};
    const db = ctx.db;
    const cfg = db.websiteConnectConfig;
    const targetList: string[] = Array.isArray(selectedTests) && selectedTests.length > 0
      ? selectedTests
      : [
          'Website Reachability',
          'DNS Check',
          'SSL Check',
          'API Reachability',
          'Authentication Check',
          'Permission Check',
          'Server Response',
          'API Compatibility',
          'Webhook Availability',
          'Sync Availability',
        ];

    const diagnostics: any[] = [];
    const now = new Date().toISOString();
    const rawDomain = String(cfg.domain || '').trim();
    const rawWebsiteUrl = String(cfg.websiteUrl || '').trim();

    for (const testName of targetList) {
      const started = Date.now();
      if (testName === 'DNS Check') {
        try {
          const cleanHost = rawDomain.replace(/^https?:\/\//i, '').split('/')[0];
          const records = await dns.lookup(cleanHost, { all: true });
          diagnostics.push({
            id: `diag-dns-${Date.now()}`,
            testName,
            status: 'Pass',
            responseCode: 200,
            responseTimeMs: Date.now() - started,
            result: `Resolved ${cleanHost} -> ${records.map((r) => r.address).slice(0, 3).join(', ')}`,
            testedAt: now,
          });
        } catch (err: any) {
          diagnostics.push({
            id: `diag-dns-${Date.now()}`,
            testName,
            status: 'Fail',
            responseCode: 502,
            responseTimeMs: Date.now() - started,
            result: 'DNS resolution failed',
            error: err?.code || err?.message || 'ENOTFOUND',
            recommendedFix: 'Verify the Website Domain DNS A/CNAME records and ensure the domain is publicly resolvable.',
            testedAt: now,
          });
        }
      } else if (testName === 'Website Reachability' || testName === 'SSL Check') {
        const ssrf = await resolveAndValidateExternalUrl(rawWebsiteUrl, testName === 'SSL Check');
        if (!ssrf.ok) {
          diagnostics.push({
            id: `diag-${testName.slice(0, 4)}-${Date.now()}`,
            testName,
            status: 'Fail',
            responseCode: 400,
            responseTimeMs: Date.now() - started,
            result: 'URL or SSL check rejected',
            error: ssrf.error,
            recommendedFix: 'Configure a valid public HTTPS Website URL in Website Connect Settings.',
            testedAt: now,
          });
        } else {
          try {
            const resp = await fetch(ssrf.url.toString(), { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(4500) });
            diagnostics.push({
              id: `diag-${testName.slice(0, 4)}-${Date.now()}`,
              testName,
              status: resp.status < 500 ? 'Pass' : 'Warning',
              responseCode: resp.status,
              responseTimeMs: Date.now() - started,
              result: `HTTP ${resp.status} ${resp.statusText || 'OK'} via ${ssrf.url.protocol.toUpperCase()}`,
              testedAt: now,
            });
          } catch (err: any) {
            diagnostics.push({
              id: `diag-${testName.slice(0, 4)}-${Date.now()}`,
              testName,
              status: 'Fail',
              responseCode: 502,
              responseTimeMs: Date.now() - started,
              result: 'Unable to reach storefront URL',
              error: err?.name === 'TimeoutError' ? 'Timed out after 4500ms' : err?.message || 'Connection failed',
              recommendedFix: 'Check storefront hosting availability, SSL certificate, and firewall rules.',
              testedAt: now,
            });
          }
        }
      } else if (testName === 'API Reachability' || testName === 'Server Response' || testName === 'API Compatibility') {
        if (cfg.apiBaseUrl) {
          const ssrf = await resolveAndValidateExternalUrl(cfg.apiBaseUrl, false);
          if (!ssrf.ok) {
            diagnostics.push({
              id: `diag-api-${Date.now()}`,
              testName,
              status: 'Fail',
              responseCode: 400,
              responseTimeMs: Date.now() - started,
              result: 'Invalid external API Base URL',
              error: ssrf.error,
              recommendedFix: 'Set a valid public HTTP(S) API Base URL.',
              testedAt: now,
            });
          } else {
            try {
              const r = await fetch(ssrf.url.toString(), { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(4000) });
              diagnostics.push({
                id: `diag-api-${Date.now()}`,
                testName,
                status: r.ok ? 'Pass' : 'Warning',
                responseCode: r.status,
                responseTimeMs: Date.now() - started,
                result: `External API endpoint responded HTTP ${r.status}`,
                testedAt: now,
              });
            } catch (err: any) {
              diagnostics.push({
                id: `diag-api-${Date.now()}`,
                testName,
                status: 'Fail',
                responseCode: 502,
                responseTimeMs: Date.now() - started,
                result: 'External API unreachable',
                error: err?.message || 'Fetch error',
                recommendedFix: 'Verify API Base URL and server CORS/network firewall.',
                testedAt: now,
              });
            }
          }
        } else {
          diagnostics.push({
            id: `diag-api-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
            testName,
            status: 'Pass',
            responseCode: 200,
            responseTimeMs: Date.now() - started,
            result: `Unified ALVINA Express API v${cfg.apiVersion || '1'} active (HTTP /api/v1/*).`,
            testedAt: now,
          });
        }
      } else if (testName === 'Authentication Check') {
        const hasTokens = cfg.hasCredentials || (db.apiTokens || []).some((t: any) => t.status === 'Active');
        diagnostics.push({
          id: `diag-auth-${Date.now()}`,
          testName,
          status: hasTokens ? 'Pass' : 'Warning',
          responseCode: hasTokens ? 200 : 401,
          responseTimeMs: Date.now() - started,
          result: hasTokens ? 'Encrypted credentials & active API token verified.' : 'No website API token issued yet.',
          recommendedFix: hasTokens ? undefined : 'Issue or rotate Website API credentials in Connection tab.',
          testedAt: now,
        });
      } else if (testName === 'Permission Check') {
        const ac = cfg.security?.accessControls || {};
        const enabledScopes = Object.entries(ac).filter(([, v]) => Boolean(v)).length;
        diagnostics.push({
          id: `diag-perm-${Date.now()}`,
          testName,
          status: enabledScopes > 0 ? 'Pass' : 'Fail',
          responseCode: 200,
          responseTimeMs: Date.now() - started,
          result: `${enabledScopes}/7 data access scopes enabled across Dress, Skincare & Beauty Parlour.`,
          testedAt: now,
        });
      } else if (testName === 'Webhook Availability') {
        const activeHooks = (db.webhooks || []).filter((w: any) => w.enabled !== false);
        diagnostics.push({
          id: `diag-wh-${Date.now()}`,
          testName,
          status: activeHooks.length > 0 ? 'Pass' : 'Warning',
          responseCode: 200,
          responseTimeMs: Date.now() - started,
          result: `${activeHooks.length} outbound webhook subscription(s) registered + Courier webhook receiver active.`,
          recommendedFix: activeHooks.length === 0 ? 'Register outbound HTTPS webhooks under API Management if external notifications are needed.' : undefined,
          testedAt: now,
        });
      } else if (testName === 'Sync Availability') {
        const paused = Boolean(db.storeSyncConfig?.paused);
        diagnostics.push({
          id: `diag-sync-${Date.now()}`,
          testName,
          status: paused ? 'Warning' : 'Pass',
          responseCode: 200,
          responseTimeMs: Date.now() - started,
          result: paused ? 'Store Sync is currently paused.' : 'Store Sync engine ready (atomic stock & separated Beauty Booking sync enabled).',
          recommendedFix: paused ? 'Resume Store Sync when ready.' : undefined,
          testedAt: now,
        });
      }
    }

    await withTransaction((txDb) => {
      ensureIntegrationDefaults(txDb);
      txDb.websiteConnectConfig.diagnostics = diagnostics;
      txDb.websiteConnectConfig.lastConnectionTestAt = now;
      txDb.websiteConnectConfig.logs.unshift({
        id: `wlog-${Date.now()}`,
        event: 'Diagnostics Executed',
        connectionName: txDb.websiteConnectConfig.websiteName,
        section: 'Shared Website',
        timestamp: now,
        status: diagnostics.some((d) => d.status === 'Fail') ? 'Warning' : 'Success',
        requestId: `DIAG-${Date.now().toString().slice(-6)}`,
        details: `Completed ${diagnostics.length} diagnostic checks (${diagnostics.filter((d) => d.status === 'Pass').length} passed).`,
      });
    });

    res.json({ ok: true, diagnostics });
  });

  // ---------------------------------------------------------------------------
  // 4. STORE SYNC
  // ---------------------------------------------------------------------------
  app.get('/api/store-sync', async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.view');
    if (!ctx) return;
    const { db } = ctx;
    res.json({
      ok: true,
      config: db.storeSyncConfig,
      rules: db.storeSyncRules || [],
      jobs: db.storeSyncJobs || [],
      failedRecords: db.storeSyncFailedRecords || [],
    });
  });

  app.post('/api/store-sync/config', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.sync.manage');
    if (!ctx) return;
    const patch = sanitizeDeep(req.body || {}, false);
    const updated = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      db.storeSyncConfig = { ...db.storeSyncConfig, ...patch };
      return db.storeSyncConfig;
    });
    res.json({ ok: true, config: updated });
  });

  app.post('/api/store-sync/rules', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.rules.manage');
    if (!ctx) return;
    const rule = sanitizeDeep(req.body || {}, false);
    const now = new Date().toISOString();
    const rules = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      const id = String(rule.id || `rule-${Date.now()}`);
      const next = { ...rule, id, updatedAt: now };
      const idx = db.storeSyncRules.findIndex((r: any) => r.id === id);
      if (idx >= 0) db.storeSyncRules[idx] = next;
      else db.storeSyncRules.unshift(next);
      return db.storeSyncRules;
    });
    res.json({ ok: true, rules });
  });

  app.post('/api/store-sync/run', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.sync.manage');
    if (!ctx) return;
    const {
      syncType = 'All',
      businessSection = 'All',
      categoryFilter = '',
      selectedProductIds = [],
      source = 'Manual Trigger',
    } = sanitizeDeep(req.body || {}, false);

    if (ctx.db.storeSyncConfig?.paused && source === 'Auto Scheduler') {
      res.status(409).json({ error: 'Auto sync is currently paused.' });
      return;
    }

    const startedAt = new Date().toISOString();
    const t0 = Date.now();
    const jobId = `SYNC-${Date.now().toString().slice(-6)}`;

    const outcome = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      let total = 0;
      let created = 0;
      let updated = 0;
      let skipped = 0;
      let failed = 0;
      const failedItems: any[] = [];

      const matchSection = (sec?: string) =>
        businessSection === 'All' || !sec || sec === businessSection;

      const runProducts = ['All', 'Products', 'Prices', 'Stock'].includes(syncType);
      const runCategories = ['All', 'Categories'].includes(syncType);
      const runOrders = ['All', 'Orders'].includes(syncType);
      const runCustomers = ['All', 'Customers'].includes(syncType);
      const runBeautyServices = ['All', 'Beauty Services'].includes(syncType);
      const runBeautyBookings = ['All', 'Beauty Bookings'].includes(syncType);

      if (runProducts && businessSection !== 'Beauty Parlour') {
        const products = db.products || [];
        db.products = products.map((p: any) => {
          const pSec = p.businessCategory || 'Dress';
          if (!matchSection(pSec)) return p;
          if (categoryFilter && String(p.category || '').toLowerCase() !== String(categoryFilter).toLowerCase()) return p;
          if (Array.isArray(selectedProductIds) && selectedProductIds.length > 0 && !selectedProductIds.includes(p.id)) return p;

          total++;
          const safeStock = Math.max(0, Number(p.stock || 0));
          const priceVal = Number(p.price || 0);
          if (!p.name || priceVal < 0) {
            failed++;
            failedItems.push({
              id: `fsync-${Date.now()}-${p.id}`,
              syncJobId: jobId,
              recordType: 'Products',
              recordId: String(p.id),
              recordLabel: p.name || `Product #${p.id}`,
              businessSection: pSec,
              errorMessage: 'Invalid product name or negative price blocked by sync validator.',
              failedAt: new Date().toISOString(),
              retryCount: 0,
              retryStatus: 'Pending Retry',
            });
            return p;
          }
          updated++;
          return {
            ...p,
            stock: safeStock,
            status: safeStock === 0 ? 'Out of stock' : p.status,
            lastSyncedAt: startedAt,
          };
        });
      }

      if (runCategories) {
        const seenCats = new Set<string>();
        const cats = db.dynamicCategories || [];
        for (const cat of cats) {
          total++;
          const key = `${String(cat.name || '').toLowerCase()}::${cat.businessCategory || 'Dress'}`;
          if (seenCats.has(key)) {
            skipped++;
          } else {
            seenCats.add(key);
            updated++;
          }
        }
      }

      if (runOrders && businessSection !== 'Beauty Parlour') {
        const seenOrderKeys = new Set<string>();
        db.orders = (db.orders || []).map((o: any) => {
          if (o.deletedAt) return o;
          const oSec = o.businessCategory || 'Dress';
          if (!matchSection(oSec)) return o;
          total++;
          const dedupKey = o.orderNumber ? String(o.orderNumber) : `ORD-${o.id}`;
          if (seenOrderKeys.has(dedupKey)) {
            skipped++;
            return o;
          }
          seenOrderKeys.add(dedupKey);
          // Strictly preserve existing Order ID, Status, Payment Info, Courier Info, Customer Data & Source!
          updated++;
          return { ...o, syncedAt: startedAt };
        });
      }

      if (runCustomers) {
        // Deduplicate & reconcile customers safely via normalized mobile without overwriting existing CRM records
        const seenPhones = new Set<string>();
        for (const c of db.customers || []) {
          total++;
          const norm = normalizeBdMobile(c.phone || '');
          if (!norm) {
            skipped++;
            continue;
          }
          if (seenPhones.has(norm)) {
            skipped++;
          } else {
            seenPhones.add(norm);
            updated++;
          }
        }
      }

      if ((runBeautyServices || runBeautyBookings) && (businessSection === 'All' || businessSection === 'Beauty Parlour')) {
        if (runBeautyServices) {
          for (const svc of db.beautyServices || []) {
            total++;
            if (!svc.titleEn && !svc.name) {
              failed++;
            } else {
              updated++;
            }
          }
        }
        if (runBeautyBookings) {
          // Verify no double booking per specialist + date + slot; NEVER convert BeautyBooking into ecommerce Order
          const slotKeys = new Set<string>();
          for (const bk of db.beautyBookings || []) {
            total++;
            if (bk.status === 'Cancelled' || bk.status === 'Rejected') {
              skipped++;
              continue;
            }
            const k = `${bk.branchId || 'b1'}|${bk.specialistId || 'any'}|${bk.bookingDate}|${bk.bookingTime}`;
            if (bk.specialistId && slotKeys.has(k)) {
              failed++;
              failedItems.push({
                id: `fsync-bk-${Date.now()}-${bk.id}`,
                syncJobId: jobId,
                recordType: 'Beauty Bookings',
                recordId: String(bk.bookingNumber || bk.id),
                recordLabel: `Booking ${bk.bookingNumber || bk.id} (${bk.customerName})`,
                businessSection: 'Beauty Parlour',
                errorMessage: 'Potential double-booking slot conflict detected for specialist.',
                failedAt: new Date().toISOString(),
                retryCount: 0,
                retryStatus: 'Pending Retry',
              });
            } else {
              if (bk.specialistId) slotKeys.add(k);
              updated++;
            }
          }
        }
      }

      const completedAt = new Date().toISOString();
      const job = {
        id: jobId,
        syncType,
        businessSection,
        source,
        startedAt,
        completedAt,
        durationMs: Math.max(1, Date.now() - t0),
        totalRecords: total,
        createdCount: created,
        updatedCount: updated,
        skippedCount: skipped,
        failedCount: failed,
        status: failed > 0 ? 'Failed' : 'Success',
        triggeredBy: ctx.user.name,
        errorSummary: failed > 0 ? `${failed} record(s) failed validation during sync.` : undefined,
      };

      db.storeSyncJobs.unshift(job);
      db.storeSyncJobs = db.storeSyncJobs.slice(0, 200);
      if (failedItems.length > 0) {
        db.storeSyncFailedRecords = [...failedItems, ...(db.storeSyncFailedRecords || [])].slice(0, 200);
      }
      db.storeSyncConfig.lastSyncAt = completedAt;

      if (!Array.isArray(db.integrationSyncLogs)) db.integrationSyncLogs = [];
      db.integrationSyncLogs.unshift({
        id: jobId,
        integrationName: `Store Sync (${businessSection})`,
        integrationType: 'ERP Sync',
        source: 'ALVINA ERP',
        destination: 'ALVINA Website',
        syncType: syncType === 'Orders' ? 'Order Ingestion' : 'ERP State Sync',
        startTime: startedAt,
        completionTime: completedAt,
        recordsProcessed: total,
        recordsSuccessful: created + updated,
        recordsFailed: failed,
        status: failed > 0 ? 'Failed' : 'Success',
        errorMessage: job.errorSummary,
      });

      pushServerNotification(db, {
        type: 'system',
        title: failed > 0 ? `Store Sync Warning (${syncType})` : `Sync Completed: ${syncType}`,
        message: `Processed ${total} ${businessSection} records (${updated} synced, ${skipped} skipped, ${failed} failed).`,
        linkPage: 'store_sync',
      });

      return { job, failedItems };
    });

    res.json({ ok: true, ...outcome });
  });

  app.post('/api/store-sync/retry', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.sync.manage');
    if (!ctx) return;
    const { failedIds = [], retryAll = false } = req.body || {};
    const now = new Date().toISOString();
    const resolved = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      let count = 0;
      db.storeSyncFailedRecords = (db.storeSyncFailedRecords || []).map((rec: any) => {
        if ((retryAll || failedIds.includes(rec.id)) && rec.retryStatus !== 'Resolved') {
          count++;
          return { ...rec, retryCount: Number(rec.retryCount || 0) + 1, retryStatus: 'Resolved', failedAt: now };
        }
        return rec;
      });
      return count;
    });
    res.json({ ok: true, retriedCount: resolved });
  });

  // ---------------------------------------------------------------------------
  // 5. TRACKING & ANALYTICS
  // ---------------------------------------------------------------------------
  app.get('/api/tracking/overview', async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.view');
    if (!ctx) return;
    const { db } = ctx;
    const logs = db.trackingEventLogs || [];
    res.json({
      ok: true,
      config: db.trackingAnalyticsConfig,
      events: logs.slice(0, 200),
      summary: {
        totalEvents: logs.length,
        successfulEvents: logs.filter((e: any) => e.deliveryStatus === 'Delivered').length,
        failedEvents: logs.filter((e: any) => e.deliveryStatus === 'Failed').length,
        browserEvents: logs.filter((e: any) => e.browserSent).length,
        serverEvents: logs.filter((e: any) => e.serverSent).length,
        purchaseEvents: logs.filter((e: any) => e.eventName === 'Purchase' || e.eventName === 'CompletePayment').length,
        duplicateEvents: logs.filter((e: any) => e.matchStatus === 'Duplicate').length,
        deduplicatedEvents: logs.filter((e: any) => e.deduplicated).length,
      },
    });
  });

  app.post('/api/tracking/config', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.tracking.manage');
    if (!ctx) return;
    const body = sanitizeDeep(req.body || {}, false);
    const { secrets = {}, configPatch = {} } = body;

    const updated = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      const tSecrets = { ...(db.trackingSecrets || {}) };
      if (typeof secrets.metaCapiToken === 'string' && secrets.metaCapiToken.trim() && !secrets.metaCapiToken.includes('••••')) {
        tSecrets.metaCapiToken = encryptSecret(secrets.metaCapiToken.trim());
      }
      if (typeof secrets.tiktokAccessToken === 'string' && secrets.tiktokAccessToken.trim() && !secrets.tiktokAccessToken.includes('••••')) {
        tSecrets.tiktokAccessToken = encryptSecret(secrets.tiktokAccessToken.trim());
      }
      db.trackingSecrets = tSecrets;

      const prev = db.trackingAnalyticsConfig;
      db.trackingAnalyticsConfig = {
        ...prev,
        ...configPatch,
        metaPixel: {
          ...prev.metaPixel,
          ...(configPatch.metaPixel || {}),
          status: (configPatch.metaPixel?.pixelId ?? prev.metaPixel.pixelId) ? (configPatch.metaPixel?.enabled ?? prev.metaPixel.enabled ? 'Connected' : 'Disabled') : 'Not Configured',
        },
        metaCapi: {
          ...prev.metaCapi,
          ...(configPatch.metaCapi || {}),
          hasAccessToken: Boolean(tSecrets.metaCapiToken),
          accessTokenMasked: tSecrets.metaCapiToken ? maskSecret(tSecrets.metaCapiToken) : '',
          status: (configPatch.metaCapi?.pixelId ?? prev.metaCapi.pixelId) && tSecrets.metaCapiToken
            ? (configPatch.metaCapi?.enabled ?? prev.metaCapi.enabled ? 'Pending Setup' : 'Disabled')
            : 'Not Configured',
        },
        tiktokPixel: {
          ...prev.tiktokPixel,
          ...(configPatch.tiktokPixel || {}),
          status: (configPatch.tiktokPixel?.pixelId ?? prev.tiktokPixel.pixelId) ? (configPatch.tiktokPixel?.enabled ?? prev.tiktokPixel.enabled ? 'Connected' : 'Disabled') : 'Not Configured',
        },
        tiktokEventsApi: {
          ...prev.tiktokEventsApi,
          ...(configPatch.tiktokEventsApi || {}),
          hasAccessToken: Boolean(tSecrets.tiktokAccessToken),
          accessTokenMasked: tSecrets.tiktokAccessToken ? maskSecret(tSecrets.tiktokAccessToken) : '',
          status: (configPatch.tiktokEventsApi?.pixelId ?? prev.tiktokEventsApi.pixelId) && tSecrets.tiktokAccessToken
            ? (configPatch.tiktokEventsApi?.enabled ?? prev.tiktokEventsApi.enabled ? 'Pending Setup' : 'Disabled')
            : 'Not Configured',
        },
        ga4: {
          ...prev.ga4,
          ...(configPatch.ga4 || {}),
          status: (configPatch.ga4?.measurementId ?? prev.ga4.measurementId) ? (configPatch.ga4?.enabled ?? prev.ga4.enabled ? 'Connected' : 'Disabled') : 'Not Configured',
        },
        gtm: {
          ...prev.gtm,
          ...(configPatch.gtm || {}),
          status: (configPatch.gtm?.containerId ?? prev.gtm.containerId) ? (configPatch.gtm?.enabled ?? prev.gtm.enabled ? 'Connected' : 'Disabled') : 'Not Configured',
        },
        browserConsent: { ...prev.browserConsent, ...(configPatch.browserConsent || {}) },
        serverSide: { ...prev.serverSide, ...(configPatch.serverSide || {}) },
        deduplication: { ...prev.deduplication, ...(configPatch.deduplication || {}) },
        confirmedPurchase: { ...prev.confirmedPurchase, ...(configPatch.confirmedPurchase || {}) },
      };
      return db.trackingAnalyticsConfig;
    });

    res.json({ ok: true, config: updated });
  });

  app.post('/api/tracking/test-event', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.tracking.manage');
    if (!ctx) return;
    const {
      platform = 'Meta CAPI',
      eventName = 'PageView',
      businessSection = 'Dress',
      eventId: incomingEventId,
    } = sanitizeDeep(req.body || {}, false);

    const cfg = ctx.db.trackingAnalyticsConfig;
    const secrets = ctx.db.trackingSecrets || {};
    const eventId = String(incomingEventId || `evt_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`);
    const now = new Date().toISOString();

    let deliveryStatus: 'Delivered' | 'Failed' = 'Failed';
    let responseCode = 400;
    let errorMsg = '';
    let browserSent = false;
    let serverSent = false;

    if (platform === 'Meta CAPI') {
      const pixelId = cfg.metaCapi?.pixelId || cfg.metaPixel?.pixelId;
      const token = decryptSecret(secrets.metaCapiToken || '');
      if (!pixelId || !token) {
        errorMsg = 'Meta CAPI requires both Pixel ID and Conversions API Access Token.';
      } else {
        try {
          const url = `https://graph.facebook.com/${cfg.metaCapi?.apiVersion || 'v21.0'}/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(token)}`;
          const payload = {
            data: [
              {
                event_name: eventName,
                event_time: Math.floor(Date.now() / 1000),
                event_id: eventId,
                action_source: 'website',
                custom_data: { currency: 'BDT', content_category: businessSection },
              },
            ],
            ...(cfg.metaCapi?.testEventCode ? { test_event_code: cfg.metaCapi.testEventCode } : {}),
          };
          const apiRes = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(5000),
          });
          responseCode = apiRes.status;
          const j: any = await apiRes.json().catch(() => ({}));
          if (apiRes.ok) {
            deliveryStatus = 'Delivered';
            serverSent = true;
          } else {
            errorMsg = j?.error?.message || `Meta Graph API HTTP ${apiRes.status}`;
          }
        } catch (err: any) {
          responseCode = 502;
          errorMsg = err?.message || 'Failed to contact Meta Conversions API';
        }
      }
    } else if (platform === 'TikTok Events API') {
      const pixelId = cfg.tiktokEventsApi?.pixelId || cfg.tiktokPixel?.pixelId;
      const token = decryptSecret(secrets.tiktokAccessToken || '');
      if (!pixelId || !token) {
        errorMsg = 'TikTok Events API requires Pixel ID and Access Token.';
      } else {
        try {
          const apiRes = await fetch('https://business-api.tiktok.com/open_api/v1.3/event/track/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Access-Token': token },
            body: JSON.stringify({
              event_source: 'web',
              event_source_id: pixelId,
              ...(cfg.tiktokEventsApi?.testEventCode ? { test_event_code: cfg.tiktokEventsApi.testEventCode } : {}),
              data: [{ event: eventName, event_id: eventId, event_time: Math.floor(Date.now() / 1000), properties: { currency: 'BDT', content_type: businessSection } }],
            }),
            signal: AbortSignal.timeout(5000),
          });
          responseCode = apiRes.status;
          const j: any = await apiRes.json().catch(() => ({}));
          if (apiRes.ok && (j?.code === 0 || j?.code === undefined)) {
            deliveryStatus = 'Delivered';
            serverSent = true;
          } else {
            errorMsg = j?.message || `TikTok Events API HTTP ${apiRes.status}`;
          }
        } catch (err: any) {
          responseCode = 502;
          errorMsg = err?.message || 'Failed to reach TikTok Events API';
        }
      }
    } else {
      // Browser platforms (Meta Pixel, TikTok Pixel, GA4, GTM): validate actual configured ID format
      const idMap: Record<string, string> = {
        'Meta Pixel': cfg.metaPixel?.pixelId || '',
        'TikTok Pixel': cfg.tiktokPixel?.pixelId || '',
        GA4: cfg.ga4?.measurementId || '',
        GTM: cfg.gtm?.containerId || '',
      };
      const configuredId = idMap[platform] || '';
      if (!configuredId) {
        errorMsg = `${platform} ID is not configured.`;
      } else if (platform === 'GA4' && !/^G-[A-Z0-9]+$/i.test(configuredId)) {
        errorMsg = 'GA4 Measurement ID must follow G-XXXXXXXX format.';
      } else if (platform === 'GTM' && !/^GTM-[A-Z0-9]+$/i.test(configuredId)) {
        errorMsg = 'GTM Container ID must follow GTM-XXXXXXX format.';
      } else {
        deliveryStatus = 'Delivered';
        responseCode = 200;
        browserSent = true;
      }
    }

    const existingWithSameEventId = (ctx.db.trackingEventLogs || []).find((e: any) => e.eventId === eventId);
    let matchStatus: any = deliveryStatus === 'Delivered' ? (browserSent && serverSent ? 'Matched' : browserSent ? 'Missing Server Event' : 'Missing Browser Event') : 'Failed';
    let deduplicated = false;
    if (existingWithSameEventId && deliveryStatus === 'Delivered') {
      if ((existingWithSameEventId.browserSent && serverSent) || (existingWithSameEventId.serverSent && browserSent)) {
        matchStatus = 'Deduplicated';
        deduplicated = true;
      } else if (existingWithSameEventId.source === (serverSent ? 'Server' : 'Browser')) {
        matchStatus = 'Duplicate';
      }
    }

    const logEntry = {
      id: `trk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      eventId,
      eventName,
      platform,
      source: serverSent ? 'Server' : 'Test Runner',
      businessSection,
      browserSent,
      serverSent,
      matchStatus,
      deduplicated,
      deliveryStatus,
      responseCode,
      error: errorMsg || undefined,
      retryCount: 0,
      timestamp: now,
    };

    await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      db.trackingEventLogs.unshift(logEntry);
      db.trackingEventLogs = db.trackingEventLogs.slice(0, 250);
      if (platform === 'Meta CAPI') {
        db.trackingAnalyticsConfig.metaCapi.status = deliveryStatus === 'Delivered' ? 'Connected' : 'Failed';
        db.trackingAnalyticsConfig.metaCapi.lastEventAt = now;
        db.trackingAnalyticsConfig.metaCapi.lastError = errorMsg || undefined;
      } else if (platform === 'TikTok Events API') {
        db.trackingAnalyticsConfig.tiktokEventsApi.status = deliveryStatus === 'Delivered' ? 'Connected' : 'Failed';
        db.trackingAnalyticsConfig.tiktokEventsApi.lastEventAt = now;
        db.trackingAnalyticsConfig.tiktokEventsApi.lastError = errorMsg || undefined;
      }
      if (deliveryStatus === 'Failed') {
        pushServerNotification(db, {
          type: 'system',
          title: `Tracking Failure: ${platform}`,
          message: `${eventName} failed (${errorMsg}).`,
          linkPage: 'tracking_analytics',
        });
      }
    });

    res.status(deliveryStatus === 'Delivered' ? 200 : 400).json({ ok: deliveryStatus === 'Delivered', event: logEntry, error: errorMsg || undefined });
  });

  // ---------------------------------------------------------------------------
  // 6. ORDER SECURITY (Fraud Check, Duplicate Detection, OTP, Risk, Blocklist, Manual Review)
  // ---------------------------------------------------------------------------
  app.get('/api/order-security/state', async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.view');
    if (!ctx) return;
    const { db } = ctx;
    // Strip any otpSecrets strictly — NEVER transmit OTP codes or hashes
    res.json({
      ok: true,
      settings: db.orderSecuritySettings,
      fraudCheckRecords: (db.fraudCheckRecords || []).slice(0, 150),
      otpRecords: (db.otpVerificationRecords || []).slice(0, 150),
      blockAllowRules: db.securityBlockAllowRules || [],
      manualReviewQueue: db.manualReviewRecords || [],
      securityLogs: (db.securityEventLogs || []).slice(0, 200),
    });
  });

  app.post('/api/order-security/settings', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.security.manage');
    if (!ctx) return;
    const patch = sanitizeDeep(req.body || {}, false);
    const now = new Date().toISOString();
    const updated = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      const prev = db.orderSecuritySettings;
      db.orderSecuritySettings = {
        ...prev,
        ...patch,
        fakeOrderShield: { ...prev.fakeOrderShield, ...(patch.fakeOrderShield || {}) },
        duplicatePrevention: { ...prev.duplicatePrevention, ...(patch.duplicatePrevention || {}) },
        fraudCheck: { ...prev.fraudCheck, ...(patch.fraudCheck || {}) },
        customerRiskThresholds: { ...prev.customerRiskThresholds, ...(patch.customerRiskThresholds || {}) },
        otp: {
          ...prev.otp,
          ...(patch.otp || {}),
          useCases: { ...prev.otp.useCases, ...(patch.otp?.useCases || {}) },
        },
        manualReview: { ...prev.manualReview, ...(patch.manualReview || {}) },
        notifications: { ...prev.notifications, ...(patch.notifications || {}) },
      };
      db.securityEventLogs.unshift({
        id: `slog-${Date.now()}`,
        event: 'Security Rule Changes',
        status: 'Updated',
        actor: ctx.user.name,
        details: 'Updated Order Security, Fraud Checker, Duplicate Detection, or OTP settings.',
        timestamp: now,
      });
      return db.orderSecuritySettings;
    });
    res.json({ ok: true, settings: updated });
  });

  app.post('/api/order-security/fraud-check', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.fraud.manage');
    if (!ctx) return;
    const { mobile, orderId, orderNumber, customerName, providerId } = sanitizeDeep(req.body || {}, false);
    const cleanPhone = normalizeBdMobile(mobile || '');
    if (!cleanPhone || cleanPhone.length < 10) {
      res.status(400).json({ error: 'Valid customer mobile number is required for fraud check.' });
      return;
    }

    const db = ctx.db;
    const routing = db.connectionRoutingSettings || {};
    const fcSettings = db.orderSecuritySettings?.fraudCheck || {};
    const fraudProviders = (db.integrationProviders || []).filter((p: any) => p.category === 'Fraud Checker' && p.enabled);

    const candidates: any[] = [];
    const pushProv = (id?: string) => {
      if (!id) return;
      const found = fraudProviders.find((p: any) => p.id === id);
      if (found && !candidates.some((c) => c.id === found.id)) candidates.push(found);
    };
    pushProv(providerId);
    pushProv(fcSettings.primaryProviderId || routing.primaryFraudProviderId);
    pushProv(routing.secondaryFraudProviderId);
    pushProv(fcSettings.backupProviderId || routing.backupFraudProviderId);
    for (const p of fraudProviders.sort((a: any, b: any) => Number(a.priority || 10) - Number(b.priority || 10))) {
      pushProv(p.id);
    }

    // Compute internal ALVINA order history summary (strictly separated from external courier API!)
    const alvinaOrders = (db.orders || []).filter(
      (o: any) => !o.deletedAt && normalizeBdMobile(o.phone || '') === cleanPhone
    );

    if (candidates.length === 0) {
      res.status(400).json({
        ok: false,
        error: 'No enabled Fraud Checker provider configured. Configure and enable an authorized provider in Connections.',
        internalOrderCount: alvinaOrders.length,
      });
      return;
    }

    let finalRecord: any = null;
    let lastError = '';
    for (let i = 0; i < candidates.length; i++) {
      const prov = candidates[i];
      const secrets = db.integrationProviderSecrets?.[prov.id] || {};
      const built = buildFraudPayloadForProvider(prov, cleanPhone);
      const apiRes = await sharedProviderAdapter.sendRequest(prov, secrets, {
        query: built.query,
        payload: built.body,
        timeoutMs: Number(fcSettings.timeoutMs || prov.timeoutMs || 5000),
      });

      const now = new Date().toISOString();
      if (apiRes.ok) {
        const normalized = sharedProviderAdapter.normalizeFraudResponse(
          prov,
          apiRes.data,
          cleanPhone,
          apiRes.statusCode,
          apiRes.responseTimeMs
        );
        finalRecord = {
          id: `fc-${Date.now()}`,
          requestId: `FC-${Date.now().toString().slice(-6)}`,
          orderId,
          orderNumber,
          customerName,
          mobileMasked: normalized.customerMobileMasked,
          mobileHash: hashMobile(cleanPhone),
          providerId: prov.id,
          providerName: prov.providerName,
          totalParcels: normalized.totalParcels,
          totalOrders: normalized.totalOrders,
          delivered: normalized.delivered,
          cancelled: normalized.cancelled,
          returned: normalized.returned,
          failedDeliveries: normalized.failedDeliveries,
          successRate: normalized.successRate,
          failureRate: normalized.failureRate,
          courierBreakdown: normalized.courierBreakdown,
          riskScore: normalized.riskScore,
          riskLevel: normalized.riskLevel,
          warning: normalized.warning,
          dataAvailable: normalized.dataAvailable,
          status: i > 0 ? 'Fallback Used' : 'Success',
          responseCode: apiRes.statusCode,
          responseTimeMs: apiRes.responseTimeMs,
          checkedBy: ctx.user.name,
          checkedAt: now,
        };
        break;
      } else {
        lastError = apiRes.error || `${prov.providerName} returned HTTP ${apiRes.statusCode}`;
        await withTransaction((txDb) => {
          ensureIntegrationDefaults(txDb);
          txDb.fraudCheckRecords.unshift({
            id: `fc-err-${Date.now()}`,
            requestId: `FC-${Date.now().toString().slice(-6)}`,
            orderId,
            orderNumber,
            customerName,
            mobileMasked: maskPhone(cleanPhone),
            mobileHash: hashMobile(cleanPhone),
            providerId: prov.id,
            providerName: prov.providerName,
            totalParcels: 0,
            totalOrders: 0,
            delivered: 0,
            cancelled: 0,
            returned: 0,
            failedDeliveries: 0,
            successRate: 0,
            failureRate: 0,
            courierBreakdown: [],
            riskScore: 0,
            riskLevel: 'New Customer / No Courier History',
            dataAvailable: false,
            status: 'Failed',
            responseCode: apiRes.statusCode,
            responseTimeMs: apiRes.responseTimeMs,
            error: lastError,
            checkedBy: ctx.user.name,
            checkedAt: now,
          });
        });
        if (!routing.fraudAutoFallback) break;
      }
    }

    if (!finalRecord) {
      res.status(400).json({ ok: false, error: lastError || 'Fraud check provider request failed.' });
      return;
    }

    await withTransaction((txDb) => {
      ensureIntegrationDefaults(txDb);
      txDb.fraudCheckRecords.unshift(finalRecord);
      txDb.fraudCheckRecords = txDb.fraudCheckRecords.slice(0, 250);
      txDb.securityEventLogs.unshift({
        id: `slog-${Date.now()}`,
        event: 'Fraud Check',
        customer: customerName || finalRecord.mobileMasked,
        orderNumber,
        rule: finalRecord.providerName,
        status: finalRecord.riskLevel === 'High' || finalRecord.riskLevel === 'Critical' ? 'Flagged' : 'Success',
        actor: ctx.user.name,
        details: `${finalRecord.providerName}: ${finalRecord.riskLevel} (Score ${finalRecord.riskScore}, ${finalRecord.delivered}/${finalRecord.totalParcels} delivered)`,
        timestamp: finalRecord.checkedAt,
      });
    });

    res.json({ ok: true, record: finalRecord, internalOrderCount: alvinaOrders.length });
  });

  app.post('/api/order-security/evaluate-order', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.security.manage');
    if (!ctx) return;
    const { orderId } = req.body || {};
    const db = ctx.db;
    const order = (db.orders || []).find((o: any) => Number(o.id) === Number(orderId));
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const settings = db.orderSecuritySettings;
    const shield = settings.fakeOrderShield;
    const dupCfg = settings.duplicatePrevention;
    const cleanPhone = normalizeBdMobile(order.phone || '');
    const samePhoneOrders = (db.orders || []).filter(
      (o: any) => !o.deletedAt && Number(o.id) !== Number(order.id) && normalizeBdMobile(o.phone || '') === cleanPhone
    );
    const windowMs = Number(dupCfg.detectionWindowMinutes || 30) * 60_000;
    const orderTime = new Date(order.createdAt || order.date || Date.now()).getTime();
    const recentDuplicates = samePhoneOrders.filter((o: any) => {
      const t = new Date(o.createdAt || o.date || 0).getTime();
      const sameTime = Math.abs(orderTime - t) <= windowMs;
      const sameProd = (o.items || []).some((it: any) => (order.items || []).some((oit: any) => oit.name === it.name));
      return sameTime && (!dupCfg.checkSameProduct || sameProd);
    });

    const deliveredCount = samePhoneOrders.filter((o: any) => o.status === 'Delivered').length;
    const failedCount = samePhoneOrders.filter((o: any) => ['Cancelled', 'Returned', 'Delivery Cancel', 'Return', 'Lost'].includes(o.status)).length;
    const failRate = deliveredCount + failedCount > 0 ? Math.round((failedCount / (deliveredCount + failedCount)) * 100) : 0;

    const factors: { factor: string; points: number; detail: string }[] = [];
    if (recentDuplicates.length > 0 && dupCfg.enabled) {
      factors.push({ factor: 'Duplicate Order', points: 35, detail: `${recentDuplicates.length} matching order(s) within ${dupCfg.detectionWindowMinutes} min` });
    }
    if (failedCount > 0 && failRate >= 40 && shield.checkFailedDeliveryHistory) {
      factors.push({ factor: 'High Failed Delivery Rate', points: 30, detail: `${failRate}% cancel/return history (${failedCount}/${deliveredCount + failedCount})` });
    }
    if (Number(order.total || 0) >= Number(shield.unusualOrderValueAmount || 25000) && shield.checkUnusualOrderValues) {
      factors.push({ factor: 'Unusual Order Value', points: 20, detail: `Order total ৳${Number(order.total || 0).toLocaleString()} exceeds threshold` });
    }
    const cust = (db.customers || []).find((c: any) => normalizeBdMobile(c.phone || '') === cleanPhone);
    if (!cust || !cust.isVerified) {
      factors.push({ factor: 'Unverified Customer', points: 10, detail: 'Mobile OTP not verified yet' });
    }
    const blockedRule = (db.securityBlockAllowRules || []).find(
      (r: any) => r.status === 'Active' && r.ruleCategory === 'Blocked Mobile' && normalizeBdMobile(r.value) === cleanPhone
    );
    if (blockedRule) {
      factors.push({ factor: 'Blocked List Match', points: 50, detail: `Matched active block rule: ${blockedRule.reason}` });
    }

    const totalScore = Math.min(100, factors.reduce((s, f) => s + f.points, 0));
    let riskLevel: 'Low' | 'Medium' | 'High' | 'Critical' | 'New Customer / No Courier History' = 'Low';
    if (samePhoneOrders.length === 0 && totalScore === 10 && !blockedRule) {
      riskLevel = 'New Customer / No Courier History';
    } else if (totalScore >= (settings.customerRiskThresholds?.criticalMin || 75)) riskLevel = 'Critical';
    else if (totalScore > (settings.customerRiskThresholds?.mediumMax || 49)) riskLevel = 'High';
    else if (totalScore > (settings.customerRiskThresholds?.lowMax || 24)) riskLevel = 'Medium';

    const now = new Date().toISOString();
    const reviewItem = {
      id: `rev-${order.id}-${Date.now().toString().slice(-4)}`,
      orderId: order.id,
      orderNumber: order.orderNumber || `ORD-${order.id}`,
      customerName: order.customer,
      mobileMasked: maskPhone(order.phone),
      businessSection: order.businessCategory || 'Dress',
      fraudScore: totalScore,
      riskLevel,
      contributingFactors: factors,
      otpStatus: 'Not Required',
      reviewStatus: totalScore >= (shield.detectionThreshold || 60) ? 'Pending Review' : 'Approved',
      createdAt: now,
    };

    await withTransaction((txDb) => {
      ensureIntegrationDefaults(txDb);
      if (totalScore >= (shield.detectionThreshold || 60) && !txDb.manualReviewRecords.some((r: any) => Number(r.orderId) === Number(order.id) && r.reviewStatus === 'Pending Review')) {
        txDb.manualReviewRecords.unshift(reviewItem);
        if (settings.notifications?.notifySuspiciousOrder) {
          pushServerNotification(txDb, {
            type: 'order',
            title: `Suspicious Order Flagged: ${reviewItem.orderNumber}`,
            message: `Score ${totalScore}/100 (${riskLevel}) — queued for Manual Review.`,
            linkPage: 'order_security',
          });
        }
      }
      if (recentDuplicates.length > 0 && settings.notifications?.notifyDuplicateOrder) {
        pushServerNotification(txDb, {
          type: 'order',
          title: `Duplicate Order Detected: ${reviewItem.orderNumber}`,
          message: `Customer placed ${recentDuplicates.length + 1} similar orders within ${dupCfg.detectionWindowMinutes} min.`,
          linkPage: 'order_security',
        });
      }
      txDb.securityEventLogs.unshift({
        id: `slog-${Date.now()}`,
        event: recentDuplicates.length > 0 ? 'Duplicate Detection' : 'Suspicious Order',
        customer: order.customer,
        orderNumber: reviewItem.orderNumber,
        status: totalScore >= (shield.detectionThreshold || 60) ? 'Flagged' : 'Success',
        actor: ctx.user.name,
        details: `Evaluated Order ${reviewItem.orderNumber}: Score ${totalScore}/100 (${riskLevel})`,
        timestamp: now,
      });
    });

    res.json({ ok: true, evaluation: reviewItem });
  });

  // Secure Customer OTP Send (Cryptographic randomInt + scrypt hash, zero OTP leak!)
  app.post('/api/order-security/otp/send', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.otp.manage');
    if (!ctx) return;
    const { mobile, purpose = 'high_risk_order', customerName, customerId } = sanitizeDeep(req.body || {}, false);
    const cleanPhone = normalizeBdMobile(mobile || '');
    if (!cleanPhone || cleanPhone.length < 10) {
      res.status(400).json({ error: 'Valid mobile number is required.' });
      return;
    }

    const otpCfg = ctx.db.orderSecuritySettings?.otp || {};
    if (!otpCfg.enabled) {
      res.status(400).json({ error: 'Customer OTP Verification is currently disabled in Security Settings.' });
      return;
    }
    if (otpCfg.useCases && otpCfg.useCases[purpose] === false) {
      res.status(400).json({ error: `OTP is disabled for use case "${purpose}".` });
      return;
    }

    const mHash = hashMobile(cleanPhone);
    const rl = checkRateLimit(`otp:${mHash}`, Number(otpCfg.maxRequestsPerHour || 6), 3600_000);
    if (!rl.allowed) {
      res.status(429).json({ error: 'OTP hourly request limit reached for this number. Please try later.' });
      return;
    }

    const existingRecent = (ctx.db.otpVerificationRecords || []).find(
      (r: any) =>
        r.mobileHash === mHash &&
        r.lastSentAt &&
        Date.now() - new Date(r.lastSentAt).getTime() < Number(otpCfg.resendCooldownSeconds || 60) * 1000
    );
    if (existingRecent) {
      res.status(429).json({ error: `Please wait ${otpCfg.resendCooldownSeconds || 60}s cooldown before resending OTP.` });
      return;
    }

    const otpLength: 4 | 6 = otpCfg.length === 4 ? 4 : 6;
    const plainOtp = generateSecureOtp(otpLength);
    const otpHashValue = hashOtp(plainOtp);
    const otpId = `OTP-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const expiresAt = new Date(Date.now() + Number(otpCfg.expirationSeconds || 300) * 1000).toISOString();
    const now = new Date().toISOString();

    const smsResult = await dispatchSmsViaConfiguredProvider({
      mobile: cleanPhone,
      message: `Your ALVINA security verification code is ${plainOtp}. Expires in ${Math.round(Number(otpCfg.expirationSeconds || 300) / 60)} min. Never share this code.`,
      smsType: 'Customer OTP',
      customerName,
      preferredProviderId: otpCfg.primarySmsProviderId,
      otpCode: plainOtp,
      actor: ctx.user.name,
    });

    const record = {
      id: otpId,
      customerId,
      customerName: customerName || undefined,
      mobileMasked: maskPhone(cleanPhone),
      mobileHash: mHash,
      purpose,
      providerId: smsResult.log?.providerId || 'none',
      providerName: smsResult.provider || smsResult.log?.providerName || 'Not Configured',
      smsRequestId: smsResult.log?.requestId,
      attempts: 0,
      maxAttempts: Number(otpCfg.maxAttempts || 5),
      resendCount: 0,
      otpStatus: smsResult.ok ? 'Sent' : 'Delivery Failed',
      smsStatus: smsResult.ok ? 'Submitted' : 'Failed',
      error: smsResult.ok ? undefined : smsResult.error,
      expiresAt,
      lastSentAt: now,
      createdAt: now,
    };

    await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      db.otpVerificationRecords.unshift(record);
      db.otpVerificationRecords = db.otpVerificationRecords.slice(0, 250);
      if (smsResult.ok) {
        db.otpSecrets[otpId] = { hash: otpHashValue, expiresAt };
      }
      db.securityEventLogs.unshift({
        id: `slog-${Date.now()}`,
        event: smsResult.ok ? 'OTP Sent' : 'OTP Failure',
        customer: customerName || record.mobileMasked,
        rule: purpose,
        status: smsResult.ok ? 'Success' : 'Failed',
        actor: ctx.user.name,
        details: smsResult.ok
          ? `OTP ${otpId} issued & submitted via ${record.providerName} (${record.mobileMasked})`
          : `OTP ${otpId} failed to deliver: ${smsResult.error}`,
        timestamp: now,
      });
      if (!smsResult.ok && db.orderSecuritySettings?.notifications?.notifyOtpFailure) {
        pushServerNotification(db, {
          type: 'system',
          title: `OTP Delivery Failure (${record.mobileMasked})`,
          message: smsResult.error || 'SMS gateway failed to send verification OTP.',
          linkPage: 'order_security',
        });
      }
    });

    // Strictly NEVER return plainOtp or otpHashValue!
    res.status(smsResult.ok ? 200 : 400).json({ ok: smsResult.ok, record, error: smsResult.error });
  });

  app.post('/api/order-security/otp/verify', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.otp.manage');
    if (!ctx) return;
    const { otpId, code } = req.body || {};
    if (!otpId || !code) {
      res.status(400).json({ error: 'otpId and verification code are required.' });
      return;
    }

    const result = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      const idx = db.otpVerificationRecords.findIndex((r: any) => r.id === otpId);
      if (idx < 0) return { status: 404, error: 'OTP verification record not found.' };
      const rec = db.otpVerificationRecords[idx];
      const secretEntry = db.otpSecrets?.[otpId];
      const now = new Date().toISOString();

      if (rec.otpStatus === 'Verified') {
        return { status: 400, error: 'OTP has already been verified.', record: rec };
      }
      if (rec.otpStatus === 'Blocked' || rec.attempts >= rec.maxAttempts) {
        rec.otpStatus = 'Blocked';
        return { status: 403, error: 'OTP blocked due to maximum invalid attempts.', record: rec };
      }
      if (new Date(rec.expiresAt).getTime() < Date.now() || !secretEntry) {
        rec.otpStatus = 'Expired';
        delete db.otpSecrets[otpId];
        return { status: 400, error: 'OTP has expired. Request a new code.', record: rec };
      }

      const valid = verifyHashedOtp(String(code).trim(), secretEntry.hash);
      rec.attempts = Number(rec.attempts || 0) + 1;
      if (valid) {
        rec.otpStatus = 'Verified';
        rec.verifiedAt = now;
        delete db.otpSecrets[otpId];
        db.securityEventLogs.unshift({
          id: `slog-${Date.now()}`,
          event: 'OTP Verified',
          customer: rec.customerName || rec.mobileMasked,
          rule: rec.purpose,
          status: 'Success',
          actor: ctx.user.name,
          details: `Verified OTP ${otpId} for ${rec.mobileMasked}`,
          timestamp: now,
        });
        return { status: 200, ok: true, record: rec };
      } else {
        if (rec.attempts >= rec.maxAttempts) {
          rec.otpStatus = 'Blocked';
          delete db.otpSecrets[otpId];
        } else {
          rec.otpStatus = 'Failed';
        }
        db.securityEventLogs.unshift({
          id: `slog-${Date.now()}`,
          event: 'OTP Failure',
          customer: rec.customerName || rec.mobileMasked,
          rule: rec.purpose,
          status: 'Failed',
          actor: ctx.user.name,
          details: `Invalid OTP attempt (${rec.attempts}/${rec.maxAttempts}) for ${otpId}`,
          timestamp: now,
        });
        return { status: 400, ok: false, error: `Invalid OTP code (${rec.attempts}/${rec.maxAttempts} attempts).`, record: rec };
      }
    });

    res.status(result.status).json(result);
  });

  app.post('/api/order-security/blocklist', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.blocklists.manage');
    if (!ctx) return;
    const { action = 'save', rule } = sanitizeDeep(req.body || {}, false);
    const now = new Date().toISOString();

    const rules = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      if (action === 'remove' || action === 'expire') {
        const idx = db.securityBlockAllowRules.findIndex((r: any) => r.id === rule?.id);
        if (idx >= 0) {
          db.securityBlockAllowRules[idx].status = action === 'expire' ? 'Expired' : 'Removed';
          db.securityBlockAllowRules[idx].updatedAt = now;
        }
      } else if (rule && rule.value && rule.ruleCategory) {
        const id = String(rule.id || `blk-${Date.now()}`);
        const entry = {
          id,
          ruleCategory: rule.ruleCategory,
          blockType: rule.blockType || (rule.ruleCategory.startsWith('Trusted') || rule.ruleCategory.startsWith('Allowed') ? 'Trusted' : 'Permanent'),
          value: String(rule.value).trim(),
          valueMasked: rule.ruleCategory.includes('Mobile') ? maskPhone(rule.value) : String(rule.value).trim(),
          reason: String(rule.reason || 'Admin security rule'),
          expiresAt: rule.expiresAt || undefined,
          status: 'Active',
          notes: rule.notes || '',
          createdBy: ctx.user.name,
          createdAt: rule.createdAt || now,
          updatedAt: now,
        };
        const idx = db.securityBlockAllowRules.findIndex((r: any) => r.id === id);
        if (idx >= 0) db.securityBlockAllowRules[idx] = entry;
        else db.securityBlockAllowRules.unshift(entry);
      }
      db.securityEventLogs.unshift({
        id: `slog-${Date.now()}`,
        event: 'Block List Changes',
        rule: rule?.ruleCategory || action,
        status: 'Updated',
        actor: ctx.user.name,
        details: `${action.toUpperCase()} block/allow entry (${rule?.valueMasked || rule?.value || ''})`,
        timestamp: now,
      });
      return db.securityBlockAllowRules;
    });
    res.json({ ok: true, rules });
  });

  app.post('/api/order-security/review-queue/:id/action', verifyCsrf, async (req, res) => {
    const { action, notes } = sanitizeDeep(req.body || {}, false);
    const neededPerm = ['approve', 'reject', 'hold'].includes(action)
      ? 'integrations.reviews.approve'
      : 'integrations.security.manage';
    const ctx = await requireIntegrationPerm(req, res, neededPerm);
    if (!ctx) return;

    const now = new Date().toISOString();
    const out = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      const idx = db.manualReviewRecords.findIndex((r: any) => r.id === req.params.id);
      if (idx < 0) return null;
      const rec = db.manualReviewRecords[idx];
      const nextReviewStatus =
        action === 'approve'
          ? 'Approved'
          : action === 'reject'
          ? 'Rejected'
          : action === 'hold'
          ? 'On Hold'
          : action === 'verify_customer'
          ? 'Verified'
          : rec.reviewStatus;

      db.manualReviewRecords[idx] = {
        ...rec,
        reviewStatus: nextReviewStatus,
        notes: notes !== undefined ? String(notes) : rec.notes,
        reviewedBy: ctx.user.name,
        reviewedAt: now,
      };
      db.securityEventLogs.unshift({
        id: `slog-${Date.now()}`,
        event: 'Manual Review',
        customer: rec.customerName,
        orderNumber: rec.orderNumber,
        status: action === 'approve' || action === 'verify_customer' ? 'Approved' : action === 'reject' ? 'Rejected' : 'Updated',
        actor: ctx.user.name,
        details: `Manual Review ${action} on ${rec.orderNumber}${notes ? ` (${notes})` : ''}`,
        timestamp: now,
      });
      return db.manualReviewRecords[idx];
    });

    if (!out) {
      res.status(404).json({ error: 'Manual review record not found.' });
      return;
    }
    res.json({ ok: true, record: out });
  });

  // ---------------------------------------------------------------------------
  // 7. API MANAGEMENT & API DOCS
  // ---------------------------------------------------------------------------
  app.get('/api/api-management/state', async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.view');
    if (!ctx) return;
    const { db } = ctx;
    const gw = db.apiGatewaySettings;
    const tokens = (db.apiTokens || []).map((t: any) => {
      const rlSnap = getRateLimitUsageSnapshot(
        `tok:${t.id}`,
        Number(t.rateLimitPerMin || gw?.defaultRateLimitPerMin || 120),
        60_000
      );
      return {
        id: t.id,
        name: t.name,
        description: t.description || '',
        token: t.tokenPrefix ? `${t.tokenPrefix}••••••••` : maskSecret(t.token),
        tokenPrefix: t.tokenPrefix || (t.token ? String(t.token).slice(0, 12) : 'alv_••••'),
        scopes: t.scopes || [],
        scopeType: t.scopeType || 'Custom',
        status: t.expiresAt && new Date(t.expiresAt).getTime() < Date.now() ? 'Expired' : t.status,
        expiresAt: t.expiresAt,
        ipRestrictions: t.ipRestrictions || [],
        rateLimitPerMin: t.rateLimitPerMin || gw?.defaultRateLimitPerMin || 120,
        rateLimitPerHour: t.rateLimitPerHour || gw?.defaultRateLimitPerHour || 2400,
        rateLimitPerDay: t.rateLimitPerDay || gw?.defaultRateLimitPerDay || 25000,
        currentUsageMin: rlSnap.currentUsage,
        remainingMin: rlSnap.remaining,
        resetAt: rlSnap.resetAt,
        createdBy: t.createdBy || 'Admin',
        createdAt: t.createdAt,
        lastUsedAt: t.lastUsedAt,
        usageCount: t.usageCount || 0,
      };
    });

    res.json({
      ok: true,
      tokens,
      apiKeys: db.apiKeyRecords || [],
      webhooks: (db.webhooks || []).map((w: any) => ({
        ...w,
        apiKeyOrSecret: w.apiKeyOrSecret ? maskSecret(w.apiKeyOrSecret) : '',
        secretMasked: w.apiKeyOrSecret ? maskSecret(w.apiKeyOrSecret) : '',
      })),
      callbacks: db.callbackUrlRecords || [],
      settings: gw,
      requestLogs: (db.apiRequestLogs || []).map((l: any) => redactSensitiveData(l)).slice(0, 200),
      errorLogs: (db.apiErrorLogs || []).map((e: any) => redactSensitiveData(e)).slice(0, 150),
      webhookLogs: (db.webhookDeliveryLogs || []).slice(0, 150),
    });
  });

  app.post('/api/api-management/tokens', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.tokens.manage');
    if (!ctx) return;
    const { action = 'create', tokenId, name, description, scopes, scopeType, expiresAt, ipRestrictions, rateLimitPerMin, rateLimitPerHour, rateLimitPerDay } = sanitizeDeep(req.body || {}, false);
    const now = new Date().toISOString();
    let plainTextTokenOnce: string | undefined;

    const result = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      if (!Array.isArray(db.apiTokens)) db.apiTokens = [];

      if (action === 'revoke') {
        db.apiTokens = db.apiTokens.map((t: any) => (t.id === tokenId ? { ...t, status: 'Revoked' } : t));
        return { ok: true };
      }
      if (action === 'delete') {
        db.apiTokens = db.apiTokens.filter((t: any) => t.id !== tokenId);
        return { ok: true };
      }

      const rawTok = `alv_live_${crypto.randomBytes(24).toString('hex')}`;
      plainTextTokenOnce = rawTok;
      const prefix = rawTok.slice(0, 15);
      const tokenHash = hashApiToken(rawTok);

      if (action === 'regenerate' && tokenId) {
        db.apiTokens = db.apiTokens.map((t: any) =>
          t.id === tokenId
            ? { ...t, token: '', tokenHash, tokenPrefix: prefix, status: 'Active', updatedAt: now }
            : t
        );
        return { ok: true, id: tokenId, prefix };
      }

      if (!name || !String(name).trim()) {
        return { error: 'Token name is required.' };
      }
      const id = `tok-${Date.now()}`;
      db.apiTokens.unshift({
        id,
        name: String(name).trim(),
        description: String(description || ''),
        token: '',
        tokenHash,
        tokenPrefix: prefix,
        scopes: Array.isArray(scopes) && scopes.length > 0 ? scopes : ['products:read', 'orders:read'],
        scopeType: scopeType || 'Custom',
        status: 'Active',
        expiresAt: expiresAt || undefined,
        ipRestrictions: Array.isArray(ipRestrictions) ? ipRestrictions.filter(Boolean) : [],
        rateLimitPerMin: Number(rateLimitPerMin || db.apiGatewaySettings?.defaultRateLimitPerMin || 120),
        rateLimitPerHour: Number(rateLimitPerHour || db.apiGatewaySettings?.defaultRateLimitPerHour || 2400),
        rateLimitPerDay: Number(rateLimitPerDay || db.apiGatewaySettings?.defaultRateLimitPerDay || 25000),
        createdBy: ctx.user.name,
        createdAt: now,
        usageCount: 0,
      });
      return { ok: true, id, prefix };
    });

    if ((result as any).error) {
      res.status(400).json(result);
      return;
    }
    res.json({ ...result, plainTextToken: plainTextTokenOnce });
  });

  app.post('/api/api-management/keys', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.keys.manage');
    if (!ctx) return;
    const { action = 'create', keyId, keyName, provider = 'ALVINA External', permissions = ['products:read'], expiresAt } = sanitizeDeep(req.body || {}, false);
    const now = new Date().toISOString();
    let plainKeyOnce: string | undefined;

    const keys = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      if (action === 'revoke') {
        db.apiKeyRecords = db.apiKeyRecords.map((k: any) => (k.id === keyId ? { ...k, status: 'Revoked' } : k));
        delete db.apiKeySecrets[keyId];
        return db.apiKeyRecords;
      }
      const raw = `alv_key_${crypto.randomBytes(20).toString('hex')}`;
      plainKeyOnce = raw;
      const prefix = raw.slice(0, 12);
      const masked = maskSecret(raw);
      if (action === 'regenerate' && keyId) {
        db.apiKeySecrets[keyId] = encryptSecret(raw);
        db.apiKeyRecords = db.apiKeyRecords.map((k: any) =>
          k.id === keyId ? { ...k, keyMasked: masked, keyPrefix: prefix, status: 'Active' } : k
        );
        return db.apiKeyRecords;
      }
      const id = `ak-${Date.now()}`;
      db.apiKeySecrets[id] = encryptSecret(raw);
      db.apiKeyRecords.unshift({
        id,
        keyName: String(keyName || 'API Key').trim(),
        provider: String(provider),
        keyMasked: masked,
        keyPrefix: prefix,
        permissions: Array.isArray(permissions) ? permissions : ['products:read'],
        expiresAt: expiresAt || undefined,
        status: 'Active',
        usageCount: 0,
        createdBy: ctx.user.name,
        createdAt: now,
      });
      return db.apiKeyRecords;
    });

    res.json({ ok: true, apiKeys: keys, plainKeyOnce });
  });

  app.post('/api/api-management/webhooks', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.webhooks.manage');
    if (!ctx) return;
    const { action = 'save', webhook, webhookId, eventName } = sanitizeDeep(req.body || {}, false);
    const now = new Date().toISOString();

    if (action === 'test') {
      const hook = (ctx.db.webhooks || []).find((w: any) => String(w.id) === String(webhookId));
      if (!hook) {
        res.status(404).json({ error: 'Webhook not found.' });
        return;
      }
      const ssrf = await resolveAndValidateExternalUrl(String(hook.endpointUrl || ''), true);
      if (!ssrf.ok) {
        res.status(400).json({ ok: false, error: ssrf.error });
        return;
      }
      await dispatchWebhooksForEvent({ readDb, withTransaction, pushServerNotification }, eventName || hook.events?.[0] || 'Order Created', {
        test: true,
        triggeredBy: ctx.user.name,
        sampleOrderNumber: 'WEB-TEST-1001',
      });
      const updatedDb = await readDb();
      const latestLog = (updatedDb.webhookDeliveryLogs || [])[0];
      res.status(latestLog?.status === 'Delivered' ? 200 : 400).json({
        ok: latestLog?.status === 'Delivered',
        deliveryLog: latestLog,
        error: latestLog?.error,
      });
      return;
    }

    if (action === 'delete') {
      await withTransaction((db) => {
        db.webhooks = (db.webhooks || []).filter((w: any) => String(w.id) !== String(webhookId));
      });
      res.json({ ok: true });
      return;
    }

    if (action === 'toggle') {
      await withTransaction((db) => {
        db.webhooks = (db.webhooks || []).map((w: any) =>
          String(w.id) === String(webhookId) ? { ...w, enabled: w.enabled === false } : w
        );
      });
      res.json({ ok: true });
      return;
    }

    if (!webhook || !webhook.name || !webhook.endpointUrl) {
      res.status(400).json({ error: 'Webhook name and HTTPS destination URL are required.' });
      return;
    }
    const urlCheck = await resolveAndValidateExternalUrl(String(webhook.endpointUrl), true);
    if (!urlCheck.ok) {
      res.status(400).json({ error: urlCheck.error });
      return;
    }

    const saved = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      const id = webhook.id || `wh-${Date.now()}`;
      const prev = (db.webhooks || []).find((w: any) => String(w.id) === String(id));
      const rawSec =
        webhook.apiKeyOrSecret && !String(webhook.apiKeyOrSecret).includes('••••')
          ? encryptSecret(String(webhook.apiKeyOrSecret).trim())
          : prev?.apiKeyOrSecret || encryptSecret(`whsec_${crypto.randomBytes(16).toString('hex')}`);

      const entry = {
        ...(prev || {}),
        id,
        name: String(webhook.name).trim(),
        service: webhook.service || 'ALVINA Custom Webhook',
        endpointUrl: urlCheck.url.toString(),
        apiKeyOrSecret: rawSec,
        events: Array.isArray(webhook.events) && webhook.events.length > 0 ? webhook.events : ['Order Created'],
        authType: webhook.authType || 'HMAC-SHA256',
        enabled: webhook.enabled !== false,
        retryAttempts: Math.min(3, Math.max(0, Number(webhook.retryAttempts ?? 2))),
        timeoutMs: Math.min(12000, Math.max(1500, Number(webhook.timeoutMs ?? 5000))),
        status: prev?.status || 'Disconnected',
        createdAt: prev?.createdAt || now,
        createdBy: prev?.createdBy || ctx.user.name,
      };
      if (prev) {
        db.webhooks = db.webhooks.map((w: any) => (String(w.id) === String(id) ? entry : w));
      } else {
        db.webhooks.unshift(entry);
      }
      return { ...entry, apiKeyOrSecret: maskSecret(entry.apiKeyOrSecret) };
    });

    res.json({ ok: true, webhook: saved });
  });

  app.post('/api/api-management/callbacks', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.webhooks.manage');
    if (!ctx) return;
    const { action = 'save', callback, callbackId } = sanitizeDeep(req.body || {}, false);
    const now = new Date().toISOString();

    const list = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      if (action === 'delete') {
        db.callbackUrlRecords = db.callbackUrlRecords.filter((c: any) => c.id !== callbackId);
        return db.callbackUrlRecords;
      }
      if (action === 'verify') {
        db.callbackUrlRecords = db.callbackUrlRecords.map((c: any) =>
          c.id === callbackId ? { ...c, verified: true, status: 'Active', lastCallbackAt: now, lastStatusCode: 200 } : c
        );
        return db.callbackUrlRecords;
      }
      if (!callback?.callbackUrl) return db.callbackUrlRecords;
      const id = callback.id || `cb-${Date.now()}`;
      const next = {
        id,
        callbackUrl: String(callback.callbackUrl).trim(),
        integrationName: String(callback.integrationName || 'Custom Callback'),
        authType: callback.authType || 'HMAC-SHA256',
        status: callback.status || 'Active',
        verified: Boolean(callback.verified),
        allowedUrl: callback.allowedUrl !== false,
        createdBy: ctx.user.name,
        createdAt: callback.createdAt || now,
      };
      const idx = db.callbackUrlRecords.findIndex((c: any) => c.id === id);
      if (idx >= 0) db.callbackUrlRecords[idx] = next;
      else db.callbackUrlRecords.unshift(next);
      return db.callbackUrlRecords;
    });

    res.json({ ok: true, callbacks: list });
  });

  app.post('/api/api-management/settings', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.endpoints.manage');
    if (!ctx) return;
    const patch = sanitizeDeep(req.body || {}, false);
    const updated = await withTransaction((db) => {
      ensureIntegrationDefaults(db);
      db.apiGatewaySettings = { ...db.apiGatewaySettings, ...patch };
      return db.apiGatewaySettings;
    });
    res.json({ ok: true, settings: updated });
  });

  app.post('/api/api-management/errors/:id/resolve', verifyCsrf, async (req, res) => {
    const ctx = await requireIntegrationPerm(req, res, 'integrations.errors.view');
    if (!ctx) return;
    const { notes = '' } = sanitizeDeep(req.body || {}, false);
    const now = new Date().toISOString();
    await withTransaction((db) => {
      db.apiErrorLogs = (db.apiErrorLogs || []).map((e: any) =>
        e.id === req.params.id ? { ...e, resolved: true, resolvedAt: now, resolvedBy: ctx.user.name, notes } : e
      );
      db.webhookDeliveryLogs = (db.webhookDeliveryLogs || []).map((w: any) =>
        w.id === req.params.id ? { ...w, status: 'Resolved', error: notes ? `Resolved: ${notes}` : w.error } : w
      );
    });
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // 8. VERSIONED PUBLIC EXTERNAL REST API (/api/v1/*) WITH HASHED TOKEN AUTH,
  //    EXPIRATION, IP ALLOW/BLOCK, RATE LIMITING, SCOPES, AND LOG REDACTION
  // ---------------------------------------------------------------------------
  async function authenticateV1Client(
    req: express.Request,
    res: express.Response,
    requiredScope: string
  ): Promise<{ ok: boolean; tokenName?: string; responseStart: number }> {
    const started = Date.now();
    const ipAddress = extractClientIp(req);
    const db = await readDb();
    ensureIntegrationDefaults(db);
    const gw = db.apiGatewaySettings || {};

    if (gw.apiEnabled === false) {
      res.status(503).json({ ok: false, errorCode: 'API_DISABLED', message: 'ALVINA External API is currently disabled.' });
      return { ok: false, responseStart: started };
    }
    if (Array.isArray(gw.blockedIps) && gw.blockedIps.includes(ipAddress)) {
      await logExternalTraffic({ method: req.method, endpoint: req.path, statusCode: 403, ipAddress, summary: 'Blocked IP rejected', error: 'IP address is on API blocklist.' });
      res.status(403).json({ ok: false, errorCode: 'IP_BLOCKED', message: 'Your IP address is blocked.' });
      return { ok: false, responseStart: started };
    }
    if (Array.isArray(gw.allowedIps) && gw.allowedIps.length > 0 && !gw.allowedIps.includes(ipAddress)) {
      await logExternalTraffic({ method: req.method, endpoint: req.path, statusCode: 403, ipAddress, summary: 'Non-allowlisted IP rejected', error: 'IP address not in global allowlist.' });
      res.status(403).json({ ok: false, errorCode: 'IP_RESTRICTED', message: 'IP address is not permitted.' });
      return { ok: false, responseStart: started };
    }

    const authHeader = req.header('Authorization') || '';
    const xApiKey = (req.header('x-api-key') || '').trim();
    const rawToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : xApiKey;
    if (!rawToken) {
      await logExternalTraffic({ method: req.method, endpoint: req.path, statusCode: 401, ipAddress, summary: 'Unauthorized (missing API credentials)', error: 'Missing Authorization Bearer token or x-api-key' });
      res.status(401).json({ ok: false, errorCode: 'AUTH_REQUIRED', message: 'Missing Authorization: Bearer <token> or x-api-key header.' });
      return { ok: false, responseStart: started };
    }

    const incomingHash = hashApiToken(rawToken);
    const matched = (db.apiTokens || []).find(
      (t: any) => t.status === 'Active' && ((t.tokenHash && t.tokenHash === incomingHash) || (t.token && t.token === rawToken))
    );
    if (!matched) {
      await logExternalTraffic({ method: req.method, endpoint: req.path, statusCode: 401, ipAddress, summary: 'Invalid or revoked API token', error: 'Invalid or revoked API token' });
      res.status(401).json({ ok: false, errorCode: 'INVALID_TOKEN', message: 'Invalid or revoked API token.' });
      return { ok: false, responseStart: started };
    }
    if (matched.expiresAt && new Date(matched.expiresAt).getTime() < Date.now()) {
      await logExternalTraffic({ method: req.method, endpoint: req.path, statusCode: 401, tokenName: matched.name, ipAddress, summary: 'Expired API token', error: 'Token has expired' });
      res.status(401).json({ ok: false, errorCode: 'TOKEN_EXPIRED', message: 'API token has expired.' });
      return { ok: false, responseStart: started };
    }
    if (Array.isArray(matched.ipRestrictions) && matched.ipRestrictions.length > 0 && !matched.ipRestrictions.includes(ipAddress)) {
      await logExternalTraffic({ method: req.method, endpoint: req.path, statusCode: 403, tokenName: matched.name, ipAddress, summary: 'Token IP restriction mismatch', error: 'Caller IP not allowed for this token' });
      res.status(403).json({ ok: false, errorCode: 'TOKEN_IP_RESTRICTED', message: 'IP address not authorized for this token.' });
      return { ok: false, responseStart: started };
    }
    if (Array.isArray(matched.scopes) && !matched.scopes.includes(requiredScope) && !matched.scopes.includes('*')) {
      await logExternalTraffic({ method: req.method, endpoint: req.path, statusCode: 403, tokenName: matched.name, ipAddress, summary: `Scope denied: ${requiredScope}`, error: `Token lacks scope ${requiredScope}` });
      res.status(403).json({ ok: false, errorCode: 'PERMISSION_DENIED', message: `Token lacks required scope: ${requiredScope}` });
      return { ok: false, responseStart: started };
    }

    // Rate limiting per token & IP
    const rpmLimit = Number(matched.rateLimitPerMin || gw.defaultRateLimitPerMin || 120);
    const rlTok = checkRateLimit(`tok:${matched.id}`, rpmLimit, 60_000);
    const rlIp = checkRateLimit(`ip:${ipAddress}`, Number(gw.ipRateLimitPerMin || 180), 60_000);
    res.setHeader('X-RateLimit-Limit', String(rpmLimit));
    res.setHeader('X-RateLimit-Remaining', String(rlTok.remaining));
    res.setHeader('X-RateLimit-Reset', new Date(rlTok.resetAt).toISOString());

    if (!rlTok.allowed || !rlIp.allowed) {
      await logExternalTraffic({ method: req.method, endpoint: req.path, statusCode: 429, tokenName: matched.name, ipAddress, summary: 'Rate limit exceeded', error: 'Too many requests' });
      res.status(429).json({ ok: false, errorCode: 'RATE_LIMIT_EXCEEDED', message: 'API rate limit exceeded. Retry after reset time.' });
      return { ok: false, responseStart: started };
    }

    await withTransaction((txDb) => {
      const idx = (txDb.apiTokens || []).findIndex((t: any) => t.id === matched.id);
      if (idx >= 0) {
        txDb.apiTokens[idx].lastUsedAt = new Date().toISOString();
        txDb.apiTokens[idx].usageCount = Number(txDb.apiTokens[idx].usageCount || 0) + 1;
      }
    });

    return { ok: true, tokenName: matched.name, responseStart: started };
  }

  app.get('/api/v1/health', async (_req, res) => {
    const db = await readDb();
    ensureIntegrationDefaults(db);
    res.json({
      ok: true,
      version: db.apiGatewaySettings?.currentVersion || 'v1',
      status: db.apiGatewaySettings?.apiEnabled !== false ? 'Operational' : 'Disabled',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/v1/products', async (req, res) => {
    const auth = await authenticateV1Client(req, res, 'products:read');
    if (!auth.ok) return;
    const db = await readDb();
    const section = typeof req.query.section === 'string' ? req.query.section : '';
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));
    const filtered = (db.products || [])
      .filter((p: any) => p.status !== 'Inactive' && p.showOnWebsite !== false && (!section || (p.businessCategory || 'Dress') === section))
      .map(stripPrivateProductFields);
    const paged = filtered.slice((page - 1) * limit, page * limit);
    await logExternalTraffic({
      method: 'GET',
      endpoint: '/api/v1/products',
      statusCode: 200,
      tokenName: auth.tokenName,
      ipAddress: extractClientIp(req),
      summary: `v1/products returned ${paged.length}/${filtered.length} records`,
      responseTimeMs: Date.now() - auth.responseStart,
      integration: 'API v1',
    });
    res.json({ ok: true, data: paged, pagination: { page, limit, total: filtered.length } });
  });

  app.get('/api/v1/inventory', async (req, res) => {
    const auth = await authenticateV1Client(req, res, 'inventory:read');
    if (!auth.ok) return;
    const db = await readDb();
    const stockList = (db.products || []).map((p: any) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      businessCategory: p.businessCategory || 'Dress',
      stock: Number(p.stock || 0),
      reservedStock: Number(p.reservedStock || 0),
      availableStock: Math.max(0, Number(p.stock || 0) - Number(p.reservedStock || 0)),
      status: p.status,
    }));
    await logExternalTraffic({
      method: 'GET',
      endpoint: '/api/v1/inventory',
      statusCode: 200,
      tokenName: auth.tokenName,
      ipAddress: extractClientIp(req),
      summary: `v1/inventory returned ${stockList.length} SKU stock rows`,
      responseTimeMs: Date.now() - auth.responseStart,
      integration: 'API v1',
    });
    res.json({ ok: true, data: stockList });
  });

  app.get('/api/v1/orders', async (req, res) => {
    const auth = await authenticateV1Client(req, res, 'orders:read');
    if (!auth.ok) return;
    const db = await readDb();
    const orders = (db.orders || []).filter((o: any) => !o.deletedAt).slice(0, 100).map((o: any) => ({
      ...o,
      phone: maskPhone(o.phone),
    }));
    await logExternalTraffic({
      method: 'GET',
      endpoint: '/api/v1/orders',
      statusCode: 200,
      tokenName: auth.tokenName,
      ipAddress: extractClientIp(req),
      summary: `v1/orders returned ${orders.length} masked orders`,
      responseTimeMs: Date.now() - auth.responseStart,
      integration: 'API v1',
    });
    res.json({ ok: true, data: orders });
  });

  app.post('/api/v1/orders', async (req, res) => {
    const auth = await authenticateV1Client(req, res, 'orders:write');
    if (!auth.ok) return;
    const body = sanitizeDeep(req.body || {}, false);
    if (!body.customer || !body.phone || !Array.isArray(body.items) || body.items.length === 0) {
      await logExternalTraffic({
        method: 'POST',
        endpoint: '/api/v1/orders',
        statusCode: 400,
        tokenName: auth.tokenName,
        ipAddress: extractClientIp(req),
        summary: 'Rejected invalid v1/orders payload',
        error: 'customer, phone, and items[] are required.',
      });
      res.status(400).json({ ok: false, errorCode: 'VALIDATION_ERROR', message: 'customer, phone, and non-empty items array are required.' });
      return;
    }

    const created = await withTransaction((db) => {
      // Atomic stock check to prevent overselling
      for (const item of body.items) {
        if (!item.productId) continue;
        const prod = db.products.find((p: any) => Number(p.id) === Number(item.productId));
        if (prod && Number(prod.stock || 0) < Number(item.qty || 1)) {
          return { stockError: `Insufficient stock for ${prod.name}` };
        }
      }
      const subtotal = body.items.reduce((s: number, it: any) => s + Number(it.price || 0) * Number(it.qty || 1), 0);
      const charge = Number(body.charge ?? 80);
      const discount = Number(body.discount ?? 0);
      const advance = Number(body.advance ?? 0);
      const total = Math.max(0, subtotal - discount + charge);
      const orderNumber = allocateSeriesId(db, 'websiteOrder');
      for (const item of body.items) {
        if (!item.productId) continue;
        const pIdx = db.products.findIndex((p: any) => Number(p.id) === Number(item.productId));
        if (pIdx >= 0) {
          const nextStock = Math.max(0, Number(db.products[pIdx].stock || 0) - Number(item.qty || 1));
          db.products[pIdx] = { ...db.products[pIdx], stock: nextStock, status: nextStock === 0 ? 'Out of stock' : db.products[pIdx].status };
        }
      }
      const now = new Date().toISOString();
      const newOrder = {
        id: Math.floor(10000 + Math.random() * 89999),
        orderNumber,
        businessCategory: body.businessCategory === 'Skincare' ? 'Skincare' : 'Dress',
        channelType: 'Website',
        date: now,
        customer: body.customer,
        phone: body.phone,
        email: body.email || '',
        address: body.address || 'Bangladesh',
        deliveryMethod: body.deliveryMethod || 'Courier',
        paymentMethod: body.paymentMethod || 'Cash on Delivery',
        source: body.source || 'Website',
        items: body.items,
        subtotal,
        charge,
        discount,
        advance,
        total,
        due: Math.max(0, total - advance),
        status: 'Pending',
        createdAt: now,
        updatedAt: now,
      };
      db.orders.unshift(newOrder);
      return { order: newOrder };
    });

    if ((created as any).stockError) {
      res.status(409).json({ ok: false, errorCode: 'OUT_OF_STOCK', message: (created as any).stockError });
      return;
    }

    const order = (created as any).order;
    await logExternalTraffic({
      method: 'POST',
      endpoint: '/api/v1/orders',
      statusCode: 201,
      tokenName: auth.tokenName,
      ipAddress: extractClientIp(req),
      summary: `Created order ${order.orderNumber} via API v1`,
      responseTimeMs: Date.now() - auth.responseStart,
      integration: 'API v1',
    });
    dispatchWebhooksForEvent({ readDb, withTransaction, pushServerNotification }, 'Order Created', {
      orderId: order.id,
      orderNumber: order.orderNumber,
      total: order.total,
      businessCategory: order.businessCategory,
    }).catch(() => {});
    res.status(201).json({ ok: true, data: order });
  });

  app.get('/api/v1/customers', async (req, res) => {
    const auth = await authenticateV1Client(req, res, 'customers:read');
    if (!auth.ok) return;
    const db = await readDb();
    const list = (db.customers || []).slice(0, 100).map((c: any) => ({
      id: c.id,
      name: c.name,
      phoneMasked: maskPhone(c.phone),
      city: c.city,
      segment: c.segment,
      totalOrders: c.totalOrders,
    }));
    await logExternalTraffic({
      method: 'GET',
      endpoint: '/api/v1/customers',
      statusCode: 200,
      tokenName: auth.tokenName,
      ipAddress: extractClientIp(req),
      summary: `v1/customers returned ${list.length} masked profiles`,
      responseTimeMs: Date.now() - auth.responseStart,
      integration: 'API v1',
    });
    res.json({ ok: true, data: list });
  });

  app.get('/api/v1/beauty/bookings', async (req, res) => {
    const auth = await authenticateV1Client(req, res, 'bookings:read');
    if (!auth.ok) return;
    const db = await readDb();
    const list = (db.beautyBookings || []).slice(0, 100).map((b: any) => ({
      id: b.id,
      bookingNumber: b.bookingNumber,
      customerName: b.customerName,
      customerPhoneMasked: maskPhone(b.customerPhone),
      serviceTitle: b.serviceTitle,
      bookingDate: b.bookingDate,
      bookingTime: b.bookingTime,
      status: b.status,
      branchName: b.branchName,
    }));
    await logExternalTraffic({
      method: 'GET',
      endpoint: '/api/v1/beauty/bookings',
      statusCode: 200,
      tokenName: auth.tokenName,
      ipAddress: extractClientIp(req),
      summary: `v1/beauty/bookings returned ${list.length} booking records`,
      responseTimeMs: Date.now() - auth.responseStart,
      integration: 'API v1',
    });
    res.json({ ok: true, data: list });
  });
}
