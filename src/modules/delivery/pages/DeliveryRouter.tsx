/**
 * ALVINA ERP — COURIER & DELIVERY MODULE ROUTER
 * Routes the exact 7 submenus under COURIER & DELIVERY while preserving all legacy route IDs & deep links:
 *   1. Overview         (courier_overview)
 *   2. Couriers         (courier_list)
 *   3. Shipments        (courier_shipments)
 *   4. Tracking         (courier_tracking)
 *   5. Returns          (courier_returns)
 *   6. COD Settlements  (courier_cod)
 *   7. API Logs         (courier_api_logs)
 *   + delivery_charges  (DeliverySettingsView preserved)
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  CodSettlement,
  CourierReturnRecord,
  CourierService as CourierServiceType,
  DeliveryExceptionRecord,
  ExchangeRecord,
  FailedDeliveryCase,
  Order,
  OrderStatus,
  PersonalDeliveryMan,
  PickupRequestRecord,
  ReturnRefund,
  ShipmentManifestRecord,
  ShipmentRecord,
  StaffMember,
  SystemConfig,
} from '../../../types';
import {
  CourierApiLog,
  courierService,
} from '../../../integrations/couriers/courierService';
import { COURIER_DELIVERY_LEGACY_HINTS } from '../../../app/courierDeliveryNavigation';
import { CouriersView } from '../../../views/CouriersView';
import { CodSettlementView } from '../../../views/CodSettlementView';
import { DeliverySettingsView } from '../../../views/DeliverySettingsView';
import { CourierOverviewView } from '../../../views/courier/CourierOverviewView';
import { CourierShipmentsView } from '../../../views/courier/CourierShipmentsView';
import { CourierTrackingView } from '../../../views/courier/CourierTrackingView';
import { CourierReturnsView } from '../../../views/courier/CourierReturnsView';
import { CourierApiLogsView } from '../../../views/courier/CourierApiLogsView';
import { PersonalDeliveryView } from '../../../views/PersonalDeliveryView';

interface DeliveryRouterProps {
  pageId: string;
  rawPageId?: string;
  couriers: CourierServiceType[];
  settlements: CodSettlement[];
  deliveryMen?: PersonalDeliveryMan[];
  staff?: StaffMember[];
  exchanges?: ExchangeRecord[];
  returns?: ReturnRefund[];
  config: SystemConfig;
  orders: Order[];
  userRole?: string;
  userName?: string;
  onSaveCourier: (courier: CourierServiceType) => void;
  onDeleteCourier: (id: number) => void;
  onSaveSettlement: (st: CodSettlement) => void;
  onSaveConfig: (cfg: SystemConfig) => void;
  onSaveOrder?: (order: Order) => void;
  onUpdateOrderStatus?: (orderId: number, status: OrderStatus) => void;
  onSaveDeliveryMen?: (next: PersonalDeliveryMan[]) => void;
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

export const DeliveryRouter: React.FC<DeliveryRouterProps> = ({
  pageId,
  rawPageId,
  couriers,
  settlements,
  deliveryMen = [],
  staff = [],
  exchanges = [],
  config,
  orders,
  userRole = 'Admin',
  userName,
  onSaveCourier,
  onDeleteCourier,
  onSaveSettlement,
  onSaveConfig,
  onSaveOrder,
  onUpdateOrderStatus,
  onSaveDeliveryMen,
  onNavigate,
  onNotify,
  lang = 'en',
}) => {
  const actorName = userName || config.user || 'Admin';

  const [shipments, setShipments] = useState<ShipmentRecord[]>(() =>
    courierService.syncFromOrdersAndExchanges(orders, exchanges)
  );
  const [pickups, setPickups] = useState<PickupRequestRecord[]>(() => courierService.getPickups());
  const [manifests, setManifests] = useState<ShipmentManifestRecord[]>(() => courierService.getManifests());
  const [courierReturns, setCourierReturns] = useState<CourierReturnRecord[]>(() =>
    courierService.getCourierReturns()
  );
  const [failedDeliveries, setFailedDeliveries] = useState<FailedDeliveryCase[]>(() =>
    courierService.getFailedDeliveries()
  );
  const [exceptions, setExceptions] = useState<DeliveryExceptionRecord[]>(() =>
    courierService.getDeliveryExceptions()
  );
  const [apiLogs, setApiLogs] = useState<CourierApiLog[]>(() => courierService.getApiLogs());

  const [navContext, setNavContext] = useState<{ trackingQuery?: string; tab?: string }>({});

  const refreshData = () => {
    setShipments(courierService.syncFromOrdersAndExchanges(orders, exchanges));
    setPickups(courierService.getPickups());
    setManifests(courierService.getManifests());
    setCourierReturns(courierService.getCourierReturns());
    setFailedDeliveries(courierService.getFailedDeliveries());
    setExceptions(courierService.getDeliveryExceptions());
    setApiLogs(courierService.getApiLogs());
  };

  useEffect(() => {
    refreshData();
  }, [orders, exchanges]);

  const legacyHint = useMemo(() => {
    if (rawPageId && COURIER_DELIVERY_LEGACY_HINTS[rawPageId]) {
      return COURIER_DELIVERY_LEGACY_HINTS[rawPageId];
    }
    return {};
  }, [rawPageId]);

  const handleCourierNavigate = (
    targetPageId: string,
    context?: { trackingQuery?: string; tab?: string }
  ) => {
    if (context) {
      setNavContext(context);
    } else {
      setNavContext({});
    }
    onNavigate(targetPageId);
  };

  // Preserved Delivery Charges settings view (accessible via settings or legacy links)
  if (pageId === 'delivery_charges') {
    return <DeliverySettingsView config={config} onSaveConfig={onSaveConfig} lang={lang} />;
  }

  // 2. Couriers (courier.list / courier_list)
  if (pageId === 'courier_list' || pageId === 'courier_services' || pageId === 'couriers' || pageId === 'add_courier') {
    return (
      <CouriersView
        couriers={couriers}
        userRole={userRole}
        openAddOnMount={Boolean(legacyHint.openAddCourier || pageId === 'add_courier')}
        onSaveCourier={onSaveCourier}
        onDeleteCourier={onDeleteCourier}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 3. Shipments (courier.shipments / courier_shipments)
  if (
    pageId === 'courier_shipments' ||
    pageId === 'courier_bookings' ||
    pageId === 'bulk_courier_booking'
  ) {
    return (
      <CourierShipmentsView
        shipments={shipments}
        orders={orders}
        exchanges={exchanges}
        couriers={couriers}
        pickups={pickups}
        manifests={manifests}
        exceptions={exceptions}
        config={config}
        actorName={actorName}
        initialTab={navContext.tab || legacyHint.tab}
        onRefreshData={refreshData}
        onSaveOrder={onSaveOrder}
        onNavigate={handleCourierNavigate}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 4. Tracking (courier.tracking / courier_tracking)
  if (pageId === 'courier_tracking' || pageId === 'parcel_tracking') {
    return (
      <CourierTrackingView
        shipments={shipments}
        orders={orders}
        exchanges={exchanges}
        initialQuery={navContext.trackingQuery || ''}
        onRefreshData={refreshData}
        onSaveOrder={onSaveOrder}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // Personal Delivery Riders & Parcels (moved from Orders to Courier & Delivery)
  if (pageId === 'personal_delivery') {
    return (
      <PersonalDeliveryView
        orders={orders}
        deliveryMen={deliveryMen}
        config={config}
        onSaveOrder={(ord) => onSaveOrder?.(ord)}
        onUpdateStatus={(id, st) => onUpdateOrderStatus?.(id, st as OrderStatus)}
        onSaveDeliveryMen={onSaveDeliveryMen}
        onNotify={(type, msg) => onNotify?.(type, msg)}
        lang={lang}
      />
    );
  }

  // 5. Returns (courier.returns / courier_returns)
  if (
    pageId === 'courier_returns' ||
    pageId === 'return_shipments' ||
    pageId === 'failed_deliveries_log'
  ) {
    return (
      <CourierReturnsView
        returns={courierReturns}
        failedDeliveries={failedDeliveries}
        exceptions={exceptions}
        shipments={shipments}
        orders={orders}
        staff={staff}
        actorName={actorName}
        initialTab={navContext.tab || legacyHint.tab}
        onRefreshData={refreshData}
        onNavigate={(id) => handleCourierNavigate(id)}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 6. COD Settlements (courier.cod / courier_cod)
  if (
    pageId === 'courier_cod' ||
    pageId === 'cod_management' ||
    pageId === 'courier_settlements' ||
    pageId === 'codSettlement'
  ) {
    return (
      <CodSettlementView
        settlements={settlements}
        orders={orders}
        actorName={actorName}
        onSaveSettlement={onSaveSettlement}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 7. API Logs (courier.api_logs / courier_api_logs)
  if (pageId === 'courier_api_logs') {
    return (
      <CourierApiLogsView
        logs={apiLogs}
        actorName={actorName}
        onRefreshData={refreshData}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 1. Default: Overview (courier.overview / courier_overview)
  return (
    <CourierOverviewView
      shipments={shipments}
      orders={orders}
      couriers={couriers}
      settlements={settlements}
      deliveryMen={deliveryMen}
      exceptions={exceptions}
      apiLogs={apiLogs}
      onNavigate={handleCourierNavigate}
      lang={lang}
    />
  );
};
