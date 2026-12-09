import React, { useMemo, useState } from 'react';
import { PackageCheck, Printer, Send, Truck, X } from 'lucide-react';
import type { CourierService, CustomDressOrder, CustomDressStateBundle } from '../../../types';
import type { CustomDressPageId } from '../../../app/customDressNavigation';
import { customDressApi } from '../../../services/api/customDressApi';
import { permissionService } from '../../../services/permissions/permissionsService';
import { formatBdt, getStatusBadgeClass, openPrintableDocument } from '../utils/cdpHelpers';

interface ReadyToShipPageProps {
  state: CustomDressStateBundle;
  couriers: Pick<CourierService, 'id' | 'name' | 'status' | 'courierType'>[];
  userRole: string;
  staffGrantedPermissions?: string[];
  onStateUpdated: (next: CustomDressStateBundle) => void;
  onSyncOrders?: () => Promise<void> | void;
  onNavigateTab: (tab: CustomDressPageId, focusOrderId?: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const ReadyToShipPage: React.FC<ReadyToShipPageProps> = ({
  state,
  couriers,
  userRole,
  staffGrantedPermissions,
  onStateUpdated,
  onSyncOrders,
  onNavigateTab,
  onNotify,
}) => {
  const canBook = permissionService.hasPermission(userRole, 'cdp.courier.book', staffGrantedPermissions);
  const activeCouriers = useMemo(() => couriers.filter((c) => c.status === 'Active'), [couriers]);

  const [bookModalOrder, setBookModalOrder] = useState<CustomDressOrder | null>(null);
  const [selectedCourier, setSelectedCourier] = useState(activeCouriers[0]?.name || 'Steadfast Courier');
  const [trackingNo, setTrackingNo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Show orders that have QC-approved items OR invoices OR booked courier
  const dispatchQueue = useMemo(() => {
    return state.orders.filter(
      (o) =>
        o.status !== 'Cancelled' &&
        (o.items.some((i) => i.qcApprovedQty > 0) || Boolean(o.latestInvoiceId) || o.courierStatus !== 'Not Booked')
    );
  }, [state.orders]);

  const handleBookCourier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookModalOrder) return;
    setSubmitting(true);
    try {
      const matched = activeCouriers.find((c) => c.name === selectedCourier);
      const res = await customDressApi.bookCourier({
        orderId: bookModalOrder.id,
        invoiceId: bookModalOrder.latestInvoiceId,
        courierId: matched?.id,
        courierName: selectedCourier,
        trackingNumber: trackingNo.trim() || undefined,
      });
      onStateUpdated(res.state);
      await onSyncOrders?.();
      setBookModalOrder(null);
      onNotify?.('success', `Booked ${selectedCourier} (${res.invoice.trackingNumber}) for ${bookModalOrder.orderCode}.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Courier booking failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDispatch = async (order: CustomDressOrder, targetStatus: 'Dispatched' | 'Delivered') => {
    try {
      const res = await customDressApi.dispatchOrder(order.id, targetStatus);
      onStateUpdated(res.state);
      await onSyncOrders?.();
      onNotify?.('success', `Updated ${order.orderCode} courier status to ${targetStatus}.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to update dispatch status.');
    }
  };

  const printInvoiceForOrder = (order: CustomDressOrder) => {
    const inv = state.invoices.find((i) => i.id === order.latestInvoiceId || i.customDressOrderId === order.id);
    if (!inv) return;
    openPrintableDocument(
      `Invoice ${inv.invoiceNumber}`,
      `<h2>ALVINA — Custom Dress Final Invoice</h2>
       <div class="meta">Invoice: ${inv.invoiceNumber} · Order: ${inv.orderCode} · Date: ${inv.createdAt.slice(0, 10)}</div>
       <div class="box">
         <strong>Customer:</strong> ${inv.customerName} (${inv.customerPhone})<br/>
         <strong>Delivery Address:</strong> ${inv.deliveryAddress}
       </div>
       <table><thead><tr><th>Design</th><th>Size</th><th>Qty</th><th class="num">Unit Price</th><th class="num">Total</th></tr></thead>
       <tbody>${inv.items.map((it) => `<tr><td>${it.designName} (${it.designCode})</td><td>${it.dressSize} / ${it.pantSize || '-'}</td><td class="num">${it.billedQuantity}</td><td class="num">৳${it.unitPrice}</td><td class="num">৳${it.lineTotal}</td></tr>`).join('')}</tbody></table>
       <div style="margin-top:12px;text-align:right">
         Subtotal: <strong>${formatBdt(inv.subtotal)}</strong><br/>
         Discount: -${formatBdt(inv.discountAmount)}<br/>
         Delivery Charge: ${formatBdt(inv.deliveryCharge)}<br/>
         Grand Total: <strong>${formatBdt(inv.grandTotal)}</strong><br/>
         Advance Paid: -${formatBdt(inv.advancePaid)}<br/>
         <strong>Amount Due (COD): ${formatBdt(inv.dueAmount)}</strong>
       </div>`
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4">
        <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
          <PackageCheck className="w-5 h-5 text-pink-600" />
          <span>Ready to Ship & Courier Dispatch Queue</span>
        </h2>
        <p className="text-xs text-[var(--admin-text-muted)]">
          QC-approved orders move here. Courier booking strictly requires confirmed manual address + Final Invoice + active ALVINA courier.
        </p>
      </div>

      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[11px] uppercase text-[var(--admin-text-muted)]">
              <tr>
                <th className="px-3 py-2.5">Order ID</th>
                <th className="px-3 py-2.5">Customer & Phone</th>
                <th className="px-3 py-2.5">Design Codes</th>
                <th className="px-3 py-2.5 text-right">QC Approved</th>
                <th className="px-3 py-2.5">Address Status</th>
                <th className="px-3 py-2.5">Invoice Status</th>
                <th className="px-3 py-2.5">Courier Status</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {dispatchQueue.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-[var(--admin-text-muted)]">
                    No QC-approved custom dress orders are in Ready to Ship yet.
                  </td>
                </tr>
              ) : (
                dispatchQueue.map((order) => {
                  const approvedQty = order.items.reduce((s, i) => s + i.qcApprovedQty, 0);
                  const canBookNow = Boolean(order.latestInvoiceId && order.addressConfirmed && order.courierStatus === 'Not Booked');
                  return (
                    <tr key={order.id}>
                      <td className="px-3 py-2.5 font-bold">{order.orderCode}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold">{order.customerName}</div>
                        <div className="font-mono text-[10px] text-[var(--admin-text-muted)]">{order.customerPhone}</div>
                      </td>
                      <td className="px-3 py-2.5 font-mono">{order.items.map((i) => i.designCode).join(', ')}</td>
                      <td className="px-3 py-2.5 text-right font-bold text-emerald-600 tabular-nums">{approvedQty} / {order.totalQuantity}</td>
                      <td className="px-3 py-2.5">
                        {order.addressConfirmed && order.deliveryAddress ? (
                          <div className="max-w-[180px] truncate text-emerald-700 font-medium" title={order.deliveryAddress}>
                            ✓ {order.deliveryAddress}
                          </div>
                        ) : (
                          <button type="button" onClick={() => onNavigateTab('cdp_customer_lookup', order.id)} className="text-amber-600 font-semibold underline cursor-pointer">
                            Add Manual Address
                          </button>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        {order.latestInvoiceNumber ? (
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-semibold">{order.latestInvoiceNumber}</span>
                        ) : (
                          <button type="button" onClick={() => onNavigateTab('cdp_automatic_billing', order.id)} className="text-indigo-600 font-semibold underline cursor-pointer">
                            Create Invoice
                          </button>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`px-2 py-0.5 rounded-md font-semibold ${getStatusBadgeClass(order.courierStatus)}`}>{order.courierStatus}</span>
                        {order.courierTrackingNumber && <div className="text-[10px] font-mono text-[var(--admin-text-muted)] mt-0.5">{order.courierName} · {order.courierTrackingNumber}</div>}
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
                        {order.latestInvoiceNumber && (
                          <button type="button" onClick={() => printInvoiceForOrder(order)} title="Print Invoice" className="inline-flex items-center p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canBook && canBookNow && (
                          <button
                            type="button"
                            onClick={() => {
                              setBookModalOrder(order);
                              setSelectedCourier(activeCouriers[0]?.name || 'Steadfast Courier');
                              setTrackingNo('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-pink-600 text-white font-semibold cursor-pointer"
                          >
                            <Truck className="w-3.5 h-3.5" /> Book Courier
                          </button>
                        )}
                        {canBook && order.courierStatus === 'Courier Booked' && (
                          <button
                            type="button"
                            onClick={() => handleDispatch(order, 'Dispatched')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" /> Mark Dispatched
                          </button>
                        )}
                        {canBook && order.courierStatus === 'Dispatched' && (
                          <button
                            type="button"
                            onClick={() => handleDispatch(order, 'Delivered')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                          >
                            Mark Delivered
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {bookModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleBookCourier} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-md p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="text-sm font-bold">Book Courier — {bookModalOrder.orderCode}</h3>
              <button type="button" onClick={() => setBookModalOrder(null)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] space-y-1">
              <div><strong>Invoice:</strong> {bookModalOrder.latestInvoiceNumber}</div>
              <div><strong>Recipient:</strong> {bookModalOrder.customerName} ({bookModalOrder.customerPhone})</div>
              <div><strong>Address:</strong> {bookModalOrder.deliveryAddress}</div>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Active ALVINA Courier *</label>
              <select value={selectedCourier} onChange={(e) => setSelectedCourier(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                {activeCouriers.length > 0 ? (
                  activeCouriers.map((c) => <option key={c.id} value={c.name}>{c.name} ({c.courierType || 'Courier'})</option>)
                ) : (
                  <>
                    <option value="Steadfast Courier">Steadfast Courier</option>
                    <option value="Pathao Courier">Pathao Courier</option>
                    <option value="RedX">RedX</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Tracking Number (auto-generated if empty)</label>
              <input value={trackingNo} onChange={(e) => setTrackingNo(e.target.value)} placeholder="Optional consignment tracking code" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setBookModalOrder(null)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer">Cancel</button>
              <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white font-semibold cursor-pointer">Confirm Booking</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
