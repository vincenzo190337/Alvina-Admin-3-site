import React, { useEffect, useState } from 'react';
import {
  SystemConfig,
  WebsiteDeliveryConfig,
  PersonalDeliveryMan,
  Language,
} from '../types';
import { BD_COURIER_LOCATIONS } from '../utils/bdLocations';
import { SettingsPanelShell } from '../modules/settings/components/SettingsPanelShell';
import {
  Truck,
  Phone,
  MapPin,
  Building2,
  Navigation,
  Sliders,
  Clock,
  ExternalLink,
} from 'lucide-react';

interface DeliverySettingsViewProps {
  config: SystemConfig;
  deliveryConfig?: WebsiteDeliveryConfig;
  deliveryMen?: PersonalDeliveryMan[];
  onSaveConfig: (updated: SystemConfig, summary?: string) => void;
  onSaveDeliveryConfig?: (next: WebsiteDeliveryConfig) => void;
  onNavigate?: (pageId: string) => void;
  lang?: Language;
}

const DEFAULT_DELIVERY_RULES: NonNullable<SystemConfig['deliveryRules']> = {
  freeDeliveryEnabled: false,
  minOrderForFreeDelivery: 3000,
  insideDhakaEta: '24–48 Hours',
  subDhakaEta: '2–3 Days',
  outsideDhakaEta: '3–5 Days',
  deliveryRestrictions: '',
  deliveryInstructions: 'Call customer 15 minutes before parcel arrival.',
  chargeCalculationMode: 'flat',
  personalDeliveryEnabled: true,
  defaultDeliveryMethod: 'courier',
  allowedDistrictsNote: 'All 64 Districts supported nationwide via Steadfast, Pathao & RedX.',
};

export const DeliverySettingsView: React.FC<DeliverySettingsViewProps> = ({
  config,
  deliveryConfig,
  deliveryMen = [],
  onSaveConfig,
  onSaveDeliveryConfig,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'zones' | 'areas' | 'rules'>('zones');
  const [dhakaFee, setDhakaFee] = useState<number>(config.dhakaFee || 80);
  const [outsideFee, setOutsideFee] = useState<number>(config.outsideFee || 150);
  const [subDhakaFee, setSubDhakaFee] = useState<number>(config.subDhakaFee || 100);
  const [whatsapp, setWhatsapp] = useState<string>(config.whatsapp || '01956591199');
  const [storeName, setStoreName] = useState<string>(config.storeName || "ALVINA Women's Collection");
  const [storeAddress, setStoreAddress] = useState<string>(
    config.storeAddress || 'Mohammadpur, Adabor, Dhaka-1207'
  );
  const [rules, setRules] = useState<NonNullable<SystemConfig['deliveryRules']>>(() => ({
    ...DEFAULT_DELIVERY_RULES,
    ...(config.deliveryRules || {}),
    freeDeliveryEnabled:
      config.deliveryRules?.freeDeliveryEnabled ?? deliveryConfig?.memberFreeDeliveryEnabled ?? false,
    minOrderForFreeDelivery:
      config.deliveryRules?.minOrderForFreeDelivery ?? deliveryConfig?.freeDeliveryThreshold ?? 3000,
    insideDhakaEta:
      config.deliveryRules?.insideDhakaEta || deliveryConfig?.estimatedInsideDhaka || '24–48 Hours',
    outsideDhakaEta:
      config.deliveryRules?.outsideDhakaEta || deliveryConfig?.estimatedOutsideDhaka || '3–5 Days',
  }));
  const [returnChargeRule, setReturnChargeRule] = useState<'flat' | 'percent' | 'free'>(
    config.courierPreferences?.returnChargeRule || 'flat'
  );
  const [defaultReturnCharge, setDefaultReturnCharge] = useState<number>(
    config.courierPreferences?.defaultReturnCharge ?? 0
  );
  const [trackingSyncIntervalMin, setTrackingSyncIntervalMin] = useState<number>(
    config.courierPreferences?.trackingSyncIntervalMin ?? 30
  );
  const [autoSyncTracking, setAutoSyncTracking] = useState<boolean>(
    config.courierPreferences?.autoSyncTracking ?? true
  );
  const [notifyOnException, setNotifyOnException] = useState<boolean>(
    config.courierPreferences?.notifyOnException ?? true
  );
  const [notifyOnCodMismatch, setNotifyOnCodMismatch] = useState<boolean>(
    config.courierPreferences?.notifyOnCodMismatch ?? true
  );
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Dhaka');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDhakaFee(config.dhakaFee || 80);
    setOutsideFee(config.outsideFee || 150);
    setSubDhakaFee(config.subDhakaFee || 100);
    setWhatsapp(config.whatsapp || '01956591199');
    setStoreName(config.storeName || "ALVINA Women's Collection");
    setStoreAddress(config.storeAddress || 'Mohammadpur, Adabor, Dhaka-1207');
    setRules({
      ...DEFAULT_DELIVERY_RULES,
      ...(config.deliveryRules || {}),
    });
    setDirty(false);
  }, [config]);

  const handleSave = () => {
    onSaveConfig(
      {
        ...config,
        dhakaFee: Math.max(0, dhakaFee),
        outsideFee: Math.max(0, outsideFee),
        subDhakaFee: Math.max(0, subDhakaFee),
        whatsapp: whatsapp.trim() || '01956591199',
        storeName: storeName.trim(),
        storeAddress: storeAddress.trim() || 'Mohammadpur, Adabor, Dhaka-1207',
        deliveryRules: rules,
        courierPreferences: {
          returnChargeRule,
          defaultReturnCharge: Math.max(0, defaultReturnCharge),
          trackingSyncIntervalMin: Math.max(5, trackingSyncIntervalMin),
          autoSyncTracking,
          notifyOnException,
          notifyOnCodMismatch,
        },
      },
      'Updated Delivery Zones & Charges Settings'
    );
    if (onSaveDeliveryConfig) {
      onSaveDeliveryConfig({
        insideDhakaCharge: Math.max(0, dhakaFee),
        subDhakaCharge: Math.max(0, subDhakaFee),
        outsideDhakaCharge: Math.max(0, outsideFee),
        freeDeliveryThreshold: Math.max(0, rules.minOrderForFreeDelivery ?? 3000),
        memberFreeDeliveryEnabled: Boolean(rules.freeDeliveryEnabled),
        estimatedInsideDhaka: rules.insideDhakaEta || '24–48 Hours',
        estimatedOutsideDhaka: rules.outsideDhakaEta || '3–5 Days',
        deliveryInstructions: rules.deliveryInstructions || '',
        areas: deliveryConfig?.areas || [],
      });
    }
    setDirty(false);
  };

  const handleCancel = () => {
    setDhakaFee(config.dhakaFee || 80);
    setOutsideFee(config.outsideFee || 150);
    setSubDhakaFee(config.subDhakaFee || 100);
    setRules({ ...DEFAULT_DELIVERY_RULES, ...(config.deliveryRules || {}) });
    setDirty(false);
  };

  const handleReset = () => {
    setDhakaFee(80);
    setSubDhakaFee(100);
    setOutsideFee(150);
    setRules(DEFAULT_DELIVERY_RULES);
    onSaveConfig(
      {
        ...config,
        dhakaFee: 80,
        subDhakaFee: 100,
        outsideFee: 150,
        deliveryRules: DEFAULT_DELIVERY_RULES,
      },
      'Reset Delivery Settings to defaults'
    );
    setDirty(false);
  };

  const districtNode =
    BD_COURIER_LOCATIONS.find((d) => d.district === selectedDistrict) || BD_COURIER_LOCATIONS[0];

  return (
    <SettingsPanelShell
      title={isBn ? 'ডেলিভারি জোন ও চার্জ সেটিংস' : 'Delivery Zones, Charges & Dispatch Settings'}
      subtitle={
        isBn
          ? 'ঢাকা, সাব-ঢাকা ও ঢাকার বাইরের চার্জ, ফ্রি ডেলিভারি সীমা, ডেলিভারি সময়, জেলা/এরিয়া ও নিজস্ব ডেলিভারি নিয়ম কনফিগার করুন'
          : 'Configure Inside/Sub/Outside Dhaka charges, free delivery thresholds, districts & areas, time estimates & default dispatch mode'
      }
      icon={<Truck className="w-5 h-5 text-[#2563EB]" />}
      lang={lang}
      tabs={[
        { id: 'zones', label: isBn ? 'জোন ও ডেলিভারি চার্জ' : 'Zones & Charges' },
        { id: 'areas', label: isBn ? 'জেলা ও এরিয়া কাভারেজ' : 'Districts & Areas' },
        { id: 'rules', label: isBn ? 'সময়, নির্দেশনা ও পছন্দ' : 'Estimates & Rules' },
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
      sectionFilterKey="delivery"
      headerActions={
        onNavigate ? (
          <button
            type="button"
            onClick={() => onNavigate('courier_overview')}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{isBn ? 'কুরিয়ার ও ট্র্যাকিং হাব' : 'Courier Hub'}</span>
          </button>
        ) : undefined
      }
    >
      {activeTab === 'zones' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <label className="block font-bold text-[var(--admin-text)]">
                {isBn ? 'ঢাকার ভিতরে চার্জ (৳)' : 'Inside Dhaka Charge (৳)'}
              </label>
              <input
                type="number"
                min={0}
                value={dhakaFee}
                onChange={(e) => {
                  setDhakaFee(Number(e.target.value));
                  setDirty(true);
                }}
                className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-sm font-bold text-[var(--admin-text)] outline-none font-mono"
              />
              <span className="text-[11px] text-[var(--admin-text-muted)] block">
                {isBn ? 'ঢাকা মেট্রোপলিটন এলাকা' : 'Dhaka Metropolitan City Zones'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <label className="block font-bold text-[var(--admin-text)] flex items-center gap-1">
                <Navigation className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{isBn ? 'সাব-ঢাকা চার্জ (৳)' : 'Sub-Dhaka Charge (৳)'}</span>
              </label>
              <input
                type="number"
                min={0}
                value={subDhakaFee}
                onChange={(e) => {
                  setSubDhakaFee(Number(e.target.value));
                  setDirty(true);
                }}
                className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-sm font-bold text-[var(--admin-text)] outline-none font-mono"
              />
              <span className="text-[11px] text-[var(--admin-text-muted)] block">
                {isBn ? 'সাভার, কেরানীগঞ্জ, টঙ্গী, গাজীপুর, নারায়ণগঞ্জ' : 'Savar, Keraniganj, Tongi, Gazipur, Narayanganj'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <label className="block font-bold text-[var(--admin-text)]">
                {isBn ? 'ঢাকার বাইরে চার্জ (৳)' : 'Outside Dhaka Charge (৳)'}
              </label>
              <input
                type="number"
                min={0}
                value={outsideFee}
                onChange={(e) => {
                  setOutsideFee(Number(e.target.value));
                  setDirty(true);
                }}
                className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-sm font-bold text-[var(--admin-text)] outline-none font-mono"
              />
              <span className="text-[11px] text-[var(--admin-text-muted)] block">
                {isBn ? 'সারাদেশের সকল জেলা ও উপজেলা' : 'Nationwide districts and upazilas'}
              </span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <div>
                <div className="font-bold text-[var(--admin-text)]">
                  {isBn ? 'ফ্রি ডেলিভারি সুবিধা চালু' : 'Enable Free Delivery Rule'}
                </div>
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn ? 'নির্দিষ্ট টাকার উপরে অর্ডারে ফ্রি ডেলিভারি' : 'Waive fee above minimum order'}
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(rules.freeDeliveryEnabled)}
                onChange={(e) => {
                  setRules({ ...rules, freeDeliveryEnabled: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ফ্রি ডেলিভারির ন্যূনতম অর্ডার (৳)' : 'Min Order for Free Delivery (৳)'}
              </label>
              <input
                type="number"
                min={0}
                value={rules.minOrderForFreeDelivery ?? 3000}
                onChange={(e) => {
                  setRules({ ...rules, minOrderForFreeDelivery: Math.max(0, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'চার্জ হিসাবের পদ্ধতি' : 'Charge Calculation Mode'}
              </label>
              <select
                value={rules.chargeCalculationMode || 'flat'}
                onChange={(e) => {
                  setRules({ ...rules, chargeCalculationMode: e.target.value as any });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value="flat">{isBn ? 'ফ্ল্যাট জোন রেট' : 'Flat Zone Rate'}</option>
                <option value="free_above_threshold">{isBn ? 'সীমা অতিক্রম করলে ফ্রি' : 'Free Above Minimum Order'}</option>
                <option value="zone_weight">{isBn ? 'জোন ও ওজন ভিত্তিক' : 'Zone + Weight Adjustment'}</option>
              </select>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block font-bold text-[var(--admin-text)] mb-1 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-[#2563EB]" />
                <span>{isBn ? 'হেড অফিস প্রেরক ঠিকানা' : 'Head Office Dispatch / Sender Address'}</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-3" />
                <textarea
                  rows={2}
                  value={storeAddress}
                  onChange={(e) => {
                    setStoreAddress(e.target.value);
                    setDirty(true);
                  }}
                  className="w-full pl-9 pr-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none resize-none"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'প্রেরক ব্র্যান্ডের নাম' : 'Dispatch Store Name'}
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
              <label className="block font-semibold text-[var(--admin-text)] mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{isBn ? 'হেল্পলাইন / WhatsApp' : 'Helpline / WhatsApp'}</span>
              </label>
              <input
                value={whatsapp}
                onChange={(e) => {
                  setWhatsapp(e.target.value);
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'areas' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'জেলা নির্বাচন করুন' : 'Select District / Zone'}
              </label>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                {BD_COURIER_LOCATIONS.map((loc) => (
                  <option key={loc.district} value={loc.district}>
                    {loc.district} ({loc.cityType})
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'কাভারেজ নোট' : 'Districts Coverage Note'}
              </label>
              <input
                value={rules.allowedDistrictsNote || ''}
                onChange={(e) => {
                  setRules({ ...rules, allowedDistrictsNote: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {districtNode.thanas.map((th) => (
              <div key={th.name} className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1.5">
                <div className="font-bold text-[var(--admin-text)] flex items-center justify-between">
                  <span>{th.name}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--admin-soft-bg)] text-[#2563EB]">
                    {districtNode.deliveryZone}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--admin-text-muted)] leading-relaxed">
                  {th.areas.join(', ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'rules' && (
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{isBn ? 'ঢাকার ভিতরে সম্ভাব্য সময়' : 'Inside Dhaka Time Estimate'}</span>
              </label>
              <input
                value={rules.insideDhakaEta || ''}
                onChange={(e) => {
                  setRules({ ...rules, insideDhakaEta: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'সাব-ঢাকা সম্ভাব্য সময়' : 'Sub-Dhaka Time Estimate'}
              </label>
              <input
                value={rules.subDhakaEta || ''}
                onChange={(e) => {
                  setRules({ ...rules, subDhakaEta: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ঢাকার বাইরে সম্ভাব্য সময়' : 'Outside Dhaka Time Estimate'}
              </label>
              <input
                value={rules.outsideDhakaEta || ''}
                onChange={(e) => {
                  setRules({ ...rules, outsideDhakaEta: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ডিফল্ট ডেলিভারি পদ্ধতি' : 'Default Delivery Method'}
              </label>
              <select
                value={rules.defaultDeliveryMethod || 'courier'}
                onChange={(e) => {
                  setRules({ ...rules, defaultDeliveryMethod: e.target.value as any });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value="courier">{isBn ? 'থার্ড-পার্টি কুরিয়ার (Steadfast / Pathao)' : 'Courier Partner Dispatch'}</option>
                <option value="personal">{isBn ? 'নিজস্ব রাইডার ডেলিভারি' : 'Personal Delivery Rider'}</option>
                <option value="showroom_pickup">{isBn ? 'শোরুম পিকআপ' : 'Showroom Self-Pickup'}</option>
              </select>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer sm:col-span-2">
              <div>
                <div className="font-bold text-[var(--admin-text)]">
                  {isBn ? 'নিজস্ব ডেলিভারি রাইডার অপশন চালু' : 'Enable Personal Delivery Riders'}
                </div>
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn ? `নিবন্ধিত রাইডার: ${deliveryMen.length} জন` : `Active Personal Riders: ${deliveryMen.length}`}
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(rules.personalDeliveryEnabled)}
                onChange={(e) => {
                  setRules({ ...rules, personalDeliveryEnabled: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>

            <div className="sm:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'ডেলিভারি নির্দেশনা' : 'Default Delivery Instructions'}
                </label>
                <textarea
                  rows={2}
                  value={rules.deliveryInstructions || ''}
                  onChange={(e) => {
                    setRules({ ...rules, deliveryInstructions: e.target.value });
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none resize-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'ডেলিভারি সীমাবদ্ধতা নোট' : 'Delivery Restrictions / Exclusions'}
                </label>
                <textarea
                  rows={2}
                  value={rules.deliveryRestrictions || ''}
                  onChange={(e) => {
                    setRules({ ...rules, deliveryRestrictions: e.target.value });
                    setDirty(true);
                  }}
                  placeholder={isBn ? 'যেমন: ছুটির দিনে সেইম-ডে ডেলিভারি বন্ধ' : 'e.g. No same-day dispatch on public holidays'}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none resize-none"
                />
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-[#2563EB]" />
              <span>{isBn ? 'রিটার্ন চার্জ ও কুরিয়ার সিঙ্ক পছন্দ' : 'Return Charge & Courier Tracking Preferences'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">Return Charge Rule</label>
                <select
                  value={returnChargeRule}
                  onChange={(e) => {
                    setReturnChargeRule(e.target.value as 'flat' | 'percent' | 'free');
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                >
                  <option value="flat">Flat Fee (৳)</option>
                  <option value="percent">Percentage of Delivery Fee</option>
                  <option value="free">Free Returns (0৳)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">Default Return Charge</label>
                <input
                  type="number"
                  min={0}
                  value={defaultReturnCharge}
                  onChange={(e) => {
                    setDefaultReturnCharge(Number(e.target.value));
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl font-mono text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">Tracking Sync Interval (Min)</label>
                <input
                  type="number"
                  min={5}
                  value={trackingSyncIntervalMin}
                  onChange={(e) => {
                    setTrackingSyncIntervalMin(Number(e.target.value));
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl font-mono text-[var(--admin-text)]"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSyncTracking}
                  onChange={(e) => {
                    setAutoSyncTracking(e.target.checked);
                    setDirty(true);
                  }}
                  className="accent-[#2563EB]"
                />
                <span>{isBn ? 'অটো ট্র্যাকিং সিঙ্ক' : 'Auto-sync courier tracking'}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyOnException}
                  onChange={(e) => {
                    setNotifyOnException(e.target.checked);
                    setDirty(true);
                  }}
                  className="accent-[#2563EB]"
                />
                <span>{isBn ? 'ডেলিভারি ব্যর্থ হলে অ্যালার্ট' : 'Notify on delivery exceptions'}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyOnCodMismatch}
                  onChange={(e) => {
                    setNotifyOnCodMismatch(e.target.checked);
                    setDirty(true);
                  }}
                  className="accent-[#2563EB]"
                />
                <span>{isBn ? 'COD গড়মিল হলে অ্যালার্ট' : 'Notify on COD mismatch'}</span>
              </label>
            </div>
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};
