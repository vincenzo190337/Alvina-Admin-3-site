import React, { useMemo } from 'react';
import {
  CheckSquare,
  CopyCheck,
  FileSpreadsheet,
  FileText,
  Layers,
  Package,
  Printer,
  RefreshCw,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { OFFICIAL_ORDER_STATUSES, Order, OrderStatus } from '../../../types';
import { validateOrderTransition } from '../../../services/workflow';
import { AnchoredPopupPosition } from './orderOmsUtils';

interface BulkActionsPopoverProps {
  isOpen: boolean;
  position: AnchoredPopupPosition | null;
  selectedOrders: Order[];
  totalFilteredCount: number;
  userRole: string;
  staffGrantedPermissions: string[];
  isRefreshingStatus: boolean;
  isBn?: boolean;
  onSelectAllFiltered: () => void;
  onClearSelection: () => void;
  onPrintFormat: (format: 'a4invoice' | 'sticker80mm' | 'packingSlip') => void;
  onExportCourierSheet: () => void;
  onBulkStatusUpdate: (targetStatus: OrderStatus) => void;
  onRefreshCourierStatus: () => void;
  onOpenChangeDeliveryMethod: () => void;
  onOpenDuplicatesInspector: () => void;
  onClose: () => void;
}

export const BulkActionsPopover: React.FC<BulkActionsPopoverProps> = ({
  isOpen,
  position,
  selectedOrders,
  totalFilteredCount,
  userRole,
  staffGrantedPermissions,
  isRefreshingStatus,
  isBn = false,
  onSelectAllFiltered,
  onClearSelection,
  onPrintFormat,
  onExportCourierSheet,
  onBulkStatusUpdate,
  onRefreshCourierStatus,
  onOpenChangeDeliveryMethod,
  onOpenDuplicatesInspector,
  onClose,
}) => {
  const statusEligibility = useMemo(() => {
    return OFFICIAL_ORDER_STATUSES.map((targetStatus) => {
      if (selectedOrders.length === 0) {
        return {
          status: targetStatus,
          eligibleCount: 0,
          blockedCount: 0,
          needsReasonCount: 0,
        };
      }
      let eligibleCount = 0;
      let blockedCount = 0;
      let needsReasonCount = 0;
      selectedOrders.forEach((order) => {
        const res = validateOrderTransition(
          order.status,
          targetStatus,
          userRole,
          staffGrantedPermissions
        );
        if (res.valid) {
          eligibleCount++;
        } else if (res.requiresReason) {
          eligibleCount++;
          needsReasonCount++;
        } else {
          blockedCount++;
        }
      });
      return {
        status: targetStatus,
        eligibleCount,
        blockedCount,
        needsReasonCount,
      };
    });
  }, [selectedOrders, userRole, staffGrantedPermissions]);

  if (!isOpen || !position) return null;

  const hasSelection = selectedOrders.length > 0;
  const allFilteredSelected =
    hasSelection && selectedOrders.length === totalFilteredCount && totalFilteredCount > 0;

  return (
    <div
      data-oms-popover="bulk-actions"
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        top: position.top,
        left: position.left,
        maxHeight: position.maxHeight,
      }}
      className="z-[72] w-[min(360px,calc(100vw-24px))] rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] oms-popover-shadow flex flex-col overflow-hidden text-xs text-[var(--admin-text)]"
    >
      {/* A. Selection Header */}
      <div className="px-4 py-3 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <CheckSquare className="w-4 h-4 text-[var(--admin-text)] shrink-0" />
          <span className="font-bold text-[var(--admin-text)] whitespace-nowrap">
            {isBn ? 'বাল্ক অ্যাকশন' : 'Bulk Actions'}
          </span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tabular-nums bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border border-[var(--admin-border)]">
            {selectedOrders.length} selected
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
          aria-label="Close bulk actions"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Selection Bar */}
      <div className="px-4 py-2 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={onSelectAllFiltered}
          className="text-[11px] font-semibold text-[var(--admin-text)] hover:underline cursor-pointer"
        >
          {allFilteredSelected
            ? `All ${totalFilteredCount} filtered selected`
            : `Select All (${totalFilteredCount})`}
        </button>
        {hasSelection && (
          <button
            type="button"
            onClick={onClearSelection}
            className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
          >
            {isBn ? 'মুছুন' : 'Clear Selection'}
          </button>
        )}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* B. Print Options */}
        <div className="space-y-2">
          <div className="px-1 text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)] flex items-center gap-1.5">
            <Printer className="w-3 h-3" />
            <span>Print & Export Documents</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => onPrintFormat('a4invoice')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center gap-2 text-[11px] font-semibold text-[var(--admin-text)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span>Invoice</span>
            </button>
            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => onPrintFormat('sticker80mm')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center gap-2 text-[11px] font-semibold text-[var(--admin-text)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <Tag className="w-3.5 h-3.5 shrink-0" />
              <span>Sticker</span>
            </button>
            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => onPrintFormat('packingSlip')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center gap-2 text-[11px] font-semibold text-[var(--admin-text)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <Package className="w-3.5 h-3.5 shrink-0" />
              <span>Picking</span>
            </button>
            <button
              type="button"
              disabled={!hasSelection}
              onClick={onExportCourierSheet}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left flex items-center gap-2 text-[11px] font-semibold text-[var(--admin-text)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Sheet</span>
            </button>
          </div>
        </div>

        {/* C. Contextual Status Update */}
        <div className="space-y-2 pt-3 border-t border-[var(--admin-border)]">
          <div className="px-1 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)] flex items-center gap-1.5">
              <Layers className="w-3 h-3" />
              <span>Status Update</span>
            </span>
            {!hasSelection && (
              <span className="text-[10px] text-[var(--admin-text-muted)]">Select orders first</span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {statusEligibility.map((item) => {
              const isAllowed = hasSelection && item.eligibleCount > 0;
              const isPartial = item.blockedCount > 0 && item.eligibleCount > 0;
              return (
                <button
                  key={item.status}
                  type="button"
                  disabled={!isAllowed}
                  onClick={() => onBulkStatusUpdate(item.status)}
                  title={
                    !hasSelection
                      ? 'Select orders first'
                      : item.eligibleCount === 0
                      ? `Blocked by workflow rules for all selected orders`
                      : item.blockedCount > 0
                      ? `${item.eligibleCount} eligible, ${item.blockedCount} ineligible`
                      : `Move ${item.eligibleCount} order(s) to ${item.status}`
                  }
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] flex items-center justify-between gap-1 text-[11px] font-semibold text-[var(--admin-text)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <span className="truncate">{item.status}</span>
                  {hasSelection && (
                    <span
                      className={`text-[10px] font-mono tabular-nums px-1.5 py-0.2 rounded ${
                        item.eligibleCount === 0
                          ? 'text-[var(--admin-error-text)] bg-[var(--admin-error-bg)]'
                          : isPartial
                          ? 'text-[var(--admin-warning-text)] bg-[var(--admin-warning-bg)]'
                          : 'text-[var(--admin-text)] bg-[var(--admin-soft-bg)]'
                      }`}
                    >
                      {item.eligibleCount}/{selectedOrders.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* D. Courier Services */}
        <div className="space-y-2 pt-3 border-t border-[var(--admin-border)]">
          <div className="px-1 text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)] flex items-center gap-1.5">
            <Truck className="w-3 h-3" />
            <span>Courier Services</span>
          </div>
          <div className="space-y-1.5">
            <button
              type="button"
              disabled={!hasSelection || isRefreshingStatus}
              onClick={onRefreshCourierStatus}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] flex items-center justify-between text-[11px] font-semibold text-[var(--admin-text)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2">
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshingStatus ? 'animate-spin' : ''}`}
                />
                <span>{isRefreshingStatus ? 'Refreshing Status...' : 'Refresh Status'}</span>
              </span>
              <span className="text-[10px] text-[var(--admin-text-muted)]">Live API</span>
            </button>

            <button
              type="button"
              disabled={!hasSelection}
              onClick={onOpenChangeDeliveryMethod}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] flex items-center justify-between text-[11px] font-semibold text-[var(--admin-text)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2">
                <Truck className="w-3.5 h-3.5" />
                <span>Change Delivery Method</span>
              </span>
              <span className="text-[10px] text-[var(--admin-text-muted)]">Assign</span>
            </button>
          </div>
        </div>

        {/* E. Tools & Export */}
        <div className="space-y-2 pt-3 border-t border-[var(--admin-border)]">
          <div className="px-1 text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
            Tools & Verification
          </div>
          <button
            type="button"
            onClick={onOpenDuplicatesInspector}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] flex items-center justify-between text-[11px] font-semibold text-[var(--admin-text)] cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2">
              <CopyCheck className="w-3.5 h-3.5 text-amber-500" />
              <span>Duplicates</span>
            </span>
            <span className="text-[10px] text-[var(--admin-text-muted)]">Scan Active</span>
          </button>
        </div>
      </div>
    </div>
  );
};
