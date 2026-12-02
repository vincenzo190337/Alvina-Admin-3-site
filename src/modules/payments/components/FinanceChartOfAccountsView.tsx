import React, { useMemo, useState } from 'react';
import {
  BankMfsAccount,
  ExpenseRecord,
  FinanceAccountCategory,
  FinanceAccountRecord,
  FinanceJournalEntry,
  Order,
  PurchaseOrder,
  ReturnRefund,
} from '../../../types';
import { isExpenseApproved, maskAccountNumber, printHtmlViaIframe } from '../utils/financeHelpers';
import {
  ListTree,
  Plus,
  Search,
  Edit3,
  Archive,
  RotateCcw,
  Sparkles,
  BookOpen,
  Printer,
  X,
} from 'lucide-react';

interface FinanceChartOfAccountsViewProps {
  accounts: FinanceAccountRecord[];
  onSaveAccounts: (next: FinanceAccountRecord[]) => void;
  journalEntries: FinanceJournalEntry[];
  bankMfsAccounts: BankMfsAccount[];
  orders: Order[];
  expenses: ExpenseRecord[];
  purchases?: PurchaseOrder[];
  returns?: ReturnRefund[];
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

const CATEGORIES: FinanceAccountCategory[] = ['Asset', 'Liability', 'Equity', 'Revenue', 'Expense'];

const CATEGORY_COLORS: Record<FinanceAccountCategory, string> = {
  Asset: 'bg-sky-500/15 text-sky-400',
  Liability: 'bg-amber-500/15 text-amber-400',
  Equity: 'bg-violet-500/15 text-violet-400',
  Revenue: 'bg-emerald-500/15 text-emerald-400',
  Expense: 'bg-rose-500/15 text-rose-400',
};

const SUB_TYPES_BY_CATEGORY: Record<FinanceAccountCategory, string[]> = {
  Asset: ['Cash & Cash Equivalents', 'Bank & MFS Wallet', 'Accounts Receivable (COD)', 'Inventory', 'Prepaid & Advances', 'Fixed Asset'],
  Liability: ['Accounts Payable (Suppliers)', 'Customer Advances & Deposits', 'Tax & VAT Payable', 'Accrued Expenses'],
  Equity: ['Owner Capital', 'Retained Earnings', 'Owner Drawings'],
  Revenue: ['Product Sales', 'Showroom POS Sales', 'Shipping & Delivery Income', 'Other Operating Income'],
  Expense: ['Cost of Goods Sold', 'Fabric & Sewing', 'Showroom Rent', 'Staff Salary', 'Marketing & Ads', 'Packaging & Delivery', 'Utilities & General'],
};

export const FinanceChartOfAccountsView: React.FC<FinanceChartOfAccountsViewProps> = ({
  accounts,
  onSaveAccounts,
  journalEntries,
  bankMfsAccounts,
  orders,
  expenses,
  purchases = [],
  returns = [],
  onNavigate,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | FinanceAccountCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Archived'>('Active');

  // Form Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<FinanceAccountCategory>('Asset');
  const [subType, setSubType] = useState('Cash & Cash Equivalents');
  const [parentAccountId, setParentAccountId] = useState('');
  const [normalBalance, setNormalBalance] = useState<'Debit' | 'Credit'>('Debit');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [linkedBankMfsId, setLinkedBankMfsId] = useState('');
  const [description, setDescription] = useState('');

  // Live operational totals for informational balance computation
  const operationalMetrics = useMemo(() => {
    const validOrders = orders.filter(
      (o) => !o.deletedAt && o.status !== 'Cancelled' && o.status !== 'Delivery Cancel' && o.status !== 'Return' && o.status !== 'Returned'
    );
    const deliveredRevenue = orders
      .filter((o) => !o.deletedAt && o.status === 'Delivered')
      .reduce((s, o) => s + Number(o.total || 0), 0);
    const codReceivable = validOrders
      .filter((o) => o.status !== 'Delivered')
      .reduce((s, o) => s + Number(o.due ?? Math.max(0, o.total - (o.advance || 0))), 0);
    const totalExpenses = expenses.filter(isExpenseApproved).reduce((s, e) => s + Number(e.amount || 0), 0);
    const supplierDue = purchases.reduce((s, p) => s + Number(p.dueAmount || 0), 0);
    const pendingRefunds = returns
      .filter((r) => r.status === 'Pending' || r.status === 'Approved')
      .reduce((s, r) => s + Number(r.refundAmount || 0), 0);
    const bankTreasury = bankMfsAccounts.reduce((s, a) => s + Number(a.balance || 0), 0);
    return { deliveredRevenue, codReceivable, totalExpenses, supplierDue, pendingRefunds, bankTreasury };
  }, [orders, expenses, purchases, returns, bankMfsAccounts]);

  // Posted journal line totals per account
  const journalNetByAccount = useMemo(() => {
    const map = new Map<string, { debit: number; credit: number }>();
    journalEntries
      .filter((je) => je.status === 'Posted')
      .forEach((je) => {
        je.lines.forEach((line) => {
          const cur = map.get(line.accountId) || { debit: 0, credit: 0 };
          cur.debit += Number(line.debit || 0);
          cur.credit += Number(line.credit || 0);
          map.set(line.accountId, cur);
        });
      });
    return map;
  }, [journalEntries]);

  const computeCurrentBalance = (acc: FinanceAccountRecord): number => {
    const j = journalNetByAccount.get(acc.id) || { debit: 0, credit: 0 };
    const netJournal = acc.normalBalance === 'Debit' ? j.debit - j.credit : j.credit - j.debit;
    let linkedLive = 0;
    if (acc.linkedBankMfsId) {
      const bank = bankMfsAccounts.find((b) => b.id === acc.linkedBankMfsId);
      if (bank) linkedLive = Number(bank.balance || 0);
    }
    return Number(acc.openingBalance || 0) + linkedLive + netJournal;
  };

  const categoryTotals = useMemo(() => {
    const sums: Record<FinanceAccountCategory, number> = {
      Asset: 0,
      Liability: 0,
      Equity: 0,
      Revenue: 0,
      Expense: 0,
    };
    accounts
      .filter((a) => a.status === 'Active')
      .forEach((a) => {
        sums[a.category] += computeCurrentBalance(a);
      });
    return sums;
  }, [accounts, journalNetByAccount, bankMfsAccounts]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts
      .filter((a) => (categoryFilter === 'All' ? true : a.category === categoryFilter))
      .filter((a) => (statusFilter === 'All' ? true : a.status === statusFilter))
      .filter((a) =>
        !q
          ? true
          : a.code.toLowerCase().includes(q) ||
            a.name.toLowerCase().includes(q) ||
            a.subType.toLowerCase().includes(q)
      )
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [accounts, categoryFilter, statusFilter, search]);

  const openAddModal = () => {
    setEditingId(null);
    setCode('');
    setName('');
    setCategory('Asset');
    setSubType(SUB_TYPES_BY_CATEGORY.Asset[0]);
    setParentAccountId('');
    setNormalBalance('Debit');
    setOpeningBalance('0');
    setLinkedBankMfsId('');
    setDescription('');
    setIsModalOpen(true);
  };

  const openEditModal = (acc: FinanceAccountRecord) => {
    setEditingId(acc.id);
    setCode(acc.code);
    setName(acc.name);
    setCategory(acc.category);
    setSubType(acc.subType);
    setParentAccountId(acc.parentAccountId || '');
    setNormalBalance(acc.normalBalance);
    setOpeningBalance(String(acc.openingBalance));
    setLinkedBankMfsId(acc.linkedBankMfsId || '');
    setDescription(acc.description || '');
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();
    if (!cleanCode || !cleanName) return;

    const duplicateCode = accounts.some((a) => a.code.toUpperCase() === cleanCode && a.id !== editingId);
    if (duplicateCode) {
      onNotify?.('error', isBn ? 'এই অ্যাকাউন্ট কোড ইতিমধ্যে ব্যবহৃত হয়েছে।' : `Account code ${cleanCode} already exists.`);
      return;
    }

    const now = new Date().toISOString();
    const existing = editingId ? accounts.find((a) => a.id === editingId) : undefined;
    const parentAcc = parentAccountId ? accounts.find((a) => a.id === parentAccountId) : undefined;
    const record: FinanceAccountRecord = {
      id: editingId || `coa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: cleanCode,
      name: cleanName,
      category,
      subType,
      parentAccountId: parentAcc?.id || undefined,
      parentAccountName: parentAcc ? `${parentAcc.code} · ${parentAcc.name}` : undefined,
      normalBalance,
      openingBalance: Number(openingBalance) || 0,
      linkedBankMfsId: linkedBankMfsId || undefined,
      description: description.trim() || undefined,
      status: existing?.status || 'Active',
      isSystemDefault: existing?.isSystemDefault,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    const next = editingId ? accounts.map((a) => (a.id === editingId ? record : a)) : [...accounts, record];
    onSaveAccounts(next);
    setIsModalOpen(false);
    onNotify?.('success', isBn ? 'অ্যাকাউন্ট সংরক্ষিত হয়েছে।' : `Account ${cleanCode} · ${cleanName} saved.`);
  };

  const handleInitializeStandardCoa = () => {
    const now = new Date().toISOString();
    const existingCodes = new Set(accounts.map((a) => a.code.toUpperCase()));
    const starters: FinanceAccountRecord[] = [
      { id: 'coa-1010', code: '1010', name: 'Cash on Hand (Showroom & Petty)', category: 'Asset', subType: 'Cash & Cash Equivalents', normalBalance: 'Debit', openingBalance: 0, description: 'Physical showroom & petty cash register', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-1020', code: '1020', name: 'Bank & MFS Settlement Wallets', category: 'Asset', subType: 'Bank & MFS Wallet', normalBalance: 'Debit', openingBalance: 0, description: 'Consolidated bKash, Nagad, Rocket, and Bank accounts', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-1100', code: '1100', name: 'Courier COD Receivables', category: 'Asset', subType: 'Accounts Receivable (COD)', normalBalance: 'Debit', openingBalance: 0, description: 'Pending COD collections with couriers', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-1200', code: '1200', name: 'Merchandise Inventory', category: 'Asset', subType: 'Inventory', normalBalance: 'Debit', openingBalance: 0, description: 'Women wear & skincare stock valuation', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-2010', code: '2010', name: 'Accounts Payable (Suppliers)', category: 'Liability', subType: 'Accounts Payable (Suppliers)', normalBalance: 'Credit', openingBalance: 0, description: 'Outstanding supplier & stitching dues', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-2100', code: '2100', name: 'VAT / Tax Payable', category: 'Liability', subType: 'Tax & VAT Payable', normalBalance: 'Credit', openingBalance: 0, description: 'Collected VAT & tax due to NBR', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-2200', code: '2200', name: 'Customer Advance & Refund Liability', category: 'Liability', subType: 'Customer Advances & Deposits', normalBalance: 'Credit', openingBalance: 0, description: 'Order advances & approved customer refunds', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-3010', code: '3010', name: 'Owner Capital', category: 'Equity', subType: 'Owner Capital', normalBalance: 'Credit', openingBalance: 0, description: 'Paid-in owner capital', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-3100', code: '3100', name: 'Retained Earnings', category: 'Equity', subType: 'Retained Earnings', normalBalance: 'Credit', openingBalance: 0, description: 'Accumulated business earnings', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-4010', code: '4010', name: 'Website & Online Sales Revenue', category: 'Revenue', subType: 'Product Sales', normalBalance: 'Credit', openingBalance: 0, description: 'Online & social order revenue', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-4020', code: '4020', name: 'Showroom POS Sales Revenue', category: 'Revenue', subType: 'Showroom POS Sales', normalBalance: 'Credit', openingBalance: 0, description: 'Showroom counter sales', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-5010', code: '5010', name: 'Fabric, Sewing & COGS', category: 'Expense', subType: 'Fabric & Sewing', normalBalance: 'Debit', openingBalance: 0, description: 'Fabric procurement & tailoring expenses', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-5100', code: '5100', name: 'Showroom Rent & Utilities', category: 'Expense', subType: 'Showroom Rent', normalBalance: 'Debit', openingBalance: 0, description: 'Outlet rent, electricity, internet & tea', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-5200', code: '5200', name: 'Staff Salary & Payroll', category: 'Expense', subType: 'Staff Salary', normalBalance: 'Debit', openingBalance: 0, description: 'Monthly employee payroll', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
      { id: 'coa-5300', code: '5300', name: 'Marketing & Meta Ads', category: 'Expense', subType: 'Marketing & Ads', normalBalance: 'Debit', openingBalance: 0, description: 'Facebook, Meta & promotional ad spend', status: 'Active', isSystemDefault: true, createdAt: now, updatedAt: now },
    ];

    const toAdd = starters.filter((s) => !existingCodes.has(s.code));
    if (toAdd.length === 0) {
      onNotify?.('info', isBn ? 'স্ট্যান্ডার্ড অ্যাকাউন্টস ইতিমধ্যে যোগ করা আছে।' : 'All standard accounts already exist.');
      return;
    }
    onSaveAccounts([...accounts, ...toAdd]);
    onNotify?.('success', isBn ? `${toAdd.length}টি স্ট্যান্ডার্ড অ্যাকাউন্ট যোগ হয়েছে।` : `Initialized ${toAdd.length} standard Chart of Accounts items.`);
  };

  const toggleArchive = (acc: FinanceAccountRecord) => {
    const nextStatus: 'Active' | 'Archived' = acc.status === 'Active' ? 'Archived' : 'Active';
    onSaveAccounts(
      accounts.map((a) => (a.id === acc.id ? { ...a, status: nextStatus, updatedAt: new Date().toISOString() } : a))
    );
    onNotify?.('info', isBn ? `অ্যাকাউন্ট ${nextStatus === 'Archived' ? 'আর্কাইভ' : 'সক্রিয়'} করা হয়েছে।` : `${acc.code} marked ${nextStatus}.`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ListTree className="w-5 h-5 text-[#60A5FA]" />
            <span>{isBn ? 'চার্ট অব অ্যাকাউন্টস (COA)' : 'Chart of Accounts'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'সম্পদ, দায়, ইক্যুইটি, আয় এবং ব্যয়ের হিসাব খাত ও সাব-অ্যাকাউন্ট হায়ারার্কি'
              : 'Manage hierarchical ledger accounts across Assets, Liabilities, Equity, Revenue, and Expenses'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleInitializeStandardCoa}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>{isBn ? 'স্ট্যান্ডার্ড COA সেটআপ' : 'Initialize Standard COA'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('journal_entries')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>{isBn ? 'জার্নাল এন্ট্রি' : 'Journal Entries'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              printHtmlViaIframe(
                'Chart of Accounts',
                `<h3>Chart of Accounts (${filteredAccounts.length} Accounts)</h3>
                <table><thead><tr><th>Code</th><th>Account</th><th>Category</th><th>Sub-Type</th><th class="right">Opening</th><th class="right">Current</th></tr></thead>
                <tbody>${filteredAccounts.map((a) => `<tr><td>${a.code}</td><td>${a.parentAccountName ? '↳ ' : ''}${a.name}</td><td>${a.category}</td><td>${a.subType}</td><td class="right">৳${Number(a.openingBalance || 0).toLocaleString()}</td><td class="right">৳${computeCurrentBalance(a).toLocaleString()}</td></tr>`).join('')}</tbody></table>`
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#831843] border border-[#831843] text-white keep-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন অ্যাকাউন্ট' : 'Add Account'}</span>
          </button>
        </div>
      </div>

      {/* Category Totals */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter((prev) => (prev === cat ? 'All' : cat))}
            className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
              categoryFilter === cat
                ? 'bg-[var(--admin-soft-bg)] border-[#831843]'
                : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] hover:border-[#60A5FA]/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${CATEGORY_COLORS[cat]}`}>{cat}</span>
              <span className="text-[11px] text-[var(--admin-text-muted)]">
                {accounts.filter((a) => a.category === cat && a.status === 'Active').length} {isBn ? 'টি' : 'accts'}
              </span>
            </div>
            <div className="text-lg font-black font-mono text-[var(--admin-text)] mt-2 tabular-nums">
              ৳{categoryTotals[cat].toLocaleString()}
            </div>
          </button>
        ))}
      </div>

      {/* Live ERP Operational Reference Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[var(--admin-text-muted)]">{isBn ? 'ব্যাংক ও এমএফএস ব্যালেন্স' : 'Linked Bank & MFS Treasury'}</div>
          <div className="text-sm font-bold font-mono text-[#60A5FA] mt-0.5 tabular-nums">
            ৳{operationalMetrics.bankTreasury.toLocaleString()}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[var(--admin-text-muted)]">{isBn ? 'বকেয়া COD পাওনা' : 'Live COD Receivables'}</div>
          <div className="text-sm font-bold font-mono text-amber-400 mt-0.5 tabular-nums">
            ৳{operationalMetrics.codReceivable.toLocaleString()}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[var(--admin-text-muted)]">{isBn ? 'সাপ্লায়ার প্রদেয় ও রিফান্ড' : 'Supplier Dues + Refunds'}</div>
          <div className="text-sm font-bold font-mono text-rose-400 mt-0.5 tabular-nums">
            ৳{(operationalMetrics.supplierDue + operationalMetrics.pendingRefunds).toLocaleString()}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[var(--admin-text-muted)]">{isBn ? 'ডেলিভার্ড আয় / অনুমোদিত খরচ' : 'Delivered Sales / Approved Expenses'}</div>
          <div className="text-sm font-bold font-mono text-emerald-400 mt-0.5 tabular-nums">
            ৳{operationalMetrics.deliveredRevenue.toLocaleString()} / ৳{operationalMetrics.totalExpenses.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[var(--admin-surface-alt)] p-3.5 rounded-2xl border border-[var(--admin-border)] text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isBn ? 'কোড বা অ্যাকাউন্টের নাম দিয়ে খুঁজুন...' : 'Search by account code, name, or type...'}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | FinanceAccountCategory)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
          >
            <option value="All">{isBn ? 'সকল ক্যাটাগরি' : 'All Categories'}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Active' | 'Archived')}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
          >
            <option value="Active">{isBn ? 'সক্রিয়' : 'Active Only'}</option>
            <option value="Archived">{isBn ? 'আর্কাইভড' : 'Archived'}</option>
            <option value="All">{isBn ? 'সব স্ট্যাটাস' : 'All Status'}</option>
          </select>
        </div>
      </div>

      {/* Accounts Table */}
      <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[var(--admin-soft-text)]">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="p-3.5">{isBn ? 'কোড' : 'Code'}</th>
                <th className="p-3.5">{isBn ? 'অ্যাকাউন্টের নাম' : 'Account Name'}</th>
                <th className="p-3.5">{isBn ? 'ক্যাটাগরি' : 'Category'}</th>
                <th className="p-3.5">{isBn ? 'সাব-টাইপ' : 'Sub-Type'}</th>
                <th className="p-3.5">{isBn ? 'স্বাভাবিক ধরন' : 'Normal'}</th>
                <th className="p-3.5 text-right">{isBn ? 'প্রারম্ভিক' : 'Opening'}</th>
                <th className="p-3.5 text-right">{isBn ? 'বর্তমান ব্যালেন্স' : 'Current Balance'}</th>
                <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-[var(--admin-text-muted)]">
                    {accounts.length === 0
                      ? isBn
                        ? 'কোনো অ্যাকাউন্ট তৈরি নেই। "Initialize Standard COA" বা "Add Account" চাপুন।'
                        : 'No accounts configured yet. Click "Initialize Standard COA" or "Add Account" to begin.'
                      : isBn
                      ? 'ফিল্টারের সাথে কোনো অ্যাকাউন্ট মেলেনি।'
                      : 'No accounts match your filter criteria.'}
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc) => {
                  const balance = computeCurrentBalance(acc);
                  const linkedBank = acc.linkedBankMfsId
                    ? bankMfsAccounts.find((b) => b.id === acc.linkedBankMfsId)
                    : undefined;
                  return (
                    <tr key={acc.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                      <td className="p-3.5 font-mono font-bold text-[var(--admin-text)]">{acc.code}</td>
                      <td className={`p-3.5 ${acc.parentAccountId ? 'pl-7' : ''}`}>
                        <div className="font-bold text-[var(--admin-text)]">
                          {acc.parentAccountId && <span className="text-[var(--admin-text-muted)] mr-1">↳</span>}
                          {acc.name}
                        </div>
                        {(acc.parentAccountName || acc.description || linkedBank) && (
                          <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5">
                            {acc.parentAccountName ? `Parent: ${acc.parentAccountName} · ` : ''}
                            {linkedBank ? `Linked: ${linkedBank.provider} (${maskAccountNumber(linkedBank.accountNumber)})` : acc.description || ''}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${CATEGORY_COLORS[acc.category]}`}>
                          {acc.category}
                        </span>
                      </td>
                      <td className="p-3.5">{acc.subType}</td>
                      <td className="p-3.5 font-mono text-[11px]">{acc.normalBalance}</td>
                      <td className="p-3.5 text-right font-mono tabular-nums">
                        ৳{Number(acc.openingBalance || 0).toLocaleString()}
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-[var(--admin-text)] tabular-nums">
                        ৳{balance.toLocaleString()}
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:text-[#60A5FA] cursor-pointer"
                            title={isBn ? 'এডিট' : 'Edit'}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleArchive(acc)}
                            className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:text-amber-400 cursor-pointer"
                            title={acc.status === 'Active' ? (isBn ? 'আর্কাইভ' : 'Archive') : (isBn ? 'পুনরুদ্ধার' : 'Restore')}
                          >
                            {acc.status === 'Active' ? <Archive className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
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

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-[var(--admin-text)]">
                {editingId ? (isBn ? 'অ্যাকাউন্ট এডিট করুন' : 'Edit Ledger Account') : (isBn ? 'নতুন লেজার অ্যাকাউন্ট' : 'Add Ledger Account')}
              </h4>
              <button type="button" onClick={() => setIsModalOpen(false)} className="p-1 rounded-lg hover:bg-[var(--admin-soft-bg)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                    {isBn ? 'অ্যাকাউন্ট কোড *' : 'Account Code *'}
                  </label>
                  <input
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="e.g. 1030"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                    {isBn ? 'অ্যাকাউন্টের নাম *' : 'Account Name *'}
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. bKash Merchant Wallet"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                    {isBn ? 'ক্যাটাগরি *' : 'Category *'}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => {
                      const cat = e.target.value as FinanceAccountCategory;
                      setCategory(cat);
                      setSubType(SUB_TYPES_BY_CATEGORY[cat][0]);
                      setNormalBalance(cat === 'Asset' || cat === 'Expense' ? 'Debit' : 'Credit');
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                    {isBn ? 'সাব-টাইপ *' : 'Sub-Type *'}
                  </label>
                  <select
                    value={subType}
                    onChange={(e) => setSubType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    {SUB_TYPES_BY_CATEGORY[category].map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                  {isBn ? 'প্যারেন্ট অ্যাকাউন্ট (ঐচ্ছিক)' : 'Parent Account (Optional Hierarchy)'}
                </label>
                <select
                  value={parentAccountId}
                  onChange={(e) => setParentAccountId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="">None (Top-Level Account)</option>
                  {accounts
                    .filter((a) => a.id !== editingId && a.category === category && a.status === 'Active')
                    .map((a) => (
                      <option key={a.id} value={a.id}>{a.code} · {a.name}</option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                    {isBn ? 'স্বাভাবিক ব্যালেন্স' : 'Normal Balance'}
                  </label>
                  <select
                    value={normalBalance}
                    onChange={(e) => setNormalBalance(e.target.value as 'Debit' | 'Credit')}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="Debit">Debit</option>
                    <option value="Credit">Credit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                    {isBn ? 'প্রারম্ভিক ব্যালেন্স (৳)' : 'Opening Balance (৳)'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
              </div>

              {category === 'Asset' && bankMfsAccounts.length > 0 && (
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                    {isBn ? 'ব্যাংক / এমএফএস ওয়ালেট লিংক (ঐচ্ছিক)' : 'Link Bank / MFS Account (Optional live balance sync)'}
                  </label>
                  <select
                    value={linkedBankMfsId}
                    onChange={(e) => setLinkedBankMfsId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="">{isBn ? 'কোনটিই নয়' : 'None'}</option>
                    {bankMfsAccounts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.provider} · {b.accountTitle} ({maskAccountNumber(b.accountNumber)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">
                  {isBn ? 'বিবরণ' : 'Description'}
                </label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={isBn ? 'অ্যাকাউন্টের উদ্দেশ্য...' : 'Optional ledger note...'}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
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
                  className="px-4 py-2 rounded-xl bg-[#831843] border border-[#831843] text-white keep-white font-bold cursor-pointer"
                >
                  {editingId ? (isBn ? 'আপডেট' : 'Update Account') : (isBn ? 'সেভ করুন' : 'Create Account')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
