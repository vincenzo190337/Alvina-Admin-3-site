import React, { useMemo, useState } from 'react';
import { Banknote, Download, Edit3, Plus, Printer, Users, X } from 'lucide-react';
import type { BankMfsAccount, CustomDressKarigor, CustomDressStateBundle } from '../../../types';
import { customDressApi } from '../../../services/api/customDressApi';
import { permissionService } from '../../../services/permissions/permissionsService';
import { exportRowsToCsv, formatBdt, openPrintableDocument } from '../utils/cdpHelpers';

interface KarigorManagementPageProps {
  state: CustomDressStateBundle;
  bankMfsAccounts: BankMfsAccount[];
  userRole: string;
  staffGrantedPermissions?: string[];
  onStateUpdated: (next: CustomDressStateBundle) => void;
  onSyncFinances?: () => Promise<void> | void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const KarigorManagementPage: React.FC<KarigorManagementPageProps> = ({
  state,
  bankMfsAccounts,
  userRole,
  staffGrantedPermissions,
  onStateUpdated,
  onSyncFinances,
  onNotify,
}) => {
  const canManage = permissionService.hasPermission(userRole, 'cdp.production.assign_karigor', staffGrantedPermissions);
  const canPay = permissionService.hasPermission(userRole, 'cdp.karigor.payments.record', staffGrantedPermissions);

  const [karigorModal, setKarigorModal] = useState(false);
  const [editingKarigor, setEditingKarigor] = useState<CustomDressKarigor | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [specialty, setSpecialty] = useState<CustomDressKarigor['specialty']>('Handwork');
  const [defaultRate, setDefaultRate] = useState(state.settings.defaultKarigorRate);
  const [bkashNumber, setBkashNumber] = useState('');
  const [nagadNumber, setNagadNumber] = useState('');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');

  const [payTarget, setPayTarget] = useState<{ karigor: CustomDressKarigor; due: number; acceptedPieces: number } | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payPieces, setPayPieces] = useState(0);
  const [payMethod, setPayMethod] = useState<'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank' | 'Card'>('Cash');
  const [payAccountId, setPayAccountId] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const ledgerRows = useMemo(() => {
    return state.karigors.map((k) => {
      const assignments = state.productionAssignments.filter((a) => a.karigorId === k.id && a.status !== 'Cancelled');
      const payments = state.karigorPayments.filter((p) => p.karigorId === k.id);
      const assignedPieces = assignments.reduce((s, a) => s + a.assignedQuantity, 0);
      const acceptedPieces = assignments.reduce((s, a) => s + a.acceptedQuantity, 0);
      const totalEarned = assignments.reduce((s, a) => s + a.payableEarned, 0);
      const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
      const balanceDue = Math.max(0, totalEarned - totalPaid);
      return { karigor: k, assignments, payments, assignedPieces, acceptedPieces, totalEarned, totalPaid, balanceDue };
    });
  }, [state.karigors, state.productionAssignments, state.karigorPayments]);

  const openKarigorForm = (k?: CustomDressKarigor) => {
    setEditingKarigor(k || null);
    setName(k?.name || '');
    setPhone(k?.phone || '');
    setAddress(k?.address || '');
    setSpecialty(k?.specialty || 'Handwork');
    setDefaultRate(k?.defaultRatePerPiece ?? state.settings.defaultKarigorRate);
    setBkashNumber(k?.bkashNumber || '');
    setNagadNumber(k?.nagadNumber || '');
    setStatus(k?.status || 'Active');
    setKarigorModal(true);
  };

  const handleSaveKarigor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await customDressApi.saveKarigor({
        id: editingKarigor?.id,
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        specialty,
        defaultRatePerPiece: defaultRate,
        bkashNumber: bkashNumber.trim() || undefined,
        nagadNumber: nagadNumber.trim() || undefined,
        status,
      });
      onStateUpdated(res.state);
      setKarigorModal(false);
      onNotify?.('success', `Saved Karigor ${res.karigor.name}.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to save Karigor.');
    } finally {
      setSubmitting(false);
    }
  };

  const openPayModal = (row: (typeof ledgerRows)[number]) => {
    setPayTarget({ karigor: row.karigor, due: row.balanceDue, acceptedPieces: row.acceptedPieces });
    setPayAmount(row.balanceDue);
    setPayPieces(row.acceptedPieces);
    setPayMethod('Cash');
    setPayAccountId(bankMfsAccounts[0]?.id || '');
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayRef('');
    setPayNotes('');
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget || payAmount <= 0) return;
    setSubmitting(true);
    try {
      const res = await customDressApi.recordKarigorPayment(payTarget.karigor.id, {
        amount: payAmount,
        piecesCovered: payPieces,
        paymentDate: payDate,
        paymentMethod: payMethod,
        accountId: payAccountId || undefined,
        referenceNo: payRef.trim() || undefined,
        notes: payNotes.trim() || undefined,
        idempotencyKey: `kpay-${payTarget.karigor.id}-${Date.now()}`,
      });
      onStateUpdated(res.state);
      await onSyncFinances?.();
      setPayTarget(null);
      onNotify?.('success', `Paid ${formatBdt(payAmount)} to ${payTarget.karigor.name} and synced to ALVINA Finance.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to record Karigor payment.');
    } finally {
      setSubmitting(false);
    }
  };

  const printStatement = (row: (typeof ledgerRows)[number]) => {
    openPrintableDocument(
      `Karigor Statement — ${row.karigor.name}`,
      `<h2>ALVINA — Karigor Per-Piece Payment Statement</h2>
       <div class="meta">${row.karigor.karigorCode} · ${row.karigor.name} · ${row.karigor.phone}</div>
       <div class="box">Accepted Pieces: <strong>${row.acceptedPieces}</strong> · Earned: <strong>${formatBdt(row.totalEarned)}</strong> · Paid: <strong>${formatBdt(row.totalPaid)}</strong> · Due: <strong>${formatBdt(row.balanceDue)}</strong></div>
       <h3>Completed Assignments</h3>
       <table><thead><tr><th>Slip</th><th>Order</th><th>Design</th><th>Accepted</th><th>Rate</th><th>Earned</th></tr></thead>
       <tbody>${row.assignments.map((a) => `<tr><td>${a.assignmentCode}</td><td>${a.orderCode}</td><td>${a.designCode}</td><td class="num">${a.acceptedQuantity}</td><td class="num">৳${a.agreedRatePerPiece}</td><td class="num">৳${a.payableEarned}</td></tr>`).join('')}</tbody></table>
       <h3 style="margin-top:14px">Payment History</h3>
       <table><thead><tr><th>Code</th><th>Date</th><th>Method</th><th>Amount</th></tr></thead>
       <tbody>${row.payments.map((p) => `<tr><td>${p.paymentCode}</td><td>${p.paymentDate}</td><td>${p.paymentMethod}</td><td class="num">৳${p.amount}</td></tr>`).join('')}</tbody></table>`
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Users className="w-5 h-5 text-pink-600" />
            <span>Karigor Management & Per-Piece Payable Ledger</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Karigors are paid per piece strictly on accepted completed pieces. Payments post directly into ALVINA Finance Expenses & Cash/Bank Ledger.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportRowsToCsv(
                `karigor-ledger-${new Date().toISOString().slice(0, 10)}.csv`,
                ['Code', 'Name', 'Phone', 'Specialty', 'Default Rate', 'Accepted Pcs', 'Total Earned', 'Total Paid', 'Balance Due'],
                ledgerRows.map((r) => [r.karigor.karigorCode, r.karigor.name, r.karigor.phone, r.karigor.specialty, r.karigor.defaultRatePerPiece, r.acceptedPieces, r.totalEarned, r.totalPaid, r.balanceDue])
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Ledger CSV
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => openKarigorForm()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Karigor
            </button>
          )}
        </div>
      </div>

      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[11px] uppercase text-[var(--admin-text-muted)]">
              <tr>
                <th className="px-3 py-2.5">Code / Name</th>
                <th className="px-3 py-2.5">Specialty</th>
                <th className="px-3 py-2.5 text-right">Default Rate</th>
                <th className="px-3 py-2.5 text-right">Assigned / Accepted</th>
                <th className="px-3 py-2.5 text-right">Total Earned</th>
                <th className="px-3 py-2.5 text-right">Total Paid</th>
                <th className="px-3 py-2.5 text-right">Balance Due</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {ledgerRows.map((row) => (
                <tr key={row.karigor.id} className="hover:bg-[var(--admin-surface-alt)]/50">
                  <td className="px-3 py-2.5">
                    <div className="font-bold">{row.karigor.name}</div>
                    <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{row.karigor.karigorCode} · {row.karigor.phone}</div>
                  </td>
                  <td className="px-3 py-2.5">{row.karigor.specialty} (Per Piece)</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatBdt(row.karigor.defaultRatePerPiece)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{row.assignedPieces} / <strong className="text-emerald-600">{row.acceptedPieces}</strong></td>
                  <td className="px-3 py-2.5 text-right font-bold tabular-nums">{formatBdt(row.totalEarned)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-[var(--admin-text-muted)]">{formatBdt(row.totalPaid)}</td>
                  <td className="px-3 py-2.5 text-right font-bold text-rose-600 tabular-nums">{formatBdt(row.balanceDue)}</td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${row.karigor.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {row.karigor.status}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
                    {canPay && row.balanceDue > 0 && (
                      <button
                        type="button"
                        onClick={() => openPayModal(row)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                      >
                        <Banknote className="w-3.5 h-3.5" /> Pay
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => printStatement(row)}
                      title="Print Statement"
                      className="inline-flex items-center p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => openKarigorForm(row.karigor)}
                        title="Edit Karigor"
                        className="inline-flex items-center p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment History Table */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--admin-text-muted)]">
          Karigor Payment Ledger ({state.karigorPayments.length} transactions)
        </h3>
        {state.karigorPayments.length === 0 ? (
          <p className="text-xs text-[var(--admin-text-muted)]">No Karigor payments recorded yet.</p>
        ) : (
          <div className="divide-y divide-[var(--admin-border)] text-xs">
            {state.karigorPayments.map((p) => (
              <div key={p.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold">{p.paymentCode}</span> · {p.karigorName} · {p.paymentDate} · {p.paymentMethod} {p.referenceNo ? `(${p.referenceNo})` : ''}
                </div>
                <div className="font-bold text-emerald-700 tabular-nums">{formatBdt(p.amount)}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {karigorModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveKarigor} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-lg p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="text-sm font-bold">{editingKarigor ? `Edit ${editingKarigor.name}` : 'Add New Karigor'}</h3>
              <button type="button" onClick={() => setKarigorModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Full Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Phone *</label>
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Specialty</label>
                <select value={specialty} onChange={(e) => setSpecialty(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="Handwork">Handwork</option>
                  <option value="Embroidery">Embroidery</option>
                  <option value="Block">Block</option>
                  <option value="Karchupi">Karchupi</option>
                  <option value="Aari">Aari</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Default Per-Piece Rate (৳)</label>
                <input type="number" min={0} value={defaultRate} onChange={(e) => setDefaultRate(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">bKash Number</label>
                <input value={bkashNumber} onChange={(e) => setBkashNumber(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Address / Workshop</label>
                <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setKarigorModal(false)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white font-semibold cursor-pointer">Save Karigor</button>
            </div>
          </form>
        </div>
      )}

      {payTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handlePaySubmit} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-md p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="text-sm font-bold">Record Karigor Payment — {payTarget.karigor.name}</h3>
              <button type="button" onClick={() => setPayTarget(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] flex justify-between font-semibold">
              <span>Verified Balance Due:</span>
              <span className="text-rose-600 tabular-nums">{formatBdt(payTarget.due)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Pay Amount (৳) *</label>
                <input type="number" min={1} max={payTarget.due} required value={payAmount} onChange={(e) => setPayAmount(Math.max(1, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Payment Date</label>
                <input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Method</label>
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="Cash">Cash</option>
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Rocket">Rocket</option>
                  <option value="Bank">Bank</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Finance Account</label>
                <select value={payAccountId} onChange={(e) => setPayAccountId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="">Default Cash/Drawer</option>
                  {bankMfsAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>{acc.provider} · {acc.accountTitle} ({acc.kind})</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Reference / Trx ID</label>
              <input value={payRef} onChange={(e) => setPayRef(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Note</label>
              <input value={payNotes} onChange={(e) => setPayNotes(e.target.value)} placeholder="Weekly payout / partial settlement" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setPayTarget(null)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer">Confirm Payout</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
