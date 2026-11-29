export type WebsiteVisitSection = 'dress' | 'skincare' | 'beauty-parlour' | 'landing';

export interface WebsiteVisitRecord {
  id: string;
  visitorId: string;
  sessionId: string;
  section: WebsiteVisitSection;
  path: string;
  device: 'Mobile' | 'Tablet' | 'Desktop';
  trafficSource: string;
  landingSlug?: string;
  timestamp: string;
}

const VISITS_STORAGE_KEY = 'alvina_website_visits_v1';
const VISITOR_ID_KEY = 'alvina_landing_visitor_id';
const SESSION_ID_KEY = 'alvina_website_session_id';
const MAX_STORED_VISITS = 500;
const DEDUPE_WINDOW_MS = 3 * 60 * 1000;

export function getOrCreateWebsiteVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_ID_KEY);
    if (existing) return existing;
    const generated = `vis-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    localStorage.setItem(VISITOR_ID_KEY, generated);
    return generated;
  } catch {
    return `vis-${Date.now().toString(36)}`;
  }
}

export function getOrCreateWebsiteSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_ID_KEY);
    if (existing) return existing;
    const generated = `ses-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    sessionStorage.setItem(SESSION_ID_KEY, generated);
    return generated;
  } catch {
    return `ses-${Date.now().toString(36)}`;
  }
}

function detectDeviceType(): 'Mobile' | 'Tablet' | 'Desktop' {
  if (typeof window === 'undefined') return 'Desktop';
  const w = window.innerWidth;
  if (w < 640) return 'Mobile';
  if (w < 1024) return 'Tablet';
  return 'Desktop';
}

function detectTrafficSource(explicit?: string): string {
  if (explicit && explicit.trim()) return explicit.trim();
  if (typeof window === 'undefined') return 'Direct';
  try {
    const params = new URLSearchParams(window.location.search);
    const utm = params.get('utm_source');
    if (utm) return utm;
    const ref = (document.referrer || '').toLowerCase();
    if (!ref) return 'Direct';
    if (ref.includes('facebook') || ref.includes('fb.com')) return 'Facebook';
    if (ref.includes('instagram')) return 'Instagram';
    if (ref.includes('google')) return 'Google';
    if (ref.includes('youtube')) return 'YouTube';
    if (ref.includes('tiktok')) return 'TikTok';
    return 'Referral';
  } catch {
    return 'Direct';
  }
}

export function getStoredWebsiteVisits(): WebsiteVisitRecord[] {
  try {
    const raw = localStorage.getItem(VISITS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordWebsiteVisit(params: {
  section: WebsiteVisitSection;
  path: string;
  trafficSource?: string;
  landingSlug?: string;
}): WebsiteVisitRecord | null {
  try {
    const visitorId = getOrCreateWebsiteVisitorId();
    const sessionId = getOrCreateWebsiteSessionId();
    const nowMs = Date.now();
    const existing = getStoredWebsiteVisits();

    const duplicate = existing.find(
      (v) =>
        v.sessionId === sessionId &&
        v.section === params.section &&
        v.path === params.path &&
        nowMs - new Date(v.timestamp).getTime() < DEDUPE_WINDOW_MS
    );
    if (duplicate) return null;

    const record: WebsiteVisitRecord = {
      id: `wv-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      visitorId,
      sessionId,
      section: params.section,
      path: params.path,
      device: detectDeviceType(),
      trafficSource: detectTrafficSource(params.trafficSource),
      landingSlug: params.landingSlug,
      timestamp: new Date(nowMs).toISOString(),
    };

    const next = [record, ...existing].slice(0, MAX_STORED_VISITS);
    localStorage.setItem(VISITS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('alvina:website-visit-recorded', { detail: record }));
    return record;
  } catch {
    return null;
  }
}
