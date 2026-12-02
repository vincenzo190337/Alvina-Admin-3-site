import React, { useMemo, useState } from 'react';
import { CrmCustomer, CustomerGroupRecord, Language, PromoCode } from '../../../types';
import {
  UnifiedCustomerRecord,
  exportRowsToCsv,
  exportRowsToXlsx,
  normalizeBdPhone,
} from '../utils/crmUtils';
import {
  ConfirmActionModal,
  DEEP_ACTIVE_BTN,
  DEEP_TAB_ACTIVE,
  DEEP_TAB_INACTIVE,
  INACTIVE_BTN,
} from './CrmCommonControls';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  Users,
  Plus,
  Edit3,
  Trash2,
  UserPlus,
  UserMinus,
  Download,
  FileSpreadsheet,
  Search,
  Tag,
  X,
} from 'lucide-react';

interface CustomerGroupsSectionProps {
  customerGroups: CustomerGroupRecord[];
  unifiedCustomers: UnifiedCustomerRecord[];
  crmCustomers: CrmCustomer[];
  onSaveCustomerGroups?: (next: CustomerGroupRecord[]) => void;
  onSaveCustomers?: (next: CrmCustomer[]) => void;
  onSaveCoupon?: (coupon: PromoCode) => void;
  onOpen360: (phone: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  userRole: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang: Language;
}

const GROUP_COLORS = ['#831843', '#0F766E', '#1D4ED8', '#B45309', '#6D28D9', '#0369A1'];
const GROUP_ICONS = ['Users', 'Crown', 'Briefcase', 'ShoppingBag', 'Star', 'Shield'];

export const CustomerGroupsSection: React.FC<CustomerGroupsSectionProps> = ({
  customerGroups,
  unifiedCustomers,
  crmCustomers,
  onSaveCustomerGroups,
  onSaveCustomers,
  onSaveCoupon,
  onOpen360,
  onNotify,
  userRole,
  userName = 'Admin',
  staffGrantedPermissions,
  lang,
}) => {
  const isBn = lang === 'bn';
  const canManage = permissionService.hasPermission(userRole, 'customer_groups.manage', staffGrantedPermissions);

  const [activeTab, setActiveTab] = useState<'list' | 'create' | 'customers'>('list');
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [discountPercent, setDiscountPercent] = useState('5');
  const [color, setColor] = useState(GROUP_COLORS[0]);
  const [icon, setIcon] = useState(GROUP_ICONS[0]);
  const [groupStatus, setGroupStatus] = useState<'Active' | 'Inactive'>('Active');
  const [createMemberSearch, setCreateMemberSearch] = useState('');
  const [createMemberPhones, setCreateMemberPhones] = useState<string[]>([]);

  const [selectedGroupId, setSelectedGroupId] = useState<string>(customerGroups[0]?.id || '');
  const [memberSearch, setMemberSearch] = useState('');
  const [phonesInput, setPhonesInput] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CustomerGroupRecord | null>(null);
  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoExpiry, setPromoExpiry] = useState('');

  const groupMetrics = useMemo(() => {
    const map = new Map<string, { members: UnifiedCustomerRecord[]; orders: number; spend: number }>();
    customerGroups.forEach((g) => {
      const members = unifiedCustomers.filter((c) => !c.isArchived && c.groupIds.includes(g.id));
      const orders = members.reduce((s, m) => s + m.alvinaTotalOrders, 0);
      const spend = members.reduce((s, m) => s + m.alvinaTotalSpent, 0);
      map.set(g.id, { members, orders, spend });
    });
    return map;
  }, [customerGroups, unifiedCustomers]);

  const summary = useMemo(() => {
    const active = customerGroups.filter((g) => (g.status || 'Active') === 'Active').length;
    const memberSet = new Set<string>();
    groupMetrics.forEach((val) => val.members.forEach((m) => memberSet.add(m.normalizedPhone)));
    return { total: customerGroups.length, active, totalMembers: memberSet.size };
  }, [customerGroups, groupMetrics]);

  const activeGroup = customerGroups.find((g) => g.id === selectedGroupId) || customerGroups[0] || null;
  const activeMembers = activeGroup ? groupMetrics.get(activeGroup.id)?.members || [] : [];

  const resetForm = () => {
    setEditingGroupId(null);
    setName('');
    setDescription('');
    setDiscountPercent('5');
    setColor(GROUP_COLORS[0]);
    setIcon(GROUP_ICONS[0]);
    setGroupStatus('Active');
    setCreateMemberPhones([]);
    setCreateMemberSearch('');
  };

  const saveGroupCore = (goToCustomers: boolean) => {
    if (!canManage || !onSaveCustomerGroups || !name.trim()) return;
    const existing = customerGroups.find((g) => g.id === editingGroupId);
    const mergedMembers = Array.from(
      new Set([...(existing?.memberPhones || []).map(normalizeBdPhone), ...createMemberPhones].filter(Boolean))
    );
    const nextRec: CustomerGroupRecord = {
      id: existing?.id || `GRP-${Date.now().toString().slice(-5)}`,
      name: name.trim(),
      description: description.trim(),
      discountPercent: Math.max(0, Math.min(80, Number(discountPercent) || 0)),
      color,
      icon,
      status: groupStatus,
      createdBy: existing?.createdBy || userName,
      memberPhones: mergedMembers,
      createdAt: existing?.createdAt || new Date().toISOString(),
    };
    const next = existing
      ? customerGroups.map((g) => (g.id === existing.id ? nextRec : g))
      : [nextRec, ...customerGroups];
    onSaveCustomerGroups(next);
    setSelectedGroupId(nextRec.id);
    resetForm();
    setActiveTab(goToCustomers ? 'customers' : 'list');
    onNotify?.('success', isBn ? 'গ্রুপ সংরক্ষিত হয়েছে' : `Group "${nextRec.name}" saved.`);
  };

  const handleConfirmDeleteGroup = () => {
    if (!deleteTarget || !canManage || !onSaveCustomerGroups) return;
    const groupId = deleteTarget.id;
    const nextGroups = customerGroups.filter((g) => g.id !== groupId);
    onSaveCustomerGroups(nextGroups);
    if (onSaveCustomers) {
      const updatedCustomers = crmCustomers.map((c) =>
        (c.groupIds || []).includes(groupId)
          ? { ...c, groupIds: (c.groupIds || []).filter((id) => id !== groupId) }
          : c
      );
      onSaveCustomers(updatedCustomers);
    }
    if (selectedGroupId === groupId) setSelectedGroupId(nextGroups[0]?.id || '');
    onNotify?.('info', isBn ? 'গ্রুপ মুছে ফেলা হয়েছে (সকল কাস্টমার সুরক্ষিত)' : 'Group deleted; all customer records preserved.');
    setDeleteTarget(null);
  };

  const handleBulkAssignPhones = () => {
    if (!activeGroup || !canManage || !onSaveCustomerGroups) return;
    const newPhones = phonesInput
      .split(/[,\s\n]+/)
      .map((p) => normalizeBdPhone(p))
      .filter((p) => p.length >= 10);
    if (newPhones.length === 0) {
      onNotify?.('warning', isBn ? 'সঠিক মোবাইল নম্বর লিখুন।' : 'Enter valid mobile numbers.');
      return;
    }
    const mergedPhones = Array.from(new Set([...(activeGroup.memberPhones || []).map(normalizeBdPhone), ...newPhones]));
    const nextGroups = customerGroups.map((g) =>
      g.id === activeGroup.id ? { ...g, memberPhones: mergedPhones } : g
    );
    onSaveCustomerGroups(nextGroups);
    setPhonesInput('');
    onNotify?.('success', isBn ? `${newPhones.length}টি নম্বর গ্রুপে যুক্ত হয়েছে` : `Assigned ${newPhones.length} customer(s) to ${activeGroup.name}.`);
  };

  const handleToggleMember = (normPhone: string, add: boolean) => {
    if (!activeGroup || !canManage || !onSaveCustomerGroups) return;
    const cur = (activeGroup.memberPhones || []).map(normalizeBdPhone).filter(Boolean);
    const nextPhones = add
      ? Array.from(new Set([...cur, normPhone]))
      : cur.filter((p) => p !== normPhone);
    onSaveCustomerGroups(
      customerGroups.map((g) => (g.id === activeGroup.id ? { ...g, memberPhones: nextPhones } : g))
    );
    if (!add && onSaveCustomers) {
      onSaveCustomers(
        crmCustomers.map((c) =>
          normalizeBdPhone(c.phone) === normPhone && (c.groupIds || []).includes(activeGroup.id)
            ? { ...c, groupIds: (c.groupIds || []).filter((id) => id !== activeGroup.id) }
            : c
        )
      );
    }
  };

  const handleExportGroupMembers = (format: 'csv' | 'xlsx', targetGroup?: CustomerGroupRecord) => {
    const grp = targetGroup || activeGroup;
    if (!grp) return;
    const list = groupMetrics.get(grp.id)?.members || [];
    const cols = [
      { key: 'code', label: 'Customer ID' },
      { key: 'name', label: 'Name' },
      { key: 'phone', label: 'Mobile' },
      { key: 'email', label: 'Email' },
      { key: 'status', label: 'Status' },
      { key: 'orders', label: 'ALVINA Orders' },
      { key: 'spent', label: 'ALVINA Total Spent' },
      { key: 'lastOrder', label: 'Last Order' },
    ];
    const rows = list.map((m) => ({
      code: m.customerCode,
      name: m.name,
      phone: m.phone,
      email: m.email || '—',
      status: m.status,
      orders: m.alvinaTotalOrders,
      spent: m.alvinaTotalSpent,
      lastOrder: (m.lastOrderDate || '').slice(0, 10),
    }));
    const fname = `alvina-group-${grp.name.toLowerCase().replace(/\s+/g, '-')}`;
    if (format === 'csv') exportRowsToCsv(`${fname}.csv`, cols, rows);
    else exportRowsToXlsx(`${fname}.xlsx`, grp.name, cols, rows);
    onNotify?.('success', isBn ? 'গ্রুপ সদস্য এক্সপোর্ট সম্পন্ন' : 'Group members exported.');
  };

  const handleApplyGroupDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || !onSaveCoupon || !promoCode.trim()) return;
    const promo: PromoCode = {
      id: Date.now(),
      code: promoCode.trim().toUpperCase(),
      title: `${activeGroup.name} Group Discount`,
      discountType: 'percentage',
      discountValue: Math.max(1, Number(activeGroup.discountPercent) || 5),
      scope: 'group',
      customerGroupIds: [activeGroup.id],
      minOrderValue: 0,
      maxUsageLimit: 1000,
      usedCount: 0,
      expiryDate: promoExpiry || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      status: 'Active',
    };
    onSaveCoupon(promo);
    setDiscountModalOpen(false);
    setPromoCode('');
    onNotify?.('success', `Group promo "${promo.code}" activated.`);
  };

  const assignableCandidates = useMemo(() => {
    if (!activeGroup) return [];
    const q = memberSearch.trim().toLowerCase();
    return unifiedCustomers
      .filter((c) => !c.isArchived && !c.groupIds.includes(activeGroup.id))
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.customerCode.toLowerCase().includes(q))
      .slice(0, 8);
  }, [unifiedCustomers, activeGroup, memberSearch]);

  const createCandidates = useMemo(() => {
    const q = createMemberSearch.trim().toLowerCase();
    return unifiedCustomers
      .filter((c) => !c.isArchived)
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.customerCode.toLowerCase().includes(q))
      .slice(0, 10);
  }, [unifiedCustomers, createMemberSearch]);

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers & CRM / Groups
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'কাস্টমার গ্রুপসমূহ' : 'Customer Groups'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'ভিআইপি, কর্পোরেট, হোলসেল ও রিসেলার গ্রুপ পরিচালনা ও বাল্ক কাস্টমার অ্যাসাইনমেন্ট'
              : 'Organize customers into targeted tiers for discount campaigns, wholesale pricing, and priority support'}
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => {
              resetForm();
              setActiveTab('create');
            }}
            className="px-3.5 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন গ্রুপ' : 'Create Group'}</span>
          </button>
        )}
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
          {isBn ? `গ্রুপ তালিকা (${customerGroups.length})` : `Group List (${customerGroups.length})`}
        </button>
        {canManage && (
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`px-3.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
              activeTab === 'create' ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
            }`}
          >
            {editingGroupId ? (isBn ? 'গ্রুপ সম্পাদনা' : 'Edit Group') : isBn ? 'নতুন গ্রুপ' : 'Create Group'}
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('customers')}
          className={`px-3.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
            activeTab === 'customers' ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
          }`}
        >
          {isBn ? `গ্রুপ কাস্টমার (${activeMembers.length})` : `Group Customers (${activeMembers.length})`}
        </button>
      </div>

      {activeTab === 'list' && (
        <>
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            {[
              { label: 'Total Groups', val: summary.total },
              { label: 'Active Groups', val: summary.active, tone: 'text-emerald-600' },
              { label: 'Group Customers', val: summary.totalMembers, tone: 'text-[#831843]' },
            ].map((k) => (
              <div key={k.label} className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase">{k.label}</div>
                <div className={`text-lg font-bold font-mono mt-0.5 ${k.tone || 'text-[var(--admin-text)]'}`}>{k.val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {customerGroups.length === 0 ? (
              <div className="md:col-span-2 lg:col-span-3 p-10 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
                No customer groups created yet. Click Create Group to add one.
              </div>
            ) : (
              customerGroups.map((g) => {
                const m = groupMetrics.get(g.id) || { members: [], orders: 0, spend: 0 };
                const isSelected = activeGroup?.id === g.id;
                const gStatus = g.status || 'Active';
                return (
                  <div
                    key={g.id}
                    onClick={() => {
                      setSelectedGroupId(g.id);
                      setActiveTab('customers');
                    }}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all text-xs flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#FDF2F8] border-[#831843] text-[#831843]'
                        : 'bg-[var(--admin-surface)] border-[var(--admin-border)] hover:border-[#831843]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: g.color || '#831843' }} />
                          <span className="font-bold text-sm">{g.name}</span>
                        </div>
                        {g.description && (
                          <div className="text-[11px] opacity-80 mt-0.5">{g.description}</div>
                        )}
                        <div className="flex items-center gap-1.5 mt-1 text-[10px]">
                          <span className={`px-2 py-0.5 rounded font-bold ${gStatus === 'Active' ? 'bg-emerald-500/15 text-emerald-700' : 'bg-slate-500/15 text-slate-600'}`}>
                            {gStatus}
                          </span>
                          <span className="opacity-75">by {g.createdBy || 'Admin'} · {(g.createdAt || '').slice(0, 10)}</span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-lg bg-[#831843] text-white text-[10px] font-mono font-bold shrink-0">
                        {g.discountPercent || 0}% Off
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[var(--admin-border)] text-[11px] font-mono tabular-nums">
                      <div>
                        <span className="block text-[9px] uppercase opacity-70">Customers</span>
                        <span className="font-bold">{m.members.length}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] uppercase opacity-70">Orders</span>
                        <span className="font-bold">{m.orders}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] uppercase opacity-70">Revenue</span>
                        <span className="font-bold">৳{m.spend.toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)] text-[10px]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedGroupId(g.id);
                            setActiveTab('customers');
                          }}
                          className="px-2.5 py-1 rounded bg-[#831843] text-white font-bold cursor-pointer"
                        >
                          Add / View
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleExportGroupMembers('csv', g);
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
                              setEditingGroupId(g.id);
                              setName(g.name);
                              setDescription(g.description || '');
                              setDiscountPercent(String(g.discountPercent || 0));
                              setColor(g.color || GROUP_COLORS[0]);
                              setIcon(g.icon || GROUP_ICONS[0]);
                              setGroupStatus(g.status || 'Active');
                              setCreateMemberPhones(g.memberPhones || []);
                              setActiveTab('create');
                            }}
                            className="p-1.5 rounded border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget(g);
                            }}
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

      {/* Create / Edit Group Form */}
      {activeTab === 'create' && canManage && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveGroupCore(false);
          }}
          className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4 text-xs"
        >
          <div className="font-bold text-sm text-[var(--admin-text)]">
            {editingGroupId ? (isBn ? 'গ্রুপ তথ্য আপডেট করুন' : 'Edit Customer Group') : isBn ? 'নতুন কাস্টমার গ্রুপ তৈরি করুন' : 'Create Customer Group'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4">
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Group Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Platinum VIP, Wholesale Buyers"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Description</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Eligibility or campaign focus"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Discount %</label>
              <input
                type="number"
                min={0}
                max={80}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Status</label>
              <div className="flex gap-1">
                {(['Active', 'Inactive'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setGroupStatus(st)}
                    className={`flex-1 py-2 rounded-xl border text-[11px] cursor-pointer ${
                      groupStatus === st ? DEEP_ACTIVE_BTN : INACTIVE_BTN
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
              {GROUP_COLORS.map((c) => (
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
                {GROUP_ICONS.map((ic) => (
                  <option key={ic} value={ic}>{ic}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
            <div className="font-bold text-[#831843]">Select Existing Customers ({createMemberPhones.length} selected)</div>
            <input
              value={createMemberSearch}
              onChange={(e) => setCreateMemberSearch(e.target.value)}
              placeholder="Search customers by name, phone, ID..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto">
              {createCandidates.map((c) => {
                const picked = createMemberPhones.includes(c.normalizedPhone);
                return (
                  <button
                    key={c.normalizedPhone}
                    type="button"
                    onClick={() =>
                      setCreateMemberPhones((prev) =>
                        picked ? prev.filter((p) => p !== c.normalizedPhone) : [...prev, c.normalizedPhone]
                      )
                    }
                    className={`px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between cursor-pointer ${
                      picked ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                    }`}
                  >
                    <span className="truncate">{c.name} ({c.phone})</span>
                    <span>{picked ? '✓' : '+'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setActiveTab('list');
              }}
              className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => saveGroupCore(true)}
              className="px-3.5 py-2 rounded-xl border border-[#831843] text-[#831843] font-bold cursor-pointer"
            >
              Save &amp; Add Customers
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingGroupId ? 'Update Group' : 'Save Group'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Group Customers */}
      {activeTab === 'customers' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-4 space-y-4 text-xs">
          {customerGroups.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-[var(--admin-border)]">
              {customerGroups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGroupId(g.id)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer transition-all ${
                    activeGroup?.id === g.id ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                  }`}
                >
                  {g.name} ({groupMetrics.get(g.id)?.members.length || 0})
                </button>
              ))}
            </div>
          )}

          {!activeGroup ? (
            <div className="py-12 text-center text-[var(--admin-text-muted)]">Select or create a group.</div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
                <div>
                  <h3 className="text-sm font-bold text-[var(--admin-text)]">{activeGroup.name} — {activeMembers.length} Members</h3>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">
                    Default Group Discount: {activeGroup.discountPercent || 0}% · Targeted offers apply automatically in Checkout.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {onSaveCoupon && (
                    <button
                      type="button"
                      onClick={() => {
                        setPromoCode(`${activeGroup.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || 'GRP'}${activeGroup.discountPercent || 5}`);
                        setPromoExpiry(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
                        setDiscountModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#831843] text-white font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Tag className="w-3 h-3" /> Apply Discount
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleExportGroupMembers('csv')}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportGroupMembers('xlsx')}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3 h-3" /> Excel
                  </button>
                </div>
              </div>

              {canManage && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <div className="space-y-1.5">
                    <label className="font-semibold text-[var(--admin-text-muted)] block">
                      {isBn ? 'দ্রুত কাস্টমার যোগ করুন' : 'Search & Add Customer'}
                    </label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        placeholder="Name, phone, ID..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                      />
                    </div>
                    {memberSearch.trim() && (
                      <div className="max-h-36 overflow-y-auto divide-y divide-[var(--admin-border)] rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                        {assignableCandidates.map((cand) => (
                          <div key={cand.normalizedPhone} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                            <div>
                              <div className="font-semibold text-[var(--admin-text)]">{cand.name}</div>
                              <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{cand.phone}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleMember(cand.normalizedPhone, true)}
                              className="px-2 py-1 rounded bg-[#831843] text-white font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                            >
                              <UserPlus className="w-3 h-3" /> Add
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-semibold text-[var(--admin-text-muted)] block">
                      {isBn ? 'বাল্ক মোবাইল নম্বর যোগ' : 'Bulk Assign Mobiles'}
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        value={phonesInput}
                        onChange={(e) => setPhonesInput(e.target.value)}
                        placeholder="017..., 018..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleBulkAssignPhones}
                        className="px-3 py-1.5 rounded-lg bg-[#831843] text-white font-bold cursor-pointer"
                      >
                        Assign
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto border border-[var(--admin-border)] rounded-xl">
                <table className="w-full text-left">
                  <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] font-bold">
                    <tr>
                      <th className="p-3">Customer ID</th>
                      <th className="p-3">Name</th>
                      <th className="p-3">Phone</th>
                      <th className="p-3">Email</th>
                      <th className="p-3 text-right">Orders</th>
                      <th className="p-3 text-right">Spending</th>
                      <th className="p-3">Last Order</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {activeMembers.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="p-8 text-center text-[var(--admin-text-muted)]">
                          No customers assigned to this group yet.
                        </td>
                      </tr>
                    ) : (
                      activeMembers.map((m) => (
                        <tr key={m.normalizedPhone} className="hover:bg-[#FDF2F8]/50">
                          <td className="p-3 font-mono font-bold text-[#831843]">{m.customerCode}</td>
                          <td className="p-3 font-bold text-[var(--admin-text)]">{m.name}</td>
                          <td className="p-3 font-mono">{m.phone}</td>
                          <td className="p-3 text-[var(--admin-text-muted)]">{m.email || '—'}</td>
                          <td className="p-3 text-right font-mono">{m.alvinaTotalOrders}</td>
                          <td className="p-3 text-right font-mono font-bold">৳{m.alvinaTotalSpent.toLocaleString()}</td>
                          <td className="p-3 font-mono">{(m.lastOrderDate || '').slice(0, 10) || '—'}</td>
                          <td className="p-3">{m.status}</td>
                          <td className="p-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onOpen360(m.normalizedPhone)}
                                className="px-2 py-1 rounded-lg bg-[#831843] text-white text-[10px] font-bold cursor-pointer"
                              >
                                360°
                              </button>
                              {canManage && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleMember(m.normalizedPhone, false)}
                                  title="Remove from group"
                                  className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-500 hover:bg-rose-500 hover:text-white cursor-pointer"
                                >
                                  <UserMinus className="w-3.5 h-3.5" />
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
            </>
          )}
        </div>
      )}

      {/* Group Discount Modal */}
      {discountModalOpen && activeGroup && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setDiscountModalOpen(false)}>
          <form onSubmit={handleApplyGroupDiscount} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Apply Discount — {activeGroup.name}</h3>
              <button type="button" onClick={() => setDiscountModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input
              required
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="Promo Code"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono uppercase"
            />
            <input
              type="date"
              value={promoExpiry}
              onChange={(e) => setPromoExpiry(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDiscountModalOpen(false)} className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#831843] text-white font-bold cursor-pointer">Activate ({activeGroup.discountPercent || 5}% Off)</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title={`Delete Group "${deleteTarget?.name || ''}"?`}
        description="Deleting a customer group keeps all customer profiles and order histories completely safe."
        confirmLabel="Delete Group"
        tone="danger"
        onConfirm={handleConfirmDeleteGroup}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
