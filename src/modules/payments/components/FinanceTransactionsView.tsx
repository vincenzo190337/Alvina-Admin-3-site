import React, { useMemo, useState } from 'react';
import {
  BankMfsAccount,
  BeautyBooking,
  BusinessCategoryScope,
  CodSettlement,
  ExpenseRecord,
  FinanceAccountTransfer,
  FinanceCashMovement,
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
  adjustBankOrCashBalance,
  maskAccountNumber,
  printHtmlViaIframe,
  readFileAsDataUrl,
} from '../utils/financeHelpers';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Plus,
  Printer,
  RotateCcw,
  ScrollText,
  Search,
  Upload,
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
  onSaveBankMfsAccounts?: (next: BankMfsAccount[]) => void;
  financeCashMovements?: FinanceCashMovement[];
  onSaveFinanceCashMovements?: (next: FinanceCashMovement[]) => void;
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

type SortField = 'date' | 'amount' | 'netAmount' | 'type' | 'status';

export const FinanceTransactionsView: React.FC<FinanceTransactionsViewProps> = ({
  orders,
  products,
  expenses,
  returns,
  settlements,
  beautyBookings = [],
  bankMfsAccounts,
  onSaveBankMfsAccounts,
  financeCashMovements = [],
  onSaveFinanceCashMovements,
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
  const [accountFilter, setAccountFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [categoryScope, setCategoryScope] = useState<BusinessCategoryScope>('All');
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // Receipt View & Quick Edit Modal
  const [selectedTx, setSelectedTx] = useState<FinancialTransactionRecord | null>(null);
  const [editingTx, setEditingTx] = useState<FinancialTransactionRecord | null>(null);

  // Add / Edit Transaction Modal
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formType, setFormType] = useState<FinancialTransactionType>('Income');
  const [formCategory, setFormCategory] = useState<BusinessCategoryScope>('All');
  const [formDate, setFormDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formParty, setFormParty] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formOrderId, setFormOrderId] = useState('');
  const [formMethod, setFormMethod] = useState('Cash');
  const [formAccountId, setFormAccountId] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formFee, setFormFee] = useState('0');
  const [formTrxId, setFormTrxId] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formReceiptName, setFormReceiptName] = useState('');
  const [formReceiptUrl, setFormReceiptUrl] = useState('');

  const accountNameById = useMemo(() => {
    const map = new Map<string, string>();
    bankMfsAccounts.forEach((a) => {
      map.set(a.id, `${a.provider} (${maskAccountNumber(a.accountNumber)})`);
    });
    return map;
  }, [bankMfsAccounts]);

  const unifiedLedger = useMemo<FinancialTransactionRecord[]>(() => {
    const manualIds = new Set(financialTransactions.map((t) => t.id));
    const list: FinancialTransactionRecord[] = [...financialTransactions];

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
          orderId: String(o.orderNumber || o.id),
          referenceNumber: o.invoiceNo || o.orderNumber || String(o.id),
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
        orderId: b.bookingNumber,
        referenceNumber: b.bookingNumber,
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
        referenceNumber: e.receiptNo || `EXP-${e.id}`,
        paymentMethod: e.method || 'Cash',
        accountId: e.accountId,
        amount: Number(e.amount || 0),
        fee: 0,
        netAmount: Number(e.amount || 0),
        status: e.approvalStatus === 'Pending' ? 'Pending' : e.approvalStatus === 'Rejected' ? 'Cancelled' : 'Completed',
        notes: `${e.category}${e.note ? `: ${e.note}` : ''}`,
        receiptName: e.receiptFileName,
        receiptUrl: e.receiptDataUrl || e.attachmentUrl,
        createdBy: e.createdBy || 'Accounts',
        createdAt: e.date,
      });
    });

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
        referenceNumber: inc.referenceNo || inc.incomeCode,
        paymentMethod: inc.paymentMethod || 'Cash',
        accountId: inc.accountId,
        amount: Number(inc.amount || 0),
        fee: 0,
        netAmount: Number(inc.amount || 0),
        status: 'Completed',
        trxId: inc.referenceNo,
        notes: `${inc.categoryName} · ${inc.title}`,
        receiptName: inc.attachmentName,
        receiptUrl: inc.attachmentUrl,
        createdBy: inc.createdBy,
        createdAt: inc.createdAt,
      });
    });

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
        orderId: String(ret.orderId),
        referenceNumber: `RF-${ret.id}`,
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
        referenceNumber: st.referenceId,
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
        referenceNumber: tr.referenceNo || tr.transferCode,
        paymentMethod: 'Internal Transfer',
        accountId: tr.fromAccountId,
        accountName: tr.fromAccountName,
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

    return list;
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
    const minA = minAmount !== '' ? Number(minAmount) : null;
    const maxA = maxAmount !== '' ? Number(maxAmount) : null;

    const rows = unifiedLedger.filter((t) => {
      if (categoryScope !== 'All' && t.businessCategory !== categoryScope) return false;
      if (typeFilter !== 'All' && t.type !== typeFilter) return false;
      if (methodFilter !== 'All' && t.paymentMethod !== methodFilter) return false;
      if (accountFilter !== 'All' && t.accountId !== accountFilter) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (minA !== null && Number(t.amount) < minA) return false;
      if (maxA !== null && Number(t.amount) > maxA) return false;
      if (!matchesDatePreset(t.date, datePreset, customFrom, customTo)) return false;
      if (q) {
        const hit =
          t.transactionCode.toLowerCase().includes(q) ||
          t.partyName.toLowerCase().includes(q) ||
          (t.partyPhone || '').includes(q) ||
          (t.trxId || '').toLowerCase().includes(q) ||
          (t.orderId || '').toLowerCase().includes(q) ||
          (t.referenceNumber || '').toLowerCase().includes(q) ||
          (t.referenceId || '').toLowerCase().includes(q) ||
          (t.notes || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    rows.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'date') {
        cmp = (Date.parse(a.createdAt || a.date) || 0) - (Date.parse(b.createdAt || b.date) || 0);
      } else if (sortField === 'amount') {
        cmp = a.amount - b.amount;
      } else if (sortField === 'netAmount') {
        cmp = a.netAmount - b.netAmount;
      } else if (sortField === 'type') {
        cmp = a.type.localeCompare(b.type);
      } else {
        cmp = a.status.localeCompare(b.status);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return rows;
  }, [
    unifiedLedger,
    categoryScope,
    typeFilter,
    methodFilter,
    accountFilter,
    statusFilter,
    minAmount,
    maxAmount,
    datePreset,
    customFrom,
    customTo,
    search,
    sortField,
    sortDir,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const openAddModal = () => {
    setEditingTx(null);
    setFormType('Income');
    setFormCategory('All');
    setFormDate(new Date().toISOString().slice(0, 10));
    setFormParty('');
    setFormPhone('');
    setFormOrderId('');
    setFormMethod('Cash');
    setFormAccountId('');
    setFormAmount('');
    setFormFee('0');
    setFormTrxId('');
    setFormNotes('');
    setFormReceiptName('');
    setFormReceiptUrl('');
    setFormModalOpen(true);
  };

  const openEditModal = (tx: FinancialTransactionRecord) => {
    setEditingTx(tx);
    setFormType(tx.type);
    setFormCategory(tx.businessCategory);
    setFormDate(tx.date || new Date().toISOString().slice(0, 10));
    setFormParty(tx.partyName);
    setFormPhone(tx.partyPhone || '');
    setFormOrderId(tx.orderId || '');
    setFormMethod(tx.paymentMethod);
    setFormAccountId(tx.accountId || '');
    setFormAmount(String(tx.amount));
    setFormFee(String(tx.fee || 0));
    setFormTrxId(tx.trxId || tx.referenceNumber || '');
    setFormNotes(tx.notes || '');
    setFormReceiptName(tx.receiptName || '');
    setFormReceiptUrl(tx.receiptUrl || '');
    setFormModalOpen(true);
  };

  const handleUploadReceipt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await readFileAsDataUrl(file);
      setFormReceiptName(res.name);
      setFormReceiptUrl(res.dataUrl);
      onNotify?.('success', `Attached receipt "${res.name}".`);
    } catch (err) {
      onNotify?.('error', err instanceof Error ? err.message : 'Failed to attach receipt.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(formAmount) || 0);
    const fee = Math.max(0, Number(formFee) || 0);
    if (!formParty.trim() || amt <= 0) {
      onNotify?.('error', isBn ? 'সঠিক নাম এবং টাকার পরিমাণ লিখুন।' : 'Enter party name and positive amount.');
      return;
    }
    const acc = bankMfsAccounts.find((a) => a.id === formAccountId);
    const now = new Date().toISOString();

    if (editingTx) {
      const updated: FinancialTransactionRecord = {
        ...editingTx,
        date: formDate,
        type: formType,
        businessCategory: formCategory,
        partyName: formParty.trim(),
        partyPhone: formPhone.trim() || undefined,
        orderId: formOrderId.trim() || undefined,
        referenceNumber: formTrxId.trim() || editingTx.referenceNumber,
        paymentMethod: formMethod,
        accountId: acc?.id,
        accountName: acc ? `${acc.provider} (${maskAccountNumber(acc.accountNumber)})` : undefined,
        amount: amt,
        fee,
        netAmount: Math.max(0, amt - fee),
        trxId: formTrxId.trim() || undefined,
        notes: formNotes.trim() || undefined,
        receiptName: formReceiptName || editingTx.receiptName,
        receiptUrl: formReceiptUrl || editingTx.receiptUrl,
        editedBy: userName,
        editedAt: now,
      };
      const exists = financialTransactions.some((x) => x.id === updated.id);
      onSaveFinancialTransactions(
        exists ? financialTransactions.map((x) => (x.id === updated.id ? updated : x)) : [updated, ...financialTransactions]
      );
      setFormModalOpen(false);
      onNotify?.('success', `Transaction ${updated.transactionCode} updated.`);
      return;
    }

    const rec: FinancialTransactionRecord = {
      id: `TX-MAN-${Date.now()}`,
      transactionCode: `TXN-${Date.now().toString().slice(-6)}`,
      date: formDate,
      type: formType,
      businessCategory: formCategory,
      partyName: formParty.trim(),
      partyPhone: formPhone.trim() || undefined,
      referenceType: 'Manual',
      orderId: formOrderId.trim() || undefined,
      referenceNumber: formTrxId.trim() || undefined,
      paymentMethod: formMethod,
      accountId: acc?.id,
      accountName: acc ? `${acc.provider} (${maskAccountNumber(acc.accountNumber)})` : undefined,
      amount: amt,
      fee,
      netAmount: Math.max(0, amt - fee),
      status: 'Completed',
      trxId: formTrxId.trim() || undefined,
      notes: formNotes.trim() || undefined,
      receiptName: formReceiptName || undefined,
      receiptUrl: formReceiptUrl || undefined,
      createdBy: userName,
      createdAt: now,
    };

    onSaveFinancialTransactions([rec, ...financialTransactions]);

    // Sync treasury balance for manual entries
    const isOut = ['Expense', 'Refund', 'Purchase Payment'].includes(formType);
    if (formType !== 'Account Transfer') {
      adjustBankOrCashBalance({
        direction: isOut ? 'out' : 'in',
        amount: Math.max(0, amt - fee),
        accountId: acc?.id,
        paymentMethod: formMethod,
        businessCategory: formCategory,
        counterparty: rec.partyName,
        referenceNo: rec.transactionCode,
        notes: `Manual ${formType} ${rec.transactionCode}`,
        actor: userName,
        bankMfsAccounts,
        onSaveBankMfsAccounts,
        financeCashMovements,
        onSaveFinanceCashMovements,
      });
    }

    setFormModalOpen(false);
    onNotify?.('success', isBn ? 'নতুন লেনদেন যুক্ত হয়েছে' : `Transaction ${rec.transactionCode} recorded.`);
  };

  // Non-destructive audit reversal + counter-adjustment on manual treasury entries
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

    if (tx.referenceType === 'Manual' && tx.type !== 'Account Transfer') {
      const wasOut = ['Expense', 'Refund', 'Purchase Payment'].includes(tx.type);
      adjustBankOrCashBalance({
        direction: wasOut ? 'in' : 'out',
        amount: tx.netAmount,
        accountId: tx.accountId,
        paymentMethod: tx.paymentMethod,
        businessCategory: tx.businessCategory,
        counterparty: tx.partyName,
        referenceNo: `REV-${tx.transactionCode}`,
        notes: `Reversal of ${tx.transactionCode}`,
        actor: userName,
        bankMfsAccounts,
        onSaveBankMfsAccounts,
        financeCashMovements,
        onSaveFinanceCashMovements,
      });
    }

    const next = existsInManual
      ? financialTransactions.map((t) => (t.id === tx.id ? reversedCopy : t))
      : [reversedCopy, ...financialTransactions];
    onSaveFinancialTransactions(next);
    setSelectedTx(reversedCopy);
    onNotify?.('warning', isBn ? `লেনদেন ${tx.transactionCode} রিভার্সড হয়েছে` : `Transaction ${tx.transactionCode} marked Reversed.`);
  };

  const printTxReceipt = (tx: FinancialTransactionRecord) => {
    printHtmlViaIframe(
      `Transaction Receipt — ${tx.transactionCode}`,
      `<div class="summary-box">
        <div><strong>Transaction ID:</strong> <span class="mono">${tx.transactionCode}</span> · <strong>Status:</strong> ${tx.status}</div>
        <div><strong>Date:</strong> <span class="mono">${tx.date}</span> · <strong>Type:</strong> ${tx.type}</div>
        <div><strong>Party:</strong> ${tx.partyName} ${tx.partyPhone ? `(${tx.partyPhone})` : ''}</div>
        <div><strong>Method:</strong> ${tx.paymentMethod} ${tx.accountId ? `· ${accountNameById.get(tx.accountId) || tx.accountName || ''}` : ''}</div>
        ${tx.orderId ? `<div><strong>Order ID:</strong> <span class="mono">${tx.orderId}</span></div>` : ''}
        ${tx.trxId || tx.referenceNumber ? `<div><strong>Reference / TrxID:</strong> <span class="mono">${tx.trxId || tx.referenceNumber}</span></div>` : ''}
      </div>
      <table>
        <tbody>
          <tr><td>Gross Amount</td><td class="right mono">৳${tx.amount.toLocaleString()}</td></tr>
          <tr><td>Gateway / Transaction Fee</td><td class="right mono">৳${tx.fee.toLocaleString()}</td></tr>
          <tr class="total-row"><td>Net Amount</td><td class="right mono">৳${tx.netAmount.toLocaleString()}</td></tr>
        </tbody>
      </table>
      ${tx.notes ? `<p style="margin-top:12px;"><strong>Notes:</strong> ${tx.notes}</p>` : ''}
      <p class="muted" style="margin-top:14px;">Recorded by: ${tx.createdBy}</p>`
    );
  };

  const handleExport = (fmt: 'csv' | 'xlsx') => {
    const headers = [
      'Transaction ID',
      'Type',
      'Date',
      'Reference Number',
      'Order ID',
      'Customer / Supplier',
      'Business Category',
      'Payment Method',
      'Account',
      'Amount',
      'Fee',
      'Net Amount',
      'Status',
      'Notes',
      'Receipt',
      'Created By',
    ];
    const rows = filtered.map((t) => [
      t.transactionCode,
      t.type,
      t.date,
      t.trxId || t.referenceNumber || '',
      t.orderId || '',
      t.partyName,
      t.businessCategory,
      t.paymentMethod,
      (t.accountId ? accountNameById.get(t.accountId) : t.accountName) || 'Cash / Default',
      t.amount,
      t.fee,
      t.netAmount,
      t.status,
      t.notes || '',
      t.receiptName || '',
      t.createdBy,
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
            Payments &amp; Finance / Transactions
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
            onClick={openAddModal}
            className="px-4 py-2 rounded-xl bg-[#831843] border border-[#831843] text-white keep-white font-bold flex items-center gap-1.5 cursor-pointer"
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
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder={isBn ? 'কোড, অর্ডার, কাস্টমার, ফোন, TrxID...' : 'ID, order, party, phone, TrxID...'}
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          />
        </div>
        <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <option value="All">All Types</option>
          {TX_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={methodFilter} onChange={(e) => { setMethodFilter(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <option value="All">All Methods</option>
          {methodOptions.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select value={accountFilter} onChange={(e) => { setAccountFilter(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <option value="All">All Accounts</option>
          {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>{a.provider} · {maskAccountNumber(a.accountNumber)}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <option value="All">All Statuses</option>
          {['Completed', 'Pending', 'Failed', 'Cancelled', 'Reversed'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        <div className="lg:col-span-6 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
          <div className="flex flex-wrap items-center gap-2">
            <select value={categoryScope} onChange={(e) => { setCategoryScope(e.target.value as BusinessCategoryScope); setPage(1); }} className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>Category: {c}</option>)}
            </select>
            <select value={datePreset} onChange={(e) => { setDatePreset(e.target.value as DateFilterPreset); setPage(1); }} className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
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
            <input type="number" placeholder="Min ৳" value={minAmount} onChange={(e) => { setMinAmount(e.target.value); setPage(1); }} className="w-24 px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            <input type="number" placeholder="Max ৳" value={maxAmount} onChange={(e) => { setMaxAmount(e.target.value); setPage(1); }} className="w-24 px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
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
                <th className="p-3">Transaction ID</th>
                <th className="p-3 cursor-pointer" onClick={() => toggleSort('type')}>
                  <span className="inline-flex items-center gap-1">Type <ArrowUpDown className="w-3 h-3" /></span>
                </th>
                <th className="p-3 cursor-pointer" onClick={() => toggleSort('date')}>
                  <span className="inline-flex items-center gap-1">Date <ArrowUpDown className="w-3 h-3" /></span>
                </th>
                <th className="p-3">Ref / Order ID</th>
                <th className="p-3">Customer / Supplier</th>
                <th className="p-3">Category</th>
                <th className="p-3">Method &amp; Account</th>
                <th className="p-3 text-right cursor-pointer" onClick={() => toggleSort('amount')}>
                  <span className="inline-flex items-center gap-1 justify-end">Amount <ArrowUpDown className="w-3 h-3" /></span>
                </th>
                <th className="p-3 text-right">Fee</th>
                <th className="p-3 text-right cursor-pointer" onClick={() => toggleSort('netAmount')}>
                  <span className="inline-flex items-center gap-1 justify-end">Net <ArrowUpDown className="w-3 h-3" /></span>
                </th>
                <th className="p-3 cursor-pointer" onClick={() => toggleSort('status')}>
                  <span className="inline-flex items-center gap-1">Status <ArrowUpDown className="w-3 h-3" /></span>
                </th>
                <th className="p-3">Receipt &amp; By</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={13} className="p-10 text-center text-[var(--admin-text-muted)]">
                    No matching transactions recorded.
                  </td>
                </tr>
              ) : (
                paged.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FDF2F8]/40 dark:hover:bg-[var(--admin-surface-alt)]">
                    <td className="p-3 font-mono font-bold text-[#831843] whitespace-nowrap">{t.transactionCode}</td>
                    <td className="p-3 whitespace-nowrap">{t.type}</td>
                    <td className="p-3 font-mono whitespace-nowrap">{t.date}</td>
                    <td className="p-3 font-mono text-[11px] whitespace-nowrap">
                      <div>{t.trxId || t.referenceNumber || '—'}</div>
                      {t.orderId && <div className="text-[10px] text-[var(--admin-text-muted)]">Order: {t.orderId}</div>}
                    </td>
                    <td className="p-3">
                      <div className="font-semibold text-[var(--admin-text)]">{t.partyName}</div>
                      {t.notes && <div className="text-[10px] text-[var(--admin-text-muted)] truncate max-w-[180px]">{t.notes}</div>}
                    </td>
                    <td className="p-3 whitespace-nowrap">{t.businessCategory}</td>
                    <td className="p-3 whitespace-nowrap">
                      <div>{t.paymentMethod}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">
                        {(t.accountId ? accountNameById.get(t.accountId) : t.accountName) || 'Cash / Default'}
                      </div>
                    </td>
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
                    <td className="p-3 whitespace-nowrap">
                      <div className="text-[11px]">{t.createdBy}</div>
                      {t.receiptName && <div className="text-[10px] text-emerald-500 truncate max-w-[110px]">{t.receiptName}</div>}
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
                        <button
                          type="button"
                          onClick={() => openEditModal(t)}
                          title="Edit / Notes / Upload Receipt"
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#831843] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {t.status !== 'Reversed' && (
                          <button
                            type="button"
                            onClick={() => handleReverseTransaction(t)}
                            title="Reverse Transaction (Audit Safe)"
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
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] disabled:opacity-40 cursor-pointer flex items-center gap-1">
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] disabled:opacity-40 cursor-pointer flex items-center gap-1">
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
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Category</span><span>{selectedTx.businessCategory}</span></div>
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Party</span><span className="font-bold">{selectedTx.partyName}</span></div>
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Method</span><span>{selectedTx.paymentMethod}</span></div>
              {selectedTx.accountId && <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Account</span><span>{accountNameById.get(selectedTx.accountId) || selectedTx.accountName}</span></div>}
              {selectedTx.orderId && <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Order ID</span><span className="font-mono">{selectedTx.orderId}</span></div>}
              {(selectedTx.trxId || selectedTx.referenceNumber) && <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Ref / TrxID</span><span className="font-mono">{selectedTx.trxId || selectedTx.referenceNumber}</span></div>}
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Gross Amount</span><span className="font-mono font-bold">৳{selectedTx.amount.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Fee</span><span className="font-mono">৳{selectedTx.fee.toLocaleString()}</span></div>
              <div className="flex justify-between border-t border-[var(--admin-border)] pt-1.5 font-bold"><span>Net Amount</span><span className="font-mono text-emerald-500">৳{selectedTx.netAmount.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-[var(--admin-text-muted)]">Status</span><span className="font-bold">{selectedTx.status}</span></div>
              {selectedTx.notes && <div className="pt-1 text-[var(--admin-text-muted)]">Notes: {selectedTx.notes}</div>}
              {selectedTx.receiptUrl && (
                <div className="pt-2 border-t border-[var(--admin-border)]">
                  <div className="font-semibold mb-1">Attached Receipt: {selectedTx.receiptName}</div>
                  {selectedTx.receiptUrl.startsWith('data:image/') && (
                    <img src={selectedTx.receiptUrl} alt="Receipt" className="max-h-40 rounded-lg border border-[var(--admin-border)]" />
                  )}
                </div>
              )}
            </div>
            <div className="flex justify-between items-center pt-1">
              {selectedTx.status !== 'Reversed' ? (
                <button type="button" onClick={() => handleReverseTransaction(selectedTx)} className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-500 font-bold cursor-pointer flex items-center gap-1">
                  <RotateCcw className="w-3.5 h-3.5" /> Reverse
                </button>
              ) : <span />}
              <button type="button" onClick={() => printTxReceipt(selectedTx)} className="px-4 py-1.5 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5" /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Transaction Modal */}
      {formModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setFormModalOpen(false)}>
          <form onSubmit={handleSaveTransaction} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">{editingTx ? `Edit Transaction — ${editingTx.transactionCode}` : 'Record Financial Transaction'}</h3>
              <button type="button" onClick={() => setFormModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Type</label>
                <select value={formType} onChange={(e) => setFormType(e.target.value as FinancialTransactionType)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {TX_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Business Category</label>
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
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Customer / Supplier *</label>
                <input required value={formParty} onChange={(e) => setFormParty(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Order ID (Optional)</label>
                <input value={formOrderId} onChange={(e) => setFormOrderId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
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
                  {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>{a.provider} · {a.accountTitle} ({maskAccountNumber(a.accountNumber)})</option>)}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Reference Number / TrxID</label>
                <input value={formTrxId} onChange={(e) => setFormTrxId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div className="sm:col-span-2">
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Notes</label>
                <input value={formNotes} onChange={(e) => setFormNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div className="sm:col-span-2">
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Upload Receipt (Image / PDF up to 2MB)</label>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer font-semibold">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{formReceiptName || 'Choose File...'}</span>
                  <input type="file" accept="image/*,.pdf" onChange={handleUploadReceipt} className="hidden" />
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setFormModalOpen(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer">
                {editingTx ? 'Save Changes' : 'Save Transaction'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
