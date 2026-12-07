import React, { useMemo, useState } from 'react';
import {
  Package,
  Send,
  Truck,
  Printer,
  Copy,
  Check,
  Eye,
  X,
  ClipboardList,
  AlertTriangle,
  MapPin,
  Lock,
  CheckSquare,
  Square,
  RefreshCw,
} from 'lucide-react';
import {
  CourierService,
  DeliveryExceptionRecord,
  ExchangeRecord,
  Language,
  Order,
  PickupRequestRecord,
  ShipmentManifestRecord,
  ShipmentRecord,
  SystemConfig,
} from '../../types';
import {
  COURIER_ADAPTERS,
  CourierProviderId,
  courierService,
  inferProviderId,
} from '../../integrations/couriers/courierService';
import { CourierBrandIcon } from '../../components/ProviderBadge';
import { InvoiceModal, PrintFormat } from '../../components/InvoiceModal';
import { isDemoModeActive } from '../../utils/storage';

interface CourierShipmentsViewProps {
  shipments: ShipmentRecord[];
  orders: Order[];
  exchanges?: ExchangeRecord[];
  couriers: CourierService[];
  pickups: PickupRequestRecord[];
  manifests: ShipmentManifestRecord[];
  exceptions: DeliveryExceptionRecord[];
  config: SystemConfig;
  actorName: string;
  initialTab?: string;
  onRefreshData: () => void;
  onSaveOrder?: (order: Order) => void;
  onNavigate: (pageId: string, context?: { trackingQuery?: string; tab?: string }) => void;
  onNotify?: (type: 'success' | 'error' | 'info', message: string) => void;
  lang?: Language;
}

type ShipmentsTab = 'all' | 'single' | 'bulk' | 'pickup' | 'manifest' | 'exceptions';

export const CourierShipmentsView: React.FC<CourierShipmentsViewProps> = ({
  shipments,
  orders,
  exchanges = [],
  couriers,
  pickups,
  manifests,
  exceptions,
  config,
  actorName,
  initialTab,
  onRefreshData,
  onSaveOrder,
  onNavigate,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<ShipmentsTab>(() => {
    if (initialTab === 'bulk') return 'bulk';
    if (initialTab === 'single') return 'single';
    if (initialTab === 'pickup') return 'pickup';
    if (initialTab === 'manifest') return 'manifest';
    if (initialTab === 'exceptions') return 'exceptions';
    return 'all';
  });

  // Filters on All Shipments
  const [searchQuery, setSearchQuery] = useState('');
  const [courierFilter, setCourierFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Inspect / Print / Copy state
  const [selectedShipment, setSelectedShipment] = useState<ShipmentRecord | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [invoiceModal, setInvoiceModal] = useState<{ order: Order; format: PrintFormat } | null>(null);

  // Single Booking Form
  const [singleOrderId, setSingleOrderId] = useState<string>('');
  const [singleProvider, setSingleProvider] = useState<CourierProviderId>('steadfast');
  const [singleWeight, setSingleWeight] = useState<number>(0.5);
  const [singleCod, setSingleCod] = useState<string>('');
  const [singleDistrict, setSingleDistrict] = useState<string>('');
  const [singleArea, setSingleArea] = useState<string>('');
  const [singleNote, setSingleNote] = useState<string>('');
  const [singleBusy, setSingleBusy] = useState(false);

  // Bulk Booking State
  const [bulkProvider, setBulkProvider] = useState<CourierProviderId>('steadfast');
  const [bulkWeight, setBulkWeight] = useState<number>(0.5);
  const [selectedOrderIds, setSelectedOrderIds] = useState<number[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkSummary, setBulkSummary] = useState<{
    succeededCount: number;
    failed: { order: Order; reason: string }[];
  } | null>(null);

  // Pickup State
  const [pickupCourier, setPickupCourier] = useState<CourierProviderId>('pathao');
  const [pickupLocation, setPickupLocation] = useState('Head Office Warehouse');
  const [pickupAddress, setPickupAddress] = useState(config.storeAddress || 'Mohammadpur, Adabor, Dhaka-1207');
  const [pickupContact, setPickupContact] = useState(actorName || 'Dispatch Lead');
  const [pickupPhone, setPickupPhone] = useState(config.whatsapp || '01956591199');
  const [pickupDate, setPickupDate] = useState(new Date().toISOString().slice(0, 10));
  const [pickupShipmentIds, setPickupShipmentIds] = useState<string[]>([]);

  // Manifest State
  const [manifestCourier, setManifestCourier] = useState('Steadfast Courier');
  const [manifestLocation, setManifestLocation] = useState('Head Office Dispatch Desk');
  const [manifestShipmentIds, setManifestShipmentIds] = useState<string[]>([]);
  const [handoverStaffInput, setHandoverStaffInput] = useState(actorName || 'Courier Rider');

  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAt), [orders]);

  const unbookedOrders = useMemo(() => {
    const activeBookedIds = new Set(
      shipments.filter((s) => s.shipmentStatus !== 'Cancelled').map((s) => s.orderId)
    );
    return activeOrders.filter(
      (o) =>
        !activeBookedIds.has(o.id) &&
        !o.courierConsignmentId &&
        o.deliveryMethod !== 'Pickup' &&
        o.status !== 'Cancelled' &&
        o.status !== 'Delivered' &&
        o.status !== 'Returned'
    );
  }, [activeOrders, shipments]);

  const filteredShipments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shipments.filter((s) => {
      if (courierFilter !== 'All' && s.courierName !== courierFilter) return false;
      if (statusFilter !== 'All' && s.shipmentStatus !== statusFilter) return false;
      if (
        q &&
        !s.orderNumber.toLowerCase().includes(q) &&
        !s.consignmentId.toLowerCase().includes(q) &&
        !s.trackingCode.toLowerCase().includes(q) &&
        !s.customerName.toLowerCase().includes(q) &&
        !s.customerPhone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [shipments, searchQuery, courierFilter, statusFilter]);

  const courierOptions = useMemo(
    () => Array.from(new Set([...couriers.map((c) => c.name), ...shipments.map((s) => s.courierName)])).filter(Boolean),
    [couriers, shipments]
  );

  const findOrderForShipment = (s: ShipmentRecord): Order => {
    const matched = activeOrders.find((o) => o.id === s.orderId);
    if (matched) return matched;
    return {
      id: s.orderId,
      orderNumber: s.orderNumber,
      date: s.shipmentDate,
      customer: s.customerName,
      phone: s.customerPhone,
      address: s.deliveryAddress,
      deliveryMethod: 'Courier',
      paymentMethod: 'Cash on Delivery',
      source: 'Manual',
      area: 'dhaka',
      items: [{ productId: 0, name: `Parcel #${s.orderNumber}`, qty: 1, price: s.codAmount }],
      subtotal: s.codAmount,
      charge: s.deliveryCharge,
      discount: 0,
      advance: 0,
      total: s.codAmount,
      due: s.codAmount,
      status: 'Shipped',
      courierService: s.courierName,
      courierConsignmentId: s.consignmentId,
      courierTrackingCode: s.trackingCode,
    };
  };

  const handleCopy = (txt: string) => {
    navigator.clipboard?.writeText(txt);
    setCopiedId(txt);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const syncOrderAfterBooking = (
    order: Order,
    shipment: ShipmentRecord,
    serverOrder?: Order,
    alreadySyncedOnServer = false
  ) => {
    if (!onSaveOrder) return;
    if (serverOrder) {
      onSaveOrder({ ...serverOrder, _syncedOnServer: true } as Order);
      return;
    }
    const merged: Order = {
      ...order,
      courierService: shipment.courierName,
      courierConsignmentId: shipment.consignmentId,
      courierTrackingCode: shipment.trackingCode,
      courierStatus: 'Sent to Courier',
      courierSentAt: shipment.createdAt,
      isUploadedToCourier: true,
    };
    onSaveOrder(alreadySyncedOnServer ? ({ ...merged, _syncedOnServer: true } as Order) : merged);
  };

  const handleSingleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    const order = activeOrders.find((o) => String(o.id) === singleOrderId);
    if (!order) {
      onNotify?.('error', isBn ? 'অনুগ্রহ করে একটি অর্ডার নির্বাচন করুন' : 'Please select an order to book.');
      return;
    }
    setSingleBusy(true);
    const res = await courierService.createShipmentForOrder(
      order,
      singleProvider,
      {
        parcelWeightKg: singleWeight,
        codAmount: singleCod !== '' ? Number(singleCod) : undefined,
        district: singleDistrict || undefined,
        area: singleArea || undefined,
        specialInstructions: singleNote || undefined,
      },
      actorName
    );
    setSingleBusy(false);
    if (res.success && res.shipment) {
      syncOrderAfterBooking(order, res.shipment, res.order, !isDemoModeActive());
      onRefreshData();
      onNotify?.('success', res.message);
      setSingleOrderId('');
      setSingleCod('');
      setSingleDistrict('');
      setSingleArea('');
      setSingleNote('');
      setActiveTab('all');
    } else {
      onNotify?.('error', res.message);
    }
  };

  const handleBulkDispatch = async (targetOrders: Order[]) => {
    if (targetOrders.length === 0) return;
    setBulkBusy(true);
    const result = await courierService.bulkBookOrders(targetOrders, bulkProvider, bulkWeight, actorName);
    const alreadySynced = !isDemoModeActive();
    result.succeeded.forEach((shp) => {
      const ord = activeOrders.find((o) => o.id === shp.orderId);
      if (ord) syncOrderAfterBooking(ord, shp, undefined, alreadySynced);
    });
    setBulkSummary({ succeededCount: result.succeeded.length, failed: result.failed });
    setSelectedOrderIds([]);
    setBulkBusy(false);
    onRefreshData();
    onNotify?.(
      result.failed.length > 0 ? 'info' : 'success',
      `Booked ${result.succeeded.length} parcel(s)${result.failed.length ? `, ${result.failed.length} skipped/failed` : ''}.`
    );
  };

  const handleCancelShipment = async (s: ShipmentRecord) => {
    const res = await courierService.cancelShipment(s.id, actorName);
    if (res.success) {
      onRefreshData();
      onNotify?.('info', res.message);
      if (selectedShipment?.id === s.id && res.shipment) {
        setSelectedShipment(res.shipment);
      }
    } else {
      onNotify?.('error', res.message);
    }
  };

  const handleRebookShipment = async (s: ShipmentRecord) => {
    const order = activeOrders.find((o) => o.id === s.orderId);
    if (!order) {
      onNotify?.('error', 'Linked order not found in active order list.');
      return;
    }
    const providerId = inferProviderId(s.courierId || s.courierName);
    const res = await courierService.createShipmentForOrder(order, providerId, undefined, actorName, true);
    if (res.success && res.shipment) {
      syncOrderAfterBooking(order, res.shipment, res.order, !isDemoModeActive());
      onRefreshData();
      onNotify?.('success', `Rebooked #${s.orderNumber} → ${res.shipment.consignmentId}`);
    } else {
      onNotify?.('error', res.message);
    }
  };

  const handleCreatePickup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pickupShipmentIds.length === 0) {
      onNotify?.('error', isBn ? 'কমপক্ষে একটি বুকড শিপমেন্ট নির্বাচন করুন' : 'Select at least one shipment for pickup.');
      return;
    }
    const res = await courierService.createPickupRequest({
      courierId: pickupCourier,
      pickupLocation,
      pickupAddress,
      pickupContact,
      pickupPhone,
      shipmentIds: pickupShipmentIds,
      pickupDate,
      actor: actorName,
    });
    if (!res.success || !res.pickup) {
      onNotify?.('error', res.message || 'Failed to create pickup request.');
      return;
    }
    setPickupShipmentIds([]);
    onRefreshData();
    onNotify?.('success', `${res.pickup.pickupMode} Pickup ${res.pickup.pickupReferenceId} created.`);
  };

  const handleCreateManifest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (manifestShipmentIds.length === 0) {
      onNotify?.('error', isBn ? 'ম্যানিফেস্টের জন্য পার্সেল নির্বাচন করুন' : 'Select shipments to include in manifest.');
      return;
    }
    const res = await courierService.createManifest({
      courierName: manifestCourier,
      pickupLocation: manifestLocation,
      shipmentIds: manifestShipmentIds,
      actor: actorName,
    });
    if (!res.success || !res.manifest) {
      onNotify?.('error', res.message || 'Failed to generate manifest.');
      return;
    }
    setManifestShipmentIds([]);
    onRefreshData();
    onNotify?.('success', `Manifest ${res.manifest.manifestNumber} generated (${res.manifest.shipmentCount} parcels, Ready for handover).`);
  };

  const tabs: { id: ShipmentsTab; en: string; bn: string; count?: number }[] = [
    { id: 'all', en: 'All Shipments', bn: 'সব শিপমেন্ট', count: shipments.length },
    { id: 'single', en: 'Single Booking', bn: 'সিঙ্গেল বুকিং', count: unbookedOrders.length },
    { id: 'bulk', en: 'Bulk Booking', bn: 'বাল্ক বুকিং', count: unbookedOrders.length },
    { id: 'pickup', en: 'Pickup Management', bn: 'পিকআপ রিকোয়েস্ট', count: pickups.length },
    { id: 'manifest', en: 'Shipment Manifest', bn: 'শিপমেন্ট ম্যানিফেস্ট', count: manifests.length },
    { id: 'exceptions', en: 'Exceptions', bn: 'ব্যতিক্রম', count: exceptions.filter((e) => e.resolutionStatus !== 'Resolved').length },
  ];

  const pickupEligibleShipments = shipments.filter(
    (s) => s.shipmentStatus === 'Booked' || s.shipmentStatus === 'Pickup Requested'
  );
  const manifestEligibleShipments = shipments.filter(
    (s) => !s.manifestId && s.shipmentStatus !== 'Cancelled' && s.shipmentStatus !== 'Delivered'
  );

  return (
    <div className="space-y-5">
      {/* Header + Tabs */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Package className="w-5 h-5 text-[var(--admin-text)]" />
              <span>{isBn ? 'শিপমেন্ট ও ডিসপ্যাচ কনসোল' : 'Shipments, Bookings & Dispatch Console'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              {isBn
                ? 'সিঙ্গেল বুকিং, বাল্ক বুকিং, পিকআপ, ম্যানিফেস্ট, লেবেল প্রিন্ট ও এক্সচেঞ্জ সেফটি লক'
                : 'Manage consignments, single & bulk booking, pickup handovers, manifests, and shipping labels'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('single')}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] text-white keep-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isBn ? 'নতুন বুকিং' : 'New Booking'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bulk')}
              className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isBn ? 'বাল্ক বুকিং' : 'Bulk Booking'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--admin-border)]">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === t.id
                  ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                  : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <span>{isBn ? t.bn : t.en}</span>
              {typeof t.count === 'number' && (
                <span className="ml-1.5 font-mono opacity-80">({t.count})</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: ALL SHIPMENTS */}
      {activeTab === 'all' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center gap-2.5 text-xs">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isBn ? 'অর্ডার #, কনসাইনমেন্ট, ট্র্যাকিং, ফোন...' : 'Search Order #, CN, Tracking, Customer, Phone...'}
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <select
              value={courierFilter}
              onChange={(e) => setCourierFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none cursor-pointer"
            >
              <option value="All">{isBn ? 'সব কুরিয়ার' : 'All Couriers'}</option>
              {courierOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none cursor-pointer"
            >
              <option value="All">{isBn ? 'সব স্ট্যাটাস' : 'All Statuses'}</option>
              <option value="Booked">Booked</option>
              <option value="Pickup Requested">Pickup Requested</option>
              <option value="Picked Up">Picked Up</option>
              <option value="In Transit">In Transit</option>
              <option value="Out for Delivery">Out for Delivery</option>
              <option value="Delivered">Delivered</option>
              <option value="Delivery Failed">Delivery Failed</option>
              <option value="Return Initiated">Return Initiated</option>
              <option value="Returned to Warehouse">Returned to Warehouse</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[11px] font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">{isBn ? 'তারিখ ও অর্ডার' : 'Order & Date'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'কাস্টমার ও ঠিকানা' : 'Customer & Address'}</th>
                    <th className="py-2.5 px-3">{isBn ? 'কুরিয়ার ও CN' : 'Courier & Consignment'}</th>
                    <th className="py-2.5 px-3 text-right">{isBn ? 'ওজন' : 'Weight'}</th>
                    <th className="py-2.5 px-3 text-right">COD / Charge</th>
                    <th className="py-2.5 px-3">{isBn ? 'শিপমেন্ট স্ট্যাটাস' : 'Status'}</th>
                    <th className="py-2.5 px-3 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredShipments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো শিপমেন্ট রেকর্ড পাওয়া যায়নি' : 'No shipment records match the current filters.'}
                      </td>
                    </tr>
                  ) : (
                    filteredShipments.map((s) => {
                      const linkedOrder = findOrderForShipment(s);
                      return (
                        <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)]">
                          <td className="py-3 px-3 align-top">
                            <div className="font-mono font-bold text-[var(--admin-text)]">#{s.orderNumber}</div>
                            <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{s.shipmentDate}</div>
                            {s.linkedExchangeId && (
                              <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-500">
                                <Lock className="w-3 h-3" />
                                <span>Exchange ({s.exchangeLeg || 'linked'})</span>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top max-w-[230px]">
                            <div className="font-semibold text-[var(--admin-text)]">{s.customerName}</div>
                            <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{s.customerPhone}</div>
                            <div className="text-[11px] text-[var(--admin-text-muted)] line-clamp-1">{s.deliveryAddress}</div>
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div className="flex items-center gap-1.5 font-semibold text-[var(--admin-text)]">
                              <CourierBrandIcon name={s.courierName} size="sm" />
                              <span>{s.courierName}</span>
                            </div>
                            <div className="flex items-center gap-1 mt-1 text-[11px] font-mono text-[var(--admin-text-muted)]">
                              <span>{s.consignmentId}</span>
                              <button
                                type="button"
                                onClick={() => handleCopy(s.consignmentId)}
                                className="p-0.5 hover:text-[var(--admin-text)] cursor-pointer"
                                title="Copy Consignment ID"
                              >
                                {copiedId === s.consignmentId ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                              </button>
                            </div>
                            <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">TRK: {s.trackingCode}</div>
                          </td>
                          <td className="py-3 px-3 align-top text-right font-mono tabular-nums text-[var(--admin-text)]">
                            {s.parcelWeightKg} kg
                          </td>
                          <td className="py-3 px-3 align-top text-right font-mono tabular-nums">
                            <div className="font-bold text-[var(--admin-text)]">৳{s.codAmount.toLocaleString()}</div>
                            <div className="text-[11px] text-[var(--admin-text-muted)]">Fee: ৳{s.deliveryCharge}</div>
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div className="font-semibold text-[var(--admin-text)]">{s.shipmentStatus}</div>
                            {s.providerRawStatus && (
                              <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                                Raw: {s.providerRawStatus}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedShipment(s)}
                                className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] cursor-pointer"
                                title="View Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setInvoiceModal({ order: linkedOrder, format: 'sticker80mm' })}
                                className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] inline-flex items-center gap-1 cursor-pointer"
                                title="Print Shipping Label"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Label</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setInvoiceModal({ order: linkedOrder, format: 'a4invoice' })}
                                className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] cursor-pointer"
                                title="Print Invoice"
                              >
                                Invoice
                              </button>
                              <button
                                type="button"
                                onClick={() => onNavigate('courier_tracking', { trackingQuery: s.consignmentId })}
                                className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <MapPin className="w-3 h-3" />
                                <span>Track</span>
                              </button>
                              {s.shipmentStatus !== 'Delivered' && s.shipmentStatus !== 'Cancelled' && (
                                <button
                                  type="button"
                                  onClick={() => handleCancelShipment(s)}
                                  className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px] font-semibold text-rose-500 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              )}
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
        </div>
      )}

      {/* TAB 2: SINGLE BOOKING */}
      {activeTab === 'single' && (
        <form
          onSubmit={handleSingleBook}
          className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] max-w-3xl space-y-4 text-xs"
        >
          <h3 className="text-sm font-bold text-[var(--admin-text)]">
            {isBn ? 'সিঙ্গেল পার্সেল বুকিং (ডুপ্লিকেট সুরক্ষাসহ)' : 'Single Parcel Booking (Duplicate-Protected)'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'অর্ডার নির্বাচন করুন *' : 'Select Unbooked Order *'}
              </label>
              <select
                required
                value={singleOrderId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSingleOrderId(id);
                  const ord = activeOrders.find((o) => String(o.id) === id);
                  if (ord) {
                    setSingleCod(String(Math.max(0, ord.total - (ord.advance || 0))));
                    setSingleDistrict(ord.district || ord.customArea || ord.area || 'Dhaka');
                    setSingleArea(ord.area || 'Inside Dhaka');
                    setSingleNote(ord.note || '');
                  }
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value="">{isBn ? '-- অর্ডার বাছাই করুন --' : '-- Choose Order --'}</option>
                {unbookedOrders.map((o) => (
                  <option key={o.id} value={String(o.id)}>
                    #{o.orderNumber || o.id} · {o.customer} ({o.phone}) · ৳{Math.max(0, o.total - (o.advance || 0))}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'কুরিয়ার পার্টনার *' : 'Courier Partner *'}
              </label>
              <select
                value={singleProvider}
                onChange={(e) => setSingleProvider(e.target.value as CourierProviderId)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                {Object.values(COURIER_ADAPTERS).map((a) => (
                  <option key={a.id} value={a.id}>
                    {isBn ? a.nameBn : a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'COD টাকা (৳)' : 'COD Amount (৳)'}
              </label>
              <input
                type="number"
                min={0}
                value={singleCod}
                onChange={(e) => setSingleCod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'পার্সেল ওজন (kg)' : 'Parcel Weight (kg)'}
              </label>
              <input
                type="number"
                step="0.1"
                min={0.1}
                value={singleWeight}
                onChange={(e) => setSingleWeight(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">District / City</label>
              <input
                value={singleDistrict}
                onChange={(e) => setSingleDistrict(e.target.value)}
                placeholder="Dhaka"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Delivery Zone / Area</label>
              <input
                value={singleArea}
                onChange={(e) => setSingleArea(e.target.value)}
                placeholder="Inside Dhaka"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'ডেলিভারি নির্দেশনা' : 'Special Instructions'}
            </label>
            <input
              value={singleNote}
              onChange={(e) => setSingleNote(e.target.value)}
              placeholder="Handle with care / call before delivery"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
            <button
              type="submit"
              disabled={singleBusy || !singleOrderId}
              className="px-5 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-semibold disabled:opacity-40 cursor-pointer"
            >
              {singleBusy ? 'Booking...' : isBn ? 'কুরিয়ারে বুক করুন' : 'Confirm Parcel Booking'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: BULK BOOKING */}
      {activeTab === 'bulk' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={bulkProvider}
                onChange={(e) => setBulkProvider(e.target.value as CourierProviderId)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold outline-none"
              >
                {Object.values(COURIER_ADAPTERS).map((a) => (
                  <option key={a.id} value={a.id}>
                    {isBn ? a.nameBn : a.name}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-1.5 text-[var(--admin-text-muted)]">
                <span>Weight (kg):</span>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  value={bulkWeight}
                  onChange={(e) => setBulkWeight(Number(e.target.value))}
                  className="w-20 px-2 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </label>
            </div>
            <button
              type="button"
              disabled={selectedOrderIds.length === 0 || bulkBusy}
              onClick={() => handleBulkDispatch(unbookedOrders.filter((o) => selectedOrderIds.includes(o.id)))}
              className="px-4 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-semibold disabled:opacity-40 cursor-pointer"
            >
              {bulkBusy
                ? 'Dispatching...'
                : `Dispatch Selected (${selectedOrderIds.length})`}
            </button>
          </div>

          {bulkSummary && (
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2 text-xs">
              <div className="font-bold text-[var(--admin-text)]">
                Bulk Dispatch Summary: {bulkSummary.succeededCount} succeeded, {bulkSummary.failed.length} failed/skipped
              </div>
              {bulkSummary.failed.length > 0 && (
                <div className="space-y-1.5">
                  {bulkSummary.failed.map((f) => (
                    <div key={f.order.id} className="text-rose-500 font-mono text-[11px]">
                      • Order #{f.order.orderNumber || f.order.id}: {f.reason}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleBulkDispatch(bulkSummary.failed.map((f) => f.order))}
                    className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry Failed Only</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3 w-10">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedOrderIds(
                            selectedOrderIds.length === unbookedOrders.length ? [] : unbookedOrders.map((o) => o.id)
                          )
                        }
                        className="cursor-pointer"
                      >
                        {selectedOrderIds.length === unbookedOrders.length && unbookedOrders.length > 0 ? (
                          <CheckSquare className="w-4 h-4" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </th>
                    <th className="p-3">Order #</th>
                    <th className="p-3">Customer & Phone</th>
                    <th className="p-3">Address</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">COD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {unbookedOrders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[var(--admin-text-muted)]">
                        All eligible orders already have shipments or consignments assigned.
                      </td>
                    </tr>
                  ) : (
                    unbookedOrders.map((o) => {
                      const cod = Math.max(0, o.total - (o.advance || 0));
                      return (
                        <tr key={o.id} className="hover:bg-[var(--admin-soft-bg)]">
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedOrderIds((prev) =>
                                  prev.includes(o.id) ? prev.filter((id) => id !== o.id) : [...prev, o.id]
                                )
                              }
                              className="cursor-pointer"
                            >
                              {selectedOrderIds.includes(o.id) ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                            </button>
                          </td>
                          <td className="p-3 font-mono font-bold text-[var(--admin-text)]">#{o.orderNumber || o.id}</td>
                          <td className="p-3">
                            <div className="font-semibold text-[var(--admin-text)]">{o.customer}</div>
                            <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{o.phone}</div>
                          </td>
                          <td className="p-3 text-[var(--admin-text-muted)] max-w-xs truncate">{o.address}</td>
                          <td className="p-3 font-semibold text-[var(--admin-text)]">{o.status}</td>
                          <td className="p-3 text-right font-mono tabular-nums font-bold text-[var(--admin-text)]">
                            ৳{cod.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PICKUP MANAGEMENT */}
      {activeTab === 'pickup' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          <form
            onSubmit={handleCreatePickup}
            className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3"
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'নতুন পিকআপ রিকোয়েস্ট' : 'Create Pickup Request'}
            </h3>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Courier Partner</label>
              <select
                value={pickupCourier}
                onChange={(e) => setPickupCourier(e.target.value as CourierProviderId)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                {Object.values(COURIER_ADAPTERS).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.capabilities.supportsApiPickup ? 'API Pickup' : 'Manual Pickup'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Pickup Location</label>
              <input
                required
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Pickup Address</label>
              <input
                required
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                value={pickupContact}
                onChange={(e) => setPickupContact(e.target.value)}
                placeholder="Contact Person"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
              <input
                required
                value={pickupPhone}
                onChange={(e) => setPickupPhone(e.target.value)}
                placeholder="Phone"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <input
              type="date"
              value={pickupDate}
              onChange={(e) => setPickupDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
            />
            <div className="max-h-40 overflow-y-auto space-y-1 p-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="font-semibold text-[var(--admin-text-muted)] mb-1">Select Booked Shipments ({pickupShipmentIds.length})</div>
              {pickupEligibleShipments.length === 0 ? (
                <div className="text-[var(--admin-text-muted)]">No booked shipments awaiting pickup.</div>
              ) : (
                pickupEligibleShipments.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pickupShipmentIds.includes(s.id)}
                      onChange={(e) =>
                        setPickupShipmentIds((prev) =>
                          e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)
                        )
                      }
                    />
                    <span className="font-mono">#{s.orderNumber}</span>
                    <span className="truncate text-[var(--admin-text-muted)]">{s.consignmentId}</span>
                  </label>
                ))
              )}
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[#0F2342] text-white keep-white font-semibold cursor-pointer"
            >
              Create Pickup Request
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)] font-bold text-sm text-[var(--admin-text)]">
              Pickup Requests Ledger ({pickups.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">Pickup ID</th>
                    <th className="p-3">Courier & Mode</th>
                    <th className="p-3">Location & Contact</th>
                    <th className="p-3 text-right">Parcels</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {pickups.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">
                        No pickup requests recorded yet.
                      </td>
                    </tr>
                  ) : (
                    pickups.map((p) => (
                      <tr key={p.id}>
                        <td className="p-3 font-mono font-bold text-[var(--admin-text)]">{p.pickupReferenceId}</td>
                        <td className="p-3">
                          <div className="font-semibold text-[var(--admin-text)]">{p.courierName}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">{p.pickupMode} Pickup · {p.pickupDate}</div>
                        </td>
                        <td className="p-3">
                          <div className="text-[var(--admin-text)]">{p.pickupLocation}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">{p.pickupContact} ({p.pickupPhone})</div>
                        </td>
                        <td className="p-3 text-right font-mono tabular-nums">{p.shipmentIds.length}</td>
                        <td className="p-3 font-semibold text-[var(--admin-text)]">{p.status}</td>
                        <td className="p-3 text-right">
                          <select
                            value={p.status}
                            onChange={async (e) => {
                              const res = await courierService.updatePickupStatus(
                                p.id,
                                e.target.value as PickupRequestRecord['status']
                              );
                              if (!res.success) {
                                onNotify?.('error', res.message || 'Failed to update pickup status.');
                                return;
                              }
                              onRefreshData();
                            }}
                            className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px]"
                          >
                            <option value="Requested">Requested</option>
                            <option value="Scheduled">Scheduled</option>
                            <option value="Picked Up">Picked Up</option>
                            <option value="Failed">Failed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SHIPMENT MANIFEST */}
      {activeTab === 'manifest' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          <form
            onSubmit={handleCreateManifest}
            className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3"
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <ClipboardList className="w-4 h-4" />
              <span>{isBn ? 'শিপমেন্ট ম্যানিফেস্ট তৈরি করুন' : 'Generate Shipment Manifest'}</span>
            </h3>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              Generating a manifest prepares handover sheets without automatically marking parcels as Picked Up until explicit handover confirmation.
            </p>
            <input
              required
              value={manifestCourier}
              onChange={(e) => setManifestCourier(e.target.value)}
              placeholder="Courier Name"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            />
            <input
              required
              value={manifestLocation}
              onChange={(e) => setManifestLocation(e.target.value)}
              placeholder="Dispatch Location"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            />
            <div className="max-h-44 overflow-y-auto space-y-1 p-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="font-semibold text-[var(--admin-text-muted)] mb-1">
                Eligible Parcels ({manifestShipmentIds.length} selected)
              </div>
              {manifestEligibleShipments.map((s) => (
                <label key={s.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={manifestShipmentIds.includes(s.id)}
                    onChange={(e) =>
                      setManifestShipmentIds((prev) =>
                        e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)
                      )
                    }
                  />
                  <span className="font-mono">#{s.orderNumber}</span>
                  <span className="text-[var(--admin-text-muted)] truncate">{s.courierName}</span>
                </label>
              ))}
              {manifestEligibleShipments.length === 0 && (
                <div className="text-[var(--admin-text-muted)]">No unmanifested active shipments.</div>
              )}
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[#0F2342] text-white keep-white font-semibold cursor-pointer"
            >
              Create Manifest Sheet
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-[var(--admin-text)]">Manifests ({manifests.length})</span>
              <input
                value={handoverStaffInput}
                onChange={(e) => setHandoverStaffInput(e.target.value)}
                placeholder="Handover Staff Name"
                className="px-3 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">Manifest #</th>
                    <th className="p-3">Courier & Location</th>
                    <th className="p-3 text-right">Parcels</th>
                    <th className="p-3 text-right">Total COD</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Handover</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {manifests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">
                        No shipment manifests generated yet.
                      </td>
                    </tr>
                  ) : (
                    manifests.map((m) => (
                      <tr key={m.id}>
                        <td className="p-3 font-mono font-bold text-[var(--admin-text)]">
                          <div>{m.manifestNumber}</div>
                          <div className="text-[11px] font-normal text-[var(--admin-text-muted)]">{m.manifestDate}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-[var(--admin-text)]">{m.courierName}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">{m.pickupLocation}</div>
                        </td>
                        <td className="p-3 text-right font-mono tabular-nums">{m.shipmentCount}</td>
                        <td className="p-3 text-right font-mono tabular-nums font-bold">৳{m.totalCod.toLocaleString()}</td>
                        <td className="p-3">
                          <div className="font-semibold text-[var(--admin-text)]">{m.status}</div>
                          {m.handoverConfirmed && (
                            <div className="text-[10px] text-emerald-500">
                              By {m.handoverStaff}
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          {m.status !== 'Handed Over' ? (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await courierService.markManifestHandedOver(
                                  m.id,
                                  handoverStaffInput || actorName
                                );
                                if (!res.success) {
                                  onNotify?.('error', res.message || 'Failed to confirm handover.');
                                  return;
                                }
                                onRefreshData();
                                onNotify?.('success', `Manifest ${m.manifestNumber} handed over and parcels marked Picked Up.`);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white text-[11px] font-semibold cursor-pointer"
                            >
                              Confirm Handover
                            </button>
                          ) : (
                            <span className="text-[11px] text-emerald-500 font-semibold">Handed Over</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: EXCEPTIONS QUICK VIEW */}
      {activeTab === 'exceptions' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Delivery Exceptions & Escalations ({exceptions.length})</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('courier_returns', { tab: 'exceptions' })}
              className="px-3 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-semibold cursor-pointer"
            >
              Open Full Exception Manager
            </button>
          </div>
          {exceptions.length === 0 ? (
            <div className="py-8 text-center text-[var(--admin-text-muted)]">
              No active delivery exceptions.
            </div>
          ) : (
            <div className="divide-y divide-[var(--admin-border)]">
              {exceptions.slice(0, 10).map((ex) => (
                <div key={ex.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-[var(--admin-text)]">
                      {ex.exceptionCode} · Order #{ex.orderNumber} · {ex.exceptionType}
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">
                      {ex.courierName} · {ex.description}
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-[var(--admin-text)]">{ex.resolutionStatus}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SHIPMENT DETAIL MODAL */}
      {selectedShipment && (
        <div
          onClick={() => setSelectedShipment(null)}
          className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <div>
                <h3 className="text-base font-bold text-[var(--admin-text)]">
                  Shipment {selectedShipment.consignmentId} (Order #{selectedShipment.orderNumber})
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  {selectedShipment.courierName} · Status: {selectedShipment.shipmentStatus}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedShipment(null)}
                className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedShipment.exchangeDeliveryLocked && (
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-amber-500/40 text-amber-500 flex items-start gap-2">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Two-Way Exchange Receiving Lock Active</div>
                  <div className="text-[11px] text-[var(--admin-text-muted)]">
                    Replacement parcel delivery updates cannot mark this Exchange Order Delivered until original item is physically received & accepted in Exchange console.
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div>
                <div className="text-[10px] text-[var(--admin-text-muted)]">Customer</div>
                <div className="font-semibold text-[var(--admin-text)]">{selectedShipment.customerName}</div>
                <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">{selectedShipment.customerPhone}</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--admin-text-muted)]">Consignment / TRK</div>
                <div className="font-mono font-bold text-[var(--admin-text)]">{selectedShipment.consignmentId}</div>
                <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">{selectedShipment.trackingCode}</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--admin-text-muted)]">COD / Charge</div>
                <div className="font-mono font-bold text-[var(--admin-text)]">৳{selectedShipment.codAmount.toLocaleString()}</div>
                <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">Fee: ৳{selectedShipment.deliveryCharge}</div>
              </div>
              <div>
                <div className="text-[10px] text-[var(--admin-text-muted)]">API Summary</div>
                <div className="font-mono text-[11px] text-[var(--admin-text)]">{selectedShipment.apiResponseSummary || 'Synced'}</div>
              </div>
            </div>

            <div>
              <div className="font-bold text-[var(--admin-text)] mb-2">Timeline ({selectedShipment.timeline.length} events)</div>
              <div className="space-y-2">
                {selectedShipment.timeline.map((ev) => (
                  <div key={ev.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                    <div className="flex items-center justify-between font-semibold text-[var(--admin-text)]">
                      <span>{ev.status}{ev.providerStatus ? ` (${ev.providerStatus})` : ''}</span>
                      <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                        {new Date(ev.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                      {ev.location} · {ev.note}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-3 border-t border-[var(--admin-border)]">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleRebookShipment(selectedShipment)}
                  className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold text-[var(--admin-text)] cursor-pointer"
                >
                  Resend / Rebook
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('courier_tracking', { trackingQuery: selectedShipment.consignmentId })}
                  className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold text-[var(--admin-text)] cursor-pointer"
                >
                  Open Live Tracking
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSelectedShipment(null)}
                className="px-4 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INVOICE & LABEL PRINT MODAL */}
      {invoiceModal && (
        <InvoiceModal
          order={invoiceModal.order}
          config={config}
          initialFormat={invoiceModal.format}
          onClose={() => setInvoiceModal(null)}
          lang={lang}
        />
      )}
    </div>
  );
};
