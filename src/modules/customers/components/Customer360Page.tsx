import React, { useMemo, useState } from 'react';
import {
  BeautyBooking,
  BusinessCategoryScope,
  CrmCustomer,
  CustomerActivityEvent,
  CustomerGroupRecord,
  CustomerNoteRecord,
  CustomerReview,
  CustomerRiskLogEntry,
  CustomerSegmentRecord,
  CustomerStatus,
  ExchangeRecord,
  GuestCartSession,
  Language,
  Order,
  Product,
  ReturnRefund,
  WebsiteCustomerFeedback,
  WebsiteCustomerMessage,
} from '../../../types';
import {
  BUSINESS_CATEGORY_SCOPES,
  orderMatchesCategoryScope,
} from '../../../utils/businessCategory';
import {
  UnifiedCustomerRecord,
  buildCustomer360Timeline,
  evaluateSegmentCustomers,
  normalizeBdPhone,
} from '../utils/crmUtils';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  User,
  Phone,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Package,
  ShoppingBag,
  StickyNote,
  Users,
  Layers,
  Globe,
  Truck,
  Star,
  Plus,
  Ban,
  CheckCircle2,
  Search,
  ShoppingCart,
  Clock,
  Info,
  X,
} from 'lucide-react';

interface Customer360PageProps {
  unifiedCustomers: UnifiedCustomerRecord[];
  crmCustomers: CrmCustomer[];
  customerGroups: CustomerGroupRecord[];
  customerSegments: CustomerSegmentRecord[];
  customerNotes: CustomerNoteRecord[];
  customerReviews: CustomerReview[];
  guestCartSessions: GuestCartSession[];
  exchanges?: ExchangeRecord[];
  returns?: ReturnRefund[];
  riskLogs?: CustomerRiskLogEntry[];
  websiteCustomerFeedback?: WebsiteCustomerFeedback[];
  websiteCustomerMessages?: WebsiteCustomerMessage[];
  products?: Product[];
  beautyBookings?: BeautyBooking[];
  selectedPhone: string | null;
  onSelectPhone: (phone: string) => void;
  onSaveCustomers?: (next: CrmCustomer[]) => void;
  onSaveCustomerGroups?: (next: CustomerGroupRecord[]) => void;
  onSaveCustomerNotes?: (next: CustomerNoteRecord[]) => void;
  onSaveCustomerRiskLogs?: (next: CustomerRiskLogEntry[]) => void;
  onOpenPurchaseHistory: (phone: string) => void;
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  userRole: string;
  userName: string;
  staffGrantedPermissions?: string[];
  lang: Language;
}

const STATUS_COLORS: Record<CustomerStatus, string> = {
  Active: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  New: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30',
  Returning: 'bg-[#FDF2F8] text-[#831843] border-[#F9A8D4]',
  VIP: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
  Inactive: 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)]',
  Blocked: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30',
};

const RISK_COLORS: Record<'Low' | 'Medium' | 'High' | 'Critical', string> = {
  Low: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  Medium: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
  High: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/30',
  Critical: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30',
};

export const Customer360Page: React.FC<Customer360PageProps> = ({
  unifiedCustomers,
  crmCustomers,
  customerGroups,
  customerSegments,
  customerNotes,
  customerReviews,
  guestCartSessions,
  exchanges = [],
  returns = [],
  riskLogs = [],
  websiteCustomerFeedback = [],
  websiteCustomerMessages = [],
  products = [],
  beautyBookings = [],
  selectedPhone,
  onSelectPhone,
  onSaveCustomers,
  onSaveCustomerGroups,
  onSaveCustomerNotes,
  onSaveCustomerRiskLogs,
  onOpenPurchaseHistory,
  onNavigate,
  onNotify,
  userRole,
  userName,
  staffGrantedPermissions,
  lang,
}) => {
  const isBn = lang === 'bn';
  const canEditCustomer = permissionService.hasPermission(userRole, 'customers.edit', staffGrantedPermissions);
  const canCreateNote = permissionService.hasPermission(userRole, 'customer_notes.create', staffGrantedPermissions);
  const canManageGroups = permissionService.hasPermission(userRole, 'customer_groups.manage', staffGrantedPermissions);
  const canManageFraud = permissionService.hasPermission(userRole, 'customer_fraud.manage', staffGrantedPermissions);

  const [switcherQuery, setSwitcherQuery] = useState('');
  const [divisionScope, setDivisionScope] = useState<BusinessCategoryScope>('All');
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'payments' | 'returns' | 'reviews' | 'notes' | 'activity'>('overview');
  const [timelineFilter, setTimelineFilter] = useState<'all' | CustomerActivityEvent['type']>('all');

  // Inline Action Modals
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSource, setNoteSource] = useState<'Admin' | 'Staff'>('Admin');
  const [noteFollowUp, setNoteFollowUp] = useState('');

  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusDraft, setStatusDraft] = useState<CustomerStatus>('Active');
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [blockReason, setBlockReason] = useState('');

  const activeCustomers = useMemo(() => unifiedCustomers.filter((c) => !c.isArchived), [unifiedCustomers]);

  const selectedCustomer = useMemo(() => {
    if (selectedPhone) {
      const norm = normalizeBdPhone(selectedPhone);
      const found = unifiedCustomers.find((c) => c.normalizedPhone === norm || c.phone === selectedPhone);
      if (found) return found;
    }
    return activeCustomers[0] || unifiedCustomers[0] || null;
  }, [selectedPhone, unifiedCustomers, activeCustomers]);

  const switcherResults = useMemo(() => {
    const q = switcherQuery.trim().toLowerCase();
    if (!q) return activeCustomers.slice(0, 8);
    return unifiedCustomers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          c.normalizedPhone.includes(q) ||
          c.customerCode.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [switcherQuery, activeCustomers, unifiedCustomers]);

  const matchedSegments = useMemo(() => {
    if (!selectedCustomer) return [];
    return customerSegments.filter((seg) =>
      evaluateSegmentCustomers(seg, [selectedCustomer]).length > 0
    );
  }, [selectedCustomer, customerSegments]);

  const timeline = useMemo(() => {
    if (!selectedCustomer) return [];
    return buildCustomer360Timeline({
      customer: selectedCustomer,
      notes: customerNotes,
      reviews: customerReviews,
      cartSessions: guestCartSessions,
      exchanges,
      returns,
      riskLogs,
      feedback: websiteCustomerFeedback,
      messages: websiteCustomerMessages,
    });
  }, [
    selectedCustomer,
    customerNotes,
    customerReviews,
    guestCartSessions,
    exchanges,
    returns,
    riskLogs,
    websiteCustomerFeedback,
    websiteCustomerMessages,
  ]);

  const filteredTimeline = useMemo(() => {
    if (timelineFilter === 'all') return timeline;
    return timeline.filter((ev) => ev.type === timelineFilter);
  }, [timeline, timelineFilter]);

  const customerBookings = useMemo(() => {
    if (!selectedCustomer) return [];
    return beautyBookings.filter(
      (b) => normalizeBdPhone(b.customerPhone) === selectedCustomer.normalizedPhone
    );
  }, [selectedCustomer, beautyBookings]);

  const scopedOrders = useMemo(() => {
    if (!selectedCustomer) return [];
    if (divisionScope === 'All') return selectedCustomer.customerOrders;
    return selectedCustomer.customerOrders.filter((o) =>
      orderMatchesCategoryScope(o, products, divisionScope)
    );
  }, [selectedCustomer, divisionScope, products]);

  const topProducts = useMemo(() => {
    if (!selectedCustomer) return [];
    const map = new Map<string, { name: string; sku?: string; image?: string; qty: number; spend: number }>();
    scopedOrders
      .filter((o) => !['Cancelled', 'Delivery Cancel', 'Lost'].includes(o.status))
      .forEach((o: Order) => {
        (o.items || []).forEach((it) => {
          const prev = map.get(it.name) || { name: it.name, sku: it.sku, image: it.image, qty: 0, spend: 0 };
          prev.qty += Number(it.qty || 1);
          prev.spend += Number(it.price || 0) * Number(it.qty || 1);
          map.set(it.name, prev);
        });
      });
    return Array.from(map.values()).sort((a, b) => b.spend - a.spend).slice(0, 6);
  }, [selectedCustomer, scopedOrders]);

  const codOrdersCount = useMemo(() => {
    return scopedOrders.filter((o) =>
      (o.paymentMethod || '').toLowerCase().includes('cash')
    ).length;
  }, [scopedOrders]);

  const customerCartSessions = useMemo(() => {
    if (!selectedCustomer) return [];
    return guestCartSessions.filter(
      (s) =>
        normalizeBdPhone(s.customerPhone) === selectedCustomer.normalizedPhone ||
        (selectedCustomer.webAccount && s.customerId === selectedCustomer.webAccount.id)
    );
  }, [selectedCustomer, guestCartSessions]);

  const customerReturnsList = useMemo(() => {
    if (!selectedCustomer) return [];
    return returns.filter(
      (r) =>
        normalizeBdPhone(r.phone) === selectedCustomer.normalizedPhone ||
        scopedOrders.some((o) => Number(o.id) === Number(r.orderId))
    );
  }, [selectedCustomer, returns, scopedOrders]);

  const customerExchangesList = useMemo(() => {
    if (!selectedCustomer) return [];
    return exchanges.filter(
      (ex) =>
        normalizeBdPhone(ex.phone) === selectedCustomer.normalizedPhone ||
        scopedOrders.some((o) => Number(o.id) === Number(ex.originalOrderId || ex.orderId))
    );
  }, [selectedCustomer, exchanges, scopedOrders]);

  const customerReviewsList = useMemo(() => {
    if (!selectedCustomer) return [];
    return customerReviews.filter(
      (rev) => normalizeBdPhone(rev.customerPhone) === selectedCustomer.normalizedPhone
    );
  }, [selectedCustomer, customerReviews]);

  const customerFeedbackList = useMemo(() => {
    if (!selectedCustomer) return [];
    return websiteCustomerFeedback.filter(
      (fb) => normalizeBdPhone(fb.customerPhone) === selectedCustomer.normalizedPhone
    );
  }, [selectedCustomer, websiteCustomerFeedback]);

  const customerNotesList = useMemo(() => {
    if (!selectedCustomer) return [];
    return customerNotes.filter(
      (n) => normalizeBdPhone(n.phone) === selectedCustomer.normalizedPhone
    );
  }, [selectedCustomer, customerNotes]);

  const paymentSummary = useMemo(() => {
    const validOrders = scopedOrders.filter((o) => !['Cancelled', 'Delivery Cancel', 'Lost'].includes(o.status));
    const totalBilled = validOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const totalAdvance = validOrders.reduce((s, o) => s + Number(o.advance || 0), 0);
    const totalDue = validOrders.reduce((s, o) => s + Number(o.due || 0), 0);
    const totalPaid = validOrders.reduce((s, o) => s + Math.max(0, Number(o.total || 0) - Number(o.due || 0)), 0);
    return { totalBilled, totalAdvance, totalDue, totalPaid };
  }, [scopedOrders]);

  const ensureCrmRecord = (cust: UnifiedCustomerRecord): CrmCustomer => {
    const existing = crmCustomers.find((c) => normalizeBdPhone(c.phone) === cust.normalizedPhone);
    if (existing) return existing;
    return {
      id: cust.id,
      customerCode: cust.customerCode,
      name: cust.name,
      phone: cust.normalizedPhone,
      email: cust.email,
      address: cust.address,
      district: cust.district,
      area: cust.area,
      totalOrders: cust.alvinaTotalOrders,
      deliveredCount: cust.alvinaDeliveredOrders,
      cancelledCount: cust.alvinaCancelledOrders,
      returnedCount: cust.alvinaReturnedOrders,
      totalSpent: cust.alvinaTotalSpent,
      fraudRiskScore: cust.risk.level === 'High' || cust.risk.level === 'Critical' ? 'High Risk / Fraud' : cust.risk.level === 'Medium' ? 'Moderate' : 'Safe',
      tags: cust.tags,
      groupIds: cust.groupIds,
      status: cust.status,
      source: cust.source,
      isBlacklisted: cust.isBlacklisted,
      registeredAt: cust.registeredAt,
      lastOrderDate: cust.lastOrderDate,
      notes: cust.notes,
    };
  };

  const upsertCrmRecord = (nextRec: CrmCustomer) => {
    if (!onSaveCustomers) return;
    const exists = crmCustomers.some((c) => c.id === nextRec.id || normalizeBdPhone(c.phone) === normalizeBdPhone(nextRec.phone));
    const next = exists
      ? crmCustomers.map((c) => (c.id === nextRec.id || normalizeBdPhone(c.phone) === normalizeBdPhone(nextRec.phone) ? nextRec : c))
      : [nextRec, ...crmCustomers];
    onSaveCustomers(next);
  };

  const handleAddQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !onSaveCustomerNotes || !noteDraft.trim()) return;
    const nowIso = new Date().toISOString();
    const record: CustomerNoteRecord = {
      id: `note-${Date.now()}`,
      customerName: selectedCustomer.name,
      phone: selectedCustomer.normalizedPhone,
      customerDetails: selectedCustomer.address,
      date: nowIso.slice(0, 10),
      followUpDate: noteFollowUp || undefined,
      followUpStaff: userName,
      note: noteDraft.trim(),
      tags: ['Customer 360', noteSource],
      source: noteSource,
      status: 'Open',
      createdBy: userName,
      createdAt: nowIso,
    };
    onSaveCustomerNotes([record, ...customerNotes]);
    setNoteDraft('');
    setNoteFollowUp('');
    setNoteModalOpen(false);
    onNotify?.('success', isBn ? 'নোট সংরক্ষিত হয়েছে' : 'Note added to Customer 360 timeline.');
  };

  const handleToggleGroup = (groupId: string) => {
    if (!selectedCustomer || !onSaveCustomerGroups || !canManageGroups) return;
    const norm = selectedCustomer.normalizedPhone;
    const targetGroup = customerGroups.find((g) => g.id === groupId);
    if (!targetGroup) return;
    const hasMember = (targetGroup.memberPhones || []).some((p) => normalizeBdPhone(p) === norm);
    const nextGroups = customerGroups.map((g) => {
      if (g.id !== groupId) return g;
      const filteredPhones = (g.memberPhones || []).filter((p) => normalizeBdPhone(p) !== norm);
      return {
        ...g,
        memberPhones: hasMember ? filteredPhones : [...filteredPhones, norm],
      };
    });
    onSaveCustomerGroups(nextGroups);

    if (onSaveCustomers) {
      const base = ensureCrmRecord(selectedCustomer);
      const curIds = base.groupIds || [];
      const nextIds = hasMember ? curIds.filter((id) => id !== groupId) : Array.from(new Set([...curIds, groupId]));
      upsertCrmRecord({ ...base, groupIds: nextIds, updatedAt: new Date().toISOString() });
    }
    onNotify?.('success', hasMember ? `Removed from ${targetGroup.name}` : `Added to ${targetGroup.name}`);
  };

  const handleSaveStatus = () => {
    if (!selectedCustomer || !onSaveCustomers || !canEditCustomer) return;
    const base = ensureCrmRecord(selectedCustomer);
    upsertCrmRecord({
      ...base,
      status: statusDraft,
      statusOverridden: true,
      isBlacklisted: statusDraft === 'Blocked' ? true : false,
      updatedAt: new Date().toISOString(),
    });
    setStatusModalOpen(false);
    onNotify?.('success', isBn ? 'কাস্টমার স্ট্যাটাস আপডেট হয়েছে' : `Customer status updated to ${statusDraft}.`);
  };

  const handleToggleBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !onSaveCustomers || !canManageFraud) return;
    if (!blockReason.trim()) {
      onNotify?.('error', isBn ? 'কারণ উল্লেখ করুন' : 'Please enter a reason for blocking/unblocking.');
      return;
    }
    const base = ensureCrmRecord(selectedCustomer);
    const willBlock = !selectedCustomer.isBlacklisted;
    const nowIso = new Date().toISOString();
    upsertCrmRecord({
      ...base,
      isBlacklisted: willBlock,
      status: willBlock ? 'Blocked' : 'Active',
      statusOverridden: true,
      fraudRiskScore: willBlock ? 'High Risk / Fraud' : 'Safe',
      riskReviewedBy: userName,
      riskReviewedAt: nowIso,
      riskReviewNote: blockReason.trim(),
      updatedAt: nowIso,
    });
    if (onSaveCustomerRiskLogs) {
      const logEntry: CustomerRiskLogEntry = {
        id: `rlog-${Date.now()}`,
        customerPhone: selectedCustomer.normalizedPhone,
        customerName: selectedCustomer.name,
        previousLevel: selectedCustomer.risk.level,
        newLevel: willBlock ? 'Critical' : 'Low',
        previousRisk: selectedCustomer.risk.level,
        newRisk: willBlock ? 'Critical' : 'Low',
        action: willBlock ? 'Blocked' : 'Unblocked',
        reason: blockReason.trim(),
        reviewedBy: userName,
        reviewedAt: nowIso,
        performedBy: userName,
        timestamp: nowIso,
      };
      onSaveCustomerRiskLogs([logEntry, ...riskLogs]);
    }
    setBlockReason('');
    setBlockModalOpen(false);
    onNotify?.('warning', willBlock ? `${selectedCustomer.name} blocked.` : `${selectedCustomer.name} unblocked.`);
  };

  if (!selectedCustomer) {
    return (
      <div className="bg-[var(--admin-surface)] p-10 rounded-2xl border border-[var(--admin-border)] text-center space-y-2">
        <User className="w-8 h-8 mx-auto text-[#EC4899]" />
        <h3 className="font-bold text-[var(--admin-text)]">No Customers Found</h3>
        <p className="text-xs text-[var(--admin-text-muted)]">
          Add or import a customer in All Customers to inspect their 360 profile.
        </p>
      </div>
    );
  }

  const averageOrderFreqDays =
    selectedCustomer.alvinaTotalOrders >= 2 && selectedCustomer.lastOrderDate
      ? Math.max(
          1,
          Math.round(
            Math.max(1, (Date.parse(selectedCustomer.lastOrderDate) - Date.parse(selectedCustomer.registeredAt)) / 86400000) /
              Math.max(1, selectedCustomer.alvinaTotalOrders - 1)
          )
        )
      : null;

  return (
    <div className="space-y-4">
      {/* Header + Customer Switcher */}
      <div className="bg-[var(--admin-surface)] p-4 sm:p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers & CRM / Customer 360
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <User className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'কাস্টমার ৩৬০° প্রোফাইল' : 'Customer 360 Profiles'}</span>
          </h2>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {BUSINESS_CATEGORY_SCOPES.map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setDivisionScope(sc)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  divisionScope === sc
                    ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                    : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                }`}
              >
                {sc}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-96">
          <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={switcherQuery}
            onChange={(e) => setSwitcherQuery(e.target.value)}
            placeholder={isBn ? 'নাম, মোবাইল বা আইডি দিয়ে কাস্টমার খুঁজুন...' : 'Switch customer by name, mobile, or ID...'}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
          />
          {switcherQuery.trim() && (
            <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl shadow-lg max-h-60 overflow-y-auto divide-y divide-[var(--admin-border)] text-xs">
              {switcherResults.length === 0 ? (
                <div className="p-3 text-[var(--admin-text-muted)]">No matching customers</div>
              ) : (
                switcherResults.map((c) => (
                  <button
                    key={c.normalizedPhone}
                    type="button"
                    onClick={() => {
                      onSelectPhone(c.normalizedPhone);
                      setSwitcherQuery('');
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-[#FDF2F8] hover:text-[#831843] flex items-center justify-between cursor-pointer"
                  >
                    <div>
                      <div className="font-bold">{c.name}</div>
                      <div className="text-[10px] font-mono opacity-75">
                        {c.customerCode} · {c.phone}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono font-bold">৳{c.alvinaTotalSpent.toLocaleString()}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Identity Hero & Quick Actions */}
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            {selectedCustomer.webAccount?.avatarUrl ? (
              <img
                src={selectedCustomer.webAccount.avatarUrl}
                alt={selectedCustomer.name}
                className="w-14 h-14 rounded-2xl object-cover border border-[#F9A8D4]"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] flex items-center justify-center text-xl font-bold shrink-0">
                {selectedCustomer.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold text-[var(--admin-text)]">{selectedCustomer.name}</h3>
                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${STATUS_COLORS[selectedCustomer.status]}`}>
                  {selectedCustomer.status}
                </span>
                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${RISK_COLORS[selectedCustomer.risk.level]}`}>
                  {selectedCustomer.risk.level} Risk ({selectedCustomer.risk.score}/100)
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {selectedCustomer.source}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--admin-text-muted)]">
                <span className="font-mono font-bold text-[#831843]">{selectedCustomer.customerCode}</span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <Phone className="w-3 h-3 text-[#EC4899]" />
                  {selectedCustomer.phone}
                </span>
                {selectedCustomer.email && <span>{selectedCustomer.email}</span>}
                <span>Registered: {(selectedCustomer.registeredAt || '').slice(0, 10)}</span>
                {selectedCustomer.webAccount?.lastActivityAt && (
                  <span>Last Web Active: {selectedCustomer.webAccount.lastActivityAt.slice(0, 16).replace('T', ' ')}</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {selectedCustomer.groupNames.map((g) => (
                  <span key={g} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[10px] font-bold">
                    <Users className="w-3 h-3" /> {g}
                  </span>
                ))}
                {matchedSegments.map((s) => (
                  <span key={s.id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] text-[10px] font-semibold">
                    <Layers className="w-3 h-3 text-[#EC4899]" /> {s.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('create_order')}
              className="px-3 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Create Order
            </button>
            {canCreateNote && (
              <button
                type="button"
                onClick={() => setNoteModalOpen(true)}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <StickyNote className="w-3.5 h-3.5" /> Add Note
              </button>
            )}
            {canManageGroups && (
              <button
                type="button"
                onClick={() => setGroupModalOpen(true)}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" /> Assign Group
              </button>
            )}
            {canEditCustomer && (
              <button
                type="button"
                onClick={() => {
                  setStatusDraft(selectedCustomer.status);
                  setStatusModalOpen(true);
                }}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold cursor-pointer"
              >
                Edit Status
              </button>
            )}
            {canManageFraud && (
              <button
                type="button"
                onClick={() => setBlockModalOpen(true)}
                className={`px-3 py-2 rounded-xl border font-bold flex items-center gap-1.5 cursor-pointer ${
                  selectedCustomer.isBlacklisted
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-700'
                }`}
              >
                {selectedCustomer.isBlacklisted ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                {selectedCustomer.isBlacklisted ? 'Unblock' : 'Block Customer'}
              </button>
            )}
          </div>
        </div>

        {/* ALVINA KPI Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {[
            { label: 'ALVINA Orders', val: selectedCustomer.alvinaTotalOrders },
            { label: 'Delivered', val: selectedCustomer.alvinaDeliveredOrders, tone: 'text-emerald-600' },
            { label: 'Cancelled', val: selectedCustomer.alvinaCancelledOrders, tone: 'text-rose-600' },
            { label: 'Pending', val: selectedCustomer.alvinaPendingOrders },
            { label: 'ALVINA Total Spend', val: `৳${selectedCustomer.alvinaTotalSpent.toLocaleString()}`, tone: 'text-[#831843]' },
            { label: 'Avg Order Value', val: `৳${selectedCustomer.alvinaAverageOrderValue.toLocaleString()}` },
            { label: 'Order Frequency', val: averageOrderFreqDays ? `Every ${averageOrderFreqDays}d` : '—' },
          ].map((k) => (
            <div key={k.label} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase">{k.label}</div>
              <div className={`text-base font-bold font-mono tabular-nums mt-0.5 ${k.tone || 'text-[var(--admin-text)]'}`}>
                {k.val}
              </div>
            </div>
          ))}
        </div>

        {/* Strictly Isolated Imported External History Card */}
        {(selectedCustomer.externalOrdersCount > 0 || selectedCustomer.externalTotalSpent > 0) && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-amber-800 dark:text-amber-300">
                  Imported External Historical Summary (Excluded from ALVINA Sales, CLV &amp; VIP Totals)
                </div>
                <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                  External Orders: <span className="font-mono font-bold">{selectedCustomer.externalOrdersCount}</span> · External Spend:{' '}
                  <span className="font-mono font-bold">৳{selectedCustomer.externalTotalSpent.toLocaleString()}</span>
                  {selectedCustomer.externalLastOrderDate ? ` · Last External Order: ${selectedCustomer.externalLastOrderDate}` : ''}
                  {selectedCustomer.externalNotes ? ` · ${selectedCustomer.externalNotes}` : ''}
                </div>
              </div>
            </div>
            {selectedCustomer.importBatchId && (
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                Batch {selectedCustomer.importBatchId}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Customer 360 Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[var(--admin-surface)] p-1.5 rounded-2xl border border-[var(--admin-border)] text-xs">
        {(
          [
            { id: 'overview', label: isBn ? 'কাস্টমার ওভারভিউ' : 'Customer Overview' },
            { id: 'orders', label: `${isBn ? 'অর্ডারসমূহ' : 'Orders'} (${scopedOrders.length + customerBookings.length})` },
            { id: 'payments', label: `${isBn ? 'পেমেন্টস' : 'Payments'} (${scopedOrders.length})` },
            { id: 'returns', label: `${isBn ? 'রিটার্ন ও রিফান্ড' : 'Returns & Refunds'} (${customerReturnsList.length + customerExchangesList.length})` },
            { id: 'reviews', label: `${isBn ? 'রিভিউ' : 'Reviews'} (${customerReviewsList.length + customerFeedbackList.length})` },
            { id: 'notes', label: `${isBn ? 'নোটস' : 'Notes'} (${customerNotesList.length})` },
            { id: 'activity', label: `${isBn ? 'অ্যাক্টিভিটি' : 'Activity'} (${timeline.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 rounded-xl font-semibold border transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[#FDF2F8]/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        {/* Contact & Saved Addresses */}
        <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#EC4899]" />
            <span>Contact &amp; Saved Addresses</span>
          </div>
          <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
            <div className="text-[10px] font-bold uppercase text-[#831843]">Primary Delivery Address</div>
            <div className="font-medium text-[var(--admin-text)]">{selectedCustomer.address}</div>
            {(selectedCustomer.district || selectedCustomer.area) && (
              <div className="text-[11px] text-[var(--admin-text-muted)]">
                {[selectedCustomer.area, selectedCustomer.district].filter(Boolean).join(', ')}
              </div>
            )}
            {selectedCustomer.birthday && (
              <div className="text-[11px] text-[var(--admin-text-muted)]">Birthday: {selectedCustomer.birthday}</div>
            )}
          </div>
          {selectedCustomer.webAccount?.savedAddresses?.length ? (
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase text-[var(--admin-text-muted)]">Website Saved Addresses</div>
              {selectedCustomer.webAccount.savedAddresses.map((addr) => (
                <div key={addr.id} className="p-2.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]">
                  <div className="font-bold">
                    {addr.label} {addr.isDefault && <span className="text-[#EC4899]">(Default)</span>}
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)]">{addr.address}</div>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* Delivery Performance & Website Engagement */}
        <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#EC4899]" />
            <span>Delivery Performance &amp; Web Engagement</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10px] text-[var(--admin-text-muted)]">Success Rate</div>
              <div className="text-base font-bold font-mono text-emerald-600">{selectedCustomer.risk.deliverySuccessRate}%</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10px] text-[var(--admin-text-muted)]">Failed / Returned</div>
              <div className="text-base font-bold font-mono text-rose-600">
                {selectedCustomer.risk.failedDeliveries + selectedCustomer.alvinaReturnedOrders}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10px] text-[var(--admin-text-muted)]">COD Orders</div>
              <div className="text-base font-bold font-mono">{codOrdersCount}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10px] text-[var(--admin-text-muted)]">Web Account / Wishlist</div>
              <div className="text-sm font-bold">
                {selectedCustomer.webAccount
                  ? `Registered (${selectedCustomer.webAccount.wishlistProductIds?.length ?? 0} ★)`
                  : 'Guest / Offline'}
              </div>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[10px] font-bold uppercase text-[var(--admin-text-muted)] mb-1 flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 text-[#EC4899]" /> Risk Drivers
            </div>
            <ul className="space-y-0.5 text-[11px] text-[var(--admin-text)]">
              {selectedCustomer.risk.drivers.map((d, idx) => (
                <li key={idx}>• {d}</li>
              ))}
            </ul>
          </div>
          {customerCartSessions.length > 0 && (
            <div className="p-2.5 rounded-xl bg-[#FDF2F8]/60 border border-[#F9A8D4] text-[#831843] text-[11px] flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-bold">
                <ShoppingCart className="w-3.5 h-3.5" /> Storefront Cart Sessions
              </span>
              <span className="font-mono font-bold">{customerCartSessions.length}</span>
            </div>
          )}
        </div>

        {/* Favorite Categories & Top Purchased Products */}
        <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
              <Package className="w-4 h-4 text-[#EC4899]" />
              <span>Top Purchased Items</span>
            </div>
            <button
              type="button"
              onClick={() => onOpenPurchaseHistory(selectedCustomer.normalizedPhone)}
              className="text-[11px] font-bold text-[#831843] hover:underline cursor-pointer"
            >
              All Orders →
            </button>
          </div>
          {selectedCustomer.purchasedCategories.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {selectedCustomer.purchasedCategories.map((cat) => (
                <span key={cat} className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] font-semibold">
                  {cat}
                </span>
              ))}
            </div>
          )}
          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {divisionScope === 'Beauty Parlour' ? (
              customerBookings.length === 0 ? (
                <div className="py-6 text-center text-[var(--admin-text-muted)]">No Beauty Parlour bookings yet.</div>
              ) : (
                customerBookings.map((bk) => (
                  <div key={bk.id} className="p-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold truncate">{bk.bookingNumber} · {bk.date}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)] truncate">
                        {bk.serviceSnapshots.map((s) => s.nameEn).join(', ') || bk.packageNameEn || 'Salon Booking'}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-[#831843] shrink-0">
                      ৳{Number(bk.totalAmount || 0).toLocaleString()} ({bk.status})
                    </span>
                  </div>
                ))
              )
            ) : topProducts.length === 0 ? (
              <div className="py-6 text-center text-[var(--admin-text-muted)]">No ALVINA product purchases yet.</div>
            ) : (
              topProducts.map((tp) => (
                <div key={tp.name} className="p-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {tp.image && <img src={tp.image} alt="" className="w-7 h-7 rounded-lg object-cover shrink-0" />}
                    <span className="font-semibold truncate">{tp.name}</span>
                  </div>
                  <span className="font-mono font-bold text-[#831843] shrink-0">
                    ×{tp.qty} · ৳{tp.spend.toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
          {divisionScope === 'All' && customerBookings.length > 0 && (
            <div className="p-2 rounded-xl bg-[#FDF2F8]/60 border border-[#F9A8D4] text-[#831843] text-[11px] flex items-center justify-between">
              <span className="font-bold">Beauty Parlour Bookings</span>
              <span className="font-mono font-bold">{customerBookings.length}</span>
            </div>
          )}
        </div>
      </div>
      )}

      {/* Orders Tab */}
      {activeTab === 'orders' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center justify-between">
            <div className="font-bold text-sm text-[var(--admin-text)]">
              Customer Orders ({scopedOrders.length})
            </div>
            <button
              type="button"
              onClick={() => onOpenPurchaseHistory(selectedCustomer.normalizedPhone)}
              className="text-[11px] font-bold text-[#831843] hover:underline cursor-pointer"
            >
              Open Full Purchase History →
            </button>
          </div>
          {scopedOrders.length === 0 && customerBookings.length === 0 ? (
            <div className="p-10 text-center text-[var(--admin-text-muted)]">No orders recorded for this customer yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">Order ID</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Source</th>
                    <th className="p-3">Items</th>
                    <th className="p-3 text-right">Total</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {scopedOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#FDF2F8]/40">
                      <td className="p-3 font-mono font-bold text-[#831843]">{o.invoiceNo || o.orderNumber || `#${o.id}`}</td>
                      <td className="p-3 font-mono">{(o.date || '').slice(0, 10)}</td>
                      <td className="p-3">{o.source || 'Admin Order'}</td>
                      <td className="p-3 max-w-xs truncate">{(o.items || []).map((i) => `${i.name} ×${i.qty}`).join(', ')}</td>
                      <td className="p-3 text-right font-mono font-bold">৳{Number(o.total || 0).toLocaleString()}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[10px] font-bold">
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Payments Tab */}
      {activeTab === 'payments' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total Billed', val: `৳${paymentSummary.totalBilled.toLocaleString()}`, tone: 'text-[var(--admin-text)]' },
              { label: 'Paid / Settled', val: `৳${paymentSummary.totalPaid.toLocaleString()}`, tone: 'text-emerald-600' },
              { label: 'Advance Collected', val: `৳${paymentSummary.totalAdvance.toLocaleString()}`, tone: 'text-[#831843]' },
              { label: 'Due / COD Pending', val: `৳${paymentSummary.totalDue.toLocaleString()}`, tone: 'text-amber-600' },
            ].map((k) => (
              <div key={k.label} className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase">{k.label}</div>
                <div className={`text-lg font-bold font-mono tabular-nums mt-1 ${k.tone}`}>{k.val}</div>
              </div>
            ))}
          </div>
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">Order / Ref</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Method</th>
                    <th className="p-3 text-right">Total</th>
                    <th className="p-3 text-right">Advance</th>
                    <th className="p-3 text-right">Due</th>
                    <th className="p-3">Payment Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {scopedOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">No payment transactions recorded.</td>
                    </tr>
                  ) : (
                    scopedOrders.map((o) => {
                      const payStatus = Number(o.due || 0) <= 0 ? 'Paid' : Number(o.advance || 0) > 0 ? 'Partial' : 'COD Pending';
                      return (
                        <tr key={o.id} className="hover:bg-[#FDF2F8]/40">
                          <td className="p-3 font-mono font-bold">{o.invoiceNo || o.orderNumber || `#${o.id}`}</td>
                          <td className="p-3 font-mono">{(o.date || '').slice(0, 10)}</td>
                          <td className="p-3">{o.paymentMethod || 'Cash on Delivery'}</td>
                          <td className="p-3 text-right font-mono font-bold">৳{Number(o.total || 0).toLocaleString()}</td>
                          <td className="p-3 text-right font-mono text-emerald-600">৳{Number(o.advance || 0).toLocaleString()}</td>
                          <td className="p-3 text-right font-mono text-amber-600">৳{Number(o.due || 0).toLocaleString()}</td>
                          <td className="p-3 font-bold">{payStatus}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Returns & Refunds Tab */}
      {activeTab === 'returns' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-4 space-y-4 text-xs">
          <div className="font-bold text-sm text-[var(--admin-text)]">
            Returns, Refunds &amp; Exchanges ({customerReturnsList.length + customerExchangesList.length})
          </div>
          {customerReturnsList.length === 0 && customerExchangesList.length === 0 ? (
            <div className="py-10 text-center text-[var(--admin-text-muted)]">
              No returns, refunds, or exchanges recorded for this customer.
            </div>
          ) : (
            <div className="space-y-2.5">
              {customerReturnsList.map((ret) => (
                <div key={ret.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[var(--admin-text)]">Return #{ret.id} · Order #{ret.orderId}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{ret.reason || 'Return requested'}</div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="font-bold text-[#831843]">৳{Number(ret.refundAmount || 0).toLocaleString()}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">{ret.status}</div>
                  </div>
                </div>
              ))}
              {customerExchangesList.map((ex) => (
                <div key={ex.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[var(--admin-text)]">Exchange {ex.exchangeNumber || `#${ex.id}`} · Order #{ex.originalOrderId || ex.orderId}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">
                      {ex.oldDress && ex.newDress ? `${ex.oldDress} → ${ex.newDress}` : 'Product exchange'}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[10px] font-bold">
                    {ex.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Reviews Tab */}
      {activeTab === 'reviews' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-4 space-y-3 text-xs">
          <div className="font-bold text-sm text-[var(--admin-text)]">
            Customer Reviews &amp; Storefront Feedback ({customerReviewsList.length + customerFeedbackList.length})
          </div>
          {customerReviewsList.length === 0 && customerFeedbackList.length === 0 ? (
            <div className="py-10 text-center text-[var(--admin-text-muted)]">No product reviews or feedback submitted yet.</div>
          ) : (
            <div className="space-y-2.5">
              {customerReviewsList.map((rev) => (
                <div key={rev.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--admin-text)]">{rev.productName} · {'★'.repeat(rev.rating)}</span>
                    <span className="px-2 py-0.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[10px] font-bold">
                      {rev.status}
                    </span>
                  </div>
                  <p className="text-[var(--admin-text-muted)]">{rev.comment}</p>
                </div>
              ))}
              {customerFeedbackList.map((fb) => (
                <div key={fb.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--admin-text)]">{fb.subject || 'Website Feedback'}</span>
                    <span className="text-[10px] font-mono text-[var(--admin-text-muted)]">{(fb.createdAt || '').slice(0, 10)}</span>
                  </div>
                  <p className="text-[var(--admin-text-muted)]">{fb.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Notes Tab */}
      {activeTab === 'notes' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-[var(--admin-text)]">
              Internal Notes &amp; Follow-ups ({customerNotesList.length})
            </div>
            {canCreateNote && (
              <button
                type="button"
                onClick={() => setNoteModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold flex items-center gap-1 cursor-pointer"
              >
                <StickyNote className="w-3.5 h-3.5" /> Add Note
              </button>
            )}
          </div>
          {customerNotesList.length === 0 ? (
            <div className="py-10 text-center text-[var(--admin-text-muted)]">No notes recorded for this customer yet.</div>
          ) : (
            <div className="space-y-2.5">
              {customerNotesList.map((n) => (
                <div key={n.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#831843]">{n.source || 'Admin'} · {n.status || 'Open'}</span>
                    <span className="text-[10px] font-mono text-[var(--admin-text-muted)]">{n.date} {n.createdBy ? `· ${n.createdBy}` : ''}</span>
                  </div>
                  <p className="text-[var(--admin-text)]">{n.note}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Unified Activity Timeline */}
      {activeTab === 'activity' && (
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
        <div className="p-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#EC4899]" />
            <span>Unified Customer Activity Timeline ({filteredTimeline.length})</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'order', label: 'Orders' },
                { id: 'note', label: 'Notes' },
                { id: 'review', label: 'Reviews' },
                { id: 'cart', label: 'Carts' },
                { id: 'exchange', label: 'Exchanges' },
                { id: 'return', label: 'Returns' },
                { id: 'risk', label: 'Fraud / Risk' },
                { id: 'feedback', label: 'Web Feedback' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTimelineFilter(t.id)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  timelineFilter === t.id
                    ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                    : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 divide-y divide-[var(--admin-border)] max-h-[460px] overflow-y-auto">
          {filteredTimeline.length === 0 ? (
            <div className="py-10 text-center text-[var(--admin-text-muted)]">
              No recorded activities match this filter.
            </div>
          ) : (
            filteredTimeline.map((ev) => (
              <div key={ev.id} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[10px] font-bold uppercase">
                      {ev.type}
                    </span>
                    <span className="font-bold text-[var(--admin-text)]">{ev.title}</span>
                  </div>
                  <p className="text-[var(--admin-text-muted)]">{ev.description}</p>
                </div>
                <div className="text-[10px] font-mono text-[var(--admin-text-muted)] shrink-0 sm:text-right">
                  <div>{(ev.timestamp || '').slice(0, 16).replace('T', ' ')}</div>
                  {ev.actor && <div>by {ev.actor}</div>}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      )}

      {/* Add Quick Note Modal */}
      {noteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setNoteModalOpen(false)}>
          <form
            onSubmit={handleAddQuickNote}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Add Internal Note — {selectedCustomer.name}</h3>
              <button type="button" onClick={() => setNoteModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={noteSource}
                onChange={(e) => setNoteSource(e.target.value as 'Admin' | 'Staff')}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="Admin">Admin Note</option>
                <option value="Staff">Staff Follow-up</option>
              </select>
              <input
                type="date"
                value={noteFollowUp}
                onChange={(e) => setNoteFollowUp(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
              />
            </div>
            <textarea
              required
              rows={3}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Write private follow-up or customer preference note..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setNoteModalOpen(false)} className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer">Save Note</button>
            </div>
          </form>
        </div>
      )}

      {/* Assign Groups Modal */}
      {groupModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setGroupModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Assign Customer Groups</h3>
              <button type="button" onClick={() => setGroupModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {customerGroups.map((g) => {
                const active = selectedCustomer.groupIds.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleToggleGroup(g.id)}
                    className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between cursor-pointer ${
                      active ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold' : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
                    }`}
                  >
                    <span>{g.name} ({g.discountPercent}% off)</span>
                    <span>{active ? 'Assigned' : 'Assign'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Edit Status Modal */}
      {statusModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setStatusModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xs bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2">
              <h3 className="font-bold text-sm">Update Customer Status</h3>
              <button type="button" onClick={() => setStatusModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <select
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value as CustomerStatus)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              {(['Active', 'New', 'Returning', 'VIP', 'Inactive', 'Blocked'] as CustomerStatus[]).map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStatusModalOpen(false)} className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="button" onClick={handleSaveStatus} className="px-4 py-1.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Block / Unblock Modal */}
      {blockModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setBlockModalOpen(false)}>
          <form onSubmit={handleToggleBlock} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2">
              <h3 className="font-bold text-sm">{selectedCustomer.isBlacklisted ? 'Unblock Customer' : 'Block Customer'}</h3>
              <button type="button" onClick={() => setBlockModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <textarea
              required
              rows={3}
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Audit reason (required)..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBlockModalOpen(false)} className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer">Confirm</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
