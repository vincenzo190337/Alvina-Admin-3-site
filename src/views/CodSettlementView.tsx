import React, { useEffect, useMemo, useState } from 'react';
import {
  CodSettlement,
  Language,
  Order,
  SettlementPaymentChannel,
} from '../types';
import {
  CircleDollarSign,
  Plus,
  X,
  CheckCircle2,
  AlertTriangle,
  History,
} from 'lucide-react';

interface CodSettlementViewProps {
  settlements: CodSettlement[];
  orders?: Order[];
  actorName?: string;
  onSaveSettlement: (st: CodSettlement) => void;
  onNotify?: (type: 'success' | 'error' | 'info', message: string) => void;
  lang?: Language;
}

export const CodSettlementView: React.FC<CodSettlementViewProps> = ({
  settlements,
  orders = [],
  actorName = 'Accountant',
  onSaveSettlement,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'ledger' | 'reconciliation'>('ledger');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [auditModalSettlement, setAuditModalSettlement] = useState<CodSettlement | null>(null);

  // Settlement Form State
  const [courierName, setCourierName] = useState('Steadfast Courier');
  const [selectedOrderIds, setSelectedOrderIds] = useState<number[]>([]);
  const [consignmentCount, setConsignmentCount] = useState<number>(1);
  const [totalCodDue, setTotalCodDue] = useState<number>(0);
  const [deliveryCharges, setDeliveryCharges] = useState<number>(0);
  const [returnCharges, setReturnCharges] = useState<number>(0);
  const [otherAdjustments, setOtherAdjustments] = useState<number>(0);
  const [totalReceived, setTotalReceived] = useState<number>(0);
  const [paymentChannel, setPaymentChannel] = useState<SettlementPaymentChannel>('Bank');
  const [referenceId, setReferenceId] = useState('SET-' + Date.now().toString().slice(-5));
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isModalOpen && !auditModalSettlement) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsModalOpen(false);
        setAuditModalSettlement(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isModalOpen, auditModalSettlement]);

  const activeCourierOrders = useMemo(
    () =>
      orders.filter(
        (o) => !o.deletedAt && o.courierService && o.courierService !== 'Showroom Pickup' && o.status !== 'Cancelled'
      ),
    [orders]
  );

  // Detect already settled order IDs across existing immutable settlements to prevent double counting
  const settledOrderIdSet = useMemo(() => {
    const set = new Set<number>();
    settlements.forEach((s) => (s.orderIds || []).forEach((id) => set.add(id)));
    return set;
  }, [settlements]);

  const unsettledCourierOrders = useMemo(
    () =>
      activeCourierOrders.filter(
        (o) =>
          !settledOrderIdSet.has(o.id) &&
          o.courierService?.toLowerCase().includes(courierName.split(' ')[0].toLowerCase())
      ),
    [activeCourierOrders, settledOrderIdSet, courierName]
  );

  const summary = useMemo(() => {
    const expectedCod = settlements.reduce((s, c) => s + Number(c.totalCodDue || 0), 0);
    const receivedCod = settlements.reduce((s, c) => s + Number(c.totalReceived || 0), 0);
    const pendingCod = settlements.reduce((s, c) => s + Number(c.pendingCod || 0), 0);
    const delCharges = settlements.reduce((s, c) => s + Number(c.deliveryCharges || 0), 0);
    const retCharges = settlements.reduce((s, c) => s + Number(c.returnCharges || 0), 0);
    const adjustments = settlements.reduce((s, c) => s + Number(c.otherAdjustments || 0), 0);
    const netPayable = Math.max(0, expectedCod - delCharges - retCharges - adjustments);
    const difference = netPayable - receivedCod;
    const liveOrdersValue = activeCourierOrders.reduce(
      (s, o) => s + Math.max(0, Number(o.total || 0) - Number(o.advance || 0)),
      0
    );

    return {
      expectedCod,
      receivedCod,
      pendingCod,
      delCharges,
      retCharges,
      adjustments,
      netPayable,
      difference,
      liveOrdersValue,
    };
  }, [settlements, activeCourierOrders]);

  // Reconciliation classification from real orders & settlements
  const reconciliationData = useMemo(() => {
    const matched = settlements.filter(
      (s) => s.pendingCod === 0 && (s.difference ?? 0) === 0
    );
    const unmatchedOrders = activeCourierOrders.filter(
      (o) => o.status === 'Delivered' && !settledOrderIdSet.has(o.id)
    );
    const missingCod = settlements.filter((s) => s.pendingCod > 0 || s.reconciliationStatus === 'Missing COD');
    const excessCod = settlements.filter((s) => s.totalReceived > s.totalCodDue);
    const unexpectedCharges = settlements.filter(
      (s) => (s.returnCharges || 0) + (s.otherAdjustments || 0) > 0 && s.reconciliationStatus !== 'Resolved'
    );

    // Duplicate reference checks
    const refCounts = new Map<string, number>();
    settlements.forEach((s) => {
      refCounts.set(s.referenceId, (refCounts.get(s.referenceId) || 0) + 1);
    });
    const duplicates = settlements.filter((s) => (refCounts.get(s.referenceId) || 0) > 1);

    return { matched, unmatchedOrders, missingCod, excessCod, unexpectedCharges, duplicates };
  }, [settlements, activeCourierOrders, settledOrderIdSet]);

  const recalcFromSelectedOrders = (nextIds: number[]) => {
    setSelectedOrderIds(nextIds);
    const chosen = activeCourierOrders.filter((o) => nextIds.includes(o.id));
    if (chosen.length > 0) {
      const due = chosen.reduce((s, o) => s + Math.max(0, Number(o.total || 0) - Number(o.advance || 0)), 0);
      const fee = chosen.reduce((s, o) => s + Number(o.charge || 0), 0);
      setConsignmentCount(chosen.length);
      setTotalCodDue(due);
      setDeliveryCharges(fee);
      setTotalReceived(Math.max(0, due - fee - returnCharges - otherAdjustments));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedRef = referenceId.trim() || `COD-${Date.now().toString().slice(-5)}`;
    const duplicateRef = settlements.some(
      (s) => s.referenceId.toLowerCase() === trimmedRef.toLowerCase()
    );
    if (duplicateRef) {
      onNotify?.('error', `Duplicate reference ID "${trimmedRef}" rejected. Use a unique payout reference.`);
      return;
    }

    const netAmount = Math.max(0, totalCodDue - deliveryCharges - returnCharges - otherAdjustments);
    const difference = netAmount - totalReceived;
    const pending = Math.max(0, difference);
    const reconciliationStatus: CodSettlement['reconciliationStatus'] =
      difference === 0
        ? 'Matched'
        : totalReceived > netAmount
        ? 'Excess COD'
        : 'Missing COD';

    const now = new Date().toISOString();
    const item: CodSettlement = {
      id: Date.now(),
      settlementCode: `STL-${now.slice(2, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 899)}`,
      courierName,
      consignmentCount: Math.max(1, consignmentCount),
      totalCodDue,
      deliveryCharges,
      returnCharges,
      otherAdjustments,
      netAmount,
      totalReceived,
      pendingCod: pending,
      difference,
      settlementDate: now.slice(0, 10),
      referenceId: trimmedRef,
      paymentChannel,
      orderIds: selectedOrderIds,
      reconciliationStatus,
      notes: notes.trim() || undefined,
      recordedBy: actorName,
      status: pending === 0 ? 'Full Settled' : totalReceived > 0 ? 'Partial' : 'Pending',
      auditHistory: [
        {
          timestamp: now,
          action: 'Settlement Created',
          actor: actorName,
          note: `Channel: ${paymentChannel} · Expected Net ৳${netAmount} · Received ৳${totalReceived}`,
        },
      ],
    };

    onSaveSettlement(item);
    onNotify?.('success', `Settlement ${item.settlementCode} recorded (${item.status}).`);
    setIsModalOpen(false);
    setSelectedOrderIds([]);
    setNotes('');
    setReferenceId('SET-' + Date.now().toString().slice(-5));
  };

  const handleResolveDiscrepancy = (s: CodSettlement) => {
    const now = new Date().toISOString();
    const resolved: CodSettlement = {
      ...s,
      reconciliationStatus: 'Resolved',
      auditHistory: [
        ...(s.auditHistory || []),
        {
          timestamp: now,
          action: 'Discrepancy Marked Resolved',
          actor: actorName,
          note: `Verified variance of ৳${s.difference ?? s.pendingCod}`,
        },
      ],
    };
    onSaveSettlement(resolved);
    onNotify?.('success', `Reconciliation marked Resolved for ${s.referenceId}.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <CircleDollarSign className="w-5 h-5 text-[var(--admin-text)]" />
            <span>{isBn ? 'COD সেটেলমেন্ট ও রিকনসিলিয়েশন' : 'COD Settlements & Reconciliation'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'কুরিয়ার COD কালেকশন, চার্জ সমন্বয়, ব্যাংক/MFS পেমেন্ট ও অডিট হিস্ট্রি'
              : 'Reconcile expected vs collected COD across Bank, bKash, Nagad, Rocket, Cash & Courier payouts'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('ledger')}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                activeTab === 'ledger' ? 'bg-[#0F2342] text-white keep-white' : 'text-[var(--admin-text-muted)]'
              }`}
            >
              Settlements ({settlements.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reconciliation')}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                activeTab === 'reconciliation' ? 'bg-[#0F2342] text-white keep-white' : 'text-[var(--admin-text-muted)]'
              }`}
            >
              Reconciliation ({reconciliationData.unmatchedOrders.length + reconciliationData.missingCod.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#0F2342] text-white keep-white cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isBn ? 'নতুন সেটেলমেন্ট' : 'New Settlement'}</span>
          </button>
        </div>
      </div>

      {/* COD Financial Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Total Expected COD</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[var(--admin-text)] mt-1">
            ৳{summary.expectedCod.toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
            Live Orders Pipeline: ৳{summary.liveOrdersValue.toLocaleString()}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Received COD Payout</div>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-500 mt-1">
            ৳{summary.receivedCod.toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">Net Payable: ৳{summary.netPayable.toLocaleString()}</div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Pending COD Receivable</div>
          <div className="text-xl font-bold font-mono tabular-nums text-amber-500 mt-1">
            ৳{summary.pendingCod.toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
            Settlement Variance: ৳{summary.difference.toLocaleString()}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Courier & Return Charges</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[var(--admin-text)] mt-1">
            ৳{(summary.delCharges + summary.retCharges + summary.adjustments).toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
            Del ৳{summary.delCharges} · Ret ৳{summary.retCharges}
          </div>
        </div>
      </div>

      {/* TAB 1: SETTLEMENTS LEDGER */}
      {activeTab === 'ledger' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)] text-[11px]">
                  <th className="py-2.5 px-3">Date & ID</th>
                  <th className="py-2.5 px-3">Courier & Channel</th>
                  <th className="py-2.5 px-3">Reference</th>
                  <th className="py-2.5 px-3 text-right">Parcels</th>
                  <th className="py-2.5 px-3 text-right">Expected COD</th>
                  <th className="py-2.5 px-3 text-right">Charges / Adj</th>
                  <th className="py-2.5 px-3 text-right">Received</th>
                  <th className="py-2.5 px-3 text-right">Pending / Diff</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {settlements.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="py-3 px-3 font-mono">
                      <div className="font-semibold text-[var(--admin-text)]">{s.settlementCode || `#${s.id}`}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">{s.settlementDate}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[var(--admin-text)]">{s.courierName}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">{s.paymentChannel || 'Bank'}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[var(--admin-text)]">{s.referenceId}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-right">{s.consignmentCount}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-right text-[var(--admin-text)]">
                      ৳{s.totalCodDue.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-right text-[var(--admin-text-muted)]">
                      ৳{((s.deliveryCharges || 0) + (s.returnCharges || 0) + (s.otherAdjustments || 0)).toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold tabular-nums text-right text-emerald-500">
                      ৳{s.totalReceived.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold tabular-nums text-right text-amber-500">
                      ৳{s.pendingCod.toLocaleString()}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[var(--admin-text)]">{s.status}</div>
                      {s.reconciliationStatus && (
                        <div className="text-[10px] text-[var(--admin-text-muted)]">{s.reconciliationStatus}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setAuditModalSettlement(s)}
                        className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <History className="w-3 h-3" />
                        <span>Log</span>
                      </button>
                    </td>
                  </tr>
                ))}
                {settlements.length === 0 && (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-[var(--admin-text-muted)]">
                      No COD settlements recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: RECONCILIATION */}
      {activeTab === 'reconciliation' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Matched Settlements</div>
              <div className="text-lg font-bold font-mono text-emerald-500 mt-1">{reconciliationData.matched.length}</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Delivered Unsettled</div>
              <div className="text-lg font-bold font-mono text-amber-500 mt-1">{reconciliationData.unmatchedOrders.length}</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Missing COD Cases</div>
              <div className="text-lg font-bold font-mono text-rose-500 mt-1">{reconciliationData.missingCod.length}</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Excess COD Cases</div>
              <div className="text-lg font-bold font-mono text-[var(--admin-text)] mt-1">{reconciliationData.excessCod.length}</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Unexpected Charges</div>
              <div className="text-lg font-bold font-mono text-[var(--admin-text)] mt-1">{reconciliationData.unexpectedCharges.length}</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Duplicate Refs</div>
              <div className="text-lg font-bold font-mono text-[var(--admin-text)] mt-1">{reconciliationData.duplicates.length}</div>
            </div>
          </div>

          {/* Unsettled Delivered Orders */}
          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
              <span className="font-bold text-sm text-[var(--admin-text)]">
                Delivered Orders Awaiting COD Settlement ({reconciliationData.unmatchedOrders.length})
              </span>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-semibold cursor-pointer"
              >
                Settle Selected
              </button>
            </div>
            <div className="divide-y divide-[var(--admin-border)]">
              {reconciliationData.unmatchedOrders.length === 0 ? (
                <div className="p-8 text-center text-[var(--admin-text-muted)]">
                  All delivered courier orders are matched against settlement records.
                </div>
              ) : (
                reconciliationData.unmatchedOrders.slice(0, 12).map((o) => (
                  <div key={o.id} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-mono font-bold text-[var(--admin-text)]">
                        #{o.orderNumber || o.id} · {o.courierService}
                      </div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">
                        {o.customer} ({o.phone}) · CN: {o.courierConsignmentId || 'N/A'}
                      </div>
                    </div>
                    <div className="font-mono font-bold tabular-nums text-[var(--admin-text)]">
                      ৳{Math.max(0, o.total - (o.advance || 0)).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Variance / Discrepancy Settlements */}
          {reconciliationData.missingCod.length > 0 && (
            <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
              <div className="p-4 border-b border-[var(--admin-border)] font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>Unresolved COD Variances ({reconciliationData.missingCod.length})</span>
              </div>
              <div className="divide-y divide-[var(--admin-border)]">
                {reconciliationData.missingCod.map((s) => (
                  <div key={s.id} className="p-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-[var(--admin-text)]">
                        {s.courierName} · {s.referenceId} ({s.settlementDate})
                      </div>
                      <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                        Due: ৳{s.totalCodDue.toLocaleString()} · Received: ৳{s.totalReceived.toLocaleString()} · Pending: ৳{s.pendingCod.toLocaleString()}
                      </div>
                    </div>
                    {s.reconciliationStatus !== 'Resolved' ? (
                      <button
                        type="button"
                        onClick={() => handleResolveDiscrepancy(s)}
                        className="px-3 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Resolved</span>
                      </button>
                    ) : (
                      <span className="text-emerald-500 font-semibold">Resolved</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Settlement Entry Modal */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4 text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? 'কুরিয়ার পেমেন্ট সেটেলমেন্ট রেকর্ড' : 'Record Courier COD Settlement & Payout'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Courier Partner</label>
                  <select
                    value={courierName}
                    onChange={(e) => {
                      setCourierName(e.target.value);
                      setSelectedOrderIds([]);
                    }}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                  >
                    <option>Steadfast Courier</option>
                    <option>Pathao Courier</option>
                    <option>RedX Logistics</option>
                    <option>Paperfly</option>
                    <option>eCourier</option>
                    <option>Sundarban Courier Service</option>
                    <option>CarryBee Delivery</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Payment Channel</label>
                  <select
                    value={paymentChannel}
                    onChange={(e) => setPaymentChannel(e.target.value as SettlementPaymentChannel)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                  >
                    <option value="Bank">Bank Transfer</option>
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Rocket">Rocket</option>
                    <option value="Cash">Cash</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {unsettledCourierOrders.length > 0 && (
                <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                  <div className="font-semibold text-[var(--admin-text)]">
                    Select Unsettled Delivered/Dispatched Orders ({selectedOrderIds.length} selected)
                  </div>
                  <div className="max-h-32 overflow-y-auto space-y-1">
                    {unsettledCourierOrders.map((o) => (
                      <label key={o.id} className="flex items-center justify-between gap-2 cursor-pointer">
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedOrderIds.includes(o.id)}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...selectedOrderIds, o.id]
                                : selectedOrderIds.filter((id) => id !== o.id);
                              recalcFromSelectedOrders(next);
                            }}
                          />
                          <span className="font-mono font-semibold">#{o.orderNumber || o.id}</span>
                          <span className="text-[var(--admin-text-muted)]">{o.customer}</span>
                        </span>
                        <span className="font-mono tabular-nums">
                          ৳{Math.max(0, o.total - (o.advance || 0)).toLocaleString()}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Parcels Count</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={consignmentCount}
                    onChange={(e) => setConsignmentCount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Expected Gross COD (৳)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={totalCodDue}
                    onChange={(e) => setTotalCodDue(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Delivery Charges (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={deliveryCharges}
                    onChange={(e) => setDeliveryCharges(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Return Charges (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={returnCharges}
                    onChange={(e) => setReturnCharges(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Adjustments (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={otherAdjustments}
                    onChange={(e) => setOtherAdjustments(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Actual Received (৳) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={totalReceived}
                    onChange={(e) => setTotalReceived(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono text-[var(--admin-text)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Payout Reference ID *</label>
                  <input
                    required
                    value={referenceId}
                    onChange={(e) => setReferenceId(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Settlement Notes</label>
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Bank statement / TrxID reference"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#0F2342] text-white keep-white cursor-pointer"
                >
                  Save Settlement Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Audit History Modal */}
      {auditModalSettlement && (
        <div
          onClick={() => setAuditModalSettlement(null)}
          className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3 text-xs"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <div className="font-bold text-sm text-[var(--admin-text)]">
                Audit History — {auditModalSettlement.referenceId}
              </div>
              <button
                type="button"
                onClick={() => setAuditModalSettlement(null)}
                className="p-1 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {(auditModalSettlement.auditHistory || [
                {
                  timestamp: auditModalSettlement.settlementDate,
                  action: 'Recorded',
                  actor: auditModalSettlement.recordedBy || 'Finance',
                  note: `COD ৳${auditModalSettlement.totalCodDue} · Received ৳${auditModalSettlement.totalReceived}`,
                },
              ]).map((h, i) => (
                <div key={i} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <div className="flex justify-between font-semibold text-[var(--admin-text)]">
                    <span>{h.action}</span>
                    <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">{h.timestamp}</span>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                    By {h.actor} {h.note ? `· ${h.note}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
