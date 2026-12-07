/**
 * ALVINA ERP — COURIER & DELIVERY MODULE ROUTER
 * Routes the 4 restructured submenus under COURIER & DELIVERY while preserving all legacy route IDs & deep links:
 *   1. Overview       (courier_overview)
 *   2. Couriers       (courier_list)       -> [Courier Accounts | Personal Delivery | API Logs]
 *   3. Shipments      (courier_shipments)  -> [All Shipments | Tracking]
 *   4. Returns & COD  (courier_returns)    -> [Returns | COD Settlements]
 *   + delivery_charges (DeliverySettingsView preserved)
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
import {
  COURIER_DELIVERY_LEGACY_HINTS,
  getCourierParentMenuId,
} from '../../../app/courierDeliveryNavigation';
import { CouriersView } from '../../../views/CouriersView';
import { CodSettlementView } from '../../../views/CodSettlementView';
import { DeliverySettingsView } from '../../../views/DeliverySettingsView';
import { CourierOverviewView } from '../../../views/courier/CourierOverviewView';
import { CourierShipmentsView } from '../../../views/courier/CourierShipmentsView';
import { CourierTrackingView } from '../../../views/courier/CourierTrackingView';
import { CourierReturnsView } from '../../../views/courier/CourierReturnsView';
import { CourierApiLogsView } from '../../../views/courier/CourierApiLogsView';
import { PersonalDeliveryView } from '../../../views/PersonalDeliveryView';
import { fetchCourierStateFromServer } from '../../../services/api/backendSyncService';
import { isDemoModeActive } from '../../../utils/storage';
import { Bike, FileCode, MapPin, Package, RotateCcw, Truck, Wallet } from 'lucide-react';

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
  const isBn = lang === 'bn';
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

  useEffect(() => {
    if (isDemoModeActive()) return;
    let cancelled = false;
    void fetchCourierStateFromServer().then((res) => {
      if (cancelled || !res.ok) return;
      courierService.hydrateFromServerBootstrap(res);
      refreshData();
    });
    return () => {
      cancelled = true;
    };
  }, []);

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

  // Preserved Delivery Charges settings view
  if (pageId === 'delivery_charges') {
    return <DeliverySettingsView config={config} onSaveConfig={onSaveConfig} lang={lang} />;
  }

  const parentSection = getCourierParentMenuId(pageId);

  // 2. Couriers Hub -> Courier Accounts | Personal Delivery | API Logs
  if (parentSection === 'courier_list') {
    const activeSubTab: 'accounts' | 'personal' | 'logs' =
      pageId === 'personal_delivery'
        ? 'personal'
        : pageId === 'courier_api_logs'
        ? 'logs'
        : 'accounts';

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] w-fit">
          <button
            type="button"
            onClick={() => handleCourierNavigate('courier_list')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'accounts'
                ? 'bg-[#0F2342] text-white keep-white'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface)]'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>{isBn ? 'কুরিয়ার অ্যাকাউন্টস' : 'Courier Accounts'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleCourierNavigate('personal_delivery')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'personal'
                ? 'bg-[#0F2342] text-white keep-white'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface)]'
            }`}
          >
            <Bike className="w-3.5 h-3.5" />
            <span>{isBn ? 'পার্সোনাল ডেলিভারি' : 'Personal Delivery'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleCourierNavigate('courier_api_logs')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'logs'
                ? 'bg-[#0F2342] text-white keep-white'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface)]'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>{isBn ? 'এপিআই লগস' : 'API Logs'}</span>
          </button>
        </div>

        {activeSubTab === 'accounts' && (
          <CouriersView
            couriers={couriers}
            userRole={userRole}
            openAddOnMount={Boolean(legacyHint.openAddCourier || pageId === 'add_courier')}
            onSaveCourier={onSaveCourier}
            onDeleteCourier={onDeleteCourier}
            onNotify={onNotify}
            lang={lang}
          />
        )}

        {activeSubTab === 'personal' && (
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
        )}

        {activeSubTab === 'logs' && (
          <CourierApiLogsView
            logs={apiLogs}
            actorName={actorName}
            onRefreshData={refreshData}
            onNotify={onNotify}
            lang={lang}
          />
        )}
      </div>
    );
  }

  // 3. Shipments Hub -> All Shipments | Tracking
  if (parentSection === 'courier_shipments') {
    const activeSubTab: 'all' | 'tracking' =
      pageId === 'courier_tracking' || pageId === 'parcel_tracking' ? 'tracking' : 'all';

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] w-fit">
          <button
            type="button"
            onClick={() => handleCourierNavigate('courier_shipments')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'all'
                ? 'bg-[#0F2342] text-white keep-white'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface)]'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>{isBn ? 'সকল শিপমেন্টস' : 'All Shipments'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleCourierNavigate('courier_tracking')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'tracking'
                ? 'bg-[#0F2342] text-white keep-white'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface)]'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>{isBn ? 'ট্র্যাকিং' : 'Tracking'}</span>
          </button>
        </div>

        {activeSubTab === 'all' ? (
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
        ) : (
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
        )}
      </div>
    );
  }

  // 4. Returns & COD Hub -> Returns | COD Settlements
  if (parentSection === 'courier_returns') {
    const activeSubTab: 'returns' | 'cod' =
      pageId === 'courier_cod' ||
      pageId === 'cod_management' ||
      pageId === 'courier_settlements' ||
      pageId === 'codSettlement'
        ? 'cod'
        : 'returns';

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] w-fit">
          <button
            type="button"
            onClick={() => handleCourierNavigate('courier_returns')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'returns'
                ? 'bg-[#0F2342] text-white keep-white'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface)]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isBn ? 'রিটার্নস' : 'Returns'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleCourierNavigate('courier_cod')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'cod'
                ? 'bg-[#0F2342] text-white keep-white'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface)]'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>{isBn ? 'COD সেটেলমেন্ট' : 'COD Settlements'}</span>
          </button>
        </div>

        {activeSubTab === 'returns' ? (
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
        ) : (
          <CodSettlementView
            settlements={settlements}
            orders={orders}
            actorName={actorName}
            onSaveSettlement={onSaveSettlement}
            onNotify={onNotify}
            lang={lang}
          />
        )}
      </div>
    );
  }

  // 1. Default: Overview (courier_overview)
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
