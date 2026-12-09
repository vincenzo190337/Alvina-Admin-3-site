import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Order,
  OrderStatus,
  Product,
  SystemConfig,
  CourierService,
  PersonalDeliveryMan,
  Store,
  Warehouse,
  StaffMember,
  Language,
  DeliveryMethod,
  WEBSITE_ORDER_STATUSES,
} from '../types';
import {
  Search,
  Plus,
  Printer,
  Edit2,
  Truck,
  CheckSquare,
  Square,
  Phone,
  MoreVertical,
  CheckCircle2,
  Clock,
  User,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  Package,
  MapPin,
  SlidersHorizontal,
  ArrowUpDown,
  LayoutGrid,
  Table2,
  ChevronDown,
  Columns3,
  Check,
  ExternalLink,
  Paperclip,
  ShieldAlert,
  AlertTriangle,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { ParcelTrackingTimelineModal } from '../components/ParcelTrackingTimelineModal';
import { CustomerProfileDrawer } from '../components/CustomerProfileDrawer';
import { WhatsAppTemplatesModal } from '../components/WhatsAppTemplatesModal';
import { OrderAuditTrailModal } from '../components/OrderAuditTrailModal';
import { sounds } from '../utils/soundEffects';
import { toastManager } from '../services/notifications/toastManager';
import {
  getPermittedNextStatuses,
  normalizeOrderStatus,
  validateOrderTransition,
} from '../services/workflow';
import { permissionService } from '../services/permissions/permissionsService';
import {
  refreshOrdersCourierStatusOnServer,
  saveOperationalTaskOnServer,
} from '../services/api/backendSyncService';
import {
  courierService,
  inferProviderId,
} from '../integrations/couriers/courierService';
import { isDemoModeActive } from '../utils/storage';
import {
  AnchoredPopupPosition,
  AppliedOmsFilters,
  DEFAULT_OMS_VISIBLE_COLUMNS,
  INITIAL_OMS_FILTERS,
  OMS_TABLE_COLUMNS,
  OmsColumnKey,
  OmsSortDirection,
  OmsSortField,
  computeAnchoredPopupPosition,
  countActiveOmsFilters,
  detectDuplicateOrders,
  getOrderStatusBadgeClass,
  getOrderWarehouseMatch,
  matchesOmsDateRange,
} from '../modules/orders/components/orderOmsUtils';
import { OrderFilterPopover } from '../modules/orders/components/OrderFilterPopover';
import { BulkActionsPopover } from '../modules/orders/components/BulkActionsPopover';
import { OrderRowActionMenu } from '../modules/orders/components/OrderRowActionMenu';
import {
  AddOrderNoteModal,
  CancelOrderModal,
  ChangeDeliveryMethodModal,
  CreateOrderTaskModal,
  DuplicatesInspectorModal,
} from '../modules/orders/components/OrderToolsModals';

export type OrderTypeFilter = 'All' | 'preorder' | 'manual' | 'website' | 'pos';

const ALL_WORKFLOW_TABS: readonly string[] = [
  'All',
  'Pending',
  'RTS',
  'Shipped',
  'Delivered',
  'Pending Return',
  'Returned',
  'Partial',
  'Cancelled',
  'Pending Cancel',
  'Preorder',
  'Lost',
];

const WEBSITE_PIPELINE_STATUSES: string[] = [
  'All',
  'Processing',
  'Incomplete',
  'Good But No Response',
  'No Response',
  'Advance Payment',
  'On Hold',
  'Approved Cancel',
];

const SORT_FIELD_OPTIONS: { id: OmsSortField; label: string }[] = [
  { id: 'date', label: 'Order Date' },
  { id: 'updated', label: 'Last Updated' },
  { id: 'total', label: 'Order Total' },
  { id: 'qty', label: 'Quantity' },
  { id: 'customer', label: 'Customer Name' },
  { id: 'rating', label: 'Success Rate' },
];

interface OrdersViewProps {
  orders: Order[];
  products?: Product[];
  couriers?: CourierService[];
  deliveryMen?: PersonalDeliveryMan[];
  stores?: Store[];
  warehouses?: Warehouse[];
  staff?: StaffMember[];
  customOrderSources?: string[];
  onAddOrderSource?: (src: string) => void;
  config: SystemConfig;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  onEditOrder: (order: Order) => void;
  onDeleteOrder: (orderId: number) => void;
  onUpdateStatus: (orderId: number, status: OrderStatus, reason?: string) => void;
  onOpenInvoice: (order: Order, format?: string, selectedOrders?: Order[]) => void;
  onNewOrder: () => void;
  onOpenBulkCourier: (orders: Order[]) => void;
  onOpenCourierSettings?: () => void;
  onUpdateOrder?: (order: Order) => void;
  onNavigateToExchange?: (order: Order) => void;
  onNavigateToReturn?: (order: Order) => void;
  initialStatusFilter?: string;
  initialSourceFilter?: string;
  initialTypeFilter?: OrderTypeFilter;
  websiteMode?: boolean;
  lang?: Language;
  onToggleLanguage?: () => void;
}

const isOrderIncomplete = (order: Order): boolean =>
  order.status === 'Incomplete' || order.webStatus === 'Incomplete';

const matchesPipelineStatus = (
  order: Order,
  pipelineStatus: string,
  websiteMode: boolean = false
): boolean => {
  if (pipelineStatus === 'All' || pipelineStatus === 'All Orders') return true;
  if (websiteMode) {
    if (order.status === pipelineStatus) return true;
    if (pipelineStatus === 'Incomplete') return isOrderIncomplete(order);
    if (pipelineStatus === 'Good But No Response') {
      return (
        order.status === 'Good but No Response' ||
        order.status === 'Good But No Response' ||
        order.webStatus === 'Hold But Not Response'
      );
    }
    if (pipelineStatus === 'No Response') {
      return order.status === 'No Response' || order.webStatus === 'No Response';
    }
    if (pipelineStatus === 'On Hold') {
      return order.status === 'On Hold' || order.status === 'Hold';
    }
    if (pipelineStatus === 'Approved Cancel') {
      return (
        order.status === 'Approved Cancel' ||
        order.status === 'Cancelled' ||
        order.status === 'Cancelled Delivery'
      );
    }
    return false;
  }
  if (order.status === pipelineStatus) return true;
  return normalizeOrderStatus(order.status) === normalizeOrderStatus(pipelineStatus);
};

export const OrdersView: React.FC<OrdersViewProps> = ({
  orders,
  products = [],
  couriers = [],
  deliveryMen = [],
  stores = [],
  warehouses = [],
  staff = [],
  customOrderSources = [],
  config,
  userRole = 'Admin',
  userName = 'Admin',
  staffGrantedPermissions = [],
  onEditOrder,
  onDeleteOrder,
  onUpdateStatus,
  onOpenInvoice,
  onNewOrder,
  onOpenBulkCourier,
  onOpenCourierSettings,
  onUpdateOrder,
  onNavigateToExchange,
  initialStatusFilter = 'All',
  initialSourceFilter = 'All',
  initialTypeFilter,
  websiteMode = false,
  lang = 'en',
}) => {
  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAt), [orders]);
  const isBn = lang === 'bn';

  // Search with 220ms debounce
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Top workflow status & dynamic delivery navigations
  const [orderTypeFilter, setOrderTypeFilter] = useState<OrderTypeFilter>(
    initialTypeFilter || (initialSourceFilter === 'Website' || websiteMode ? 'website' : 'All')
  );
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter || 'All');
  const [deliveryChannelNav, setDeliveryChannelNav] = useState<string>('All');

  // Applied filters (committed via "Apply Filters" in Filter Popover)
  const [appliedFilters, setAppliedFilters] = useState<AppliedOmsFilters>(INITIAL_OMS_FILTERS);

  // Sorting
  const [sortField, setSortField] = useState<OmsSortField>('date');
  const [sortDirection, setSortDirection] = useState<OmsSortDirection>('desc');

  // Selection & View
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [visibleColumns, setVisibleColumns] = useState<Record<OmsColumnKey, boolean>>(() => {
    try {
      const saved = localStorage.getItem('alvina_oms_visible_columns_v2');
      if (saved) {
        return { ...DEFAULT_OMS_VISIBLE_COLUMNS, ...JSON.parse(saved) };
      }
    } catch {}
    return DEFAULT_OMS_VISIBLE_COLUMNS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('alvina_oms_visible_columns_v2', JSON.stringify(visibleColumns));
    } catch {}
  }, [visibleColumns]);

  // Pagination (10, 30, 50, 80, 120)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Mutually Exclusive Floating Popover State
  type ActivePopoverType = 'filter' | 'sort' | 'bulk' | 'table-settings' | 'row-menu' | null;
  const [activePopover, setActivePopover] = useState<ActivePopoverType>(null);
  const [popoverPos, setPopoverPos] = useState<AnchoredPopupPosition | null>(null);
  const [rowMenuOrder, setRowMenuOrder] = useState<Order | null>(null);

  const filterBtnRef = useRef<HTMLButtonElement>(null);
  const sortBtnRef = useRef<HTMLButtonElement>(null);
  const actionsBtnRef = useRef<HTMLButtonElement>(null);
  const tableSettingsBtnRef = useRef<HTMLButtonElement>(null);

  // Operational Tools & Modals
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [deleteConfirmOrder, setDeleteConfirmOrder] = useState<Order | null>(null);
  const [cancelModalOrder, setCancelModalOrder] = useState<Order | null>(null);
  const [taskModalOrder, setTaskModalOrder] = useState<Order | null>(null);
  const [noteModalOrder, setNoteModalOrder] = useState<Order | null>(null);
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [selectedCustomerPhone, setSelectedCustomerPhone] = useState<string | null>(null);
  const [whatsAppModalOrder, setWhatsAppModalOrder] = useState<Order | null>(null);
  const [auditOrder, setAuditOrder] = useState<Order | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);
  const [isChangeDeliveryModalOpen, setIsChangeDeliveryModalOpen] = useState(false);
  const [isDuplicatesModalOpen, setIsDuplicatesModalOpen] = useState(false);
  const [isRefreshingCourierStatus, setIsRefreshingCourierStatus] = useState(false);
  const [overrideModal, setOverrideModal] = useState<{
    orderIds: number[];
    fromStatus: string;
    toStatus: OrderStatus;
    isBulk?: boolean;
  } | null>(null);
  const [overrideReasonInput, setOverrideReasonInput] = useState('');

  // Permissions
  const canOverrideStatus = permissionService.hasPermission(
    userRole,
    'orders.override_status',
    staffGrantedPermissions
  );
  const canEditDelivered =
    canOverrideStatus ||
    permissionService.hasPermission(userRole, 'orders.edit_delivered', staffGrantedPermissions);
  const canDeleteOrders = permissionService.hasPermission(
    userRole,
    'orders.delete',
    staffGrantedPermissions
  );

  // Sync route-driven filters
  useEffect(() => {
    setStatusFilter(initialStatusFilter || 'All');
    setCurrentPage(1);
  }, [initialStatusFilter]);

  useEffect(() => {
    setOrderTypeFilter(initialTypeFilter || (initialSourceFilter === 'Website' ? 'website' : 'All'));
    setCurrentPage(1);
  }, [initialSourceFilter, initialTypeFilter]);

  // Outside click & Escape handler for anchored popovers
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-oms-popover]') || target.closest('[data-oms-trigger]')) {
        return;
      }
      setActivePopover(null);
      setRowMenuOrder(null);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePopover(null);
        setRowMenuOrder(null);
        setDetailOrder(null);
        setDeleteConfirmOrder(null);
        setCancelModalOrder(null);
        setTaskModalOrder(null);
        setNoteModalOrder(null);
        setPreviewImage(null);
        setIsChangeDeliveryModalOpen(false);
        setIsDuplicatesModalOpen(false);
      }
    };
    const handleViewportResizeOrScroll = (e: Event) => {
      // Do not close popover when scrolling inside the popover itself
      const target = e.target as HTMLElement | null;
      if (target && typeof target.closest === 'function' && target.closest('[data-oms-popover]')) {
        return;
      }
      if (activePopover === 'row-menu') {
        setActivePopover(null);
        setRowMenuOrder(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    window.addEventListener('scroll', handleViewportResizeOrScroll, true);
    window.addEventListener('resize', handleViewportResizeOrScroll);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('scroll', handleViewportResizeOrScroll, true);
      window.removeEventListener('resize', handleViewportResizeOrScroll);
    };
  }, [activePopover]);

  const toggleAnchoredPopover = (
    type: Exclude<ActivePopoverType, null | 'row-menu'>,
    anchorEl: HTMLButtonElement | null,
    width: number,
    maxHeight: number,
    align: 'left' | 'right' = 'left'
  ) => {
    if (activePopover === type) {
      setActivePopover(null);
      return;
    }
    if (!anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    setPopoverPos(computeAnchoredPopupPosition(rect, width, maxHeight, align));
    setRowMenuOrder(null);
    setActivePopover(type);
  };

  // Connected couriers (ONLY active & API-configured)
  const connectedCouriers = useMemo(
    () =>
      (couriers || []).filter(
        (c) => c.status === 'Active' && Boolean(c.apiKey || c.token || c.clientId)
      ),
    [couriers]
  );

  // Dynamic Delivery Methods discovered from configured defaults & orders (used in Filter Popover)
  const dynamicDeliveryMethods = useMemo(() => {
    const set = new Set<string>(['Courier', 'Home Delivery', 'Pickup']);
    activeOrders.forEach((o) => {
      if (o.deliveryMethod) set.add(o.deliveryMethod);
    });
    if ((deliveryMen || []).some((dm) => dm.status === 'Active')) {
      set.add('Home Delivery');
    }
    return Array.from(set);
  }, [activeOrders, deliveryMen]);

  const visibleAllOrderRiders = useMemo(
    () =>
      (deliveryMen || []).filter(
        (dm) => dm.status === 'Active' && dm.showInAllOrders !== false
      ),
    [deliveryMen]
  );

  const isWalkInOrder = (o: Order): boolean => {
    const src = (o.source || '').toLowerCase();
    const ch = (o.channel || '').toLowerCase();
    const svc = (o.courierService || '').toLowerCase();
    const cust = (o.customer || '').toLowerCase();
    return (
      src.includes('walk') ||
      ch.includes('walk') ||
      svc.includes('walk') ||
      cust.includes('walk-in') ||
      cust.includes('walking')
    );
  };

  const isShowroomOrder = (o: Order): boolean => {
    const src = (o.source || '').toLowerCase();
    const svc = (o.courierService || '').toLowerCase();
    const chType = (o.channelType || '').toLowerCase();
    const ordType = (o.orderType || '').toLowerCase();
    return (
      src.includes('showroom') ||
      chType === 'showroom' ||
      ordType === 'showroom' ||
      svc.includes('showroom') ||
      (o.deliveryMethod === 'Pickup' && !src.includes('walk') && !svc.includes('walk'))
    );
  };

  const walkInOrdersCount = useMemo(
    () => activeOrders.filter((o) => isWalkInOrder(o)).length,
    [activeOrders]
  );

  const showroomOrdersCount = useMemo(
    () => activeOrders.filter((o) => isShowroomOrder(o)).length,
    [activeOrders]
  );

  const matchesDeliveryChannelNav = (o: Order, navKey: string): boolean => {
    if (navKey === 'All') return true;
    const svc = (o.courierService || '').toLowerCase();
    if (navKey.startsWith('rider:')) {
      const targetRiderId = navKey.slice('rider:'.length);
      const rider = deliveryMen.find((dm) => dm.id === targetRiderId);
      const riderNameLower = (rider?.name || '').trim().toLowerCase();
      return (
        o.deliveryManId === targetRiderId ||
        (riderNameLower !== '' && svc.includes(riderNameLower))
      );
    }
    if (navKey === 'source:walkin') {
      return isWalkInOrder(o);
    }
    if (navKey === 'source:showroom') {
      return isShowroomOrder(o);
    }
    if (navKey.startsWith('courier:')) {
      const targetCourier = navKey.slice('courier:'.length).trim().toLowerCase();
      if (!svc || !targetCourier) return false;
      const targetToken = targetCourier.split(' ')[0];
      return (
        svc === targetCourier ||
        svc.includes(targetCourier) ||
        targetCourier.includes(svc) ||
        (targetToken.length >= 3 && svc.includes(targetToken))
      );
    }
    return true;
  };

  // Customer repeat stats (live)
  const customerOrderStats = useMemo(() => {
    const map = new Map<string, { total: number; success: number; rate: number }>();
    activeOrders.forEach((o) => {
      const key =
        (o.phone || '').replace(/\D/g, '').slice(-10) || String(o.customer || o.id).toLowerCase();
      const prev = map.get(key) || { total: 0, success: 0, rate: 0 };
      const isSuccess = normalizeOrderStatus(o.status) === 'Delivered';
      const nextTotal = prev.total + 1;
      const nextSuccess = prev.success + (isSuccess ? 1 : 0);
      map.set(key, {
        total: nextTotal,
        success: nextSuccess,
        rate: nextTotal > 0 ? Math.round((nextSuccess / nextTotal) * 100) : 0,
      });
    });
    return map;
  }, [activeOrders]);

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const getCustomerStats = (o: Order) => {
    const key =
      (o.phone || '').replace(/\D/g, '').slice(-10) || String(o.customer || o.id).toLowerCase();
    return customerOrderStats.get(key) || { total: 1, success: 0, rate: 0 };
  };

  // Dynamic filter dropdown options
  const employeeOptions = useMemo(
    () =>
      Array.from(
        new Set([
          ...staff.map((s) => s.name).filter(Boolean),
          ...activeOrders.map((o) => o.enteredBy || config.user || 'Admin').filter(Boolean),
        ])
      ),
    [staff, activeOrders, config.user]
  );

  const sourceOptions = useMemo(
    () =>
      Array.from(
        new Set([
          'Facebook',
          'Website',
          'Manual',
          'Showroom POS',
          'Instagram',
          'WhatsApp',
          'Phone',
          ...customOrderSources,
          ...activeOrders.map((o) => o.source).filter(Boolean),
        ])
      ),
    [customOrderSources, activeOrders]
  );

  const channelOptions = useMemo(() => {
    const set = new Set<string>([
      'Courier',
      'Personal Delivery',
      'Showroom Pickup',
      'Website',
      'Manual',
      ...couriers.map((c) => c.name),
    ]);
    activeOrders.forEach((o) => {
      if (o.channel) set.add(o.channel);
      if (o.channelType) set.add(o.channelType);
      if (o.deliveryMethod) set.add(o.deliveryMethod);
      if (o.courierService) set.add(o.courierService);
    });
    return Array.from(set).filter(Boolean);
  }, [couriers, activeOrders]);

  const tagOptions = useMemo(() => {
    const set = new Set<string>(['VIP', 'Urgent', 'Preorder', 'Wholesale', 'Exchange']);
    activeOrders.forEach((o) => (o.tags || []).forEach((t) => t && set.add(t)));
    return Array.from(set);
  }, [activeOrders]);

  const customTagOptions = useMemo(() => {
    const set = new Set<string>();
    activeOrders.forEach((o) => (o.customTags || []).forEach((t) => t && set.add(t)));
    return Array.from(set);
  }, [activeOrders]);

  // Orders matching Delivery Navigation + Applied Filters + Search (excluding statusFilter, so top workflow counts reflect real active scope)
  const baseScopedOrders = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return activeOrders.filter((o) => {
      if (websiteMode) {
        if (orderTypeFilter === 'preorder' && o.orderType !== 'preorder' && o.status !== 'Preorder') {
          return false;
        }
        if (orderTypeFilter === 'manual' && o.source !== 'Manual') return false;
        if (orderTypeFilter === 'website' && o.source !== 'Website') return false;
        if (orderTypeFilter === 'pos' && o.source !== 'Showroom POS') return false;
      }

      // Search
      if (q) {
        const matchesSearch =
          o.id.toString().includes(q) ||
          (o.orderNumber && o.orderNumber.toLowerCase().includes(q)) ||
          (o.customer && o.customer.toLowerCase().includes(q)) ||
          (o.phone && o.phone.toLowerCase().includes(q)) ||
          (o.address && o.address.toLowerCase().includes(q)) ||
          (o.invoiceNo && o.invoiceNo.toLowerCase().includes(q)) ||
          (o.courierConsignmentId && o.courierConsignmentId.toLowerCase().includes(q)) ||
          (o.courierTrackingCode && o.courierTrackingCode.toLowerCase().includes(q)) ||
          o.items.some((it) => {
            const prod = it.productId ? productById.get(it.productId) : undefined;
            return (
              it.name.toLowerCase().includes(q) ||
              (it.sku || '').toLowerCase().includes(q) ||
              (prod?.sku || '').toLowerCase().includes(q)
            );
          });
        if (!matchesSearch) return false;
      }

      // Unified Delivery Method Nav
      if (!matchesDeliveryChannelNav(o, deliveryChannelNav)) {
        return false;
      }

      // Popover Applied Filters
      const f = appliedFilters;
      if (f.datePreset !== 'lifetime' || f.dateFrom || f.dateTo) {
        const dateVal =
          f.dateField === 'updated_date'
            ? o.updatedAt || o.date || o.createdAt
            : o.date || o.createdAt;
        if (!matchesOmsDateRange(dateVal, f.datePreset, f.dateFrom, f.dateTo)) return false;
      }

      if (f.businessId) {
        const storeMatch = stores.find((s) => s.id === f.businessId || s.name === f.businessId);
        const orderStore = String(o.storeId || '');
        if (
          orderStore !== f.businessId &&
          (!storeMatch || (orderStore !== storeMatch.id && orderStore !== storeMatch.name))
        ) {
          return false;
        }
      }

      if (f.orderStatus && !matchesPipelineStatus(o, f.orderStatus, websiteMode)) {
        return false;
      }

      if (f.specialStatus !== 'All') {
        if (f.specialStatus === 'Preorder' && o.orderType !== 'preorder' && o.status !== 'Preorder') {
          return false;
        }
        if (f.specialStatus === 'Incomplete' && !isOrderIncomplete(o)) return false;
        if (f.specialStatus === 'Exchange' && !o.isExchangeReplacement && !o.linkedExchangeId) {
          return false;
        }
        if (
          f.specialStatus === 'Normal' &&
          (o.orderType === 'preorder' || isOrderIncomplete(o) || o.isExchangeReplacement)
        ) {
          return false;
        }
      }

      if (f.paymentMethod && (o.paymentMethod || '').toLowerCase() !== f.paymentMethod.toLowerCase()) {
        return false;
      }

      if (f.advancePayment === 'With Advance' && Number(o.advance || 0) <= 0) return false;
      if (f.advancePayment === 'No Advance' && Number(o.advance || 0) > 0) return false;

      if (f.discount === 'With Discount' && Number(o.discount || 0) <= 0) return false;
      if (f.discount === 'No Discount' && Number(o.discount || 0) > 0) return false;

      if (f.printStatus === 'Printed' && !o.isPrinted) return false;
      if (f.printStatus === 'Not printed' && o.isPrinted) return false;

      const isUploaded = Boolean(
        o.isUploadedToCourier || o.courierConsignmentId || o.courierTrackingCode
      );
      if (f.uploadStatus === 'Uploaded' && !isUploaded) return false;
      if (f.uploadStatus === 'Not Uploaded' && isUploaded) return false;

      if (f.deliveryMethod && (o.deliveryMethod || '').toLowerCase() !== f.deliveryMethod.toLowerCase()) {
        return false;
      }

      if (f.courierService && (o.courierService || '').toLowerCase() !== f.courierService.toLowerCase()) {
        return false;
      }

      if (f.warehouseId && !getOrderWarehouseMatch(o, f.warehouseId, warehouses)) {
        return false;
      }

      if (f.deliveryStatus && (o.courierStatus || '').toLowerCase() !== f.deliveryStatus.toLowerCase()) {
        return false;
      }

      const skuQ = f.sku.trim().toLowerCase();
      const nameQ = f.productName.trim().toLowerCase();
      if (skuQ || nameQ) {
        const itemMatches = (it: Order['items'][number]) => {
          const prod = it.productId ? productById.get(it.productId) : undefined;
          const skuOk =
            !skuQ ||
            (it.sku || '').toLowerCase().includes(skuQ) ||
            (prod?.sku || '').toLowerCase().includes(skuQ) ||
            String(it.productId || '').toLowerCase().includes(skuQ);
          const nameOk = !nameQ || it.name.toLowerCase().includes(nameQ);
          return skuOk && nameOk;
        };
        if (f.includeOtherProducts) {
          if (!o.items.some(itemMatches)) return false;
        } else {
          if (o.items.length === 0 || !o.items.every(itemMatches)) return false;
        }
      }

      if (f.employee) {
        const empName = (o.enteredBy || config.user || 'Admin').toLowerCase();
        if (empName !== f.employee.toLowerCase()) return false;
      }

      if (f.orderSource && (o.source || '').toLowerCase() !== f.orderSource.toLowerCase()) {
        return false;
      }

      if (f.channel) {
        const ch = f.channel.toLowerCase();
        const matchesCh =
          (o.channel || '').toLowerCase() === ch ||
          (o.channelType || '').toLowerCase() === ch ||
          (o.deliveryMethod || '').toLowerCase() === ch ||
          (o.courierService || '').toLowerCase() === ch ||
          (o.source || '').toLowerCase() === ch;
        if (!matchesCh) return false;
      }

      if (f.approvedFrom) {
        const af = f.approvedFrom.toLowerCase();
        const matchesAf =
          (o.approvedBy || '').toLowerCase() === af ||
          (o.webStatus || '').toLowerCase() === af ||
          (o.paymentApprovalStatus || '').toLowerCase() === af ||
          (o.status || '').toLowerCase() === af;
        if (!matchesAf) return false;
      }

      if (f.orderTag.trim()) {
        const tq = f.orderTag.trim().toLowerCase();
        const hasTag =
          (o.tags || []).some((t) => t.toLowerCase().includes(tq)) ||
          (o.note || '').toLowerCase().includes(tq);
        if (!hasTag) return false;
      }

      if (f.customTag.trim()) {
        const ctq = f.customTag.trim().toLowerCase();
        if (!(o.customTags || []).some((t) => t.toLowerCase().includes(ctq))) return false;
      }

      if (f.customerFraud) {
        const cf =
          Boolean(o.customerFraud) ||
          (o.statusTags || []).some((t) => t.toLowerCase().includes('customer fraud')) ||
          (o.tags || []).some((t) => t.toLowerCase().includes('customer fraud') || t.toLowerCase().includes('fake'));
        if (!cf) return false;
      }

      if (f.courierFraud) {
        const crf =
          Boolean(o.courierFraud) ||
          (o.statusTags || []).some((t) => t.toLowerCase().includes('courier fraud')) ||
          (o.tags || []).some((t) => t.toLowerCase().includes('courier fraud') || t.toLowerCase().includes('return risk'));
        if (!crf) return false;
      }

      if (f.statusTag) {
        const stTag = f.statusTag.toLowerCase();
        const hasStTag =
          (o.statusTags || []).some((t) => t.toLowerCase().includes(stTag)) ||
          (o.tags || []).some((t) => t.toLowerCase().includes(stTag)) ||
          (o.courierStatus || '').toLowerCase().includes(stTag);
        if (!hasStTag) return false;
      }

      const orderQty = o.items.reduce((sum, it) => sum + Number(it.qty || 1), 0);
      if (f.qtyMin.trim() && orderQty < Number(f.qtyMin)) return false;
      if (f.qtyMax.trim() && orderQty > Number(f.qtyMax)) return false;

      if (f.totalMin.trim() && Number(o.total || 0) < Number(f.totalMin)) return false;
      if (f.totalMax.trim() && Number(o.total || 0) > Number(f.totalMax)) return false;

      return true;
    });
  }, [
    activeOrders,
    websiteMode,
    orderTypeFilter,
    debouncedSearch,
    deliveryChannelNav,
    deliveryMen,
    warehouses,
    appliedFilters,
    stores,
    productById,
    config.user,
  ]);

  // Apply Top Status Filter + Sorting
  const filteredOrders = useMemo(() => {
    const statusMatched = baseScopedOrders.filter((o) =>
      matchesPipelineStatus(o, statusFilter, websiteMode)
    );

    return [...statusMatched].sort((a, b) => {
      const dir = sortDirection === 'asc' ? 1 : -1;
      switch (sortField) {
        case 'total':
          return (Number(a.total || 0) - Number(b.total || 0)) * dir;
        case 'qty': {
          const qA = a.items.reduce((s, it) => s + Number(it.qty || 1), 0);
          const qB = b.items.reduce((s, it) => s + Number(it.qty || 1), 0);
          return (qA - qB) * dir;
        }
        case 'updated': {
          const uA = new Date(a.updatedAt || a.createdAt || a.date || 0).getTime() || a.id;
          const uB = new Date(b.updatedAt || b.createdAt || b.date || 0).getTime() || b.id;
          return (uA - uB) * dir;
        }
        case 'customer':
          return (a.customer || '').localeCompare(b.customer || '') * dir;
        case 'rating': {
          const rA = getCustomerStats(a).rate;
          const rB = getCustomerStats(b).rate;
          return (rA - rB) * dir;
        }
        case 'date':
        default: {
          const tA = new Date(a.createdAt || a.date || 0).getTime() || a.id;
          const tB = new Date(b.createdAt || b.date || 0).getTime() || b.id;
          return (tA - tB) * dir;
        }
      }
    });
  }, [baseScopedOrders, statusFilter, websiteMode, sortField, sortDirection, customerOrderStats]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = filteredOrders.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    debouncedSearch,
    statusFilter,
    orderTypeFilter,
    deliveryChannelNav,
    appliedFilters,
    sortField,
    sortDirection,
    pageSize,
  ]);

  const activeFilterCount = useMemo(
    () => countActiveOmsFilters(appliedFilters),
    [appliedFilters]
  );

  const selectedOrdersList = useMemo(
    () => activeOrders.filter((o) => selectedIds.includes(o.id)),
    [activeOrders, selectedIds]
  );

  const openBulkActionsPopover = () => {
    const anchor = actionsBtnRef.current;
    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        setPopoverPos(computeAnchoredPopupPosition(rect, 360, 560, 'left'));
      } else {
        setPopoverPos({
          top: 72,
          left: Math.max(12, Math.min(rect.left, window.innerWidth - 372)),
          maxHeight: Math.min(560, window.innerHeight - 96),
        });
      }
    } else {
      setPopoverPos({
        top: 72,
        left: 24,
        maxHeight: Math.min(560, window.innerHeight - 96),
      });
    }
    setRowMenuOrder(null);
    setActivePopover('bulk');
  };

  // Handlers
  const toggleSelect = (id: number) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((item) => item !== id)
      : [...selectedIds, id];
    setSelectedIds(next);
    if (next.length > 0) {
      openBulkActionsPopover();
    } else if (activePopover === 'bulk') {
      setActivePopover(null);
    }
  };

  const selectAllFiltered = () => {
    if (selectedIds.length === filteredOrders.length && filteredOrders.length > 0) {
      setSelectedIds([]);
      if (activePopover === 'bulk') {
        setActivePopover(null);
      }
    } else {
      const allIds = filteredOrders.map((o) => o.id);
      setSelectedIds(allIds);
      if (allIds.length > 0) {
        openBulkActionsPopover();
      }
    }
  };

  const handleResetAll = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('All');
    setDeliveryChannelNav('All');
    setAppliedFilters(INITIAL_OMS_FILTERS);
    setSelectedIds([]);
    if (activePopover === 'bulk') setActivePopover(null);
  };

  const handlePrintOrder = (order: Order, format: string = 'sticker80mm') => {
    sounds.playBeep();
    const updated: Order = { ...order, isPrinted: true };
    if (onUpdateOrder) onUpdateOrder(updated);
    onOpenInvoice(updated, format);
  };

  const handleBulkPrintFormat = (format: 'a4invoice' | 'sticker80mm' | 'packingSlip') => {
    setActivePopover(null);
    if (selectedOrdersList.length === 0) {
      toastManager.info(
        isBn ? 'প্রিন্ট করতে অর্ডার সিলেক্ট করুন' : 'Select at least one order first.'
      );
      return;
    }
    sounds.playBeep();
    const updatedTargets = selectedOrdersList.map((t) => ({ ...t, isPrinted: true }));
    if (onUpdateOrder) updatedTargets.forEach((u) => onUpdateOrder(u));
    onOpenInvoice(updatedTargets[0], format, updatedTargets);
  };

  const handleDispatchToConnectedCourier = async (order: Order, courierName: string) => {
    if (order.isUploadedToCourier || order.courierConsignmentId || order.courierTrackingCode) {
      toastManager.warning(
        `Order #${order.orderNumber || order.id} is already assigned to ${order.courierService || 'courier'}.`
      );
      return;
    }

    if (!isDemoModeActive()) {
      const providerId = inferProviderId(courierName);
      const res = await courierService.createShipmentForOrder(
        order,
        providerId,
        { courierName },
        userName || 'Admin'
      );
      if (!res.success || !res.shipment) {
        toastManager.error(res.message);
        return;
      }
      sounds.playBeep();
      const updatedOrder: Order = res.order
        ? res.order
        : {
            ...order,
            deliveryMethod: 'Courier',
            courierService: res.shipment.courierName,
            courierTrackingCode: res.shipment.trackingCode,
            courierConsignmentId: res.shipment.consignmentId,
            courierStatus: 'Sent to Courier',
            isUploadedToCourier: true,
            courierSentAt: res.shipment.createdAt,
            status: 'Shipped',
            previousStatus: order.status,
          };
      if (onUpdateOrder) {
        onUpdateOrder({ ...updatedOrder, _syncedOnServer: true } as Order);
      } else {
        onUpdateStatus(order.id, 'Shipped');
      }
      toastManager.success(res.message);
      return;
    }

    const prefix = courierName.toLowerCase().includes('pathao')
      ? 'PTH'
      : courierName.toLowerCase().includes('redx')
      ? 'RDX'
      : 'ST';
    const trackingCode = `${prefix}-${order.id}-${Math.floor(1000 + Math.random() * 9000)}`;
    const consignmentId = `CN-${Math.floor(100000 + Math.random() * 900000)}`;

    const updatedOrder: Order = {
      ...order,
      deliveryMethod: 'Courier',
      courierService: courierName,
      courierTrackingCode: trackingCode,
      courierConsignmentId: consignmentId,
      courierStatus: 'Sent to Courier',
      isUploadedToCourier: true,
      courierSentAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
      status: 'Shipped',
      previousStatus: order.status,
    };

    sounds.playBeep();
    if (onUpdateOrder) {
      onUpdateOrder(updatedOrder);
    } else {
      onUpdateStatus(order.id, 'Shipped');
    }
  };

  const requestStatusTransition = (order: Order, nextStatus: OrderStatus) => {
    const check = validateOrderTransition(
      order.status,
      nextStatus,
      userRole,
      staffGrantedPermissions
    );
    if (check.requiresReason) {
      setOverrideReasonInput('');
      setOverrideModal({
        orderIds: [order.id],
        fromStatus: normalizeOrderStatus(order.status),
        toStatus: nextStatus,
        isBulk: false,
      });
      return;
    }
    if (!check.valid) {
      toastManager.error(check.message);
      return;
    }
    if (nextStatus === 'Delivered') sounds.playCashRegister();
    else sounds.playBeep();
    onUpdateStatus(order.id, nextStatus);
  };

  const handleBulkStatusChange = (targetStatus: OrderStatus) => {
    const selected = activeOrders.filter((o) => selectedIds.includes(o.id));
    if (selected.length === 0) return;

    const validIds: number[] = [];
    const overrideIds: number[] = [];
    let blockedCount = 0;

    selected.forEach((o) => {
      const check = validateOrderTransition(
        o.status,
        targetStatus,
        userRole,
        staffGrantedPermissions
      );
      if (check.valid) validIds.push(o.id);
      else if (check.requiresReason) overrideIds.push(o.id);
      else blockedCount++;
    });

    if (validIds.length === 0 && overrideIds.length === 0) {
      toastManager.error(
        `No selected orders can transition to "${targetStatus}" under current workflow rules.`
      );
      return;
    }

    if (overrideIds.length > 0) {
      setOverrideReasonInput('');
      setOverrideModal({
        orderIds: [...validIds, ...overrideIds],
        fromStatus: `${selected.length} selected`,
        toStatus: targetStatus,
        isBulk: true,
      });
      setActivePopover(null);
      return;
    }

    if (targetStatus === 'Delivered') sounds.playCashRegister();
    else sounds.playBeep();

    validIds.forEach((id) => onUpdateStatus(id, targetStatus));
    if (blockedCount > 0) {
      toastManager.warning(
        `Updated ${validIds.length} order(s) to ${targetStatus}. ${blockedCount} order(s) skipped by workflow rules.`
      );
    }
    setSelectedIds([]);
    setActivePopover(null);
  };

  const handleRefreshCourierStatus = async () => {
    if (selectedOrdersList.length === 0) return;
    setIsRefreshingCourierStatus(true);
    try {
      const res = await refreshOrdersCourierStatusOnServer(selectedOrdersList.map((o) => o.id));
      if (!res.ok) {
        toastManager.warning(
          res.error ||
            'Live courier refresh requires an authenticated server session and configured courier API endpoints.'
        );
        return;
      }
      const results = res.results || [];
      results.forEach((item) => {
        if (item.outcome === 'updated' && item.order && onUpdateOrder) {
          onUpdateOrder(item.order);
        }
      });
      const upd = res.updatedCount ?? 0;
      const skip = res.skippedCount ?? 0;
      const err = res.errorCount ?? 0;
      if (upd > 0) {
        sounds.playBeep();
        toastManager.success(`Refreshed live courier status for ${upd} order(s).`);
      } else {
        const firstReason = results.find((r) => r.reason)?.reason;
        toastManager.info(
          firstReason ||
            `Checked ${results.length} order(s): ${skip} skipped, ${err} API unreachable.`
        );
      }
    } finally {
      setIsRefreshingCourierStatus(false);
    }
  };

  const handleBulkChangeDeliveryMethod = (payload: {
    deliveryMethod: DeliveryMethod;
    courierService?: string;
    warehouseId?: number | string;
    warehouseName?: string;
  }) => {
    if (!onUpdateOrder) {
      toastManager.error('Order update handler not connected.');
      return;
    }
    sounds.playBeep();
    selectedOrdersList.forEach((ord) => {
      onUpdateOrder({
        ...ord,
        deliveryMethod: payload.deliveryMethod,
        courierService: payload.courierService ?? ord.courierService,
        warehouseId: payload.warehouseId ?? ord.warehouseId,
        warehouseName: payload.warehouseName ?? ord.warehouseName,
        updatedAt: new Date().toISOString(),
      });
    });
    toastManager.success(
      `Updated delivery method (${payload.deliveryMethod}) for ${selectedOrdersList.length} order(s).`
    );
    setSelectedIds([]);
  };

  const handleCreateLinkedTask = async (payload: {
    order: Order;
    title: string;
    description: string;
    assignedTo: string;
    priority: 'High' | 'Medium' | 'Low';
    deadline: string;
  }) => {
    const newTask = {
      id: `TSK-${Date.now().toString().slice(-6)}`,
      title: payload.title,
      description: payload.description,
      assignedTo: payload.assignedTo,
      priority: payload.priority,
      deadline: payload.deadline,
      status: 'Todo' as const,
      orderId: payload.order.id,
      orderNumber: payload.order.orderNumber || `#${payload.order.id}`,
      createdBy: userName,
      createdAt: new Date().toISOString(),
    };

    try {
      const existingRaw = localStorage.getItem('alvina_operational_tasks_v1');
      const existingList = existingRaw ? JSON.parse(existingRaw) : [];
      localStorage.setItem(
        'alvina_operational_tasks_v1',
        JSON.stringify([newTask, ...(Array.isArray(existingList) ? existingList : [])])
      );
    } catch {}

    await saveOperationalTaskOnServer(newTask);
    if (onUpdateOrder) {
      onUpdateOrder({
        ...payload.order,
        auditTrail: [
          {
            timestamp: new Date().toISOString(),
            action: `Task Created (${newTask.id}) -> ${payload.assignedTo}: ${payload.title}`,
            user: userName,
          },
          ...(payload.order.auditTrail || []),
        ],
      });
    }
    sounds.playBeep();
    toastManager.success(`Task ${newTask.id} created & assigned to ${payload.assignedTo}.`);
  };

  const handleSaveOrderNoteAndTags = (
    order: Order,
    nextNote: string,
    nextCustomTags: string[]
  ) => {
    if (!onUpdateOrder) return;
    sounds.playBeep();
    onUpdateOrder({
      ...order,
      note: nextNote,
      customTags: nextCustomTags,
      updatedAt: new Date().toISOString(),
      auditTrail: [
        {
          timestamp: new Date().toISOString(),
          action: 'Updated internal order note & custom tags',
          user: userName,
        },
        ...(order.auditTrail || []),
      ],
    });
    toastManager.success(`Saved note for Order #${order.orderNumber || order.id}.`);
  };

  const exportOrderAsImage = (order: Order) => {
    sounds.playBeep();
    const canvas = document.createElement('canvas');
    canvas.width = 650;
    canvas.height = 700;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#0F2342';
    ctx.fillRect(0, 0, canvas.width, 95);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('ALVINA', 30, 45);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '13px sans-serif';
    ctx.fillText('Official Customer Receipt Memo', 30, 72);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`ORDER #${order.orderNumber || order.id}`, 450, 48);

    ctx.fillStyle = '#0B0F17';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`Date: ${new Date(order.date).toLocaleDateString()}`, 30, 130);
    ctx.fillText(`Customer: ${order.customer}`, 30, 160);
    ctx.fillText(`Phone: ${order.phone}`, 30, 190);
    ctx.fillText(`Address: ${order.address}`, 30, 220);
    ctx.fillText(`Courier: ${order.courierService || config.defaultCourier}`, 30, 250);

    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(30, 275);
    ctx.lineTo(620, 275);
    ctx.stroke();

    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Items Ordered:', 30, 310);

    let y = 340;
    order.items.forEach((item) => {
      ctx.font = '14px sans-serif';
      ctx.fillText(
        `• ${item.name} ${item.size ? `(Size: ${item.size})` : ''} x${item.qty}`,
        40,
        y
      );
      ctx.fillText(`৳${item.price * item.qty}`, 520, y);
      y += 30;
    });

    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(30, y + 10);
    ctx.lineTo(620, y + 10);
    ctx.stroke();

    y += 45;
    ctx.font = '14px sans-serif';
    ctx.fillText(`Subtotal: ৳${order.subtotal}`, 430, y);
    y += 25;
    ctx.fillText(`Delivery Charge: ৳${order.charge}`, 430, y);
    y += 25;
    ctx.fillText(`Total: ৳${order.total}`, 430, y);
    y += 35;

    ctx.fillStyle = '#0F2342';
    ctx.fillRect(400, y - 24, 210, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`Due COD: ৳${order.due}`, 420, y + 2);

    const link = document.createElement('a');
    link.download = `Alvina_Order_${order.id}.jpg`;
    link.href = canvas.toDataURL('image/jpeg', 0.95);
    link.click();
  };

  const duplicateClusters = useMemo(
    () => detectDuplicateOrders(activeOrders),
    [activeOrders]
  );

  const hasAnyResettableFilter =
    Boolean(debouncedSearch.trim()) ||
    statusFilter !== 'All' ||
    deliveryChannelNav !== 'All' ||
    activeFilterCount > 0;

  const visibleTableColumns = useMemo(
    () =>
      OMS_TABLE_COLUMNS.filter(
        (c) => !(websiteMode && c.hideInWebsite) && visibleColumns[c.key]
      ),
    [websiteMode, visibleColumns]
  );

  return (
    <div className="space-y-2.5 text-[var(--admin-text)]">
      {/* Top Header + Workflow Navigation Card (Compact density matching reference) */}
      <div className="p-2.5 sm:p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
        {/* Title Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm sm:text-base font-bold text-[var(--admin-text)] tracking-tight">
              {websiteMode
                ? isBn
                  ? 'ওয়েবসাইট অর্ডারসমূহ'
                  : 'Website Orders'
                : isBn
                ? 'অর্ডার ম্যানেজমেন্ট'
                : 'Order Management'}
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border border-[var(--admin-border)]">
              {filteredOrders.length}
            </span>
            {selectedIds.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums bg-[#FCE7F3] text-[#831843] border border-[#F9A8D4]">
                {selectedIds.length} selected
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {hasAnyResettableFilter && (
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-rose-500 hover:bg-[#FDF2F8] cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isBn ? 'রিসেট' : 'Reset'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                sounds.playBeep();
                onNewOrder();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FBCFE8] hover:bg-[#F9A8D4] text-[#831843] border border-[#F472B6] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'নতুন অর্ডার' : 'New Order'}</span>
            </button>
          </div>
        </div>

        {/* Section 3: Order Status Navigation in ONE Serial Row */}
        {websiteMode ? (
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {WEBSITE_PIPELINE_STATUSES.map((st) => {
              const count = baseScopedOrders.filter((o) =>
                matchesPipelineStatus(o, st, true)
              ).length;
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3] dark:border-[#F472B6]'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-soft-text)] border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#9D174D]'
                  }`}
                >
                  <span>{st}</span>
                  <span
                    className={`px-1.5 py-0 rounded-full text-[10px] font-mono tabular-nums ${
                      active
                        ? 'bg-white/75 text-[#831843] dark:bg-white/15 dark:text-white'
                        : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {ALL_WORKFLOW_TABS.map((st) => {
              const count = baseScopedOrders.filter((o) =>
                matchesPipelineStatus(o, st, false)
              ).length;
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3] dark:border-[#F472B6]'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-soft-text)] border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#9D174D]'
                  }`}
                >
                  <span>{st}</span>
                  <span
                    className={`px-1.5 py-0 rounded-full text-[10px] font-mono tabular-nums ${
                      active
                        ? 'bg-white/75 text-[#831843] dark:bg-white/15 dark:text-white'
                        : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Section 4: Channel Filter Bar (Connected Couriers, Visible Personal Riders, Existing Walk-in / Showroom Sources) */}
        <div className="pt-2 border-t border-[var(--admin-border)]">
          <div className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDeliveryChannelNav('All')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                deliveryChannelNav === 'All'
                  ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                  : 'bg-[var(--admin-surface)] text-[var(--admin-soft-text)] border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#9D174D]'
              }`}
            >
              <span>All</span>
              <span className="text-[10px] font-mono tabular-nums opacity-80">
                ({activeOrders.length})
              </span>
            </button>

            {connectedCouriers.map((courier) => {
              const navKey = `courier:${courier.name}`;
              const cnt = activeOrders.filter((o) =>
                matchesDeliveryChannelNav(o, navKey)
              ).length;
              const active = deliveryChannelNav === navKey;
              return (
                <button
                  key={courier.id}
                  type="button"
                  onClick={() => setDeliveryChannelNav(active ? 'All' : navKey)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                    active
                      ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-soft-text)] border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#9D174D]'
                  }`}
                >
                  <span>{courier.name}</span>
                  <span className="text-[10px] font-mono tabular-nums opacity-80">({cnt})</span>
                </button>
              );
            })}

            {visibleAllOrderRiders.map((rider) => {
              const navKey = `rider:${rider.id}`;
              const cnt = activeOrders.filter((o) =>
                matchesDeliveryChannelNav(o, navKey)
              ).length;
              const active = deliveryChannelNav === navKey;
              return (
                <button
                  key={rider.id}
                  type="button"
                  onClick={() => setDeliveryChannelNav(active ? 'All' : navKey)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                    active
                      ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-soft-text)] border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#9D174D]'
                  }`}
                >
                  <span>{rider.name}</span>
                  <span className="text-[10px] font-mono tabular-nums opacity-80">({cnt})</span>
                </button>
              );
            })}

            {walkInOrdersCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  setDeliveryChannelNav(
                    deliveryChannelNav === 'source:walkin' ? 'All' : 'source:walkin'
                  )
                }
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                  deliveryChannelNav === 'source:walkin'
                    ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                    : 'bg-[var(--admin-surface)] text-[var(--admin-soft-text)] border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#9D174D]'
                }`}
              >
                <span>{isBn ? 'ওয়াক-ইন' : 'Walk-in'}</span>
                <span className="text-[10px] font-mono tabular-nums opacity-80">
                  ({walkInOrdersCount})
                </span>
              </button>
            )}

            {showroomOrdersCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  setDeliveryChannelNav(
                    deliveryChannelNav === 'source:showroom' ? 'All' : 'source:showroom'
                  )
                }
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                  deliveryChannelNav === 'source:showroom'
                    ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                    : 'bg-[var(--admin-surface)] text-[var(--admin-soft-text)] border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#9D174D]'
                }`}
              >
                <span>{isBn ? 'শোরুম' : 'Showroom'}</span>
                <span className="text-[10px] font-mono tabular-nums opacity-80">
                  ({showroomOrdersCount})
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Section 5: Main Toolbar */}
        <div className="pt-2 border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
          {/* Left Group: Search Orders + Filters + Sort By + Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Search Orders (debounced) */}
            <div className="relative w-52 sm:w-64">
              <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  isBn
                    ? 'আইডি, ফোন, গ্রাহক, SKU খুঁজুন...'
                    : 'Filter orders...'
                }
                className="w-full pl-8 pr-6 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setDebouncedSearch('');
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Filters Popover Trigger */}
            <button
              ref={filterBtnRef}
              data-oms-trigger="filter"
              type="button"
              onClick={() =>
                toggleAnchoredPopover('filter', filterBtnRef.current, 372, 560, 'left')
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activePopover === 'filter' || activeFilterCount > 0
                  ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)] hover:bg-[#FDF2F8]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isBn ? 'ফিল্টার' : 'Filters'}</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0 rounded-full text-[10px] font-mono tabular-nums bg-white/75 text-[#831843]">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Sort By Popover Trigger */}
            <button
              ref={sortBtnRef}
              data-oms-trigger="sort"
              type="button"
              onClick={() =>
                toggleAnchoredPopover('sort', sortBtnRef.current, 240, 360, 'left')
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activePopover === 'sort'
                  ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)] hover:bg-[#FDF2F8]'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>
                Sort: {SORT_FIELD_OPTIONS.find((s) => s.id === sortField)?.label} (
                {sortDirection.toUpperCase()})
              </span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {/* Actions (Bulk Actions Popover Trigger) */}
            <button
              ref={actionsBtnRef}
              data-oms-trigger="bulk"
              type="button"
              onClick={() =>
                toggleAnchoredPopover('bulk', actionsBtnRef.current, 360, 560, 'left')
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activePopover === 'bulk' || selectedIds.length > 0
                  ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)] hover:bg-[#FDF2F8]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isBn ? 'অ্যাকশন' : 'Actions'}</span>
              {selectedIds.length > 0 && (
                <span className="px-1.5 py-0 rounded-full text-[10px] font-mono tabular-nums bg-white/75 text-[#831843]">
                  {selectedIds.length}
                </span>
              )}
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>
          </div>

          {/* Right Group: View (Table / Cards) + Table Settings */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  viewMode === 'table'
                    ? 'bg-[#FBCFE8] text-[#831843] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>Table</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  viewMode === 'cards'
                    ? 'bg-[#FBCFE8] text-[#831843] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cards</span>
              </button>
            </div>

            <button
              ref={tableSettingsBtnRef}
              data-oms-trigger="table-settings"
              type="button"
              onClick={() =>
                toggleAnchoredPopover(
                  'table-settings',
                  tableSettingsBtnRef.current,
                  276,
                  460,
                  'right'
                )
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activePopover === 'table-settings'
                  ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)] hover:bg-[#FDF2F8]'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>View</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Orders Container (Table or Cards) */}
      <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
        {viewMode === 'cards' ? (
          <div className="p-4">
            {paginatedOrders.length === 0 ? (
              <div className="py-12 text-center text-[var(--admin-text-muted)] text-xs">
                {isBn
                  ? 'কোনো অর্ডার পাওয়া যায়নি।'
                  : 'No orders match the current criteria. Try adjusting Filters or click "New Order".'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {paginatedOrders.map((o, idx) => {
                  const isSelected = selectedIds.includes(o.id);
                  const dateStr = new Date(o.date).toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });
                  const stats = getCustomerStats(o);
                  const totalQty = o.items.reduce((s, it) => s + Number(it.qty || 1), 0);
                  const entryUser = o.enteredBy || config.user || 'Admin';
                  const normalizedSt = normalizeOrderStatus(o.status);
                  const permittedSt = getPermittedNextStatuses(o.status, userRole, {
                    hasPersonalDeliveryMan: Boolean(o.deliveryManId),
                    grantedPermissions: staffGrantedPermissions,
                  });

                  return (
                    <div
                      key={`card-${o.id}-${idx}`}
                      className={`p-4 rounded-2xl border transition-colors space-y-3 text-xs ${
                        isSelected
                          ? 'bg-[var(--admin-soft-bg)] border-[var(--admin-text)]'
                          : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            data-oms-trigger="checkbox"
                            onClick={() => toggleSelect(o.id)}
                            className="text-[var(--admin-text)] hover:opacity-80 cursor-pointer"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-[var(--admin-text)]" />
                            ) : (
                              <Square className="w-4 h-4 text-[var(--admin-text-muted)]" />
                            )}
                          </button>
                          <div>
                            <div className="font-mono font-bold text-sm text-[var(--admin-text)] tabular-nums">
                              #{o.orderNumber || o.id}
                            </div>
                            <div className="text-[11px] text-[var(--admin-text-muted)] tabular-nums">{dateStr}</div>
                          </div>
                        </div>

                        {websiteMode ? (
                          <select
                            value={o.status}
                            onChange={(e) => {
                              sounds.playBeep();
                              onUpdateStatus(o.id, e.target.value as OrderStatus);
                            }}
                            className={`text-[11px] px-2.5 py-1 rounded-full border outline-none font-semibold cursor-pointer ${getOrderStatusBadgeClass(
                              o.status
                            )}`}
                          >
                            {!WEBSITE_ORDER_STATUSES.includes(o.status) && (
                              <option value={o.status}>{o.status}</option>
                            )}
                            {WEBSITE_ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <select
                            value={normalizedSt}
                            onChange={(e) =>
                              requestStatusTransition(o, e.target.value as OrderStatus)
                            }
                            className={`text-[11px] px-2.5 py-1 rounded-full border outline-none font-semibold cursor-pointer ${getOrderStatusBadgeClass(
                              normalizedSt
                            )}`}
                          >
                            {permittedSt.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedCustomerPhone(o.phone)}
                            className="font-bold text-[var(--admin-text)] hover:underline text-left cursor-pointer"
                          >
                            {o.customer}
                          </button>
                          <span className="text-[10px] font-mono tabular-nums text-[var(--admin-text-muted)]">
                            {stats.total > 1 ? `Repeat ${stats.total}x` : '1st Order'} ({stats.rate}
                            %)
                          </span>
                        </div>
                        <div className="font-mono text-[11px] text-[var(--admin-soft-text)]">{o.phone}</div>
                        <div className="text-[11px] text-[var(--admin-text-muted)] truncate">{o.address}</div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px] text-[var(--admin-text-muted)]">
                          <span className="font-semibold text-[var(--admin-text)]">
                            {o.courierService || o.deliveryMethod || 'Unassigned'}
                          </span>
                          {!websiteMode && o.source && <span>· {o.source}</span>}
                          {o.warehouseName && <span>· {o.warehouseName}</span>}
                          {(o.preorderBookingDate || o.expectedDeliveryDate) && (
                            <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                              · Pre-order: {o.preorderBookingDate || o.expectedDeliveryDate}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        {o.items.slice(0, 3).map((item, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between gap-2 text-[11px]"
                          >
                            <span className="text-[var(--admin-soft-text)] truncate">
                              {item.name} ({item.size || 'Std'}) ×{item.qty}
                            </span>
                            <span className="font-mono font-semibold tabular-nums text-[var(--admin-text)]">
                              ৳{item.price * item.qty}
                            </span>
                          </div>
                        ))}
                        {o.items.length > 3 && (
                          <div className="text-[10px] text-[var(--admin-text-muted)]">
                            +{o.items.length - 3} more items
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)] text-[11px]">
                        <div>
                          <span className="font-mono font-bold text-sm tabular-nums text-[var(--admin-text)]">
                            ৳{o.total}
                          </span>
                          <span className="ml-2 text-[var(--admin-text-muted)] tabular-nums">Qty: {totalQty}</span>
                          <span className="ml-2 text-[var(--admin-text-muted)]">· {entryUser}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailOrder(o)}
                            className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] cursor-pointer"
                            title="Order Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintOrder(o, 'sticker80mm')}
                            className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] cursor-pointer"
                            title="Print"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            data-oms-trigger="row-menu"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (activePopover === 'row-menu' && rowMenuOrder?.id === o.id) {
                                setActivePopover(null);
                                setRowMenuOrder(null);
                                return;
                              }
                              const rect = e.currentTarget.getBoundingClientRect();
                              setPopoverPos(
                                computeAnchoredPopupPosition(rect, 256, 480, 'right')
                              );
                              setRowMenuOrder(o);
                              setActivePopover('row-menu');
                            }}
                            className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] cursor-pointer"
                            title="More actions"
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Section 7: Full-Width Compact Order Table matching reference proportions */
          <div className="overflow-x-auto max-h-[72vh] overflow-y-auto">
            <table className="w-full text-left text-[11.5px] border-collapse">
              <thead className="sticky top-0 z-10 bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]">
                <tr className="border-b border-[var(--admin-border)]">
                  <th className="py-2 px-2.5 w-8 sticky left-0 z-20 bg-[var(--admin-surface-alt)]">
                    <button
                      type="button"
                      data-oms-trigger="checkbox"
                      onClick={selectAllFiltered}
                      className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                      title={
                        isBn
                          ? 'ফিল্টারকৃত সব অর্ডার সিলেক্ট করুন'
                          : 'Select all filtered orders'
                      }
                    >
                      {selectedIds.length > 0 && selectedIds.length === filteredOrders.length ? (
                        <CheckSquare className="w-4 h-4 text-[#EC4899]" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  {visibleTableColumns.map((col) => (
                    <th
                      key={col.key}
                      className={`py-2 px-2.5 font-semibold whitespace-nowrap ${
                        col.key === 'actions' ? 'text-right' : ''
                      }`}
                    >
                      {isBn ? col.labelBn : col.label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--admin-border)]">
                {paginatedOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={1 + visibleTableColumns.length}
                      className="py-12 text-center text-[var(--admin-text-muted)]"
                    >
                      {isBn
                        ? 'কোনো অর্ডার পাওয়া যায়নি।'
                        : 'No orders match the current filters. Adjust Filters or click "New Order".'}
                    </td>
                  </tr>
                ) : (
                  paginatedOrders.map((o, idx) => {
                    const isSelected = selectedIds.includes(o.id);
                    const dateStr = new Date(o.date).toLocaleDateString(
                      isBn ? 'bn-BD' : 'en-US',
                      { day: 'numeric', month: 'short', year: 'numeric' }
                    );
                    const invoiceId = o.invoiceNo || `INV-${o.id}`;
                    const consignmentId =
                      o.courierConsignmentId ||
                      (o.courierTrackingCode ? o.courierTrackingCode : 'Pending CN');
                    const isUploaded = Boolean(
                      o.isUploadedToCourier || o.courierConsignmentId || o.courierTrackingCode
                    );
                    const entryUser = o.enteredBy || config.user || 'Admin';
                    const stats = getCustomerStats(o);
                    const isCrossSale =
                      typeof o.isCrossSale === 'boolean'
                        ? o.isCrossSale
                        : o.items.length > 1;

                    const estimatedCost = o.items.reduce(
                      (sum, it) => sum + (it.costPrice || it.price * 0.55),
                      0
                    );
                    const netProfit = Math.max(0, Math.round(o.total - estimatedCost - o.charge - 40));
                    const profitMargin = Math.round((netProfit / (o.total || 1)) * 100);
                    const totalQty = o.items.reduce((s, it) => s + Number(it.qty || 1), 0);

                    const normalized = normalizeOrderStatus(o.status);
                    const permitted = getPermittedNextStatuses(o.status, userRole, {
                      hasPersonalDeliveryMan: Boolean(o.deliveryManId),
                      grantedPermissions: staffGrantedPermissions,
                    });

                    return (
                      <tr
                        key={`order-${o.id}-${idx}`}
                        className={`transition-colors hover:bg-[#FDF2F8] dark:hover:bg-[#F472B6]/10 ${
                          isSelected
                            ? 'bg-[#FDF2F8] dark:bg-[#F472B6]/15'
                            : 'bg-[var(--admin-surface)]'
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-2 px-2.5 sticky left-0 z-10 bg-inherit">
                          <button
                            type="button"
                            data-oms-trigger="checkbox"
                            onClick={() => toggleSelect(o.id)}
                            className="text-[var(--admin-text-muted)] hover:text-[#EC4899] cursor-pointer"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-[#EC4899]" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </td>

                        {/* 1. Order ID & Date */}
                        {visibleColumns.orderDate && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <div className="font-mono font-bold text-[var(--admin-text)] text-[12px] tabular-nums">
                              #{o.orderNumber || o.id}
                            </div>
                            <div className="text-[10.5px] text-[var(--admin-text-muted)] mt-0.5 tabular-nums">
                              {dateStr}
                            </div>
                            {(o.preorderBookingDate || o.expectedDeliveryDate) && (
                              <div className="text-[10px] font-mono font-semibold text-amber-600 dark:text-amber-400 mt-0.5 tabular-nums">
                                Pre: {o.preorderBookingDate || o.expectedDeliveryDate}
                              </div>
                            )}
                          </td>
                        )}

                        {/* 2. Invoice */}
                        {visibleColumns.invoice && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handlePrintOrder(o, 'sticker80mm')}
                              className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:border-[#F9A8D4] text-[var(--admin-text)] border border-[var(--admin-border)] transition-colors cursor-pointer"
                              title="Print 80mm Sticker"
                            >
                              {invoiceId}
                            </button>
                          </td>
                        )}

                        {/* 3. Customer & Address */}
                        {visibleColumns.customer && (
                          <td className="py-2 px-2.5 min-w-[180px] max-w-[220px]">
                            <button
                              type="button"
                              onClick={() => setSelectedCustomerPhone(o.phone)}
                              className="font-semibold text-[var(--admin-text)] text-left truncate block transition-colors group cursor-pointer"
                            >
                              <span className="group-hover:underline">{o.customer}</span>
                              <span className="text-[10px] text-[var(--admin-text-muted)] ml-1.5 opacity-80">
                                360°
                              </span>
                            </button>
                            <div
                              onClick={() => setSelectedCustomerPhone(o.phone)}
                              className="font-mono text-[var(--admin-soft-text)] flex items-center gap-1 mt-0.5 text-[11px] cursor-pointer hover:underline tabular-nums"
                            >
                              <Phone className="w-3 h-3 text-[var(--admin-text-muted)] shrink-0" />
                              <span>{o.phone}</span>
                            </div>
                            <div
                              className="text-[10.5px] text-[var(--admin-text-muted)] truncate mt-0.5"
                              title={o.address}
                            >
                              {o.address}
                            </div>
                          </td>
                        )}

                        {/* 4. Repeat Order (live customer order count) */}
                        {visibleColumns.repeatOrder && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedCustomerPhone(o.phone)}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tabular-nums border cursor-pointer ${
                                stats.total > 1
                                  ? 'bg-[var(--admin-info-bg)] text-[var(--admin-info-text)] border-[var(--admin-border)]'
                                  : 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border-[var(--admin-border)]'
                              }`}
                            >
                              {stats.total > 1 ? `Repeat (${stats.total}x)` : '1st Order'}
                            </button>
                            <div className="text-[10px] text-[var(--admin-text-muted)] font-mono tabular-nums mt-0.5">
                              {stats.rate}% delivered
                            </div>
                          </td>
                        )}

                        {/* 5. Note */}
                        {visibleColumns.note && (
                          <td className="py-2 px-2.5 max-w-[160px]">
                            <button
                              type="button"
                              onClick={() => setNoteModalOrder(o)}
                              className="text-left w-full group cursor-pointer"
                              title={o.note || 'Add internal order note'}
                            >
                              {o.note ? (
                                <span className="text-[11px] text-[var(--admin-text)] line-clamp-2 group-hover:underline">
                                  {o.note}
                                </span>
                              ) : (
                                <span className="text-[10.5px] text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text)]">
                                  + Add note
                                </span>
                              )}
                            </button>
                          </td>
                        )}

                        {/* 6. Product Thumbnails */}
                        {visibleColumns.product && (
                          <td className="py-2 px-2.5 min-w-[175px] max-w-[215px]">
                            <div className="space-y-1">
                              {o.items.map((item, i) => {
                                const matchedProd = products.find(
                                  (p) => p.id === item.productId || p.name === item.name
                                );
                                const imgUrl = item.image || matchedProd?.image || '';
                                return (
                                  <div
                                    key={i}
                                    className="flex items-center gap-2 text-[var(--admin-text)] leading-tight"
                                  >
                                    {imgUrl ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewImage({ url: imgUrl, title: item.name })
                                        }
                                        className="w-6.5 h-6.5 rounded-lg overflow-hidden border border-[var(--admin-border)] shrink-0 cursor-pointer"
                                        title="View product photo"
                                      >
                                        <img
                                          src={imgUrl}
                                          alt={item.name}
                                          className="w-full h-full object-cover"
                                        />
                                      </button>
                                    ) : (
                                      <div className="w-6.5 h-6.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shrink-0 flex items-center justify-center text-[9px] font-bold text-[var(--admin-text)]">
                                        ALV
                                      </div>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        imgUrl
                                          ? setPreviewImage({ url: imgUrl, title: item.name })
                                          : setDetailOrder(o)
                                      }
                                      className="font-medium text-[var(--admin-text)] hover:underline truncate text-left cursor-pointer text-[11.5px]"
                                      title={item.name}
                                    >
                                      {item.name}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        )}

                        {/* 7. Size & Qty */}
                        {visibleColumns.sizeQty && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <div className="space-y-0.5 font-mono tabular-nums">
                              {o.items.map((item, i) => (
                                <div key={i} className="text-[11px] text-[var(--admin-text)]">
                                  <span>{item.size || 'Std'}</span>
                                  <span className="font-bold ml-1">×{item.qty}</span>
                                </div>
                              ))}
                              {o.items.length > 1 && (
                                <div className="text-[10px] text-[var(--admin-text-muted)]">Total: {totalQty}</div>
                              )}
                            </div>
                          </td>
                        )}

                        {/* 8. Tags */}
                        {visibleColumns.tags && (
                          <td className="py-2 px-2.5 max-w-[130px]">
                            <div className="flex flex-wrap gap-1">
                              {(o.tags || []).length > 0 ? (
                                (o.tags || []).slice(0, 3).map((tg) => (
                                  <span
                                    key={tg}
                                    className="px-1.5 py-0.5 rounded bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border border-[var(--admin-border)] text-[10px] font-semibold"
                                  >
                                    {tg}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[var(--admin-text-muted)]">—</span>
                              )}
                            </div>
                          </td>
                        )}

                        {/* 9. Custom Tags */}
                        {visibleColumns.customTags && (
                          <td className="py-2 px-2.5 max-w-[130px]">
                            <div className="flex flex-wrap gap-1">
                              {(o.customTags || []).length > 0 ? (
                                (o.customTags || []).slice(0, 3).map((tg) => (
                                  <span
                                    key={tg}
                                    className="px-1.5 py-0.5 rounded bg-[var(--admin-info-bg)] text-[var(--admin-info-text)] border border-[var(--admin-border)] text-[10px] font-semibold"
                                  >
                                    {tg}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[var(--admin-text-muted)]">—</span>
                              )}
                            </div>
                          </td>
                        )}

                        {/* 10. Status Tags */}
                        {visibleColumns.statusTags && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <div className="flex flex-wrap items-center gap-1">
                              {o.customerFraud && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] border border-[var(--admin-border)]">
                                  <ShieldAlert className="w-2.5 h-2.5" />
                                  Cust Risk
                                </span>
                              )}
                              {o.courierFraud && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[var(--admin-warning-bg)] text-[var(--admin-warning-text)] border border-[var(--admin-border)]">
                                  <AlertTriangle className="w-2.5 h-2.5" />
                                  Courier Risk
                                </span>
                              )}
                              {(o.statusTags || []).map((st) => (
                                <span
                                  key={st}
                                  className="px-1.5 py-0.5 rounded bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border border-[var(--admin-border)] text-[10px]"
                                >
                                  {st}
                                </span>
                              ))}
                              {!o.customerFraud &&
                                !o.courierFraud &&
                                (!o.statusTags || o.statusTags.length === 0) && (
                                  <span className="text-[var(--admin-text-muted)]">—</span>
                                )}
                            </div>
                          </td>
                        )}

                        {/* 11. Print Status */}
                        {visibleColumns.printStatus && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            {o.isPrinted ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border border-[var(--admin-border)] bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>{isBn ? 'প্রিন্টেড' : 'Printed'}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border border-[var(--admin-border)] bg-[var(--admin-warning-bg)] text-[var(--admin-warning-text)]">
                                <Clock className="w-3 h-3" />
                                <span>{isBn ? 'বাকি' : 'Not Printed'}</span>
                              </span>
                            )}
                          </td>
                        )}

                        {/* 12. Courier & Consignment */}
                        {visibleColumns.courier && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setTrackingOrder(o)}
                              className="font-semibold text-[var(--admin-text)] flex items-center gap-1 hover:underline transition-colors text-left cursor-pointer"
                            >
                              <Truck className="w-3 h-3 text-[var(--admin-text-muted)] shrink-0" />
                              <span>{o.courierService || 'Unassigned'}</span>
                            </button>
                            <div
                              onClick={() => setTrackingOrder(o)}
                              className="text-[10.5px] font-mono text-[var(--admin-text-muted)] mt-0.5 cursor-pointer hover:underline tabular-nums"
                            >
                              {consignmentId}
                            </div>
                          </td>
                        )}

                        {/* 13. Upload Status */}
                        {visibleColumns.uploadStatus && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border border-[var(--admin-border)] ${
                                isUploaded
                                  ? 'bg-[var(--admin-info-bg)] text-[var(--admin-info-text)]'
                                  : 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)]'
                              }`}
                            >
                              {isUploaded ? 'Uploaded' : 'Not Uploaded'}
                            </span>
                            {o.courierStatus && (
                              <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5">
                                {o.courierStatus}
                              </div>
                            )}
                          </td>
                        )}

                        {/* 14. isCrossSale */}
                        {visibleColumns.isCrossSale && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border border-[var(--admin-border)] ${
                                isCrossSale
                                  ? 'bg-[var(--admin-info-bg)] text-[var(--admin-info-text)]'
                                  : 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)]'
                              }`}
                            >
                              {isCrossSale ? 'Cross Sale' : 'Single'}
                            </span>
                          </td>
                        )}

                        {/* 15. Entry User */}
                        {visibleColumns.entryUser && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <div className="flex items-center gap-1 text-[11.5px] text-[var(--admin-text)]">
                              <User className="w-3 h-3 text-[var(--admin-text-muted)] shrink-0" />
                              <span className="font-medium">{entryUser}</span>
                            </div>
                            {o.approvedBy && (
                              <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5">
                                Appr: {o.approvedBy}
                              </div>
                            )}
                          </td>
                        )}

                        {/* 16. Source */}
                        {!websiteMode && visibleColumns.source && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border border-[var(--admin-border)] font-medium text-[10.5px]">
                              {o.source}
                            </span>
                          </td>
                        )}

                        {/* 17. Channel */}
                        {visibleColumns.channel && (
                          <td className="py-2 px-2.5 whitespace-nowrap text-[11px] text-[var(--admin-soft-text)]">
                            {o.channel || o.channelType || o.deliveryMethod || 'Direct'}
                          </td>
                        )}

                        {/* 18. Shipping Note */}
                        {visibleColumns.shippingNote && (
                          <td className="py-2 px-2.5 max-w-[155px] text-[11px] text-[var(--admin-soft-text)]">
                            {o.shippingNote ? (
                              <span className="line-clamp-2" title={o.shippingNote}>
                                {o.shippingNote}
                              </span>
                            ) : (
                              <span className="text-[var(--admin-text-muted)]">—</span>
                            )}
                          </td>
                        )}

                        {/* 19. Attachments */}
                        {visibleColumns.attachments && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            {o.attachmentName || o.referenceLink ? (
                              <div className="flex items-center gap-1.5 text-[11px] text-[var(--admin-text)]">
                                {o.attachmentName && (
                                  <span className="inline-flex items-center gap-1 truncate max-w-[110px]">
                                    <Paperclip className="w-3 h-3 shrink-0" />
                                    {o.attachmentName}
                                  </span>
                                )}
                                {o.referenceLink && (
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                )}
                              </div>
                            ) : (
                              <span className="text-[var(--admin-text-muted)]">—</span>
                            )}
                          </td>
                        )}

                        {/* 20. Shipping & COD */}
                        {visibleColumns.shippingCod && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <div className="font-mono font-bold text-[12.5px] text-[var(--admin-text)] tabular-nums">
                              ৳{Number(o.total || 0).toLocaleString()}
                            </div>
                            <div className="text-[10.5px] font-semibold text-rose-500 font-mono tabular-nums">
                              COD: ৳{Number(o.due || 0).toLocaleString()}
                            </div>
                          </td>
                        )}

                        {/* 21. Net Profit */}
                        {visibleColumns.netProfit && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <div className="font-mono font-bold text-xs text-emerald-500 tabular-nums">
                              +৳{netProfit.toLocaleString()}
                            </div>
                            <div className="text-[10px] text-[var(--admin-text-muted)] font-mono tabular-nums">
                              {profitMargin}%
                            </div>
                          </td>
                        )}

                        {/* 22. Status */}
                        {visibleColumns.status && (
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            {websiteMode ? (
                              <select
                                value={o.status}
                                onChange={(e) => {
                                  sounds.playBeep();
                                  onUpdateStatus(o.id, e.target.value as OrderStatus);
                                }}
                                className={`text-[11px] px-2 py-0.5 rounded-full border outline-none font-semibold cursor-pointer ${getOrderStatusBadgeClass(
                                  o.status
                                )}`}
                              >
                                {!WEBSITE_ORDER_STATUSES.includes(o.status) && (
                                  <option value={o.status}>{o.status}</option>
                                )}
                                {WEBSITE_ORDER_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <select
                                value={normalized}
                                onChange={(e) =>
                                  requestStatusTransition(o, e.target.value as OrderStatus)
                                }
                                className={`text-[11px] px-2 py-0.5 rounded-full border outline-none font-semibold cursor-pointer ${getOrderStatusBadgeClass(
                                  normalized
                                )}`}
                              >
                                {permitted.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            )}
                          </td>
                        )}

                        {/* 23. Actions */}
                        {visibleColumns.actions && (
                          <td className="py-2 px-2.5 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setDetailOrder(o)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:border-[#F9A8D4] text-[var(--admin-text)] border border-[var(--admin-border)] transition-colors cursor-pointer"
                                title="Order Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span className="hidden 2xl:inline">View</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handlePrintOrder(o, 'sticker80mm')}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:border-[#F9A8D4] text-[var(--admin-text)] border border-[var(--admin-border)] transition-colors cursor-pointer"
                                title="Print 80mm Sticker"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span className="hidden 2xl:inline">Print</span>
                              </button>

                              <button
                                type="button"
                                data-oms-trigger="row-menu"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (activePopover === 'row-menu' && rowMenuOrder?.id === o.id) {
                                    setActivePopover(null);
                                    setRowMenuOrder(null);
                                    return;
                                  }
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  setPopoverPos(
                                    computeAnchoredPopupPosition(rect, 256, 480, 'right')
                                  );
                                  setRowMenuOrder(o);
                                  setActivePopover('row-menu');
                                }}
                                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                  activePopover === 'row-menu' && rowMenuOrder?.id === o.id
                                    ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                                    : 'bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:border-[#F9A8D4] text-[var(--admin-text)] border-[var(--admin-border)]'
                                }`}
                                title="Row Actions"
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls (10, 30, 50, 80, 120) */}
        {filteredOrders.length > 0 && (
          <div className="px-3 py-2 bg-[var(--admin-surface-alt)] border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--admin-text-muted)]">
            <div className="flex items-center gap-2">
              <span className="tabular-nums">
                {isBn
                  ? `মোট ${filteredOrders.length}টির মধ্যে ${(safePage - 1) * pageSize + 1}–${Math.min(
                      safePage * pageSize,
                      filteredOrders.length
                    )} প্রদর্শিত`
                  : `Showing ${(safePage - 1) * pageSize + 1}–${Math.min(
                      safePage * pageSize,
                      filteredOrders.length
                    )} of ${filteredOrders.length} orders`}
              </span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] px-2 py-0.5 text-[11px] outline-none cursor-pointer"
              >
                <option value={10}>10 / page</option>
                <option value={30}>30 / page</option>
                <option value={50}>50 / page</option>
                <option value={80}>80 / page</option>
                <option value={120}>120 / page</option>
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] disabled:opacity-40 cursor-pointer flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>
              <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono font-bold tabular-nums">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] disabled:opacity-40 cursor-pointer flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Anchored Popover 1: Filters */}
      <OrderFilterPopover
        isOpen={activePopover === 'filter'}
        position={popoverPos}
        appliedFilters={appliedFilters}
        stores={stores}
        couriers={couriers}
        warehouses={warehouses}
        employeeOptions={employeeOptions}
        sourceOptions={sourceOptions}
        channelOptions={channelOptions}
        tagOptions={tagOptions}
        customTagOptions={customTagOptions}
        deliveryMethods={dynamicDeliveryMethods}
        websiteMode={websiteMode}
        isBn={isBn}
        onApply={(next) => setAppliedFilters(next)}
        onClearAll={() => setAppliedFilters(INITIAL_OMS_FILTERS)}
        onClose={() => setActivePopover(null)}
      />

      {/* Anchored Popover 2: Sort By */}
      {activePopover === 'sort' && popoverPos && (
        <div
          data-oms-popover="sort"
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: popoverPos.top,
            left: popoverPos.left,
            maxHeight: popoverPos.maxHeight,
          }}
          className="z-[72] w-60 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] oms-popover-shadow p-2 space-y-1 text-xs text-[var(--admin-text)]"
        >
          <div className="px-2.5 py-1.5 border-b border-[var(--admin-border)] flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Sort Field
            </span>
            <button
              type="button"
              onClick={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className="px-2 py-0.5 rounded bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border border-[var(--admin-border)] font-mono text-[10px] font-bold cursor-pointer"
            >
              {sortDirection === 'asc' ? 'ASC ↑' : 'DESC ↓'}
            </button>
          </div>
          {SORT_FIELD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setSortField(opt.id);
                setActivePopover(null);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between cursor-pointer ${
                sortField === opt.id
                  ? 'bg-[#0F2342] text-white keep-white font-bold'
                  : 'text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]'
              }`}
            >
              <span>{opt.label}</span>
              {sortField === opt.id && <Check className="w-3.5 h-3.5" />}
            </button>
          ))}
        </div>
      )}

      {/* Anchored Popover 3: Bulk Actions Panel */}
      <BulkActionsPopover
        isOpen={activePopover === 'bulk'}
        position={popoverPos}
        selectedOrders={selectedOrdersList}
        totalFilteredCount={filteredOrders.length}
        userRole={userRole}
        staffGrantedPermissions={staffGrantedPermissions}
        isRefreshingStatus={isRefreshingCourierStatus}
        isBn={isBn}
        onSelectAllFiltered={selectAllFiltered}
        onClearSelection={() => {
          setSelectedIds([]);
          if (activePopover === 'bulk') setActivePopover(null);
        }}
        onPrintFormat={handleBulkPrintFormat}
        onExportCourierSheet={() => {
          setActivePopover(null);
          if (selectedOrdersList.length > 0) {
            onOpenBulkCourier(selectedOrdersList);
          }
        }}
        onBulkStatusUpdate={handleBulkStatusChange}
        onRefreshCourierStatus={handleRefreshCourierStatus}
        onOpenChangeDeliveryMethod={() => {
          setActivePopover(null);
          setIsChangeDeliveryModalOpen(true);
        }}
        onOpenDuplicatesInspector={() => {
          setActivePopover(null);
          setIsDuplicatesModalOpen(true);
        }}
        onClose={() => setActivePopover(null)}
      />

      {/* Anchored Popover 4: Table Settings (Column Visibility) */}
      {activePopover === 'table-settings' && popoverPos && (
        <div
          data-oms-popover="table-settings"
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: popoverPos.top,
            left: popoverPos.left,
            maxHeight: popoverPos.maxHeight,
          }}
          className="z-[72] w-[276px] rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] oms-popover-shadow flex flex-col overflow-hidden text-xs text-[var(--admin-text)]"
        >
          <div className="px-3.5 py-2.5 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Table Columns
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const allTrue = OMS_TABLE_COLUMNS.reduce((acc, c) => {
                    acc[c.key] = true;
                    return acc;
                  }, {} as Record<OmsColumnKey, boolean>);
                  setVisibleColumns(allTrue);
                }}
                className="text-[10px] font-bold text-[var(--admin-text)] hover:underline cursor-pointer"
              >
                Show All
              </button>
              <button
                type="button"
                onClick={() => setVisibleColumns(DEFAULT_OMS_VISIBLE_COLUMNS)}
                className="text-[10px] font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {OMS_TABLE_COLUMNS.filter((c) => !(websiteMode && c.hideInWebsite)).map((col) => {
              const checked = visibleColumns[col.key];
              return (
                <button
                  key={col.key}
                  type="button"
                  onClick={() =>
                    setVisibleColumns((prev) => ({ ...prev, [col.key]: !prev[col.key] }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-[var(--admin-soft-bg)] flex items-center justify-between text-left text-[var(--admin-text)] cursor-pointer"
                >
                  <span className="font-medium">{isBn ? col.labelBn : col.label}</span>
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center border ${
                      checked
                        ? 'bg-[#0F2342] border-[#0F2342] text-white keep-white'
                        : 'border-[var(--admin-border)] bg-[var(--admin-surface-alt)]'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Anchored Popover 5: Individual Order 3-Dot Action Menu */}
      <OrderRowActionMenu
        order={activePopover === 'row-menu' ? rowMenuOrder : null}
        position={popoverPos}
        connectedCouriers={connectedCouriers}
        userRole={userRole}
        staffGrantedPermissions={staffGrantedPermissions}
        canEditDelivered={canEditDelivered}
        canDeleteOrders={canDeleteOrders}
        isBn={isBn}
        onOrderDetails={(ord) => setDetailOrder(ord)}
        onPrintSticker={(ord) => handlePrintOrder(ord, 'sticker80mm')}
        onExportJpg={exportOrderAsImage}
        onEditOrder={onEditOrder}
        onDispatchCourier={handleDispatchToConnectedCourier}
        onOpenCourierSettings={onOpenCourierSettings}
        onSendToPending={(ord) => requestStatusTransition(ord, 'Pending')}
        onCancelOrder={(ord) => setCancelModalOrder(ord)}
        onCreateTask={(ord) => setTaskModalOrder(ord)}
        onAddNote={(ord) => setNoteModalOrder(ord)}
        onOpenWhatsApp={(ord) => setWhatsAppModalOrder(ord)}
        onOpenTimeline={(ord) => setTrackingOrder(ord)}
        onOpenCustomer360={(ord) => setSelectedCustomerPhone(ord.phone)}
        onOpenAuditTrail={(ord) => setAuditOrder(ord)}
        onNavigateToExchange={onNavigateToExchange}
        onDeleteOrder={(ord) => setDeleteConfirmOrder(ord)}
        onClose={() => {
          setActivePopover(null);
          setRowMenuOrder(null);
        }}
      />

      {/* Order Details Modal */}
      {detailOrder && (() => {
        const cleanPhone = detailOrder.phone.replace(/\D/g, '').slice(-10);
        const customerOrderHistory = activeOrders.filter((o) =>
          cleanPhone
            ? o.phone.replace(/\D/g, '').slice(-10) === cleanPhone
            : o.phone === detailOrder.phone
        );
        return (
          <div
            className="alvina-modal-backdrop fixed inset-0 z-[80] flex items-center justify-center p-4"
            onClick={() => setDetailOrder(null)}
          >
            <div
              className="w-full max-w-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl oms-popover-shadow overflow-hidden text-[var(--admin-text)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-black text-[var(--admin-text)] font-mono">
                      Order #{detailOrder.orderNumber || detailOrder.id}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getOrderStatusBadgeClass(
                        detailOrder.status
                      )}`}
                    >
                      {detailOrder.status}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--admin-surface)] text-[var(--admin-soft-text)] border border-[var(--admin-border)]">
                      {detailOrder.source}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border border-[var(--admin-border)] font-mono tabular-nums">
                      Total Orders: {customerOrderHistory.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 font-mono">
                    Date: {detailOrder.date} · Invoice:{' '}
                    {detailOrder.invoiceNo || `INV-${detailOrder.id}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailOrder(null)}
                  className="p-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                    <div className="text-[11px] font-bold text-[var(--admin-text-muted)] uppercase flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5" /> Customer Info
                      </span>
                      <span className="font-mono text-emerald-500">
                        {customerOrderHistory.length}x
                      </span>
                    </div>
                    <div className="font-bold text-[var(--admin-text)] text-sm">{detailOrder.customer}</div>
                    <div className="font-mono text-[var(--admin-soft-text)]">{detailOrder.phone}</div>
                    {detailOrder.email && (
                      <div className="text-[var(--admin-text-muted)]">{detailOrder.email}</div>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                    <div className="text-[11px] font-bold text-[var(--admin-text-muted)] uppercase flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" /> Delivery & Courier
                    </div>
                    <div className="text-[var(--admin-soft-text)] leading-relaxed">{detailOrder.address}</div>
                    <div className="text-[var(--admin-text-muted)]">
                      Courier:{' '}
                      <span className="text-[var(--admin-text)] font-semibold">
                        {detailOrder.courierService || config.defaultCourier}
                      </span>
                    </div>
                    {detailOrder.courierTrackingCode && (
                      <div className="font-mono text-emerald-500">
                        Tracking: {detailOrder.courierTrackingCode}
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
                  <div className="px-3.5 py-2 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" /> Ordered Items (
                    {detailOrder.items.length})
                  </div>
                  <div className="divide-y divide-[var(--admin-border)]">
                    {detailOrder.items.map((item, idx) => {
                      const matchedProd = products.find(
                        (p) => p.id === item.productId || p.name === item.name
                      );
                      const imgUrl = item.image || matchedProd?.image;
                      return (
                        <div
                          key={idx}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5">
                            {imgUrl && (
                              <button
                                type="button"
                                onClick={() => setPreviewImage({ url: imgUrl, title: item.name })}
                                className="w-9 h-9 rounded-lg overflow-hidden border border-[var(--admin-border)] shrink-0 cursor-pointer"
                              >
                                <img
                                  src={imgUrl}
                                  alt={item.name}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            )}
                            <div>
                              <div className="font-semibold text-[var(--admin-text)]">{item.name}</div>
                              <div className="text-[11px] text-[var(--admin-text-muted)]">
                                Size: {item.size || 'Standard'} · Unit: ৳{item.price} · Qty:{' '}
                                {item.qty}
                              </div>
                            </div>
                          </div>
                          <div className="font-mono font-bold text-[var(--admin-text)] tabular-nums">
                            ৳{item.price * item.qty}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">Subtotal</div>
                    <div className="font-mono font-bold text-[var(--admin-text)] tabular-nums">
                      ৳{detailOrder.subtotal}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">Delivery</div>
                    <div className="font-mono font-bold text-[var(--admin-text)] tabular-nums">
                      ৳{detailOrder.charge}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">Discount</div>
                    <div className="font-mono font-bold text-emerald-500 tabular-nums">
                      -৳{detailOrder.discount || 0}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">Total / Due COD</div>
                    <div className="font-mono font-bold text-[var(--admin-text)] tabular-nums">
                      ৳{detailOrder.total} (Due ৳{detailOrder.due})
                    </div>
                  </div>
                </div>

                {detailOrder.note && (
                  <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-soft-text)]">
                    <span className="font-bold text-[var(--admin-text)]">Note: </span>
                    {detailOrder.note}
                  </div>
                )}

                {Array.isArray(detailOrder.statusHistory) && detailOrder.statusHistory.length > 0 && (
                  <div className="rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
                    <div className="px-3.5 py-2 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] font-bold text-[var(--admin-text)]">
                      Status Transition History
                    </div>
                    <div className="divide-y divide-[var(--admin-border)] max-h-36 overflow-y-auto">
                      {detailOrder.statusHistory.map((h) => (
                        <div
                          key={h.id}
                          className="px-3.5 py-2 flex items-center justify-between text-[11px]"
                        >
                          <div>
                            <span className="text-[var(--admin-text-muted)]">{h.fromStatus}</span> &rarr;{' '}
                            <strong className="text-[var(--admin-text)]">{h.toStatus}</strong>
                            {h.note && (
                              <span className="ml-2 text-[10px] italic text-[var(--admin-text-muted)]">
                                ({h.note})
                              </span>
                            )}
                          </div>
                          <div className="text-right text-[var(--admin-text-muted)] font-mono">
                            {h.changedBy} ({h.changedByRole}) ·{' '}
                            {new Date(h.timestamp).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="px-5 py-3.5 bg-[var(--admin-surface-alt)] border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setDetailOrder(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] cursor-pointer"
                >
                  Close
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onEditOrder(detailOrder);
                      setDetailOrder(null);
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--admin-warning-bg)] text-[var(--admin-warning-text)] border border-[var(--admin-border)] cursor-pointer flex items-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Order</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenBulkCourier([detailOrder]);
                      setDetailOrder(null);
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--admin-info-bg)] text-[var(--admin-info-text)] border border-[var(--admin-border)] cursor-pointer flex items-center gap-1.5"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>Courier Sheet</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handlePrintOrder(detailOrder, 'a4invoice');
                      setDetailOrder(null);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0F2342] text-white keep-white cursor-pointer flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Invoice</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Product Photo Lightbox */}
      {previewImage && (
        <div
          className="alvina-modal-backdrop fixed inset-0 z-[85] flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-xl w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-3 space-y-2 oms-popover-shadow"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-[var(--admin-text)] truncate">{previewImage.title}</span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewImage.url}
              alt={previewImage.title}
              className="w-full max-h-[75vh] object-contain rounded-xl bg-black/50"
            />
          </div>
        </div>
      )}

      {/* Mandatory Override Reason Modal */}
      {overrideModal && (
        <div
          className="alvina-modal-backdrop fixed inset-0 z-[84] flex items-center justify-center p-4"
          onClick={() => setOverrideModal(null)}
        >
          <div
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 oms-popover-shadow text-xs text-[var(--admin-text)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                Audit Reason Required for Status Override
              </h3>
              <button
                type="button"
                onClick={() => setOverrideModal(null)}
                className="p-1 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[var(--admin-soft-text)]">
              {overrideModal.isBulk
                ? `Moving ${overrideModal.orderIds.length} selected orders to "${overrideModal.toStatus}". Please record a written audit reason:`
                : `Overriding Order #${overrideModal.orderIds[0]} from "${overrideModal.fromStatus}" to "${overrideModal.toStatus}". A written audit reason is mandatory:`}
            </p>
            <textarea
              rows={3}
              value={overrideReasonInput}
              onChange={(e) => setOverrideReasonInput(e.target.value)}
              placeholder="Enter written justification..."
              className="w-full rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] p-3 text-xs outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOverrideModal(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!overrideReasonInput.trim()}
                onClick={() => {
                  const reason = overrideReasonInput.trim();
                  if (!reason) return;
                  if (overrideModal.toStatus === 'Delivered') sounds.playCashRegister();
                  else sounds.playBeep();
                  overrideModal.orderIds.forEach((id) => {
                    onUpdateStatus(id, overrideModal.toStatus, reason);
                  });
                  if (overrideModal.isBulk) setSelectedIds([]);
                  setOverrideModal(null);
                  setOverrideReasonInput('');
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0F2342] text-white keep-white disabled:opacity-40 cursor-pointer"
              >
                Confirm Override
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmOrder && (
        <div
          className="alvina-modal-backdrop fixed inset-0 z-[84] flex items-center justify-center p-4"
          onClick={() => setDeleteConfirmOrder(null)}
        >
          <div
            className="w-full max-w-sm bg-[var(--admin-surface)] border border-rose-500/40 rounded-2xl p-5 space-y-4 oms-popover-shadow text-xs text-[var(--admin-text)]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[var(--admin-text)]">Confirm Order Deletion</h3>
            <p className="text-[var(--admin-soft-text)]">
              Move Order #{deleteConfirmOrder.orderNumber || deleteConfirmOrder.id} (
              {deleteConfirmOrder.customer}) to Deleted Orders trash?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmOrder(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  sounds.playBeep();
                  onDeleteOrder(deleteConfirmOrder.id);
                  setDeleteConfirmOrder(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white keep-white cursor-pointer"
              >
                Delete Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tools Modals: Change Delivery Method, Duplicates, Cancel w/ Reason, Create Task, Add Note */}
      <ChangeDeliveryMethodModal
        isOpen={isChangeDeliveryModalOpen}
        selectedOrders={selectedOrdersList}
        couriers={couriers}
        warehouses={warehouses}
        onConfirm={handleBulkChangeDeliveryMethod}
        onClose={() => setIsChangeDeliveryModalOpen(false)}
      />

      <DuplicatesInspectorModal
        isOpen={isDuplicatesModalOpen}
        clusters={duplicateClusters}
        onSelectClusterOrders={(ids) => {
          setSelectedIds(ids);
          toastManager.info(`Selected ${ids.length} potential duplicate order(s).`);
        }}
        onInspectOrder={(ord) => setDetailOrder(ord)}
        onClose={() => setIsDuplicatesModalOpen(false)}
      />

      <CancelOrderModal
        order={cancelModalOrder}
        onConfirm={(ord, reason) => {
          sounds.playBeep();
          onUpdateStatus(ord.id, 'Cancelled', reason);
        }}
        onClose={() => setCancelModalOrder(null)}
      />

      <CreateOrderTaskModal
        order={taskModalOrder}
        staff={staff}
        defaultAssignee={userName}
        onConfirm={handleCreateLinkedTask}
        onClose={() => setTaskModalOrder(null)}
      />

      <AddOrderNoteModal
        order={noteModalOrder}
        onConfirm={handleSaveOrderNoteAndTags}
        onClose={() => setNoteModalOrder(null)}
      />

      {/* Existing Interactive Modals */}
      <ParcelTrackingTimelineModal
        order={trackingOrder}
        onClose={() => setTrackingOrder(null)}
      />

      <CustomerProfileDrawer
        customerPhone={selectedCustomerPhone}
        orders={activeOrders}
        onClose={() => setSelectedCustomerPhone(null)}
      />

      <WhatsAppTemplatesModal
        order={whatsAppModalOrder}
        config={config}
        isOpen={Boolean(whatsAppModalOrder)}
        onClose={() => setWhatsAppModalOrder(null)}
      />

      <OrderAuditTrailModal
        order={auditOrder}
        isOpen={Boolean(auditOrder)}
        onClose={() => setAuditOrder(null)}
        onAddAuditLog={(_orderId, log) => {
          if (onUpdateOrder && auditOrder) {
            const updated = {
              ...auditOrder,
              auditTrail: [log, ...(auditOrder.auditTrail || [])],
            };
            setAuditOrder(updated);
            onUpdateOrder(updated);
          }
        }}
      />
    </div>
  );
};
