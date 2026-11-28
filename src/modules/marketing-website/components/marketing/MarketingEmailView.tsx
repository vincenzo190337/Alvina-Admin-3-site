import React, { useMemo, useState } from 'react';
import {
  CrmCustomer,
  CustomerGroupRecord,
  CustomerSegmentRecord,
  GuestCartSession,
  Language,
  MarketingAudience,
  MarketingEmailCampaign,
  NewsletterSubscriber,
  Order,
  Product,
  PromoCode,
  RegisteredWebCustomer,
  SystemConfig,
} from '../../../../types';
import { buildUnifiedMarketingContacts, evaluateMarketingAudience } from './MarketingAudienceUtils';
import {
  Calendar,
  Eye,
  Mail,
  Plus,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';

const EMAIL_TYPES: MarketingEmailCampaign['emailType'][] = [
  'Newsletter',
  'Product Launch',
  'New Collection',
  'Sale Announcement',
  'Flash Sale Email',
  'Promotional Email',
  'Win-Back Email',
  'VIP Exclusive Email',
  'Holiday / Eid Email',
  'Seasonal Lookbook',
];

interface MarketingEmailViewProps {
  emailCampaigns: MarketingEmailCampaign[];
  onSaveEmailCampaigns: (next: MarketingEmailCampaign[]) => void;
  audiences: MarketingAudience[];
  coupons: PromoCode[];
  products: Product[];
  customers: CrmCustomer[];
  registeredCustomers: RegisteredWebCustomer[];
  customerGroups: CustomerGroupRecord[];
  customerSegments: CustomerSegmentRecord[];
  orders: Order[];
  guestCartSessions: GuestCartSession[];
  newsletterSubscribers: NewsletterSubscriber[];
  config: SystemConfig;
  storeId?: string;
  onNewsletterSubscribed?: (sub: NewsletterSubscriber) => void;
  onDeleteNewsletterSubscriber?: (id: string) => Promise<void> | void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  lang: Language;
}

export const MarketingEmailView: React.FC<MarketingEmailViewProps> = ({
  emailCampaigns,
  onSaveEmailCampaigns,
  audiences,
  coupons,
  products,
  customers,
  registeredCustomers,
  customerGroups,
  customerSegments,
  orders,
  guestCartSessions,
  newsletterSubscribers,
  config,
  storeId,
  onNewsletterSubscribed,
  onDeleteNewsletterSubscriber,
  onNotify,
  lang,
}) => {
  const isBn = lang === 'bn';
  const [mainTab, setMainTab] = useState<'campaigns' | 'subscribers'>('campaigns');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Draft' | 'Scheduled' | 'Sent' | 'Failed'>('All');
  const [editing, setEditing] = useState<MarketingEmailCampaign | null>(null);
  const [previewEmail, setPreviewEmail] = useState<MarketingEmailCampaign | null>(null);
  const [testRecipient, setTestRecipient] = useState('');
  const [newSubEmail, setNewSubEmail] = useState('');
  const [newSubName, setNewSubName] = useState('');

  const contacts = useMemo(
    () =>
      buildUnifiedMarketingContacts({
        customers,
        registeredCustomers,
        orders,
        guestCartSessions,
        newsletterSubscribers,
        products,
      }),
    [customers, registeredCustomers, orders, guestCartSessions, newsletterSubscribers, products]
  );

  const filteredCampaigns = useMemo(() => {
    if (statusFilter === 'All') return emailCampaigns;
    return emailCampaigns.filter((c) => c.status === statusFilter);
  }, [emailCampaigns, statusFilter]);

  const computeRecipientCount = (audienceLabel: string, audienceId?: string) => {
    if (audienceId) {
      const aud = audiences.find((a) => a.id === audienceId);
      if (aud) {
        return evaluateMarketingAudience(aud, contacts, customerGroups, customerSegments).filter((m) => Boolean(m.email)).length;
      }
    }
    if (audienceLabel === 'All Newsletter Subscribers') {
      return newsletterSubscribers.length;
    }
    return contacts.filter((c) => Boolean(c.email)).length;
  };

  const openNewCampaign = () => {
    const now = new Date().toISOString();
    setEditing({
      id: `eml-${Date.now()}`,
      name: '',
      emailType: 'Newsletter',
      subject: '',
      previewText: '',
      senderName: config.storeName || 'ALVINA Boutique',
      senderEmail: 'care@alvinawomen.com',
      audienceLabel: 'All Newsletter Subscribers',
      promoCode: '',
      featuredProductIds: products.slice(0, 3).map((p) => p.id),
      htmlBody:
        'Discover ALVINA’s newest curated modest & luxury ethnic dresses. Handcrafted silhouettes designed for effortless elegance.',
      status: 'Draft',
      recipientCount: newsletterSubscribers.length,
      deliveredCount: 0,
      openCount: 0,
      clickCount: 0,
      bounceCount: 0,
      unsubscribeCount: 0,
      attributedRevenue: 0,
      createdAt: now,
      updatedAt: now,
    });
  };

  const saveCampaign = (cmp: MarketingEmailCampaign, mode: 'Draft' | 'Scheduled' | 'Sent') => {
    if (!cmp.name.trim() || !cmp.subject.trim()) {
      onNotify?.('error', 'Campaign name and subject line are required.');
      return;
    }
    const recipients = computeRecipientCount(cmp.audienceLabel, cmp.audienceId);
    const updated: MarketingEmailCampaign = {
      ...cmp,
      status: mode,
      recipientCount: mode === 'Sent' ? recipients : cmp.recipientCount,
      deliveredCount: mode === 'Sent' ? recipients : cmp.deliveredCount,
      sentAt: mode === 'Sent' ? new Date().toISOString() : cmp.sentAt,
      updatedAt: new Date().toISOString(),
    };
    const exists = emailCampaigns.some((c) => c.id === updated.id);
    const next = exists ? emailCampaigns.map((c) => (c.id === updated.id ? updated : c)) : [updated, ...emailCampaigns];
    onSaveEmailCampaigns(next);
    setEditing(null);
    onNotify?.(
      'success',
      mode === 'Sent'
        ? `Email campaign queued for ${recipients} subscriber(s).`
        : `Email campaign saved as ${mode}.`
    );
  };

  const handleAddSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubEmail.trim()) return;
    try {
      const res = await fetch('/api/storefront/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newSubEmail.trim(),
          name: newSubName.trim() || 'Boutique Subscriber',
          source: 'website',
          storeId,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.subscriber) {
        onNewsletterSubscribed?.(data.subscriber);
        onNotify?.('success', 'Newsletter subscriber saved.');
      } else {
        onNewsletterSubscribed?.({
          id: `nl-${Date.now()}`,
          email: newSubEmail.trim(),
          name: newSubName.trim() || 'Boutique Subscriber',
          source: 'website',
          subscribedAt: new Date().toISOString().slice(0, 10),
        });
      }
    } catch {
      onNewsletterSubscribed?.({
        id: `nl-${Date.now()}`,
        email: newSubEmail.trim(),
        name: newSubName.trim() || 'Boutique Subscriber',
        source: 'website',
        subscribedAt: new Date().toISOString().slice(0, 10),
      });
    }
    setNewSubEmail('');
    setNewSubName('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Mail className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'ইমেইল মার্কেটিং ও সাবস্ক্রাইবার' : 'Email Marketing'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            Create email campaigns, preview product blocks, and manage unified Website Newsletter Subscribers ({newsletterSubscribers.length}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)] text-xs">
            <button
              type="button"
              onClick={() => setMainTab('campaigns')}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                mainTab === 'campaigns' ? 'bg-[#0F2342] text-white keep-white' : 'text-[var(--admin-text-muted)]'
              }`}
            >
              Email Campaigns ({emailCampaigns.length})
            </button>
            <button
              type="button"
              onClick={() => setMainTab('subscribers')}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                mainTab === 'subscribers' ? 'bg-[#0F2342] text-white keep-white' : 'text-[var(--admin-text-muted)]'
              }`}
            >
              Subscribers ({newsletterSubscribers.length})
            </button>
          </div>
          {mainTab === 'campaigns' && (
            <button
              type="button"
              onClick={openNewCampaign}
              className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white keep-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Create Email Campaign</span>
            </button>
          )}
        </div>
      </div>

      {mainTab === 'campaigns' ? (
        <>
          <div className="flex flex-wrap gap-2 text-xs">
            {(['All', 'Draft', 'Scheduled', 'Sent', 'Failed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-xl font-semibold cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#EC4899] text-white keep-white'
                    : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {filteredCampaigns.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center space-y-3 text-xs">
              <p className="text-[var(--admin-text-muted)]">No email campaigns in this view yet.</p>
              <button type="button" onClick={openNewCampaign} className="px-4 py-2 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer">
                Create Email Campaign
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              {filteredCampaigns.map((cmp) => (
                <div key={cmp.id} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px] font-semibold text-[var(--admin-text)]">
                        {cmp.emailType}
                      </span>
                      <h3 className="text-sm font-bold text-[var(--admin-text)] mt-1">{cmp.name}</h3>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">Subject: {cmp.subject}</div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        cmp.status === 'Sent'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : cmp.status === 'Scheduled'
                          ? 'bg-sky-500/15 text-sky-500'
                          : cmp.status === 'Failed'
                          ? 'bg-rose-500/15 text-rose-500'
                          : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)]'
                      }`}
                    >
                      {cmp.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[11px]">
                    <div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">Recipients</div>
                      <div className="font-bold text-[var(--admin-text)] tabular-nums">{cmp.recipientCount}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">Delivered</div>
                      <div className="font-bold text-emerald-500 tabular-nums">{cmp.deliveredCount}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">Opens / Clicks</div>
                      <div className="font-bold text-sky-500 tabular-nums">{cmp.openCount} / {cmp.clickCount}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">Unsubs</div>
                      <div className="font-bold text-[var(--admin-text)] tabular-nums">{cmp.unsubscribeCount}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)]">
                    <span className="text-[11px] text-[var(--admin-text-muted)] flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {cmp.audienceLabel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewEmail(cmp)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" /> Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(cmp)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveEmailCampaigns(emailCampaigns.filter((c) => c.id !== cmp.id))}
                        className="p-1.5 rounded-lg text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Preserved Website & Marketing Subscribers List */
        <div className="space-y-4">
          <form onSubmit={handleAddSub} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap gap-2 text-xs">
            <input
              type="email"
              required
              value={newSubEmail}
              onChange={(e) => setNewSubEmail(e.target.value)}
              placeholder="Subscriber email..."
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <input
              type="text"
              value={newSubName}
              onChange={(e) => setNewSubName(e.target.value)}
              placeholder="Customer Name (optional)"
              className="w-48 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white keep-white font-bold cursor-pointer inline-flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              <span>Add Subscriber</span>
            </button>
          </form>

          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">Email</th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Source</th>
                  <th className="p-3">Subscribed Date</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {newsletterSubscribers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-[var(--admin-text-muted)]">
                      No newsletter subscribers yet. Storefront & Form opt-ins appear here automatically.
                    </td>
                  </tr>
                ) : (
                  newsletterSubscribers.map((s) => (
                    <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3 font-mono text-[var(--admin-text)]">{s.email}</td>
                      <td className="p-3 text-[var(--admin-text)]">{s.name || '—'}</td>
                      <td className="p-3 text-[var(--admin-text-muted)]">{s.source}</td>
                      <td className="p-3 font-mono text-[var(--admin-text-muted)]">{s.subscribedAt}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => void onDeleteNewsletterSubscriber?.(s.id)}
                          className="p-1 text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Email Preview Modal */}
      {previewEmail && (
        <div onClick={() => setPreviewEmail(null)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white text-slate-900 p-6 space-y-4 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <div className="text-[11px] text-slate-500">From: {previewEmail.senderName} &lt;{previewEmail.senderEmail}&gt;</div>
                <h3 className="text-base font-bold text-slate-900">{previewEmail.subject}</h3>
              </div>
              <button type="button" onClick={() => setPreviewEmail(null)} className="text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 rounded-xl bg-pink-50 border border-pink-100 space-y-2">
              <div className="text-xs font-extrabold tracking-widest uppercase text-pink-600">{config.storeName || 'ALVINA'}</div>
              <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">{previewEmail.htmlBody}</p>
              {previewEmail.promoCode && (
                <div className="inline-block px-3 py-1.5 rounded-lg bg-slate-900 text-white font-mono font-bold">
                  Use Code: {previewEmail.promoCode}
                </div>
              )}
            </div>
            {previewEmail.featuredProductIds && previewEmail.featuredProductIds.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {products
                  .filter((p) => previewEmail.featuredProductIds?.includes(p.id))
                  .map((p) => (
                    <div key={p.id} className="p-2 rounded-xl border border-slate-200 space-y-1">
                      <img src={p.image} alt={p.name} className="w-full h-24 object-cover rounded-lg bg-slate-100" />
                      <div className="font-bold text-slate-900 truncate">{p.name}</div>
                      <div className="font-mono text-pink-600 font-bold">
                        ৳{p.offer && p.offer > 0 && p.offer < p.price ? p.offer : p.price}
                      </div>
                    </div>
                  ))}
              </div>
            )}
            <div className="flex items-center gap-2 pt-2 border-t">
              <input
                type="email"
                value={testRecipient}
                onChange={(e) => setTestRecipient(e.target.value)}
                placeholder="Test email address..."
                className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 text-slate-900 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!testRecipient.trim()) return;
                  onNotify?.('info', `Test preview prepared for ${testRecipient} (connect SMTP/Resend in Ads & Channels for live delivery).`);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white font-bold cursor-pointer"
              >
                Send Test
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Email Campaign Builder Modal */}
      {editing && (
        <div onClick={() => setEditing(null)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-base font-bold text-[var(--admin-text)]">Email Campaign Builder</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Campaign Name *</label>
                <input
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="e.g. Eid Festive Lookbook Newsletter"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Email Type</label>
                <select
                  value={editing.emailType}
                  onChange={(e) => setEditing({ ...editing, emailType: e.target.value as MarketingEmailCampaign['emailType'] })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {EMAIL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Subject Line *</label>
                <input
                  value={editing.subject}
                  onChange={(e) => setEditing({ ...editing, subject: e.target.value })}
                  placeholder="e.g. ✨ ALVINA Eid Collection is Live — Exclusive Early Access"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Sender Name</label>
                <input
                  value={editing.senderName}
                  onChange={(e) => setEditing({ ...editing, senderName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Sender Email</label>
                <input
                  value={editing.senderEmail}
                  onChange={(e) => setEditing({ ...editing, senderEmail: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Target Audience</label>
                <select
                  value={editing.audienceId || editing.audienceLabel}
                  onChange={(e) => {
                    const aud = audiences.find((a) => a.id === e.target.value);
                    setEditing({
                      ...editing,
                      audienceId: aud?.id,
                      audienceLabel: aud ? aud.name : e.target.value,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="All Newsletter Subscribers">All Newsletter Subscribers ({newsletterSubscribers.length})</option>
                  {audiences.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Promo Code Block (Optional)</label>
                <select
                  value={editing.promoCode || ''}
                  onChange={(e) => setEditing({ ...editing, promoCode: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="">None</option>
                  {coupons.map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Schedule Date & Time</label>
                <input
                  type="datetime-local"
                  value={editing.scheduledAt || ''}
                  onChange={(e) => setEditing({ ...editing, scheduledAt: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Featured Product Blocks</label>
                <select
                  multiple
                  value={(editing.featuredProductIds || []).map(String)}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      featuredProductIds: Array.from(e.target.selectedOptions, (o) => Number(o.value)),
                    })
                  }
                  className="w-full h-20 px-2 py-1 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {products.slice(0, 40).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Email Content Body</label>
              <textarea
                rows={4}
                value={editing.htmlBody}
                onChange={(e) => setEditing({ ...editing, htmlBody: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>

            <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setPreviewEmail(editing)}
                className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => saveCampaign(editing, 'Draft')}
                  className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => saveCampaign(editing, 'Scheduled')}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 text-white keep-white font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Calendar className="w-3.5 h-3.5" /> Schedule
                </button>
                <button
                  type="button"
                  onClick={() => saveCampaign(editing, 'Sent')}
                  className="px-4 py-2 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" /> Send Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
