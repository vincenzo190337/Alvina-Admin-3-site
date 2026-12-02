import React, { useMemo, useState } from 'react';
import {
  BankMfsAccount,
  BeautyBooking,
  BusinessCategoryScope,
  CodSettlement,
  FinanceCashMovement,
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
  adjustBankOrCashBalance,
  maskAccountNumber,
  printHtmlViaIframe,
  readFileAsDataUrl,
} from '../utils/financeHelpers';
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  Printer,
  RefreshCw,
  Upload,
  Wallet,
  X,
} from 'lucide-react';

interface FinancePayablesReceivablesRefundsViewProps {
  mode: 'payables' | 'receivables' | 'refunds' | 'cod';
  orders: Order[];
  purchases: PurchaseOrder[];
  suppliers: Supplier[];
  returns: ReturnRefund[];
  settlements: CodSettlement[];
  beautyBookings?: BeautyBooking[];
  bankMfsAccounts: BankMfsAccount[];
  onSaveBankMfsAccounts?: (next: BankMfsAccount[]) => void;
  financeCashMovements?: FinanceCashMovement[];
  onSaveFinanceCashMovements?: (next: FinanceCashMovement[]) => void;
  financePayables: FinancePayableRecord[];
  onSaveFinancePayables: (next: FinancePayableRecord[]) => void;
  financeReceivables: FinanceReceivableRecord[];
  onSaveFinanceReceivables: (next: FinanceReceivableRecord[]) => void;
  financialTransactions: FinancialTransactionRecord[];
  onSaveFinancialTransactions: (next: FinancialTransactionRecord[]) => void;
  onSaveOrder?: (order: Order) => void;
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
  onSaveBankMfsAccounts,
  financeCashMovements = [],
  onSaveFinanceCashMovements,
  financePayables,
  onSaveFinancePayables,
  financeReceivables,
  onSaveFinanceReceivables,
  financialTransactions,
  onSaveFinancialTransactions,
  onSaveOrder,
  onSaveSettlement,
  onSaveReturn,
  userName = 'Admin',
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);
  const [categoryScope, setCategoryScope] = useState<BusinessCategoryScope>('All');
  const [codTargetAccountId, setCodTargetAccountId] = useState('');

  // Create / Edit Payable Bill modal
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<FinancePayableRecord | null>(null);
  const [billVendorType, setBillVendorType] = useState<FinancePayableRecord['vendorType']>('Supplier');
  const [billVendorName, setBillVendorName] = useState('');
  const [billCategory, setBillCategory] = useState<BusinessCategoryScope>('All');
  const [billDueDate, setBillDueDate] = useState(todayStr);
  const [billAmount, setBillAmount] = useState('');
  const [billNotes, setBillNotes] = useState('');
  const [billAttachName, setBillAttachName] = useState('');
  const [billAttachUrl, setBillAttachUrl] = useState('');

  // Create / Edit Receivable Invoice modal
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<FinanceReceivableRecord | null>(null);
  const [recType, setRecType] = useState<FinanceReceivableRecord['customerType']>('Customer');
  const [recPartyName, setRecPartyName] = useState('');
  const [recCategory, setRecCategory] = useState<BusinessCategoryScope>('All');
  const [recDueDate, setRecDueDate] = useState(todayStr);
  const [recAmount, setRecAmount] = useState('');
  const [recNotes, setRecNotes] = useState('');
  const [recAttachName, setRecAttachName] = useState('');
  const [recAttachUrl, setRecAttachUrl] = useState('');

  // Detail & History Modals
  const [viewPayable, setViewPayable] = useState<FinancePayableRecord | null>(null);
  const [viewReceivable, setViewReceivable] = useState<FinanceReceivableRecord | null>(null);

  // Partial / Full Payment Modal (Payable or Receivable)
  const [settlePayable, setSettlePayable] = useState<FinancePayableRecord | null>(null);
  const [settleReceivable, setSettleReceivable] = useState<FinanceReceivableRecord | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Bank Transfer');
  const [payAccountId, setPayAccountId] = useState('');
  const [payRef, setPayRef] = useState('');

  // Refunds Modals
  const [createRefundOpen, setCreateRefundOpen] = useState(false);
  const [rfType, setRfType] = useState<'Order' | 'Product' | 'Partial' | 'Full' | 'POS' | 'Payment Refund'>('Order');
  const [rfCustomer, setRfCustomer] = useState('');
  const [rfOrderId, setRfOrderId] = useState('');
  const [rfAmount, setRfAmount] = useState('');
  const [rfMethod, setRfMethod] = useState('Cash');
  const [rfAccountId, setRfAccountId] = useState('');
  const [rfReason, setRfReason] = useState('');
  const [rejectRefundTarget, setRejectRefundTarget] = useState<ReturnRefund | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processRefundTarget, setProcessRefundTarget] = useState<ReturnRefund | null>(null);
  const [viewRefundTarget, setViewRefundTarget] = useState<ReturnRefund | null>(null);

  const derivedPayables = useMemo(() => {
    const linkedPurchaseIds = new Set(financePayables.map((p) => p.linkedPurchaseId).filter(Boolean));
    const list: FinancePayableRecord[] = financePayables.map((p) => ({
      ...p,
      status: p.remainingDue > 0 && p.dueDate < todayStr && p.status !== 'Paid' ? 'Overdue' : p.status,
    }));
    purchases
      .filter((p) => !linkedPurchaseIds.has(p.id))
      .forEach((p) => {
        const due = Math.max(0, Number(p.totalCost || 0) - Number(p.paidAmount || 0));
        if (due <= 0) return;
        const sup = suppliers.find((s) => s.id === p.supplierId || s.companyName === p.supplierName);
        const dueDate = (p.date || todayStr).slice(0, 10);
        list.push({
          id: `PAY-PO-${p.id}`,
          billNumber: p.invoiceNo || `PO-${p.id}`,
          vendorType: 'Supplier',
          vendorName: p.supplierName || sup?.companyName || 'Supplier',
          vendorPhone: sup?.phone,
          businessCategory: 'All',
          billDate: (p.date || '').slice(0, 10),
          dueDate,
          totalAmount: Number(p.totalCost || 0),
          paidAmount: Number(p.paidAmount || 0),
          remainingDue: due,
          status: dueDate < todayStr ? 'Overdue' : Number(p.paidAmount || 0) > 0 ? 'Partial' : 'Unpaid',
          linkedPurchaseId: p.id,
          paymentHistory: [],
          createdAt: p.date,
          updatedAt: p.date,
        });
      });
    return list.filter((x) => categoryScope === 'All' || x.businessCategory === categoryScope);
  }, [financePayables, purchases, suppliers, categoryScope, todayStr]);

  const derivedReceivables = useMemo(() => {
    const linkedOrders = new Set(financeReceivables.map((r) => r.linkedOrderId).filter(Boolean));
    const linkedBookings = new Set(financeReceivables.map((r) => r.linkedBookingId).filter(Boolean));
    const list: FinanceReceivableRecord[] = financeReceivables.map((r) => ({
      ...r,
      status: r.remainingDue > 0 && r.dueDate < todayStr && r.status !== 'Paid' ? 'Overdue' : r.status,
    }));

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
        const dueDate = (o.date || todayStr).slice(0, 10);
        list.push({
          id: `REC-ORD-${o.id}`,
          invoiceNumber: o.invoiceNo || o.orderNumber || `INV-${o.id}`,
          customerType: o.paymentMethod === 'Cash on Delivery' ? 'Courier COD' : o.source === 'Showroom POS' ? 'POS' : 'Customer',
          partyName: o.customer,
          partyPhone: o.phone,
          businessCategory: 'All',
          invoiceDate: (o.date || '').slice(0, 10),
          dueDate,
          totalAmount: Number(o.total || 0),
          receivedAmount: Number(o.advance || 0),
          remainingDue: due,
          status: dueDate < todayStr ? 'Overdue' : Number(o.advance || 0) > 0 ? 'Partial' : 'Unpaid',
          linkedOrderId: o.id,
          collectionHistory: [],
          createdAt: o.date,
          updatedAt: o.date,
        });
      });

    beautyBookings
      .filter((b) => !linkedBookings.has(b.id) && !['Cancelled', 'Rejected', 'No Show'].includes(b.status) && Number(b.remainingAmount || 0) > 0)
      .forEach((b) => {
        const dueDate = (b.date || b.createdAt).slice(0, 10);
        list.push({
          id: `REC-BP-${b.id}`,
          invoiceNumber: b.bookingNumber || b.id,
          customerType: 'Beauty Parlour',
          partyName: b.customerName,
          partyPhone: b.customerPhone,
          businessCategory: 'Beauty Parlour',
          invoiceDate: (b.date || b.createdAt).slice(0, 10),
          dueDate,
          totalAmount: Number(b.totalAmount || 0),
          receivedAmount: Number(b.paidAmount || 0),
          remainingDue: Number(b.remainingAmount || 0),
          status: dueDate < todayStr ? 'Overdue' : Number(b.paidAmount || 0) > 0 ? 'Partial' : 'Unpaid',
          linkedBookingId: b.id,
          collectionHistory: [],
          createdAt: b.createdAt,
          updatedAt: b.createdAt,
        });
      });

    return list.filter((x) => categoryScope === 'All' || x.businessCategory === categoryScope);
  }, [financeReceivables, orders, beautyBookings, categoryScope, todayStr]);

  const handleOpenAddBill = () => {
    setEditingBill(null);
    setBillVendorType('Supplier');
    setBillVendorName('');
    setBillCategory('All');
    setBillDueDate(todayStr);
    setBillAmount('');
    setBillNotes('');
    setBillAttachName('');
    setBillAttachUrl('');
    setBillModalOpen(true);
  };

  const handleOpenEditBill = (p: FinancePayableRecord) => {
    setEditingBill(p);
    setBillVendorType(p.vendorType);
    setBillVendorName(p.vendorName);
    setBillCategory(p.businessCategory);
    setBillDueDate(p.dueDate);
    setBillAmount(String(p.totalAmount));
    setBillNotes(p.notes || '');
    setBillAttachName(p.invoiceAttachmentName || '');
    setBillAttachUrl(p.invoiceAttachmentUrl || '');
    setBillModalOpen(true);
  };

  const handleSaveBill = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Math.max(0, Number(billAmount) || 0);
    if (!billVendorName.trim() || total <= 0) return;
    const now = new Date().toISOString();

    if (editingBill) {
      const remaining = Math.max(0, total - editingBill.paidAmount);
      const updated: FinancePayableRecord = {
        ...editingBill,
        vendorType: billVendorType,
        vendorName: billVendorName.trim(),
        businessCategory: billCategory,
        dueDate: billDueDate,
        totalAmount: total,
        remainingDue: remaining,
        status: remaining === 0 ? 'Paid' : billDueDate < todayStr ? 'Overdue' : editingBill.paidAmount > 0 ? 'Partial' : 'Unpaid',
        notes: billNotes.trim() || undefined,
        invoiceAttachmentName: billAttachName || editingBill.invoiceAttachmentName,
        invoiceAttachmentUrl: billAttachUrl || editingBill.invoiceAttachmentUrl,
        updatedAt: now,
      };
      const exists = financePayables.some((x) => x.id === updated.id);
      onSaveFinancePayables(exists ? financePayables.map((x) => (x.id === updated.id ? updated : x)) : [updated, ...financePayables]);
      setBillModalOpen(false);
      onNotify?.('success', `Payable bill ${updated.billNumber} updated.`);
      return;
    }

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
      status: billDueDate < todayStr ? 'Overdue' : 'Unpaid',
      notes: billNotes.trim() || undefined,
      invoiceAttachmentName: billAttachName || undefined,
      invoiceAttachmentUrl: billAttachUrl || undefined,
      paymentHistory: [],
      createdAt: now,
      updatedAt: now,
    };
    onSaveFinancePayables([rec, ...financePayables]);
    setBillModalOpen(false);
    onNotify?.('success', `Payable bill ${rec.billNumber} created.`);
  };

  const handleOpenAddRec = () => {
    setEditingRec(null);
    setRecType('Customer');
    setRecPartyName('');
    setRecCategory('All');
    setRecDueDate(todayStr);
    setRecAmount('');
    setRecNotes('');
    setRecAttachName('');
    setRecAttachUrl('');
    setRecModalOpen(true);
  };

  const handleOpenEditRec = (r: FinanceReceivableRecord) => {
    setEditingRec(r);
    setRecType(r.customerType);
    setRecPartyName(r.partyName);
    setRecCategory(r.businessCategory);
    setRecDueDate(r.dueDate);
    setRecAmount(String(r.totalAmount));
    setRecNotes(r.notes || '');
    setRecAttachName(r.invoiceAttachmentName || '');
    setRecAttachUrl(r.invoiceAttachmentUrl || '');
    setRecModalOpen(true);
  };

  const handleSaveReceivable = (e: React.FormEvent) => {
    e.preventDefault();
    const total = Math.max(0, Number(recAmount) || 0);
    if (!recPartyName.trim() || total <= 0) return;
    const now = new Date().toISOString();

    if (editingRec) {
      const remaining = Math.max(0, total - editingRec.receivedAmount);
      const updated: FinanceReceivableRecord = {
        ...editingRec,
        customerType: recType,
        partyName: recPartyName.trim(),
        businessCategory: recCategory,
        dueDate: recDueDate,
        totalAmount: total,
        remainingDue: remaining,
        status: remaining === 0 ? 'Paid' : recDueDate < todayStr ? 'Overdue' : editingRec.receivedAmount > 0 ? 'Partial' : 'Unpaid',
        notes: recNotes.trim() || undefined,
        invoiceAttachmentName: recAttachName || editingRec.invoiceAttachmentName,
        invoiceAttachmentUrl: recAttachUrl || editingRec.invoiceAttachmentUrl,
        updatedAt: now,
      };
      const exists = financeReceivables.some((x) => x.id === updated.id);
      onSaveFinanceReceivables(exists ? financeReceivables.map((x) => (x.id === updated.id ? updated : x)) : [updated, ...financeReceivables]);
      setRecModalOpen(false);
      onNotify?.('success', `Receivable ${updated.invoiceNumber} updated.`);
      return;
    }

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
      status: recDueDate < todayStr ? 'Overdue' : 'Unpaid',
      notes: recNotes.trim() || undefined,
      invoiceAttachmentName: recAttachName || undefined,
      invoiceAttachmentUrl: recAttachUrl || undefined,
      collectionHistory: [],
      createdAt: now,
      updatedAt: now,
    };
    onSaveFinanceReceivables([rec, ...financeReceivables]);
    setRecModalOpen(false);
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

    adjustBankOrCashBalance({
      direction: 'out',
      amount: amt,
      accountId: payAccountId || undefined,
      paymentMethod: payMethod,
      businessCategory: settlePayable.businessCategory,
      counterparty: settlePayable.vendorName,
      referenceNo: settlePayable.billNumber,
      notes: `Payable bill ${settlePayable.billNumber} settled`,
      actor: userName,
      bankMfsAccounts,
      onSaveBankMfsAccounts,
      financeCashMovements,
      onSaveFinanceCashMovements,
    });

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
        referenceNumber: payRef || settlePayable.billNumber,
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

    // Sync linked Order advance/due if applicable
    if (settleReceivable.linkedOrderId && onSaveOrder) {
      const ord = orders.find((o) => o.id === settleReceivable.linkedOrderId);
      if (ord) {
        onSaveOrder({
          ...ord,
          advance: Math.min(ord.total, Number(ord.advance || 0) + amt),
          due: Math.max(0, Number(ord.total || 0) - Math.min(ord.total, Number(ord.advance || 0) + amt)),
        });
      }
    }

    adjustBankOrCashBalance({
      direction: 'in',
      amount: amt,
      accountId: payAccountId || undefined,
      paymentMethod: payMethod,
      businessCategory: settleReceivable.businessCategory,
      counterparty: settleReceivable.partyName,
      referenceNo: settleReceivable.invoiceNumber,
      notes: `Receivable ${settleReceivable.invoiceNumber} collected`,
      actor: userName,
      bankMfsAccounts,
      onSaveBankMfsAccounts,
      financeCashMovements,
      onSaveFinanceCashMovements,
    });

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
        orderId: settleReceivable.linkedOrderId ? String(settleReceivable.linkedOrderId) : undefined,
        referenceNumber: payRef || settleReceivable.invoiceNumber,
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

  // Mode: Courier COD Settlement
  if (mode === 'cod') {
    const handleWrappedCodSave = (st: CodSettlement) => {
      onSaveSettlement?.(st);
      const isNew = !settlements.some((x) => x.id === st.id);
      if (isNew && Number(st.totalReceived || 0) > 0) {
        adjustBankOrCashBalance({
          direction: 'in',
          amount: Number(st.totalReceived || 0),
          accountId: codTargetAccountId || undefined,
          paymentMethod: st.paymentChannel || 'Bank Transfer',
          businessCategory: 'All',
          counterparty: st.courierName,
          referenceNo: st.settlementCode || st.referenceId,
          notes: `COD Settlement ${st.settlementCode || st.referenceId}`,
          actor: userName,
          bankMfsAccounts,
          onSaveBankMfsAccounts,
          financeCashMovements,
          onSaveFinanceCashMovements,
        });
      }
    };

    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-bold text-[var(--admin-text)]">Settlement Deposit Account (Treasury Balance Sync):</span>
            <span className="text-[var(--admin-text-muted)] ml-2">New COD payouts credit the selected account automatically.</span>
          </div>
          <select
            value={codTargetAccountId}
            onChange={(e) => setCodTargetAccountId(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
          >
            <option value="">Cash Drawer / Channel Default</option>
            {bankMfsAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.provider} · {a.accountTitle} ({maskAccountNumber(a.accountNumber)}) — ৳{a.balance.toLocaleString()}
              </option>
            ))}
          </select>
        </div>

        <CodSettlementView
          settlements={settlements}
          orders={orders}
          actorName={userName}
          onSaveSettlement={handleWrappedCodSave}
          onNotify={onNotify}
          lang={lang}
        />
      </div>
    );
  }

  // Mode: Refunds
  if (mode === 'refunds') {
    const refundedBookings = beautyBookings.filter((b) => Number(b.refundAmount || 0) > 0);
    const rfStats = {
      total: returns.reduce((s, r) => s + Number(r.refundAmount || 0), 0) + refundedBookings.reduce((s, b) => s + Number(b.refundAmount || 0), 0),
      pending: returns.filter((r) => r.status === 'Pending').length,
      approved: returns.filter((r) => r.status === 'Approved').length,
      completed: returns.filter((r) => r.status === 'Refunded').length + refundedBookings.length,
      rejected: returns.filter((r) => r.status === 'Rejected').length,
    };

    const handleCreateManualRefund = (e: React.FormEvent) => {
      e.preventDefault();
      if (!onSaveReturn) return;
      const amt = Math.max(0, Number(rfAmount) || 0);
      if (!rfCustomer.trim() || amt <= 0) return;
      const newRet: ReturnRefund = {
        id: Date.now(),
        orderId: rfOrderId.trim() || 'MANUAL',
        customer: rfCustomer.trim(),
        phone: 'N/A',
        productName: `${rfType} Refund`,
        reason: `[${rfType}] ${rfReason.trim() || 'Manual finance refund'}`,
        refundAmount: amt,
        refundMethod: (['bKash', 'Nagad', 'Store Credit', 'Bank'].includes(rfMethod) ? rfMethod : 'Bank') as ReturnRefund['refundMethod'],
        status: 'Pending',
        source: 'Admin',
        createdAt: todayStr,
      };
      onSaveReturn(newRet);
      setCreateRefundOpen(false);
      setRfCustomer('');
      setRfOrderId('');
      setRfAmount('');
      setRfReason('');
      onNotify?.('success', `Refund request RF-${newRet.id} created.`);
    };

    const handleCompleteRefund = (ret: ReturnRefund) => {
      if (!onSaveReturn) return;
      const now = new Date().toISOString();
      onSaveReturn({ ...ret, status: 'Refunded', approvedBy: userName });
      adjustBankOrCashBalance({
        direction: 'out',
        amount: Number(ret.refundAmount || 0),
        accountId: rfAccountId || undefined,
        paymentMethod: ret.refundMethod || 'Cash',
        businessCategory: 'All',
        counterparty: ret.customer || `Order #${ret.orderId}`,
        referenceNo: `RF-${ret.id}`,
        notes: `Refund RF-${ret.id} processed`,
        actor: userName,
        bankMfsAccounts,
        onSaveBankMfsAccounts,
        financeCashMovements,
        onSaveFinanceCashMovements,
      });
      onSaveFinancialTransactions([
        {
          id: `TX-RF-${ret.id}-${Date.now()}`,
          transactionCode: `RF-${ret.id}`,
          date: now.slice(0, 10),
          type: 'Refund',
          businessCategory: 'All',
          partyName: ret.customer || `Order #${ret.orderId}`,
          referenceType: 'Refund',
          referenceId: String(ret.id),
          orderId: ret.orderId ? String(ret.orderId) : undefined,
          paymentMethod: ret.refundMethod || 'Cash',
          accountId: rfAccountId || undefined,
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
      setProcessRefundTarget(null);
      setRfAccountId('');
      onNotify?.('success', `Refund RF-${ret.id} completed & balance deducted.`);
    };

    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Payments &amp; Reconciliation / Refunds
            </div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
              <RefreshCw className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'রিফান্ড ও পেমেন্ট সমন্বয়' : 'Refunds & Payment Reversals'}</span>
            </h2>
          </div>
          {onSaveReturn && (
            <button
              type="button"
              onClick={() => setCreateRefundOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#831843] border border-[#831843] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Create Refund Request
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Total Refunds</div>
            <div className="text-xl font-bold font-mono text-rose-500 mt-1">৳{rfStats.total.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Pending Review</div>
            <div className="text-xl font-bold font-mono text-amber-500 mt-1">{rfStats.pending}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Approved Queue</div>
            <div className="text-xl font-bold font-mono text-sky-500 mt-1">{rfStats.approved}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Completed</div>
            <div className="text-xl font-bold font-mono text-emerald-500 mt-1">{rfStats.completed}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Rejected</div>
            <div className="text-xl font-bold font-mono text-[var(--admin-text-muted)] mt-1">{rfStats.rejected}</div>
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
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {returns.length === 0 && refundedBookings.length === 0 ? (
                  <tr><td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">No refund records found.</td></tr>
                ) : (
                  <>
                    {returns.map((ret) => (
                      <tr key={ret.id}>
                        <td className="p-3 font-mono font-bold text-[#831843]">RF-{ret.id} {ret.orderId ? `(Order #${ret.orderId})` : ''}</td>
                        <td className="p-3 font-semibold">{ret.customer || '—'}</td>
                        <td className="p-3">{ret.refundMethod || 'Cash'}</td>
                        <td className="p-3 text-right font-mono font-bold text-rose-500">৳{Number(ret.refundAmount || 0).toLocaleString()}</td>
                        <td className="p-3 text-[var(--admin-text-muted)]">{ret.reason}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${ret.status === 'Refunded' ? 'bg-emerald-500/15 text-emerald-500' : ret.status === 'Approved' ? 'bg-sky-500/15 text-sky-500' : ret.status === 'Rejected' ? 'bg-rose-500/15 text-rose-500' : 'bg-amber-500/15 text-amber-500'}`}>
                            {ret.status}
                          </span>
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <div className="inline-flex gap-1">
                            <button type="button" onClick={() => setViewRefundTarget(ret)} className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer" title="View">
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {onSaveReturn && ret.status === 'Pending' && (
                              <>
                                <button type="button" onClick={() => { onSaveReturn({ ...ret, status: 'Approved', approvedBy: userName }); onNotify?.('success', `Refund RF-${ret.id} approved.`); }} className="px-2 py-1 rounded-lg bg-sky-500/15 text-sky-500 font-bold cursor-pointer">
                                  Approve
                                </button>
                                <button type="button" onClick={() => setRejectRefundTarget(ret)} className="px-2 py-1 rounded-lg bg-rose-500/15 text-rose-500 font-bold cursor-pointer">
                                  Reject
                                </button>
                              </>
                            )}
                            {onSaveReturn && (ret.status === 'Approved' || ret.status === 'Pending') && (
                              <button type="button" onClick={() => setProcessRefundTarget(ret)} className="px-2.5 py-1 rounded-lg bg-[#831843] text-white keep-white font-bold cursor-pointer">
                                Complete Payout
                              </button>
                            )}
                          </div>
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
                        <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-bold text-[10px]">{b.refundStatus || 'Refunded'}</span></td>
                        <td className="p-3 text-right text-[var(--admin-text-muted)]">Beauty Booking</td>
                      </tr>
                    ))}
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create Manual Refund Modal */}
        {createRefundOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setCreateRefundOpen(false)}>
            <form onSubmit={handleCreateManualRefund} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
                <h3 className="font-bold text-sm">Create Refund Request</h3>
                <button type="button" onClick={() => setCreateRefundOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={rfType} onChange={(e) => setRfType(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {['Order', 'Product', 'Partial', 'Full', 'POS', 'Payment Refund'].map((t) => <option key={t} value={t}>{t} Refund</option>)}
                </select>
                <select value={rfMethod} onChange={(e) => setRfMethod(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {['Cash', 'bKash', 'Nagad', 'Bank', 'Store Credit'].map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <input required placeholder="Customer Name *" value={rfCustomer} onChange={(e) => setRfCustomer(e.target.value)} className="col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
                <input type="number" required min={1} placeholder="Refund Amount (৳) *" value={rfAmount} onChange={(e) => setRfAmount(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
                <input placeholder="Order ID (Optional)" value={rfOrderId} onChange={(e) => setRfOrderId(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
                <input required placeholder="Refund Reason *" value={rfReason} onChange={(e) => setRfReason(e.target.value)} className="col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCreateRefundOpen(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer">Submit Request</button>
              </div>
            </form>
          </div>
        )}

        {/* Process Payout Modal */}
        {processRefundTarget && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setProcessRefundTarget(null)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
                <h3 className="font-bold text-sm">Complete Refund Payout — RF-{processRefundTarget.id}</h3>
                <button type="button" onClick={() => setProcessRefundTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div>Deduct <strong>৳{Number(processRefundTarget.refundAmount || 0).toLocaleString()}</strong> from treasury account:</div>
              <select value={rfAccountId} onChange={(e) => setRfAccountId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <option value="">Cash Drawer / Method Default</option>
                {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>{a.provider} · {a.accountTitle} ({maskAccountNumber(a.accountNumber)})</option>)}
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setProcessRefundTarget(null)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="button" onClick={() => handleCompleteRefund(processRefundTarget)} className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Refund Payout
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Reject Reason Modal */}
        {rejectRefundTarget && onSaveReturn && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setRejectRefundTarget(null)}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveReturn({ ...rejectRefundTarget, status: 'Rejected', reason: `${rejectRefundTarget.reason} (Rejected: ${rejectReason || 'Policy'})` });
                setRejectRefundTarget(null);
                setRejectReason('');
                onNotify?.('warning', `Refund RF-${rejectRefundTarget.id} rejected.`);
              }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
                <h3 className="font-bold text-sm">Reject Refund — RF-{rejectRefundTarget.id}</h3>
                <button type="button" onClick={() => setRejectRefundTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <input required value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Rejection reason..." className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRejectRefundTarget(null)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 text-white keep-white font-bold cursor-pointer">Reject Refund</button>
              </div>
            </form>
          </div>
        )}

        {/* View Refund Details Modal */}
        {viewRefundTarget && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setViewRefundTarget(null)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
                <h3 className="font-bold text-sm">Refund Detail — RF-{viewRefundTarget.id}</h3>
                <button type="button" onClick={() => setViewRefundTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="space-y-1.5 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div><strong>Customer:</strong> {viewRefundTarget.customer || '—'}</div>
                <div><strong>Order ID:</strong> #{viewRefundTarget.orderId}</div>
                <div><strong>Amount:</strong> <span className="font-mono font-bold text-rose-500">৳{Number(viewRefundTarget.refundAmount || 0).toLocaleString()}</span></div>
                <div><strong>Method:</strong> {viewRefundTarget.refundMethod || 'Cash'}</div>
                <div><strong>Status:</strong> {viewRefundTarget.status}</div>
                <div><strong>Reason:</strong> {viewRefundTarget.reason}</div>
                {viewRefundTarget.approvedBy && <div><strong>Handled By:</strong> {viewRefundTarget.approvedBy}</div>}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Mode: Receivables
  if (mode === 'receivables') {
    const rcvStats = {
      total: derivedReceivables.reduce((s, r) => s + Number(r.totalAmount || 0), 0),
      collected: derivedReceivables.reduce((s, r) => s + Number(r.receivedAmount || 0), 0),
      outstanding: derivedReceivables.reduce((s, r) => s + Number(r.remainingDue || 0), 0),
      overdue: derivedReceivables.filter((r) => r.remainingDue > 0 && r.dueDate < todayStr).reduce((s, r) => s + Number(r.remainingDue || 0), 0),
      dueToday: derivedReceivables.filter((r) => r.remainingDue > 0 && r.dueDate === todayStr).reduce((s, r) => s + Number(r.remainingDue || 0), 0),
    };

    const printReceivable = (r: FinanceReceivableRecord) => {
      printHtmlViaIframe(
        `Receivable Invoice — ${r.invoiceNumber}`,
        `<div class="summary-box">
          <div><strong>Invoice:</strong> <span class="mono">${r.invoiceNumber}</span> · <strong>Type:</strong> ${r.customerType}</div>
          <div><strong>Party:</strong> ${r.partyName} ${r.partyPhone || ''} · <strong>Due Date:</strong> <span class="mono">${r.dueDate}</span></div>
          <div><strong>Total:</strong> ৳${r.totalAmount.toLocaleString()} · <strong>Collected:</strong> ৳${r.receivedAmount.toLocaleString()} · <strong>Due:</strong> ৳${r.remainingDue.toLocaleString()}</div>
        </div>`
      );
    };

    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Payments &amp; Reconciliation / Receivables
            </div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
              <ArrowUpRight className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'প্রাপ্য হিসাব ও কালেকশন' : 'Accounts Receivable & Collections'}</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={handleOpenAddRec}
            className="px-4 py-2 rounded-xl bg-[#831843] border border-[#831843] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Receivable
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Total Receivables</div>
            <div className="text-xl font-bold font-mono mt-1">৳{rcvStats.total.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Collected</div>
            <div className="text-xl font-bold font-mono text-emerald-500 mt-1">৳{rcvStats.collected.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Outstanding Due</div>
            <div className="text-xl font-bold font-mono text-amber-500 mt-1">৳{rcvStats.outstanding.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Overdue</div>
            <div className="text-xl font-bold font-mono text-rose-500 mt-1">৳{rcvStats.overdue.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Due Today</div>
            <div className="text-xl font-bold font-mono text-sky-500 mt-1">৳{rcvStats.dueToday.toLocaleString()}</div>
          </div>
        </div>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-3 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--admin-surface-alt)]">
            <div className="flex flex-wrap gap-1.5">
              {BUSINESS_CATEGORY_SCOPES.map((c) => (
                <button key={c} type="button" onClick={() => setCategoryScope(c)} className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${categoryScope === c ? 'bg-[#831843] border-[#831843] text-white keep-white' : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'}`}>
                  {c}
                </button>
              ))}
            </div>
            <span className="font-mono font-bold text-amber-500">Outstanding: ৳{rcvStats.outstanding.toLocaleString()}</span>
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
                  <th className="p-3 text-right">Collected</th>
                  <th className="p-3 text-right">Remaining</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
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
                      <td className="p-3"><span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${r.status === 'Paid' ? 'bg-emerald-500/15 text-emerald-500' : r.status === 'Overdue' ? 'bg-rose-500/15 text-rose-500' : 'bg-[var(--admin-surface-alt)]'}`}>{r.status}</span></td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1">
                          <button type="button" onClick={() => setViewReceivable(r)} className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer" title="History"><Eye className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => handleOpenEditRec(r)} className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer" title="Edit"><Edit3 className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => printReceivable(r)} className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer" title="Print"><Printer className="w-3.5 h-3.5" /></button>
                          {r.remainingDue > 0 && (
                            <button
                              type="button"
                              onClick={() => { setSettleReceivable(r); setPayAmount(String(r.remainingDue)); }}
                              className="px-2.5 py-1 rounded-lg bg-[#831843] text-white keep-white font-bold cursor-pointer"
                            >
                              Collect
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
        </div>

        {/* Create/Edit Receivable Modal */}
        {recModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setRecModalOpen(false)}>
            <form onSubmit={handleSaveReceivable} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
                <h3 className="font-bold text-sm">{editingRec ? `Edit ${editingRec.invoiceNumber}` : 'Add Customer / Partner Receivable'}</h3>
                <button type="button" onClick={() => setRecModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={recType} onChange={(e) => setRecType(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {['Customer', 'POS', 'Courier COD', 'Beauty Parlour', 'Wholesale', 'Other'].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <select value={recCategory} onChange={(e) => setRecCategory(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input required placeholder="Party Name *" value={recPartyName} onChange={(e) => setRecPartyName(e.target.value)} className="col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
                <input type="number" required min={1} placeholder="Total Amount (৳) *" value={recAmount} onChange={(e) => setRecAmount(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
                <input type="date" value={recDueDate} onChange={(e) => setRecDueDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
                <input placeholder="Notes" value={recNotes} onChange={(e) => setRecNotes(e.target.value)} className="col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
                <label className="col-span-2 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer font-semibold">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{recAttachName || 'Upload Invoice Attachment'}</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      try {
                        const res = await readFileAsDataUrl(f);
                        setRecAttachName(res.name);
                        setRecAttachUrl(res.dataUrl);
                      } catch (err) {
                        onNotify?.('error', err instanceof Error ? err.message : 'Upload failed');
                      }
                    }}
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRecModalOpen(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer">Save Receivable</button>
              </div>
            </form>
          </div>
        )}

        {/* Collect Receivable Modal */}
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
                {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>{a.provider} · {a.accountTitle} ({maskAccountNumber(a.accountNumber)})</option>)}
              </select>
              <input placeholder="Reference / TrxID" value={payRef} onChange={(e) => setPayRef(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSettleReceivable(null)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer">Confirm Collection</button>
              </div>
            </form>
          </div>
        )}

        {/* Receivable History Modal */}
        {viewReceivable && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setViewReceivable(null)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
                <h3 className="font-bold text-sm">Receivable History — {viewReceivable.invoiceNumber}</h3>
                <button type="button" onClick={() => setViewReceivable(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div><strong>{viewReceivable.partyName}</strong> ({viewReceivable.customerType})</div>
                <div>Total: ৳{viewReceivable.totalAmount.toLocaleString()} · Collected: ৳{viewReceivable.receivedAmount.toLocaleString()} · Remaining: ৳{viewReceivable.remainingDue.toLocaleString()}</div>
                {viewReceivable.invoiceAttachmentName && <div className="text-emerald-500 mt-1">Attachment: {viewReceivable.invoiceAttachmentName}</div>}
              </div>
              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                {viewReceivable.collectionHistory.length === 0 ? (
                  <div className="text-center text-[var(--admin-text-muted)] py-4">No collections recorded yet.</div>
                ) : (
                  viewReceivable.collectionHistory.map((c) => (
                    <div key={c.id} className="p-2 rounded-lg bg-[var(--admin-surface-alt)] flex justify-between">
                      <span>{c.date} · {c.method} {c.reference ? `(${c.reference})` : ''} · By {c.recordedBy}</span>
                      <span className="font-mono font-bold text-emerald-500">৳{c.amount.toLocaleString()}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Payables Mode
  const payStats = {
    total: derivedPayables.reduce((s, p) => s + Number(p.totalAmount || 0), 0),
    paid: derivedPayables.reduce((s, p) => s + Number(p.paidAmount || 0), 0),
    unpaid: derivedPayables.reduce((s, p) => s + Number(p.remainingDue || 0), 0),
    overdue: derivedPayables.filter((p) => p.remainingDue > 0 && p.dueDate < todayStr).reduce((s, p) => s + Number(p.remainingDue || 0), 0),
    dueToday: derivedPayables.filter((p) => p.remainingDue > 0 && p.dueDate === todayStr).reduce((s, p) => s + Number(p.remainingDue || 0), 0),
    upcoming: derivedPayables.filter((p) => p.remainingDue > 0 && p.dueDate > todayStr).reduce((s, p) => s + Number(p.remainingDue || 0), 0),
  };

  const printPayableVoucher = (p: FinancePayableRecord) => {
    printHtmlViaIframe(
      `Payable Bill Voucher — ${p.billNumber}`,
      `<div class="summary-box">
        <div><strong>Bill Ref:</strong> <span class="mono">${p.billNumber}</span> · <strong>Vendor Type:</strong> ${p.vendorType}</div>
        <div><strong>Payee:</strong> ${p.vendorName} · <strong>Due Date:</strong> <span class="mono">${p.dueDate}</span></div>
        <div><strong>Total:</strong> ৳${p.totalAmount.toLocaleString()} · <strong>Paid:</strong> ৳${p.paidAmount.toLocaleString()} · <strong>Remaining:</strong> ৳${p.remainingDue.toLocaleString()}</div>
      </div>`
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
            Payments &amp; Reconciliation / Accounts Payable
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
            <ArrowDownRight className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'প্রদেয় ও সাপ্লায়ার পেমেন্টস' : 'Supplier Bills & Accounts Payable'}</span>
          </h2>
        </div>
        <button
          type="button"
          onClick={handleOpenAddBill}
          className="px-4 py-2 rounded-xl bg-[#831843] border border-[#831843] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Supplier / Vendor Bill
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <div className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Total Payables</div>
          <div className="text-lg font-bold font-mono mt-1">৳{payStats.total.toLocaleString()}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Paid</div>
          <div className="text-lg font-bold font-mono text-emerald-500 mt-1">৳{payStats.paid.toLocaleString()}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Unpaid</div>
          <div className="text-lg font-bold font-mono text-amber-500 mt-1">৳{payStats.unpaid.toLocaleString()}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Overdue</div>
          <div className="text-lg font-bold font-mono text-rose-500 mt-1">৳{payStats.overdue.toLocaleString()}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Due Today</div>
          <div className="text-lg font-bold font-mono text-sky-500 mt-1">৳{payStats.dueToday.toLocaleString()}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Upcoming</div>
          <div className="text-lg font-bold font-mono mt-1">৳{payStats.upcoming.toLocaleString()}</div>
        </div>
      </div>

      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
        <div className="p-3 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--admin-surface-alt)]">
          <div className="flex flex-wrap gap-1.5">
            {BUSINESS_CATEGORY_SCOPES.map((c) => (
              <button key={c} type="button" onClick={() => setCategoryScope(c)} className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${categoryScope === c ? 'bg-[#831843] border-[#831843] text-white keep-white' : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'}`}>
                {c}
              </button>
            ))}
          </div>
          <span className="font-mono font-bold text-rose-500">Outstanding Payable: ৳{payStats.unpaid.toLocaleString()}</span>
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
                <th className="p-3 text-right">Actions</th>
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
                    <td className="p-3"><span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${p.status === 'Paid' ? 'bg-emerald-500/15 text-emerald-500' : p.status === 'Overdue' ? 'bg-rose-500/15 text-rose-500' : 'bg-[var(--admin-surface-alt)]'}`}>{p.status}</span></td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1">
                        <button type="button" onClick={() => setViewPayable(p)} className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer" title="History"><Eye className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => handleOpenEditBill(p)} className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer" title="Edit Bill"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => printPayableVoucher(p)} className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer" title="Print Voucher"><Printer className="w-3.5 h-3.5" /></button>
                        {p.remainingDue > 0 && (
                          <button
                            type="button"
                            onClick={() => { setSettlePayable(p); setPayAmount(String(p.remainingDue)); }}
                            className="px-2.5 py-1 rounded-lg bg-[#831843] text-white keep-white font-bold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Wallet className="w-3 h-3" /> Pay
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
      </div>

      {/* Add/Edit Payable Bill Modal */}
      {billModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setBillModalOpen(false)}>
          <form onSubmit={handleSaveBill} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">{editingBill ? `Edit Bill ${editingBill.billNumber}` : 'Record Vendor / Payable Bill'}</h3>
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
              <label className="col-span-2 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer font-semibold">
                <Upload className="w-3.5 h-3.5" />
                <span>{billAttachName || 'Upload Supplier Invoice'}</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      const res = await readFileAsDataUrl(f);
                      setBillAttachName(res.name);
                      setBillAttachUrl(res.dataUrl);
                    } catch (err) {
                      onNotify?.('error', err instanceof Error ? err.message : 'Upload failed');
                    }
                  }}
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBillModalOpen(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer">Save Bill</button>
            </div>
          </form>
        </div>
      )}

      {/* Pay Bill Modal */}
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
              {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>{a.provider} · {a.accountTitle} ({maskAccountNumber(a.accountNumber)})</option>)}
            </select>
            <input placeholder="Reference / Voucher No" value={payRef} onChange={(e) => setPayRef(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSettlePayable(null)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer">Pay Now</button>
            </div>
          </form>
        </div>
      )}

      {/* Payable History Modal */}
      {viewPayable && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setViewPayable(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Payable History — {viewPayable.billNumber}</h3>
              <button type="button" onClick={() => setViewPayable(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div><strong>{viewPayable.vendorName}</strong> ({viewPayable.vendorType})</div>
              <div>Total: ৳{viewPayable.totalAmount.toLocaleString()} · Paid: ৳{viewPayable.paidAmount.toLocaleString()} · Remaining: ৳{viewPayable.remainingDue.toLocaleString()}</div>
              {viewPayable.invoiceAttachmentName && <div className="text-emerald-500 mt-1">Attachment: {viewPayable.invoiceAttachmentName}</div>}
            </div>
            <div className="space-y-1.5 max-h-52 overflow-y-auto">
              {viewPayable.paymentHistory.length === 0 ? (
                <div className="text-center text-[var(--admin-text-muted)] py-4">No payments recorded yet.</div>
              ) : (
                viewPayable.paymentHistory.map((h) => (
                  <div key={h.id} className="p-2 rounded-lg bg-[var(--admin-surface-alt)] flex justify-between">
                    <span>{h.date} · {h.method} {h.reference ? `(${h.reference})` : ''} · By {h.recordedBy}</span>
                    <span className="font-mono font-bold text-rose-500">৳{h.amount.toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
