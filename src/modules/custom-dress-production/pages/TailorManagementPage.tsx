import React, { useMemo, useState } from 'react';
import { Banknote, Download, Edit3, Plus, Printer, UserRoundCog, X } from 'lucide-react';
import type { BankMfsAccount, CustomDressStateBundle, CustomDressTailor } from '../../../types';
import { customDressApi } from '../../../services/api/customDressApi';
import { permissionService } from '../../../services/permissions/permissionsService';
import { exportRowsToCsv, formatBdt, openPrintableDocument } from '../utils/cdpHelpers';

interface TailorManagementPageProps {
  state: CustomDressStateBundle;
  bankMfsAccounts: BankMfsAccount[];
  userRole: string;
  staffGrantedPermissions?: string[];
  onStateUpdated: (next: CustomDressStateBundle) => void;
  onSyncFinances?: () => Promise<void> | void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const TailorManagementPage: React.FC<TailorManagementPageProps> = ({
  state,
  bankMfsAccounts,
  userRole,
  staffGrantedPermissions,
  onStateUpdated,
  onSyncFinances,
  onNotify,
}) => {
  const canManage = permissionService.hasPermission(userRole, 'cdp.tailoring.assign', staffGrantedPermissions);
  const canPay = permissionService.hasPermission(userRole, 'cdp.tailor.payments.record', staffGrantedPermissions);

  const [tailorModal, setTailorModal] = useState(false);
  const [editingTailor, setEditingTailor] = useState<CustomDressTailor | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [shopOrLocation, setShopOrLocation] = useState('');
  const [specialty, setSpecialty] = useState('Custom Dress & Finishing');
  const [defaultRate, setDefaultRate] = useState(state.settings.defaultTailorRate);
  const [bkashNumber, setBkashNumber] = useState('');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');

  const [payTarget, setPayTarget] = useState<{ tailor: CustomDressTailor; due: number; acceptedPieces: number } | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payPieces, setPayPieces] = useState(0);
  const [payMethod, setPayMethod] = useState<'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank' | 'Card'>('Cash');
  const [payAccountId, setPayAccountId] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const ledgerRows = useMemo(() => {
    return state.tailors.map((t) => {
      const assignments = state.tailorAssignments.filter((a) => a.tailorId === t.id && a.status !== 'Cancelled');
      const payments = state.tailorPayments.filter((p) => p.tailorId === t.id);
      const assignedPieces = assignments.reduce((s, a) => s + a.assignedQuantity, 0);
      const acceptedPieces = assignments.reduce((s, a) => s + a.acceptedQuantity, 0);
      const totalEarned = assignments.reduce((s, a) => s + a.payableEarned, 0);
      const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
      const balanceDue = Math.max(0, totalEarned - totalPaid);
      return { tailor: t, assignments, payments, assignedPieces, acceptedPieces, totalEarned, totalPaid, balanceDue };
    });
  }, [state.tailors, state.tailorAssignments, state.tailorPayments]);

  const openTailorForm = (t?: CustomDressTailor) => {
    setEditingTailor(t || null);
    setName(t?.name || '');
    setPhone(t?.phone || '');
    setShopOrLocation(t?.shopOrLocation || '');
    setSpecialty(t?.specialty || 'Custom Dress & Finishing');
    setDefaultRate(t?.defaultSewingRatePerPiece ?? state.settings.defaultTailorRate);
    setBkashNumber(t?.bkashNumber || '');
    setStatus(t?.status || 'Active');
    setTailorModal(true);
  };

  const handleSaveTailor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await customDressApi.saveTailor({
        id: editingTailor?.id,
        name: name.trim(),
        phone: phone.trim(),
        shopOrLocation: shopOrLocation.trim(),
        specialty: specialty.trim(),
        defaultSewingRatePerPiece: defaultRate,
        bkashNumber: bkashNumber.trim() || undefined,
        status,
      });
      onStateUpdated(res.state);
      setTailorModal(false);
      onNotify?.('success', `Saved Tailor ${res.tailor.name}.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to save Tailor.');
    } finally {
      setSubmitting(false);
    }
  };

  const openPayModal = (row: (typeof ledgerRows)[number]) => {
    setPayTarget({ tailor: row.tailor, due: row.balanceDue, acceptedPieces: row.acceptedPieces });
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
      const res = await customDressApi.recordTailorPayment(payTarget.tailor.id, {
        amount: payAmount,
        piecesCovered: payPieces,
        paymentDate: payDate,
        paymentMethod: payMethod,
        accountId: payAccountId || undefined,
        referenceNo: payRef.trim() || undefined,
        notes: payNotes.trim() || undefined,
        idempotencyKey: `tpay-${payTarget.tailor.id}-${Date.now()}`,
      });
      onStateUpdated(res.state);
      await onSyncFinances?.();
      setPayTarget(null);
      onNotify?.('success', `Paid ${formatBdt(payAmount)} to ${payTarget.tailor.name} and synced to ALVINA Finance.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to record Tailor payment.');
    } finally {
      setSubmitting(false);
    }
  };

  const printStatement = (row: (typeof ledgerRows)[number]) => {
    openPrintableDocument(
      `Tailor Statement — ${row.tailor.name}`,
      `<h2>ALVINA — Tailor Per-Piece Sewing Statement</h2>
       <div class="meta">${row.tailor.tailorCode} · ${row.tailor.name} · ${row.tailor.phone}</div>
       <div class="box">Accepted Sewn: <strong>${row.acceptedPieces}</strong> · Earned: <strong>${formatBdt(row.totalEarned)}</strong> · Paid: <strong>${formatBdt(row.totalPaid)}</strong> · Due: <strong>${formatBdt(row.balanceDue)}</strong></div>
       <table><thead><tr><th>Slip</th><th>Order</th><th>Design</th><th>Accepted</th><th>Rate</th><th>Earned</th></tr></thead>
       <tbody>${row.assignments.map((a) => `<tr><td>${a.assignmentCode}</td><td>${a.orderCode}</td><td>${a.designCode}</td><td class="num">${a.acceptedQuantity}</td><td class="num">৳${a.agreedRatePerPiece}</td><td class="num">৳${a.payableEarned}</td></tr>`).join('')}</tbody></table>`
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <UserRoundCog className="w-5 h-5 text-pink-600" />
            <span>Tailor Management & Per-Piece Sewing Ledger</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Separate from Karigor ledger. Tailors earn per accepted sewn piece and payments post directly into ALVINA Finance Expenses.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportRowsToCsv(
                `tailor-ledger-${new Date().toISOString().slice(0, 10)}.csv`,
                ['Code', 'Name', 'Phone', 'Location', 'Default Rate', 'Accepted Sewn', 'Earned', 'Paid', 'Due'],
                ledgerRows.map((r) => [r.tailor.tailorCode, r.tailor.name, r.tailor.phone, r.tailor.shopOrLocation || '', r.tailor.defaultSewingRatePerPiece, r.acceptedPieces, r.totalEarned, r.totalPaid, r.balanceDue])
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Ledger CSV
          </button>
          {canManage && (
            <button type="button" onClick={() => openTailorForm()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-semibold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Tailor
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
                <th className="px-3 py-2.5">Location / Specialty</th>
                <th className="px-3 py-2.5 text-right">Default Rate</th>
                <th className="px-3 py-2.5 text-right">Assigned / Sewn</th>
                <th className="px-3 py-2.5 text-right">Total Earned</th>
                <th className="px-3 py-2.5 text-right">Total Paid</th>
                <th className="px-3 py-2.5 text-right">Balance Due</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {ledgerRows.map((row) => (
                <tr key={row.tailor.id}>
                  <td className="px-3 py-2.5">
                    <div className="font-bold">{row.tailor.name}</div>
                    <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{row.tailor.tailorCode} · {row.tailor.phone}</div>
                  </td>
                  <td className="px-3 py-2.5">{row.tailor.shopOrLocation || row.tailor.specialty}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatBdt(row.tailor.defaultSewingRatePerPiece)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{row.assignedPieces} / <strong className="text-emerald-600">{row.acceptedPieces}</strong></td>
                  <td className="px-3 py-2.5 text-right font-bold tabular-nums">{formatBdt(row.totalEarned)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-[var(--admin-text-muted)]">{formatBdt(row.totalPaid)}</td>
                  <td className="px-3 py-2.5 text-right font-bold text-rose-600 tabular-nums">{formatBdt(row.balanceDue)}</td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
                    {canPay && row.balanceDue > 0 && (
                      <button type="button" onClick={() => openPayModal(row)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer">
                        <Banknote className="w-3.5 h-3.5" /> Pay
                      </button>
                    )}
                    <button type="button" onClick={() => printStatement(row)} className="inline-flex items-center p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"><Printer className="w-3.5 h-3.5" /></button>
                    {canManage && (
                      <button type="button" onClick={() => openTailorForm(row.tailor)} className="inline-flex items-center p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {tailorModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveTailor} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-lg p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="text-sm font-bold">{editingTailor ? `Edit ${editingTailor.name}` : 'Add New Tailor'}</h3>
              <button type="button" onClick={() => setTailorModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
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
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Shop / Atelier Location</label>
                <input value={shopOrLocation} onChange={(e) => setShopOrLocation(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Default Sewing Rate / pc (৳)</label>
                <input type="number" min={0} value={defaultRate} onChange={(e) => setDefaultRate(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Specialty</label>
                <input value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setTailorModal(false)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white font-semibold cursor-pointer">Save Tailor</button>
            </div>
          </form>
        </div>
      )}

      {payTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handlePaySubmit} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-md p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="text-sm font-bold">Record Tailor Payment — {payTarget.tailor.name}</h3>
              <button type="button" onClick={() => setPayTarget(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] flex justify-between font-semibold">
              <span>Verified Sewing Due:</span>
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
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Reference / Note</label>
              <input value={payRef} onChange={(e) => setPayRef(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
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
