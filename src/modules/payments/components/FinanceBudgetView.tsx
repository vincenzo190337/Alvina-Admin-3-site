import React, { useMemo, useState } from 'react';
import {
  BusinessCategoryScope,
  ExpenseRecord,
  FinanceBudgetPlan,
  Order,
  Product,
} from '../../../types';
import {
  BUSINESS_CATEGORY_SCOPES,
  expenseMatchesCategoryScope,
  exportRowsToCsv,
  exportRowsToExcel,
  getOrderScopedRevenue,
  orderMatchesCategoryScope,
} from '../../../utils/businessCategory';
import { isExpenseApproved } from '../utils/financeHelpers';
import {
  ChartColumnIncreasing,
  Plus,
  Edit3,
  Trash2,
  AlertTriangle,
  TrendingDown,
  Download,
  FileSpreadsheet,
  X,
} from 'lucide-react';

interface FinanceBudgetViewProps {
  budgets: FinanceBudgetPlan[];
  onSaveBudgets: (next: FinanceBudgetPlan[]) => void;
  expenses: ExpenseRecord[];
  orders: Order[];
  products?: Product[];
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

const EXPENSE_CATEGORIES: ExpenseRecord['category'][] = [
  'Product Purchase',
  'Supplier Payment',
  'Marketing',
  'Facebook Ads',
  'Courier',
  'Packaging',
  'Salary',
  'Staff Salary',
  'Rent',
  'Showroom Rent',
  'Electricity',
  'Internet',
  'Office',
  'Parlour',
  'Maintenance',
  'Travel',
  'Fabric & Sewing',
  'Utility & Tea',
  'Other',
];

export const FinanceBudgetView: React.FC<FinanceBudgetViewProps> = ({
  budgets,
  onSaveBudgets,
  expenses,
  orders,
  products = [],
  onNavigate,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [periodFilter, setPeriodFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Expense Limit' | 'Revenue Target'>('All');
  const [periodTypeFilter, setPeriodTypeFilter] = useState<'All' | 'Monthly' | 'Yearly'>('All');
  const [divisionFilter, setDivisionFilter] = useState<BusinessCategoryScope>('All');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [periodType, setPeriodType] = useState<'Monthly' | 'Yearly'>('Monthly');
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [businessCategory, setBusinessCategory] = useState<BusinessCategoryScope>('All');
  const [budgetType, setBudgetType] = useState<'Expense Limit' | 'Revenue Target'>('Expense Limit');
  const [category, setCategory] = useState<FinanceBudgetPlan['category']>('Facebook Ads');
  const [allocatedAmount, setAllocatedAmount] = useState('50000');
  const [alertThresholdPercent, setAlertThresholdPercent] = useState('80');
  const [owner, setOwner] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'Active' | 'Closed'>('Active');

  const computeActualForBudget = (b: FinanceBudgetPlan): number => {
    const scope = b.businessCategory || 'All';
    const matchesPeriod = (dateStr?: string) => {
      if (b.period === 'All' || !b.period) return true;
      if (b.periodType === 'Yearly') return String(dateStr || '').startsWith(b.period.slice(0, 4));
      return String(dateStr || '').startsWith(b.period);
    };

    if (b.budgetType === 'Revenue Target') {
      return orders
        .filter(
          (o) =>
            !o.deletedAt &&
            o.status !== 'Cancelled' &&
            o.status !== 'Delivery Cancel' &&
            o.status !== 'Return' &&
            o.status !== 'Returned' &&
            orderMatchesCategoryScope(o, products, scope) &&
            matchesPeriod(o.date)
        )
        .reduce((s, o) => s + getOrderScopedRevenue(o, products, scope), 0);
    }

    return expenses
      .filter((e) => {
        if (!isExpenseApproved(e)) return false;
        if (!expenseMatchesCategoryScope(e, scope)) return false;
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
      .filter((b) => (periodTypeFilter === 'All' ? true : (b.periodType || 'Monthly') === periodTypeFilter))
      .filter((b) => (divisionFilter === 'All' ? true : (b.businessCategory || 'All') === divisionFilter))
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
  }, [budgets, expenses, orders, products, periodFilter, typeFilter, periodTypeFilter, divisionFilter]);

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
    setPeriodType('Monthly');
    setPeriod(new Date().toISOString().slice(0, 7));
    setBusinessCategory('All');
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
    setPeriodType(b.periodType || 'Monthly');
    setPeriod(b.period);
    setBusinessCategory(b.businessCategory || 'All');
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
      periodType,
      period: period.trim() || 'All',
      businessCategory,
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

  const exportBudgetRows = () =>
    enrichedBudgets.map((x) => [
      x.budget.title,
      x.budget.periodType || 'Monthly',
      x.budget.period,
      x.budget.businessCategory || 'All',
      x.budget.budgetType,
      x.budget.category,
      x.allocated,
      x.actual,
      `${x.pct}%`,
      x.remaining,
      x.budget.status,
    ]);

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
              ? 'অনুমোদিত খরচ ও সক্রিয় অর্ডারের সাথে রিয়েল-টাইম বাজেট তুলনা'
              : 'Monthly & Yearly expense limits and revenue targets synced live with Approved Expenses and Active Orders'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              exportRowsToCsv(
                'alvina-budgets.csv',
                ['Title', 'Cycle', 'Period', 'Division', 'Type', 'Category', 'Allocated', 'Actual', 'Usage %', 'Remaining', 'Status'],
                exportBudgetRows()
              );
              onNotify?.('success', 'Budget plan exported to CSV.');
            }}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => {
              exportRowsToExcel(
                'alvina-budgets.xlsx',
                'Budgets',
                ['Title', 'Cycle', 'Period', 'Division', 'Type', 'Category', 'Allocated', 'Actual', 'Usage %', 'Remaining', 'Status'],
                exportBudgetRows()
              );
              onNotify?.('success', 'Budget plan exported to Excel.');
            }}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={() => onNavigate('expense_entries')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer"
          >
            <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
            <span>{isBn ? 'ব্যয় দেখুন' : 'View Expenses'}</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#831843] border border-[#831843] text-white keep-white font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন বাজেট' : 'Create Budget'}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">Expense Budget Allocated</div>
          <div className="text-2xl font-black text-[var(--admin-text)] font-mono mt-1 tabular-nums">
            ৳{kpis.totalExpenseAllocated.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">Approved Actual Spend</div>
          <div className="text-2xl font-black text-rose-400 font-mono mt-1 tabular-nums">
            ৳{kpis.totalExpenseActual.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">Revenue Target / Actual</div>
          <div className="text-xl font-black text-emerald-400 font-mono mt-1 tabular-nums">
            ৳{kpis.totalRevenueTarget.toLocaleString()} / ৳{kpis.totalRevenueActual.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">Over-Budget Alerts</div>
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
            <option value="All">All Budget Types</option>
            <option value="Expense Limit">Expense Limit</option>
            <option value="Revenue Target">Revenue Target</option>
          </select>
          <select
            value={periodTypeFilter}
            onChange={(e) => setPeriodTypeFilter(e.target.value as 'All' | 'Monthly' | 'Yearly')}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
          >
            <option value="All">Monthly &amp; Yearly</option>
            <option value="Monthly">Monthly Plans</option>
            <option value="Yearly">Yearly Plans</option>
          </select>
          <select
            value={divisionFilter}
            onChange={(e) => setDivisionFilter(e.target.value as BusinessCategoryScope)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
          >
            {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>Division: {c}</option>)}
          </select>
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
          >
            <option value="All">All Periods</option>
            {availablePeriods.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <span className="text-[var(--admin-text-muted)]">
          {enrichedBudgets.length} budget plans
        </span>
      </div>

      {/* Budget Cards */}
      {enrichedBudgets.length === 0 ? (
        <div className="p-10 text-center text-xs text-[var(--admin-text-muted)] bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)]">
          No budgets match the selected filters. Click "Create Budget" to set category spending limits or revenue targets.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {enrichedBudgets.map(({ budget, actual, allocated, pct, remaining, isOverExpense, isNearExpense, isTargetMet }) => {
            const barWidth = Math.min(100, Math.max(0, pct));
            const barColor =
              budget.budgetType === 'Revenue Target'
                ? isTargetMet
                  ? 'bg-emerald-500'
                  : 'bg-[#831843]'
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
                        {budget.periodType || 'Monthly'} · {budget.period}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px]">
                        {budget.businessCategory || 'All'}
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
                        Owner: {budget.owner}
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
                      Actual: <strong className="text-[var(--admin-text)]">৳{actual.toLocaleString()}</strong>
                    </span>
                    <span className="text-[var(--admin-text-muted)]">
                      Allocated: <strong className="text-[var(--admin-text)]">৳{allocated.toLocaleString()}</strong> ({pct}%)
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
                        <span>Over by ৳{Math.abs(remaining).toLocaleString()}</span>
                      </span>
                    ) : budget.budgetType === 'Revenue Target' ? (
                      <span className={isTargetMet ? 'text-emerald-400 font-bold' : 'text-[var(--admin-text-muted)]'}>
                        {isTargetMet ? 'Target Achieved ✓' : `To target: ৳${Math.max(0, remaining).toLocaleString()}`}
                      </span>
                    ) : (
                      <span className={isNearExpense ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>
                        Remaining: ৳{remaining.toLocaleString()}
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
                {editingId ? 'Edit Budget Plan' : 'Create Budget Plan'}
              </h4>
              <button type="button" onClick={() => setIsModalOpen(false)} className="p-1 rounded-lg hover:bg-[var(--admin-soft-bg)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Budget Title *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Monthly Meta Ads Cap"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Budget Cycle</label>
                  <select
                    value={periodType}
                    onChange={(e) => {
                      const nextType = e.target.value as 'Monthly' | 'Yearly';
                      setPeriodType(nextType);
                      setPeriod(nextType === 'Yearly' ? new Date().toISOString().slice(0, 4) : new Date().toISOString().slice(0, 7));
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Yearly">Yearly</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                    {periodType === 'Yearly' ? 'Year (YYYY)' : 'Month (YYYY-MM)'}
                  </label>
                  <input
                    required
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                    placeholder={periodType === 'Yearly' ? '2026' : '2026-12'}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Budget Type</label>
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
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Business Division</label>
                  <select
                    value={businessCategory}
                    onChange={(e) => setBusinessCategory(e.target.value as BusinessCategoryScope)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              {budgetType === 'Expense Limit' && (
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Tracked Expense Category</label>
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
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Allocated Amount (৳) *</label>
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
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Alert Threshold (%)</label>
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
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Owner</label>
                  <input
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Status</label>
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
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#831843] border border-[#831843] text-white keep-white font-bold cursor-pointer"
                >
                  {editingId ? 'Update' : 'Create Budget'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
