import React, { useMemo, useState } from 'react';
import {
  ExpenseRecord,
  FinanceBudgetPlan,
  Order,
} from '../../../types';
import {
  ChartColumnIncreasing,
  Plus,
  Edit3,
  Trash2,
  AlertTriangle,
  TrendingDown,
  X,
} from 'lucide-react';

interface FinanceBudgetViewProps {
  budgets: FinanceBudgetPlan[];
  onSaveBudgets: (next: FinanceBudgetPlan[]) => void;
  expenses: ExpenseRecord[];
  orders: Order[];
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

const EXPENSE_CATEGORIES: ExpenseRecord['category'][] = [
  'Fabric & Sewing',
  'Showroom Rent',
  'Staff Salary',
  'Facebook Ads',
  'Packaging',
  'Utility & Tea',
];

export const FinanceBudgetView: React.FC<FinanceBudgetViewProps> = ({
  budgets,
  onSaveBudgets,
  expenses,
  orders,
  onNavigate,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [periodFilter, setPeriodFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Expense Limit' | 'Revenue Target'>('All');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [budgetType, setBudgetType] = useState<'Expense Limit' | 'Revenue Target'>('Expense Limit');
  const [category, setCategory] = useState<FinanceBudgetPlan['category']>('Facebook Ads');
  const [allocatedAmount, setAllocatedAmount] = useState('50000');
  const [alertThresholdPercent, setAlertThresholdPercent] = useState('80');
  const [owner, setOwner] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'Active' | 'Closed'>('Active');

  const computeActualForBudget = (b: FinanceBudgetPlan): number => {
    const matchesPeriod = (dateStr?: string) =>
      b.period === 'All' || !b.period ? true : String(dateStr || '').startsWith(b.period);

    if (b.budgetType === 'Revenue Target') {
      return orders
        .filter(
          (o) =>
            !o.deletedAt &&
            o.status !== 'Cancelled' &&
            o.status !== 'Delivery Cancel' &&
            o.status !== 'Return' &&
            o.status !== 'Returned' &&
            matchesPeriod(o.date)
        )
        .reduce((s, o) => s + Number(o.total || 0), 0);
    }

    return expenses
      .filter((e) => {
        if (!matchesPeriod(e.date)) return false;
        if (b.category === 'All Operating Expenses') return true;
        return e.category === b.category;
      })
      .reduce((s, e) => s + Number(e.amount || 0), 0);
  };

  const enrichedBudgets = useMemo(() => {
    return budgets
      .filter((b) => (periodFilter === 'All' ? true : b.period === periodFilter))
      .filter((b) => (typeFilter === 'All' ? true : b.budgetType === typeFilter))
      .map((b) => {
        const actual = computeActualForBudget(b);
        const allocated = Math.max(0, Number(b.allocatedAmount || 0));
        const pct = allocated > 0 ? Math.round((actual / allocated) * 100) : 0;
        const remaining = allocated - actual;
        const isOverExpense = b.budgetType === 'Expense Limit' && actual > allocated;
        const isNearExpense =
          b.budgetType === 'Expense Limit' && !isOverExpense && pct >= (b.alertThresholdPercent || 80);
        const isTargetMet = b.budgetType === 'Revenue Target' && actual >= allocated;
        return {
          budget: b,
          actual,
          allocated,
          pct,
          remaining,
          isOverExpense,
          isNearExpense,
          isTargetMet,
        };
      });
  }, [budgets, expenses, orders, periodFilter, typeFilter]);

  const kpis = useMemo(() => {
    const expenseBudgets = enrichedBudgets.filter((x) => x.budget.budgetType === 'Expense Limit');
    const revenueBudgets = enrichedBudgets.filter((x) => x.budget.budgetType === 'Revenue Target');
    return {
      totalExpenseAllocated: expenseBudgets.reduce((s, x) => s + x.allocated, 0),
      totalExpenseActual: expenseBudgets.reduce((s, x) => s + x.actual, 0),
      totalRevenueTarget: revenueBudgets.reduce((s, x) => s + x.allocated, 0),
      totalRevenueActual: revenueBudgets.reduce((s, x) => s + x.actual, 0),
      overBudgetCount: expenseBudgets.filter((x) => x.isOverExpense).length,
    };
  }, [enrichedBudgets]);

  const availablePeriods = useMemo(() => {
    const set = new Set<string>(budgets.map((b) => b.period));
    return Array.from(set).sort().reverse();
  }, [budgets]);

  const openAddModal = () => {
    setEditingId(null);
    setTitle('');
    setPeriod(new Date().toISOString().slice(0, 7));
    setBudgetType('Expense Limit');
    setCategory('Facebook Ads');
    setAllocatedAmount('50000');
    setAlertThresholdPercent('80');
    setOwner('');
    setNotes('');
    setStatus('Active');
    setIsModalOpen(true);
  };

  const openEditModal = (b: FinanceBudgetPlan) => {
    setEditingId(b.id);
    setTitle(b.title);
    setPeriod(b.period);
    setBudgetType(b.budgetType);
    setCategory(b.category);
    setAllocatedAmount(String(b.allocatedAmount));
    setAlertThresholdPercent(String(b.alertThresholdPercent));
    setOwner(b.owner || '');
    setNotes(b.notes || '');
    setStatus(b.status);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    const existing = editingId ? budgets.find((b) => b.id === editingId) : undefined;
    const rec: FinanceBudgetPlan = {
      id: editingId || `bdg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      period: period.trim() || 'All',
      budgetType,
      category: budgetType === 'Revenue Target' ? 'Sales Revenue' : category,
      allocatedAmount: Math.max(0, Number(allocatedAmount) || 0),
      alertThresholdPercent: Math.max(10, Math.min(100, Number(alertThresholdPercent) || 80)),
      owner: owner.trim() || undefined,
      notes: notes.trim() || undefined,
      status,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    const next = editingId ? budgets.map((b) => (b.id === editingId ? rec : b)) : [rec, ...budgets];
    onSaveBudgets(next);
    setIsModalOpen(false);
    onNotify?.('success', isBn ? 'বাজেট প্ল্যান সংরক্ষিত হয়েছে।' : `Budget plan "${rec.title}" saved.`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ChartColumnIncreasing className="w-5 h-5 text-[#60A5FA]" />
            <span>{isBn ? 'বাজেট পরিকল্পনা ও ট্র্যাকিং' : 'Budget Planning & Variance Tracking'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'খরচের ক্যাটাগরি ও সেলস টার্গেট অনুযায়ী বাজেট নির্ধারণ এবং প্রকৃত খরচের তুলনা দেখুন'
              : 'Set expense limits and revenue targets synced live with recorded Expenses and active Orders'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('expense_entries')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
          >
            <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
            <span>{isBn ? 'ব্যয় দেখুন' : 'View Expenses'}</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white keep-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন বাজেট' : 'Create Budget'}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'মোট ব্যয় বাজেট' : 'Expense Budget Allocated'}</div>
          <div className="text-2xl font-black text-[var(--admin-text)] font-mono mt-1 tabular-nums">
            ৳{kpis.totalExpenseAllocated.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'প্রকৃত ব্যয় (ম্যাচড)' : 'Matched Actual Spend'}</div>
          <div className="text-2xl font-black text-rose-400 font-mono mt-1 tabular-nums">
            ৳{kpis.totalExpenseActual.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'আয় লক্ষ্য / প্রকৃত' : 'Revenue Target / Actual'}</div>
          <div className="text-xl font-black text-emerald-400 font-mono mt-1 tabular-nums">
            ৳{kpis.totalRevenueTarget.toLocaleString()} / ৳{kpis.totalRevenueActual.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'বাজেট অতিক্রম করেছে' : 'Over-Budget Alerts'}</div>
          <div className={`text-2xl font-black font-mono mt-1 tabular-nums ${kpis.overBudgetCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {kpis.overBudgetCount}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center justify-between bg-[var(--admin-surface-alt)] p-3.5 rounded-2xl border border-[var(--admin-border)] text-xs">
        <div className="flex flex-wrap gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'All' | 'Expense Limit' | 'Revenue Target')}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
          >
            <option value="All">{isBn ? 'সব ধরন' : 'All Budget Types'}</option>
            <option value="Expense Limit">Expense Limit</option>
            <option value="Revenue Target">Revenue Target</option>
          </select>
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
          >
            <option value="All">{isBn ? 'সকল সময়কাল' : 'All Periods'}</option>
            {availablePeriods.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <span className="text-[var(--admin-text-muted)]">
          {enrichedBudgets.length} {isBn ? 'টি বাজেট প্ল্যান' : 'budget plans'}
        </span>
      </div>

      {/* Budget Cards */}
      {enrichedBudgets.length === 0 ? (
        <div className="p-10 text-center text-xs text-[var(--admin-text-muted)] bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)]">
          {isBn
            ? 'কোনো বাজেট প্ল্যান তৈরি নেই। "Create Budget" দিয়ে ব্যয়ের সীমা বা আয়ের টার্গেট সেট করুন।'
            : 'No budgets configured yet. Click "Create Budget" to set category spending limits or monthly sales targets.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {enrichedBudgets.map(({ budget, actual, allocated, pct, remaining, isOverExpense, isNearExpense, isTargetMet }) => {
            const barWidth = Math.min(100, Math.max(0, pct));
            const barColor =
              budget.budgetType === 'Revenue Target'
                ? isTargetMet
                  ? 'bg-emerald-500'
                  : 'bg-[#2563EB]'
                : isOverExpense
                ? 'bg-rose-500'
                : isNearExpense
                ? 'bg-amber-500'
                : 'bg-emerald-500';

            return (
              <div key={budget.id} className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[var(--admin-text)]">{budget.title}</span>
                      <span className="px-2 py-0.5 rounded-md bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[10px]">
                        {budget.period}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          budget.budgetType === 'Revenue Target'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-sky-500/15 text-sky-400'
                        }`}
                      >
                        {budget.category}
                      </span>
                    </div>
                    {budget.owner && (
                      <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                        {isBn ? 'দায়িত্বপ্রাপ্ত:' : 'Owner:'} {budget.owner}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(budget)}
                      className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:text-[#60A5FA] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveBudgets(budgets.filter((x) => x.id !== budget.id))}
                      className="p-1.5 rounded-lg bg-[var(--admin-surface)] text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5 font-mono">
                    <span className="text-[var(--admin-text-muted)]">
                      {isBn ? 'প্রকৃত:' : 'Actual:'} <strong className="text-[var(--admin-text)]">৳{actual.toLocaleString()}</strong>
                    </span>
                    <span className="text-[var(--admin-text-muted)]">
                      {isBn ? 'বরাদ্দ:' : 'Allocated:'} <strong className="text-[var(--admin-text)]">৳{allocated.toLocaleString()}</strong> ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[var(--admin-surface)] overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${barWidth}%` }} />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="font-mono">
                    {isOverExpense ? (
                      <span className="inline-flex items-center gap-1 text-rose-400 font-bold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{isBn ? 'অতিরিক্ত ব্যয়:' : 'Over by'} ৳{Math.abs(remaining).toLocaleString()}</span>
                      </span>
                    ) : budget.budgetType === 'Revenue Target' ? (
                      <span className={isTargetMet ? 'text-emerald-400 font-bold' : 'text-[var(--admin-text-muted)]'}>
                        {isTargetMet
                          ? isBn ? 'লক্ষ্যমাত্রা অর্জিত ✓' : 'Target Achieved ✓'
                          : `${isBn ? 'বাকি:' : 'To target:'} ৳${Math.max(0, remaining).toLocaleString()}`}
                      </span>
                    ) : (
                      <span className={isNearExpense ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>
                        {isBn ? 'অবশিষ্ট:' : 'Remaining:'} ৳{remaining.toLocaleString()}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-[var(--admin-text-muted)]">{budget.status}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-[var(--admin-text)]">
                {editingId ? (isBn ? 'বাজেট এডিট করুন' : 'Edit Budget Plan') : (isBn ? 'নতুন বাজেট তৈরি করুন' : 'Create Budget Plan')}
              </h4>
              <button type="button" onClick={() => setIsModalOpen(false)} className="p-1 rounded-lg hover:bg-[var(--admin-soft-bg)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">{isBn ? 'বাজেট শিরোনাম *' : 'Budget Title *'}</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. November Meta Ads Cap"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">{isBn ? 'ধরন' : 'Budget Type'}</label>
                  <select
                    value={budgetType}
                    onChange={(e) => {
                      const t = e.target.value as 'Expense Limit' | 'Revenue Target';
                      setBudgetType(t);
                      setCategory(t === 'Revenue Target' ? 'Sales Revenue' : 'Facebook Ads');
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="Expense Limit">Expense Limit</option>
                    <option value="Revenue Target">Revenue Target</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">{isBn ? 'মাস (YYYY-MM বা All)' : 'Period (YYYY-MM or All)'}</label>
                  <input
                    required
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                    placeholder="2026-11 or All"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
              </div>

              {budgetType === 'Expense Limit' && (
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">{isBn ? 'খরচের ক্যাটাগরি' : 'Tracked Expense Category'}</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FinanceBudgetPlan['category'])}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="All Operating Expenses">All Operating Expenses</option>
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">{isBn ? 'বরাদ্দকৃত পরিমাণ (৳) *' : 'Allocated Amount (৳) *'}</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={allocatedAmount}
                    onChange={(e) => setAllocatedAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">{isBn ? 'সতর্কতা থ্রেশহোল্ড (%)' : 'Alert Threshold (%)'}</label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={alertThresholdPercent}
                    onChange={(e) => setAlertThresholdPercent(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">{isBn ? 'দায়িত্বপ্রাপ্ত' : 'Owner'}</label>
                  <input
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">{isBn ? 'স্ট্যাটাস' : 'Status'}</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'Active' | 'Closed')}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="Active">Active</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white keep-white font-bold cursor-pointer"
                >
                  {editingId ? (isBn ? 'আপডেট' : 'Update') : (isBn ? 'সেভ করুন' : 'Create Budget')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
