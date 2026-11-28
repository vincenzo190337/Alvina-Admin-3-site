/**
 * ALVINA ERP — PROVIDER-SPECIFIC COURIER ADAPTER ARCHITECTURE
 * Supports Steadfast Courier, Pathao Courier, REDX, Paperfly, eCourier, Sundarban, and CarryBee.
 * Enforces capability flags, status normalization, header construction, and strict secret masking.
 */

import { NormalizedShipmentStatus } from '../../types';

export type CourierProviderId =
  | 'steadfast'
  | 'pathao'
  | 'redx'
  | 'paperfly'
  | 'ecourier'
  | 'sundarban'
  | 'carrybee';

export interface CourierCapabilityFlags {
  supportsBooking: boolean;
  supportsBulkBooking: boolean;
  supportsTracking: boolean;
  supportsCancellation: boolean;
  supportsApiPickup: boolean;
  supportsWebhook: boolean;
  supportsCodSettlement: boolean;
  supportsCoverageAreas: boolean;
}

export interface CourierCredentialValues {
  apiUrl?: string;
  apiKey?: string;
  apiSecret?: string;
  clientId?: string;
  storeId?: string;
  username?: string;
  password?: string;
  webhookSecret?: string;
}

export interface CourierProviderAdapter {
  id: CourierProviderId;
  name: string;
  nameBn: string;
  courierType: 'Third-Party Courier' | 'Express Hub';
  defaultBaseUrl: string;
  requiredFields: string[];
  supportedFeatures: string[];
  capabilities: CourierCapabilityFlags;
  endpoints: {
    authCheck: string;
    createBooking: string;
    trackParcel: string;
    cancelBooking?: string;
    pickupRequest?: string;
    areas?: string;
    webhookSamplePath: string;
  };
  buildAuthHeaders: (creds: CourierCredentialValues) => Record<string, string>;
  normalizeStatus: (rawStatus: string) => NormalizedShipmentStatus;
  formatBookingPayload: (input: {
    invoice: string;
    recipientName: string;
    recipientPhone: string;
    recipientAddress: string;
    city?: string;
    zone?: string;
    area?: string;
    codAmount: number;
    weightKg: number;
    itemDescription: string;
    note?: string;
    storeId?: string;
  }) => Record<string, any>;
}

const SENSITIVE_KEY_PATTERN =
  /(api[_-]?key|api[_-]?secret|secret[_-]?key|client[_-]?secret|courier[_-]?secret|webhook[_-]?secret|password|token|authorization|bearer|secret)/i;

export function maskSecret(value?: string): string {
  if (!value) return '';
  const trimmed = String(value).trim();
  if (!trimmed) return '';
  if (trimmed.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(10, trimmed.length - 4))}${trimmed.slice(-4)}`;
}

export function sanitizePayload<T = any>(payload: T, depth = 0): T {
  if (depth > 8 || payload === null || payload === undefined) return payload;
  if (typeof payload === 'string') {
    if (/^bearer\s+/i.test(payload)) {
      return ('Bearer ••••' + payload.slice(-4)) as unknown as T;
    }
    return payload;
  }
  if (Array.isArray(payload)) {
    return payload.map((item) => sanitizePayload(item, depth + 1)) as unknown as T;
  }
  if (typeof payload === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(payload as Record<string, any>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = typeof v === 'string' && v.trim() ? maskSecret(v) : '***MASKED***';
      } else {
        out[k] = sanitizePayload(v, depth + 1);
      }
    }
    return out as T;
  }
  return payload;
}

export function normalizeProviderStatus(rawStatus: string): NormalizedShipmentStatus {
  const s = (rawStatus || '').trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (!s) return 'Booking Pending';

  if (s.includes('cancel')) return 'Cancelled';
  if (s.includes('returned to warehouse') || s === 'returned' || s === 'ret' || s.includes('rto delivered')) {
    return 'Returned to Warehouse';
  }
  if (s.includes('return') || s.includes('partial')) return 'Return Initiated';
  if (s.includes('fail') || s.includes('hold') || s.includes('unreach') || s.includes('refus')) {
    return 'Delivery Failed';
  }
  if (s === 'delivered' || s.includes('delivered')) return 'Delivered';
  if (s.includes('out for delivery') || s.includes('assigned for delivery') || s.includes('on the way')) {
    return 'Out for Delivery';
  }
  if (s.includes('hub') || s.includes('sorting') || s.includes('at destination')) return 'Reached Hub';
  if (s.includes('transit') || s.includes('shipped') || s.includes('dispatched')) return 'In Transit';
  if (s.includes('picked up') || s === 'picked') return 'Picked Up';
  if (s.includes('pickup requested') || s.includes('pickup pending') || s.includes('ready for pickup')) {
    return 'Pickup Requested';
  }
  if (s.includes('review') || s.includes('booked') || s.includes('placed') || s.includes('created')) {
    return 'Booked';
  }
  return 'Booking Pending';
}

export const COURIER_ADAPTERS: Record<CourierProviderId, CourierProviderAdapter> = {
  steadfast: {
    id: 'steadfast',
    name: 'Steadfast Courier',
    nameBn: 'স্টেডফাস্ট কুরিয়ার',
    courierType: 'Third-Party Courier',
    defaultBaseUrl: 'https://portal.steadfast.com.bd/api/v1',
    requiredFields: ['API Key', 'Secret Key'],
    supportedFeatures: ['Consignment Booking', 'Bulk Order API', 'Status Tracking', 'Balance Check', 'Webhook Updates'],
    capabilities: {
      supportsBooking: true,
      supportsBulkBooking: true,
      supportsTracking: true,
      supportsCancellation: false,
      supportsApiPickup: false,
      supportsWebhook: true,
      supportsCodSettlement: true,
      supportsCoverageAreas: false,
    },
    endpoints: {
      authCheck: '/get_balance',
      createBooking: '/create_order',
      trackParcel: '/status_by_cid/{consignmentId}',
      webhookSamplePath: '/api/webhooks/courier/steadfast',
    },
    buildAuthHeaders: (creds) => ({
      'Api-Key': creds.apiKey || '',
      'Secret-Key': creds.apiSecret || '',
      'Content-Type': 'application/json',
    }),
    normalizeStatus: normalizeProviderStatus,
    formatBookingPayload: (input) => ({
      invoice: input.invoice,
      recipient_name: input.recipientName,
      recipient_phone: input.recipientPhone,
      recipient_address: input.recipientAddress,
      cod_amount: Math.max(0, Math.round(input.codAmount)),
      note: input.note || input.itemDescription,
    }),
  },

  pathao: {
    id: 'pathao',
    name: 'Pathao Courier',
    nameBn: 'পাঠাও কুরিয়ার',
    courierType: 'Third-Party Courier',
    defaultBaseUrl: 'https://api-hermes.pathao.com/aladdin/api/v1',
    requiredFields: ['Client ID', 'Client Secret', 'Username', 'Password', 'Store ID'],
    supportedFeatures: ['OAuth2 Bearer Auth', 'City/Zone/Area Lookup', 'Order Creation', 'Bulk Orders', 'Pickup & Webhook'],
    capabilities: {
      supportsBooking: true,
      supportsBulkBooking: true,
      supportsTracking: true,
      supportsCancellation: true,
      supportsApiPickup: true,
      supportsWebhook: true,
      supportsCodSettlement: true,
      supportsCoverageAreas: true,
    },
    endpoints: {
      authCheck: '/stores',
      createBooking: '/orders',
      trackParcel: '/orders/{consignmentId}/info',
      cancelBooking: '/orders/{consignmentId}/cancel',
      pickupRequest: '/orders/pickup',
      areas: '/city-list',
      webhookSamplePath: '/api/webhooks/courier/pathao',
    },
    buildAuthHeaders: (creds) => ({
      Authorization: `Bearer ${creds.apiKey || ''}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    }),
    normalizeStatus: normalizeProviderStatus,
    formatBookingPayload: (input) => ({
      store_id: Number(input.storeId || 0) || input.storeId || 1,
      merchant_order_id: input.invoice,
      recipient_name: input.recipientName,
      recipient_phone: input.recipientPhone,
      recipient_address: input.recipientAddress,
      recipient_city: input.city || 'Dhaka',
      recipient_zone: input.zone || 'Central',
      recipient_area: input.area || input.zone || 'Dhaka',
      delivery_type: 48,
      item_type: 2,
      special_instruction: input.note || '',
      item_quantity: 1,
      item_weight: Math.max(0.1, input.weightKg || 0.5),
      amount_to_collect: Math.max(0, Math.round(input.codAmount)),
      item_description: input.itemDescription,
    }),
  },

  redx: {
    id: 'redx',
    name: 'REDX',
    nameBn: 'রেডএক্স লজিস্টিকস',
    courierType: 'Third-Party Courier',
    defaultBaseUrl: 'https://openapi.redx.com.bd/v1.0.0-beta',
    requiredFields: ['Access Token / API Key'],
    supportedFeatures: ['Parcel Booking', 'Area Coverage API', 'Parcel Tracking', 'Pickup Request', 'Webhook Sync'],
    capabilities: {
      supportsBooking: true,
      supportsBulkBooking: true,
      supportsTracking: true,
      supportsCancellation: true,
      supportsApiPickup: true,
      supportsWebhook: true,
      supportsCodSettlement: true,
      supportsCoverageAreas: true,
    },
    endpoints: {
      authCheck: '/areas',
      createBooking: '/parcel',
      trackParcel: '/parcel/track/{trackingId}',
      cancelBooking: '/parcel/{trackingId}',
      pickupRequest: '/pickup/stores',
      areas: '/areas',
      webhookSamplePath: '/api/webhooks/courier/redx',
    },
    buildAuthHeaders: (creds) => ({
      'API-ACCESS-TOKEN': `Bearer ${creds.apiKey || ''}`,
      'Content-Type': 'application/json',
    }),
    normalizeStatus: normalizeProviderStatus,
    formatBookingPayload: (input) => ({
      customer_name: input.recipientName,
      customer_phone: input.recipientPhone,
      delivery_area: input.area || input.zone || 'Dhaka',
      delivery_area_id: 1,
      customer_address: input.recipientAddress,
      merchant_invoice_id: input.invoice,
      cash_collection_amount: Math.max(0, Math.round(input.codAmount)),
      parcel_weight: Math.round((input.weightKg || 0.5) * 1000),
      instruction: input.note || '',
      value: Math.max(0, Math.round(input.codAmount)),
    }),
  },

  paperfly: {
    id: 'paperfly',
    name: 'Paperfly',
    nameBn: 'পেপারফ্লাই',
    courierType: 'Third-Party Courier',
    defaultBaseUrl: 'https://api.paperfly.com.bd/api/v1',
    requiredFields: ['Username', 'API Password', 'Merchant Code', 'Paperfly Key'],
    supportedFeatures: ['Doorstep COD', 'Smart Tracking', 'Wing Return Logistics', 'Order Cancellation'],
    capabilities: {
      supportsBooking: true,
      supportsBulkBooking: true,
      supportsTracking: true,
      supportsCancellation: true,
      supportsApiPickup: false,
      supportsWebhook: true,
      supportsCodSettlement: true,
      supportsCoverageAreas: true,
    },
    endpoints: {
      authCheck: '/order/status',
      createBooking: '/order/create',
      trackParcel: '/order/tracking',
      cancelBooking: '/order/cancel',
      webhookSamplePath: '/api/webhooks/courier/paperfly',
    },
    buildAuthHeaders: (creds) => ({
      paperflykey: creds.apiKey || '',
      'Content-Type': 'application/json',
    }),
    normalizeStatus: normalizeProviderStatus,
    formatBookingPayload: (input) => ({
      merOrderRef: input.invoice,
      pickMerchantName: input.storeId || 'ALVINA',
      productSizeWeight: 'standard',
      packageOption: 'standard',
      deliveryOption: 'regular',
      custname: input.recipientName,
      custaddress: input.recipientAddress,
      customerDistrict: input.city || 'Dhaka',
      customerThana: input.area || input.zone || 'Dhaka',
      custPhone: input.recipientPhone,
      max_weight: String(input.weightKg || 0.5),
      packagePrice: String(Math.max(0, Math.round(input.codAmount))),
    }),
  },

  ecourier: {
    id: 'ecourier',
    name: 'eCourier',
    nameBn: 'ই-কুরিয়ার',
    courierType: 'Third-Party Courier',
    defaultBaseUrl: 'https://backoffice.ecourier.com.bd/api',
    requiredFields: ['API Key', 'API Secret', 'User ID'],
    supportedFeatures: ['Next-Day Express', 'Parcel Placement', 'Parcel Cancel', 'Tracking'],
    capabilities: {
      supportsBooking: true,
      supportsBulkBooking: true,
      supportsTracking: true,
      supportsCancellation: true,
      supportsApiPickup: true,
      supportsWebhook: true,
      supportsCodSettlement: true,
      supportsCoverageAreas: true,
    },
    endpoints: {
      authCheck: '/city-list',
      createBooking: '/order-place',
      trackParcel: '/track',
      cancelBooking: '/cancel-order',
      pickupRequest: '/pickup-request',
      areas: '/area-by-district',
      webhookSamplePath: '/api/webhooks/courier/ecourier',
    },
    buildAuthHeaders: (creds) => ({
      'API-KEY': creds.apiKey || '',
      'API-SECRET': creds.apiSecret || '',
      'USER-ID': creds.clientId || '',
      'Content-Type': 'application/json',
    }),
    normalizeStatus: normalizeProviderStatus,
    formatBookingPayload: (input) => ({
      recipient_name: input.recipientName,
      recipient_mobile: input.recipientPhone,
      recipient_city: input.city || 'Dhaka',
      recipient_area: input.area || input.zone || 'Dhaka',
      recipient_address: input.recipientAddress,
      package_code: '#2416',
      product_price: Math.max(0, Math.round(input.codAmount)),
      payment_method: 'COD',
      recipient_landmark: input.note || '',
      parcel_type: 'BOX',
      number_of_item: 1,
      actual_product_price: Math.max(0, Math.round(input.codAmount)),
      pgweight: input.weightKg || 0.5,
      epor_order_id: input.invoice,
    }),
  },

  sundarban: {
    id: 'sundarban',
    name: 'Sundarban Courier Service',
    nameBn: 'সুন্দরবন কুরিয়ার সার্ভিস',
    courierType: 'Express Hub',
    defaultBaseUrl: 'https://api.sundarbancourier.com/v1',
    requiredFields: ['Merchant ID', 'Security Token'],
    supportedFeatures: ['Branch-to-Branch', 'Hub Dispatch', 'Manual CN Tracking'],
    capabilities: {
      supportsBooking: true,
      supportsBulkBooking: true,
      supportsTracking: true,
      supportsCancellation: false,
      supportsApiPickup: false,
      supportsWebhook: false,
      supportsCodSettlement: true,
      supportsCoverageAreas: false,
    },
    endpoints: {
      authCheck: '/merchant/profile',
      createBooking: '/cn/create',
      trackParcel: '/cn/track/{consignmentId}',
      webhookSamplePath: '/api/webhooks/courier/sundarban',
    },
    buildAuthHeaders: (creds) => ({
      Authorization: `Bearer ${creds.apiKey || ''}`,
      'Merchant-Id': creds.clientId || '',
      'Content-Type': 'application/json',
    }),
    normalizeStatus: normalizeProviderStatus,
    formatBookingPayload: (input) => ({
      reference_no: input.invoice,
      receiver_name: input.recipientName,
      receiver_phone: input.recipientPhone,
      receiver_address: input.recipientAddress,
      destination_branch: input.city || 'Dhaka',
      cod_amount: Math.max(0, Math.round(input.codAmount)),
      weight_kg: input.weightKg || 0.5,
    }),
  },

  carrybee: {
    id: 'carrybee',
    name: 'CarryBee Delivery',
    nameBn: 'ক্যারিবি এক্সপ্রেস',
    courierType: 'Third-Party Courier',
    defaultBaseUrl: 'https://api.carrybee.com/v1',
    requiredFields: ['API Key', 'Secret Token'],
    supportedFeatures: ['Nationwide Parcel', 'Instant Pickup', 'Fast COD Settlement'],
    capabilities: {
      supportsBooking: true,
      supportsBulkBooking: true,
      supportsTracking: true,
      supportsCancellation: true,
      supportsApiPickup: true,
      supportsWebhook: true,
      supportsCodSettlement: true,
      supportsCoverageAreas: true,
    },
    endpoints: {
      authCheck: '/health',
      createBooking: '/orders',
      trackParcel: '/orders/{consignmentId}/tracking',
      cancelBooking: '/orders/{consignmentId}/cancel',
      pickupRequest: '/pickups',
      webhookSamplePath: '/api/webhooks/courier/carrybee',
    },
    buildAuthHeaders: (creds) => ({
      'X-Api-Key': creds.apiKey || '',
      'X-Api-Secret': creds.apiSecret || '',
      'Content-Type': 'application/json',
    }),
    normalizeStatus: normalizeProviderStatus,
    formatBookingPayload: (input) => ({
      order_ref: input.invoice,
      customer_name: input.recipientName,
      customer_phone: input.recipientPhone,
      address: input.recipientAddress,
      city: input.city || 'Dhaka',
      cod_amount: Math.max(0, Math.round(input.codAmount)),
      weight: input.weightKg || 0.5,
      note: input.note || '',
    }),
  },
};

export function inferProviderId(nameOrId?: string): CourierProviderId {
  const s = (nameOrId || '').toLowerCase();
  if (s.includes('pathao')) return 'pathao';
  if (s.includes('redx')) return 'redx';
  if (s.includes('paperfly')) return 'paperfly';
  if (s.includes('ecourier') || s.includes('e-courier')) return 'ecourier';
  if (s.includes('sundarban')) return 'sundarban';
  if (s.includes('carrybee')) return 'carrybee';
  return 'steadfast';
}
