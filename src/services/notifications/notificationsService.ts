/**
 * ALVINA ERP - CENTRALIZED NOTIFICATION SERVICE
 * Manages live operational alerts, module-scoped notifications, and alert preferences.
 */

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  module:
    | 'orders'
    | 'products'
    | 'stock'
    | 'payments'
    | 'courier'
    | 'marketing'
    | 'staff'
    | 'security'
    | 'updates'
    | 'system';
  severity: 'info' | 'success' | 'warning' | 'critical';
  timestamp: string;
  isRead: boolean;
  isArchived: boolean;
  actionUrl?: string;
  metadata?: Record<string, any>;
}

const STORAGE_KEY = 'alvina_erp_notifications';
const PREFS_KEY = 'alvina_erp_notif_prefs';

export interface NotificationPreferences {
  emailAlerts: boolean;
  soundAlerts: boolean;
  orderAlerts: boolean;
  stockAlerts: boolean;
  paymentAlerts: boolean;
  courierAlerts: boolean;
  securityAlerts: boolean;
  updateAlerts?: boolean;
}

const DEFAULT_PREFS: NotificationPreferences = {
  emailAlerts: true,
  soundAlerts: true,
  orderAlerts: true,
  stockAlerts: true,
  paymentAlerts: true,
  courierAlerts: true,
  securityAlerts: true,
  updateAlerts: true,
};

const SEED_NOTIFICATIONS: SystemNotification[] = [
  {
    id: 'notif-upd-1',
    title: 'ALVINA ERP — 4-Stage Order Pipeline & 80mm Sticker Print Active',
    message: 'Simplified 4-Stage + 4-Exception Order Pipeline, connected Courier API dispatch, and 80mm thermal sticker format are active.',
    module: 'updates',
    severity: 'success',
    timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    isRead: false,
    isArchived: false,
    actionUrl: 'all_orders',
  },
  {
    id: 'notif-upd-2',
    title: 'Website CMS & Shared Inventory Sync Live',
    message: 'Product updates, Preorder bookings, and Homepage Visual Builder changes sync automatically with the storefront database.',
    module: 'updates',
    severity: 'info',
    timestamp: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    isRead: false,
    isArchived: false,
    actionUrl: 'website_overview',
  },
  {
    id: 'notif-1',
    title: 'New Website Order Received',
    message: 'Website Customer placed order ALV-ORD-8821 online (৳3,200).',
    module: 'orders',
    severity: 'success',
    timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    isRead: false,
    isArchived: false,
    actionUrl: 'all_orders',
  },
  {
    id: 'notif-2',
    title: 'Low Stock Alert: Inventory Watch',
    message: 'Pure Georgette Royal Anarkali (Size 40) stock dropped below 5 units.',
    module: 'stock',
    severity: 'warning',
    timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    isRead: false,
    isArchived: false,
    actionUrl: 'product_catalogue',
  },
  {
    id: 'notif-3',
    title: 'Steadfast Courier Dispatch Confirmed',
    message: 'Consignment #SF-99201 is booked and ready for courier pickup.',
    module: 'courier',
    severity: 'info',
    timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    isRead: true,
    isArchived: false,
    actionUrl: 'courier_services',
  },
  {
    id: 'notif-4',
    title: 'bKash Payment Verification Request',
    message: 'Order #ALV-8492 bKash merchant payment (TrxID: 9X82LLQ) requires verification.',
    module: 'payments',
    severity: 'info',
    timestamp: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    isRead: false,
    isArchived: false,
    actionUrl: 'payment_verification',
  },
];

class NotificationService {
  private listeners: Array<() => void> = [];

  getNotifications(): SystemNotification[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_NOTIFICATIONS));
        return SEED_NOTIFICATIONS;
      }
      return JSON.parse(stored);
    } catch {
      return SEED_NOTIFICATIONS;
    }
  }

  saveNotifications(items: SystemNotification[]): void {
    try {
      const normalized = items.map((it: any) => ({
        ...it,
        actionUrl: it.actionUrl || it.linkPage || undefined,
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      this.notifyListeners();
    } catch (e) {
      console.error('Failed to persist notifications:', e);
    }
  }

  addNotification(
    notif: Omit<SystemNotification, 'id' | 'timestamp' | 'isRead' | 'isArchived'>
  ): SystemNotification {
    const newRecord: SystemNotification = {
      ...notif,
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toISOString(),
      isRead: false,
      isArchived: false,
    };

    const current = this.getNotifications();
    this.saveNotifications([newRecord, ...current]);
    return newRecord;
  }

  markRead(id: string): void {
    const list = this.getNotifications().map((n) => (n.id === id ? { ...n, isRead: true } : n));
    this.saveNotifications(list);
  }

  markUnread(id: string): void {
    const list = this.getNotifications().map((n) => (n.id === id ? { ...n, isRead: false } : n));
    this.saveNotifications(list);
  }

  markAllRead(): void {
    const list = this.getNotifications().map((n) => ({ ...n, isRead: true }));
    this.saveNotifications(list);
  }

  archive(id: string): void {
    const list = this.getNotifications().map((n) => (n.id === id ? { ...n, isArchived: true } : n));
    this.saveNotifications(list);
  }

  deleteNotification(id: string): void {
    const list = this.getNotifications().filter((n) => n.id !== id);
    this.saveNotifications(list);
  }

  getPreferences(): NotificationPreferences {
    try {
      const p = localStorage.getItem(PREFS_KEY);
      return p ? JSON.parse(p) : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  }

  savePreferences(prefs: NotificationPreferences): void {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (e) {
      console.error('Failed to save notification preferences:', e);
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error('Notification listener error:', err);
      }
    });
  }
}

export const notificationService = new NotificationService();
