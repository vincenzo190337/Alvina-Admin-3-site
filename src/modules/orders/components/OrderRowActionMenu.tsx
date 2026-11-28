import React, { useState } from 'react';
import {
  ArrowLeftRight,
  ChevronRight,
  ClipboardPlus,
  Clock,
  Download,
  Edit2,
  Eye,
  MessageSquare,
  Printer,
  RotateCcw,
  Send,
  Settings,
  StickyNote,
  Trash2,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import { CourierService, Order } from '../../../types';
import { normalizeOrderStatus, validateOrderTransition } from '../../../services/workflow';
import { AnchoredPopupPosition } from './orderOmsUtils';

interface OrderRowActionMenuProps {
  order: Order | null;
  position: AnchoredPopupPosition | null;
  connectedCouriers: CourierService[];
  userRole: string;
  staffGrantedPermissions: string[];
  canEditDelivered: boolean;
  canDeleteOrders: boolean;
  isBn?: boolean;
  onOrderDetails: (order: Order) => void;
  onPrintSticker: (order: Order) => void;
  onExportJpg: (order: Order) => void;
  onEditOrder: (order: Order) => void;
  onDispatchCourier: (order: Order, courierName: string) => void;
  onOpenCourierSettings?: () => void;
  onSendToPending: (order: Order) => void;
  onCancelOrder: (order: Order) => void;
  onCreateTask: (order: Order) => void;
  onAddNote: (order: Order) => void;
  onOpenWhatsApp: (order: Order) => void;
  onOpenTimeline: (order: Order) => void;
  onOpenCustomer360: (order: Order) => void;
  onOpenAuditTrail: (order: Order) => void;
  onNavigateToExchange?: (order: Order) => void;
  onDeleteOrder: (order: Order) => void;
  onClose: () => void;
}

export const OrderRowActionMenu: React.FC<OrderRowActionMenuProps> = ({
  order,
  position,
  connectedCouriers,
  userRole,
  staffGrantedPermissions,
  canEditDelivered,
  canDeleteOrders,
  isBn = false,
  onOrderDetails,
  onPrintSticker,
  onExportJpg,
  onEditOrder,
  onDispatchCourier,
  onOpenCourierSettings,
  onSendToPending,
  onCancelOrder,
  onCreateTask,
  onAddNote,
  onOpenWhatsApp,
  onOpenTimeline,
  onOpenCustomer360,
  onOpenAuditTrail,
  onNavigateToExchange,
  onDeleteOrder,
  onClose,
}) => {
  const [showShippingSubmenu, setShowShippingSubmenu] = useState(false);

  if (!order || !position) return null;

  const normalized = normalizeOrderStatus(order.status);
  const isLockedDelivered = normalized === 'Delivered' && !canEditDelivered;
  const alreadyDispatched = Boolean(
    order.isUploadedToCourier || order.courierConsignmentId || order.courierTrackingCode
  );

  const pendingCheck = validateOrderTransition(
    order.status,
    'Pending',
    userRole,
    staffGrantedPermissions
  );
  const canMoveToPending =
    normalized !== 'Pending' && (pendingCheck.valid || Boolean(pendingCheck.requiresReason));

  const cancelCheck = validateOrderTransition(
    order.status,
    'Cancelled',
    userRole,
    staffGrantedPermissions
  );
  const canCancel =
    normalized !== 'Cancelled' && (cancelCheck.valid || Boolean(cancelCheck.requiresReason));

  const itemBtnClass =
    'w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] transition-colors cursor-pointer text-left disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div
      data-oms-popover="row-menu"
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        top: position.top,
        left: position.left,
        maxHeight: position.maxHeight,
      }}
      className="z-[74] w-64 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] oms-popover-shadow flex flex-col overflow-hidden text-left text-[var(--admin-text)]"
    >
      {/* Header */}
      <div className="px-3.5 py-2 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex items-center justify-between shrink-0">
        <div className="min-w-0">
          <div className="text-xs font-bold font-mono text-[var(--admin-text)] truncate">
            #{order.orderNumber || order.id}
          </div>
          <div className="text-[10px] text-[var(--admin-text-muted)] truncate">{order.customer}</div>
        </div>
        <span className="text-[11px] font-mono font-bold text-[var(--admin-text)] tabular-nums shrink-0">
          ৳{Number(order.total || 0).toLocaleString()}
        </span>
      </div>

      {/* Menu Body */}
      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
        {/* Group 1: Inspect & Print */}
        <button
          type="button"
          onClick={() => {
            onOrderDetails(order);
            onClose();
          }}
          className={itemBtnClass}
        >
          <Eye className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
          <span>{isBn ? 'অর্ডার ডিটেইলস' : 'Order Details'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onPrintSticker(order);
            onClose();
          }}
          className={itemBtnClass}
        >
          <Printer className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
          <span>{isBn ? 'প্রিন্ট (স্টিকার/ইনভয়েস)' : 'Print'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onExportJpg(order);
            onClose();
          }}
          className={itemBtnClass}
        >
          <Download className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>{isBn ? 'JPG এক্সপোর্ট' : 'JPG Export'}</span>
        </button>

        <button
          type="button"
          disabled={isLockedDelivered}
          title={isLockedDelivered ? 'Delivered order is locked' : undefined}
          onClick={() => {
            if (isLockedDelivered) return;
            onEditOrder(order);
            onClose();
          }}
          className={itemBtnClass}
        >
          <Edit2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>{isLockedDelivered ? 'Edit (Locked)' : isBn ? 'এডিট' : 'Edit'}</span>
        </button>

        {/* Separator */}
        <div className="my-1 border-t border-[var(--admin-border)]" />

        {/* Group 2: Dispatch & Status Controls */}
        <div className="space-y-0.5">
          <button
            type="button"
            disabled={alreadyDispatched}
            title={
              alreadyDispatched
                ? `Already assigned to ${order.courierService || 'Courier'} (${order.courierConsignmentId || order.courierTrackingCode})`
                : 'Select connected courier to dispatch'
            }
            onClick={() => setShowShippingSubmenu((v) => !v)}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Send className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
              <span>{alreadyDispatched ? 'Dispatched to Shipping' : 'Send to Shipping'}</span>
            </span>
            <ChevronRight
              className={`w-3.5 h-3.5 text-[var(--admin-text-muted)] transition-transform ${
                showShippingSubmenu ? 'rotate-90' : ''
              }`}
            />
          </button>

          {showShippingSubmenu && !alreadyDispatched && (
            <div className="ml-4 pl-2 border-l border-[var(--admin-border)] space-y-0.5 py-1">
              {connectedCouriers.length > 0 ? (
                connectedCouriers.map((courier) => (
                  <button
                    key={courier.id}
                    type="button"
                    onClick={() => {
                      onDispatchCourier(order, courier.name);
                      onClose();
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] cursor-pointer text-left"
                  >
                    <Truck className="w-3 h-3 shrink-0" />
                    <span className="truncate">{courier.name}</span>
                  </button>
                ))
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCourierSettings?.();
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-amber-500 hover:bg-[var(--admin-soft-bg)] cursor-pointer text-left"
                >
                  <Settings className="w-3 h-3 shrink-0" />
                  <span>Connect Courier API</span>
                </button>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={!canMoveToPending}
          title={!canMoveToPending ? pendingCheck.message : 'Move order back to Pending'}
          onClick={() => {
            if (!canMoveToPending) return;
            onSendToPending(order);
            onClose();
          }}
          className={itemBtnClass}
        >
          <RotateCcw className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>{isBn ? 'পেন্ডিং-এ পাঠান' : 'Send to Pending'}</span>
        </button>

        {/* Separator */}
        <div className="my-1 border-t border-[var(--admin-border)]" />

        {/* Group 3: Task & Note */}
        <button
          type="button"
          onClick={() => {
            onCreateTask(order);
            onClose();
          }}
          className={itemBtnClass}
        >
          <ClipboardPlus className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
          <span>{isBn ? 'টাস্ক তৈরি করুন' : 'Create Task'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onAddNote(order);
            onClose();
          }}
          className={itemBtnClass}
        >
          <StickyNote className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
          <span>{isBn ? 'নোট যোগ করুন' : 'Add Note'}</span>
        </button>

        {/* Separator */}
        <div className="my-1 border-t border-[var(--admin-border)]" />

        {/* Group 4: Secondary Existing Tools */}
        <button
          type="button"
          onClick={() => {
            onOpenWhatsApp(order);
            onClose();
          }}
          className={itemBtnClass}
        >
          <MessageSquare className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>WhatsApp Hub</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenTimeline(order);
            onClose();
          }}
          className={itemBtnClass}
        >
          <Truck className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
          <span>Live Parcel Timeline</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenCustomer360(order);
            onClose();
          }}
          className={itemBtnClass}
        >
          <User className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
          <span>Customer 360°</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenAuditTrail(order);
            onClose();
          }}
          className={itemBtnClass}
        >
          <Clock className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
          <span>Order Audit Trail</span>
        </button>

        {onNavigateToExchange && (
          <button
            type="button"
            onClick={() => {
              onNavigateToExchange(order);
              onClose();
            }}
            className={itemBtnClass}
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
            <span>{isBn ? 'এক্সচেঞ্জ' : 'Exchange'}</span>
          </button>
        )}

        {/* Destructive Group */}
        <div className="my-1 border-t border-[var(--admin-border)] pt-1">
          <button
            type="button"
            disabled={!canCancel}
            title={!canCancel ? cancelCheck.message : 'Cancel order with confirmation'}
            onClick={() => {
              if (!canCancel) return;
              onCancelOrder(order);
              onClose();
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-rose-500 hover:bg-[var(--admin-error-bg)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed text-left"
          >
            <XCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{isBn ? 'অর্ডার বাতিল করুন' : 'Cancel'}</span>
          </button>

          <button
            type="button"
            disabled={isLockedDelivered || !canDeleteOrders}
            onClick={() => {
              if (isLockedDelivered || !canDeleteOrders) return;
              onDeleteOrder(order);
              onClose();
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-rose-500 hover:bg-[var(--admin-error-bg)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed text-left"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>{isLockedDelivered ? 'Delete (Locked)' : 'Delete Order'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
