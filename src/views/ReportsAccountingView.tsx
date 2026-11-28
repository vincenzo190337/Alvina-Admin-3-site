import React, { useState, useEffect, useMemo } from 'react';
import { Order, ExpenseRecord, ReconciliationRecord, SystemConfig, Language } from '../types';
import {
  BarChart3,
  TrendingUp,
  CreditCard,
  CheckCircle2,
  Plus,
  X,
} from 'lucide-react';

interface ReportsAccountingViewProps {
  orders: Order[];
  expenses: ExpenseRecord[];
  reconciliations: ReconciliationRecord[];
  config: SystemConfig;
  onSaveExpense: (exp: ExpenseRecord) => void;
  onSaveReconciliation: (rec: ReconciliationRecord) => void;
  initialTab?: 'reports' | 'accounting' | 'expenses' | 'reconciliation';
  lang?: Language;
}

export const ReportsAccountingView: React.FC<ReportsAccountingViewProps> = ({
  orders,
  expenses,
  reconciliations,
  onSaveExpense,
  initialTab = 'reports',
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'reports' | 'accounting' | 'expenses' | 'reconciliation'>(
    initialTab
  );

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Expense modal state
  const [isExpenseOpen, setIsExpenseOpen] = useState(false);
  const [expenseCat, setExpenseCat] = useState<ExpenseRecord['category']>('Facebook Ads');
  const [expenseAmount, setExpenseAmount] = useState<number>(3000);
  const [paidTo, setPaidTo] = useState('');
  const [expenseMethod, setExpenseMethod] = useState<ExpenseRecord['method']>('bKash');
  const [expenseNote, setExpenseNote] = useState('');
  const [expenseError, setExpenseError] = useState('');

  useEffect(() => {
    if (!isExpenseOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsExpenseOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isExpenseOpen]);

  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAt), [orders]);
  const deliveredOrders = activeOrders.filter((o) => o.status === 'Delivered');
  const totalRevenueDelivered = deliveredOrders.reduce((sum, o) => sum + o.total, 0);
  const totalRevenueAll = activeOrders.reduce((sum, o) => sum + o.total, 0);

  const totalCogs = activeOrders.reduce((sum, o) => {
    const itemCost = o.items.reduce((s, i) => s + (i.costPrice || i.price * 0.58) * i.qty, 0);
    return sum + itemCost;
  }, 0);

  const totalExpenseAmount = expenses.reduce((sum, e) => sum + e.amount, 0);
  const grossProfit = totalRevenueAll - totalCogs;
  const netProfit = grossProfit - totalExpenseAmount;
  const profitMargin = totalRevenueAll ? Math.round((netProfit / totalRevenueAll) * 100) : 0;

  // Dynamic Top Selling Collections from live orders
  const topSellingItems = useMemo(() => {
    const map = new Map<string, { name: string; sold: number; rev: number }>();
    activeOrders.forEach((o) => {
      o.items.forEach((it) => {
        const cur = map.get(it.name) || { name: it.name, sold: 0, rev: 0 };
        cur.sold += it.qty;
        cur.rev += it.price * it.qty;
        map.set(it.name, cur);
      });
    });
    return Array.from(map.values())
      .sort((a, b) => b.rev - a.rev)
      .slice(0, 5);
  }, [activeOrders]);

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paidTo.trim() || expenseAmount <= 0) {
      setExpenseError(
        isBn ? 'সঠিক প্রাপকের নাম ও খরচের পরিমাণ দিন।' : 'Enter recipient name and valid expense amount.'
      );
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const isDuplicate = expenses.some(
      (ex) =>
        ex.date === today &&
        ex.category === expenseCat &&
        Number(ex.amount) === Number(expenseAmount) &&
        ex.paidTo.trim().toLowerCase() === paidTo.trim().toLowerCase() &&
        (ex.note || '') === expenseNote.trim()
    );
    if (isDuplicate) {
      setExpenseError(
        isBn ? 'একই তারিখ, খাত ও পরিমাণের ডুপ্লিকেট এন্ট্রি ইতিমধ্যে রয়েছে।' : 'Duplicate transaction detected for today with the same category, recipient, and amount.'
      );
      return;
    }
    setExpenseError('');

    const exp: ExpenseRecord = {
      id: Date.now(),
      date: today,
      category: expenseCat,
      amount: expenseAmount,
      paidTo: paidTo.trim(),
      method: expenseMethod,
      note: expenseNote.trim() || undefined,
    };

    onSaveExpense(exp);
    setIsExpenseOpen(false);
    setPaidTo('');
    setExpenseNote('');
  };

  return (
    <div className="space-y-6">
      {/* Top Bar with Navigation Tabs */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            {activeTab === 'reports' && <BarChart3 className="w-5 h-5 text-[#60A5FA]" />}
            {activeTab === 'accounting' && <TrendingUp className="w-5 h-5 text-[#60A5FA]" />}
            {activeTab === 'expenses' && <CreditCard className="w-5 h-5 text-[#60A5FA]" />}
            {activeTab === 'reconciliation' && <CheckCircle2 className="w-5 h-5 text-[#60A5FA]" />}
            <span>
              {activeTab === 'reports' && (isBn ? 'সেলস রিপোর্ট ও পারফরম্যান্স' : 'Sales Reports & Performance')}
              {activeTab === 'accounting' && (isBn ? 'আয়-ব্যয় ও নীট লাভ-ক্ষতি' : 'Accounting & Profit / Loss Statement')}
              {activeTab === 'expenses' && (isBn ? 'ব্যবসায়িক খরচের হিসাব' : 'Business Expense Manager')}
              {activeTab === 'reconciliation' && (isBn ? 'পেমেন্ট গেটওয়ে রিকনসিলিয়েশন' : 'Payment Gateway Reconciliation')}
            </span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'দৈনিক বিক্রয়, পণ্যের উৎপাদন খরচ ও ব্যবসায়িক ব্যয়ের পর চূড়ান্ত লাভ-ক্ষতি'
              : 'Live gross revenue, product COGS, operating expenses, and net profitability metrics'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)] overflow-x-auto">
            {[
              { id: 'reports', label: isBn ? 'রিপোর্টস' : 'Reports' },
              { id: 'accounting', label: isBn ? 'লাভ-ক্ষতি' : 'Profit & Loss' },
              { id: 'expenses', label: `${isBn ? 'খরচ' : 'Expenses'} (${expenses.length})` },
              { id: 'reconciliation', label: isBn ? 'রিকনসিলিয়েশন' : 'Reconciliation' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[var(--admin-text)] hover:text-[var(--admin-text)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'expenses' && (
            <button
              onClick={() => {
                setExpenseError('');
                setIsExpenseOpen(!isExpenseOpen);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'নতুন খরচ যোগ' : 'Add Expense'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Expense Modal */}
      {isExpenseOpen && (
        <div
          onClick={() => setIsExpenseOpen(false)}
          className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-2xl space-y-3 text-xs"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? 'নতুন ব্যবসায়িক খরচ এন্ট্রি' : 'Record Business Expense'}
              </h3>
              <button onClick={() => setIsExpenseOpen(false)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {expenseError && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 font-semibold">
                {expenseError}
              </div>
            )}
            <form onSubmit={handleExpenseSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'খরচের খাত *' : 'Expense Category *'}</label>
                <select
                  value={expenseCat}
                  onChange={(e) => setExpenseCat(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                >
                  <option value="Facebook Ads">Facebook Ads</option>
                  <option value="Fabric & Sewing">Fabric & Sewing</option>
                  <option value="Showroom Rent">Showroom Rent</option>
                  <option value="Staff Salary">Staff Salary</option>
                  <option value="Packaging">Packaging</option>
                  <option value="Utility & Tea">Utility & Operations</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'পরিমাণ (৳) *' : 'Amount (৳) *'}</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={expenseAmount}
                  onChange={(e) => setExpenseAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'প্রাপক / কোম্পানি *' : 'Paid To *'}</label>
                <input
                  required
                  value={paidTo}
                  onChange={(e) => setPaidTo(e.target.value)}
                  placeholder="e.g. Meta Platforms / Landlord"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'পেমেন্ট মেথড' : 'Payment Method'}</label>
                <select
                  value={expenseMethod}
                  onChange={(e) => setExpenseMethod(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                >
                  <option value="bKash">bKash</option>
                  <option value="Bank">Bank</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'নোট / ভাউচার' : 'Note / Voucher Reference'}</label>
                <input
                  value={expenseNote}
                  onChange={(e) => setExpenseNote(e.target.value)}
                  placeholder="Optional voucher or invoice number"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>
              <div className="sm:col-span-2 pt-2 flex justify-end gap-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setIsExpenseOpen(false)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] cursor-pointer"
                >
                  {isBn ? 'খরচ সেভ করুন' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 1. REPORTS TAB */}
      {activeTab === 'reports' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'মোট অর্ডার' : 'Total Active Orders'}</span>
              <div className="text-2xl font-bold text-[var(--admin-text)] font-mono mt-1 tabular-nums">{activeOrders.length}</div>
              <span className="text-[11px] text-[#36c98b] mt-1 block">
                {isBn ? 'ডেলিভারি রেট:' : 'Delivery Rate:'}{' '}
                {activeOrders.length ? Math.round((deliveredOrders.length / activeOrders.length) * 100) : 0}%
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'ডেলিভার্ড রেভিনিউ' : 'Delivered Revenue'}</span>
              <div className="text-2xl font-bold text-[#36c98b] font-mono mt-1 tabular-nums">
                ৳{totalRevenueDelivered.toLocaleString()}
              </div>
              <span className="text-[11px] text-[var(--admin-text-muted)] mt-1 block font-mono tabular-nums">
                {isBn ? 'মোট বুকিং:' : 'Gross booked:'} ৳{totalRevenueAll.toLocaleString()}
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'পরিচালন ব্যয়' : 'Operating Expenses'}</span>
              <div className="text-2xl font-bold text-[var(--admin-error-text)] font-mono mt-1 tabular-nums">
                ৳{totalExpenseAmount.toLocaleString()}
              </div>
              <span className="text-[11px] text-[var(--admin-text-muted)] mt-1 block">
                {expenses.length} {isBn ? 'টি ভাউচার' : 'expense entries'}
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'নীট প্রফিট মার্জিন' : 'Net Profit Margin'}</span>
              <div className="text-2xl font-bold text-[#60A5FA] font-mono mt-1 tabular-nums">{profitMargin}%</div>
              <span className="text-[11px] text-[var(--admin-text)] mt-1 block font-mono tabular-nums">
                {isBn ? 'নীট:' : 'Net:'} ৳{Math.round(netProfit).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Live Top Selling Collections */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="font-bold text-[var(--admin-text)] text-sm">
              {isBn ? 'সর্বোচ্চ বিক্রিত কালেকশনসমূহ' : 'Top Selling Products by Revenue'}
            </h3>
            {topSellingItems.length === 0 ? (
              <div className="text-xs text-[var(--admin-text-muted)]">
                {isBn ? 'এখনো কোনো বিক্রয়ের তথ্য নেই' : 'No order line items recorded yet.'}
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                {topSellingItems.map((item, idx) => {
                  const maxRev = topSellingItems[0].rev || 1;
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-[var(--admin-text)]">
                        <span className="font-medium text-[var(--admin-text)] truncate max-w-md">{item.name}</span>
                        <span className="font-mono text-[#60A5FA] tabular-nums">
                          {item.sold} pcs · ৳{item.rev.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--admin-surface)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#2563EB]"
                          style={{ width: `${Math.max(8, Math.round((item.rev / maxRev) * 100))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. PROFIT & LOSS TAB */}
      {activeTab === 'accounting' && (
        <div className="space-y-5">
          <div className="p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="font-bold text-[var(--admin-text)] text-base pb-3 border-b border-[var(--admin-border)]">
              {isBn ? 'আয়-ব্যয় ও লাভ-ক্ষতি বিবরণী' : 'Income & Profit Statement'}
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[var(--admin-border)]">
                <span className="text-[var(--admin-text-muted)]">{isBn ? '১. মোট বিক্রয় (Gross Sales):' : '1. Gross Sales Revenue:'}</span>
                <span className="font-mono font-bold text-[var(--admin-text)] tabular-nums">
                  ৳{totalRevenueAll.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--admin-border)]">
                <span className="text-[var(--admin-text-muted)]">{isBn ? '২. বিক্রিত পণ্যের ক্রয়মূল্য (COGS):' : '2. Cost of Goods Sold (COGS):'}</span>
                <span className="font-mono text-[var(--admin-error-text)] tabular-nums">
                  - ৳{Math.round(totalCogs).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-[var(--admin-border)] font-bold text-[var(--admin-text)]">
                <span>{isBn ? '৩. গ্রস প্রফিট:' : '3. Gross Profit:'}</span>
                <span className="font-mono text-[#36c98b] tabular-nums">
                  ৳{Math.round(grossProfit).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--admin-border)]">
                <span className="text-[var(--admin-text-muted)]">{isBn ? '৪. পরিচালন ব্যয় (Expenses):' : '4. Operating Expenses:'}</span>
                <span className="font-mono text-[var(--admin-error-text)] tabular-nums">
                  - ৳{totalExpenseAmount.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-sm font-bold text-[var(--admin-text)]">
                <span>{isBn ? 'চূড়ান্ত নীট লাভ:' : 'Net Business Profit:'}</span>
                <span className="font-mono text-base text-[#60A5FA] tabular-nums">
                  ৳{Math.round(netProfit).toLocaleString()} ({profitMargin}%)
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? 'অর্ডার অনুযায়ী আনুমানিক লাভ' : 'Estimated Profit per Order'}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-2.5 px-3">Order ID</th>
                    <th className="py-2.5 px-3">{isBn ? 'গ্রাহক' : 'Customer'}</th>
                    <th className="py-2.5 px-3 text-right">{isBn ? 'অর্ডার মোট' : 'Order Total'}</th>
                    <th className="py-2.5 px-3 text-right">{isBn ? 'আনুমানিক খরচ' : 'Approx Cost'}</th>
                    <th className="py-2.5 px-3 text-right">{isBn ? 'আনুমানিক লাভ' : 'Est. Profit'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {activeOrders.map((o) => {
                    const cost = o.items.reduce(
                      (s, i) => s + (i.costPrice || i.price * 0.58) * i.qty,
                      0
                    );
                    const p = Math.max(0, o.total - cost - (o.charge || 0));
                    return (
                      <tr key={o.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="py-3 px-3 font-mono font-bold text-[var(--admin-text)]">#{o.id}</td>
                        <td className="py-3 px-3 text-[var(--admin-text)]">{o.customer}</td>
                        <td className="py-3 px-3 text-right font-mono text-[var(--admin-text)] tabular-nums">৳{o.total}</td>
                        <td className="py-3 px-3 text-right font-mono text-[var(--admin-text-muted)] tabular-nums">
                          ৳{Math.round(cost)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-[#36c98b] tabular-nums">
                          +৳{Math.round(p)}
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--admin-surface)] text-[#60A5FA]">
                            {o.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. EXPENSES TAB */}
      {activeTab === 'expenses' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2.5 px-3">{isBn ? 'তারিখ' : 'Date'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'ক্যাটাগরি' : 'Category'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'প্রাপক' : 'Paid To'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'পদ্ধতি' : 'Method'}</th>
                  <th className="py-2.5 px-3 text-right">{isBn ? 'পরিমাণ (৳)' : 'Amount (৳)'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'নোট' : 'Receipt / Note'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {expenses.map((e) => (
                  <tr key={e.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{e.date}</td>
                    <td className="py-3 px-3 font-medium text-[var(--admin-text)]">
                      <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)]">{e.category}</span>
                    </td>
                    <td className="py-3 px-3 text-[var(--admin-soft-text)]">{e.paidTo}</td>
                    <td className="py-3 px-3 text-[#60A5FA] font-mono">{e.method}</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-[var(--admin-error-text)] tabular-nums">
                      ৳{e.amount.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-[var(--admin-text-muted)] max-w-xs truncate">{e.note || e.receiptNo || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. RECONCILIATION TAB */}
      {activeTab === 'reconciliation' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2.5 px-3">{isBn ? 'তারিখ' : 'Date'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'চ্যানেল' : 'Payment Channel'}</th>
                  <th className="py-2.5 px-3">Trx ID / Ref</th>
                  <th className="py-2.5 px-3 text-right">{isBn ? 'অর্ডার মূল্য' : 'Order Amount'}</th>
                  <th className="py-2.5 px-3 text-right">{isBn ? 'প্রাপ্ত টাকা' : 'Gateway Received'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'যাচাইকারী' : 'Verified By'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {reconciliations.map((r) => (
                  <tr key={r.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{r.date}</td>
                    <td className="py-3 px-3 font-semibold text-[var(--admin-text)]">{r.channel}</td>
                    <td className="py-3 px-3 font-mono text-[#60A5FA]">{r.gatewayRefTrx}</td>
                    <td className="py-3 px-3 text-right font-mono text-[var(--admin-text)] tabular-nums">
                      ৳{r.systemOrderAmount.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-[#36c98b] tabular-nums">
                      ৳{r.gatewayReceivedAmount.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-[var(--admin-text)]">{r.verifiedBy}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[11px] bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]">
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
