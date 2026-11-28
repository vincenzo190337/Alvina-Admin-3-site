import React, { useMemo, useState } from 'react';
import { Order, Language } from '../../../types';
import {
  UnifiedCustomerRecord,
  exportRowsToCsv,
  exportRowsToXlsx,
  normalizeBdPhone,
} from '../utils/crmUtils';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  ShoppingBag,
  Search,
  Download,
  FileSpreadsheet,
  Eye,
  X,
} from 'lucide-react';

interface PurchaseHistorySectionProps {
  orders: Order[];
  unifiedCustomers: UnifiedCustomerRecord[];
  initialCustomerPhone?: string | null;
  onOpen360: (phone: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: Language;
}

export const PurchaseHistorySection: React.FC<PurchaseHistorySectionProps> = ({
  orders,
  unifiedCustomers,
  initialCustomerPhone,
  onOpen360,
  onNotify,
  userRole,
  staffGrantedPermissions,
  lang,
}) => {
  const isBn = lang === 'bn';
  const canExport = permissionService.hasPermission(userRole, 'customers.export', staffGrantedPermissions);

  const [search, setSearch] = useState(initialCustomerPhone || '');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('All');
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showImportedExternal, setShowImportedExternal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const customerMap = useMemo(() => {
    const m = new Map<string, UnifiedCustomerRecord>();
    unifiedCustomers.forEach((c) => m.set(c.normalizedPhone, c));
    return m;
  }, [unifiedCustomers]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => !o.deletedAt)
      .filter((o) => {
        const src = o.source || 'Admin Order';
        if (sourceFilter === 'Website' && !src.toLowerCase().includes('web') && !src.toLowerCase().includes('landing')) return false;
        if (sourceFilter === 'Showroom / POS' && !src.toLowerCase().includes('pos') && !src.toLowerCase().includes('showroom')) return false;
        if (sourceFilter === 'Admin Order' && (src.toLowerCase().includes('web') || src.toLowerCase().includes('pos') || src.toLowerCase().includes('showroom'))) return false;

        const payStatus = Number(o.due || 0) <= 0 ? 'Paid' : Number(o.advance || 0) > 0 ? 'Partial' : 'COD Pending';
        if (paymentStatusFilter !== 'All' && payStatus !== paymentStatusFilter) return false;
        if (deliveryStatusFilter !== 'All' && o.status !== deliveryStatusFilter) return false;

        const day = (o.date || '').slice(0, 10);
        if (dateFrom && day < dateFrom) return false;
        if (dateTo && day > dateTo) return false;

        if (q) {
          const cust = customerMap.get(normalizeBdPhone(o.phone));
          const hit =
            String(o.id).includes(q) ||
            (o.orderNumber || '').toLowerCase().includes(q) ||
            (o.invoiceNo || '').toLowerCase().includes(q) ||
            o.customer.toLowerCase().includes(q) ||
            o.phone.includes(q) ||
            (cust?.customerCode || '').toLowerCase().includes(q) ||
            (o.items || []).some((it) => it.name.toLowerCase().includes(q));
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  }, [orders, search, sourceFilter, paymentStatusFilter, deliveryStatusFilter, dateFrom, dateTo, customerMap]);

  const externalImportedSummaries = useMemo(
    () =>
      showImportedExternal
        ? unifiedCustomers.filter((c) => c.externalOrdersCount > 0 || c.externalTotalSpent > 0)
        : [],
    [showImportedExternal, unifiedCustomers]
  );

  const handleExport = (format: 'csv' | 'xlsx') => {
    const cols = [
      { key: 'customerCode', label: 'Customer ID' },
      { key: 'customerName', label: 'Customer Name' },
      { key: 'phone', label: 'Mobile Number' },
      { key: 'orderId', label: 'Order ID' },
      { key: 'source', label: 'Order Source' },
      { key: 'date', label: 'Order Date' },
      { key: 'products', label: 'Products' },
      { key: 'qty', label: 'Quantities' },
      { key: 'total', label: 'Order Total (BDT)' },
      { key: 'paymentMethod', label: 'Payment Method' },
      { key: 'paymentStatus', label: 'Payment Status' },
      { key: 'deliveryStatus', label: 'Delivery Status' },
      { key: 'courier', label: 'Courier' },
      { key: 'tracking', label: 'Tracking Number' },
    ];
    const data = rows.map((o) => {
      const cust = customerMap.get(normalizeBdPhone(o.phone));
      const payStatus = Number(o.due || 0) <= 0 ? 'Paid' : Number(o.advance || 0) > 0 ? 'Partial' : 'COD Pending';
      return {
        customerCode: cust?.customerCode || '—',
        customerName: o.customer,
        phone: o.phone,
        orderId: o.invoiceNo || o.orderNumber || `#${o.id}`,
        source: o.source || 'Admin Order',
        date: (o.date || '').slice(0, 10),
        products: (o.items || []).map((i) => i.name).join('; '),
        qty: (o.items || []).reduce((s, i) => s + Number(i.qty || 1), 0),
        total: Number(o.total || 0),
        paymentMethod: o.paymentMethod,
        paymentStatus: payStatus,
        deliveryStatus: o.status,
        courier: o.courierService || o.deliveryMethod || '—',
        tracking: o.courierTrackingCode || '—',
      };
    });
    const fname = `alvina-purchase-history-${new Date().toISOString().slice(0, 10)}`;
    if (format === 'csv') exportRowsToCsv(`${fname}.csv`, cols, data);
    else exportRowsToXlsx(`${fname}.xlsx`, 'Purchase History', cols, data);
    onNotify?.('success', isBn ? 'ক্রয় ইতিহাস এক্সপোর্ট সম্পন্ন' : 'Purchase history exported.');
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers & CRM / Purchase History
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'কাস্টমার ক্রয় ইতিহাস' : 'Purchase History'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'ওয়েবসাইট, শোরুম পিওএস ও অ্যাডমিন অর্ডারের সম্পূর্ণ ট্রানজেকশন ও ডেলিভারি রেকর্ড'
              : 'Unified ALVINA order ledger with customer linking, delivery status, courier tracking, and CSV/Excel exports'}
          </p>
        </div>

        {canExport && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport('csv')}
              className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => handleExport('xlsx')}
              className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:text-[#831843] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Customer, mobile, Order ID, product..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">Source: All ALVINA</option>
            <option value="Website">Website</option>
            <option value="Showroom / POS">Showroom / POS</option>
            <option value="Admin Order">Admin Order</option>
          </select>
          <select
            value={paymentStatusFilter}
            onChange={(e) => setPaymentStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">Payment Status: All</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial Advance</option>
            <option value="COD Pending">COD Pending</option>
          </select>
          <select
            value={deliveryStatusFilter}
            onChange={(e) => setDeliveryStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">Delivery Status: All</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Shipped">Shipped</option>
            <option value="Delivered">Delivered</option>
            <option value="Returned">Returned</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] cursor-pointer">
            <input
              type="checkbox"
              checked={showImportedExternal}
              onChange={(e) => setShowImportedExternal(e.target.checked)}
              className="accent-[#EC4899]"
            />
            <span>Imported External</span>
          </label>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[var(--admin-text-muted)]">
          <div className="flex items-center gap-2">
            <span>Date:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <span>–</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <span className="font-mono tabular-nums">{rows.length} ALVINA orders</span>
        </div>
      </div>

      {/* Purchase Table (All 14 Required Columns) */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3 whitespace-nowrap">Customer ID</th>
                <th className="p-3 whitespace-nowrap">Customer Name</th>
                <th className="p-3 whitespace-nowrap">Mobile Number</th>
                <th className="p-3 whitespace-nowrap">Order ID</th>
                <th className="p-3 whitespace-nowrap">Order Source</th>
                <th className="p-3 whitespace-nowrap">Order Date</th>
                <th className="p-3 whitespace-nowrap">Products</th>
                <th className="p-3 text-right whitespace-nowrap">Qty</th>
                <th className="p-3 text-right whitespace-nowrap">Order Total</th>
                <th className="p-3 whitespace-nowrap">Payment Method</th>
                <th className="p-3 whitespace-nowrap">Payment Status</th>
                <th className="p-3 whitespace-nowrap">Delivery Status</th>
                <th className="p-3 whitespace-nowrap">Courier & Tracking</th>
                <th className="p-3 text-right whitespace-nowrap">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {rows.slice(0, 120).map((o) => {
                const cust = customerMap.get(normalizeBdPhone(o.phone));
                const qtySum = (o.items || []).reduce((s, it) => s + Number(it.qty || 1), 0);
                const payStatus = Number(o.due || 0) <= 0 ? 'Paid' : Number(o.advance || 0) > 0 ? 'Partial' : 'COD Pending';
                return (
                  <tr key={o.id} className="hover:bg-[#FDF2F8]/50">
                    <td className="p-3 font-mono font-bold text-[#831843] whitespace-nowrap">
                      {cust?.customerCode || '—'}
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => onOpen360(normalizeBdPhone(o.phone))}
                        className="font-bold text-[var(--admin-text)] hover:text-[#831843] text-left cursor-pointer"
                      >
                        {o.customer}
                      </button>
                    </td>
                    <td className="p-3 font-mono whitespace-nowrap">{o.phone}</td>
                    <td className="p-3 font-mono font-bold whitespace-nowrap">{o.invoiceNo || o.orderNumber || `#${o.id}`}</td>
                    <td className="p-3 whitespace-nowrap">{o.source || 'Admin Order'}</td>
                    <td className="p-3 font-mono whitespace-nowrap">{(o.date || '').slice(0, 10)}</td>
                    <td className="p-3 max-w-[180px] truncate">{(o.items || []).map((i) => i.name).join(', ')}</td>
                    <td className="p-3 text-right font-mono tabular-nums">{qtySum}</td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold">৳{Number(o.total || 0).toLocaleString()}</td>
                    <td className="p-3 whitespace-nowrap">{o.paymentMethod}</td>
                    <td className="p-3 whitespace-nowrap">{payStatus}</td>
                    <td className="p-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[10px] font-bold">
                        {o.status}
                      </span>
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <div>{o.courierService || o.deliveryMethod || '—'}</div>
                      {o.courierTrackingCode && <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{o.courierTrackingCode}</div>}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(o)}
                        className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#831843] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Isolated Imported External Summary */}
      {showImportedExternal && externalImportedSummaries.length > 0 && (
        <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-amber-500/30 space-y-2 text-xs">
          <div className="font-bold text-amber-700 dark:text-amber-300">
            Imported External Historical Summaries (Strictly Separated from ALVINA Sales)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {externalImportedSummaries.map((c) => (
              <div key={c.normalizedPhone} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="font-bold">{c.name} ({c.phone})</div>
                <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                  External Orders: {c.externalOrdersCount} · Spend: ৳{c.externalTotalSpent.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h3 className="font-bold text-sm text-[var(--admin-text)]">
                  Order {selectedOrder.invoiceNo || selectedOrder.orderNumber || `#${selectedOrder.id}`}
                </h3>
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  {selectedOrder.customer} · {selectedOrder.phone}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              {(selectedOrder.items || []).map((it, idx) => (
                <div key={idx} className="flex justify-between p-2 rounded-lg bg-[var(--admin-surface-alt)]">
                  <span>{it.name} {it.size ? `(${it.size})` : ''} × {it.qty}</span>
                  <span className="font-mono font-bold">৳{(it.price * it.qty).toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => {
                  const ph = normalizeBdPhone(selectedOrder.phone);
                  setSelectedOrder(null);
                  onOpen360(ph);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer"
              >
                Open Customer 360°
              </button>
              <span className="font-mono font-bold text-sm">
                Total: ৳{Number(selectedOrder.total || 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
