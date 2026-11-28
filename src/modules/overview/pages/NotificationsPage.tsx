/**
 * ALVINA ERP - NOTIFICATION CENTER PAGE
 * Full alerts management: filters by status, module, and severity, with actions and preferences.
 */

import React, { useState, useEffect } from 'react';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Info,
  Archive,
  CheckCheck,
  Trash2,
  SlidersHorizontal,
  ExternalLink,
  ShieldAlert,
  Sparkles,
  Plus,
  X,
} from 'lucide-react';
import {
  notificationService,
  SystemNotification,
  NotificationPreferences,
} from '../../../services/notifications/notificationsService';

interface NotificationsPageProps {
  onNavigate: (pageId: string) => void;
  lang?: 'en' | 'bn';
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({ onNavigate, lang = 'en' }) => {
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [filterTab, setFilterTab] = useState<'all' | 'unread' | 'updates' | 'archived'>('all');
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [showPreferences, setShowPreferences] = useState(false);
  const [prefs, setPrefs] = useState<NotificationPreferences>(notificationService.getPreferences());

  // Publish Website & Admin Update Notice Modal
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [updateTitle, setUpdateTitle] = useState('');
  const [updateMessage, setUpdateMessage] = useState('');
  const [updateTargetRoute, setUpdateTargetRoute] = useState('website_overview');

  const isBn = lang === 'bn';

  useEffect(() => {
    setNotifications(notificationService.getNotifications());
    const unsub = notificationService.subscribe(() => {
      setNotifications(notificationService.getNotifications());
    });
    return unsub;
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isUpdateModalOpen) {
        setIsUpdateModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isUpdateModalOpen]);

  const handleTogglePref = (key: keyof NotificationPreferences) => {
    const updated = { ...prefs, [key]: !prefs[key] };
    setPrefs(updated);
    notificationService.savePreferences(updated);
  };

  const handlePublishUpdateNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateTitle.trim() || !updateMessage.trim()) return;
    notificationService.addNotification({
      title: updateTitle.trim(),
      message: updateMessage.trim(),
      module: 'updates',
      severity: 'info',
      actionUrl: updateTargetRoute,
    });
    setUpdateTitle('');
    setUpdateMessage('');
    setIsUpdateModalOpen(false);
    setFilterTab('updates');
  };

  const filtered = notifications.filter((n) => {
    if (filterTab === 'unread' && (n.isRead || n.isArchived)) return false;
    if (filterTab === 'updates' && (n.module !== 'updates' || n.isArchived)) return false;
    if (filterTab === 'archived' && !n.isArchived) return false;
    if (filterTab === 'all' && n.isArchived) return false;

    if (moduleFilter !== 'all' && n.module !== moduleFilter) return false;
    return true;
  });

  const updatesCount = notifications.filter((n) => n.module === 'updates' && !n.isArchived && !n.isRead).length;

  const getSeverityIcon = (severity: string, module: string) => {
    if (module === 'updates') {
      return <Sparkles className="w-4 h-4 text-[#0F2342]" />;
    }
    switch (severity) {
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      case 'critical':
        return <ShieldAlert className="w-4 h-4 text-rose-500" />;
      default:
        return <Info className="w-4 h-4 text-[#2563EB]" />;
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--admin-surface-alt)] p-4 rounded-2xl border border-[var(--admin-border)]">
        <div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#0F2342]" />
            <span>{isBn ? 'নোটিফিকেশন সেন্টার ও আপডেট' : 'Notification Center & Updates'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'অর্ডার, স্টক, পেমেন্ট ও ওয়েবসাইট আপডেটের সকল লাইভ নোটিফিকেশন পরিচালনা করুন'
              : 'Monitor real-time operational alerts and website/admin release notices'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsUpdateModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-xs font-bold text-white keep-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'আপডেট নোটিশ পোস্ট' : 'Post Update Notice'}</span>
          </button>
          <button
            type="button"
            onClick={() => notificationService.markAllRead()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-soft-text)] transition-colors cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5 text-[#0F2342]" />
            <span>{isBn ? 'সব পড়া হয়েছে' : 'Mark all read'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowPreferences(!showPreferences)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-soft-text)] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#0F2342]" />
            <span>{isBn ? 'অ্যালার্ট সেটিংস' : 'Preferences'}</span>
          </button>
        </div>
      </div>

      {/* Preferences Drawer / Card */}
      {showPreferences && (
        <div className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] p-5 rounded-2xl space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'নোটিফিকেশন অ্যালার্ট প্রেফারেন্স' : 'Notification Alert Preferences'}
            </h3>
            <span className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'কোন ইভেন্টের অ্যালার্ট চালু রাখবেন তা নির্বাচন করুন' : 'Configure active notification triggers'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {[
              { key: 'orderAlerts', label: isBn ? 'নতুন অর্ডার ও স্ট্যাটাস পরিবর্তন' : 'Order creation & status updates' },
              { key: 'stockAlerts', label: isBn ? 'লো স্টক ও ইনভেন্টরি সতর্কতা' : 'Low stock & inventory alerts' },
              { key: 'paymentAlerts', label: isBn ? 'পেমেন্ট ভেরিফিকেশন ও লেনদেন' : 'Payment verification & payouts' },
              { key: 'courierAlerts', label: isBn ? 'কুরিয়ার চালান ও ডেলিভারি আপডেট' : 'Courier dispatch & tracking updates' },
              { key: 'updateAlerts', label: isBn ? 'ওয়েবসাইট ও ড্যাশবোর্ড আপডেট নোটিশ' : 'Website & admin release updates' },
              { key: 'securityAlerts', label: isBn ? 'সিকিউরিটি ও লগইন অ্যালার্ট' : 'Security & login alerts' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-3 p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer hover:bg-[var(--admin-soft-bg)] transition-colors"
              >
                <input
                  type="checkbox"
                  checked={Boolean(prefs[item.key as keyof NotificationPreferences])}
                  onChange={() => handleTogglePref(item.key as keyof NotificationPreferences)}
                  className="rounded border-[var(--admin-border)] text-[#0F2342] focus:ring-[#0F2342]"
                />
                <span className="text-xs font-medium text-[var(--admin-text)]">{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Filter Tabs & Module Dropdown */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--admin-surface-alt)] p-3 rounded-xl border border-[var(--admin-border)]">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: isBn ? 'সকল' : 'All' },
            { id: 'unread', label: isBn ? 'অপঠিত' : 'Unread' },
            {
              id: 'updates',
              label: isBn ? 'ওয়েবসাইট ও ড্যাশবোর্ড আপডেট' : 'Website & Dashboard Updates',
              badge: updatesCount,
            },
            { id: 'archived', label: isBn ? 'আর্কাইভড' : 'Archived' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterTab(t.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                filterTab === t.id
                  ? 'bg-[#0F2342] text-white keep-white'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]'
              }`}
            >
              <span>{t.label}</span>
              {typeof t.badge === 'number' && t.badge > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-500 text-white keep-white font-black">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[var(--admin-text-muted)]">{isBn ? 'মডিউল:' : 'Module:'}</span>
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg px-2.5 py-1 text-xs text-[var(--admin-text)] focus:outline-none"
          >
            <option value="all">{isBn ? 'সকল মডিউল' : 'All Modules'}</option>
            <option value="updates">{isBn ? 'সিস্টেম আপডেট' : 'Updates'}</option>
            <option value="orders">{isBn ? 'অর্ডার' : 'Orders'}</option>
            <option value="stock">{isBn ? 'স্টক ও ইনভেন্টরি' : 'Stock'}</option>
            <option value="payments">{isBn ? 'পেমেন্ট' : 'Payments'}</option>
            <option value="courier">{isBn ? 'কুরিয়ার' : 'Courier'}</option>
            <option value="marketing">{isBn ? 'মার্কেটিং' : 'Marketing'}</option>
            <option value="security">{isBn ? 'সিকিউরিটি' : 'Security'}</option>
          </select>
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="py-14 text-center bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] p-6 text-[var(--admin-text-muted)]">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-30 text-[#0F2342]" />
            <p className="text-sm font-medium">
              {isBn ? 'এই ক্যাটাগরিতে কোনো নোটিফিকেশন নেই' : 'No notifications in this category'}
            </p>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className={`flex items-start justify-between gap-4 p-4 rounded-xl border transition-all ${
                item.isRead
                  ? 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] opacity-80'
                  : 'bg-[var(--admin-surface)] border-[var(--admin-border)] shadow-sm'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-[var(--admin-surface)] shrink-0 mt-0.5">
                  {getSeverityIcon(item.severity, item.module)}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-[var(--admin-text)]">{item.title}</h4>
                    <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border border-[var(--admin-border)]">
                      {item.module}
                    </span>
                    {!item.isRead && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
                  </div>
                  <p className="text-xs text-[var(--admin-text-muted)] mt-1">{item.message}</p>
                  <span className="text-[10px] text-[var(--admin-text-muted)] mt-1.5 block">
                    {new Date(item.timestamp).toLocaleString(isBn ? 'bn-BD' : 'en-US')}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1.5 shrink-0">
                {item.actionUrl && (
                  <button
                    type="button"
                    onClick={() => onNavigate(item.actionUrl!)}
                    className="p-1.5 rounded-lg text-[#0F2342] hover:bg-[var(--admin-soft-bg)] transition-colors cursor-pointer"
                    title={isBn ? 'সম্পর্কিত পেজ খুলুন' : 'Open related page'}
                  >
                    <ExternalLink className="w-4 h-4" />
                  </button>
                )}
                {!item.isRead ? (
                  <button
                    type="button"
                    onClick={() => notificationService.markRead(item.id)}
                    className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] transition-colors cursor-pointer"
                    title={isBn ? 'পড়া হয়েছে মার্ক করুন' : 'Mark as read'}
                  >
                    <CheckCheck className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => notificationService.markUnread(item.id)}
                    className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] transition-colors cursor-pointer"
                    title={isBn ? 'অপঠিত মার্ক করুন' : 'Mark as unread'}
                  >
                    <Bell className="w-4 h-4" />
                  </button>
                )}
                {!item.isArchived && (
                  <button
                    type="button"
                    onClick={() => notificationService.archive(item.id)}
                    className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-amber-400 hover:bg-[var(--admin-soft-bg)] transition-colors cursor-pointer"
                    title={isBn ? 'আর্কাইভ করুন' : 'Archive'}
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => notificationService.deleteNotification(item.id)}
                  className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-rose-400 hover:bg-[var(--admin-soft-bg)] transition-colors cursor-pointer"
                  title={isBn ? 'মুছে ফেলুন' : 'Delete'}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Post Website/Dashboard Update Notice Modal */}
      {isUpdateModalOpen && (
        <div
          onClick={() => setIsUpdateModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-[var(--admin-text)] shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0F2342]" />
                <span>{isBn ? 'নতুন আপডেট নোটিশ পোস্ট করুন' : 'Post Website & Admin Update Notice'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsUpdateModalOpen(false)}
                className="p-1 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePublishUpdateNotice} className="space-y-3 text-xs">
              <div>
                <label className="block text-[var(--admin-text)] font-semibold mb-1">
                  {isBn ? 'আপডেট শিরোনাম' : 'Update Title'}
                </label>
                <input
                  type="text"
                  required
                  value={updateTitle}
                  onChange={(e) => setUpdateTitle(e.target.value)}
                  placeholder={isBn ? 'যেমন: ঈদ কালেকশন হোমপেজে লাইভ হয়েছে' : 'e.g. Eid Collection Live on Storefront'}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-[var(--admin-text)] outline-none focus:border-[#0F2342]"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] font-semibold mb-1">
                  {isBn ? 'বিস্তারিত বিবরণ' : 'Update Details'}
                </label>
                <textarea
                  rows={3}
                  required
                  value={updateMessage}
                  onChange={(e) => setUpdateMessage(e.target.value)}
                  placeholder={isBn ? 'কী কী পরিবর্তন বা নতুন ফিচার যুক্ত হয়েছে তা লিখুন...' : 'Describe the website or dashboard changes...'}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl p-3 text-[var(--admin-text)] outline-none focus:border-[#0F2342]"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] font-semibold mb-1">
                  {isBn ? 'সংশ্লিষ্ট মডিউল লিংক' : 'Linked Section'}
                </label>
                <select
                  value={updateTargetRoute}
                  onChange={(e) => setUpdateTargetRoute(e.target.value)}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-[var(--admin-text)] outline-none"
                >
                  <option value="website_overview">{isBn ? 'ওয়েবসাইট সিএমএস' : 'Website CMS'}</option>
                  <option value="all_orders">{isBn ? 'অর্ডার ম্যানেজমেন্ট' : 'Order Management'}</option>
                  <option value="product_catalogue">{isBn ? 'পণ্য ক্যাটালগ' : 'Product Catalogue'}</option>
                  <option value="courier_services">{isBn ? 'কুরিয়ার সেটিংস' : 'Courier Settings'}</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsUpdateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-bold hover:bg-[#173461] cursor-pointer"
                >
                  {isBn ? 'পোস্ট করুন' : 'Publish Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
