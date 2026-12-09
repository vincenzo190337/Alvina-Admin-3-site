import React, { useMemo, useState } from 'react';
import { ClipboardCheck, Upload, X } from 'lucide-react';
import type {
  CustomDressOrder,
  CustomDressOrderItem,
  CustomDressQualityChecklistState,
  CustomDressStateBundle,
} from '../../../types';
import type { CustomDressPageId } from '../../../app/customDressNavigation';
import { customDressApi } from '../../../services/api/customDressApi';
import { permissionService } from '../../../services/permissions/permissionsService';
import { getStatusBadgeClass } from '../utils/cdpHelpers';

interface QualityCheckPageProps {
  state: CustomDressStateBundle;
  focusOrderId?: string;
  userRole: string;
  staffGrantedPermissions?: string[];
  onStateUpdated: (next: CustomDressStateBundle) => void;
  onNavigateTab: (tab: CustomDressPageId, focusOrderId?: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const CHECKLIST_LABELS: { key: keyof CustomDressQualityChecklistState; label: string }[] = [
  { key: 'correctDesign', label: 'Correct Design' },
  { key: 'correctDressSize', label: 'Correct Dress Size' },
  { key: 'correctPant', label: 'Correct Pant' },
  { key: 'correctQuantity', label: 'Correct Quantity' },
  { key: 'sewingQuality', label: 'Sewing Quality' },
  { key: 'stitchingQuality', label: 'Stitching Quality' },
  { key: 'finishing', label: 'Finishing' },
  { key: 'fabricCondition', label: 'Fabric Condition' },
  { key: 'colorDesignMatch', label: 'Color / Design Match' },
  { key: 'accessories', label: 'Accessories' },
  { key: 'overallCondition', label: 'Overall Condition' },
];

const DEFAULT_CHECKLIST: CustomDressQualityChecklistState = {
  correctDesign: true,
  correctDressSize: true,
  correctPant: true,
  correctQuantity: true,
  sewingQuality: true,
  stitchingQuality: true,
  finishing: true,
  fabricCondition: true,
  colorDesignMatch: true,
  accessories: true,
  overallCondition: true,
};

export const QualityCheckPage: React.FC<QualityCheckPageProps> = ({
  state,
  focusOrderId,
  userRole,
  staffGrantedPermissions,
  onStateUpdated,
  onNavigateTab,
  onNotify,
}) => {
  const canPerform = permissionService.hasPermission(userRole, 'cdp.qc.perform', staffGrantedPermissions);
  const canApprove = permissionService.hasPermission(userRole, 'cdp.qc.approve', staffGrantedPermissions);

  const [filterOrder, setFilterOrder] = useState(focusOrderId || '');
  const [inspectTarget, setInspectTarget] = useState<{ order: CustomDressOrder; item: CustomDressOrderItem; remaining: number } | null>(null);
  const [approvedQty, setApprovedQty] = useState(0);
  const [failedQty, setFailedQty] = useState(0);
  const [reworkQty, setReworkQty] = useState(0);
  const [reworkTarget, setReworkTarget] = useState<'None' | 'Karigor' | 'Tailor'>('None');
  const [checklist, setChecklist] = useState<CustomDressQualityChecklistState>({ ...DEFAULT_CHECKLIST });
  const [evidenceImageUrl, setEvidenceImageUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const qcQueue = useMemo(() => {
    const out: { order: CustomDressOrder; item: CustomDressOrderItem; remaining: number }[] = [];
    state.orders.forEach((order) => {
      if (order.status === 'Cancelled') return;
      if (filterOrder && order.id !== filterOrder && !order.orderCode.toLowerCase().includes(filterOrder.toLowerCase())) return;
      order.items.forEach((item) => {
        const remaining = Math.max(0, item.tailorReceivedQty - item.qcApprovedQty);
        if (remaining > 0) out.push({ order, item, remaining });
      });
    });
    return out;
  }, [state.orders, filterOrder]);

  const openInspectModal = (row: { order: CustomDressOrder; item: CustomDressOrderItem; remaining: number }) => {
    setInspectTarget(row);
    setApprovedQty(canApprove ? row.remaining : 0);
    setFailedQty(0);
    setReworkQty(0);
    setReworkTarget('None');
    setChecklist({ ...DEFAULT_CHECKLIST });
    setEvidenceImageUrl('');
    setNotes('');
  };

  const handleSubmitQc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectTarget) return;
    setSubmitting(true);
    try {
      const res = await customDressApi.submitQualityCheck({
        orderId: inspectTarget.order.id,
        orderItemId: inspectTarget.item.id,
        approvedQuantity: approvedQty,
        failedQuantity: failedQty,
        reworkQuantity: reworkQty,
        reworkTarget,
        checklist,
        evidenceImageUrl: evidenceImageUrl.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      onStateUpdated(res.state);
      setInspectTarget(null);
      onNotify?.('success', `Recorded QC ${res.qc.qcCode} (${res.qc.result}).`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to submit QC.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-pink-600" />
            <span>Quality Check (11-Point Gatekeeper)</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Only QC-approved quantities become eligible for Automatic Billing & Courier Dispatch. Failed or rework pieces are strictly blocked from invoicing.
          </p>
        </div>
        <input
          type="text"
          value={filterOrder}
          onChange={(e) => setFilterOrder(e.target.value)}
          placeholder="Filter Order Code..."
          className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs"
        />
      </div>

      {/* QC Pending Queue */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)]">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--admin-text-muted)]">
            Tailored Pieces Waiting for QC Inspection ({qcQueue.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--admin-border)] text-[11px] uppercase text-[var(--admin-text-muted)]">
              <tr>
                <th className="px-3 py-2">Order ID</th>
                <th className="px-3 py-2">Customer</th>
                <th className="px-3 py-2">Design / Size / Pant</th>
                <th className="px-3 py-2 text-right">Tailor Sewn</th>
                <th className="px-3 py-2 text-right">QC Approved</th>
                <th className="px-3 py-2 text-right">Pending QC</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {qcQueue.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-[var(--admin-text-muted)]">
                    No tailored pieces currently waiting for QC inspection.
                  </td>
                </tr>
              ) : (
                qcQueue.map(({ order, item, remaining }) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2 font-bold">{order.orderCode}</td>
                    <td className="px-3 py-2">{order.customerName}</td>
                    <td className="px-3 py-2">{item.designCode} · {item.dressSize} / {item.pantSize || '-'}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{item.tailorReceivedQty}</td>
                    <td className="px-3 py-2 text-right font-bold text-emerald-600 tabular-nums">{item.qcApprovedQty}</td>
                    <td className="px-3 py-2 text-right font-bold text-indigo-600 tabular-nums">{remaining} pcs</td>
                    <td className="px-3 py-2 text-right">
                      {canPerform && (
                        <button
                          type="button"
                          onClick={() => openInspectModal({ order, item, remaining })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-pink-600 text-white font-semibold cursor-pointer"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" /> Inspect 11 Points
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

      {/* Inspection History */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--admin-text-muted)]">
            Quality Check Inspection Log ({state.qualityChecks.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--admin-border)] text-[11px] uppercase text-[var(--admin-text-muted)]">
              <tr>
                <th className="px-3 py-2">QC Code</th>
                <th className="px-3 py-2">Order / Design</th>
                <th className="px-3 py-2 text-right">Approved</th>
                <th className="px-3 py-2 text-right">Failed</th>
                <th className="px-3 py-2 text-right">Rework</th>
                <th className="px-3 py-2">Result</th>
                <th className="px-3 py-2">Checked By</th>
                <th className="px-3 py-2 text-right">Next Step</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {state.qualityChecks.map((qc) => (
                <tr key={qc.id}>
                  <td className="px-3 py-2 font-mono font-bold">{qc.qcCode}</td>
                  <td className="px-3 py-2">{qc.orderCode} · {qc.designCode}</td>
                  <td className="px-3 py-2 text-right font-bold text-emerald-600 tabular-nums">{qc.approvedQuantity}</td>
                  <td className="px-3 py-2 text-right text-rose-600 tabular-nums">{qc.failedQuantity}</td>
                  <td className="px-3 py-2 text-right text-amber-600 tabular-nums">{qc.reworkQuantity}</td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded-md font-semibold ${getStatusBadgeClass(qc.result)}`}>{qc.result}</span>
                  </td>
                  <td className="px-3 py-2 text-[var(--admin-text-muted)]">{qc.checkedBy}</td>
                  <td className="px-3 py-2 text-right">
                    {qc.approvedQuantity > 0 && (
                      <button
                        type="button"
                        onClick={() => onNavigateTab('cdp_automatic_billing', qc.orderId)}
                        className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                      >
                        Go to Billing →
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 11-Point Inspection Modal */}
      {inspectTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSubmitQc} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-2xl p-5 space-y-4 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="text-sm font-bold">11-Point QC Inspection — {inspectTarget.order.orderCode} ({inspectTarget.item.designCode})</h3>
              <button type="button" onClick={() => setInspectTarget(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              {CHECKLIST_LABELS.map((item) => (
                <label key={item.key} className="inline-flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={checklist[item.key]}
                    onChange={(e) => setChecklist((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-emerald-700 mb-1">Approved Qty (Max {inspectTarget.remaining})</label>
                <input
                  type="number"
                  min={0}
                  max={inspectTarget.remaining}
                  disabled={!canApprove}
                  value={approvedQty}
                  onChange={(e) => setApprovedQty(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold text-rose-600 mb-1">Failed Qty</label>
                <input
                  type="number"
                  min={0}
                  max={inspectTarget.remaining}
                  value={failedQty}
                  onChange={(e) => setFailedQty(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold text-amber-600 mb-1">Send for Rework</label>
                <input
                  type="number"
                  min={0}
                  max={inspectTarget.remaining}
                  value={reworkQty}
                  onChange={(e) => setReworkQty(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Rework Target</label>
                <select value={reworkTarget} onChange={(e) => setReworkTarget(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="None">None</option>
                  <option value="Karigor">Karigor</option>
                  <option value="Tailor">Tailor</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Evidence Photo (Optional)</label>
                <div className="flex gap-2">
                  <input value={evidenceImageUrl} onChange={(e) => setEvidenceImageUrl(e.target.value)} placeholder="URL or upload..." className="flex-1 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
                  <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer font-semibold">
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const r = new FileReader();
                        r.onload = () => setEvidenceImageUrl(String(r.result || ''));
                        r.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">QC Inspection Notes</label>
                <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Stitching/finishing feedback..." className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setInspectTarget(null)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer">Submit QC Decision</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
