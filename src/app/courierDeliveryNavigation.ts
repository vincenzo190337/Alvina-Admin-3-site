/**
 * ALVINA ERP - COURIER & DELIVERY RESTRUCTURED NAVIGATION ARCHITECTURE
 * Strictly enforces the 4 approved submenus under Main Menu COURIER & DELIVERY:
 *   1. Overview       (courier.overview  -> courier_overview)
 *   2. Couriers       (courier.list      -> courier_list)       [Courier Accounts | Personal Delivery | API Logs]
 *   3. Shipments      (courier.shipments -> courier_shipments)  [All Shipments | Tracking]
 *   4. Returns & COD  (courier.returns   -> courier_returns)    [Returns | COD Settlements]
 * Preserves all legacy route IDs & deep links via COURIER_DELIVERY_STABLE_ALIASES.
 */

import type { NavPageItem } from './navigation.ts';

export interface CourierDeliveryNavItem extends NavPageItem {
  stableId:
    | 'courier.overview'
    | 'courier.list'
    | 'courier.shipments'
    | 'courier.returns';
  routeName: string;
  url: string;
  componentName: string;
  permission: string;
  breadcrumbEn: string[];
  breadcrumbBn: string[];
}

export const COURIER_DELIVERY_MENU_PAGES: CourierDeliveryNavItem[] = [
  {
    stableId: 'courier.overview',
    id: 'courier_overview',
    titleEn: 'Overview',
    titleBn: 'ওভারভিউ',
    iconName: 'LayoutDashboard',
    routeName: 'courier.overview',
    url: '/courier/overview',
    componentName: 'DeliveryRouter -> CourierOverviewView',
    permission: 'delivery.overview.view',
    breadcrumbEn: ['Courier & Delivery', 'Overview'],
    breadcrumbBn: ['কুরিয়ার ও ডেলিভারি', 'ওভারভিউ'],
    keywords: ['dashboard', 'kpi', 'performance', 'cod', 'exceptions', 'shipments', 'pending parcel'],
  },
  {
    stableId: 'courier.list',
    id: 'courier_list',
    titleEn: 'Couriers',
    titleBn: 'কুরিয়ারসমূহ',
    iconName: 'Truck',
    routeName: 'courier.list',
    url: '/courier/couriers',
    componentName: 'DeliveryRouter -> CouriersView / PersonalDeliveryView / CourierApiLogsView',
    permission: 'delivery.couriers.manage',
    breadcrumbEn: ['Courier & Delivery', 'Couriers'],
    breadcrumbBn: ['কুরিয়ার ও ডেলিভারি', 'কুরিয়ারসমূহ'],
    keywords: ['steadfast', 'pathao', 'redx', 'paperfly', 'courier accounts', 'personal delivery', 'rider', 'api logs'],
  },
  {
    stableId: 'courier.shipments',
    id: 'courier_shipments',
    titleEn: 'Shipments',
    titleBn: 'শিপমেন্টস',
    iconName: 'Package',
    routeName: 'courier.shipments',
    url: '/courier/shipments',
    componentName: 'DeliveryRouter -> CourierShipmentsView / CourierTrackingView',
    permission: 'delivery.shipments.manage',
    breadcrumbEn: ['Courier & Delivery', 'Shipments'],
    breadcrumbBn: ['কুরিয়ার ও ডেলিভারি', 'শিপমেন্টস'],
    keywords: ['booking', 'bulk', 'pickup', 'manifest', 'label', 'consignment', 'tracking', 'timeline'],
  },
  {
    stableId: 'courier.returns',
    id: 'courier_returns',
    titleEn: 'Returns & COD',
    titleBn: 'রিটার্ন ও COD',
    iconName: 'RotateCcw',
    routeName: 'courier.returns',
    url: '/courier/returns-cod',
    componentName: 'DeliveryRouter -> CourierReturnsView / CodSettlementView',
    permission: 'delivery.returns.manage',
    breadcrumbEn: ['Courier & Delivery', 'Returns & COD'],
    breadcrumbBn: ['কুরিয়ার ও ডেলিভারি', 'রিটার্ন ও COD'],
    keywords: ['return', 'rto', 'failed delivery', 'cod', 'settlement', 'reconciliation', 'payout'],
  },
];

export const COURIER_DELIVERY_STABLE_ALIASES: Record<string, string> = {
  // Stable dot IDs
  'courier.delivery': 'courier_overview',
  'courier.overview': 'courier_overview',
  'courier.list': 'courier_list',
  'courier.shipments': 'courier_shipments',
  'courier.tracking': 'courier_tracking',
  'courier.personal_delivery': 'personal_delivery',
  'courier.returns': 'courier_returns',
  'courier.cod': 'courier_cod',
  'courier.api_logs': 'courier_api_logs',
  // Legacy route IDs preserved seamlessly
  delivery: 'courier_overview',
  courier_dashboard: 'courier_overview',
  couriers: 'courier_list',
  courier_services: 'courier_list',
  add_courier: 'courier_list',
  courier_bookings: 'courier_shipments',
  bulk_courier_booking: 'courier_shipments',
  parcel_tracking: 'courier_tracking',
  return_shipments: 'courier_returns',
  failed_deliveries_log: 'courier_returns',
  cod_management: 'courier_cod',
  codSettlement: 'courier_cod',
  courier_settlements: 'courier_cod',
  courier_reports: 'report_courier_performance',
};

export const COURIER_DELIVERY_LEGACY_HINTS: Record<
  string,
  {
    tab?: string;
    openAddCourier?: boolean;
  }
> = {
  add_courier: { openAddCourier: true },
  bulk_courier_booking: { tab: 'bulk' },
  courier_bookings: { tab: 'all' },
  failed_deliveries_log: { tab: 'failed' },
  return_shipments: { tab: 'returns' },
};

/**
 * Maps any delivery route (including embedded tabs like personal_delivery, courier_api_logs,
 * courier_tracking, courier_cod) to its parent sidebar submenu ID for clean active highlighting.
 */
export function getCourierParentMenuId(pageId: string): 'courier_overview' | 'courier_list' | 'courier_shipments' | 'courier_returns' {
  if (
    pageId === 'courier_list' ||
    pageId === 'couriers' ||
    pageId === 'courier_services' ||
    pageId === 'add_courier' ||
    pageId === 'personal_delivery' ||
    pageId === 'courier.personal_delivery' ||
    pageId === 'courier_api_logs' ||
    pageId === 'courier.api_logs'
  ) {
    return 'courier_list';
  }
  if (
    pageId === 'courier_shipments' ||
    pageId === 'courier_bookings' ||
    pageId === 'bulk_courier_booking' ||
    pageId === 'courier_tracking' ||
    pageId === 'parcel_tracking' ||
    pageId === 'courier.tracking'
  ) {
    return 'courier_shipments';
  }
  if (
    pageId === 'courier_returns' ||
    pageId === 'return_shipments' ||
    pageId === 'failed_deliveries_log' ||
    pageId === 'courier_cod' ||
    pageId === 'cod_management' ||
    pageId === 'courier_settlements' ||
    pageId === 'codSettlement' ||
    pageId === 'courier.cod'
  ) {
    return 'courier_returns';
  }
  return 'courier_overview';
}
