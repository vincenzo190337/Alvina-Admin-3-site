import React, { useMemo, useState } from 'react';
import { Calculator, Download, Edit3, X } from 'lucide-react';
import type { CustomDressCostRecord, CustomDressStateBundle } from '../../../types';
import { customDressApi } from '../../../services/api/customDressApi';
import { exportRowsToCsv, formatBdt } from '../utils/cdpHelpers';

interface ProductionCostsPageProps {
  state: CustomDressStateBundle;
  onStateUpdated: (next: CustomDressStateBundle) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const ProductionCostsPage: React.FC<ProductionCostsPageProps> = ({ state, onStateUpdated, onNotify }) => {
  const [editTarget, setEditTarget] = useState<CustomDressCostRecord | null>(null);
  const [materialPerPc, setMaterialPerPc] = useState(0);
  const [accPerPc, setAccPerPc] = useState(0);
  const [otherPerPc, setOtherPerPc] = useState(0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const summary = useMemo(() => {
    const recs = state.costRecords;
    const totalRevenue = recs.reduce((s, r) => s + r.sellingRevenue, 0);
    const totalDirectCost = recs.reduce((s, r) => s + r.totalDirectCost, 0);
    const totalKarigor = recs.reduce((s, r) => s + r.karigorCost, 0);
    const totalTailor = recs.reduce((s, r) => s + r.tailorCost, 0);
    return {
      totalRevenue,
      totalDirectCost,
      totalKarigor,
      totalTailor,
      grossMargin: totalRevenue - totalDirectCost,
    };
  }, [state.costRecords]);

  const openEdit = (rec: CustomDressCostRecord) => {
    const order = state.orders.find((o) => o.id === rec.orderId);
    const item = order?.items.find((i) => i.id === rec.orderItemId);
    setEditTarget(rec);
    setMaterialPerPc(item?.materialCostPerPiece ?? 0);
    setAccPerPc(item?.accessoriesCostPerPiece ?? 0);
    setOtherPerPc(item?.otherCostPerPiece ?? 0);
    setNotes(rec.notes || '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editTarget.orderItemId) return;
    setSaving(true);
    try {
      const res = await customDressApi.updateCost({
        orderId: editTarget.orderId,
        orderItemId: editTarget.orderItemId,
        materialCostPerPiece: materialPerPc,
        accessoriesCostPerPiece: accPerPc,
        otherCostPerPiece: otherPerPc,
        notes: notes.trim() || undefined,
      });
      onStateUpdated(res.state);
      setEditTarget(null);
      onNotify?.('success', 'Updated direct production cost breakdown.');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to update costs.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Calculator className="w-5 h-5 text-pink-600" />
            <span>Direct Production Costs & Gross Margin</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Tracks Material, Karigor, Tailor, Accessories & Other Direct Costs separately. Gross Margin = Selling Revenue − Direct Production Cost.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            exportRowsToCsv(
              `custom-dress-production-costs-${new Date().toISOString().slice(0, 10)}.csv`,
              ['Order ID', 'Design Code', 'Material Cost', 'Karigor Cost', 'Tailor Cost', 'Accessories', 'Other Direct', 'Total Direct Cost', 'Selling Revenue', 'Gross Margin'],
              state.costRecords.map((r) => [r.orderCode, r.designCode, r.materialCost, r.karigorCost, r.tailorCost, r.accessoriesCost, r.otherDirectCost, r.totalDirectCost, r.sellingRevenue, r.grossMargin])
            )
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Export Cost Sheet CSV
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl p-3">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Selling Revenue</div>
          <div className="text-lg font-bold tabular-nums">{formatBdt(summary.totalRevenue)}</div>
        </div>
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl p-3">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Karigor Labor Accrued</div>
          <div className="text-lg font-bold tabular-nums">{formatBdt(summary.totalKarigor)}</div>
        </div>
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl p-3">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Tailor Labor Accrued</div>
          <div className="text-lg font-bold tabular-nums">{formatBdt(summary.totalTailor)}</div>
        </div>
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl p-3">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Total Direct Cost</div>
          <div className="text-lg font-bold tabular-nums">{formatBdt(summary.totalDirectCost)}</div>
        </div>
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl p-3">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Gross Margin</div>
          <div className="text-lg font-bold text-emerald-600 tabular-nums">{formatBdt(summary.grossMargin)}</div>
        </div>
      </div>

      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[11px] uppercase text-[var(--admin-text-muted)]">
              <tr>
                <th className="px-3 py-2.5">Order ID</th>
                <th className="px-3 py-2.5">Design Code</th>
                <th className="px-3 py-2.5 text-right">Material</th>
                <th className="px-3 py-2.5 text-right">Karigor</th>
                <th className="px-3 py-2.5 text-right">Tailor</th>
                <th className="px-3 py-2.5 text-right">Acc. & Other</th>
                <th className="px-3 py-2.5 text-right">Total Direct Cost</th>
                <th className="px-3 py-2.5 text-right">Selling Revenue</th>
                <th className="px-3 py-2.5 text-right">Gross Margin</th>
                <th className="px-3 py-2.5 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {state.costRecords.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2.5 font-bold">{r.orderCode}</td>
                  <td className="px-3 py-2.5 font-mono">{r.designCode}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatBdt(r.materialCost)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatBdt(r.karigorCost)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatBdt(r.tailorCost)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatBdt(r.accessoriesCost + r.otherDirectCost)}</td>
                  <td className="px-3 py-2.5 text-right font-bold tabular-nums">{formatBdt(r.totalDirectCost)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatBdt(r.sellingRevenue)}</td>
                  <td className="px-3 py-2.5 text-right font-bold text-emerald-600 tabular-nums">{formatBdt(r.grossMargin)}</td>
                  <td className="px-3 py-2.5 text-right">
                    <button type="button" onClick={() => openEdit(r)} className="inline-flex items-center p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-md p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="text-sm font-bold">Edit Direct Cost / pc — {editTarget.orderCode} ({editTarget.designCode})</h3>
              <button type="button" onClick={() => setEditTarget(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Material Cost / pc (৳)</label>
              <input type="number" min={0} value={materialPerPc} onChange={(e) => setMaterialPerPc(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Accessories Cost / pc (৳)</label>
              <input type="number" min={0} value={accPerPc} onChange={(e) => setAccPerPc(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Other Direct Cost / pc (৳)</label>
              <input type="number" min={0} value={otherPerPc} onChange={(e) => setOtherPerPc(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Cost Note</label>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setEditTarget(null)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white font-semibold cursor-pointer">Save Costs</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
