import React, { useEffect, useMemo, useState } from 'react';
import {
  BeautyBooking,
  BeautyService,
  CrmCustomer,
  CustomerReview,
} from '../../../types';
import { permissionService } from '../../../services/permissions/permissionsService';
import { beautyOpsApi } from '../../../services/beauty/beautyOpsApi';
import { BeautyReviewsView } from './BeautyReviewsView';
import {
  AlertTriangle,
  CalendarClock,
  ClipboardList,
  Plus,
  Search,
  Star,
  UserRound,
} from 'lucide-react';

interface BeautyCustomersViewProps {
  customers: CrmCustomer[];
  bookings: BeautyBooking[];
  services: BeautyService[];
  reviews: CustomerReview[];
  initialTab?: string;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onReviewAction: (
    reviewId: string,
    payload: { action: 'approve' | 'reject' | 'hide' | 'reply' | 'report' | 'delete'; reply?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

type CustomerSubTab = 'directory' | 'reviews' | 'consultations' | 'complaints' | 'followups';

export const BeautyCustomersView: React.FC<BeautyCustomersViewProps> = ({
  customers,
  bookings,
  services,
  reviews,
  initialTab,
  userRole,
  staffGrantedPermissions,
  lang,
  onReviewAction,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const canView = permissionService.hasPermission(userRole, 'beauty.customers.view', staffGrantedPermissions);
  const [tab, setTab] = useState<CustomerSubTab>(
    initialTab === 'reviews' ? 'reviews' : 'directory'
  );
  const [search, setSearch] = useState('');
  const [consultations, setConsultations] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [followups, setFollowups] = useState<any[]>([]);
  const [loadingOps, setLoadingOps] = useState(false);

  const [consultForm, setConsultForm] = useState({
    customerName: '',
    customerPhone: '',
    skinType: 'Combination',
    hairType: 'Normal',
    allergies: '',
    patchTestResult: 'Cleared',
    notes: '',
  });
  const [complaintForm, setComplaintForm] = useState({
    customerName: '',
    customerPhone: '',
    subject: '',
    severity: 'Medium',
    status: 'Open',
    notes: '',
  });
  const [followupForm, setFollowupForm] = useState({
    customerName: '',
    customerPhone: '',
    followUpDate: new Date().toISOString().slice(0, 10),
    channel: 'WhatsApp',
    notes: '',
  });

  useEffect(() => {
    let active = true;
    setLoadingOps(true);
    beautyOpsApi.getOps().then((res) => {
      if (!active || !res.ok || !res.data) {
        if (active) setLoadingOps(false);
        return;
      }
      setConsultations(Array.isArray(res.data.consultations) ? res.data.consultations : []);
      setComplaints(Array.isArray(res.data.complaints) ? res.data.complaints : []);
      setFollowups(Array.isArray(res.data.followups) ? res.data.followups : []);
      setLoadingOps(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const beautyCustomerRows = useMemo(() => {
    const byPhone = new Map<
      string,
      {
        id: string;
        name: string;
        phone: string;
        email?: string;
        visits: number;
        totalSpent: number;
        lastVisit?: string;
        segment?: string;
      }
    >();

    for (const c of customers) {
      const key = String(c.phone || c.id || '').trim();
      if (!key) continue;
      byPhone.set(key, {
        id: String(c.id),
        name: c.name || 'Customer',
        phone: c.phone || '',
        email: c.email,
        visits: 0,
        totalSpent: 0,
        segment: c.customerType,
      });
    }

    for (const b of bookings) {
      const key = String(b.customerPhone || b.customerId || b.id).trim();
      const prev = byPhone.get(key) || {
        id: String(b.customerId || key),
        name: b.customerName || 'Parlour Client',
        phone: b.customerPhone || '',
        email: b.customerEmail,
        visits: 0,
        totalSpent: 0,
      };
      prev.visits += 1;
      if (b.status !== 'Cancelled') {
        prev.totalSpent += Number(b.paidAmount || b.totalAmount || 0);
      }
      if (!prev.lastVisit || (b.date && b.date > prev.lastVisit)) {
        prev.lastVisit = b.date;
      }
      byPhone.set(key, prev);
    }

    const q = search.trim().toLowerCase();
    return Array.from(byPhone.values())
      .filter((r) => r.visits > 0 || !q || `${r.name} ${r.phone} ${r.email || ''}`.toLowerCase().includes(q))
      .filter((r) => !q || `${r.name} ${r.phone} ${r.email || ''}`.toLowerCase().includes(q))
      .sort((a, b) => b.visits - a.visits || b.totalSpent - a.totalSpent);
  }, [customers, bookings, search]);

  const saveOpsRecord = async (
    entity: 'consultation' | 'complaint' | 'followup',
    record: Record<string, any>,
    onDone: (items: any[]) => void
  ) => {
    const res = await beautyOpsApi.mutateOps(entity, record, 'save');
    if (res.ok && res.data) {
      onDone(Array.isArray(res.data.items) ? res.data.items : []);
      onNotify?.('success', isBn ? 'তথ্য সংরক্ষণ হয়েছে।' : 'Record saved.');
    } else {
      onNotify?.('error', res.error || 'Failed to save record');
    }
  };

  if (!canView && userRole !== 'Admin' && userRole !== 'Super Admin') {
    return (
      <div className="p-6 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-sm text-[var(--admin-text-muted)]">
        {isBn ? 'কাস্টমার তথ্য দেখার অনুমতি নেই।' : 'You do not have permission to view Beauty Parlour customers.'}
      </div>
    );
  }

  const tabs: { id: CustomerSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'directory', label: isBn ? 'কাস্টমার তালিকা' : 'Clients', icon: UserRound },
    { id: 'reviews', label: isBn ? 'সার্ভিস রিভিউ' : 'Reviews', icon: Star },
    { id: 'consultations', label: isBn ? 'কনসালটেশন' : 'Consultations', icon: ClipboardList },
    { id: 'complaints', label: isBn ? 'কমপ্লেইন' : 'Complaints', icon: AlertTriangle },
    { id: 'followups', label: isBn ? 'ফলো-আপ' : 'Follow-ups', icon: CalendarClock },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--admin-text)]">
            {isBn ? 'বিউটি পার্লার কাস্টমার' : 'Parlour Customers'}
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'শেয়ার্ড ALVINA সিআরএম কাস্টমার, কনসালটেশন নোট, রিভিউ ও ফলো-আপ।'
              : 'Shared ALVINA CRM client profiles, consultations, reviews, complaints & follow-ups.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] p-1 rounded-xl">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--admin-accent)] text-[var(--admin-accent-contrast,#fff)]'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'directory' && (
        <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isBn ? 'নাম বা ফোন দিয়ে খুঁজুন...' : 'Search client by name or phone...'}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)]"
              />
            </div>
            <span className="text-xs font-semibold text-[var(--admin-text-muted)]">
              {beautyCustomerRows.length} {isBn ? 'জন' : 'clients'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)] uppercase text-[11px]">
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Phone</th>
                  <th className="py-2.5 px-3">Visits</th>
                  <th className="py-2.5 px-3">Beauty Spend</th>
                  <th className="py-2.5 px-3">Last Visit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {beautyCustomerRows.slice(0, 60).map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--admin-surface-alt)]">
                    <td className="py-2.5 px-3 font-semibold text-[var(--admin-text)]">{row.name}</td>
                    <td className="py-2.5 px-3 font-mono">{row.phone || '—'}</td>
                    <td className="py-2.5 px-3 font-bold">{row.visits}</td>
                    <td className="py-2.5 px-3 font-semibold">৳{row.totalSpent.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-[var(--admin-text-muted)]">{row.lastVisit || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <BeautyReviewsView
          reviews={reviews}
          services={services}
          userRole={userRole}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
          onReviewAction={onReviewAction}
          onNotify={onNotify}
        />
      )}

      {tab === 'consultations' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!consultForm.customerName.trim()) return;
              saveOpsRecord('consultation', { ...consultForm }, (items) => {
                setConsultations(items);
                setConsultForm({
                  customerName: '',
                  customerPhone: '',
                  skinType: 'Combination',
                  hairType: 'Normal',
                  allergies: '',
                  patchTestResult: 'Cleared',
                  notes: '',
                });
              });
            }}
            className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3"
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Add Private Consultation</h3>
            <input
              required
              placeholder="Client Name *"
              value={consultForm.customerName}
              onChange={(e) => setConsultForm({ ...consultForm, customerName: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <input
              placeholder="Mobile Number"
              value={consultForm.customerPhone}
              onChange={(e) => setConsultForm({ ...consultForm, customerPhone: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={consultForm.skinType}
                onChange={(e) => setConsultForm({ ...consultForm, skinType: e.target.value })}
                className="px-2.5 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
              >
                <option value="Normal">Skin: Normal</option>
                <option value="Dry">Skin: Dry</option>
                <option value="Oily">Skin: Oily</option>
                <option value="Combination">Skin: Combination</option>
                <option value="Sensitive">Skin: Sensitive</option>
              </select>
              <select
                value={consultForm.patchTestResult}
                onChange={(e) => setConsultForm({ ...consultForm, patchTestResult: e.target.value })}
                className="px-2.5 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
              >
                <option value="Cleared">Patch Test: Cleared</option>
                <option value="Pending">Patch Test: Pending</option>
                <option value="Reaction">Patch Test: Reaction</option>
              </select>
            </div>
            <input
              placeholder="Allergies / Sensitivities"
              value={consultForm.allergies}
              onChange={(e) => setConsultForm({ ...consultForm, allergies: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <textarea
              rows={3}
              placeholder="Private Consultation Notes"
              value={consultForm.notes}
              onChange={(e) => setConsultForm({ ...consultForm, notes: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[var(--admin-accent)] text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Save Consultation
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              Consultation Log ({consultations.length})
            </h3>
            {loadingOps ? (
              <p className="text-xs text-[var(--admin-text-muted)]">Loading...</p>
            ) : consultations.length === 0 ? (
              <p className="text-xs text-[var(--admin-text-muted)]">No consultation notes recorded yet.</p>
            ) : (
              consultations.map((c) => (
                <div key={c.id} className="p-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs space-y-1">
                  <div className="flex items-center justify-between font-bold">
                    <span>{c.customerName} ({c.customerPhone || 'N/A'})</span>
                    <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px]">
                      {c.patchTestResult}
                    </span>
                  </div>
                  <div className="text-[var(--admin-text-muted)]">
                    Skin: {c.skinType} · Allergies: {c.allergies || 'None noted'}
                  </div>
                  {c.notes && <p className="text-[var(--admin-text)]">{c.notes}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'complaints' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!complaintForm.customerName.trim() || !complaintForm.subject.trim()) return;
              saveOpsRecord('complaint', { ...complaintForm }, (items) => {
                setComplaints(items);
                setComplaintForm({ customerName: '', customerPhone: '', subject: '', severity: 'Medium', status: 'Open', notes: '' });
              });
            }}
            className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3"
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Log Client Complaint</h3>
            <input
              required
              placeholder="Client Name *"
              value={complaintForm.customerName}
              onChange={(e) => setComplaintForm({ ...complaintForm, customerName: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <input
              required
              placeholder="Issue Subject *"
              value={complaintForm.subject}
              onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <select
              value={complaintForm.severity}
              onChange={(e) => setComplaintForm({ ...complaintForm, severity: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
            <textarea
              rows={3}
              placeholder="Resolution / Details"
              value={complaintForm.notes}
              onChange={(e) => setComplaintForm({ ...complaintForm, notes: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[var(--admin-accent)] text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Record Complaint
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Complaints ({complaints.length})</h3>
            {complaints.length === 0 ? (
              <p className="text-xs text-[var(--admin-text-muted)]">No open complaints logged.</p>
            ) : (
              complaints.map((item) => (
                <div key={item.id} className="p-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold">{item.subject} — {item.customerName}</div>
                    <div className="text-[var(--admin-text-muted)] mt-0.5">{item.notes}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      saveOpsRecord(
                        'complaint',
                        { ...item, status: item.status === 'Resolved' ? 'Open' : 'Resolved' },
                        setComplaints
                      )
                    }
                    className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] font-semibold cursor-pointer"
                  >
                    {item.status || 'Open'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'followups' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!followupForm.customerName.trim()) return;
              saveOpsRecord('followup', { ...followupForm, status: 'Scheduled' }, (items) => {
                setFollowups(items);
                setFollowupForm({
                  customerName: '',
                  customerPhone: '',
                  followUpDate: new Date().toISOString().slice(0, 10),
                  channel: 'WhatsApp',
                  notes: '',
                });
              });
            }}
            className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3"
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Schedule Client Follow-up</h3>
            <input
              required
              placeholder="Client Name *"
              value={followupForm.customerName}
              onChange={(e) => setFollowupForm({ ...followupForm, customerName: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <input
              placeholder="Mobile Number"
              value={followupForm.customerPhone}
              onChange={(e) => setFollowupForm({ ...followupForm, customerPhone: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={followupForm.followUpDate}
                onChange={(e) => setFollowupForm({ ...followupForm, followUpDate: e.target.value })}
                className="px-2.5 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
              />
              <select
                value={followupForm.channel}
                onChange={(e) => setFollowupForm({ ...followupForm, channel: e.target.value })}
                className="px-2.5 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Phone Call">Phone Call</option>
                <option value="SMS">SMS</option>
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Follow-up purpose"
              value={followupForm.notes}
              onChange={(e) => setFollowupForm({ ...followupForm, notes: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[var(--admin-accent)] text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Follow-up
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Follow-ups ({followups.length})</h3>
            {followups.length === 0 ? (
              <p className="text-xs text-[var(--admin-text-muted)]">No scheduled follow-ups.</p>
            ) : (
              followups.map((item) => (
                <div key={item.id} className="p-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold">{item.customerName} · {item.followUpDate} ({item.channel})</div>
                    <div className="text-[var(--admin-text-muted)]">{item.notes}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      saveOpsRecord(
                        'followup',
                        { ...item, status: item.status === 'Completed' ? 'Scheduled' : 'Completed' },
                        setFollowups
                      )
                    }
                    className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] font-semibold cursor-pointer"
                  >
                    {item.status || 'Scheduled'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
