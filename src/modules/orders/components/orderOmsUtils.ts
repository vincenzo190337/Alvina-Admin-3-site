import { Order, Warehouse } from '../../../types';
import { normalizeOrderStatus } from '../../../services/workflow';

export type OmsDatePreset =
  | 'lifetime'
  | 'today'
  | 'yesterday'
  | 'last_7'
  | 'last_30'
  | 'this_month'
  | 'last_month'
  | 'this_year'
  | 'last_year'
  | 'custom';

export type OmsSortField = 'date' | 'total' | 'qty' | 'updated' | 'customer' | 'rating';
export type OmsSortDirection = 'asc' | 'desc';

export type OmsColumnKey =
  | 'orderDate'
  | 'invoice'
  | 'customer'
  | 'repeatOrder'
  | 'note'
  | 'product'
  | 'sizeQty'
  | 'tags'
  | 'customTags'
  | 'statusTags'
  | 'printStatus'
  | 'courier'
  | 'uploadStatus'
  | 'isCrossSale'
  | 'entryUser'
  | 'source'
  | 'channel'
  | 'shippingNote'
  | 'attachments'
  | 'shippingCod'
  | 'netProfit'
  | 'status'
  | 'actions';

export interface OmsColumnDef {
  key: OmsColumnKey;
  label: string;
  labelBn: string;
  hideInWebsite?: boolean;
  defaultVisible: boolean;
}

export const OMS_TABLE_COLUMNS: OmsColumnDef[] = [
  { key: 'orderDate', label: 'Order ID & Date', labelBn: 'অর্ডার আইডি ও তারিখ', defaultVisible: true },
  { key: 'invoice', label: 'Invoice', labelBn: 'ইনভয়েস', defaultVisible: true },
  { key: 'customer', label: 'Customer & Address', labelBn: 'গ্রাহক ও ঠিকানা', defaultVisible: true },
  { key: 'repeatOrder', label: 'Repeat Order', labelBn: 'রিপিট অর্ডার', defaultVisible: true },
  { key: 'note', label: 'Note', labelBn: 'নোট', defaultVisible: true },
  { key: 'product', label: 'Products', labelBn: 'পণ্য', defaultVisible: true },
  { key: 'sizeQty', label: 'Size & Qty', labelBn: 'সাইজ ও পরিমাণ', defaultVisible: true },
  { key: 'tags', label: 'Tags', labelBn: 'ট্যাগ', defaultVisible: true },
  { key: 'customTags', label: 'Custom Tags', labelBn: 'কাস্টম ট্যাগ', defaultVisible: false },
  { key: 'statusTags', label: 'Status Tags', labelBn: 'স্ট্যাটাস ট্যাগ', defaultVisible: true },
  { key: 'printStatus', label: 'Print Status', labelBn: 'প্রিন্ট অবস্থা', defaultVisible: true },
  { key: 'courier', label: 'Courier & Consignment', labelBn: 'কুরিয়ার ও কনসাইনমেন্ট', defaultVisible: true },
  { key: 'uploadStatus', label: 'Upload', labelBn: 'আপলোড', defaultVisible: true },
  { key: 'isCrossSale', label: 'Cross Sale', labelBn: 'ক্রস সেল', defaultVisible: false },
  { key: 'entryUser', label: 'Entry User', labelBn: 'এন্ট্রি ইউজার', defaultVisible: true },
  { key: 'source', label: 'Source', labelBn: 'উৎস', hideInWebsite: true, defaultVisible: true },
  { key: 'channel', label: 'Channel', labelBn: 'চ্যানেল', defaultVisible: true },
  { key: 'shippingNote', label: 'Shipping Note', labelBn: 'শিপিং নোট', defaultVisible: false },
  { key: 'attachments', label: 'Attachments', labelBn: 'সংযুক্তি', defaultVisible: false },
  { key: 'shippingCod', label: 'Total & COD', labelBn: 'মোট ও সিওডি', defaultVisible: true },
  { key: 'netProfit', label: 'Net Profit', labelBn: 'নিট লাভ', defaultVisible: true },
  { key: 'status', label: 'Status', labelBn: 'স্ট্যাটাস', defaultVisible: true },
  { key: 'actions', label: 'Actions', labelBn: 'অ্যাকশন', defaultVisible: true },
];

export const DEFAULT_OMS_VISIBLE_COLUMNS: Record<OmsColumnKey, boolean> = OMS_TABLE_COLUMNS.reduce(
  (acc, col) => {
    acc[col.key] = col.defaultVisible;
    return acc;
  },
  {} as Record<OmsColumnKey, boolean>
);

export interface AppliedOmsFilters {
  dateField: 'order_date' | 'updated_date';
  datePreset: OmsDatePreset;
  dateFrom: string;
  dateTo: string;
  businessId: string;
  orderStatus: string;
  specialStatus: 'All' | 'Normal' | 'Preorder' | 'Incomplete' | 'Exchange';
  paymentMethod: string;
  advancePayment: 'All' | 'With Advance' | 'No Advance';
  discount: 'All' | 'With Discount' | 'No Discount';
  printStatus: 'All' | 'Printed' | 'Not printed';
  uploadStatus: 'All' | 'Not Uploaded' | 'Uploaded';
  deliveryStatus: string;
  sku: string;
  productName: string;
  includeOtherProducts: boolean;
  employee: string;
  orderSource: string;
  channel: string;
  approvedFrom: string;
  orderTag: string;
  customTag: string;
  statusTag: string;
  customerFraud: boolean;
  courierFraud: boolean;
  deliveryMethod: string;
  courierService: string;
  warehouseId: string;
  qtyMin: string;
  qtyMax: string;
  totalMin: string;
  totalMax: string;
}

export const INITIAL_OMS_FILTERS: AppliedOmsFilters = {
  dateField: 'order_date',
  datePreset: 'lifetime',
  dateFrom: '',
  dateTo: '',
  businessId: '',
  orderStatus: '',
  specialStatus: 'All',
  paymentMethod: '',
  advancePayment: 'All',
  discount: 'All',
  printStatus: 'All',
  uploadStatus: 'All',
  deliveryStatus: '',
  sku: '',
  productName: '',
  includeOtherProducts: true,
  employee: '',
  orderSource: '',
  channel: '',
  approvedFrom: '',
  orderTag: '',
  customTag: '',
  statusTag: '',
  customerFraud: false,
  courierFraud: false,
  deliveryMethod: '',
  courierService: '',
  warehouseId: '',
  qtyMin: '',
  qtyMax: '',
  totalMin: '',
  totalMax: '',
};

export const OMS_DATE_PRESETS: { id: OmsDatePreset; label: string }[] = [
  { id: 'lifetime', label: 'All Dates' },
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last_7', label: 'Last 7 Days' },
  { id: 'last_30', label: 'Last 30 Days' },
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'this_year', label: 'This Year' },
  { id: 'last_year', label: 'Last Year' },
  { id: 'custom', label: 'Custom Range' },
];

export const matchesOmsDateRange = (
  dateStr: string | undefined,
  preset: OmsDatePreset,
  dateFrom?: string,
  dateTo?: string
): boolean => {
  if (preset === 'lifetime' && !dateFrom && !dateTo) return true;
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());

  if (preset === 'custom' || (preset === 'lifetime' && (dateFrom || dateTo))) {
    if (dateFrom) {
      const from = new Date(`${dateFrom}T00:00:00`);
      if (!Number.isNaN(from.getTime()) && d < from) return false;
    }
    if (dateTo) {
      const to = new Date(`${dateTo}T23:59:59.999`);
      if (!Number.isNaN(to.getTime()) && d > to) return false;
    }
    return true;
  }

  switch (preset) {
    case 'today':
      return dDay.getTime() === startOfToday.getTime();
    case 'yesterday': {
      const y = new Date(startOfToday);
      y.setDate(y.getDate() - 1);
      return dDay.getTime() === y.getTime();
    }
    case 'last_7': {
      const s = new Date(startOfToday);
      s.setDate(s.getDate() - 6);
      return dDay >= s && dDay <= startOfToday;
    }
    case 'last_30': {
      const s = new Date(startOfToday);
      s.setDate(s.getDate() - 29);
      return dDay >= s && dDay <= startOfToday;
    }
    case 'this_month':
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    case 'last_month': {
      const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return d.getFullYear() === lm.getFullYear() && d.getMonth() === lm.getMonth();
    }
    case 'this_year':
      return d.getFullYear() === now.getFullYear();
    case 'last_year':
      return d.getFullYear() === now.getFullYear() - 1;
    default:
      return true;
  }
};

export const countActiveOmsFilters = (f: AppliedOmsFilters): number => {
  let cnt = 0;
  if (f.datePreset !== 'lifetime' || f.dateFrom || f.dateTo) cnt++;
  if (f.businessId) cnt++;
  if (f.orderStatus) cnt++;
  if (f.specialStatus !== 'All') cnt++;
  if (f.paymentMethod) cnt++;
  if (f.advancePayment !== 'All') cnt++;
  if (f.discount !== 'All') cnt++;
  if (f.printStatus !== 'All') cnt++;
  if (f.uploadStatus !== 'All') cnt++;
  if (f.deliveryStatus) cnt++;
  if (f.sku.trim()) cnt++;
  if (f.productName.trim()) cnt++;
  if (!f.includeOtherProducts) cnt++;
  if (f.employee) cnt++;
  if (f.orderSource) cnt++;
  if (f.channel) cnt++;
  if (f.approvedFrom) cnt++;
  if (f.orderTag.trim()) cnt++;
  if (f.customTag.trim()) cnt++;
  if (f.statusTag) cnt++;
  if (f.customerFraud) cnt++;
  if (f.courierFraud) cnt++;
  if (f.deliveryMethod) cnt++;
  if (f.courierService) cnt++;
  if (f.warehouseId) cnt++;
  if (f.qtyMin.trim() || f.qtyMax.trim()) cnt++;
  if (f.totalMin.trim() || f.totalMax.trim()) cnt++;
  return cnt;
};

export const getOrderWarehouseMatch = (
  order: Order,
  warehouseFilter: string,
  warehouses: Warehouse[]
): boolean => {
  if (!warehouseFilter || warehouseFilter === 'All') return true;
  const target = warehouses.find(
    (w) => String(w.id) === String(warehouseFilter) || w.name.toLowerCase() === warehouseFilter.toLowerCase()
  );
  if (order.warehouseId != null && String(order.warehouseId) === String(warehouseFilter)) return true;
  if (
    order.warehouseName &&
    target &&
    order.warehouseName.toLowerCase() === target.name.toLowerCase()
  ) {
    return true;
  }
  // Fallback store/branch mapping for orders created before explicit warehouse tagging
  if (target && order.storeId) {
    const storeLower = String(order.storeId).toLowerCase();
    const whLower = target.name.toLowerCase();
    if (storeLower.includes('dhanmondi') && whLower.includes('dhanmondi')) return true;
    if (storeLower.includes('main') && (whLower.includes('central') || whLower.includes('banani'))) return true;
    if (storeLower.includes('online') && (whLower.includes('dispatch') || whLower.includes('uttara') || whLower.includes('warehouse'))) {
      return true;
    }
  }
  return false;
};

export const getOrderStatusBadgeClass = (status: string): string => {
  const norm = normalizeOrderStatus(status);
  if (status === 'Delivered' || norm === 'Delivered') {
    return 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border-[var(--admin-border)]';
  }
  if (
    status === 'Cancelled' ||
    status === 'Approved Cancel' ||
    status === 'Lost' ||
    status === 'Returned' ||
    norm === 'Cancelled' ||
    norm === 'Lost' ||
    norm === 'Returned'
  ) {
    return 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] border-[var(--admin-border)]';
  }
  if (
    status === 'Pending' ||
    status === 'Pending Return' ||
    status === 'Pending Cancel' ||
    status === 'Preorder' ||
    status === 'Incomplete' ||
    status === 'On Hold' ||
    status === 'No Response' ||
    status === 'Good But No Response' ||
    status === 'Good but No Response'
  ) {
    return 'bg-[var(--admin-warning-bg)] text-[var(--admin-warning-text)] border-[var(--admin-border)]';
  }
  if (status === 'RTS' || status === 'Processing' || status === 'Shipped' || status === 'Advance Payment' || norm === 'RTS' || norm === 'Shipped') {
    return 'bg-[var(--admin-info-bg)] text-[var(--admin-info-text)] border-[var(--admin-border)]';
  }
  return 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border-[var(--admin-border)]';
};

export interface AnchoredPopupPosition {
  top: number;
  left: number;
  maxHeight: number;
}

export const computeAnchoredPopupPosition = (
  anchorRect: DOMRect,
  popupWidth: number,
  preferredMaxHeight: number = 520,
  align: 'left' | 'right' = 'left'
): AnchoredPopupPosition => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const pad = 12;

  const clampedWidth = Math.min(popupWidth, vw - pad * 2);
  let left = align === 'right' ? anchorRect.right - clampedWidth : anchorRect.left;
  left = Math.max(pad, Math.min(left, vw - clampedWidth - pad));

  const spaceBelow = vh - anchorRect.bottom - pad - 8;
  const spaceAbove = anchorRect.top - pad - 8;

  if (spaceBelow >= 280 || spaceBelow >= spaceAbove) {
    const top = Math.max(pad, anchorRect.bottom + 8);
    const maxHeight = Math.max(220, Math.min(preferredMaxHeight, vh - top - pad));
    return { top, left, maxHeight };
  }

  const maxHeight = Math.max(220, Math.min(preferredMaxHeight, spaceAbove));
  const top = Math.max(pad, anchorRect.top - maxHeight - 8);
  return { top, left, maxHeight };
};

export interface DuplicateOrderCluster {
  clusterKey: string;
  reason: string;
  phone: string;
  orders: Order[];
}

export const detectDuplicateOrders = (orders: Order[]): DuplicateOrderCluster[] => {
  const byPhone = new Map<string, Order[]>();
  orders.forEach((o) => {
    const cleanPhone = (o.phone || '').replace(/\D/g, '').slice(-10);
    if (!cleanPhone) return;
    const arr = byPhone.get(cleanPhone) || [];
    arr.push(o);
    byPhone.set(cleanPhone, arr);
  });

  const clusters: DuplicateOrderCluster[] = [];
  byPhone.forEach((group, phone) => {
    if (group.length < 2) return;
    const sorted = [...group].sort(
      (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
    );
    // Check identical total & same-day/48h window first, or repeat non-delivered active duplicates
    const activeDuplicates: Order[] = [];
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i];
        const b = sorted[j];
        const timeDiffHrs = Math.abs(
          (new Date(a.date || 0).getTime() - new Date(b.date || 0).getTime()) / (1000 * 60 * 60)
        );
        const sameTotal = Number(a.total || 0) === Number(b.total || 0);
        const sigA = (a.items || []).map((it) => `${it.name}:${it.size || ''}:${it.qty}`).sort().join('|');
        const sigB = (b.items || []).map((it) => `${it.name}:${it.size || ''}:${it.qty}`).sort().join('|');
        const sameItems = sigA.length > 0 && sigA === sigB;
        if ((sameTotal && sameItems && timeDiffHrs <= 72) || (timeDiffHrs <= 24 && sameTotal)) {
          if (!activeDuplicates.some((x) => x.id === a.id)) activeDuplicates.push(a);
          if (!activeDuplicates.some((x) => x.id === b.id)) activeDuplicates.push(b);
        }
      }
    }
    if (activeDuplicates.length >= 2) {
      clusters.push({
        clusterKey: `${phone}-strict`,
        reason: 'Same phone, identical items/amount within 72h',
        phone: sorted[0].phone,
        orders: activeDuplicates,
      });
    } else {
      const pendingGroup = sorted.filter((o) =>
        ['Pending', 'RTS', 'Preorder'].includes(normalizeOrderStatus(o.status))
      );
      if (pendingGroup.length >= 2) {
        clusters.push({
          clusterKey: `${phone}-pending`,
          reason: 'Multiple open Pending/RTS orders for same phone',
          phone: sorted[0].phone,
          orders: pendingGroup,
        });
      }
    }
  });

  return clusters;
};
