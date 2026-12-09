/**
 * ALVINA — AI ORDER CLIENT API SERVICE
 */

import type {
  AiOrderBillingBreakdown,
  AiOrderExtractionResult,
  AiOrderSession,
  AiOrderSettings,
  AiOrderStateBundle,
  CustomDressInvoice,
  Order,
} from '../../types';
import { getAdminAuthHeaders } from './backendSyncService';
import { ensureSanctumCsrfCookie, getCsrfToken, resetCsrfToken } from '../security/securityService';

async function aiRequest<T = any>(
  method: 'GET' | 'POST',
  url: string,
  body?: Record<string, any>
): Promise<T> {
  const extraHeaders: Record<string, string> = {};
  if (method !== 'GET') extraHeaders['Content-Type'] = 'application/json';

  let csrf = method !== 'GET' ? await getCsrfToken() : '';
  const doFetch = (tok: string) =>
    fetch(url, {
      method,
      credentials: 'include',
      headers: getAdminAuthHeaders({
        ...extraHeaders,
        ...(tok ? { 'X-XSRF-TOKEN': tok, 'X-CSRF-Token': tok } : {}),
      }),
      ...(method !== 'GET' ? { body: JSON.stringify(body || {}) } : {}),
    });

  let res = await doFetch(csrf);
  if (method !== 'GET' && (res.status === 419 || res.status === 403)) {
    const cloneJson = await res.clone().json().catch(() => ({}));
    if (res.status === 419 || String(cloneJson?.error || '').toLowerCase().includes('csrf')) {
      resetCsrfToken();
      csrf = (await ensureSanctumCsrfCookie(true)) || (await getCsrfToken());
      res = await doFetch(csrf);
    }
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error || json?.message || `HTTP ${res.status}`);
  }
  return json as T;
}

export const aiOrderApi = {
  async fetchState(): Promise<{ state: AiOrderStateBundle }> {
    return aiRequest('GET', '/api/ai-order/state');
  },

  async analyzeText(payload: {
    rawInputText: string;
    preferredProvider?: 'gemini' | 'openai' | 'anthropic';
    idempotencyKey?: string;
  }): Promise<{ session: AiOrderSession; state: AiOrderStateBundle }> {
    return aiRequest('POST', '/api/ai-order/analyze', payload);
  },

  async lookupAndMatch(payload: {
    phone?: string;
    customerName?: string;
    items?: Array<{ dressNameOrCode: string }>;
  }): Promise<{
    customerCandidates: AiOrderSession['customerCandidates'];
    designCandidates: AiOrderSession['designCandidates'];
  }> {
    return aiRequest('POST', '/api/ai-order/match', payload);
  },

  async confirmOrder(
    sessionId: string,
    payload: {
      extraction: AiOrderExtractionResult;
      billing: AiOrderBillingBreakdown;
      selectedCustomerId?: string;
      allowCreateNewCustomer?: boolean;
      syncToSheetTab?: boolean;
      generateInvoiceNow?: boolean;
      idempotencyKey: string;
    }
  ): Promise<{
    session: AiOrderSession;
    order?: Order;
    invoice?: CustomDressInvoice;
    state: AiOrderStateBundle;
  }> {
    return aiRequest('POST', `/api/ai-order/sessions/${encodeURIComponent(sessionId)}/confirm`, payload);
  },

  async generateInvoice(
    sessionId: string,
    payload: {
      billing: AiOrderBillingBreakdown;
      notes?: string;
      idempotencyKey: string;
    }
  ): Promise<{
    session: AiOrderSession;
    invoice: CustomDressInvoice;
    order?: Order;
    state: AiOrderStateBundle;
  }> {
    return aiRequest('POST', `/api/ai-order/sessions/${encodeURIComponent(sessionId)}/invoice`, payload);
  },

  async saveSettings(settings: Partial<AiOrderSettings>): Promise<{ state: AiOrderStateBundle }> {
    return aiRequest('POST', '/api/ai-order/settings', settings);
  },
};
