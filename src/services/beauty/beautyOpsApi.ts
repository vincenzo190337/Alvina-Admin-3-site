import { getCsrfToken } from '../security/securityService';
import { getAdminAuthHeaders } from '../api/backendSyncService';

async function apiRequest<T = any>(
  url: string,
  method: 'GET' | 'POST' = 'GET',
  body?: Record<string, any>
): Promise<{ ok: boolean; data?: T; error?: string }> {
  try {
    const extra: Record<string, string> = {};
    if (method !== 'GET') {
      extra['Content-Type'] = 'application/json';
      const csrf = await getCsrfToken();
      if (csrf) {
        extra['X-CSRF-Token'] = csrf;
        extra['X-XSRF-TOKEN'] = csrf;
      }
    }
    const res = await fetch(url, {
      method,
      credentials: 'include',
      headers: getAdminAuthHeaders(extra),
      body: method !== 'GET' ? JSON.stringify(body || {}) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: json?.error || json?.message || `HTTP ${res.status}` };
    }
    return { ok: true, data: json as T };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network unavailable' };
  }
}

export const beautyOpsApi = {
  getDashboard: () => apiRequest('/api/beauty/dashboard', 'GET'),
  getInvoices: () => apiRequest('/api/beauty/invoices', 'GET'),
  createInvoice: (payload: Record<string, any>) => apiRequest('/api/beauty/invoices', 'POST', payload),
  payInvoice: (id: string, payload: Record<string, any>) =>
    apiRequest(`/api/beauty/invoices/${encodeURIComponent(id)}/pay`, 'POST', payload),
  refundInvoice: (id: string, payload: Record<string, any>) =>
    apiRequest(`/api/beauty/invoices/${encodeURIComponent(id)}/refund`, 'POST', payload),
  getInventory: () => apiRequest('/api/beauty/inventory', 'GET'),
  adjustInventory: (payload: Record<string, any>) => apiRequest('/api/beauty/inventory/adjust', 'POST', payload),
  saveConsumable: (payload: Record<string, any>) => apiRequest('/api/beauty/inventory/consumables', 'POST', payload),
  getFacilityCare: () => apiRequest('/api/beauty/facility-care', 'GET'),
  mutateFacilityCare: (entity: string, record: Record<string, any>, action: 'save' | 'delete' = 'save') =>
    apiRequest('/api/beauty/facility-care', 'POST', { entity, record, action }),
  getOps: () => apiRequest('/api/beauty/ops', 'GET'),
  mutateOps: (entity: string, record: Record<string, any>, action: 'save' | 'delete' | 'redeem_session' = 'save') =>
    apiRequest('/api/beauty/ops', 'POST', { entity, record, action }),
};
