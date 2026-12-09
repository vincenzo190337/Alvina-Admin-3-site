import React, { useMemo, useState } from 'react';
import {
  approveStockCountSession,
  createStockCountSession,
  decideStockReconciliation,
  submitStockReconciliation,
  updateStockCountItems,
  type ProductAnalysisOverviewSnapshot,
} from '../../../services/api/productAnalysisService';
import { Barcode, CheckCircle2, ClipboardCheck, History, Plus, ShieldCheck, XCircle } from 'lucide-react';

interface AllProductAnalysisOperationsTabProps {
  snapshot: ProductAnalysisOverviewSnapshot;
  onRefresh: () => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
}

export const AllProductAnalysisOperationsTab: React.FC<AllProductAnalysisOperationsTabProps> = ({
  snapshot,
  onRefresh,
  onNotify,
}) => {
  const { permissions, products, locations, availableCategories, reconciliations, stockCounts, auditTrail } = snapshot;

  // Reconciliation form state
  const [recProductId, setRecProductId] = useState<number>(products[0]?.productId || 0);
  const [recLocationId, setRecLocationId] = useState<string>(locations[0]?.id || 'office');
  const [recPhysicalQty, setRecPhysicalQty] = useState<number>(0);
  const [recReason, setRecReason] = useState('Physical Cycle Count');
  const [recNotes, setRecNotes] = useState('');
  const [submittingRec, setSubmittingRec] = useState(false);

  // Stock Count creation & active session editing state
  const [cntTitle, setCntTitle] = useState('');
  const [cntLocId, setCntLocId] = useState(locations[0]?.id || 'office');
  const [cntCat, setCntCat] = useState('All');
  const [cntStaff, setCntStaff] = useState('');
  const [creatingCnt, setCreatingCnt] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string>(stockCounts[0]?.id || '');
  const [scanInput, setScanInput] = useState('');
  const [draftCounts, setDraftCounts] = useState<Record<number, number>>({});
  const [savingCnt, setSavingCnt] = useState(false);

  // Audit filter
  const [auditSearch, setAuditSearch] = useState('');

  const activeSession = useMemo(
    () => stockCounts.find((s) => s.id === activeSessionId) || stockCounts[0] || null,
    [stockCounts, activeSessionId]
  );

  const handleRecSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recProductId) return;
    setSubmittingRec(true);
    const res = await submitStockReconciliation({
      productId: recProductId,
      locationId: recLocationId,
      physicalCount: recPhysicalQty,
      reason: recReason,
      notes: recNotes,
    });
    setSubmittingRec(false);
    if (res.ok) {
      onNotify?.('success', 'Stock reconciliation submitted for verification & approval.');
      setRecNotes('');
      onRefresh();
    } else {
      onNotify?.('error', res.error || 'Failed to submit reconciliation.');
    }
  };

  const handleRecDecision = async (id: string, decision: 'approve' | 'reject') => {
    const res = await decideStockReconciliation({ id, decision });
    if (res.ok) {
      onNotify?.('success', decision === 'approve' ? 'Reconciliation approved & stock adjusted.' : 'Reconciliation rejected.');
      onRefresh();
    } else {
      onNotify?.('error', res.error || 'Failed to process decision.');
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingCnt(true);
    const res = await createStockCountSession({
      title: cntTitle.trim() || undefined,
      locationId: cntLocId,
      categoryFilter: cntCat,
      assignedStaff: cntStaff.trim() || undefined,
    });
    setCreatingCnt(false);
    if (res.ok) {
      onNotify?.('success', 'Stock Count Session created.');
      setCntTitle('');
      if (res.data?.session?.id) setActiveSessionId(res.data.session.id);
      onRefresh();
    } else {
      onNotify?.('error', res.error || 'Failed to create stock count session.');
    }
  };

  const handleBarcodeScanIncrement = () => {
    if (!activeSession || !scanInput.trim()) return;
    const q = scanInput.trim().toLowerCase();
    const match = activeSession.items.find(
      (it) =>
        (it.barcode || '').toLowerCase() === q ||
        (it.sku || '').toLowerCase() === q ||
        it.centralProductId.toLowerCase() === q
    );
    if (!match) {
      onNotify?.('warning', `No item matching barcode/SKU "${scanInput}" in this session.`);
      return;
    }
    const current = draftCounts[match.productId] ?? match.countedQty ?? 0;
    setDraftCounts((prev) => ({ ...prev, [match.productId]: current + 1 }));
    setScanInput('');
    onNotify?.('info', `Scanned ${match.productName}: Count = ${current + 1}`);
  };

  const handleSaveSessionItems = async (submitForVerification: boolean) => {
    if (!activeSession) return;
    const updates = Object.entries(draftCounts).map(([pid, qty]) => ({
      productId: Number(pid),
      countedQty: Number(qty),
      scanSource: 'Manual' as const,
    }));
    setSavingCnt(true);
    const res = await updateStockCountItems({
      sessionId: activeSession.id,
      updates,
      submitForVerification,
    });
    setSavingCnt(false);
    if (res.ok) {
      onNotify?.('success', submitForVerification ? 'Submitted count session for verification.' : 'Partial counts saved.');
      setDraftCounts({});
      onRefresh();
    } else {
      onNotify?.('error', res.error || 'Failed to update stock count items.');
    }
  };

  const handleApproveSession = async (sessionId: string, decision: 'approve' | 'reject') => {
    const res = await approveStockCountSession({ sessionId, decision });
    if (res.ok) {
      onNotify?.('success', decision === 'approve' ? 'Stock Count approved & inventory updated.' : 'Stock Count rejected.');
      onRefresh();
    } else {
      onNotify?.('error', res.error || 'Failed to finalize stock count.');
    }
  };

  const filteredAudit = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return auditTrail;
    return auditTrail.filter((a) =>
      `${a.action} ${a.productName} ${a.centralProductId || ''} ${a.performedBy} ${a.reason || ''} ${a.approvalRef || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [auditTrail, auditSearch]);

  return (
    <div className="space-y-4">
      {/* Section 12: Physical Stock Reconciliation */}
      <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
        <div>
          <h3 className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5">
            <ClipboardCheck className="w-3.5 h-3.5 text-[#DB2777]" />
            <span>12. Physical Stock Reconciliation (Approval Required — Zero Silent Overwrites)</span>
          </h3>
          <p className="text-[11px] text-[var(--admin-text-muted)]">
            Compare System Stock vs Physical Count. Variances only modify stock after authorized verification & approval.
          </p>
        </div>

        {permissions.canManageReconciliation && (
          <form onSubmit={handleRecSubmit} className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-end p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="sm:col-span-2">
              <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">Product</label>
              <select
                value={recProductId}
                onChange={(e) => setRecProductId(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
              >
                {products.map((p) => (
                  <option key={p.productId} value={p.productId}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">Location</label>
              <select
                value={recLocationId}
                onChange={(e) => setRecLocationId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">Physical Count</label>
              <input
                type="number"
                min={0}
                value={recPhysicalQty}
                onChange={(e) => setRecPhysicalQty(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">Reason</label>
              <input
                value={recReason}
                onChange={(e) => setRecReason(e.target.value)}
                placeholder="Cycle count / Damage"
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
              />
            </div>
            <button
              type="submit"
              disabled={submittingRec}
              className="px-3 py-1.5 rounded-lg bg-[#0F2342] text-white keep-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {submittingRec ? 'Submitting...' : 'Submit Count'}
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--admin-border)] text-[10.5px] uppercase text-[var(--admin-text-muted)]">
                <th className="py-2 pr-3">Product & Location</th>
                <th className="py-2 px-2 text-right">System</th>
                <th className="py-2 px-2 text-right">Physical</th>
                <th className="py-2 px-2 text-right">Variance</th>
                <th className="py-2 px-2">Reason / By</th>
                <th className="py-2 px-2">Status</th>
                <th className="py-2 pl-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {reconciliations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-5 text-center text-[var(--admin-text-muted)]">
                    No physical stock reconciliations logged yet.
                  </td>
                </tr>
              ) : (
                reconciliations.slice(0, 30).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3">
                      <div className="font-semibold text-[var(--admin-text)]">{r.productName}</div>
                      <div className="text-[10.5px] text-[var(--admin-text-muted)] font-mono">
                        {r.locationName} · {r.sku}
                      </div>
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{r.systemStock}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums font-bold">{r.physicalCount}</td>
                    <td className={`py-2 px-2 text-right font-mono tabular-nums font-bold ${r.difference < 0 ? 'text-rose-500' : r.difference > 0 ? 'text-emerald-600' : ''}`}>
                      {r.difference >= 0 ? `+${r.difference}` : r.difference} ({r.varianceType})
                    </td>
                    <td className="py-2 px-2 text-[var(--admin-text-muted)]">
                      {r.reason} · {r.countedBy}
                    </td>
                    <td className="py-2 px-2 font-semibold">
                      {r.status} {r.adjustmentRef ? `(${r.adjustmentRef})` : ''}
                    </td>
                    <td className="py-2 pl-2 text-right space-x-1.5">
                      {r.status === 'Pending Approval' && permissions.canManageReconciliation && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRecDecision(r.id, 'approve')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 text-white text-[10.5px] font-bold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRecDecision(r.id, 'reject')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-600 text-white text-[10.5px] font-bold cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Reject</span>
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 19: Stock Count Sessions */}
      <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <Barcode className="w-3.5 h-3.5 text-[#DB2777]" />
              <span>19. Stock Count Sessions (Barcode Scan + Manual Count + Verification)</span>
            </h3>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              Create location stock count sheets, scan barcodes or enter partial counts, verify, and apply approved adjustments.
            </p>
          </div>
          {stockCounts.length > 0 && (
            <select
              value={activeSession?.id || ''}
              onChange={(e) => setActiveSessionId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
            >
              {stockCounts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.sessionCode} — {s.title} [{s.status}]
                </option>
              ))}
            </select>
          )}
        </div>

        {permissions.canManageStockCount && (
          <form onSubmit={handleCreateSession} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-end p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div>
              <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">Session Title</label>
              <input
                value={cntTitle}
                onChange={(e) => setCntTitle(e.target.value)}
                placeholder="Showroom Monthly Audit"
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">Location</label>
              <select
                value={cntLocId}
                onChange={(e) => setCntLocId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">Category Scope</label>
              <select
                value={cntCat}
                onChange={(e) => setCntCat(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
              >
                <option value="All">All Categories</option>
                {availableCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">Assigned Staff</label>
              <input
                value={cntStaff}
                onChange={(e) => setCntStaff(e.target.value)}
                placeholder="Staff name"
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
              />
            </div>
            <button
              type="submit"
              disabled={creatingCnt}
              className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F2342] text-white keep-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{creatingCnt ? 'Creating...' : 'New Count Session'}</span>
            </button>
          </form>
        )}

        {activeSession && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] font-mono">
                <strong>{activeSession.sessionCode}</strong> · {activeSession.locationName} · Assigned: {activeSession.assignedStaff} · Status:{' '}
                <strong>{activeSession.status}</strong>
                {activeSession.adjustmentRef ? ` · Ref: ${activeSession.adjustmentRef}` : ''}
              </div>
              {activeSession.status !== 'Approved' && activeSession.status !== 'Rejected' && permissions.canManageStockCount && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={scanInput}
                    onChange={(e) => setScanInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleBarcodeScanIncrement();
                      }
                    }}
                    placeholder="Scan Barcode / SKU (+1)..."
                    className="px-2.5 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)]"
                  />
                  <button
                    type="button"
                    onClick={handleBarcodeScanIncrement}
                    className="px-2.5 py-1 rounded border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-semibold cursor-pointer"
                  >
                    +1 Scan
                  </button>
                  <button
                    type="button"
                    disabled={savingCnt}
                    onClick={() => handleSaveSessionItems(false)}
                    className="px-2.5 py-1 rounded border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-bold cursor-pointer"
                  >
                    Save Partial
                  </button>
                  <button
                    type="button"
                    disabled={savingCnt}
                    onClick={() => handleSaveSessionItems(true)}
                    className="px-2.5 py-1 rounded bg-[#0F2342] text-white keep-white text-xs font-bold cursor-pointer"
                  >
                    Submit Verification
                  </button>
                  {permissions.canManageReconciliation && (
                    <button
                      type="button"
                      onClick={() => handleApproveSession(activeSession.id, 'approve')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Admin Approve</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="overflow-x-auto max-h-72 overflow-y-auto border border-[var(--admin-border)] rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[10.5px] uppercase text-[var(--admin-text-muted)]">
                  <tr>
                    <th className="p-2">Product</th>
                    <th className="p-2">SKU / Barcode</th>
                    <th className="p-2 text-right">System</th>
                    <th className="p-2 text-right">Counted</th>
                    <th className="p-2 text-right">Variance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {activeSession.items.map((it) => {
                    const effectiveVal = draftCounts[it.productId] ?? it.countedQty;
                    const diff = effectiveVal !== null && effectiveVal !== undefined ? effectiveVal - it.systemStock : 0;
                    return (
                      <tr key={it.id}>
                        <td className="p-2 font-semibold text-[var(--admin-text)]">{it.productName}</td>
                        <td className="p-2 font-mono text-[var(--admin-text-muted)]">
                          {it.sku} {it.barcode ? `/ ${it.barcode}` : ''}
                        </td>
                        <td className="p-2 text-right font-mono tabular-nums">{it.systemStock}</td>
                        <td className="p-2 text-right">
                          {activeSession.status === 'Approved' || activeSession.status === 'Rejected' ? (
                            <span className="font-mono tabular-nums font-bold">{it.countedQty ?? '—'}</span>
                          ) : (
                            <input
                              type="number"
                              min={0}
                              value={effectiveVal ?? ''}
                              placeholder="—"
                              onChange={(e) => {
                                const val = e.target.value === '' ? undefined : Math.max(0, Number(e.target.value));
                                setDraftCounts((prev) => {
                                  const next = { ...prev };
                                  if (val === undefined) delete next[it.productId];
                                  else next[it.productId] = val;
                                  return next;
                                });
                              }}
                              className="w-20 px-2 py-1 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-right font-mono text-xs text-[var(--admin-text)]"
                            />
                          )}
                        </td>
                        <td className={`p-2 text-right font-mono tabular-nums font-bold ${diff < 0 ? 'text-rose-500' : diff > 0 ? 'text-emerald-600' : 'text-[var(--admin-text-muted)]'}`}>
                          {effectiveVal !== null && effectiveVal !== undefined ? (diff >= 0 ? `+${diff}` : diff) : 'Pending'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Section 20: Immutable Product Audit Trail */}
      <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-[#DB2777]" />
              <span>20. Immutable Product Audit Trail</span>
            </h3>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              Create, Edit, Central Link, Transfer, Adjust, Duplicate Merge, Reconciliation, Stock Count & Threshold History.
            </p>
          </div>
          <input
            value={auditSearch}
            onChange={(e) => setAuditSearch(e.target.value)}
            placeholder="Filter audit logs..."
            className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
          />
        </div>

        {!permissions.canViewAudit ? (
          <div className="p-4 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center text-[var(--admin-text-muted)]">
            Audit Trail access restricted (`all_product_analysis.view_audit` required).
          </div>
        ) : (
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[10.5px] uppercase text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-3">Timestamp</th>
                  <th className="py-2 px-2">Action</th>
                  <th className="py-2 px-2">Product / Central ID</th>
                  <th className="py-2 px-2">Change Details</th>
                  <th className="py-2 px-2">Reason / Ref</th>
                  <th className="py-2 pl-2">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredAudit.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-5 text-center text-[var(--admin-text-muted)]">
                      No product audit records match the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredAudit.slice(0, 120).map((a) => (
                    <tr key={a.id}>
                      <td className="py-2 pr-3 font-mono text-[10.5px] text-[var(--admin-text-muted)] whitespace-nowrap">
                        {a.timestamp.slice(0, 19).replace('T', ' ')}
                      </td>
                      <td className="py-2 px-2 font-mono font-bold text-[var(--admin-text)]">{a.action}</td>
                      <td className="py-2 px-2">
                        <div className="font-semibold text-[var(--admin-text)]">{a.productName}</div>
                        <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                          {a.centralProductId || `#${a.productId}`} {a.locationName ? `· ${a.locationName}` : ''}
                        </div>
                      </td>
                      <td className="py-2 px-2 text-[11px] font-mono text-[var(--admin-text-muted)]">
                        {a.oldValue ? `${a.oldValue} → ` : ''}
                        <span className="text-[var(--admin-text)]">{a.newValue || '—'}</span>
                      </td>
                      <td className="py-2 px-2 text-[11px] text-[var(--admin-text-muted)]">
                        {a.reason || '—'} {a.approvalRef ? `(${a.approvalRef})` : ''}
                      </td>
                      <td className="py-2 pl-2 text-[11px]">
                        <span className="font-semibold text-[var(--admin-text)]">{a.performedBy}</span>
                        <span className="text-[var(--admin-text-muted)]"> · {a.userRole}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
