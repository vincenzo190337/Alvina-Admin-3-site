/**
 * ALVINA ERP - MULTI-CARRIER COURIER INTEGRATION & LOGISTICS SERVICE
 * Supports Steadfast, Pathao, RedX, eCourier, Sundarban, CarryBee, and Paperfly.
 * Manages Shipments, Pickups, Manifests, Returns, Failed Deliveries, Exceptions, Webhooks, and Sanitized API Logs.
 */

import {
  CourierReturnRecord,
  DeliveryExceptionRecord,
  DeliveryExceptionType,
  ExchangeRecord,
  FailedDeliveryCase,
  NormalizedShipmentStatus,
  Order,
  PickupRequestRecord,
  ShipmentManifestRecord,
  ShipmentRecord,
  ShipmentTrackingEventItem,
} from '../../types';
import { notificationService } from '../../services/notifications/notificationsService';
import { isDemoModeActive } from '../../utils/storage';
import {
  bulkDispatchCourierOnServer,
  cancelShipmentOnServer,
  dispatchCourierOnServer,
  handoverCourierManifestOnServer,
  recordCourierTrackingEventOnServer,
  resolveCourierExceptionOnServer,
  retryCourierApiLogOnServer,
  saveCourierExceptionOnServer,
  saveCourierManifestOnServer,
  saveCourierPickupOnServer,
  saveCourierReturnOnServer,
  ServerBootstrapPayload,
  testCourierOnServer,
  updateCourierPickupStatusOnServer,
  updateCourierReturnStatusOnServer,
  updateFailedDeliveryOnServer,
} from '../../services/api/backendSyncService';
import {
  COURIER_ADAPTERS,
  CourierProviderId,
  inferProviderId,
  maskSecret,
  normalizeProviderStatus,
  sanitizePayload,
} from './adapters';

export type { CourierProviderId };
export { COURIER_ADAPTERS, inferProviderId, maskSecret, normalizeProviderStatus, sanitizePayload };

export interface CourierAccountConfig {
  id: CourierProviderId;
  name: string;
  nameBn: string;
  apiUrl: string;
  apiKey: string;
  apiSecret?: string;
  clientId?: string;
  storeId?: string;
  webhookSecret?: string;
  isConnected: boolean;
  lastTestedAt?: string;
  supportedFeatures: string[];
  requiredFields: string[];
}

export interface CourierBookingPayload {
  orderId: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  district: string;
  area: string;
  parcelWeightKg: number;
  codAmount: number;
  deliveryCharge: number;
  itemDescription: string;
  specialInstructions?: string;
}

export interface CourierBookingResponse {
  success: boolean;
  consignmentId?: string;
  trackingCode?: string;
  provider: CourierProviderId;
  status: string;
  message: string;
  rawResponse?: any;
}

export interface CourierTrackingEvent {
  status: string;
  timestamp: string;
  location: string;
  note: string;
}

export interface CourierApiLog {
  id: string;
  provider: CourierProviderId;
  operation?: 'handshake' | 'booking' | 'tracking' | 'pickup' | 'cancel' | 'webhook' | 'cod';
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT';
  requestPayload: any;
  responsePayload: any;
  statusCode: number;
  timestamp: string;
  durationMs: number;
  orderId?: number;
  orderNumber?: string;
  idempotencyKey?: string;
  retryCount?: number;
  errorMessage?: string;
}

const STORAGE_KEY_CONFIGS = 'alvina_courier_configs_v2';
const STORAGE_KEY_LOGS = 'alvina_courier_api_logs_v2';
const STORAGE_KEY_SHIPMENTS = 'alvina_courier_shipments_v1';
const STORAGE_KEY_PICKUPS = 'alvina_courier_pickups_v1';
const STORAGE_KEY_MANIFESTS = 'alvina_courier_manifests_v1';
const STORAGE_KEY_RETURNS = 'alvina_courier_returns_v1';
const STORAGE_KEY_FAILED = 'alvina_courier_failed_v1';
const STORAGE_KEY_EXCEPTIONS = 'alvina_courier_exceptions_v1';
const STORAGE_KEY_WEBHOOK_DEDUPE = 'alvina_courier_webhook_dedupe_v1';

export const DEFAULT_COURIER_CONFIGS: Record<CourierProviderId, CourierAccountConfig> = {
  steadfast: {
    id: 'steadfast',
    name: 'Steadfast Courier',
    nameBn: 'স্টেডফাস্ট কুরিয়ার',
    apiUrl: 'https://portal.steadfast.com.bd/api/v1',
    apiKey: '',
    apiSecret: '',
    isConnected: false,
    supportedFeatures: COURIER_ADAPTERS.steadfast.supportedFeatures,
    requiredFields: COURIER_ADAPTERS.steadfast.requiredFields,
  },
  pathao: {
    id: 'pathao',
    name: 'Pathao Courier',
    nameBn: 'পাঠাও কুরিয়ার',
    apiUrl: 'https://api-hermes.pathao.com/aladdin/api/v1',
    apiKey: '',
    apiSecret: '',
    clientId: '',
    storeId: '',
    isConnected: false,
    supportedFeatures: COURIER_ADAPTERS.pathao.supportedFeatures,
    requiredFields: COURIER_ADAPTERS.pathao.requiredFields,
  },
  redx: {
    id: 'redx',
    name: 'RedX Logistics',
    nameBn: 'রেডএক্স লজিস্টিকস',
    apiUrl: 'https://openapi.redx.com.bd/v1.0.0-beta',
    apiKey: '',
    isConnected: false,
    supportedFeatures: COURIER_ADAPTERS.redx.supportedFeatures,
    requiredFields: COURIER_ADAPTERS.redx.requiredFields,
  },
  ecourier: {
    id: 'ecourier',
    name: 'eCourier',
    nameBn: 'ই-কুরিয়ার',
    apiUrl: 'https://backoffice.ecourier.com.bd/api',
    apiKey: '',
    apiSecret: '',
    isConnected: false,
    supportedFeatures: COURIER_ADAPTERS.ecourier.supportedFeatures,
    requiredFields: COURIER_ADAPTERS.ecourier.requiredFields,
  },
  sundarban: {
    id: 'sundarban',
    name: 'Sundarban Courier Service',
    nameBn: 'সুন্দরবন কুরিয়ার সার্ভিস',
    apiUrl: 'https://api.sundarbancourier.com/v1',
    apiKey: '',
    isConnected: false,
    supportedFeatures: COURIER_ADAPTERS.sundarban.supportedFeatures,
    requiredFields: COURIER_ADAPTERS.sundarban.requiredFields,
  },
  carrybee: {
    id: 'carrybee',
    name: 'CarryBee Delivery',
    nameBn: 'ক্যারিবি এক্সপ্রেস',
    apiUrl: 'https://api.carrybee.com/v1',
    apiKey: '',
    isConnected: false,
    supportedFeatures: COURIER_ADAPTERS.carrybee.supportedFeatures,
    requiredFields: COURIER_ADAPTERS.carrybee.requiredFields,
  },
  paperfly: {
    id: 'paperfly',
    name: 'Paperfly (Wings)',
    nameBn: 'পেপারফ্লাই',
    apiUrl: 'https://api.paperfly.com.bd/api/v1',
    apiKey: '',
    isConnected: false,
    supportedFeatures: COURIER_ADAPTERS.paperfly.supportedFeatures,
    requiredFields: COURIER_ADAPTERS.paperfly.requiredFields,
  },
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Failed to persist ${key}:`, e);
  }
}

function mapOrderStatusToShipmentStatus(orderStatus: string): NormalizedShipmentStatus {
  const s = (orderStatus || '').toLowerCase();
  if (s === 'delivered') return 'Delivered';
  if (s === 'shipped' || s === 'in transit') return 'In Transit';
  if (s === 'rts' || s === 'confirmed') return 'Booked';
  if (s === 'returned') return 'Returned to Warehouse';
  if (s === 'pending return') return 'Return Initiated';
  if (s === 'delivery failed') return 'Delivery Failed';
  if (s === 'cancelled') return 'Cancelled';
  return 'Booking Pending';
}

class CourierService {
  private emitAlertOnce(
    dedupeTag: string,
    title: string,
    message: string,
    severity: 'info' | 'success' | 'warning' | 'critical',
    actionUrl: string
  ) {
    try {
      const existing = notificationService.getNotifications();
      const recentMatch = existing.find(
        (n) =>
          n.metadata?.dedupeTag === dedupeTag &&
          Date.now() - new Date(n.timestamp).getTime() < 1000 * 60 * 10
      );
      if (recentMatch) return;
      notificationService.addNotification({
        title,
        message,
        module: 'courier',
        severity,
        actionUrl,
        metadata: { dedupeTag },
      });
    } catch {
      // non-fatal alert error
    }
  }

  getConfigs(): Record<CourierProviderId, CourierAccountConfig> {
    const stored = readStorage<Partial<Record<CourierProviderId, CourierAccountConfig>>>(
      STORAGE_KEY_CONFIGS,
      {}
    );
    return { ...DEFAULT_COURIER_CONFIGS, ...stored };
  }

  saveConfig(providerId: CourierProviderId, updates: Partial<CourierAccountConfig>): void {
    const current = this.getConfigs();
    const prev = current[providerId];
    const nextKey = updates.apiKey !== undefined ? updates.apiKey : prev.apiKey;
    const nextSecret = updates.apiSecret !== undefined ? updates.apiSecret : prev.apiSecret;
    const nextClient = updates.clientId !== undefined ? updates.clientId : prev.clientId;
    current[providerId] = {
      ...prev,
      ...updates,
      isConnected:
        updates.isConnected !== undefined
          ? updates.isConnected
          : Boolean(nextKey || nextSecret || nextClient),
    };
    writeStorage(STORAGE_KEY_CONFIGS, current);
  }

  hydrateFromServerBootstrap(payload?: Partial<ServerBootstrapPayload> | null): void {
    if (!payload || isDemoModeActive()) return;

    if (Array.isArray(payload.couriers)) {
      const nextConfigs = { ...DEFAULT_COURIER_CONFIGS };
      payload.couriers.forEach((c) => {
        const pid = inferProviderId(c.providerId || c.name);
        const base = nextConfigs[pid] || DEFAULT_COURIER_CONFIGS.steadfast;
        nextConfigs[pid] = {
          ...base,
          name: c.name || base.name,
          apiUrl: c.baseUrl || base.apiUrl,
          apiKey: c.apiKey || '',
          apiSecret: c.token || '',
          clientId: c.clientId || '',
          storeId: c.storeId || '',
          isConnected:
            c.connectionStatus === 'Connected' ||
            (c.status === 'Active' && Boolean(c.hasCredentials || c.apiKey || c.token || c.clientId)),
          lastTestedAt: c.lastSyncAt || base.lastTestedAt,
        };
      });
      writeStorage(STORAGE_KEY_CONFIGS, nextConfigs);
    }

    if (Array.isArray(payload.shipments)) {
      this.saveShipments(payload.shipments);
    }
    if (Array.isArray(payload.courierPickups)) {
      this.savePickups(payload.courierPickups);
    }
    if (Array.isArray(payload.courierManifests)) {
      this.saveManifests(payload.courierManifests);
    }
    if (Array.isArray(payload.courierReturns)) {
      this.saveCourierReturns(payload.courierReturns);
    }
    if (Array.isArray(payload.failedDeliveries)) {
      this.saveFailedDeliveries(payload.failedDeliveries);
    }
    if (Array.isArray(payload.courierExceptions)) {
      this.saveDeliveryExceptions(payload.courierExceptions);
    }
    if (Array.isArray(payload.courierApiLogs)) {
      writeStorage(STORAGE_KEY_LOGS, payload.courierApiLogs);
    }
  }

  getApiLogs(): CourierApiLog[] {
    return readStorage<CourierApiLog[]>(STORAGE_KEY_LOGS, []);
  }

  saveApiLogs(logs: CourierApiLog[]): void {
    writeStorage(STORAGE_KEY_LOGS, logs.slice(0, 300));
  }

  logApiCall(log: Omit<CourierApiLog, 'id' | 'timestamp'>): CourierApiLog {
    const fullLog: CourierApiLog = {
      ...log,
      requestPayload: sanitizePayload(log.requestPayload),
      responsePayload: sanitizePayload(log.responsePayload),
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    const logs = [fullLog, ...this.getApiLogs()].slice(0, 300);
    writeStorage(STORAGE_KEY_LOGS, logs);
    return fullLog;
  }

  async testConnection(providerId: CourierProviderId): Promise<{ success: boolean; message: string }> {
    if (!isDemoModeActive()) {
      const res = await testCourierOnServer(providerId);
      if (Array.isArray(res.courierApiLogs)) {
        this.saveApiLogs(res.courierApiLogs);
      }
      if (Array.isArray(res.couriers)) {
        this.hydrateFromServerBootstrap({ couriers: res.couriers });
      } else {
        this.saveConfig(providerId, { lastTestedAt: new Date().toISOString(), isConnected: res.ok });
      }
      return {
        success: res.ok,
        message: res.message || res.error || 'Connection test finished.',
      };
    }

    const config = this.getConfigs()[providerId];
    const adapter = COURIER_ADAPTERS[providerId];
    if (!config || (!config.apiKey && !config.apiSecret && !config.clientId)) {
      this.logApiCall({
        provider: providerId,
        operation: 'handshake',
        endpoint: `${config?.apiUrl || adapter.defaultBaseUrl}${adapter.endpoints.authCheck}`,
        method: 'GET',
        requestPayload: { check: 'credentials_missing' },
        responsePayload: { status: 401, message: 'Credentials not configured' },
        statusCode: 401,
        durationMs: 18,
        errorMessage: 'API credentials are not configured',
      });
      return {
        success: false,
        message: `${config?.name || providerId} API Key/credentials are not configured yet.`,
      };
    }

    const startTime = Date.now();
    await new Promise((r) => setTimeout(r, 250));
    const duration = Date.now() - startTime;

    this.logApiCall({
      provider: providerId,
      operation: 'handshake',
      endpoint: `${config.apiUrl}${adapter.endpoints.authCheck}`,
      method: 'GET',
      requestPayload: {
        headers: adapter.buildAuthHeaders({
          apiKey: config.apiKey,
          apiSecret: config.apiSecret,
          clientId: config.clientId,
          storeId: config.storeId,
        }),
      },
      responsePayload: {
        status: 200,
        mode: 'demo-credential-validation',
        message: 'Demo Mode adapter validation',
      },
      statusCode: 200,
      durationMs: duration,
    });

    this.saveConfig(providerId, { lastTestedAt: new Date().toISOString(), isConnected: true });

    return {
      success: true,
      message: `${config.name} configuration verified (${duration}ms).`,
    };
  }

  async createBooking(
    providerId: CourierProviderId,
    payload: CourierBookingPayload
  ): Promise<CourierBookingResponse> {
    const config = this.getConfigs()[providerId];
    const adapter = COURIER_ADAPTERS[providerId];
    const prefix = providerId.slice(0, 2).toUpperCase();
    const generatedConsignment = `${prefix}-${Date.now().toString().slice(-6)}`;
    const generatedTracking = `TRK-${Math.floor(100000 + Math.random() * 900000)}`;
    const formattedRequest = adapter.formatBookingPayload({
      invoice: payload.orderNumber,
      recipientName: payload.customerName,
      recipientPhone: payload.customerPhone,
      recipientAddress: payload.customerAddress,
      city: payload.district,
      zone: payload.area,
      area: payload.area,
      codAmount: payload.codAmount,
      weightKg: payload.parcelWeightKg,
      itemDescription: payload.itemDescription,
      note: payload.specialInstructions,
      storeId: config?.storeId,
    });

    this.logApiCall({
      provider: providerId,
      operation: 'booking',
      orderId: payload.orderId,
      orderNumber: payload.orderNumber,
      idempotencyKey: `book:${providerId}:${payload.orderId}:${Date.now()}`,
      endpoint: `${config?.apiUrl || adapter.defaultBaseUrl}${adapter.endpoints.createBooking}`,
      method: 'POST',
      requestPayload: formattedRequest,
      responsePayload: {
        consignment_id: generatedConsignment,
        tracking_code: generatedTracking,
        status: 'in_review',
      },
      statusCode: 200,
      durationMs: 280,
    });

    return {
      success: true,
      consignmentId: generatedConsignment,
      trackingCode: generatedTracking,
      provider: providerId,
      status: 'Booked',
      message: `${config?.name || adapter.name} parcel booked (CN #${generatedConsignment})`,
      rawResponse: {
        consignment_id: generatedConsignment,
        tracking_code: generatedTracking,
        status: 'in_review',
      },
    };
  }

  getTrackingEvents(trackingCode: string): CourierTrackingEvent[] {
    const shipment = this.getShipments().find(
      (s) =>
        s.trackingCode.toLowerCase() === trackingCode.toLowerCase() ||
        s.consignmentId.toLowerCase() === trackingCode.toLowerCase() ||
        s.orderNumber.toLowerCase() === trackingCode.toLowerCase() ||
        `#${s.orderId}` === trackingCode
    );
    if (shipment && shipment.timeline.length > 0) {
      return shipment.timeline.map((t) => ({
        status: t.status,
        timestamp: t.timestamp,
        location: t.location,
        note: t.note,
      }));
    }
    return [
      {
        status: 'No Tracking Events Yet',
        location: 'Dispatch Ledger',
        timestamp: new Date().toISOString(),
        note: `No synced tracking events recorded yet for "${trackingCode}". Click Sync Tracking to fetch or log an update.`,
      },
    ];
  }

  // =========================================================================
  // SHIPMENT, PICKUP, MANIFEST, RETURN, FAILED DELIVERY & EXCEPTION RECORDS
  // =========================================================================

  getShipments(): ShipmentRecord[] {
    return readStorage<ShipmentRecord[]>(STORAGE_KEY_SHIPMENTS, []);
  }

  saveShipments(items: ShipmentRecord[]): void {
    writeStorage(STORAGE_KEY_SHIPMENTS, items);
  }

  getPickups(): PickupRequestRecord[] {
    return readStorage<PickupRequestRecord[]>(STORAGE_KEY_PICKUPS, []);
  }

  savePickups(items: PickupRequestRecord[]): void {
    writeStorage(STORAGE_KEY_PICKUPS, items);
  }

  getManifests(): ShipmentManifestRecord[] {
    return readStorage<ShipmentManifestRecord[]>(STORAGE_KEY_MANIFESTS, []);
  }

  saveManifests(items: ShipmentManifestRecord[]): void {
    writeStorage(STORAGE_KEY_MANIFESTS, items);
  }

  getCourierReturns(): CourierReturnRecord[] {
    return readStorage<CourierReturnRecord[]>(STORAGE_KEY_RETURNS, []);
  }

  saveCourierReturns(items: CourierReturnRecord[]): void {
    writeStorage(STORAGE_KEY_RETURNS, items);
  }

  getFailedDeliveries(): FailedDeliveryCase[] {
    return readStorage<FailedDeliveryCase[]>(STORAGE_KEY_FAILED, []);
  }

  saveFailedDeliveries(items: FailedDeliveryCase[]): void {
    writeStorage(STORAGE_KEY_FAILED, items);
  }

  getDeliveryExceptions(): DeliveryExceptionRecord[] {
    return readStorage<DeliveryExceptionRecord[]>(STORAGE_KEY_EXCEPTIONS, []);
  }

  saveDeliveryExceptions(items: DeliveryExceptionRecord[]): void {
    writeStorage(STORAGE_KEY_EXCEPTIONS, items);
  }

  /**
   * Non-destructively mirrors existing real orders and exchanges into ShipmentRecord / Return / FailedDelivery
   * without inventing fake orders or overriding user-modified shipment records.
   */
  syncFromOrdersAndExchanges(orders: Order[], exchanges: ExchangeRecord[] = []): ShipmentRecord[] {
    if (!isDemoModeActive()) {
      const existing = [...this.getShipments()];
      let changed = false;
      const exchangeByOrderId = new Map<number, ExchangeRecord>();
      exchanges.forEach((ex) => {
        if (ex.replacementOrderId) exchangeByOrderId.set(ex.replacementOrderId, ex);
        const numericOrder = Number(String(ex.orderId).replace(/\D/g, ''));
        if (numericOrder) exchangeByOrderId.set(numericOrder, ex);
      });
      const activeOrders = orders.filter((o) => !o.deletedAt);
      const updated = existing.map((shp) => {
        const ord = activeOrders.find((o) => o.id === shp.orderId);
        const linkedEx = shp.linkedExchangeId
          ? exchanges.find((ex) => ex.id === shp.linkedExchangeId)
          : ord?.linkedExchangeId
          ? exchanges.find((ex) => ex.id === ord.linkedExchangeId)
          : exchangeByOrderId.get(shp.orderId);
        const locked = Boolean(
          linkedEx &&
            (ord?.isExchangeReplacement || linkedEx.replacementOrderId === shp.orderId) &&
            linkedEx.deliveryStatusLocked !== false &&
            !linkedEx.receivedAccepted
        );
        if (shp.exchangeDeliveryLocked !== locked) {
          changed = true;
          return { ...shp, exchangeDeliveryLocked: locked };
        }
        return shp;
      });
      if (changed) {
        this.saveShipments(updated);
      }
      return updated;
    }

    const activeOrders = orders.filter((o) => !o.deletedAt);
    const shipments = [...this.getShipments()];
    let shipmentsChanged = false;

    const exchangeByOrderId = new Map<number, ExchangeRecord>();
    exchanges.forEach((ex) => {
      if (ex.replacementOrderId) exchangeByOrderId.set(ex.replacementOrderId, ex);
      const numericOrder = Number(String(ex.orderId).replace(/\D/g, ''));
      if (numericOrder) exchangeByOrderId.set(numericOrder, ex);
    });

    for (const order of activeOrders) {
      if (
        !order.courierConsignmentId &&
        !order.courierTrackingCode &&
        !order.isUploadedToCourier &&
        !order.courierService
      ) {
        continue;
      }
      if (order.deliveryMethod === 'Pickup' || order.courierService === 'Showroom Pickup') continue;

      const existingIdx = shipments.findIndex((s) => s.orderId === order.id && s.shipmentStatus !== 'Cancelled');
      const linkedEx =
        order.linkedExchangeId
          ? exchanges.find((ex) => ex.id === order.linkedExchangeId)
          : exchangeByOrderId.get(order.id);
      const isReplacementLock = Boolean(
        linkedEx &&
          (order.isExchangeReplacement || linkedEx.replacementOrderId === order.id) &&
          linkedEx.deliveryStatusLocked !== false &&
          !linkedEx.receivedAccepted
      );

      if (existingIdx === -1 && (order.courierConsignmentId || order.courierTrackingCode || order.isUploadedToCourier)) {
        const providerId = inferProviderId(order.courierService);
        const normStatus = mapOrderStatusToShipmentStatus(order.status);
        const createdIso = order.courierSentAt || order.date || new Date().toISOString();
        const record: ShipmentRecord = {
          id: `SHP-${order.id}`,
          orderId: order.id,
          orderNumber: order.orderNumber || String(order.id),
          customerName: order.customer,
          customerPhone: order.phone,
          deliveryAddress: order.address,
          district: order.district || order.customArea || order.area,
          area: order.area,
          orderSource: order.source,
          courierId: providerId,
          courierName: order.courierService || COURIER_ADAPTERS[providerId].name,
          consignmentId: order.courierConsignmentId || `CN-${order.id}`,
          trackingCode: order.courierTrackingCode || `TRK-${order.id}`,
          shipmentDate: createdIso.slice(0, 10),
          parcelWeightKg: 0.5,
          codAmount: Math.max(0, Number(order.total || 0) - Number(order.advance || 0)),
          deliveryCharge: Number(order.charge || 0),
          shipmentStatus: normStatus,
          trackingStatus: order.courierStatus || order.status,
          providerRawStatus: order.courierStatus || order.status,
          lastTrackingUpdate: order.updatedAt || createdIso,
          lastSyncTimestamp: order.courierSentAt || createdIso,
          timeline: [
            {
              id: `ev-${order.id}-1`,
              status: normStatus,
              providerStatus: order.courierStatus || order.status,
              timestamp: createdIso,
              location: order.district || order.area || 'Dhaka Hub',
              note: `Synced from order #${order.orderNumber || order.id}`,
              source: 'manual',
            },
          ],
          linkedExchangeId: linkedEx?.id || order.linkedExchangeId,
          exchangeLeg: order.isExchangeReplacement ? 'replacement' : linkedEx ? 'original' : undefined,
          originalOrderId: order.originalOrderId || linkedEx?.originalOrderId,
          exchangeDeliveryLocked: isReplacementLock,
          createdAt: createdIso,
          updatedAt: order.updatedAt || createdIso,
        };
        shipments.unshift(record);
        shipmentsChanged = true;
      } else if (existingIdx >= 0) {
        if (shipments[existingIdx].exchangeDeliveryLocked !== isReplacementLock) {
          shipments[existingIdx] = {
            ...shipments[existingIdx],
            exchangeDeliveryLocked: isReplacementLock,
          };
          shipmentsChanged = true;
        }
      }
    }

    if (shipmentsChanged) {
      this.saveShipments(shipments);
    }

    // Mirror Two-Way Exchange Return Consignments & Returned Orders into CourierReturns if missing
    const returns = [...this.getCourierReturns()];
    let returnsChanged = false;
    for (const order of activeOrders) {
      if (order.status === 'Returned' || order.status === 'Pending Return') {
        const exists = returns.some((r) => r.orderId === order.id);
        if (!exists) {
          returns.unshift({
            id: `RET-${order.id}`,
            returnCode: `RT-${order.orderNumber || order.id}`,
            orderId: order.id,
            orderNumber: order.orderNumber || String(order.id),
            shipmentId: `SHP-${order.id}`,
            courierName: order.courierService || 'Personal Delivery',
            originalConsignmentId: order.courierConsignmentId || `CN-${order.id}`,
            returnConsignmentId: `RCN-${order.courierConsignmentId || order.id}`,
            customerName: order.customer,
            customerPhone: order.phone,
            returnReason: order.note || 'Customer Return / Undelivered',
            returnStatus: order.status === 'Returned' ? 'Received at Warehouse' : 'In Transit',
            returnDate: (order.updatedAt || order.date || new Date().toISOString()).slice(0, 10),
            linkedExchangeId: order.linkedExchangeId,
            history: [
              {
                timestamp: order.updatedAt || new Date().toISOString(),
                status: order.status === 'Returned' ? 'Received at Warehouse' : 'In Transit',
                actor: 'System Sync',
                note: 'Synced from order return status',
              },
            ],
          });
          returnsChanged = true;
        }
      }
    }
    for (const ex of exchanges) {
      if (ex.returnConsignment?.consignmentId) {
        const exists = returns.some((r) => r.linkedExchangeId === ex.id);
        if (!exists) {
          returns.unshift({
            id: `RET-EX-${ex.id}`,
            returnCode: ex.exchangeNumber || `EX-${ex.id}`,
            orderId: ex.replacementOrderId || ex.id,
            orderNumber: ex.orderId,
            courierName: ex.returnConsignment.courierName || ex.returnConsignment.courier || 'Courier Return',
            originalConsignmentId: ex.originalConsignment?.consignmentId || ex.orderId,
            returnConsignmentId: ex.returnConsignment.consignmentId,
            customerName: ex.customer,
            customerPhone: ex.phone,
            returnReason: `Two-Way Exchange Return (${ex.oldDress} → ${ex.newDress})`,
            returnStatus: ex.receivedAccepted ? 'Inspected' : ex.receivedBy ? 'Received at Warehouse' : 'In Transit',
            returnDate: (ex.createdAt || new Date().toISOString()).slice(0, 10),
            assignedReceivingStaff: ex.assignedReceivingStaffName,
            receivedBy: ex.receivedBy,
            linkedExchangeId: ex.id,
            history: [
              {
                timestamp: ex.updatedAt || ex.createdAt || new Date().toISOString(),
                status: ex.twoWayStatus || ex.status,
                actor: ex.receivedBy || 'Exchange Pipeline',
                note: 'Separated Return Consignment for Two-Way Exchange',
              },
            ],
          });
          returnsChanged = true;
        }
      }
    }
    if (returnsChanged) this.saveCourierReturns(returns);

    // Mirror Delivery Failed orders into FailedDeliveryCase if missing
    const failedCases = [...this.getFailedDeliveries()];
    let failedChanged = false;
    for (const order of activeOrders) {
      if (order.status === 'Delivery Failed') {
        const exists = failedCases.some((f) => f.orderId === order.id);
        if (!exists) {
          failedCases.unshift({
            id: `FAIL-${order.id}`,
            orderId: order.id,
            orderNumber: order.orderNumber || String(order.id),
            shipmentId: `SHP-${order.id}`,
            courierName: order.courierService || 'Assigned Courier',
            customerName: order.customer,
            customerPhone: order.phone,
            failedReason: order.note || 'Delivery attempt unsuccessful',
            attemptCount: 1,
            lastAttemptDate: (order.updatedAt || order.date || new Date().toISOString()).slice(0, 10),
            customerContactStatus: 'Not Contacted',
            nextAction: 'Contact Customer',
            updatedAt: new Date().toISOString(),
          });
          failedChanged = true;
        }
      }
    }
    if (failedChanged) this.saveFailedDeliveries(failedCases);

    return shipments;
  }

  /**
   * Books a single shipment with strict duplicate-booking protection.
   */
  async createShipmentForOrder(
    order: Order,
    providerId: CourierProviderId,
    overrides?: {
      parcelWeightKg?: number;
      codAmount?: number;
      deliveryCharge?: number;
      district?: string;
      area?: string;
      specialInstructions?: string;
      manualConsignmentId?: string;
      manualTrackingCode?: string;
      courierName?: string;
    },
    actor = 'Admin',
    allowRebook = false
  ): Promise<{ success: boolean; shipment?: ShipmentRecord; order?: Order; message: string }> {
    const shipments = this.getShipments();
    const existingActive = shipments.find(
      (s) => s.orderId === order.id && s.shipmentStatus !== 'Cancelled'
    );
    if (existingActive && !allowRebook) {
      return {
        success: false,
        shipment: existingActive,
        message: `Duplicate booking blocked: Order #${order.orderNumber || order.id} already has active consignment ${existingActive.consignmentId} (${existingActive.courierName}).`,
      };
    }

    const phone = (order.phone || '').trim();
    const address = (order.address || '').trim();
    if (!phone || !address) {
      return {
        success: false,
        message: `Validation failed for Order #${order.orderNumber || order.id}: Customer phone and delivery address are required.`,
      };
    }

    const codAmount =
      overrides?.codAmount !== undefined
        ? Math.max(0, overrides.codAmount)
        : Math.max(0, Number(order.total || 0) - Number(order.advance || 0));
    const deliveryCharge =
      overrides?.deliveryCharge !== undefined ? Math.max(0, overrides.deliveryCharge) : Number(order.charge || 0);
    const weightKg = Math.max(0.1, overrides?.parcelWeightKg || 0.5);

    if (!isDemoModeActive()) {
      const serverRes = await dispatchCourierOnServer({
        orderId: order.id,
        providerId,
        courierName: overrides?.courierName,
        parcelWeightKg: weightKg,
        codAmount,
        deliveryCharge,
        district: overrides?.district || order.district || order.customArea || order.area || 'Dhaka',
        area: overrides?.area || order.area || 'Inside Dhaka',
        specialInstructions: overrides?.specialInstructions || order.note,
        manual_consignment_id: overrides?.manualConsignmentId,
        manual_tracking_code: overrides?.manualTrackingCode,
        allowRebook,
      });

      if (!serverRes.ok || !serverRes.shipment) {
        return {
          success: false,
          message: serverRes.error || `Booking failed for Order #${order.orderNumber || order.id}.`,
        };
      }

      const shp = serverRes.shipment;
      const now = new Date().toISOString();
      const nextShipments = allowRebook
        ? [
            shp,
            ...shipments
              .filter((s) => s.id !== shp.id)
              .map((s) =>
                s.orderId === order.id && s.shipmentStatus !== 'Cancelled'
                  ? { ...s, shipmentStatus: 'Cancelled' as NormalizedShipmentStatus, updatedAt: now }
                  : s
              ),
          ]
        : [shp, ...shipments.filter((s) => s.id !== shp.id)];

      this.saveShipments(nextShipments);
      return {
        success: true,
        shipment: shp,
        order: serverRes.order,
        message: `${shp.courierName} parcel booked (CN #${shp.consignmentId})`,
      };
    }

    const res = await this.createBooking(providerId, {
      orderId: order.id,
      orderNumber: order.orderNumber || String(order.id),
      customerName: order.customer,
      customerPhone: phone,
      customerAddress: address,
      district: overrides?.district || order.district || order.customArea || order.area || 'Dhaka',
      area: overrides?.area || order.area || 'Inside Dhaka',
      parcelWeightKg: weightKg,
      codAmount,
      deliveryCharge,
      itemDescription: (order.items || []).map((i) => `${i.name} x${i.qty}`).join(', '),
      specialInstructions: overrides?.specialInstructions || order.note,
    });

    if (!res.success || !res.consignmentId) {
      this.emitAlertOnce(
        `book-fail-${order.id}`,
        'Courier Booking Failed',
        `Order #${order.orderNumber || order.id} failed booking via ${providerId}: ${res.message}`,
        'critical',
        'courier_shipments'
      );
      return { success: false, message: res.message };
    }

    const now = new Date().toISOString();
    const adapter = COURIER_ADAPTERS[providerId];
    const newShipment: ShipmentRecord = {
      id: `SHP-${order.id}-${Date.now().toString().slice(-4)}`,
      orderId: order.id,
      orderNumber: order.orderNumber || String(order.id),
      customerName: order.customer,
      customerPhone: phone,
      deliveryAddress: address,
      district: overrides?.district || order.district || order.customArea || order.area,
      area: overrides?.area || order.area,
      orderSource: order.source,
      courierId: providerId,
      courierName: this.getConfigs()[providerId]?.name || adapter.name,
      consignmentId: res.consignmentId,
      trackingCode: res.trackingCode || res.consignmentId,
      shipmentDate: now.slice(0, 10),
      parcelWeightKg: weightKg,
      codAmount,
      deliveryCharge,
      shipmentStatus: 'Booked',
      trackingStatus: 'Booked',
      providerRawStatus: 'in_review',
      lastTrackingUpdate: now,
      lastSyncTimestamp: now,
      timeline: [
        {
          id: `ev-${Date.now()}`,
          status: 'Booked',
          providerStatus: 'in_review',
          timestamp: now,
          location: 'Merchant Dispatch Desk',
          note: `Parcel booked with ${adapter.name} (${res.consignmentId}) by ${actor}`,
          source: 'api',
          rawResponse: sanitizePayload(res.rawResponse),
        },
      ],
      linkedExchangeId: order.linkedExchangeId,
      exchangeLeg: order.isExchangeReplacement ? 'replacement' : undefined,
      originalOrderId: order.originalOrderId,
      exchangeDeliveryLocked: Boolean(order.isExchangeReplacement && order.linkedExchangeId),
      apiResponseSummary: `200 OK · CN ${res.consignmentId}`,
      bookedBy: actor,
      createdAt: now,
      updatedAt: now,
    };

    const nextShipments = allowRebook
      ? [
          newShipment,
          ...shipments.map((s) =>
            s.orderId === order.id && s.shipmentStatus !== 'Cancelled'
              ? { ...s, shipmentStatus: 'Cancelled' as NormalizedShipmentStatus, updatedAt: now }
              : s
          ),
        ]
      : [newShipment, ...shipments];

    this.saveShipments(nextShipments);
    this.emitAlertOnce(
      `book-ok-${order.id}`,
      'Shipment Booked',
      `Order #${newShipment.orderNumber} booked via ${newShipment.courierName} (CN: ${newShipment.consignmentId}).`,
      'success',
      'courier_shipments'
    );

    return { success: true, shipment: newShipment, message: res.message };
  }

  /**
   * Processes bulk bookings with per-order validation & partial failure isolation.
   */
  async bulkBookOrders(
    orders: Order[],
    providerId: CourierProviderId,
    weightKg = 0.5,
    actor = 'Admin'
  ): Promise<{
    succeeded: ShipmentRecord[];
    failed: { order: Order; reason: string }[];
  }> {
    if (!isDemoModeActive()) {
      const serverRes = await bulkDispatchCourierOnServer({
        orderIds: orders.map((o) => o.id),
        providerId,
        parcelWeightKg: weightKg,
      });
      if (!serverRes.ok && (!serverRes.succeeded || serverRes.succeeded.length === 0)) {
        return {
          succeeded: [],
          failed: orders.map((order) => ({
            order,
            reason: serverRes.error || 'Bulk courier booking failed on server.',
          })),
        };
      }
      const succeeded = serverRes.succeeded || [];
      if (succeeded.length > 0) {
        const existingIds = new Set(succeeded.map((s) => s.id));
        this.saveShipments([...succeeded, ...this.getShipments().filter((s) => !existingIds.has(s.id))]);
      }
      const failed = (serverRes.failed || [])
        .map((f) => {
          const order = orders.find((o) => o.id === f.orderId) || orders[0];
          return order ? { order, reason: f.reason } : null;
        })
        .filter((x): x is { order: Order; reason: string } => Boolean(x));

      return { succeeded, failed };
    }

    const succeeded: ShipmentRecord[] = [];
    const failed: { order: Order; reason: string }[] = [];

    for (const order of orders) {
      const result = await this.createShipmentForOrder(
        order,
        providerId,
        { parcelWeightKg: weightKg },
        actor,
        false
      );
      if (result.success && result.shipment) {
        succeeded.push(result.shipment);
      } else {
        failed.push({ order, reason: result.message });
      }
    }

    if (failed.length > 0) {
      this.emitAlertOnce(
        `bulk-partial-${Date.now()}`,
        'Bulk Booking Completed with Exceptions',
        `${succeeded.length} booked successfully, ${failed.length} skipped or failed.`,
        'warning',
        'courier_shipments'
      );
    }
    return { succeeded, failed };
  }

  async cancelShipment(
    shipmentId: string,
    actor = 'Admin',
    reason = 'Cancelled from Shipments Console'
  ): Promise<{ success: boolean; message: string; shipment?: ShipmentRecord }> {
    const shipments = this.getShipments();
    const target = shipments.find((s) => s.id === shipmentId);
    if (!target) return { success: false, message: 'Shipment record not found.' };
    if (target.shipmentStatus === 'Delivered' || target.shipmentStatus === 'Cancelled') {
      return { success: false, message: `Cannot cancel a shipment in ${target.shipmentStatus} state.` };
    }

    if (!isDemoModeActive()) {
      const res = await cancelShipmentOnServer(shipmentId, reason);
      if (!res.ok || !res.shipment) {
        return { success: false, message: res.error || 'Failed to cancel shipment on server.' };
      }
      this.saveShipments(shipments.map((s) => (s.id === shipmentId ? res.shipment! : s)));
      return {
        success: true,
        shipment: res.shipment,
        message: res.message || `Cancelled ${res.shipment.consignmentId}.`,
      };
    }

    const providerId = inferProviderId(target.courierId || target.courierName);
    const adapter = COURIER_ADAPTERS[providerId];
    const now = new Date().toISOString();

    if (adapter.capabilities.supportsCancellation) {
      this.logApiCall({
        provider: providerId,
        operation: 'cancel',
        orderId: target.orderId,
        orderNumber: target.orderNumber,
        endpoint: `${adapter.defaultBaseUrl}${adapter.endpoints.cancelBooking || '/cancel'}`,
        method: 'POST',
        requestPayload: { consignment_id: target.consignmentId, reason },
        responsePayload: { status: 'cancelled', message: 'Cancellation recorded' },
        statusCode: 200,
        durationMs: 190,
      });
    }

    const updated: ShipmentRecord = {
      ...target,
      shipmentStatus: 'Cancelled',
      trackingStatus: 'Cancelled',
      courierRemarks: reason,
      updatedAt: now,
      timeline: [
        ...target.timeline,
        {
          id: `ev-cancel-${Date.now()}`,
          status: 'Cancelled',
          providerStatus: 'cancelled',
          timestamp: now,
          location: 'Merchant Admin',
          note: `${reason} (by ${actor})${adapter.capabilities.supportsCancellation ? '' : ' — Local/Manual cancel (carrier API does not support remote cancellation)'}`,
          source: 'manual',
        },
      ],
    };
    this.saveShipments(shipments.map((s) => (s.id === shipmentId ? updated : s)));
    return {
      success: true,
      shipment: updated,
      message: adapter.capabilities.supportsCancellation
        ? `Cancelled ${target.consignmentId} via ${adapter.name}.`
        : `${target.consignmentId} marked Cancelled locally (${adapter.name} does not expose cancel API; notify hub if already picked up).`,
    };
  }

  async createPickupRequest(input: {
    courierId: CourierProviderId;
    pickupLocation: string;
    pickupAddress: string;
    pickupContact: string;
    pickupPhone: string;
    shipmentIds: string[];
    pickupDate: string;
    notes?: string;
    actor: string;
  }): Promise<{ success: boolean; pickup?: PickupRequestRecord; message?: string }> {
    if (!isDemoModeActive()) {
      const res = await saveCourierPickupOnServer({
        courierId: input.courierId,
        pickupLocation: input.pickupLocation,
        pickupAddress: input.pickupAddress,
        pickupContact: input.pickupContact,
        pickupPhone: input.pickupPhone,
        shipmentIds: input.shipmentIds,
        pickupDate: input.pickupDate,
        notes: input.notes,
      });
      if (!res.ok || !res.pickup) {
        return { success: false, message: res.error || 'Failed to save pickup request.' };
      }
      this.savePickups([res.pickup, ...this.getPickups().filter((p) => p.id !== res.pickup!.id)]);
      const now = new Date().toISOString();
      this.saveShipments(
        this.getShipments().map((s) =>
          input.shipmentIds.includes(s.id) && s.shipmentStatus === 'Booked'
            ? { ...s, pickupRequestId: res.pickup!.id, shipmentStatus: 'Pickup Requested', trackingStatus: 'Pickup Requested', updatedAt: now }
            : s
        )
      );
      return { success: true, pickup: res.pickup };
    }

    const adapter = COURIER_ADAPTERS[input.courierId];
    const pickupMode = adapter.capabilities.supportsApiPickup ? 'API' : 'Manual';
    const now = new Date().toISOString();
    const record: PickupRequestRecord = {
      id: `PKP-${Date.now()}`,
      pickupReferenceId: `${input.courierId.slice(0, 3).toUpperCase()}-PK-${Date.now().toString().slice(-5)}`,
      courierId: input.courierId,
      courierName: adapter.name,
      pickupMode,
      pickupLocation: input.pickupLocation,
      pickupAddress: input.pickupAddress,
      pickupContact: input.pickupContact,
      pickupPhone: input.pickupPhone,
      shipmentIds: input.shipmentIds,
      status: 'Requested',
      pickupDate: input.pickupDate,
      notes: input.notes,
      createdAt: now,
      createdBy: input.actor,
    };

    if (pickupMode === 'API' && adapter.endpoints.pickupRequest) {
      this.logApiCall({
        provider: input.courierId,
        operation: 'pickup',
        endpoint: `${adapter.defaultBaseUrl}${adapter.endpoints.pickupRequest}`,
        method: 'POST',
        requestPayload: {
          pickup_location: input.pickupLocation,
          shipment_count: input.shipmentIds.length,
          pickup_date: input.pickupDate,
        },
        responsePayload: { pickup_reference: record.pickupReferenceId, status: 'Requested' },
        statusCode: 200,
        durationMs: 220,
      });
    }

    const shipments = this.getShipments().map((s) =>
      input.shipmentIds.includes(s.id) && s.shipmentStatus === 'Booked'
        ? {
            ...s,
            pickupRequestId: record.id,
            shipmentStatus: 'Pickup Requested' as NormalizedShipmentStatus,
            trackingStatus: 'Pickup Requested',
            updatedAt: now,
            timeline: [
              ...s.timeline,
              {
                id: `ev-pkp-${Date.now()}-${s.id}`,
                status: 'Pickup Requested' as NormalizedShipmentStatus,
                timestamp: now,
                location: input.pickupLocation,
                note: `${pickupMode} pickup request ${record.pickupReferenceId} created by ${input.actor}`,
                source: pickupMode === 'API' ? ('api' as const) : ('manual' as const),
              },
            ],
          }
        : s
    );
    this.saveShipments(shipments);
    this.savePickups([record, ...this.getPickups()]);
    return { success: true, pickup: record };
  }

  async updatePickupStatus(
    pickupId: string,
    status: PickupRequestRecord['status'],
    failureReason?: string
  ): Promise<{ success: boolean; pickups: PickupRequestRecord[]; message?: string }> {
    if (!isDemoModeActive()) {
      const res = await updateCourierPickupStatusOnServer(pickupId, status, failureReason);
      if (!res.ok || !res.pickup) {
        return { success: false, pickups: this.getPickups(), message: res.error || 'Failed to update pickup status.' };
      }
      const next = this.getPickups().map((p) => (p.id === pickupId ? res.pickup! : p));
      this.savePickups(next);
      return { success: true, pickups: next };
    }

    const next = this.getPickups().map((p) =>
      p.id === pickupId ? { ...p, status, failureReason: failureReason || p.failureReason } : p
    );
    this.savePickups(next);
    if (status === 'Failed') {
      const target = next.find((p) => p.id === pickupId);
      if (target) {
        await this.createDeliveryException({
          orderId: 0,
          orderNumber: target.pickupReferenceId,
          courierName: target.courierName,
          exceptionType: 'Courier Pickup Failure',
          description: failureReason || `Pickup request ${target.pickupReferenceId} failed at ${target.pickupLocation}`,
          assignedStaff: target.createdBy,
        });
      }
    }
    return { success: true, pickups: next };
  }

  /**
   * Creates a manifest in Ready state WITHOUT marking parcels Picked Up.
   */
  async createManifest(input: {
    courierName: string;
    pickupLocation: string;
    shipmentIds: string[];
    actor: string;
  }): Promise<{ success: boolean; manifest?: ShipmentManifestRecord; message?: string }> {
    if (!isDemoModeActive()) {
      const res = await saveCourierManifestOnServer({
        courierName: input.courierName,
        pickupLocation: input.pickupLocation,
        shipmentIds: input.shipmentIds,
      });
      if (!res.ok || !res.manifest) {
        return { success: false, message: res.error || 'Failed to generate manifest.' };
      }
      const now = new Date().toISOString();
      this.saveShipments(
        this.getShipments().map((s) =>
          input.shipmentIds.includes(s.id) ? { ...s, manifestId: res.manifest!.id, updatedAt: now } : s
        )
      );
      this.saveManifests([res.manifest, ...this.getManifests().filter((m) => m.id !== res.manifest!.id)]);
      return { success: true, manifest: res.manifest };
    }

    const allShipments = this.getShipments();
    const chosen = allShipments.filter((s) => input.shipmentIds.includes(s.id));
    const now = new Date().toISOString();
    const manifest: ShipmentManifestRecord = {
      id: `MAN-${Date.now()}`,
      manifestNumber: `MF-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 899)}`,
      manifestDate: now.slice(0, 10),
      courierName: input.courierName,
      pickupLocation: input.pickupLocation,
      shipmentIds: chosen.map((c) => c.id),
      shipmentCount: chosen.length,
      totalCod: chosen.reduce((sum, c) => sum + Number(c.codAmount || 0), 0),
      status: 'Ready',
      createdAt: now,
      createdBy: input.actor,
    };

    const nextShipments = allShipments.map((s) =>
      input.shipmentIds.includes(s.id) ? { ...s, manifestId: manifest.id, updatedAt: now } : s
    );
    this.saveShipments(nextShipments);
    this.saveManifests([manifest, ...this.getManifests()]);
    return { success: true, manifest };
  }

  async markManifestHandedOver(
    manifestId: string,
    staffName: string
  ): Promise<{ success: boolean; manifests: ShipmentManifestRecord[]; message?: string }> {
    if (!isDemoModeActive()) {
      const res = await handoverCourierManifestOnServer(manifestId, staffName);
      if (!res.ok || !res.manifest) {
        return { success: false, manifests: this.getManifests(), message: res.error || 'Failed to mark manifest handed over.' };
      }
      const updatedManifests = this.getManifests().map((m) => (m.id === manifestId ? res.manifest! : m));
      this.saveManifests(updatedManifests);
      const now = new Date().toISOString();
      this.saveShipments(
        this.getShipments().map((s) =>
          res.manifest!.shipmentIds.includes(s.id) &&
          (s.shipmentStatus === 'Booked' || s.shipmentStatus === 'Pickup Requested')
            ? { ...s, pickupDate: now.slice(0, 10), shipmentStatus: 'Picked Up', trackingStatus: 'Picked Up', updatedAt: now }
            : s
        )
      );
      return { success: true, manifests: updatedManifests };
    }

    const now = new Date().toISOString();
    const manifests = this.getManifests();
    const target = manifests.find((m) => m.id === manifestId);
    const updatedManifests = manifests.map((m) =>
      m.id === manifestId
        ? {
            ...m,
            status: 'Handed Over' as const,
            handoverStaff: staffName,
            handoverTime: now,
            handoverConfirmed: true,
          }
        : m
    );
    this.saveManifests(updatedManifests);

    if (target) {
      const nextShipments = this.getShipments().map((s) =>
        target.shipmentIds.includes(s.id) &&
        (s.shipmentStatus === 'Booked' || s.shipmentStatus === 'Pickup Requested')
          ? {
              ...s,
              pickupDate: now.slice(0, 10),
              shipmentStatus: 'Picked Up' as NormalizedShipmentStatus,
              trackingStatus: 'Picked Up',
              updatedAt: now,
              timeline: [
                ...s.timeline,
                {
                  id: `ev-handover-${Date.now()}-${s.id}`,
                  status: 'Picked Up' as NormalizedShipmentStatus,
                  timestamp: now,
                  location: target.pickupLocation,
                  note: `Manifest ${target.manifestNumber} handed over to ${target.courierName} (Staff: ${staffName})`,
                  source: 'manual' as const,
                },
              ],
            }
          : s
      );
      this.saveShipments(nextShipments);
    }

    return { success: true, manifests: updatedManifests };
  }

  /**
   * Idempotent webhook & tracking processor enforcing Exchange Delivery Lock.
   */
  async processTrackingEvent(input: {
    shipmentId: string;
    rawStatus: string;
    location: string;
    note: string;
    source: 'api' | 'webhook' | 'manual';
    eventTimestamp?: string;
    exchanges?: ExchangeRecord[];
    rawPayload?: Record<string, any>;
  }): Promise<{
    success: boolean;
    duplicate?: boolean;
    exchangeLocked?: boolean;
    shipment?: ShipmentRecord;
    order?: Order;
    message: string;
  }> {
    if (!isDemoModeActive()) {
      const res = await recordCourierTrackingEventOnServer({
        shipmentId: input.shipmentId,
        rawStatus: input.rawStatus,
        location: input.location,
        note: input.note,
        source: input.source,
        eventTimestamp: input.eventTimestamp,
      });
      if (!res.ok || !res.shipment) {
        return {
          success: false,
          message: res.error || 'Failed to record tracking update on server.',
        };
      }
      this.saveShipments(
        this.getShipments().map((s) => (s.id === input.shipmentId ? res.shipment! : s))
      );
      return {
        success: true,
        duplicate: res.duplicate,
        exchangeLocked: res.exchangeLocked,
        shipment: res.shipment,
        order: res.order,
        message: res.message || 'Tracking event applied.',
      };
    }

    const shipments = this.getShipments();
    const idx = shipments.findIndex((s) => s.id === input.shipmentId);
    if (idx === -1) return { success: false, message: 'Shipment not found.' };

    const target = shipments[idx];
    const timestamp = input.eventTimestamp || new Date().toISOString();

    if (input.source === 'webhook') {
      const dedupeKey = `${target.courierId || target.courierName}:${target.consignmentId}:${input.rawStatus}:${timestamp}`;
      const dedupeMap = readStorage<Record<string, string>>(STORAGE_KEY_WEBHOOK_DEDUPE, {});
      if (dedupeMap[dedupeKey]) {
        return {
          success: true,
          duplicate: true,
          shipment: target,
          message: `Duplicate webhook event ignored cleanly (${dedupeKey}).`,
        };
      }
      dedupeMap[dedupeKey] = new Date().toISOString();
      writeStorage(STORAGE_KEY_WEBHOOK_DEDUPE, dedupeMap);
    }

    const normalized = normalizeProviderStatus(input.rawStatus);
    const linkedExchange = input.exchanges?.find(
      (ex) => ex.id === target.linkedExchangeId || ex.replacementOrderId === target.orderId
    );
    const exchangeLocked = Boolean(
      (target.exchangeDeliveryLocked ||
        (linkedExchange && linkedExchange.deliveryStatusLocked !== false && !linkedExchange.receivedAccepted)) &&
        normalized === 'Delivered'
    );

    const effectiveStatus: NormalizedShipmentStatus = exchangeLocked ? 'Out for Delivery' : normalized;
    const eventNote = exchangeLocked
      ? `${input.note} [EXCHANGE LOCK HELD: Replacement reached customer, awaiting physical original product receiving & staff acceptance before Delivered status unlocks]`
      : input.note;

    const newEvent: ShipmentTrackingEventItem = {
      id: `trk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      status: normalized,
      providerStatus: input.rawStatus,
      timestamp,
      location: input.location,
      note: eventNote,
      source: input.source,
      rawResponse: input.rawPayload ? sanitizePayload(input.rawPayload) : undefined,
    };

    const updated: ShipmentRecord = {
      ...target,
      shipmentStatus: effectiveStatus,
      trackingStatus: exchangeLocked ? 'Replacement Delivered — Exchange Locked' : normalized,
      providerRawStatus: input.rawStatus,
      courierRemarks: eventNote,
      lastTrackingUpdate: timestamp,
      lastSyncTimestamp: new Date().toISOString(),
      syncErrorDetails: undefined,
      timeline: [...target.timeline, newEvent],
      updatedAt: new Date().toISOString(),
    };

    shipments[idx] = updated;
    this.saveShipments(shipments);

    if (input.source === 'webhook' || input.source === 'api') {
      const pid = inferProviderId(target.courierId || target.courierName);
      this.logApiCall({
        provider: pid,
        operation: input.source === 'webhook' ? 'webhook' : 'tracking',
        orderId: target.orderId,
        orderNumber: target.orderNumber,
        endpoint:
          input.source === 'webhook'
            ? COURIER_ADAPTERS[pid].endpoints.webhookSamplePath
            : `${COURIER_ADAPTERS[pid].defaultBaseUrl}${COURIER_ADAPTERS[pid].endpoints.trackParcel}`,
        method: input.source === 'webhook' ? 'POST' : 'GET',
        requestPayload: input.source === 'webhook' ? input.rawPayload || { consignment_id: target.consignmentId, status: input.rawStatus } : { consignment_id: target.consignmentId },
        responsePayload: { normalized_status: effectiveStatus, exchange_locked: exchangeLocked },
        statusCode: 200,
        durationMs: 140,
      });
    }

    if (normalized === 'Delivery Failed') {
      const failed = this.getFailedDeliveries();
      const existingCaseIdx = failed.findIndex((f) => f.orderId === target.orderId);
      if (existingCaseIdx >= 0) {
        failed[existingCaseIdx] = {
          ...failed[existingCaseIdx],
          attemptCount: failed[existingCaseIdx].attemptCount + 1,
          lastAttemptDate: timestamp.slice(0, 10),
          failedReason: input.note || failed[existingCaseIdx].failedReason,
          updatedAt: new Date().toISOString(),
        };
        this.saveFailedDeliveries(failed);
      } else {
        this.saveFailedDeliveries([
          {
            id: `FAIL-${target.orderId}-${Date.now().toString().slice(-4)}`,
            orderId: target.orderId,
            orderNumber: target.orderNumber,
            shipmentId: target.id,
            courierName: target.courierName,
            customerName: target.customerName,
            customerPhone: target.customerPhone,
            failedReason: input.note || 'Courier reported failed delivery attempt',
            attemptCount: 1,
            lastAttemptDate: timestamp.slice(0, 10),
            customerContactStatus: 'Not Contacted',
            nextAction: 'Contact Customer',
            updatedAt: new Date().toISOString(),
          },
          ...failed,
        ]);
      }
      this.emitAlertOnce(
        `fail-${target.id}`,
        'Delivery Attempt Failed',
        `Order #${target.orderNumber} (${target.courierName}) failed delivery: ${input.note}. Customer follow-up needed.`,
        'warning',
        'courier_returns'
      );
    }

    return {
      success: true,
      exchangeLocked,
      shipment: updated,
      message: exchangeLocked
        ? `Tracking updated (${input.rawStatus}), but Exchange Delivered lock remains enforced until original item is physically accepted.`
        : `Shipment ${target.consignmentId} updated to ${effectiveStatus}.`,
    };
  }

  async createCourierReturn(input: {
    orderId: number;
    orderNumber: string;
    shipmentId?: string;
    courierName: string;
    originalConsignmentId: string;
    returnConsignmentId?: string;
    customerName: string;
    customerPhone: string;
    returnReason: string;
    assignedReceivingStaff?: string;
    linkedExchangeId?: number;
    actor: string;
  }): Promise<{ success: boolean; courierReturn?: CourierReturnRecord; message?: string }> {
    if (!isDemoModeActive()) {
      const res = await saveCourierReturnOnServer({
        orderId: input.orderId,
        orderNumber: input.orderNumber,
        shipmentId: input.shipmentId,
        courierName: input.courierName,
        originalConsignmentId: input.originalConsignmentId,
        returnConsignmentId: input.returnConsignmentId,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        returnReason: input.returnReason,
        assignedReceivingStaff: input.assignedReceivingStaff,
        linkedExchangeId: input.linkedExchangeId,
      });
      if (!res.ok || !res.courierReturn) {
        return { success: false, message: res.error || 'Failed to initiate return shipment.' };
      }
      this.saveCourierReturns([res.courierReturn, ...this.getCourierReturns().filter((r) => r.id !== res.courierReturn!.id)]);
      if (input.shipmentId) {
        const now = new Date().toISOString();
        this.saveShipments(
          this.getShipments().map((s) =>
            s.id === input.shipmentId ? { ...s, shipmentStatus: 'Return Initiated', trackingStatus: 'Return Initiated', updatedAt: now } : s
          )
        );
      }
      return { success: true, courierReturn: res.courierReturn };
    }

    const now = new Date().toISOString();
    const record: CourierReturnRecord = {
      id: `RET-${Date.now()}`,
      returnCode: `RT-${input.orderNumber}-${Date.now().toString().slice(-3)}`,
      orderId: input.orderId,
      orderNumber: input.orderNumber,
      shipmentId: input.shipmentId,
      courierName: input.courierName,
      originalConsignmentId: input.originalConsignmentId,
      returnConsignmentId: input.returnConsignmentId || `RCN-${Date.now().toString().slice(-6)}`,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      returnReason: input.returnReason,
      returnStatus: 'Initiated',
      returnDate: now.slice(0, 10),
      assignedReceivingStaff: input.assignedReceivingStaff,
      linkedExchangeId: input.linkedExchangeId,
      history: [
        {
          timestamp: now,
          status: 'Initiated',
          actor: input.actor,
          note: input.returnReason,
        },
      ],
    };
    this.saveCourierReturns([record, ...this.getCourierReturns()]);
    if (input.shipmentId) {
      const nextShipments = this.getShipments().map((s) =>
        s.id === input.shipmentId
          ? {
              ...s,
              shipmentStatus: 'Return Initiated' as NormalizedShipmentStatus,
              trackingStatus: 'Return Initiated',
              updatedAt: now,
            }
          : s
      );
      this.saveShipments(nextShipments);
    }
    this.emitAlertOnce(
      `ret-${record.id}`,
      'Return Shipment Created',
      `Return ${record.returnCode} initiated for Order #${record.orderNumber} (Return CN: ${record.returnConsignmentId}).`,
      'warning',
      'courier_returns'
    );
    return { success: true, courierReturn: record };
  }

  async updateReturnStatus(
    returnId: string,
    status: CourierReturnRecord['returnStatus'],
    actor: string,
    note?: string
  ): Promise<{ success: boolean; returns: CourierReturnRecord[]; message?: string }> {
    if (!isDemoModeActive()) {
      const res = await updateCourierReturnStatusOnServer(returnId, status, note);
      if (!res.ok || !res.courierReturn) {
        return { success: false, returns: this.getCourierReturns(), message: res.error || 'Failed to update return status.' };
      }
      const updated = this.getCourierReturns().map((r) => (r.id === returnId ? res.courierReturn! : r));
      this.saveCourierReturns(updated);
      return { success: true, returns: updated };
    }

    const now = new Date().toISOString();
    const updated = this.getCourierReturns().map((r) =>
      r.id === returnId
        ? {
            ...r,
            returnStatus: status,
            actualArrival: status === 'Received at Warehouse' ? now.slice(0, 10) : r.actualArrival,
            receivedBy: status === 'Received at Warehouse' || status === 'Inspected' ? actor : r.receivedBy,
            history: [...r.history, { timestamp: now, status, actor, note }],
          }
        : r
    );
    this.saveCourierReturns(updated);
    return { success: true, returns: updated };
  }

  async updateFailedDeliveryCase(
    caseId: string,
    updates: Partial<FailedDeliveryCase>
  ): Promise<{ success: boolean; failedDeliveries: FailedDeliveryCase[]; message?: string }> {
    if (!isDemoModeActive()) {
      const res = await updateFailedDeliveryOnServer(caseId, updates);
      if (!res.ok || !res.failedCase) {
        return { success: false, failedDeliveries: this.getFailedDeliveries(), message: res.error || 'Failed to update failed delivery case.' };
      }
      const next = this.getFailedDeliveries().map((f) => (f.id === caseId ? res.failedCase! : f));
      this.saveFailedDeliveries(next);
      return { success: true, failedDeliveries: next };
    }

    const next = this.getFailedDeliveries().map((f) =>
      f.id === caseId ? { ...f, ...updates, updatedAt: new Date().toISOString() } : f
    );
    this.saveFailedDeliveries(next);
    return { success: true, failedDeliveries: next };
  }

  async createDeliveryException(input: {
    orderId: number;
    orderNumber: string;
    shipmentId?: string;
    courierName: string;
    exceptionType: DeliveryExceptionType;
    description: string;
    assignedStaff: string;
  }): Promise<{ success: boolean; exception?: DeliveryExceptionRecord; message?: string }> {
    if (!isDemoModeActive()) {
      const res = await saveCourierExceptionOnServer(input);
      if (!res.ok || !res.exception) {
        return { success: false, message: res.error || 'Failed to log delivery exception.' };
      }
      this.saveDeliveryExceptions([res.exception, ...this.getDeliveryExceptions().filter((e) => e.id !== res.exception!.id)]);
      return { success: true, exception: res.exception };
    }

    const now = new Date().toISOString();
    const record: DeliveryExceptionRecord = {
      id: `EXC-${Date.now()}`,
      exceptionCode: `EX-${Date.now().toString().slice(-5)}`,
      orderId: input.orderId,
      orderNumber: input.orderNumber,
      shipmentId: input.shipmentId,
      courierName: input.courierName,
      exceptionType: input.exceptionType,
      description: input.description,
      createdDate: now.slice(0, 10),
      assignedStaff: input.assignedStaff,
      resolutionStatus: 'Open',
      resolutionHistory: [
        {
          timestamp: now,
          status: 'Open',
          actor: input.assignedStaff,
          note: input.description,
        },
      ],
    };
    this.saveDeliveryExceptions([record, ...this.getDeliveryExceptions()]);
    this.emitAlertOnce(
      `exc-${record.id}`,
      `Delivery Exception: ${input.exceptionType}`,
      `Order #${input.orderNumber} (${input.courierName}) — ${input.description}`,
      'critical',
      'courier_returns'
    );
    return { success: true, exception: record };
  }

  async updateDeliveryException(
    exceptionId: string,
    resolutionStatus: DeliveryExceptionRecord['resolutionStatus'],
    actor: string,
    note: string
  ): Promise<{ success: boolean; exceptions: DeliveryExceptionRecord[]; message?: string }> {
    if (!isDemoModeActive()) {
      const res = await resolveCourierExceptionOnServer(exceptionId, resolutionStatus, note);
      if (!res.ok || !res.exception) {
        return { success: false, exceptions: this.getDeliveryExceptions(), message: res.error || 'Failed to resolve delivery exception.' };
      }
      const next = this.getDeliveryExceptions().map((ex) => (ex.id === exceptionId ? res.exception! : ex));
      this.saveDeliveryExceptions(next);
      return { success: true, exceptions: next };
    }

    const now = new Date().toISOString();
    const next = this.getDeliveryExceptions().map((ex) =>
      ex.id === exceptionId
        ? {
            ...ex,
            resolutionStatus,
            resolutionNotes: note,
            resolutionHistory: [
              ...ex.resolutionHistory,
              { timestamp: now, status: resolutionStatus, actor, note },
            ],
          }
        : ex
    );
    this.saveDeliveryExceptions(next);
    return { success: true, exceptions: next };
  }

  async retryFailedApiLog(logId: string, actor = 'Admin'): Promise<{ success: boolean; message: string }> {
    if (!isDemoModeActive()) {
      const res = await retryCourierApiLogOnServer(logId);
      if (Array.isArray(res.courierApiLogs)) {
        this.saveApiLogs(res.courierApiLogs);
      }
      return {
        success: res.ok,
        message: res.message || res.error || 'Retry completed.',
      };
    }

    const logs = this.getApiLogs();
    const target = logs.find((l) => l.id === logId);
    if (!target) return { success: false, message: 'API log entry not found.' };
    if (target.statusCode >= 200 && target.statusCode < 300) {
      return { success: false, message: 'Retry blocked: this API request already succeeded (idempotency guard).' };
    }
    if (target.operation === 'booking' && target.orderId) {
      const existingActive = this.getShipments().find(
        (s) => s.orderId === target.orderId && s.shipmentStatus !== 'Cancelled'
      );
      if (existingActive) {
        return {
          success: false,
          message: `Retry blocked: Order #${target.orderNumber || target.orderId} already has active consignment ${existingActive.consignmentId}.`,
        };
      }
    }

    const res = await this.testConnection(target.provider);
    this.logApiCall({
      provider: target.provider,
      operation: target.operation || 'handshake',
      orderId: target.orderId,
      orderNumber: target.orderNumber,
      idempotencyKey: target.idempotencyKey || `retry:${target.id}`,
      retryCount: (target.retryCount || 0) + 1,
      endpoint: target.endpoint,
      method: target.method,
      requestPayload: target.requestPayload,
      responsePayload: { retriedBy: actor, result: res.message },
      statusCode: res.success ? 200 : 400,
      durationMs: 210,
      errorMessage: res.success ? undefined : res.message,
    });
    return res;
  }
}

export const courierService = new CourierService();
