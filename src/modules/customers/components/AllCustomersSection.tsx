import React, { useEffect, useMemo, useState } from 'react';
import {
  BusinessCategoryScope,
  CrmCustomer,
  CustomerGroupRecord,
  CustomerSegmentRecord,
  CustomerStatus,
  CustomerSource,
  CustomerStatusRuleConfig,
  Language,
} from '../../../types';
import { BUSINESS_CATEGORY_SCOPES } from '../../../utils/businessCategory';
import {
  UnifiedCustomerRecord,
  evaluateSegmentCustomers,
  exportRowsToCsv,
  exportRowsToXlsx,
  isValidBdPhone,
  normalizeBdPhone,
} from '../utils/crmUtils';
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
} from 'lucide-react';

interface AllCustomersSectionProps {
  unifiedCustomers: UnifiedCustomerRecord[];
  crmCustomers: CrmCustomer[];
  customerGroups: CustomerGroupRecord[];
  customerSegments: CustomerSegmentRecord[];
  statusRules: CustomerStatusRuleConfig;
  onSaveCustomers?: (next: CrmCustomer[]) => void;
  onSaveStatusRules?: (next: CustomerStatusRuleConfig) => void;
  onOpenQuickDrawer: (phone: string) => void;
  onOpen360: (phone: string) => void;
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
  statusRules,
  onSaveCustomers,
  onSaveStatusRules,
  onOpenQuickDrawer,
  onOpen360,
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

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [groupFilter, setGroupFilter] = useState<string>('All');
  const [segmentFilter, setSegmentFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<BusinessCategoryScope>('All');
  const [purchaseTierFilter, setPurchaseTierFilter] = useState<string>('All');
  const [regFrom, setRegFrom] = useState('');
  const [regTo, setRegTo] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [sortBy, setSortBy] = useState<'recent' | 'spent' | 'orders' | 'name'>('recent');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  // Page Tab ('list' | 'add') & Add / Edit Customer Modal
  const [activeTab, setActiveTab] = useState<'list' | 'add'>(() => (initialOpenAdd && canCreate ? 'add' : 'list'));
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<UnifiedCustomerRecord | null>(null);
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formDistrict, setFormDistrict] = useState('');
  const [formArea, setFormArea] = useState('');
  const [formSource, setFormSource] = useState<CustomerSource>('Manual');
  const [formStatus, setFormStatus] = useState<CustomerStatus>('Active');
  const [formPreferredCategory, setFormPreferredCategory] = useState<BusinessCategoryScope>('All');
  const [formStatusOverride, setFormStatusOverride] = useState(false);
  const [formGroupIds, setFormGroupIds] = useState<string[]>([]);
  const [formNotes, setFormNotes] = useState('');
  const [formBirthday, setFormBirthday] = useState('');

  // Status Rules Modal
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [rulesDraft, setRulesDraft] = useState<CustomerStatusRuleConfig>(statusRules);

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = unifiedCustomers.filter((c) => {
      if (!showArchived && c.isArchived) return false;
      if (sourceFilter !== 'All' && c.source !== sourceFilter) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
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

      if (purchaseTierFilter === 'no_orders' && c.alvinaTotalOrders > 0) return false;
      if (purchaseTierFilter === 'repeat' && c.alvinaTotalOrders < 2) return false;
      if (purchaseTierFilter === 'high_value' && c.alvinaTotalSpent < 10000) return false;
      if (purchaseTierFilter === 'has_cancelled' && c.alvinaCancelledOrders === 0) return false;

      const regDay = (c.registeredAt || '').slice(0, 10);
      if (regFrom && regDay && regDay < regFrom) return false;
      if (regTo && regDay && regDay > regTo) return false;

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
          c.customerCode.toLowerCase().includes(q) ||
          (c.email || '').toLowerCase().includes(q);
        if (!textMatch && !orderIdMatch) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'spent') return b.alvinaTotalSpent - a.alvinaTotalSpent;
      if (sortBy === 'orders') return b.alvinaTotalOrders - a.alvinaTotalOrders;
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
    groupFilter,
    segmentMatchPhoneSet,
    categoryFilter,
    purchaseTierFilter,
    regFrom,
    regTo,
    search,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const resetAddForm = () => {
    setEditingCustomer(null);
    setFormName('');
    setFormPhone('');
    setFormEmail('');
    setFormAddress('');
    setFormDistrict('Dhaka');
    setFormArea('');
    setFormSource('Manual');
    setFormStatus('Active');
    setFormPreferredCategory('All');
    setFormStatusOverride(false);
    setFormGroupIds([]);
    setFormNotes('');
    setFormBirthday('');
  };

  const openAddTab = () => {
    resetAddForm();
    setModalOpen(false);
    setActiveTab('add');
  };

  const openEditModal = (c: UnifiedCustomerRecord) => {
    setEditingCustomer(c);
    setFormName(c.name);
    setFormPhone(c.phone);
    setFormEmail(c.email || '');
    setFormAddress(c.address);
    setFormDistrict(c.district || '');
    setFormArea(c.area || '');
    setFormSource(c.source);
    setFormStatus(c.status);
    setFormPreferredCategory(c.crmRecord?.preferredCategory || 'All');
    setFormStatusOverride(c.statusOverridden);
    setFormGroupIds(c.groupIds);
    setFormNotes(c.notes || '');
    setFormBirthday(c.birthday || '');
    setModalOpen(true);
  };

  const handleSubmitCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveCustomers) return;
    const cleanName = formName.trim();
    const normPhone = normalizeBdPhone(formPhone);
    if (!cleanName || !isValidBdPhone(formPhone)) {
      onNotify?.('error', isBn ? 'সঠিক নাম ও ১১ ডিজিটের মোবাইল নম্বর দিন।' : 'Enter a valid name and Bangladesh mobile number.');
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
          : `Customer "${existingCrm.name}" already exists for ${normPhone}. Updating record instead of duplicating.`
      );
    }

    const nowIso = new Date().toISOString();
    const record: CrmCustomer = {
      id: existingCrm?.id || editingCustomer?.id || Date.now(),
      customerCode: existingCrm?.customerCode || editingCustomer?.customerCode || `CUS-${String(crmCustomers.length + 1001)}`,
      name: cleanName,
      phone: normPhone,
      email: formEmail.trim() || undefined,
      address: formAddress.trim() || 'Dhaka, Bangladesh',
      district: formDistrict.trim() || undefined,
      area: formArea.trim() || undefined,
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
      tags: Array.from(new Set([...(existingCrm?.tags || []), formSource])),
    };

    const next = existingCrm
      ? crmCustomers.map((c) => (c.id === existingCrm.id ? record : c))
      : [record, ...crmCustomers];
    onSaveCustomers(next);
    setModalOpen(false);
    setActiveTab('list');
    onNotify?.('success', isBn ? 'কাস্টমার তথ্য সংরক্ষিত হয়েছে।' : `Customer "${record.name}" saved.`);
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
          id: c.id,
          customerCode: c.customerCode,
          name: c.name,
          phone: c.normalizedPhone,
          email: c.email,
          address: c.address,
          totalOrders: c.alvinaTotalOrders,
          deliveredCount: c.alvinaDeliveredOrders,
          cancelledCount: c.alvinaCancelledOrders,
          totalSpent: c.alvinaTotalSpent,
          fraudRiskScore: 'Safe',
          isBlacklisted: c.isBlacklisted,
          status: c.status,
          source: c.source,
          archivedAt: c.isArchived ? undefined : nowIso,
          archivedBy: c.isArchived ? undefined : userName,
          tags: c.tags || [],
          registeredAt: c.registeredAt,
        };
    const next = existing
      ? crmCustomers.map((x) => (x.id === existing.id ? updated : x))
      : [updated, ...crmCustomers];
    onSaveCustomers(next);
    onNotify?.(
      'info',
      c.isArchived
        ? isBn ? 'কাস্টমার আর্কাইভ থেকে পুনরুদ্ধার করা হয়েছে।' : 'Customer restored from archive.'
        : isBn ? 'কাস্টমার আর্কাইভ করা হয়েছে।' : 'Customer archived.'
    );
  };

  const buildExportPayload = () => {
    const columns = [
      { key: 'customerCode', label: 'Customer ID' },
      { key: 'name', label: 'Customer Name' },
      { key: 'phone', label: 'Mobile Number' },
      { key: 'email', label: 'Email' },
      { key: 'source', label: 'Customer Source' },
      { key: 'status', label: 'Customer Status' },
      { key: 'totalOrders', label: 'ALVINA Total Orders' },
      { key: 'deliveredOrders', label: 'Delivered Orders' },
      { key: 'cancelledOrders', label: 'Cancelled Orders' },
      { key: 'totalSpent', label: 'Total Purchase Amount (BDT)' },
      { key: 'lastOrderDate', label: 'Last Order Date' },
      { key: 'registeredAt', label: 'Registration Date' },
      { key: 'groups', label: 'Groups' },
      { key: 'externalOrders', label: 'Imported External Orders (Isolated)' },
      { key: 'externalSpent', label: 'Imported External Spend (Isolated)' },
    ];
    const rows = filtered.map((c) => ({
      customerCode: c.customerCode,
      name: c.name,
      phone: c.phone,
      email: c.email || '',
      source: c.source,
      status: c.status,
      totalOrders: c.alvinaTotalOrders,
      deliveredOrders: c.alvinaDeliveredOrders,
      cancelledOrders: c.alvinaCancelledOrders,
      totalSpent: c.alvinaTotalSpent,
      lastOrderDate: c.lastOrderDate ? c.lastOrderDate.slice(0, 10) : '',
      registeredAt: (c.registeredAt || '').slice(0, 10),
      groups: c.groupNames.join('; '),
      externalOrders: c.externalOrdersCount,
      externalSpent: c.externalTotalSpent,
    }));
    return { columns, rows };
  };

  const kpiStats = useMemo(() => {
    const activeList = unifiedCustomers.filter((c) => !c.isArchived);
    return {
      total: activeList.length,
      vip: activeList.filter((c) => c.status === 'VIP').length,
      returning: activeList.filter((c) => c.status === 'Returning').length,
      blocked: activeList.filter((c) => c.status === 'Blocked' || c.isBlacklisted).length,
    };
  }, [unifiedCustomers]);

  return (
    <div className="space-y-4">
      {/* Header & Primary Toolbar */}
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers & CRM / All Customers
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'সকল কাস্টমার ডিরেক্টরি' : 'All Customers'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'ওয়েবসাইট, শোরুম পিওএস, অ্যাডমিন অর্ডার, ম্যানুয়াল ও ইমপোর্টেড কাস্টমারের একীভূত ডিরেক্টরি'
              : 'Centralized directory uniting Website, Showroom POS, Admin Orders, Manual & Imported customers via normalized BD mobile'}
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
              className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] hover:border-[#F9A8D4] text-xs font-semibold text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isBn ? 'স্ট্যাটাস রুলস' : 'Status Rules'}</span>
            </button>
          )}
          {canImport && (
            <button
              type="button"
              onClick={() => onNavigate('customer_import')}
              className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] hover:border-[#F9A8D4] text-xs font-semibold text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer transition-colors"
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
                  onNotify?.('success', isBn ? 'CSV এক্সপোর্ট সম্পন্ন' : 'Customers exported to CSV.');
                }}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] hover:border-[#F9A8D4] text-xs font-semibold text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const { columns, rows } = buildExportPayload();
                  exportRowsToXlsx(`alvina-customers-${new Date().toISOString().slice(0, 10)}.xlsx`, 'All Customers', columns, rows);
                  onNotify?.('success', isBn ? 'Excel এক্সপোর্ট সম্পন্ন' : 'Customers exported to Excel.');
                }}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] hover:border-[#F9A8D4] text-xs font-semibold text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer transition-colors"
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
              className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{isBn ? 'কাস্টমার যোগ করুন' : 'Add Customer'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-view Tabs: Customer List | Add Customer */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[var(--admin-surface)] p-1.5 rounded-2xl border border-[var(--admin-border)] text-xs w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('list')}
          className={`px-3.5 py-1.5 rounded-xl font-semibold border transition-colors cursor-pointer ${
            activeTab === 'list'
              ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
              : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[#FDF2F8]/50'
          }`}
        >
          {isBn ? `কাস্টমার তালিকা (${filtered.length})` : `Customer List (${filtered.length})`}
        </button>
        {canCreate && (
          <button
            type="button"
            onClick={openAddTab}
            className={`px-3.5 py-1.5 rounded-xl font-semibold border transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'add'
                ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[#FDF2F8]/50'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন কাস্টমার যোগ' : 'Add Customer'}</span>
          </button>
        )}
      </div>

      {activeTab === 'add' && canCreate ? (
        <form
          onSubmit={handleSubmitCustomer}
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
                  : 'Create a unified customer record with automatic mobile duplicate protection'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)] font-semibold cursor-pointer"
            >
              {isBn ? 'তালিকায় ফিরুন' : 'Back to List'}
            </button>
          </div>

          {duplicateMatch && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Duplicate Mobile Detected:</span>{' '}
                {duplicateMatch.name} ({duplicateMatch.customerCode}, {duplicateMatch.alvinaTotalOrders} orders). Saving will update and merge safely without creating a duplicate customer.
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'কাস্টমার নাম *' : 'Customer Name *'}
              </label>
              <input
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
              </label>
              <input
                required
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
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
            <div className="sm:col-span-2">
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'পূর্ণ ঠিকানা' : 'Delivery Address'}
              </label>
              <input
                value={formAddress}
                onChange={(e) => setFormAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'জন্মদিন' : 'Birthday'}
              </label>
              <input
                type="date"
                value={formBirthday}
                onChange={(e) => setFormBirthday(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'জেলা' : 'District'}
              </label>
              <input
                value={formDistrict}
                onChange={(e) => setFormDistrict(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'এলাকা' : 'Area'}
              </label>
              <input
                value={formArea}
                onChange={(e) => setFormArea(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'কাস্টমার সোর্স' : 'Customer Source'}
              </label>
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
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'কাস্টমার স্ট্যাটাস' : 'Customer Status'}
              </label>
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
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'পছন্দের বিজনেস ডিভিশন' : 'Preferred Business Division'}
              </label>
              <select
                value={formPreferredCategory}
                onChange={(e) => setFormPreferredCategory(e.target.value as BusinessCategoryScope)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                {BUSINESS_CATEGORY_SCOPES.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {customerGroups.length > 0 && (
            <div>
              <label className="block mb-1.5 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'কাস্টমার গ্রুপসমূহ' : 'Assign Customer Groups'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {customerGroups.map((g) => {
                  const checked = formGroupIds.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() =>
                        setFormGroupIds((prev) =>
                          checked ? prev.filter((id) => id !== g.id) : [...prev, g.id]
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                        checked
                          ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]'
                          : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                      }`}
                    >
                      {g.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
              {isBn ? 'নোট' : 'Internal Profile Notes'}
            </label>
            <textarea
              rows={2}
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className="px-4 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)] font-semibold cursor-pointer"
            >
              {isBn ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] font-bold cursor-pointer"
            >
              {isBn ? 'কাস্টমার সংরক্ষণ করুন' : 'Save Customer'}
            </button>
          </div>
        </form>
      ) : (
        <>
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: isBn ? 'সক্রিয় কাস্টমার' : 'Total Customers', value: kpiStats.total, tone: 'text-[var(--admin-text)]' },
          { label: isBn ? 'ভিআইপি কাস্টমার' : 'VIP Tier', value: kpiStats.vip, tone: 'text-amber-600 dark:text-amber-400' },
          { label: isBn ? 'রিটার্নিং ক্রেতা' : 'Returning Buyers', value: kpiStats.returning, tone: 'text-[#831843]' },
          { label: isBn ? 'ব্লকড কাস্টমার' : 'Blocked Accounts', value: kpiStats.blocked, tone: 'text-rose-600 dark:text-rose-400' },
        ].map((k) => (
          <div key={k.label} className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] font-semibold text-[var(--admin-text-muted)]">{k.label}</div>
            <div className={`text-2xl font-bold mt-1 font-mono tabular-nums ${k.tone}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Filters Toolbar */}
      <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={isBn ? 'নাম, মোবাইল, কাস্টমার আইডি বা অর্ডার আইডি...' : 'Search name, mobile, Customer ID, Order ID...'}
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            />
          </div>

          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="All">{isBn ? 'সব সোর্স' : 'All Sources'}</option>
            <option value="Website">Website</option>
            <option value="Showroom / POS">Showroom / POS</option>
            <option value="Admin Order">Admin Order</option>
            <option value="Manual">Manual</option>
            <option value="Imported">Imported</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="All">{isBn ? 'সব স্ট্যাটাস' : 'All Statuses'}</option>
            <option value="Active">Active</option>
            <option value="New">New</option>
            <option value="Returning">Returning</option>
            <option value="VIP">VIP</option>
            <option value="Inactive">Inactive</option>
            <option value="Blocked">Blocked</option>
          </select>

          <select
            value={groupFilter}
            onChange={(e) => {
              setGroupFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="All">{isBn ? 'সব গ্রুপ' : 'All Groups'}</option>
            {customerGroups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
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
            <option value="All">{isBn ? 'সব সেগমেন্ট' : 'All Segments'}</option>
            {customerSegments.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-[var(--admin-border)]">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value as BusinessCategoryScope);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold"
            >
              {BUSINESS_CATEGORY_SCOPES.map((sc) => (
                <option key={sc} value={sc}>
                  {sc === 'All' ? (isBn ? 'ডিভিশন: সব' : 'Division: All') : sc}
                </option>
              ))}
            </select>
            <select
              value={purchaseTierFilter}
              onChange={(e) => {
                setPurchaseTierFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              <option value="All">{isBn ? 'ক্রয় ইতিহাস: সব' : 'Purchase History: All'}</option>
              <option value="no_orders">{isBn ? 'কোনো অর্ডার নেই' : 'Registered / Zero Orders'}</option>
              <option value="repeat">{isBn ? 'রিপিট ক্রেতা (২+ অর্ডার)' : 'Repeat Buyers (2+ Orders)'}</option>
              <option value="high_value">{isBn ? 'উচ্চ ব্যয় (৳১০,০০০+)' : 'High Value (৳10,000+)'}</option>
              <option value="has_cancelled">{isBn ? 'বাতিলকৃত অর্ডার আছে' : 'Has Cancelled Orders'}</option>
            </select>

            <div className="flex items-center gap-1.5 text-[11px] text-[var(--admin-text-muted)]">
              <span>{isBn ? 'নিবন্ধন:' : 'Reg:'}</span>
              <input
                type="date"
                value={regFrom}
                onChange={(e) => {
                  setRegFrom(e.target.value);
                  setPage(1);
                }}
                className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
              <span>–</span>
              <input
                type="date"
                value={regTo}
                onChange={(e) => {
                  setRegTo(e.target.value);
                  setPage(1);
                }}
                className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>

            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] cursor-pointer text-[var(--admin-text)]">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => {
                  setShowArchived(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#EC4899]"
              />
              <span>{isBn ? 'আর্কাইভ দেখুন' : 'Show Archived'}</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              <option value="recent">{isBn ? 'সাম্প্রতিক কার্যক্রম' : 'Sort: Most Recent'}</option>
              <option value="spent">{isBn ? 'সর্বোচ্চ ক্রয়' : 'Sort: Highest Spend'}</option>
              <option value="orders">{isBn ? 'সর্বোচ্চ অর্ডার' : 'Sort: Most Orders'}</option>
              <option value="name">{isBn ? 'নাম (A-Z)' : 'Sort: Name (A–Z)'}</option>
            </select>
            <span className="font-mono text-[11px] text-[var(--admin-text-muted)] tabular-nums">
              {filtered.length} {isBn ? 'জন' : 'customers'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Directory Table (All 12 Requested Columns) */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3 whitespace-nowrap">{isBn ? 'কাস্টমার আইডি' : 'Customer ID'}</th>
                <th className="p-3 whitespace-nowrap">{isBn ? 'কাস্টমার নাম' : 'Customer Name'}</th>
                <th className="p-3 whitespace-nowrap">{isBn ? 'মোবাইল নম্বর' : 'Mobile Number'}</th>
                <th className="p-3 whitespace-nowrap">{isBn ? 'সোর্স' : 'Customer Source'}</th>
                <th className="p-3 text-right whitespace-nowrap">{isBn ? 'মোট অর্ডার' : 'Total Orders'}</th>
                <th className="p-3 text-right whitespace-nowrap">{isBn ? 'ডেলিভার্ড' : 'Delivered Orders'}</th>
                <th className="p-3 text-right whitespace-nowrap">{isBn ? 'বাতিল' : 'Cancelled Orders'}</th>
                <th className="p-3 text-right whitespace-nowrap">{isBn ? 'মোট ক্রয়' : 'Total Purchase Amount'}</th>
                <th className="p-3 whitespace-nowrap">{isBn ? 'শেষ অর্ডার' : 'Last Order Date'}</th>
                <th className="p-3 whitespace-nowrap">{isBn ? 'স্ট্যাটাস' : 'Customer Status'}</th>
                <th className="p-3 whitespace-nowrap">{isBn ? 'নিবন্ধন তারিখ' : 'Registration Date'}</th>
                <th className="p-3 text-right whitespace-nowrap">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={12} className="p-10 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'ফিল্টার অনুযায়ী কোনো কাস্টমার পাওয়া যায়নি।' : 'No customers matched the selected criteria.'}
                  </td>
                </tr>
              ) : (
                paged.map((c) => (
                  <tr
                    key={c.normalizedPhone || c.id}
                    className={`hover:bg-[#FDF2F8]/60 dark:hover:bg-[var(--admin-surface-alt)] transition-colors ${
                      c.isArchived ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="p-3 font-mono font-bold text-[#831843] whitespace-nowrap">
                      {c.customerCode}
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => onOpen360(c.normalizedPhone)}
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
                    <td className="p-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] font-semibold text-[var(--admin-text)]">
                        {c.source}
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold text-[var(--admin-text)]">
                      {c.alvinaTotalOrders}
                      {c.externalOrdersCount > 0 && (
                        <span
                          title={`Imported external: ${c.externalOrdersCount}`}
                          className="block text-[9px] text-[var(--admin-text-muted)] font-normal"
                        >
                          +{c.externalOrdersCount} ext
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                      {c.alvinaDeliveredOrders}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-rose-600 dark:text-rose-400 font-semibold">
                      {c.alvinaCancelledOrders}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold text-[var(--admin-text)] whitespace-nowrap">
                      ৳{c.alvinaTotalSpent.toLocaleString()}
                      {c.externalTotalSpent > 0 && (
                        <span
                          title="External imported spend (isolated from ALVINA totals)"
                          className="block text-[9px] text-[var(--admin-text-muted)] font-normal"
                        >
                          ext ৳{c.externalTotalSpent.toLocaleString()}
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-mono text-[11px] text-[var(--admin-text-muted)] whitespace-nowrap">
                      {c.lastOrderDate ? c.lastOrderDate.slice(0, 10) : '—'}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${STATUS_BADGE_MAP[c.status]}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[11px] text-[var(--admin-text-muted)] whitespace-nowrap">
                      {(c.registeredAt || '').slice(0, 10) || '—'}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpen360(c.normalizedPhone)}
                          title={isBn ? 'কাস্টমার ৩৬০° প্রোফাইল' : 'Open Customer 360'}
                          className="px-2 py-1 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] text-[10px] font-bold cursor-pointer"
                        >
                          360°
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenQuickDrawer(c.normalizedPhone)}
                          title={isBn ? 'দ্রুত প্রিভিউ' : 'Quick View'}
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#831843] text-[var(--admin-text-muted)] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            title={isBn ? 'সম্পাদনা' : 'Edit Customer'}
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#831843] text-[var(--admin-text-muted)] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canArchive && (
                          <button
                            type="button"
                            onClick={() => handleToggleArchive(c)}
                            title={c.isArchived ? (isBn ? 'পুনরুদ্ধার' : 'Restore') : isBn ? 'আর্কাইভ' : 'Archive'}
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-rose-500/10 text-[var(--admin-text-muted)] hover:text-rose-500 cursor-pointer"
                          >
                            {c.isArchived ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center justify-between text-xs">
          <span className="text-[var(--admin-text-muted)] font-mono tabular-nums">
            {isBn ? `পৃষ্ঠা ${page} / ${totalPages}` : `Page ${page} of ${totalPages}`}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] disabled:opacity-40 cursor-pointer flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>{isBn ? 'পূর্ববর্তী' : 'Prev'}</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] disabled:opacity-40 cursor-pointer flex items-center gap-1"
            >
              <span>{isBn ? 'পরবর্তী' : 'Next'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
        </>
      )}

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitCustomer}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-base font-bold text-[var(--admin-text)]">
                {editingCustomer
                  ? isBn ? 'কাস্টমার তথ্য আপডেট করুন' : `Edit Customer (${editingCustomer.customerCode})`
                  : isBn ? 'নতুন কাস্টমার যোগ করুন' : 'Add New Customer'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {duplicateMatch && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Duplicate Mobile Detected:</span>{' '}
                  {duplicateMatch.name} ({duplicateMatch.customerCode}, {duplicateMatch.alvinaTotalOrders} orders). Saving will update and merge safely without creating a duplicate customer.
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'কাস্টমার নাম *' : 'Customer Name *'}
                </label>
                <input
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
                </label>
                <input
                  required
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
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
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'জন্মদিন' : 'Birthday'}
                </label>
                <input
                  type="date"
                  value={formBirthday}
                  onChange={(e) => setFormBirthday(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'পূর্ণ ঠিকানা' : 'Delivery Address'}
                </label>
                <input
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'জেলা' : 'District'}
                </label>
                <input
                  value={formDistrict}
                  onChange={(e) => setFormDistrict(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'এলাকা' : 'Area'}
                </label>
                <input
                  value={formArea}
                  onChange={(e) => setFormArea(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'কাস্টমার সোর্স' : 'Customer Source'}
                </label>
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
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'কাস্টমার স্ট্যাটাস' : 'Customer Status'}
                </label>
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
                <label className="inline-flex items-center gap-1.5 mt-1 text-[10px] text-[var(--admin-text-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formStatusOverride}
                    onChange={(e) => setFormStatusOverride(e.target.checked)}
                    className="accent-[#EC4899]"
                  />
                  <span>{isBn ? 'ম্যানুয়াল স্ট্যাটাস লক রাখুন' : 'Lock status (prevent auto-rules override)'}</span>
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'পছন্দের বিজনেস ডিভিশন' : 'Preferred Business Division'}
                </label>
                <select
                  value={formPreferredCategory}
                  onChange={(e) => setFormPreferredCategory(e.target.value as BusinessCategoryScope)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {BUSINESS_CATEGORY_SCOPES.map((sc) => (
                    <option key={sc} value={sc}>
                      {sc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {customerGroups.length > 0 && (
              <div>
                <label className="block mb-1.5 font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'কাস্টমার গ্রুপসমূহ' : 'Assign Customer Groups'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {customerGroups.map((g) => {
                    const checked = formGroupIds.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() =>
                          setFormGroupIds((prev) =>
                            checked ? prev.filter((id) => id !== g.id) : [...prev, g.id]
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          checked
                            ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]'
                            : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                        }`}
                      >
                        {g.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'নোট' : 'Internal Profile Notes'}
              </label>
              <textarea
                rows={2}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)] font-semibold cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] font-bold cursor-pointer"
              >
                {isBn ? 'সংরক্ষণ করুন' : 'Save Customer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Configurable Customer Status Rules Modal */}
      {rulesModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setRulesModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#EC4899]" />
                <span>{isBn ? 'কনফিগারযোগ্য কাস্টমার স্ট্যাটাস রুলস' : 'Configurable Customer Status Rules'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setRulesModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--admin-surface-alt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">New Customer Within (Days)</label>
                <input
                  type="number"
                  min={1}
                  value={rulesDraft.newWithinDays ?? 30}
                  onChange={(e) => setRulesDraft({ ...rulesDraft, newWithinDays: Number(e.target.value) || 30 })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Returning Min Orders</label>
                <input
                  type="number"
                  min={2}
                  value={rulesDraft.returningMinOrders ?? rulesDraft.returningMinDeliveredOrders ?? 2}
                  onChange={(e) =>
                    setRulesDraft({
                      ...rulesDraft,
                      returningMinOrders: Number(e.target.value) || 2,
                      returningMinDeliveredOrders: Number(e.target.value) || 2,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">VIP Min Spend (৳)</label>
                <input
                  type="number"
                  min={1000}
                  value={rulesDraft.vipMinSpent ?? rulesDraft.vipMinTotalSpend ?? 15000}
                  onChange={(e) =>
                    setRulesDraft({
                      ...rulesDraft,
                      vipMinSpent: Number(e.target.value) || 15000,
                      vipMinTotalSpend: Number(e.target.value) || 15000,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">VIP Min Orders</label>
                <input
                  type="number"
                  min={2}
                  value={rulesDraft.vipMinOrders ?? rulesDraft.vipMinDeliveredOrders ?? 5}
                  onChange={(e) =>
                    setRulesDraft({
                      ...rulesDraft,
                      vipMinOrders: Number(e.target.value) || 5,
                      vipMinDeliveredOrders: Number(e.target.value) || 5,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Inactive After (Days)</label>
                <input
                  type="number"
                  min={14}
                  value={rulesDraft.inactiveAfterDays ?? 90}
                  onChange={(e) => setRulesDraft({ ...rulesDraft, inactiveAfterDays: Number(e.target.value) || 90 })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <label className="flex items-center gap-2 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(rulesDraft.autoUpgradeVip ?? rulesDraft.autoAssignVip ?? true)}
                  onChange={(e) =>
                    setRulesDraft({
                      ...rulesDraft,
                      autoUpgradeVip: e.target.checked,
                      autoAssignVip: e.target.checked,
                    })
                  }
                  className="accent-[#EC4899]"
                />
                <span>Auto-Upgrade VIP</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setRulesModalOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveStatusRules?.(rulesDraft);
                  setRulesModalOpen(false);
                  onNotify?.('success', isBn ? 'স্ট্যাটাস রুলস সংরক্ষিত হয়েছে' : 'Customer status rules updated.');
                }}
                className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] font-bold cursor-pointer"
              >
                Save Rules
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
