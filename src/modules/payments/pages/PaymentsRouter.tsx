/**
 * ALVINA ERP - PAYMENTS & ACCOUNTS MODULE ROUTER (§14)
 * Handles Financial Dashboard with accurate live totals, Bank & MFS Accounts CRUD
 * (bKash, Nagad, Rocket, Upay, Banks with provider icons), Digital Payment Verification,
 * COD Settlements, Bank Reconciliation, Cashbook, Expenses, and Financial Audit Logs.
 */

import React, { useMemo, useState } from 'react';
import { ReportsAccountingView } from '../../../views/ReportsAccountingView';
import { CodSettlementView } from '../../../views/CodSettlementView';
import { PaymentBrandIcon } from '../../../components/ProviderBadge';
import { auditService } from '../../../services/audit/auditService';
import { FinanceChartOfAccountsView } from '../components/FinanceChartOfAccountsView';
import { FinanceJournalEntriesView } from '../components/FinanceJournalEntriesView';
import { FinanceTaxView } from '../components/FinanceTaxView';
import { FinanceBudgetView } from '../components/FinanceBudgetView';
import {
  Order,
  ExpenseRecord,
  ReconciliationRecord,
  CodSettlement,
  SystemConfig,
  BankMfsAccount,
  PurchaseOrder,
  Supplier,
  ReturnRefund,
  FinanceAccountRecord,
  FinanceJournalEntry,
  FinanceTaxRule,
  FinanceTaxRecord,
  FinanceBudgetPlan,
} from '../../../types';
import {
  CreditCard,
  ScrollText,
  Landmark,
  Wallet,
  Plus,
  Edit3,
  Trash2,
  TrendingUp,
  TrendingDown,
  Scale,
} from 'lucide-react';

interface PaymentsRouterProps {
  pageId: string;
  orders: Order[];
  expenses: ExpenseRecord[];
  reconciliations: ReconciliationRecord[];
  settlements?: CodSettlement[];
  bankMfsAccounts?: BankMfsAccount[];
  onSaveBankMfsAccounts?: (next: BankMfsAccount[]) => void;
  purchases?: PurchaseOrder[];
  suppliers?: Supplier[];
  returns?: ReturnRefund[];
  chartOfAccounts?: FinanceAccountRecord[];
  journalEntries?: FinanceJournalEntry[];
  taxRules?: FinanceTaxRule[];
  taxRecords?: FinanceTaxRecord[];
  financeBudgets?: FinanceBudgetPlan[];
  onSaveChartOfAccounts?: (next: FinanceAccountRecord[]) => void;
  onSaveJournalEntries?: (next: FinanceJournalEntry[]) => void;
  onSaveTaxRules?: (next: FinanceTaxRule[]) => void;
  onSaveTaxRecords?: (next: FinanceTaxRecord[]) => void;
  onSaveFinanceBudgets?: (next: FinanceBudgetPlan[]) => void;
  config: SystemConfig;
  onSaveConfig?: (cfg: SystemConfig) => void;
  userName?: string;
  onSaveExpense: (exp: ExpenseRecord) => void;
  onSaveReconciliation: (rec: ReconciliationRecord) => void;
  onSaveSettlement?: (st: CodSettlement) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
  lang?: 'en' | 'bn';
}

interface PaymentVerificationRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  method: string;
  amount: number;
  trxId: string;
  timestamp: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  verifiedBy?: string;
}

const VERIF_STORAGE_KEY = 'alvina_payment_verifications_v1';

const MFS_PROVIDERS = ['bKash', 'Nagad', 'Rocket', 'Upay'];
const BANK_PROVIDERS = ['City Bank', 'BRAC Bank', 'Dutch-Bangla Bank (DBBL)', 'Islami Bank', 'Eastern Bank'];

export const PaymentsRouter: React.FC<PaymentsRouterProps> = ({
  pageId,
  orders,
  expenses,
  reconciliations,
  settlements = [],
  bankMfsAccounts = [],
  onSaveBankMfsAccounts,
  purchases = [],
  returns = [],
  chartOfAccounts = [],
  journalEntries = [],
  taxRules = [],
  taxRecords = [],
  financeBudgets = [],
  onSaveChartOfAccounts,
  onSaveJournalEntries,
  onSaveTaxRules,
  onSaveTaxRecords,
  onSaveFinanceBudgets,
  config,
  onSaveConfig,
  userName = 'Admin',
  onSaveExpense,
  onSaveReconciliation,
  onSaveSettlement,
  onNotify,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAt), [orders]);

  // Bank & MFS Accounts Form State (§14)
  const [editingAccId, setEditingAccId] = useState<string | null>(null);
  const [accKind, setAccKind] = useState<'MFS' | 'Bank'>('MFS');
  const [accProvider, setAccProvider] = useState('bKash');
  const [accTitle, setAccTitle] = useState('');
  const [accNumber, setAccNumber] = useState('');
  const [accBranch, setAccBranch] = useState('Merchant Wallet');
  const [accBalance, setAccBalance] = useState('0');
  const [accStatus, setAccStatus] = useState<'Active' | 'Inactive'>('Active');

  const [statusMap, setStatusMap] = useState<
    Record<string, { status: 'Pending' | 'Approved' | 'Rejected'; verifiedBy?: string }>
  >(() => {
    try {
      const saved = localStorage.getItem(VERIF_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const verifications = useMemo<PaymentVerificationRecord[]>(() => {
    return activeOrders
      .filter(
        (o) =>
          o.paymentMethod === 'bKash' ||
          o.paymentMethod === 'Nagad' ||
          o.paymentMethod === 'Bank Transfer'
      )
      .slice(0, 40)
      .map((o) => {
        const key = `PV-ORD-${o.id}`;
        const saved = statusMap[key];
        return {
          id: key,
          orderNumber: o.orderNumber || o.invoiceNo || `ALV-${o.id}`,
          customerName: `${o.customer} (${o.phone})`,
          method: o.paymentMethod,
          amount: o.advance && o.advance > 0 ? o.advance : o.total,
          trxId: o.shippingNote?.match(/Trx[:\s-]*([A-Z0-9]+)/i)?.[1] || `TRX-${String(o.id).slice(-6)}`,
          timestamp: o.date,
          status: saved?.status || (o.status === 'Delivered' ? 'Approved' : 'Pending'),
          verifiedBy: saved?.verifiedBy || (o.status === 'Delivered' ? 'Auto Settled' : undefined),
        };
      });
  }, [activeOrders, statusMap]);

  const handleVerify = (id: string, status: 'Approved' | 'Rejected') => {
    const next = {
      ...statusMap,
      [id]: { status, verifiedBy: isBn ? 'অ্যাডমিন ডেস্ক' : 'Admin Desk' },
    };
    setStatusMap(next);
    try {
      localStorage.setItem(VERIF_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  // §14 Bank & MFS Accounts Management CRUD
  if (pageId === 'bank_settlement_accounts') {
    const totalMfsBalance = bankMfsAccounts
      .filter((a) => a.kind === 'MFS')
      .reduce((s, a) => s + Number(a.balance || 0), 0);
    const totalBankBalance = bankMfsAccounts
      .filter((a) => a.kind === 'Bank')
      .reduce((s, a) => s + Number(a.balance || 0), 0);

    const handleSaveAccount = (e: React.FormEvent) => {
      e.preventDefault();
      if (!accTitle.trim() || !accNumber.trim() || !onSaveBankMfsAccounts) return;
      const rec: BankMfsAccount = {
        id: editingAccId || `acc-${Date.now()}`,
        kind: accKind,
        provider: accProvider,
        accountTitle: accTitle.trim(),
        accountNumber: accNumber.trim(),
        branchOrType: accBranch.trim() || (accKind === 'MFS' ? 'Merchant Account' : 'Main Branch'),
        balance: Math.max(0, Number(accBalance) || 0),
        status: accStatus,
        updatedAt: new Date().toISOString(),
      };
      const next = editingAccId
        ? bankMfsAccounts.map((a) => (a.id === editingAccId ? rec : a))
        : [rec, ...bankMfsAccounts];
      onSaveBankMfsAccounts(next);
      setEditingAccId(null);
      setAccTitle('');
      setAccNumber('');
      setAccBalance('0');
      onNotify?.('success', isBn ? 'ব্যাংক / এমএফএস অ্যাকাউন্ট সেভ হয়েছে' : `${accProvider} account saved.`);
    };

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Landmark className="w-5 h-5 text-[#60A5FA]" />
              <span>{isBn ? 'ব্যাংক ও এমএফএস অ্যাকাউন্টস (bKash, Nagad, Rocket, Upay, Bank)' : 'Bank & MFS Settlement Accounts'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'বিকাশ, নগদ, রকেট, উপায় ও ব্যাংক অ্যাকাউন্ট যোগ, এডিট, মুছুন এবং ব্যালেন্স সমন্বয় করুন'
                : 'Add, edit, or delete bKash, Nagad, Rocket, Upay, and Bank accounts synced with live balances'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {['bKash', 'Nagad', 'Rocket', 'Upay', 'Bank'].map((p) => (
              <PaymentBrandIcon key={p} provider={p} size="sm" />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'মোট এমএফএস ব্যালেন্স' : 'Total MFS Wallets'}</div>
            <div className="text-2xl font-black text-emerald-400 font-mono mt-1 tabular-nums">৳{totalMfsBalance.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'মোট ব্যাংক ব্যালেন্স' : 'Total Bank Accounts'}</div>
            <div className="text-2xl font-black text-[#60A5FA] font-mono mt-1 tabular-nums">৳{totalBankBalance.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'সম্মিলিত লিকুইড ব্যালেন্স' : 'Combined Treasury Balance'}</div>
            <div className="text-2xl font-black text-[var(--admin-text)] font-mono mt-1 tabular-nums">
              ৳{(totalMfsBalance + totalBankBalance).toLocaleString()}
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveAccount} className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
          <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#60A5FA]" />
            <span>
              {editingAccId
                ? (isBn ? 'অ্যাকাউন্ট এডিট করুন' : 'Edit Bank / MFS Account')
                : (isBn ? 'নতুন ব্যাংক বা এমএফএস অ্যাকাউন্ট যোগ করুন' : 'Add Bank / MFS Account')}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={accKind}
              onChange={(e) => {
                const k = e.target.value as 'MFS' | 'Bank';
                setAccKind(k);
                setAccProvider(k === 'MFS' ? 'bKash' : 'City Bank');
                setAccBranch(k === 'MFS' ? 'Merchant Wallet' : 'Gulshan Branch');
              }}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            >
              <option value="MFS">MFS (bKash / Nagad / Rocket / Upay)</option>
              <option value="Bank">Bank Account</option>
            </select>
            <select
              value={accProvider}
              onChange={(e) => setAccProvider(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            >
              {(accKind === 'MFS' ? MFS_PROVIDERS : BANK_PROVIDERS).map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <input
              required
              value={accTitle}
              onChange={(e) => setAccTitle(e.target.value)}
              placeholder={isBn ? 'অ্যাকাউন্ট নাম *' : 'Account Title *'}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            />
            <input
              required
              value={accNumber}
              onChange={(e) => setAccNumber(e.target.value)}
              placeholder={isBn ? 'অ্যাকাউন্ট / মোবাইল নম্বর *' : 'Account / Wallet Number *'}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
            />
            <input
              value={accBranch}
              onChange={(e) => setAccBranch(e.target.value)}
              placeholder={isBn ? 'ব্রাঞ্চ বা অ্যাকাউন্ট ধরন' : 'Branch / Wallet Type'}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            />
            <input
              type="number"
              min={0}
              value={accBalance}
              onChange={(e) => setAccBalance(e.target.value)}
              placeholder={isBn ? 'বর্তমান ব্যালেন্স (৳)' : 'Balance (৳)'}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
            />
            <select
              value={accStatus}
              onChange={(e) => setAccStatus(e.target.value as 'Active' | 'Inactive')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            >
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
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
              )}
              <button type="submit" className="flex-1 px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">
                {editingAccId ? (isBn ? 'আপডেট' : 'Update') : (isBn ? '+ সেভ করুন' : '+ Save Account')}
              </button>
            </div>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bankMfsAccounts.map((acc) => (
            <div key={acc.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3 min-w-0">
                <PaymentBrandIcon provider={acc.provider} kind={acc.kind} size="md" />
                <div className="min-w-0">
                  <div className="font-bold text-[var(--admin-text)] truncate">{acc.provider} · {acc.accountTitle}</div>
                  <div className="font-mono text-[var(--admin-text-muted)]">{acc.accountNumber}</div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">{acc.branchOrType} · {acc.status}</div>
                </div>
              </div>
              <div className="text-right shrink-0 space-y-1.5">
                <div className="font-mono font-black text-sm text-emerald-400 tabular-nums">
                  ৳{Number(acc.balance || 0).toLocaleString()}
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAccId(acc.id);
                      setAccKind(acc.kind);
                      setAccProvider(acc.provider);
                      setAccTitle(acc.accountTitle);
                      setAccNumber(acc.accountNumber);
                      setAccBranch(acc.branchOrType || '');
                      setAccBalance(String(acc.balance));
                      setAccStatus(acc.status);
                    }}
                    className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:text-[#60A5FA] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveBankMfsAccounts?.(bankMfsAccounts.filter((x) => x.id !== acc.id))}
                    className="p-1.5 rounded-lg bg-[var(--admin-surface)] text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // §14 Financial / Payment Dashboard with Accurate Totals
  if (pageId === 'financial_dashboard') {
    const validSalesOrders = activeOrders.filter(
      (o) => o.status !== 'Delivery Cancel' && o.status !== 'Cancelled' && o.status !== 'Return' && o.status !== 'Returned'
    );
    const grossBilled = validSalesOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const collectedAdvancePaid = validSalesOrders.reduce(
      (s, o) => s + Number(o.paymentMethod === 'Paid' ? o.total : o.advance || 0),
      0
    );
    const deliveredRevenue = activeOrders
      .filter((o) => o.status === 'Delivered')
      .reduce((s, o) => s + Number(o.total || 0), 0);
    const pendingCodDue = validSalesOrders
      .filter((o) => o.status !== 'Delivered')
      .reduce((s, o) => s + Number(o.due ?? Math.max(0, o.total - (o.advance || 0))), 0);
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const treasuryTotal = bankMfsAccounts.reduce((s, a) => s + Number(a.balance || 0), 0);
    const netPosition = deliveredRevenue - totalExpenses;

    const methodBreakdown = ['Cash on Delivery', 'bKash', 'Nagad', 'Bank Transfer', 'Paid'].map((m) => {
      const matched = validSalesOrders.filter((o) => o.paymentMethod === m);
      return {
        method: m,
        count: matched.length,
        total: matched.reduce((s, o) => s + Number(o.total || 0), 0),
      };
    });

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[#60A5FA]" />
              <span>{isBn ? 'পেমেন্ট ও ফাইন্যান্স ড্যাশবোর্ড' : 'Payment & Financial Operations Dashboard'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'সকল অর্ডার, অগ্রিম পেমেন্ট, সিওডি পাওনা, ব্যয় ও ব্যাংক/এমএফএস ব্যালেন্সের সঠিক হিসাব'
                : 'Reconciled live totals across billed orders, advance collections, COD receivables, expenses, and MFS/Bank wallets'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('bank_settlement_accounts')}
              className="px-3 py-1.5 rounded-xl bg-[#2563EB] text-white keep-white text-xs font-bold cursor-pointer"
            >
              {isBn ? 'অ্যাকাউন্টস' : 'Accounts'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('payment_verification')}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
            >
              {isBn ? 'মেথড ও যাচাই' : 'Methods'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('chart_of_accounts')}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
            >
              {isBn ? 'চার্ট অব অ্যাকাউন্টস' : 'Chart of Accounts'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('journal_entries')}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
            >
              {isBn ? 'জার্নাল' : 'Journal Entries'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isBn ? 'মোট বৈধ অর্ডার বিল' : 'Gross Active Billed'}</span>
            </div>
            <div className="text-2xl font-black text-[var(--admin-text)] font-mono mt-1 tabular-nums">
              ৳{grossBilled.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
              {validSalesOrders.length} {isBn ? 'টি সক্রিয় অর্ডার' : 'valid orders'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'ডেলিভার্ড রাজস্ব ও অগ্রিম আদায়' : 'Delivered Revenue / Collected'}</div>
            <div className="text-2xl font-black text-emerald-400 font-mono mt-1 tabular-nums">
              ৳{deliveredRevenue.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 font-mono">
              {isBn ? 'অগ্রিম/পেইড:' : 'Upfront Paid:'} ৳{collectedAdvancePaid.toLocaleString()}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'বকেয়া সিওডি প্রাপ্য' : 'Pending COD Receivables'}</div>
            <div className="text-2xl font-black text-amber-400 font-mono mt-1 tabular-nums">
              ৳{pendingCodDue.toLocaleString()}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)] flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
              <span>{isBn ? 'মোট ব্যবসায়িক খরচ' : 'Recorded Expenses'}</span>
            </div>
            <div className="text-2xl font-black text-rose-400 font-mono mt-1 tabular-nums">
              ৳{totalExpenses.toLocaleString()}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)] flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-[#60A5FA]" />
              <span>{isBn ? 'নিট আয় (ডেলিভার্ড - খরচ)' : 'Net Cash Position (Delv - Exp)'}</span>
            </div>
            <div className={`text-2xl font-black font-mono mt-1 tabular-nums ${netPosition >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              ৳{netPosition.toLocaleString()}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'ব্যাংক ও এমএফএস ব্যালেন্স' : 'Bank & MFS Wallet Total'}</div>
            <div className="text-2xl font-black text-[#60A5FA] font-mono mt-1 tabular-nums">
              ৳{treasuryTotal.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
              {bankMfsAccounts.length} {isBn ? 'টি সংযুক্ত অ্যাকাউন্ট' : 'linked accounts'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
            <h4 className="font-bold text-sm text-[var(--admin-text)]">
              {isBn ? 'পেমেন্ট মাধ্যম অনুযায়ী সংগ্রহ' : 'Collections by Payment Method'}
            </h4>
            <div className="space-y-2 text-xs">
              {methodBreakdown.map((m) => (
                <div key={m.method} className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <PaymentBrandIcon provider={m.method} size="sm" />
                    <div>
                      <div className="font-bold text-[var(--admin-text)]">{m.method}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">{m.count} {isBn ? 'টি অর্ডার' : 'orders'}</div>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-[#60A5FA] tabular-nums">৳{m.total.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[var(--admin-text)]">
                {isBn ? 'সংযুক্ত ব্যাংক ও এমএফএস ওয়ালেট' : 'Active Bank & MFS Accounts'}
              </h4>
              <button
                type="button"
                onClick={() => onNavigate('bank_settlement_accounts')}
                className="text-xs font-bold text-[#60A5FA] cursor-pointer"
              >
                {isBn ? 'ম্যানেজ করুন →' : 'Manage →'}
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {bankMfsAccounts.map((acc) => (
                <div key={acc.id} className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <PaymentBrandIcon provider={acc.provider} kind={acc.kind} size="sm" />
                    <div>
                      <div className="font-bold text-[var(--admin-text)]">{acc.provider} · {acc.accountTitle}</div>
                      <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{acc.accountNumber}</div>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-emerald-400 tabular-nums">৳{Number(acc.balance || 0).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (pageId === 'cod_settlements_pay') {
    return (
      <CodSettlementView
        settlements={settlements}
        orders={activeOrders}
        onSaveSettlement={onSaveSettlement || (() => {})}
        lang={lang}
      />
    );
  }

  if (pageId === 'financial_audit_logs') {
    const finLogs = auditService
      .getLogs()
      .filter((l) => ['order', 'system', 'settings'].includes(l.entityType));

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ScrollText className="w-5 h-5 text-[#60A5FA]" />
            <span>{isBn ? 'আর্থিক অডিট ও লেনদেন লগ' : 'Financial Audit & Ledger Trail'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'অর্ডার, পেমেন্ট ও রিফান্ড সংক্রান্ত সকল আর্থিক পরিবর্তনের অপরিবর্তনীয় রেকর্ড'
              : 'Immutable financial and order settlement trail logged across admin transactions'}
          </p>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="divide-y divide-[var(--admin-border)]">
            {finLogs.length === 0 ? (
              <div className="p-10 text-center text-xs text-[var(--admin-text-muted)]">
                {isBn ? 'কোনো আর্থিক অডিট লগ পাওয়া যায়নি' : 'No financial audit entries logged yet.'}
              </div>
            ) : (
              finLogs.slice(0, 50).map((log) => (
                <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-[var(--admin-soft-bg)]">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-surface)] text-[var(--admin-soft-text)]">
                        {log.action}
                      </span>
                      <span className="font-bold text-[var(--admin-text)]">
                        {log.entityType} #{log.entityId}
                      </span>
                    </div>
                    <p className="text-[var(--admin-text)] mt-1">{log.details}</p>
                  </div>
                  <div className="text-right text-[11px] font-mono text-[var(--admin-text-muted)]">
                    <div>{log.changedBy?.userName || 'System'} ({log.changedBy?.role || 'Admin'})</div>
                    <div>{new Date(log.timestamp).toLocaleString()}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (pageId === 'payment_verification') {
    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-400" />
            <span>{isBn ? 'ডিজিটাল পেমেন্ট ভেরিফিকেশন' : 'Digital Payment Verification (bKash, Nagad, Bank)'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'কাস্টমারের দেওয়া ট্রানজেকশন আইডি (TrxID) মার্চেন্ট স্টেটমেন্টের সাথে মিলিয়ে কনফার্ম করুন'
              : 'Verify live order Transaction IDs against merchant wallet and bank statements'}
          </p>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[var(--admin-soft-text)]">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="p-3.5">{isBn ? 'অর্ডার নং' : 'Order Ref'}</th>
                  <th className="p-3.5">{isBn ? 'কাস্টমার' : 'Customer'}</th>
                  <th className="p-3.5">{isBn ? 'পদ্ধতি' : 'Method'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'পরিমাণ' : 'Amount'}</th>
                  <th className="p-3.5">{isBn ? 'TrxID' : 'TrxID / Reference'}</th>
                  <th className="p-3.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {verifications.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো ডিজিটাল পেমেন্ট অর্ডার নেই।' : 'No bKash, Nagad, or Bank Transfer orders recorded yet.'}
                    </td>
                  </tr>
                ) : (
                  verifications.map((v) => (
                    <tr key={v.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                      <td className="p-3.5 font-mono font-bold text-[var(--admin-text)]">{v.orderNumber}</td>
                      <td className="p-3.5">{v.customerName}</td>
                      <td className="p-3.5">
                        <span className="inline-flex items-center gap-1.5">
                          <PaymentBrandIcon provider={v.method} size="sm" />
                          <span className="font-semibold text-[var(--admin-text)]">{v.method}</span>
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-emerald-400 tabular-nums">
                        ৳{v.amount.toLocaleString()}
                      </td>
                      <td className="p-3.5 font-mono text-xs text-sky-400 font-bold">{v.trxId}</td>
                      <td className="p-3.5">
                        {v.status === 'Approved' ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                            {isBn ? 'অনুমোদিত' : 'Verified'}
                          </span>
                        ) : v.status === 'Rejected' ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400">
                            {isBn ? 'বাতিল' : 'Rejected'}
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400">
                            {isBn ? 'পেন্ডিং যাচাই' : 'Pending Review'}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        {v.status === 'Pending' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleVerify(v.id, 'Approved')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs cursor-pointer"
                            >
                              {isBn ? 'এপ্রুভ' : 'Approve'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVerify(v.id, 'Rejected')}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-400 hover:text-white text-xs cursor-pointer"
                            >
                              {isBn ? 'বাতিল' : 'Reject'}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[var(--admin-text-muted)]">{v.verifiedBy}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (pageId === 'chart_of_accounts') {
    return (
      <FinanceChartOfAccountsView
        accounts={chartOfAccounts}
        onSaveAccounts={onSaveChartOfAccounts || (() => {})}
        journalEntries={journalEntries}
        bankMfsAccounts={bankMfsAccounts}
        orders={activeOrders}
        expenses={expenses}
        purchases={purchases}
        returns={returns}
        onNavigate={onNavigate}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  if (pageId === 'journal_entries') {
    return (
      <FinanceJournalEntriesView
        entries={journalEntries}
        onSaveEntries={onSaveJournalEntries || (() => {})}
        accounts={chartOfAccounts}
        userName={userName}
        onNavigate={onNavigate}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  if (pageId === 'tax_management') {
    return (
      <FinanceTaxView
        config={config}
        onSaveConfig={onSaveConfig}
        taxRules={taxRules}
        onSaveTaxRules={onSaveTaxRules || (() => {})}
        taxRecords={taxRecords}
        onSaveTaxRecords={onSaveTaxRecords || (() => {})}
        orders={activeOrders}
        expenses={expenses}
        purchases={purchases}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  if (pageId === 'finance_budget') {
    return (
      <FinanceBudgetView
        budgets={financeBudgets}
        onSaveBudgets={onSaveFinanceBudgets || (() => {})}
        expenses={expenses}
        orders={activeOrders}
        onNavigate={onNavigate}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  let initialTab: 'reports' | 'accounting' | 'expenses' | 'reconciliation' = 'reports';
  if (
    pageId === 'transactions' ||
    pageId === 'accounts_cashbook' ||
    pageId === 'customer_vendor_dues' ||
    pageId === 'income_entries' ||
    pageId === 'receipts'
  ) {
    initialTab = 'accounting';
  } else if (
    pageId === 'expense_entries' ||
    pageId === 'expense_categories' ||
    pageId === 'supplier_payments' ||
    pageId === 'expenses'
  ) {
    initialTab = 'expenses';
  } else if (
    pageId === 'reconciliation' ||
    pageId === 'payouts_transfers' ||
    pageId === 'refunds' ||
    pageId === 'disputes_chargebacks' ||
    pageId === 'failed_payments'
  ) {
    initialTab = 'reconciliation';
  }

  return (
    <ReportsAccountingView
      orders={activeOrders}
      expenses={expenses}
      reconciliations={reconciliations}
      config={config}
      onSaveExpense={onSaveExpense}
      onSaveReconciliation={onSaveReconciliation}
      initialTab={initialTab}
      lang={lang}
    />
  );
};
