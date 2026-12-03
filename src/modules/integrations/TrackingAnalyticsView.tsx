import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  FlaskConical,
  Layers,
  Lock,
  RefreshCw,
  Save,
  Server,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { integrationsApi } from '../../services/api/integrationsService';
import type { TrackingAnalyticsConfig, TrackingEventLog } from '../../types';
import {
  IntegrationPageHeader,
  MiniStatBars,
  PaginationBar,
  StatusBadge,
} from './IntegrationUiShared';

interface TrackingAnalyticsViewProps {
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const TrackingAnalyticsView: React.FC<TrackingAnalyticsViewProps> = ({ onNotify }) => {
  const [config, setConfig] = useState<TrackingAnalyticsConfig | null>(null);
  const [events, setEvents] = useState<TrackingEventLog[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Secret token fields (blank unless updating)
  const [metaCapiToken, setMetaCapiToken] = useState('');
  const [tiktokAccessToken, setTiktokAccessToken] = useState('');

  // Live Test Event runner
  const [testPlatform, setTestPlatform] = useState('Meta CAPI');
  const [testEventName, setTestEventName] = useState('Purchase');
  const [testSection, setTestSection] = useState<'Dress' | 'Skincare' | 'Beauty Parlour'>('Dress');
  const [testEventId, setTestEventId] = useState('');
  const [runningTest, setRunningTest] = useState(false);

  // Log Filters
  const [platformFilter, setPlatformFilter] = useState('All');
  const [sectionFilter, setSectionFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await integrationsApi.getTrackingOverview();
    if (res.ok && res.data) {
      setConfig(res.data.config);
      setEvents(res.data.events || []);
      setSummary(res.data.summary || {});
    } else if (res.error) {
      onNotify?.('error', res.error);
    }
    setLoading(false);
  }, [onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    const secrets: Record<string, string> = {};
    if (metaCapiToken.trim()) secrets.metaCapiToken = metaCapiToken.trim();
    if (tiktokAccessToken.trim()) secrets.tiktokAccessToken = tiktokAccessToken.trim();

    const res = await integrationsApi.saveTrackingConfig(config, secrets);
    setSaving(false);
    if (res.ok && res.data?.config) {
      setConfig(res.data.config);
      setMetaCapiToken('');
      setTiktokAccessToken('');
      onNotify?.('success', 'Tracking Pixels, CAPI, Consent Mode & Deduplication rules saved.');
    } else {
      onNotify?.('error', res.error || 'Failed to save tracking configuration.');
    }
  };

  const handleRunTestEvent = async () => {
    setRunningTest(true);
    const res = await integrationsApi.sendTrackingTestEvent({
      platform: testPlatform,
      eventName: testEventName,
      businessSection: testSection,
      eventId: testEventId.trim() || undefined,
    });
    setRunningTest(false);
    if (res.ok) {
      onNotify?.('success', `Test event ${testEventName} dispatched via ${testPlatform}.`);
    } else {
      onNotify?.('error', res.data?.error || res.error || 'Test event dispatch failed.');
    }
    await loadData();
  };

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (platformFilter !== 'All' && e.platform !== platformFilter) return false;
      if (sectionFilter !== 'All' && e.businessSection !== sectionFilter) return false;
      if (statusFilter !== 'All' && e.deliveryStatus !== statusFilter) return false;
      return true;
    });
  }, [events, platformFilter, sectionFilter, statusFilter]);

  const pagedEvents = filteredEvents.slice((page - 1) * 10, page * 10);

  const platformChart = useMemo(() => {
    const counts: Record<string, { ok: number; err: number }> = {};
    for (const e of filteredEvents) {
      if (!counts[e.platform]) counts[e.platform] = { ok: 0, err: 0 };
      if (e.deliveryStatus === 'Delivered') counts[e.platform].ok++;
      else counts[e.platform].err++;
    }
    return Object.entries(counts).map(([label, v]) => ({ label, value: v.ok + v.err, secondary: v.err }));
  }, [filteredEvents]);

  const eventNameChart = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const e of filteredEvents) {
      counts[e.eventName] = (counts[e.eventName] || 0) + 1;
    }
    return Object.entries(counts)
      .slice(0, 6)
      .map(([label, value]) => ({ label, value, color: 'bg-emerald-600' }));
  }, [filteredEvents]);

  return (
    <div className="space-y-6 pb-10">
      <IntegrationPageHeader
        title="Tracking & Analytics"
        subtitle="Manage Meta Pixel, Meta Conversions API (CAPI), TikTok Pixel, TikTok Events API, GA4, Google Tag Manager, Event ID Deduplication, Consent Mode & Confirmed Purchase Guards across Dress, Skincare & Beauty Parlour."
        actions={
          <>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !config}
              className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save All Tracking Config'}
            </button>
          </>
        }
      />

      {/* 8 KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Events Tracked', value: summary.totalEvents || 0, sub: `${summary.browserEvents || 0} browser · ${summary.serverEvents || 0} server` },
          { label: 'Successful Events', value: summary.successfulEvents || 0, sub: 'Confirmed HTTP 200 delivery' },
          { label: 'Failed Events', value: summary.failedEvents || 0, sub: 'Queued or errored events' },
          { label: 'Deduplicated / Duplicate', value: `${summary.deduplicatedEvents || 0} / ${summary.duplicateEvents || 0}`, sub: `Purchase Events: ${summary.purchaseEvents || 0}` },
        ].map((k) => (
          <div key={k.label} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4">
            <div className="text-[11px] font-medium text-[var(--admin-text-muted)]">{k.label}</div>
            <div className="text-xl font-bold text-[var(--admin-text)] tabular-nums mt-1">{k.value}</div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <MiniStatBars title="Platform-wise Event Activity" items={platformChart} />
        <MiniStatBars title="Events by Name" items={eventNameChart} />
      </div>

      {/* Platform Config Cards */}
      {config && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Meta Pixel + CAPI */}
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold flex items-center gap-2"><Tag className="w-4 h-4 text-[#831843]" /> Meta Pixel &amp; Conversions API (CAPI)</div>
              <StatusBadge status={config.metaCapi.status} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold block mb-1">Meta Pixel ID</label>
                <input
                  type="text"
                  value={config.metaPixel.pixelId}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      metaPixel: { ...config.metaPixel, pixelId: e.target.value },
                      metaCapi: { ...config.metaCapi, pixelId: e.target.value },
                    })
                  }
                  placeholder="e.g. 123456789012345"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">Test Event Code</label>
                <input
                  type="text"
                  value={config.metaCapi.testEventCode || ''}
                  onChange={(e) => setConfig({ ...config, metaCapi: { ...config.metaCapi, testEventCode: e.target.value } })}
                  placeholder="TEST12345"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold block mb-1">
                  Meta CAPI Access Token{' '}
                  {config.metaCapi.accessTokenMasked && <span className="font-mono text-emerald-600">({config.metaCapi.accessTokenMasked})</span>}
                </label>
                <input
                  type="password"
                  value={metaCapiToken}
                  onChange={(e) => setMetaCapiToken(e.target.value)}
                  placeholder="Enter new Conversions API token (AES-256 encrypted)"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.metaPixel.enabled}
                  onChange={(e) => setConfig({ ...config, metaPixel: { ...config.metaPixel, enabled: e.target.checked } })}
                  className="accent-[#831843]"
                />
                Browser Pixel Enabled
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.metaCapi.enabled}
                  onChange={(e) => setConfig({ ...config, metaCapi: { ...config.metaCapi, enabled: e.target.checked } })}
                  className="accent-[#831843]"
                />
                Server-Side CAPI Enabled
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.metaPixel.sectionTagging}
                  onChange={(e) => setConfig({ ...config, metaPixel: { ...config.metaPixel, sectionTagging: e.target.checked } })}
                  className="accent-[#831843]"
                />
                Tag Dress / Skincare / Beauty Section
              </label>
            </div>
          </div>

          {/* TikTok Pixel + Events API */}
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold flex items-center gap-2"><Layers className="w-4 h-4 text-[#831843]" /> TikTok Pixel &amp; Events API</div>
              <StatusBadge status={config.tiktokEventsApi.status} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold block mb-1">TikTok Pixel ID</label>
                <input
                  type="text"
                  value={config.tiktokPixel.pixelId}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      tiktokPixel: { ...config.tiktokPixel, pixelId: e.target.value },
                      tiktokEventsApi: { ...config.tiktokEventsApi, pixelId: e.target.value },
                    })
                  }
                  placeholder="C1234567890"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">Test Event Code</label>
                <input
                  type="text"
                  value={config.tiktokEventsApi.testEventCode || ''}
                  onChange={(e) => setConfig({ ...config, tiktokEventsApi: { ...config.tiktokEventsApi, testEventCode: e.target.value } })}
                  placeholder="TEST999"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold block mb-1">
                  TikTok Events API Access Token{' '}
                  {config.tiktokEventsApi.accessTokenMasked && <span className="font-mono text-emerald-600">({config.tiktokEventsApi.accessTokenMasked})</span>}
                </label>
                <input
                  type="password"
                  value={tiktokAccessToken}
                  onChange={(e) => setTiktokAccessToken(e.target.value)}
                  placeholder="Enter new TikTok Events API token"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.tiktokPixel.enabled}
                  onChange={(e) => setConfig({ ...config, tiktokPixel: { ...config.tiktokPixel, enabled: e.target.checked } })}
                  className="accent-[#831843]"
                />
                Browser Pixel Enabled
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.tiktokEventsApi.enabled}
                  onChange={(e) => setConfig({ ...config, tiktokEventsApi: { ...config.tiktokEventsApi, enabled: e.target.checked } })}
                  className="accent-[#831843]"
                />
                Server Events API Enabled
              </label>
            </div>
          </div>

          {/* GA4 & GTM */}
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold flex items-center gap-2"><BarChart3 className="w-4 h-4 text-[#831843]" /> Google Analytics 4 &amp; Google Tag Manager</div>
              <StatusBadge status={config.ga4.status} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-semibold block mb-1">GA4 Measurement ID</label>
                <input
                  type="text"
                  value={config.ga4.measurementId}
                  onChange={(e) => setConfig({ ...config, ga4: { ...config.ga4, measurementId: e.target.value } })}
                  placeholder="G-XXXXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">GA4 Property ID</label>
                <input
                  type="text"
                  value={config.ga4.propertyId}
                  onChange={(e) => setConfig({ ...config, ga4: { ...config.ga4, propertyId: e.target.value } })}
                  placeholder="123456789"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">GTM Container ID</label>
                <input
                  type="text"
                  value={config.gtm.containerId}
                  onChange={(e) => setConfig({ ...config, gtm: { ...config.gtm, containerId: e.target.value } })}
                  placeholder="GTM-XXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.ga4.enabled}
                  onChange={(e) => setConfig({ ...config, ga4: { ...config.ga4, enabled: e.target.checked } })}
                  className="accent-[#831843]"
                />
                GA4 Ecommerce + Booking Events
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.gtm.enabled}
                  onChange={(e) => setConfig({ ...config, gtm: { ...config.gtm, enabled: e.target.checked } })}
                  className="accent-[#831843]"
                />
                GTM Active
              </label>
            </div>
          </div>

          {/* Deduplication, Consent Mode & Confirmed Purchase Guards */}
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
            <div className="text-sm font-bold flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-[#831843]" /> Deduplication, Consent Mode &amp; Confirmed Purchase Rules</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span>Dual Channel Event ID Match</span>
                <input
                  type="checkbox"
                  checked={config.deduplication.dualChannelEnabled}
                  onChange={(e) => setConfig({ ...config, deduplication: { ...config.deduplication, dualChannelEnabled: e.target.checked } })}
                  className="accent-[#831843]"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span>Hash Customer PII (SHA-256)</span>
                <input
                  type="checkbox"
                  checked={config.serverSide.hashCustomerPii}
                  onChange={(e) => setConfig({ ...config, serverSide: { ...config.serverSide, hashCustomerPii: e.target.checked } })}
                  className="accent-[#831843]"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span>Consent Mode Respects Banner</span>
                <input
                  type="checkbox"
                  checked={config.browserConsent.consentModeEnabled}
                  onChange={(e) => setConfig({ ...config, browserConsent: { ...config.browserConsent, consentModeEnabled: e.target.checked } })}
                  className="accent-[#831843]"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span>Exclude Cancelled/Fraud Orders</span>
                <input
                  type="checkbox"
                  checked={config.confirmedPurchase.excludeCancelledFraudDuplicate}
                  onChange={(e) => setConfig({ ...config, confirmedPurchase: { ...config.confirmedPurchase, excludeCancelledFraudDuplicate: e.target.checked } })}
                  className="accent-[#831843]"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer sm:col-span-2">
                <span>Prevent Duplicate Purchase Events per Order ID</span>
                <input
                  type="checkbox"
                  checked={config.confirmedPurchase.preventDuplicatePurchaseEvents}
                  onChange={(e) => setConfig({ ...config, confirmedPurchase: { ...config.confirmedPurchase, preventDuplicatePurchaseEvents: e.target.checked } })}
                  className="accent-[#831843]"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Live Test Event Runner */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
        <div className="text-sm font-bold flex items-center gap-2"><FlaskConical className="w-4 h-4 text-[#831843]" /> Live Server-Side Test Event Runner</div>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <select
            value={testPlatform}
            onChange={(e) => setTestPlatform(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
          >
            <option value="Meta CAPI">Meta CAPI</option>
            <option value="TikTok Events API">TikTok Events API</option>
            <option value="Meta Pixel">Meta Pixel</option>
            <option value="GA4">GA4</option>
          </select>
          <select
            value={testEventName}
            onChange={(e) => setTestEventName(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
          >
            {['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase', 'CompleteRegistration', 'Booking'].map((ev) => (
              <option key={ev} value={ev}>{ev}</option>
            ))}
          </select>
          <select
            value={testSection}
            onChange={(e) => setTestSection(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
          >
            <option value="Dress">Dress</option>
            <option value="Skincare">Skincare</option>
            <option value="Beauty Parlour">Beauty Parlour</option>
          </select>
          <input
            type="text"
            placeholder="Optional Event ID (dedup test)"
            value={testEventId}
            onChange={(e) => setTestEventId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
          />
          <button
            type="button"
            disabled={runningTest}
            onClick={handleRunTestEvent}
            className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer"
          >
            {runningTest ? 'Sending...' : 'Send Test Event'}
          </button>
        </div>
      </div>

      {/* Deduplication & Event Logs Table */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-bold flex items-center gap-2"><Server className="w-4 h-4 text-[#831843]" /> Dual-Channel Event &amp; Deduplication Logs</div>
          <div className="flex flex-wrap gap-2">
            <select
              value={platformFilter}
              onChange={(e) => { setPlatformFilter(e.target.value); setPage(1); }}
              className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
            >
              <option value="All">All Platforms</option>
              {['Meta Pixel', 'Meta CAPI', 'TikTok Pixel', 'TikTok Events API', 'GA4', 'GTM'].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <select
              value={sectionFilter}
              onChange={(e) => { setSectionFilter(e.target.value); setPage(1); }}
              className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
            >
              <option value="All">All Sections</option>
              <option value="Dress">Dress</option>
              <option value="Skincare">Skincare</option>
              <option value="Beauty Parlour">Beauty Parlour</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
            >
              <option value="All">All Statuses</option>
              <option value="Delivered">Delivered</option>
              <option value="Failed">Failed</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                <th className="py-2 pr-3">Event ID</th>
                <th className="py-2 pr-3">Event Name</th>
                <th className="py-2 pr-3">Platform</th>
                <th className="py-2 pr-3">Section</th>
                <th className="py-2 pr-3">Browser / Server</th>
                <th className="py-2 pr-3">Dedup Match</th>
                <th className="py-2 pr-3">Delivery</th>
                <th className="py-2">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {pagedEvents.length === 0 ? (
                <tr><td colSpan={8} className="py-8 text-center text-[var(--admin-text-muted)]">No tracking events logged yet.</td></tr>
              ) : (
                pagedEvents.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2.5 pr-3 font-mono">{ev.eventId}</td>
                    <td className="py-2.5 pr-3 font-semibold">{ev.eventName}</td>
                    <td className="py-2.5 pr-3">{ev.platform}</td>
                    <td className="py-2.5 pr-3">{ev.businessSection}</td>
                    <td className="py-2.5 pr-3">{ev.browserSent ? 'Yes' : 'No'} / {ev.serverSent ? 'Yes' : 'No'}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={ev.matchStatus} /></td>
                    <td className="py-2.5 pr-3">
                      <StatusBadge status={ev.deliveryStatus} />
                      {ev.error && <div className="text-[10px] text-rose-600 mt-0.5">{ev.error}</div>}
                    </td>
                    <td className="py-2.5 text-[var(--admin-text-muted)]">{new Date(ev.timestamp).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar page={page} pageSize={10} total={filteredEvents.length} onPageChange={setPage} />
      </div>
    </div>
  );
};
