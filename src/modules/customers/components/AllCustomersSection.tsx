import React, { useEffect, useMemo, useState } from 'react';
import {
  BusinessCategoryScope,
  CrmCustomer,
  CustomerGroupRecord,
  CustomerNoteRecord,
  CustomerRiskLogEntry,
  CustomerSegmentRecord,
  CustomerStatus,
  CustomerSource,
  CustomerStatusRuleConfig,
  Language,
  PromoCode,
} from '../../../types';
import { BUSINESS_CATEGORY_SCOPES } from '../../../utils/businessCategory';
import {
  CrmDatePreset,
  UnifiedCustomerRecord,
  evaluateSegmentCustomers,
  exportRowsToCsv,
  exportRowsToXlsx,
  isValidBdPhone,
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
  Search,
  UserPlus,
  Download,
  Upload,
  FileSpreadsheet,
  SlidersHorizontal,
  Eye,
  Edit3,
  Archive,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  Users,
  X,
  ChevronLeft,
  ChevronRight,
  StickyNote,
  Layers,
  Tag,
  Ban,
  CheckCircle2,
  Power,
  ShoppingBag,
  Plus,
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  History,
} from 'lucide-react';

interface AllCustomersSectionProps {
  unifiedCustomers: UnifiedCustomerRecord[];
  crmCustomers: CrmCustomer[];
  customerGroups: CustomerGroupRecord[];
  customerSegments: CustomerSegmentRecord[];
  customerNotes?: CustomerNoteRecord[];
  customerRiskLogs?: CustomerRiskLogEntry[];
  coupons?: PromoCode[];
  statusRules: CustomerStatusRuleConfig;
  onSaveCustomers?: (next: CrmCustomer[]) => void;
  onSaveCustomerGroups?: (next: CustomerGroupRecord[]) => void;
  onSaveCustomerSegments?: (next: CustomerSegmentRecord[]) => void;
  onSaveCustomerNotes?: (next: CustomerNoteRecord[]) => void;
  onSaveCustomerRiskLogs?: (next: CustomerRiskLogEntry[]) => void;
  onSaveCoupon?: (c: PromoCode) => void;
  onSaveStatusRules?: (next: CustomerStatusRuleConfig) => void;
  onOpenQuickDrawer: (phone: string) => void;
  onOpen360: (phone: string) => void;
  onOpenPurchaseHistory?: (phone: string) => void;
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  userRole: string;
  userName: string;
  staffGrantedPermissions?: string[];
  initialOpenAdd?: boolean;
  lang: Language;
}

const STATUS_BADGE_MAP: Record<CustomerStatus, string> = {
  Active: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  New: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30',
  Returning: 'bg-[#FDF2F8] text-[#831843] border-[#F9A8D4]',
  VIP: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
  Inactive: 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-[var(--admin-border)]',
  Blocked: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30',
};

export const AllCustomersSection: React.FC<AllCustomersSectionProps> = ({
  unifiedCustomers,
  crmCustomers,
  customerGroups,
  customerSegments,
  customerNotes = [],
  customerRiskLogs = [],
  coupons = [],
  statusRules,
  onSaveCustomers,
  onSaveCustomerGroups,
  onSaveCustomerSegments,
  onSaveCustomerNotes,
  onSaveCustomerRiskLogs,
  onSaveCoupon,
  onSaveStatusRules,
  onOpenQuickDrawer,
  onOpen360,
  onOpenPurchaseHistory,
  onNavigate,
  onNotify,
  userRole,
  userName,
  staffGrantedPermissions,
  initialOpenAdd = false,
  lang,
}) => {
  const isBn = lang === 'bn';
  const canCreate = permissionService.hasPermission(userRole, 'customers.create', staffGrantedPermissions);
  const canEdit = permissionService.hasPermission(userRole, 'customers.edit', staffGrantedPermissions);
  const canArchive = permissionService.hasPermission(userRole, 'customers.archive', staffGrantedPermissions);
  const canExport = permissionService.hasPermission(userRole, 'customers.export', staffGrantedPermissions);
  const canImport = permissionService.hasPermission(userRole, 'customers.import', staffGrantedPermissions);
  const canManageFraud = permissionService.hasPermission(userRole, 'customer_fraud.manage', staffGrantedPermissions);
  const canCreateNote = permissionService.hasPermission(userRole, 'customer_notes.create', staffGrantedPermissions);
  const canManageGroups = permissionService.hasPermission(userRole, 'customer_groups.manage', staffGrantedPermissions);
  const canManageDiscounts = permissionService.hasPermission(userRole, 'customer_discounts.manage', staffGrantedPermissions);

  // Sub-view & Profile Inspection
  const [activeTab, setActiveTab] = useState<'list' | 'add'>(() => (initialOpenAdd && canCreate ? 'add' : 'list'));
  const [profilePhone, setProfilePhone] = useState<string | null>(null);

  // Filters, Date Range & Pagination
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [groupFilter, setGroupFilter] = useState<string>('All');
  const [segmentFilter, setSegmentFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<BusinessCategoryScope>('All');
  const [ordersFilter, setOrdersFilter] = useState<string>('All');
  const [spendingFilter, setSpendingFilter] = useState<string>('All');
  const [datePreset, setDatePreset] = useState<CrmDatePreset>('all');
  const [regFrom, setRegFrom] = useState('');
  const [regTo, setRegTo] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [sortBy, setSortBy] = useState<'recent' | 'spent' | 'orders' | 'due' | 'name'>('recent');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  // Bulk Selection
  const [selectedPhones, setSelectedPhones] = useState<string[]>([]);

  // Add / Edit Customer Form State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<UnifiedCustomerRecord | null>(null);
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formAltPhone, setFormAltPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formProfilePic, setFormProfilePic] = useState('');
  const [formBirthday, setFormBirthday] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formDistrict, setFormDistrict] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formArea, setFormArea] = useState('');
  const [formPostalCode, setFormPostalCode] = useState('');
  const [formCustomerType, setFormCustomerType] = useState<UnifiedCustomerRecord['customerType']>('Regular');
  const [formSource, setFormSource] = useState<CustomerSource>('Manual');
  const [formStatus, setFormStatus] = useState<CustomerStatus>('Active');
  const [formPreferredCategory, setFormPreferredCategory] = useState<BusinessCategoryScope>('All');
  const [formStatusOverride, setFormStatusOverride] = useState(false);
  const [formGroupIds, setFormGroupIds] = useState<string[]>([]);
  const [formManualSegIds, setFormManualSegIds] = useState<string[]>([]);
  const [formTagsText, setFormTagsText] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Quick Action Modals
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [rulesDraft, setRulesDraft] = useState<CustomerStatusRuleConfig>(statusRules);

  const [noteTarget, setNoteTarget] = useState<UnifiedCustomerRecord | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteType, setNoteType] = useState<'Internal' | 'Support' | 'Order' | 'Follow-up' | 'Important'>('Internal');
  const [noteBody, setNoteBody] = useState('');

  const [groupTarget, setGroupTarget] = useState<UnifiedCustomerRecord | null>(null);
  const [bulkGroupModalOpen, setBulkGroupModalOpen] = useState(false);

  const [segmentTarget, setSegmentTarget] = useState<UnifiedCustomerRecord | null>(null);

  const [discountTarget, setDiscountTarget] = useState<UnifiedCustomerRecord | null>(null);
  const [discCode, setDiscCode] = useState('');
  const [discType, setDiscType] = useState<'percentage' | 'fixed'>('percentage');
  const [discVal, setDiscVal] = useState('10');

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    tone: 'danger' | 'primary';
    requireReason?: boolean;
    reasonPlaceholder?: string;
    onConfirm: (reason: string) => void;
  }>({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Confirm',
    tone: 'primary',
    onConfirm: () => {},
  });

  useEffect(() => {
    if (initialOpenAdd && canCreate) {
      resetAddForm();
      setActiveTab('add');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOpenAdd]);

  const segmentMatchPhoneSet = useMemo(() => {
    if (segmentFilter === 'All') return null;
    const seg = customerSegments.find((s) => s.id === segmentFilter);
    if (!seg) return null;
    const matched = evaluateSegmentCustomers(seg, unifiedCustomers);
    return new Set(matched.map((m) => m.normalizedPhone));
  }, [segmentFilter, customerSegments, unifiedCustomers]);

  const duplicateMatch = useMemo(() => {
    const norm = normalizeBdPhone(formPhone);
    if (!norm || norm.length < 10) return null;
    return unifiedCustomers.find(
      (c) => c.normalizedPhone === norm && (!editingCustomer || c.normalizedPhone !== editingCustomer.normalizedPhone)
    );
  }, [formPhone, unifiedCustomers, editingCustomer]);

  const kpiStats = useMemo(() => {
    const activeList = unifiedCustomers.filter((c) => !c.isArchived);
    return {
      total: activeList.length,
      newCount: activeList.filter((c) => c.status === 'New').length,
      active: activeList.filter((c) => c.status === 'Active').length,
      returning: activeList.filter((c) => c.status === 'Returning').length,
      vip: activeList.filter((c) => c.status === 'VIP').length,
      inactive: activeList.filter((c) => c.status === 'Inactive' || c.status === 'Blocked').length,
    };
  }, [unifiedCustomers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = unifiedCustomers.filter((c) => {
      if (!showArchived && c.isArchived) return false;
      if (sourceFilter !== 'All' && c.source !== sourceFilter) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (typeFilter !== 'All' && c.customerType !== typeFilter) return false;
      if (groupFilter !== 'All' && !c.groupIds.includes(groupFilter)) return false;
      if (segmentMatchPhoneSet && !segmentMatchPhoneSet.has(c.normalizedPhone)) return false;

      if (categoryFilter !== 'All') {
        const pref = c.crmRecord?.preferredCategory;
        const cats = c.purchasedCategories.join(' ').toLowerCase();
        const matchesPref = pref === categoryFilter;
        const matchesPurchased =
          categoryFilter === 'Skincare'
            ? /skincare|serum|cleanser|moisturizer|sunscreen|cream|toner/i.test(cats)
            : categoryFilter === 'Dress'
            ? c.purchasedCategories.some((cat) => !/skincare|beauty|parlour/i.test(cat))
            : /beauty|parlour|salon/i.test(cats);
        if (!matchesPref && !matchesPurchased) return false;
      }

      if (ordersFilter === 'zero' && c.alvinaTotalOrders > 0) return false;
      if (ordersFilter === 'one' && c.alvinaTotalOrders !== 1) return false;
      if (ordersFilter === 'two_plus' && c.alvinaTotalOrders < 2) return false;
      if (ordersFilter === 'five_plus' && c.alvinaTotalOrders < 5) return false;

      if (spendingFilter === 'under_5k' && c.alvinaTotalSpent >= 5000) return false;
      if (spendingFilter === '5k_15k' && (c.alvinaTotalSpent < 5000 || c.alvinaTotalSpent >= 15000)) return false;
      if (spendingFilter === '15k_plus' && c.alvinaTotalSpent < 15000) return false;
      if (spendingFilter === 'has_due' && c.alvinaTotalDue <= 0) return false;

      if (!matchesCrmDateRange(c.lastOrderDate || c.registeredAt, datePreset, regFrom, regTo)) return false;

      if (q) {
        const orderIdMatch = c.customerOrders.some(
          (o) =>
            String(o.id).includes(q) ||
            (o.orderNumber || '').toLowerCase().includes(q) ||
            (o.invoiceNo || '').toLowerCase().includes(q)
        );
        const textMatch =
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.normalizedPhone.includes(q) ||
          (c.altPhone || '').includes(q) ||
          c.customerCode.toLowerCase().includes(q) ||
          (c.email || '').toLowerCase().includes(q);
        if (!textMatch && !orderIdMatch) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'spent') return b.alvinaTotalSpent - a.alvinaTotalSpent;
      if (sortBy === 'orders') return b.alvinaTotalOrders - a.alvinaTotalOrders;
      if (sortBy === 'due') return b.alvinaTotalDue - a.alvinaTotalDue;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      const bT = b.lastOrderDate ? Date.parse(b.lastOrderDate) || 0 : Date.parse(b.registeredAt) || 0;
      const aT = a.lastOrderDate ? Date.parse(a.lastOrderDate) || 0 : Date.parse(a.registeredAt) || 0;
      return bT - aT;
    });
  }, [
    unifiedCustomers,
    showArchived,
    sourceFilter,
    statusFilter,
    typeFilter,
    groupFilter,
    segmentMatchPhoneSet,
    categoryFilter,
    ordersFilter,
    spendingFilter,
    datePreset,
    regFrom,
    regTo,
    search,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const profileCustomer = useMemo(() => {
    if (!profilePhone) return null;
    return unifiedCustomers.find((c) => c.normalizedPhone === profilePhone) || null;
  }, [profilePhone, unifiedCustomers]);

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
      fraudRiskScore: 'Safe',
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

  const resetAddForm = () => {
    setEditingCustomer(null);
    setFormName('');
    setFormPhone('');
    setFormAltPhone('');
    setFormEmail('');
    setFormProfilePic('');
    setFormBirthday('');
    setFormAddress('');
    setFormDistrict('Dhaka');
    setFormCity('Dhaka');
    setFormArea('');
    setFormPostalCode('');
    setFormCustomerType('Regular');
    setFormSource('Manual');
    setFormStatus('Active');
    setFormPreferredCategory('All');
    setFormStatusOverride(false);
    setFormGroupIds([]);
    setFormManualSegIds([]);
    setFormTagsText('');
    setFormNotes('');
  };

  const openAddTab = () => {
    resetAddForm();
    setModalOpen(false);
    setProfilePhone(null);
    setActiveTab('add');
  };

  const openEditModal = (c: UnifiedCustomerRecord) => {
    setEditingCustomer(c);
    setFormName(c.name);
    setFormPhone(c.phone);
    setFormAltPhone(c.altPhone || '');
    setFormEmail(c.email || '');
    setFormProfilePic(c.profilePicture || '');
    setFormBirthday(c.birthday || '');
    setFormAddress(c.address);
    setFormDistrict(c.district || '');
    setFormCity(c.city || '');
    setFormArea(c.area || '');
    setFormPostalCode(c.postalCode || '');
    setFormCustomerType(c.customerType || 'Regular');
    setFormSource(c.source);
    setFormStatus(c.status);
    setFormPreferredCategory(c.crmRecord?.preferredCategory || 'All');
    setFormStatusOverride(c.statusOverridden);
    setFormGroupIds(c.groupIds);
    setFormTagsText((c.tags || []).join(', '));
    setFormNotes(c.notes || '');
    setModalOpen(true);
  };

  const persistCustomerForm = (afterMode: 'list' | 'add_another' | 'create_order') => {
    if (!onSaveCustomers) return;
    const cleanName = formName.trim();
    const normPhone = normalizeBdPhone(formPhone);
    if (!cleanName || !isValidBdPhone(formPhone)) {
      onNotify?.('error', isBn ? 'সঠিক নাম ও ১১ ডিজিটের মোবাইল নম্বর দিন।' : 'Enter a valid name and 11-digit Bangladesh mobile number.');
      return;
    }

    const existingCrm = crmCustomers.find(
      (c) => normalizeBdPhone(c.phone) === normPhone || (editingCustomer && c.id === editingCustomer.id)
    );
    if (!editingCustomer && existingCrm) {
      onNotify?.(
        'warning',
        isBn
          ? `এই মোবাইল নম্বরে ইতিমধ্যে কাস্টমার (${existingCrm.name}) আছে — প্রোফাইল আপডেট করা হয়েছে।`
          : `Customer "${existingCrm.name}" already exists for ${normPhone}. Updating record safely.`
      );
    }

    const parsedTags = formTagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const nowIso = new Date().toISOString();
    const record: CrmCustomer = {
      id: existingCrm?.id || editingCustomer?.id || Date.now(),
      customerCode: existingCrm?.customerCode || editingCustomer?.customerCode || `CUS-${String(crmCustomers.length + 1001)}`,
      name: cleanName,
      phone: normPhone,
      altPhone: formAltPhone.trim() || undefined,
      email: formEmail.trim() || undefined,
      profilePicture: formProfilePic.trim() || undefined,
      address: formAddress.trim() || 'Dhaka, Bangladesh',
      district: formDistrict.trim() || undefined,
      city: formCity.trim() || undefined,
      area: formArea.trim() || undefined,
      postalCode: formPostalCode.trim() || undefined,
      customerType: formCustomerType,
      totalOrders: existingCrm?.totalOrders ?? editingCustomer?.alvinaTotalOrders ?? 0,
      deliveredCount: existingCrm?.deliveredCount ?? editingCustomer?.alvinaDeliveredOrders ?? 0,
      cancelledCount: existingCrm?.cancelledCount ?? editingCustomer?.alvinaCancelledOrders ?? 0,
      returnedCount: existingCrm?.returnedCount ?? editingCustomer?.alvinaReturnedOrders ?? 0,
      totalSpent: existingCrm?.totalSpent ?? editingCustomer?.alvinaTotalSpent ?? 0,
      fraudRiskScore: existingCrm?.fraudRiskScore || 'Safe',
      isBlacklisted: formStatus === 'Blocked' ? true : Boolean(existingCrm?.isBlacklisted && formStatus !== 'Active'),
      status: formStatus,
      statusOverridden: formStatusOverride || formStatus === 'Blocked',
      source: formSource,
      preferredCategory: formPreferredCategory === 'All' ? undefined : formPreferredCategory,
      groupIds: formGroupIds,
      notes: formNotes.trim(),
      birthday: formBirthday || undefined,
      registeredAt: existingCrm?.registeredAt || editingCustomer?.registeredAt || nowIso,
      lastOrderDate: existingCrm?.lastOrderDate || editingCustomer?.lastOrderDate,
      externalOrdersCount: existingCrm?.externalOrdersCount,
      externalTotalSpent: existingCrm?.externalTotalSpent,
      externalLastOrderDate: existingCrm?.externalLastOrderDate,
      externalNotes: existingCrm?.externalNotes,
      importBatchId: existingCrm?.importBatchId,
      tags: Array.from(new Set([...(existingCrm?.tags || []), formSource, ...parsedTags])),
      updatedAt: nowIso,
    };

    const next = existingCrm
      ? crmCustomers.map((c) => (c.id === existingCrm.id ? record : c))
      : [record, ...crmCustomers];
    onSaveCustomers(next);

    // Sync selected groups memberPhones
    if (onSaveCustomerGroups && formGroupIds.length > 0) {
      onSaveCustomerGroups(
        customerGroups.map((g) => {
          const has = formGroupIds.includes(g.id);
          const cleanPhones = (g.memberPhones || []).map(normalizeBdPhone).filter(Boolean);
          if (has && !cleanPhones.includes(normPhone)) {
            return { ...g, memberPhones: [...cleanPhones, normPhone] };
          }
          return g;
        })
      );
    }

    // Sync selected Manual segments
    if (onSaveCustomerSegments && formManualSegIds.length > 0) {
      onSaveCustomerSegments(
        customerSegments.map((s) => {
          if (s.segmentType === 'Manual' && formManualSegIds.includes(s.id)) {
            const cleanPhones = (s.manualMemberPhones || []).map(normalizeBdPhone).filter(Boolean);
            if (!cleanPhones.includes(normPhone)) {
              return { ...s, manualMemberPhones: [...cleanPhones, normPhone] };
            }
          }
          return s;
        })
      );
    }

    onNotify?.('success', isBn ? `কাস্টমার "${record.name}" সংরক্ষিত হয়েছে।` : `Customer "${record.name}" saved.`);
    setModalOpen(false);
    if (afterMode === 'add_another') {
      resetAddForm();
      setActiveTab('add');
    } else if (afterMode === 'create_order') {
      resetAddForm();
      setActiveTab('list');
      onNavigate('create_order');
    } else {
      setActiveTab('list');
    }
  };

  const applyStatusChange = (targets: UnifiedCustomerRecord[], nextStatus: CustomerStatus, reason: string) => {
    if (!onSaveCustomers) return;
    const nowIso = new Date().toISOString();
    const targetPhones = new Set(targets.map((t) => t.normalizedPhone));
    const existingPhones = new Set(crmCustomers.map((c) => normalizeBdPhone(c.phone)));

    const updatedCrm = crmCustomers.map((c) => {
      const norm = normalizeBdPhone(c.phone);
      if (!targetPhones.has(norm)) return c;
      const isBlock = nextStatus === 'Blocked';
      return {
        ...c,
        status: nextStatus,
        statusOverridden: true,
        isBlacklisted: isBlock,
        fraudRiskScore: isBlock ? ('High Risk / Fraud' as const) : c.fraudRiskScore === 'High Risk / Fraud' && nextStatus === 'Active' ? ('Safe' as const) : c.fraudRiskScore,
        riskReviewedBy: userName,
        riskReviewedAt: nowIso,
        riskReviewNote: reason || `Status updated to ${nextStatus}`,
        updatedAt: nowIso,
      };
    });

    const missingRecords: CrmCustomer[] = targets
      .filter((t) => !existingPhones.has(t.normalizedPhone))
      .map((t) => {
        const base = ensureCrmRecord(t);
        const isBlock = nextStatus === 'Blocked';
        return {
          ...base,
          status: nextStatus,
          statusOverridden: true,
          isBlacklisted: isBlock,
          fraudRiskScore: isBlock ? 'High Risk / Fraud' : 'Safe',
          riskReviewedBy: userName,
          riskReviewedAt: nowIso,
          riskReviewNote: reason || `Status updated to ${nextStatus}`,
          updatedAt: nowIso,
        };
      });

    onSaveCustomers([...missingRecords, ...updatedCrm]);

    if (onSaveCustomerRiskLogs) {
      const logs: CustomerRiskLogEntry[] = targets.map((t, i) => ({
        id: `rlog-${Date.now()}-${i}`,
        customerPhone: t.normalizedPhone,
        customerName: t.name,
        previousLevel: t.risk.level,
        newLevel: nextStatus === 'Blocked' ? 'Critical' : 'Low',
        action: nextStatus === 'Blocked' ? 'Blocked' : nextStatus === 'Active' ? 'Activated / Unblocked' : `Set ${nextStatus}`,
        reason: reason || `Changed by ${userName}`,
        reviewedBy: userName,
        reviewedAt: nowIso,
        performedBy: userName,
        timestamp: nowIso,
      }));
      onSaveCustomerRiskLogs([...logs, ...customerRiskLogs]);
    }

    onNotify?.('success', `${targets.length} customer(s) updated to ${nextStatus}.`);
    setSelectedPhones([]);
  };

  const askStatusConfirm = (targets: UnifiedCustomerRecord[], nextStatus: CustomerStatus) => {
    const isDanger = nextStatus === 'Blocked' || nextStatus === 'Inactive';
    setConfirmState({
      open: true,
      title: `${nextStatus === 'Blocked' ? 'Block' : nextStatus === 'Inactive' ? 'Deactivate' : 'Activate'} ${targets.length} Customer(s)?`,
      description:
        nextStatus === 'Blocked'
          ? 'Blocked customers are flagged in Risk & Fraud checks and restricted from COD checkouts. An audit log will be recorded.'
          : `Confirm changing status to "${nextStatus}" for ${targets.map((t) => t.name).slice(0, 3).join(', ')}${targets.length > 3 ? ` +${targets.length - 3} more` : ''}.`,
      confirmLabel: nextStatus === 'Blocked' ? 'Confirm Block' : nextStatus === 'Inactive' ? 'Deactivate' : 'Activate',
      tone: isDanger ? 'danger' : 'primary',
      requireReason: nextStatus === 'Blocked',
      reasonPlaceholder: 'Mandatory audit reason for blocking customer...',
      onConfirm: (reason) => {
        applyStatusChange(targets, nextStatus, reason);
        setConfirmState((p) => ({ ...p, open: false }));
      },
    });
  };

  const handleToggleArchive = (c: UnifiedCustomerRecord) => {
    if (!onSaveCustomers || !canArchive) return;
    const nowIso = new Date().toISOString();
    const existing = crmCustomers.find((x) => normalizeBdPhone(x.phone) === c.normalizedPhone);
    const updated: CrmCustomer = existing
      ? {
          ...existing,
          archivedAt: c.isArchived ? undefined : nowIso,
          archivedBy: c.isArchived ? undefined : userName,
        }
      : {
          ...ensureCrmRecord(c),
          archivedAt: c.isArchived ? undefined : nowIso,
          archivedBy: c.isArchived ? undefined : userName,
        };
    const next = existing
      ? crmCustomers.map((x) => (x.id === existing.id ? updated : x))
      : [updated, ...crmCustomers];
    onSaveCustomers(next);
    onNotify?.('info', c.isArchived ? 'Customer restored from archive.' : 'Customer archived.');
  };

  const handleToggleCustomerGroup = (cust: UnifiedCustomerRecord, groupId: string) => {
    if (!canManageGroups || !onSaveCustomerGroups) return;
    const norm = cust.normalizedPhone;
    const hasMember = cust.groupIds.includes(groupId);
    onSaveCustomerGroups(
      customerGroups.map((g) => {
        if (g.id !== groupId) return g;
        const clean = (g.memberPhones || []).map(normalizeBdPhone).filter(Boolean);
        return {
          ...g,
          memberPhones: hasMember ? clean.filter((p) => p !== norm) : Array.from(new Set([...clean, norm])),
        };
      })
    );
    if (onSaveCustomers) {
      const base = ensureCrmRecord(cust);
      const nextIds = hasMember
        ? (base.groupIds || []).filter((id) => id !== groupId)
        : Array.from(new Set([...(base.groupIds || []), groupId]));
      const exists = crmCustomers.some((c) => normalizeBdPhone(c.phone) === norm);
      const updated = { ...base, groupIds: nextIds, updatedAt: new Date().toISOString() };
      onSaveCustomers(
        exists ? crmCustomers.map((c) => (normalizeBdPhone(c.phone) === norm ? updated : c)) : [updated, ...crmCustomers]
      );
    }
    onNotify?.('success', hasMember ? 'Removed from group.' : 'Assigned to group.');
  };

  const handleBulkAssignGroup = (groupId: string) => {
    if (!canManageGroups || !onSaveCustomerGroups || selectedPhones.length === 0) return;
    const selSet = new Set(selectedPhones);
    onSaveCustomerGroups(
      customerGroups.map((g) => {
        if (g.id !== groupId) return g;
        const merged = Array.from(new Set([...(g.memberPhones || []).map(normalizeBdPhone), ...selectedPhones]));
        return { ...g, memberPhones: merged };
      })
    );
    if (onSaveCustomers) {
      onSaveCustomers(
        crmCustomers.map((c) => {
          const norm = normalizeBdPhone(c.phone);
          if (!selSet.has(norm)) return c;
          return { ...c, groupIds: Array.from(new Set([...(c.groupIds || []), groupId])) };
        })
      );
    }
    setBulkGroupModalOpen(false);
    setSelectedPhones([]);
    onNotify?.('success', `Assigned ${selSet.size} customer(s) to group.`);
  };

  const handleAssignManualSegment = (cust: UnifiedCustomerRecord, segId: string) => {
    if (!onSaveCustomerSegments) return;
    const norm = cust.normalizedPhone;
    const seg = customerSegments.find((s) => s.id === segId);
    if (!seg) return;
    if (seg.segmentType !== 'Manual') {
      onNotify?.('info', `"${seg.name}" is a Dynamic rule-based segment. Manage rules in Segments.`);
      return;
    }
    const cur = (seg.manualMemberPhones || []).map(normalizeBdPhone);
    const has = cur.includes(norm);
    onSaveCustomerSegments(
      customerSegments.map((s) =>
        s.id === segId
          ? {
              ...s,
              manualMemberPhones: has ? cur.filter((p) => p !== norm) : Array.from(new Set([...cur, norm])),
              updatedAt: new Date().toISOString(),
            }
          : s
      )
    );
    onNotify?.('success', has ? `Removed from ${seg.name}` : `Assigned to ${seg.name}`);
  };

  const handleSaveQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTarget || !onSaveCustomerNotes || !noteBody.trim()) return;
    const nowIso = new Date().toISOString();
    const rec: CustomerNoteRecord = {
      id: `note-${Date.now()}`,
      customerName: noteTarget.name,
      customerCode: noteTarget.customerCode,
      phone: noteTarget.normalizedPhone,
      customerDetails: noteTarget.address,
      title: noteTitle.trim() || `${noteType} Note`,
      noteType,
      date: nowIso.slice(0, 10),
      note: noteBody.trim(),
      tags: [noteType, 'Customer List'],
      source: 'Admin',
      status: 'Open',
      createdBy: userName,
      createdAt: nowIso,
    };
    onSaveCustomerNotes([rec, ...customerNotes]);
    setNoteTarget(null);
    setNoteTitle('');
    setNoteBody('');
    onNotify?.('success', `Note saved for ${noteTarget.name}.`);
  };

  const handleApplyPersonalDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!discountTarget || !onSaveCoupon || !discCode.trim()) return;
    const cleanCode = discCode.trim().toUpperCase();
    const promo: PromoCode = {
      id: Date.now(),
      code: cleanCode,
      title: `Personal Offer — ${discountTarget.name}`,
      discountType: discType,
      discountValue: Math.max(1, Number(discVal) || 10),
      scope: 'customer_specific',
      allowedCustomerPhones: [discountTarget.normalizedPhone],
      minOrderValue: 0,
      maxUsageLimit: 1,
      perCustomerLimit: 1,
      usedCount: 0,
      startDate: new Date().toISOString().slice(0, 10),
      expiryDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      status: 'Active',
    };
    onSaveCoupon(promo);
    setDiscountTarget(null);
    setDiscCode('');
    onNotify?.('success', `Discount ${cleanCode} created & assigned to ${discountTarget.name}.`);
  };

  const buildExportPayload = (subset?: UnifiedCustomerRecord[]) => {
    const targetList = subset && subset.length > 0 ? subset : filtered;
    const columns = [
      { key: 'customerCode', label: 'Customer ID' },
      { key: 'name', label: 'Customer Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email' },
      { key: 'customerType', label: 'Customer Type' },
      { key: 'source', label: 'Source' },
      { key: 'totalOrders', label: 'Total Orders' },
      { key: 'totalSpent', label: 'Total Spending (BDT)' },
      { key: 'totalPaid', label: 'Total Paid (BDT)' },
      { key: 'totalDue', label: 'Total Due (BDT)' },
      { key: 'lastOrderDate', label: 'Last Order' },
      { key: 'status', label: 'Status' },
    ];
    const rows = targetList.map((c) => ({
      customerCode: c.customerCode,
      name: c.name,
      phone: c.phone,
      email: c.email || '',
      customerType: c.customerType,
      source: c.source,
      totalOrders: c.alvinaTotalOrders,
      totalSpent: c.alvinaTotalSpent,
      totalPaid: c.alvinaTotalPaid,
      totalDue: c.alvinaTotalDue,
      lastOrderDate: c.lastOrderDate ? c.lastOrderDate.slice(0, 10) : '',
      status: c.status,
    }));
    return { columns, rows };
  };

  const toggleSelectPhone = (norm: string) => {
    setSelectedPhones((prev) => (prev.includes(norm) ? prev.filter((p) => p !== norm) : [...prev, norm]));
  };

  const allPageSelected = paged.length > 0 && paged.every((c) => selectedPhones.includes(c.normalizedPhone));

  return (
    <div className="space-y-4">
      {/* Header & Primary Toolbar */}
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers &amp; CRM / Customers
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'কাস্টমার তালিকা ও প্রোফাইল' : 'Customers & Profiles'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'ওয়েবসাইট, শোরুম পিওএস, অ্যাডমিন অর্ডার, ম্যানুয়াল ও ইমপোর্টেড কাস্টমারদের সম্পূর্ণ ডিরেক্টরি'
              : 'Manage customer directory, account statuses, due balances, groups, segments, and direct discounts'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && onSaveStatusRules && (
            <button
              type="button"
              onClick={() => {
                setRulesDraft(statusRules);
                setRulesModalOpen(true);
              }}
              className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white hover:border-[#831843] text-xs font-semibold text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isBn ? 'স্ট্যাটাস রুলস' : 'Status Rules'}</span>
            </button>
          )}
          {canImport && (
            <button
              type="button"
              onClick={() => onNavigate('customer_import')}
              className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white hover:border-[#831843] text-xs font-semibold text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isBn ? 'ইমপোর্ট' : 'Import'}</span>
            </button>
          )}
          {canExport && (
            <>
              <button
                type="button"
                onClick={() => {
                  const { columns, rows } = buildExportPayload();
                  exportRowsToCsv(`alvina-customers-${new Date().toISOString().slice(0, 10)}.csv`, columns, rows);
                  onNotify?.('success', 'Customers exported to CSV.');
                }}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white hover:border-[#831843] text-xs font-semibold text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const { columns, rows } = buildExportPayload();
                  exportRowsToXlsx(`alvina-customers-${new Date().toISOString().slice(0, 10)}.xlsx`, 'Customers', columns, rows);
                  onNotify?.('success', 'Customers exported to Excel.');
                }}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white hover:border-[#831843] text-xs font-semibold text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
            </>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={openAddTab}
              className="px-4 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+ {isBn ? 'নতুন কাস্টমার' : 'Add Customer'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-view Tabs: Customer List | Add Customer */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[var(--admin-surface)] p-1.5 rounded-2xl border border-[var(--admin-border)] text-xs w-fit">
        <button
          type="button"
          onClick={() => {
            setProfilePhone(null);
            setActiveTab('list');
          }}
          className={`px-4 py-2 rounded-xl border transition-all cursor-pointer ${
            activeTab === 'list' && !profilePhone ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
          }`}
        >
          {isBn ? `কাস্টমার তালিকা (${filtered.length})` : `Customer List (${filtered.length})`}
        </button>
        {canCreate && (
          <button
            type="button"
            onClick={openAddTab}
            className={`px-4 py-2 rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'add' ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন কাস্টমার যোগ' : 'Add Customer'}</span>
          </button>
        )}
        {profileCustomer && (
          <button
            type="button"
            onClick={() => setActiveTab('list')}
            className={`px-4 py-2 rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 ${DEEP_TAB_ACTIVE}`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Profile: {profileCustomer.name}</span>
          </button>
        )}
      </div>

      {/* INLINE CUSTOMER PROFILE VIEW */}
      {profileCustomer && activeTab === 'list' ? (
        <div className="space-y-4">
          <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--admin-border)] pb-4">
              <div className="flex items-start gap-3.5">
                {profileCustomer.profilePicture ? (
                  <img
                    src={profileCustomer.profilePicture}
                    alt={profileCustomer.name}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-[#831843]/30"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-[#831843] text-white flex items-center justify-center text-2xl font-bold shrink-0">
                    {profileCustomer.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-[var(--admin-text)]">{profileCustomer.name}</h3>
                    <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_BADGE_MAP[profileCustomer.status]}`}>
                      {profileCustomer.status}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#831843] text-white text-[10px] font-bold">
                      {profileCustomer.customerType}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] font-semibold">
                      {profileCustomer.source}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[var(--admin-text-muted)]">
                    <span className="font-mono font-bold text-[#831843]">{profileCustomer.customerCode}</span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Phone className="w-3 h-3" /> {profileCustomer.phone}
                      {profileCustomer.altPhone ? ` / ${profileCustomer.altPhone}` : ''}
                    </span>
                    {profileCustomer.email && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3 h-3" /> {profileCustomer.email}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#831843]" />
                    <span>
                      {[profileCustomer.address, profileCustomer.area, profileCustomer.city, profileCustomer.district, profileCustomer.postalCode]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setProfilePhone(null)}
                className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to List
              </button>
            </div>

            {/* Profile Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: 'Total Orders', val: profileCustomer.alvinaTotalOrders, tone: 'text-[var(--admin-text)]' },
                { label: 'Total Spending', val: `৳${profileCustomer.alvinaTotalSpent.toLocaleString()}`, tone: 'text-[#831843]' },
                { label: 'Total Paid', val: `৳${profileCustomer.alvinaTotalPaid.toLocaleString()}`, tone: 'text-emerald-600' },
                { label: 'Total Due', val: `৳${profileCustomer.alvinaTotalDue.toLocaleString()}`, tone: 'text-amber-600' },
                { label: 'Last Order', val: profileCustomer.lastOrderDate ? profileCustomer.lastOrderDate.slice(0, 10) : '—', tone: 'text-[var(--admin-text)]' },
              ].map((s) => (
                <div key={s.label} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <div className="text-[10px] uppercase font-semibold text-[var(--admin-text-muted)]">{s.label}</div>
                  <div className={`text-lg font-bold font-mono mt-0.5 ${s.tone}`}>{s.val}</div>
                </div>
              ))}
            </div>

            {/* Profile Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--admin-border)]">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => openEditModal(profileCustomer)}
                  className="px-3 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit Profile
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('create_order')}
                className="px-3 py-2 rounded-xl border border-[#831843] text-[#831843] hover:bg-[#831843] hover:text-white font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ShoppingBag className="w-3.5 h-3.5" /> Create Order
              </button>
              {canCreateNote && (
                <button
                  type="button"
                  onClick={() => setNoteTarget(profileCustomer)}
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <StickyNote className="w-3.5 h-3.5" /> Add Note
                </button>
              )}
              {canManageGroups && (
                <button
                  type="button"
                  onClick={() => setGroupTarget(profileCustomer)}
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Users className="w-3.5 h-3.5" /> Assign Group
                </button>
              )}
              <button
                type="button"
                onClick={() => setSegmentTarget(profileCustomer)}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Layers className="w-3.5 h-3.5" /> Assign Segment
              </button>
              {canManageDiscounts && (
                <button
                  type="button"
                  onClick={() => {
                    setDiscCode(`ALV-${profileCustomer.customerCode.replace(/[^A-Z0-9]/gi, '').slice(-4)}`);
                    setDiscountTarget(profileCustomer);
                  }}
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Tag className="w-3.5 h-3.5" /> Apply Discount
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={() =>
                    askStatusConfirm(
                      [profileCustomer],
                      profileCustomer.status === 'Inactive' ? 'Active' : 'Inactive'
                    )
                  }
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-amber-600 hover:text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Power className="w-3.5 h-3.5" />
                  {profileCustomer.status === 'Inactive' ? 'Activate' : 'Deactivate'}
                </button>
              )}
              {canManageFraud && (
                <button
                  type="button"
                  onClick={() =>
                    askStatusConfirm(
                      [profileCustomer],
                      profileCustomer.isBlacklisted || profileCustomer.status === 'Blocked' ? 'Active' : 'Blocked'
                    )
                  }
                  className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer ${
                    profileCustomer.isBlacklisted || profileCustomer.status === 'Blocked'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-600 text-white'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5" />
                  {profileCustomer.isBlacklisted || profileCustomer.status === 'Blocked' ? 'Unblock' : 'Block'}
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpen360(profileCustomer.normalizedPhone)}
                className="px-3 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1.5 cursor-pointer ml-auto"
              >
                View Customer 360° →
              </button>
            </div>
          </div>
        </div>
      ) : activeTab === 'add' && canCreate ? (
        /* ADD CUSTOMER TAB */
        <form
          onSubmit={(e) => {
            e.preventDefault();
            persistCustomerForm('list');
          }}
          className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
            <div>
              <h3 className="text-base font-bold text-[var(--admin-text)]">
                {isBn ? 'নতুন কাস্টমার যোগ করুন' : 'Add New Customer'}
              </h3>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn
                  ? 'স্বয়ংক্রিয় মোবাইল ডুপ্লিকেট যাচাই সহ নতুন কাস্টমার প্রোফাইল তৈরি করুন'
                  : 'Create a customer profile manually with Bangladesh 11-digit mobile duplicate protection'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white text-[var(--admin-text)] font-semibold cursor-pointer transition-colors"
            >
              {isBn ? 'তালিকায় ফিরুন' : 'Back to List'}
            </button>
          </div>

          {duplicateMatch && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Duplicate Mobile Detected:</span>{' '}
                {duplicateMatch.name} ({duplicateMatch.customerCode}, {duplicateMatch.alvinaTotalOrders} orders). Saving will update and merge safely.
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Customer Name *</label>
              <input
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Phone Number *</label>
              <input
                required
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Alternative Phone</label>
              <input
                value={formAltPhone}
                onChange={(e) => setFormAltPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Email</label>
              <input
                type="email"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>

            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Profile Picture URL</label>
              <div className="flex gap-1.5">
                <input
                  value={formProfilePic}
                  onChange={(e) => setFormProfilePic(e.target.value)}
                  placeholder="https://... or upload"
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
                {formProfilePic && <img src={formProfilePic} alt="preview" className="w-9 h-9 rounded-xl object-cover border" />}
              </div>
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Date of Birth</label>
              <input
                type="date"
                value={formBirthday}
                onChange={(e) => setFormBirthday(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Address</label>
              <input
                value={formAddress}
                onChange={(e) => setFormAddress(e.target.value)}
                placeholder="House, Road, Block..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>

            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">District</label>
              <input
                value={formDistrict}
                onChange={(e) => setFormDistrict(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">City</label>
              <input
                value={formCity}
                onChange={(e) => setFormCity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Area</label>
              <input
                value={formArea}
                onChange={(e) => setFormArea(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Postal Code</label>
              <input
                value={formPostalCode}
                onChange={(e) => setFormPostalCode(e.target.value)}
                placeholder="1212"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)]"
              />
            </div>

            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Customer Type</label>
              <select
                value={formCustomerType}
                onChange={(e) => setFormCustomerType(e.target.value as UnifiedCustomerRecord['customerType'])}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="Regular">Regular</option>
                <option value="VIP">VIP</option>
                <option value="Wholesale">Wholesale</option>
                <option value="Online">Online</option>
                <option value="POS">Showroom / POS</option>
              </select>
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Customer Status</label>
              <select
                value={formStatus}
                onChange={(e) => {
                  setFormStatus(e.target.value as CustomerStatus);
                  setFormStatusOverride(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="Active">Active</option>
                <option value="New">New</option>
                <option value="Returning">Returning</option>
                <option value="VIP">VIP</option>
                <option value="Inactive">Inactive</option>
                <option value="Blocked">Blocked</option>
              </select>
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Customer Source</label>
              <select
                value={formSource}
                onChange={(e) => setFormSource(e.target.value as CustomerSource)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="Manual">Manual</option>
                <option value="Website">Website</option>
                <option value="Showroom / POS">Showroom / POS</option>
                <option value="Admin Order">Admin Order</option>
                <option value="Imported">Imported</option>
              </select>
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Business Category Preference</label>
              <select
                value={formPreferredCategory}
                onChange={(e) => setFormPreferredCategory(e.target.value as BusinessCategoryScope)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                {BUSINESS_CATEGORY_SCOPES.map((sc) => (
                  <option key={sc} value={sc}>{sc}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {customerGroups.length > 0 && (
              <div>
                <label className="block mb-1.5 font-semibold text-[var(--admin-text-muted)]">Assign Group(s)</label>
                <div className="flex flex-wrap gap-1.5">
                  {customerGroups.map((g) => {
                    const checked = formGroupIds.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() =>
                          setFormGroupIds((prev) => (checked ? prev.filter((id) => id !== g.id) : [...prev, g.id]))
                        }
                        className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer transition-all ${
                          checked ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                        }`}
                      >
                        {g.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {customerSegments.some((s) => s.segmentType === 'Manual') && (
              <div>
                <label className="block mb-1.5 font-semibold text-[var(--admin-text-muted)]">Assign Manual Segment(s)</label>
                <div className="flex flex-wrap gap-1.5">
                  {customerSegments
                    .filter((s) => s.segmentType === 'Manual')
                    .map((s) => {
                      const checked = formManualSegIds.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            setFormManualSegIds((prev) => (checked ? prev.filter((id) => id !== s.id) : [...prev, s.id]))
                          }
                          className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer transition-all ${
                            checked ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                          }`}
                        >
                          {s.name}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Tags (comma separated)</label>
              <input
                value={formTagsText}
                onChange={(e) => setFormTagsText(e.target.value)}
                placeholder="VIP, Bridal, Skincare Lover"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Notes</label>
              <input
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder="Internal customer note or preference..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[var(--admin-border)]">
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className="px-4 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)] font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => persistCustomerForm('add_another')}
              className="px-4 py-2 rounded-xl border border-[#831843] text-[#831843] hover:bg-[#831843] hover:text-white font-bold cursor-pointer transition-colors"
            >
              Save &amp; Add Another
            </button>
            <button
              type="button"
              onClick={() => persistCustomerForm('create_order')}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
            >
              Save &amp; Create Order
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold cursor-pointer shadow-sm"
            >
              Save Customer
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* 6 Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { id: 'All', label: isBn ? 'মোট কাস্টমার' : 'Total Customers', value: kpiStats.total, tone: 'text-[var(--admin-text)]' },
              { id: 'New', label: isBn ? 'নতুন কাস্টমার' : 'New Customers', value: kpiStats.newCount, tone: 'text-sky-600' },
              { id: 'Active', label: isBn ? 'সক্রিয় কাস্টমার' : 'Active Customers', value: kpiStats.active, tone: 'text-emerald-600' },
              { id: 'Returning', label: isBn ? 'রিটার্নিং কাস্টমার' : 'Returning Customers', value: kpiStats.returning, tone: 'text-[#831843]' },
              { id: 'VIP', label: isBn ? 'ভিআইপি কাস্টমার' : 'VIP Customers', value: kpiStats.vip, tone: 'text-amber-600' },
              { id: 'Inactive', label: isBn ? 'নিষ্ক্রিয় / ব্লক' : 'Inactive / Blocked', value: kpiStats.inactive, tone: 'text-rose-600' },
            ].map((k) => {
              const isSelected = statusFilter === k.id;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(k.id);
                    setPage(1);
                  }}
                  className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#831843] border-[#831843] text-white shadow-sm'
                      : 'bg-[var(--admin-surface)] border-[var(--admin-border)] hover:border-[#831843]/50'
                  }`}
                >
                  <div className={`text-[11px] font-semibold ${isSelected ? 'text-white/85' : 'text-[var(--admin-text-muted)]'}`}>
                    {k.label}
                  </div>
                  <div className={`text-2xl font-bold mt-1 font-mono tabular-nums ${isSelected ? 'text-white' : k.tone}`}>
                    {k.value}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Search & Filters Toolbar */}
          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
              <div className="relative lg:col-span-2">
                <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder={isBn ? 'নাম, ফোন, ইমেইল বা কাস্টমার আইডি...' : 'Search Name, Phone, Email, Customer ID...'}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="All">Status: All</option>
                <option value="Active">Active</option>
                <option value="New">New</option>
                <option value="Returning">Returning</option>
                <option value="VIP">VIP</option>
                <option value="Inactive">Inactive</option>
                <option value="Blocked">Blocked</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="All">Type: All</option>
                <option value="Regular">Regular</option>
                <option value="VIP">VIP</option>
                <option value="Wholesale">Wholesale</option>
                <option value="Online">Online</option>
                <option value="POS">Showroom / POS</option>
              </select>

              <select
                value={ordersFilter}
                onChange={(e) => {
                  setOrdersFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="All">Orders: All</option>
                <option value="zero">0 Orders</option>
                <option value="one">1 Order</option>
                <option value="two_plus">2+ Orders</option>
                <option value="five_plus">5+ Orders</option>
              </select>

              <select
                value={spendingFilter}
                onChange={(e) => {
                  setSpendingFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="All">Spending: All</option>
                <option value="under_5k">Under ৳5,000</option>
                <option value="5k_15k">৳5,000 – ৳14,999</option>
                <option value="15k_plus">৳15,000+</option>
                <option value="has_due">Has Due Balance</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="recent">Sort: Most Recent</option>
                <option value="spent">Sort: Highest Spending</option>
                <option value="orders">Sort: Most Orders</option>
                <option value="due">Sort: Highest Due</option>
                <option value="name">Sort: Name (A–Z)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <select
                value={groupFilter}
                onChange={(e) => {
                  setGroupFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="All">Group: All Groups</option>
                {customerGroups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
              <select
                value={segmentFilter}
                onChange={(e) => {
                  setSegmentFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="All">Segment: All Segments</option>
                {customerSegments.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <select
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="All">Source: All Sources</option>
                <option value="Website">Website</option>
                <option value="Showroom / POS">Showroom / POS</option>
                <option value="Admin Order">Admin Order</option>
                <option value="Manual">Manual</option>
                <option value="Imported">Imported</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  setShowArchived((p) => !p);
                  setPage(1);
                }}
                className={`px-3 py-2 rounded-xl border cursor-pointer transition-all text-left flex items-center justify-between ${
                  showArchived ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                }`}
              >
                <span>{isBn ? 'আর্কাইভসহ দেখুন' : 'Include Archived'}</span>
                <span>{showArchived ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            <div className="pt-2 border-t border-[var(--admin-border)]">
              <CrmDateRangeBar
                preset={datePreset}
                onPresetChange={(p) => {
                  setDatePreset(p);
                  setPage(1);
                }}
                fromDate={regFrom}
                toDate={regTo}
                onFromDateChange={(v) => {
                  setRegFrom(v);
                  setPage(1);
                }}
                onToDateChange={(v) => {
                  setRegTo(v);
                  setPage(1);
                }}
                categoryScope={categoryFilter}
                onCategoryScopeChange={(sc) => {
                  setCategoryFilter(sc);
                  setPage(1);
                }}
                onReset={() => {
                  setSearch('');
                  setStatusFilter('All');
                  setTypeFilter('All');
                  setSourceFilter('All');
                  setGroupFilter('All');
                  setSegmentFilter('All');
                  setCategoryFilter('All');
                  setOrdersFilter('All');
                  setSpendingFilter('All');
                  setDatePreset('all');
                  setRegFrom('');
                  setRegTo('');
                  setShowArchived(false);
                  setPage(1);
                }}
                isBn={isBn}
              />
            </div>
          </div>

          {/* Bulk Actions Bar */}
          {selectedPhones.length > 0 && (
            <div className="p-3 rounded-2xl bg-[#831843] text-white flex flex-wrap items-center justify-between gap-2 text-xs shadow-md">
              <div className="font-bold flex items-center gap-2">
                <span>{selectedPhones.length} customer(s) selected</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {canEdit && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const targets = unifiedCustomers.filter((c) => selectedPhones.includes(c.normalizedPhone));
                        askStatusConfirm(targets, 'Active');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                    >
                      Activate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const targets = unifiedCustomers.filter((c) => selectedPhones.includes(c.normalizedPhone));
                        askStatusConfirm(targets, 'Inactive');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
                    >
                      Deactivate
                    </button>
                  </>
                )}
                {canManageFraud && (
                  <button
                    type="button"
                    onClick={() => {
                      const targets = unifiedCustomers.filter((c) => selectedPhones.includes(c.normalizedPhone));
                      askStatusConfirm(targets, 'Blocked');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                  >
                    Block
                  </button>
                )}
                {canManageGroups && customerGroups.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setBulkGroupModalOpen(true)}
                    className="px-2.5 py-1 rounded-lg bg-white text-[#831843] font-bold cursor-pointer"
                  >
                    Assign Group
                  </button>
                )}
                {canExport && (
                  <button
                    type="button"
                    onClick={() => {
                      const subset = unifiedCustomers.filter((c) => selectedPhones.includes(c.normalizedPhone));
                      const { columns, rows } = buildExportPayload(subset);
                      exportRowsToCsv(`alvina-selected-customers-${new Date().toISOString().slice(0, 10)}.csv`, columns, rows);
                      onNotify?.('success', `Exported ${subset.length} selected customer(s).`);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold cursor-pointer"
                  >
                    Export Selected
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedPhones([])}
                  className="px-2.5 py-1 rounded-lg bg-black/25 hover:bg-black/40 text-white font-semibold cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Customer List Table */}
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
                  <tr>
                    <th className="p-3 w-8">
                      <input
                        type="checkbox"
                        checked={allPageSelected}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPhones(Array.from(new Set([...selectedPhones, ...paged.map((c) => c.normalizedPhone)])));
                          } else {
                            const pageSet = new Set(paged.map((c) => c.normalizedPhone));
                            setSelectedPhones((prev) => prev.filter((p) => !pageSet.has(p)));
                          }
                        }}
                        className="accent-[#831843] cursor-pointer"
                      />
                    </th>
                    <th className="p-3 whitespace-nowrap">Customer ID</th>
                    <th className="p-3 whitespace-nowrap">Customer Name</th>
                    <th className="p-3 whitespace-nowrap">Phone</th>
                    <th className="p-3 whitespace-nowrap">Email</th>
                    <th className="p-3 whitespace-nowrap">Customer Type</th>
                    <th className="p-3 text-right whitespace-nowrap">Total Orders</th>
                    <th className="p-3 text-right whitespace-nowrap">Total Spending</th>
                    <th className="p-3 text-right whitespace-nowrap">Total Due</th>
                    <th className="p-3 whitespace-nowrap">Last Order</th>
                    <th className="p-3 whitespace-nowrap">Status</th>
                    <th className="p-3 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {paged.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="p-10 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'ফিল্টার অনুযায়ী কোনো কাস্টমার পাওয়া যায়নি।' : 'No customers matched the selected filters.'}
                      </td>
                    </tr>
                  ) : (
                    paged.map((c) => {
                      const isChecked = selectedPhones.includes(c.normalizedPhone);
                      return (
                        <tr
                          key={c.normalizedPhone || c.id}
                          className={`hover:bg-[#FDF2F8]/60 dark:hover:bg-[var(--admin-surface-alt)] transition-colors ${
                            isChecked ? 'bg-[#FDF2F8]/50' : ''
                          } ${c.isArchived ? 'opacity-60' : ''}`}
                        >
                          <td className="p-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleSelectPhone(c.normalizedPhone)}
                              className="accent-[#831843] cursor-pointer"
                            />
                          </td>
                          <td className="p-3 font-mono font-bold text-[#831843] whitespace-nowrap">{c.customerCode}</td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => setProfilePhone(c.normalizedPhone)}
                              className="font-bold text-[var(--admin-text)] hover:text-[#831843] text-left cursor-pointer"
                            >
                              {c.name}
                            </button>
                            {c.groupNames.length > 0 && (
                              <div className="text-[10px] text-[var(--admin-text-muted)] truncate max-w-[160px]">
                                {c.groupNames.join(', ')}
                              </div>
                            )}
                          </td>
                          <td className="p-3 font-mono text-[var(--admin-text)] whitespace-nowrap">{c.phone}</td>
                          <td className="p-3 text-[var(--admin-text-muted)] max-w-[150px] truncate">{c.email || '—'}</td>
                          <td className="p-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] font-semibold">
                              {c.customerType}
                            </span>
                          </td>
                          <td className="p-3 text-right font-mono tabular-nums font-bold">{c.alvinaTotalOrders}</td>
                          <td className="p-3 text-right font-mono tabular-nums font-bold text-[#831843] whitespace-nowrap">
                            ৳{c.alvinaTotalSpent.toLocaleString()}
                          </td>
                          <td className="p-3 text-right font-mono tabular-nums font-bold text-amber-600 whitespace-nowrap">
                            ৳{c.alvinaTotalDue.toLocaleString()}
                          </td>
                          <td className="p-3 font-mono text-[11px] text-[var(--admin-text-muted)] whitespace-nowrap">
                            {c.lastOrderDate ? c.lastOrderDate.slice(0, 10) : '—'}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${STATUS_BADGE_MAP[c.status]}`}>
                              {c.status}
                            </span>
                          </td>
                          <td className="p-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setProfilePhone(c.normalizedPhone)}
                                title="View Profile"
                                className="px-2 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white text-[10px] font-bold cursor-pointer transition-colors"
                              >
                                Profile
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpen360(c.normalizedPhone)}
                                title="Customer 360°"
                                className="px-2 py-1 rounded-lg bg-[#831843] hover:bg-[#6B1236] text-white text-[10px] font-bold cursor-pointer"
                              >
                                360°
                              </button>
                              {onOpenPurchaseHistory && (
                                <button
                                  type="button"
                                  onClick={() => onOpenPurchaseHistory(c.normalizedPhone)}
                                  title="Purchase History"
                                  className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer transition-colors"
                                >
                                  <History className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenQuickDrawer(c.normalizedPhone)}
                                title="Quick Drawer"
                                className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => openEditModal(c)}
                                  title="Edit"
                                  className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer transition-colors"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canCreateNote && (
                                <button
                                  type="button"
                                  onClick={() => setNoteTarget(c)}
                                  title="Add Note"
                                  className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer transition-colors"
                                >
                                  <StickyNote className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canManageGroups && (
                                <button
                                  type="button"
                                  onClick={() => setGroupTarget(c)}
                                  title="Assign Group"
                                  className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer transition-colors"
                                >
                                  <Users className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canManageDiscounts && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDiscCode(`ALV-${c.customerCode.replace(/[^A-Z0-9]/gi, '').slice(-4)}`);
                                    setDiscountTarget(c);
                                  }}
                                  title="Apply Discount"
                                  className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer transition-colors"
                                >
                                  <Tag className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => askStatusConfirm([c], c.status === 'Inactive' ? 'Active' : 'Inactive')}
                                  title={c.status === 'Inactive' ? 'Activate' : 'Deactivate'}
                                  className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-amber-600 hover:text-white cursor-pointer transition-colors"
                                >
                                  <Power className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {canManageFraud && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    askStatusConfirm([c], c.isBlacklisted || c.status === 'Blocked' ? 'Active' : 'Blocked')
                                  }
                                  title={c.isBlacklisted || c.status === 'Blocked' ? 'Unblock' : 'Block'}
                                  className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                                    c.isBlacklisted || c.status === 'Blocked'
                                      ? 'border-emerald-500/40 text-emerald-600 hover:bg-emerald-600 hover:text-white'
                                      : 'border-rose-500/40 text-rose-600 hover:bg-rose-600 hover:text-white'
                                  }`}
                                >
                                  {c.isBlacklisted || c.status === 'Blocked' ? (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  ) : (
                                    <Ban className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                              {canArchive && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleArchive(c)}
                                  title={c.isArchived ? 'Restore' : 'Archive'}
                                  className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-rose-600 hover:text-white cursor-pointer transition-colors"
                                >
                                  {c.isArchived ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center justify-between text-xs">
              <span className="text-[var(--admin-text-muted)] font-mono tabular-nums">
                Showing {paged.length} of {filtered.length} · Page {page} / {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[#831843] hover:text-white disabled:opacity-40 cursor-pointer flex items-center gap-1 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[#831843] hover:text-white disabled:opacity-40 cursor-pointer flex items-center gap-1 transition-colors"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Edit Customer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              persistCustomerForm('list');
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-base font-bold text-[var(--admin-text)]">
                {editingCustomer ? `Edit Customer (${editingCustomer.customerCode})` : 'Add Customer'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded-lg cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Customer Name *</label>
                <input required value={formName} onChange={(e) => setFormName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Phone *</label>
                <input required value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Alt Phone</label>
                <input value={formAltPhone} onChange={(e) => setFormAltPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Email</label>
                <input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div className="sm:col-span-2">
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Address</label>
                <input value={formAddress} onChange={(e) => setFormAddress(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">District</label>
                <input value={formDistrict} onChange={(e) => setFormDistrict(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">City / Area</label>
                <input value={formArea} onChange={(e) => setFormArea(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Customer Type</label>
                <select value={formCustomerType} onChange={(e) => setFormCustomerType(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="Regular">Regular</option>
                  <option value="VIP">VIP</option>
                  <option value="Wholesale">Wholesale</option>
                  <option value="Online">Online</option>
                  <option value="POS">POS</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Status</label>
                <select
                  value={formStatus}
                  onChange={(e) => {
                    setFormStatus(e.target.value as CustomerStatus);
                    setFormStatusOverride(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="Active">Active</option>
                  <option value="New">New</option>
                  <option value="Returning">Returning</option>
                  <option value="VIP">VIP</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Blocked">Blocked</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Notes</label>
              <textarea rows={2} value={formNotes} onChange={(e) => setFormNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">Save Changes</button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Add Note Modal */}
      {noteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setNoteTarget(null)}>
          <form onSubmit={handleSaveQuickNote} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Add Note — {noteTarget.name}</h3>
              <button type="button" onClick={() => setNoteTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Note Title" className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              <select value={noteType} onChange={(e) => setNoteType(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <option value="Internal">Internal</option>
                <option value="Support">Support</option>
                <option value="Order">Order</option>
                <option value="Follow-up">Follow-up</option>
                <option value="Important">Important</option>
              </select>
            </div>
            <textarea required rows={3} value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Write note..." className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setNoteTarget(null)} className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#831843] text-white font-bold cursor-pointer">Save Note</button>
            </div>
          </form>
        </div>
      )}

      {/* Assign Group Modal */}
      {groupTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setGroupTarget(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Assign Group — {groupTarget.name}</h3>
              <button type="button" onClick={() => setGroupTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {customerGroups.length === 0 ? (
                <div className="py-6 text-center text-[var(--admin-text-muted)]">No groups created yet.</div>
              ) : (
                customerGroups.map((g) => {
                  const active = groupTarget.groupIds.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handleToggleCustomerGroup(groupTarget, g.id)}
                      className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                        active ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                      }`}
                    >
                      <span>{g.name} ({g.discountPercent || 0}% off)</span>
                      <span>{active ? 'Assigned ✓' : 'Assign'}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bulk Assign Group Modal */}
      {bulkGroupModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setBulkGroupModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Assign {selectedPhones.length} Customer(s) to Group</h3>
              <button type="button" onClick={() => setBulkGroupModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1.5">
              {customerGroups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleBulkAssignGroup(g.id)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>{g.name}</span>
                  <Plus className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Assign Segment Modal */}
      {segmentTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSegmentTarget(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Customer Segments — {segmentTarget.name}</h3>
              <button type="button" onClick={() => setSegmentTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {customerSegments.map((s) => {
                const isMember = evaluateSegmentCustomers(s, [segmentTarget]).length > 0;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleAssignManualSegment(segmentTarget, s.id)}
                    className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between cursor-pointer ${
                      isMember ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                    }`}
                  >
                    <span>
                      {s.name} <span className="opacity-70 text-[10px]">({s.segmentType || 'Dynamic'})</span>
                    </span>
                    <span>{isMember ? 'Matched ✓' : s.segmentType === 'Manual' ? 'Add' : 'Dynamic'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Apply Direct Discount Modal */}
      {discountTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setDiscountTarget(null)}>
          <form onSubmit={handleApplyPersonalDiscount} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Apply Discount — {discountTarget.name}</h3>
              <button type="button" onClick={() => setDiscountTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block mb-1 text-[var(--admin-text-muted)]">Promo Code *</label>
              <input required value={discCode} onChange={(e) => setDiscCode(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono uppercase" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={discType} onChange={(e) => setDiscType(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed (৳)</option>
              </select>
              <input type="number" min={1} required value={discVal} onChange={(e) => setDiscVal(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </div>
            {coupons.length > 0 && (
              <div className="text-[11px] text-[var(--admin-text-muted)]">
                Existing active coupons: {coupons.filter((c) => c.status === 'Active').slice(0, 3).map((c) => c.code).join(', ')}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDiscountTarget(null)} className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#831843] text-white font-bold cursor-pointer">Assign Discount</button>
            </div>
          </form>
        </div>
      )}

      {/* Status Rules Modal */}
      {rulesModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setRulesModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#831843]" />
                <span>Configurable Customer Status Rules</span>
              </h3>
              <button type="button" onClick={() => setRulesModalOpen(false)} className="p-1 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">New Customer Within (Days)</label>
                <input type="number" min={1} value={rulesDraft.newWithinDays ?? 30} onChange={(e) => setRulesDraft({ ...rulesDraft, newWithinDays: Number(e.target.value) || 30 })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Returning Min Orders</label>
                <input type="number" min={2} value={rulesDraft.returningMinOrders ?? 2} onChange={(e) => setRulesDraft({ ...rulesDraft, returningMinOrders: Number(e.target.value) || 2 })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">VIP Min Spend (৳)</label>
                <input type="number" min={1000} value={rulesDraft.vipMinSpent ?? 15000} onChange={(e) => setRulesDraft({ ...rulesDraft, vipMinSpent: Number(e.target.value) || 15000 })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">VIP Min Orders</label>
                <input type="number" min={2} value={rulesDraft.vipMinOrders ?? 5} onChange={(e) => setRulesDraft({ ...rulesDraft, vipMinOrders: Number(e.target.value) || 5 })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Inactive After (Days)</label>
                <input type="number" min={14} value={rulesDraft.inactiveAfterDays ?? 90} onChange={(e) => setRulesDraft({ ...rulesDraft, inactiveAfterDays: Number(e.target.value) || 90 })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <label className="flex items-center gap-2 pt-5 cursor-pointer">
                <input type="checkbox" checked={Boolean(rulesDraft.autoUpgradeVip ?? true)} onChange={(e) => setRulesDraft({ ...rulesDraft, autoUpgradeVip: e.target.checked })} className="accent-[#831843]" />
                <span>Auto-Upgrade VIP</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setRulesModalOpen(false)} className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button
                type="button"
                onClick={() => {
                  onSaveStatusRules?.(rulesDraft);
                  setRulesModalOpen(false);
                  onNotify?.('success', 'Customer status rules updated.');
                }}
                className="px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Save Rules
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      <ConfirmActionModal
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        tone={confirmState.tone}
        requireReason={confirmState.requireReason}
        reasonPlaceholder={confirmState.reasonPlaceholder}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((p) => ({ ...p, open: false }))}
      />
    </div>
  );
};
