import React, { useMemo, useState } from 'react';
import {
  BankMfsAccount,
  BusinessCategoryScope,
  ExpenseRecord,
  FinanceAccountTransfer,
  FinanceBudgetPlan,
  FinanceCashMovement,
  FinanceCategoryRecord,
  FinanceIncomeRecord,
  FinanceJournalEntry,
  FinancialTransactionRecord,
} from '../../../types';
import { auditService } from '../../../services/audit/auditService';
import { PaymentBrandIcon } from '../../../components/ProviderBadge';
import {
  BUSINESS_CATEGORY_SCOPES,
  exportRowsToCsv,
  exportRowsToExcel,
} from '../../../utils/businessCategory';
import {
  Archive,
  ArrowLeftRight,
  Banknote,
  BookOpen,
  Download,
  Edit3,
  FileSpreadsheet,
  FolderTree,
  Landmark,
  Plus,
  Printer,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';

interface FinanceIncomeCashAccountsViewProps {
  mode: 'income' | 'expenses' | 'categories' | 'cash' | 'accounts' | 'ledger';
  expenses: ExpenseRecord[];
  onSaveExpense: (exp: ExpenseRecord) => void;
  financeIncomeEntries: FinanceIncomeRecord[];
  onSaveFinanceIncomeEntries: (next: FinanceIncomeRecord[]) => void;
  financeCategories: FinanceCategoryRecord[];
  onSaveFinanceCategories: (next: FinanceCategoryRecord[]) => void;
  financeCashMovements: FinanceCashMovement[];
  onSaveFinanceCashMovements: (next: FinanceCashMovement[]) => void;
  bankMfsAccounts: BankMfsAccount[];
  onSaveBankMfsAccounts: (next: BankMfsAccount[]) => void;
  financeAccountTransfers: FinanceAccountTransfer[];
  onExecuteFinanceTransfer?: (payload: {
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    fee?: number;
    date?: string;
    referenceNo?: string;
    notes?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  journalEntries: FinanceJournalEntry[];
  financialTransactions: FinancialTransactionRecord[];
  financeBudgets: FinanceBudgetPlan[];
  userName?: string;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

const MFS_PROVIDERS = ['bKash', 'Nagad', 'Rocket', 'Upay'];
const BANK_PROVIDERS = ['City Bank', 'BRAC Bank', 'Dutch-Bangla Bank (DBBL)', 'Islami Bank', 'Eastern Bank'];

export const FinanceIncomeCashAccountsView: React.FC<FinanceIncomeCashAccountsViewProps> = ({
  mode,
  expenses,
  onSaveExpense,
  financeIncomeEntries,
  onSaveFinanceIncomeEntries,
  financeCategories,
  onSaveFinanceCategories,
  financeCashMovements,
  onSaveFinanceCashMovements,
  bankMfsAccounts,
  onSaveBankMfsAccounts,
  financeAccountTransfers,
  onExecuteFinanceTransfer,
  journalEntries,
  financialTransactions,
  financeBudgets,
  userName = 'Admin',
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [categoryScope, setCategoryScope] = useState<BusinessCategoryScope>('All');

  // Income form state
  const [incTitle, setIncTitle] = useState('');
  const [incCategory, setIncCategory] = useState('Other Operating Income');
  const [incBusinessCat, setIncBusinessCat] = useState<BusinessCategoryScope>('All');
  const [incParty, setIncParty] = useState('');
  const [incMethod, setIncMethod] = useState('Cash');
  const [incAmount, setIncAmount] = useState('');
  const [incDate, setIncDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [incRef, setIncRef] = useState('');

  // Expense form state
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState('Operational');
  const [expBusinessCat, setExpBusinessCat] = useState<BusinessCategoryScope>('All');
  const [expPaidTo, setExpPaidTo] = useState('');
  const [expMethod, setExpMethod] = useState('Cash');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expReceipt, setExpReceipt] = useState('');

  // Category CRUD state
  const [catName, setCatName] = useState('');
  const [catKind, setCatKind] = useState<'Income' | 'Expense'>('Expense');
  const [catScope, setCatScope] = useState<BusinessCategoryScope>('All');
  const [catDesc, setCatDesc] = useState('');

  // Cash Register state
  const [cashType, setCashType] = useState<FinanceCashMovement['type']>('Cash In');
  const [cashScope, setCashScope] = useState<BusinessCategoryScope>('All');
  const [cashAmount, setCashAmount] = useState('');
  const [cashCounterparty, setCashCounterparty] = useState('');
  const [cashNotes, setCashNotes] = useState('');

  // Bank & MFS Accounts + Atomic Transfer Modal
  const [editingAccId, setEditingAccId] = useState<string | null>(null);
  const [accKind, setAccKind] = useState<'MFS' | 'Bank'>('MFS');
  const [accProvider, setAccProvider] = useState('bKash');
  const [accTitle, setAccTitle] = useState('');
  const [accNumber, setAccNumber] = useState('');
  const [accBranch, setAccBranch] = useState('Merchant Wallet');
  const [accBalance, setAccBalance] = useState('0');
  const [accStatus, setAccStatus] = useState<'Active' | 'Inactive'>('Active');

  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [fromAccId, setFromAccId] = useState('');
  const [toAccId, setToAccId] = useState('');
  const [transferAmt, setTransferAmt] = useState('');
  const [transferFee, setTransferFee] = useState('0');
  const [transferRef, setTransferRef] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [transferBusy, setTransferBusy] = useState(false);

  // Ledger dual tab
  const [ledgerTab, setLedgerTab] = useState<'ledger' | 'audit'>('ledger');

  const activeCategories = useMemo(
    () => financeCategories.filter((c) => c.status !== 'Archived'),
    [financeCategories]
  );

  const postedLines = useMemo(() => {
    if (mode !== 'ledger') return [];
    const rows: { id: string; date: string; ref: string; account: string; description: string; debit: number; credit: number }[] = [];
    journalEntries
      .filter((j) => j.status === 'Posted')
      .forEach((j) => {
        j.lines.forEach((line, idx) => {
          rows.push({
            id: `${j.id}-${idx}`,
            date: j.date,
            ref: j.entryNumber,
            account: `${line.accountCode} · ${line.accountName}`,
            description: line.description || j.memo,
            debit: Number(line.debit || 0),
            credit: Number(line.credit || 0),
          });
        });
      });
    financialTransactions
      .filter((t) => t.status !== 'Reversed')
      .forEach((t) => {
        const isOut = t.type === 'Expense' || t.type === 'Refund' || t.type === 'Purchase Payment';
        rows.push({
          id: `led-${t.id}`,
          date: t.date,
          ref: t.transactionCode,
          account: t.accountName || t.paymentMethod,
          description: `${t.type} · ${t.partyName}`,
          debit: isOut ? t.netAmount : 0,
          credit: isOut ? 0 : t.netAmount,
        });
      });
    return rows.sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  }, [mode, journalEntries, financialTransactions]);

  // 1. INCOME ENTRIES
  if (mode === 'income') {
    const list = financeIncomeEntries.filter((i) => categoryScope === 'All' || i.businessCategory === categoryScope);
    const total = list.reduce((s, i) => s + Number(i.amount || 0), 0);

    const handleAddIncome = (e: React.FormEvent) => {
      e.preventDefault();
      const amt = Math.max(0, Number(incAmount) || 0);
      if (!incTitle.trim() || amt <= 0) return;
      const now = new Date().toISOString();
      const rec: FinanceIncomeRecord = {
        id: `INC-${Date.now()}`,
        incomeCode: `IN-${Date.now().toString().slice(-5)}`,
        date: incDate,
        title: incTitle.trim(),
        categoryName: incCategory,
        businessCategory: incBusinessCat,
        sourceParty: incParty.trim() || 'Direct',
        paymentMethod: incMethod,
        amount: amt,
        referenceNo: incRef.trim() || undefined,
        createdBy: userName,
        createdAt: now,
      };
      onSaveFinanceIncomeEntries([rec, ...financeIncomeEntries]);
      setIncTitle('');
      setIncParty('');
      setIncAmount('');
      setIncRef('');
      onNotify?.('success', `Income ${rec.incomeCode} recorded.`);
    };

    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-500" />
              <span>{isBn ? 'অন্যান্য আয় এন্ট্রি' : 'Income Entries'}</span>
            </h2>
          </div>
          <div className="flex gap-2 text-xs">
            <button type="button" onClick={() => exportRowsToCsv('alvina-income.csv', ['Code', 'Date', 'Title', 'Division', 'Category', 'Amount'], list.map((i) => [i.incomeCode, i.date, i.title, i.businessCategory, i.categoryName, i.amount]))} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer">
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button type="button" onClick={() => exportRowsToExcel('alvina-income.xlsx', 'Income', ['Code', 'Date', 'Title', 'Division', 'Category', 'Amount'], list.map((i) => [i.incomeCode, i.date, i.title, i.businessCategory, i.categoryName, i.amount]))} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer">
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
            <button type="button" onClick={() => window.print()} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer">
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        </div>

        <form onSubmit={handleAddIncome} className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <input required placeholder="Income Title *" value={incTitle} onChange={(e) => setIncTitle(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <select value={incCategory} onChange={(e) => setIncCategory(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <option value="Other Operating Income">Other Operating Income</option>
            <option value="Commission / Affiliate">Commission / Affiliate</option>
            <option value="Service / Alteration">Service / Alteration</option>
            {activeCategories.filter((c) => c.kind === 'Income').map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
          <select value={incBusinessCat} onChange={(e) => setIncBusinessCat(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>Division: {c}</option>)}
          </select>
          <input type="number" required min={1} placeholder="Amount (৳) *" value={incAmount} onChange={(e) => setIncAmount(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <input placeholder="Source / Party" value={incParty} onChange={(e) => setIncParty(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <input placeholder="Method (Cash/bKash/Bank)" value={incMethod} onChange={(e) => setIncMethod(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <input type="date" value={incDate} onChange={(e) => setIncDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer">+ Add Income</button>
        </form>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-3 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex flex-wrap justify-between items-center gap-2">
            <div className="flex gap-1.5">
              {BUSINESS_CATEGORY_SCOPES.map((c) => (
                <button key={c} type="button" onClick={() => setCategoryScope(c)} className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${categoryScope === c ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]' : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'}`}>{c}</button>
              ))}
            </div>
            <span className="font-mono font-bold text-emerald-500">Total: ৳{total.toLocaleString()}</span>
          </div>
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Code</th><th className="p-3">Date</th><th className="p-3">Title</th><th className="p-3">Category</th><th className="p-3">Division</th><th className="p-3">Party</th><th className="p-3 text-right">Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {list.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">No income entries recorded yet.</td></tr>
              ) : (
                list.map((i) => (
                  <tr key={i.id}>
                    <td className="p-3 font-mono font-bold text-[#831843]">{i.incomeCode}</td>
                    <td className="p-3 font-mono">{i.date}</td>
                    <td className="p-3 font-semibold">{i.title}</td>
                    <td className="p-3">{i.categoryName}</td>
                    <td className="p-3">{i.businessCategory}</td>
                    <td className="p-3">{i.sourceParty}</td>
                    <td className="p-3 text-right font-mono font-bold text-emerald-500">৳{i.amount.toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 2. EXPENSE ENTRIES
  if (mode === 'expenses') {
    const list = expenses.filter((e) => categoryScope === 'All' || e.businessCategory === categoryScope);
    const total = list.reduce((s, e) => s + Number(e.amount || 0), 0);

    const handleAddExpense = (e: React.FormEvent) => {
      e.preventDefault();
      const amt = Math.max(0, Number(expAmount) || 0);
      if (!expTitle.trim() || amt <= 0) return;
      onSaveExpense({
        id: Date.now(),
        category: expCategory,
        businessCategory: expBusinessCat,
        amount: amt,
        date: expDate,
        paidTo: expPaidTo.trim() || expTitle.trim() || 'Direct',
        method: (['Cash', 'bKash', 'Nagad', 'Rocket', 'Bank', 'Card'].includes(expMethod)
          ? expMethod
          : 'Cash') as ExpenseRecord['method'],
        receiptNo: expReceipt.trim() || undefined,
        note: expTitle.trim(),
        createdBy: userName,
      });
      setExpTitle('');
      setExpAmount('');
      setExpPaidTo('');
      setExpReceipt('');
      onNotify?.('success', 'Expense recorded.');
    };

    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-rose-500" />
            <span>{isBn ? 'ব্যয় ও খরচ ব্যবস্থাপনা' : 'Expense Entries'}</span>
          </h2>
          <div className="flex gap-2 text-xs">
            <button type="button" onClick={() => exportRowsToCsv('alvina-expenses.csv', ['Date', 'Note', 'Category', 'Division', 'Paid To', 'Method', 'Amount'], list.map((e) => [e.date, e.note || e.paidTo || '', e.category, e.businessCategory || 'All', e.paidTo || '', e.method || 'Cash', e.amount]))} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer">
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button type="button" onClick={() => exportRowsToExcel('alvina-expenses.xlsx', 'Expenses', ['Date', 'Note', 'Category', 'Division', 'Paid To', 'Method', 'Amount'], list.map((e) => [e.date, e.note || e.paidTo || '', e.category, e.businessCategory || 'All', e.paidTo || '', e.method || 'Cash', e.amount]))} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer">
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
          </div>
        </div>

        <form onSubmit={handleAddExpense} className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <input required placeholder="Expense Title *" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <select value={expCategory} onChange={(e) => setExpCategory(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {['Operational', 'Marketing & Ads', 'Showroom Rent', 'Packaging & Courier', 'Utilities', 'Staff Salary', 'Beauty Supplies', ...activeCategories.filter((c) => c.kind === 'Expense').map((c) => c.name)].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select value={expBusinessCat} onChange={(e) => setExpBusinessCat(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>Division: {c}</option>)}
          </select>
          <input type="number" required min={1} placeholder="Amount (৳) *" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <input placeholder="Paid To" value={expPaidTo} onChange={(e) => setExpPaidTo(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <input placeholder="Payment Method" value={expMethod} onChange={(e) => setExpMethod(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer">+ Add Expense</button>
        </form>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-3 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex flex-wrap justify-between items-center gap-2">
            <div className="flex gap-1.5">
              {BUSINESS_CATEGORY_SCOPES.map((c) => (
                <button key={c} type="button" onClick={() => setCategoryScope(c)} className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${categoryScope === c ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]' : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'}`}>{c}</button>
              ))}
            </div>
            <span className="font-mono font-bold text-rose-500">Total Expenses: ৳{total.toLocaleString()}</span>
          </div>
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Date</th><th className="p-3">Title</th><th className="p-3">Category</th><th className="p-3">Division</th><th className="p-3">Paid To</th><th className="p-3">Method</th><th className="p-3 text-right">Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {list.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">No expense records found.</td></tr>
              ) : (
                list.map((e) => (
                  <tr key={e.id}>
                    <td className="p-3 font-mono">{e.date}</td>
                    <td className="p-3 font-semibold">{e.note || e.paidTo || e.category}</td>
                    <td className="p-3">{e.category}</td>
                    <td className="p-3">{e.businessCategory || 'All'}</td>
                    <td className="p-3">{e.paidTo || '—'}</td>
                    <td className="p-3">{e.method || 'Cash'}</td>
                    <td className="p-3 text-right font-mono font-bold text-rose-500">৳{Number(e.amount || 0).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 3. CATEGORIES (Blocks delete if referenced, offers Archive)
  if (mode === 'categories') {
    const isCategoryReferenced = (cat: FinanceCategoryRecord) => {
      const name = cat.name.toLowerCase();
      return (
        expenses.some((e) => e.category.toLowerCase() === name) ||
        financeIncomeEntries.some((i) => i.categoryName.toLowerCase() === name) ||
        financeBudgets.some((b) => b.category.toLowerCase() === name)
      );
    };

    const handleAddCategory = (e: React.FormEvent) => {
      e.preventDefault();
      if (!catName.trim()) return;
      const rec: FinanceCategoryRecord = {
        id: `FCAT-${Date.now()}`,
        name: catName.trim(),
        kind: catKind,
        businessCategory: catScope,
        description: catDesc.trim() || undefined,
        status: 'Active',
        createdAt: new Date().toISOString(),
      };
      onSaveFinanceCategories([rec, ...financeCategories]);
      setCatName('');
      setCatDesc('');
      onNotify?.('success', `Category "${rec.name}" added.`);
    };

    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <FolderTree className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'আয় ও ব্যয়ের ক্যাটাগরি' : 'Income & Expense Categories'}</span>
          </h2>
        </div>

        <form onSubmit={handleAddCategory} className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
          <input required placeholder="Category Name *" value={catName} onChange={(e) => setCatName(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <select value={catKind} onChange={(e) => setCatKind(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <option value="Expense">Expense Category</option>
            <option value="Income">Income Category</option>
          </select>
          <select value={catScope} onChange={(e) => setCatScope(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input placeholder="Description" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer">+ Add Category</button>
        </form>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Category Name</th><th className="p-3">Type</th><th className="p-3">Division</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {financeCategories.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-[var(--admin-text-muted)]">No custom categories created yet.</td></tr>
              ) : (
                financeCategories.map((c) => {
                  const used = isCategoryReferenced(c);
                  return (
                    <tr key={c.id} className={c.status === 'Archived' ? 'opacity-60' : ''}>
                      <td className="p-3 font-bold">{c.name}</td>
                      <td className="p-3">{c.kind}</td>
                      <td className="p-3">{c.businessCategory}</td>
                      <td className="p-3">{c.status}</td>
                      <td className="p-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onSaveFinanceCategories(
                                financeCategories.map((x) =>
                                  x.id === c.id ? { ...x, status: x.status === 'Active' ? 'Archived' : 'Active' } : x
                                )
                              )
                            }
                            className="px-2 py-1 rounded-lg border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Archive className="w-3 h-3" /> {c.status === 'Active' ? 'Archive' : 'Restore'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (used) {
                                onNotify?.('warning', `Cannot delete "${c.name}" because financial records reference it. Archived instead.`);
                                onSaveFinanceCategories(financeCategories.map((x) => (x.id === c.id ? { ...x, status: 'Archived' } : x)));
                              } else {
                                onSaveFinanceCategories(financeCategories.filter((x) => x.id !== c.id));
                                onNotify?.('success', `Category "${c.name}" deleted.`);
                              }
                            }}
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
    );
  }

  // 4. CASH REGISTER
  if (mode === 'cash') {
    const cashBalance = financeCashMovements.reduce((sum, m) => {
      if (m.type === 'Opening Balance' || m.type === 'Cash In' || m.type === 'Bank Withdrawal') return sum + Number(m.amount || 0);
      if (m.type === 'Cash Out' || m.type === 'Bank Deposit') return sum - Number(m.amount || 0);
      return sum;
    }, 0);

    const handleAddCashMove = (e: React.FormEvent) => {
      e.preventDefault();
      const amt = Math.max(0, Number(cashAmount) || 0);
      if (amt <= 0 && cashType !== 'Daily Closing') return;
      const now = new Date().toISOString();
      const mv: FinanceCashMovement = {
        id: `CASH-${Date.now()}`,
        date: now.slice(0, 10),
        type: cashType,
        businessCategory: cashScope,
        amount: amt,
        counterparty: cashCounterparty.trim() || undefined,
        notes: cashNotes.trim() || undefined,
        recordedBy: userName,
        createdAt: now,
      };
      onSaveFinanceCashMovements([mv, ...financeCashMovements]);
      setCashAmount('');
      setCashCounterparty('');
      setCashNotes('');
      onNotify?.('success', `${cashType} recorded.`);
    };

    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Banknote className="w-5 h-5 text-emerald-500" />
              <span>{isBn ? 'ক্যাশ রেজিস্টার ও ক্যাশবুক' : 'Cash Register & Cashbook'}</span>
            </h2>
          </div>
          <div className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 font-mono font-bold text-sm text-emerald-500">
            Live Cash Drawer Balance: ৳{cashBalance.toLocaleString()}
          </div>
        </div>

        <form onSubmit={handleAddCashMove} className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
          <select value={cashType} onChange={(e) => setCashType(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {['Opening Balance', 'Cash In', 'Cash Out', 'Bank Deposit', 'Bank Withdrawal', 'Daily Closing'].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={cashScope} onChange={(e) => setCashScope(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="number" min={0} placeholder="Amount (৳)" value={cashAmount} onChange={(e) => setCashAmount(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <input placeholder="Counterparty / Note" value={cashNotes} onChange={(e) => setCashNotes(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer">+ Record Cash Entry</button>
        </form>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Date</th><th className="p-3">Movement Type</th><th className="p-3">Division</th><th className="p-3">Notes</th><th className="p-3 text-right">Amount</th><th className="p-3">Recorded By</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {financeCashMovements.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">No cash register entries yet.</td></tr>
              ) : (
                financeCashMovements.map((m) => (
                  <tr key={m.id}>
                    <td className="p-3 font-mono">{m.date}</td>
                    <td className="p-3 font-bold">{m.type}</td>
                    <td className="p-3">{m.businessCategory}</td>
                    <td className="p-3 text-[var(--admin-text-muted)]">{m.notes || m.counterparty || '—'}</td>
                    <td className={`p-3 text-right font-mono font-bold ${m.type === 'Cash Out' || m.type === 'Bank Deposit' ? 'text-rose-500' : 'text-emerald-500'}`}>
                      ৳{Number(m.amount || 0).toLocaleString()}
                    </td>
                    <td className="p-3">{m.recordedBy}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 5. BANK & MFS ACCOUNTS + ATOMIC TRANSFER
  if (mode === 'accounts') {
    const totalMfs = bankMfsAccounts.filter((a) => a.kind === 'MFS').reduce((s, a) => s + Number(a.balance || 0), 0);
    const totalBank = bankMfsAccounts.filter((a) => a.kind === 'Bank').reduce((s, a) => s + Number(a.balance || 0), 0);

    const handleSaveAccount = (e: React.FormEvent) => {
      e.preventDefault();
      if (!accTitle.trim() || !accNumber.trim()) return;
      const rec: BankMfsAccount = {
        id: editingAccId || `acc-${Date.now()}`,
        kind: accKind,
        provider: accProvider,
        accountTitle: accTitle.trim(),
        accountNumber: accNumber.trim(),
        branchOrType: accBranch.trim() || (accKind === 'MFS' ? 'Merchant Wallet' : 'Main Branch'),
        balance: Math.max(0, Number(accBalance) || 0),
        status: accStatus,
        updatedAt: new Date().toISOString(),
      };
      onSaveBankMfsAccounts(editingAccId ? bankMfsAccounts.map((a) => (a.id === editingAccId ? rec : a)) : [rec, ...bankMfsAccounts]);
      setEditingAccId(null);
      setAccTitle('');
      setAccNumber('');
      setAccBalance('0');
      onNotify?.('success', `${accProvider} account saved.`);
    };

    const handleTransferSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!onExecuteFinanceTransfer) return;
      const amt = Number(transferAmt) || 0;
      const fee = Number(transferFee) || 0;
      if (!fromAccId || !toAccId || fromAccId === toAccId || amt <= 0) {
        onNotify?.('error', 'Select distinct From/To accounts and positive transfer amount.');
        return;
      }
      setTransferBusy(true);
      try {
        const res = await onExecuteFinanceTransfer({
          fromAccountId: fromAccId,
          toAccountId: toAccId,
          amount: amt,
          fee,
          referenceNo: transferRef.trim() || undefined,
          notes: transferNotes.trim() || undefined,
        });
        if (res.ok) {
          onNotify?.('success', `Transferred ৳${amt.toLocaleString()} atomically.`);
          setTransferModalOpen(false);
          setTransferAmt('');
          setTransferFee('0');
          setTransferRef('');
          setTransferNotes('');
        } else {
          onNotify?.('error', res.error || 'Transfer failed.');
        }
      } finally {
        setTransferBusy(false);
      }
    };

    return (
      <div className="space-y-5">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Landmark className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'ব্যাংক ও এমএফএস অ্যাকাউন্টস' : 'Bank & MFS Settlement Accounts'}</span>
            </h2>
          </div>
          {onExecuteFinanceTransfer && bankMfsAccounts.length >= 2 && (
            <button
              type="button"
              onClick={() => {
                setFromAccId(bankMfsAccounts[0]?.id || '');
                setToAccId(bankMfsAccounts[1]?.id || '');
                setTransferModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" /> Transfer Between Accounts
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">MFS Wallets</div>
            <div className="text-2xl font-bold font-mono text-emerald-500 mt-1">৳{totalMfs.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">Bank Accounts</div>
            <div className="text-2xl font-bold font-mono text-sky-500 mt-1">৳{totalBank.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">Combined Treasury</div>
            <div className="text-2xl font-bold font-mono mt-1">৳{(totalMfs + totalBank).toLocaleString()}</div>
          </div>
        </div>

        <form onSubmit={handleSaveAccount} className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <select value={accKind} onChange={(e) => { const k = e.target.value as 'MFS' | 'Bank'; setAccKind(k); setAccProvider(k === 'MFS' ? 'bKash' : 'City Bank'); }} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <option value="MFS">MFS Wallet</option>
            <option value="Bank">Bank Account</option>
          </select>
          <select value={accProvider} onChange={(e) => setAccProvider(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {(accKind === 'MFS' ? MFS_PROVIDERS : BANK_PROVIDERS).map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <input required placeholder="Account Title *" value={accTitle} onChange={(e) => setAccTitle(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <input required placeholder="Account / Wallet No *" value={accNumber} onChange={(e) => setAccNumber(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <input placeholder="Branch / Wallet Type" value={accBranch} onChange={(e) => setAccBranch(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <input type="number" min={0} placeholder="Balance (৳)" value={accBalance} onChange={(e) => setAccBalance(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <select value={accStatus} onChange={(e) => setAccStatus(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer">
            {editingAccId ? 'Update Account' : '+ Save Account'}
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {bankMfsAccounts.map((acc) => (
            <div key={acc.id} className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <PaymentBrandIcon provider={acc.provider} kind={acc.kind} size="md" />
                <div className="min-w-0">
                  <div className="font-bold truncate">{acc.provider} · {acc.accountTitle}</div>
                  <div className="font-mono text-[var(--admin-text-muted)]">{acc.accountNumber}</div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">{acc.branchOrType} · {acc.status}</div>
                </div>
              </div>
              <div className="text-right shrink-0 space-y-1">
                <div className="font-mono font-bold text-sm text-emerald-500">৳{Number(acc.balance || 0).toLocaleString()}</div>
                <div className="flex justify-end gap-1">
                  <button type="button" onClick={() => { setEditingAccId(acc.id); setAccKind(acc.kind); setAccProvider(acc.provider); setAccTitle(acc.accountTitle); setAccNumber(acc.accountNumber); setAccBranch(acc.branchOrType || ''); setAccBalance(String(acc.balance)); setAccStatus(acc.status); }} className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => onSaveBankMfsAccounts(bankMfsAccounts.filter((x) => x.id !== acc.id))} className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {financeAccountTransfers.length > 0 && (
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
            <div className="p-3.5 border-b border-[var(--admin-border)] font-bold">Internal Account Transfers</div>
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                <tr><th className="p-3">Code</th><th className="p-3">Date</th><th className="p-3">From → To</th><th className="p-3 text-right">Amount</th><th className="p-3 text-right">Fee</th><th className="p-3">By</th></tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {financeAccountTransfers.map((t) => (
                  <tr key={t.id}>
                    <td className="p-3 font-mono font-bold text-[#831843]">{t.transferCode}</td>
                    <td className="p-3 font-mono">{t.date}</td>
                    <td className="p-3">{t.fromAccountName} → {t.toAccountName}</td>
                    <td className="p-3 text-right font-mono font-bold">৳{t.amount.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono">৳{t.fee.toLocaleString()}</td>
                    <td className="p-3">{t.createdBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {transferModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setTransferModalOpen(false)}>
            <form onSubmit={handleTransferSubmit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
                <h3 className="font-bold text-sm">Atomic Account-to-Account Transfer</h3>
                <button type="button" onClick={() => setTransferModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <select value={fromAccId} onChange={(e) => setFromAccId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>From: {a.provider} · {a.accountTitle} (৳{a.balance.toLocaleString()})</option>)}
              </select>
              <select value={toAccId} onChange={(e) => setToAccId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>To: {a.provider} · {a.accountTitle} (৳{a.balance.toLocaleString()})</option>)}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" required min={1} placeholder="Amount (৳) *" value={transferAmt} onChange={(e) => setTransferAmt(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
                <input type="number" min={0} placeholder="Transfer Fee (৳)" value={transferFee} onChange={(e) => setTransferFee(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <input placeholder="Reference No" value={transferRef} onChange={(e) => setTransferRef(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              <input placeholder="Notes" value={transferNotes} onChange={(e) => setTransferNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setTransferModalOpen(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="submit" disabled={transferBusy} className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer disabled:opacity-50">
                  {transferBusy ? 'Transferring...' : 'Execute Transfer'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // 6. GENERAL LEDGER & AUDIT TRAIL
  const finLogs = auditService.getLogs().filter((l) => ['order', 'system', 'settings'].includes(l.entityType));

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#EC4899]" />
          <span>{isBn ? 'জেনারেল লেজার ও অডিট ট্রেইল' : 'General Ledger & Financial Audit Trail'}</span>
        </h2>
        <div className="flex gap-2 text-xs">
          <button type="button" onClick={() => setLedgerTab('ledger')} className={`px-3 py-2 rounded-xl border font-bold cursor-pointer ${ledgerTab === 'ledger' ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]' : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'}`}>
            General Ledger ({postedLines.length})
          </button>
          <button type="button" onClick={() => setLedgerTab('audit')} className={`px-3 py-2 rounded-xl border font-bold cursor-pointer ${ledgerTab === 'audit' ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]' : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'}`}>
            Audit Trail ({finLogs.length})
          </button>
        </div>
      </div>

      {ledgerTab === 'ledger' ? (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Date</th><th className="p-3">Ref</th><th className="p-3">Account</th><th className="p-3">Description</th><th className="p-3 text-right">Debit</th><th className="p-3 text-right">Credit</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {postedLines.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">No posted ledger lines yet.</td></tr>
              ) : (
                postedLines.map((l) => (
                  <tr key={l.id}>
                    <td className="p-3 font-mono">{l.date}</td>
                    <td className="p-3 font-mono font-bold text-[#831843]">{l.ref}</td>
                    <td className="p-3 font-semibold">{l.account}</td>
                    <td className="p-3 text-[var(--admin-text-muted)]">{l.description}</td>
                    <td className="p-3 text-right font-mono">{l.debit > 0 ? `৳${l.debit.toLocaleString()}` : '—'}</td>
                    <td className="p-3 text-right font-mono text-emerald-500">{l.credit > 0 ? `৳${l.credit.toLocaleString()}` : '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] divide-y divide-[var(--admin-border)] text-xs">
          {finLogs.length === 0 ? (
            <div className="p-8 text-center text-[var(--admin-text-muted)]">No audit trail entries logged yet.</div>
          ) : (
            finLogs.slice(0, 60).map((log) => (
              <div key={log.id} className="p-3.5 flex items-center justify-between gap-2">
                <div>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--admin-surface-alt)] font-bold text-[10px] mr-2">{log.action}</span>
                  <span className="font-semibold">{log.details}</span>
                </div>
                <div className="text-[10px] font-mono text-[var(--admin-text-muted)] shrink-0">
                  {log.changedBy?.userName || 'System'} · {new Date(log.timestamp).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
