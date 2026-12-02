import React, { useMemo, useState } from 'react';
import {
  AuditLogEntry,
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
import { permissionService } from '../../../services/permissions/permissionsService';
import { PaymentBrandIcon } from '../../../components/ProviderBadge';
import {
  BUSINESS_CATEGORY_SCOPES,
  exportRowsToCsv,
  exportRowsToExcel,
} from '../../../utils/businessCategory';
import {
  adjustBankOrCashBalance,
  isExpenseApproved,
  maskAccountNumber,
  printHtmlViaIframe,
  readFileAsDataUrl,
} from '../utils/financeHelpers';
import {
  Archive,
  ArrowDownCircle,
  ArrowLeftRight,
  ArrowUpCircle,
  Banknote,
  BookOpen,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FolderTree,
  Landmark,
  Paperclip,
  Plus,
  Printer,
  ShieldAlert,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';

interface FinanceIncomeCashAccountsViewProps {
  mode: 'income' | 'expenses' | 'categories' | 'cash' | 'accounts' | 'ledger';
  expenses: ExpenseRecord[];
  onSaveExpense: (exp: ExpenseRecord) => void;
  onSaveExpenses?: (next: ExpenseRecord[]) => void;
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
  onSaveFinancialTransactions?: (next: FinancialTransactionRecord[]) => void;
  financeBudgets: FinanceBudgetPlan[];
  auditLogs?: AuditLogEntry[];
  userName?: string;
  userRole?: string;
  staffGrantedPermissions?: string[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate?: (pageId: string) => void;
  lang?: 'en' | 'bn';
}

const DEFAULT_EXPENSE_CATEGORIES = [
  'Product Purchase',
  'Supplier Payment',
  'Marketing',
  'Facebook Ads',
  'Courier',
  'Packaging',
  'Salary',
  'Rent',
  'Electricity',
  'Internet',
  'Office',
  'Parlour',
  'Maintenance',
  'Travel',
  'Other',
];

const DEFAULT_INCOME_CATEGORIES = [
  'Other Operating Income',
  'Commission / Affiliate',
  'Service / Alteration',
  'Rental / Booth Share',
  'Scrap / Packaging Recovery',
];

type AccountTypeOption = 'Bank' | 'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Upay' | 'Gateway' | 'Other';

const ACCOUNT_TYPE_PROVIDERS: Record<AccountTypeOption, string[]> = {
  Bank: ['City Bank', 'BRAC Bank', 'Dutch-Bangla Bank (DBBL)', 'Islami Bank', 'Eastern Bank', 'Prime Bank', 'Custom Bank'],
  Cash: ['Showroom Cash Drawer', 'Petty Cash Vault', 'Main Office Cash'],
  bKash: ['bKash'],
  Nagad: ['Nagad'],
  Rocket: ['Rocket'],
  Upay: ['Upay'],
  Gateway: ['SSLCommerz', 'aamarPay', 'ShurjoPay'],
  Other: ['Other Wallet / Account'],
};

const ACTIVE_TAB_CLS = 'bg-[#831843] border-[#831843] text-white keep-white font-bold';
const INACTIVE_TAB_CLS = 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]';

export const FinanceIncomeCashAccountsView: React.FC<FinanceIncomeCashAccountsViewProps> = ({
  mode,
  expenses,
  onSaveExpense,
  onSaveExpenses,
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
  onSaveFinancialTransactions,
  financeBudgets,
  auditLogs = [],
  userName = 'Admin',
  userRole = 'Admin',
  staffGrantedPermissions,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const canApproveExpenses = permissionService.hasFinancePermission(userRole, 'approve', staffGrantedPermissions);

  const [categoryScope, setCategoryScope] = useState<BusinessCategoryScope>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Income form & edit modal state
  const [editingIncomeId, setEditingIncomeId] = useState<string | null>(null);
  const [incTitle, setIncTitle] = useState('');
  const [incCategory, setIncCategory] = useState('Other Operating Income');
  const [incBusinessCat, setIncBusinessCat] = useState<BusinessCategoryScope>('All');
  const [incParty, setIncParty] = useState('');
  const [incMethod, setIncMethod] = useState('Cash');
  const [incAccountId, setIncAccountId] = useState('');
  const [incAmount, setIncAmount] = useState('');
  const [incDate, setIncDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [incRef, setIncRef] = useState('');
  const [incNotes, setIncNotes] = useState('');
  const [incAttachName, setIncAttachName] = useState('');
  const [incAttachUrl, setIncAttachUrl] = useState('');
  const [previewIncome, setPreviewIncome] = useState<FinanceIncomeRecord | null>(null);

  // Expense form, approval, edit & preview state
  const [expApprovalTab, setExpApprovalTab] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [editingExpenseId, setEditingExpenseId] = useState<number | null>(null);
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState('Marketing');
  const [expBusinessCat, setExpBusinessCat] = useState<BusinessCategoryScope>('All');
  const [expPaidTo, setExpPaidTo] = useState('');
  const [expMethod, setExpMethod] = useState<ExpenseRecord['method']>('Cash');
  const [expAccountId, setExpAccountId] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expReceipt, setExpReceipt] = useState('');
  const [expAttachName, setExpAttachName] = useState('');
  const [expAttachUrl, setExpAttachUrl] = useState('');
  const [previewExpense, setPreviewExpense] = useState<ExpenseRecord | null>(null);
  const [rejectModalExp, setRejectModalExp] = useState<ExpenseRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Category CRUD state
  const [catTypeFilter, setCatTypeFilter] = useState<'All' | 'Income' | 'Expense'>('All');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catKind, setCatKind] = useState<'Income' | 'Expense'>('Expense');
  const [catScope, setCatScope] = useState<BusinessCategoryScope>('All');
  const [catDesc, setCatDesc] = useState('');

  // Cash Register state
  const [cashType, setCashType] = useState<FinanceCashMovement['type']>('Cash In');
  const [cashScope, setCashScope] = useState<BusinessCategoryScope>('All');
  const [cashAmount, setCashAmount] = useState('');
  const [cashBankAccId, setCashBankAccId] = useState('');
  const [cashCounterparty, setCashCounterparty] = useState('');
  const [cashNotes, setCashNotes] = useState('');
  const [closingModalOpen, setClosingModalOpen] = useState(false);
  const [physicalCountedInput, setPhysicalCountedInput] = useState('');
  const [closingNote, setClosingNote] = useState('');

  // Bank & MFS Accounts + Statement + Quick Deposit/Withdraw + Atomic Transfer Modal
  const [editingAccId, setEditingAccId] = useState<string | null>(null);
  const [accTypeOption, setAccTypeOption] = useState<AccountTypeOption>('bKash');
  const [accProvider, setAccProvider] = useState('bKash');
  const [accTitle, setAccTitle] = useState('');
  const [accNumber, setAccNumber] = useState('');
  const [accBranch, setAccBranch] = useState('Merchant Wallet');
  const [accBalance, setAccBalance] = useState('0');
  const [accStatus, setAccStatus] = useState<'Active' | 'Inactive'>('Active');

  const [quickAdjustModal, setQuickAdjustModal] = useState<{ account: BankMfsAccount; direction: 'deposit' | 'withdraw' } | null>(null);
  const [quickAdjustAmount, setQuickAdjustAmount] = useState('');
  const [quickAdjustRef, setQuickAdjustRef] = useState('');
  const [quickAdjustNote, setQuickAdjustNote] = useState('');
  const [statementAccount, setStatementAccount] = useState<BankMfsAccount | null>(null);

  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [fromAccId, setFromAccId] = useState('');
  const [toAccId, setToAccId] = useState('');
  const [transferAmt, setTransferAmt] = useState('');
  const [transferFee, setTransferFee] = useState('0');
  const [transferRef, setTransferRef] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [transferBusy, setTransferBusy] = useState(false);

  // Confirm delete state (replaces window.confirm)
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Ledger tab & filter state
  const [ledgerTab, setLedgerTab] = useState<'ledger' | 'audit'>('ledger');
  const [ledgerAccountFilter, setLedgerAccountFilter] = useState('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState('All');
  const [ledgerFrom, setLedgerFrom] = useState('');
  const [ledgerTo, setLedgerTo] = useState('');

  const activeCategories = useMemo(
    () => financeCategories.filter((c) => c.status !== 'Archived'),
    [financeCategories]
  );

  const incomeCategoryOptions = useMemo(() => {
    const custom = activeCategories.filter((c) => c.kind === 'Income').map((c) => c.name);
    return Array.from(new Set([...DEFAULT_INCOME_CATEGORIES, ...custom]));
  }, [activeCategories]);

  const expenseCategoryOptions = useMemo(() => {
    const custom = activeCategories.filter((c) => c.kind === 'Expense').map((c) => c.name);
    return Array.from(new Set([...DEFAULT_EXPENSE_CATEGORIES, ...custom]));
  }, [activeCategories]);

  // Ledger lines with chronological running balance
  const ledgerRowsWithRunning = useMemo(() => {
    if (mode !== 'ledger') return { rows: [] as any[], opening: 0, totalDebit: 0, totalCredit: 0, closing: 0 };

    const raw: {
      id: string;
      date: string;
      ref: string;
      account: string;
      accountId?: string;
      type: string;
      description: string;
      debit: number;
      credit: number;
    }[] = [];

    journalEntries
      .filter((j) => j.status === 'Posted')
      .forEach((j) => {
        j.lines.forEach((line, idx) => {
          raw.push({
            id: `${j.id}-${idx}`,
            date: j.date,
            ref: j.entryNumber,
            account: `${line.accountCode} · ${line.accountName}`,
            accountId: line.accountId,
            type: j.sourceType || 'Journal',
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
        raw.push({
          id: `led-${t.id}`,
          date: t.date,
          ref: t.transactionCode,
          account: t.accountName || t.paymentMethod,
          accountId: t.accountId,
          type: t.type,
          description: `${t.type} · ${t.partyName}${t.notes ? ` (${t.notes})` : ''}`,
          debit: isOut ? Number(t.netAmount || t.amount || 0) : 0,
          credit: isOut ? 0 : Number(t.netAmount || t.amount || 0),
        });
      });

    const q = searchQuery.trim().toLowerCase();
    const filtered = raw.filter((r) => {
      if (ledgerAccountFilter && r.accountId !== ledgerAccountFilter && !r.account.toLowerCase().includes(ledgerAccountFilter.toLowerCase())) {
        return false;
      }
      if (ledgerTypeFilter !== 'All' && r.type !== ledgerTypeFilter) return false;
      if (ledgerFrom && r.date < ledgerFrom) return false;
      if (ledgerTo && r.date > ledgerTo) return false;
      if (q && !`${r.ref} ${r.account} ${r.description} ${r.type}`.toLowerCase().includes(q)) return false;
      return true;
    });

    // Sort oldest -> newest to compute chronological running balance, then reverse for latest-first display
    const asc = [...filtered].sort((a, b) => (Date.parse(a.date) || 0) - (Date.parse(b.date) || 0));
    const opening = 0;
    let running = opening;
    const withBal = asc.map((row) => {
      running += row.credit - row.debit;
      return { ...row, runningBalance: running };
    });

    const totalDebit = withBal.reduce((s, r) => s + r.debit, 0);
    const totalCredit = withBal.reduce((s, r) => s + r.credit, 0);
    return {
      rows: withBal.reverse(),
      opening,
      totalDebit,
      totalCredit,
      closing: running,
    };
  }, [mode, journalEntries, financialTransactions, ledgerAccountFilter, ledgerTypeFilter, ledgerFrom, ledgerTo, searchQuery]);

  // Combined audit trail for Ledger -> Audit Trail tab
  const combinedAuditLogs = useMemo(() => {
    const svcLogs = auditService
      .getLogs()
      .filter((l) => ['order', 'system', 'settings'].includes(l.entityType))
      .map((l) => ({
        id: `svc-${l.id}`,
        timestamp: l.timestamp,
        user: l.changedBy?.userName || 'System',
        role: l.changedBy?.role || 'Staff',
        action: l.action,
        entity: l.entityId || l.entityType,
        details: l.details,
      }));
    const appLogs = (auditLogs || []).map((l) => ({
      id: `app-${l.id}`,
      timestamp: l.timestamp,
      user: l.user || 'System',
      role: l.role || 'Admin',
      action: l.action,
      entity: l.entity,
      details: l.details,
    }));
    return [...appLogs, ...svcLogs].sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0));
  }, [auditLogs]);

  // =========================================================================
  // 1. INCOME ENTRIES
  // =========================================================================
  if (mode === 'income') {
    const q = searchQuery.trim().toLowerCase();
    const list = financeIncomeEntries
      .filter((i) => categoryScope === 'All' || i.businessCategory === categoryScope)
      .filter((i) => !q || `${i.incomeCode} ${i.title} ${i.categoryName} ${i.sourceParty}`.toLowerCase().includes(q));

    const todayStr = new Date().toISOString().slice(0, 10);
    const monthStr = todayStr.slice(0, 7);
    const yearStr = todayStr.slice(0, 4);

    const totalAll = list.reduce((s, i) => s + Number(i.amount || 0), 0);
    const todayTotal = list.filter((i) => (i.date || '').startsWith(todayStr)).reduce((s, i) => s + Number(i.amount || 0), 0);
    const monthTotal = list.filter((i) => (i.date || '').startsWith(monthStr)).reduce((s, i) => s + Number(i.amount || 0), 0);
    const yearTotal = list.filter((i) => (i.date || '').startsWith(yearStr)).reduce((s, i) => s + Number(i.amount || 0), 0);

    // 6-month trend + category breakdown
    const monthlyTrend: { label: string; amount: number }[] = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date();
      d.setMonth(d.getMonth() - offset);
      const ym = d.toISOString().slice(0, 7);
      const amt = list.filter((i) => (i.date || '').startsWith(ym)).reduce((s, i) => s + Number(i.amount || 0), 0);
      monthlyTrend.push({ label: ym, amount: amt });
    }
    const maxTrend = Math.max(1, ...monthlyTrend.map((m) => m.amount));

    const byCategoryMap = new Map<string, number>();
    list.forEach((i) => {
      byCategoryMap.set(i.categoryName, (byCategoryMap.get(i.categoryName) || 0) + Number(i.amount || 0));
    });
    const byCategory = Array.from(byCategoryMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);

    const resetIncomeForm = () => {
      setEditingIncomeId(null);
      setIncTitle('');
      setIncParty('');
      setIncAmount('');
      setIncRef('');
      setIncAccountId('');
      setIncNotes('');
      setIncAttachName('');
      setIncAttachUrl('');
      setIncDate(todayStr);
    };

    const handleIncomeSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const amt = Math.max(0, Number(incAmount) || 0);
      if (!incTitle.trim() || amt <= 0) return;
      const now = new Date().toISOString();

      if (editingIncomeId) {
        const next = financeIncomeEntries.map((x) =>
          x.id === editingIncomeId
            ? {
                ...x,
                date: incDate,
                title: incTitle.trim(),
                categoryName: incCategory,
                businessCategory: incBusinessCat,
                sourceParty: incParty.trim() || 'Direct',
                paymentMethod: incMethod,
                accountId: incAccountId || undefined,
                amount: amt,
                referenceNo: incRef.trim() || undefined,
                notes: incNotes.trim() || undefined,
                attachmentName: incAttachName || x.attachmentName,
                attachmentUrl: incAttachUrl || x.attachmentUrl,
              }
            : x
        );
        onSaveFinanceIncomeEntries(next);
        onNotify?.('success', 'Income entry updated.');
        resetIncomeForm();
        return;
      }

      const rec: FinanceIncomeRecord = {
        id: `INC-${Date.now()}`,
        incomeCode: `IN-${Date.now().toString().slice(-5)}`,
        date: incDate,
        title: incTitle.trim(),
        categoryName: incCategory,
        businessCategory: incBusinessCat,
        sourceParty: incParty.trim() || 'Direct',
        paymentMethod: incMethod,
        accountId: incAccountId || undefined,
        amount: amt,
        referenceNo: incRef.trim() || undefined,
        notes: incNotes.trim() || undefined,
        attachmentName: incAttachName || undefined,
        attachmentUrl: incAttachUrl || undefined,
        createdBy: userName,
        createdAt: now,
      };
      onSaveFinanceIncomeEntries([rec, ...financeIncomeEntries]);
      adjustBankOrCashBalance({
        direction: 'in',
        amount: amt,
        accountId: incAccountId || undefined,
        paymentMethod: incMethod,
        businessCategory: incBusinessCat,
        counterparty: rec.sourceParty,
        referenceNo: rec.incomeCode,
        notes: `Income: ${rec.title}`,
        actor: userName,
        bankMfsAccounts,
        onSaveBankMfsAccounts,
        financeCashMovements,
        onSaveFinanceCashMovements,
      });
      if (onSaveFinancialTransactions) {
        const acc = bankMfsAccounts.find((a) => a.id === incAccountId);
        const tx: FinancialTransactionRecord = {
          id: `TX-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          transactionCode: `FTX-${Date.now().toString().slice(-6)}`,
          type: 'Income',
          date: incDate,
          referenceNumber: rec.referenceNo || rec.incomeCode,
          partyName: rec.sourceParty,
          businessCategory: incBusinessCat,
          paymentMethod: incMethod,
          accountId: incAccountId || undefined,
          accountName: acc ? `${acc.provider} (${maskAccountNumber(acc.accountNumber)})` : incMethod,
          amount: amt,
          fee: 0,
          netAmount: amt,
          status: 'Completed',
          notes: rec.title,
          createdBy: userName,
          createdAt: now,
        };
        onSaveFinancialTransactions([tx, ...financialTransactions]);
      }
      resetIncomeForm();
      onNotify?.('success', `Income ${rec.incomeCode} recorded.`);
    };

    const printIncomeReceipt = (rec: FinanceIncomeRecord) => {
      printHtmlViaIframe(
        `Income Receipt - ${rec.incomeCode}`,
        `<h2>Income Receipt (${rec.incomeCode})</h2>
        <table>
          <tr><th>Date</th><td>${rec.date}</td><th>Division</th><td>${rec.businessCategory}</td></tr>
          <tr><th>Title</th><td>${rec.title}</td><th>Category</th><td>${rec.categoryName}</td></tr>
          <tr><th>Received From</th><td>${rec.sourceParty}</td><th>Method</th><td>${rec.paymentMethod}</td></tr>
          <tr><th>Reference</th><td>${rec.referenceNo || '—'}</td><th>Recorded By</th><td>${rec.createdBy}</td></tr>
        </table>
        <div class="summary-box"><strong>Total Received: ৳${rec.amount.toLocaleString()}</strong></div>`
      );
    };

    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-500" />
              <span>{isBn ? 'অন্যান্য আয় এন্ট্রি' : 'Income Entries'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              Non-sales operating income, service fees & commissions synced with treasury accounts
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() =>
                exportRowsToCsv(
                  'alvina-income.csv',
                  ['Code', 'Date', 'Title', 'Division', 'Category', 'Party', 'Method', 'Amount'],
                  list.map((i) => [i.incomeCode, i.date, i.title, i.businessCategory, i.categoryName, i.sourceParty, i.paymentMethod, i.amount])
                )
              }
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  'alvina-income.xlsx',
                  'Income',
                  ['Code', 'Date', 'Title', 'Division', 'Category', 'Party', 'Method', 'Amount'],
                  list.map((i) => [i.incomeCode, i.date, i.title, i.businessCategory, i.categoryName, i.sourceParty, i.paymentMethod, i.amount])
                )
              }
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
            <button
              type="button"
              onClick={() =>
                printHtmlViaIframe(
                  'Income Entries Report',
                  `<h3>Income Summary (${categoryScope}) — ৳${totalAll.toLocaleString()}</h3>
                  <table><thead><tr><th>Code</th><th>Date</th><th>Title</th><th>Category</th><th>Party</th><th class="right">Amount</th></tr></thead>
                  <tbody>${list.map((i) => `<tr><td>${i.incomeCode}</td><td>${i.date}</td><td>${i.title}</td><td>${i.categoryName}</td><td>${i.sourceParty}</td><td class="right">৳${i.amount.toLocaleString()}</td></tr>`).join('')}</tbody></table>`
                )
              }
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">Today's Income</div>
            <div className="text-xl font-black font-mono tabular-nums text-emerald-500 mt-1">৳{todayTotal.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">This Month</div>
            <div className="text-xl font-black font-mono tabular-nums text-[var(--admin-text)] mt-1">৳{monthTotal.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">This Year</div>
            <div className="text-xl font-black font-mono tabular-nums text-[var(--admin-text)] mt-1">৳{yearTotal.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">Filtered Total ({list.length})</div>
            <div className="text-xl font-black font-mono tabular-nums text-emerald-500 mt-1">৳{totalAll.toLocaleString()}</div>
          </div>
        </div>

        {/* Category Summary & 6-Month Trend SVG */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-[var(--admin-text)]">Top Income Categories</div>
            {byCategory.length === 0 ? (
              <div className="text-[var(--admin-text-muted)] py-4 text-center">No income entries yet.</div>
            ) : (
              byCategory.map(([cat, amt]) => {
                const pct = totalAll > 0 ? Math.round((amt / totalAll) * 100) : 0;
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="font-medium">{cat}</span>
                      <span className="font-mono font-bold">৳{amt.toLocaleString()} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-2">
            <div className="font-bold text-[var(--admin-text)]">6-Month Income Trend</div>
            <svg viewBox="0 0 360 110" className="w-full h-28">
              {monthlyTrend.map((m, idx) => {
                const h = Math.max(4, Math.round((m.amount / maxTrend) * 72));
                const x = idx * 58 + 14;
                const y = 84 - h;
                return (
                  <g key={m.label}>
                    <rect x={x} y={y} width={34} height={h} rx={5} fill="#10b981" opacity={0.85} />
                    <text x={x + 17} y={100} textAnchor="middle" fontSize="9" fill="currentColor" opacity={0.7}>
                      {m.label.slice(2)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Add / Edit Income Form */}
        <form onSubmit={handleIncomeSubmit} className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <input required placeholder="Income Title *" value={incTitle} onChange={(e) => setIncTitle(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <select value={incCategory} onChange={(e) => setIncCategory(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {incomeCategoryOptions.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select value={incBusinessCat} onChange={(e) => setIncBusinessCat(e.target.value as BusinessCategoryScope)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>Division: {c}</option>)}
          </select>
          <input type="number" required min={1} placeholder="Amount (৳) *" value={incAmount} onChange={(e) => setIncAmount(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <input placeholder="Source / Party" value={incParty} onChange={(e) => setIncParty(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <select value={incMethod} onChange={(e) => setIncMethod(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {['Cash', 'bKash', 'Nagad', 'Rocket', 'Bank', 'Card'].map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select value={incAccountId} onChange={(e) => setIncAccountId(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <option value="">Treasury: Cash Drawer (Default)</option>
            {bankMfsAccounts.filter((a) => a.status === 'Active').map((a) => (
              <option key={a.id} value={a.id}>{a.provider} ({maskAccountNumber(a.accountNumber)})</option>
            ))}
          </select>
          <input type="date" value={incDate} onChange={(e) => setIncDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <input placeholder="Reference #" value={incRef} onChange={(e) => setIncRef(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <input placeholder="Notes" value={incNotes} onChange={(e) => setIncNotes(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <label className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center gap-1.5 cursor-pointer truncate">
            <Paperclip className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{incAttachName || 'Attach Receipt (Optional)'}</span>
            <input
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={async (ev) => {
                const file = ev.target.files?.[0];
                if (!file) return;
                try {
                  const res = await readFileAsDataUrl(file);
                  setIncAttachName(res.name);
                  setIncAttachUrl(res.dataUrl);
                } catch (err: any) {
                  onNotify?.('error', err?.message || 'Upload failed.');
                }
              }}
            />
          </label>
          <div className="flex gap-2">
            {editingIncomeId && (
              <button type="button" onClick={resetIncomeForm} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">
                Cancel
              </button>
            )}
            <button type="submit" className={`flex-1 px-4 py-2 rounded-xl border cursor-pointer ${ACTIVE_TAB_CLS}`}>
              {editingIncomeId ? 'Update Income' : '+ Add Income'}
            </button>
          </div>
        </form>

        {/* Income Table */}
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-3 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex flex-wrap justify-between items-center gap-2">
            <div className="flex flex-wrap gap-1.5">
              {BUSINESS_CATEGORY_SCOPES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategoryScope(c)}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer ${categoryScope === c ? ACTIVE_TAB_CLS : INACTIVE_TAB_CLS}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code, title, party..."
              className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                <tr>
                  <th className="p-3">Code</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Title</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Division</th>
                  <th className="p-3">Party / Method</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {list.length === 0 ? (
                  <tr><td colSpan={8} className="p-8 text-center text-[var(--admin-text-muted)]">No income entries recorded yet.</td></tr>
                ) : (
                  list.map((i) => (
                    <tr key={i.id}>
                      <td className="p-3 font-mono font-bold text-[#831843]">{i.incomeCode}</td>
                      <td className="p-3 font-mono">{i.date}</td>
                      <td className="p-3 font-semibold">{i.title}</td>
                      <td className="p-3">{i.categoryName}</td>
                      <td className="p-3">{i.businessCategory}</td>
                      <td className="p-3">{i.sourceParty} · <span className="text-[var(--admin-text-muted)]">{i.paymentMethod}</span></td>
                      <td className="p-3 text-right font-mono font-bold text-emerald-500">৳{i.amount.toLocaleString()}</td>
                      <td className="p-3 text-right">
                        <div className="inline-flex gap-1">
                          <button type="button" onClick={() => setPreviewIncome(i)} title="View Receipt" className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => printIncomeReceipt(i)} title="Print Receipt" className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"><Printer className="w-3.5 h-3.5" /></button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingIncomeId(i.id);
                              setIncTitle(i.title);
                              setIncCategory(i.categoryName);
                              setIncBusinessCat(i.businessCategory);
                              setIncParty(i.sourceParty);
                              setIncMethod(i.paymentMethod);
                              setIncAccountId(i.accountId || '');
                              setIncAmount(String(i.amount));
                              setIncDate(i.date);
                              setIncRef(i.referenceNo || '');
                              setIncNotes(i.notes || '');
                            }}
                            title="Edit"
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                title: `Delete ${i.incomeCode}?`,
                                message: `Remove income entry "${i.title}" (৳${i.amount.toLocaleString()})?`,
                                onConfirm: () => {
                                  onSaveFinanceIncomeEntries(financeIncomeEntries.filter((x) => x.id !== i.id));
                                  setConfirmDelete(null);
                                  onNotify?.('info', `${i.incomeCode} deleted.`);
                                },
                              })
                            }
                            title="Delete"
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {previewIncome && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setPreviewIncome(null)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex justify-between items-center border-b border-[var(--admin-border)] pb-2">
                <h3 className="font-bold text-sm">Income Voucher · {previewIncome.incomeCode}</h3>
                <button type="button" onClick={() => setPreviewIncome(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Title:</span><strong>{previewIncome.title}</strong></div>
                <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Category:</span><span>{previewIncome.categoryName}</span></div>
                <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Division:</span><span>{previewIncome.businessCategory}</span></div>
                <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Party:</span><span>{previewIncome.sourceParty}</span></div>
                <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Amount:</span><strong className="font-mono text-emerald-500">৳{previewIncome.amount.toLocaleString()}</strong></div>
              </div>
              {previewIncome.attachmentUrl && (
                previewIncome.attachmentUrl.startsWith('data:image') ? (
                  <img src={previewIncome.attachmentUrl} alt="Receipt" className="max-h-56 w-full object-contain rounded-xl border border-[var(--admin-border)]" />
                ) : (
                  <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">Attached: {previewIncome.attachmentName}</div>
                )
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => printIncomeReceipt(previewIncome)} className={`px-3 py-1.5 rounded-xl border cursor-pointer ${ACTIVE_TAB_CLS}`}>Print Receipt</button>
              </div>
            </div>
          </div>
        )}

        {confirmDelete && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setConfirmDelete(null)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <h3 className="font-bold text-sm">{confirmDelete.title}</h3>
              <p className="text-[var(--admin-text-muted)]">{confirmDelete.message}</p>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setConfirmDelete(null)} className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="button" onClick={confirmDelete.onConfirm} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white keep-white font-bold cursor-pointer">Delete</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2. EXPENSE ENTRIES (WITH APPROVAL WORKFLOW & 15 CATEGORIES)
  // =========================================================================
  if (mode === 'expenses') {
    const getApprovalState = (exp: ExpenseRecord): 'Pending' | 'Approved' | 'Rejected' => {
      if (exp.approvalStatus) return exp.approvalStatus;
      return isExpenseApproved(exp) ? 'Approved' : 'Pending';
    };

    const q = searchQuery.trim().toLowerCase();
    const scoped = expenses.filter((e) => categoryScope === 'All' || (e.businessCategory || 'All') === categoryScope);
    const list = scoped
      .filter((e) => (expApprovalTab === 'All' ? true : getApprovalState(e) === expApprovalTab))
      .filter((e) => !q || `${e.note || ''} ${e.paidTo || ''} ${e.category} ${e.receiptNo || ''}`.toLowerCase().includes(q));

    const approvedTotal = scoped.filter((e) => isExpenseApproved(e)).reduce((s, e) => s + Number(e.amount || 0), 0);
    const pendingList = scoped.filter((e) => getApprovalState(e) === 'Pending');
    const pendingTotal = pendingList.reduce((s, e) => s + Number(e.amount || 0), 0);
    const rejectedTotal = scoped.filter((e) => getApprovalState(e) === 'Rejected').reduce((s, e) => s + Number(e.amount || 0), 0);

    // Top expense categories breakdown (approved only)
    const catTotalsMap = new Map<string, number>();
    scoped.filter((e) => isExpenseApproved(e)).forEach((e) => {
      catTotalsMap.set(e.category, (catTotalsMap.get(e.category) || 0) + Number(e.amount || 0));
    });
    const topExpenseCats = Array.from(catTotalsMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);

    const resetExpForm = () => {
      setEditingExpenseId(null);
      setExpTitle('');
      setExpAmount('');
      setExpPaidTo('');
      setExpReceipt('');
      setExpAccountId('');
      setExpAttachName('');
      setExpAttachUrl('');
      setExpDate(new Date().toISOString().slice(0, 10));
    };

    const handleExpenseSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const amt = Math.max(0, Number(expAmount) || 0);
      if (!expTitle.trim() || amt <= 0) return;

      if (editingExpenseId !== null) {
        const existing = expenses.find((x) => x.id === editingExpenseId);
        if (!existing) return;
        const updated: ExpenseRecord = {
          ...existing,
          category: expCategory,
          businessCategory: expBusinessCat,
          accountId: expAccountId || undefined,
          amount: amt,
          date: expDate,
          paidTo: expPaidTo.trim() || expTitle.trim() || 'Direct',
          method: expMethod,
          receiptNo: expReceipt.trim() || undefined,
          receiptFileName: expAttachName || existing.receiptFileName,
          receiptDataUrl: expAttachUrl || existing.receiptDataUrl,
          attachmentUrl: expAttachUrl || existing.attachmentUrl,
          note: expTitle.trim(),
        };
        if (onSaveExpenses) {
          onSaveExpenses(expenses.map((x) => (x.id === editingExpenseId ? updated : x)));
        } else {
          onSaveExpense(updated);
        }
        onNotify?.('success', 'Expense updated.');
        resetExpForm();
        return;
      }

      const newExp: ExpenseRecord = {
        id: Date.now(),
        category: expCategory,
        businessCategory: expBusinessCat,
        accountId: expAccountId || undefined,
        amount: amt,
        date: expDate,
        paidTo: expPaidTo.trim() || expTitle.trim() || 'Direct',
        method: expMethod,
        receiptNo: expReceipt.trim() || undefined,
        receiptFileName: expAttachName || undefined,
        receiptDataUrl: expAttachUrl || undefined,
        attachmentUrl: expAttachUrl || undefined,
        status: 'Pending',
        approvalStatus: 'Pending',
        note: expTitle.trim(),
        createdBy: userName,
      };
      onSaveExpense(newExp);
      resetExpForm();
      onNotify?.('info', 'Expense submitted for Approval (Pending). It will impact reports & treasury once approved.');
    };

    const handleApproveExpense = (exp: ExpenseRecord) => {
      if (!canApproveExpenses) {
        onNotify?.('error', 'You do not have finance approval permission.');
        return;
      }
      const today = new Date().toISOString().slice(0, 10);
      const updated: ExpenseRecord = {
        ...exp,
        approvalStatus: 'Approved',
        status: 'Paid',
        approvedBy: userName,
        approvalDate: today,
        rejectionReason: undefined,
      };
      if (onSaveExpenses) {
        onSaveExpenses(expenses.map((x) => (x.id === exp.id ? updated : x)));
      } else {
        onSaveExpense(updated);
      }

      adjustBankOrCashBalance({
        direction: 'out',
        amount: Number(exp.amount || 0),
        accountId: exp.accountId,
        paymentMethod: exp.method,
        businessCategory: exp.businessCategory || 'All',
        counterparty: exp.paidTo,
        referenceNo: exp.receiptNo || `EXP-${exp.id}`,
        notes: `Approved Expense: ${exp.note || exp.category}`,
        actor: userName,
        bankMfsAccounts,
        onSaveBankMfsAccounts,
        financeCashMovements,
        onSaveFinanceCashMovements,
      });

      if (onSaveFinancialTransactions) {
        const acc = bankMfsAccounts.find((a) => a.id === exp.accountId);
        const tx: FinancialTransactionRecord = {
          id: `TX-EXP-${Date.now()}`,
          transactionCode: `FTX-${Date.now().toString().slice(-6)}`,
          type: 'Expense',
          date: exp.date,
          referenceNumber: exp.receiptNo || `EXP-${exp.id}`,
          partyName: exp.paidTo || 'Direct',
          businessCategory: exp.businessCategory || 'All',
          paymentMethod: exp.method,
          accountId: exp.accountId,
          accountName: acc ? `${acc.provider} (${maskAccountNumber(acc.accountNumber)})` : exp.method,
          amount: Number(exp.amount || 0),
          fee: 0,
          netAmount: Number(exp.amount || 0),
          status: 'Completed',
          notes: exp.note || exp.category,
          createdBy: userName,
          createdAt: new Date().toISOString(),
        };
        onSaveFinancialTransactions([tx, ...financialTransactions]);
      }

      auditService.logEvent({
        entityType: 'order',
        entityId: `EXP-${exp.id}`,
        action: 'UPDATE',
        details: `Approved Expense "${exp.note || exp.category}" (৳${Number(exp.amount).toLocaleString()})`,
        changedBy: { userId: 'finance', userName, role: userRole },
      });
      onNotify?.('success', `Expense approved & deducted from ${exp.accountId ? 'selected account' : exp.method}.`);
    };

    const handleRejectConfirm = (e: React.FormEvent) => {
      e.preventDefault();
      if (!rejectModalExp) return;
      const updated: ExpenseRecord = {
        ...rejectModalExp,
        approvalStatus: 'Rejected',
        status: 'Pending',
        approvedBy: userName,
        approvalDate: new Date().toISOString().slice(0, 10),
        rejectionReason: rejectReason.trim() || 'Rejected by finance approver',
      };
      if (onSaveExpenses) {
        onSaveExpenses(expenses.map((x) => (x.id === rejectModalExp.id ? updated : x)));
      } else {
        onSaveExpense(updated);
      }
      setRejectModalExp(null);
      setRejectReason('');
      onNotify?.('warning', 'Expense marked Rejected.');
    };

    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-rose-500" />
              <span>{isBn ? 'ব্যয় ও খরচ ব্যবস্থাপনা' : 'Expense Entries & Approval Queue'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              New expenses enter Pending Approval; only Approved expenses deduct treasury & affect P&L / Budgets
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() =>
                exportRowsToCsv(
                  'alvina-expenses.csv',
                  ['Date', 'Note', 'Category', 'Division', 'Paid To', 'Method', 'Approval', 'Amount'],
                  list.map((e) => [e.date, e.note || e.paidTo || '', e.category, e.businessCategory || 'All', e.paidTo || '', e.method || 'Cash', getApprovalState(e), e.amount])
                )
              }
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  'alvina-expenses.xlsx',
                  'Expenses',
                  ['Date', 'Note', 'Category', 'Division', 'Paid To', 'Method', 'Approval', 'Amount'],
                  list.map((e) => [e.date, e.note || e.paidTo || '', e.category, e.businessCategory || 'All', e.paidTo || '', e.method || 'Cash', getApprovalState(e), e.amount])
                )
              }
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
            <button
              type="button"
              onClick={() =>
                printHtmlViaIframe(
                  'Expense Ledger Report',
                  `<h3>Approved Expenses (${categoryScope}): ৳${approvedTotal.toLocaleString()}</h3>
                  <table><thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Paid To</th><th>Status</th><th class="right">Amount</th></tr></thead>
                  <tbody>${list.map((e) => `<tr><td>${e.date}</td><td>${e.note || e.category}</td><td>${e.category}</td><td>${e.paidTo || '—'}</td><td>${getApprovalState(e)}</td><td class="right">৳${Number(e.amount).toLocaleString()}</td></tr>`).join('')}</tbody></table>`
                )
              }
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        </div>

        {/* Summary KPIs & Top Expense Categories */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">Approved Spend</div>
            <div className="text-xl font-black font-mono tabular-nums text-rose-500 mt-1">৳{approvedTotal.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">Pending Approval ({pendingList.length})</div>
            <div className="text-xl font-black font-mono tabular-nums text-amber-500 mt-1">৳{pendingTotal.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">Rejected Total</div>
            <div className="text-xl font-black font-mono tabular-nums text-[var(--admin-text-muted)] mt-1">৳{rejectedTotal.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1">
            <div className="text-[var(--admin-text-muted)] font-bold">Highest Approved Categories</div>
            {topExpenseCats.length === 0 ? (
              <div className="text-[11px] text-[var(--admin-text-muted)]">No approved data</div>
            ) : (
              topExpenseCats.slice(0, 3).map(([cat, amt]) => (
                <div key={cat} className="flex justify-between text-[11px]">
                  <span className="truncate">{cat}</span>
                  <span className="font-mono font-bold">৳{amt.toLocaleString()}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Add / Edit Expense Form */}
        <form onSubmit={handleExpenseSubmit} className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <input required placeholder="Expense Title / Purpose *" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <select value={expCategory} onChange={(e) => setExpCategory(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {expenseCategoryOptions.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select value={expBusinessCat} onChange={(e) => setExpBusinessCat(e.target.value as BusinessCategoryScope)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>Division: {c}</option>)}
          </select>
          <input type="number" required min={1} placeholder="Amount (৳) *" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <input placeholder="Paid To (Vendor / Person)" value={expPaidTo} onChange={(e) => setExpPaidTo(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <select value={expMethod} onChange={(e) => setExpMethod(e.target.value as ExpenseRecord['method'])} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {(['Cash', 'bKash', 'Nagad', 'Rocket', 'Bank', 'Card'] as ExpenseRecord['method'][]).map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <select value={expAccountId} onChange={(e) => setExpAccountId(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <option value="">Account: Cash Drawer (Default)</option>
            {bankMfsAccounts.filter((a) => a.status === 'Active').map((a) => (
              <option key={a.id} value={a.id}>{a.provider} ({maskAccountNumber(a.accountNumber)})</option>
            ))}
          </select>
          <input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <input placeholder="Receipt / Voucher #" value={expReceipt} onChange={(e) => setExpReceipt(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <label className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center gap-1.5 cursor-pointer truncate">
            <Paperclip className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{expAttachName || 'Upload Receipt / Bill Image (Max 2MB)'}</span>
            <input
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={async (ev) => {
                const file = ev.target.files?.[0];
                if (!file) return;
                try {
                  const res = await readFileAsDataUrl(file);
                  setExpAttachName(res.name);
                  setExpAttachUrl(res.dataUrl);
                } catch (err: any) {
                  onNotify?.('error', err?.message || 'Upload failed.');
                }
              }}
            />
          </label>
          <div className="flex gap-2">
            {editingExpenseId !== null && (
              <button type="button" onClick={resetExpForm} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">
                Cancel
              </button>
            )}
            <button type="submit" className={`flex-1 px-4 py-2 rounded-xl border cursor-pointer ${ACTIVE_TAB_CLS}`}>
              {editingExpenseId !== null ? 'Update Expense' : '+ Submit Expense'}
            </button>
          </div>
        </form>

        {/* Expense Table */}
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-3 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex flex-wrap justify-between items-center gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setExpApprovalTab(tab)}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer ${expApprovalTab === tab ? ACTIVE_TAB_CLS : INACTIVE_TAB_CLS}`}
                >
                  {tab}{tab === 'Pending' && pendingList.length > 0 ? ` (${pendingList.length})` : ''}
                </button>
              ))}
              <span className="mx-1 border-l border-[var(--admin-border)]" />
              {BUSINESS_CATEGORY_SCOPES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategoryScope(c)}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer ${categoryScope === c ? ACTIVE_TAB_CLS : INACTIVE_TAB_CLS}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search expense, vendor..."
              className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Title &amp; Receipt</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Division</th>
                  <th className="p-3">Paid To / Method</th>
                  <th className="p-3">Approval</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {list.length === 0 ? (
                  <tr><td colSpan={8} className="p-8 text-center text-[var(--admin-text-muted)]">No expense records found.</td></tr>
                ) : (
                  list.map((e) => {
                    const appState = getApprovalState(e);
                    return (
                      <tr key={e.id}>
                        <td className="p-3 font-mono">{e.date}</td>
                        <td className="p-3">
                          <div className="font-semibold">{e.note || e.paidTo || e.category}</div>
                          {e.receiptNo && <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">Ref: {e.receiptNo}</div>}
                        </td>
                        <td className="p-3">{e.category}</td>
                        <td className="p-3">{e.businessCategory || 'All'}</td>
                        <td className="p-3">{e.paidTo || '—'} · <span className="text-[var(--admin-text-muted)]">{e.method || 'Cash'}</span></td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              appState === 'Approved'
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : appState === 'Rejected'
                                ? 'bg-rose-500/15 text-rose-500'
                                : 'bg-amber-500/15 text-amber-500'
                            }`}
                          >
                            {appState}
                          </span>
                          {e.approvedBy && <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5">by {e.approvedBy}</div>}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-rose-500">৳{Number(e.amount || 0).toLocaleString()}</td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            {appState === 'Pending' && canApproveExpenses && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApproveExpense(e)}
                                  title="Approve & Pay"
                                  className="px-2 py-1 rounded-lg bg-emerald-600 text-white keep-white font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3 h-3" /> Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectModalExp(e);
                                    setRejectReason('');
                                  }}
                                  title="Reject Expense"
                                  className="px-2 py-1 rounded-lg bg-rose-500/15 text-rose-500 font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <XCircle className="w-3 h-3" /> Reject
                                </button>
                              </>
                            )}
                            <button type="button" onClick={() => setPreviewExpense(e)} title="View / Receipt" className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingExpenseId(e.id);
                                setExpTitle(e.note || '');
                                setExpCategory(e.category);
                                setExpBusinessCat(e.businessCategory || 'All');
                                setExpPaidTo(e.paidTo || '');
                                setExpMethod(e.method || 'Cash');
                                setExpAccountId(e.accountId || '');
                                setExpAmount(String(e.amount));
                                setExpDate(e.date);
                                setExpReceipt(e.receiptNo || '');
                                setExpAttachName(e.receiptFileName || '');
                              }}
                              title="Edit"
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {onSaveExpenses && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({
                                    title: 'Delete Expense?',
                                    message: `Delete expense "${e.note || e.category}" (৳${Number(e.amount).toLocaleString()})?`,
                                    onConfirm: () => {
                                      onSaveExpenses(expenses.filter((x) => x.id !== e.id));
                                      setConfirmDelete(null);
                                      onNotify?.('info', 'Expense removed.');
                                    },
                                  })
                                }
                                title="Delete"
                                className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-500 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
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

        {/* Reject Reason Modal */}
        {rejectModalExp && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setRejectModalExp(null)}>
            <form onSubmit={handleRejectConfirm} onClick={(ev) => ev.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex justify-between items-center border-b border-[var(--admin-border)] pb-2">
                <h3 className="font-bold text-sm">Reject Expense · ৳{Number(rejectModalExp.amount).toLocaleString()}</h3>
                <button type="button" onClick={() => setRejectModalExp(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <p className="text-[var(--admin-text-muted)]">{rejectModalExp.note || rejectModalExp.category}</p>
              <textarea
                required
                rows={3}
                placeholder="Reason for rejection *"
                value={rejectReason}
                onChange={(ev) => setRejectReason(ev.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRejectModalExp(null)} className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-1.5 rounded-xl bg-rose-600 text-white keep-white font-bold cursor-pointer">Confirm Reject</button>
              </div>
            </form>
          </div>
        )}

        {/* Expense Preview Modal */}
        {previewExpense && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setPreviewExpense(null)}>
            <div onClick={(ev) => ev.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex justify-between items-center border-b border-[var(--admin-border)] pb-2">
                <h3 className="font-bold text-sm">Expense Voucher</h3>
                <button type="button" onClick={() => setPreviewExpense(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Title:</span><strong>{previewExpense.note || previewExpense.category}</strong></div>
                <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Category:</span><span>{previewExpense.category}</span></div>
                <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Paid To:</span><span>{previewExpense.paidTo || '—'}</span></div>
                <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Status:</span><strong>{getApprovalState(previewExpense)}</strong></div>
                {previewExpense.rejectionReason && (
                  <div className="p-2 rounded-lg bg-rose-500/10 text-rose-500">Rejection Reason: {previewExpense.rejectionReason}</div>
                )}
                <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Amount:</span><strong className="font-mono text-rose-500">৳{Number(previewExpense.amount).toLocaleString()}</strong></div>
              </div>
              {(previewExpense.receiptDataUrl || previewExpense.attachmentUrl) && (
                (previewExpense.receiptDataUrl || previewExpense.attachmentUrl || '').startsWith('data:image') ? (
                  <img src={previewExpense.receiptDataUrl || previewExpense.attachmentUrl} alt="Receipt" className="max-h-56 w-full object-contain rounded-xl border border-[var(--admin-border)]" />
                ) : (
                  <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">Attached: {previewExpense.receiptFileName || 'Document'}</div>
                )
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    printHtmlViaIframe(
                      `Expense Voucher - ${previewExpense.id}`,
                      `<h2>Expense Voucher #${previewExpense.id}</h2>
                      <table>
                        <tr><th>Date</th><td>${previewExpense.date}</td><th>Approval</th><td>${getApprovalState(previewExpense)}</td></tr>
                        <tr><th>Category</th><td>${previewExpense.category}</td><th>Division</th><td>${previewExpense.businessCategory || 'All'}</td></tr>
                        <tr><th>Paid To</th><td>${previewExpense.paidTo || '—'}</td><th>Method</th><td>${previewExpense.method}</td></tr>
                        <tr><th>Notes</th><td colspan="3">${previewExpense.note || '—'}</td></tr>
                      </table>
                      <div class="summary-box"><strong>Amount: ৳${Number(previewExpense.amount).toLocaleString()}</strong></div>`
                    )
                  }
                  className={`px-3 py-1.5 rounded-xl border cursor-pointer ${ACTIVE_TAB_CLS}`}
                >
                  Print Voucher
                </button>
              </div>
            </div>
          </div>
        )}

        {confirmDelete && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setConfirmDelete(null)}>
            <div onClick={(ev) => ev.stopPropagation()} className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <h3 className="font-bold text-sm">{confirmDelete.title}</h3>
              <p className="text-[var(--admin-text-muted)]">{confirmDelete.message}</p>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setConfirmDelete(null)} className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="button" onClick={confirmDelete.onConfirm} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white keep-white font-bold cursor-pointer">Delete</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 3. CATEGORIES (Income & Expense filter + Edit + Archive + Safe Delete)
  // =========================================================================
  if (mode === 'categories') {
    const isCategoryReferenced = (cat: FinanceCategoryRecord) => {
      const name = cat.name.toLowerCase();
      return (
        expenses.some((e) => e.category.toLowerCase() === name) ||
        financeIncomeEntries.some((i) => i.categoryName.toLowerCase() === name) ||
        financeBudgets.some((b) => b.category.toLowerCase() === name)
      );
    };

    const filteredCats = financeCategories.filter((c) => catTypeFilter === 'All' || c.kind === catTypeFilter);

    const handleSaveCategory = (e: React.FormEvent) => {
      e.preventDefault();
      if (!catName.trim()) return;
      if (editingCatId) {
        onSaveFinanceCategories(
          financeCategories.map((c) =>
            c.id === editingCatId
              ? { ...c, name: catName.trim(), kind: catKind, businessCategory: catScope, description: catDesc.trim() || undefined }
              : c
          )
        );
        setEditingCatId(null);
        setCatName('');
        setCatDesc('');
        onNotify?.('success', 'Category updated.');
        return;
      }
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
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <FolderTree className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'আয় ও ব্যয়ের ক্যাটাগরি' : 'Income & Expense Categories'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              Organize custom Income &amp; Expense classifications across Dress, Skincare &amp; Beauty Parlour
            </p>
          </div>
          <div className="flex gap-1.5 text-xs">
            {(['All', 'Income', 'Expense'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setCatTypeFilter(k)}
                className={`px-3 py-1.5 rounded-xl border cursor-pointer ${catTypeFilter === k ? ACTIVE_TAB_CLS : INACTIVE_TAB_CLS}`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSaveCategory} className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
          <input required placeholder="Category Name *" value={catName} onChange={(e) => setCatName(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <select value={catKind} onChange={(e) => setCatKind(e.target.value as 'Income' | 'Expense')} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <option value="Expense">Expense Category</option>
            <option value="Income">Income Category</option>
          </select>
          <select value={catScope} onChange={(e) => setCatScope(e.target.value as BusinessCategoryScope)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input placeholder="Description" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <div className="flex gap-2">
            {editingCatId && (
              <button
                type="button"
                onClick={() => {
                  setEditingCatId(null);
                  setCatName('');
                  setCatDesc('');
                }}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button type="submit" className={`flex-1 px-4 py-2 rounded-xl border cursor-pointer ${ACTIVE_TAB_CLS}`}>
              {editingCatId ? 'Update' : '+ Add Category'}
            </button>
          </div>
        </form>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Category Name</th><th className="p-3">Type</th><th className="p-3">Division</th><th className="p-3">Description</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredCats.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">No categories in this filter yet.</td></tr>
              ) : (
                filteredCats.map((c) => {
                  const used = isCategoryReferenced(c);
                  return (
                    <tr key={c.id} className={c.status === 'Archived' ? 'opacity-60' : ''}>
                      <td className="p-3 font-bold">{c.name}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${c.kind === 'Income' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>
                          {c.kind}
                        </span>
                      </td>
                      <td className="p-3">{c.businessCategory}</td>
                      <td className="p-3 text-[var(--admin-text-muted)]">{c.description || '—'}</td>
                      <td className="p-3">{c.status}</td>
                      <td className="p-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCatId(c.id);
                              setCatName(c.name);
                              setCatKind(c.kind);
                              setCatScope(c.businessCategory);
                              setCatDesc(c.description || '');
                            }}
                            title="Edit"
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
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
                                onNotify?.('warning', `"${c.name}" is referenced by existing records — archived instead of deleting to preserve history.`);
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

  // =========================================================================
  // 4. CASH REGISTER (Opening/In/Out, Bank Deposit & Withdrawal Sync, Daily Closing Variance)
  // =========================================================================
  if (mode === 'cash') {
    const openingTotal = financeCashMovements
      .filter((m) => m.type === 'Opening Balance')
      .reduce((s, m) => s + Number(m.amount || 0), 0);
    const totalCashIn = financeCashMovements
      .filter((m) => m.type === 'Cash In' || m.type === 'Bank Withdrawal')
      .reduce((s, m) => s + Number(m.amount || 0), 0);
    const totalCashOut = financeCashMovements
      .filter((m) => m.type === 'Cash Out' || m.type === 'Bank Deposit')
      .reduce((s, m) => s + Number(m.amount || 0), 0);
    const cashBalance = openingTotal + totalCashIn - totalCashOut;

    const handleAddCashMove = (e: React.FormEvent) => {
      e.preventDefault();
      const amt = Math.max(0, Number(cashAmount) || 0);
      if (amt <= 0 && cashType !== 'Daily Closing') return;
      if ((cashType === 'Bank Deposit' || cashType === 'Bank Withdrawal') && !cashBankAccId && bankMfsAccounts.length > 0) {
        onNotify?.('error', 'Select the linked Bank / MFS account for deposit or withdrawal.');
        return;
      }

      const now = new Date().toISOString();
      const linkedBank = bankMfsAccounts.find((b) => b.id === cashBankAccId);
      const mv: FinanceCashMovement = {
        id: `CASH-${Date.now()}`,
        date: now.slice(0, 10),
        type: cashType,
        businessCategory: cashScope,
        amount: amt,
        bankAccountId: linkedBank?.id,
        counterparty: cashCounterparty.trim() || (linkedBank ? `${linkedBank.provider} (${maskAccountNumber(linkedBank.accountNumber)})` : undefined),
        notes: cashNotes.trim() || undefined,
        recordedBy: userName,
        createdAt: now,
      };
      onSaveFinanceCashMovements([mv, ...financeCashMovements]);

      if (linkedBank && amt > 0) {
        if (cashType === 'Bank Deposit') {
          const updated = bankMfsAccounts.map((a) =>
            a.id === linkedBank.id ? { ...a, balance: Number(a.balance || 0) + amt, updatedAt: now } : a
          );
          onSaveBankMfsAccounts(updated);
        } else if (cashType === 'Bank Withdrawal') {
          const updated = bankMfsAccounts.map((a) =>
            a.id === linkedBank.id ? { ...a, balance: Math.max(0, Number(a.balance || 0) - amt), updatedAt: now } : a
          );
          onSaveBankMfsAccounts(updated);
        }
      }

      setCashAmount('');
      setCashCounterparty('');
      setCashNotes('');
      onNotify?.('success', `${cashType} recorded${linkedBank ? ` & synced with ${linkedBank.provider}` : ''}.`);
    };

    const handleSaveDailyClosing = (e: React.FormEvent) => {
      e.preventDefault();
      const counted = Math.max(0, Number(physicalCountedInput) || 0);
      const variance = counted - cashBalance;
      const now = new Date().toISOString();
      const mv: FinanceCashMovement = {
        id: `CASH-CLOSE-${Date.now()}`,
        date: now.slice(0, 10),
        type: 'Daily Closing',
        businessCategory: 'All',
        amount: counted,
        notes: `Expected: ৳${cashBalance.toLocaleString()} | Counted: ৳${counted.toLocaleString()} | Variance: ${variance >= 0 ? '+' : '-'}৳${Math.abs(variance).toLocaleString()}${closingNote.trim() ? ` — ${closingNote.trim()}` : ''}`,
        recordedBy: userName,
        createdAt: now,
      };
      onSaveFinanceCashMovements([mv, ...financeCashMovements]);
      setClosingModalOpen(false);
      setPhysicalCountedInput('');
      setClosingNote('');
      onNotify?.('success', 'Daily Cash Closing variance saved.');
    };

    const countedVal = Number(physicalCountedInput || 0);
    const liveVariance = physicalCountedInput !== '' ? countedVal - cashBalance : 0;

    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Banknote className="w-5 h-5 text-emerald-500" />
              <span>{isBn ? 'ক্যাশ রেজিস্টার ও ক্যাশবুক' : 'Cash Register & Cashbook'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              Real-time cash drawer balance, bank deposits/withdrawals &amp; daily closing variance reconciliation
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setPhysicalCountedInput(String(cashBalance));
                setClosingModalOpen(true);
              }}
              className={`px-3.5 py-2 rounded-xl border cursor-pointer ${ACTIVE_TAB_CLS}`}
            >
              Daily Closing Variance
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">Opening Balance</div>
            <div className="text-xl font-black font-mono tabular-nums mt-1">৳{openingTotal.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">Current Cash Balance</div>
            <div className="text-xl font-black font-mono tabular-nums text-emerald-500 mt-1">৳{cashBalance.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">Total Cash In</div>
            <div className="text-xl font-black font-mono tabular-nums text-sky-500 mt-1">৳{totalCashIn.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[var(--admin-text-muted)]">Total Cash Out</div>
            <div className="text-xl font-black font-mono tabular-nums text-rose-500 mt-1">৳{totalCashOut.toLocaleString()}</div>
          </div>
        </div>

        <form onSubmit={handleAddCashMove} className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs">
          <select value={cashType} onChange={(e) => setCashType(e.target.value as FinanceCashMovement['type'])} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {['Opening Balance', 'Cash In', 'Cash Out', 'Bank Deposit', 'Bank Withdrawal', 'Daily Closing'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select value={cashScope} onChange={(e) => setCashScope(e.target.value as BusinessCategoryScope)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {(cashType === 'Bank Deposit' || cashType === 'Bank Withdrawal') && (
            <select value={cashBankAccId} onChange={(e) => setCashBankAccId(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <option value="">Select Bank / MFS *</option>
              {bankMfsAccounts.filter((a) => a.status === 'Active').map((a) => (
                <option key={a.id} value={a.id}>{a.provider} ({maskAccountNumber(a.accountNumber)})</option>
              ))}
            </select>
          )}
          <input type="number" min={0} placeholder="Amount (৳)" value={cashAmount} onChange={(e) => setCashAmount(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <input placeholder="Counterparty" value={cashCounterparty} onChange={(e) => setCashCounterparty(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <input placeholder="Notes" value={cashNotes} onChange={(e) => setCashNotes(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <button type="submit" className={`px-4 py-2 rounded-xl border cursor-pointer ${ACTIVE_TAB_CLS}`}>+ Record Cash</button>
        </form>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr><th className="p-3">Date</th><th className="p-3">Movement Type</th><th className="p-3">Division</th><th className="p-3">Counterparty / Notes</th><th className="p-3 text-right">Amount</th><th className="p-3">Recorded By</th></tr>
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
                    <td className="p-3 text-[var(--admin-text-muted)]">{m.counterparty ? `${m.counterparty} — ` : ''}{m.notes || '—'}</td>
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

        {/* Daily Closing Variance Modal */}
        {closingModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setClosingModalOpen(false)}>
            <form onSubmit={handleSaveDailyClosing} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex justify-between items-center border-b border-[var(--admin-border)] pb-2">
                <h3 className="font-bold text-sm">Daily Cash Closing &amp; Variance</h3>
                <button type="button" onClick={() => setClosingModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex justify-between font-mono">
                <span>Expected System Cash:</span>
                <strong className="text-emerald-500">৳{cashBalance.toLocaleString()}</strong>
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Physical Counted Cash (৳) *</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={physicalCountedInput}
                  onChange={(e) => setPhysicalCountedInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div className={`p-3 rounded-xl border font-mono flex justify-between ${liveVariance === 0 ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500' : 'border-amber-500/30 bg-amber-500/10 text-amber-500'}`}>
                <span>Variance (Counted − Expected):</span>
                <strong>{liveVariance >= 0 ? '+' : '-'}৳{Math.abs(liveVariance).toLocaleString()}</strong>
              </div>
              <input placeholder="Closing note (e.g. Short/Over explanation)" value={closingNote} onChange={(e) => setClosingNote(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setClosingModalOpen(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="submit" className={`px-4 py-2 rounded-xl border cursor-pointer ${ACTIVE_TAB_CLS}`}>Save Closing</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 5. BANK & MFS ACCOUNTS + QUICK DEPOSIT/WITHDRAW + STATEMENT + ATOMIC TRANSFER
  // =========================================================================
  if (mode === 'accounts') {
    const totalMfs = bankMfsAccounts.filter((a) => a.kind === 'MFS').reduce((s, a) => s + Number(a.balance || 0), 0);
    const totalBank = bankMfsAccounts.filter((a) => a.kind === 'Bank').reduce((s, a) => s + Number(a.balance || 0), 0);

    const handleSaveAccount = (e: React.FormEvent) => {
      e.preventDefault();
      if (!accTitle.trim() || !accNumber.trim()) return;
      const mappedKind: 'Bank' | 'MFS' = accTypeOption === 'Bank' ? 'Bank' : 'MFS';
      const rec: BankMfsAccount = {
        id: editingAccId || `acc-${Date.now()}`,
        kind: mappedKind,
        provider: accProvider,
        accountTitle: accTitle.trim(),
        accountNumber: accNumber.trim(),
        branchOrType: accBranch.trim() || `${accTypeOption} Account`,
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

    const handleQuickAdjustSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!quickAdjustModal) return;
      const amt = Math.max(0, Number(quickAdjustAmount) || 0);
      if (amt <= 0) return;
      const now = new Date().toISOString();
      const { account, direction } = quickAdjustModal;
      const nextBalance =
        direction === 'deposit'
          ? Number(account.balance || 0) + amt
          : Math.max(0, Number(account.balance || 0) - amt);

      onSaveBankMfsAccounts(
        bankMfsAccounts.map((a) => (a.id === account.id ? { ...a, balance: nextBalance, updatedAt: now } : a))
      );

      if (onSaveFinancialTransactions) {
        const tx: FinancialTransactionRecord = {
          id: `TX-ACC-${Date.now()}`,
          transactionCode: `FTX-${Date.now().toString().slice(-6)}`,
          type: direction === 'deposit' ? 'Income' : 'Expense',
          date: now.slice(0, 10),
          referenceNumber: quickAdjustRef.trim() || undefined,
          partyName: account.accountTitle,
          businessCategory: 'All',
          paymentMethod: account.provider,
          accountId: account.id,
          accountName: `${account.provider} (${maskAccountNumber(account.accountNumber)})`,
          amount: amt,
          fee: 0,
          netAmount: amt,
          status: 'Completed',
          notes: quickAdjustNote.trim() || `${direction === 'deposit' ? 'Quick Deposit' : 'Quick Withdrawal'}`,
          createdBy: userName,
          createdAt: now,
        };
        onSaveFinancialTransactions([tx, ...financialTransactions]);
      }

      setQuickAdjustModal(null);
      setQuickAdjustAmount('');
      setQuickAdjustRef('');
      setQuickAdjustNote('');
      onNotify?.('success', `${direction === 'deposit' ? 'Deposited' : 'Withdrew'} ৳${amt.toLocaleString()} ${direction === 'deposit' ? 'to' : 'from'} ${account.provider}.`);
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

    const statementLines = statementAccount
      ? [
          ...financialTransactions
            .filter((t) => t.accountId === statementAccount.id)
            .map((t) => ({
              id: t.id,
              date: t.date,
              ref: t.transactionCode,
              desc: `${t.type} · ${t.partyName}`,
              inAmt: ['Sales Payment', 'Income', 'COD Settlement'].includes(t.type) ? t.netAmount : 0,
              outAmt: ['Purchase Payment', 'Expense', 'Refund'].includes(t.type) ? t.netAmount : 0,
            })),
          ...financeAccountTransfers
            .filter((tr) => tr.fromAccountId === statementAccount.id || tr.toAccountId === statementAccount.id)
            .map((tr) => ({
              id: tr.id,
              date: tr.date,
              ref: tr.transferCode,
              desc: `Transfer: ${tr.fromAccountName} → ${tr.toAccountName}`,
              inAmt: tr.toAccountId === statementAccount.id ? tr.amount : 0,
              outAmt: tr.fromAccountId === statementAccount.id ? tr.amount + tr.fee : 0,
            })),
        ].sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0))
      : [];

    return (
      <div className="space-y-5">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Landmark className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'ব্যাংক ও এমএফএস অ্যাকাউন্টস' : 'Bank, MFS & Treasury Accounts'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              Account numbers are masked in UI cards; supports quick deposit/withdrawal, atomic transfers &amp; account statements
            </p>
          </div>
          {onExecuteFinanceTransfer && bankMfsAccounts.length >= 2 && (
            <button
              type="button"
              onClick={() => {
                setFromAccId(bankMfsAccounts[0]?.id || '');
                setToAccId(bankMfsAccounts[1]?.id || '');
                setTransferModalOpen(true);
              }}
              className={`px-4 py-2 rounded-xl border text-xs flex items-center gap-1.5 cursor-pointer ${ACTIVE_TAB_CLS}`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" /> Transfer Between Accounts
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">MFS &amp; Digital Wallets</div>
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
          <select
            value={accTypeOption}
            onChange={(e) => {
              const t = e.target.value as AccountTypeOption;
              setAccTypeOption(t);
              setAccProvider(ACCOUNT_TYPE_PROVIDERS[t][0]);
              setAccBranch(t === 'Bank' ? 'Main Branch' : `${t} Account`);
            }}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            {(['Bank', 'Cash', 'bKash', 'Nagad', 'Rocket', 'Upay', 'Gateway', 'Other'] as AccountTypeOption[]).map((t) => (
              <option key={t} value={t}>Type: {t}</option>
            ))}
          </select>
          <select value={accProvider} onChange={(e) => setAccProvider(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            {ACCOUNT_TYPE_PROVIDERS[accTypeOption].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <input required placeholder="Account Title *" value={accTitle} onChange={(e) => setAccTitle(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <input required placeholder="Account / Wallet No *" value={accNumber} onChange={(e) => setAccNumber(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <input placeholder="Branch / Wallet Type" value={accBranch} onChange={(e) => setAccBranch(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
          <input type="number" min={0} placeholder="Balance (৳)" value={accBalance} onChange={(e) => setAccBalance(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
          <select value={accStatus} onChange={(e) => setAccStatus(e.target.value as 'Active' | 'Inactive')} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <div className="flex gap-2">
            {editingAccId && (
              <button
                type="button"
                onClick={() => {
                  setEditingAccId(null);
                  setAccTitle('');
                  setAccNumber('');
                  setAccBalance('0');
                }}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button type="submit" className={`flex-1 px-4 py-2 rounded-xl border cursor-pointer ${ACTIVE_TAB_CLS}`}>
              {editingAccId ? 'Update' : '+ Save Account'}
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {bankMfsAccounts.map((acc) => (
            <div key={acc.id} className={`p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3 ${acc.status === 'Inactive' ? 'opacity-65' : ''}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <PaymentBrandIcon provider={acc.provider} kind={acc.kind} size="md" />
                  <div className="min-w-0">
                    <div className="font-bold truncate">{acc.provider} · {acc.accountTitle}</div>
                    <div className="font-mono text-[var(--admin-text-muted)]">{maskAccountNumber(acc.accountNumber)}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">{acc.branchOrType} · {acc.status}</div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono font-bold text-base text-emerald-500">৳{Number(acc.balance || 0).toLocaleString()}</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setQuickAdjustModal({ account: acc, direction: 'deposit' })}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowDownCircle className="w-3 h-3" /> Deposit
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickAdjustModal({ account: acc, direction: 'withdraw' })}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowUpCircle className="w-3 h-3" /> Withdraw
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatementAccount(acc)}
                    className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <BookOpen className="w-3 h-3" /> Statement
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      onSaveBankMfsAccounts(
                        bankMfsAccounts.map((x) =>
                          x.id === acc.id ? { ...x, status: x.status === 'Active' ? 'Inactive' : 'Active' } : x
                        )
                      )
                    }
                    className="px-2 py-1 rounded-lg border border-[var(--admin-border)] text-[10px] font-semibold cursor-pointer"
                  >
                    {acc.status === 'Active' ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAccId(acc.id);
                      setAccTypeOption(acc.kind === 'Bank' ? 'Bank' : (['bKash', 'Nagad', 'Rocket', 'Upay'].includes(acc.provider) ? acc.provider as AccountTypeOption : 'Other'));
                      setAccProvider(acc.provider);
                      setAccTitle(acc.accountTitle);
                      setAccNumber(acc.accountNumber);
                      setAccBranch(acc.branchOrType || '');
                      setAccBalance(String(acc.balance));
                      setAccStatus(acc.status);
                    }}
                    className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({
                        title: `Delete ${acc.provider}?`,
                        message: Number(acc.balance) > 0
                          ? `This account still has a balance of ৳${Number(acc.balance).toLocaleString()}. Are you sure you want to remove it?`
                          : `Delete ${acc.accountTitle}?`,
                        onConfirm: () => {
                          onSaveBankMfsAccounts(bankMfsAccounts.filter((x) => x.id !== acc.id));
                          setConfirmDelete(null);
                          onNotify?.('info', `${acc.accountTitle} deleted.`);
                        },
                      })
                    }
                    className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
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

        {/* Quick Deposit / Withdraw Modal */}
        {quickAdjustModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setQuickAdjustModal(null)}>
            <form onSubmit={handleQuickAdjustSubmit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex justify-between items-center border-b border-[var(--admin-border)] pb-2">
                <h3 className="font-bold text-sm">
                  {quickAdjustModal.direction === 'deposit' ? 'Quick Deposit' : 'Quick Withdrawal'} · {quickAdjustModal.account.provider} ({maskAccountNumber(quickAdjustModal.account.accountNumber)})
                </h3>
                <button type="button" onClick={() => setQuickAdjustModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <input required type="number" min={1} placeholder="Amount (৳) *" value={quickAdjustAmount} onChange={(e) => setQuickAdjustAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              <input placeholder="Reference #" value={quickAdjustRef} onChange={(e) => setQuickAdjustRef(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              <input placeholder="Notes" value={quickAdjustNote} onChange={(e) => setQuickAdjustNote(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setQuickAdjustModal(null)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="submit" className={`px-4 py-2 rounded-xl border cursor-pointer ${ACTIVE_TAB_CLS}`}>
                  {quickAdjustModal.direction === 'deposit' ? 'Confirm Deposit' : 'Confirm Withdrawal'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Account Statement Modal */}
        {statementAccount && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setStatementAccount(null)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex justify-between items-center border-b border-[var(--admin-border)] pb-2.5">
                <div>
                  <h3 className="font-bold text-sm">
                    Account Statement · {statementAccount.provider} ({maskAccountNumber(statementAccount.accountNumber)})
                  </h3>
                  <div className="text-[var(--admin-text-muted)]">Current Balance: ৳{Number(statementAccount.balance || 0).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      printHtmlViaIframe(
                        `Account Statement - ${statementAccount.provider}`,
                        `<h3>${statementAccount.provider} · ${statementAccount.accountTitle} (${maskAccountNumber(statementAccount.accountNumber)})</h3>
                        <p>Current Balance: ৳${Number(statementAccount.balance).toLocaleString()}</p>
                        <table><thead><tr><th>Date</th><th>Ref</th><th>Description</th><th class="right">In</th><th class="right">Out</th></tr></thead>
                        <tbody>${statementLines.map((l) => `<tr><td>${l.date}</td><td>${l.ref}</td><td>${l.desc}</td><td class="right">${l.inAmt > 0 ? `৳${l.inAmt.toLocaleString()}` : '—'}</td><td class="right">${l.outAmt > 0 ? `৳${l.outAmt.toLocaleString()}` : '—'}</td></tr>`).join('')}</tbody></table>`
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print
                  </button>
                  <button type="button" onClick={() => setStatementAccount(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
                </div>
              </div>
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                  <tr><th className="p-2.5">Date</th><th className="p-2.5">Ref</th><th className="p-2.5">Description</th><th className="p-2.5 text-right">In (+)</th><th className="p-2.5 text-right">Out (-)</th></tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {statementLines.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center text-[var(--admin-text-muted)]">No transactions recorded against this account yet.</td></tr>
                  ) : (
                    statementLines.map((l) => (
                      <tr key={l.id}>
                        <td className="p-2.5 font-mono">{l.date}</td>
                        <td className="p-2.5 font-mono font-bold text-[#831843]">{l.ref}</td>
                        <td className="p-2.5">{l.desc}</td>
                        <td className="p-2.5 text-right font-mono text-emerald-500">{l.inAmt > 0 ? `৳${l.inAmt.toLocaleString()}` : '—'}</td>
                        <td className="p-2.5 text-right font-mono text-rose-500">{l.outAmt > 0 ? `৳${l.outAmt.toLocaleString()}` : '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Atomic Transfer Modal */}
        {transferModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setTransferModalOpen(false)}>
            <form onSubmit={handleTransferSubmit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
                <h3 className="font-bold text-sm">Atomic Account-to-Account Transfer</h3>
                <button type="button" onClick={() => setTransferModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <select value={fromAccId} onChange={(e) => setFromAccId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>From: {a.provider} · {maskAccountNumber(a.accountNumber)} (৳{a.balance.toLocaleString()})</option>)}
              </select>
              <select value={toAccId} onChange={(e) => setToAccId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>To: {a.provider} · {maskAccountNumber(a.accountNumber)} (৳{a.balance.toLocaleString()})</option>)}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" required min={1} placeholder="Amount (৳) *" value={transferAmt} onChange={(e) => setTransferAmt(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
                <input type="number" min={0} placeholder="Transfer Fee (৳)" value={transferFee} onChange={(e) => setTransferFee(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <input placeholder="Reference No" value={transferRef} onChange={(e) => setTransferRef(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              <input placeholder="Notes" value={transferNotes} onChange={(e) => setTransferNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setTransferModalOpen(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="submit" disabled={transferBusy} className={`px-4 py-2 rounded-xl border cursor-pointer disabled:opacity-50 ${ACTIVE_TAB_CLS}`}>
                  {transferBusy ? 'Transferring...' : 'Execute Transfer'}
                </button>
              </div>
            </form>
          </div>
        )}

        {confirmDelete && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setConfirmDelete(null)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <h3 className="font-bold text-sm">{confirmDelete.title}</h3>
              <p className="text-[var(--admin-text-muted)]">{confirmDelete.message}</p>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setConfirmDelete(null)} className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="button" onClick={confirmDelete.onConfirm} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white keep-white font-bold cursor-pointer">Delete</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 6. GENERAL LEDGER & AUDIT TRAIL (Running Balance, Filters, Print/CSV)
  // =========================================================================
  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'জেনারেল লেজার ও অডিট ট্রেইল' : 'General Ledger & Audit Trail'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            Running balance across posted Journal Entries and Financial Transactions
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => setLedgerTab('ledger')}
            className={`px-3 py-2 rounded-xl border cursor-pointer ${ledgerTab === 'ledger' ? ACTIVE_TAB_CLS : INACTIVE_TAB_CLS}`}
          >
            General Ledger ({ledgerRowsWithRunning.rows.length})
          </button>
          <button
            type="button"
            onClick={() => setLedgerTab('audit')}
            className={`px-3 py-2 rounded-xl border cursor-pointer ${ledgerTab === 'audit' ? ACTIVE_TAB_CLS : INACTIVE_TAB_CLS}`}
          >
            Audit Trail ({combinedAuditLogs.length})
          </button>
        </div>
      </div>

      {ledgerTab === 'ledger' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[var(--admin-text-muted)]">Opening Balance</div>
              <div className="text-xl font-black font-mono tabular-nums mt-1">৳{ledgerRowsWithRunning.opening.toLocaleString()}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[var(--admin-text-muted)]">Total Debit</div>
              <div className="text-xl font-black font-mono tabular-nums text-rose-500 mt-1">৳{ledgerRowsWithRunning.totalDebit.toLocaleString()}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[var(--admin-text-muted)]">Total Credit</div>
              <div className="text-xl font-black font-mono tabular-nums text-emerald-500 mt-1">৳{ledgerRowsWithRunning.totalCredit.toLocaleString()}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[var(--admin-text-muted)]">Closing Balance</div>
              <div className={`text-xl font-black font-mono tabular-nums mt-1 ${ledgerRowsWithRunning.closing >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                ৳{ledgerRowsWithRunning.closing.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] p-3.5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap gap-2">
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ref, account, narration..."
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
              <input
                value={ledgerAccountFilter}
                onChange={(e) => setLedgerAccountFilter(e.target.value)}
                placeholder="Filter account..."
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
              <select
                value={ledgerTypeFilter}
                onChange={(e) => setLedgerTypeFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="All">All Types</option>
                {['Manual', 'Sales Payment', 'Purchase Payment', 'Income', 'Expense', 'Refund', 'Order', 'Settlement', 'Tax', 'Adjustment'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <input type="date" value={ledgerFrom} onChange={(e) => setLedgerFrom(e.target.value)} className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              <input type="date" value={ledgerTo} onChange={(e) => setLedgerTo(e.target.value)} className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  exportRowsToCsv(
                    'alvina-general-ledger.csv',
                    ['Date', 'Ref', 'Type', 'Account', 'Description', 'Debit', 'Credit', 'Running Balance'],
                    ledgerRowsWithRunning.rows.map((r) => [r.date, r.ref, r.type, r.account, r.description, r.debit, r.credit, r.runningBalance])
                  )
                }
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  printHtmlViaIframe(
                    'General Ledger Statement',
                    `<h3>General Ledger</h3>
                    <p>Total Debit: ৳${ledgerRowsWithRunning.totalDebit.toLocaleString()} | Total Credit: ৳${ledgerRowsWithRunning.totalCredit.toLocaleString()} | Closing: ৳${ledgerRowsWithRunning.closing.toLocaleString()}</p>
                    <table><thead><tr><th>Date</th><th>Ref</th><th>Account</th><th>Description</th><th class="right">Debit</th><th class="right">Credit</th><th class="right">Balance</th></tr></thead>
                    <tbody>${ledgerRowsWithRunning.rows.slice(0, 200).map((l) => `<tr><td>${l.date}</td><td>${l.ref}</td><td>${l.account}</td><td>${l.description}</td><td class="right">${l.debit > 0 ? `৳${l.debit.toLocaleString()}` : '—'}</td><td class="right">${l.credit > 0 ? `৳${l.credit.toLocaleString()}` : '—'}</td><td class="right">৳${l.runningBalance.toLocaleString()}</td></tr>`).join('')}</tbody></table>`
                  )
                }
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Ref</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Account</th>
                    <th className="p-3">Description</th>
                    <th className="p-3 text-right">Debit</th>
                    <th className="p-3 text-right">Credit</th>
                    <th className="p-3 text-right">Running Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {ledgerRowsWithRunning.rows.length === 0 ? (
                    <tr><td colSpan={8} className="p-8 text-center text-[var(--admin-text-muted)]">No posted ledger lines match the selected filters.</td></tr>
                  ) : (
                    ledgerRowsWithRunning.rows.slice(0, 200).map((l) => (
                      <tr key={l.id}>
                        <td className="p-3 font-mono">{l.date}</td>
                        <td className="p-3 font-mono font-bold text-[#831843]">{l.ref}</td>
                        <td className="p-3">{l.type}</td>
                        <td className="p-3 font-semibold">{l.account}</td>
                        <td className="p-3 text-[var(--admin-text-muted)]">{l.description}</td>
                        <td className="p-3 text-right font-mono text-rose-500">{l.debit > 0 ? `৳${l.debit.toLocaleString()}` : '—'}</td>
                        <td className="p-3 text-right font-mono text-emerald-500">{l.credit > 0 ? `৳${l.credit.toLocaleString()}` : '—'}</td>
                        <td className="p-3 text-right font-mono font-bold">৳{l.runningBalance.toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] divide-y divide-[var(--admin-border)] text-xs">
          {combinedAuditLogs.length === 0 ? (
            <div className="p-8 text-center text-[var(--admin-text-muted)] flex flex-col items-center gap-2">
              <ShieldAlert className="w-5 h-5" />
              <span>No audit trail entries logged yet.</span>
            </div>
          ) : (
            combinedAuditLogs.slice(0, 80).map((log) => (
              <div key={log.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--admin-surface-alt)] font-bold text-[10px] mr-2">{log.action}</span>
                  <span className="font-mono text-[10px] text-[#831843] mr-2">{log.entity}</span>
                  <span className="font-semibold">{log.details}</span>
                </div>
                <div className="text-[10px] font-mono text-[var(--admin-text-muted)] shrink-0">
                  {log.user} ({log.role}) · {new Date(log.timestamp).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
