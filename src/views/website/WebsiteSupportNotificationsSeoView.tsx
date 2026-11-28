import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  ExternalLink,
  MessageCircle,
  MessageSquare,
  Save,
  Search,
  Send,
} from 'lucide-react';
import {
  Language,
  Product,
  SearchQueryLog,
  SystemConfig,
  WebsiteCollection,
  WebsiteCustomerFeedback,
  WebsiteCustomerMessage,
  WebsiteNotificationLog,
  WebsiteNotificationSettings,
} from '../../types';
import { INITIAL_CONFIG, INITIAL_NOTIFICATION_SETTINGS } from '../../data/initialData';
import { submitSupportMessage } from '../../services/api/backendSyncService';

interface WebsiteSupportNotificationsSeoViewProps {
  initialMode?: 'support' | 'notifications' | 'seo_search';
  websiteCustomerMessages?: WebsiteCustomerMessage[];
  onSaveWebsiteCustomerMessages?: (next: WebsiteCustomerMessage[]) => void;
  websiteCustomerFeedback?: WebsiteCustomerFeedback[];
  onSaveWebsiteCustomerFeedback?: (fb: WebsiteCustomerFeedback) => void;
  websiteNotificationSettings?: WebsiteNotificationSettings;
  onSaveWebsiteNotificationSettings?: (next: WebsiteNotificationSettings) => void;
  websiteNotificationLogs?: WebsiteNotificationLog[];
  searchQueryLogs?: SearchQueryLog[];
  products?: Product[];
  onSaveProductsBatch?: (next: Product[]) => void;
  websiteCollections?: WebsiteCollection[];
  config?: SystemConfig;
  userName?: string;
  onNavigate?: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

const TRIGGER_LABELS: { key: WebsiteNotificationLog['eventType']; label: string }[] = [
  { key: 'order_confirmation', label: 'Order Confirmation' },
  { key: 'order_status', label: 'Order Status Updates' },
  { key: 'payment_verification', label: 'Bank Payment Verification' },
  { key: 'delivery_update', label: 'Delivery & Tracking Updates' },
  { key: 'coupon_available', label: 'Coupon Availability' },
  { key: 'new_offer', label: 'New Promotional Offers' },
  { key: 'birthday_campaign', label: 'Birthday Campaigns' },
  { key: 'anniversary_campaign', label: 'Wedding Anniversary Campaigns' },
  { key: 'back_in_stock', label: 'Back-in-Stock Alerts' },
  { key: 'wishlist_price_drop', label: 'Wishlist Price Drop Alerts' },
  { key: 'abandoned_cart', label: 'Abandoned Cart Reminders' },
  { key: 'membership_update', label: 'Membership Tier Updates' },
  { key: 'referral_update', label: 'Affiliate / Referral Updates' },
];

export const WebsiteSupportNotificationsSeoView: React.FC<
  WebsiteSupportNotificationsSeoViewProps
> = ({
  initialMode = 'support',
  websiteCustomerMessages = [],
  onSaveWebsiteCustomerMessages,
  websiteNotificationSettings = INITIAL_NOTIFICATION_SETTINGS,
  onSaveWebsiteNotificationSettings,
  websiteNotificationLogs = [],
  searchQueryLogs = [],
  products = [],
  onSaveProductsBatch,
  config = INITIAL_CONFIG,
  userName = 'Admin Staff',
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [mode, setMode] = useState<'support' | 'notifications' | 'seo_search'>(initialMode);
  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);
  const [catFilter, setCatFilter] = useState<'All' | WebsiteCustomerMessage['category']>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | WebsiteCustomerMessage['status']>('All');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [notifDraft, setNotifDraft] = useState<WebsiteNotificationSettings>(
    websiteNotificationSettings
  );
  const [seoDraftMap, setSeoDraftMap] = useState<
    Record<number, { seoTitle: string; seoDescription: string; seoKeywords: string; imageAlt: string }>
  >({});

  const filteredMessages = useMemo(
    () =>
      websiteCustomerMessages.filter((m) => {
        if (catFilter !== 'All' && m.category !== catFilter) return false;
        if (statusFilter !== 'All' && m.status !== statusFilter) return false;
        return true;
      }),
    [websiteCustomerMessages, catFilter, statusFilter]
  );

  const searchAnalytics = useMemo(() => {
    const counts = new Map<string, { query: string; total: number; zeroResults: number; lastSeen: string }>();
    searchQueryLogs.forEach((l) => {
      const key = l.query.trim().toLowerCase();
      if (!key) return;
      const prev = counts.get(key) || {
        query: l.query.trim(),
        total: 0,
        zeroResults: 0,
        lastSeen: l.timestamp,
      };
      counts.set(key, {
        query: prev.query,
        total: prev.total + 1,
        zeroResults: prev.zeroResults + (l.resultCount === 0 ? 1 : 0),
        lastSeen: l.timestamp > prev.lastSeen ? l.timestamp : prev.lastSeen,
      });
    });
    const sorted = Array.from(counts.values()).sort((a, b) => b.total - a.total);
    return {
      popular: sorted.slice(0, 10),
      zeroResults: sorted.filter((x) => x.zeroResults > 0).slice(0, 10),
    };
  }, [searchQueryLogs]);

  const handleStaffReply = async (msg: WebsiteCustomerMessage) => {
    const text = (replyDrafts[msg.id] || '').trim();
    if (!text) return;
    const res = await submitSupportMessage({
      messageId: msg.id,
      replyText: text,
      sender: 'Staff',
      senderName: userName,
    });
    if (res.ok && res.thread) {
      onSaveWebsiteCustomerMessages?.(
        websiteCustomerMessages.map((m) => (m.id === msg.id ? res.thread! : m))
      );
      setReplyDrafts((p) => ({ ...p, [msg.id]: '' }));
      onNotify?.('success', 'Support reply sent and saved.');
    } else {
      // Fallback local state save if offline/demo
      const nextThread: WebsiteCustomerMessage = {
        ...msg,
        status: msg.status === 'Open' ? 'In Progress' : msg.status,
        assignedStaff: msg.assignedStaff || userName,
        updatedAt: new Date().toISOString(),
        replies: [
          ...(msg.replies || []),
          {
            id: `rep-${Date.now()}`,
            sender: 'Staff',
            senderName: userName,
            text,
            createdAt: new Date().toISOString(),
          },
        ],
      };
      onSaveWebsiteCustomerMessages?.(
        websiteCustomerMessages.map((m) => (m.id === msg.id ? nextThread : m))
      );
      setReplyDrafts((p) => ({ ...p, [msg.id]: '' }));
      onNotify?.('success', 'Reply saved.');
    }
  };

  const buildSupportWaHref = (msg: WebsiteCustomerMessage) => {
    const digits = (msg.customerPhone || config.whatsapp || '').replace(/[^0-9]/g, '');
    const waDigits = digits.startsWith('01') ? `88${digits}` : digits;
    const text = `Assalamu Alaikum ${msg.customerName}, regarding your ALVINA inquiry (${
      msg.orderNumber ? `Order #${msg.orderNumber} — ` : ''
    }${msg.subject}): `;
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            {mode === 'support' && <MessageSquare className="w-5 h-5 text-[#60A5FA]" />}
            {mode === 'notifications' && <Bell className="w-5 h-5 text-amber-400" />}
            {mode === 'seo_search' && <Search className="w-5 h-5 text-emerald-400" />}
            <span>
              {mode === 'support'
                ? isBn
                  ? 'কাস্টমার সাপোর্ট ও মেসেজ'
                  : 'Customer Messages'
                : mode === 'notifications'
                ? isBn
                  ? 'ওয়েবসাইট নোটিফিকেশন'
                  : 'Website Notifications'
                : isBn
                ? 'ওয়েবসাইট SEO ও সার্চ'
                : 'Website SEO & Search'}
            </span>
          </h2>
        </div>
      </div>

      {/* MODE 1: SUPPORT INBOX */}
      {mode === 'support' && (
        <div className="space-y-4">
          <div className="p-3 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap gap-2 items-center justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'All',
                  'Order Support',
                  'Product Question',
                  'Exchange / Return Inquiry',
                  'Payment Inquiry',
                  'Complaint',
                  'Suggestion',
                ] as const
              ).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCatFilter(c)}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                    catFilter === c
                      ? 'bg-[#0F2342] text-white'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold"
            >
              <option value="All">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          {filteredMessages.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center text-[var(--admin-text-muted)]">
              No website support messages matching current filters.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[var(--admin-text)]">{msg.subject}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0F2342] text-white">
                          {msg.category}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            msg.priority === 'Urgent' || msg.priority === 'High'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-sky-500/20 text-sky-300'
                          }`}
                        >
                          {msg.priority}
                        </span>
                        {msg.orderNumber && (
                          <span className="font-mono text-[11px] text-amber-300">
                            Order #{msg.orderNumber}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                        {msg.customerName} · <span className="font-mono">{msg.customerPhone}</span>
                        {msg.assignedStaff ? ` · Assigned: ${msg.assignedStaff}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={buildSupportWaHref(msg)}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                      <select
                        value={msg.status}
                        onChange={(e) =>
                          onSaveWebsiteCustomerMessages?.(
                            websiteCustomerMessages.map((m) =>
                              m.id === msg.id
                                ? { ...m, status: e.target.value as any, updatedAt: new Date().toISOString() }
                                : m
                            )
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold"
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </div>
                  </div>

                  <p className="text-[var(--admin-text)] p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    {msg.message}
                  </p>

                  {(msg.replies || []).length > 0 && (
                    <div className="space-y-1.5 pl-3 border-l-2 border-[#0F2342]">
                      {(msg.replies || []).map((rep) => (
                        <div key={rep.id} className="text-[11px]">
                          <span className="font-bold text-[#60A5FA]">{rep.senderName} ({rep.sender}):</span>{' '}
                          <span className="text-[var(--admin-text)]">{rep.text}</span>
                          <span className="ml-2 font-mono text-[10px] text-[var(--admin-text-muted)]">
                            {rep.createdAt.slice(0, 16).replace('T', ' ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      value={replyDrafts[msg.id] || ''}
                      onChange={(e) => setReplyDrafts((p) => ({ ...p, [msg.id]: e.target.value }))}
                      placeholder="Write staff response..."
                      className="flex-1 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleStaffReply(msg)}
                      className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173563] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> Reply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: NOTIFICATIONS */}
      {mode === 'notifications' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveWebsiteNotificationSettings?.(notifDraft);
              onNotify?.('success', 'Notification channels & triggers saved.');
            }}
            className="xl:col-span-5 p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4"
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Channels & Consent Controls</h3>
            <div className="grid grid-cols-2 gap-2">
              {(['website', 'whatsapp', 'sms', 'email'] as const).map((ch) => (
                <label
                  key={ch}
                  className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer"
                >
                  <span className="uppercase font-bold text-[var(--admin-text)]">{ch}</span>
                  <input
                    type="checkbox"
                    checked={notifDraft.channels[ch]}
                    onChange={(e) =>
                      setNotifDraft((p) => ({
                        ...p,
                        channels: { ...p.channels, [ch]: e.target.checked },
                      }))
                    }
                    className="accent-[#0F2342]"
                  />
                </label>
              ))}
            </div>

            <label className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between cursor-pointer">
              <span className="font-bold text-emerald-200">
                Require Explicit Customer Consent for Promotional Alerts
              </span>
              <input
                type="checkbox"
                checked={notifDraft.requireMarketingConsent}
                onChange={(e) =>
                  setNotifDraft((p) => ({ ...p, requireMarketingConsent: e.target.checked }))
                }
                className="accent-[#0F2342]"
              />
            </label>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-start gap-2 text-[11px]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>External Provider Notice:</strong> In-app Website notifications deliver directly. Automated WhatsApp Business Cloud API, SMS Gateway, and SMTP Email dispatches require configuring provider API credentials.
              </div>
            </div>

            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
              {TRIGGER_LABELS.map((tr) => (
                <label
                  key={tr.key}
                  className="p-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer"
                >
                  <span className="text-[var(--admin-text)]">{tr.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(notifDraft.triggers[tr.key])}
                    onChange={(e) =>
                      setNotifDraft((p) => ({
                        ...p,
                        triggers: { ...p.triggers, [tr.key]: e.target.checked },
                      }))
                    }
                    className="accent-[#0F2342]"
                  />
                </label>
              ))}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173563] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Notification Policy
            </button>
          </form>

          <div className="xl:col-span-7 bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Notification Delivery & Consent Log</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Event</th>
                    <th className="p-3">Channel</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {websiteNotificationLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-[var(--admin-text-muted)]">
                        No notification dispatches logged yet.
                      </td>
                    </tr>
                  ) : (
                    websiteNotificationLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="p-3">
                          <div className="font-bold text-[var(--admin-text)]">{log.customerName || 'Customer'}</div>
                          <div className="font-mono text-[10px] text-[var(--admin-text-muted)]">{log.customerPhone}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-[var(--admin-text)]">{log.title}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">{log.message}</div>
                        </td>
                        <td className="p-3 uppercase font-mono">{log.channel}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              log.status === 'Delivered'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : log.status === 'Blocked (No Consent)'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-[10px] text-[var(--admin-text-muted)]">
                          {log.createdAt.slice(0, 16).replace('T', ' ')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODE 3: SEO & SEARCH */}
      {mode === 'seo_search' && (
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                Storefront SEO & Search Logs
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
              <h4 className="text-sm font-bold text-[var(--admin-text)]">Popular Storefront Searches</h4>
              {searchAnalytics.popular.length === 0 ? (
                <div className="p-4 text-center text-[var(--admin-text-muted)]">
                  No storefront searches logged yet.
                </div>
              ) : (
                searchAnalytics.popular.map((row) => (
                  <div
                    key={row.query}
                    className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between"
                  >
                    <span className="font-bold text-[var(--admin-text)]">{row.query}</span>
                    <span className="font-mono text-[#60A5FA]">{row.total} searches</span>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
              <h4 className="text-sm font-bold text-rose-300">Zero-Result Search Gaps (Catalog Opportunities)</h4>
              {searchAnalytics.zeroResults.length === 0 ? (
                <div className="p-4 text-center text-[var(--admin-text-muted)]">
                  No zero-result storefront searches recorded.
                </div>
              ) : (
                searchAnalytics.zeroResults.map((row) => (
                  <div
                    key={row.query}
                    className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between"
                  >
                    <span className="font-bold text-rose-200">{row.query}</span>
                    <span className="font-mono text-rose-300">{row.zeroResults} missed searches</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
              <h4 className="text-sm font-bold text-[var(--admin-text)]">Product SEO Quick Editor</h4>
              <button
                type="button"
                onClick={() => {
                  const nextProducts = products.map((p) => {
                    const draft = seoDraftMap[p.id];
                    return draft ? { ...p, ...draft } : p;
                  });
                  onSaveProductsBatch?.(nextProducts);
                  onNotify?.('success', 'Product SEO metadata saved.');
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#0F2342] hover:bg-[#173563] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save Product SEO
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">Product</th>
                    <th className="p-3">SEO Title</th>
                    <th className="p-3">Keywords</th>
                    <th className="p-3">Image Alt Text</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {products.slice(0, 20).map((p) => {
                    const draft = seoDraftMap[p.id] || {
                      seoTitle: p.seoTitle || p.name,
                      seoDescription: p.seoDescription || p.description || '',
                      seoKeywords: p.seoKeywords || p.category || '',
                      imageAlt: p.imageAlt || p.name,
                    };
                    return (
                      <tr key={p.id}>
                        <td className="p-3 font-bold text-[var(--admin-text)] max-w-[180px] truncate">
                          {p.name}
                        </td>
                        <td className="p-3">
                          <input
                            value={draft.seoTitle}
                            onChange={(e) =>
                              setSeoDraftMap((prev) => ({
                                ...prev,
                                [p.id]: { ...draft, seoTitle: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            value={draft.seoKeywords}
                            onChange={(e) =>
                              setSeoDraftMap((prev) => ({
                                ...prev,
                                [p.id]: { ...draft, seoKeywords: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            value={draft.imageAlt}
                            onChange={(e) =>
                              setSeoDraftMap((prev) => ({
                                ...prev,
                                [p.id]: { ...draft, imageAlt: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
