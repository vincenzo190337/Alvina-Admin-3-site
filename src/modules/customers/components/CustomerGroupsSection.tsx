import React, { useMemo, useState } from 'react';
import { CrmCustomer, CustomerGroupRecord, Language } from '../../../types';
import {
  UnifiedCustomerRecord,
  exportRowsToCsv,
  exportRowsToXlsx,
  normalizeBdPhone,
} from '../utils/crmUtils';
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
  X,
} from 'lucide-react';

interface CustomerGroupsSectionProps {
  customerGroups: CustomerGroupRecord[];
  unifiedCustomers: UnifiedCustomerRecord[];
  crmCustomers: CrmCustomer[];
  onSaveCustomerGroups?: (next: CustomerGroupRecord[]) => void;
  onSaveCustomers?: (next: CrmCustomer[]) => void;
  onOpen360: (phone: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: Language;
}

export const CustomerGroupsSection: React.FC<CustomerGroupsSectionProps> = ({
  customerGroups,
  unifiedCustomers,
  crmCustomers,
  onSaveCustomerGroups,
  onSaveCustomers,
  onOpen360,
  onNotify,
  userRole,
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
  const [selectedGroupId, setSelectedGroupId] = useState<string>(customerGroups[0]?.id || '');
  const [memberSearch, setMemberSearch] = useState('');
  const [phonesInput, setPhonesInput] = useState('');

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

  const activeGroup = customerGroups.find((g) => g.id === selectedGroupId) || customerGroups[0] || null;
  const activeMembers = activeGroup ? groupMetrics.get(activeGroup.id)?.members || [] : [];

  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !onSaveCustomerGroups || !name.trim()) return;
    const existing = customerGroups.find((g) => g.id === editingGroupId);
    const nextRec: CustomerGroupRecord = {
      id: existing?.id || `GRP-${Date.now().toString().slice(-5)}`,
      name: name.trim(),
      description: description.trim(),
      discountPercent: Math.max(0, Math.min(80, Number(discountPercent) || 0)),
      memberPhones: existing?.memberPhones || [],
      createdAt: existing?.createdAt || new Date().toISOString(),
    };
    const next = existing
      ? customerGroups.map((g) => (g.id === existing.id ? nextRec : g))
      : [nextRec, ...customerGroups];
    onSaveCustomerGroups(next);
    setSelectedGroupId(nextRec.id);
    setEditingGroupId(null);
    setName('');
    setDescription('');
    setDiscountPercent('5');
    setActiveTab('customers');
    onNotify?.('success', isBn ? 'গ্রুপ সংরক্ষিত হয়েছে' : `Group "${nextRec.name}" saved.`);
  };

  const handleDeleteGroup = (groupId: string) => {
    if (!canManage || !onSaveCustomerGroups) return;
    // Deleting a group preserves all underlying customer profiles!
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
    onNotify?.('info', isBn ? 'গ্রুপ মুছে ফেলা হয়েছে (সকল কাস্টমার সুরক্ষিত)' : 'Group deleted; all customer records preserved.');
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
    onNotify?.('success', isBn ? `${newPhones.length}টি নম্বর গ্রুপে যুক্ত হয়েছে` : `Assigned ${newPhones.length} customer(s) to ${activeGroup.name}.`);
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

  const handleExportGroupMembers = (format: 'csv' | 'xlsx') => {
    if (!activeGroup) return;
    const cols = [
      { key: 'code', label: 'Customer ID' },
      { key: 'name', label: 'Name' },
      { key: 'phone', label: 'Mobile' },
      { key: 'status', label: 'Status' },
      { key: 'orders', label: 'ALVINA Orders' },
      { key: 'spent', label: 'ALVINA Total Spent' },
    ];
    const rows = activeMembers.map((m) => ({
      code: m.customerCode,
      name: m.name,
      phone: m.phone,
      status: m.status,
      orders: m.alvinaTotalOrders,
      spent: m.alvinaTotalSpent,
    }));
    const fname = `alvina-group-${activeGroup.name.toLowerCase().replace(/\s+/g, '-')}`;
    if (format === 'csv') exportRowsToCsv(`${fname}.csv`, cols, rows);
    else exportRowsToXlsx(`${fname}.xlsx`, activeGroup.name, cols, rows);
    onNotify?.('success', isBn ? 'গ্রুপ সদস্য এক্সপোর্ট সম্পন্ন' : 'Group members exported.');
  };

  const assignableCandidates = useMemo(() => {
    if (!activeGroup) return [];
    const q = memberSearch.trim().toLowerCase();
    return unifiedCustomers
      .filter((c) => !c.isArchived && !c.groupIds.includes(activeGroup.id))
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.customerCode.toLowerCase().includes(q))
      .slice(0, 8);
  }, [unifiedCustomers, activeGroup, memberSearch]);

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers & CRM / Groups
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'কাস্টমার গ্রুপসমূহ' : 'Customer Groups'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'ভিআইপি, কর্পোরেট, হোলসেল ও রিসেলার গ্রুপ পরিচালনা ও বাল্ক কাস্টমার অ্যাসাইনমেন্ট'
              : 'Organize customers into targeted tiers for discount campaigns, wholesale pricing, and priority support'}
          </p>
        </div>
      </div>

      {/* Sub-view Tabs: Group List | Create Group | Group Customers */}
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
          {isBn ? `গ্রুপ তালিকা (${customerGroups.length})` : `Group List (${customerGroups.length})`}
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
            {editingGroupId ? (isBn ? 'গ্রুপ সম্পাদনা' : 'Edit Group') : isBn ? 'নতুন গ্রুপ' : 'Create Group'}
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
          {isBn ? `গ্রুপ কাস্টমার (${activeMembers.length})` : `Group Customers (${activeMembers.length})`}
        </button>
      </div>

      {/* Create / Edit Group Form */}
      {activeTab === 'create' && canManage && (
        <form
          onSubmit={handleSaveGroup}
          className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4 text-xs"
        >
          <div className="font-bold text-sm text-[var(--admin-text)]">
            {editingGroupId ? (isBn ? 'গ্রুপ তথ্য আপডেট করুন' : 'Edit Customer Group') : isBn ? 'নতুন কাস্টমার গ্রুপ তৈরি করুন' : 'Create Customer Group'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-4">
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'গ্রুপের নাম *' : 'Group Name *'}
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Platinum VIP, Wholesale Buyers"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'বিবরণ' : 'Description'}
              </label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Eligibility or campaign focus"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                {isBn ? 'ডিফল্ট ছাড় %' : 'Group Discount %'}
              </label>
              <input
                type="number"
                min={0}
                max={80}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)]"
              />
            </div>
            <div className="sm:col-span-2 flex gap-2">
              {editingGroupId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingGroupId(null);
                    setName('');
                    setDescription('');
                    setDiscountPercent('5');
                    setActiveTab('list');
                  }}
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                className="flex-1 px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingGroupId ? (isBn ? 'আপডেট' : 'Update') : isBn ? 'তৈরি করুন' : 'Create Group'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Group List */}
      {activeTab === 'list' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {customerGroups.length === 0 ? (
            <div className="md:col-span-2 lg:col-span-3 p-10 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
              No customer groups created yet. Click Create Group to add one.
            </div>
          ) : (
            customerGroups.map((g) => {
              const m = groupMetrics.get(g.id) || { members: [], orders: 0, spend: 0 };
              const isSelected = activeGroup?.id === g.id;
              return (
                <div
                  key={g.id}
                  onClick={() => {
                    setSelectedGroupId(g.id);
                    setActiveTab('customers');
                  }}
                  className={`p-4 rounded-2xl border cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]'
                      : 'bg-[var(--admin-surface)] border-[var(--admin-border)] hover:bg-[#FDF2F8]/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{g.name}</div>
                      {g.description && (
                        <div className={`text-[11px] mt-0.5 ${isSelected ? 'text-[#831843]/80' : 'text-[var(--admin-text-muted)]'}`}>
                          {g.description}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded-lg bg-white/80 dark:bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] font-mono font-bold text-[#831843]">
                        {g.discountPercent || 0}% Off
                      </span>
                      {canManage && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingGroupId(g.id);
                              setName(g.name);
                              setDescription(g.description || '');
                              setDiscountPercent(String(g.discountPercent || 0));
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
                              handleDeleteGroup(g.id);
                            }}
                            className="p-1 rounded text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-3 pt-2.5 border-t border-black/10 text-[11px] font-mono tabular-nums">
                    <div>
                      <span className="block text-[9px] uppercase opacity-70">Members</span>
                      <span className="font-bold">{m.members.length}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase opacity-70">ALVINA Orders</span>
                      <span className="font-bold">{m.orders}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase opacity-70">Revenue</span>
                      <span className="font-bold">৳{m.spend.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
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
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    activeGroup?.id === g.id
                      ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                      : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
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
                    Discounts targeted to this group automatically apply in Checkout & Discount Hub.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleExportGroupMembers('csv')}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportGroupMembers('xlsx')}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3 h-3" /> Excel
                  </button>
                </div>
              </div>

              {canManage && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <div className="space-y-1.5">
                    <label className="font-semibold text-[var(--admin-text-muted)] block">
                      {isBn ? 'দ্রুত কাস্টমার যোগ করুন' : 'Search & Assign Customer'}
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
                              className="px-2 py-1 rounded bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold text-[10px] flex items-center gap-1 cursor-pointer"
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
                        className="px-3 py-1.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] font-bold cursor-pointer"
                      >
                        Assign
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="divide-y divide-[var(--admin-border)] border border-[var(--admin-border)] rounded-xl overflow-hidden">
                {activeMembers.length === 0 ? (
                  <div className="p-6 text-center text-[var(--admin-text-muted)]">
                    No customers assigned to this group yet.
                  </div>
                ) : (
                  activeMembers.map((m) => (
                    <div key={m.normalizedPhone} className="p-3 flex items-center justify-between gap-3 hover:bg-[#FDF2F8]/50">
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpen360(m.normalizedPhone)}
                          className="font-bold text-[var(--admin-text)] hover:text-[#831843] cursor-pointer"
                        >
                          {m.name} <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">({m.customerCode})</span>
                        </button>
                        <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                          {m.phone} · {m.alvinaTotalOrders} orders · ৳{m.alvinaTotalSpent.toLocaleString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpen360(m.normalizedPhone)}
                          className="px-2 py-1 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[10px] font-bold cursor-pointer"
                        >
                          360°
                        </button>
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => handleToggleMember(m.normalizedPhone, false)}
                            title="Remove from group"
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
