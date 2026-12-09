import React, { useMemo, useState } from 'react';
import { Factory, PackageCheck, Plus, Printer, Send, X } from 'lucide-react';
import type {
  CustomDressOrder,
  CustomDressOrderItem,
  CustomDressProductionAssignment,
  CustomDressStateBundle,
} from '../../../types';
import type { CustomDressPageId } from '../../../app/customDressNavigation';
import { customDressApi } from '../../../services/api/customDressApi';
import { permissionService } from '../../../services/permissions/permissionsService';
import { formatBdt, getStatusBadgeClass, openPrintableDocument } from '../utils/cdpHelpers';

interface ProductionPageProps {
  state: CustomDressStateBundle;
  focusOrderId?: string;
  userRole: string;
  staffGrantedPermissions?: string[];
  onStateUpdated: (next: CustomDressStateBundle) => void;
  onNavigateTab: (tab: CustomDressPageId, focusOrderId?: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const ProductionPage: React.FC<ProductionPageProps> = ({
  state,
  focusOrderId,
  userRole,
  staffGrantedPermissions,
  onStateUpdated,
  onNavigateTab,
  onNotify,
}) => {
  const canAssign = permissionService.hasPermission(userRole, 'cdp.production.assign_karigor', staffGrantedPermissions);
  const canSend = permissionService.hasPermission(userRole, 'cdp.production.send_work', staffGrantedPermissions);
  const canReceive = permissionService.hasPermission(userRole, 'cdp.production.receive_work', staffGrantedPermissions);

  const [filterOrder, setFilterOrder] = useState(focusOrderId || '');
  const [assignTarget, setAssignTarget] = useState<{ order: CustomDressOrder; item: CustomDressOrderItem; remaining: number } | null>(null);
  const [karigorId, setKarigorId] = useState('');
  const [assignQty, setAssignQty] = useState(1);
  const [agreedRate, setAgreedRate] = useState(state.settings.defaultKarigorRate);
  const [expectedDate, setExpectedDate] = useState('');
  const [markWorkSentNow, setMarkWorkSentNow] = useState(true);
  const [assignNotes, setAssignNotes] = useState('');

  const [receiveTarget, setReceiveTarget] = useState<CustomDressProductionAssignment | null>(null);
  const [acceptedQty, setAcceptedQty] = useState(0);
  const [rejectedQty, setRejectedQty] = useState(0);
  const [damagedQty, setDamagedQty] = useState(0);
  const [reworkRequested, setReworkRequested] = useState(false);
  const [receiveDate, setReceiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [receiveNotes, setReceiveNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activeKarigors = useMemo(() => state.karigors.filter((k) => k.status === 'Active'), [state.karigors]);

  // 11 Pipeline KPIs
  const kpis = useMemo(() => {
    const activeOrders = state.orders.filter((o) => o.status !== 'Cancelled');
    const totalOrders = activeOrders.length;
    const totalPieces = activeOrders.reduce((s, o) => s + o.totalQuantity, 0);
    const items = activeOrders.flatMap((o) => o.items);
    const pendingAssign = items.reduce((s, i) => s + Math.max(0, i.quantity - i.karigorAssignedQty), 0);
    const withKarigor = items.reduce((s, i) => s + Math.max(0, i.karigorAssignedQty - i.karigorReceivedQty - i.karigorDamagedQty), 0);
    const karigorPartial = activeOrders.filter((o) => o.items.some((i) => i.karigorReceivedQty > 0 && i.karigorReceivedQty < i.quantity)).length;
    const karigorDone = items.reduce((s, i) => s + i.karigorReceivedQty, 0);
    const tailoringInProg = items.reduce((s, i) => s + Math.max(0, i.tailorAssignedQty - i.tailorReceivedQty), 0);
    const readyQc = items.reduce((s, i) => s + Math.max(0, i.tailorReceivedQty - i.qcApprovedQty), 0);
    const readyBilling = items.reduce((s, i) => s + Math.max(0, i.qcApprovedQty - i.invoicedQty), 0);
    const readyShip = activeOrders.filter((o) => o.status === 'Ready to Ship').length;
    const dispatchedDelivered = activeOrders.filter((o) => o.status === 'Dispatched' || o.status === 'Delivered' || o.status === 'Courier Booked').length;

    return [
      { label: 'Total Orders', value: totalOrders },
      { label: 'Pieces Ordered', value: totalPieces },
      { label: 'Pending Assign', value: pendingAssign },
      { label: 'With Karigor', value: withKarigor },
      { label: 'Partial Batches', value: karigorPartial },
      { label: 'Karigor Accepted', value: karigorDone },
      { label: 'In Tailoring', value: tailoringInProg },
      { label: 'Ready for QC', value: readyQc },
      { label: 'Ready to Bill (pcs)', value: readyBilling },
      { label: 'Ready to Ship', value: readyShip },
      { label: 'Booked / Delivered', value: dispatchedDelivered },
    ];
  }, [state.orders]);

  const itemsNeedingKarigor = useMemo(() => {
    const out: { order: CustomDressOrder; item: CustomDressOrderItem; remaining: number }[] = [];
    state.orders.forEach((order) => {
      if (order.status === 'Cancelled') return;
      if (filterOrder && order.id !== filterOrder && !order.orderCode.toLowerCase().includes(filterOrder.toLowerCase())) return;
      order.items.forEach((item) => {
        const assignedSum = state.productionAssignments
          .filter((a) => a.orderItemId === item.id && a.status !== 'Cancelled')
          .reduce((s, a) => s + a.assignedQuantity, 0);
        const remaining = Math.max(0, item.quantity - assignedSum);
        if (remaining > 0) out.push({ order, item, remaining });
      });
    });
    return out;
  }, [state.orders, state.productionAssignments, filterOrder]);

  const filteredAssignments = useMemo(() => {
    if (!filterOrder) return state.productionAssignments;
    return state.productionAssignments.filter(
      (a) => a.orderId === filterOrder || a.orderCode.toLowerCase().includes(filterOrder.toLowerCase()) || a.karigorName.toLowerCase().includes(filterOrder.toLowerCase())
    );
  }, [state.productionAssignments, filterOrder]);

  const openAssignModal = (row: { order: CustomDressOrder; item: CustomDressOrderItem; remaining: number }) => {
    setAssignTarget(row);
    const firstK = activeKarigors[0];
    setKarigorId(firstK?.id || '');
    setAssignQty(row.remaining);
    setAgreedRate(row.item.karigorRateSnapshot || firstK?.defaultRatePerPiece || state.settings.defaultKarigorRate);
    setExpectedDate('');
    setMarkWorkSentNow(true);
    setAssignNotes('');
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget || !karigorId) return;
    setSubmitting(true);
    try {
      const res = await customDressApi.assignKarigor({
        orderId: assignTarget.order.id,
        orderItemId: assignTarget.item.id,
        karigorId,
        assignedQuantity: assignQty,
        agreedRatePerPiece: agreedRate,
        expectedCompletionDate: expectedDate || undefined,
        markWorkSentNow,
        notes: assignNotes,
      });
      onStateUpdated(res.state);
      setAssignTarget(null);
      onNotify?.('success', `Assigned ${assignQty} pcs to Karigor (${res.assignment.assignmentCode}).`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to assign Karigor.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendWork = async (pa: CustomDressProductionAssignment) => {
    const remainingToSend = pa.assignedQuantity - pa.sentQuantity;
    if (remainingToSend <= 0) return;
    try {
      const res = await customDressApi.sendKarigorWork(pa.id, { sentQuantity: remainingToSend });
      onStateUpdated(res.state);
      onNotify?.('success', `Marked ${remainingToSend} pcs sent to ${pa.karigorName}.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to send work.');
    }
  };

  const openReceiveModal = (pa: CustomDressProductionAssignment) => {
    setReceiveTarget(pa);
    setAcceptedQty(pa.pendingQuantity);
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
      const res = await customDressApi.receiveKarigorWork(receiveTarget.id, {
        acceptedQuantity: acceptedQty,
        rejectedQuantity: rejectedQty,
        damagedQuantity: damagedQty,
        reworkRequested,
        receivedDate: receiveDate,
        notes: receiveNotes,
      });
      onStateUpdated(res.state);
      setReceiveTarget(null);
      onNotify?.('success', `Recorded Karigor receiving (${acceptedQty} accepted, payable ${formatBdt(acceptedQty * receiveTarget.agreedRatePerPiece)}).`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to record receiving.');
    } finally {
      setSubmitting(false);
    }
  };

  const printKarigorSlip = (pa: CustomDressProductionAssignment) => {
    openPrintableDocument(
      `Karigor Work Slip ${pa.assignmentCode}`,
      `<h2>ALVINA — Karigor Production Work Slip</h2>
       <div class="meta">Slip: ${pa.assignmentCode} · Order: ${pa.orderCode} · Date: ${pa.assignedDate}</div>
       <div class="box">
         <strong>Karigor:</strong> ${pa.karigorName}<br/>
         <strong>Customer:</strong> ${pa.customerName}<br/>
         <strong>Design:</strong> ${pa.designCode} — ${pa.designName}<br/>
         <strong>Assigned Qty:</strong> ${pa.assignedQuantity} pcs · <strong>Agreed Per-Piece Rate:</strong> ৳${pa.agreedRatePerPiece}<br/>
         <strong>Received Accepted:</strong> ${pa.acceptedQuantity} · <strong>Pending:</strong> ${pa.pendingQuantity}
       </div>
       <p>Notes: ${pa.notes || 'Standard artisan specification'}</p>`
    );
  };

  return (
    <div className="space-y-4">
      {/* 11 Pipeline KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11 gap-2">
        {kpis.map((k) => (
          <div key={k.label} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl p-2.5">
            <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] truncate">{k.label}</div>
            <div className="text-lg font-bold text-[var(--admin-text)] tabular-nums mt-0.5">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Factory className="w-5 h-5 text-pink-600" />
            <span>Karigor Production & Partial Receiving</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Assign Karigors per order design item, send work, and record full or incremental partial batches. Only accepted completed pieces earn Karigor payable.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={filterOrder}
            onChange={(e) => setFilterOrder(e.target.value)}
            placeholder="Filter by Order Code or Karigor..."
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs"
          />
          {filterOrder && (
            <button type="button" onClick={() => setFilterOrder('')} className="text-xs text-pink-600 font-semibold cursor-pointer">
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Queue: Pending Karigor Assignment */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--admin-text-muted)]">
            Awaiting Karigor Assignment ({itemsNeedingKarigor.length} item lines)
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
                <th className="px-3 py-2 text-right">Unassigned Qty</th>
                <th className="px-3 py-2 text-right">Snapshot Rate/pc</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {itemsNeedingKarigor.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-[var(--admin-text-muted)]">
                    All active custom dress order items are assigned to Karigors.
                  </td>
                </tr>
              ) : (
                itemsNeedingKarigor.map(({ order, item, remaining }) => (
                  <tr key={item.id} className="hover:bg-[var(--admin-surface-alt)]/50">
                    <td className="px-3 py-2 font-bold">{order.orderCode}</td>
                    <td className="px-3 py-2">{order.customerName}</td>
                    <td className="px-3 py-2 font-medium">{item.designCode} — {item.designName}</td>
                    <td className="px-3 py-2">{item.dressSize} / {item.pantSize || '-'}</td>
                    <td className="px-3 py-2 text-right font-bold tabular-nums">{remaining} pcs</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatBdt(item.karigorRateSnapshot)}</td>
                    <td className="px-3 py-2 text-right">
                      {canAssign && (
                        <button
                          type="button"
                          onClick={() => openAssignModal({ order, item, remaining })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-pink-600 text-white font-semibold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Assign Karigor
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

      {/* Active Production Assignments */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--admin-text-muted)]">
            Active Karigor Assignments & Partial Receiving ({filteredAssignments.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--admin-border)] text-[11px] uppercase text-[var(--admin-text-muted)]">
              <tr>
                <th className="px-3 py-2">Slip / Order</th>
                <th className="px-3 py-2">Design</th>
                <th className="px-3 py-2">Karigor</th>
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
              {filteredAssignments.map((pa) => (
                <tr key={pa.id} className="hover:bg-[var(--admin-surface-alt)]/50">
                  <td className="px-3 py-2">
                    <div className="font-bold">{pa.orderCode}</div>
                    <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{pa.assignmentCode}</div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-medium">{pa.designCode}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">{pa.customerName}</div>
                  </td>
                  <td className="px-3 py-2 font-semibold">{pa.karigorName}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{pa.assignedQuantity}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{pa.sentQuantity}</td>
                  <td className="px-3 py-2 text-right font-bold text-emerald-600 tabular-nums">{pa.acceptedQuantity}</td>
                  <td className="px-3 py-2 text-right font-bold tabular-nums">{pa.pendingQuantity}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    <div>{formatBdt(pa.agreedRatePerPiece)}/pc</div>
                    <div className="text-[10px] font-bold">{formatBdt(pa.payableEarned)}</div>
                  </td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${getStatusBadgeClass(pa.status)}`}>{pa.status}</span>
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap space-x-1">
                    {canSend && pa.sentQuantity < pa.assignedQuantity && (
                      <button
                        type="button"
                        onClick={() => handleSendWork(pa)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-surface-alt)] cursor-pointer"
                      >
                        <Send className="w-3 h-3" /> Send
                      </button>
                    )}
                    {canReceive && pa.pendingQuantity > 0 && (
                      <button
                        type="button"
                        onClick={() => openReceiveModal(pa)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                      >
                        <PackageCheck className="w-3 h-3" /> Receive Batch
                      </button>
                    )}
                    {pa.acceptedQuantity > 0 && (
                      <button
                        type="button"
                        onClick={() => onNavigateTab('cdp_tailoring', pa.orderId)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-indigo-200 text-indigo-600 font-semibold cursor-pointer"
                      >
                        Tailor →
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => printKarigorSlip(pa)}
                      title="Print Work Slip"
                      className="inline-flex items-center p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Append-Only Production Receiving History */}
      {state.productionReceivings.length > 0 && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--admin-text-muted)]">
            Karigor Receiving Audit History ({state.productionReceivings.length} batch records — immutable)
          </h3>
          <div className="max-h-48 overflow-y-auto divide-y divide-[var(--admin-border)] text-xs">
            {state.productionReceivings.map((r) => (
              <div key={r.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold">{r.orderCode}</span> · {r.designCode} · {r.karigorName} · Date: {r.receivedDate}
                </div>
                <div className="tabular-nums flex items-center gap-3">
                  <span className="text-emerald-600 font-semibold">Accepted: {r.acceptedQuantity}</span>
                  {r.rejectedQuantity > 0 && <span className="text-rose-600">Rejected: {r.rejectedQuantity}</span>}
                  {r.damagedQuantity > 0 && <span className="text-amber-600">Damaged: {r.damagedQuantity}</span>}
                  <span className="font-bold">Payable +{formatBdt(r.payableAmount)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Assign Karigor Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleAssignSubmit} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-lg p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="text-sm font-bold">Assign Karigor — {assignTarget.order.orderCode} ({assignTarget.item.designCode})</h3>
              <button type="button" onClick={() => setAssignTarget(null)} className="p-1 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Select Active Karigor *</label>
              <select
                required
                value={karigorId}
                onChange={(e) => {
                  setKarigorId(e.target.value);
                  const found = activeKarigors.find((k) => k.id === e.target.value);
                  if (found && !assignTarget.item.karigorRateSnapshot) setAgreedRate(found.defaultRatePerPiece);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="">Choose Karigor...</option>
                {activeKarigors.map((k) => (
                  <option key={k.id} value={k.id}>{k.name} ({k.specialty}) — Default ৳{k.defaultRatePerPiece}/pc</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Assign Qty (Max {assignTarget.remaining})</label>
                <input type="number" min={1} max={assignTarget.remaining} value={assignQty} onChange={(e) => setAssignQty(Math.max(1, Math.min(assignTarget.remaining, Number(e.target.value) || 1)))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Agreed Per-Piece Rate (৳)</label>
                <input type="number" min={0} value={agreedRate} onChange={(e) => setAgreedRate(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Expected Completion Date</label>
              <input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={markWorkSentNow} onChange={(e) => setMarkWorkSentNow(e.target.checked)} />
              <span>Mark fabric & work sent to Karigor immediately</span>
            </label>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Work Instructions / Note</label>
              <input value={assignNotes} onChange={(e) => setAssignNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setAssignTarget(null)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white font-semibold cursor-pointer">Confirm Assignment</button>
            </div>
          </form>
        </div>
      )}

      {/* Receive Batch Modal */}
      {receiveTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleReceiveSubmit} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-lg p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="text-sm font-bold">Receive Karigor Work — {receiveTarget.orderCode} ({receiveTarget.designCode})</h3>
              <button type="button" onClick={() => setReceiveTarget(null)} className="p-1 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] flex items-center justify-between">
              <span>Pending to Receive: <strong className="tabular-nums">{receiveTarget.pendingQuantity} pcs</strong></span>
              <span>Agreed Rate: <strong className="tabular-nums">{formatBdt(receiveTarget.agreedRatePerPiece)}/pc</strong></span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold text-emerald-700 mb-1">Accepted Qty *</label>
                <input type="number" min={0} max={receiveTarget.pendingQuantity} value={acceptedQty} onChange={(e) => setAcceptedQty(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-rose-600 mb-1">Rejected Qty</label>
                <input type="number" min={0} max={receiveTarget.pendingQuantity} value={rejectedQty} onChange={(e) => setRejectedQty(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-amber-600 mb-1">Damaged Qty</label>
                <input type="number" min={0} max={receiveTarget.pendingQuantity} value={damagedQty} onChange={(e) => setDamagedQty(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Receiving Date</label>
              <input type="date" value={receiveDate} onChange={(e) => setReceiveDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={reworkRequested} onChange={(e) => setReworkRequested(e.target.checked)} />
              <span>Mark rejected pieces as Rework Required</span>
            </label>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Inspection Note</label>
              <input value={receiveNotes} onChange={(e) => setReceiveNotes(e.target.value)} placeholder="Partial batch notes..." className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)]">
              <div className="font-bold text-emerald-700 tabular-nums">
                Karigor Payable Earned Now: {formatBdt(acceptedQty * receiveTarget.agreedRatePerPiece)}
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setReceiveTarget(null)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer">Cancel</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer">Save Receiving Batch</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
