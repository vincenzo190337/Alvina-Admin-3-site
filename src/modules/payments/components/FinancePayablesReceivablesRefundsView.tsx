import React, { useMemo, useState } from 'react';
import {
  BankMfsAccount,
  BeautyBooking,
  BusinessCategoryScope,
  CodSettlement,
  FinancePayableRecord,
  FinanceReceivableRecord,
  FinancialTransactionRecord,
  Order,
  PurchaseOrder,
  ReturnRefund,
  Supplier,
} from '../../../types';
import { CodSettlementView } from '../../../views/CodSettlementView';
import { BUSINESS_CATEGORY_SCOPES } from '../../../utils/businessCategory';
import {
  ArrowDownRight,
  ArrowUpRight,
  Plus,
  Printer,
  RefreshCw,
  Wallet,
  X,
} from 'lucide-react';

interface FinancePayablesReceivablesRefundsViewProps {
  mode: 'payables' | 'receivables' | 'refunds';
  orders: Order[];
  purchases: PurchaseOrder[];
  suppliers: Supplier[];
  returns: ReturnRefund[];
  settlements: CodSettlement[];
  beautyBookings?: BeautyBooking[];
  bankMfsAccounts: BankMfsAccount[];
  financePayables: FinancePayableRecord[];
  onSaveFinancePayables: (next: FinancePayableRecord[]) => void;
  financeReceivables: FinanceReceivableRecord[];
  onSaveFinanceReceivables: (next: FinanceReceivableRecord[]) => void;
  financialTransactions: FinancialTransactionRecord[];
  onSaveFinancialTransactions: (next: FinancialTransactionRecord[]) => void;
  onSaveSettlement?: (st: CodSettlement) => void;
  onSaveReturn?: (ret: ReturnRefund) => void;
  userName?: string;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

export const FinancePayablesReceivablesRefundsView: React.FC<FinancePayablesReceivablesRefundsViewProps> = ({
  mode,
  orders,
  purchases,
  suppliers,
  returns,
  settlements,
  beautyBookings = [],
  bankMfsAccounts,
  financePayables,
  onSaveFinancePayables,
  financeReceivables,
  onSaveFinanceReceivables,
  financialTransactions,
  onSaveFinancialTransactions,
  onSaveSettlement,
  onSaveReturn,
  userName = 'Admin',
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [receivableTab, setReceivableTab] = useState<'ledger' | 'cod'>('ledger');
  const [categoryScope, setCategoryScope] = useState<BusinessCategoryScope>('All');

  // Create Payable Bill modal
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [billVendorType, setBillVendorType] = useState<FinancePayableRecord['vendorType']>('Supplier');
  const [billVendorName, setBillVendorName] = useState('');
  const [billCategory, setBillCategory] = useState<BusinessCategoryScope>('All');
  const [billDueDate, setBillDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [billAmount, setBillAmount] = useState('');
  const [billNotes, setBillNotes] = useState('');

  // Create Receivable Invoice modal
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [recType, setRecType] = useState<FinanceReceivableRecord['customerType']>('Customer');
  const [recPartyName, setRecPartyName] = useState('');
  const [recCategory, setRecCategory] = useState<BusinessCategoryScope>('All');
  const [recDueDate, setRecDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [recAmount, setRecAmount] = useState('');
  const [recNotes, setRecNotes] = useState('');

  // Partial / Full Payment Modal (for Payable or Receivable)
  const [settlePayable, setSettlePayable] = useState<FinancePayableRecord | null>(null);
  const [settleReceivable, setSettleReceivable] = useState<FinanceReceivableRecord | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Bank Transfer');
  const [payAccountId, setPayAccountId] = useState('');
  const [payRef, setPayRef] = useState('');

  const derivedPayables = useMemo(() => {
    const linkedPurchaseIds = new Set(financePayables.map((p) => p.linkedPurchaseId).filter(Boolean));
    const list: FinancePayableRecord[] = [...financePayables];
    purchases
      .filter((p) => !linkedPurchaseIds.has(p.id))
      .forEach((p) => {
        const due = Math.max(0, Number(p.totalCost || 0) - Number(p.paidAmount || 0));
        if (due <= 0) return;
        const sup = suppliers.find((s) => s.id === p.supplierId || s.companyName === p.supplierName);
        list.push({
          id: `PAY-PO-${p.id}`,
          billNumber: p.invoiceNo || `PO-${p.id}`,
          vendorType: 'Supplier',
          vendorName: p.supplierName || sup?.companyName || 'Supplier',
          vendorPhone: sup?.phone,
          businessCategory: 'All',
          billDate: (p.date || '').slice(0, 10),
          dueDate: (p.date || '').slice(0, 10),
          totalAmount: Number(p.totalCost || 0),
          paidAmount: Number(p.paidAmount || 0),
          remainingDue: due,
          status: Number(p.paidAmount || 0) > 0 ? 'Partial' : 'Unpaid',
          linkedPurchaseId: p.id,
          paymentHistory: [],
          createdAt: p.date,
          updatedAt: p.date,
        });
      });
    return list.filter((x) => categoryScope === 'All' || x.businessCategory === categoryScope);
  }, [financePayables, purchases, suppliers, categoryScope]);

  const derivedReceivables = useMemo(() => {
    const linkedOrders = new Set(financeReceivables.map((r) => r.linkedOrderId).filter(Boolean));
    const linkedBookings = new Set(financeReceivables.map((r) => r.linkedBookingId).filter(Boolean));
    const list: FinanceReceivableRecord[] = [...financeReceivables];

    orders
      .filter(
        (o) =>
          !o.deletedAt &&
          !linkedOrders.has(o.id) &&
          !['Cancelled', 'Delivery Cancel', 'Return', 'Returned', 'Delivered'].includes(o.status)
      )
      .forEach((o) => {
        const due = Math.max(0, Number(o.due ?? o.total - (o.advance || 0)));
        if (due <= 0) return;
        list.push({
          id: `REC-ORD-${o.id}`,
          invoiceNumber: o.invoiceNo || o.orderNumber || `INV-${o.id}`,
          customerType: o.paymentMethod === 'Cash on Delivery' ? 'Courier COD' : 'Customer',
          partyName: o.customer,
          partyPhone: o.phone,
          businessCategory: 'All',
          invoiceDate: (o.date || '').slice(0, 10),
          dueDate: (o.date || '').slice(0, 10),
          totalAmount: Number(o.total || 0),
          receivedAmount: Number(o.advance || 0),
          remainingDue: due,
          status: Number(o.advance || 0) > 0 ? 'Partial' : 'Unpaid',
          linkedOrderId: o.id,
          collectionHistory: [],
          createdAt: o.date,
          updatedAt: o.date,
        });
      });

    beautyBookings
      .filter((b) => !linkedBookings.has(b.id) && !['Cancelled', 'Rejected', 'No Show'].includes(b.status) && Number(b.remainingAmount || 0) > 0)
      .forEach((b) => {
        list.push({
          id: `REC-BP-${b.id}`,
          invoiceNumber: b.bookingNumber || b.id,
          customerType: 'Beauty Parlour',
          partyName: b.customerName,
          partyPhone: b.customerPhone,
          businessCategory: 'Beauty Parlour',
          invoiceDate: (b.date || b.createdAt).slice(0, 10),
          dueDate: (b.date || b.createdAt).slice(0, 10),
          totalAmount: Number(b.totalAmount || 0),
          receivedAmount: Number(b.paidAmount || 0),
          remainingDue: Number(b.remainingAmount || 0),
          status: Number(b.paidAmount || 0) > 0 ? 'Partial' : 'Unpaid',
          linkedBookingId: b.id,
          collectionHistory: [],
          createdAt: b.createdAt,
          updatedAt: b.createdAt,
        });
      });

    return list.filter((x) => categoryScope === 'All' || x.businessCategory === categoryScope);
  }, [financeReceivables, orders, beautyBookings, categoryScope]);

  const handleCreateBill = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Math.max(0, Number(billAmount) || 0);
    if (!billVendorName.trim() || total <= 0) return;
    const now = new Date().toISOString();
    const rec: FinancePayableRecord = {
      id: `PAY-${Date.now()}`,
      billNumber: `BILL-${Date.now().toString().slice(-5)}`,
      vendorType: billVendorType,
      vendorName: billVendorName.trim(),
      businessCategory: billCategory,
      billDate: now.slice(0, 10),
      dueDate: billDueDate,
      totalAmount: total,
      paidAmount: 0,
      remainingDue: total,
      status: 'Unpaid',
      notes: billNotes.trim() || undefined,
      paymentHistory: [],
      createdAt: now,
      updatedAt: now,
    };
    onSaveFinancePayables([rec, ...financePayables]);
    setBillModalOpen(false);
    setBillVendorName('');
    setBillAmount('');
    setBillNotes('');
    onNotify?.('success', `Payable bill ${rec.billNumber} created.`);
  };

  const handleCreateReceivable = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Math.max(0, Number(recAmount) || 0);
    if (!recPartyName.trim() || total <= 0) return;
    const now = new Date().toISOString();
    const rec: FinanceReceivableRecord = {
      id: `REC-${Date.now()}`,
      invoiceNumber: `RCV-${Date.now().toString().slice(-5)}`,
      customerType: recType,
      partyName: recPartyName.trim(),
      businessCategory: recCategory,
      invoiceDate: now.slice(0, 10),
      dueDate: recDueDate,
      totalAmount: total,
      receivedAmount: 0,
      remainingDue: total,
      status: 'Unpaid',
      notes: recNotes.trim() || undefined,
      collectionHistory: [],
      createdAt: now,
      updatedAt: now,
    };
    onSaveFinanceReceivables([rec, ...financeReceivables]);
    setRecModalOpen(false);
    setRecPartyName('');
    setRecAmount('');
    setRecNotes('');
    onNotify?.('success', `Receivable ${rec.invoiceNumber} created.`);
  };

  const handleSettlePayableSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlePayable) return;
    const amt = Math.min(settlePayable.remainingDue, Math.max(0, Number(payAmount) || 0));
    if (amt <= 0) return;
    const now = new Date().toISOString();
    const newPaid = settlePayable.paidAmount + amt;
    const newRemaining = Math.max(0, settlePayable.totalAmount - newPaid);
    const updated: FinancePayableRecord = {
      ...settlePayable,
      paidAmount: newPaid,
      remainingDue: newRemaining,
      status: newRemaining === 0 ? 'Paid' : 'Partial',
      paymentHistory: [
        ...settlePayable.paymentHistory,
        { id: `pm-${Date.now()}`, date: now.slice(0, 10), amount: amt, method: payMethod, accountId: payAccountId || undefined, reference: payRef || undefined, recordedBy: userName },
      ],
      updatedAt: now,
    };
    const exists = financePayables.some((p) => p.id === updated.id);
    onSaveFinancePayables(exists ? financePayables.map((p) => (p.id === updated.id ? updated : p)) : [updated, ...financePayables]);
    onSaveFinancialTransactions([
      {
        id: `TX-PAY-${Date.now()}`,
        transactionCode: `VP-${Date.now().toString().slice(-5)}`,
        date: now.slice(0, 10),
        type: 'Purchase Payment',
        businessCategory: settlePayable.businessCategory,
        partyName: settlePayable.vendorName,
        referenceType: 'Purchase',
        referenceId: settlePayable.billNumber,
        paymentMethod: payMethod,
        accountId: payAccountId || undefined,
        amount: amt,
        fee: 0,
        netAmount: amt,
        status: 'Completed',
        trxId: payRef || undefined,
        notes: `Bill ${settlePayable.billNumber} payment`,
        createdBy: userName,
        createdAt: now,
      },
      ...financialTransactions,
    ]);
    setSettlePayable(null);
    setPayAmount('');
    setPayRef('');
    onNotify?.('success', `Paid ৳${amt.toLocaleString()} toward ${updated.billNumber}.`);
  };

  const handleSettleReceivableSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settleReceivable) return;
    const amt = Math.min(settleReceivable.remainingDue, Math.max(0, Number(payAmount) || 0));
    if (amt <= 0) return;
    const now = new Date().toISOString();
    const newRec = settleReceivable.receivedAmount + amt;
    const newRemaining = Math.max(0, settleReceivable.totalAmount - newRec);
    const updated: FinanceReceivableRecord = {
      ...settleReceivable,
      receivedAmount: newRec,
      remainingDue: newRemaining,
      status: newRemaining === 0 ? 'Paid' : 'Partial',
      collectionHistory: [
        ...settleReceivable.collectionHistory,
        { id: `rc-${Date.now()}`, date: now.slice(0, 10), amount: amt, method: payMethod, accountId: payAccountId || undefined, reference: payRef || undefined, recordedBy: userName },
      ],
      updatedAt: now,
    };
    const exists = financeReceivables.some((r) => r.id === updated.id);
    onSaveFinanceReceivables(exists ? financeReceivables.map((r) => (r.id === updated.id ? updated : r)) : [updated, ...financeReceivables]);
    onSaveFinancialTransactions([
      {
        id: `TX-RCV-${Date.now()}`,
        transactionCode: `RC-${Date.now().toString().slice(-5)}`,
        date: now.slice(0, 10),
        type: 'Sales Payment',
        businessCategory: settleReceivable.businessCategory,
        partyName: settleReceivable.partyName,
        referenceType: 'Order',
        referenceId: settleReceivable.invoiceNumber,
        paymentMethod: payMethod,
        accountId: payAccountId || undefined,
        amount: amt,
        fee: 0,
        netAmount: amt,
        status: 'Completed',
        trxId: payRef || undefined,
        notes: `Collection for ${settleReceivable.invoiceNumber}`,
        createdBy: userName,
        createdAt: now,
      },
      ...financialTransactions,
    ]);
    setSettleReceivable(null);
    setPayAmount('');
    setPayRef('');
    onNotify?.('success', `Collected ৳${amt.toLocaleString()} for ${updated.invoiceNumber}.`);
  };

  if (mode === 'refunds') {
    const refundedBookings = beautyBookings.filter((b) => Number(b.refundAmount || 0) > 0);
    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Payments &amp; Finance / Refunds &amp; Adjustments
            </div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
              <RefreshCw className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'রিফান্ড ও পেমেন্ট সমন্বয়' : 'Refunds & Payment Reversals'}</span>
            </h2>
          </div>
        </div>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">Return / Ref</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Method</th>
                  <th className="p-3 text-right">Refund Amount</th>
                  <th className="p-3">Reason</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {returns.length === 0 && refundedBookings.length === 0 ? (
                  <tr><td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">No refund records found.</td></tr>
                ) : (
                  <>
                    {returns.map((ret) => (
                      <tr key={ret.id}>
                        <td className="p-3 font-mono font-bold text-[#831843]">RF-{ret.id} (Order #{ret.orderId})</td>
                        <td className="p-3 font-semibold">{ret.customer || '—'}</td>
                        <td className="p-3">{ret.refundMethod || 'Cash'}</td>
                        <td className="p-3 text-right font-mono font-bold text-rose-500">৳{Number(ret.refundAmount || 0).toLocaleString()}</td>
                        <td className="p-3 text-[var(--admin-text-muted)]">{ret.reason}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-full bg-[var(--admin-surface-alt)] font-bold text-[10px]">{ret.status}</span>
                        </td>
                        <td className="p-3 text-right">
                          {onSaveReturn && ret.status !== 'Refunded' && ret.status !== 'Rejected' && (
                            <button
                              type="button"
                              onClick={() => {
                                onSaveReturn({ ...ret, status: 'Refunded', approvedBy: userName });
                                const now = new Date().toISOString();
                                onSaveFinancialTransactions([
                                  {
                                    id: `TX-RF-${ret.id}`,
                                    transactionCode: `RF-${ret.id}`,
                                    date: now.slice(0, 10),
                                    type: 'Refund',
                                    businessCategory: 'All',
                                    partyName: ret.customer || `Order #${ret.orderId}`,
                                    referenceType: 'Refund',
                                    referenceId: String(ret.id),
                                    paymentMethod: ret.refundMethod || 'Cash',
                                    amount: Number(ret.refundAmount || 0),
                                    fee: 0,
                                    netAmount: Number(ret.refundAmount || 0),
                                    status: 'Completed',
                                    notes: ret.reason,
                                    createdBy: userName,
                                    createdAt: now,
                                  },
                                  ...financialTransactions,
                                ]);
                                onNotify?.('success', `Refund RF-${ret.id} processed & logged.`);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer"
                            >
                              Mark Refunded
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {refundedBookings.map((b) => (
                      <tr key={`bp-${b.id}`}>
                        <td className="p-3 font-mono font-bold text-[#831843]">{b.bookingNumber}</td>
                        <td className="p-3">{b.customerName} ({b.customerPhone})</td>
                        <td className="p-3">Beauty Parlour</td>
                        <td className="p-3 text-right font-mono font-bold text-rose-500">৳{Number(b.refundAmount || 0).toLocaleString()}</td>
                        <td className="p-3 text-[var(--admin-text-muted)]">{b.cancellationReason || b.refundStatus || 'Cancelled booking'}</td>
                        <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-[var(--admin-surface-alt)] font-bold text-[10px]">{b.refundStatus || 'Refunded'}</span></td>
                        <td className="p-3 text-right text-[var(--admin-text-muted)]">Beauty Booking</td>
                      </tr>
                    ))}
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'receivables') {
    const totalReceivableDue = derivedReceivables.reduce((s, r) => s + Number(r.remainingDue || 0), 0);
    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Payments &amp; Finance / Receivables &amp; COD Settlements
            </div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
              <ArrowUpRight className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'প্রাপ্য হিসাব ও সিওডি সেটেলমেন্ট' : 'Receivables & COD Settlements'}</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setReceivableTab('ledger')}
              className={`px-3 py-2 rounded-xl border font-bold cursor-pointer ${receivableTab === 'ledger' ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]' : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'}`}
            >
              Receivables Ledger (৳{totalReceivableDue.toLocaleString()})
            </button>
            <button
              type="button"
              onClick={() => setReceivableTab('cod')}
              className={`px-3 py-2 rounded-xl border font-bold cursor-pointer ${receivableTab === 'cod' ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]' : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'}`}
            >
              COD Settlements
            </button>
            {receivableTab === 'ledger' && (
              <button
                type="button"
                onClick={() => setRecModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Receivable
              </button>
            )}
          </div>
        </div>

        {receivableTab === 'cod' ? (
          <CodSettlementView
            settlements={settlements}
            orders={orders}
            actorName={userName}
            onSaveSettlement={onSaveSettlement || (() => {})}
            onNotify={onNotify}
            lang={lang}
          />
        ) : (
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
            <div className="p-3 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--admin-surface-alt)]">
              <div className="flex flex-wrap gap-1.5">
                {BUSINESS_CATEGORY_SCOPES.map((c) => (
                  <button key={c} type="button" onClick={() => setCategoryScope(c)} className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${categoryScope === c ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]' : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'}`}>
                    {c}
                  </button>
                ))}
              </div>
              <span className="font-mono font-bold text-amber-500">Total Due: ৳{totalReceivableDue.toLocaleString()}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                  <tr>
                    <th className="p-3">Invoice</th>
                    <th className="p-3">Party</th>
                    <th className="p-3">Division</th>
                    <th className="p-3">Due Date</th>
                    <th className="p-3 text-right">Total</th>
                    <th className="p-3 text-right">Received</th>
                    <th className="p-3 text-right">Remaining Due</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {derivedReceivables.length === 0 ? (
                    <tr><td colSpan={9} className="p-8 text-center text-[var(--admin-text-muted)]">No outstanding receivables found.</td></tr>
                  ) : (
                    derivedReceivables.map((r) => (
                      <tr key={r.id}>
                        <td className="p-3 font-mono font-bold text-[#831843]">{r.invoiceNumber}</td>
                        <td className="p-3"><div className="font-semibold">{r.partyName}</div><div className="text-[10px] text-[var(--admin-text-muted)]">{r.customerType} {r.partyPhone || ''}</div></td>
                        <td className="p-3">{r.businessCategory}</td>
                        <td className="p-3 font-mono">{r.dueDate}</td>
                        <td className="p-3 text-right font-mono">৳{r.totalAmount.toLocaleString()}</td>
                        <td className="p-3 text-right font-mono text-emerald-500">৳{r.receivedAmount.toLocaleString()}</td>
                        <td className="p-3 text-right font-mono font-bold text-amber-500">৳{r.remainingDue.toLocaleString()}</td>
                        <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-[var(--admin-surface-alt)] font-bold text-[10px]">{r.status}</span></td>
                        <td className="p-3 text-right">
                          {r.remainingDue > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setSettleReceivable(r);
                                setPayAmount(String(r.remainingDue));
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer"
                            >
                              Collect
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {recModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setRecModalOpen(false)}>
            <form onSubmit={handleCreateReceivable} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
                <h3 className="font-bold text-sm">Add Customer / Partner Receivable</h3>
                <button type="button" onClick={() => setRecModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={recType} onChange={(e) => setRecType(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {['Customer', 'Courier COD', 'Beauty Parlour', 'Wholesale', 'Other'].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <select value={recCategory} onChange={(e) => setRecCategory(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input required placeholder="Party Name *" value={recPartyName} onChange={(e) => setRecPartyName(e.target.value)} className="col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
                <input type="number" required min={1} placeholder="Total Amount (৳) *" value={recAmount} onChange={(e) => setRecAmount(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
                <input type="date" value={recDueDate} onChange={(e) => setRecDueDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
                <input placeholder="Notes" value={recNotes} onChange={(e) => setRecNotes(e.target.value)} className="col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRecModalOpen(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer">Save Receivable</button>
              </div>
            </form>
          </div>
        )}

        {settleReceivable && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSettleReceivable(null)}>
            <form onSubmit={handleSettleReceivableSubmit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
                <h3 className="font-bold text-sm">Collect Payment — {settleReceivable.invoiceNumber}</h3>
                <button type="button" onClick={() => setSettleReceivable(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <input type="number" required min={1} max={settleReceivable.remainingDue} value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                {['Cash', 'bKash', 'Nagad', 'Bank Transfer', 'Card'].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <select value={payAccountId} onChange={(e) => setPayAccountId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <option value="">Cash Drawer / Unlinked</option>
                {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>{a.provider} · {a.accountTitle}</option>)}
              </select>
              <input placeholder="Reference / TrxID" value={payRef} onChange={(e) => setPayRef(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSettleReceivable(null)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer">Confirm Collection</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Payables Mode
  const totalPayableDue = derivedPayables.reduce((s, p) => s + Number(p.remainingDue || 0), 0);
  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
            Payments &amp; Finance / Accounts Payable
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
            <ArrowDownRight className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'প্রদেয় ও সাপ্লায়ার পেমেন্টস' : 'Supplier Bills & Accounts Payable'}</span>
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
          <button
            type="button"
            onClick={() => setBillModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Supplier Bill
          </button>
        </div>
      </div>

      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
        <div className="p-3 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--admin-surface-alt)]">
          <div className="flex flex-wrap gap-1.5">
            {BUSINESS_CATEGORY_SCOPES.map((c) => (
              <button key={c} type="button" onClick={() => setCategoryScope(c)} className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${categoryScope === c ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]' : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'}`}>
                {c}
              </button>
            ))}
          </div>
          <span className="font-mono font-bold text-rose-500">Outstanding Payable: ৳{totalPayableDue.toLocaleString()}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr>
                <th className="p-3">Bill Ref</th>
                <th className="p-3">Vendor / Payee</th>
                <th className="p-3">Division</th>
                <th className="p-3">Due Date</th>
                <th className="p-3 text-right">Total</th>
                <th className="p-3 text-right">Paid</th>
                <th className="p-3 text-right">Remaining Due</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {derivedPayables.length === 0 ? (
                <tr><td colSpan={9} className="p-8 text-center text-[var(--admin-text-muted)]">No supplier bills or payables outstanding.</td></tr>
              ) : (
                derivedPayables.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-mono font-bold text-[#831843]">{p.billNumber}</td>
                    <td className="p-3"><div className="font-semibold">{p.vendorName}</div><div className="text-[10px] text-[var(--admin-text-muted)]">{p.vendorType}</div></td>
                    <td className="p-3">{p.businessCategory}</td>
                    <td className="p-3 font-mono">{p.dueDate}</td>
                    <td className="p-3 text-right font-mono">৳{p.totalAmount.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono text-emerald-500">৳{p.paidAmount.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono font-bold text-rose-500">৳{p.remainingDue.toLocaleString()}</td>
                    <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-[var(--admin-surface-alt)] font-bold text-[10px]">{p.status}</span></td>
                    <td className="p-3 text-right">
                      {p.remainingDue > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSettlePayable(p);
                            setPayAmount(String(p.remainingDue));
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer inline-flex items-center gap-1"
                        >
                          <Wallet className="w-3 h-3" /> Pay
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {billModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setBillModalOpen(false)}>
          <form onSubmit={handleCreateBill} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Record Vendor / Payable Bill</h3>
              <button type="button" onClick={() => setBillModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select value={billVendorType} onChange={(e) => setBillVendorType(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                {['Supplier', 'Courier', 'Operational', 'Staff Salary', 'Other'].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={billCategory} onChange={(e) => setBillCategory(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input required placeholder="Vendor / Payee Name *" value={billVendorName} onChange={(e) => setBillVendorName(e.target.value)} className="col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              <input type="number" required min={1} placeholder="Total Bill (৳) *" value={billAmount} onChange={(e) => setBillAmount(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              <input type="date" value={billDueDate} onChange={(e) => setBillDueDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              <input placeholder="Notes" value={billNotes} onChange={(e) => setBillNotes(e.target.value)} className="col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBillModalOpen(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer">Save Bill</button>
            </div>
          </form>
        </div>
      )}

      {settlePayable && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSettlePayable(null)}>
          <form onSubmit={handleSettlePayableSubmit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Record Bill Payment — {settlePayable.billNumber}</h3>
              <button type="button" onClick={() => setSettlePayable(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input type="number" required min={1} max={settlePayable.remainingDue} value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              {['Bank Transfer', 'bKash', 'Nagad', 'Cash'].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <select value={payAccountId} onChange={(e) => setPayAccountId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <option value="">Cash Drawer / Unlinked</option>
              {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>{a.provider} · {a.accountTitle}</option>)}
            </select>
            <input placeholder="Reference / Voucher No" value={payRef} onChange={(e) => setPayRef(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSettlePayable(null)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer">Pay Now</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
