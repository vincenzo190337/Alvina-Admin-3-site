import { ensureSanctumCsrfCookie, getCsrfToken, getXsrfCookieToken, resetCsrfToken } from '../security/securityService';
import type {
  CrmCustomer,
  LandingAbExperiment,
  LandingFormDefinition,
  LandingImportRecord,
  LandingLeadSettings,
  LandingLeadSubmission,
  LandingPage,
} from '../../types';

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const xsrf = getXsrfCookieToken();
  return {
    Accept: 'application/json',
    ...(xsrf ? { 'X-XSRF-TOKEN': xsrf } : {}),
    ...extra,
  };
}

async function postJson<T = any>(url: string, body: Record<string, any>): Promise<T> {
  let csrf = await getCsrfToken();
  const attempt = async (tok: string) =>
    fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders({
        'Content-Type': 'application/json',
        ...(tok ? { 'X-XSRF-TOKEN': tok, 'X-CSRF-Token': tok } : {}),
      }),
      body: JSON.stringify(body),
    });

  let res = await attempt(csrf);
  if (res.status === 419 || res.status === 403) {
    resetCsrfToken();
    csrf = (await ensureSanctumCsrfCookie(true)) || (await getCsrfToken());
    res = await attempt(csrf);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed (${res.status})`);
  }
  return data as T;
}

export const landingV2Service = {
  async exportLandingBackup(landingId: number): Promise<any> {
    const res = await fetch(`/api/landings/${landingId}/export`, {
      credentials: 'include',
      headers: authHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Failed to export landing backup.');
    return data.backup;
  },

  async restoreLandingBackup(backup: unknown): Promise<{ ok: boolean; landing?: LandingPage; error?: string }> {
    return postJson('/api/landings/restore', { backup });
  },

  async importLandingCode(payload: {
    name: string;
    slug?: string;
    pageCategory?: string;
    websiteSection?: 'dress' | 'skincare' | 'beauty_parlour' | 'general';
    html: string;
    css: string;
    js: string;
    assets?: Array<{ id: string; name: string; type: string; url: string; size?: number }>;
    sourceType?: 'paste' | 'html' | 'zip';
    fileName?: string;
    targetPageId?: number;
  }): Promise<{
    ok: boolean;
    landing: LandingPage;
    importRecord: LandingImportRecord;
    importHistory: LandingImportRecord[];
    scan: { securityWarnings: string[]; externalDependencies: string[]; blockedPatternsCount: number };
  }> {
    return postJson('/api/landings/import-code', payload);
  },

  async saveForm(form: LandingFormDefinition): Promise<{ ok: boolean; form: LandingFormDefinition }> {
    return postJson('/api/landings/forms/save', { form });
  },

  async deleteForm(id: string): Promise<{ ok: boolean }> {
    return postJson('/api/landings/forms/delete', { id });
  },

  async updateLead(lead: LandingLeadSubmission): Promise<{ ok: boolean; lead: LandingLeadSubmission }> {
    return postJson('/api/landings/leads/update', { lead });
  },

  async saveLeadSettings(settings: LandingLeadSettings): Promise<{ ok: boolean; settings: LandingLeadSettings }> {
    return postJson('/api/landings/lead-settings/save', { settings });
  },

  async submitPublicLeadForm(payload: {
    formId?: string;
    formName?: string;
    formTitle?: string;
    formType?: string;
    landingPageId?: number;
    sourcePageTitle?: string;
    landingPageName?: string;
    sourceSlug?: string;
    landingSlug?: string;
    websiteSection?: string;
    businessSection?: string;
    name: string;
    phone: string;
    email?: string;
    payload?: Record<string, any>;
    values?: Record<string, any>;
    consentAccepted?: boolean;
    _hp?: string;
    visitorId?: string;
    sessionId?: string;
    variant?: 'A' | 'B';
    device?: string;
    trafficSource?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
  }): Promise<{
    ok: boolean;
    lead: LandingLeadSubmission;
    duplicateDetected: boolean;
    crmCustomerId?: number;
    customers?: CrmCustomer[];
    successMessage?: string;
    redirectUrl?: string;
  }> {
    const res = await fetch('/api/storefront/landing-form-submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Failed to submit form.');
    return data;
  },

  async saveAbExperiment(
    experiment: LandingAbExperiment
  ): Promise<{ ok: boolean; experiment: LandingAbExperiment }> {
    return postJson('/api/landings/ab-experiments/save', { experiment });
  },

  async updateAbStatus(
    id: string,
    status: LandingAbExperiment['status']
  ): Promise<{ ok: boolean; experiment: LandingAbExperiment }> {
    return postJson('/api/landings/ab-experiments/status', { id, status });
  },

  async selectAbWinner(
    id: string,
    winner: 'A' | 'B',
    applyToPage = true
  ): Promise<{ ok: boolean; experiment: LandingAbExperiment; landing?: LandingPage }> {
    return postJson('/api/landings/ab-experiments/winner', { id, winner, applyToPage });
  },

  async resolvePublicLanding(
    slug: string,
    previewToken?: string
  ): Promise<{
    ok: boolean;
    landing: LandingPage;
    redirectedFrom?: string | null;
    redirectTo?: string | null;
    activeExperiment?: LandingAbExperiment | null;
    forms?: LandingFormDefinition[];
    leadSettings?: { spamProtectionEnabled: boolean; defaultSuccessMessage: string };
  }> {
    const q = previewToken ? `?previewToken=${encodeURIComponent(previewToken)}` : '';
    const res = await fetch(`/api/storefront/landing/${encodeURIComponent(slug)}${q}`, {
      credentials: 'include',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Landing page not found.');
    return data;
  },
};
