import React, { useEffect, useState } from 'react';
import {
  Language,
  SystemConfig,
  WebsiteNotificationSettings,
} from '../../../types';
import { SettingsPanelShell } from './SettingsPanelShell';
import { settingsApiService } from '../../../services/api/settingsService';
import { NOTIFICATION_SOUND_PRESETS, sounds } from '../../../utils/soundEffects';
import {
  Bell,
  CheckCircle2,
  Mail,
  MessageSquare,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface NotificationSettingsViewProps {
  config: SystemConfig;
  websiteNotificationSettings?: WebsiteNotificationSettings;
  onSaveConfig: (updated: SystemConfig, summary?: string) => void;
  onSaveWebsiteNotificationSettings?: (next: WebsiteNotificationSettings) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  onNavigate?: (pageId: string) => void;
  lang?: Language;
}

type NotificationTab = 'admin' | 'customer' | 'channels' | 'templates' | 'preferences';

const TABS: { id: NotificationTab; label: string }[] = [
  { id: 'admin', label: 'Admin Alerts' },
  { id: 'customer', label: 'Customer Alerts' },
  { id: 'channels', label: 'Channels' },
  { id: 'templates', label: 'Templates' },
  { id: 'preferences', label: 'Preferences' },
];

type AdminRule = NonNullable<NonNullable<SystemConfig['notificationRules']>['adminEventRules']>[number];
type CustomerRule = NonNullable<NonNullable<SystemConfig['notificationRules']>['customerEventRules']>[number];
type ChannelItem = NonNullable<NonNullable<SystemConfig['notificationRules']>['channelConfigs']>[number];
type TemplateItem = NonNullable<NonNullable<SystemConfig['notificationRules']>['templates']>[number];

const DEFAULT_ADMIN_RULES: AdminRule[] = [
  { eventKey: 'new_website_order', category: 'Orders', label: 'New Website Order Placed', enabled: true, priority: 'High', recipientRole: 'Order Manager', channel: 'In-App', sound: 'chime', desktop: true, escalateMinutes: 15, escalateToRole: 'Admin' },
  { eventKey: 'new_pos_order', category: 'Sales & POS', label: 'New Showroom POS Sale', enabled: true, priority: 'Medium', recipientRole: 'Accountant', channel: 'In-App', sound: 'pop', desktop: false, escalateMinutes: 0, escalateToRole: 'Admin' },
  { eventKey: 'high_value_order', category: 'Orders', label: 'High-Value Order Alert (≥ ৳10,000)', enabled: true, priority: 'High', recipientRole: 'Admin', channel: 'In-App', sound: 'bell', desktop: true, escalateMinutes: 10, escalateToRole: 'Founder', thresholdValue: 10000 },
  { eventKey: 'order_cancelled', category: 'Orders', label: 'Order Cancelled', enabled: true, priority: 'Medium', recipientRole: 'Order Manager', channel: 'In-App', sound: 'pulse', desktop: true, escalateMinutes: 30, escalateToRole: 'Admin' },
  { eventKey: 'courier_exception', category: 'Delivery', label: 'Courier Delivery Exception / RTO', enabled: true, priority: 'Urgent', recipientRole: 'Courier Operator', channel: 'In-App', sound: 'bell', desktop: true, escalateMinutes: 20, escalateToRole: 'Admin' },
  { eventKey: 'cod_mismatch', category: 'Finance', label: 'Courier COD Settlement Mismatch', enabled: true, priority: 'Urgent', recipientRole: 'Accounts Manager', channel: 'Email', sound: 'bell', desktop: true, escalateMinutes: 15, escalateToRole: 'Founder' },
  { eventKey: 'payment_received', category: 'Payments', label: 'Advance / MFS Payment Submitted', enabled: true, priority: 'High', recipientRole: 'Accountant', channel: 'In-App', sound: 'chime', desktop: true, escalateMinutes: 20, escalateToRole: 'Admin' },
  { eventKey: 'payment_failed', category: 'Payments', label: 'Payment Verification Failed', enabled: true, priority: 'High', recipientRole: 'Accounts Manager', channel: 'In-App', sound: 'pulse', desktop: true, escalateMinutes: 15, escalateToRole: 'Admin' },
  { eventKey: 'refund_requested', category: 'Returns & Refunds', label: 'Refund Request Created', enabled: true, priority: 'High', recipientRole: 'Accounts Manager', channel: 'In-App', sound: 'bell', desktop: true, escalateMinutes: 30, escalateToRole: 'Admin' },
  { eventKey: 'exchange_requested', category: 'Returns & Refunds', label: 'Exchange Request Submitted', enabled: true, priority: 'Medium', recipientRole: 'Order Manager', channel: 'In-App', sound: 'chime', desktop: false, escalateMinutes: 60, escalateToRole: 'Admin' },
  { eventKey: 'low_stock', category: 'Inventory', label: 'Low Stock Threshold Reached', enabled: true, priority: 'High', recipientRole: 'Inventory Manager', channel: 'In-App', sound: 'pulse', desktop: true, escalateMinutes: 60, escalateToRole: 'Admin' },
  { eventKey: 'stockout_sku', category: 'Inventory', label: 'Product Completely Out of Stock', enabled: true, priority: 'Urgent', recipientRole: 'Inventory Manager', channel: 'Email', sound: 'bell', desktop: true, escalateMinutes: 30, escalateToRole: 'Admin' },
  { eventKey: 'new_beauty_booking', category: 'Beauty Parlour', label: 'New Beauty Parlour Appointment Booking', enabled: true, priority: 'High', recipientRole: 'Manager', channel: 'In-App', sound: 'harp', desktop: true, escalateMinutes: 15, escalateToRole: 'Admin' },
  { eventKey: 'booking_rescheduled', category: 'Beauty Parlour', label: 'Beauty Booking Rescheduled / Cancelled', enabled: true, priority: 'Medium', recipientRole: 'Manager', channel: 'In-App', sound: 'pop', desktop: false, escalateMinutes: 0, escalateToRole: 'Admin' },
  { eventKey: 'new_customer_signup', category: 'Customers & CRM', label: 'New VIP / Customer Registration', enabled: false, priority: 'Low', recipientRole: 'Marketing Manager', channel: 'In-App', sound: 'chime', desktop: false, escalateMinutes: 0, escalateToRole: 'Admin' },
  { eventKey: 'fraud_risk_order', category: 'Risk & Security', label: 'High Fraud Risk / Low Delivery Success Order', enabled: true, priority: 'Urgent', recipientRole: 'Order Manager', channel: 'In-App', sound: 'bell', desktop: true, escalateMinutes: 10, escalateToRole: 'Admin' },
  { eventKey: 'staff_leave_request', category: 'Staff & HR', label: 'Staff Leave Application Submitted', enabled: true, priority: 'Medium', recipientRole: 'HR Manager', channel: 'In-App', sound: 'pop', desktop: true, escalateMinutes: 120, escalateToRole: 'Admin' },
  { eventKey: 'discount_approval', category: 'Approvals', label: 'High Discount / Large Expense Approval Needed', enabled: true, priority: 'High', recipientRole: 'Admin', channel: 'In-App', sound: 'bell', desktop: true, escalateMinutes: 30, escalateToRole: 'Founder' },
  { eventKey: 'backup_failed', category: 'Backup & Storage', label: 'Backup Failed / Verification Mismatch', enabled: true, priority: 'Urgent', recipientRole: 'Founder', channel: 'Email', sound: 'bell', desktop: true, escalateMinutes: 5, escalateToRole: 'Founder' },
  { eventKey: 'storage_quota_warning', category: 'Backup & Storage', label: 'Backup Storage Quota Exceeded 80%', enabled: true, priority: 'Urgent', recipientRole: 'Super Admin', channel: 'Email', sound: 'bell', desktop: true, escalateMinutes: 15, escalateToRole: 'Founder' },
  { eventKey: 'suspicious_login', category: 'Security', label: 'Suspicious Login / 5 Failed Password Attempts', enabled: true, priority: 'Urgent', recipientRole: 'Founder', channel: 'Email', sound: 'bell', desktop: true, escalateMinutes: 5, escalateToRole: 'Founder' },
  { eventKey: 'api_webhook_failure', category: 'API & Integrations', label: 'External API / Webhook Delivery Failure', enabled: true, priority: 'High', recipientRole: 'Super Admin', channel: 'In-App', sound: 'pulse', desktop: true, escalateMinutes: 20, escalateToRole: 'Founder' },
  { eventKey: 'maintenance_toggled', category: 'System Health', label: 'Maintenance Mode Enabled / Disabled', enabled: true, priority: 'High', recipientRole: 'Admin', channel: 'In-App', sound: 'chime', desktop: true, escalateMinutes: 0, escalateToRole: 'Founder' },
];

const DEFAULT_CUSTOMER_RULES: CustomerRule[] = [
  { eventKey: 'cust_order_placed', label: 'Order Placed Confirmation', enabled: true, channel: 'SMS', templateId: 'tpl_order_placed' },
  { eventKey: 'cust_order_confirmed', label: 'Order Confirmed Notice', enabled: true, channel: 'SMS', templateId: 'tpl_order_confirmed' },
  { eventKey: 'cust_order_packed', label: 'Order Packed / RTS Ready', enabled: false, channel: 'SMS', templateId: 'tpl_order_packed' },
  { eventKey: 'cust_order_shipped', label: 'Shipped + Tracking ID Alert', enabled: true, channel: 'SMS', templateId: 'tpl_order_shipped' },
  { eventKey: 'cust_out_for_delivery', label: 'Out for Delivery Notice', enabled: true, channel: 'SMS', templateId: 'tpl_out_for_delivery' },
  { eventKey: 'cust_order_delivered', label: 'Delivered & Review Invite', enabled: true, channel: 'SMS', templateId: 'tpl_delivered' },
  { eventKey: 'cust_order_cancelled', label: 'Order Cancelled Notification', enabled: true, channel: 'SMS', templateId: 'tpl_cancelled' },
  { eventKey: 'cust_payment_received', label: 'Payment / Advance Verified', enabled: true, channel: 'SMS', templateId: 'tpl_payment_ok' },
  { eventKey: 'cust_payment_pending', label: 'Pending Payment Reminder', enabled: false, channel: 'SMS', templateId: 'tpl_payment_pending' },
  { eventKey: 'cust_refund_processed', label: 'Refund Sent Confirmation', enabled: true, channel: 'SMS', templateId: 'tpl_refund' },
  { eventKey: 'cust_exchange_approved', label: 'Exchange Approved & Dispatched', enabled: true, channel: 'SMS', templateId: 'tpl_exchange' },
  { eventKey: 'cust_preorder_ready', label: 'Pre-Order Stock Arrived', enabled: true, channel: 'SMS', templateId: 'tpl_preorder' },
  { eventKey: 'cust_parlour_confirmed', label: 'Beauty Parlour Appointment Confirmed', enabled: true, channel: 'SMS', templateId: 'tpl_booking_ok' },
  { eventKey: 'cust_parlour_reminder', label: 'Beauty Parlour Appointment Reminder', enabled: true, channel: 'SMS', templateId: 'tpl_booking_rem' },
  { eventKey: 'cust_otp_security', label: 'Login OTP & Account Security Code', enabled: true, channel: 'SMS', templateId: 'tpl_otp' },
];

const DEFAULT_CHANNELS: ChannelItem[] = [
  { id: 'in_app', label: 'In-App Notification Bell', enabled: true, provider: 'ALVINA Real-Time Feed', isDefault: true, backupChannel: 'browser', failoverEnabled: true },
  { id: 'sms', label: 'SMS Gateway (Bangladesh)', enabled: true, provider: 'Connected BulkSMS / SSLWireless', isDefault: true, backupChannel: 'email', failoverEnabled: true },
  { id: 'email', label: 'Transactional Email (SMTP)', enabled: true, provider: 'System Mailer', isDefault: false, backupChannel: 'in_app', failoverEnabled: true },
  { id: 'whatsapp', label: 'WhatsApp Business Cloud API', enabled: false, provider: 'API & Integrations -> Connections', isDefault: false, backupChannel: 'sms', failoverEnabled: true },
  { id: 'browser', label: 'Browser Desktop Notifications', enabled: true, provider: 'Web Notification API', isDefault: false, backupChannel: 'in_app', failoverEnabled: false },
  { id: 'push', label: 'Staff Mobile / Push Alerts', enabled: false, provider: 'Web Push Service', isDefault: false, backupChannel: 'in_app', failoverEnabled: false },
];

const DEFAULT_TEMPLATES: TemplateItem[] = [
  {
    id: 'tpl_order_placed',
    name: 'Order Placed Confirmation',
    eventKey: 'cust_order_placed',
    subject: 'Your ALVINA Order {order_id} is received',
    bodyEn: 'Dear {customer_name}, thank you for shopping at ALVINA! Order {order_id} total {total_amount} has been placed.',
    bodyBn: 'প্রিয় {customer_name}, ALVINA থেকে অর্ডার করার জন্য ধন্যবাদ! অর্ডার {order_id} (মোট {total_amount}) গ্রহণ করা হয়েছে।',
    active: true,
  },
  {
    id: 'tpl_order_shipped',
    name: 'Order Shipped + Tracking ID',
    eventKey: 'cust_order_shipped',
    subject: 'Order {order_id} Shipped — Track {tracking_id}',
    bodyEn: 'Hi {customer_name}, your ALVINA order {order_id} is shipped ({delivery_status}). Tracking ID: {tracking_id}.',
    bodyBn: 'প্রিয় {customer_name}, আপনার অর্ডার {order_id} কুরিয়ারে পাঠানো হয়েছে। ট্র্যাকিং আইডি: {tracking_id}।',
    active: true,
  },
  {
    id: 'tpl_booking_ok',
    name: 'Beauty Parlour Booking Confirmed',
    eventKey: 'cust_parlour_confirmed',
    subject: 'ALVINA Beauty Parlour Slot Confirmed',
    bodyEn: 'Hello {customer_name}, your ALVINA Beauty Parlour booking on {booking_date} is confirmed. Call 01956591199 for assistance.',
    bodyBn: 'প্রিয় {customer_name}, আগামী {booking_date} তারিখে ALVINA বিউটি পার্লারে আপনার বুকিং কনফার্ম হয়েছে।',
    active: true,
  },
];

const TEMPLATE_VARIABLES = ['{customer_name}', '{order_id}', '{total_amount}', '{tracking_id}', '{delivery_status}', '{booking_date}'];

export const NotificationSettingsView: React.FC<NotificationSettingsViewProps> = ({
  config,
  websiteNotificationSettings,
  onSaveConfig,
  onSaveWebsiteNotificationSettings,
  onNotify,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<NotificationTab>('admin');
  const [rules, setRules] = useState<NonNullable<SystemConfig['notificationRules']>>(() => ({
    ...(config.notificationRules || {}),
    adminEventRules: config.notificationRules?.adminEventRules?.length ? config.notificationRules.adminEventRules : DEFAULT_ADMIN_RULES,
    customerEventRules: config.notificationRules?.customerEventRules?.length ? config.notificationRules.customerEventRules : DEFAULT_CUSTOMER_RULES,
    channelConfigs: config.notificationRules?.channelConfigs?.length ? config.notificationRules.channelConfigs : DEFAULT_CHANNELS,
    templates: config.notificationRules?.templates?.length ? config.notificationRules.templates : DEFAULT_TEMPLATES,
  }));
  const [catFilter, setCatFilter] = useState<string>('All');
  const [selectedTplId, setSelectedTplId] = useState<string>(DEFAULT_TEMPLATES[0].id);
  const [whatsappConnected, setWhatsappConnected] = useState<boolean>(false);
  const [smsConnected, setSmsConnected] = useState<boolean>(true);
  const [testSending, setTestSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    settingsApiService
      .fetchState()
      .then((st) => {
        setWhatsappConnected(Boolean(st.connectedProviders?.whatsappConnected));
        setSmsConnected(Boolean(st.connectedProviders?.smsConnected));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setRules({
      ...(config.notificationRules || {}),
      adminEventRules: config.notificationRules?.adminEventRules?.length ? config.notificationRules.adminEventRules : DEFAULT_ADMIN_RULES,
      customerEventRules: config.notificationRules?.customerEventRules?.length ? config.notificationRules.customerEventRules : DEFAULT_CUSTOMER_RULES,
      channelConfigs: config.notificationRules?.channelConfigs?.length ? config.notificationRules.channelConfigs : DEFAULT_CHANNELS,
      templates: config.notificationRules?.templates?.length ? config.notificationRules.templates : DEFAULT_TEMPLATES,
    });
    setDirty(false);
  }, [config]);

  const setField = <K extends keyof typeof rules>(k: K, v: (typeof rules)[K]) => {
    setRules((prev) => ({ ...prev, [k]: v }));
    setDirty(true);
  };

  const adminRules = rules.adminEventRules || DEFAULT_ADMIN_RULES;
  const customerRules = rules.customerEventRules || DEFAULT_CUSTOMER_RULES;
  const channelConfigs = rules.channelConfigs || DEFAULT_CHANNELS;
  const templates = rules.templates || DEFAULT_TEMPLATES;
  const categories = ['All', ...Array.from(new Set(adminRules.map((r) => r.category)))];
  const visibleAdminRules = catFilter === 'All' ? adminRules : adminRules.filter((r) => r.category === catFilter);
  const activeTemplate = templates.find((t) => t.id === selectedTplId) || templates[0];

  const handleSave = async (summary?: string) => {
    setSaving(true);
    try {
      const res = await settingsApiService.saveSettingsSection(
        { notificationRules: rules },
        'notifications',
        'settings.notifications.manage',
        summary || 'Updated Notification Rules & Sound Preferences'
      );
      onSaveConfig(res.config, summary || 'Updated Notification Rules');
      if (rules.selectedSoundId) {
        sounds.setSelectedNotificationSound(rules.selectedSoundId);
      }
      if (typeof rules.soundVolume === 'number') {
        sounds.setVolume(rules.soundVolume);
      }
      if (typeof rules.soundMuted === 'boolean') {
        sounds.setMuted(rules.soundMuted);
      }
      if (onSaveWebsiteNotificationSettings && websiteNotificationSettings) {
        onSaveWebsiteNotificationSettings({
          ...websiteNotificationSettings,
          channels: {
            ...websiteNotificationSettings.channels,
            sms: rules.smsChannel ?? websiteNotificationSettings.channels.sms,
            email: rules.emailChannel ?? websiteNotificationSettings.channels.email,
            whatsapp: rules.whatsappChannel ?? websiteNotificationSettings.channels.whatsapp,
          },
        });
      }
      setDirty(false);
      onNotify?.('success', isBn ? 'নোটিফিকেশন সেটিংস সংরক্ষিত হয়েছে' : 'Notification settings saved');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to save notification settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async (channel: string, eventLabel: string, message?: string) => {
    setTestSending(true);
    try {
      const res = await settingsApiService.sendTestNotification(channel, eventLabel, message);
      sounds.playNotice();
      onNotify?.('success', res.detail);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Test alert failed');
    } finally {
      setTestSending(false);
    }
  };

  return (
    <SettingsPanelShell
      title={isBn ? 'নোটিফিকেশন ও অ্যালার্ট সেটিংস' : 'Notification Settings'}
      subtitle={
        isBn
          ? 'অ্যাডমিন ইভেন্ট (১৩ ক্যাটাগরি / ২৩ ইভেন্ট), কাস্টমার SMS/Email/WhatsApp, চ্যানেল ফেইলওভার, টেমপ্লেট এবং সাউন্ড'
          : 'Admin alerts (13 categories / 23 events), customer notifications, channels & failover, templates, sound & quiet hours'
      }
      icon={<Bell className="w-5 h-5 text-[#831843]" />}
      lang={lang}
      tabs={TABS}
      activeTab={tab}
      onTabChange={(id) => setTab(id as NotificationTab)}
      hasUnsavedChanges={dirty}
      isSaving={saving}
      onSave={() => handleSave()}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="notifications"
    >
      {/* TAB 1: ADMIN ALERTS (23 Events across 13 Categories) */}
      {tab === 'admin' && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                    catFilter === cat
                      ? 'bg-[#831843] text-white keep-white'
                      : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={testSending}
              onClick={() => handleSendTest('In-App', 'Admin High-Priority Order Alert')}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-[#831843]" />
              <span>Test Admin Alert</span>
            </button>
          </div>

          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold text-[var(--admin-text-muted)]">
                <tr>
                  <th className="p-3">Enable</th>
                  <th className="p-3">Event &amp; Category</th>
                  <th className="p-3">Priority</th>
                  <th className="p-3">Recipient Role</th>
                  <th className="p-3">Channel</th>
                  <th className="p-3">Sound</th>
                  <th className="p-3">Escalate (Min)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {visibleAdminRules.map((rule) => {
                  const updateRule = (patch: Partial<AdminRule>) =>
                    setField(
                      'adminEventRules',
                      adminRules.map((r) => (r.eventKey === rule.eventKey ? { ...r, ...patch } : r))
                    );
                  return (
                    <tr key={rule.eventKey} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={(e) => updateRule({ enabled: e.target.checked })}
                          className="accent-[#831843]"
                        />
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-[var(--admin-text)]">{rule.label}</div>
                        <div className="text-[10px] text-[var(--admin-text-muted)]">{rule.category}</div>
                      </td>
                      <td className="p-3">
                        <select
                          value={rule.priority}
                          onChange={(e) => updateRule({ priority: e.target.value as any })}
                          className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                        >
                          <option value="Low">Low</option>
                          <option value="Medium">Medium</option>
                          <option value="High">High</option>
                          <option value="Urgent">Urgent</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <select
                          value={rule.recipientRole}
                          onChange={(e) => updateRule({ recipientRole: e.target.value })}
                          className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                        >
                          <option value="Founder">Founder</option>
                          <option value="Super Admin">Super Admin</option>
                          <option value="Admin">Admin</option>
                          <option value="Manager">Manager</option>
                          <option value="Order Manager">Order Manager</option>
                          <option value="Inventory Manager">Inventory Manager</option>
                          <option value="Accounts Manager">Accounts Manager</option>
                          <option value="Accountant">Accountant</option>
                          <option value="Courier Operator">Courier Operator</option>
                          <option value="HR Manager">HR Manager</option>
                          <option value="Marketing Manager">Marketing Manager</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <select
                          value={rule.channel}
                          onChange={(e) => updateRule({ channel: e.target.value as any })}
                          className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                        >
                          <option value="In-App">In-App</option>
                          <option value="Email">Email</option>
                          <option value="SMS">SMS</option>
                          <option value="WhatsApp">WhatsApp</option>
                          <option value="Push">Push</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <select
                          value={rule.sound}
                          onChange={(e) => {
                            const s = e.target.value as any;
                            updateRule({ sound: s });
                            sounds.previewNotificationSound(s);
                          }}
                          className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                        >
                          {NOTIFICATION_SOUND_PRESETS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.labelEn}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-3 font-mono">
                        <input
                          type="number"
                          value={rule.escalateMinutes}
                          onChange={(e) => updateRule({ escalateMinutes: Number(e.target.value) })}
                          className="w-16 px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOMER ALERTS (15 Events + Honest WhatsApp connection status) */}
      {tab === 'customer' && (
        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
            <div>
              <b>Customer Transactional Delivery Status:</b> SMS ({smsConnected ? 'Ready' : 'Not Connected'}) · WhatsApp ({whatsappConnected ? 'Connected' : 'Not Connected — only if connected and supported'}).
            </div>
            {!whatsappConnected && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('integration_connections')}
                className="px-3 py-1 rounded-lg bg-[#831843] text-white keep-white font-bold cursor-pointer"
              >
                Connect WhatsApp Provider
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {customerRules.map((c) => {
              const updateCust = (patch: Partial<CustomerRule>) =>
                setField(
                  'customerEventRules',
                  customerRules.map((r) => (r.eventKey === c.eventKey ? { ...r, ...patch } : r))
                );
              return (
                <div key={c.eventKey} className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={c.enabled}
                      onChange={(e) => updateCust({ enabled: e.target.checked })}
                      className="accent-[#831843]"
                    />
                    <span className="font-semibold text-[var(--admin-text)]">{c.label}</span>
                  </label>
                  <select
                    value={c.channel}
                    onChange={(e) => {
                      const nextCh = e.target.value as 'SMS' | 'Email' | 'WhatsApp';
                      if (nextCh === 'WhatsApp' && !whatsappConnected) {
                        onNotify?.('warning', 'WhatsApp provider is not connected under API & Integrations -> Connections. SMS failover recommended.');
                      }
                      updateCust({ channel: nextCh });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                  >
                    <option value="SMS">SMS</option>
                    <option value="Email">Email</option>
                    <option value="WhatsApp" disabled={!whatsappConnected}>
                      WhatsApp {whatsappConnected ? '(Connected)' : '(only if connected and supported)'}
                    </option>
                  </select>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: CHANNELS */}
      {tab === 'channels' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {channelConfigs.map((ch) => {
            const updateCh = (patch: Partial<ChannelItem>) =>
              setField(
                'channelConfigs',
                channelConfigs.map((x) => (x.id === ch.id ? { ...x, ...patch } : x))
              );
            const blockedWhatsapp = ch.id === 'whatsapp' && !whatsappConnected;
            return (
              <div key={ch.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm text-[var(--admin-text)]">{ch.label}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{ch.provider}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={blockedWhatsapp ? false : ch.enabled}
                    disabled={blockedWhatsapp}
                    onChange={(e) => updateCh({ enabled: e.target.checked })}
                    className="accent-[#831843]"
                  />
                </div>
                {blockedWhatsapp && (
                  <div className="text-[11px] text-amber-500 font-semibold">
                    Requires active WhatsApp Business Cloud API connection in API &amp; Integrations -&gt; Connections.
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Failover Channel</label>
                    <select
                      value={ch.backupChannel}
                      onChange={(e) => updateCh({ backupChannel: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                    >
                      <option value="in_app">In-App</option>
                      <option value="sms">SMS</option>
                      <option value="email">Email</option>
                      <option value="browser">Browser</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 pt-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ch.failoverEnabled}
                      onChange={(e) => updateCh({ failoverEnabled: e.target.checked })}
                      className="accent-[#831843]"
                    />
                    <span>Enable Failover</span>
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: TEMPLATES */}
      {tab === 'templates' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
            <div className="font-bold text-sm mb-2">Message Templates</div>
            {templates.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTplId(t.id)}
                className={`w-full text-left p-3 rounded-xl border cursor-pointer ${
                  activeTemplate?.id === t.id
                    ? 'bg-[#831843] text-white border-[#831843] keep-white'
                    : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text)]'
                }`}
              >
                <div className="font-bold">{t.name}</div>
                <div className="text-[10px] opacity-80 font-mono">{t.eventKey}</div>
              </button>
            ))}
          </div>

          {activeTemplate && (
            <div className="lg:col-span-2 p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#831843]" />
                  <span>{activeTemplate.name}</span>
                </h4>
                <button
                  type="button"
                  disabled={testSending}
                  onClick={() =>
                    handleSendTest(
                      'SMS',
                      activeTemplate.name,
                      activeTemplate.bodyEn
                        .replace('{customer_name}', 'Tasdika Anam')
                        .replace('{order_id}', 'INV-1001')
                        .replace('{total_amount}', '৳1,930')
                        .replace('{tracking_id}', 'SF-882910')
                        .replace('{delivery_status}', 'In Transit')
                        .replace('{booking_date}', '2026-12-05 04:00 PM')
                    )
                  }
                  className="px-3.5 py-1.5 rounded-xl bg-[#831843] text-white keep-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Test Notification</span>
                </button>
              </div>

              <div>
                <div className="text-[11px] text-[var(--admin-text-muted)] mb-1.5">Click variable to insert into English body:</div>
                <div className="flex flex-wrap gap-1.5">
                  {TEMPLATE_VARIABLES.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() =>
                        setField(
                          'templates',
                          templates.map((t) => (t.id === activeTemplate.id ? { ...t, bodyEn: `${t.bodyEn} ${v}` } : t))
                        )
                      }
                      className="px-2 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[11px] hover:border-[#831843] cursor-pointer"
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Email / Alert Subject</label>
                <input
                  value={activeTemplate.subject}
                  onChange={(e) =>
                    setField(
                      'templates',
                      templates.map((t) => (t.id === activeTemplate.id ? { ...t, subject: e.target.value } : t))
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">English Body</label>
                <textarea
                  rows={3}
                  value={activeTemplate.bodyEn}
                  onChange={(e) =>
                    setField(
                      'templates',
                      templates.map((t) => (t.id === activeTemplate.id ? { ...t, bodyEn: e.target.value } : t))
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Bangla Body</label>
                <textarea
                  rows={3}
                  value={activeTemplate.bodyBn}
                  onChange={(e) =>
                    setField(
                      'templates',
                      templates.map((t) => (t.id === activeTemplate.id ? { ...t, bodyBn: e.target.value } : t))
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div className="text-[10px] font-bold uppercase text-[var(--admin-text-muted)] mb-1">Sample Render</div>
                <div className="text-[var(--admin-text)]">
                  {activeTemplate.bodyEn
                    .replace('{customer_name}', 'Tasdika Anam')
                    .replace('{order_id}', 'INV-1001')
                    .replace('{total_amount}', '৳1,930')
                    .replace('{tracking_id}', 'SF-882910')
                    .replace('{delivery_status}', 'In Transit')
                    .replace('{booking_date}', '2026-12-05 04:00 PM')}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: PREFERENCES (Sounds, Volume, Recipients & Quiet Hours) */}
      {tab === 'preferences' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              {rules.soundMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-[#831843]" />}
              <span>5 Real Web Audio Notification Sounds</span>
            </h3>
            <div className="space-y-2">
              {NOTIFICATION_SOUND_PRESETS.map((preset) => {
                const active = (rules.selectedSoundId || 'chime') === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setField('selectedSoundId', preset.id);
                      sounds.previewNotificationSound(preset.id);
                    }}
                    className={`w-full p-3 rounded-xl border flex items-center justify-between cursor-pointer ${
                      active
                        ? 'bg-[#831843]/15 border-[#831843] text-[var(--admin-text)]'
                        : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'
                    }`}
                  >
                    <div className="text-left">
                      <div className="font-bold">{isBn ? preset.labelBn : preset.labelEn}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? preset.descBn : preset.descEn}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#831843] text-white keep-white text-[10px] font-bold">
                      {active ? 'Selected · Preview' : 'Preview'}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="space-y-2 pt-2 border-t border-[var(--admin-border)]">
              <div className="flex items-center justify-between">
                <span>Volume: {rules.soundVolume ?? 75}%</span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rules.soundMuted ?? false}
                    onChange={(e) => {
                      setField('soundMuted', e.target.checked);
                      sounds.setMuted(e.target.checked);
                    }}
                    className="accent-[#831843]"
                  />
                  <span>Mute All Sounds</span>
                </label>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={rules.soundVolume ?? 75}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setField('soundVolume', v);
                  sounds.setVolume(v);
                }}
                className="w-full accent-[#831843]"
              />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#831843]" />
              <span>Alert Recipients, Quiet Hours &amp; Retention</span>
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Admin Alert Emails (comma-separated)</label>
                <input
                  value={rules.recipients || ''}
                  onChange={(e) => setField('recipients', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Admin SMS Phones</label>
                <input
                  value={rules.recipientPhones || ''}
                  onChange={(e) => setField('recipientPhones', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
                />
              </div>
              <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                <span className="font-semibold">Enable Quiet Hours (Do Not Disturb)</span>
                <input
                  type="checkbox"
                  checked={rules.quietHoursEnabled ?? true}
                  onChange={(e) => setField('quietHoursEnabled', e.target.checked)}
                  className="accent-[#831843]"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text-muted)] mb-1">Quiet Hours Start</label>
                  <input
                    value={rules.quietHoursStart || '23:00'}
                    onChange={(e) => setField('quietHoursStart', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text-muted)] mb-1">Quiet Hours End</label>
                  <input
                    value={rules.quietHoursEnd || '07:00'}
                    onChange={(e) => setField('quietHoursEnd', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
                  />
                </div>
              </div>
              <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                <span>Allow Urgent / Security Alerts During Quiet Hours</span>
                <input
                  type="checkbox"
                  checked={rules.emergencyInQuietHours ?? true}
                  onChange={(e) => setField('emergencyInQuietHours', e.target.checked)}
                  className="accent-[#831843]"
                />
              </label>
              <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                <span>Desktop Browser Popups &amp; Grouping</span>
                <input
                  type="checkbox"
                  checked={rules.desktopNotifications ?? true}
                  onChange={(e) => setField('desktopNotifications', e.target.checked)}
                  className="accent-[#831843]"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};
