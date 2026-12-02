import React, { useMemo, useState } from 'react';
import {
  CustomerNoteRecord,
  StaffMember,
  WebsiteCustomerFeedback,
  WebsiteCustomerMessage,
  Language,
} from '../../../types';
import {
  CrmDatePreset,
  UnifiedCustomerRecord,
  exportRowsToCsv,
  matchesCrmDateRange,
  normalizeBdPhone,
} from '../utils/crmUtils';
import {
  ConfirmActionModal,
  CrmDateRangeBar,
  DEEP_ACTIVE_BTN,
  DEEP_TAB_ACTIVE,
  DEEP_TAB_INACTIVE,
  INACTIVE_BTN,
} from './CrmCommonControls';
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
  Download,
  Eye,
  Calendar,
  X,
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

const NOTE_TYPES = ['All', 'Internal', 'Support', 'Order', 'Follow-up', 'Important'] as const;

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
  const [noteTypeFilter, setNoteTypeFilter] = useState<string>('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Open' | 'Resolved'>('All');
  const [staffFilter, setStaffFilter] = useState('All');
  const [datePreset, setDatePreset] = useState<CrmDatePreset>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedCustPhone, setSelectedCustPhone] = useState('');
  const [custName, setCustName] = useState('');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [noteType, setNoteType] = useState<NonNullable<CustomerNoteRecord['noteType']>>('Internal');
  const [priority, setPriority] = useState<NonNullable<CustomerNoteRecord['priority']>>('Normal');
  const [source, setSource] = useState<NonNullable<CustomerNoteRecord['source']>>('Admin');
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpStaff, setFollowUpStaff] = useState('');
  const [invoiceId, setInvoiceId] = useState('');
  const [tagsText, setTagsText] = useState('Follow-up');
  const [noteBody, setNoteBody] = useState('');

  // Internal comments & modals
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [viewNote, setViewNote] = useState<CustomerNoteRecord | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<CustomerNoteRecord | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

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
          title: f.subject || 'Website Feedback',
          noteType: 'Support',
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
          title: m.subject || 'Support Message',
          noteType: 'Support',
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

  const todayStr = new Date().toISOString().slice(0, 10);

  const summary = useMemo(() => {
    const totalNotes = websiteUnifiedNotes.length;
    const importantNotes = websiteUnifiedNotes.filter(
      (n) => n.noteType === 'Important' || n.priority === 'High' || n.priority === 'Urgent' || n.isPinned
    ).length;
    const followUpNotes = websiteUnifiedNotes.filter((n) =>
      Boolean(n.followUpDate || n.followUpStaff || n.noteType === 'Follow-up' || (n.tags || []).some((t) => t.toLowerCase().includes('follow')))
    );
    const pendingFollowUps = followUpNotes.filter((n) => (n.status || 'Open') !== 'Resolved').length;
    const completedFollowUps = followUpNotes.filter((n) => n.status === 'Resolved').length;

    const todayFollowUps = followUpNotes.filter((n) => n.followUpDate === todayStr && n.status !== 'Resolved').length;
    const upcomingFollowUps = followUpNotes.filter((n) => n.followUpDate && n.followUpDate > todayStr && n.status !== 'Resolved').length;
    const overdueFollowUps = followUpNotes.filter((n) => n.followUpDate && n.followUpDate < todayStr && n.status !== 'Resolved').length;

    return {
      totalNotes,
      importantNotes,
      pendingFollowUps,
      completedFollowUps,
      todayFollowUps,
      upcomingFollowUps,
      overdueFollowUps,
    };
  }, [websiteUnifiedNotes, todayStr]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return websiteUnifiedNotes.filter((n) => {
      if (activeTab === 'followups') {
        const hasFollowUp = Boolean(
          n.followUpDate ||
            n.followUpStaff ||
            n.noteType === 'Follow-up' ||
            (n.tags || []).some((t) => t.toLowerCase().includes('follow'))
        );
        if (!hasFollowUp) return false;
      }
      if (activeTab === 'pinned' && !n.isPinned) return false;
      if (noteTypeFilter !== 'All' && (n.noteType || 'Internal') !== noteTypeFilter && !(n.tags || []).includes(noteTypeFilter)) return false;
      if (sourceFilter !== 'All' && (n.source || 'Admin') !== sourceFilter) return false;
      const effStatus = n.status || 'Open';
      if (statusFilter !== 'All' && effStatus !== statusFilter) return false;
      if (staffFilter !== 'All' && n.followUpStaff !== staffFilter && n.assignedTo !== staffFilter) return false;
      if (!matchesCrmDateRange(n.date || n.createdAt, datePreset, dateFrom, dateTo)) return false;
      if (q) {
        const hit =
          n.customerName.toLowerCase().includes(q) ||
          n.phone.toLowerCase().includes(q) ||
          n.note.toLowerCase().includes(q) ||
          (n.title || '').toLowerCase().includes(q) ||
          (n.invoiceId || '').toLowerCase().includes(q) ||
          (n.tags || []).some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [websiteUnifiedNotes, activeTab, noteTypeFilter, sourceFilter, statusFilter, staffFilter, datePreset, dateFrom, dateTo, search]);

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
      title: title.trim() || undefined,
      noteType,
      priority,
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
    setTitle('');
    setNoteType('Internal');
    setPriority('Normal');
    setFollowUpDate('');
    setFollowUpStaff('');
    setInvoiceId('');
    setNoteBody('');
    onNotify?.('success', isBn ? 'নোট সংরক্ষিত হয়েছে' : 'Customer note saved.');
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

  const handleSaveReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || !canEdit || !onSaveCustomerNotes || !rescheduleDate) return;
    const exists = customerNotes.some((n) => n.id === rescheduleTarget.id);
    const updated: CustomerNoteRecord = { ...rescheduleTarget, followUpDate: rescheduleDate, status: 'Open' };
    const next = exists
      ? customerNotes.map((n) => (n.id === rescheduleTarget.id ? updated : n))
      : [updated, ...customerNotes];
    onSaveCustomerNotes(next);
    setRescheduleTarget(null);
    setRescheduleDate('');
    onNotify?.('success', 'Follow-up date rescheduled.');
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
    onNotify?.('success', isBn ? 'অভ্যন্তরীণ মন্তব্য যোগ হয়েছে' : 'Internal comment added.');
  };

  const handleConfirmDeleteNote = () => {
    if (!deleteTargetId || !canEdit || !onSaveCustomerNotes) return;
    onSaveCustomerNotes(customerNotes.filter((n) => n.id !== deleteTargetId));
    setDeleteTargetId(null);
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

  const handleExportNotes = () => {
    const cols = [
      { key: 'title', label: 'Note Title' },
      { key: 'type', label: 'Type' },
      { key: 'priority', label: 'Priority' },
      { key: 'customer', label: 'Customer' },
      { key: 'phone', label: 'Phone' },
      { key: 'source', label: 'Source' },
      { key: 'status', label: 'Status' },
      { key: 'followUpDate', label: 'Follow-up Date' },
      { key: 'staff', label: 'Staff' },
      { key: 'note', label: 'Note' },
    ];
    const data = filtered.map((n) => ({
      title: n.title || '—',
      type: n.noteType || 'Internal',
      priority: n.priority || 'Normal',
      customer: n.customerName,
      phone: n.phone,
      source: n.source || 'Admin',
      status: n.status || 'Open',
      followUpDate: n.followUpDate || '—',
      staff: n.followUpStaff || n.createdBy || '—',
      note: n.note,
    }));
    exportRowsToCsv(`alvina-customer-notes-${todayStr}.csv`, cols, data);
    onNotify?.('success', 'Customer notes exported.');
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers & CRM / Notes
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'কাস্টমার নোট ও ফলো-আপ' : 'Customer Notes & Follow-ups'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'কাস্টমার অ্যাকাউন্ট থেকে পাঠানো অনুরোধ, অভিযোগ এবং স্টাফের অভ্যন্তরীণ নোট ও ফলো-আপ'
              : 'Synced website requests/complaints & private staff notes — internal comments stay strictly Admin-only'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportNotes}
          className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer self-start transition-colors"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        {[
          { label: 'Total Notes', val: summary.totalNotes },
          { label: 'Important / Pinned', val: summary.importantNotes, tone: 'text-[#831843]' },
          { label: 'Pending Follow-ups', val: summary.pendingFollowUps, tone: 'text-amber-600' },
          { label: 'Completed Follow-ups', val: summary.completedFollowUps, tone: 'text-emerald-600' },
        ].map((k) => (
          <div key={k.label} className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase">{k.label}</div>
            <div className={`text-lg font-bold font-mono mt-0.5 ${k.tone || 'text-[var(--admin-text)]'}`}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Sub-view Tabs with Deep Contrast */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[var(--admin-surface)] p-1.5 rounded-2xl border border-[var(--admin-border)] text-xs w-fit">
        {(
          [
            { id: 'all', labelEn: `All Notes (${summary.totalNotes})`, labelBn: `সকল নোটস (${summary.totalNotes})` },
            {
              id: 'followups',
              labelEn: `Follow-ups (${summary.pendingFollowUps + summary.completedFollowUps})`,
              labelBn: `ফলো-আপ (${summary.pendingFollowUps + summary.completedFollowUps})`,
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
            className={`px-3.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
              activeTab === tab.id ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
            }`}
          >
            {isBn ? tab.labelBn : tab.labelEn}
          </button>
        ))}
      </div>

      {/* Follow-up Breakdown Bar when Follow-ups tab is active */}
      {activeTab === 'followups' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          {[
            { label: 'Today Follow-ups', val: summary.todayFollowUps, tone: 'text-[#831843]' },
            { label: 'Upcoming Follow-ups', val: summary.upcomingFollowUps, tone: 'text-sky-600' },
            { label: 'Overdue Follow-ups', val: summary.overdueFollowUps, tone: 'text-rose-600' },
            { label: 'Completed', val: summary.completedFollowUps, tone: 'text-emerald-600' },
          ].map((k) => (
            <div key={k.label} className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase">{k.label}</div>
              <div className={`text-base font-bold font-mono mt-0.5 ${k.tone}`}>{k.val}</div>
            </div>
          ))}
        </div>
      )}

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
              value={noteType}
              onChange={(e) => setNoteType(e.target.value as any)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="Internal">Type: Internal</option>
              <option value="Support">Type: Support</option>
              <option value="Order">Type: Order</option>
              <option value="Follow-up">Type: Follow-up</option>
              <option value="Important">Type: Important</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as any)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="Low">Priority: Low</option>
              <option value="Normal">Priority: Normal</option>
              <option value="High">Priority: High</option>
              <option value="Urgent">Priority: Urgent</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note Title"
              className="sm:col-span-3 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as any)}
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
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
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="">Follow-up Staff</option>
              {staff.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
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
              className="sm:col-span-3 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Tags (comma separated)"
              className="sm:col-span-3 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              required
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Note / Request / Follow-up instructions *"
              className="sm:col-span-7 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <button
              type="submit"
              className="sm:col-span-2 px-4 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold cursor-pointer"
            >
              {editingId ? 'Update Note' : 'Save Note'}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {NOTE_TYPES.map((nt) => (
            <button
              key={nt}
              type="button"
              onClick={() => setNoteTypeFilter(nt)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer transition-all ${
                noteTypeFilter === nt ? DEEP_ACTIVE_BTN : INACTIVE_BTN
              }`}
            >
              {nt}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, title, phone, invoice, note..."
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

        <CrmDateRangeBar
          preset={datePreset}
          onPresetChange={setDatePreset}
          fromDate={dateFrom}
          toDate={dateTo}
          onFromDateChange={setDateFrom}
          onToDateChange={setDateTo}
          onReset={() => {
            setSearch('');
            setNoteTypeFilter('All');
            setSourceFilter('All');
            setStatusFilter('All');
            setStaffFilter('All');
            setDatePreset('all');
            setDateFrom('');
            setDateTo('');
          }}
          isBn={isBn}
        />
      </div>

      {/* Notes Cards */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
            No customer notes match the current filters.
          </div>
        ) : (
          filtered.map((n) => {
            const isResolved = n.status === 'Resolved';
            const isFromWeb = n.source === 'Website' || (n.source || '').startsWith('Customer');
            return (
              <div
                key={n.id}
                className={`p-4 rounded-2xl border space-y-2.5 text-xs ${
                  n.isPinned ? 'bg-[#FDF2F8]/50 border-[#831843]/40' : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'
                }`}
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
                    {n.title && <span className="font-bold text-[#831843]">· {n.title}</span>}
                    <span className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] font-bold">
                      {n.noteType || 'Internal'} · {n.priority || 'Normal'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 ${
                        isFromWeb
                          ? 'bg-[#831843] text-white border-[#831843]'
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

                  <div className="flex flex-wrap items-center gap-1.5">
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
                    <button
                      type="button"
                      onClick={() => setViewNote(n)}
                      className="px-2 py-1 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Eye className="w-3 h-3" /> View
                    </button>
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleTogglePin(n)}
                          className={`px-2 py-1 rounded-lg border flex items-center gap-1 cursor-pointer transition-all ${
                            n.isPinned ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                          }`}
                        >
                          <Pin className="w-3 h-3" />
                          <span>{n.isPinned ? 'Pinned' : 'Pin'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveToggle(n)}
                          className={`px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1 cursor-pointer ${
                            isResolved ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{isResolved ? 'Reopen' : 'Resolve'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleTarget(n);
                            setRescheduleDate(n.followUpDate || todayStr);
                          }}
                          title="Reschedule Follow-up"
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer transition-colors"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                        </button>
                        {!n.id.startsWith('wf-') && !n.id.startsWith('wm-') && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(n.id);
                                setCustName(n.customerName);
                                setPhone(n.phone);
                                setTitle(n.title || '');
                                setNoteType(n.noteType || 'Internal');
                                setPriority(n.priority || 'Normal');
                                setSource(n.source || 'Admin');
                                setFollowUpDate(n.followUpDate || '');
                                setFollowUpStaff(n.followUpStaff || '');
                                setInvoiceId(n.invoiceId || '');
                                setTagsText((n.tags || []).join(', '));
                                setNoteBody(n.note);
                              }}
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTargetId(n.id)}
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-500 hover:bg-rose-600 hover:text-white cursor-pointer transition-colors"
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
                      <Lock className="w-3 h-3 text-[#831843]" />
                      Internal Staff Comments (Admin-Only — Never Exposed on Website)
                    </span>
                    <span className="font-mono">{(n.internalComments || []).length}</span>
                  </div>
                  {(n.internalComments || []).map((c) => (
                    <div key={c.id} className="text-[11px] border-l-2 border-[#831843] pl-2.5 py-0.5">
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
                        className="px-3 py-1.5 rounded-lg bg-[#831843] text-white font-bold flex items-center gap-1 cursor-pointer"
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

      {/* View Note Detail Modal */}
      {viewNote && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setViewNote(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">{viewNote.title || 'Customer Note Details'}</h3>
              <button type="button" onClick={() => setViewNote(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1.5 p-3 rounded-xl bg-[var(--admin-surface-alt)]">
              <div><span className="font-bold">Customer:</span> {viewNote.customerName} ({viewNote.phone})</div>
              <div><span className="font-bold">Type / Priority:</span> {viewNote.noteType || 'Internal'} · {viewNote.priority || 'Normal'}</div>
              <div><span className="font-bold">Status:</span> {viewNote.status || 'Open'} {viewNote.followUpDate ? `· Follow-up: ${viewNote.followUpDate}` : ''}</div>
              <div><span className="font-bold">Staff:</span> {viewNote.followUpStaff || viewNote.createdBy || 'Admin'}</div>
              <p className="pt-1 border-t border-[var(--admin-border)]">{viewNote.note}</p>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Follow-up Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setRescheduleTarget(null)}>
          <form onSubmit={handleSaveReschedule} onClick={(e) => e.stopPropagation()} className="w-full max-w-xs bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2">
              <h3 className="font-bold text-sm">Reschedule Follow-up</h3>
              <button type="button" onClick={() => setRescheduleTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input
              required
              type="date"
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRescheduleTarget(null)} className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#831843] text-white font-bold cursor-pointer">Save Date</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmActionModal
        open={Boolean(deleteTargetId)}
        title="Delete Customer Note?"
        description="Delete this internal customer note? Website customer accounts and orders are unaffected."
        confirmLabel="Delete Note"
        tone="danger"
        onConfirm={handleConfirmDeleteNote}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
