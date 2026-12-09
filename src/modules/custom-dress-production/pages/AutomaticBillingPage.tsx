import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Printer, Receipt, Truck } from 'lucide-react';
import type { CustomDressInvoice, CustomDressStateBundle } from '../../../types';
import type { CustomDressPageId } from '../../../app/customDressNavigation';
import { customDressApi } from '../../../services/api/customDressApi';
import { permissionService } from '../../../services/permissions/permissionsService';
import { formatBdt, getStatusBadgeClass, openPrintableDocument } from '../utils/cdpHelpers';

interface AutomaticBillingPageProps {
  state: CustomDressStateBundle;
  focusOrderId?: string;
  deliveryFees: { dhakaFee: number; subDhakaFee: number; outsideFee: number };
  userRole: string;
  staffGrantedPermissions?: string[];
  onStateUpdated: (next: CustomDressStateBundle) => void;
  onSyncOrders?: () => Promise<void> | void;
  onNavigateTab: (tab: CustomDressPageId, focusOrderId?: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const AutomaticBillingPage: React.FC<AutomaticBillingPageProps> = ({
  state,
  focusOrderId,
  deliveryFees,
  userRole,
  staffGrantedPermissions,
  onStateUpdated,
  onSyncOrders,
  onNavigateTab,
  onNotify,
}) => {
  const canGenerate = permissionService.hasPermission(userRole, 'cdp.billing.generate', staffGrantedPermissions);
  const canOverrideDelivery = permissionService.hasPermission(userRole, 'cdp.billing.edit_draft', staffGrantedPermissions);

  const eligibleOrders = useMemo(
    () => state.orders.filter((o) => o.status !== 'Cancelled' && o.items.some((i) => i.qcApprovedQty > i.invoicedQty)),
    [state.orders]
  );

  const [selectedOrderId, setSelectedOrderId] = useState(focusOrderId || eligibleOrders[0]?.id || '');
  const selectedOrder = useMemo(
    () => state.orders.find((o) => o.id === selectedOrderId) || eligibleOrders[0] || null,
    [state.orders, selectedOrderId, eligibleOrders]
  );

  const [billedQtyMap, setBilledQtyMap] = useState<Record<string, number>>({});
  const [addressInput, setAddressInput] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<'dhaka' | 'sub_dhaka' | 'outside'>('dhaka');
  const [deliveryCharge, setDeliveryCharge] = useState(deliveryFees.dhakaFee);
  const [deliveryOverrideReason, setDeliveryOverrideReason] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [taxAmount, setTaxAmount] = useState(0);
  const [advancePaid, setAdvancePaid] = useState(0);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (focusOrderId) setSelectedOrderId(focusOrderId);
  }, [focusOrderId]);

  useEffect(() => {
    if (!selectedOrder) return;
    const map: Record<string, number> = {};
    selectedOrder.items.forEach((it) => {
      map[it.id] = Math.max(0, it.qcApprovedQty - it.invoicedQty);
    });
    setBilledQtyMap(map);
    setAddressInput(selectedOrder.deliveryAddress || '');
    const z = selectedOrder.deliveryZone || 'dhaka';
    setDeliveryZone(z);
    const std = z === 'dhaka' ? deliveryFees.dhakaFee : z === 'sub_dhaka' ? deliveryFees.subDhakaFee : deliveryFees.outsideFee;
    setDeliveryCharge(std);
    setDeliveryOverrideReason('');
    setDiscountAmount(selectedOrder.discountAmount || 0);
    setTaxAmount(selectedOrder.taxAmount || 0);
    setAdvancePaid(selectedOrder.advanceAmount || 0);
  }, [selectedOrder?.id]);

  const standardFee =
    deliveryZone === 'dhaka' ? deliveryFees.dhakaFee : deliveryZone === 'sub_dhaka' ? deliveryFees.subDhakaFee : deliveryFees.outsideFee;
  const isDeliveryOverridden = deliveryCharge !== standardFee;

  const draftSubtotal = useMemo(() => {
    if (!selectedOrder) return 0;
    return selectedOrder.items.reduce((sum, it) => sum + (billedQtyMap[it.id] || 0) * it.unitPrice, 0);
  }, [selectedOrder, billedQtyMap]);

  const draftGrand = Math.max(0, draftSubtotal - discountAmount + deliveryCharge + taxAmount);
  const draftDue = Math.max(0, draftGrand - advancePaid);

  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    if (!addressInput.trim()) {
      onNotify?.('error', 'Confirmed full manual delivery address is required before generating Final Invoice.');
      return;
    }
    const items = selectedOrder.items
      .map((it) => ({ orderItemId: it.id, billedQuantity: billedQtyMap[it.id] || 0, unitPrice: it.unitPrice }))
      .filter((x) => x.billedQuantity > 0);
    if (items.length === 0) {
      onNotify?.('error', 'No QC-approved un-invoiced pieces selected.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await customDressApi.createInvoice({
        orderId: selectedOrder.id,
        items,
        deliveryAddress: addressInput.trim(),
        deliveryZone,
        confirmAddressNow: true,
        discountAmount,
        deliveryCharge,
        deliveryOverrideReason: isDeliveryOverridden ? deliveryOverrideReason.trim() : undefined,
        taxAmount,
        advancePaid,
        notes: notes.trim() || undefined,
        idempotencyKey: `inv-${selectedOrder.id}-${Date.now()}`,
      });
      onStateUpdated(res.state);
      await onSyncOrders?.();
      onNotify?.('success', `Generated Final Invoice ${res.invoice?.invoiceNumber} and synced to ALVINA Orders.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to generate Final Invoice.');
    } finally {
      setSubmitting(false);
    }
  };

  const printInv = (inv: CustomDressInvoice) => {
    openPrintableDocument(
      `Invoice ${inv.invoiceNumber}`,
      `<h2>ALVINA — Final Custom Dress Invoice</h2>
       <div class="meta">Invoice: ${inv.invoiceNumber} · Order: ${inv.orderCode} · Date: ${inv.createdAt.slice(0, 10)}</div>
       <div class="box"><strong>Customer:</strong> ${inv.customerName} (${inv.customerPhone})<br/><strong>Delivery Address:</strong> ${inv.deliveryAddress}</div>
       <table><thead><tr><th>Design</th><th>Size</th><th class="num">Qty</th><th class="num">Unit</th><th class="num">Total</th></tr></thead>
       <tbody>${inv.items.map((i) => `<tr><td>${i.designName} (${i.designCode})</td><td>${i.dressSize}</td><td class="num">${i.billedQuantity}</td><td class="num">৳${i.unitPrice}</td><td class="num">৳${i.lineTotal}</td></tr>`).join('')}</tbody></table>
       <div style="margin-top:12px;text-align:right">
         Subtotal: ${formatBdt(inv.subtotal)} | Discount: -${formatBdt(inv.discountAmount)} | Delivery: ${formatBdt(inv.deliveryCharge)}<br/>
         <strong>Grand Total: ${formatBdt(inv.grandTotal)}</strong> | Advance: -${formatBdt(inv.advancePaid)} | <strong>Due: ${formatBdt(inv.dueAmount)}</strong>
       </div>`
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Receipt className="w-5 h-5 text-pink-600" />
            <span>Automatic Billing & Final Invoice Generator</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Generates final invoices strictly from QC-approved un-invoiced items with confirmed manual addresses, syncing straight into ALVINA Orders.
          </p>
        </div>
        <select
          value={selectedOrder?.id || ''}
          onChange={(e) => setSelectedOrderId(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs min-w-[260px]"
        >
          <option value="">Select QC-Approved Order to Bill...</option>
          {eligibleOrders.map((o) => (
            <option key={o.id} value={o.id}>
              {o.orderCode} — {o.customerName} ({o.items.reduce((s, i) => s + Math.max(0, i.qcApprovedQty - i.invoicedQty), 0)} pcs ready)
            </option>
          ))}
        </select>
      </div>

      {selectedOrder && selectedOrder.items.some((i) => i.qcApprovedQty > i.invoicedQty) ? (
        <form onSubmit={handleGenerateInvoice} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
            <div>
              <div className="font-bold text-sm">{selectedOrder.orderCode} — {selectedOrder.customerName}</div>
              <div className="font-mono text-[var(--admin-text-muted)]">{selectedOrder.customerPhone} · Source: {selectedOrder.orderSource}</div>
            </div>
            <button type="button" onClick={() => onNavigateTab('cdp_customer_lookup', selectedOrder.id)} className="text-pink-600 font-semibold hover:underline cursor-pointer">
              Lookup Saved Addresses →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[11px] uppercase text-[var(--admin-text-muted)]">
                <tr>
                  <th className="px-3 py-2">Design</th>
                  <th className="px-3 py-2 text-right">Ordered</th>
                  <th className="px-3 py-2 text-right">QC Approved</th>
                  <th className="px-3 py-2 text-right">Already Invoiced</th>
                  <th className="px-3 py-2 text-right">Bill Qty Now</th>
                  <th className="px-3 py-2 text-right">Unit Price</th>
                  <th className="px-3 py-2 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {selectedOrder.items.map((it) => {
                  const maxBillable = Math.max(0, it.qcApprovedQty - it.invoicedQty);
                  const qty = billedQtyMap[it.id] || 0;
                  return (
                    <tr key={it.id}>
                      <td className="px-3 py-2 font-medium">{it.designName} ({it.designCode}) · {it.dressSize}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{it.quantity}</td>
                      <td className="px-3 py-2 text-right font-bold text-emerald-600 tabular-nums">{it.qcApprovedQty}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{it.invoicedQty}</td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          max={maxBillable}
                          value={qty}
                          onChange={(e) => setBilledQtyMap((p) => ({ ...p, [it.id]: Math.max(0, Math.min(maxBillable, Number(e.target.value) || 0)) }))}
                          className="w-20 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-right tabular-nums"
                        />
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatBdt(it.unitPrice)}</td>
                      <td className="px-3 py-2 text-right font-bold tabular-nums">{formatBdt(qty * it.unitPrice)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Confirmed Full Delivery Address *</label>
              <input
                required
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                placeholder="Enter full manual address or confirm via Customer Lookup"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Delivery Zone (ALVINA Config)</label>
              <select
                value={deliveryZone}
                onChange={(e) => {
                  const z = e.target.value as 'dhaka' | 'sub_dhaka' | 'outside';
                  setDeliveryZone(z);
                  const std = z === 'dhaka' ? deliveryFees.dhakaFee : z === 'sub_dhaka' ? deliveryFees.subDhakaFee : deliveryFees.outsideFee;
                  setDeliveryCharge(std);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="dhaka">Inside Dhaka (৳{deliveryFees.dhakaFee})</option>
                <option value="sub_dhaka">Sub Dhaka (৳{deliveryFees.subDhakaFee})</option>
                <option value="outside">Outside Dhaka (৳{deliveryFees.outsideFee})</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Delivery Charge (৳)</label>
              <input
                type="number"
                min={0}
                disabled={!canOverrideDelivery}
                value={deliveryCharge}
                onChange={(e) => setDeliveryCharge(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Discount (৳)</label>
              <input type="number" min={0} value={discountAmount} onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Tax (৳)</label>
              <input type="number" min={0} value={taxAmount} onChange={(e) => setTaxAmount(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Advance Paid (৳)</label>
              <input type="number" min={0} value={advancePaid} onChange={(e) => setAdvancePaid(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Invoice Note</label>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </div>
          </div>

          {isDeliveryOverridden && (
            <div>
              <label className="block font-semibold text-amber-700 mb-1">Delivery Override Reason (Required) *</label>
              <input
                required
                value={deliveryOverrideReason}
                onChange={(e) => setDeliveryOverrideReason(e.target.value)}
                placeholder="Explain why delivery fee differs from ALVINA standard zone tariff"
                className="w-full px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--admin-border)]">
            <div className="flex flex-wrap gap-4 tabular-nums">
              <span>Subtotal: <strong>{formatBdt(draftSubtotal)}</strong></span>
              <span>Grand Total: <strong className="text-sm">{formatBdt(draftGrand)}</strong></span>
              <span className="text-pink-600 font-bold">COD Due: {formatBdt(draftDue)}</span>
            </div>
            {canGenerate && (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white font-semibold cursor-pointer"
              >
                <Check className="w-4 h-4" /> {submitting ? 'Generating...' : 'Generate Final Invoice & Sync Orders'}
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-6 text-center text-xs text-[var(--admin-text-muted)]">
          No QC-approved un-invoiced orders currently selected. Complete Karigor → Tailoring → Quality Check first, or print generated invoices below.
        </div>
      )}

      {/* Generated Invoices Archive */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)]">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--admin-text-muted)]">
            Generated Final Invoices ({state.invoices.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--admin-border)] text-[11px] uppercase text-[var(--admin-text-muted)]">
              <tr>
                <th className="px-3 py-2">Invoice #</th>
                <th className="px-3 py-2">Order ID</th>
                <th className="px-3 py-2">Customer & Address</th>
                <th className="px-3 py-2 text-right">Qty</th>
                <th className="px-3 py-2 text-right">Grand Total</th>
                <th className="px-3 py-2 text-right">Due</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {state.invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-3 py-2 font-mono font-bold">{inv.invoiceNumber}</td>
                  <td className="px-3 py-2 font-bold">{inv.orderCode}</td>
                  <td className="px-3 py-2">
                    <div className="font-medium">{inv.customerName} · {inv.customerPhone}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)] truncate max-w-[240px]">{inv.deliveryAddress}</div>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{inv.totalBilledQuantity}</td>
                  <td className="px-3 py-2 text-right font-bold tabular-nums">{formatBdt(inv.grandTotal)}</td>
                  <td className="px-3 py-2 text-right font-bold text-rose-600 tabular-nums">{formatBdt(inv.dueAmount)}</td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded-md font-semibold ${getStatusBadgeClass(inv.status)}`}>{inv.status}</span>
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap space-x-1">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(`${inv.customerName}\n${inv.customerPhone}\n${inv.deliveryAddress}`);
                        onNotify?.('info', 'Copied customer phone & address.');
                      }}
                      title="Copy Address & Phone"
                      className="inline-flex items-center p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => printInv(inv)} title="Print Invoice" className="inline-flex items-center p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => onNavigateTab('cdp_ready_to_ship', inv.customDressOrderId)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-200 text-indigo-600 font-semibold cursor-pointer">
                      <Truck className="w-3 h-3" /> Courier
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
