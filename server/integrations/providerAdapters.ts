import net from 'node:net';
import tls from 'node:tls';
import {
  decryptSecret,
  maskPhone,
  normalizeBdMobile,
  redactSensitiveData,
  resolveAndValidateExternalUrl,
} from './cryptoAndSecurity.ts';

export interface ProviderTestResult {
  ok: boolean;
  responseCode: number;
  responseTimeMs: number;
  summary: string;
  rawSummary?: any;
  error?: string;
}

export interface NormalizedFraudResult {
  customerMobileMasked: string;
  providerId: string;
  providerName: string;
  totalParcels: number;
  totalOrders: number;
  delivered: number;
  cancelled: number;
  returned: number;
  failedDeliveries: number;
  successRate: number;
  failureRate: number;
  courierBreakdown: { courier: string; total: number; delivered: number; cancelled: number; returned: number }[];
  riskScore: number;
  riskLevel: 'New Customer / No Courier History' | 'Low' | 'Medium' | 'High' | 'Critical';
  warning?: string;
  dataAvailable: boolean;
  responseCode: number;
  responseTimeMs: number;
}

export interface IntegrationProviderAdapter {
  authenticate(conn: any, secrets: Record<string, string>): { headers: Record<string, string>; queryParams: Record<string, string>; error?: string };
  sendRequest(
    conn: any,
    secrets: Record<string, string>,
    options: { pathOverride?: string; methodOverride?: string; payload?: Record<string, any>; query?: Record<string, string>; timeoutMs?: number }
  ): Promise<{ ok: boolean; statusCode: number; responseTimeMs: number; data: any; rawText: string; error?: string }>;
  testConnection(conn: any, secrets: Record<string, string>, testPayload?: Record<string, any>): Promise<ProviderTestResult>;
  normalizeFraudResponse(conn: any, rawData: any, mobile: string, statusCode: number, responseTimeMs: number): NormalizedFraudResult;
}

export function getByPath(obj: any, pathStr?: string): any {
  if (!obj || !pathStr) return undefined;
  const parts = String(pathStr).split('.').map((p) => p.trim()).filter(Boolean);
  let curr: any = obj;
  for (const part of parts) {
    if (curr == null || typeof curr !== 'object') return undefined;
    curr = curr[part];
  }
  return curr;
}

function formatMobileForProvider(mobile: string, format?: string, countryCode = '+880'): string {
  const local = normalizeBdMobile(mobile);
  if (!local) return mobile;
  if (format === 'intl_880') {
    return local.startsWith('0') ? `88${local}` : `880${local}`;
  }
  if (format === 'e164') {
    const cc = countryCode.startsWith('+') ? countryCode : `+${countryCode}`;
    return local.startsWith('0') ? `${cc}${local.slice(1)}` : `${cc}${local}`;
  }
  if (format === 'local_01') {
    return local.startsWith('0') ? local : `0${local}`;
  }
  return mobile;
}

function interpolateTemplate(template: string, vars: Record<string, string>): string {
  return String(template || '').replace(/\{\{(\w+)\}\}/g, (_m, key) => {
    return vars[key] !== undefined ? String(vars[key]) : '';
  });
}

async function testSmtpTcpReachability(host: string, port: number, encryption: string, timeoutMs = 4000): Promise<ProviderTestResult> {
  const started = Date.now();
  return new Promise((resolve) => {
    let settled = false;
    const done = (res: ProviderTestResult) => {
      if (settled) return;
      settled = true;
      resolve(res);
    };
    const timer = setTimeout(() => {
      done({
        ok: false,
        responseCode: 408,
        responseTimeMs: Date.now() - started,
        summary: 'SMTP connection timed out',
        error: `Timed out connecting to ${host}:${port}`,
      });
    }, timeoutMs);

    try {
      const cleanHost = host.trim();
      if (!cleanHost || ['localhost', '127.0.0.1', '::1', '0.0.0.0'].includes(cleanHost.toLowerCase())) {
        clearTimeout(timer);
        done({
          ok: false,
          responseCode: 400,
          responseTimeMs: Date.now() - started,
          summary: 'Invalid SMTP host',
          error: 'Private or loopback SMTP hosts are blocked.',
        });
        return;
      }
      const socket =
        encryption === 'SSL'
          ? tls.connect({ host: cleanHost, port, rejectUnauthorized: true })
          : net.connect({ host: cleanHost, port });

      socket.on('connect', () => {
        clearTimeout(timer);
        const ms = Date.now() - started;
        socket.destroy();
        done({
          ok: true,
          responseCode: 220,
          responseTimeMs: ms,
          summary: `SMTP TCP/${encryption} handshake reachable on ${cleanHost}:${port} (${ms}ms).`,
        });
      });

      socket.on('error', (err: any) => {
        clearTimeout(timer);
        done({
          ok: false,
          responseCode: 502,
          responseTimeMs: Date.now() - started,
          summary: 'SMTP connection error',
          error: err?.message || 'Unable to reach SMTP server',
        });
      });
    } catch (err: any) {
      clearTimeout(timer);
      done({
        ok: false,
        responseCode: 500,
        responseTimeMs: Date.now() - started,
        summary: 'SMTP test exception',
        error: err?.message || 'Unexpected SMTP error',
      });
    }
  });
}

export const sharedProviderAdapter: IntegrationProviderAdapter = {
  authenticate(conn, secrets) {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(conn.requestHeaders || {}),
    };
    const queryParams: Record<string, string> = {
      ...(conn.requestParams || {}),
    };
    const apiKey = decryptSecret(secrets.apiKey);
    const apiSecret = decryptSecret(secrets.apiSecret);
    const accessToken = decryptSecret(secrets.accessToken);
    const username = decryptSecret(secrets.username);
    const password = decryptSecret(secrets.password);

    switch (conn.authMethod) {
      case 'Bearer Token':
      case 'OAuth2': {
        const tok = accessToken || apiKey;
        if (!tok) return { headers, queryParams, error: 'Missing Bearer / Access Token.' };
        headers['Authorization'] = `Bearer ${tok}`;
        break;
      }
      case 'Basic Auth': {
        const u = username || apiKey;
        const p = password || apiSecret || '';
        if (!u) return { headers, queryParams, error: 'Missing Basic Auth username or API key.' };
        const b64 = Buffer.from(`${u}:${p}`, 'utf8').toString('base64');
        headers['Authorization'] = `Basic ${b64}`;
        break;
      }
      case 'Custom Header': {
        const hdrName = String(conn.customAuthHeaderName || 'X-API-Key').trim();
        const val = apiKey || accessToken;
        if (!val) return { headers, queryParams, error: `Missing credential for header ${hdrName}.` };
        headers[hdrName] = val;
        if (apiSecret) headers['Secret-Key'] = apiSecret;
        break;
      }
      case 'API Key':
      default: {
        const key = apiKey || accessToken;
        if (!key && conn.category !== 'Email') {
          return { headers, queryParams, error: 'Missing API Key or Access Token.' };
        }
        if (key) {
          headers['Api-Key'] = key;
          headers['X-API-Key'] = key;
        }
        if (apiSecret) {
          headers['Secret-Key'] = apiSecret;
        }
        break;
      }
    }
    return { headers, queryParams };
  },

  async sendRequest(conn, secrets, options) {
    const started = Date.now();
    const base = String(conn.apiBaseUrl || '').trim().replace(/\/+$/, '');
    const endpoint = String(options.pathOverride ?? conn.apiEndpoint ?? '').trim();
    const rawUrl = endpoint.startsWith('http://') || endpoint.startsWith('https://')
      ? endpoint
      : base
      ? `${base}${endpoint ? (endpoint.startsWith('/') ? endpoint : `/${endpoint}`) : ''}`
      : '';

    if (!rawUrl) {
      return {
        ok: false,
        statusCode: 400,
        responseTimeMs: Date.now() - started,
        data: null,
        rawText: '',
        error: `${conn.providerName} is not configured: API Base URL is required.`,
      };
    }

    const auth = this.authenticate(conn, secrets);
    if (auth.error) {
      return {
        ok: false,
        statusCode: 400,
        responseTimeMs: Date.now() - started,
        data: null,
        rawText: '',
        error: `${conn.providerName}: ${auth.error}`,
      };
    }

    const ssrf = await resolveAndValidateExternalUrl(rawUrl, false);
    if (!ssrf.ok) {
      return {
        ok: false,
        statusCode: 400,
        responseTimeMs: Date.now() - started,
        data: null,
        rawText: '',
        error: ssrf.error,
      };
    }

    const targetUrl = ssrf.url;
    const combinedQuery = { ...auth.queryParams, ...(options.query || {}) };
    for (const [k, v] of Object.entries(combinedQuery)) {
      if (v !== undefined && v !== '') {
        targetUrl.searchParams.set(k, String(v));
      }
    }

    const method = String(options.methodOverride || conn.httpMethod || 'POST').toUpperCase();
    const timeoutMs = Math.min(15000, Math.max(1000, Number(options.timeoutMs || conn.timeoutMs || 5000)));
    const maxRetries = Math.min(3, Math.max(0, Number(conn.retryAttempts || 0)));
    const retryDelay = Math.min(2000, Math.max(100, Number(conn.retryDelayMs || 300)));

    let fetchBody: string | undefined;
    const headers = { ...auth.headers };
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      if (options.payload) {
        fetchBody = JSON.stringify(options.payload);
      } else if (conn.requestBodyTemplate) {
        fetchBody = conn.requestBodyTemplate;
      }
    }

    let lastStatus = 0;
    let lastText = '';
    let lastJson: any = null;
    let lastErr = '';

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const res = await fetch(targetUrl.toString(), {
          method,
          headers,
          body: fetchBody,
          redirect: 'manual',
          signal: AbortSignal.timeout(timeoutMs),
        });
        lastStatus = res.status;
        lastText = await res.text().catch(() => '');
        try {
          lastJson = lastText ? JSON.parse(lastText) : null;
        } catch {
          lastJson = null;
        }
        if (res.ok) {
          return {
            ok: true,
            statusCode: res.status,
            responseTimeMs: Date.now() - started,
            data: lastJson ?? { raw: lastText.slice(0, 500) },
            rawText: lastText.slice(0, 1000),
          };
        }
        lastErr =
          lastJson?.message ||
          lastJson?.error?.message ||
          lastJson?.error ||
          `HTTP ${res.status} ${res.statusText}`;
        if (res.status < 500 && res.status !== 429) {
          break;
        }
      } catch (err: any) {
        lastErr =
          err?.name === 'TimeoutError'
            ? `Request timed out after ${timeoutMs}ms`
            : err?.message || 'Network connection failed';
      }
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, retryDelay));
      }
    }

    return {
      ok: false,
      statusCode: lastStatus || 502,
      responseTimeMs: Date.now() - started,
      data: lastJson,
      rawText: lastText.slice(0, 1000),
      error: lastErr || 'Provider API request failed.',
    };
  },

  async testConnection(conn, secrets, testPayload) {
    if (conn.category === 'Email' && conn.smtpHost && !conn.apiBaseUrl) {
      return testSmtpTcpReachability(
        String(conn.smtpHost),
        Number(conn.smtpPort || 587),
        String(conn.smtpEncryption || 'STARTTLS'),
        Number(conn.timeoutMs || 4000)
      );
    }

    if (conn.category === 'Telegram') {
      return sendTelegramBotMessage(
        conn,
        secrets,
        String(
          testPayload?.text ||
            `✅ <b>ALVINA Admin Connected</b>\nTelegram website order notifications are active for <b>${conn.connectionName || 'ALVINA'}</b>.`
        )
      );
    }

    const res = await this.sendRequest(conn, secrets, {
      payload: testPayload,
      timeoutMs: Number(conn.timeoutMs || 5000),
    });
    return {
      ok: res.ok,
      responseCode: res.statusCode,
      responseTimeMs: res.responseTimeMs,
      summary: res.ok
        ? `Connected to ${conn.providerName} (${res.statusCode} in ${res.responseTimeMs}ms)`
        : `${conn.providerName} test failed (${res.statusCode})`,
      rawSummary: redactSensitiveData(res.data),
      error: res.error,
    };
  },

  normalizeFraudResponse(conn, rawData, mobile, statusCode, responseTimeMs) {
    const map = conn.responseMapping || {};
    const extractNum = (customPath: string | undefined, fallbacks: string[]): number => {
      const paths = [customPath, ...fallbacks].filter(Boolean) as string[];
      for (const p of paths) {
        const val = getByPath(rawData, p);
        if (val !== undefined && val !== null && val !== '' && Number.isFinite(Number(val))) {
          return Number(val);
        }
      }
      return 0;
    };

    const totalParcels = extractNum(map.totalParcels, ['total_parcel', 'totalParcels', 'data.total_parcel', 'data.total', 'courierData.summary.total_parcel']);
    const totalOrders = extractNum(map.totalOrders, ['total_orders', 'totalOrders', 'data.total_orders']) || totalParcels;
    const delivered = extractNum(map.delivered, ['success_parcel', 'delivered', 'data.success_parcel', 'data.delivered', 'courierData.summary.success_parcel']);
    const cancelled = extractNum(map.cancelled, ['cancel_parcel', 'cancelled', 'data.cancel_parcel', 'data.cancelled', 'courierData.summary.cancel_parcel']);
    const returned = extractNum(map.returned, ['return_parcel', 'returned', 'data.return_parcel', 'data.returned']);
    const failedDeliveries = cancelled + returned;
    const denom = delivered + failedDeliveries || totalParcels;
    const dataAvailable = denom > 0 || totalOrders > 0;
    const successRate = denom > 0 ? Math.round((delivered / denom) * 1000) / 10 : 0;
    const failureRate = denom > 0 ? Math.round((failedDeliveries / denom) * 1000) / 10 : 0;

    let riskLevel: NormalizedFraudResult['riskLevel'] = 'New Customer / No Courier History';
    let riskScore = 0;
    if (dataAvailable) {
      riskScore = Math.min(100, Math.max(0, Math.round(failureRate)));
      if (riskScore >= 70) riskLevel = 'Critical';
      else if (riskScore >= 45) riskLevel = 'High';
      else if (riskScore >= 20) riskLevel = 'Medium';
      else riskLevel = 'Low';
    }

    const breakdown: NormalizedFraudResult['courierBreakdown'] = [];
    const courierObj = getByPath(rawData, map.courierBreakdown || 'courierData') || rawData?.couriers;
    if (courierObj && typeof courierObj === 'object' && !Array.isArray(courierObj)) {
      for (const [key, val] of Object.entries(courierObj)) {
        if (key === 'summary' || !val || typeof val !== 'object') continue;
        const v: any = val;
        breakdown.push({
          courier: key,
          total: Number(v.total_parcel || v.total || 0),
          delivered: Number(v.success_parcel || v.delivered || 0),
          cancelled: Number(v.cancel_parcel || v.cancelled || 0),
          returned: Number(v.return_parcel || v.returned || 0),
        });
      }
    }

    return {
      customerMobileMasked: maskPhone(mobile),
      providerId: conn.id,
      providerName: conn.providerName,
      totalParcels,
      totalOrders,
      delivered,
      cancelled,
      returned,
      failedDeliveries,
      successRate,
      failureRate,
      courierBreakdown: breakdown,
      riskScore,
      riskLevel,
      warning: !dataAvailable
        ? 'No courier parcel history found for this number. Classified as New Customer / No Courier History.'
        : riskScore >= 45
        ? 'Elevated cancellation/return rate detected across courier records. Verify via call or OTP.'
        : undefined,
      dataAvailable,
      responseCode: statusCode,
      responseTimeMs,
    };
  },
};

export function buildSmsPayloadForProvider(
  conn: any,
  secrets: Record<string, string>,
  mobile: string,
  message: string,
  otpCode?: string
): { query: Record<string, string>; body?: Record<string, any> } {
  const formattedPhone = formatMobileForProvider(mobile, conn.phoneFormat || 'local_01', conn.countryCode || '+880');
  const phoneField = String(conn.phoneField || 'to');
  const msgField = String(conn.messageField || 'message');
  const apiKey = decryptSecret(secrets.apiKey);
  const apiToken = decryptSecret(secrets.accessToken);
  const username = decryptSecret(secrets.username);
  const password = decryptSecret(secrets.password);

  if (conn.requestBodyTemplate) {
    try {
      const filled = interpolateTemplate(conn.requestBodyTemplate, {
        phone: formattedPhone,
        message,
        otp: otpCode || '',
        senderId: conn.senderId || conn.senderNumber || 'ALVINA',
        apiKey: apiKey || apiToken,
        username,
        password,
      });
      const parsed = JSON.parse(filled);
      return { query: {}, body: parsed };
    } catch {
      // Fallback to field object
    }
  }

  const payload: Record<string, any> = {
    [phoneField]: formattedPhone,
    [msgField]: message,
  };
  if (conn.senderId) payload.sender_id = conn.senderId;
  if (conn.senderNumber) payload.sender_number = conn.senderNumber;
  if (otpCode && conn.otpField) payload[conn.otpField] = otpCode;
  if (conn.providerSlug === 'alpha-sms' && apiKey) {
    payload.api_key = apiKey;
    payload.msg = message;
  } else if (conn.providerSlug === 'sms-net-bd' && apiKey) {
    payload.api_key = apiKey;
  } else if (conn.providerSlug === 'ssl-wireless') {
    if (apiToken || apiKey) payload.api_token = apiToken || apiKey;
    if (conn.senderId) payload.sid = conn.senderId;
    payload.sms = message;
    payload.msisdn = formattedPhone;
  } else if (conn.providerSlug === 'bulksmsbd') {
    payload.api_key = apiKey;
    payload.senderid = conn.senderId || '';
    payload.number = formattedPhone;
    payload.message = message;
  } else if (conn.providerSlug === 'greenweb-sms') {
    payload.token = apiToken || apiKey;
    payload.to = formattedPhone;
    payload.message = message;
  }

  if (String(conn.httpMethod || 'POST').toUpperCase() === 'GET') {
    const query: Record<string, string> = {};
    for (const [k, v] of Object.entries(payload)) {
      if (v !== undefined && v !== null && v !== '') query[k] = String(v);
    }
    return { query };
  }
  return { query: {}, body: payload };
}

export function buildFraudPayloadForProvider(
  conn: any,
  mobile: string
): { query: Record<string, string>; body?: Record<string, any> } {
  const formatted = formatMobileForProvider(mobile, conn.phoneFormat || 'local_01', conn.countryCode || '+880');
  const phoneField = String(conn.phoneField || 'phone');
  if (conn.requestBodyTemplate) {
    try {
      const filled = interpolateTemplate(conn.requestBodyTemplate, {
        phone: formatted,
        countryCode: conn.countryCode || '+880',
      });
      return { query: {}, body: JSON.parse(filled) };
    } catch {
      // Fallback
    }
  }
  if (String(conn.httpMethod || 'POST').toUpperCase() === 'GET') {
    return { query: { [phoneField]: formatted } };
  }
  return { query: {}, body: { [phoneField]: formatted } };
}

export const BUILT_IN_PROVIDER_TEMPLATES: Array<{
  id: string;
  providerSlug: string;
  providerName: string;
  connectionName: string;
  category: string;
  description: string;
  websiteUrl?: string;
  docsUrl?: string;
  logoText: string;
  logoColor: string;
  httpMethod: 'GET' | 'POST';
  authMethod: string;
  phoneField?: string;
  messageField?: string;
  capabilities: string[];
  supportsBalanceApi?: boolean;
  supportsDeliveryReport?: boolean;
  requiredCredentialFields: string[];
}> = [
  // A. FRAUD CHECKER PROVIDERS (6)
  {
    id: 'prov-fraudbd',
    providerSlug: 'fraudbd',
    providerName: 'FraudBD',
    connectionName: 'FraudBD Multi-Courier Fraud Checker',
    category: 'Fraud Checker',
    description: 'Configure your authorized FraudBD API endpoint and credentials to query BD courier delivery history.',
    websiteUrl: 'https://fraudbd.com',
    logoText: 'FBD',
    logoColor: 'bg-rose-600 text-white',
    httpMethod: 'POST',
    authMethod: 'API Key',
    phoneField: 'phone',
    capabilities: ['Courier History Check', 'Delivered / Return Ratio', 'Courier Breakdown'],
    requiredCredentialFields: ['apiKey', 'apiSecret'],
  },
  {
    id: 'prov-smartpos-fraud',
    providerSlug: 'smartpos-bd',
    providerName: 'SmartPOS BD Fraud Checker',
    connectionName: 'SmartPOS BD Fraud Checker',
    category: 'Fraud Checker',
    description: 'Connect SmartPOS BD customer courier risk API using your merchant API token and configured endpoint.',
    logoText: 'SP',
    logoColor: 'bg-indigo-600 text-white',
    httpMethod: 'POST',
    authMethod: 'Bearer Token',
    phoneField: 'mobile',
    capabilities: ['Customer Parcel Summary', 'Risk Evaluation'],
    requiredCredentialFields: ['accessToken'],
  },
  {
    id: 'prov-bd-courier',
    providerSlug: 'bd-courier',
    providerName: 'BD Courier',
    connectionName: 'BD Courier Fraud Check API',
    category: 'Fraud Checker',
    description: 'Cross-courier parcel success and return analytics via BD Courier API (configure official endpoint & token).',
    websiteUrl: 'https://bdcourier.com',
    logoText: 'BDC',
    logoColor: 'bg-sky-600 text-white',
    httpMethod: 'POST',
    authMethod: 'Bearer Token',
    phoneField: 'phone',
    capabilities: ['Cross-Courier Parcel History', 'Per-Courier Delivery Stats'],
    requiredCredentialFields: ['accessToken'],
  },
  {
    id: 'prov-onsoftcode',
    providerSlug: 'onsoftcode',
    providerName: 'Onsoftcode Fraud Checker',
    connectionName: 'Onsoftcode Fraud Checker',
    category: 'Fraud Checker',
    description: 'Onsoftcode courier history checker integration with configurable response mapping.',
    logoText: 'OSC',
    logoColor: 'bg-purple-600 text-white',
    httpMethod: 'POST',
    authMethod: 'API Key',
    phoneField: 'phone',
    capabilities: ['Multi-Courier Lookup', 'Response Mapping'],
    requiredCredentialFields: ['apiKey'],
  },
  {
    id: 'prov-fraudchecker-link',
    providerSlug: 'fraudchecker-link',
    providerName: 'FraudChecker.link',
    connectionName: 'FraudChecker.link API',
    category: 'Fraud Checker',
    description: 'FraudChecker.link parcel history lookup via authorized API key and base URL.',
    websiteUrl: 'https://fraudchecker.link',
    logoText: 'FCL',
    logoColor: 'bg-amber-600 text-white',
    httpMethod: 'POST',
    authMethod: 'API Key',
    phoneField: 'phone',
    capabilities: ['Courier Success Rate', 'Parcel Ratio Check'],
    requiredCredentialFields: ['apiKey'],
  },
  {
    id: 'prov-fraud-custom',
    providerSlug: 'custom-fraud',
    providerName: 'Custom Fraud Checker API',
    connectionName: 'Custom Fraud Checker API',
    category: 'Fraud Checker',
    description: 'Connect any custom courier risk / fraud verification REST API with full request & JSON field mapping.',
    logoText: 'CFC',
    logoColor: 'bg-slate-700 text-white',
    httpMethod: 'POST',
    authMethod: 'Custom Header',
    phoneField: 'phone',
    capabilities: ['Custom Headers', 'Custom JSON Body', 'Custom Response Mapping'],
    requiredCredentialFields: ['apiKey', 'apiSecret', 'accessToken'],
  },

  // B. SMS PROVIDERS (7)
  {
    id: 'prov-alpha-sms',
    providerSlug: 'alpha-sms',
    providerName: 'Alpha SMS',
    connectionName: 'Alpha SMS Gateway',
    category: 'SMS',
    description: 'Transactional & OTP SMS gateway (Alpha SMS). Supports balance check where enabled on account.',
    websiteUrl: 'https://sms.net.bd',
    logoText: 'αSMS',
    logoColor: 'bg-blue-600 text-white',
    httpMethod: 'POST',
    authMethod: 'API Key',
    phoneField: 'to',
    messageField: 'msg',
    capabilities: ['OTP SMS', 'Transactional SMS', 'Balance Check API', 'Sender ID'],
    supportsBalanceApi: true,
    supportsDeliveryReport: true,
    requiredCredentialFields: ['apiKey'],
  },
  {
    id: 'prov-sms-net-bd',
    providerSlug: 'sms-net-bd',
    providerName: 'SMS.NET.BD',
    connectionName: 'SMS.NET.BD API',
    category: 'SMS',
    description: 'SMS.NET.BD bulk, transactional & OTP messaging provider with balance endpoint support.',
    websiteUrl: 'https://sms.net.bd',
    logoText: 'SNB',
    logoColor: 'bg-teal-600 text-white',
    httpMethod: 'POST',
    authMethod: 'API Key',
    phoneField: 'to',
    messageField: 'msg',
    capabilities: ['OTP SMS', 'Order SMS', 'Balance API', 'Delivery Status'],
    supportsBalanceApi: true,
    supportsDeliveryReport: true,
    requiredCredentialFields: ['apiKey'],
  },
  {
    id: 'prov-ssl-wireless',
    providerSlug: 'ssl-wireless',
    providerName: 'SSL Wireless',
    connectionName: 'SSL Wireless SMS',
    category: 'SMS',
    description: 'Enterprise Bangladesh SMS gateway (SSL Wireless) using API Token and registered SID.',
    websiteUrl: 'https://sslwireless.com',
    logoText: 'SSL',
    logoColor: 'bg-indigo-700 text-white',
    httpMethod: 'POST',
    authMethod: 'Bearer Token',
    phoneField: 'msisdn',
    messageField: 'sms',
    capabilities: ['OTP SMS', 'Masking Sender ID (SID)', 'Delivery Status'],
    supportsBalanceApi: false,
    supportsDeliveryReport: true,
    requiredCredentialFields: ['accessToken'],
  },
  {
    id: 'prov-bulksmsbd',
    providerSlug: 'bulksmsbd',
    providerName: 'BulkSMSBD',
    connectionName: 'BulkSMSBD Gateway',
    category: 'SMS',
    description: 'BulkSMSBD HTTP API for customer notifications and OTP messages.',
    websiteUrl: 'https://bulksmsbd.net',
    logoText: 'BSB',
    logoColor: 'bg-emerald-600 text-white',
    httpMethod: 'POST',
    authMethod: 'API Key',
    phoneField: 'number',
    messageField: 'message',
    capabilities: ['OTP SMS', 'Order SMS', 'Balance API'],
    supportsBalanceApi: true,
    supportsDeliveryReport: false,
    requiredCredentialFields: ['apiKey'],
  },
  {
    id: 'prov-greenweb-sms',
    providerSlug: 'greenweb-sms',
    providerName: 'GreenWeb SMS',
    connectionName: 'GreenWeb SMS API',
    category: 'SMS',
    description: 'GreenWeb BD SMS API with token-based authentication and balance query.',
    logoText: 'GW',
    logoColor: 'bg-green-600 text-white',
    httpMethod: 'POST',
    authMethod: 'Bearer Token',
    phoneField: 'to',
    messageField: 'message',
    capabilities: ['OTP SMS', 'Notification SMS', 'Balance Check'],
    supportsBalanceApi: true,
    supportsDeliveryReport: false,
    requiredCredentialFields: ['accessToken'],
  },
  {
    id: 'prov-mim-sms',
    providerSlug: 'mim-sms',
    providerName: 'MiM SMS',
    connectionName: 'MiM SMS Gateway',
    category: 'SMS',
    description: 'MiM SMS transactional and OTP provider.',
    logoText: 'MiM',
    logoColor: 'bg-cyan-600 text-white',
    httpMethod: 'POST',
    authMethod: 'API Key',
    phoneField: 'MobileNumber',
    messageField: 'Message',
    capabilities: ['OTP SMS', 'Transactional SMS'],
    supportsBalanceApi: true,
    supportsDeliveryReport: true,
    requiredCredentialFields: ['apiKey', 'username'],
  },
  {
    id: 'prov-custom-sms',
    providerSlug: 'custom-sms',
    providerName: 'Custom SMS API',
    connectionName: 'Custom SMS API',
    category: 'SMS',
    description: 'Connect any HTTP/REST SMS gateway with custom request parameters and JSON body template.',
    logoText: 'SMS',
    logoColor: 'bg-slate-700 text-white',
    httpMethod: 'POST',
    authMethod: 'Custom Header',
    phoneField: 'phone',
    messageField: 'message',
    capabilities: ['Custom Template', 'OTP & Notification Routing'],
    supportsBalanceApi: false,
    supportsDeliveryReport: false,
    requiredCredentialFields: ['apiKey', 'accessToken', 'username', 'password'],
  },

  // C. COURIER PROVIDERS (7)
  {
    id: 'prov-steadfast',
    providerSlug: 'steadfast',
    providerName: 'Steadfast',
    connectionName: 'Steadfast Courier API',
    category: 'Courier',
    description: 'Create parcels, bulk booking, live tracking, COD status and webhook updates via Steadfast.',
    logoText: 'SF',
    logoColor: 'bg-emerald-700 text-white',
    httpMethod: 'POST',
    authMethod: 'API Key',
    capabilities: ['Create Parcel', 'Bulk Parcel Creation', 'Parcel Tracking', 'Delivery Status', 'Return Status', 'COD', 'COD Settlement', 'Cancel Parcel', 'Webhooks', 'Delivery Reports'],
    requiredCredentialFields: ['apiKey', 'apiSecret'],
  },
  {
    id: 'prov-pathao',
    providerSlug: 'pathao',
    providerName: 'Pathao',
    connectionName: 'Pathao Courier API',
    category: 'Courier',
    description: 'Pathao Merchant Aladdin API for parcel creation, store routing, tracking & webhook events.',
    logoText: 'PTH',
    logoColor: 'bg-red-600 text-white',
    httpMethod: 'POST',
    authMethod: 'Bearer Token',
    capabilities: ['Create Parcel', 'Bulk Parcel Creation', 'Parcel Tracking', 'Delivery Status', 'COD', 'Webhooks'],
    requiredCredentialFields: ['accessToken', 'apiKey', 'apiSecret'],
  },
  {
    id: 'prov-redx',
    providerSlug: 'redx',
    providerName: 'RedX',
    connectionName: 'RedX Logistics API',
    category: 'Courier',
    description: 'RedX Open API for parcel creation, area coverage, tracking & COD delivery updates.',
    logoText: 'RDX',
    logoColor: 'bg-rose-700 text-white',
    httpMethod: 'POST',
    authMethod: 'Bearer Token',
    capabilities: ['Create Parcel', 'Parcel Tracking', 'Delivery Status', 'Return Status', 'COD', 'Webhooks'],
    requiredCredentialFields: ['accessToken'],
  },
  {
    id: 'prov-ecourier',
    providerSlug: 'ecourier',
    providerName: 'eCourier',
    connectionName: 'eCourier API',
    category: 'Courier',
    description: 'eCourier parcel booking, parcel status tracking & COD settlement reporting.',
    logoText: 'eC',
    logoColor: 'bg-sky-700 text-white',
    httpMethod: 'POST',
    authMethod: 'Custom Header',
    capabilities: ['Create Parcel', 'Parcel Tracking', 'Delivery Status', 'COD', 'Cancel Parcel'],
    requiredCredentialFields: ['apiKey', 'apiSecret'],
  },
  {
    id: 'prov-sundarban',
    providerSlug: 'sundarban',
    providerName: 'Sundarban',
    connectionName: 'Sundarban Courier',
    category: 'Courier',
    description: 'Sundarban Courier hub & API dispatch integration.',
    logoText: 'SC',
    logoColor: 'bg-amber-700 text-white',
    httpMethod: 'POST',
    authMethod: 'API Key',
    capabilities: ['Create Parcel', 'Delivery Reports'],
    requiredCredentialFields: ['apiKey', 'apiSecret'],
  },
  {
    id: 'prov-carrybee',
    providerSlug: 'carrybee',
    providerName: 'CarryBee',
    connectionName: 'CarryBee Express API',
    category: 'Courier',
    description: 'CarryBee express parcel booking, tracking, and COD webhook status sync.',
    logoText: 'CB',
    logoColor: 'bg-yellow-600 text-white',
    httpMethod: 'POST',
    authMethod: 'Bearer Token',
    capabilities: ['Create Parcel', 'Parcel Tracking', 'COD', 'Webhooks'],
    requiredCredentialFields: ['accessToken', 'apiKey'],
  },
  {
    id: 'prov-paperfly',
    providerSlug: 'paperfly',
    providerName: 'Paperfly',
    connectionName: 'Paperfly Wing API',
    category: 'Courier',
    description: 'Paperfly nationwide order dispatch, live tracking, and return status updates.',
    logoText: 'PF',
    logoColor: 'bg-blue-700 text-white',
    httpMethod: 'POST',
    authMethod: 'Basic Auth',
    capabilities: ['Create Parcel', 'Parcel Tracking', 'Delivery Status', 'Return Status', 'COD', 'Cancel Parcel'],
    requiredCredentialFields: ['username', 'password', 'apiKey'],
  },

  // D. PAYMENT PROVIDERS (5)
  {
    id: 'prov-bkash',
    providerSlug: 'bkash',
    providerName: 'bKash',
    connectionName: 'bKash Tokenized Checkout',
    category: 'Payment',
    description: 'bKash Merchant Tokenized Checkout API (Sandbox / Live mode with credential verification).',
    logoText: 'bK',
    logoColor: 'bg-pink-600 text-white',
    httpMethod: 'POST',
    authMethod: 'API Key',
    capabilities: ['Checkout Payment', 'Payment Verification', 'Refund Support', 'Webhooks'],
    requiredCredentialFields: ['apiKey', 'apiSecret', 'username', 'password'],
  },
  {
    id: 'prov-nagad',
    providerSlug: 'nagad',
    providerName: 'Nagad',
    connectionName: 'Nagad Merchant Gateway',
    category: 'Payment',
    description: 'Nagad PGW checkout and payment verification integration.',
    logoText: 'NG',
    logoColor: 'bg-orange-600 text-white',
    httpMethod: 'POST',
    authMethod: 'API Key',
    capabilities: ['Checkout Payment', 'Payment Status', 'Callback Verification'],
    requiredCredentialFields: ['apiKey', 'apiSecret'],
  },
  {
    id: 'prov-rocket',
    providerSlug: 'rocket',
    providerName: 'Rocket',
    connectionName: 'Rocket / DBBL Gateway',
    category: 'Payment',
    description: 'DBBL Rocket mobile banking payment verification and merchant integration.',
    logoText: 'RK',
    logoColor: 'bg-purple-700 text-white',
    httpMethod: 'POST',
    authMethod: 'API Key',
    capabilities: ['Payment Status', 'Merchant Callback'],
    requiredCredentialFields: ['apiKey', 'apiSecret'],
  },
  {
    id: 'prov-bank-payment',
    providerSlug: 'bank-payment',
    providerName: 'Bank Payment',
    connectionName: 'Bank / Card Gateway',
    category: 'Payment',
    description: 'SSLCommerz / Bank Payment Gateway checkout & IPN callback configuration.',
    logoText: 'BNK',
    logoColor: 'bg-slate-800 text-white',
    httpMethod: 'POST',
    authMethod: 'API Key',
    capabilities: ['Card & Bank Checkout', 'IPN Webhook', 'Refund Support'],
    requiredCredentialFields: ['apiKey', 'apiSecret'],
  },
  {
    id: 'prov-custom-payment',
    providerSlug: 'custom-payment',
    providerName: 'Custom Payment API',
    connectionName: 'Custom Payment Gateway',
    category: 'Payment',
    description: 'Connect any custom payment gateway API with sandbox/live switch and callback verification.',
    logoText: 'PAY',
    logoColor: 'bg-slate-600 text-white',
    httpMethod: 'POST',
    authMethod: 'Bearer Token',
    capabilities: ['Payment Init', 'Status Check', 'Webhooks'],
    requiredCredentialFields: ['apiKey', 'apiSecret', 'accessToken'],
  },

  // E. META CONNECTIONS
  {
    id: 'prov-meta-suite',
    providerSlug: 'meta-suite',
    providerName: 'Meta Business & CAPI',
    connectionName: 'Meta Business / Pixel / CAPI',
    category: 'Meta',
    description: 'Meta Business Suite, Facebook Page, Instagram Business, Ad Account, Meta Pixel & Conversions API.',
    logoText: 'META',
    logoColor: 'bg-blue-600 text-white',
    httpMethod: 'POST',
    authMethod: 'Bearer Token',
    capabilities: ['Meta Business', 'Facebook Page', 'Instagram Business', 'Ad Account', 'Meta Pixel', 'Meta Conversions API'],
    requiredCredentialFields: ['accessToken'],
  },

  // F. GOOGLE CONNECTIONS
  {
    id: 'prov-google-suite',
    providerSlug: 'google-suite',
    providerName: 'Google Analytics & Ads',
    connectionName: 'GA4 / GTM / Search Console / Ads',
    category: 'Google',
    description: 'Google Analytics 4, Google Tag Manager, Search Console, and Google Ads integration.',
    logoText: 'G4',
    logoColor: 'bg-amber-500 text-white',
    httpMethod: 'POST',
    authMethod: 'OAuth2',
    capabilities: ['Google Analytics 4', 'Google Tag Manager', 'Google Search Console', 'Google Ads'],
    requiredCredentialFields: ['apiKey', 'accessToken', 'refreshToken'],
  },

  // G. TIKTOK CONNECTIONS
  {
    id: 'prov-tiktok-suite',
    providerSlug: 'tiktok-suite',
    providerName: 'TikTok Business & Events API',
    connectionName: 'TikTok Ads / Pixel / Events API',
    category: 'TikTok',
    description: 'TikTok Business Center, Advertiser Account, TikTok Pixel, and TikTok Events API.',
    logoText: 'TT',
    logoColor: 'bg-zinc-900 text-white',
    httpMethod: 'POST',
    authMethod: 'Bearer Token',
    capabilities: ['TikTok Business', 'TikTok Ads', 'TikTok Pixel', 'TikTok Events API'],
    requiredCredentialFields: ['accessToken'],
  },

  // H. WHATSAPP CONNECTIONS
  {
    id: 'prov-whatsapp-cloud',
    providerSlug: 'whatsapp-cloud',
    providerName: 'WhatsApp Cloud API',
    connectionName: 'WhatsApp Business Cloud API',
    category: 'WhatsApp',
    description: 'Official Meta WhatsApp Cloud API for order alerts, booking confirmations & template messaging.',
    logoText: 'WA',
    logoColor: 'bg-emerald-600 text-white',
    httpMethod: 'POST',
    authMethod: 'Bearer Token',
    capabilities: ['Template Messages', 'Booking Alerts', 'Webhook Verify Token'],
    requiredCredentialFields: ['accessToken', 'verifyToken'],
  },

  // I. EMAIL CONNECTIONS
  {
    id: 'prov-email-smtp',
    providerSlug: 'email-smtp',
    providerName: 'SMTP / Email API',
    connectionName: 'SMTP & Custom Email Gateway',
    category: 'Email',
    description: 'Transactional email delivery via authenticated SMTP server or external Email REST API.',
    logoText: 'MAIL',
    logoColor: 'bg-violet-600 text-white',
    httpMethod: 'POST',
    authMethod: 'SMTP Auth',
    capabilities: ['Order Invoices', 'Password Reset', 'Booking Receipts', 'Test Email'],
    requiredCredentialFields: ['username', 'password', 'apiKey'],
  },

  // J. TELEGRAM BOT ALERTS
  {
    id: 'prov-telegram-bot',
    providerSlug: 'telegram-bot',
    providerName: 'Telegram Bot',
    connectionName: 'Telegram Website Order Alerts',
    category: 'Telegram',
    description: 'Send instant Website order notifications automatically to your Telegram Group or Chat ID.',
    logoText: 'TG',
    logoColor: 'bg-sky-500 text-white',
    websiteUrl: 'https://core.telegram.org/bots/api',
    docsUrl: 'https://core.telegram.org/bots/api',
    httpMethod: 'POST',
    authMethod: 'Bearer Token',
    capabilities: ['Website Order Alerts', 'Instant Bot Notifications', 'Test Message'],
    requiredCredentialFields: ['accessToken'],
  },
];

export async function sendTelegramBotMessage(
  conn: any,
  secrets: Record<string, string>,
  text: string
): Promise<ProviderTestResult> {
  const started = Date.now();
  const botToken = decryptSecret(secrets.accessToken || secrets.apiKey || '').trim();
  const chatId = String(conn?.telegramChatId || conn?.senderId || conn?.pageId || '').trim();
  if (!botToken) {
    return {
      ok: false,
      responseCode: 400,
      responseTimeMs: 0,
      summary: 'Telegram Bot Token is not configured.',
      error: 'Missing Bot Token. Save your Telegram Bot Token first.',
    };
  }
  if (!chatId) {
    return {
      ok: false,
      responseCode: 400,
      responseTimeMs: 0,
      summary: 'Telegram Chat ID is not configured.',
      error: 'Missing Telegram Chat ID. Enter target Chat ID or Channel ID.',
    };
  }

  const base = String(conn?.apiBaseUrl || 'https://api.telegram.org').replace(/\/+$/, '');
  const endpointUrl = `${base}/bot${encodeURIComponent(botToken)}/sendMessage`;
  const validated = await resolveAndValidateExternalUrl(endpointUrl, true);
  if (!validated.ok) {
    return {
      ok: false,
      responseCode: 400,
      responseTimeMs: Date.now() - started,
      summary: 'Blocked Telegram endpoint URL',
      error: validated.error,
    };
  }

  try {
    const res = await fetch(validated.url.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(Math.max(2000, Number(conn?.timeoutMs || 6000))),
    });
    const raw = await res.text();
    let json: any = null;
    try {
      json = raw ? JSON.parse(raw) : null;
    } catch {
      json = null;
    }
    const ms = Date.now() - started;
    const tgOk = res.ok && (json?.ok !== false);
    return {
      ok: tgOk,
      responseCode: res.status,
      responseTimeMs: ms,
      summary: tgOk
        ? `Telegram alert sent to chat ${chatId} (${ms}ms)`
        : `Telegram API returned ${res.status}: ${json?.description || 'Delivery failed'}`,
      rawSummary: redactSensitiveData(json || {}),
      error: tgOk ? undefined : json?.description || `HTTP ${res.status}`,
    };
  } catch (err: any) {
    return {
      ok: false,
      responseCode: 502,
      responseTimeMs: Date.now() - started,
      summary: 'Telegram network failure',
      error: err?.message || 'Unable to reach api.telegram.org',
    };
  }
}
