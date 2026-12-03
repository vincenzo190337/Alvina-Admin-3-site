import React, { useEffect, useState } from 'react';
import {
  AdminThemeMode,
  Language,
  SidebarMode,
  SystemConfig,
  ThemeSettings,
} from '../../../types';
import { INITIAL_CONFIG } from '../../../data/initialData';
import { SettingsPanelShell } from './SettingsPanelShell';
import { settingsApiService } from '../../../services/api/settingsService';
import {
  Eye,
  RotateCcw,
  Save,
  Sliders,
  Clock,
  DollarSign,
  LayoutGrid,
  Zap,
  Undo2,
  X,
} from 'lucide-react';

interface GeneralSettingsViewProps {
  config: SystemConfig;
  themeSettings?: ThemeSettings;
  adminThemeMode?: AdminThemeMode;
  onSaveThemeSettings?: (next: ThemeSettings) => void;
  onChangeAdminThemeMode?: (mode: AdminThemeMode) => void;
  onSaveConfig: (updated: SystemConfig, summary?: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  lang?: Language;
}

const DEFAULT_GEN: NonNullable<SystemConfig['generalSettings']> = {
  adminPanelName: 'ALVINA',
  defaultDashboardPage: 'dashboard',
  defaultLandingPage: 'dashboard',
  sidebarCollapsed: false,
  sidebarBehavior: 'always_expanded',
  defaultTableRows: 25,
  defaultPagination: 'numbered',
  defaultDashboardLayout: 'executive_cards',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '12h',
  timezone: 'Asia/Dhaka',
  weekStartsOn: 'Saturday',
  dateRangeDefault: 'last_30_days',
  defaultCurrency: 'BDT',
  currencySymbol: '৳',
  currencyPosition: 'before',
  decimalPlaces: 0,
  thousandSeparator: ',',
  numberFormat: 'south_asian',
  compactMode: false,
  tableDensity: 'comfortable',
  cardLayoutPreference: '3_column',
  confirmBeforeDelete: true,
  confirmBeforeImportantActions: true,
  autoRefreshDashboard: false,
  autoRefreshIntervalSec: 60,
  rememberLastOpenPage: true,
  enableKeyboardShortcuts: true,
  storeStatus: 'Live',
};

export const GeneralSettingsView: React.FC<GeneralSettingsViewProps> = ({
  config,
  themeSettings,
  adminThemeMode = 'system',
  onSaveThemeSettings,
  onChangeAdminThemeMode,
  onSaveConfig,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [form, setForm] = useState<NonNullable<SystemConfig['generalSettings']>>(() => ({
    ...DEFAULT_GEN,
    ...(config.generalSettings || {}),
    currencySymbol: config.currencySymbol || config.generalSettings?.currencySymbol || '৳',
  }));
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setForm({
      ...DEFAULT_GEN,
      ...(config.generalSettings || {}),
      currencySymbol: config.currencySymbol || config.generalSettings?.currencySymbol || '৳',
    });
    setDirty(false);
  }, [config]);

  const setField = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    setDirty(true);
  };

  const applyThemeBehavior = (behavior: NonNullable<typeof form.sidebarBehavior>) => {
    setField('sidebarBehavior', behavior);
    setField('sidebarCollapsed', behavior === 'compact_rail');
    const mapped: SidebarMode =
      behavior === 'auto_hide'
        ? 'auto-hide'
        : behavior === 'compact_rail'
        ? 'compact'
        : behavior === 'click_to_pin'
        ? 'click-to-pin'
        : 'always-expanded';
    try {
      localStorage.setItem('alvina_sidebar_mode', mapped);
      window.dispatchEvent(new CustomEvent('alvina:sidebar-prefs-changed'));
    } catch {}
    if (themeSettings && onSaveThemeSettings) {
      onSaveThemeSettings({ ...themeSettings });
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const patch: Partial<SystemConfig> = {
        currencySymbol: form.currencySymbol || '৳',
        generalSettings: form,
      };
      onSaveConfig({ ...config, ...patch }, 'Updated General Settings (Preferences, Date/Time, Currency, Appearance & Behavior)');
      try {
        await settingsApiService.saveSettingsSection(patch, 'General Settings', 'settings.general.manage');
      } catch {
        // Local sync already executed via onSaveConfig; offline/demo fallback safe
      }
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const handleRestorePrevious = async () => {
    setSaving(true);
    try {
      const res = await settingsApiService.restorePreviousConfig();
      if (res?.config) {
        onSaveConfig(res.config, 'Restored previous General Settings snapshot');
        onNotify?.('success', isBn ? 'পূর্ববর্তী সেটিংস রিস্টোর হয়েছে।' : 'Restored previous configuration snapshot.');
      }
    } catch (err: any) {
      onNotify?.('warning', err?.message || 'No previous snapshot available on server yet. Save changes once first.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = () => {
    const defaults = { ...DEFAULT_GEN, ...(INITIAL_CONFIG.generalSettings || {}) };
    setForm(defaults);
    setDirty(true);
    setConfirmResetOpen(false);
    onNotify?.('info', 'General preferences reset to defaults. Click Save Changes to persist.');
  };

  const formattedSampleNumber = (() => {
    const num = 125400.5;
    const dec = form.decimalPlaces === 2 ? num.toFixed(2) : Math.round(num).toString();
    const [whole, frac] = dec.split('.');
    const sep = form.thousandSeparator ?? ',';
    const grouped =
      form.numberFormat === 'south_asian'
        ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, sep).replace(/^(\d+),(\d{2}),(\d{3})$/, '$1' + sep + '$2' + sep + '$3')
        : whole.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    const body = frac ? `${grouped}.${frac}` : grouped;
    return form.currencyPosition === 'after'
      ? `${body} ${form.currencySymbol || '৳'}`
      : `${form.currencySymbol || '৳'}${body}`;
  })();

  return (
    <SettingsPanelShell
      title={isBn ? 'জেনারেল সেটিংস' : 'General Settings'}
      subtitle={
        isBn
          ? 'অ্যাডমিন প্রেফারেন্স, তারিখ ও সময়, মুদ্রা ফরম্যাট ও ড্যাশবোর্ডের আচরণ পরিচালনা করুন।'
          : 'Manage general preferences and dashboard behavior.'
      }
      icon={<Sliders className="w-5 h-5" />}
      lang={lang}
      hasUnsavedChanges={dirty}
      isSaving={saving}
      onSave={handleSave}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="general"
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold hover:opacity-90 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Preferences</span>
          </button>
          <button
            type="button"
            onClick={handleRestorePrevious}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold hover:opacity-90 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Restore Previous</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold hover:opacity-90 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default</span>
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        {/* A. Admin Preferences */}
        <section className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm border-b border-[var(--admin-border)] pb-2.5">
            <LayoutGrid className="w-4 h-4 text-[#831843]" />
            <span>A. Admin Preferences</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Admin Dashboard Name</span>
              <input
                type="text"
                value={form.adminPanelName || 'ALVINA'}
                onChange={(e) => setField('adminPanelName', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Default Dashboard Page</span>
              <select
                value={form.defaultDashboardPage || 'dashboard'}
                onChange={(e) => setField('defaultDashboardPage', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="dashboard">Overview Dashboard</option>
                <option value="all_orders">Orders Pipeline</option>
                <option value="new_sale">Showroom POS</option>
                <option value="beauty_overview">Beauty Parlour Overview</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Default Landing Page after Login</span>
              <select
                value={form.defaultLandingPage || 'dashboard'}
                onChange={(e) => setField('defaultLandingPage', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="dashboard">Overview Dashboard</option>
                <option value="all_orders">All Orders</option>
                <option value="reports_overview">Reports & Analytics</option>
                <option value="hr_self_service">Staff Self Service</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Sidebar Collapsed / Expanded</span>
              <select
                value={form.sidebarCollapsed ? 'collapsed' : 'expanded'}
                onChange={(e) => setField('sidebarCollapsed', e.target.value === 'collapsed')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="expanded">Always Expanded</option>
                <option value="collapsed">Collapsed</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Sidebar Behavior</span>
              <select
                value={form.sidebarBehavior || 'always_expanded'}
                onChange={(e) => applyThemeBehavior(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="always_expanded">Always Expanded</option>
                <option value="auto_hide">Auto Hide</option>
                <option value="click_to_pin">Click to Pin</option>
                <option value="compact_rail">Compact Rail</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Default Table Rows</span>
              <select
                value={form.defaultTableRows || 25}
                onChange={(e) => setField('defaultTableRows', Number(e.target.value) as 10 | 25 | 50 | 100)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono tabular-nums font-semibold"
              >
                <option value={10}>10 rows</option>
                <option value={25}>25 rows</option>
                <option value={50}>50 rows</option>
                <option value={100}>100 rows</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Default Pagination</span>
              <select
                value={form.defaultPagination || 'numbered'}
                onChange={(e) => setField('defaultPagination', e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="numbered">Numbered Pages</option>
                <option value="compact">Compact Prev / Next</option>
                <option value="load_more">Load More</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Default Dashboard Layout</span>
              <select
                value={form.defaultDashboardLayout || 'executive_cards'}
                onChange={(e) => setField('defaultDashboardLayout', e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="executive_cards">Executive Summary Cards</option>
                <option value="compact_ops">Compact Operations Grid</option>
                <option value="split_analytics">Split Analytics & Queue</option>
              </select>
            </label>
          </div>
        </section>

        {/* B. Date & Time */}
        <section className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm border-b border-[var(--admin-border)] pb-2.5">
            <Clock className="w-4 h-4 text-[#831843]" />
            <span>B. Date &amp; Time</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Date Format</span>
              <select
                value={form.dateFormat || 'DD/MM/YYYY'}
                onChange={(e) => setField('dateFormat', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-semibold"
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                <option value="DD MMM YYYY">DD MMM YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Time Format</span>
              <select
                value={form.timeFormat || '12h'}
                onChange={(e) => setField('timeFormat', e.target.value as '12h' | '24h')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="12h">12 Hour (AM / PM)</option>
                <option value="24h">24 Hour (Military)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Timezone</span>
              <select
                value={form.timezone || 'Asia/Dhaka'}
                onChange={(e) => setField('timezone', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="Asia/Dhaka">Asia/Dhaka (UTC+06:00)</option>
                <option value="UTC">UTC</option>
                <option value="Asia/Kolkata">Asia/Kolkata (UTC+05:30)</option>
                <option value="Asia/Dubai">Asia/Dubai (UTC+04:00)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Week Starts On</span>
              <select
                value={form.weekStartsOn || 'Saturday'}
                onChange={(e) => setField('weekStartsOn', e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="Saturday">Saturday</option>
                <option value="Sunday">Sunday</option>
                <option value="Monday">Monday</option>
              </select>
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="font-semibold text-[var(--admin-text-muted)]">Date Range Default</span>
              <select
                value={form.dateRangeDefault || 'last_30_days'}
                onChange={(e) => setField('dateRangeDefault', e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="today">Today</option>
                <option value="last_7_days">Last 7 Days</option>
                <option value="last_30_days">Last 30 Days</option>
                <option value="this_month">This Month</option>
              </select>
            </label>
          </div>
        </section>

        {/* C. Currency & Number */}
        <section className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm border-b border-[var(--admin-border)] pb-2.5">
            <DollarSign className="w-4 h-4 text-[#831843]" />
            <span>C. Currency &amp; Number</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Default Currency</span>
              <select
                value={form.defaultCurrency || 'BDT'}
                onChange={(e) => setField('defaultCurrency', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="BDT">BDT — Bangladeshi Taka</option>
                <option value="USD">USD — US Dollar</option>
                <option value="GBP">GBP — British Pound</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Currency Symbol</span>
              <input
                type="text"
                value={form.currencySymbol || '৳'}
                onChange={(e) => setField('currencySymbol', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Currency Position</span>
              <select
                value={form.currencyPosition || 'before'}
                onChange={(e) => setField('currencyPosition', e.target.value as 'before' | 'after')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="before">Before Amount (৳1,850)</option>
                <option value="after">After Amount (1,850 ৳)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Decimal Places</span>
              <select
                value={form.decimalPlaces ?? 0}
                onChange={(e) => setField('decimalPlaces', Number(e.target.value) as 0 | 2)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-semibold"
              >
                <option value={0}>0 (৳1,850)</option>
                <option value={2}>2 (৳1,850.00)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Thousand Separator</span>
              <select
                value={form.thousandSeparator || ','}
                onChange={(e) => setField('thousandSeparator', e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value=",">, (Comma)</option>
                <option value=".">. (Dot)</option>
                <option value=" ">Space</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Number Format</span>
              <select
                value={form.numberFormat || 'south_asian'}
                onChange={(e) => setField('numberFormat', e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
              >
                <option value="south_asian">South Asian (1,25,400)</option>
                <option value="intl">International (125,400)</option>
              </select>
            </label>
          </div>
          <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
            <span className="text-[var(--admin-text-muted)] font-semibold">Live Formatting Sample</span>
            <span className="font-mono tabular-nums font-bold text-[#831843]">{formattedSampleNumber}</span>
          </div>
        </section>

        {/* D & E. Dashboard Appearance + General Behavior */}
        <section className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm border-b border-[var(--admin-border)] pb-2.5">
              <Zap className="w-4 h-4 text-[#831843]" />
              <span>D. Dashboard Appearance &amp; E. General Behavior</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Theme Mode</span>
                <select
                  value={adminThemeMode}
                  onChange={(e) => {
                    const m = e.target.value as AdminThemeMode;
                    setField('defaultTheme', m);
                    onChangeAdminThemeMode?.(m);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
                >
                  <option value="system">System Sync</option>
                  <option value="white">Light Paper</option>
                  <option value="dark">Dark Slate</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Table Density</span>
                <select
                  value={form.tableDensity || 'comfortable'}
                  onChange={(e) => setField('tableDensity', e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
                >
                  <option value="comfortable">Comfortable</option>
                  <option value="compact">Compact</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Card Layout</span>
                <select
                  value={form.cardLayoutPreference || '3_column'}
                  onChange={(e) => setField('cardLayoutPreference', e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold"
                >
                  <option value="2_column">2 Column Cards</option>
                  <option value="3_column">3 Column Cards</option>
                  <option value="4_column">4 Column KPI Strip</option>
                </select>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {[
              ['compactMode', 'Compact Mode'],
              ['confirmBeforeDelete', 'Confirmation Before Delete'],
              ['confirmBeforeImportantActions', 'Confirmation Before Important Actions'],
              ['autoRefreshDashboard', 'Auto Refresh Dashboard'],
              ['rememberLastOpenPage', 'Remember Last Open Page'],
              ['enableKeyboardShortcuts', 'Enable Keyboard Shortcuts'],
            ].map(([k, lbl]) => (
              <label
                key={k}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer"
              >
                <span className="font-semibold">{lbl}</span>
                <input
                  type="checkbox"
                  checked={Boolean((form as any)[k])}
                  onChange={(e) => setField(k as any, e.target.checked)}
                />
              </label>
            ))}
          </div>

          {form.autoRefreshDashboard && (
            <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <span className="font-semibold">Auto Refresh Interval</span>
              <select
                value={form.autoRefreshIntervalSec || 60}
                onChange={(e) => setField('autoRefreshIntervalSec', Number(e.target.value) as 30 | 60 | 300)}
                className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono font-semibold"
              >
                <option value={30}>30 sec</option>
                <option value={60}>1 min</option>
                <option value={300}>5 min</option>
              </select>
            </label>
          )}
        </section>
      </div>

      {/* Preview Preferences Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div className="font-bold text-sm">Preferences Live Preview — {form.adminPanelName}</div>
              <button type="button" onClick={() => setPreviewOpen(false)} className="p-1.5 rounded-lg hover:bg-[var(--admin-surface-alt)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[var(--admin-text-muted)]">Currency Output</div>
                <div className="font-mono font-bold text-base mt-1">{formattedSampleNumber}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[var(--admin-text-muted)]">Timezone &amp; Week Start</div>
                <div className="font-semibold mt-1">{form.timezone} · {form.weekStartsOn}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[var(--admin-text-muted)]">Table Rows &amp; Density</div>
                <div className="font-mono font-semibold mt-1">{form.defaultTableRows} rows · {form.tableDensity}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[var(--admin-text-muted)]">Sidebar &amp; Shortcuts</div>
                <div className="font-semibold mt-1">{form.sidebarBehavior} · {form.enableKeyboardShortcuts ? 'Shortcuts On' : 'Off'}</div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewOpen(false);
                  void handleSave();
                }}
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Default Confirmation Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4">
            <h3 className="font-bold text-sm">Reset General Settings to Default?</h3>
            <p className="text-xs text-[var(--admin-text-muted)]">
              This reverts dashboard layout, date/time, currency format, and general behavior controls to ALVINA defaults. You can still use Restore Previous after saving.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmResetOpen(false)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={handleResetDefault} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer">
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};
