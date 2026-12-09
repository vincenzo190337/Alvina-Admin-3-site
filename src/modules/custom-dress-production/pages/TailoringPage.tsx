import React, { useMemo, useState } from 'react';
import { PackageCheck, Plus, Printer, Scissors, Send, X } from 'lucide-react';
import type {
  CustomDressOrder,
  CustomDressOrderItem,
  CustomDressStateBundle,
  CustomDressTailorAssignment,
} from '../../../types';
import type { CustomDressPageId } from '../../../app/customDressNavigation';
import { customDressApi } from '../../../services/api/customDressApi';
import { permissionService } from '../../../services/permissions/permissionsService';
import { formatBdt, getStatusBadgeClass, openPrintableDocument } from '../utils/cdpHelpers';

interface TailoringPageProps {
  state: CustomDressStateBundle;
  focusOrderId?: string;
  userRole: string;
  staffGrantedPermissions?: string[];
  onStateUpdated: (next: CustomDressStateBundle) => void;
  onNavigateTab: (tab: CustomDressPageId, focusOrderId?: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const TailoringPage: React.FC<TailoringPageProps> = ({
  state,
  focusOrderId,
  userRole,
  staffGrantedPermissions,
  onStateUpdated,
  onNavigateTab,
  onNotify,
}) => {
  const canAssign = permissionService.hasPermission(userRole, 'cdp.tailoring.assign', staffGrantedPermissions);
  const canSend = permissionService.hasPermission(userRole, 'cdp.tailoring.send', staffGrantedPermissions);
  const canReceive = permissionService.hasPermission(userRole, 'cdp.tailoring.receive', staffGrantedPermissions);

  const [filterOrder, setFilterOrder] = useState(focusOrderId || '');
  const [assignTarget, setAssignTarget] = useState<{ order: CustomDressOrder; item: CustomDressOrderItem; available: number } | null>(null);
  const [tailorId, setTailorId] = useState('');
  const [assignQty, setAssignQty] = useState(1);
  const [agreedRate, setAgreedRate] = useState(state.settings.defaultTailorRate);
  const [expectedDate, setExpectedDate] = useState('');
  const [markSentNow, setMarkSentNow] = useState(true);
  const [notes, setNotes] = useState('');

  const [receiveTarget, setReceiveTarget] = useState<CustomDressTailorAssignment | null>(null);
  const [acceptedQty, setAcceptedQty] = useState(0);
  const [rejectedQty, setRejectedQty] = useState(0);
  const [damagedQty, setDamagedQty] = useState(0);
  const [reworkRequested, setReworkRequested] = useState(false);
  const [receiveDate, setReceiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [receiveNotes, setReceiveNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activeTailors = useMemo(() => state.tailors.filter((t) => t.status === 'Active'), [state.tailors]);

  // Only items with Karigor-accepted pieces not yet assigned to Tailoring are eligible!
  const readyForTailorQueue = useMemo(() => {
    const out: { order: CustomDressOrder; item: CustomDressOrderItem; available: number }[] = [];
    state.orders.forEach((order) => {
      if (order.status === 'Cancelled') return;
      if (filterOrder && order.id !== filterOrder && !order.orderCode.toLowerCase().includes(filterOrder.toLowerCase())) return;
      order.items.forEach((item) => {
        const alreadyAssigned = state.tailorAssignments
          .filter((a) => a.orderItemId === item.id && a.status !== 'Cancelled')
          .reduce((s, a) => s + a.assignedQuantity, 0);
        const available = Math.max(0, item.karigorReceivedQty - alreadyAssigned);
        if (available > 0) out.push({ order, item, available });
      });
    });
    return out;
  }, [state.orders, state.tailorAssignments, filterOrder]);

  const filteredAssignments = useMemo(() => {
    if (!filterOrder) return state.tailorAssignments;
    return state.tailorAssignments.filter(
      (a) => a.orderId === filterOrder || a.orderCode.toLowerCase().includes(filterOrder.toLowerCase()) || a.tailorName.toLowerCase().includes(filterOrder.toLowerCase())
    );
  }, [state.tailorAssignments, filterOrder]);

  const openAssignModal = (row: { order: CustomDressOrder; item: CustomDressOrderItem; available: number }) => {
    setAssignTarget(row);
    const firstT = activeTailors[0];
    setTailorId(firstT?.id || '');
    setAssignQty(row.available);
    setAgreedRate(row.item.tailorRateSnapshot || firstT?.defaultSewingRatePerPiece || state.settings.defaultTailorRate);
    setExpectedDate('');
    setMarkSentNow(true);
    setNotes('');
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget || !tailorId) return;
    setSubmitting(true);
    try {
      const res = await customDressApi.assignTailor({
        orderId: assignTarget.order.id,
        orderItemId: assignTarget.item.id,
        tailorId,
        assignedQuantity: assignQty,
        agreedRatePerPiece: agreedRate,
        expectedCompletionDate: expectedDate || undefined,
        markSentNow,
        notes,
      });
      onStateUpdated(res.state);
      setAssignTarget(null);
      onNotify?.('success', `Assigned ${assignQty} pcs to Tailor (${res.assignment.assignmentCode}).`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to assign Tailor.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSend = async (ta: CustomDressTailorAssignment) => {
    const rem = ta.assignedQuantity - ta.sentQuantity;
    if (rem <= 0) return;
    try {
      const res = await customDressApi.sendTailorWork(ta.id, { sentQuantity: rem });
      onStateUpdated(res.state);
      onNotify?.('success', `Sent ${rem} pcs to ${ta.tailorName}.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to send to Tailor.');
    }
  };

  const openReceiveModal = (ta: CustomDressTailorAssignment) => {
    setReceiveTarget(ta);
    setAcceptedQty(ta.pendingQuantity);
    setRejectedQty(0);
    setDamagedQty(0);
    setReworkRequested(false);
    setReceiveDate(new Date().toISOString().slice(0, 10));
    setReceiveNotes('');
  };

  const handleReceiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiveTarget) return;
    setSubmitting(true);
    try {
      const res = await customDressApi.receiveTailorWork(receiveTarget.id, {
        acceptedQuantity: acceptedQty,
        rejectedQuantity: rejectedQty,
        damagedQuantity: damagedQty,
        reworkRequested,
        receivedDate: receiveDate,
        notes: receiveNotes,
      });
      onStateUpdated(res.state);
      setReceiveTarget(null);
      onNotify?.('success', `Recorded sewn receiving (${acceptedQty} accepted, Tailor payable +${formatBdt(acceptedQty * receiveTarget.agreedRatePerPiece)}).`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to record tailor receiving.');
    } finally {
      setSubmitting(false);
    }
  };

  const printTailorSlip = (ta: CustomDressTailorAssignment) => {
    openPrintableDocument(
      `Tailor Sewing Slip ${ta.assignmentCode}`,
      `<h2>ALVINA — Tailor Sewing Work Slip</h2>
       <div class="meta">Slip: ${ta.assignmentCode} · Order: ${ta.orderCode} · Date: ${ta.assignedDate}</div>
       <div class="box">
         <strong>Tailor:</strong> ${ta.tailorName}<br/>
         <strong>Customer:</strong> ${ta.customerName}<br/>
         <strong>Design:</strong> ${ta.designCode} — ${ta.designName}<br/>
         <strong>Assigned Qty:</strong> ${ta.assignedQuantity} pcs · <strong>Sewing Rate/pc:</strong> ৳${ta.agreedRatePerPiece}<br/>
         <strong>Accepted Sewn:</strong> ${ta.acceptedQuantity} · <strong>Pending:</strong> ${ta.pendingQuantity}
       </div>
       <p>Notes: ${ta.notes || 'Standard dress & pant measurements'}</p>`
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Scissors className="w-5 h-5 text-pink-600" />
            <span>Tailoring Workflow & Partial Receiving</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Tailors can only be assigned quantities already received and accepted from Karigors. Supports full, partial, rejected & damaged piece recording.
          </p>
        </div>
        <input
          type="text"
          value={filterOrder}
          onChange={(e) => setFilterOrder(e.target.value)}
          placeholder="Filter Order Code or Tailor..."
          className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs"
        />
      </div>

      {/* Queue from Karigor */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)]">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--admin-text-muted)]">
            Karigor-Completed Pieces Ready for Tailor ({readyForTailorQueue.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--admin-border)] text-[11px] uppercase text-[var(--admin-text-muted)]">
              <tr>
                <th className="px-3 py-2">Order ID</th>
                <th className="px-3 py-2">Customer</th>
                <th className="px-3 py-2">Design</th>
                <th className="px-3 py-2">Size / Pant</th>
                <th className="px-3 py-2 text-right">Karigor Received</th>
                <th className="px-3 py-2 text-right">Ready for Tailor</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {readyForTailorQueue.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-[var(--admin-text-muted)]">
                    No un-assigned Karigor-completed pieces are waiting for Tailoring.
                  </td>
                </tr>
              ) : (
                readyForTailorQueue.map(({ order, item, available }) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2 font-bold">{order.orderCode}</td>
                    <td className="px-3 py-2">{order.customerName}</td>
                    <td className="px-3 py-2">{item.designCode} — {item.designName}</td>
                    <td className="px-3 py-2">{item.dressSize} / {item.pantSize || '-'}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{item.karigorReceivedQty} pcs</td>
                    <td className="px-3 py-2 text-right font-bold text-indigo-600 tabular-nums">{available} pcs</td>
                    <td className="px-3 py-2 text-right">
                      {canAssign && (
                        <button
                          type="button"
                          onClick={() => openAssignModal({ order, item, available })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-pink-600 text-white font-semibold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Assign Tailor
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

      {/* Tailor Assignments */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)]">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--admin-text-muted)]">
            Active Tailor Assignments ({filteredAssignments.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--admin-border)] text-[11px] uppercase text-[var(--admin-text-muted)]">
              <tr>
                <th className="px-3 py-2">Slip / Order</th>
                <th className="px-3 py-2">Design</th>
                <th className="px-3 py-2">Tailor</th>
                <th className="px-3 py-2 text-right">Assigned</th>
                <th className="px-3 py-2 text-right">Sent</th>
                <th className="px-3 py-2 text-right">Accepted</th>
                <th className="px-3 py-2 text-right">Pending</th>
                <th className="px-3 py-2 text-right">Rate / Earned</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredAssignments.map((ta) => (
                <tr key={ta.id}>
                  <td className="px-3 py-2">
                    <div className="font-bold">{ta.orderCode}</div>
                    <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{ta.assignmentCode}</div>
                  </td>
                  <td className="px-3 py-2">{ta.designCode} · {ta.customerName}</td>
                  <td className="px-3 py-2 font-semibold">{ta.tailorName}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{ta.assignedQuantity}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{ta.sentQuantity}</td>
                  <td className="px-3 py-2 text-right font-bold text-emerald-600 tabular-nums">{ta.acceptedQuantity}</td>
                  <td className="px-3 py-2 text-right font-bold tabular-nums">{ta.pendingQuantity}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    <div>{formatBdt(ta.agreedRatePerPiece)}/pc</div>
                    <div className="text-[10px] font-bold">{formatBdt(ta.payableEarned)}</div>
                  </td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${getStatusBadgeClass(ta.status)}`}>{ta.status}</span>
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap space-x-1">
                    {canSend && ta.sentQuantity < ta.assignedQuantity && (
                      <button type="button" onClick={() => handleSend(ta)} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--admin-border)] cursor-pointer">
                        <Send className="w-3 h-3" /> Send
                      </button>
                    )}
                    {canReceive && ta.pendingQuantity > 0 && (
                      <button type="button" onClick={() => openReceiveModal(ta)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer">
                        <PackageCheck className="w-3 h-3" /> Receive Sewn
                      </button>
                    )}
                    {ta.acceptedQuantity > 0 && (
                      <button type="button" onClick={() => onNavigateTab('cdp_quality_check', ta.orderId)} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-indigo-200 text-indigo-600 font-semibold cursor-pointer">
                        QC →
                      </button>
                    )}
                    <button type="button" onClick={() => printTailorSlip(ta)} title="Print Tailor Slip" className="inline-flex items-center p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assign Tailor Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleAssignSubmit} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-lg p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="text-sm font-bold">Assign Tailor — {assignTarget.order.orderCode} ({assignTarget.item.designCode})</h3>
              <button type="button" onClick={() => setAssignTarget(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Select Active Tailor *</label>
              <select required value={tailorId} onChange={(e) => setTailorId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <option value="">Choose Tailor...</option>
                {activeTailors.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} ({t.shopOrLocation || t.specialty}) — Default ৳{t.defaultSewingRatePerPiece}/pc</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Assign Qty (Max {assignTarget.available})</label>
                <input type="number" min={1} max={assignTarget.available} value={assignQty} onChange={(e) => setAssignQty(Math.max(1, Math.min(assignTarget.available, Number(e.target.value) || 1)))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Agreed Sewing Rate / pc (৳)</label>
                <input type="number" min={0} value={agreedRate} onChange={(e) => setAgreedRate(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Expected Delivery Date</label>
              <input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={markSentNow} onChange={(e) => setMarkSentNow(e.target.checked)} />
              <span>Mark pieces sent for sewing immediately</span>
            </label>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Measurement / Stitching Note</label>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setAssignTarget(null)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white font-semibold cursor-pointer">Confirm Tailor Assignment</button>
            </div>
          </form>
        </div>
      )}

      {/* Receive Tailor Work Modal */}
      {receiveTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleReceiveSubmit} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-lg p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="text-sm font-bold">Receive Sewn Work — {receiveTarget.orderCode} ({receiveTarget.designCode})</h3>
              <button type="button" onClick={() => setReceiveTarget(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] flex justify-between font-semibold">
              <span>Pending to Receive: {receiveTarget.pendingQuantity} pcs</span>
              <span>Rate: {formatBdt(receiveTarget.agreedRatePerPiece)}/pc</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold text-emerald-700 mb-1">Accepted Sewn *</label>
                <input type="number" min={0} max={receiveTarget.pendingQuantity} value={acceptedQty} onChange={(e) => setAcceptedQty(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-rose-600 mb-1">Rejected</label>
                <input type="number" min={0} max={receiveTarget.pendingQuantity} value={rejectedQty} onChange={(e) => setRejectedQty(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-amber-600 mb-1">Damaged</label>
                <input type="number" min={0} max={receiveTarget.pendingQuantity} value={damagedQty} onChange={(e) => setDamagedQty(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Receiving Date</label>
              <input type="date" value={receiveDate} onChange={(e) => setReceiveDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={reworkRequested} onChange={(e) => setReworkRequested(e.target.checked)} />
              <span>Flag rejected pieces for sewing rework</span>
            </label>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Note</label>
              <input value={receiveNotes} onChange={(e) => setReceiveNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)]">
              <span className="font-bold text-emerald-700 tabular-nums">Tailor Payable Now: {formatBdt(acceptedQty * receiveTarget.agreedRatePerPiece)}</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => setReceiveTarget(null)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer">Cancel</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer">Save Receiving</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
