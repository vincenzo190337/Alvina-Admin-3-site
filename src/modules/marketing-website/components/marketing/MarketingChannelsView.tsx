import React, { useMemo, useState } from 'react';
import {
  ExternalConnectionConfig,
  LandingPage,
  Language,
  MarketingCampaign,
  MarketingChannelConnection,
  Order,
  TrackingPixel,
  Website,
} from '../../../../types';
import { testPixelIntegrationOnServer } from '../../../../services/api/backendSyncService';
import {
  Activity,
  ChartNoAxesCombined,
  Check,
  Copy,
  Link2,
  Plug,
  RefreshCw,
  ScrollText,
  X,
} from 'lucide-react';

const SUPPORTED_CHANNELS: {
  channelKey: MarketingChannelConnection['channelKey'];
  name: string;
  category: MarketingChannelConnection['category'];
  pixelPlatformMatch?: string;
}[] = [
  { channelKey: 'website_storefront', name: 'Website Storefront', category: 'Owned' },
  { channelKey: 'landing_pages', name: 'Landing Pages', category: 'Owned' },
  { channelKey: 'facebook', name: 'Facebook Page & Shop', category: 'Social & Ads' },
  { channelKey: 'instagram', name: 'Instagram Shopping', category: 'Social & Ads' },
  { channelKey: 'whatsapp', name: 'WhatsApp Business', category: 'Messaging' },
  { channelKey: 'sms', name: 'SMS Gateway', category: 'Messaging' },
  { channelKey: 'email', name: 'Email / SMTP Provider', category: 'Messaging' },
  { channelKey: 'meta_pixel', name: 'Meta Pixel', category: 'Tracking & Feeds', pixelPlatformMatch: 'Facebook Meta Pixel' },
  { channelKey: 'meta_capi', name: 'Meta Conversion API (CAPI)', category: 'Tracking & Feeds', pixelPlatformMatch: 'Facebook Meta Pixel' },
  { channelKey: 'google_ads', name: 'Google Ads', category: 'Social & Ads' },
  { channelKey: 'ga4', name: 'Google Analytics 4 (GA4)', category: 'Tracking & Feeds', pixelPlatformMatch: 'Google Analytics 4' },
  { channelKey: 'tiktok_pixel', name: 'TikTok Pixel', category: 'Tracking & Feeds', pixelPlatformMatch: 'TikTok Pixel' },
  { channelKey: 'pinterest_catalog', name: 'Pinterest Tag / Google Merchant Catalog', category: 'Tracking & Feeds' },
];

interface MarketingChannelsViewProps {
  channels: MarketingChannelConnection[];
  onSaveChannels: (next: MarketingChannelConnection[]) => void;
  pixels: TrackingPixel[];
  externalConnections: ExternalConnectionConfig[];
  websites: Website[];
  landings: LandingPage[];
  campaigns: MarketingCampaign[];
  orders: Order[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  lang: Language;
}

export const MarketingChannelsView: React.FC<MarketingChannelsViewProps> = ({
  channels,
  onSaveChannels,
  pixels,
  externalConnections,
  websites,
  landings,
  campaigns,
  orders,
  onNotify,
  lang,
}) => {
  const isBn = lang === 'bn';
  const [configuring, setConfiguring] = useState<MarketingChannelConnection | null>(null);
  const [logsModal, setLogsModal] = useState<MarketingChannelConnection | null>(null);

  // UTM Builder state
  const primaryUrl = websites[0]?.url || 'https://alvinawomen.com';
  const [utmBase, setUtmBase] = useState(primaryUrl);
  const [utmSource, setUtmSource] = useState('facebook');
  const [utmMedium, setUtmMedium] = useState('paid_social');
  const [utmCampaign, setUtmCampaign] = useState(campaigns[0]?.utmCampaign || 'eid_2026');
  const [utmContent, setUtmContent] = useState('carousel_1');
  const [utmTerm, setUtmTerm] = useState('');
  const [copiedUtm, setCopiedUtm] = useState(false);

  const generatedUtmUrl = useMemo(() => {
    const cleanBase = utmBase.trim() || 'https://alvinawomen.com';
    const params = new URLSearchParams();
    if (utmSource.trim()) params.set('utm_source', utmSource.trim());
    if (utmMedium.trim()) params.set('utm_medium', utmMedium.trim());
    if (utmCampaign.trim()) params.set('utm_campaign', utmCampaign.trim());
    if (utmContent.trim()) params.set('utm_content', utmContent.trim());
    if (utmTerm.trim()) params.set('utm_term', utmTerm.trim());
    const qs = params.toString();
    return qs ? `${cleanBase}${cleanBase.includes('?') ? '&' : '?'}${qs}` : cleanBase;
  }, [utmBase, utmSource, utmMedium, utmCampaign, utmContent, utmTerm]);

  // Merge configured connections with real Pixels & Websites (never fake unconfigured channels as Connected!)
  const resolvedChannels = useMemo<MarketingChannelConnection[]>(() => {
    return SUPPORTED_CHANNELS.map((spec) => {
      const saved = channels.find((c) => c.channelKey === spec.channelKey);
      const matchedPixel = spec.pixelPlatformMatch
        ? pixels.find((p) => p.platform.toLowerCase().includes(spec.pixelPlatformMatch!.toLowerCase()))
        : undefined;
      const matchedExternal = externalConnections.find((ec) =>
        ec.platform.toLowerCase().includes(spec.channelKey.split('_')[0])
      );

      let derivedStatus: MarketingChannelConnection['status'] = saved?.status || 'Not Connected';
      let accountIdOrPixel = saved?.accountIdOrPixel || '';
      let accountLabel = saved?.accountLabel || '';

      if (spec.channelKey === 'website_storefront' && websites.some((w) => w.status === 'Active')) {
        derivedStatus = 'Connected';
        accountLabel = websites.find((w) => w.status === 'Active')?.name || 'ALVINA Storefront';
        accountIdOrPixel = websites.find((w) => w.status === 'Active')?.url || '';
      } else if (spec.channelKey === 'landing_pages' && landings.some((l) => l.status === 'Published')) {
        derivedStatus = 'Connected';
        accountLabel = `${landings.filter((l) => l.status === 'Published').length} Published Landing Pages`;
      } else if (spec.channelKey === 'meta_capi') {
        if (matchedPixel?.conversionsApiToken && matchedPixel.status === 'Active') {
          derivedStatus = 'Connected';
          accountIdOrPixel = matchedPixel.pixelId;
        } else {
          derivedStatus = saved?.accountIdOrPixel ? saved.status : 'Integration Pending';
        }
      } else if (matchedPixel) {
        derivedStatus = matchedPixel.status === 'Active' ? 'Connected' : 'Paused';
        accountIdOrPixel = matchedPixel.pixelId;
        accountLabel = matchedPixel.fbPageName || matchedPixel.platform;
      } else if (matchedExternal) {
        derivedStatus = matchedExternal.status === 'Connected' ? 'Connected' : 'Paused';
        accountLabel = matchedExternal.name;
      }

      return {
        id: saved?.id || `ch-${spec.channelKey}`,
        channelKey: spec.channelKey,
        name: spec.name,
        category: spec.category,
        accountLabel,
        accountIdOrPixel,
        status: derivedStatus,
        lastSyncAt: saved?.lastSyncAt || matchedPixel?.lastVerified || matchedExternal?.lastSyncAt,
        notes: saved?.notes,
        logs: saved?.logs || [],
      };
    });
  }, [channels, pixels, externalConnections, websites, landings]);

  const validOrders = useMemo(() => orders.filter((o) => !o.deletedAt && o.status !== 'Cancelled'), [orders]);
  const channelOrderStats = useMemo(() => {
    const map = new Map<string, { orders: number; revenue: number }>();
    validOrders.forEach((o) => {
      const s = (o.source || 'Direct').toLowerCase();
      let key = 'Other';
      if (s.includes('web')) key = 'Website Storefront';
      else if (s.includes('landing')) key = 'Landing Pages';
      else if (s.includes('fb') || s.includes('facebook')) key = 'Facebook Page & Shop';
      else if (s.includes('ig') || s.includes('instagram')) key = 'Instagram Shopping';
      else if (s.includes('whatsapp')) key = 'WhatsApp Business';
      const prev = map.get(key) || { orders: 0, revenue: 0 };
      prev.orders += 1;
      prev.revenue += Number(o.total || 0);
      map.set(key, prev);
    });
    return Array.from(map.entries()).map(([channel, st]) => ({ channel, ...st }));
  }, [validOrders]);

  const saveChannelConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!configuring) return;
    const now = new Date().toISOString();
    const hasCredential = Boolean(configuring.accountIdOrPixel?.trim() || configuring.accountLabel?.trim());
    const nextChannel: MarketingChannelConnection = {
      ...configuring,
      status: hasCredential ? 'Connected' : 'Not Connected',
      lastSyncAt: now,
      logs: [
        {
          id: `log-${Date.now()}`,
          timestamp: now,
          event: 'Channel configuration updated',
          outcome: (hasCredential ? 'OK' : 'Pending') as 'OK' | 'Pending' | 'Error',
        },
        ...(configuring.logs || []),
      ].slice(0, 20),
    };
    const exists = channels.some((c) => c.channelKey === nextChannel.channelKey);
    const next = exists
      ? channels.map((c) => (c.channelKey === nextChannel.channelKey ? nextChannel : c))
      : [nextChannel, ...channels];
    onSaveChannels(next);
    setConfiguring(null);
    onNotify?.('success', `${nextChannel.name} configuration saved (${nextChannel.status}).`);
  };

  const handleTestChannel = async (ch: MarketingChannelConnection) => {
    const now = new Date().toISOString();
    if (ch.accountIdOrPixel && (ch.channelKey === 'meta_pixel' || ch.channelKey === 'ga4' || ch.channelKey === 'tiktok_pixel')) {
      const res = await testPixelIntegrationOnServer({ platform: ch.name, pixelId: ch.accountIdOrPixel, eventName: 'PageView' });
      const logEntry = {
        id: `log-${Date.now()}`,
        timestamp: now,
        event: res.ok ? `Pixel test fired (Event ID: ${res.eventId || 'ok'})` : 'Pixel test failed',
        outcome: (res.ok ? 'OK' : 'Error') as 'OK' | 'Error',
      };
      const exists = channels.some((c) => c.channelKey === ch.channelKey);
      const next = exists
        ? channels.map((c) => (c.channelKey === ch.channelKey ? { ...ch, lastSyncAt: now, logs: [logEntry, ...(c.logs || [])] } : c))
        : [{ ...ch, lastSyncAt: now, logs: [logEntry] }, ...channels];
      onSaveChannels(next);
      onNotify?.(res.ok ? 'success' : 'warning', res.ok ? `${ch.name} test event verified.` : `${ch.name} test requires active pixel configuration.`);
      return;
    }
    onNotify?.(
      ch.status === 'Connected' ? 'info' : 'warning',
      ch.status === 'Connected'
        ? `${ch.name} is configured and active.`
        : `${ch.name} is ${ch.status}. Add real API/Pixel credentials before activating.`
    );
  };

  const handleDisconnect = (ch: MarketingChannelConnection) => {
    const now = new Date().toISOString();
    const disconnected: MarketingChannelConnection = {
      ...ch,
      status: 'Not Connected',
      logs: [{ id: `log-${Date.now()}`, timestamp: now, event: 'Disconnected by admin', outcome: 'Pending' }, ...(ch.logs || [])],
    };
    const exists = channels.some((c) => c.channelKey === ch.channelKey);
    const next = exists
      ? channels.map((c) => (c.channelKey === ch.channelKey ? disconnected : c))
      : [disconnected, ...channels];
    onSaveChannels(next);
    onNotify?.('info', `${ch.name} disconnected.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ChartNoAxesCombined className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'অ্যাড ও চ্যানেল ইন্টিগ্রেশন' : 'Ads, Tracking & Marketing Channels'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            Real connection status across Storefront, Landing Pages, Social, Messaging, Meta Pixel/CAPI, GA4, TikTok, and UTM link builder.
          </p>
        </div>
        <span className="text-xs font-mono px-3 py-1 rounded-xl bg-emerald-500/15 text-emerald-500 font-bold">
          {resolvedChannels.filter((c) => c.status === 'Connected').length} / {resolvedChannels.length} Connected
        </span>
      </div>

      {/* Channels Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        {resolvedChannels.map((ch) => (
          <div key={ch.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 flex flex-col justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)]">{ch.category}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    ch.status === 'Connected'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : ch.status === 'Paused'
                      ? 'bg-amber-500/15 text-amber-500'
                      : ch.status === 'Integration Pending'
                      ? 'bg-sky-500/15 text-sky-500'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                  }`}
                >
                  {ch.status}
                </span>
              </div>
              <h3 className="text-sm font-bold text-[var(--admin-text)]">{ch.name}</h3>
              {ch.accountLabel || ch.accountIdOrPixel ? (
                <div className="text-[11px] font-mono text-[var(--admin-text-muted)] truncate">
                  {ch.accountLabel} {ch.accountIdOrPixel ? `(${ch.accountIdOrPixel})` : ''}
                </div>
              ) : (
                <div className="text-[11px] text-[var(--admin-text-muted)]">No credentials configured yet.</div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setConfiguring(ch)}
                className="px-2.5 py-1 rounded-lg bg-[#EC4899] text-white keep-white font-bold cursor-pointer inline-flex items-center gap-1"
              >
                <Plug className="w-3 h-3" /> {ch.status === 'Connected' ? 'Configure' : 'Connect'}
              </button>
              <button
                type="button"
                onClick={() => handleTestChannel(ch)}
                className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Test
              </button>
              <button
                type="button"
                onClick={() => setLogsModal(ch)}
                className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] cursor-pointer inline-flex items-center gap-1"
                title="View Connection Logs"
              >
                <ScrollText className="w-3 h-3" /> Logs
              </button>
              {ch.status === 'Connected' && ch.channelKey !== 'website_storefront' && ch.channelKey !== 'landing_pages' && (
                <button
                  type="button"
                  onClick={() => handleDisconnect(ch)}
                  className="px-2 py-1 rounded-lg text-rose-500 hover:bg-rose-500/10 font-semibold cursor-pointer"
                >
                  Disconnect
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* UTM Builder */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
        <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
          <Link2 className="w-4 h-4 text-[#EC4899]" />
          <span>Interactive UTM Tracking Link Builder</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Destination URL</label>
            <input
              value={utmBase}
              onChange={(e) => setUtmBase(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">utm_source</label>
            <input
              value={utmSource}
              onChange={(e) => setUtmSource(e.target.value)}
              placeholder="facebook / instagram / email"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">utm_medium</label>
            <input
              value={utmMedium}
              onChange={(e) => setUtmMedium(e.target.value)}
              placeholder="paid_social / cpc / newsletter"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">utm_campaign</label>
            <input
              value={utmCampaign}
              onChange={(e) => setUtmCampaign(e.target.value)}
              placeholder="eid_collection_2026"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">utm_content / term</label>
            <input
              value={utmContent}
              onChange={(e) => setUtmContent(e.target.value)}
              placeholder="carousel_1"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <code className="flex-1 text-[11px] font-mono text-[var(--admin-text)] break-all">{generatedUtmUrl}</code>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(generatedUtmUrl);
              setCopiedUtm(true);
              setTimeout(() => setCopiedUtm(false), 1800);
              onNotify?.('success', 'UTM tracking URL copied to clipboard.');
            }}
            className="px-3.5 py-1.5 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer inline-flex items-center gap-1"
          >
            {copiedUtm ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedUtm ? 'Copied' : 'Copy UTM URL'}</span>
          </button>
        </div>
      </div>

      {/* Channel Attributed Order Stats */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 text-xs">
        <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#EC4899]" />
          <span>Attributed Channel Orders</span>
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-2.5">Channel</th>
                <th className="p-2.5 text-right">Valid Orders</th>
                <th className="p-2.5 text-right">Gross Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {channelOrderStats.length === 0 ? (
                <tr>
                  <td colSpan={3} className="p-5 text-center text-[var(--admin-text-muted)]">No order attribution recorded yet.</td>
                </tr>
              ) : (
                channelOrderStats.map((r) => (
                  <tr key={r.channel}>
                    <td className="p-2.5 font-semibold text-[var(--admin-text)]">{r.channel}</td>
                    <td className="p-2.5 text-right font-mono">{r.orders}</td>
                    <td className="p-2.5 text-right font-mono font-bold text-emerald-500">৳{r.revenue.toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Configure Modal */}
      {configuring && (
        <div onClick={() => setConfiguring(null)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveChannelConfig}
            className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="font-bold text-base text-[var(--admin-text)]">Configure {configuring.name}</h3>
              <button type="button" onClick={() => setConfiguring(null)} className="cursor-pointer text-[var(--admin-text-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Account / Page Name</label>
              <input
                value={configuring.accountLabel || ''}
                onChange={(e) => setConfiguring({ ...configuring, accountLabel: e.target.value })}
                placeholder="e.g. ALVINA Official"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Account / Pixel / Measurement ID</label>
              <input
                value={configuring.accountIdOrPixel || ''}
                onChange={(e) => setConfiguring({ ...configuring, accountIdOrPixel: e.target.value })}
                placeholder="Enter ID or leave empty if pending"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Notes</label>
              <textarea
                rows={2}
                value={configuring.notes || ''}
                onChange={(e) => setConfiguring({ ...configuring, notes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setConfiguring(null)} className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer">
                Save Configuration
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Logs Modal */}
      {logsModal && (
        <div onClick={() => setLogsModal(null)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2">
              <h3 className="font-bold text-sm text-[var(--admin-text)]">{logsModal.name} — Connection Logs</h3>
              <button type="button" onClick={() => setLogsModal(null)} className="cursor-pointer text-[var(--admin-text-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            {!logsModal.logs || logsModal.logs.length === 0 ? (
              <p className="text-[var(--admin-text-muted)] py-4 text-center">No connection events recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {logsModal.logs.map((lg) => (
                  <div key={lg.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[var(--admin-text)]">{lg.event}</div>
                      <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{lg.timestamp.slice(0, 19).replace('T', ' ')}</div>
                    </div>
                    <span className="font-bold text-[10px] text-[#EC4899]">{lg.outcome}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
