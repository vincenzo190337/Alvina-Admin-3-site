import React, { useMemo, useState } from 'react';
import {
  BankMfsAccount,
  BeautyBooking,
  BusinessCategoryScope,
  CodSettlement,
  ExpenseRecord,
  FinanceAccountTransfer,
  FinanceIncomeRecord,
  FinancialTransactionRecord,
  FinancialTransactionType,
  Order,
  Product,
  ReturnRefund,
} from '../../../types';
import {
  BUSINESS_CATEGORY_SCOPES,
  classifyProductDivision,
  DateFilterPreset,
  exportRowsToCsv,
  exportRowsToExcel,
  matchesDatePreset,
} from '../../../utils/businessCategory';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  Plus,
  Printer,
  RotateCcw,
  ScrollText,
  Search,
  X,
} from 'lucide-react';

interface FinanceTransactionsViewProps {
  orders: Order[];
  products: Product[];
  expenses: ExpenseRecord[];
  returns: ReturnRefund[];
  settlements: CodSettlement[];
  beautyBookings?: BeautyBooking[];
  bankMfsAccounts: BankMfsAccount[];
  financialTransactions: FinancialTransactionRecord[];
  financeIncomeEntries: FinanceIncomeRecord[];
  financeAccountTransfers: FinanceAccountTransfer[];
  onSaveFinancialTransactions: (next: FinancialTransactionRecord[]) => void;
  userName?: string;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

const TX_TYPES: FinancialTransactionType[] = [
  'Sales Payment',
  'Purchase Payment',
  'Income',
  'Expense',
  'Refund',
  'Cash',
  'Bank',
  'Mobile Banking',
  'Account Transfer',
  'COD Settlement',
];

export const FinanceTransactionsView: React.FC<FinanceTransactionsViewProps> = ({
  orders,
  products,
  expenses,
  returns,
  settlements,
  beautyBookings = [],
  bankMfsAccounts,
  financialTransactions,
  financeIncomeEntries,
  financeAccountTransfers,
  onSaveFinancialTransactions,
  userName = 'Admin',
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [methodFilter, setMethodFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [categoryScope, setCategoryScope] = useState<BusinessCategoryScope>('All');
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // Receipt Modal
  const [selectedTx, setSelectedTx] = useState<FinancialTransactionRecord | null>(null);

  // Add Manual Transaction Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [formType, setFormType] = useState<FinancialTransactionType>('Income');
  const [formCategory, setFormCategory] = useState<BusinessCategoryScope>('All');
  const [formDate, setFormDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formParty, setFormParty] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formMethod, setFormMethod] = useState('Cash');
  const [formAccountId, setFormAccountId] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formFee, setFormFee] = useState('0');
  const [formTrxId, setFormTrxId] = useState('');
  const [formNotes, setFormNotes] = useState('');

  const unifiedLedger = useMemo<FinancialTransactionRecord[]>(() => {
    const manualIds = new Set(financialTransactions.map((t) => t.id));
    const list: FinancialTransactionRecord[] = [...financialTransactions];

    // Derive order revenue transactions
    orders
      .filter((o) => !o.deletedAt)
      .forEach((o) => {
        const id = `TX-ORD-${o.id}`;
        if (manualIds.has(id)) return;
        const divs = new Set(
          (o.items || []).map((it) => {
            const prod = products.find((p) => p.id === it.productId || p.name === it.name);
            return classifyProductDivision(prod, it.name);
          })
        );
        const businessCategory: BusinessCategoryScope =
          divs.size === 1 ? (divs.has('Skincare') ? 'Skincare' : 'Dress') : 'All';
        const isCancelled = ['Cancelled', 'Delivery Cancel'].includes(o.status);
        const isReturned = o.status === 'Return' || o.status === 'Returned';
        const amount =
          o.status === 'Delivered' || o.paymentMethod === 'Paid'
            ? Number(o.total || 0)
            : Number(o.advance || 0) > 0
            ? Number(o.advance || 0)
            : Number(o.total || 0);
        const status: FinancialTransactionRecord['status'] = isCancelled
          ? 'Cancelled'
          : isReturned
          ? 'Reversed'
          : o.status === 'Delivered' || o.paymentMethod === 'Paid' || Number(o.advance || 0) > 0
          ? 'Completed'
          : 'Pending';

        list.push({
          id,
          transactionCode: o.invoiceNo || o.orderNumber || `TXO-${o.id}`,
          date: (o.date || '').slice(0, 10),
          type: 'Sales Payment',
          businessCategory,
          partyName: o.customer,
          partyPhone: o.phone,
          referenceType: 'Order',
          referenceId: String(o.orderNumber || o.id),
          paymentMethod: o.paymentMethod || 'Cash on Delivery',
          amount,
          fee: 0,
          netAmount: amount,
          status,
          trxId: o.shippingNote?.match(/Trx[:\s-]*([A-Z0-9]+)/i)?.[1],
          notes: `Order status: ${o.status}`,
          createdBy: o.enteredBy || 'System',
          createdAt: o.date,
        });
      });

    // Derive Beauty Parlour Booking payments
    beautyBookings.forEach((b) => {
      const id = `TX-BP-${b.id}`;
      if (manualIds.has(id)) return;
      if (Number(b.paidAmount || 0) <= 0 && b.status === 'Cancelled') return;
      list.push({
        id,
        transactionCode: b.bookingNumber || b.id,
        date: (b.date || b.createdAt).slice(0, 10),
        type: 'Sales Payment',
        businessCategory: 'Beauty Parlour',
        partyName: b.customerName,
        partyPhone: b.customerPhone,
        referenceType: 'Beauty Booking',
        referenceId: b.bookingNumber || b.id,
        paymentMethod: b.paymentRecords?.[0]?.method || 'Pay at Parlour',
        amount: Number(b.paidAmount || b.totalAmount || 0),
        fee: 0,
        netAmount: Number(b.paidAmount || b.totalAmount || 0),
        status: b.status === 'Cancelled' ? 'Cancelled' : Number(b.paidAmount || 0) > 0 ? 'Completed' : 'Pending',
        notes: `Booking: ${b.status}`,
        createdBy: 'Beauty Desk',
        createdAt: b.createdAt,
      });
    });

    // Derive Expense rows
    expenses.forEach((e) => {
      const id = `TX-EXP-${e.id}`;
      if (manualIds.has(id)) return;
      list.push({
        id,
        transactionCode: e.receiptNo || `EXP-${e.id}`,
        date: (e.date || '').slice(0, 10),
        type: 'Expense',
        businessCategory: e.businessCategory || 'All',
        partyName: e.paidTo || e.note || e.category,
        referenceType: 'Expense',
        referenceId: String(e.id),
        paymentMethod: e.method || 'Cash',
        accountId: e.accountId,
        amount: Number(e.amount || 0),
        fee: 0,
        netAmount: Number(e.amount || 0),
        status: 'Completed',
        notes: `${e.category}${e.note ? `: ${e.note}` : ''}`,
        createdBy: e.createdBy || 'Accounts',
        createdAt: e.date,
      });
    });

    // Derive Non-Order Income rows
    financeIncomeEntries.forEach((inc) => {
      const id = `TX-INC-${inc.id}`;
      if (manualIds.has(id)) return;
      list.push({
        id,
        transactionCode: inc.incomeCode,
        date: (inc.date || '').slice(0, 10),
        type: 'Income',
        businessCategory: inc.businessCategory || 'All',
        partyName: inc.sourceParty || inc.title,
        referenceType: 'Income',
        referenceId: inc.id,
        paymentMethod: inc.paymentMethod || 'Cash',
        accountId: inc.accountId,
        amount: Number(inc.amount || 0),
        fee: 0,
        netAmount: Number(inc.amount || 0),
        status: 'Completed',
        trxId: inc.referenceNo,
        notes: `${inc.categoryName} · ${inc.title}`,
        createdBy: inc.createdBy,
        createdAt: inc.createdAt,
      });
    });

    // Derive Refunds
    returns.forEach((ret) => {
      const id = `TX-RET-${ret.id}`;
      if (manualIds.has(id)) return;
      list.push({
        id,
        transactionCode: `RF-${ret.id}`,
        date: (ret.createdAt || '').slice(0, 10),
        type: 'Refund',
        businessCategory: 'All',
        partyName: ret.customer || `Order #${ret.orderId}`,
        referenceType: 'Refund',
        referenceId: String(ret.orderId),
        paymentMethod: ret.refundMethod || 'Cash',
        amount: Number(ret.refundAmount || 0),
        fee: 0,
        netAmount: Number(ret.refundAmount || 0),
        status: ret.status === 'Refunded' || ret.status === 'Approved' ? 'Completed' : ret.status === 'Rejected' ? 'Cancelled' : 'Pending',
        notes: ret.reason,
        createdBy: ret.approvedBy || 'Admin',
        createdAt: ret.createdAt || '',
      });
    });

    // Derive COD Settlements
    settlements.forEach((st) => {
      const id = `TX-COD-${st.id}`;
      if (manualIds.has(id)) return;
      const charges = Number(st.deliveryCharges || 0) + Number(st.returnCharges || 0);
      const net = Number(st.netAmount ?? st.totalReceived ?? 0);
      list.push({
        id,
        transactionCode: st.settlementCode || st.referenceId || `COD-${st.id}`,
        date: (st.settlementDate || '').slice(0, 10),
        type: 'COD Settlement',
        businessCategory: 'All',
        partyName: st.courierName,
        referenceType: 'Manual',
        referenceId: String(st.id),
        paymentMethod: st.paymentChannel || 'Bank Transfer',
        amount: Number(st.totalReceived || 0),
        fee: charges,
        netAmount: net,
        status: st.status === 'Full Settled' ? 'Completed' : 'Pending',
        notes: `${st.consignmentCount} parcels`,
        createdBy: st.recordedBy || 'Courier Desk',
        createdAt: st.settlementDate || '',
      });
    });

    // Derive Account Transfers (no double count in Income/Expense)
    financeAccountTransfers.forEach((tr) => {
      const id = `TX-TRF-${tr.id}`;
      if (manualIds.has(id)) return;
      list.push({
        id,
        transactionCode: tr.transferCode,
        date: (tr.date || '').slice(0, 10),
        type: 'Account Transfer',
        businessCategory: 'All',
        partyName: `${tr.fromAccountName} → ${tr.toAccountName}`,
        referenceType: 'Transfer',
        referenceId: tr.id,
        paymentMethod: 'Internal Transfer',
        accountId: tr.fromAccountId,
        amount: Number(tr.amount || 0),
        fee: Number(tr.fee || 0),
        netAmount: Number(tr.amount || 0) - Number(tr.fee || 0),
        status: 'Completed',
        trxId: tr.referenceNo,
        notes: tr.notes,
        createdBy: tr.createdBy,
        createdAt: tr.createdAt,
      });
    });

    return list.sort((a, b) => (Date.parse(b.createdAt || b.date) || 0) - (Date.parse(a.createdAt || a.date) || 0));
  }, [
    financialTransactions,
    orders,
    products,
    beautyBookings,
    expenses,
    financeIncomeEntries,
    returns,
    settlements,
    financeAccountTransfers,
  ]);

  const methodOptions = useMemo(
    () => Array.from(new Set(unifiedLedger.map((t) => t.paymentMethod).filter(Boolean))),
    [unifiedLedger]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unifiedLedger.filter((t) => {
      if (categoryScope !== 'All' && t.businessCategory !== categoryScope) return false;
      if (typeFilter !== 'All' && t.type !== typeFilter) return false;
      if (methodFilter !== 'All' && t.paymentMethod !== methodFilter) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!matchesDatePreset(t.date, datePreset, customFrom, customTo)) return false;
      if (q) {
        const hit =
          t.transactionCode.toLowerCase().includes(q) ||
          t.partyName.toLowerCase().includes(q) ||
          (t.partyPhone || '').includes(q) ||
          (t.trxId || '').toLowerCase().includes(q) ||
          (t.referenceId || '').toLowerCase().includes(q) ||
          (t.notes || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [unifiedLedger, categoryScope, typeFilter, methodFilter, statusFilter, datePreset, customFrom, customTo, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleCreateManualTx = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(formAmount) || 0);
    const fee = Math.max(0, Number(formFee) || 0);
    if (!formParty.trim() || amt <= 0) {
      onNotify?.('error', isBn ? 'সঠিক নাম এবং টাকার পরিমাণ লিখুন।' : 'Enter party name and positive amount.');
      return;
    }
    const acc = bankMfsAccounts.find((a) => a.id === formAccountId);
    const now = new Date().toISOString();
    const rec: FinancialTransactionRecord = {
      id: `TX-MAN-${Date.now()}`,
      transactionCode: `TXN-${Date.now().toString().slice(-6)}`,
      date: formDate,
      type: formType,
      businessCategory: formCategory,
      partyName: formParty.trim(),
      partyPhone: formPhone.trim() || undefined,
      referenceType: 'Manual',
      paymentMethod: formMethod,
      accountId: acc?.id,
      accountName: acc ? `${acc.provider} · ${acc.accountTitle}` : undefined,
      amount: amt,
      fee,
      netAmount: Math.max(0, amt - fee),
      status: 'Completed',
      trxId: formTrxId.trim() || undefined,
      notes: formNotes.trim() || undefined,
      createdBy: userName,
      createdAt: now,
    };
    onSaveFinancialTransactions([rec, ...financialTransactions]);
    setAddModalOpen(false);
    setFormParty('');
    setFormPhone('');
    setFormAmount('');
    setFormFee('0');
    setFormTrxId('');
    setFormNotes('');
    onNotify?.('success', isBn ? 'নতুন লেনদেন যুক্ত হয়েছে' : `Transaction ${rec.transactionCode} recorded.`);
  };

  // Non-destructive audit reversal (never permanently deletes ledger entries)
  const handleReverseTransaction = (tx: FinancialTransactionRecord) => {
    if (tx.status === 'Reversed') return;
    const now = new Date().toISOString();
    const existsInManual = financialTransactions.some((t) => t.id === tx.id);
    const reversedCopy: FinancialTransactionRecord = {
      ...tx,
      status: 'Reversed',
      reversedAt: now,
      reversedBy: userName,
    };
    const next = existsInManual
      ? financialTransactions.map((t) => (t.id === tx.id ? reversedCopy : t))
      : [reversedCopy, ...financialTransactions];
    onSaveFinancialTransactions(next);
    setSelectedTx(reversedCopy);
    onNotify?.('warning', isBn ? `লেনদেন ${tx.transactionCode} রিভার্সড হিসেবে চিহ্নিত হয়েছে` : `Transaction ${tx.transactionCode} marked as Reversed.`);
  };

  const handleExport = (fmt: 'csv' | 'xlsx') => {
    const headers = [
      'Code',
      'Date',
      'Type',
      'Business Category',
      'Party',
      'Method',
      'Amount',
      'Fee',
      'Net Amount',
      'Status',
      'TrxID',
      'Notes',
    ];
    const rows = filtered.map((t) => [
      t.transactionCode,
      t.date,
      t.type,
      t.businessCategory,
      t.partyName,
      t.paymentMethod,
      t.amount,
      t.fee,
      t.netAmount,
      t.status,
      t.trxId || '',
      t.notes || '',
    ]);
    const fname = `alvina-transactions-${new Date().toISOString().slice(0, 10)}`;
    if (fmt === 'csv') exportRowsToCsv(`${fname}.csv`, headers, rows);
    else exportRowsToExcel(`${fname}.xlsx`, 'Transactions', headers, rows);
    onNotify?.('success', isBn ? 'ট্রানজেকশন এক্সপোর্ট সম্পন্ন' : 'Transactions exported.');
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
            Payments &amp; Finance / Unified Transactions
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
            <ScrollText className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'সমন্বিত ট্রানজেকশন লেজার' : 'Transactions Ledger'}</span>
          </h2>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {isBn ? 'নতুন লেনদেন' : 'Add Transaction'}
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
        <div className="relative lg:col-span-2">
          <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={isBn ? 'কোড, কাস্টমার, ফোন বা TrxID...' : 'Code, party, phone, TrxID...'}
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="All">All Types</option>
          {TX_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          value={methodFilter}
          onChange={(e) => {
            setMethodFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="All">All Methods</option>
          {methodOptions.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="All">All Statuses</option>
          {['Completed', 'Pending', 'Failed', 'Cancelled', 'Reversed'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={categoryScope}
          onChange={(e) => {
            setCategoryScope(e.target.value as BusinessCategoryScope);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          {BUSINESS_CATEGORY_SCOPES.map((c) => (
            <option key={c} value={c}>Division: {c}</option>
          ))}
        </select>

        <div className="lg:col-span-6 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={datePreset}
              onChange={(e) => {
                setDatePreset(e.target.value as DateFilterPreset);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="this_month">This Month</option>
              <option value="custom">Custom Range</option>
            </select>
            {datePreset === 'custom' && (
              <>
                <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
                <span>–</span>
                <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </>
            )}
          </div>
          <span className="font-mono text-[11px] text-[var(--admin-text-muted)] tabular-nums">
            {filtered.length} transactions
          </span>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3">Ref / Code</th>
                <th className="p-3">Date</th>
                <th className="p-3">Type</th>
                <th className="p-3">Division</th>
                <th className="p-3">Party</th>
                <th className="p-3">Method</th>
                <th className="p-3 text-right">Amount</th>
                <th className="p-3 text-right">Fee</th>
                <th className="p-3 text-right">Net</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={11} className="p-10 text-center text-[var(--admin-text-muted)]">
                    No matching transactions recorded.
                  </td>
                </tr>
              ) : (
                paged.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FDF2F8]/40 dark:hover:bg-[var(--admin-surface-alt)]">
                    <td className="p-3 font-mono font-bold text-[#831843] whitespace-nowrap">{t.transactionCode}</td>
                    <td className="p-3 font-mono whitespace-nowrap">{t.date}</td>
                    <td className="p-3 whitespace-nowrap">{t.type}</td>
                    <td className="p-3 whitespace-nowrap">{t.businessCategory}</td>
                    <td className="p-3">
                      <div className="font-semibold text-[var(--admin-text)]">{t.partyName}</div>
                      {t.trxId && <div className="text-[10px] font-mono text-sky-500">{t.trxId}</div>}
                    </td>
                    <td className="p-3 whitespace-nowrap">{t.paymentMethod}</td>
                    <td className="p-3 text-right font-mono tabular-nums">৳{t.amount.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono tabular-nums text-[var(--admin-text-muted)]">৳{t.fee.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold">৳{t.netAmount.toLocaleString()}</td>
                    <td className="p-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.status === 'Completed'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : t.status === 'Pending'
                            ? 'bg-amber-500/15 text-amber-500'
                            : t.status === 'Reversed'
                            ? 'bg-violet-500/15 text-violet-400'
                            : 'bg-rose-500/15 text-rose-500'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedTx(t)}
                          title="View Receipt"
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#831843] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {t.status !== 'Reversed' && (
                          <button
                            type="button"
                            onClick={() => handleReverseTransaction(t)}
                            title="Mark Reversed (Audit Safe)"
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-amber-500/15 text-amber-500 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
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

        <div className="p-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center justify-between text-xs">
          <span className="font-mono text-[var(--admin-text-muted)]">
            Page {page} / {totalPages}
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] disabled:opacity-40 cursor-pointer flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] disabled:opacity-40 cursor-pointer flex items-center gap-1"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Receipt Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSelectedTx(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <div className="font-bold text-sm text-[var(--admin-text)]">Transaction Receipt</div>
                <div className="font-mono text-[#831843] font-bold">{selectedTx.transactionCode}</div>
              </div>
              <button type="button" onClick={() => setSelectedTx(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Date</span><span className="font-mono">{selectedTx.date}</span></div>
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Type</span><span className="font-semibold">{selectedTx.type}</span></div>
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Division</span><span>{selectedTx.businessCategory}</span></div>
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Party</span><span className="font-bold">{selectedTx.partyName}</span></div>
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Method</span><span>{selectedTx.paymentMethod}</span></div>
              {selectedTx.trxId && <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">TrxID</span><span className="font-mono">{selectedTx.trxId}</span></div>}
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Gross Amount</span><span className="font-mono font-bold">৳{selectedTx.amount.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Fee</span><span className="font-mono">৳{selectedTx.fee.toLocaleString()}</span></div>
              <div className="flex justify-between border-t border-[var(--admin-border)] pt-1.5 font-bold"><span>Net Amount</span><span className="font-mono text-emerald-500">৳{selectedTx.netAmount.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Status</span><span className="font-bold">{selectedTx.status}</span></div>
              {selectedTx.notes && <div className="pt-1 text-[var(--admin-text-muted)]">Notes: {selectedTx.notes}</div>}
            </div>
            <div className="flex justify-between items-center pt-1">
              {selectedTx.status !== 'Reversed' ? (
                <button
                  type="button"
                  onClick={() => handleReverseTransaction(selectedTx)}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-500 font-bold cursor-pointer flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Mark Reversed
                </button>
              ) : <span />}
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-1.5 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Manual Transaction Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setAddModalOpen(false)}>
          <form onSubmit={handleCreateManualTx} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Record Manual Financial Transaction</h3>
              <button type="button" onClick={() => setAddModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Type</label>
                <select value={formType} onChange={(e) => setFormType(e.target.value as FinancialTransactionType)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {TX_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Division</label>
                <select value={formCategory} onChange={(e) => setFormCategory(e.target.value as BusinessCategoryScope)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Date</label>
                <input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Payment Method</label>
                <input value={formMethod} onChange={(e) => setFormMethod(e.target.value)} placeholder="Cash / bKash / Bank" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Party Name *</label>
                <input required value={formParty} onChange={(e) => setFormParty(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Phone</label>
                <input value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Amount (৳) *</label>
                <input type="number" required min={1} value={formAmount} onChange={(e) => setFormAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Fee (৳)</label>
                <input type="number" min={0} value={formFee} onChange={(e) => setFormFee(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Linked Account</label>
                <select value={formAccountId} onChange={(e) => setFormAccountId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="">None / Cash Drawer</option>
                  {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>{a.provider} · {a.accountTitle}</option>)}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">TrxID / Ref</label>
                <input value={formTrxId} onChange={(e) => setFormTrxId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div className="sm:col-span-2">
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Notes</label>
                <input value={formNotes} onChange={(e) => setFormNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddModalOpen(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer">Save Transaction</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
