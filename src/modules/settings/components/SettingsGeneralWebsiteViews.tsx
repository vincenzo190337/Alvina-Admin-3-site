import React, { useEffect, useState } from 'react';
import {
  SystemConfig,
  ThemeSettings,
  ProductDisplayConfig,
  AdminThemeMode,
  SidebarMode,
  Language,
} from '../../../types';
import { SettingsPanelShell } from './SettingsPanelShell';
import {
  Settings,
  Globe,
  Palette,
  LayoutDashboard,
  Clock,
  Phone,
  ShoppingBag,
  Users,
  Check,
  ExternalLink,
  Sparkles,
} from 'lucide-react';

interface GeneralSettingsViewProps {
  config: SystemConfig;
  themeSettings?: ThemeSettings;
  adminThemeMode?: AdminThemeMode;
  lang: Language;
  onSaveConfig: (cfg: SystemConfig, summary?: string) => void;
  onSaveThemeSettings?: (next: ThemeSettings) => void;
  onChangeAdminThemeMode?: (mode: AdminThemeMode) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
}

const DEFAULT_GENERAL_SETTINGS: NonNullable<SystemConfig['generalSettings']> = {
  adminPanelName: 'ALVINA ERP',
  storeLogoUrl: '',
  faviconUrl: '',
  defaultTheme: 'system',
  defaultLandingPage: 'dashboard',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '12h',
  contactEmail: 'support@alvinabd.com',
  contactPhone: '01956591199',
  contactAddress: 'Mohammadpur, Adabor, Dhaka-1207',
  defaultCurrency: 'BDT',
  storeStatus: 'Live',
};

export const GeneralSettingsView: React.FC<GeneralSettingsViewProps> = ({
  config,
  themeSettings,
  adminThemeMode = 'system',
  lang,
  onSaveConfig,
  onSaveThemeSettings,
  onChangeAdminThemeMode,
  onNotify,
  onNavigate,
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'overview' | 'identity' | 'theme' | 'preferences'>('overview');
  const [storeName, setStoreName] = useState(config.storeName || "ALVINA Women's Collection");
  const [currencySymbol, setCurrencySymbol] = useState(config.currencySymbol || '৳');
  const [whatsapp, setWhatsapp] = useState(config.whatsapp || '01956591199');
  const [storeAddress, setStoreAddress] = useState(
    config.storeAddress || 'Mohammadpur, Adabor, Dhaka-1207'
  );
  const [generalDraft, setGeneralDraft] = useState<NonNullable<SystemConfig['generalSettings']>>(() => ({
    ...DEFAULT_GENERAL_SETTINGS,
    ...(config.generalSettings || {}),
    defaultTheme:
      config.generalSettings?.defaultTheme ||
      (adminThemeMode === 'white' ? 'white' : 'system'),
    contactPhone: config.generalSettings?.contactPhone || config.whatsapp || '01956591199',
    contactAddress:
      config.generalSettings?.contactAddress ||
      config.storeAddress ||
      'Mohammadpur, Adabor, Dhaka-1207',
  }));
  const [sidebarModePref, setSidebarModePref] = useState<SidebarMode>(() => {
    try {
      return (localStorage.getItem('alvina_sidebar_mode') as SidebarMode | null) || 'auto-hide';
    } catch {
      return 'auto-hide';
    }
  });
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setStoreName(config.storeName || "ALVINA Women's Collection");
    setCurrencySymbol(config.currencySymbol || '৳');
    setWhatsapp(config.whatsapp || '01956591199');
    setStoreAddress(config.storeAddress || 'Mohammadpur, Adabor, Dhaka-1207');
    setGeneralDraft({
      ...DEFAULT_GENERAL_SETTINGS,
      ...(config.generalSettings || {}),
    });
    setDirty(false);
  }, [config]);

  const handleSave = () => {
    if (!storeName.trim()) {
      onNotify?.('error', isBn ? 'স্টোরের নাম আবশ্যক।' : 'Store name is required.');
      return;
    }
    const nextThemeMode: AdminThemeMode =
      generalDraft.defaultTheme === 'white' ? 'white' : 'system';
    onChangeAdminThemeMode?.(nextThemeMode);
    onSaveThemeSettings?.({
      themeId: nextThemeMode,
      adminThemeMode: nextThemeMode,
      brandName: storeName.trim(),
      primaryAccent: themeSettings?.primaryAccent || '#EC4899',
      surfaceBg: themeSettings?.surfaceBg || '#FFFFFF',
      sidebarBg: themeSettings?.sidebarBg || '#FFFFFF',
      headerBg: themeSettings?.headerBg || '#FFFFFF',
      isLight: themeSettings?.isLight ?? true,
    });
    onSaveConfig(
      {
        ...config,
        storeName: storeName.trim(),
        storeAddress: storeAddress.trim(),
        whatsapp: whatsapp.trim(),
        currencySymbol: currencySymbol.trim() || '৳',
        generalSettings: {
          ...generalDraft,
          contactPhone: whatsapp.trim() || generalDraft.contactPhone,
          contactAddress: storeAddress.trim() || generalDraft.contactAddress,
        },
      },
      'Updated General Settings'
    );
    setDirty(false);
  };

  const handleCancel = () => {
    setStoreName(config.storeName || "ALVINA Women's Collection");
    setCurrencySymbol(config.currencySymbol || '৳');
    setWhatsapp(config.whatsapp || '01956591199');
    setStoreAddress(config.storeAddress || 'Mohammadpur, Adabor, Dhaka-1207');
    setGeneralDraft({ ...DEFAULT_GENERAL_SETTINGS, ...(config.generalSettings || {}) });
    setDirty(false);
  };

  const handleReset = () => {
    setStoreName("ALVINA Women's Collection");
    setCurrencySymbol('৳');
    setWhatsapp('01956591199');
    setStoreAddress('Mohammadpur, Adabor, Dhaka-1207');
    setGeneralDraft(DEFAULT_GENERAL_SETTINGS);
    onSaveConfig(
      {
        ...config,
        storeName: "ALVINA Women's Collection",
        currencySymbol: '৳',
        generalSettings: DEFAULT_GENERAL_SETTINGS,
      },
      'Reset General Settings to default'
    );
    setDirty(false);
  };

  const handleSidebarModeChange = (mode: SidebarMode) => {
    setSidebarModePref(mode);
    try {
      localStorage.setItem('alvina_sidebar_mode', mode);
      localStorage.setItem('alvina_sidebar_pinned', mode === 'always-expanded' ? 'true' : 'false');
      window.dispatchEvent(new CustomEvent('alvina:sidebar-prefs-changed'));
    } catch {}
    onNotify?.('success', isBn ? 'সাইডবার মোড আপডেট হয়েছে।' : `Sidebar mode set to ${mode}`);
  };

  const shortcuts = [
    { id: 'settings_website', label: isBn ? 'ওয়েবসাইট গ্লোবাল' : 'Website' },
    { id: 'order_settings', label: isBn ? 'অর্ডার কনফিগারেশন' : 'Orders' },
    { id: 'delivery_settings', label: isBn ? 'ডেলিভারি জোন' : 'Delivery' },
    { id: 'payment_settings', label: isBn ? 'পেমেন্ট ও ট্যাক্স' : 'Payments' },
    { id: 'business_profile', label: isBn ? 'বিজনেস প্রোফাইল' : 'Business' },
    { id: 'invoice_print_settings', label: isBn ? 'ইনভয়েস ও প্রিন্ট' : 'Invoice' },
    { id: 'notification_settings', label: isBn ? 'নোটিফিকেশন' : 'Notifications' },
    { id: 'backup_recovery', label: isBn ? 'ব্যাকআপ' : 'Backup' },
    { id: 'system_health', label: isBn ? 'সিস্টেম তথ্য' : 'System' },
    { id: 'authentication_security', label: isBn ? 'সিকিউরিটি' : 'Security' },
    { id: 'language_region_settings', label: isBn ? 'ভাষা ও অঞ্চল' : 'Language & Region' },
    { id: 'maintenance_settings', label: isBn ? 'মেইনটেন্যান্স' : 'Maintenance' },
  ];

  return (
    <SettingsPanelShell
      title={isBn ? 'সাধারণ সেটিংস ও ড্যাশবোর্ড পছন্দ' : 'General Settings & System Identity'}
      subtitle={
        isBn
          ? 'স্টোর পরিচয়, সিস্টেম থিম, ডিফল্ট কারেন্সি, ড্যাশবোর্ড ল্যান্ডিং পেজ এবং সাইডবার পরিচালনা করুন'
          : 'Configure core store identity, admin panel name, theme preset, default landing view, and contact defaults'
      }
      icon={<Settings className="w-5 h-5 text-[#2563EB]" />}
      lang={lang}
      tabs={[
        { id: 'overview', label: isBn ? 'সারসংক্ষেপ' : 'Overview' },
        { id: 'identity', label: isBn ? 'স্টোর ও লোগো' : 'Store & Identity' },
        { id: 'theme', label: isBn ? 'থিম ও সাইডবার' : 'Theme & Sidebar' },
        { id: 'preferences', label: isBn ? 'পছন্দ ও যোগাযোগ' : 'Preferences & Contact' },
      ]}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as any)}
      hasUnsavedChanges={dirty}
      onSave={handleSave}
      onCancel={handleCancel}
      onResetDefaults={handleReset}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="general"
    >
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="text-[var(--admin-text-muted)]">{isBn ? 'স্টোরের নাম' : 'Store Name'}</div>
              <div className="text-sm font-bold text-[var(--admin-text)] truncate">{storeName}</div>
              <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-500">
                {generalDraft.storeStatus}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="text-[var(--admin-text-muted)]">{isBn ? 'থিম মোড' : 'Active Theme'}</div>
              <div className="text-sm font-bold text-[var(--admin-text)] capitalize">
                {adminThemeMode === 'white'
                  ? isBn
                    ? 'লাইট হোয়াইট থিম'
                    : 'Light White Theme'
                  : isBn
                  ? 'সিস্টেম কালার'
                  : 'System Color'}
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn ? 'সাইডবার:' : 'Sidebar:'} {sidebarModePref}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="text-[var(--admin-text-muted)]">{isBn ? 'ডিফল্ট কারেন্সি' : 'Default Currency'}</div>
              <div className="text-sm font-bold text-[var(--admin-text)]">
                {generalDraft.defaultCurrency} ({currencySymbol})
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)]">
                {generalDraft.dateFormat} · {generalDraft.timeFormat}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="text-[var(--admin-text-muted)]">{isBn ? 'স্টোরফ্রন্ট' : 'Website Status'}</div>
              <div className="text-sm font-bold text-[var(--admin-text)]">
                {config.maintenanceConfig?.websiteMaintenance
                  ? isBn
                    ? 'মেইনটেন্যান্স চালু'
                    : 'Maintenance On'
                  : config.websiteConfig?.websiteStatus || 'Online'}
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">{whatsapp}</div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="text-xs font-bold text-[var(--admin-text)]">
              {isBn ? 'সকল সেটিংস সেকশন দ্রুত খুলুন' : 'Quick Access to Settings Sections'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 text-xs">
              {shortcuts.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onNavigate(sc.id)}
                  className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[#2563EB] text-left font-semibold text-[var(--admin-text)] flex items-center justify-between cursor-pointer"
                >
                  <span>{sc.label}</span>
                  <ExternalLink className="w-3 h-3 text-[var(--admin-text-muted)]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'identity' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'স্টোর / ব্র্যান্ডের নাম *' : 'Store Name *'}
            </label>
            <input
              value={storeName}
              onChange={(e) => {
                setStoreName(e.target.value);
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'অ্যাডমিন প্যানেল টাইটেল' : 'Admin Panel Name'}
            </label>
            <input
              value={generalDraft.adminPanelName || ''}
              onChange={(e) => {
                setGeneralDraft({ ...generalDraft, adminPanelName: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'স্টোর লোগো URL' : 'Store Logo URL'}
            </label>
            <input
              value={generalDraft.storeLogoUrl || ''}
              onChange={(e) => {
                setGeneralDraft({ ...generalDraft, storeLogoUrl: e.target.value });
                setDirty(true);
              }}
              placeholder="https://.../logo.png"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'ফ্যাভিকন URL' : 'Favicon URL'}
            </label>
            <input
              value={generalDraft.faviconUrl || ''}
              onChange={(e) => {
                setGeneralDraft({ ...generalDraft, faviconUrl: e.target.value });
                setDirty(true);
              }}
              placeholder="/favicon.ico"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'ডিফল্ট কারেন্সি কোড' : 'Default Currency Code'}
            </label>
            <select
              value={generalDraft.defaultCurrency || 'BDT'}
              onChange={(e) => {
                const code = e.target.value;
                setGeneralDraft({ ...generalDraft, defaultCurrency: code });
                setCurrencySymbol(code === 'USD' ? '$' : '৳');
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="BDT">BDT (৳)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'স্টোর স্ট্যাটাস' : 'Store Operating Status'}
            </label>
            <select
              value={generalDraft.storeStatus || 'Live'}
              onChange={(e) => {
                setGeneralDraft({ ...generalDraft, storeStatus: e.target.value as any });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="Live">{isBn ? 'সক্রিয় (Live)' : 'Live'}</option>
              <option value="Scheduled">{isBn ? 'নির্ধারিত সময়সূচি' : 'Scheduled'}</option>
              <option value="Maintenance">{isBn ? 'রক্ষণাবেক্ষণ' : 'Maintenance'}</option>
            </select>
          </div>
        </div>
      )}

      {activeTab === 'theme' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-5 text-xs">
          <div>
            <h4 className="font-bold text-[var(--admin-text)] flex items-center gap-2 mb-3">
              <Palette className="w-4 h-4 text-[#2563EB]" />
              <span>{isBn ? 'সিস্টেম থিম মোড' : 'Dashboard Theme Mode'}</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  {
                    id: 'system',
                    label: isBn ? 'সিস্টেম কালার (স্বয়ংক্রিয়)' : 'System Color (Adaptive)',
                    desc: isBn
                      ? 'ডিভাইস থিম অনুসারে হালকা গোলাপি অ্যাকসেন্টসহ পরিষ্কার লেআউট'
                      : 'Follows device OS theme with crisp slate contrast and soft pink highlight accents',
                  },
                  {
                    id: 'white',
                    label: isBn ? 'হোয়াইট লাইট থিম' : 'Light White Theme',
                    desc: isBn
                      ? 'সর্বদা সাদা ব্যাকগ্রাউন্ড ও উচ্চ কনট্রাস্ট টেক্সট'
                      : 'Always uses clean #FFFFFF surfaces and high-contrast slate typography',
                  },
                ] as const
              ).map((opt) => {
                const active = (generalDraft.defaultTheme || adminThemeMode) === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setGeneralDraft({ ...generalDraft, defaultTheme: opt.id });
                      onChangeAdminThemeMode?.(opt.id);
                      setDirty(true);
                    }}
                    className={`p-4 rounded-xl border text-left cursor-pointer transition-colors ${
                      active
                        ? 'border-[#F472B6] bg-[#FDF2F8]'
                        : 'border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[#F9A8D4]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-[var(--admin-text)]">{opt.label}</span>
                      {active && <Check className="w-4 h-4 text-[#EC4899]" />}
                    </div>
                    <p className="text-[11px] text-[var(--admin-text-muted)]">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--admin-border)] space-y-2">
            <div className="font-bold text-[var(--admin-text)]">
              {isBn ? 'সাইডবার নেভিগেশন আচরণ' : 'Sidebar Navigation Behavior'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'auto-hide', label: isBn ? 'অটো হাইড' : 'Auto Hide' },
                  { id: 'always-expanded', label: isBn ? 'সবসময় খোলা' : 'Always Expanded' },
                  { id: 'click-to-pin', label: isBn ? 'ক্লিক টু পিন' : 'Click to Pin' },
                  { id: 'compact', label: isBn ? 'কম্প্যাক্ট রেল' : 'Compact Rail' },
                ] as { id: SidebarMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSidebarModeChange(m.id)}
                  className={`px-3 py-2 rounded-xl border font-semibold cursor-pointer ${
                    sidebarModePref === m.id
                      ? 'bg-[#2563EB] text-white keep-white border-[#2563EB]'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-text)] border-[var(--admin-border)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'preferences' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1 flex items-center gap-1.5">
              <LayoutDashboard className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>{isBn ? 'ডিফল্ট ল্যান্ডিং পেজ' : 'Default Dashboard Landing Page'}</span>
            </label>
            <select
              value={generalDraft.defaultLandingPage || 'dashboard'}
              onChange={(e) => {
                setGeneralDraft({ ...generalDraft, defaultLandingPage: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="dashboard">{isBn ? 'ওভারভিউ ড্যাশবোর্ড' : 'Overview Dashboard'}</option>
              <option value="all_orders">{isBn ? 'অর্ডার তালিকা' : 'All Orders'}</option>
              <option value="pos_terminal_dashboard">{isBn ? 'শোরুম POS' : 'Showroom POS'}</option>
              <option value="business_analytics">{isBn ? 'বিজনেস অ্যানালিটিক্স' : 'Business Analytics'}</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{isBn ? 'তারিখ ফরম্যাট' : 'Date Format'}</span>
              </label>
              <select
                value={generalDraft.dateFormat || 'DD/MM/YYYY'}
                onChange={(e) => {
                  setGeneralDraft({ ...generalDraft, dateFormat: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'সময় ফরম্যাট' : 'Time Format'}
              </label>
              <select
                value={generalDraft.timeFormat || '12h'}
                onChange={(e) => {
                  setGeneralDraft({ ...generalDraft, timeFormat: e.target.value as '12h' | '24h' });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value="12h">12-hour (AM/PM)</option>
                <option value="24h">24-hour</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>{isBn ? 'অফিসিয়াল হটলাইন / WhatsApp' : 'Contact Phone / WhatsApp'}</span>
            </label>
            <input
              value={whatsapp}
              onChange={(e) => {
                setWhatsapp(e.target.value);
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'যোগাযোগের ইমেইল' : 'Support Contact Email'}
            </label>
            <input
              type="email"
              value={generalDraft.contactEmail || ''}
              onChange={(e) => {
                setGeneralDraft({ ...generalDraft, contactEmail: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'ডিফল্ট স্টোর ঠিকানা' : 'Store Address'}
            </label>
            <input
              value={storeAddress}
              onChange={(e) => {
                setStoreAddress(e.target.value);
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};

interface WebsiteSettingsGlobalViewProps {
  config: SystemConfig;
  productDisplayConfig?: ProductDisplayConfig;
  lang: Language;
  onSaveConfig: (cfg: SystemConfig, summary?: string) => void;
  onSaveProductDisplayConfig?: (next: ProductDisplayConfig) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
}

const DEFAULT_WEBSITE_CONFIG: NonNullable<SystemConfig['websiteConfig']> = {
  websiteStatus: 'Online',
  websiteUrl: 'https://alvinabd.com',
  defaultHomepageMode: 'editorial',
  headerEnabled: true,
  footerEnabled: true,
  stickyNavigation: true,
  wishlistEnabled: true,
  guestCheckoutEnabled: true,
  customerRegistrationEnabled: true,
  loginWithPassword: true,
  loginWithOtp: true,
  loginWithGoogle: true,
  loginWithFacebook: true,
  cartDrawerEnabled: true,
  cartAutoSave: true,
  checkoutRequirePhone: true,
  checkoutRequireEmail: false,
  reviewsEnabled: true,
  shopTheLookEnabled: true,
};

export const WebsiteSettingsGlobalView: React.FC<WebsiteSettingsGlobalViewProps> = ({
  config,
  productDisplayConfig,
  lang,
  onSaveConfig,
  onSaveProductDisplayConfig,
  onNavigate,
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'status' | 'customer' | 'checkout' | 'display'>('status');
  const [webCfg, setWebCfg] = useState<NonNullable<SystemConfig['websiteConfig']>>(() => ({
    ...DEFAULT_WEBSITE_CONFIG,
    ...(config.websiteConfig || {}),
  }));
  const [dispCfg, setDispCfg] = useState<ProductDisplayConfig>(
    () =>
      productDisplayConfig || {
        showAvailableStock: true,
        showSoldCount: true,
        showWeeklySold: true,
        showRating: true,
        showReviewCount: true,
        showDiscountBadge: true,
        showTrendingBadge: true,
        showBestSellerBadge: true,
        showNewBadge: true,
        showLimitedStockWarning: true,
        limitedStockThreshold: 5,
        showOutOfStockStatus: true,
      }
  );
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setWebCfg({ ...DEFAULT_WEBSITE_CONFIG, ...(config.websiteConfig || {}) });
    if (productDisplayConfig) setDispCfg(productDisplayConfig);
    setDirty(false);
  }, [config.websiteConfig, productDisplayConfig]);

  const handleSave = () => {
    onSaveConfig(
      {
        ...config,
        websiteConfig: webCfg,
      },
      'Updated Website Global Configuration'
    );
    onSaveProductDisplayConfig?.(dispCfg);
    setDirty(false);
  };

  const handleCancel = () => {
    setWebCfg({ ...DEFAULT_WEBSITE_CONFIG, ...(config.websiteConfig || {}) });
    if (productDisplayConfig) setDispCfg(productDisplayConfig);
    setDirty(false);
  };

  const handleReset = () => {
    setWebCfg(DEFAULT_WEBSITE_CONFIG);
    onSaveConfig(
      { ...config, websiteConfig: DEFAULT_WEBSITE_CONFIG },
      'Reset Website Configuration to defaults'
    );
    setDirty(false);
  };

  return (
    <SettingsPanelShell
      title={isBn ? 'ওয়েবসাইট গ্লোবাল কনফিগারেশন' : 'Website Global Configuration'}
      subtitle={
        isBn
          ? 'স্টোরফ্রন্ট স্ট্যাটাস, কাস্টমার রেজিস্ট্রেশন, গেস্ট চেকআউট, লগইন মেথড ও গ্লোবাল প্রোডাক্ট ডিসপ্লে নিয়ন্ত্রণ করুন (ডিজাইন ও ব্যানার Website মেনুতে রয়েছে)'
          : 'Global storefront flags for availability, registration, login providers, cart & checkout rules, and product display defaults'
      }
      icon={<Globe className="w-5 h-5 text-[#2563EB]" />}
      lang={lang}
      tabs={[
        { id: 'status', label: isBn ? 'স্ট্যাটাস ও নেভিগেশন' : 'Status & Layout' },
        { id: 'customer', label: isBn ? 'লগইন ও রেজিস্ট্রেশন' : 'Login & Registration', icon: <Users className="w-3.5 h-3.5" /> },
        { id: 'checkout', label: isBn ? 'কার্ট ও চেকআউট' : 'Cart & Checkout', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
        { id: 'display', label: isBn ? 'প্রোডাক্ট ও ফিচার' : 'Display & Features', icon: <Sparkles className="w-3.5 h-3.5" /> },
      ]}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as any)}
      hasUnsavedChanges={dirty}
      onSave={handleSave}
      onCancel={handleCancel}
      onResetDefaults={handleReset}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="website"
      headerActions={
        <button
          type="button"
          onClick={() => onNavigate('website_overview')}
          className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:border-[#2563EB] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#2563EB]" />
          <span>{isBn ? 'ওয়েবসাইট এডিটর' : 'Open Website Module'}</span>
        </button>
      }
    >
      {activeTab === 'status' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ওয়েবসাইট স্ট্যাটাস' : 'Website Status'}
              </label>
              <select
                value={webCfg.websiteStatus || 'Online'}
                onChange={(e) => {
                  setWebCfg({ ...webCfg, websiteStatus: e.target.value as any });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value="Online">{isBn ? 'অনলাইন (সক্রিয়)' : 'Online (Live)'}</option>
                <option value="Catalog Only">{isBn ? 'শুধু ক্যাটালগ' : 'Catalog Only (Checkout Off)'}</option>
                <option value="Maintenance">{isBn ? 'মেইনটেন্যান্স' : 'Maintenance Mode'}</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'প্রাথমিক ওয়েবসাইট URL' : 'Storefront Domain / URL'}
              </label>
              <input
                value={webCfg.websiteUrl || ''}
                onChange={(e) => {
                  setWebCfg({ ...webCfg, websiteUrl: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'হোমপেজ মোড' : 'Homepage Display Mode'}
              </label>
              <select
                value={webCfg.defaultHomepageMode || 'editorial'}
                onChange={(e) => {
                  setWebCfg({ ...webCfg, defaultHomepageMode: e.target.value as any });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value="editorial">{isBn ? 'ফ্যাশন এডিটোরিয়াল' : 'Editorial Boutique'}</option>
                <option value="collections">{isBn ? 'কালেকশন গ্রিড' : 'Collections Focus'}</option>
                <option value="flash_sale">{isBn ? 'ফ্ল্যাশ সেল ফোকাস' : 'Flash Sale Campaign'}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            {(
              [
                { key: 'headerEnabled', label: isBn ? 'হেডার বার চালু' : 'Enable Global Header' },
                { key: 'footerEnabled', label: isBn ? 'ফুটার সেকশন চালু' : 'Enable Global Footer' },
                { key: 'stickyNavigation', label: isBn ? 'স্টিকি নেভিগেশন' : 'Sticky Top Navigation' },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
              >
                <span className="font-semibold text-[var(--admin-text)]">{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(webCfg[item.key])}
                  onChange={(e) => {
                    setWebCfg({ ...webCfg, [item.key]: e.target.checked });
                    setDirty(true);
                  }}
                  className="accent-[#2563EB]"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'customer' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {(
            [
              { key: 'customerRegistrationEnabled', label: isBn ? 'নতুন কাস্টমার রেজিস্ট্রেশন' : 'Allow Customer Registration' },
              { key: 'loginWithPassword', label: isBn ? 'ইমেইল/ফোন ও পাসওয়ার্ড লগইন' : 'Password Login' },
              { key: 'loginWithOtp', label: isBn ? 'মোবাইল SMS OTP লগইন' : 'SMS OTP Login' },
              { key: 'loginWithGoogle', label: isBn ? 'Google সোশ্যাল লগইন' : 'Google OAuth Sign-In' },
              { key: 'loginWithFacebook', label: isBn ? 'Facebook লগইন' : 'Facebook Login' },
              { key: 'wishlistEnabled', label: isBn ? 'কাস্টমার উইশলিস্ট চালু' : 'Enable Customer Wishlist' },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
            >
              <span className="font-semibold text-[var(--admin-text)]">{item.label}</span>
              <input
                type="checkbox"
                checked={Boolean(webCfg[item.key])}
                onChange={(e) => {
                  setWebCfg({ ...webCfg, [item.key]: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>
          ))}
        </div>
      )}

      {activeTab === 'checkout' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {(
            [
              { key: 'guestCheckoutEnabled', label: isBn ? 'গেস্ট চেকআউট অনুমতি' : 'Allow Guest Checkout' },
              { key: 'cartDrawerEnabled', label: isBn ? 'স্লাইড-আউট কার্ট ড্রয়ার' : 'Enable Slide-out Cart Drawer' },
              { key: 'cartAutoSave', label: isBn ? 'অটো কার্ট সেভ' : 'Auto-Save Customer Cart' },
              { key: 'checkoutRequirePhone', label: isBn ? 'চেকআউটে ফোন নম্বর বাধ্যতামূলক' : 'Require Phone at Checkout' },
              { key: 'checkoutRequireEmail', label: isBn ? 'চেকআউটে ইমেইল বাধ্যতামূলক' : 'Require Email at Checkout' },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
            >
              <span className="font-semibold text-[var(--admin-text)]">{item.label}</span>
              <input
                type="checkbox"
                checked={Boolean(webCfg[item.key])}
                onChange={(e) => {
                  setWebCfg({ ...webCfg, [item.key]: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>
          ))}
        </div>
      )}

      {activeTab === 'display' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(
              [
                { key: 'showAvailableStock', label: isBn ? 'উপলব্ধ স্টক দেখান' : 'Show Available Stock' },
                { key: 'showSoldCount', label: isBn ? 'বিক্রিত সংখ্যা দেখান' : 'Show Sold Count Badge' },
                { key: 'showWeeklySold', label: isBn ? 'সাপ্তাহিক বিক্রয় দেখান' : 'Show Weekly Sold' },
                { key: 'showLimitedStockWarning', label: isBn ? 'লো-স্টক সতর্কতা দেখান' : 'Show Limited-Stock Warning' },
                { key: 'showRating', label: isBn ? 'রেটিং স্টার দেখান' : 'Show Star Rating' },
                { key: 'showReviewCount', label: isBn ? 'রিভিউ সংখ্যা দেখান' : 'Show Review Count' },
                { key: 'showDiscountBadge', label: isBn ? 'ডিসকাউন্ট ব্যাজ দেখান' : 'Show Discount Badge' },
                { key: 'showTrendingBadge', label: isBn ? 'ট্রেন্ডিং ব্যাজ দেখান' : 'Show Trending Badge' },
                { key: 'showBestSellerBadge', label: isBn ? 'বেস্ট সেলার ব্যাজ দেখান' : 'Show Best Seller Badge' },
                { key: 'showNewBadge', label: isBn ? 'নিউ অ্যারাইভাল ব্যাজ দেখান' : 'Show New Badge' },
                { key: 'showOutOfStockStatus', label: isBn ? 'স্টক আউট স্ট্যাটাস দেখান' : 'Show Out-of-Stock Status' },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
              >
                <span className="font-semibold text-[var(--admin-text)]">{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(dispCfg[item.key])}
                  onChange={(e) => {
                    setDispCfg({ ...dispCfg, [item.key]: e.target.checked });
                    setDirty(true);
                  }}
                  className="accent-[#2563EB]"
                />
              </label>
            ))}

            <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold text-[var(--admin-text)]">
                {isBn ? 'কাস্টমার রিভিউ ফিচার' : 'Enable Customer Reviews'}
              </span>
              <input
                type="checkbox"
                checked={Boolean(webCfg.reviewsEnabled)}
                onChange={(e) => {
                  setWebCfg({ ...webCfg, reviewsEnabled: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold text-[var(--admin-text)]">
                {isBn ? 'Shop the Look সক্রিয়' : 'Enable Shop the Look'}
              </span>
              <input
                type="checkbox"
                checked={Boolean(webCfg.shopTheLookEnabled)}
                onChange={(e) => {
                  setWebCfg({ ...webCfg, shopTheLookEnabled: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--admin-border)]">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'লো-স্টক থ্রেশহোল্ড (পিস)' : 'Low-Stock Warning Threshold (Units)'}
              </label>
              <input
                type="number"
                min={1}
                value={dispCfg.limitedStockThreshold}
                onChange={(e) => {
                  setDispCfg({ ...dispCfg, limitedStockThreshold: Math.max(1, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};
