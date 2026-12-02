import React, { useMemo, useState } from 'react';
import {
  BankMfsAccount,
  BusinessCategoryScope,
  CrmCustomer,
  FinanceAdvanceRecord,
  FinanceCashMovement,
  FinancialTransactionRecord,
  Supplier,
} from '../../../types';
import { BUSINESS_CATEGORY_SCOPES } from '../../../utils/businessCategory';
import {
  adjustBankOrCashBalance,
  maskAccountNumber,
  printHtmlViaIframe,
} from '../utils/financeHelpers';
import {
  ArrowLeftRight,
  History,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Wallet,
  X,
} from 'lucide-react';

interface FinanceAdvancesViewProps {
  financeAdvances: FinanceAdvanceRecord[];
  onSaveFinanceAdvances: (next: FinanceAdvanceRecord[]) => void;
  customers?: CrmCustomer[];
  suppliers?: Supplier[];
  bankMfsAccounts: BankMfsAccount[];
  onSaveBankMfsAccounts?: (next: BankMfsAccount[]) => void;
  financeCashMovements: FinanceCashMovement[];
  onSaveFinanceCashMovements?: (next: FinanceCashMovement[]) => void;
  financialTransactions: FinancialTransactionRecord[];
  onSaveFinancialTransactions: (next: FinancialTransactionRecord[]) => void;
  userName?: string;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

export const FinanceAdvancesView: React.FC<FinanceAdvancesViewProps> = ({
  financeAdvances,
  onSaveFinanceAdvances,
  customers = [],
  suppliers = [],
  bankMfsAccounts,
  onSaveBankMfsAccounts,
  financeCashMovements,
  onSaveFinanceCashMovements,
  financialTransactions,
  onSaveFinancialTransactions,
  userName = 'Admin',
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [partyFilter, setPartyFilter] = useState<'All' | 'Customer' | 'Supplier'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | FinanceAdvanceRecord['status']>('All');
  const [search, setSearch] = useState('');

  // Create Advance Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [partyType, setPartyType] = useState<'Customer' | 'Supplier'>('Customer');
  const [partyName, setPartyName] = useState('');
  const [partyPhone, setPartyPhone] = useState('');
  const [businessCategory, setBusinessCategory] = useState<BusinessCategoryScope>('All');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Cash');
  const [accountId, setAccountId] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');

  // Adjust Modal
  const [adjustTarget, setAdjustTarget] = useState<FinanceAdvanceRecord | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustRef, setAdjustRef] = useState('');
  const [adjustNote, setAdjustNote] = useState('');

  // Refund Modal
  const [refundTarget, setRefundTarget] = useState<FinanceAdvanceRecord | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundMethod, setRefundMethod] = useState('Cash');
  const [refundAccountId, setRefundAccountId] = useState('');
  const [refundNote, setRefundNote] = useState('');

  // History Modal
  const [historyTarget, setHistoryTarget] = useState<FinanceAdvanceRecord | null>(null);

  const kpis = useMemo(() => {
    const custActive = financeAdvances
      .filter((a) => a.partyType === 'Customer' && a.remainingBalance > 0)
      .reduce((s, a) => s + Number(a.remainingBalance || 0), 0);
    const supActive = financeAdvances
      .filter((a) => a.partyType === 'Supplier' && a.remainingBalance > 0)
      .reduce((s, a) => s + Number(a.remainingBalance || 0), 0);
    const totalAdjusted = financeAdvances.reduce((s, a) => s + Number(a.adjustedAmount || 0), 0);
    const totalRemaining = financeAdvances.reduce((s, a) => s + Number(a.remainingBalance || 0), 0);
    return { custActive, supActive, totalAdjusted, totalRemaining };
  }, [financeAdvances]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return financeAdvances.filter((a) => {
      if (partyFilter !== 'All' && a.partyType !== partyFilter) return false;
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (q) {
        const hit =
          a.advanceCode.toLowerCase().includes(q) ||
          a.partyName.toLowerCase().includes(q) ||
          (a.partyPhone || '').includes(q) ||
          (a.referenceNo || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [financeAdvances, partyFilter, statusFilter, search]);

  const handleCreateAdvance = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(amount) || 0);
    if (!partyName.trim() || amt <= 0) {
      onNotify?.('error', isBn ? 'পার্টির নাম এবং সঠিক পরিমাণ লিখুন।' : 'Enter party name and positive advance amount.');
      return;
    }
    const now = new Date().toISOString();
    const acc = bankMfsAccounts.find((x) => x.id === accountId);
    const rec: FinanceAdvanceRecord = {
      id: `ADV-${Date.now()}`,
      advanceCode: `${partyType === 'Customer' ? 'CADV' : 'SADV'}-${Date.now().toString().slice(-5)}`,
      date: now.slice(0, 10),
      partyType,
      partyName: partyName.trim(),
      partyPhone: partyPhone.trim() || undefined,
      businessCategory,
      totalAmount: amt,
      adjustedAmount: 0,
      refundedAmount: 0,
      remainingBalance: amt,
      paymentMethod: method,
      accountId: acc?.id,
      referenceNo: referenceNo.trim() || undefined,
      status: 'Active',
      notes: notes.trim() || undefined,
      history: [
        {
          id: `ah-${Date.now()}`,
          date: now.slice(0, 10),
          action: partyType === 'Customer' ? 'Received' : 'Paid Out',
          amount: amt,
          reference: referenceNo.trim() || undefined,
          note: notes.trim() || undefined,
          actor: userName,
        },
      ],
      createdBy: userName,
      createdAt: now,
      updatedAt: now,
    };

    onSaveFinanceAdvances([rec, ...financeAdvances]);

    // Update Treasury (Customer advance increases Cash/Bank; Supplier advance decreases Cash/Bank)
    adjustBankOrCashBalance({
      direction: partyType === 'Customer' ? 'in' : 'out',
      amount: amt,
      accountId: acc?.id,
      paymentMethod: method,
      businessCategory,
      counterparty: rec.partyName,
      referenceNo: rec.advanceCode,
      notes: `${partyType} Advance ${rec.advanceCode}`,
      actor: userName,
      bankMfsAccounts,
      onSaveBankMfsAccounts,
      financeCashMovements,
      onSaveFinanceCashMovements,
    });

    // Log transaction
    onSaveFinancialTransactions([
      {
        id: `TX-ADV-${Date.now()}`,
        transactionCode: rec.advanceCode,
        date: rec.date,
        type: partyType === 'Customer' ? 'Income' : 'Purchase Payment',
        businessCategory,
        partyName: rec.partyName,
        partyPhone: rec.partyPhone,
        referenceType: 'Advance',
        referenceId: rec.advanceCode,
        referenceNumber: rec.referenceNo,
        paymentMethod: method,
        accountId: acc?.id,
        accountName: acc ? `${acc.provider} · ${acc.accountTitle}` : undefined,
        amount: amt,
        fee: 0,
        netAmount: amt,
        status: 'Completed',
        trxId: rec.referenceNo,
        notes: `${partyType} advance recorded`,
        createdBy: userName,
        createdAt: now,
      },
      ...financialTransactions,
    ]);

    setCreateOpen(false);
    setPartyName('');
    setPartyPhone('');
    setAmount('');
    setReferenceNo('');
    setNotes('');
    onNotify?.('success', `Advance ${rec.advanceCode} recorded.`);
  };

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const amt = Math.min(adjustTarget.remainingBalance, Math.max(0, Number(adjustAmount) || 0));
    if (amt <= 0) return;
    const now = new Date().toISOString();
    const newAdjusted = adjustTarget.adjustedAmount + amt;
    const newRemaining = Math.max(0, adjustTarget.totalAmount - newAdjusted - adjustTarget.refundedAmount);
    const nextStatus: FinanceAdvanceRecord['status'] =
      newRemaining === 0 ? 'Adjusted' : 'Partially Adjusted';

    const updated: FinanceAdvanceRecord = {
      ...adjustTarget,
      adjustedAmount: newAdjusted,
      remainingBalance: newRemaining,
      status: nextStatus,
      history: [
        ...adjustTarget.history,
        {
          id: `ah-${Date.now()}`,
          date: now.slice(0, 10),
          action: 'Adjusted',
          amount: amt,
          reference: adjustRef.trim() || undefined,
          note: adjustNote.trim() || 'Adjusted against order/bill',
          actor: userName,
        },
      ],
      updatedAt: now,
    };

    onSaveFinanceAdvances(financeAdvances.map((a) => (a.id === updated.id ? updated : a)));
    setAdjustTarget(null);
    setAdjustAmount('');
    setAdjustRef('');
    setAdjustNote('');
    onNotify?.('success', `Adjusted ৳${amt.toLocaleString()} on ${updated.advanceCode}.`);
  };

  const handleRefundSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    const amt = Math.min(refundTarget.remainingBalance, Math.max(0, Number(refundAmount) || 0));
    if (amt <= 0) return;
    const now = new Date().toISOString();
    const newRefunded = refundTarget.refundedAmount + amt;
    const newRemaining = Math.max(0, refundTarget.totalAmount - refundTarget.adjustedAmount - newRefunded);
    const nextStatus: FinanceAdvanceRecord['status'] =
      newRemaining === 0 ? 'Refunded' : 'Partially Adjusted';

    const updated: FinanceAdvanceRecord = {
      ...refundTarget,
      refundedAmount: newRefunded,
      remainingBalance: newRemaining,
      status: nextStatus,
      history: [
        ...refundTarget.history,
        {
          id: `ah-${Date.now()}`,
          date: now.slice(0, 10),
          action: 'Refunded',
          amount: amt,
          note: refundNote.trim() || `Refunded via ${refundMethod}`,
          actor: userName,
        },
      ],
      updatedAt: now,
    };

    onSaveFinanceAdvances(financeAdvances.map((a) => (a.id === updated.id ? updated : a)));

    // Customer advance refund = cash/bank out; Supplier advance refund back to us = cash/bank in
    adjustBankOrCashBalance({
      direction: refundTarget.partyType === 'Customer' ? 'out' : 'in',
      amount: amt,
      accountId: refundAccountId || undefined,
      paymentMethod: refundMethod,
      businessCategory: refundTarget.businessCategory,
      counterparty: refundTarget.partyName,
      referenceNo: refundTarget.advanceCode,
      notes: `Advance refund ${refundTarget.advanceCode}`,
      actor: userName,
      bankMfsAccounts,
      onSaveBankMfsAccounts,
      financeCashMovements,
      onSaveFinanceCashMovements,
    });

    onSaveFinancialTransactions([
      {
        id: `TX-ADVRF-${Date.now()}`,
        transactionCode: `RF-${refundTarget.advanceCode}`,
        date: now.slice(0, 10),
        type: 'Refund',
        businessCategory: refundTarget.businessCategory,
        partyName: refundTarget.partyName,
        partyPhone: refundTarget.partyPhone,
        referenceType: 'Advance',
        referenceId: refundTarget.advanceCode,
        paymentMethod: refundMethod,
        accountId: refundAccountId || undefined,
        amount: amt,
        fee: 0,
        netAmount: amt,
        status: 'Completed',
        notes: refundNote.trim() || `Unused advance refund (${refundTarget.partyType})`,
        createdBy: userName,
        createdAt: now,
      },
      ...financialTransactions,
    ]);

    setRefundTarget(null);
    setRefundAmount('');
    setRefundNote('');
    onNotify?.('success', `Refunded ৳${amt.toLocaleString()} for ${updated.advanceCode}.`);
  };

  const printAdvanceReceipt = (adv: FinanceAdvanceRecord) => {
    const historyRows = adv.history
      .map(
        (h) =>
          `<tr><td class="mono">${h.date}</td><td>${h.action}</td><td>${h.reference || '—'}</td><td>${h.note || '—'}</td><td class="right mono">৳${h.amount.toLocaleString()}</td></tr>`
      )
      .join('');
    printHtmlViaIframe(
      `Advance Receipt — ${adv.advanceCode}`,
      `<div class="summary-box">
        <div><strong>Code:</strong> <span class="mono">${adv.advanceCode}</span> · <strong>Type:</strong> ${adv.partyType} Advance</div>
        <div><strong>Party:</strong> ${adv.partyName} ${adv.partyPhone ? `(${adv.partyPhone})` : ''}</div>
        <div><strong>Division:</strong> ${adv.businessCategory} · <strong>Method:</strong> ${adv.paymentMethod} · <strong>Status:</strong> ${adv.status}</div>
        <div style="margin-top:8px;"><strong>Total:</strong> ৳${adv.totalAmount.toLocaleString()} · <strong>Adjusted:</strong> ৳${adv.adjustedAmount.toLocaleString()} · <strong>Refunded:</strong> ৳${adv.refundedAmount.toLocaleString()} · <strong>Remaining Balance:</strong> ৳${adv.remainingBalance.toLocaleString()}</div>
      </div>
      <table>
        <thead><tr><th>Date</th><th>Action</th><th>Reference</th><th>Notes</th><th class="right">Amount</th></tr></thead>
        <tbody>${historyRows}</tbody>
      </table>`
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
            Payments &amp; Reconciliation / Advance Payments
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
            <Wallet className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'কাস্টমার ও সাপ্লায়ার অ্যাডভান্স পেমেন্ট' : 'Customer & Supplier Advance Payments'}</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-4 py-2 rounded-xl bg-[#831843] border border-[#831843] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> {isBn ? 'নতুন অ্যাডভান্স' : 'Record Advance'}
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Customer Advances Held</div>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-500 mt-1">
            ৳{kpis.custActive.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Supplier Advances Given</div>
          <div className="text-xl font-bold font-mono tabular-nums text-sky-500 mt-1">
            ৳{kpis.supActive.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Total Adjusted</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[var(--admin-text)] mt-1">
            ৳{kpis.totalAdjusted.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Remaining Unadjusted</div>
          <div className="text-xl font-bold font-mono tabular-nums text-amber-500 mt-1">
            ৳{kpis.totalRemaining.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[var(--admin-surface)] p-3.5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Customer', 'Supplier'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setPartyFilter(t)}
              className={`px-3 py-1.5 rounded-xl border font-semibold cursor-pointer ${
                partyFilter === t
                  ? 'bg-[#831843] border-[#831843] text-white keep-white font-bold'
                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)]'
              }`}
            >
              {t === 'All' ? 'All Advances' : `${t} Advances`}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Code, party, phone..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Partially Adjusted">Partially Adjusted</option>
            <option value="Adjusted">Adjusted</option>
            <option value="Refunded">Refunded</option>
          </select>
        </div>
      </div>

      {/* Advances Table */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3">Code &amp; Date</th>
                <th className="p-3">Party</th>
                <th className="p-3">Division</th>
                <th className="p-3">Method</th>
                <th className="p-3 text-right">Total</th>
                <th className="p-3 text-right">Adjusted</th>
                <th className="p-3 text-right">Refunded</th>
                <th className="p-3 text-right">Remaining</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-[var(--admin-text-muted)]">
                    No advance payments recorded yet. Click "Record Advance" to track customer deposits or supplier prepayments.
                  </td>
                </tr>
              ) : (
                filtered.map((a) => (
                  <tr key={a.id}>
                    <td className="p-3 font-mono">
                      <div className="font-bold text-[#831843]">{a.advanceCode}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">{a.date}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-semibold">{a.partyName}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">
                        {a.partyType} {a.partyPhone ? `· ${a.partyPhone}` : ''}
                      </div>
                    </td>
                    <td className="p-3">{a.businessCategory}</td>
                    <td className="p-3">{a.paymentMethod}</td>
                    <td className="p-3 text-right font-mono tabular-nums">৳{a.totalAmount.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono tabular-nums text-sky-500">৳{a.adjustedAmount.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono tabular-nums text-rose-500">৳{a.refundedAmount.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold text-amber-500">৳{a.remainingBalance.toLocaleString()}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-full bg-[var(--admin-surface-alt)] font-bold text-[10px]">{a.status}</span>
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1">
                        {a.remainingBalance > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setAdjustTarget(a);
                                setAdjustAmount(String(a.remainingBalance));
                              }}
                              className="px-2 py-1 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer inline-flex items-center gap-1"
                              title="Adjust against Order / Bill"
                            >
                              <ArrowLeftRight className="w-3 h-3" /> Adjust
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRefundTarget(a);
                                setRefundAmount(String(a.remainingBalance));
                              }}
                              className="px-2 py-1 rounded-lg border border-[var(--admin-border)] text-rose-500 font-semibold cursor-pointer inline-flex items-center gap-1"
                              title="Refund Unused Balance"
                            >
                              <RefreshCw className="w-3 h-3" /> Refund
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setHistoryTarget(a)}
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                          title="View History"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => printAdvanceReceipt(a)}
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                          title="Print Receipt"
                        >
                          <Printer className="w-3.5 h-3.5" />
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

      {/* Create Advance Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setCreateOpen(false)}>
          <form onSubmit={handleCreateAdvance} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Record New Advance Payment</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Advance Type</label>
                <select value={partyType} onChange={(e) => { setPartyType(e.target.value as 'Customer' | 'Supplier'); setPartyName(''); setPartyPhone(''); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="Customer">Customer Advance (Received)</option>
                  <option value="Supplier">Supplier Advance (Paid Out)</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Division</label>
                <select value={businessCategory} onChange={(e) => setBusinessCategory(e.target.value as BusinessCategoryScope)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {BUSINESS_CATEGORY_SCOPES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              {(partyType === 'Customer' ? customers.length > 0 : suppliers.length > 0) && (
                <div className="sm:col-span-2">
                  <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                    Quick Pick {partyType} (Optional)
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) return;
                      if (partyType === 'Customer') {
                        const c = customers.find((x) => String(x.id) === val);
                        if (c) { setPartyName(c.name); setPartyPhone(c.phone || ''); }
                      } else {
                        const s = suppliers.find((x) => String(x.id) === val);
                        if (s) { setPartyName(s.companyName || s.contactPerson); setPartyPhone(s.phone || ''); }
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="">-- Select or type manually below --</option>
                    {partyType === 'Customer'
                      ? customers.slice(0, 100).map((c) => <option key={c.id} value={String(c.id)}>{c.name} ({c.phone})</option>)
                      : suppliers.map((s) => <option key={s.id} value={String(s.id)}>{s.companyName} ({s.phone})</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Party Name *</label>
                <input required value={partyName} onChange={(e) => setPartyName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Phone</label>
                <input value={partyPhone} onChange={(e) => setPartyPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Amount (৳) *</label>
                <input type="number" required min={1} value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Payment Method</label>
                <select value={method} onChange={(e) => setMethod(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {['Cash', 'bKash', 'Nagad', 'Rocket', 'Bank Transfer', 'Card'].map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Account (Optional)</label>
                <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="">Cash Drawer</option>
                  {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>{a.provider} · {a.accountTitle} ({maskAccountNumber(a.accountNumber)})</option>)}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Ref / TrxID</label>
                <input value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div className="sm:col-span-2">
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Notes</label>
                <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCreateOpen(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer">Save Advance</button>
            </div>
          </form>
        </div>
      )}

      {/* Adjust Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setAdjustTarget(null)}>
          <form onSubmit={handleAdjustSubmit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Adjust Advance — {adjustTarget.advanceCode}</h3>
              <button type="button" onClick={() => setAdjustTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              Party: <strong>{adjustTarget.partyName}</strong> · Available: <strong className="font-mono">৳{adjustTarget.remainingBalance.toLocaleString()}</strong>
            </div>
            <input type="number" required min={1} max={adjustTarget.remainingBalance} value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} placeholder="Adjust Amount (৳)" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            <input value={adjustRef} onChange={(e) => setAdjustRef(e.target.value)} placeholder="Linked Order # or Supplier Bill #" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            <input value={adjustNote} onChange={(e) => setAdjustNote(e.target.value)} placeholder="Adjustment Note" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAdjustTarget(null)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer">Confirm Adjustment</button>
            </div>
          </form>
        </div>
      )}

      {/* Refund Modal */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setRefundTarget(null)}>
          <form onSubmit={handleRefundSubmit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Refund Unused Advance — {refundTarget.advanceCode}</h3>
              <button type="button" onClick={() => setRefundTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input type="number" required min={1} max={refundTarget.remainingBalance} value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            <select value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              {['Cash', 'bKash', 'Nagad', 'Bank Transfer'].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <select value={refundAccountId} onChange={(e) => setRefundAccountId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <option value="">Cash Drawer</option>
              {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>{a.provider} · {a.accountTitle} ({maskAccountNumber(a.accountNumber)})</option>)}
            </select>
            <input value={refundNote} onChange={(e) => setRefundNote(e.target.value)} placeholder="Refund Reason / Note" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRefundTarget(null)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 text-white keep-white font-bold cursor-pointer">Process Refund</button>
            </div>
          </form>
        </div>
      )}

      {/* History Modal */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setHistoryTarget(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <div>
                <h3 className="font-bold text-sm">Advance Timeline — {historyTarget.advanceCode}</h3>
                <div className="text-[11px] text-[var(--admin-text-muted)]">{historyTarget.partyName} ({historyTarget.partyType})</div>
              </div>
              <button type="button" onClick={() => setHistoryTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {historyTarget.history.map((h) => (
                <div key={h.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex justify-between gap-2">
                  <div>
                    <div className="font-bold">{h.action} {h.reference ? `· ${h.reference}` : ''}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{h.date} · By {h.actor} {h.note ? `· ${h.note}` : ''}</div>
                  </div>
                  <div className="font-mono font-bold">৳{h.amount.toLocaleString()}</div>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => printAdvanceReceipt(historyTarget)} className="px-3 py-1.5 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold flex items-center gap-1 cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
