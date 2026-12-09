import React, { useEffect, useMemo, useState } from 'react';
import {
  BankMfsAccount,
  BeautyBooking,
  BeautyBranch,
  BeautyPackage,
  BeautyService,
  CrmCustomer,
  Product,
} from '../../../types';
import { beautyOpsApi } from '../../../services/beauty/beautyOpsApi';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  CheckCircle2,
  CreditCard,
  Plus,
  Receipt,
  RotateCcw,
  Trash2,
} from 'lucide-react';

interface BeautyBillingViewProps {
  bookings: BeautyBooking[];
  services: BeautyService[];
  packages: BeautyPackage[];
  products: Product[];
  branches: BeautyBranch[];
  customers?: CrmCustomer[];
  bankMfsAccounts?: BankMfsAccount[];
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

type BillingSubTab = 'pos' | 'invoices' | 'payments';

interface CartLine {
  id: string;
  itemType: 'service' | 'package' | 'product';
  refId: string;
  name: string;
  unitPrice: number;
  quantity: number;
}

export const BeautyBillingView: React.FC<BeautyBillingViewProps> = ({
  bookings,
  services,
  packages,
  products,
  branches,
  customers = [],
  bankMfsAccounts = [],
  userRole,
  staffGrantedPermissions,
  lang,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const canCreate = permissionService.hasPermission(userRole, 'beauty.invoices.create', staffGrantedPermissions);
  const canCollect = permissionService.hasPermission(userRole, 'beauty.payments.collect', staffGrantedPermissions);
  const canRefund = permissionService.hasPermission(userRole, 'beauty.refunds.process', staffGrantedPermissions);

  const [tab, setTab] = useState<BillingSubTab>('pos');
  const [invoices, setInvoices] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [bookingId, setBookingId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [branchId, setBranchId] = useState(branches[0]?.id || 'br-banani');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [vatPercent, setVatPercent] = useState(0);
  const [serviceCharge, setServiceCharge] = useState(0);
  const [lines, setLines] = useState<CartLine[]>([]);

  const [payInvoiceId, setPayInvoiceId] = useState('');
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState('Cash');
  const [payAccountId, setPayAccountId] = useState(bankMfsAccounts[0]?.id || '');
  const [payReference, setPayReference] = useState('');

  const [refundTargetId, setRefundTargetId] = useState('');
  const [refundAmount, setRefundAmount] = useState(0);
  const [refundReason, setRefundReason] = useState('');

  const beautyRetailProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          String((p as any).division || p.productDivision || '').toLowerCase() === 'beauty parlour' ||
          String(p.category || '').toLowerCase().includes('parlour')
      ),
    [products]
  );

  const loadBilling = async () => {
    setLoading(true);
    const res = await beautyOpsApi.getInvoices();
    if (res.ok && res.data) {
      setInvoices(Array.isArray(res.data.invoices) ? res.data.invoices : []);
      setPayments(Array.isArray(res.data.payments) ? res.data.payments : []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadBilling();
  }, []);

  const handleSelectBooking = (id: string) => {
    setBookingId(id);
    const bk = bookings.find((b) => b.id === id);
    if (!bk) return;
    setCustomerName(bk.customerName || '');
    setCustomerPhone(bk.customerPhone || '');
    const matchedCust = customers.find(
      (c) => bk.customerPhone && c.phone && c.phone.replace(/\D/g, '') === bk.customerPhone.replace(/\D/g, '')
    );
    if (matchedCust?.address) {
      setCustomerAddress(matchedCust.address);
    } else if ((bk as any).customerAddress) {
      setCustomerAddress(String((bk as any).customerAddress));
    }
    if (bk.branchId) setBranchId(bk.branchId);
    const nextLines: CartLine[] = [];
    if (Array.isArray(bk.serviceSnapshots) && bk.serviceSnapshots.length > 0) {
      bk.serviceSnapshots.forEach((s) => {
        nextLines.push({
          id: `line-${s.serviceId}-${Date.now()}`,
          itemType: 'service',
          refId: s.serviceId,
          name: s.nameEn || s.nameBn || 'Service',
          unitPrice: Number(s.price || 0),
          quantity: 1,
        });
      });
    } else if (bk.packageId) {
      nextLines.push({
        id: `line-${bk.packageId}-${Date.now()}`,
        itemType: 'package',
        refId: bk.packageId,
        name: bk.packageNameEn || 'Parlour Package',
        unitPrice: Number(bk.totalAmount || 0),
        quantity: 1,
      });
    }
    if (nextLines.length > 0) setLines(nextLines);
  };

  const addLine = (itemType: CartLine['itemType'], refId: string, name: string, unitPrice: number) => {
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        itemType,
        refId,
        name,
        unitPrice,
        quantity: 1,
      },
    ]);
  };

  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const vatAmount = Math.round(((Math.max(0, subtotal - discountAmount) * vatPercent) / 100) * 100) / 100;
  const grandTotal = Math.max(0, subtotal - discountAmount + vatAmount + serviceCharge);

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate && userRole !== 'Admin' && userRole !== 'Super Admin') {
      onNotify?.('error', 'No permission to create Beauty invoices.');
      return;
    }
    if (lines.length === 0) {
      onNotify?.('error', 'Add at least one service, package, or item.');
      return;
    }
    const res = await beautyOpsApi.createInvoice({
      bookingId: bookingId || null,
      customerName: customerName || 'Walk-in Client',
      customerPhone,
      customerAddress: customerAddress.trim(),
      branchId,
      items: lines,
      discountAmount,
      vatAmount,
      serviceCharge,
    });
    if (res.ok && res.data?.invoice) {
      onNotify?.('success', `Invoice ${res.data.invoice.invoiceNumber} created.`);
      setLines([]);
      setBookingId('');
      setCustomerAddress('');
      setDiscountAmount(0);
      setServiceCharge(0);
      await loadBilling();
      setPayInvoiceId(res.data.invoice.id);
      setPayAmount(res.data.invoice.dueAmount);
      setTab('invoices');
    } else {
      onNotify?.('error', res.error || 'Failed to create Beauty invoice.');
    }
  };

  const handlePayInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCollect && userRole !== 'Admin' && userRole !== 'Super Admin') {
      onNotify?.('error', 'No permission to collect Beauty payments.');
      return;
    }
    if (!payInvoiceId || !(payAmount > 0)) return;
    const res = await beautyOpsApi.payInvoice(payInvoiceId, {
      amount: payAmount,
      paymentMethod: payMethod,
      accountId: payAccountId || null,
      reference: payReference,
    });
    if (res.ok) {
      onNotify?.('success', 'Payment recorded cleanly in Beauty Finance ledger.');
      setPayInvoiceId('');
      setPayAmount(0);
      setPayReference('');
      await loadBilling();
    } else {
      onNotify?.('error', res.error || 'Payment failed.');
    }
  };

  const handleRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canRefund && userRole !== 'Admin' && userRole !== 'Super Admin') {
      onNotify?.('error', 'No permission to refund Beauty invoices.');
      return;
    }
    if (!refundTargetId || !(refundAmount > 0)) return;
    const res = await beautyOpsApi.refundInvoice(refundTargetId, {
      amount: refundAmount,
      reason: refundReason || 'Beauty billing adjustment',
    });
    if (res.ok) {
      onNotify?.('success', 'Refund processed.');
      setRefundTargetId('');
      setRefundAmount(0);
      setRefundReason('');
      await loadBilling();
    } else {
      onNotify?.('error', res.error || 'Refund failed.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--admin-text)]">
            {isBn ? 'বিউটি পার্লার বিলিং' : 'Beauty Parlour Billing'}
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'সার্ভিস ও প্যাকেজ বিলিং, আংশিক/পূর্ণ পেমেন্ট ও রিফান্ড (শোরুম সেলস থেকে সম্পূর্ণ আলাদা)।'
              : 'Beauty-only service/package invoicing, split/partial payments, and refunds (strictly isolated from Showroom POS).'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] p-1 rounded-xl">
          {[
            { id: 'pos' as const, label: 'Create Invoice', icon: Plus },
            { id: 'invoices' as const, label: `Invoices (${invoices.length})`, icon: Receipt },
            { id: 'payments' as const, label: `Payments & Refunds (${payments.length})`, icon: CreditCard },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === item.id
                    ? 'bg-[var(--admin-accent)] text-white'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Link Appointment (Optional)</span>
                <select
                  value={bookingId}
                  onChange={(e) => handleSelectBooking(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
                >
                  <option value="">Walk-in / Standalone Invoice</option>
                  {bookings.slice(0, 40).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bookingNumber} — {b.customerName} ({b.date})
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Branch</span>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
                >
                  {branches.map((br) => (
                    <option key={br.id} value={br.id}>{br.nameEn}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  placeholder={isBn ? 'ক্লায়েন্টের নাম *' : 'Client Name *'}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
                />
                <input
                  placeholder={isBn ? 'মোবাইল নম্বর' : 'Mobile Number'}
                  value={customerPhone}
                  onChange={(e) => {
                    const phone = e.target.value;
                    setCustomerPhone(phone);
                    if (!customerAddress) {
                      const clean = phone.replace(/\D/g, '');
                      if (clean.length >= 6) {
                        const hit = customers.find((c) => c.phone && c.phone.replace(/\D/g, '') === clean);
                        if (hit?.address) setCustomerAddress(hit.address);
                      }
                    }
                  }}
                  className="px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'কাস্টমারের বিলিং ঠিকানা' : 'Customer Billing Address'}
                </label>
                <input
                  placeholder={isBn ? 'বাসা, রোড, এলাকা, শহর লিখুন...' : 'House, Road, Area, City...'}
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--admin-text)]">Add Services</div>
              <div className="flex flex-wrap gap-1.5">
                {services.filter((s) => s.isActive).slice(0, 12).map((srv) => (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() =>
                      addLine('service', srv.id, srv.nameEn, Number(srv.price || 0))
                    }
                    className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:border-[var(--admin-accent)] text-[11px] font-semibold cursor-pointer"
                  >
                    + {srv.nameEn} (৳{srv.price})
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--admin-text)]">Add Packages / Beauty Retail</div>
              <div className="flex flex-wrap gap-1.5">
                {packages.filter((p) => p.isActive).slice(0, 8).map((pkg) => (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => addLine('package', pkg.id, pkg.nameEn, Number(pkg.packagePrice || 0))}
                    className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:border-[var(--admin-accent)] text-[11px] font-semibold cursor-pointer"
                  >
                    + {pkg.nameEn} (৳{pkg.packagePrice})
                  </button>
                ))}
                {beautyRetailProducts.slice(0, 6).map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => addLine('product', String(prod.id), prod.name, Number(prod.price || 0))}
                    className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:border-[var(--admin-accent)] text-[11px] font-semibold cursor-pointer"
                  >
                    + {prod.name} (৳{prod.price})
                  </button>
                ))}
              </div>
            </div>
          </div>

          <form
            onSubmit={handleCreateInvoice}
            className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Invoice Summary</h3>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {lines.length === 0 ? (
                  <p className="text-xs text-[var(--admin-text-muted)]">Select services or packages from the left.</p>
                ) : (
                  lines.map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-2 text-xs p-2 rounded-lg bg-[var(--admin-surface-alt)]">
                      <span className="truncate font-semibold">{l.name}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span>৳{(l.unitPrice * l.quantity).toLocaleString()}</span>
                        <button
                          type="button"
                          onClick={() => setLines((prev) => prev.filter((x) => x.id !== l.id))}
                          className="text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--admin-text-muted)]">Discount</span>
                  <input
                    type="number"
                    min={0}
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(Number(e.target.value || 0))}
                    className="w-full px-2 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--admin-text-muted)]">VAT %</span>
                  <input
                    type="number"
                    min={0}
                    value={vatPercent}
                    onChange={(e) => setVatPercent(Number(e.target.value || 0))}
                    className="w-full px-2 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--admin-text-muted)]">Service Chg</span>
                  <input
                    type="number"
                    min={0}
                    value={serviceCharge}
                    onChange={(e) => setServiceCharge(Number(e.target.value || 0))}
                    className="w-full px-2 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
                  />
                </label>
              </div>
            </div>

            <div className="border-t border-[var(--admin-border)] pt-3 space-y-2 text-xs">
              <div className="flex justify-between"><span>Subtotal</span><span>৳{subtotal.toLocaleString()}</span></div>
              <div className="flex justify-between"><span>VAT</span><span>৳{vatAmount.toLocaleString()}</span></div>
              <div className="flex justify-between text-sm font-extrabold text-[var(--admin-text)]">
                <span>Grand Total</span><span>৳{grandTotal.toLocaleString()}</span>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl font-bold bg-[var(--admin-accent)] text-white cursor-pointer"
              >
                Generate Beauty Invoice
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'invoices' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 overflow-x-auto">
            <h3 className="text-sm font-bold mb-3">Beauty Invoices ({invoices.length})</h3>
            {loading ? (
              <p className="text-xs text-[var(--admin-text-muted)]">Loading invoices...</p>
            ) : invoices.length === 0 ? (
              <p className="text-xs text-[var(--admin-text-muted)]">No Beauty invoices generated yet.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)] uppercase text-[11px]">
                    <th className="py-2 px-2">Invoice #</th>
                    <th className="py-2 px-2">Client</th>
                    <th className="py-2 px-2">Total</th>
                    <th className="py-2 px-2">Paid</th>
                    <th className="py-2 px-2">Due</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 px-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-2 px-2 font-mono font-bold">{inv.invoiceNumber}</td>
                      <td className="py-2 px-2">
                        <div className="font-semibold">{inv.customerName}</div>
                        {inv.customerPhone && (
                          <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{inv.customerPhone}</div>
                        )}
                        {inv.customerAddress && (
                          <div className="text-[10px] text-[var(--admin-text-muted)] truncate max-w-[180px]">{inv.customerAddress}</div>
                        )}
                      </td>
                      <td className="py-2 px-2 font-semibold">৳{Number(inv.totalAmount).toLocaleString()}</td>
                      <td className="py-2 px-2 text-emerald-600 font-semibold">৳{Number(inv.paidAmount).toLocaleString()}</td>
                      <td className="py-2 px-2 text-rose-600 font-semibold">৳{Number(inv.dueAmount).toLocaleString()}</td>
                      <td className="py-2 px-2">{inv.paymentStatus}</td>
                      <td className="py-2 px-2 flex gap-1">
                        {inv.dueAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayInvoiceId(inv.id);
                              setPayAmount(inv.dueAmount);
                            }}
                            className="px-2 py-1 rounded bg-[var(--admin-accent)] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Collect
                          </button>
                        )}
                        {inv.paidAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setRefundTargetId(inv.id);
                              setRefundAmount(inv.paidAmount);
                            }}
                            className="px-2 py-1 rounded border border-[var(--admin-border)] text-[11px] font-semibold cursor-pointer"
                          >
                            Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="space-y-4">
            <form onSubmit={handlePayInvoice} className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Collect Payment
              </h3>
              <select
                value={payInvoiceId}
                onChange={(e) => {
                  setPayInvoiceId(e.target.value);
                  const found = invoices.find((x) => x.id === e.target.value);
                  if (found) setPayAmount(Number(found.dueAmount || 0));
                }}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
              >
                <option value="">Select unpaid/partial invoice</option>
                {invoices.filter((x) => x.dueAmount > 0).map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} — Due ৳{inv.dueAmount}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                placeholder="Payment Amount"
                value={payAmount || ''}
                onChange={(e) => setPayAmount(Number(e.target.value || 0))}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
              />
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
              >
                <option value="Cash">Cash</option>
                <option value="bKash">bKash</option>
                <option value="Nagad">Nagad</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
              {bankMfsAccounts.length > 0 && (
                <select
                  value={payAccountId}
                  onChange={(e) => setPayAccountId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
                >
                  <option value="">Default Account</option>
                  {bankMfsAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>{acc.accountTitle} ({acc.kind})</option>
                  ))}
                </select>
              )}
              <input
                placeholder="Transaction Reference (optional)"
                value={payReference}
                onChange={(e) => setPayReference(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
              />
              <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white cursor-pointer">
                Capture Payment
              </button>
            </form>

            {refundTargetId && (
              <form onSubmit={handleRefund} className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4 text-rose-600" /> Process Refund
                </h3>
                <input
                  type="number"
                  min={1}
                  value={refundAmount || ''}
                  onChange={(e) => setRefundAmount(Number(e.target.value || 0))}
                  placeholder="Refund Amount"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
                />
                <input
                  required
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Refund Reason"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
                />
                <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold bg-rose-600 text-white cursor-pointer">
                  Confirm Refund
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 overflow-x-auto">
          <h3 className="text-sm font-bold mb-3">Beauty Payment & Refund Ledger</h3>
          {payments.length === 0 ? (
            <p className="text-xs text-[var(--admin-text-muted)]">No payments captured yet.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)] uppercase text-[11px]">
                  <th className="py-2 px-2">Invoice #</th>
                  <th className="py-2 px-2">Method</th>
                  <th className="py-2 px-2">Amount</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Reference</th>
                  <th className="py-2 px-2">Captured By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 px-2 font-mono">{p.invoiceNumber}</td>
                    <td className="py-2 px-2">{p.paymentMethod}</td>
                    <td className="py-2 px-2 font-bold">৳{Number(p.amount).toLocaleString()}</td>
                    <td className="py-2 px-2">{p.status}</td>
                    <td className="py-2 px-2">{p.reference || '—'}</td>
                    <td className="py-2 px-2">{p.receivedBy || 'Admin'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};
