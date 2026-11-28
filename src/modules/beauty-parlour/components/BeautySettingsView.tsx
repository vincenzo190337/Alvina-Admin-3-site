import React, { useEffect, useState } from 'react';
import {
  BankMfsAccount,
  BeautyBranch,
  BeautyParlourConfig,
} from '../../../types';
import { INITIAL_BEAUTY_PARLOUR_CONFIG } from '../../../data/beautyParlourSeed';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  Bell,
  CalendarCheck,
  Clock,
  CreditCard,
  Globe,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
} from 'lucide-react';

interface BeautySettingsViewProps {
  config: BeautyParlourConfig;
  branches: BeautyBranch[];
  bankMfsAccounts?: BankMfsAccount[];
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onSaveConfig: (next: BeautyParlourConfig) => void;
  onNavigate?: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

type SettingsTab =
  | 'general'
  | 'website_header'
  | 'booking_settings'
  | 'schedule'
  | 'notifications'
  | 'payment_settings';

export const BeautySettingsView: React.FC<BeautySettingsViewProps> = ({
  config,
  branches,
  bankMfsAccounts = [],
  userRole,
  staffGrantedPermissions,
  lang,
  onSaveConfig,
  onNavigate,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const canManage = permissionService.hasPermission(userRole, 'beauty.settings.manage', staffGrantedPermissions);

  const [tab, setTab] = useState<SettingsTab>('general');
  const [draft, setDraft] = useState<BeautyParlourConfig>(() => ({
    ...INITIAL_BEAUTY_PARLOUR_CONFIG,
    ...config,
    headerConfig: { ...INITIAL_BEAUTY_PARLOUR_CONFIG.headerConfig, ...(config.headerConfig || {}) },
    bookingPolicy: { ...INITIAL_BEAUTY_PARLOUR_CONFIG.bookingPolicy!, ...(config.bookingPolicy || {}) },
    notificationSettings: {
      ...INITIAL_BEAUTY_PARLOUR_CONFIG.notificationSettings!,
      ...(config.notificationSettings || {}),
      channels: {
        ...INITIAL_BEAUTY_PARLOUR_CONFIG.notificationSettings!.channels,
        ...(config.notificationSettings?.channels || {}),
      },
    },
    paymentSettings: { ...INITIAL_BEAUTY_PARLOUR_CONFIG.paymentSettings!, ...(config.paymentSettings || {}) },
  }));
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setDraft({
      ...INITIAL_BEAUTY_PARLOUR_CONFIG,
      ...config,
      headerConfig: { ...INITIAL_BEAUTY_PARLOUR_CONFIG.headerConfig, ...(config.headerConfig || {}) },
      bookingPolicy: { ...INITIAL_BEAUTY_PARLOUR_CONFIG.bookingPolicy!, ...(config.bookingPolicy || {}) },
      notificationSettings: {
        ...INITIAL_BEAUTY_PARLOUR_CONFIG.notificationSettings!,
        ...(config.notificationSettings || {}),
        channels: {
          ...INITIAL_BEAUTY_PARLOUR_CONFIG.notificationSettings!.channels,
          ...(config.notificationSettings?.channels || {}),
        },
      },
      paymentSettings: { ...INITIAL_BEAUTY_PARLOUR_CONFIG.paymentSettings!, ...(config.paymentSettings || {}) },
    });
  }, [config]);

  const handleSave = () => {
    if (!canManage) {
      onNotify?.('error', isBn ? 'সেটিংস পরিবর্তনের অনুমতি নেই।' : 'Permission required to save Beauty Parlour settings.');
      return;
    }
    onSaveConfig(draft);
  };

  const handleReset = () => {
    setDraft(INITIAL_BEAUTY_PARLOUR_CONFIG);
    onSaveConfig(INITIAL_BEAUTY_PARLOUR_CONFIG);
    setConfirmReset(false);
    onNotify?.('info', isBn ? 'ডিফল্ট বিউটি পার্লার সেটিংস পুনরুদ্ধার হয়েছে।' : 'Beauty Parlour settings reset to defaults.');
  };

  const policy = draft.bookingPolicy!;
  const notif = draft.notificationSettings!;
  const pay = draft.paymentSettings!;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[var(--admin-text)] flex items-center gap-2">
            <Settings className="w-5 h-5 text-rose-600" />
            <span>{isBn ? 'বিউটি পার্লার সেটিংস ও পলিসি' : 'Beauty Parlour Settings & Policies'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1 flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>
              {isBn
                ? 'সকল বুকিং শুধুমাত্র ইন-পার্লার শাখায় প্রযোজ্য।'
                : 'Strictly In-Parlour Services & Appointments Policy.'}
            </span>
          </p>
        </div>

        {canManage && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-bold text-[var(--admin-text)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isBn ? 'ডিফল্ট রিসেট' : 'Reset'}</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white keep-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isBn ? 'সেটিংস সেভ করুন' : 'Save Settings'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-3">
        {(
          [
            { id: 'general', en: 'General', bn: 'সাধারণ', icon: Settings },
            { id: 'website_header', en: 'Website & Header', bn: 'ওয়েবসাইট ও হেডার', icon: Globe },
            { id: 'booking_settings', en: 'Booking Rules', bn: 'বুকিং নিয়ম', icon: CalendarCheck },
            { id: 'schedule', en: 'Schedule & Hours', bn: 'শিডিউল ও সময়সূচী', icon: Clock },
            { id: 'notifications', en: 'Notifications', bn: 'নোটিফিকেশন', icon: Bell },
            { id: 'payment_settings', en: 'Payment Settings', bn: 'পেমেন্ট সেটিংস', icon: CreditCard },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                active
                  ? 'bg-rose-600 text-white keep-white border-rose-600'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{isBn ? t.bn : t.en}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-5 text-xs">
        {tab === 'general' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Parlour Name (EN)</label>
              <input
                type="text"
                value={draft.parlourNameEn || ''}
                onChange={(e) => setDraft({ ...draft, parlourNameEn: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Parlour Name (BN)</label>
              <input
                type="text"
                value={draft.parlourNameBn || ''}
                onChange={(e) => setDraft({ ...draft, parlourNameBn: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Concierge Phone</label>
              <input
                type="text"
                value={draft.phone || ''}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Concierge Email</label>
              <input
                type="email"
                value={draft.email || ''}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Default Branch</label>
              <select
                value={draft.defaultBranchId || branches[0]?.id || ''}
                onChange={(e) => setDraft({ ...draft, defaultBranchId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                {branches.map((br) => (
                  <option key={br.id} value={br.id}>
                    {br.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Parlour Logo URL</label>
              <input
                type="text"
                value={draft.logo || ''}
                onChange={(e) => setDraft({ ...draft, logo: e.target.value })}
                placeholder="/assets/..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="font-bold text-[var(--admin-text-muted)] block mb-1">About Sanctuary Description (EN)</label>
              <textarea
                rows={3}
                value={draft.aboutBodyEn}
                onChange={(e) => setDraft({ ...draft, aboutBodyEn: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
          </div>
        )}

        {tab === 'website_header' && (
          <div className="space-y-5">
            <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <h3 className="text-sm font-extrabold text-[var(--admin-text)]">Header Beauty Parlour Card & Visibility</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { key: 'enabled', label: 'Show Beauty Parlour Card' },
                  { key: 'visibleOnDesktop', label: 'Visible on Desktop' },
                  { key: 'visibleOnTablet', label: 'Visible on Tablet' },
                  { key: 'visibleOnMobile', label: 'Visible on Mobile' },
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-2 font-semibold text-[var(--admin-text)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean((draft.headerConfig as any)[item.key])}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          headerConfig: { ...draft.headerConfig, [item.key]: e.target.checked },
                        })
                      }
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Header Card Title (EN)</label>
                  <input
                    type="text"
                    value={draft.headerConfig.labelEn}
                    onChange={(e) =>
                      setDraft({ ...draft, headerConfig: { ...draft.headerConfig, labelEn: e.target.value } })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Header Card Subtitle (EN)</label>
                  <input
                    type="text"
                    value={draft.headerConfig.subtitleEn}
                    onChange={(e) =>
                      setDraft({ ...draft, headerConfig: { ...draft.headerConfig, subtitleEn: e.target.value } })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Header Cover Image URL</label>
                  <input
                    type="text"
                    value={draft.headerConfig.coverImage}
                    onChange={(e) =>
                      setDraft({ ...draft, headerConfig: { ...draft.headerConfig, coverImage: e.target.value } })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Hero Banner Title (EN)</label>
                  <input
                    type="text"
                    value={draft.heroTitleEn}
                    onChange={(e) => setDraft({ ...draft, heroTitleEn: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
              <h3 className="text-sm font-extrabold text-[var(--admin-text)]">/beauty-parlour Homepage Section Toggles</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {draft.homepageSections.map((sec) => (
                  <label
                    key={sec.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
                  >
                    <span className="font-semibold text-[var(--admin-text)]">{isBn ? sec.titleBn : sec.titleEn}</span>
                    <input
                      type="checkbox"
                      checked={sec.isEnabled}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          homepageSections: draft.homepageSections.map((s) =>
                            s.id === sec.id ? { ...s, isEnabled: e.target.checked } : s
                          ),
                        })
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'booking_settings' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={policy.instantBookingEnabled}
                  onChange={(e) =>
                    setDraft({ ...draft, bookingPolicy: { ...policy, instantBookingEnabled: e.target.checked } })
                  }
                />
                <span>Instant Booking Enabled</span>
              </label>
              <label className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={policy.requestBookingEnabled}
                  onChange={(e) =>
                    setDraft({ ...draft, bookingPolicy: { ...policy, requestBookingEnabled: e.target.checked } })
                  }
                />
                <span>Request Approval Booking Enabled</span>
              </label>
              <label className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={policy.requireBookingApproval}
                  onChange={(e) =>
                    setDraft({ ...draft, bookingPolicy: { ...policy, requireBookingApproval: e.target.checked } })
                  }
                />
                <span>Require Admin Approval by Default</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Slot Interval (mins)</label>
                <input
                  type="number"
                  value={policy.slotDurationMinutes}
                  onChange={(e) =>
                    setDraft({ ...draft, bookingPolicy: { ...policy, slotDurationMinutes: Number(e.target.value || 30) } })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Default Buffer (mins)</label>
                <input
                  type="number"
                  value={policy.bufferTimeMinutes}
                  onChange={(e) =>
                    setDraft({ ...draft, bookingPolicy: { ...policy, bufferTimeMinutes: Number(e.target.value || 0) } })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Max Bookings / Slot</label>
                <input
                  type="number"
                  value={policy.maxBookingsPerSlot}
                  onChange={(e) =>
                    setDraft({ ...draft, bookingPolicy: { ...policy, maxBookingsPerSlot: Number(e.target.value || 1) } })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Advance Booking Window (days)</label>
                <input
                  type="number"
                  value={policy.maxAdvanceBookingDays}
                  onChange={(e) =>
                    setDraft({ ...draft, bookingPolicy: { ...policy, maxAdvanceBookingDays: Number(e.target.value || 30) } })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Min Advance Notice (hrs)</label>
                <input
                  type="number"
                  value={policy.minBookingNoticeHours}
                  onChange={(e) =>
                    setDraft({ ...draft, bookingPolicy: { ...policy, minBookingNoticeHours: Number(e.target.value || 1) } })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Reschedule Notice (hrs)</label>
                <input
                  type="number"
                  value={policy.rescheduleMinNoticeHours}
                  onChange={(e) =>
                    setDraft({ ...draft, bookingPolicy: { ...policy, rescheduleMinNoticeHours: Number(e.target.value || 4) } })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Cancel Notice (hrs)</label>
                <input
                  type="number"
                  value={policy.cancelMinNoticeHours}
                  onChange={(e) =>
                    setDraft({ ...draft, bookingPolicy: { ...policy, cancelMinNoticeHours: Number(e.target.value || 6) } })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Late Cancellation Fee (%)</label>
                <input
                  type="number"
                  value={policy.cancellationFeePercent}
                  onChange={(e) =>
                    setDraft({ ...draft, bookingPolicy: { ...policy, cancellationFeePercent: Number(e.target.value || 0) } })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-[var(--admin-text-muted)] block mb-1">No-Show Policy Text (EN)</label>
              <textarea
                rows={2}
                value={policy.noShowPolicyEn}
                onChange={(e) => setDraft({ ...draft, bookingPolicy: { ...policy, noShowPolicyEn: e.target.value } })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
          </div>
        )}

        {tab === 'schedule' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)]">Active Branch Opening Hours & Holidays</h3>
                <p className="text-xs text-[var(--admin-text-muted)]">
                  Branch-specific opening hours, holidays, and blocked calendar slots are synchronized across both admin calendar and online slot booking.
                </p>
              </div>
              {onNavigate && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('beauty_branches')}
                    className="px-3 py-1.5 rounded-xl bg-rose-600 text-white keep-white text-xs font-bold cursor-pointer"
                  >
                    Manage Branch Hours
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('beauty_calendar')}
                    className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-bold cursor-pointer"
                  >
                    Open Calendar
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {branches.map((br) => (
                <div key={br.id} className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--admin-text)]">{br.nameEn}</span>
                    <span className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                      Cap: {br.maxConcurrentBookings}/slot
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)]">
                    Holidays configured: {(br.holidays || []).length} • Blocked slots: {(br.blockedSlots || []).length}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { key: 'onBookingCreated', label: 'Booking Created Alert' },
                { key: 'onBookingConfirmed', label: 'Booking Confirmed Alert' },
                { key: 'onBookingCancelled', label: 'Booking Cancelled Alert' },
                { key: 'onBookingRescheduled', label: 'Booking Rescheduled Alert' },
                { key: 'onBookingCompleted', label: 'Booking Completed Alert' },
                { key: 'onReviewSubmitted', label: 'Review Submitted Alert' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center gap-2 font-bold cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean((notif as any)[item.key])}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        notificationSettings: { ...notif, [item.key]: e.target.checked },
                      })
                    }
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="font-bold text-[var(--admin-text)]">Delivery Channels & Reminders</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(['website', 'sms', 'email', 'whatsapp'] as const).map((ch) => (
                  <label key={ch} className="flex items-center gap-2 font-semibold uppercase cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notif.channels[ch]}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          notificationSettings: {
                            ...notif,
                            channels: { ...notif.channels, [ch]: e.target.checked },
                          },
                        })
                      }
                    />
                    <span>{ch}</span>
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notif.reminder24hEnabled}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        notificationSettings: { ...notif, reminder24hEnabled: e.target.checked },
                      })
                    }
                  />
                  <span>24-Hour Reminder</span>
                </label>
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notif.reminder2hEnabled}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        notificationSettings: { ...notif, reminder2hEnabled: e.target.checked },
                      })
                    }
                  />
                  <span>2-Hour Reminder</span>
                </label>
                <div>
                  <label className="font-bold text-[var(--admin-text-muted)] block mb-1">Custom Reminder (hrs)</label>
                  <input
                    type="number"
                    value={notif.customReminderHours || 6}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        notificationSettings: { ...notif, customReminderHours: Number(e.target.value || 6) },
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'payment_settings' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { key: 'payAtParlourEnabled', label: 'Pay at Parlour (Post-Session)' },
                { key: 'cashEnabled', label: 'Parlour Desk Cash Payment' },
                { key: 'advancePaymentEnabled', label: 'Advance Deposit Booking' },
                { key: 'fullPaymentEnabled', label: 'Full Prepayment' },
                { key: 'bkashEnabled', label: 'bKash MFS' },
                { key: 'nagadEnabled', label: 'Nagad MFS' },
                { key: 'rocketEnabled', label: 'Rocket MFS' },
                { key: 'bankEnabled', label: 'Bank Transfer' },
                { key: 'onlineGatewayEnabled', label: 'Online Payment Gateway' },
              ].map((item) => (
                <label
                  key={item.key}
                  className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center gap-2 font-bold cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean((pay as any)[item.key])}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        paymentSettings: { ...pay, [item.key]: e.target.checked },
                      })
                    }
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-[var(--admin-text)]">Shared ALVINA Receiving Accounts (Bank & MFS)</h4>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('bank_settlement_accounts')}
                    className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Manage Accounts →
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {bankMfsAccounts
                  .filter((a) => a.status === 'Active')
                  .map((acc) => (
                    <div
                      key={acc.id}
                      className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between"
                    >
                      <div>
                        <div className="font-bold text-[var(--admin-text)]">{acc.provider}</div>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">{acc.accountTitle}</div>
                      </div>
                      <span className="font-mono font-bold text-[var(--admin-text)]">{acc.accountNumber}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Reset Confirm Modal */}
      {confirmReset && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setConfirmReset(false)}
        >
          <div
            className="w-full max-w-sm bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-extrabold text-[var(--admin-text)]">Reset Beauty Settings</h3>
            <p className="text-xs text-[var(--admin-text-muted)]">
              Restore Beauty Parlour policies, header configuration, notifications, and payment flags to default?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white keep-white text-xs font-bold cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
