import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CourierService,
  OFFICIAL_ORDER_STATUSES,
  Store,
  WEBSITE_ORDER_STATUSES,
  Warehouse,
} from '../../../types';
import {
  AnchoredPopupPosition,
  AppliedOmsFilters,
  INITIAL_OMS_FILTERS,
  OMS_DATE_PRESETS,
  OmsDatePreset,
} from './orderOmsUtils';

interface OrderFilterPopoverProps {
  isOpen: boolean;
  position: AnchoredPopupPosition | null;
  appliedFilters: AppliedOmsFilters;
  stores: Store[];
  couriers: CourierService[];
  warehouses: Warehouse[];
  employeeOptions: string[];
  sourceOptions: string[];
  channelOptions: string[];
  tagOptions: string[];
  customTagOptions: string[];
  deliveryMethods: string[];
  websiteMode?: boolean;
  isBn?: boolean;
  onApply: (next: AppliedOmsFilters) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export const OrderFilterPopover: React.FC<OrderFilterPopoverProps> = ({
  isOpen,
  position,
  appliedFilters,
  stores,
  couriers,
  warehouses,
  employeeOptions,
  sourceOptions,
  channelOptions,
  tagOptions,
  customTagOptions,
  deliveryMethods,
  websiteMode = false,
  isBn = false,
  onApply,
  onClearAll,
  onClose,
}) => {
  const [draft, setDraft] = useState<AppliedOmsFilters>(appliedFilters);

  useEffect(() => {
    if (isOpen) {
      setDraft(appliedFilters);
    }
  }, [isOpen, appliedFilters]);

  if (!isOpen || !position) return null;

  const activeCouriers = couriers.filter((c) => c.status === 'Active');
  const activeWarehouses = warehouses.filter((w) => w.status === 'Active');
  const statusChoices = websiteMode ? WEBSITE_ORDER_STATUSES : OFFICIAL_ORDER_STATUSES;

  const renderSegmented = <T extends string>(
    label: string,
    value: T,
    options: readonly T[],
    onChange: (val: T) => void
  ) => (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] font-medium text-[var(--admin-soft-text)] shrink-0">{label}</span>
      <div className="inline-flex items-center rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] p-0.5">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`px-2 py-1 rounded-md text-[10.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              value === opt
                ? 'bg-[#0F2342] text-white keep-white shadow-sm'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div
      data-oms-popover="filter"
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        top: position.top,
        left: position.left,
        maxHeight: position.maxHeight,
      }}
      className="z-[72] w-[min(372px,calc(100vw-24px))] rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] oms-popover-shadow flex flex-col overflow-hidden text-xs text-[var(--admin-text)]"
    >
      {/* Header */}
      <div className="px-4 py-3 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--admin-text)]" />
          <span className="font-bold text-sm text-[var(--admin-text)]">
            {isBn ? 'অ্যাডভান্সড ফিল্টার' : 'Order Filters'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
          aria-label="Close filters"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {/* Date Range */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)] flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              <span>Date Range</span>
            </label>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            <select
              value={draft.dateField}
              onChange={(e) =>
                setDraft((p) => ({ ...p, dateField: e.target.value as 'order_date' | 'updated_date' }))
              }
              className="col-span-2 px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
            >
              <option value="order_date">Order date</option>
              <option value="updated_date">Updated date</option>
            </select>
            <select
              value={draft.datePreset}
              onChange={(e) => {
                const preset = e.target.value as OmsDatePreset;
                setDraft((p) => ({
                  ...p,
                  datePreset: preset,
                  ...(preset !== 'custom' ? { dateFrom: '', dateTo: '' } : {}),
                }));
              }}
              className="col-span-3 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
            >
              {OMS_DATE_PRESETS.map((dp) => (
                <option key={dp.id} value={dp.id}>
                  {dp.label}
                </option>
              ))}
            </select>
          </div>
          {(draft.datePreset === 'custom' || draft.dateFrom || draft.dateTo) && (
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <input
                type="date"
                value={draft.dateFrom}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, datePreset: 'custom', dateFrom: e.target.value }))
                }
                className="px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] font-mono outline-none"
              />
              <input
                type="date"
                value={draft.dateTo}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, datePreset: 'custom', dateTo: e.target.value }))
                }
                className="px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
          )}
        </div>

        {/* Store / Business */}
        <div className="space-y-1.5 pt-2 border-t border-[var(--admin-border)]">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
            Business / Store
          </label>
          <select
            value={draft.businessId}
            onChange={(e) => setDraft((p) => ({ ...p, businessId: e.target.value }))}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
          >
            <option value="">All Businesses</option>
            {stores.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        {/* Status & Special Type */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--admin-border)]">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)] mb-1">
              Order Status
            </label>
            <select
              value={draft.orderStatus}
              onChange={(e) => setDraft((p) => ({ ...p, orderStatus: e.target.value }))}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
            >
              <option value="">All Statuses</option>
              {statusChoices.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)] mb-1">
              Special Type
            </label>
            <select
              value={draft.specialStatus}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  specialStatus: e.target.value as AppliedOmsFilters['specialStatus'],
                }))
              }
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
            >
              <option value="All">All Orders</option>
              <option value="Normal">Standard</option>
              <option value="Preorder">Preorder</option>
              <option value="Incomplete">Incomplete</option>
              <option value="Exchange">Exchange Replacement</option>
            </select>
          </div>
        </div>

        {/* Logistics Filters */}
        <div className="space-y-2 pt-2 border-t border-[var(--admin-border)]">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
            Logistics & Fulfillment
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Delivery Method</label>
              <select
                value={draft.deliveryMethod}
                onChange={(e) => setDraft((p) => ({ ...p, deliveryMethod: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="">All Methods</option>
                {deliveryMethods.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Courier Service</label>
              <select
                value={draft.courierService}
                onChange={(e) => setDraft((p) => ({ ...p, courierService: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="">All Couriers</option>
                {activeCouriers.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Warehouse</label>
              <select
                value={draft.warehouseId}
                onChange={(e) => setDraft((p) => ({ ...p, warehouseId: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="">All Warehouses</option>
                {activeWarehouses.map((w) => (
                  <option key={w.id} value={String(w.id)}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Delivery Status</label>
              <select
                value={draft.deliveryStatus}
                onChange={(e) => setDraft((p) => ({ ...p, deliveryStatus: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="">Any Tracking</option>
                <option value="Pending">Pending</option>
                <option value="Sent to Courier">Sent to Courier</option>
                <option value="In Transit">In Transit</option>
                <option value="Out for Delivery">Out for Delivery</option>
                <option value="Delivered">Delivered</option>
                <option value="Returned">Returned</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        {/* Segmented Toggles */}
        <div className="space-y-2 pt-2 border-t border-[var(--admin-border)]">
          {renderSegmented('Print Status', draft.printStatus, ['All', 'Printed', 'Not printed'] as const, (val) =>
            setDraft((p) => ({ ...p, printStatus: val }))
          )}
          {renderSegmented('Upload Status', draft.uploadStatus, ['All', 'Not Uploaded', 'Uploaded'] as const, (val) =>
            setDraft((p) => ({ ...p, uploadStatus: val }))
          )}
          {renderSegmented('Advance Payment', draft.advancePayment, ['All', 'With Advance', 'No Advance'] as const, (val) =>
            setDraft((p) => ({ ...p, advancePayment: val }))
          )}
          {renderSegmented('Discount', draft.discount, ['All', 'With Discount', 'No Discount'] as const, (val) =>
            setDraft((p) => ({ ...p, discount: val }))
          )}
          <div>
            <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Payment Method</label>
            <select
              value={draft.paymentMethod}
              onChange={(e) => setDraft((p) => ({ ...p, paymentMethod: e.target.value }))}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
            >
              <option value="">All Payment Methods</option>
              <option value="Cash on Delivery">Cash on Delivery</option>
              <option value="bKash">bKash</option>
              <option value="Nagad">Nagad</option>
              <option value="Rocket">Rocket</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Paid">Paid</option>
            </select>
          </div>
        </div>

        {/* Product SKU & Name + Include Other Products */}
        <div className="space-y-2 pt-2 border-t border-[var(--admin-border)]">
          <div>
            <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Product SKU</label>
            <input
              type="text"
              value={draft.sku}
              onChange={(e) => setDraft((p) => ({ ...p, sku: e.target.value }))}
              placeholder="Enter SKU to filter"
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[11px] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Product Name</label>
            <input
              type="text"
              value={draft.productName}
              onChange={(e) => setDraft((p) => ({ ...p, productName: e.target.value }))}
              placeholder="Enter product name"
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-[var(--admin-text)]">Include other products</div>
              <div className="text-[10px] text-[var(--admin-text-muted)]">
                Show multi-item orders containing matched product.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.includeOtherProducts}
              onClick={() =>
                setDraft((p) => ({ ...p, includeOtherProducts: !p.includeOtherProducts }))
              }
              className={`w-10 h-5 rounded-full transition-colors relative shrink-0 cursor-pointer border border-[var(--admin-border)] ${
                draft.includeOtherProducts ? 'bg-[#0F2342]' : 'bg-[var(--admin-soft-bg)]'
              }`}
            >
              <span
                className={`block w-3.5 h-3.5 rounded-full transition-transform absolute top-0.5 ${
                  draft.includeOtherProducts ? 'left-5 bg-white' : 'left-0.5 bg-[var(--admin-text-muted)]'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Employee, Source, Channel, Approved User, Tags, Custom Tags */}
        <div className="space-y-2 pt-2 border-t border-[var(--admin-border)]">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Employee</label>
              <select
                value={draft.employee}
                onChange={(e) => setDraft((p) => ({ ...p, employee: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="">All Employees</option>
                {employeeOptions.map((emp) => (
                  <option key={emp} value={emp}>
                    {emp}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Order Source</label>
              <select
                value={draft.orderSource}
                onChange={(e) => setDraft((p) => ({ ...p, orderSource: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="">All Sources</option>
                {sourceOptions.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Channel</label>
              <select
                value={draft.channel}
                onChange={(e) => setDraft((p) => ({ ...p, channel: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="">All Channels</option>
                {channelOptions.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Approved From / By</label>
              <select
                value={draft.approvedFrom}
                onChange={(e) => setDraft((p) => ({ ...p, approvedFrom: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="">Any Approval</option>
                {Array.from(new Set(['Approved', 'On Hold', 'Rejected', ...WEBSITE_ORDER_STATUSES, ...employeeOptions])).map((ws) => (
                  <option key={ws} value={ws}>
                    {ws}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Order Tags</label>
              <select
                value={draft.orderTag}
                onChange={(e) => setDraft((p) => ({ ...p, orderTag: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="">All Tags</option>
                {tagOptions.map((tg) => (
                  <option key={tg} value={tg}>
                    {tg}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Custom Tags</label>
              <select
                value={draft.customTag}
                onChange={(e) => setDraft((p) => ({ ...p, customTag: e.target.value }))}
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="">All Custom Tags</option>
                {customTagOptions.map((tg) => (
                  <option key={tg} value={tg}>
                    {tg}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Status Tags & Fraud Detection */}
        <div className="space-y-2 pt-2 border-t border-[var(--admin-border)]">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
            Status Tags (Fraud Detection)
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, customerFraud: !p.customerFraud }))}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center justify-center gap-1.5 cursor-pointer ${
                draft.customerFraud
                  ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-soft-text)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Customer Fraud</span>
            </button>
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, courierFraud: !p.courierFraud }))}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center justify-center gap-1.5 cursor-pointer ${
                draft.courierFraud
                  ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-soft-text)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Courier Fraud</span>
            </button>
          </div>
          <select
            value={draft.statusTag}
            onChange={(e) => setDraft((p) => ({ ...p, statusTag: e.target.value }))}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
          >
            <option value="">All Status Tags</option>
            <option value="High Risk">High Risk</option>
            <option value="Fake Phone">Fake Phone</option>
            <option value="Return Risk">Return Risk</option>
            <option value="Duplicate Order">Duplicate Order</option>
            <option value="VIP Verified">VIP Verified</option>
          </select>
        </div>

        {/* Quantity & Total Amount Ranges */}
        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--admin-border)]">
          <div>
            <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Qty Range</label>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={0}
                value={draft.qtyMin}
                onChange={(e) => setDraft((p) => ({ ...p, qtyMin: e.target.value }))}
                placeholder="Min"
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[11px] text-[var(--admin-text)] tabular-nums outline-none"
              />
              <span className="text-[var(--admin-text-muted)]">–</span>
              <input
                type="number"
                min={0}
                value={draft.qtyMax}
                onChange={(e) => setDraft((p) => ({ ...p, qtyMax: e.target.value }))}
                placeholder="Max"
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[11px] text-[var(--admin-text)] tabular-nums outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10.5px] text-[var(--admin-soft-text)] mb-1">Total Range (৳)</label>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={0}
                value={draft.totalMin}
                onChange={(e) => setDraft((p) => ({ ...p, totalMin: e.target.value }))}
                placeholder="Min"
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[11px] text-[var(--admin-text)] tabular-nums outline-none"
              />
              <span className="text-[var(--admin-text-muted)]">–</span>
              <input
                type="number"
                min={0}
                value={draft.totalMax}
                onChange={(e) => setDraft((p) => ({ ...p, totalMax: e.target.value }))}
                placeholder="Max"
                className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[11px] text-[var(--admin-text)] tabular-nums outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-4 py-3 bg-[var(--admin-surface-alt)] border-t border-[var(--admin-border)] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setDraft(INITIAL_OMS_FILTERS);
            onClearAll();
          }}
          className="px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] hover:text-[var(--admin-text)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>{isBn ? 'সব মুছুন' : 'Clear All'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onApply(draft);
            onClose();
          }}
          className="px-4 py-1.5 rounded-xl text-[11px] font-bold bg-[#0F2342] text-white keep-white inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          <span>{isBn ? 'ফিল্টার প্রয়োগ করুন' : 'Apply Filters'}</span>
        </button>
      </div>
    </div>
  );
};
