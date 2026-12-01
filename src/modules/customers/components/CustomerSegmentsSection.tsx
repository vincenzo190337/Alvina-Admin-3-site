import React, { useMemo, useState } from 'react';
import {
  CustomerSegmentRecord,
  SegmentCondition,
  SegmentConditionField,
  SegmentOperator,
  Language,
} from '../../../types';
import {
  UnifiedCustomerRecord,
  evaluateSegmentCustomers,
  exportRowsToCsv,
  exportRowsToXlsx,
} from '../utils/crmUtils';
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
} from 'lucide-react';

interface CustomerSegmentsSectionProps {
  customerSegments: CustomerSegmentRecord[];
  unifiedCustomers: UnifiedCustomerRecord[];
  onSaveCustomerSegments?: (next: CustomerSegmentRecord[]) => void;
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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [logic, setLogic] = useState<'AND' | 'OR'>('AND');
  const [includeImported, setIncludeImported] = useState(false);
  const [conditions, setConditions] = useState<SegmentCondition[]>([
    { field: 'total_orders', operator: 'gte', value: 2 },
  ]);

  const activeSeg = customerSegments.find((s) => s.id === selectedSegId) || customerSegments[0] || null;

  const matchedCustomers = useMemo(() => {
    if (!activeSeg) return [];
    return evaluateSegmentCustomers(activeSeg, unifiedCustomers);
  }, [activeSeg, unifiedCustomers]);

  const previewDraftMatches = useMemo(() => {
    if (!name.trim() && conditions.length === 0) return [];
    const draftSeg: CustomerSegmentRecord = {
      id: 'draft',
      name: name || 'Draft',
      logic,
      conditions,
      includeImportedExternal: includeImported,
      createdAt: new Date().toISOString(),
    };
    return evaluateSegmentCustomers(draftSeg, unifiedCustomers);
  }, [name, logic, conditions, includeImported, unifiedCustomers]);

  const handleSaveSegment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !onSaveCustomerSegments || !name.trim()) return;
    const nowIso = new Date().toISOString();
    const record: CustomerSegmentRecord = {
      id: editingId || `SEG-${Date.now().toString().slice(-5)}`,
      name: name.trim(),
      description: description.trim() || undefined,
      logic,
      conditions,
      includeImportedExternal: includeImported,
      createdAt: customerSegments.find((s) => s.id === editingId)?.createdAt || nowIso,
      updatedAt: nowIso,
    };
    const next = editingId
      ? customerSegments.map((s) => (s.id === editingId ? record : s))
      : [record, ...customerSegments];
    onSaveCustomerSegments(next);
    setSelectedSegId(record.id);
    setEditingId(null);
    setName('');
    setDescription('');
    setActiveTab('customers');
    onNotify?.('success', isBn ? 'সেগমেন্ট সংরক্ষিত হয়েছে' : `Segment "${record.name}" saved.`);
  };

  const handleDeleteSegment = (id: string) => {
    if (!canManage || !onSaveCustomerSegments) return;
    const next = customerSegments.filter((s) => s.id !== id);
    onSaveCustomerSegments(next);
    if (selectedSegId === id) setSelectedSegId(next[0]?.id || '');
    onNotify?.('info', isBn ? 'সেগমেন্ট মুছে ফেলা হয়েছে' : 'Segment deleted.');
  };

  const handleExport = (format: 'csv' | 'xlsx') => {
    if (!activeSeg) return;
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
    const rows = matchedCustomers.map((c) => ({
      code: c.customerCode,
      name: c.name,
      phone: c.phone,
      source: c.source,
      status: c.status,
      orders: c.alvinaTotalOrders,
      spent: c.alvinaTotalSpent,
      lastOrder: (c.lastOrderDate || '').slice(0, 10),
    }));
    const fname = `alvina-segment-${activeSeg.name.toLowerCase().replace(/\s+/g, '-')}`;
    if (format === 'csv') exportRowsToCsv(`${fname}.csv`, cols, rows);
    else exportRowsToXlsx(`${fname}.xlsx`, activeSeg.name, cols, rows);
    onNotify?.('success', isBn ? 'সেগমেন্ট এক্সপোর্ট সম্পন্ন' : 'Segment audience exported.');
  };

  const activeRevenue = matchedCustomers.reduce((s, c) => s + c.alvinaTotalSpent, 0);

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers & CRM / Segments
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'ডাইনামিক কাস্টমার সেগমেন্ট' : 'Customer Segments'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'অর্ডার, ব্যয়, সোর্স, ক্যাটাগরি ও অ্যাবানডনড কার্ট শর্ত অনুযায়ী লাইভ কাস্টমার তালিকা ও ক্যাম্পেইন টার্গেটিং'
              : 'Dynamic multi-condition customer rules engine with live counts, ALVINA revenue, and coupon campaign targeting'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('customer_discounts')}
          className="px-3.5 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start"
        >
          <Tag className="w-3.5 h-3.5" />
          <span>{isBn ? 'সেগমেন্ট ডিসকাউন্ট তৈরি করুন' : 'Create Segment Discount'}</span>
        </button>
      </div>

      {/* Sub-view Tabs: Segment List | Create Segment | Segment Customers */}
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
          {isBn ? `সেগমেন্ট তালিকা (${customerSegments.length})` : `Segment List (${customerSegments.length})`}
        </button>
        {canManage && (
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`px-3.5 py-1.5 rounded-xl font-semibold border transition-colors cursor-pointer ${
              activeTab === 'create'
                ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[#FDF2F8]/50'
            }`}
          >
            {editingId ? (isBn ? 'সেগমেন্ট সম্পাদনা' : 'Edit Segment') : isBn ? 'নতুন সেগমেন্ট' : 'Create Segment'}
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('customers')}
          className={`px-3.5 py-1.5 rounded-xl font-semibold border transition-colors cursor-pointer ${
            activeTab === 'customers'
              ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
              : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[#FDF2F8]/50'
          }`}
        >
          {isBn ? `সেগমেন্ট কাস্টমার (${matchedCustomers.length})` : `Segment Customers (${matchedCustomers.length})`}
        </button>
      </div>

      {activeTab === 'create' && canManage && (
        <>
          {/* Quick Preset Pills */}
          <div className="bg-[var(--admin-surface)] p-3.5 rounded-2xl border border-[var(--admin-border)] space-y-2 text-xs">
            <div className="font-semibold text-[var(--admin-text-muted)] flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#EC4899]" />
              <span>{isBn ? 'দ্রুত সেগমেন্ট টেমপ্লেট:' : 'Quick Preset Rules (Click to load into builder):'}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.name}
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setName(tpl.name);
                    setDescription(tpl.description);
                    setLogic(tpl.logic);
                    setConditions(tpl.conditions);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:border-[#F9A8D4] hover:text-[#831843] font-semibold cursor-pointer transition-colors"
                >
                  + {tpl.name}
                </button>
              ))}
            </div>
          </div>

          {/* Rule Builder */}
          <form
            onSubmit={handleSaveSegment}
            className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-sm text-[var(--admin-text)]">
                {editingId ? 'Edit Dynamic Segment' : 'Build Dynamic Segment'}
              </div>
              <div className="text-[11px] font-mono text-[#831843] font-bold">
                Live Match Preview: {previewDraftMatches.length} customers
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Segment Name (e.g. Eid High Spenders)"
                className="sm:col-span-4 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description"
                className="sm:col-span-5 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
              <select
                value={logic}
                onChange={(e) => setLogic(e.target.value as 'AND' | 'OR')}
                className="sm:col-span-3 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="AND">Match ALL Conditions (AND)</option>
                <option value="OR">Match ANY Condition (OR)</option>
              </select>
            </div>

            <div className="space-y-2">
              {conditions.map((cond, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <select
                    value={cond.field}
                    onChange={(e) =>
                      setConditions((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, field: e.target.value as SegmentConditionField } : item
                        )
                      )
                    }
                    className="sm:col-span-5 px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    {Array.from(new Set([...BUILDER_FIELDS, cond.field])).map((f) => (
                      <option key={f} value={f}>
                        {FIELD_LABELS[f] || f}
                      </option>
                    ))}
                  </select>

                  <select
                    value={cond.operator}
                    onChange={(e) =>
                      setConditions((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, operator: e.target.value as SegmentOperator } : item
                        )
                      )
                    }
                    className="sm:col-span-3 px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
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
                      setConditions((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                      )
                    }
                    placeholder="Value..."
                    className="sm:col-span-3 px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />

                  <button
                    type="button"
                    disabled={conditions.length <= 1}
                    onClick={() => setConditions((prev) => prev.filter((_, i) => i !== idx))}
                    className="sm:col-span-1 p-2 rounded-xl border border-[var(--admin-border)] text-rose-500 disabled:opacity-40 cursor-pointer flex justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setConditions((prev) => [...prev, { field: 'total_spend', operator: 'gte', value: 5000 }])
                  }
                  className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold cursor-pointer"
                >
                  + Add Condition
                </button>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--admin-text-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeImported}
                    onChange={(e) => setIncludeImported(e.target.checked)}
                    className="accent-[#EC4899]"
                  />
                  <span>Include Imported External Spend/Counts (opt-in)</span>
                </label>
              </div>
              <div className="flex gap-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setName('');
                      setDescription('');
                      setActiveTab('list');
                    }}
                    className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{editingId ? 'Update Segment' : 'Save Segment'}</span>
                </button>
              </div>
            </div>
          </form>
        </>
      )}

      {activeTab === 'list' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {customerSegments.length === 0 ? (
            <div className="md:col-span-2 lg:col-span-3 p-10 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
              No segments defined yet. Click Create Segment to build one.
            </div>
          ) : (
            customerSegments.map((seg) => {
              const matches = evaluateSegmentCustomers(seg, unifiedCustomers);
              const segRev = matches.reduce((s, c) => s + c.alvinaTotalSpent, 0);
              const isSel = activeSeg?.id === seg.id;
              return (
                <div
                  key={seg.id}
                  onClick={() => {
                    setSelectedSegId(seg.id);
                    setActiveTab('customers');
                  }}
                  className={`p-4 rounded-2xl border cursor-pointer transition-colors text-xs flex flex-col justify-between gap-3 ${
                    isSel
                      ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]'
                      : 'bg-[var(--admin-surface)] border-[var(--admin-border)] hover:bg-[#FDF2F8]/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{seg.name}</div>
                      {seg.description && <div className="text-[11px] opacity-80 mt-0.5">{seg.description}</div>}
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-white/80 dark:bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-bold shrink-0">
                      {matches.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 border-t border-black/10 text-[10px]">
                    <span className="font-mono">
                      {seg.logic || (seg.matchMode === 'ANY' ? 'OR' : 'AND')} · {seg.conditions.length} rule(s) · ৳{segRev.toLocaleString()}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSegId(seg.id);
                          setActiveTab('customers');
                        }}
                        className="px-2 py-1 rounded bg-white/70 dark:bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold cursor-pointer"
                      >
                        Customers
                      </button>
                      {canManage && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingId(seg.id);
                              setName(seg.name);
                              setDescription(seg.description || '');
                              setLogic(seg.logic || (seg.matchMode === 'ANY' ? 'OR' : 'AND'));
                              setConditions(seg.conditions);
                              setIncludeImported(Boolean(seg.includeImportedExternal));
                              setActiveTab('create');
                            }}
                            className="p-1 rounded hover:bg-white/60 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteSegment(seg.id);
                            }}
                            className="p-1 rounded text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'customers' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          {customerSegments.length > 0 && (
            <div className="p-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] flex flex-wrap items-center gap-1.5">
              {customerSegments.map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setSelectedSegId(seg.id)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    activeSeg?.id === seg.id
                      ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                      : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                  }`}
                >
                  {seg.name}
                </button>
              ))}
            </div>
          )}
          {activeSeg ? (
            <>
              <div className="p-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm text-[var(--admin-text)]">
                    {activeSeg.name} ({matchedCustomers.length} customers)
                  </h3>
                  <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                    ALVINA Revenue: ৳{activeRevenue.toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleExport('csv')}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('xlsx')}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3 h-3" /> Excel
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto max-h-[560px]">
                <table className="w-full text-left">
                  <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                    <tr>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Source</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Orders</th>
                      <th className="p-3 text-right">Spend</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {matchedCustomers.slice(0, 100).map((c) => (
                      <tr key={c.normalizedPhone} className="hover:bg-[#FDF2F8]/50">
                        <td className="p-3">
                          <div className="font-bold text-[var(--admin-text)]">{c.name}</div>
                          <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{c.phone}</div>
                        </td>
                        <td className="p-3">{c.source}</td>
                        <td className="p-3">{c.status}</td>
                        <td className="p-3 text-right font-mono tabular-nums">{c.alvinaTotalOrders}</td>
                        <td className="p-3 text-right font-mono tabular-nums font-bold">
                          ৳{c.alvinaTotalSpent.toLocaleString()}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => onOpen360(c.normalizedPhone)}
                            className="px-2 py-1 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[10px] font-bold cursor-pointer"
                          >
                            Open 360
                          </button>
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
    </div>
  );
};
