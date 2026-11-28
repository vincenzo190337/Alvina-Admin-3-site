import React, { useMemo, useState } from 'react';
import {
  CrmCustomer,
  CustomerGroupRecord,
  CustomerSegmentRecord,
  GuestCartSession,
  Language,
  MarketingAudience,
  MarketingAudienceCondition,
  NewsletterSubscriber,
  Order,
  Product,
  RegisteredWebCustomer,
} from '../../../../types';
import { permissionService } from '../../../../services/permissions/permissionsService';
import { buildUnifiedMarketingContacts, evaluateMarketingAudience } from './MarketingAudienceUtils';
import { Download, Edit3, Mail, Plus, Sparkles, Trash2, UsersRound, Workflow, X } from 'lucide-react';

const AUDIENCE_TYPES: MarketingAudience['audienceType'][] = [
  'All Customers',
  'New Customers',
  'Repeat Customers',
  'VIP Customers',
  'High-Value Customers',
  'Cart Abandoners',
  'Inactive Customers',
  'Category Buyers',
  'Newsletter Subscribers',
  'Campaign Responders',
];

interface MarketingAudiencesViewProps {
  audiences: MarketingAudience[];
  onSaveAudiences: (next: MarketingAudience[]) => void;
  customers: CrmCustomer[];
  registeredCustomers: RegisteredWebCustomer[];
  customerGroups: CustomerGroupRecord[];
  customerSegments: CustomerSegmentRecord[];
  orders: Order[];
  guestCartSessions: GuestCartSession[];
  newsletterSubscribers: NewsletterSubscriber[];
  products: Product[];
  userRole?: string;
  staffGrantedPermissions?: string[];
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  lang: Language;
}

export const MarketingAudiencesView: React.FC<MarketingAudiencesViewProps> = ({
  audiences,
  onSaveAudiences,
  customers,
  registeredCustomers,
  customerGroups,
  customerSegments,
  orders,
  guestCartSessions,
  newsletterSubscribers,
  products,
  userRole = 'Admin',
  staffGrantedPermissions,
  onNavigate,
  onNotify,
  lang,
}) => {
  const isBn = lang === 'bn';
  const [kindTab, setKindTab] = useState<'All' | 'Dynamic' | 'Saved' | 'Campaign'>('All');
  const [editing, setEditing] = useState<MarketingAudience | null>(null);
  const [previewAudience, setPreviewAudience] = useState<MarketingAudience | null>(null);

  const canExport = permissionService.hasPermission(userRole, 'marketing.reports.export', staffGrantedPermissions) ||
    permissionService.hasPermission(userRole, 'customers.export', staffGrantedPermissions);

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

  const filteredAudiences = useMemo(() => {
    if (kindTab === 'All') return audiences;
    return audiences.filter((a) => a.kind === kindTab);
  }, [audiences, kindTab]);

  const openCreate = () => {
    const now = new Date().toISOString();
    setEditing({
      id: `aud-${Date.now()}`,
      name: '',
      kind: 'Dynamic',
      audienceType: 'Repeat Customers',
      description: '',
      matchMode: 'ALL',
      conditions: [{ id: `cond-${Date.now()}`, field: 'orderCount', operator: 'gte', value: '2' }],
      createdAt: now,
      updatedAt: now,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    const saved = { ...editing, name: editing.name.trim(), updatedAt: new Date().toISOString() };
    const exists = audiences.some((a) => a.id === saved.id);
    const next = exists ? audiences.map((a) => (a.id === saved.id ? saved : a)) : [saved, ...audiences];
    onSaveAudiences(next);
    setEditing(null);
    onNotify?.('success', `Audience "${saved.name}" saved.`);
  };

  const handleExportCsv = (aud: MarketingAudience) => {
    if (!canExport) {
      onNotify?.('error', 'Export permission required.');
      return;
    }
    const members = evaluateMarketingAudience(aud, contacts, customerGroups, customerSegments);
    const rows = [
      ['Name', 'Phone', 'Email', 'City', 'Source', 'Order Count', 'Total Spent', 'Last Order'],
      ...members.map((m) => [
        `"${m.name.replace(/"/g, '""')}"`,
        m.phone,
        m.email,
        `"${m.city.replace(/"/g, '""')}"`,
        m.source,
        String(m.orderCount),
        String(m.totalSpent),
        m.lastOrderDate,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audience_${aud.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('success', `Exported ${members.length} contacts.`);
  };

  const editingMatchesCount = useMemo(() => {
    if (!editing) return 0;
    return evaluateMarketingAudience(editing, contacts, customerGroups, customerSegments).length;
  }, [editing, contacts, customerGroups, customerSegments]);

  const previewMembers = useMemo(() => {
    if (!previewAudience) return [];
    return evaluateMarketingAudience(previewAudience, contacts, customerGroups, customerSegments);
  }, [previewAudience, contacts, customerGroups, customerSegments]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <UsersRound className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'মার্কেটিং অডিয়েন্স ও টার্গেটিং' : 'Marketing Audiences'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            Synced directly with Customers & CRM ({contacts.length} unified contacts, {customerGroups.length} groups, {customerSegments.length} segments).
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white keep-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Create Audience</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 text-xs">
        {(['All', 'Dynamic', 'Saved', 'Campaign'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setKindTab(t)}
            className={`px-3.5 py-1.5 rounded-xl font-semibold cursor-pointer ${
              kindTab === t
                ? 'bg-[#EC4899] text-white keep-white'
                : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]'
            }`}
          >
            {t} ({t === 'All' ? audiences.length : audiences.filter((a) => a.kind === t).length})
          </button>
        ))}
      </div>

      {/* Synced CRM Segments Quick Row */}
      {customerSegments.length > 0 && (
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2 text-xs">
          <div className="font-bold text-[var(--admin-text)]">Shared CRM Segments (Reused Directly from Customers & CRM)</div>
          <div className="flex flex-wrap gap-2">
            {customerSegments.map((seg) => {
              const synthAud: MarketingAudience = {
                id: seg.id,
                name: seg.name,
                kind: 'Dynamic',
                audienceType: 'All Customers',
                matchMode: seg.matchMode || (seg.logic === 'OR' ? 'ANY' : 'ALL'),
                conditions: [],
                linkedSegmentId: seg.id,
                createdAt: seg.createdAt,
                updatedAt: seg.createdAt,
              };
              const count = evaluateMarketingAudience(synthAud, contacts, customerGroups, customerSegments).length;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setPreviewAudience(synthAud)}
                  className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[#EC4899] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-2"
                >
                  <span>{seg.name}</span>
                  <span className="font-mono text-[#EC4899] font-bold">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Custom Marketing Audiences Grid */}
      {filteredAudiences.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center space-y-3 text-xs">
          <p className="text-[var(--admin-text-muted)]">No marketing audiences created yet. Build targeted lists using live CRM order and subscriber filters.</p>
          <button type="button" onClick={openCreate} className="px-4 py-2 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer">
            Build First Audience
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {filteredAudiences.map((aud) => {
            const members = evaluateMarketingAudience(aud, contacts, customerGroups, customerSegments);
            return (
              <div key={aud.id} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px] font-bold text-[var(--admin-text)]">
                      {aud.kind} · {aud.audienceType}
                    </span>
                    <span className="font-mono font-bold text-[#EC4899] text-sm tabular-nums">{members.length} contacts</span>
                  </div>
                  <h3 className="text-sm font-bold text-[var(--admin-text)]">{aud.name}</h3>
                  {aud.description && <p className="text-[11px] text-[var(--admin-text-muted)]">{aud.description}</p>}
                  <div className="flex flex-wrap gap-1">
                    {aud.conditions.map((c) => (
                      <span key={c.id} className="px-2 py-0.5 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[10px] text-[var(--admin-text-muted)]">
                        {c.field} {c.operator} {c.value}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-[var(--admin-border)]">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('discount_campaigns')}
                      className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3 text-[#EC4899]" /> Use in Campaign
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('marketing_newsletter')}
                      className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Mail className="w-3 h-3 text-sky-500" /> Email
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('marketing_automations')}
                      className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Workflow className="w-3 h-3 text-emerald-500" /> Automate
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setPreviewAudience(aud)}
                      className="text-[#EC4899] font-bold hover:underline cursor-pointer"
                    >
                      Preview Members
                    </button>
                    <div className="flex items-center gap-1.5">
                      {canExport && (
                        <button
                          type="button"
                          onClick={() => handleExportCsv(aud)}
                          className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                          title="Export CSV"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditing(aud)}
                        className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveAudiences(audiences.filter((a) => a.id !== aud.id))}
                        className="p-1.5 rounded-lg text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewAudience && (
        <div onClick={() => setPreviewAudience(null)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h3 className="text-base font-bold text-[var(--admin-text)]">{previewAudience.name}</h3>
                <span className="text-[11px] font-mono text-[#EC4899] font-bold">{previewMembers.length} matched records</span>
              </div>
              <button type="button" onClick={() => setPreviewAudience(null)} className="cursor-pointer text-[var(--admin-text-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-2.5">Customer</th>
                    <th className="p-2.5">Phone / Email</th>
                    <th className="p-2.5">City</th>
                    <th className="p-2.5 text-right">Orders</th>
                    <th className="p-2.5 text-right">Total Spent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {previewMembers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-[var(--admin-text-muted)]">No contacts match these criteria right now.</td>
                    </tr>
                  ) : (
                    previewMembers.slice(0, 50).map((m) => (
                      <tr key={m.key}>
                        <td className="p-2.5 font-semibold text-[var(--admin-text)]">{m.name}</td>
                        <td className="p-2.5 font-mono text-[var(--admin-text-muted)]">{m.phone || m.email || '—'}</td>
                        <td className="p-2.5 text-[var(--admin-text-muted)]">{m.city || '—'}</td>
                        <td className="p-2.5 text-right font-mono">{m.orderCount}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-emerald-500">৳{m.totalSpent.toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Builder Modal */}
      {editing && (
        <div onClick={() => setEditing(null)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h3 className="text-base font-bold text-[var(--admin-text)]">Audience Builder</h3>
                <span className="text-[11px] font-mono text-[#EC4899] font-bold">Live Preview: {editingMatchesCount} matching contacts</span>
              </div>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer text-[var(--admin-text-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Audience Name *</label>
                <input
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="e.g. Dhaka High-Spend Dress Buyers"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Kind</label>
                <select
                  value={editing.kind}
                  onChange={(e) => setEditing({ ...editing, kind: e.target.value as MarketingAudience['kind'] })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="Dynamic">Dynamic</option>
                  <option value="Saved">Saved</option>
                  <option value="Campaign">Campaign</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Audience Type</label>
                <select
                  value={editing.audienceType}
                  onChange={(e) => setEditing({ ...editing, audienceType: e.target.value as MarketingAudience['audienceType'] })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {AUDIENCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Link CRM Group</label>
                <select
                  value={editing.linkedGroupId || ''}
                  onChange={(e) => setEditing({ ...editing, linkedGroupId: e.target.value || undefined })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="">None</option>
                  {customerGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Match Mode</label>
                <select
                  value={editing.matchMode}
                  onChange={(e) => setEditing({ ...editing, matchMode: e.target.value as 'ALL' | 'ANY' })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="ALL">Match ALL Conditions (AND)</option>
                  <option value="ANY">Match ANY Condition (OR)</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--admin-text)]">Dynamic Filter Rules</span>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      conditions: [
                        ...editing.conditions,
                        { id: `cond-${Date.now()}`, field: 'city', operator: 'contains', value: 'Dhaka' },
                      ],
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer"
                >
                  + Add Condition
                </button>
              </div>

              {editing.conditions.map((cond) => (
                <div key={cond.id} className="grid grid-cols-12 gap-2 items-center">
                  <select
                    value={cond.field}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        conditions: editing.conditions.map((c) =>
                          c.id === cond.id ? { ...c, field: e.target.value as MarketingAudienceCondition['field'] } : c
                        ),
                      })
                    }
                    className="col-span-5 px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  >
                    <option value="orderCount">Order Count</option>
                    <option value="totalSpent">Total Spent (৳)</option>
                    <option value="city">City / District</option>
                    <option value="lastOrderDays">Days Since Last Order</option>
                    <option value="purchasedCategory">Purchased Category</option>
                    <option value="newsletterSubscribed">Newsletter Subscribed (true/false)</option>
                    <option value="abandonedCart">Has Abandoned Cart (true/false)</option>
                    <option value="source">Order Source</option>
                  </select>
                  <select
                    value={cond.operator}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        conditions: editing.conditions.map((c) =>
                          c.id === cond.id ? { ...c, operator: e.target.value as MarketingAudienceCondition['operator'] } : c
                        ),
                      })
                    }
                    className="col-span-3 px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  >
                    <option value="gte">&gt;=</option>
                    <option value="lte">&lt;=</option>
                    <option value="eq">Equals</option>
                    <option value="contains">Contains</option>
                  </select>
                  <input
                    value={cond.value}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        conditions: editing.conditions.map((c) => (c.id === cond.id ? { ...c, value: e.target.value } : c)),
                      })
                    }
                    className="col-span-3 px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        conditions: editing.conditions.filter((c) => c.id !== cond.id),
                      })
                    }
                    className="col-span-1 text-rose-500 cursor-pointer flex justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer">
                Save Audience
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
