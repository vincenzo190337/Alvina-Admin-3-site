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
  CrmDatePreset,
  UnifiedCustomerRecord,
  buildCustomer360Timeline,
  evaluateSegmentCustomers,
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
  User,
  Phone,
  MapPin,
  ShieldAlert,
  Package,
  StickyNote,
  Users,
  Layers,
  Truck,
  Plus,
  Ban,
  CheckCircle2,
  Search,
  ShoppingCart,
  Clock,
  Info,
  X,
  Eye,
  Printer,
  Edit3,
  Pin,
  CreditCard,
  RotateCcw,
  Star,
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

const ORDER_STATUS_PILLS = [
  'All',
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Returned',
] as const;

const NOTE_TYPE_FILTERS = ['All', 'Internal', 'Support', 'Order', 'Follow-up', 'Important'] as const;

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
  const canEditNote = permissionService.hasPermission(userRole, 'customer_notes.edit', staffGrantedPermissions);
  const canManageGroups = permissionService.hasPermission(userRole, 'customer_groups.manage', staffGrantedPermissions);
  const canManageFraud = permissionService.hasPermission(userRole, 'customer_fraud.manage', staffGrantedPermissions);

  const [switcherQuery, setSwitcherQuery] = useState('');
  const [divisionScope, setDivisionScope] = useState<BusinessCategoryScope>('All');
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'payments' | 'returns' | 'reviews' | 'notes' | 'activity'>('overview');

  // Orders & Notes & Activity Filters
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [noteTypeFilter, setNoteTypeFilter] = useState<string>('All');
  const [timelineFilter, setTimelineFilter] = useState<'all' | CustomerActivityEvent['type']>('all');
  const [activityActorFilter, setActivityActorFilter] = useState<string>('All');
  const [activityPreset, setActivityPreset] = useState<CrmDatePreset>('all');
  const [activityFrom, setActivityFrom] = useState('');
  const [activityTo, setActivityTo] = useState('');

  // Inline Action & Detail Modals
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteType, setNoteType] = useState<NonNullable<CustomerNoteRecord['noteType']>>('Internal');
  const [notePriority, setNotePriority] = useState<NonNullable<CustomerNoteRecord['priority']>>('Normal');
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSource, setNoteSource] = useState<'Admin' | 'Staff'>('Admin');
  const [noteFollowUp, setNoteFollowUp] = useState('');

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    altPhone: '',
    email: '',
    address: '',
    district: '',
    city: '',
    area: '',
    postalCode: '',
    customerType: 'Regular' as UnifiedCustomerRecord['customerType'],
    status: 'Active' as CustomerStatus,
  });

  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [blockModalOpen, setBlockModalOpen] = useState(false);

  const [viewOrderModal, setViewOrderModal] = useState<Order | null>(null);
  const [viewPaymentModal, setViewPaymentModal] = useState<Order | null>(null);
  const [viewReturnModal, setViewReturnModal] = useState<ReturnRefund | null>(null);
  const [viewReviewModal, setViewReviewModal] = useState<CustomerReview | null>(null);
  const [viewActivityModal, setViewActivityModal] = useState<CustomerActivityEvent | null>(null);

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

  const timelineActors = useMemo(() => {
    const s = new Set<string>();
    timeline.forEach((ev) => {
      if (ev.actor) s.add(ev.actor);
    });
    return Array.from(s);
  }, [timeline]);

  const filteredTimeline = useMemo(() => {
    return timeline.filter((ev) => {
      if (timelineFilter !== 'all' && ev.type !== timelineFilter) return false;
      if (activityActorFilter !== 'All' && ev.actor !== activityActorFilter) return false;
      if (!matchesCrmDateRange(ev.timestamp, activityPreset, activityFrom, activityTo)) return false;
      return true;
    });
  }, [timeline, timelineFilter, activityActorFilter, activityPreset, activityFrom, activityTo]);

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

  const filteredTabOrders = useMemo(() => {
    if (orderStatusFilter === 'All') return scopedOrders;
    const f = orderStatusFilter.toLowerCase();
    return scopedOrders.filter((o) => (o.status || '').toLowerCase().includes(f));
  }, [scopedOrders, orderStatusFilter]);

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
    return customerNotes
      .filter((n) => normalizeBdPhone(n.phone) === selectedCustomer.normalizedPhone)
      .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)));
  }, [selectedCustomer, customerNotes]);

  const filteredNotesList = useMemo(() => {
    if (noteTypeFilter === 'All') return customerNotesList;
    return customerNotesList.filter(
      (n) => (n.noteType || 'Internal') === noteTypeFilter || (n.tags || []).includes(noteTypeFilter)
    );
  }, [customerNotesList, noteTypeFilter]);

  const paymentSummary = useMemo(() => {
    const validOrders = scopedOrders.filter((o) => !['Cancelled', 'Delivery Cancel', 'Lost'].includes(o.status));
    const totalBilled = validOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const totalAdvance = validOrders.reduce((s, o) => s + Number(o.advance || 0), 0);
    const totalDue = validOrders.reduce((s, o) => s + Number(o.due || 0), 0);
    const totalPaid = validOrders.reduce((s, o) => s + Math.max(0, Number(o.total || 0) - Number(o.due || 0)), 0);
    const totalRefund = customerReturnsList.reduce((s, r) => s + Number(r.refundAmount || 0), 0);
    const codTotal = validOrders
      .filter((o) => (o.paymentMethod || '').toLowerCase().includes('cash'))
      .reduce((s, o) => s + Number(o.total || 0), 0);
    const onlineTotal = Math.max(0, totalBilled - codTotal);
    return { totalBilled, totalAdvance, totalDue, totalPaid, totalRefund, codTotal, onlineTotal };
  }, [scopedOrders, customerReturnsList]);

  const returnSummary = useMemo(() => {
    const total = customerReturnsList.length + customerExchangesList.length;
    const pending =
      customerReturnsList.filter((r) => (r.status || '').toLowerCase().includes('pending')).length +
      customerExchangesList.filter((e) => (e.status || '').toLowerCase().includes('pending')).length;
    const approved = customerReturnsList.filter((r) => (r.status || '').toLowerCase().includes('approv')).length;
    const completed =
      customerReturnsList.filter((r) =>
        ['completed', 'refunded', 'resolved'].some((k) => (r.status || '').toLowerCase().includes(k))
      ).length +
      customerExchangesList.filter((e) => (e.status || '').toLowerCase().includes('complet')).length;
    const totalRefund = customerReturnsList.reduce((s, r) => s + Number(r.refundAmount || 0), 0);
    return { total, pending, approved, completed, totalRefund };
  }, [customerReturnsList, customerExchangesList]);

  const ensureCrmRecord = (cust: UnifiedCustomerRecord): CrmCustomer => {
    const existing = crmCustomers.find((c) => normalizeBdPhone(c.phone) === cust.normalizedPhone);
    if (existing) return existing;
    return {
      id: cust.id,
      customerCode: cust.customerCode,
      name: cust.name,
      phone: cust.normalizedPhone,
      altPhone: cust.altPhone,
      email: cust.email,
      profilePicture: cust.profilePicture,
      address: cust.address,
      district: cust.district,
      city: cust.city,
      area: cust.area,
      postalCode: cust.postalCode,
      customerType: cust.customerType,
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

  const openNoteModal = (existing?: CustomerNoteRecord) => {
    if (existing) {
      setEditingNoteId(existing.id);
      setNoteTitle(existing.title || '');
      setNoteType(existing.noteType || 'Internal');
      setNotePriority(existing.priority || 'Normal');
      setNoteSource(existing.source === 'Staff' ? 'Staff' : 'Admin');
      setNoteFollowUp(existing.followUpDate || '');
      setNoteDraft(existing.note);
    } else {
      setEditingNoteId(null);
      setNoteTitle('');
      setNoteType('Internal');
      setNotePriority('Normal');
      setNoteSource('Admin');
      setNoteFollowUp('');
      setNoteDraft('');
    }
    setNoteModalOpen(true);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !onSaveCustomerNotes || !noteDraft.trim()) return;
    const nowIso = new Date().toISOString();
    if (editingNoteId) {
      const next = customerNotes.map((n) =>
        n.id === editingNoteId
          ? {
              ...n,
              title: noteTitle.trim() || undefined,
              noteType,
              priority: notePriority,
              source: noteSource,
              followUpDate: noteFollowUp || undefined,
              note: noteDraft.trim(),
            }
          : n
      );
      onSaveCustomerNotes(next);
      onNotify?.('success', isBn ? 'নোট আপডেট হয়েছে' : 'Note updated.');
    } else {
      const record: CustomerNoteRecord = {
        id: `note-${Date.now()}`,
        customerName: selectedCustomer.name,
        phone: selectedCustomer.normalizedPhone,
        customerDetails: selectedCustomer.address,
        title: noteTitle.trim() || undefined,
        noteType,
        priority: notePriority,
        date: nowIso.slice(0, 10),
        followUpDate: noteFollowUp || undefined,
        followUpStaff: userName,
        note: noteDraft.trim(),
        tags: ['Customer 360', noteType, noteSource],
        source: noteSource,
        status: 'Open',
        createdBy: userName,
        createdAt: nowIso,
      };
      onSaveCustomerNotes([record, ...customerNotes]);
      onNotify?.('success', isBn ? 'নোট সংরক্ষিত হয়েছে' : 'Note added to Customer 360 timeline.');
    }
    setNoteModalOpen(false);
    setEditingNoteId(null);
  };

  const handleToggleNotePin = (noteId: string) => {
    if (!onSaveCustomerNotes || !canEditNote) return;
    onSaveCustomerNotes(
      customerNotes.map((n) => (n.id === noteId ? { ...n, isPinned: !n.isPinned } : n))
    );
  };

  const openEditProfile = () => {
    if (!selectedCustomer) return;
    setProfileForm({
      name: selectedCustomer.name,
      altPhone: selectedCustomer.altPhone || '',
      email: selectedCustomer.email || '',
      address: selectedCustomer.address,
      district: selectedCustomer.district || '',
      city: selectedCustomer.city || '',
      area: selectedCustomer.area || '',
      postalCode: selectedCustomer.postalCode || '',
      customerType: selectedCustomer.customerType,
      status: selectedCustomer.status,
    });
    setEditProfileOpen(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !onSaveCustomers || !canEditCustomer) return;
    const base = ensureCrmRecord(selectedCustomer);
    upsertCrmRecord({
      ...base,
      name: profileForm.name.trim() || base.name,
      altPhone: profileForm.altPhone.trim() || undefined,
      email: profileForm.email.trim() || undefined,
      address: profileForm.address.trim() || base.address,
      district: profileForm.district.trim() || undefined,
      city: profileForm.city.trim() || undefined,
      area: profileForm.area.trim() || undefined,
      postalCode: profileForm.postalCode.trim() || undefined,
      customerType: profileForm.customerType,
      status: profileForm.status,
      statusOverridden: true,
      isBlacklisted: profileForm.status === 'Blocked',
      updatedAt: new Date().toISOString(),
    });
    setEditProfileOpen(false);
    onNotify?.('success', isBn ? 'কাস্টমার প্রোফাইল আপডেট হয়েছে' : 'Customer profile updated.');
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

  const handleConfirmBlock = (reason: string) => {
    if (!selectedCustomer || !onSaveCustomers || !canManageFraud) return;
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
      riskReviewNote: reason,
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
        reason,
        reviewedBy: userName,
        reviewedAt: nowIso,
        performedBy: userName,
        timestamp: nowIso,
      };
      onSaveCustomerRiskLogs([logEntry, ...riskLogs]);
    }
    setBlockModalOpen(false);
    onNotify?.('warning', willBlock ? `${selectedCustomer.name} blocked.` : `${selectedCustomer.name} unblocked.`);
  };

  if (!selectedCustomer) {
    return (
      <div className="bg-[var(--admin-surface)] p-10 rounded-2xl border border-[var(--admin-border)] text-center space-y-2">
        <User className="w-8 h-8 mx-auto text-[#831843]" />
        <h3 className="font-bold text-[var(--admin-text)]">No Customers Found</h3>
        <p className="text-xs text-[var(--admin-text-muted)]">
          Add or import a customer in Customer List to inspect their 360° profile.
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
            <User className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'কাস্টমার ৩৬০° প্রোফাইল' : 'Customer 360° Profiles'}</span>
          </h2>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {BUSINESS_CATEGORY_SCOPES.map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setDivisionScope(sc)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer transition-all ${
                  divisionScope === sc ? DEEP_ACTIVE_BTN : INACTIVE_BTN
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
                    className="w-full px-3 py-2 text-left hover:bg-[#831843] hover:text-white flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div>
                      <div className="font-bold">{c.name}</div>
                      <div className="text-[10px] font-mono opacity-80">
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
            {selectedCustomer.profilePicture ? (
              <img
                src={selectedCustomer.profilePicture}
                alt={selectedCustomer.name}
                className="w-14 h-14 rounded-2xl object-cover border border-[#831843]/40 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-[#831843] text-white flex items-center justify-center text-xl font-bold shrink-0">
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
                  {selectedCustomer.customerType} · {selectedCustomer.source}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--admin-text-muted)]">
                <span className="font-mono font-bold text-[#831843]">{selectedCustomer.customerCode}</span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <Phone className="w-3 h-3 text-[#831843]" />
                  {selectedCustomer.phone}
                  {selectedCustomer.altPhone ? ` / ${selectedCustomer.altPhone}` : ''}
                </span>
                {selectedCustomer.email && <span>{selectedCustomer.email}</span>}
                <span>Registered: {(selectedCustomer.registeredAt || '').slice(0, 10)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {selectedCustomer.groupNames.map((g) => (
                  <span key={g} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#831843] text-white text-[10px] font-bold">
                    <Users className="w-3 h-3" /> {g}
                  </span>
                ))}
                {matchedSegments.map((s) => (
                  <span key={s.id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] text-[10px] font-semibold">
                    <Layers className="w-3 h-3 text-[#831843]" /> {s.name}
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
              className="px-3 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Create Order
            </button>
            {canEditCustomer && (
              <button
                type="button"
                onClick={openEditProfile}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Customer
              </button>
            )}
            {canCreateNote && (
              <button
                type="button"
                onClick={() => openNoteModal()}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <StickyNote className="w-3.5 h-3.5" /> Add Note
              </button>
            )}
            {canManageGroups && (
              <button
                type="button"
                onClick={() => setGroupModalOpen(true)}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Users className="w-3.5 h-3.5" /> Assign Group
              </button>
            )}
            {canManageFraud && (
              <button
                type="button"
                onClick={() => setBlockModalOpen(true)}
                className={`px-3 py-2 rounded-xl border font-bold flex items-center gap-1.5 cursor-pointer ${
                  selectedCustomer.isBlacklisted
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-rose-600 text-white border-rose-600'
                }`}
              >
                {selectedCustomer.isBlacklisted ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                {selectedCustomer.isBlacklisted ? 'Unblock' : 'Block Customer'}
              </button>
            )}
          </div>
        </div>

        {/* ALVINA KPI Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {[
            { label: 'Total Orders', val: selectedCustomer.alvinaTotalOrders },
            { label: 'Delivered', val: selectedCustomer.alvinaDeliveredOrders, tone: 'text-emerald-600' },
            { label: 'Cancelled', val: selectedCustomer.alvinaCancelledOrders, tone: 'text-rose-600' },
            { label: 'Total Spend', val: `৳${selectedCustomer.alvinaTotalSpent.toLocaleString()}`, tone: 'text-[#831843]' },
            { label: 'Total Paid', val: `৳${paymentSummary.totalPaid.toLocaleString()}`, tone: 'text-emerald-600' },
            { label: 'Total Due', val: `৳${paymentSummary.totalDue.toLocaleString()}`, tone: 'text-amber-600' },
            { label: 'Total Refund', val: `৳${paymentSummary.totalRefund.toLocaleString()}`, tone: 'text-rose-600' },
            { label: 'Frequency', val: averageOrderFreqDays ? `Every ${averageOrderFreqDays}d` : '—' },
          ].map((k) => (
            <div key={k.label} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase">{k.label}</div>
              <div className={`text-sm sm:text-base font-bold font-mono tabular-nums mt-0.5 ${k.tone || 'text-[var(--admin-text)]'}`}>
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

      {/* Customer 360 Sub-Tabs with Deep Contrast */}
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
            className={`px-3.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
              activeTab === tab.id ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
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
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#831843]" />
                <span>Customer Info &amp; Addresses</span>
              </div>
              {canEditCustomer && (
                <button
                  type="button"
                  onClick={openEditProfile}
                  className="text-[11px] font-bold text-[#831843] hover:underline cursor-pointer"
                >
                  Edit Info
                </button>
              )}
            </div>
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="text-[10px] font-bold uppercase text-[#831843]">Primary Delivery Address</div>
              <div className="font-medium text-[var(--admin-text)]">{selectedCustomer.address}</div>
              {(selectedCustomer.area || selectedCustomer.city || selectedCustomer.district || selectedCustomer.postalCode) && (
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  {[selectedCustomer.area, selectedCustomer.city, selectedCustomer.district, selectedCustomer.postalCode]
                    .filter(Boolean)
                    .join(', ')}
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
                      {addr.label} {addr.isDefault && <span className="text-[#831843]">(Default)</span>}
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{addr.address}</div>
                  </div>
                ))}
              </div>
            ) : null}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-bold cursor-pointer transition-colors"
              >
                View Orders →
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('payments')}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-bold cursor-pointer transition-colors"
              >
                View Payments →
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('returns')}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-bold cursor-pointer transition-colors"
              >
                View Returns →
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('activity')}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-bold cursor-pointer transition-colors"
              >
                View Activity →
              </button>
            </div>
          </div>

          {/* Delivery Performance & Website Engagement */}
          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
            <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#831843]" />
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
                <ShieldAlert className="w-3 h-3 text-[#831843]" /> Risk Drivers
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

          {/* Top Purchased Items & Recent Notes */}
          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
                <Package className="w-4 h-4 text-[#831843]" />
                <span>Top Purchased Items</span>
              </div>
              <button
                type="button"
                onClick={() => onOpenPurchaseHistory(selectedCustomer.normalizedPhone)}
                className="text-[11px] font-bold text-[#831843] hover:underline cursor-pointer"
              >
                Purchase History →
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
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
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
            {customerNotesList.length > 0 && (
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#831843]">
                  <span>Latest Note</span>
                  <button type="button" onClick={() => setActiveTab('notes')} className="hover:underline cursor-pointer">
                    All Notes ({customerNotesList.length})
                  </button>
                </div>
                <div className="text-[11px] text-[var(--admin-text)] line-clamp-2">{customerNotesList[0].note}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Orders Tab */}
      {activeTab === 'orders' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-sm text-[var(--admin-text)]">
                Customer Orders ({filteredTabOrders.length})
              </div>
              <button
                type="button"
                onClick={() => onOpenPurchaseHistory(selectedCustomer.normalizedPhone)}
                className="text-[11px] font-bold text-[#831843] hover:underline cursor-pointer"
              >
                Open Full Purchase History →
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ORDER_STATUS_PILLS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer transition-all ${
                    orderStatusFilter === st ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
          {filteredTabOrders.length === 0 && customerBookings.length === 0 ? (
            <div className="p-10 text-center text-[var(--admin-text-muted)]">No orders match the current status filter.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] font-bold">
                  <tr>
                    <th className="p-3">Order ID</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Source</th>
                    <th className="p-3">Items</th>
                    <th className="p-3 text-right">Total</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3">Delivery</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredTabOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#FDF2F8]/40">
                      <td className="p-3 font-mono font-bold text-[#831843]">{o.invoiceNo || o.orderNumber || `#${o.id}`}</td>
                      <td className="p-3 font-mono">{(o.date || '').slice(0, 10)}</td>
                      <td className="p-3">{o.source || 'Admin Order'}</td>
                      <td className="p-3 max-w-xs truncate">{(o.items || []).map((i) => `${i.name} ×${i.qty}`).join(', ')}</td>
                      <td className="p-3 text-right font-mono font-bold">৳{Number(o.total || 0).toLocaleString()}</td>
                      <td className="p-3">{Number(o.due || 0) <= 0 ? 'Paid' : `Due ৳${Number(o.due || 0).toLocaleString()}`}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[10px] font-bold">
                          {o.status}
                        </span>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewOrderModal(o)}
                            className="px-2 py-1 rounded-lg bg-[#831843] text-white font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" /> View
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewPaymentModal(o)}
                            title="View Payment"
                            className="px-2 py-1 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white font-semibold text-[10px] cursor-pointer transition-colors"
                          >
                            Pay
                          </button>
                        </div>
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
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {[
              { label: 'Total Billed', val: `৳${paymentSummary.totalBilled.toLocaleString()}`, tone: 'text-[var(--admin-text)]' },
              { label: 'Total Paid', val: `৳${paymentSummary.totalPaid.toLocaleString()}`, tone: 'text-emerald-600' },
              { label: 'Due Balance', val: `৳${paymentSummary.totalDue.toLocaleString()}`, tone: 'text-amber-600' },
              { label: 'Refund Amount', val: `৳${paymentSummary.totalRefund.toLocaleString()}`, tone: 'text-rose-600' },
              { label: 'COD Value', val: `৳${paymentSummary.codTotal.toLocaleString()}`, tone: 'text-[#831843]' },
              { label: 'Online / Prepay', val: `৳${paymentSummary.onlineTotal.toLocaleString()}`, tone: 'text-sky-600' },
            ].map((k) => (
              <div key={k.label} className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase">{k.label}</div>
                <div className={`text-base font-bold font-mono tabular-nums mt-1 ${k.tone}`}>{k.val}</div>
              </div>
            ))}
          </div>
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] font-bold">
                  <tr>
                    <th className="p-3">Payment / Order Ref</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Method</th>
                    <th className="p-3 text-right">Amount</th>
                    <th className="p-3 text-right">Paid / Advance</th>
                    <th className="p-3 text-right">Due</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {scopedOrders.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-[var(--admin-text-muted)]">No payment transactions recorded.</td>
                    </tr>
                  ) : (
                    scopedOrders.map((o) => {
                      const paidAmt = Math.max(0, Number(o.total || 0) - Number(o.due || 0));
                      const payStatus = Number(o.due || 0) <= 0 ? 'Paid' : Number(o.advance || 0) > 0 ? 'Partial' : 'COD Pending';
                      return (
                        <tr key={o.id} className="hover:bg-[#FDF2F8]/40">
                          <td className="p-3 font-mono font-bold text-[#831843]">{o.invoiceNo || o.orderNumber || `#${o.id}`}</td>
                          <td className="p-3 font-mono">{(o.date || '').slice(0, 10)}</td>
                          <td className="p-3">{o.paymentMethod || 'Cash on Delivery'}</td>
                          <td className="p-3 text-right font-mono font-bold">৳{Number(o.total || 0).toLocaleString()}</td>
                          <td className="p-3 text-right font-mono text-emerald-600">৳{paidAmt.toLocaleString()}</td>
                          <td className="p-3 text-right font-mono text-amber-600">৳{Number(o.due || 0).toLocaleString()}</td>
                          <td className="p-3 font-bold">{payStatus}</td>
                          <td className="p-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setViewPaymentModal(o)}
                                className="px-2 py-1 rounded-lg bg-[#831843] text-white font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CreditCard className="w-3 h-3" /> Receipt
                              </button>
                              <button
                                type="button"
                                onClick={() => setViewOrderModal(o)}
                                className="px-2 py-1 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white font-semibold text-[10px] cursor-pointer transition-colors"
                              >
                                Order
                              </button>
                            </div>
                          </td>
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
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {[
              { label: 'Total Returns', val: returnSummary.total },
              { label: 'Pending', val: returnSummary.pending, tone: 'text-amber-600' },
              { label: 'Approved', val: returnSummary.approved, tone: 'text-sky-600' },
              { label: 'Completed', val: returnSummary.completed, tone: 'text-emerald-600' },
              { label: 'Total Refund Amount', val: `৳${returnSummary.totalRefund.toLocaleString()}`, tone: 'text-[#831843]' },
            ].map((k) => (
              <div key={k.label} className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase">{k.label}</div>
                <div className={`text-base font-bold font-mono mt-1 ${k.tone || 'text-[var(--admin-text)]'}`}>{k.val}</div>
              </div>
            ))}
          </div>

          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-4 space-y-3">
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
                      <div className="font-bold text-[var(--admin-text)]">
                        Return #{ret.id} · Order #{ret.orderId} {ret.productName ? `· ${ret.productName}` : ''}
                      </div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">{ret.reason || 'Return requested'}</div>
                    </div>
                    <div className="flex items-center gap-3 font-mono">
                      <div className="text-right">
                        <div className="font-bold text-[#831843]">৳{Number(ret.refundAmount || 0).toLocaleString()}</div>
                        <div className="text-[10px] text-[var(--admin-text-muted)]">{ret.status}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setViewReturnModal(ret)}
                        className="px-2.5 py-1 rounded-lg bg-[#831843] text-white font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> View
                      </button>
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
                    <span className="px-2 py-0.5 rounded-lg bg-[#831843] text-white text-[10px] font-bold">
                      {ex.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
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
                <div key={rev.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      {rev.productName} · {'★'.repeat(rev.rating)}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-lg bg-[#831843] text-white text-[10px] font-bold">
                        {rev.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => setViewReviewModal(rev)}
                        className="px-2 py-0.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white text-[10px] font-bold cursor-pointer transition-colors"
                      >
                        View Review
                      </button>
                    </div>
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {NOTE_TYPE_FILTERS.map((nt) => (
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
            {canCreateNote && (
              <button
                type="button"
                onClick={() => openNoteModal()}
                className="px-3 py-1.5 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <StickyNote className="w-3.5 h-3.5" /> Add Note
              </button>
            )}
          </div>
          {filteredNotesList.length === 0 ? (
            <div className="py-10 text-center text-[var(--admin-text-muted)]">No notes match this filter.</div>
          ) : (
            <div className="space-y-2.5">
              {filteredNotesList.map((n) => (
                <div key={n.id} className={`p-3 rounded-xl border space-y-1.5 ${n.isPinned ? 'bg-[#FDF2F8]/60 border-[#831843]/40' : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {n.isPinned && <Pin className="w-3 h-3 text-[#831843]" />}
                      <span className="font-bold text-[#831843]">{n.title || `${n.noteType || 'Internal'} Note`}</span>
                      <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px] font-semibold">
                        {n.priority || 'Normal'} · {n.status || 'Open'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-[var(--admin-text-muted)]">{n.date} {n.createdBy ? `· ${n.createdBy}` : ''}</span>
                      {canEditNote && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleNotePin(n.id)}
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                              n.isPinned ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                            }`}
                          >
                            {n.isPinned ? 'Unpin' : 'Pin'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openNoteModal(n)}
                            className="px-2 py-0.5 rounded border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white text-[10px] font-bold cursor-pointer"
                          >
                            Edit
                          </button>
                        </>
                      )}
                    </div>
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
          <div className="p-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#831843]" />
                <span>Unified Customer Activity Timeline ({filteredTimeline.length})</span>
              </div>
              <div className="flex items-center gap-2">
                {timelineActors.length > 0 && (
                  <select
                    value={activityActorFilter}
                    onChange={(e) => setActivityActorFilter(e.target.value)}
                    className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px]"
                  >
                    <option value="All">Staff: All</option>
                    {timelineActors.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                )}
              </div>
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
                  className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer transition-all ${
                    timelineFilter === t.id ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <CrmDateRangeBar
              preset={activityPreset}
              onPresetChange={setActivityPreset}
              fromDate={activityFrom}
              toDate={activityTo}
              onFromDateChange={setActivityFrom}
              onToDateChange={setActivityTo}
              onReset={() => {
                setTimelineFilter('all');
                setActivityActorFilter('All');
                setActivityPreset('all');
                setActivityFrom('');
                setActivityTo('');
              }}
              isBn={isBn}
            />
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
                      <span className="px-2 py-0.5 rounded bg-[#831843] text-white text-[10px] font-bold uppercase">
                        {ev.type}
                      </span>
                      <span className="font-bold text-[var(--admin-text)]">{ev.title}</span>
                    </div>
                    <p className="text-[var(--admin-text-muted)]">{ev.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-[10px] font-mono text-[var(--admin-text-muted)] sm:text-right">
                      <div>{(ev.timestamp || '').slice(0, 16).replace('T', ' ')}</div>
                      {ev.actor && <div>by {ev.actor}</div>}
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewActivityModal(ev)}
                      className="px-2 py-1 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white text-[10px] font-bold cursor-pointer transition-colors"
                    >
                      Details
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Note Modal */}
      {noteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setNoteModalOpen(false)}>
          <form
            onSubmit={handleSaveNote}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">
                {editingNoteId ? 'Edit Note' : 'Add Internal Note'} — {selectedCustomer.name}
              </h3>
              <button type="button" onClick={() => setNoteModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note Title (optional)"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={noteType}
                onChange={(e) => setNoteType(e.target.value as NonNullable<CustomerNoteRecord['noteType']>)}
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="Internal">Internal</option>
                <option value="Support">Support</option>
                <option value="Order">Order</option>
                <option value="Follow-up">Follow-up</option>
                <option value="Important">Important</option>
              </select>
              <select
                value={notePriority}
                onChange={(e) => setNotePriority(e.target.value as NonNullable<CustomerNoteRecord['priority']>)}
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="Low">Low</option>
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
              <select
                value={noteSource}
                onChange={(e) => setNoteSource(e.target.value as 'Admin' | 'Staff')}
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="Admin">Admin</option>
                <option value="Staff">Staff</option>
              </select>
            </div>
            <input
              type="date"
              value={noteFollowUp}
              onChange={(e) => setNoteFollowUp(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
            />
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
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#831843] text-white font-bold cursor-pointer">
                {editingNoteId ? 'Update Note' : 'Save Note'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Customer Profile Modal */}
      {editProfileOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setEditProfileOpen(false)}>
          <form
            onSubmit={handleSaveProfile}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Edit Customer — {selectedCustomer.customerCode}</h3>
              <button type="button" onClick={() => setEditProfileOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Customer Name *</label>
                <input required value={profileForm.name} onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Alternative Phone</label>
                <input value={profileForm.altPhone} onChange={(e) => setProfileForm((p) => ({ ...p, altPhone: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Email</label>
                <input type="email" value={profileForm.email} onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Customer Type</label>
                <select value={profileForm.customerType} onChange={(e) => setProfileForm((p) => ({ ...p, customerType: e.target.value as UnifiedCustomerRecord['customerType'] }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="Regular">Regular</option>
                  <option value="VIP">VIP</option>
                  <option value="Wholesale">Wholesale</option>
                  <option value="Online">Online</option>
                  <option value="POS">POS</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Status</label>
                <select value={profileForm.status} onChange={(e) => setProfileForm((p) => ({ ...p, status: e.target.value as CustomerStatus }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {(['Active', 'New', 'Returning', 'VIP', 'Inactive', 'Blocked'] as CustomerStatus[]).map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">District</label>
                <input value={profileForm.district} onChange={(e) => setProfileForm((p) => ({ ...p, district: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">City / Area</label>
                <input value={profileForm.area} onChange={(e) => setProfileForm((p) => ({ ...p, area: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Postal Code</label>
                <input value={profileForm.postalCode} onChange={(e) => setProfileForm((p) => ({ ...p, postalCode: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Address</label>
              <input value={profileForm.address} onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditProfileOpen(false)} className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#831843] text-white font-bold cursor-pointer">Save Changes</button>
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
                    className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      active ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                    }`}
                  >
                    <span>{g.name} ({g.discountPercent}% off)</span>
                    <span>{active ? 'Assigned ✓' : 'Assign'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* View Order Modal */}
      {viewOrderModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setViewOrderModal(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h3 className="font-bold text-sm text-[var(--admin-text)]">
                  Order {viewOrderModal.invoiceNo || viewOrderModal.orderNumber || `#${viewOrderModal.id}`}
                </h3>
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  {(viewOrderModal.date || '').slice(0, 10)} · {viewOrderModal.status} · {viewOrderModal.paymentMethod}
                </div>
              </div>
              <button type="button" onClick={() => setViewOrderModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {(viewOrderModal.items || []).map((it, idx) => (
                <div key={idx} className="flex justify-between p-2 rounded-lg bg-[var(--admin-surface-alt)]">
                  <span>{it.name} {it.size ? `(${it.size})` : ''} × {it.qty}</span>
                  <span className="font-mono font-bold">৳{(it.price * it.qty).toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[var(--admin-surface-alt)] font-mono text-[11px]">
              <div>Total: <span className="font-bold">৳{Number(viewOrderModal.total || 0).toLocaleString()}</span></div>
              <div>Advance: <span className="font-bold text-emerald-600">৳{Number(viewOrderModal.advance || 0).toLocaleString()}</span></div>
              <div>Due: <span className="font-bold text-amber-600">৳{Number(viewOrderModal.due || 0).toLocaleString()}</span></div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-1.5 rounded-xl bg-[#831843] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Payment Receipt Modal */}
      {viewPaymentModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setViewPaymentModal(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Payment Receipt — {viewPaymentModal.invoiceNo || `#${viewPaymentModal.id}`}</h3>
              <button type="button" onClick={() => setViewPaymentModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2 p-3 rounded-xl bg-[var(--admin-surface-alt)] font-mono">
              <div className="flex justify-between"><span>Customer:</span><span className="font-bold">{selectedCustomer.name}</span></div>
              <div className="flex justify-between"><span>Date:</span><span>{(viewPaymentModal.date || '').slice(0, 10)}</span></div>
              <div className="flex justify-between"><span>Method:</span><span>{viewPaymentModal.paymentMethod || 'Cash on Delivery'}</span></div>
              <div className="flex justify-between"><span>Order Total:</span><span className="font-bold">৳{Number(viewPaymentModal.total || 0).toLocaleString()}</span></div>
              <div className="flex justify-between text-emerald-600"><span>Paid / Advance:</span><span className="font-bold">৳{Math.max(0, Number(viewPaymentModal.total || 0) - Number(viewPaymentModal.due || 0)).toLocaleString()}</span></div>
              <div className="flex justify-between text-amber-600"><span>Remaining Due:</span><span className="font-bold">৳{Number(viewPaymentModal.due || 0).toLocaleString()}</span></div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => window.print()} className="px-3.5 py-1.5 rounded-xl bg-[#831843] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Return Modal */}
      {viewReturnModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setViewReturnModal(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Return #{viewReturnModal.id} · Order #{viewReturnModal.orderId}</h3>
              <button type="button" onClick={() => setViewReturnModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1.5 p-3 rounded-xl bg-[var(--admin-surface-alt)]">
              <div><span className="font-bold">Product:</span> {viewReturnModal.productName || 'Order Return'} × {viewReturnModal.quantity || 1}</div>
              <div><span className="font-bold">Reason:</span> {viewReturnModal.reason || '—'}</div>
              <div><span className="font-bold">Status:</span> {viewReturnModal.status}</div>
              <div><span className="font-bold">Refund Amount:</span> <span className="font-mono font-bold text-[#831843]">৳{Number(viewReturnModal.refundAmount || 0).toLocaleString()}</span></div>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => window.print()} className="px-3.5 py-1.5 rounded-xl bg-[#831843] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> Print Return
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Review Modal */}
      {viewReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setViewReviewModal(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">{viewReviewModal.productName}</h3>
              <button type="button" onClick={() => setViewReviewModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2 p-3 rounded-xl bg-[var(--admin-surface-alt)]">
              <div className="font-bold text-amber-600">{'★'.repeat(viewReviewModal.rating)} ({viewReviewModal.rating}/5) · {viewReviewModal.status}</div>
              <p>{viewReviewModal.comment}</p>
              {viewReviewModal.reply && (
                <div className="p-2 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <span className="font-bold text-[#831843]">Admin Reply:</span> {viewReviewModal.reply}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* View Activity Modal */}
      {viewActivityModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setViewActivityModal(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">{viewActivityModal.title}</h3>
              <button type="button" onClick={() => setViewActivityModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1.5 p-3 rounded-xl bg-[var(--admin-surface-alt)]">
              <div><span className="font-bold">Type:</span> <span className="uppercase">{viewActivityModal.type}</span></div>
              <div><span className="font-bold">Timestamp:</span> <span className="font-mono">{(viewActivityModal.timestamp || '').slice(0, 19).replace('T', ' ')}</span></div>
              {viewActivityModal.actor && <div><span className="font-bold">Performed By:</span> {viewActivityModal.actor}</div>}
              <div><span className="font-bold">Details:</span> {viewActivityModal.description}</div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Block / Unblock Modal */}
      <ConfirmActionModal
        open={blockModalOpen}
        title={selectedCustomer.isBlacklisted ? `Unblock ${selectedCustomer.name}` : `Block ${selectedCustomer.name}`}
        description={
          selectedCustomer.isBlacklisted
            ? 'Restore active status for this customer? This action will be recorded in the fraud/risk audit log.'
            : 'Block this customer from standard COD checkout? This action requires an audit reason.'
        }
        confirmLabel={selectedCustomer.isBlacklisted ? 'Unblock Customer' : 'Block Customer'}
        tone={selectedCustomer.isBlacklisted ? 'primary' : 'danger'}
        requireReason
        reasonPlaceholder="Enter audit reason..."
        onConfirm={handleConfirmBlock}
        onCancel={() => setBlockModalOpen(false)}
      />
    </div>
  );
};
