/**
 * ALVINA ERP - COURIER & DELIVERY RESTRUCTURED NAVIGATION ARCHITECTURE
 * Strictly enforces the 7 approved submenus under Main Menu COURIER & DELIVERY:
 *   1. Overview         (courier.overview  -> courier_overview)
 *   2. Couriers         (courier.list      -> courier_list)
 *   3. Shipments        (courier.shipments -> courier_shipments)
 *   4. Tracking         (courier.tracking  -> courier_tracking)
 *   5. Returns          (courier.returns   -> courier_returns)
 *   6. COD Settlements  (courier.cod       -> courier_cod)
 *   7. API Logs         (courier.api_logs  -> courier_api_logs)
 * Preserves all legacy route IDs & deep links via COURIER_DELIVERY_STABLE_ALIASES.
 */

import { NavPageItem } from './navigation';

export interface CourierDeliveryNavItem extends NavPageItem {
  stableId:
    | 'courier.overview'
    | 'courier.list'
    | 'courier.shipments'
    | 'courier.tracking'
    | 'courier.personal_delivery'
    | 'courier.returns'
    | 'courier.cod'
    | 'courier.api_logs';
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
    keywords: ['dashboard', 'kpi', 'performance', 'cod', 'exceptions', 'shipments'],
  },
  {
    stableId: 'courier.list',
    id: 'courier_list',
    titleEn: 'Couriers',
    titleBn: 'কুরিয়ারসমূহ',
    iconName: 'Truck',
    routeName: 'courier.list',
    url: '/courier/couriers',
    componentName: 'DeliveryRouter -> CouriersView',
    permission: 'delivery.couriers.manage',
    breadcrumbEn: ['Courier & Delivery', 'Couriers'],
    breadcrumbBn: ['কুরিয়ার ও ডেলিভারি', 'কুরিয়ারসমূহ'],
    keywords: ['steadfast', 'pathao', 'redx', 'paperfly', 'add courier', 'api', 'credentials'],
  },
  {
    stableId: 'courier.shipments',
    id: 'courier_shipments',
    titleEn: 'Shipments',
    titleBn: 'শিপমেন্টস',
    iconName: 'Package',
    routeName: 'courier.shipments',
    url: '/courier/shipments',
    componentName: 'DeliveryRouter -> CourierShipmentsView',
    permission: 'delivery.shipments.manage',
    breadcrumbEn: ['Courier & Delivery', 'Shipments'],
    breadcrumbBn: ['কুরিয়ার ও ডেলিভারি', 'শিপমেন্টস'],
    keywords: ['booking', 'bulk', 'pickup', 'manifest', 'label', 'consignment', 'exceptions'],
  },
  {
    stableId: 'courier.tracking',
    id: 'courier_tracking',
    titleEn: 'Tracking',
    titleBn: 'ট্র্যাকিং',
    iconName: 'MapPin',
    routeName: 'courier.tracking',
    url: '/courier/tracking',
    componentName: 'DeliveryRouter -> CourierTrackingView',
    permission: 'delivery.tracking.view',
    breadcrumbEn: ['Courier & Delivery', 'Tracking'],
    breadcrumbBn: ['কুরিয়ার ও ডেলিভারি', 'ট্র্যাকিং'],
    keywords: ['track', 'timeline', 'webhook', 'sync', 'consignment'],
  },
  {
    stableId: 'courier.personal_delivery',
    id: 'personal_delivery',
    titleEn: 'Personal Delivery',
    titleBn: 'পার্সোনাল ডেলিভারি',
    iconName: 'Bike',
    routeName: 'courier.personal_delivery',
    url: '/courier/personal-delivery',
    componentName: 'DeliveryRouter -> PersonalDeliveryView',
    permission: 'delivery.shipments.manage',
    breadcrumbEn: ['Courier & Delivery', 'Personal Delivery'],
    breadcrumbBn: ['কুরিয়ার ও ডেলিভারি', 'পার্সোনাল ডেলিভারি'],
    keywords: ['rider', 'deliveryman', 'personal', 'bike', 'parcel'],
  },
  {
    stableId: 'courier.returns',
    id: 'courier_returns',
    titleEn: 'Returns',
    titleBn: 'রিটার্নস',
    iconName: 'RotateCcw',
    routeName: 'courier.returns',
    url: '/courier/returns',
    componentName: 'DeliveryRouter -> CourierReturnsView',
    permission: 'delivery.returns.manage',
    breadcrumbEn: ['Courier & Delivery', 'Returns'],
    breadcrumbBn: ['কুরিয়ার ও ডেলিভারি', 'রিটার্নস'],
    keywords: ['return', 'rto', 'failed delivery', 'exceptions', 'receiving'],
  },
  {
    stableId: 'courier.cod',
    id: 'courier_cod',
    titleEn: 'COD Settlements',
    titleBn: 'COD সেটেলমেন্ট',
    iconName: 'Wallet',
    routeName: 'courier.cod',
    url: '/courier/cod-settlements',
    componentName: 'DeliveryRouter -> CodSettlementView',
    permission: 'delivery.cod.reconcile',
    breadcrumbEn: ['Courier & Delivery', 'COD Settlements'],
    breadcrumbBn: ['কুরিয়ার ও ডেলিভারি', 'COD সেটেলমেন্ট'],
    keywords: ['cod', 'settlement', 'reconciliation', 'payout', 'bkash', 'bank'],
  },
  {
    stableId: 'courier.api_logs',
    id: 'courier_api_logs',
    titleEn: 'API Logs',
    titleBn: 'এপিআই লগস',
    iconName: 'FileCode',
    routeName: 'courier.api_logs',
    url: '/courier/api-logs',
    componentName: 'DeliveryRouter -> CourierApiLogsView',
    permission: 'delivery.api_logs.view',
    breadcrumbEn: ['Courier & Delivery', 'API Logs'],
    breadcrumbBn: ['কুরিয়ার ও ডেলিভারি', 'এপিআই লগস'],
    keywords: ['api', 'logs', 'webhook', 'retry', 'diagnostics', 'health'],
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
