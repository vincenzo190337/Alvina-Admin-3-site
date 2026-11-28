import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ClipboardPlus,
  CopyCheck,
  StickyNote,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import {
  CourierService,
  DeliveryMethod,
  Order,
  StaffMember,
  Warehouse,
} from '../../../types';
import { DuplicateOrderCluster } from './orderOmsUtils';

/* 1. Bulk Change Delivery Method / Courier / Warehouse Modal */
interface ChangeDeliveryMethodModalProps {
  isOpen: boolean;
  selectedOrders: Order[];
  couriers: CourierService[];
  warehouses: Warehouse[];
  onConfirm: (payload: {
    deliveryMethod: DeliveryMethod;
    courierService?: string;
    warehouseId?: number | string;
    warehouseName?: string;
  }) => void;
  onClose: () => void;
}

export const ChangeDeliveryMethodModal: React.FC<ChangeDeliveryMethodModalProps> = ({
  isOpen,
  selectedOrders,
  couriers,
  warehouses,
  onConfirm,
  onClose,
}) => {
  const activeCouriers = couriers.filter((c) => c.status === 'Active');
  const activeWarehouses = warehouses.filter((w) => w.status === 'Active');

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('Courier');
  const [courierService, setCourierService] = useState<string>('');
  const [warehouseId, setWarehouseId] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setDeliveryMethod('Courier');
      setCourierService(activeCouriers[0]?.name || '');
      setWarehouseId('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const alreadyUploadedCount = selectedOrders.filter(
    (o) => o.isUploadedToCourier || o.courierConsignmentId
  ).length;

  return (
    <div
      className="alvina-modal-backdrop fixed inset-0 z-[82] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] oms-popover-shadow p-5 space-y-4 text-xs text-[var(--admin-text)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-[var(--admin-text)]" />
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Change Delivery Method</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[var(--admin-soft-text)]">
          Updating delivery configuration for{' '}
          <strong className="text-[var(--admin-text)] tabular-nums">{selectedOrders.length}</strong> selected
          order(s).
        </p>

        {alreadyUploadedCount > 0 && (
          <div className="p-2.5 rounded-xl bg-[var(--admin-warning-bg)] border border-[var(--admin-border)] text-[var(--admin-warning-text)] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {alreadyUploadedCount} order(s) already have a courier consignment attached. Re-assigning updates the order record without creating duplicate shipments.
            </span>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--admin-soft-text)] mb-1">
              Delivery Method
            </label>
            <select
              value={deliveryMethod}
              onChange={(e) => setDeliveryMethod(e.target.value as DeliveryMethod)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none cursor-pointer"
            >
              <option value="Courier">Courier</option>
              <option value="Home Delivery">Home Delivery (Personal Rider)</option>
              <option value="Pickup">Pickup (Showroom)</option>
            </select>
          </div>

          {deliveryMethod === 'Courier' && (
            <div>
              <label className="block text-[11px] font-semibold text-[var(--admin-soft-text)] mb-1">
                Courier Service
              </label>
              <select
                value={courierService}
                onChange={(e) => setCourierService(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="">Keep Current / Unassigned</option>
                {activeCouriers.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name} {c.apiKey || c.token || c.clientId ? '(Connected)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeWarehouses.length > 0 && (
            <div>
              <label className="block text-[11px] font-semibold text-[var(--admin-soft-text)] mb-1">
                Fulfillment Warehouse (Optional)
              </label>
              <select
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="">Keep Existing Warehouse</option>
                {activeWarehouses.map((w) => (
                  <option key={w.id} value={String(w.id)}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] hover:text-[var(--admin-text)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const matchedWh = activeWarehouses.find((w) => String(w.id) === warehouseId);
              onConfirm({
                deliveryMethod,
                courierService:
                  deliveryMethod === 'Courier'
                    ? courierService || undefined
                    : deliveryMethod === 'Pickup'
                    ? 'Showroom Pickup'
                    : 'Personal Delivery',
                warehouseId: matchedWh ? matchedWh.id : undefined,
                warehouseName: matchedWh ? matchedWh.name : undefined,
              });
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0F2342] text-white keep-white cursor-pointer"
          >
            Apply to {selectedOrders.length} Orders
          </button>
        </div>
      </div>
    </div>
  );
};

/* 2. Duplicate Orders Inspector Modal */
interface DuplicatesInspectorModalProps {
  isOpen: boolean;
  clusters: DuplicateOrderCluster[];
  onSelectClusterOrders: (orderIds: number[]) => void;
  onInspectOrder: (order: Order) => void;
  onClose: () => void;
}

export const DuplicatesInspectorModal: React.FC<DuplicatesInspectorModalProps> = ({
  isOpen,
  clusters,
  onSelectClusterOrders,
  onInspectOrder,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="alvina-modal-backdrop fixed inset-0 z-[82] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] oms-popover-shadow overflow-hidden text-xs text-[var(--admin-text)]"
      >
        <div className="px-5 py-3.5 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CopyCheck className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Duplicate Orders Detection</h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[var(--admin-warning-bg)] text-[var(--admin-warning-text)] border border-[var(--admin-border)]">
              {clusters.length} groups
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[68vh] overflow-y-auto space-y-3">
          {clusters.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]">
              No duplicate active orders detected across phone numbers, matching items, or open queues.
            </div>
          ) : (
            clusters.map((cluster) => (
              <div
                key={cluster.clusterKey}
                className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-mono font-bold text-[var(--admin-text)]">{cluster.phone}</div>
                    <div className="text-[11px] text-amber-500">{cluster.reason}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectClusterOrders(cluster.orders.map((o) => o.id));
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#0F2342] text-white keep-white cursor-pointer"
                  >
                    Select {cluster.orders.length} Orders
                  </button>
                </div>

                <div className="divide-y divide-[var(--admin-border)] border-t border-[var(--admin-border)]">
                  {cluster.orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-[var(--admin-text)]">
                          #{ord.orderNumber || ord.id}
                        </span>
                        <span className="mx-2 text-[var(--admin-text-muted)]">·</span>
                        <span className="text-[var(--admin-text)]">{ord.customer}</span>
                        <span className="mx-2 text-[var(--admin-text-muted)]">·</span>
                        <span className="text-[var(--admin-text-muted)]">
                          {new Date(ord.date).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border border-[var(--admin-border)]">
                          {ord.status}
                        </span>
                        <span className="font-mono font-bold tabular-nums text-emerald-500">
                          ৳{ord.total}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onInspectOrder(ord);
                            onClose();
                          }}
                          className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[10.5px] font-semibold cursor-pointer"
                        >
                          View
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* 3. Cancel Order Confirmation & Reason Modal */
interface CancelOrderModalProps {
  order: Order | null;
  onConfirm: (order: Order, reason: string) => void;
  onClose: () => void;
}

export const CancelOrderModal: React.FC<CancelOrderModalProps> = ({
  order,
  onConfirm,
  onClose,
}) => {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (order) setReason('');
  }, [order]);

  if (!order) return null;

  return (
    <div
      className="alvina-modal-backdrop fixed inset-0 z-[82] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-rose-500/40 oms-popover-shadow p-5 space-y-4 text-xs text-[var(--admin-text)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4 text-rose-500" />
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              Cancel Order #{order.orderNumber || order.id}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[var(--admin-soft-text)]">
          Cancelling this order for <strong className="text-[var(--admin-text)]">{order.customer}</strong> (
          <span className="font-mono">{order.phone}</span>) restores reserved product stock and logs the cancellation reason.
        </p>

        <div>
          <label className="block text-[11px] font-semibold text-[var(--admin-soft-text)] mb-1">
            Cancellation Reason <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Customer cancelled via phone / Duplicate order / Incorrect address"
            className="w-full rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] p-3 text-xs outline-none focus:border-rose-500"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] cursor-pointer"
          >
            Keep Order
          </button>
          <button
            type="button"
            disabled={!reason.trim()}
            onClick={() => {
              if (!reason.trim()) return;
              onConfirm(order, reason.trim());
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white keep-white disabled:opacity-40 cursor-pointer"
          >
            Confirm Cancellation
          </button>
        </div>
      </div>
    </div>
  );
};

/* 4. Create Linked Order Task Modal */
interface CreateOrderTaskModalProps {
  order: Order | null;
  staff: StaffMember[];
  defaultAssignee: string;
  onConfirm: (payload: {
    order: Order;
    title: string;
    description: string;
    assignedTo: string;
    priority: 'High' | 'Medium' | 'Low';
    deadline: string;
  }) => void;
  onClose: () => void;
}

export const CreateOrderTaskModal: React.FC<CreateOrderTaskModalProps> = ({
  order,
  staff,
  defaultAssignee,
  onConfirm,
  onClose,
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState(defaultAssignee);
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('High');
  const [deadline, setDeadline] = useState(todayStr);

  useEffect(() => {
    if (order) {
      setTitle(`Follow up Order #${order.orderNumber || order.id} (${order.customer})`);
      setDescription('');
      setAssignedTo(staff[0]?.name || defaultAssignee || 'Operations Desk');
      setPriority('High');
      setDeadline(todayStr);
    }
  }, [order]);

  if (!order) return null;

  return (
    <div
      className="alvina-modal-backdrop fixed inset-0 z-[82] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] oms-popover-shadow p-5 space-y-4 text-xs text-[var(--admin-text)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
          <div className="flex items-center gap-2">
            <ClipboardPlus className="w-4 h-4 text-[var(--admin-text)]" />
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              Create Task — Order #{order.orderNumber || order.id}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--admin-soft-text)] mb-1">
              Task Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--admin-soft-text)] mb-1">
                Assign To
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                {staff.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name} ({s.role})
                  </option>
                ))}
                <option value="Operations Desk">Operations Desk</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--admin-soft-text)] mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'High' | 'Medium' | 'Low')}
                className="w-full px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[var(--admin-soft-text)] mb-1">
              Due Date
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[var(--admin-soft-text)] mb-1">
              Details / Instructions
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional instructions for staff..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!title.trim()}
            onClick={() => {
              if (!title.trim()) return;
              onConfirm({
                order,
                title: title.trim(),
                description: description.trim(),
                assignedTo,
                priority,
                deadline,
              });
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0F2342] text-white keep-white disabled:opacity-40 cursor-pointer"
          >
            Create Task
          </button>
        </div>
      </div>
    </div>
  );
};

/* 5. Add Order Note & Tags Modal */
interface AddOrderNoteModalProps {
  order: Order | null;
  onConfirm: (order: Order, nextNote: string, nextCustomTags: string[]) => void;
  onClose: () => void;
}

export const AddOrderNoteModal: React.FC<AddOrderNoteModalProps> = ({
  order,
  onConfirm,
  onClose,
}) => {
  const [noteInput, setNoteInput] = useState('');
  const [customTagsInput, setCustomTagsInput] = useState('');

  useEffect(() => {
    if (order) {
      setNoteInput(order.note || '');
      setCustomTagsInput((order.customTags || []).join(', '));
    }
  }, [order]);

  if (!order) return null;

  return (
    <div
      className="alvina-modal-backdrop fixed inset-0 z-[82] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] oms-popover-shadow p-5 space-y-4 text-xs text-[var(--admin-text)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
          <div className="flex items-center gap-2">
            <StickyNote className="w-4 h-4 text-[var(--admin-text)]" />
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              Order Note — #{order.orderNumber || order.id}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--admin-soft-text)] mb-1">
              Internal Order Note
            </label>
            <textarea
              rows={4}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Write special packing, customer preference, or follow-up note..."
              className="w-full rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] p-3 text-xs outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[var(--admin-soft-text)] mb-1">
              Custom Tags (comma separated)
            </label>
            <input
              type="text"
              value={customTagsInput}
              onChange={(e) => setCustomTagsInput(e.target.value)}
              placeholder="e.g., VIP Priority, Eid Express, Gift Wrap"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const tagsArr = customTagsInput
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
              onConfirm(order, noteInput.trim(), Array.from(new Set(tagsArr)));
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0F2342] text-white keep-white cursor-pointer"
          >
            Save Note
          </button>
        </div>
      </div>
    </div>
  );
};
