import React, { useMemo, useState } from 'react';
import {
  CustomerSegmentConditionGroup,
  CustomerSegmentRecord,
  PromoCode,
  SegmentCondition,
  SegmentConditionField,
  SegmentOperator,
  Language,
} from '../../../types';
import {
  CrmDatePreset,
  UnifiedCustomerRecord,
  evaluateSegmentCustomers,
  exportRowsToCsv,
  exportRowsToXlsx,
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
  Layers,
  Plus,
  Trash2,
  Download,
  FileSpreadsheet,
  SlidersHorizontal,
  Edit3,
  Tag,
  Copy,
  Eye,
  Search,
  UserPlus,
  UserMinus,
  X,
} from 'lucide-react';

interface CustomerSegmentsSectionProps {
  customerSegments: CustomerSegmentRecord[];
  unifiedCustomers: UnifiedCustomerRecord[];
  onSaveCustomerSegments?: (next: CustomerSegmentRecord[]) => void;
  onSaveCoupon?: (coupon: PromoCode) => void;
  onOpen360: (phone: string) => void;
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: Language;
}

const BUILDER_FIELDS: SegmentConditionField[] = [
  'total_orders',
  'delivered_orders',
  'cancelled_orders',
  'total_spend',
  'last_order_days_ago',
  'registration_days_ago',
  'customer_source',
  'customer_status',
  'purchased_category',
  'has_abandoned_cart',
];

const FIELD_LABELS: Partial<Record<SegmentConditionField, string>> = {
  total_orders: 'Total Order Count',
  totalOrders: 'Total Order Count',
  delivered_orders: 'Delivered Order Count',
  cancelled_orders: 'Cancelled Order Count',
  total_spend: 'Total Spend (৳)',
  totalPurchaseAmount: 'Total Spend (৳)',
  last_order_days_ago: 'Last Order Days Ago',
  lastPurchaseDays: 'Last Order Days Ago',
  registration_days_ago: 'Registration Days Ago',
  registrationDate: 'Registration Days Ago',
  customer_source: 'Customer Source',
  customerSource: 'Customer Source',
  customer_status: 'Customer Status',
  orderStatus: 'Order Status',
  customerGroup: 'Customer Group',
  deliverySuccessRate: 'Delivery Success Rate %',
  purchased_category: 'Purchased Product Category',
  productCategory: 'Purchased Product Category',
  has_abandoned_cart: 'Cart Added / Abandoned (true/false)',
  cartActivity: 'Cart Activity',
};

const SEGMENT_COLORS = ['#831843', '#0F766E', '#1D4ED8', '#B45309', '#6D28D9', '#BE123C'];
const SEGMENT_ICONS = ['Layers', 'Crown', 'Sparkles', 'ShoppingBag', 'Users', 'Target'];

const QUICK_TEMPLATES: {
  name: string;
  description: string;
  logic: 'AND' | 'OR';
  conditions: SegmentCondition[];
}[] = [
  {
    name: 'First-time Buyers',
    description: 'Customers with exactly 1 delivered ALVINA order',
    logic: 'AND',
    conditions: [{ field: 'total_orders', operator: 'eq', value: 1 }],
  },
  {
    name: 'Repeat Buyers',
    description: 'Customers who placed 2 or more orders',
    logic: 'AND',
    conditions: [{ field: 'total_orders', operator: 'gte', value: 2 }],
  },
  {
    name: 'High Spending Customers (৳10k+)',
    description: 'Customers with ৳10,000+ genuine ALVINA spend',
    logic: 'AND',
    conditions: [{ field: 'total_spend', operator: 'gte', value: 10000 }],
  },
  {
    name: 'Customers Not Ordered Recently (60d+)',
    description: 'Ordered before, no order in the last 60 days',
    logic: 'AND',
    conditions: [
      { field: 'total_orders', operator: 'gte', value: 1 },
      { field: 'last_order_days_ago', operator: 'gte', value: 60 },
    ],
  },
  {
    name: 'Customers With Cancelled Orders',
    description: 'At least 1 cancelled order',
    logic: 'AND',
    conditions: [{ field: 'cancelled_orders', operator: 'gte', value: 1 }],
  },
  {
    name: 'Registered But Never Purchased',
    description: 'Registered account with zero ALVINA orders',
    logic: 'AND',
    conditions: [{ field: 'total_orders', operator: 'eq', value: 0 }],
  },
  {
    name: 'Cart Added / Abandoned Cart',
    description: 'Active or abandoned storefront cart sessions',
    logic: 'AND',
    conditions: [{ field: 'has_abandoned_cart', operator: 'eq', value: 'true' }],
  },
];

export const CustomerSegmentsSection: React.FC<CustomerSegmentsSectionProps> = ({
  customerSegments,
  unifiedCustomers,
  onSaveCustomerSegments,
  onSaveCoupon,
  onOpen360,
  onNavigate,
  onNotify,
  userRole,
  staffGrantedPermissions,
  lang,
}) => {
  const isBn = lang === 'bn';
  const canManage = permissionService.hasPermission(userRole, 'customer_segments.manage', staffGrantedPermissions);

  const [activeTab, setActiveTab] = useState<'list' | 'create' | 'customers'>('list');
  const [selectedSegId, setSelectedSegId] = useState<string>(customerSegments[0]?.id || '');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Dynamic' | 'Manual'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [listSearch, setListSearch] = useState('');

  // Create / Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [segmentType, setSegmentType] = useState<'Dynamic' | 'Manual'>('Dynamic');
  const [color, setColor] = useState(SEGMENT_COLORS[0]);
  const [icon, setIcon] = useState(SEGMENT_ICONS[0]);
  const [segStatus, setSegStatus] = useState<'Active' | 'Inactive'>('Active');
  const [logic, setLogic] = useState<'AND' | 'OR'>('AND');
  const [includeImported, setIncludeImported] = useState(false);
  const [conditionGroups, setConditionGroups] = useState<CustomerSegmentConditionGroup[]>([
    {
      id: 'grp-1',
      logic: 'AND',
      conditions: [{ field: 'total_orders', operator: 'gte', value: 2 }],
    },
  ]);
  const [manualPhones, setManualPhones] = useState<string[]>([]);
  const [manualSearch, setManualSearch] = useState('');
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  // Segment Customers filters & modals
  const [custSearch, setCustSearch] = useState('');
  const [custPreset, setCustPreset] = useState<CrmDatePreset>('all');
  const [custFrom, setCustFrom] = useState('');
  const [custTo, setCustTo] = useState('');
  const [addCustSearch, setAddCustSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CustomerSegmentRecord | null>(null);
  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [couponDraft, setCouponDraft] = useState({ code: '', percent: '10', minOrder: '1000', expiry: '' });

  const activeSeg = customerSegments.find((s) => s.id === selectedSegId) || customerSegments[0] || null;

  const summary = useMemo(() => {
    const active = customerSegments.filter((s) => (s.status || 'Active') === 'Active').length;
    const dynamic = customerSegments.filter((s) => (s.segmentType || 'Dynamic') === 'Dynamic').length;
    const manual = customerSegments.filter((s) => s.segmentType === 'Manual').length;
    const matchedSet = new Set<string>();
    customerSegments.forEach((seg) => {
      evaluateSegmentCustomers(seg, unifiedCustomers).forEach((c) => matchedSet.add(c.normalizedPhone));
    });
    return { total: customerSegments.length, active, dynamic, manual, matchedTotal: matchedSet.size };
  }, [customerSegments, unifiedCustomers]);

  const filteredSegments = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return customerSegments.filter((seg) => {
      const sType = seg.segmentType || 'Dynamic';
      const sStatus = seg.status || 'Active';
      if (typeFilter !== 'All' && sType !== typeFilter) return false;
      if (statusFilter !== 'All' && sStatus !== statusFilter) return false;
      if (q && !seg.name.toLowerCase().includes(q) && !(seg.description || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [customerSegments, typeFilter, statusFilter, listSearch]);

  const matchedCustomers = useMemo(() => {
    if (!activeSeg) return [];
    return evaluateSegmentCustomers(activeSeg, unifiedCustomers);
  }, [activeSeg, unifiedCustomers]);

  const filteredSegmentCustomers = useMemo(() => {
    const q = custSearch.trim().toLowerCase();
    return matchedCustomers.filter((c) => {
      if (!matchesCrmDateRange(c.lastOrderDate || c.registeredAt, custPreset, custFrom, custTo)) return false;
      if (q) {
        const hit =
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          c.customerCode.toLowerCase().includes(q) ||
          (c.email || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [matchedCustomers, custSearch, custPreset, custFrom, custTo]);

  const previewDraftMatches = useMemo(() => {
    const flatConds = conditionGroups.flatMap((g) => g.conditions);
    const draftSeg: CustomerSegmentRecord = {
      id: 'draft',
      name: name || 'Draft',
      segmentType,
      logic,
      conditions: flatConds,
      conditionGroups,
      manualMemberPhones: manualPhones,
      includeImportedExternal: includeImported,
      createdAt: new Date().toISOString(),
    };
    return evaluateSegmentCustomers(draftSeg, unifiedCustomers);
  }, [name, segmentType, logic, conditionGroups, manualPhones, includeImported, unifiedCustomers]);

  const resetBuilder = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setSegmentType('Dynamic');
    setColor(SEGMENT_COLORS[0]);
    setIcon(SEGMENT_ICONS[0]);
    setSegStatus('Active');
    setLogic('AND');
    setIncludeImported(false);
    setConditionGroups([
      {
        id: 'grp-1',
        logic: 'AND',
        conditions: [{ field: 'total_orders', operator: 'gte', value: 2 }],
      },
    ]);
    setManualPhones([]);
  };

  const loadForEdit = (seg: CustomerSegmentRecord) => {
    setEditingId(seg.id);
    setName(seg.name);
    setDescription(seg.description || '');
    setSegmentType(seg.segmentType || 'Dynamic');
    setColor(seg.color || SEGMENT_COLORS[0]);
    setIcon(seg.icon || SEGMENT_ICONS[0]);
    setSegStatus(seg.status || 'Active');
    setLogic(seg.logic || (seg.matchMode === 'ANY' ? 'OR' : 'AND'));
    setIncludeImported(Boolean(seg.includeImportedExternal));
    if (seg.conditionGroups && seg.conditionGroups.length > 0) {
      setConditionGroups(seg.conditionGroups);
    } else {
      setConditionGroups([
        {
          id: 'grp-1',
          logic: seg.logic || 'AND',
          conditions: seg.conditions.length > 0 ? seg.conditions : [{ field: 'total_orders', operator: 'gte', value: 1 }],
        },
      ]);
    }
    setManualPhones(seg.manualMemberPhones || []);
    setActiveTab('create');
  };

  const handleSaveSegment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !onSaveCustomerSegments || !name.trim()) return;
    const nowIso = new Date().toISOString();
    const flatConds = conditionGroups.flatMap((g) => g.conditions);
    const record: CustomerSegmentRecord = {
      id: editingId || `SEG-${Date.now().toString().slice(-5)}`,
      name: name.trim(),
      description: description.trim() || undefined,
      segmentType,
      color,
      icon,
      status: segStatus,
      logic,
      conditions: flatConds,
      conditionGroups,
      manualMemberPhones: segmentType === 'Manual' ? manualPhones : undefined,
      includeImportedExternal: includeImported,
      createdAt: customerSegments.find((s) => s.id === editingId)?.createdAt || nowIso,
      updatedAt: nowIso,
    };
    const next = editingId
      ? customerSegments.map((s) => (s.id === editingId ? record : s))
      : [record, ...customerSegments];
    onSaveCustomerSegments(next);
    setSelectedSegId(record.id);
    resetBuilder();
    setActiveTab('customers');
    onNotify?.('success', isBn ? 'সেগমেন্ট সংরক্ষিত হয়েছে' : `Segment "${record.name}" saved.`);
  };

  const handleDuplicateSegment = (seg: CustomerSegmentRecord) => {
    if (!canManage || !onSaveCustomerSegments) return;
    const copy: CustomerSegmentRecord = {
      ...seg,
      id: `SEG-${Date.now().toString().slice(-5)}`,
      name: `${seg.name} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onSaveCustomerSegments([copy, ...customerSegments]);
    onNotify?.('success', `Duplicated "${seg.name}".`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget || !canManage || !onSaveCustomerSegments) return;
    const next = customerSegments.filter((s) => s.id !== deleteTarget.id);
    onSaveCustomerSegments(next);
    if (selectedSegId === deleteTarget.id) setSelectedSegId(next[0]?.id || '');
    onNotify?.('info', isBn ? 'সেগমেন্ট মুছে ফেলা হয়েছে' : `Segment "${deleteTarget.name}" deleted.`);
    setDeleteTarget(null);
  };

  const handleToggleManualCustomerInActive = (normPhone: string, add: boolean) => {
    if (!activeSeg || !canManage || !onSaveCustomerSegments || activeSeg.segmentType !== 'Manual') return;
    const cur = (activeSeg.manualMemberPhones || []).map(normalizeBdPhone).filter(Boolean);
    const nextPhones = add ? Array.from(new Set([...cur, normPhone])) : cur.filter((p) => p !== normPhone);
    onSaveCustomerSegments(
      customerSegments.map((s) => (s.id === activeSeg.id ? { ...s, manualMemberPhones: nextPhones } : s))
    );
  };

  const handleAssignSegmentDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSeg) return;
    if (!onSaveCoupon) {
      setDiscountModalOpen(false);
      onNavigate('customer_discounts');
      return;
    }
    const cleanCode = couponDraft.code.trim().toUpperCase();
    if (!cleanCode) return;
    const expiry = couponDraft.expiry || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const promo: PromoCode = {
      id: Date.now(),
      code: cleanCode,
      title: `${activeSeg.name} Segment Offer`,
      discountType: 'percentage',
      discountValue: Math.max(1, Math.min(80, Number(couponDraft.percent) || 10)),
      scope: 'segment',
      allowedSegmentIds: [activeSeg.id],
      minOrderValue: Math.max(0, Number(couponDraft.minOrder) || 0),
      maxUsageLimit: 500,
      usedCount: 0,
      expiryDate: expiry,
      status: 'Active',
    };
    onSaveCoupon(promo);
    setDiscountModalOpen(false);
    setCouponDraft({ code: '', percent: '10', minOrder: '1000', expiry: '' });
    onNotify?.('success', `Discount "${promo.code}" created for segment "${activeSeg.name}".`);
  };

  const handleExport = (format: 'csv' | 'xlsx', targetSeg?: CustomerSegmentRecord) => {
    const seg = targetSeg || activeSeg;
    if (!seg) return;
    const list = seg.id === activeSeg?.id ? filteredSegmentCustomers : evaluateSegmentCustomers(seg, unifiedCustomers);
    const cols = [
      { key: 'code', label: 'Customer ID' },
      { key: 'name', label: 'Customer Name' },
      { key: 'phone', label: 'Mobile' },
      { key: 'source', label: 'Source' },
      { key: 'status', label: 'Status' },
      { key: 'orders', label: 'ALVINA Orders' },
      { key: 'spent', label: 'ALVINA Spend' },
      { key: 'lastOrder', label: 'Last Order Date' },
    ];
    const rows = list.map((c) => ({
      code: c.customerCode,
      name: c.name,
      phone: c.phone,
      source: c.source,
      status: c.status,
      orders: c.alvinaTotalOrders,
      spent: c.alvinaTotalSpent,
      lastOrder: (c.lastOrderDate || '').slice(0, 10),
    }));
    const fname = `alvina-segment-${seg.name.toLowerCase().replace(/\s+/g, '-')}`;
    if (format === 'csv') exportRowsToCsv(`${fname}.csv`, cols, rows);
    else exportRowsToXlsx(`${fname}.xlsx`, seg.name, cols, rows);
    onNotify?.('success', isBn ? 'সেগমেন্ট এক্সপোর্ট সম্পন্ন' : 'Segment audience exported.');
  };

  const activeRevenue = filteredSegmentCustomers.reduce((s, c) => s + c.alvinaTotalSpent, 0);

  const manualCandidateMatches = useMemo(() => {
    const q = manualSearch.trim().toLowerCase();
    return unifiedCustomers
      .filter((c) => !c.isArchived && !manualPhones.includes(c.normalizedPhone))
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.customerCode.toLowerCase().includes(q))
      .slice(0, 8);
  }, [unifiedCustomers, manualPhones, manualSearch]);

  const activeSegAddCandidates = useMemo(() => {
    if (!activeSeg || activeSeg.segmentType !== 'Manual') return [];
    const q = addCustSearch.trim().toLowerCase();
    const curSet = new Set((activeSeg.manualMemberPhones || []).map(normalizeBdPhone));
    return unifiedCustomers
      .filter((c) => !c.isArchived && !curSet.has(c.normalizedPhone))
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q))
      .slice(0, 6);
  }, [activeSeg, addCustSearch, unifiedCustomers]);

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers & CRM / Segments
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'কাস্টমার সেগমেন্ট' : 'Customer Segments'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'ডাইনামিক ও ম্যানুয়াল সেগমেন্ট, শর্ত গ্রুপ, এবং টার্গেটেড ডিসকাউন্ট ক্যাম্পেইন'
              : 'Dynamic & manual customer segmentation with multi-group rule builder and targeted offers'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManage && (
            <button
              type="button"
              onClick={() => {
                resetBuilder();
                setActiveTab('create');
              }}
              className="px-3.5 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'নতুন সেগমেন্ট' : 'Create Segment'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('customer_discounts')}
            className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Tag className="w-3.5 h-3.5" />
            <span>{isBn ? 'ডিসকাউন্ট হাব' : 'Discounts Hub'}</span>
          </button>
        </div>
      </div>

      {/* Sub-view Tabs with Deep Contrast */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[var(--admin-surface)] p-1.5 rounded-2xl border border-[var(--admin-border)] text-xs w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('list')}
          className={`px-3.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
            activeTab === 'list' ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
          }`}
        >
          {isBn ? `সেগমেন্ট তালিকা (${customerSegments.length})` : `Segment List (${customerSegments.length})`}
        </button>
        {canManage && (
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`px-3.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
              activeTab === 'create' ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
            }`}
          >
            {editingId ? (isBn ? 'সেগমেন্ট সম্পাদনা' : 'Edit Segment') : isBn ? 'নতুন সেগমেন্ট' : 'Create Segment'}
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('customers')}
          className={`px-3.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
            activeTab === 'customers' ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
          }`}
        >
          {isBn ? `সেগমেন্ট কাস্টমার (${matchedCustomers.length})` : `Segment Customers (${matchedCustomers.length})`}
        </button>
      </div>

      {/* Summary Strip */}
      {activeTab === 'list' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            {[
              { label: 'Total Segments', val: summary.total },
              { label: 'Active Segments', val: summary.active, tone: 'text-emerald-600' },
              { label: 'Dynamic Rules', val: summary.dynamic, tone: 'text-[#831843]' },
              { label: 'Manual Lists', val: summary.manual, tone: 'text-sky-600' },
              { label: 'Matched Customers', val: summary.matchedTotal },
            ].map((k) => (
              <div key={k.label} className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase">{k.label}</div>
                <div className={`text-lg font-bold font-mono mt-0.5 ${k.tone || 'text-[var(--admin-text)]'}`}>{k.val}</div>
              </div>
            ))}
          </div>

          <div className="bg-[var(--admin-surface)] p-3.5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                placeholder="Search segments..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Dynamic', 'Manual'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                    typeFilter === t ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                  }`}
                >
                  {t}
                </button>
              ))}
              {(['All', 'Active', 'Inactive'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer ${
                    statusFilter === st ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredSegments.length === 0 ? (
              <div className="md:col-span-2 lg:col-span-3 p-10 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
                No segments match the current filters.
              </div>
            ) : (
              filteredSegments.map((seg) => {
                const matches = evaluateSegmentCustomers(seg, unifiedCustomers);
                const segRev = matches.reduce((s, c) => s + c.alvinaTotalSpent, 0);
                const isSel = activeSeg?.id === seg.id;
                const sType = seg.segmentType || 'Dynamic';
                const sStatus = seg.status || 'Active';
                return (
                  <div
                    key={seg.id}
                    onClick={() => {
                      setSelectedSegId(seg.id);
                      setActiveTab('customers');
                    }}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all text-xs flex flex-col justify-between gap-3 ${
                      isSel
                        ? 'bg-[#FDF2F8] border-[#831843] text-[#831843]'
                        : 'bg-[var(--admin-surface)] border-[var(--admin-border)] hover:border-[#831843]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: seg.color || '#831843' }}
                          />
                          <span className="font-bold text-sm">{seg.name}</span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          <span className="px-2 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] font-bold">
                            {sType}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              sStatus === 'Active' ? 'bg-emerald-500/15 text-emerald-700' : 'bg-slate-500/15 text-slate-600'
                            }`}
                          >
                            {sStatus}
                          </span>
                        </div>
                        {seg.description && <div className="text-[11px] opacity-80">{seg.description}</div>}
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#831843] text-white font-mono font-bold shrink-0">
                        {matches.length}
                      </span>
                    </div>

                    <div className="text-[11px] opacity-85">
                      {sType === 'Manual'
                        ? `Manual member list (${(seg.manualMemberPhones || []).length} phone(s))`
                        : `${seg.logic || (seg.matchMode === 'ANY' ? 'OR' : 'AND')} · ${(seg.conditionGroups?.length || 1)} group(s) · ${seg.conditions.length} rule(s)`}
                      {' · '}
                      <span className="font-mono font-bold">৳{segRev.toLocaleString()}</span>
                      {' · Created '}
                      <span className="font-mono">{(seg.createdAt || '').slice(0, 10)}</span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)] text-[10px]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSegId(seg.id);
                            setActiveTab('customers');
                          }}
                          className="px-2.5 py-1 rounded bg-[#831843] text-white font-bold cursor-pointer"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleExport('csv', seg);
                          }}
                          className="px-2 py-1 rounded border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer"
                        >
                          Export
                        </button>
                      </div>
                      {canManage && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              loadForEdit(seg);
                            }}
                            title="Edit"
                            className="p-1.5 rounded border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDuplicateSegment(seg);
                            }}
                            title="Duplicate"
                            className="p-1.5 rounded border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget(seg);
                            }}
                            title="Delete"
                            className="p-1.5 rounded border border-[var(--admin-border)] text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {/* Create / Edit Segment Builder */}
      {activeTab === 'create' && canManage && (
        <>
          <div className="bg-[var(--admin-surface)] p-3.5 rounded-2xl border border-[var(--admin-border)] space-y-2 text-xs">
            <div className="font-semibold text-[var(--admin-text-muted)] flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#831843]" />
              <span>{isBn ? 'দ্রুত সেগমেন্ট টেমপ্লেট:' : 'Quick Preset Rules (Click to load into builder):'}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TEMPLATES.map((tpl) => {
                const isSelected = name === tpl.name && segmentType === 'Dynamic';
                return (
                  <button
                    key={tpl.name}
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setSegmentType('Dynamic');
                      setName(tpl.name);
                      setDescription(tpl.description);
                      setLogic(tpl.logic);
                      setConditionGroups([{ id: 'grp-1', logic: tpl.logic, conditions: tpl.conditions }]);
                    }}
                    className={`px-2.5 py-1 rounded-lg border cursor-pointer transition-all ${
                      isSelected ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                    }`}
                  >
                    + {tpl.name}
                  </button>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleSaveSegment}
            className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-sm text-[var(--admin-text)]">
                {editingId ? 'Edit Segment' : 'Create Segment'}
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview Customers ({previewDraftMatches.length})</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Segment Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Eid High Spenders"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Description</label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Campaign description"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Type</label>
                <div className="flex gap-1">
                  {(['Dynamic', 'Manual'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setSegmentType(t)}
                      className={`flex-1 py-2 rounded-xl border text-[11px] cursor-pointer ${
                        segmentType === t ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Status</label>
                <div className="flex gap-1">
                  {(['Active', 'Inactive'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setSegStatus(st)}
                      className={`flex-1 py-2 rounded-xl border text-[11px] cursor-pointer ${
                        segStatus === st ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[var(--admin-text-muted)]">Color:</span>
                {SEGMENT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${color === c ? 'border-black dark:border-white scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[var(--admin-text-muted)]">Icon:</span>
                <select
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {SEGMENT_ICONS.map((ic) => (
                    <option key={ic} value={ic}>{ic}</option>
                  ))}
                </select>
              </div>
            </div>

            {segmentType === 'Dynamic' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[var(--admin-text)]">Condition Groups</span>
                  <select
                    value={logic}
                    onChange={(e) => setLogic(e.target.value as 'AND' | 'OR')}
                    className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
                  >
                    <option value="AND">Match ALL Groups (AND)</option>
                    <option value="OR">Match ANY Group (OR)</option>
                  </select>
                </div>

                {conditionGroups.map((grp, gIdx) => (
                  <div key={grp.id} className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#831843]">Condition Group {gIdx + 1}</span>
                        <select
                          value={grp.logic}
                          onChange={(e) =>
                            setConditionGroups((prev) =>
                              prev.map((g, i) => (i === gIdx ? { ...g, logic: e.target.value as 'AND' | 'OR' } : g))
                            )
                          }
                          className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold"
                        >
                          <option value="AND">ALL (AND)</option>
                          <option value="OR">ANY (OR)</option>
                        </select>
                      </div>
                      {conditionGroups.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setConditionGroups((prev) => prev.filter((_, i) => i !== gIdx))}
                          className="text-rose-600 font-bold cursor-pointer"
                        >
                          Remove Group
                        </button>
                      )}
                    </div>

                    {grp.conditions.map((cond, cIdx) => (
                      <div key={cIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <select
                          value={cond.field}
                          onChange={(e) =>
                            setConditionGroups((prev) =>
                              prev.map((g, i) =>
                                i === gIdx
                                  ? {
                                      ...g,
                                      conditions: g.conditions.map((item, j) =>
                                        j === cIdx ? { ...item, field: e.target.value as SegmentConditionField } : item
                                      ),
                                    }
                                  : g
                              )
                            )
                          }
                          className="sm:col-span-5 px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                        >
                          {Array.from(new Set([...BUILDER_FIELDS, cond.field])).map((f) => (
                            <option key={f} value={f}>{FIELD_LABELS[f] || f}</option>
                          ))}
                        </select>

                        <select
                          value={cond.operator}
                          onChange={(e) =>
                            setConditionGroups((prev) =>
                              prev.map((g, i) =>
                                i === gIdx
                                  ? {
                                      ...g,
                                      conditions: g.conditions.map((item, j) =>
                                        j === cIdx ? { ...item, operator: e.target.value as SegmentOperator } : item
                                      ),
                                    }
                                  : g
                              )
                            )
                          }
                          className="sm:col-span-3 px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                        >
                          <option value="gte">Greater or Equal (&gt;=)</option>
                          <option value="gt">Greater Than (&gt;)</option>
                          <option value="lte">Less or Equal (&lt;=)</option>
                          <option value="lt">Less Than (&lt;)</option>
                          <option value="eq">Equals (=)</option>
                          <option value="neq">Not Equal (!=)</option>
                          <option value="contains">Contains</option>
                        </select>

                        <input
                          value={String(cond.value)}
                          onChange={(e) =>
                            setConditionGroups((prev) =>
                              prev.map((g, i) =>
                                i === gIdx
                                  ? {
                                      ...g,
                                      conditions: g.conditions.map((item, j) =>
                                        j === cIdx ? { ...item, value: e.target.value } : item
                                      ),
                                    }
                                  : g
                              )
                            )
                          }
                          placeholder="Value..."
                          className="sm:col-span-3 px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                        />

                        <button
                          type="button"
                          disabled={grp.conditions.length <= 1}
                          onClick={() =>
                            setConditionGroups((prev) =>
                              prev.map((g, i) =>
                                i === gIdx ? { ...g, conditions: g.conditions.filter((_, j) => j !== cIdx) } : g
                              )
                            )
                          }
                          className="sm:col-span-1 p-2 rounded-xl border border-[var(--admin-border)] text-rose-500 disabled:opacity-40 cursor-pointer flex justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        setConditionGroups((prev) =>
                          prev.map((g, i) =>
                            i === gIdx
                              ? { ...g, conditions: [...g.conditions, { field: 'total_spend', operator: 'gte', value: 5000 }] }
                              : g
                          )
                        )
                      }
                      className="px-3 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[#831843] hover:text-white font-semibold cursor-pointer"
                    >
                      + Add Condition
                    </button>
                  </div>
                ))}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setConditionGroups((prev) => [
                        ...prev,
                        { id: `grp-${Date.now()}`, logic: 'AND', conditions: [{ field: 'total_orders', operator: 'gte', value: 1 }] },
                      ])
                    }
                    className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold cursor-pointer"
                  >
                    + Add Condition Group
                  </button>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--admin-text-muted)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeImported}
                      onChange={(e) => setIncludeImported(e.target.checked)}
                      className="accent-[#831843]"
                    />
                    <span>Include Imported External Spend/Counts</span>
                  </label>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
                <div className="font-bold text-[#831843]">Manual Customer Picker ({manualPhones.length} selected)</div>
                <input
                  value={manualSearch}
                  onChange={(e) => setManualSearch(e.target.value)}
                  placeholder="Search customers to add manually..."
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                />
                {manualCandidateMatches.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {manualCandidateMatches.map((c) => (
                      <button
                        key={c.normalizedPhone}
                        type="button"
                        onClick={() => setManualPhones((prev) => Array.from(new Set([...prev, c.normalizedPhone])))}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[#831843] flex items-center justify-between cursor-pointer"
                      >
                        <span className="font-semibold">{c.name} ({c.phone})</span>
                        <Plus className="w-3.5 h-3.5 text-[#831843]" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => {
                  resetBuilder();
                  setActiveTab('list');
                }}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingId ? 'Update Segment' : 'Save Segment'}</span>
              </button>
            </div>
          </form>
        </>
      )}

      {/* Segment Customers Tab */}
      {activeTab === 'customers' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          {customerSegments.length > 0 && (
            <div className="p-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] flex flex-wrap items-center gap-1.5">
              {customerSegments.map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setSelectedSegId(seg.id)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer transition-all ${
                    activeSeg?.id === seg.id ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                  }`}
                >
                  {seg.name}
                </button>
              ))}
            </div>
          )}

          {activeSeg ? (
            <>
              <div className="p-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-[var(--admin-text)]">
                      {activeSeg.name} ({filteredSegmentCustomers.length} customers)
                    </h3>
                    <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                      Type: {activeSeg.segmentType || 'Dynamic'} · ALVINA Revenue: ৳{activeRevenue.toLocaleString()}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCouponDraft({
                          code: `${activeSeg.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || 'SEG'}10`,
                          percent: '10',
                          minOrder: '1000',
                          expiry: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
                        });
                        setDiscountModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#831843] text-white font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Tag className="w-3 h-3" /> Assign Discount
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport('csv')}
                      className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" /> CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport('xlsx')}
                      className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3 h-3" /> Excel
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={custSearch}
                      onChange={(e) => setCustSearch(e.target.value)}
                      placeholder="Search matching customers..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                    />
                  </div>
                  {activeSeg.segmentType === 'Manual' && canManage && (
                    <div className="relative">
                      <UserPlus className="w-3.5 h-3.5 text-[#831843] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        value={addCustSearch}
                        onChange={(e) => setAddCustSearch(e.target.value)}
                        placeholder="Add customer to manual segment..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                      />
                      {addCustSearch.trim() && activeSegAddCandidates.length > 0 && (
                        <div className="absolute left-0 right-0 top-full mt-1 z-20 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl shadow-lg divide-y divide-[var(--admin-border)]">
                          {activeSegAddCandidates.map((cand) => (
                            <button
                              key={cand.normalizedPhone}
                              type="button"
                              onClick={() => {
                                handleToggleManualCustomerInActive(cand.normalizedPhone, true);
                                setAddCustSearch('');
                              }}
                              className="w-full px-3 py-1.5 text-left hover:bg-[#831843] hover:text-white flex items-center justify-between cursor-pointer"
                            >
                              <span>{cand.name} ({cand.phone})</span>
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <CrmDateRangeBar
                  preset={custPreset}
                  onPresetChange={setCustPreset}
                  fromDate={custFrom}
                  toDate={custTo}
                  onFromDateChange={setCustFrom}
                  onToDateChange={setCustTo}
                  onReset={() => {
                    setCustSearch('');
                    setCustPreset('all');
                    setCustFrom('');
                    setCustTo('');
                  }}
                  isBn={isBn}
                />
              </div>

              <div className="overflow-x-auto max-h-[560px]">
                <table className="w-full text-left">
                  <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] font-bold">
                    <tr>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Source</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Orders</th>
                      <th className="p-3 text-right">Spend</th>
                      <th className="p-3">Last Order</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {filteredSegmentCustomers.slice(0, 120).map((c) => (
                      <tr key={c.normalizedPhone} className="hover:bg-[#FDF2F8]/50">
                        <td className="p-3">
                          <div className="font-bold text-[var(--admin-text)]">{c.name}</div>
                          <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{c.customerCode} · {c.phone}</div>
                        </td>
                        <td className="p-3">{c.source}</td>
                        <td className="p-3">{c.status}</td>
                        <td className="p-3 text-right font-mono tabular-nums">{c.alvinaTotalOrders}</td>
                        <td className="p-3 text-right font-mono tabular-nums font-bold">৳{c.alvinaTotalSpent.toLocaleString()}</td>
                        <td className="p-3 font-mono">{(c.lastOrderDate || '').slice(0, 10) || '—'}</td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpen360(c.normalizedPhone)}
                              className="px-2.5 py-1 rounded-lg bg-[#831843] text-white text-[10px] font-bold cursor-pointer"
                            >
                              View 360°
                            </button>
                            {activeSeg.segmentType === 'Manual' && canManage && (
                              <button
                                type="button"
                                onClick={() => handleToggleManualCustomerInActive(c.normalizedPhone, false)}
                                title="Remove from segment"
                                className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer"
                              >
                                <UserMinus className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="p-10 text-center text-[var(--admin-text-muted)]">
              Create a segment or pick one from Segment List to inspect matching customers.
            </div>
          )}
        </div>
      )}

      {/* Preview Customers Modal */}
      {previewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setPreviewModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Live Segment Preview ({previewDraftMatches.length} matched)</h3>
              <button type="button" onClick={() => setPreviewModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="divide-y divide-[var(--admin-border)] max-h-72 overflow-y-auto">
              {previewDraftMatches.slice(0, 60).map((c) => (
                <div key={c.normalizedPhone} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-bold">{c.name}</div>
                    <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{c.phone} · {c.status}</div>
                  </div>
                  <div className="font-mono font-bold text-[#831843]">
                    {c.alvinaTotalOrders} orders · ৳{c.alvinaTotalSpent.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Assign Segment Discount Modal */}
      {discountModalOpen && activeSeg && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setDiscountModalOpen(false)}>
          <form onSubmit={handleAssignSegmentDiscount} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Assign Discount to {activeSeg.name}</h3>
              <button type="button" onClick={() => setDiscountModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2">
              <input
                required
                value={couponDraft.code}
                onChange={(e) => setCouponDraft((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                placeholder="Promo Code (e.g. EID15)"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono uppercase"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  max={80}
                  value={couponDraft.percent}
                  onChange={(e) => setCouponDraft((p) => ({ ...p, percent: e.target.value }))}
                  placeholder="Discount %"
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
                <input
                  type="number"
                  min={0}
                  value={couponDraft.minOrder}
                  onChange={(e) => setCouponDraft((p) => ({ ...p, minOrder: e.target.value }))}
                  placeholder="Min Order ৳"
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <input
                type="date"
                value={couponDraft.expiry}
                onChange={(e) => setCouponDraft((p) => ({ ...p, expiry: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDiscountModalOpen(false)} className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#831843] text-white font-bold cursor-pointer">Create Offer</button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Segment Confirmation Modal */}
      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title={`Delete Segment "${deleteTarget?.name || ''}"?`}
        description="This removes the segment rule definition. All customer records and historical orders remain intact."
        confirmLabel="Delete Segment"
        tone="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
