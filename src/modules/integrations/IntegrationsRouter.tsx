import React from 'react';
import { ShieldAlert } from 'lucide-react';
import type { BeautyBooking, CrmCustomer, Order, Product } from '../../types';
import { permissionService } from '../../services/permissions/permissionsService';
import { IntegrationsOverviewView } from './IntegrationsOverviewView';
import { ConnectionsView } from './ConnectionsView';
import { WebsiteConnectView } from './WebsiteConnectView';
import { StoreSyncView } from './StoreSyncView';
import { TrackingAnalyticsView } from './TrackingAnalyticsView';
import { OrderSecurityView } from './OrderSecurityView';
import { ApiManagementView } from './ApiManagementView';
import { ApiDocsView } from './ApiDocsView';

interface IntegrationsRouterProps {
  pageId: string;
  rawPageId?: string;
  products: Product[];
  orders: Order[];
  customers: CrmCustomer[];
  beautyBookings?: BeautyBooking[];
  webhooksCount?: number;
  userRole?: string;
  staffGrantedPermissions?: string[];
  onNavigate: (page: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const IntegrationsRouter: React.FC<IntegrationsRouterProps> = ({
  pageId,
  rawPageId,
  products,
  orders,
  customers,
  beautyBookings = [],
  webhooksCount,
  userRole = 'Admin',
  staffGrantedPermissions,
  onNavigate,
  onNotify,
}) => {
  const canView = permissionService.hasIntegrationPagePermission(
    userRole,
    pageId,
    staffGrantedPermissions
  );

  if (!canView) {
    return (
      <div className="max-w-xl mx-auto mt-10 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-6 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-base font-bold text-[var(--admin-text)]">Access Restricted</h2>
        <p className="text-xs text-[var(--admin-text-muted)]">
          Your role ({userRole}) does not have permission to access this API &amp; Integrations section. Request access from an Administrator under Staff &amp; HR -&gt; Roles &amp; Permissions.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  switch (pageId) {
    case 'integration_management':
      return (
        <IntegrationsOverviewView
          onNavigate={onNavigate}
          onNotify={onNotify}
          webhooksCount={webhooksCount}
        />
      );

    case 'integration_connections':
      return <ConnectionsView onNotify={onNotify} />;

    case 'website_connect':
      return <WebsiteConnectView onNotify={onNotify} />;

    case 'store_sync': {
      const initTab = rawPageId === 'integration_sync_logs' || rawPageId === 'sync_logs' ? 'history' : undefined;
      return (
        <StoreSyncView
          products={products}
          orders={orders}
          customers={customers}
          beautyBookings={beautyBookings}
          initialTab={initTab}
          onNotify={onNotify}
        />
      );
    }

    case 'tracking_analytics':
      return <TrackingAnalyticsView onNotify={onNotify} />;

    case 'order_security':
      return <OrderSecurityView orders={orders} onNotify={onNotify} />;

    case 'api_management': {
      let initTab: string | undefined;
      if (rawPageId === 'webhooks' || rawPageId === 'apiWebhooks') initTab = 'webhooks';
      else if (rawPageId === 'api_request_logs' || rawPageId === 'request_logs') initTab = 'request_logs';
      else if (rawPageId === 'api_error_logs' || rawPageId === 'error_logs') initTab = 'error_logs';
      else if (rawPageId === 'api_key_management') initTab = 'keys';
      else if (rawPageId === 'api_configuration') initTab = 'settings';
      return <ApiManagementView initialTab={initTab} onNotify={onNotify} />;
    }

    case 'api_docs':
      return <ApiDocsView onNotify={onNotify} />;

    default:
      return (
        <IntegrationsOverviewView
          onNavigate={onNavigate}
          onNotify={onNotify}
          webhooksCount={webhooksCount}
        />
      );
  }
};
