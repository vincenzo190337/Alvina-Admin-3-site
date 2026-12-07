import React, { useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Search,
  RefreshCw,
  Lock,
  Activity,
  Webhook,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  ExchangeRecord,
  Language,
  Order,
  ShipmentRecord,
} from '../../types';
import { CourierBrandIcon } from '../../components/ProviderBadge';
import {
  courierService,
} from '../../integrations/couriers/courierService';
import {
  fetchCourierStateFromServer,
  refreshOrdersCourierStatusOnServer,
} from '../../services/api/backendSyncService';
import { isDemoModeActive } from '../../utils/storage';

interface CourierTrackingViewProps {
  shipments: ShipmentRecord[];
  orders: Order[];
  exchanges?: ExchangeRecord[];
  initialQuery?: string;
  onRefreshData: () => void;
  onSaveOrder?: (order: Order) => void;
  onNotify?: (type: 'success' | 'error' | 'info', message: string) => void;
  lang?: Language;
}

export const CourierTrackingView: React.FC<CourierTrackingViewProps> = ({
  shipments,
  orders,
  exchanges = [],
  initialQuery = '',
  onRefreshData,
  onSaveOrder,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [courierFilter, setCourierFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);

  // Manual / Webhook Event Simulator & Live Sync Form
  const [eventRawStatus, setEventRawStatus] = useState('in_transit');
  const [eventLocation, setEventLocation] = useState('Dhaka Sorting Hub');
  const [eventNote, setEventNote] = useState('Parcel scanned at courier sorting hub');
  const [eventSource, setEventSource] = useState<'api' | 'webhook' | 'manual'>('api');
  const [eventTimestamp, setEventTimestamp] = useState('');

  useEffect(() => {
    if (initialQuery) {
      setSearchQuery(initialQuery);
    }
  }, [initialQuery]);

  const matchedShipments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, '');
    return shipments.filter((s) => {
      if (courierFilter !== 'All' && s.courierName !== courierFilter) return false;
      if (!q) return true;
      return (
        s.orderNumber.toLowerCase().includes(q) ||
        String(s.orderId) === q ||
        s.consignmentId.toLowerCase().includes(q) ||
        s.trackingCode.toLowerCase().includes(q) ||
        s.customerPhone.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q)
      );
    });
  }, [shipments, searchQuery, courierFilter]);

  const activeShipment = useMemo(() => {
    if (selectedId) {
      const hit = shipments.find((s) => s.id === selectedId);
      if (hit) return hit;
    }
    return matchedShipments[0] || null;
  }, [selectedId, shipments, matchedShipments]);

  const uniqueCouriers = useMemo(
    () => Array.from(new Set(shipments.map((s) => s.courierName))).filter(Boolean),
    [shipments]
  );

  const handleSyncWithServer = async (shipment: ShipmentRecord) => {
    setSyncBusy(true);
    try {
      if (!isDemoModeActive()) {
        const serverRes = await refreshOrdersCourierStatusOnServer([shipment.orderId]);
        const stateRes = await fetchCourierStateFromServer();
        if (stateRes.ok) {
          courierService.hydrateFromServerBootstrap(stateRes);
        }
        onRefreshData();

        const firstResult = serverRes.results?.[0];
        if (firstResult?.outcome === 'updated' && firstResult.order && onSaveOrder) {
          onSaveOrder({ ...firstResult.order, _syncedOnServer: true } as Order);
        }

        if (!serverRes.ok) {
          onNotify?.('error', serverRes.error || 'Failed to refresh tracking from courier endpoint.');
        } else if ((serverRes.updatedCount ?? 0) > 0) {
          onNotify?.('success', `Synced live courier status (${firstResult?.courierStatus || 'Updated'}).`);
        } else {
          onNotify?.(
            'info',
            firstResult?.reason ||
              'Live courier endpoint returned no status change (configure merchant API credentials for remote sync).'
          );
        }
        return;
      }

      const result = await courierService.processTrackingEvent({
        shipmentId: shipment.id,
        rawStatus: 'in_transit',
        location: shipment.district || shipment.area || 'Dhaka Sorting Hub',
        note: 'Demo tracking refresh simulated',
        source: 'api',
        exchanges,
      });
      onRefreshData();
      onNotify?.(result.exchangeLocked ? 'info' : 'success', result.message);
    } catch (err) {
      onNotify?.('error', err instanceof Error ? err.message : 'Tracking sync failed.');
    } finally {
      setSyncBusy(false);
    }
  };

  const handleRecordEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShipment) return;
    const ts = eventTimestamp.trim() || new Date().toISOString();
    const res = await courierService.processTrackingEvent({
      shipmentId: activeShipment.id,
      rawStatus: eventRawStatus,
      location: eventLocation,
      note: eventNote,
      source: eventSource,
      eventTimestamp: ts,
      exchanges,
      rawPayload: {
        consignment_id: activeShipment.consignmentId,
        status: eventRawStatus,
        location: eventLocation,
        timestamp: ts,
      },
    });
    onRefreshData();
    if (!res.success) {
      onNotify?.('error', res.message);
    } else if (res.duplicate || res.exchangeLocked) {
      onNotify?.('info', res.message);
    } else {
      onNotify?.('success', res.message);
      if (onSaveOrder) {
        if (res.order) {
          onSaveOrder({ ...res.order, _syncedOnServer: true } as Order);
        } else if (
          res.shipment &&
          res.shipment.shipmentStatus === 'Delivered' &&
          !res.shipment.exchangeDeliveryLocked
        ) {
          const linked = orders.find((o) => o.id === res.shipment!.orderId);
          if (linked && !linked.isExchangeReplacement && linked.status !== 'Delivered') {
            onSaveOrder({
              ...linked,
              status: 'Delivered',
              courierStatus: 'Delivered',
            });
          }
        }
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Search Bar */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[var(--admin-text)]" />
            <span>{isBn ? 'লাইভ পার্সেল ট্র্যাকিং ও ওয়েবহুক সিঙ্ক' : 'Live Parcel Tracking & Webhook Sync'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'অর্ডার আইডি, কনসাইনমেন্ট আইডি, ট্র্যাকিং কোড বা কাস্টমারের ফোন দিয়ে অনুসন্ধান করুন'
              : 'Search by Order ID, Consignment ID, Tracking Code, Customer Phone, or Courier'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 text-xs">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Order #, Consignment ID, Tracking Code, Customer Phone..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <select
            value={courierFilter}
            onChange={(e) => setCourierFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none cursor-pointer"
          >
            <option value="All">All Couriers</option>
            {uniqueCouriers.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {matchedShipments.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--admin-border)]">
            {matchedShipments.slice(0, 10).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border cursor-pointer ${
                  activeShipment?.id === s.id
                    ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                    : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text)]'
                }`}
              >
                #{s.orderNumber} · {s.consignmentId}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Tracking Details & Timeline */}
      {!activeShipment ? (
        <div className="p-10 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
          {isBn
            ? 'কোনো শিপমেন্ট খুঁজে পাওয়া যায়নি। শিপমেন্টস পেজ থেকে পার্সেল বুক করুন।'
            : 'No matching shipments found. Adjust search query or book a shipment first.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left: Details + Timeline */}
          <div className="lg:col-span-2 space-y-4">
            {activeShipment.exchangeDeliveryLocked && (
              <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-amber-500/40 text-xs flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-amber-500">Two-Way Exchange Delivery Lock Enforced</div>
                  <div className="text-[var(--admin-text-muted)] mt-0.5">
                    This shipment is linked to a Two-Way Exchange ({activeShipment.exchangeLeg || 'replacement'}). Even if courier reports Delivered, the Exchange Order remains locked until authorized staff physically receives and accepts the original product.
                  </div>
                </div>
              </div>
            )}

            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--admin-border)]">
                <div className="flex items-center gap-2.5">
                  <CourierBrandIcon name={activeShipment.courierName} size="md" />
                  <div>
                    <div className="text-sm font-bold text-[var(--admin-text)]">
                      Order #{activeShipment.orderNumber} · {activeShipment.consignmentId}
                    </div>
                    <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                      {activeShipment.courierName} · Tracking: {activeShipment.trackingCode}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={syncBusy}
                  onClick={() => handleSyncWithServer(activeShipment)}
                  className="px-3.5 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncBusy ? 'animate-spin' : ''}`} />
                  <span>{syncBusy ? 'Syncing...' : 'Refresh Live Tracking'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Booking Date</div>
                  <div className="font-mono font-semibold text-[var(--admin-text)]">{activeShipment.shipmentDate}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Pickup Date</div>
                  <div className="font-mono font-semibold text-[var(--admin-text)]">{activeShipment.pickupDate || 'Pending'}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Normalized Status</div>
                  <div className="font-bold text-[var(--admin-text)]">{activeShipment.shipmentStatus}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Raw Provider Status</div>
                  <div className="font-mono text-[var(--admin-text-muted)]">{activeShipment.providerRawStatus || '—'}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Customer & Address</div>
                  <div className="font-semibold text-[var(--admin-text)]">
                    {activeShipment.customerName} ({activeShipment.customerPhone})
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)]">{activeShipment.deliveryAddress}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Last Tracking Update</div>
                  <div className="font-mono text-[11px] text-[var(--admin-text)]">
                    {activeShipment.lastTrackingUpdate
                      ? new Date(activeShipment.lastTrackingUpdate).toLocaleString()
                      : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Last Sync Timestamp</div>
                  <div className="font-mono text-[11px] text-[var(--admin-text)]">
                    {activeShipment.lastSyncTimestamp
                      ? new Date(activeShipment.lastSyncTimestamp).toLocaleString()
                      : '—'}
                  </div>
                </div>
              </div>

              {activeShipment.courierRemarks && (
                <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)]">
                  <span className="font-bold">Courier Remarks: </span>
                  {activeShipment.courierRemarks}
                </div>
              )}

              {activeShipment.syncErrorDetails && (
                <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-rose-500/40 text-rose-500 flex items-center gap-2 text-[11px]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{activeShipment.syncErrorDetails}</span>
                </div>
              )}
            </div>

            {/* Timestamped Timeline */}
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 text-xs">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Activity className="w-4 h-4" />
                <span>Tracking Timeline ({activeShipment.timeline.length})</span>
              </h3>
              <div className="space-y-2.5">
                {activeShipment.timeline.map((ev, idx) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-[var(--admin-text)]">
                        {idx + 1}. {ev.status}
                        {ev.providerStatus ? (
                          <span className="ml-2 font-mono font-normal text-[11px] text-[var(--admin-text-muted)]">
                            raw: {ev.providerStatus}
                          </span>
                        ) : null}
                      </div>
                      <span className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                        {ev.source.toUpperCase()} · {new Date(ev.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">
                      Location: <span className="text-[var(--admin-text)]">{ev.location}</span>
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{ev.note}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Idempotent Webhook / Manual Status Processor */}
          <form
            onSubmit={handleRecordEvent}
            className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 text-xs h-fit"
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Webhook className="w-4 h-4" />
              <span>{isBn ? 'ট্র্যাকিং / ওয়েবহুক ইভেন্ট প্রসেসর' : 'Process Tracking / Webhook Event'}</span>
            </h3>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              Records normalized tracking updates, enforces webhook deduplication, and respects Two-Way Exchange receiving locks.
            </p>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Update Source</label>
              <select
                value={eventSource}
                onChange={(e) => setEventSource(e.target.value as 'api' | 'webhook' | 'manual')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="api">API Tracking Sync</option>
                <option value="webhook">Courier Webhook Payload</option>
                <option value="manual">Manual Dispatch Update</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Raw Provider Status</label>
              <select
                value={eventRawStatus}
                onChange={(e) => setEventRawStatus(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              >
                <option value="in_review">in_review (Booked)</option>
                <option value="Pickup_Requested">Pickup_Requested (Pickup Requested)</option>
                <option value="picked_up">picked_up (Picked Up)</option>
                <option value="in_transit">in_transit (In Transit)</option>
                <option value="at_destination_hub">at_destination_hub (Reached Hub)</option>
                <option value="out_for_delivery">out_for_delivery (Out for Delivery)</option>
                <option value="delivered">delivered (Delivered)</option>
                <option value="delivery_failed">delivery_failed (Delivery Failed)</option>
                <option value="return_initiated">return_initiated (Return Initiated)</option>
                <option value="returned">returned (Returned to Warehouse)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Location / Hub</label>
              <input
                required
                value={eventLocation}
                onChange={(e) => setEventLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Remarks / Note</label>
              <input
                required
                value={eventNote}
                onChange={(e) => setEventNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                Event Timestamp (Optional — tests webhook dedupe)
              </label>
              <input
                value={eventTimestamp}
                onChange={(e) => setEventTimestamp(e.target.value)}
                placeholder="Leave blank for current time"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[#0F2342] text-white keep-white font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Apply Tracking Event</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
