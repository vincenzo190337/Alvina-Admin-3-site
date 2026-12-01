import React, { useMemo, useState } from 'react';
import {
  CustomerNoteRecord,
  StaffMember,
  WebsiteCustomerFeedback,
  WebsiteCustomerMessage,
  Language,
} from '../../../types';
import { UnifiedCustomerRecord, normalizeBdPhone } from '../utils/crmUtils';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  MessageSquarePlus,
  Search,
  CheckCircle2,
  Edit3,
  Trash2,
  Lock,
  Send,
  Globe,
  Pin,
} from 'lucide-react';

interface CustomerNotesSectionProps {
  customerNotes: CustomerNoteRecord[];
  unifiedCustomers: UnifiedCustomerRecord[];
  staff: StaffMember[];
  websiteCustomerFeedback?: WebsiteCustomerFeedback[];
  websiteCustomerMessages?: WebsiteCustomerMessage[];
  onSaveCustomerNotes?: (next: CustomerNoteRecord[]) => void;
  onOpen360: (phone: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  userRole: string;
  userName: string;
  staffGrantedPermissions?: string[];
  lang: Language;
}

export const CustomerNotesSection: React.FC<CustomerNotesSectionProps> = ({
  customerNotes,
  unifiedCustomers,
  staff,
  websiteCustomerFeedback = [],
  websiteCustomerMessages = [],
  onSaveCustomerNotes,
  onOpen360,
  onNotify,
  userRole,
  userName,
  staffGrantedPermissions,
  lang,
}) => {
  const isBn = lang === 'bn';
  const canCreate = permissionService.hasPermission(userRole, 'customer_notes.create', staffGrantedPermissions);
  const canEdit = permissionService.hasPermission(userRole, 'customer_notes.edit', staffGrantedPermissions);

  const [activeTab, setActiveTab] = useState<'all' | 'followups' | 'pinned'>('all');
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Open' | 'Resolved'>('All');
  const [staffFilter, setStaffFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');

  // Form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedCustPhone, setSelectedCustPhone] = useState('');
  const [custName, setCustName] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState<NonNullable<CustomerNoteRecord['source']>>('Admin');
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpStaff, setFollowUpStaff] = useState('');
  const [invoiceId, setInvoiceId] = useState('');
  const [tagsText, setTagsText] = useState('Follow-up');
  const [noteBody, setNoteBody] = useState('');

  // Internal comments draft per note
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // Merge website feedback & website messages if not yet turned into formal notes
  const websiteUnifiedNotes = useMemo(() => {
    const existingIds = new Set(customerNotes.map((n) => n.id));
    const extra: CustomerNoteRecord[] = [];
    websiteCustomerFeedback.forEach((f) => {
      const fid = `wf-${f.id}`;
      if (!existingIds.has(fid)) {
        const isComplaint = (f.subject || '').toLowerCase().includes('complaint');
        extra.push({
          id: fid,
          customerName: f.customerName,
          phone: f.customerPhone || 'Website Visitor',
          customerDetails: f.subject || 'Website Feedback',
          date: (f.createdAt || '').slice(0, 10),
          note: f.message,
          tags: ['Website', f.subject || 'Feedback'],
          source: isComplaint ? 'Customer Complaint' : 'Customer Feedback',
          status: f.status === 'Resolved' ? 'Resolved' : 'Open',
          createdBy: f.customerName,
          createdAt: f.createdAt,
        });
      }
    });
    websiteCustomerMessages.forEach((m) => {
      const mid = `wm-${m.id}`;
      if (!existingIds.has(mid)) {
        extra.push({
          id: mid,
          customerName: m.customerName,
          phone: m.customerPhone,
          customerDetails: m.subject || 'Website Support Request',
          date: (m.createdAt || '').slice(0, 10),
          note: m.message || m.replies?.[0]?.text || m.subject || '',
          tags: ['Website', 'Inquiry'],
          source: 'Website',
          status: m.status === 'Resolved' ? 'Resolved' : 'Open',
          createdBy: m.customerName,
          createdAt: m.createdAt,
        });
      }
    });
    return [...customerNotes, ...extra];
  }, [customerNotes, websiteCustomerFeedback, websiteCustomerMessages]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return websiteUnifiedNotes.filter((n) => {
      if (activeTab === 'followups') {
        const hasFollowUp = Boolean(
          n.followUpDate ||
            n.followUpStaff ||
            (n.tags || []).some((t) => t.toLowerCase().includes('follow'))
        );
        if (!hasFollowUp) return false;
      }
      if (activeTab === 'pinned' && !n.isPinned) return false;
      if (sourceFilter !== 'All' && (n.source || 'Admin') !== sourceFilter) return false;
      const effStatus = n.status || 'Open';
      if (statusFilter !== 'All' && effStatus !== statusFilter) return false;
      if (staffFilter !== 'All' && n.followUpStaff !== staffFilter && n.assignedTo !== staffFilter) return false;
      if (dateFrom && (n.date || '') < dateFrom) return false;
      if (q) {
        const hit =
          n.customerName.toLowerCase().includes(q) ||
          n.phone.toLowerCase().includes(q) ||
          n.note.toLowerCase().includes(q) ||
          (n.invoiceId || '').toLowerCase().includes(q) ||
          (n.tags || []).some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [websiteUnifiedNotes, activeTab, sourceFilter, statusFilter, staffFilter, dateFrom, search]);

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveCustomerNotes || !noteBody.trim()) return;
    const norm = normalizeBdPhone(phone);
    const matchedCust = unifiedCustomers.find((c) => c.normalizedPhone === norm);
    const record: CustomerNoteRecord = {
      id: editingId || `cn-${Date.now()}`,
      customerName: custName.trim() || matchedCust?.name || 'Customer',
      customerCode: matchedCust?.customerCode,
      phone: norm || phone.trim() || 'General',
      customerDetails: matchedCust?.address || '',
      date: new Date().toISOString().slice(0, 10),
      followUpDate: followUpDate || undefined,
      followUpStaff: followUpStaff || undefined,
      assignedTo: followUpStaff || undefined,
      invoiceId: invoiceId.trim() || undefined,
      tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
      note: noteBody.trim(),
      source,
      status: 'Open',
      internalComments: customerNotes.find((n) => n.id === editingId)?.internalComments || [],
      createdBy: userName,
      createdAt: new Date().toISOString(),
    };
    const next = editingId
      ? customerNotes.map((n) => (n.id === editingId ? record : n))
      : [record, ...customerNotes];
    onSaveCustomerNotes(next);
    setEditingId(null);
    setSelectedCustPhone('');
    setCustName('');
    setPhone('');
    setFollowUpDate('');
    setFollowUpStaff('');
    setInvoiceId('');
    setNoteBody('');
    onNotify?.('success', isBn ? 'নোট সংরক্ষিত হয়েছে' : 'Customer note saved.');
  };

  const handleResolveToggle = (note: CustomerNoteRecord) => {
    if (!canEdit || !onSaveCustomerNotes) return;
    const nextStatus = (note.status || 'Open') === 'Resolved' ? 'Open' : 'Resolved';
    const exists = customerNotes.some((n) => n.id === note.id);
    const updated: CustomerNoteRecord = {
      ...note,
      status: nextStatus,
      resolvedAt: nextStatus === 'Resolved' ? new Date().toISOString() : undefined,
      resolvedBy: nextStatus === 'Resolved' ? userName : undefined,
    };
    const next = exists
      ? customerNotes.map((n) => (n.id === note.id ? updated : n))
      : [updated, ...customerNotes];
    onSaveCustomerNotes(next);
    onNotify?.('success', `Note marked ${nextStatus}.`);
  };

  const handleAddInternalComment = (note: CustomerNoteRecord) => {
    if (!onSaveCustomerNotes) return;
    const text = (commentDrafts[note.id] || '').trim();
    if (!text) return;
    const comment = {
      id: `cmt-${Date.now()}`,
      author: `${userName} (${userRole})`,
      text,
      createdAt: new Date().toISOString(),
      internalOnly: true as const,
    };
    const exists = customerNotes.some((n) => n.id === note.id);
    const updated: CustomerNoteRecord = {
      ...note,
      internalComments: [...(note.internalComments || []), comment],
    };
    const next = exists
      ? customerNotes.map((n) => (n.id === note.id ? updated : n))
      : [updated, ...customerNotes];
    onSaveCustomerNotes(next);
    setCommentDrafts((prev) => ({ ...prev, [note.id]: '' }));
    onNotify?.('success', isBn ? 'অভ্যন্তরীণ মন্তব্য যোগ হয়েছে' : 'Internal comment added.');
  };

  const handleDeleteNote = (id: string) => {
    if (!canEdit || !onSaveCustomerNotes) return;
    onSaveCustomerNotes(customerNotes.filter((n) => n.id !== id));
    onNotify?.('info', 'Note deleted.');
  };

  const handleTogglePin = (note: CustomerNoteRecord) => {
    if (!canEdit || !onSaveCustomerNotes) return;
    const nextPinned = !note.isPinned;
    const exists = customerNotes.some((n) => n.id === note.id);
    const updated: CustomerNoteRecord = { ...note, isPinned: nextPinned };
    const next = exists
      ? customerNotes.map((n) => (n.id === note.id ? updated : n))
      : [updated, ...customerNotes];
    onSaveCustomerNotes(next);
    onNotify?.('success', nextPinned ? 'Note pinned.' : 'Note unpinned.');
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers & CRM / Notes
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'কাস্টমার নোট ও ওয়েবসাইট অনুরোধ' : 'Customer Notes & Feedback'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'কাস্টমার অ্যাকাউন্ট থেকে পাঠানো অনুরোধ, অভিযোগ এবং স্টাফের অভ্যন্তরীণ নোট ও ফলো-আপ'
              : 'Synced website customer requests/complaints and staff internal notes — internal staff comments remain strictly Admin-only'}
          </p>
        </div>
      </div>

      {/* Sub-view Tabs: All Notes | Follow-ups | Pinned Notes */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[var(--admin-surface)] p-1.5 rounded-2xl border border-[var(--admin-border)] text-xs w-fit">
        {(
          [
            { id: 'all', labelEn: `All Notes (${websiteUnifiedNotes.length})`, labelBn: `সকল নোটস (${websiteUnifiedNotes.length})` },
            {
              id: 'followups',
              labelEn: `Follow-ups (${websiteUnifiedNotes.filter((n) => Boolean(n.followUpDate || n.followUpStaff || (n.tags || []).some((t) => t.toLowerCase().includes('follow')))).length})`,
              labelBn: `ফলো-আপ (${websiteUnifiedNotes.filter((n) => Boolean(n.followUpDate || n.followUpStaff || (n.tags || []).some((t) => t.toLowerCase().includes('follow')))).length})`,
            },
            {
              id: 'pinned',
              labelEn: `Pinned Notes (${websiteUnifiedNotes.filter((n) => Boolean(n.isPinned)).length})`,
              labelBn: `পিন করা নোট (${websiteUnifiedNotes.filter((n) => Boolean(n.isPinned)).length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-1.5 rounded-xl font-semibold border transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[#FDF2F8]/50'
            }`}
          >
            {isBn ? tab.labelBn : tab.labelEn}
          </button>
        ))}
      </div>

      {/* Add / Edit Note Form */}
      {canCreate && (
        <form
          onSubmit={handleSaveNote}
          className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
            <select
              value={selectedCustPhone}
              onChange={(e) => {
                setSelectedCustPhone(e.target.value);
                const found = unifiedCustomers.find((c) => c.normalizedPhone === e.target.value);
                if (found) {
                  setCustName(found.name);
                  setPhone(found.phone);
                }
              }}
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="">Pick Existing Customer (Optional)</option>
              {unifiedCustomers.slice(0, 100).map((c) => (
                <option key={c.normalizedPhone} value={c.normalizedPhone}>
                  {c.name} ({c.phone})
                </option>
              ))}
            </select>
            <input
              required
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="Customer Name *"
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Mobile Number *"
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
            />
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as any)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="Admin">Source: Admin</option>
              <option value="Staff">Source: Staff</option>
              <option value="Customer Request">Customer Request</option>
              <option value="Customer Feedback">Customer Feedback</option>
              <option value="Customer Complaint">Customer Complaint</option>
            </select>
            <select
              value={followUpStaff}
              onChange={(e) => setFollowUpStaff(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="">Assign Follow-up Staff</option>
              {staff.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name} ({s.role})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              title="Follow-up Date"
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              value={invoiceId}
              onChange={(e) => setInvoiceId(e.target.value)}
              placeholder="Order / Invoice ID"
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
            />
            <input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Tags (comma separated)"
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              required
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Note / Request / Follow-up instructions *"
              className="sm:col-span-4 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <button
              type="submit"
              className="sm:col-span-2 px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] font-bold cursor-pointer"
            >
              {editingId ? 'Update Note' : 'Save Note'}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="bg-[var(--admin-surface)] p-3.5 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
        <div className="relative sm:col-span-2">
          <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, phone, invoice, note..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          />
        </div>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="All">All Sources</option>
          <option value="Website">Website</option>
          <option value="Admin">Admin</option>
          <option value="Staff">Staff</option>
          <option value="Customer Feedback">Customer Feedback</option>
          <option value="Customer Request">Customer Request</option>
          <option value="Customer Complaint">Customer Complaint</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="All">Status: All</option>
          <option value="Open">Open</option>
          <option value="Resolved">Resolved</option>
        </select>
        <select
          value={staffFilter}
          onChange={(e) => setStaffFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="All">All Follow-up Staff</option>
          {staff.map((s) => (
            <option key={s.id} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Notes Cards */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
            No customer notes found.
          </div>
        ) : (
          filtered.map((n) => {
            const isResolved = n.status === 'Resolved';
            const isFromWeb = n.source === 'Website' || (n.source || '').startsWith('Customer');
            return (
              <div
                key={n.id}
                className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpen360(normalizeBdPhone(n.phone))}
                      className="font-bold text-sm text-[var(--admin-text)] hover:text-[#831843] cursor-pointer"
                    >
                      {n.customerName}
                    </button>
                    <span className="font-mono text-[var(--admin-text-muted)]">{n.phone}</span>
                    <span
                      className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 ${
                        isFromWeb
                          ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]'
                          : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)]'
                      }`}
                    >
                      {isFromWeb && <Globe className="w-3 h-3" />}
                      {n.source || 'Admin'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                        isResolved
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {n.status || 'Open'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {n.followUpStaff && (
                      <span className="text-[10px] text-[var(--admin-text-muted)] px-2 py-0.5 rounded bg-[var(--admin-surface-alt)]">
                        Staff: {n.followUpStaff}
                      </span>
                    )}
                    {n.followUpDate && (
                      <span className="text-[10px] font-mono text-[var(--admin-text-muted)] px-2 py-0.5 rounded bg-[var(--admin-surface-alt)]">
                        Follow-up: {n.followUpDate}
                      </span>
                    )}
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleTogglePin(n)}
                          title={n.isPinned ? 'Unpin Note' : 'Pin Note'}
                          className={`px-2 py-1 rounded-lg border font-semibold flex items-center gap-1 cursor-pointer ${
                            n.isPinned
                              ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]'
                              : 'border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:bg-[#FDF2F8] hover:text-[#831843]'
                          }`}
                        >
                          <Pin className="w-3 h-3" />
                          <span>{n.isPinned ? 'Pinned' : 'Pin'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveToggle(n)}
                          className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{isResolved ? 'Reopen' : 'Resolve'}</span>
                        </button>
                        {!n.id.startsWith('wf-') && !n.id.startsWith('wm-') && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(n.id);
                                setCustName(n.customerName);
                                setPhone(n.phone);
                                setSource(n.source || 'Admin');
                                setFollowUpDate(n.followUpDate || '');
                                setFollowUpStaff(n.followUpStaff || '');
                                setInvoiceId(n.invoiceId || '');
                                setTagsText((n.tags || []).join(', '));
                                setNoteBody(n.note);
                              }}
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteNote(n.id)}
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <p className="text-[var(--admin-text)] leading-relaxed">{n.note}</p>

                {/* Internal Staff Comments (Never visible to Website Customer) */}
                <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-bold text-[var(--admin-text-muted)] uppercase">
                    <span className="inline-flex items-center gap-1">
                      <Lock className="w-3 h-3 text-[#EC4899]" />
                      Internal Staff Comments (Admin-Only — Never Exposed on Website)
                    </span>
                    <span className="font-mono">{(n.internalComments || []).length}</span>
                  </div>
                  {(n.internalComments || []).map((c) => (
                    <div key={c.id} className="text-[11px] border-l-2 border-[#F9A8D4] pl-2.5 py-0.5">
                      <span className="font-bold text-[var(--admin-text)]">{c.author}</span>{' '}
                      <span className="text-[10px] text-[var(--admin-text-muted)]">
                        ({new Date(c.createdAt).toLocaleString()})
                      </span>
                      <div className="text-[var(--admin-text)]">{c.text}</div>
                    </div>
                  ))}
                  {canCreate && (
                    <div className="flex gap-1.5 pt-1">
                      <input
                        value={commentDrafts[n.id] || ''}
                        onChange={(e) => setCommentDrafts((p) => ({ ...p, [n.id]: e.target.value }))}
                        placeholder="Add private staff comment..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddInternalComment(n)}
                        className="px-3 py-1.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3 h-3" /> Add
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
