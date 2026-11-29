import React, { useMemo, useState } from 'react';
import {
  Order,
  OrderStatus,
  PersonalDeliveryMan,
  SystemConfig,
} from '../types';
import { InvoiceModal, PrintFormat } from '../components/InvoiceModal';
import {
  UserCheck,
  Phone,
  MapPin,
  Plus,
  Package,
  Printer,
  Search,
  Eye,
  EyeOff,
  X,
  Save,
} from 'lucide-react';

interface PersonalDeliveryViewProps {
  orders: Order[];
  deliveryMen?: PersonalDeliveryMan[];
  config: SystemConfig;
  onSaveOrder: (order: Order) => void;
  onUpdateStatus?: (id: number, status: OrderStatus | string, reason?: string) => void;
  onSaveDeliveryMen?: (next: PersonalDeliveryMan[]) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

export const PersonalDeliveryView: React.FC<PersonalDeliveryViewProps> = ({
  orders,
  deliveryMen = [],
  config,
  onSaveOrder,
  onUpdateStatus,
  onSaveDeliveryMen,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';

  const [riderName, setRiderName] = useState('');
  const [riderPhone, setRiderPhone] = useState('');
  const [riderVehicle, setRiderVehicle] = useState('Motorcycle');
  const [riderZone, setRiderZone] = useState('Dhaka Metro');
  const [personalRiderFilter, setPersonalRiderFilter] = useState<string>('All');
  const [personalParcelSearch, setPersonalParcelSearch] = useState<string>('');
  const [invoiceState, setInvoiceState] = useState<{ order: Order; format: PrintFormat } | null>(null);
  const [editingParcel, setEditingParcel] = useState<Order | null>(null);

  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAt), [orders]);

  const handleAddRider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!riderName.trim() || !riderPhone.trim()) return;
    const zoneLabel = riderZone.trim() || 'Dhaka Metro';
    const newRider: PersonalDeliveryMan = {
      id: `DM-${Date.now()}`,
      name: riderName.trim(),
      phone: riderPhone.trim(),
      zone: riderVehicle.trim() ? `${zoneLabel} (${riderVehicle.trim()})` : zoneLabel,
      status: 'Active',
      showInAllOrders: true,
      createdAt: new Date().toISOString(),
    };
    onSaveDeliveryMen?.([newRider, ...deliveryMen]);
    setRiderName('');
    setRiderPhone('');
    onNotify?.('success', isBn ? 'ডেলিভারি ম্যান যুক্ত হয়েছে' : 'Delivery rider added & synced with Courier select');
  };

  const handleToggleRider = (id: string) => {
    onSaveDeliveryMen?.(
      deliveryMen.map((dm) =>
        dm.id === id
          ? { ...dm, status: dm.status === 'Active' ? 'Inactive' : 'Active' }
          : dm
      )
    );
  };

  const handleToggleShowInAllOrders = (id: string) => {
    const target = deliveryMen.find((dm) => dm.id === id);
    const nextVisible = !(target?.showInAllOrders !== false);
    onSaveDeliveryMen?.(
      deliveryMen.map((dm) =>
        dm.id === id ? { ...dm, showInAllOrders: nextVisible } : dm
      )
    );
    onNotify?.(
      'info',
      nextVisible
        ? isBn
          ? `${target?.name || 'রাইডার'} All Orders মেনুতে দেখানো হবে`
          : `${target?.name || 'Rider'} is now shown in All Orders`
        : isBn
        ? `${target?.name || 'রাইডার'} All Orders মেনু থেকে লুকানো হয়েছে`
        : `${target?.name || 'Rider'} hidden from All Orders`
    );
  };

  const handleDeleteRider = (id: string) => {
    onSaveDeliveryMen?.(deliveryMen.filter((dm) => dm.id !== id));
  };

  const riderNamesLower = deliveryMen.map((dm) => dm.name.trim().toLowerCase()).filter(Boolean);
  const personalParcels = activeOrders.filter((o) => {
    const svc = (o.courierService || '').toLowerCase();
    return (
      o.deliveryMethod === 'Home Delivery' ||
      Boolean(o.deliveryManId) ||
      svc.includes('personal') ||
      svc.includes('rider') ||
      svc.includes('manual delivery') ||
      riderNamesLower.some((rName) => svc.includes(rName))
    );
  });

  const filteredPersonalParcels = personalParcels.filter((o) => {
    if (personalRiderFilter === 'Unassigned') {
      const hasRider =
        Boolean(o.deliveryManId) ||
        deliveryMen.some((dm) => (o.courierService || '').toLowerCase().includes(dm.name.toLowerCase()));
      if (hasRider) return false;
    } else if (personalRiderFilter !== 'All') {
      const matchedRider = deliveryMen.find((dm) => dm.id === personalRiderFilter);
      const matchesId = o.deliveryManId === personalRiderFilter;
      const matchesName =
        matchedRider &&
        (o.courierService || '').toLowerCase().includes(matchedRider.name.toLowerCase());
      if (!matchesId && !matchesName) return false;
    }

    const q = personalParcelSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(o.orderNumber || o.id).toLowerCase().includes(q) ||
      (o.customer || '').toLowerCase().includes(q) ||
      (o.phone || '').toLowerCase().includes(q) ||
      (o.address || '').toLowerCase().includes(q)
    );
  });

  const deliveredCount = personalParcels.filter((o) => o.status === 'Delivered').length;
  const activeTransitCount = personalParcels.filter((o) =>
    ['Pending', 'RTS', 'Shipped', 'Partial'].includes(o.status)
  ).length;

  return (
    <div className="space-y-6">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-emerald-500" />
            <span>{isBn ? 'পার্সোনাল ডেলিভারি ম্যান ও পার্সেল' : 'Personal Delivery Riders & Parcels'}</span>
          </h3>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
              Total Parcels: <strong>{personalParcels.length}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-info-bg)] text-[var(--admin-info-text)]">
              Active: <strong>{activeTransitCount}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]">
              Delivered: <strong>{deliveredCount}</strong>
            </span>
          </div>
        </div>

        <form onSubmit={handleAddRider} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
          <input
            type="text"
            required
            value={riderName}
            onChange={(e) => setRiderName(e.target.value)}
            placeholder={isBn ? 'ডেলিভারি ম্যানের নাম *' : 'Rider Full Name *'}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          />
          <input
            type="text"
            required
            value={riderPhone}
            onChange={(e) => setRiderPhone(e.target.value)}
            placeholder={isBn ? 'মোবাইল নম্বর *' : 'Phone Number *'}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
          />
          <input
            type="text"
            value={riderVehicle}
            onChange={(e) => setRiderVehicle(e.target.value)}
            placeholder="Motorcycle / Van"
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          />
          <input
            type="text"
            value={riderZone}
            onChange={(e) => setRiderZone(e.target.value)}
            placeholder="Coverage Zone"
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] active:bg-[#0A1830] text-white keep-white font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'রাইডার যোগ' : 'Add Rider'}</span>
          </button>
        </form>
      </div>

      {/* Riders Directory */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {deliveryMen.length === 0 ? (
          <div className="col-span-full p-8 text-center rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)]">
            {isBn ? 'এখনো কোনো পার্সোনাল ডেলিভারি ম্যান যোগ করা হয়নি' : 'No personal delivery riders added yet'}
          </div>
        ) : (
          deliveryMen.map((dm) => {
            const assignedCount = personalParcels.filter(
              (o) =>
                o.deliveryManId === dm.id ||
                (o.courierService || '').toLowerCase().includes(dm.name.toLowerCase())
            ).length;
            return (
              <div key={dm.id} className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-[var(--admin-text)]">{dm.name}</h4>
                    <div className="text-xs text-[var(--admin-text-muted)] flex items-center gap-1 mt-0.5 font-mono">
                      <Phone className="w-3 h-3" />
                      <span>{dm.phone}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleRider(dm.id)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                      dm.status === 'Active'
                        ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                        : 'bg-[var(--admin-warning-bg)] text-[var(--admin-warning-text)]'
                    }`}
                  >
                    {dm.status}
                  </button>
                </div>
                <div className="text-xs text-[var(--admin-text-muted)] flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{dm.zone || 'Dhaka'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleShowInAllOrders(dm.id)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-semibold cursor-pointer transition-colors ${
                      dm.showInAllOrders !== false
                        ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                    }`}
                    title={isBn ? 'All Orders মেনুতে দেখান বা লুকান' : 'Toggle visibility in All Orders bar'}
                  >
                    {dm.showInAllOrders !== false ? (
                      <Eye className="w-3 h-3" />
                    ) : (
                      <EyeOff className="w-3 h-3" />
                    )}
                    <span>
                      {dm.showInAllOrders !== false
                        ? isBn
                          ? 'All Orders-এ চালু'
                          : 'Show in All Orders'
                        : isBn
                        ? 'All Orders-এ বন্ধ'
                        : 'Hidden in All Orders'}
                    </span>
                  </button>
                </div>
                <div className="pt-2 border-t border-[var(--admin-border)] flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setPersonalRiderFilter(personalRiderFilter === dm.id ? 'All' : dm.id)}
                    className="text-[var(--admin-text)] font-mono tabular-nums font-semibold hover:underline cursor-pointer"
                  >
                    {assignedCount} {isBn ? 'টি পার্সেল' : 'parcels'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteRider(dm.id)}
                    className="text-rose-500 hover:text-rose-400 text-xs font-semibold cursor-pointer"
                  >
                    {isBn ? 'রিমুভ' : 'Remove'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* All Personal Delivery Parcels */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="p-4 border-b border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[var(--admin-text)]" />
            <h4 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'সকল পার্সোনাল ডেলিভারি পার্সেল' : 'All Personal Delivery Parcels'}
            </h4>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
              {filteredPersonalParcels.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={personalParcelSearch}
                onChange={(e) => setPersonalParcelSearch(e.target.value)}
                placeholder={isBn ? 'অর্ডার, কাস্টমার, ফোন...' : 'Search parcel, customer, phone...'}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none w-52"
              />
            </div>
            <select
              value={personalRiderFilter}
              onChange={(e) => setPersonalRiderFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] outline-none cursor-pointer"
            >
              <option value="All">All Riders ({personalParcels.length})</option>
              <option value="Unassigned">Unassigned</option>
              {deliveryMen.map((dm) => (
                <option key={dm.id} value={dm.id}>
                  {dm.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[var(--admin-soft-text)]">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="p-3.5">{isBn ? 'পার্সেল #' : 'Parcel #'}</th>
                <th className="p-3.5">{isBn ? 'কাস্টমার ও ঠিকানা' : 'Customer & Address'}</th>
                <th className="p-3.5">{isBn ? 'আইটেম' : 'Items'}</th>
                <th className="p-3.5">{isBn ? 'অ্যাসাইন্ড রাইডার' : 'Assigned Rider'}</th>
                <th className="p-3.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="p-3.5 text-right">{isBn ? 'মোট / বাকি' : 'Total / COD'}</th>
                <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredPersonalParcels.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'কোনো পার্সোনাল ডেলিভারি পার্সেল পাওয়া যায়নি' : 'No personal delivery parcels found matching filter'}
                  </td>
                </tr>
              ) : (
                filteredPersonalParcels.map((o) => {
                  const matchedRider =
                    deliveryMen.find((dm) => dm.id === o.deliveryManId) ||
                    deliveryMen.find((dm) =>
                      (o.courierService || '').toLowerCase().includes(dm.name.toLowerCase())
                    );
                  return (
                    <tr key={o.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                      <td className="p-3.5 align-top">
                        <div className="font-mono font-bold text-[var(--admin-text)]">
                          #{o.orderNumber || o.id}
                        </div>
                        <div className="text-[10.5px] font-mono text-[var(--admin-text-muted)] mt-0.5">
                          {new Date(o.date).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="p-3.5 align-top max-w-[240px]">
                        <div className="font-semibold text-[var(--admin-text)]">{o.customer}</div>
                        <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{o.phone}</div>
                        <div className="text-[10.5px] text-[var(--admin-text-muted)] line-clamp-2 mt-0.5">
                          {o.address}
                        </div>
                      </td>
                      <td className="p-3.5 align-top">
                        <div className="font-semibold text-[var(--admin-text)]">
                          {o.items?.reduce((s, it) => s + Number(it.qty || 1), 0) || 1} pcs
                        </div>
                        <div className="text-[10.5px] text-[var(--admin-text-muted)] truncate max-w-[160px]">
                          {o.items?.map((it) => it.name).join(', ') || 'Order items'}
                        </div>
                      </td>
                      <td className="p-3.5 align-top">
                        <select
                          value={matchedRider?.id || ''}
                          onChange={(e) => {
                            const rider = deliveryMen.find((dm) => dm.id === e.target.value);
                            onSaveOrder({
                              ...o,
                              deliveryMethod: 'Home Delivery',
                              deliveryManId: rider?.id,
                              courierService: rider
                                ? `Personal Delivery - ${rider.name}`
                                : 'Personal Delivery',
                            });
                            onNotify?.(
                              'success',
                              rider
                                ? `Assigned #${o.orderNumber || o.id} to ${rider.name}`
                                : `Unassigned rider for #${o.orderNumber || o.id}`
                            );
                          }}
                          className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
                        >
                          <option value="">Unassigned (Personal)</option>
                          {deliveryMen.map((dm) => (
                            <option key={dm.id} value={dm.id}>
                              {dm.name} ({dm.phone})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-3.5 align-top">
                        <select
                          value={o.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as OrderStatus;
                            if (onUpdateStatus) {
                              onUpdateStatus(o.id, nextStatus);
                            } else {
                              onSaveOrder({ ...o, status: nextStatus });
                            }
                          }}
                          className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] outline-none cursor-pointer"
                        >
                          <option value="Pending">Pending</option>
                          <option value="RTS">RTS</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Pending Return">Pending Return</option>
                          <option value="Returned">Returned</option>
                          <option value="Partial">Partial</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="p-3.5 align-top text-right font-mono tabular-nums">
                        <div className="font-bold text-[var(--admin-text)]">
                          ৳{Number(o.total || 0).toLocaleString()}
                        </div>
                        <div className="text-[10.5px] text-[var(--admin-text-muted)]">
                          Due: ৳{Number(o.due ?? o.total ?? 0).toLocaleString()}
                        </div>
                      </td>
                      <td className="p-3.5 align-top text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setInvoiceState({
                                order: o,
                                format: 'sticker80mm',
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] inline-flex items-center gap-1 cursor-pointer"
                            title="Print Sticker"
                          >
                            <Printer className="w-3 h-3" />
                            <span>Print</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingParcel({ ...o })}
                            className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white text-[11px] font-semibold cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingParcel && (
        <div
          onClick={() => setEditingParcel(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h4 className="font-bold text-sm text-[var(--admin-text)]">
                {isBn ? 'পার্সেল আপডেট' : 'Update Delivery Parcel'} — #{editingParcel.orderNumber || editingParcel.id}
              </h4>
              <button
                type="button"
                onClick={() => setEditingParcel(null)}
                className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[var(--admin-text)] font-semibold mb-1">{isBn ? 'কাস্টমার নাম' : 'Customer Name'}</label>
                <input
                  value={editingParcel.customer}
                  onChange={(e) => setEditingParcel({ ...editingParcel, customer: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text)] font-semibold mb-1">{isBn ? 'ফোন' : 'Phone'}</label>
                <input
                  value={editingParcel.phone}
                  onChange={(e) => setEditingParcel({ ...editingParcel, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text)] font-semibold mb-1">{isBn ? 'ডেলিভারি ঠিকানা' : 'Delivery Address'}</label>
                <textarea
                  rows={2}
                  value={editingParcel.address}
                  onChange={(e) => setEditingParcel({ ...editingParcel, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] font-semibold mb-1">{isBn ? 'বাকি (COD ৳)' : 'Due (COD ৳)'}</label>
                  <input
                    type="number"
                    min={0}
                    value={Number(editingParcel.due ?? 0)}
                    onChange={(e) => setEditingParcel({ ...editingParcel, due: Math.max(0, Number(e.target.value)) })}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] font-semibold mb-1">{isBn ? 'ডেলিভারি নোট' : 'Delivery Note'}</label>
                  <input
                    value={editingParcel.shippingNote || editingParcel.note || ''}
                    onChange={(e) => setEditingParcel({ ...editingParcel, shippingNote: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setEditingParcel(null)}
                className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveOrder(editingParcel);
                  setEditingParcel(null);
                  onNotify?.('success', isBn ? 'পার্সেল তথ্য আপডেট হয়েছে' : 'Delivery parcel updated');
                }}
                className="px-4 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isBn ? 'সেভ করুন' : 'Save Changes'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {invoiceState && (
        <InvoiceModal
          order={invoiceState.order}
          config={config}
          initialFormat={invoiceState.format}
          lang={lang}
          onClose={() => setInvoiceState(null)}
        />
      )}
    </div>
  );
};
