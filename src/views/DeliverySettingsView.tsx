import React, { useEffect, useState } from 'react';
import {
  Language,
  PersonalDeliveryMan,
  SystemConfig,
  WebsiteDeliveryConfig,
} from '../types';
import { SettingsPanelShell } from '../modules/settings/components/SettingsPanelShell';
import { settingsApiService } from '../services/api/settingsService';
import {
  Calculator,
  Download,
  ExternalLink,
  MapPin,
  Plus,
  RotateCcw,
  Truck,
  Undo2,
  UserCheck,
  X,
} from 'lucide-react';

interface DeliverySettingsViewProps {
  config: SystemConfig;
  deliveryConfig?: WebsiteDeliveryConfig;
  deliveryMen?: PersonalDeliveryMan[];
  onSaveConfig: (updated: SystemConfig, summary?: string) => void;
  onSaveDeliveryConfig?: (next: WebsiteDeliveryConfig) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  onNavigate?: (pageId: string) => void;
  lang?: Language;
}

type DeliveryTab = 'charges' | 'areas' | 'rules' | 'personal' | 'returns';

const TABS: { id: DeliveryTab; label: string }[] = [
  { id: 'charges', label: 'Charges' },
  { id: 'areas', label: 'Areas' },
  { id: 'rules', label: 'Delivery Rules' },
  { id: 'personal', label: 'Personal Delivery' },
  { id: 'returns', label: 'Returns & Exchange' },
];

const INITIAL_DHAKA_AREAS: NonNullable<NonNullable<SystemConfig['deliveryRules']>['areaConfigs']> = [
  { id: 'ar-dhanmondi', district: 'Dhaka', area: 'Dhanmondi', subareas: ['Dhanmondi 27', 'Dhanmondi 32', 'Jigatola', 'Kalabagan', 'Sobhanbag', 'Shankar'], charge: 80, eta: '24-36 Hours', enabled: true, couriers: { Steadfast: true, Pathao: true, RedX: true } },
  { id: 'ar-gulshan', district: 'Dhaka', area: 'Gulshan', subareas: ['Gulshan 1', 'Gulshan 2', 'Banani', 'Baridhara', 'Niketan'], charge: 80, eta: '24-36 Hours', enabled: true, couriers: { Steadfast: true, Pathao: true, RedX: true } },
  { id: 'ar-mirpur', district: 'Dhaka', area: 'Mirpur', subareas: ['Mirpur 1', 'Mirpur 2', 'Mirpur 6', 'Mirpur 10', 'Mirpur 11', 'Mirpur 12', 'Kazipara', 'Shewrapara'], charge: 80, eta: '24-48 Hours', enabled: true, couriers: { Steadfast: true, Pathao: true, RedX: true } },
  { id: 'ar-uttara', district: 'Dhaka', area: 'Uttara', subareas: ['Sector 1', 'Sector 3', 'Sector 4', 'Sector 7', 'Sector 9', 'Sector 10', 'Sector 11', 'Sector 13', 'Azampur'], charge: 80, eta: '24-48 Hours', enabled: true, couriers: { Steadfast: true, Pathao: true, RedX: true } },
  { id: 'ar-mohammadpur', district: 'Dhaka', area: 'Mohammadpur', subareas: ['Lalmatia', 'Adabor', 'Tajmahal Road', 'Asad Gate', 'Bosila'], charge: 80, eta: 'Same Day / 24h', enabled: true, couriers: { Steadfast: true, Pathao: true, RedX: true } },
  { id: 'ar-banani', district: 'Dhaka', area: 'Banani', subareas: ['Banani Block A-K', 'Chairman Bari', 'Kakoli', 'DOHS Banani'], charge: 80, eta: '24-36 Hours', enabled: true, couriers: { Steadfast: true, Pathao: true, RedX: true } },
  { id: 'ar-bashundhara', district: 'Dhaka', area: 'Bashundhara', subareas: ['Block A', 'Block B', 'Block C', 'Block D', 'Block E', 'Block F', 'Block G', 'Block I'], charge: 80, eta: '24-48 Hours', enabled: true, couriers: { Steadfast: true, Pathao: true, RedX: true } },
  { id: 'ar-badda', district: 'Dhaka', area: 'Badda', subareas: ['Middle Badda', 'North Badda', 'Merul Badda', 'Aftabnagar'], charge: 80, eta: '24-48 Hours', enabled: true, couriers: { Steadfast: true, Pathao: true, RedX: true } },
  { id: 'ar-motijheel', district: 'Dhaka', area: 'Motijheel', subareas: ['Motijheel C/A', 'Paltan', 'Fakirapool', 'Arambagh', 'Kamalapur'], charge: 80, eta: '24-48 Hours', enabled: true, couriers: { Steadfast: true, Pathao: true, RedX: true } },
  { id: 'ar-khilgaon', district: 'Dhaka', area: 'Khilgaon', subareas: ['Khilgaon Taltola', 'Malibagh', 'Rampura', 'Banasree'], charge: 80, eta: '24-48 Hours', enabled: true, couriers: { Steadfast: true, Pathao: true, RedX: true } },
  { id: 'ar-savar', district: 'Dhaka Sub-Area', area: 'Savar', subareas: ['Savar Bazar', 'Ashulia', 'Hemayetpur', 'DEPZ'], charge: 100, eta: '2-3 Days', enabled: true, couriers: { Steadfast: true, Pathao: true, RedX: true } },
  { id: 'ar-keraniganj', district: 'Dhaka Sub-Area', area: 'Keraniganj', subareas: ['Zinjira', 'Kodomtoli', 'Hasnabad'], charge: 100, eta: '2-3 Days', enabled: true, couriers: { Steadfast: true, Pathao: false, RedX: true } },
];

export const DeliverySettingsView: React.FC<DeliverySettingsViewProps> = ({
  config,
  deliveryConfig,
  deliveryMen = [],
  onSaveConfig,
  onSaveDeliveryConfig,
  onNotify,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<DeliveryTab>('charges');
  const [dhakaFee, setDhakaFee] = useState<number>(config.dhakaFee ?? 80);
  const [subDhakaFee, setSubDhakaFee] = useState<number>(config.subDhakaFee ?? 100);
  const [outsideFee, setOutsideFee] = useState<number>(config.outsideFee ?? 150);
  const [storeName, setStoreName] = useState<string>(config.storeName || "ALVINA Women's Collection");
  const [storeAddress, setStoreAddress] = useState<string>(config.storeAddress || 'Mohammadpur, Adabor, Dhaka-1207');
  const [whatsapp, setWhatsapp] = useState<string>(config.whatsapp || '01956591199');
  const [rules, setRules] = useState<NonNullable<SystemConfig['deliveryRules']>>(() => ({
    ...(config.deliveryRules || {}),
    areaConfigs: config.deliveryRules?.areaConfigs?.length ? config.deliveryRules.areaConfigs : INITIAL_DHAKA_AREAS,
  }));
  const [courierPrefs, setCourierPrefs] = useState({
    returnChargeRule: config.courierPreferences?.returnChargeRule || 'flat',
    defaultReturnCharge: config.courierPreferences?.defaultReturnCharge ?? 0,
    trackingSyncIntervalMin: config.courierPreferences?.trackingSyncIntervalMin ?? 30,
    autoSyncTracking: config.courierPreferences?.autoSyncTracking ?? true,
    notifyOnException: config.courierPreferences?.notifyOnException ?? true,
    notifyOnCodMismatch: config.courierPreferences?.notifyOnCodMismatch ?? true,
  });

  const [newAreaName, setNewAreaName] = useState('');
  const [newSubareas, setNewSubareas] = useState('');
  const [newAreaCharge, setNewAreaCharge] = useState(80);
  const [calcOpen, setCalcOpen] = useState(false);
  const [calcZone, setCalcZone] = useState<'dhaka' | 'sub' | 'outside'>('dhaka');
  const [calcOrderTotal, setCalcOrderTotal] = useState(1850);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDhakaFee(config.dhakaFee ?? 80);
    setSubDhakaFee(config.subDhakaFee ?? 100);
    setOutsideFee(config.outsideFee ?? 150);
    setStoreName(config.storeName || "ALVINA Women's Collection");
    setStoreAddress(config.storeAddress || 'Mohammadpur, Adabor, Dhaka-1207');
    setWhatsapp(config.whatsapp || '01956591199');
    setRules({
      ...(config.deliveryRules || {}),
      areaConfigs: config.deliveryRules?.areaConfigs?.length ? config.deliveryRules.areaConfigs : INITIAL_DHAKA_AREAS,
    });
    setDirty(false);
  }, [config]);

  const setRule = <K extends keyof typeof rules>(k: K, v: (typeof rules)[K]) => {
    setRules((p) => ({ ...p, [k]: v }));
    setDirty(true);
  };

  const handleSave = async (summary?: string) => {
    setSaving(true);
    try {
      const patch: Partial<SystemConfig> = {
        dhakaFee: Math.max(0, dhakaFee),
        subDhakaFee: Math.max(0, subDhakaFee),
        outsideFee: Math.max(0, outsideFee),
        storeName,
        storeAddress,
        whatsapp,
        deliveryRules: rules,
        courierPreferences: courierPrefs,
      };
      onSaveConfig({ ...config, ...patch }, summary || 'Updated Delivery Charges, Areas, Riders & Return Rules');
      if (deliveryConfig && onSaveDeliveryConfig) {
        onSaveDeliveryConfig({
          ...deliveryConfig,
          insideDhakaCharge: Math.max(0, dhakaFee),
          subDhakaCharge: Math.max(0, subDhakaFee),
          outsideDhakaCharge: Math.max(0, outsideFee),
          freeDeliveryThreshold: Number(rules.minOrderForFreeDelivery ?? 3000),
          memberFreeDeliveryEnabled: Boolean(rules.freeDeliveryEnabled),
          estimatedInsideDhaka: rules.insideDhakaEta || '24-48 Hours',
          estimatedOutsideDhaka: rules.outsideDhakaEta || '3-5 Days',
        });
      }
      try {
        await settingsApiService.saveSettingsSection(patch, 'Delivery Settings', 'settings.delivery.manage', summary);
      } catch {
        // fallback handled
      }
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const areas = rules.areaConfigs || INITIAL_DHAKA_AREAS;
  const activeRiders = deliveryMen.filter((d) => d.status === 'Active').length || 1;
  const calculatedFee =
    rules.freeDeliveryEnabled && calcOrderTotal >= Number(rules.minOrderForFreeDelivery || 3000)
      ? 0
      : calcZone === 'dhaka'
      ? dhakaFee
      : calcZone === 'sub'
      ? subDhakaFee
      : outsideFee;

  const handleExportAreas = () => {
    const csv = ['Area,District,Charge,ETA,Steadfast,Pathao,RedX,Subareas', ...areas.map((a) => `"${a.area}","${a.district}",${a.charge},"${a.eta}",${a.couriers.Steadfast},${a.couriers.Pathao},${a.couriers.RedX},"${a.subareas.join(';')}"`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alvina_delivery_areas.csv';
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('success', 'Exported delivery areas CSV.');
  };

  return (
    <SettingsPanelShell
      title={isBn ? 'ডেলিভারি সেটিংস' : 'Delivery Settings'}
      subtitle={
        isBn
          ? 'ঢাকা, সাব-ঢাকা ও সারাদেশের চার্জ, ৬৪ জেলা কভারেজ, পার্সোনাল রাইডার, রিটার্ন ও কুরিয়ার সেটেলমেন্ট।'
          : 'Configure zone charges (৳80/৳100/৳150), 12+ Dhaka hubs, 64-district coverage, riders & return rules.'
      }
      icon={<Truck className="w-5 h-5" />}
      lang={lang}
      hasUnsavedChanges={dirty}
      isSaving={saving}
      onSave={() => handleSave()}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="delivery"
      headerActions={
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onNavigate?.('courier_services')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold cursor-pointer">
            <ExternalLink className="w-3.5 h-3.5" /> Courier Hub
          </button>
          <button type="button" onClick={() => { setDhakaFee(80); setSubDhakaFee(100); setOutsideFee(150); setDirty(true); }} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold cursor-pointer">
            <RotateCcw className="w-3.5 h-3.5" /> Reset Default
          </button>
        </div>
      }
    >
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              tab === t.id ? 'keep-white bg-[#831843] text-white' : 'text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-alt)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CHARGES */}
      {tab === 'charges' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Inside Dhaka Delivery Charge (৳)</span>
              <input type="number" value={dhakaFee} onChange={(e) => { setDhakaFee(Number(e.target.value)); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-bold" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Dhaka Sub-Area Charge (৳)</span>
              <input type="number" value={subDhakaFee} onChange={(e) => { setSubDhakaFee(Number(e.target.value)); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-bold" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Outside Dhaka Delivery Charge (৳)</span>
              <input type="number" value={outsideFee} onChange={(e) => { setOutsideFee(Number(e.target.value)); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-bold" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Free Delivery Minimum Order (৳)</span>
              <input type="number" value={rules.minOrderForFreeDelivery ?? 3000} onChange={(e) => setRule('minOrderForFreeDelivery', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-bold" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Heavy Product Surcharge (৳)</span>
              <input type="number" value={rules.heavyProductCharge ?? 0} onChange={(e) => setRule('heavyProductCharge', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Charge Calculation Mode</span>
              <select value={rules.chargeCalculationMode || 'flat'} onChange={(e) => setRule('chargeCalculationMode', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="flat">Flat Zone Rate</option>
                <option value="free_above_threshold">Free Above Threshold</option>
                <option value="zone_weight">Zone + Weight Surcharge</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold">Enable Free Delivery Rule Above Minimum Order</span>
              <input type="checkbox" checked={rules.freeDeliveryEnabled !== false} onChange={(e) => setRule('freeDeliveryEnabled', e.target.checked)} />
            </label>
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <span className="font-semibold">Sub-Dhaka Areas (৳{subDhakaFee}): </span>
              <span className="text-[var(--admin-text-muted)]">{(rules.subDhakaAreas || ['Savar', 'Keraniganj', 'Tongi', 'Gazipur', 'Narayanganj']).join(', ')}</span>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCalcOpen(true)} className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <Calculator className="w-3.5 h-3.5" /> Charge Calculator
            </button>
            <button type="button" onClick={() => handleSave('Saved Delivery Charges')} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">
              Save Charges
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: AREAS */}
      {tab === 'areas' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold flex items-center gap-1.5"><MapPin className="w-4 h-4 text-[#831843]" /> Dhaka Metro &amp; All 64 Districts Nationwide</div>
              <div className="text-[var(--admin-text-muted)]">{rules.allowedDistrictsNote || 'All 64 Districts supported nationwide via Steadfast, Pathao & RedX'}</div>
            </div>
            <button type="button" onClick={handleExportAreas} className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] font-semibold inline-flex items-center gap-1 cursor-pointer">
              <Download className="w-3.5 h-3.5" /> Export Areas
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-2">Area / Hub</th>
                  <th className="py-2 px-2">Subareas Included</th>
                  <th className="py-2 px-2">Charge</th>
                  <th className="py-2 px-2">ETA</th>
                  <th className="py-2 px-2">Steadfast / Pathao / RedX</th>
                  <th className="py-2 px-2">Active</th>
                </tr>
              </thead>
              <tbody>
                {areas.map((a, i) => (
                  <tr key={a.id} className="border-b border-[var(--admin-border)]/60">
                    <td className="py-2 pr-2 font-bold">{a.area}<div className="text-[10px] font-normal text-[var(--admin-text-muted)]">{a.district}</div></td>
                    <td className="py-2 px-2 text-[11px] text-[var(--admin-text-muted)]">{a.subareas.join(', ')}</td>
                    <td className="py-2 px-2 font-mono font-bold">৳{a.charge}</td>
                    <td className="py-2 px-2">{a.eta}</td>
                    <td className="py-2 px-2">
                      <div className="flex gap-1.5">
                        {(['Steadfast', 'Pathao', 'RedX'] as const).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => {
                              const next = [...areas];
                              next[i] = { ...a, couriers: { ...a.couriers, [c]: !a.couriers[c] } };
                              setRule('areaConfigs', next);
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                              a.couriers[c] ? 'keep-white bg-[#831843] text-white' : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="checkbox"
                        checked={a.enabled}
                        onChange={(e) => {
                          const next = [...areas];
                          next[i] = { ...a, enabled: e.target.checked };
                          setRule('areaConfigs', next);
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-2 border-t border-[var(--admin-border)]">
            <input value={newAreaName} onChange={(e) => setNewAreaName(e.target.value)} placeholder="Area (e.g. Jatrabari)" className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            <input value={newSubareas} onChange={(e) => setNewSubareas(e.target.value)} placeholder="Subareas comma-separated" className="md:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            <div className="flex gap-2">
              <input type="number" value={newAreaCharge} onChange={(e) => setNewAreaCharge(Number(e.target.value))} className="w-20 px-2 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              <button
                type="button"
                onClick={() => {
                  if (!newAreaName.trim()) return;
                  setRule('areaConfigs', [
                    ...areas,
                    {
                      id: `ar-${Date.now()}`,
                      district: 'Dhaka',
                      area: newAreaName.trim(),
                      subareas: newSubareas.split(',').map((s) => s.trim()).filter(Boolean),
                      charge: newAreaCharge,
                      eta: '24-48 Hours',
                      enabled: true,
                      couriers: { Steadfast: true, Pathao: true, RedX: true },
                    },
                  ]);
                  setNewAreaName('');
                  setNewSubareas('');
                }}
                className="flex-1 keep-white px-3 py-2 rounded-xl bg-[#831843] text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Area
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DELIVERY RULES + DISPATCH */}
      {tab === 'rules' && (
        <div className="space-y-4 text-xs">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
            <div className="font-bold text-sm">Delivery Rules &amp; ETA Timelines</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Inside Dhaka ETA</span>
                <input value={rules.insideDhakaEta || '24-48 Hours'} onChange={(e) => setRule('insideDhakaEta', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Sub-Dhaka ETA</span>
                <input value={rules.subDhakaEta || '2-3 Days'} onChange={(e) => setRule('subDhakaEta', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Outside Dhaka ETA</span>
                <input value={rules.outsideDhakaEta || '3-5 Days'} onChange={(e) => setRule('outsideDhakaEta', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Default Delivery Method</span>
                <select value={rules.defaultDeliveryMethod || 'courier'} onChange={(e) => setRule('defaultDeliveryMethod', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                  <option value="courier">Courier Partner Dispatch</option>
                  <option value="personal">Personal Delivery Rider</option>
                  <option value="showroom_pickup">Showroom Pickup</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Max Delivery Attempts</span>
                <input type="number" min={1} max={10} value={rules.maxDeliveryAttempts ?? 3} onChange={(e) => setRule('maxDeliveryAttempts', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </label>
              <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer self-end">
                <span className="font-semibold">Holiday Delivery Enabled</span>
                <input type="checkbox" checked={Boolean(rules.holidayDelivery)} onChange={(e) => setRule('holidayDelivery', e.target.checked)} />
              </label>
              <label className="space-y-1 md:col-span-2">
                <span className="font-semibold text-[var(--admin-text-muted)]">Default Delivery Instructions</span>
                <input value={rules.deliveryInstructions || ''} onChange={(e) => setRule('deliveryInstructions', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Restrictions / Exclusions</span>
                <input value={rules.deliveryRestrictions || ''} onChange={(e) => setRule('deliveryRestrictions', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </label>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
            <div className="font-bold text-sm">Head Office Dispatch / Sender Details</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Dispatch Store Name</span>
                <input value={storeName} onChange={(e) => { setStoreName(e.target.value); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Sender Address</span>
                <input value={storeAddress} onChange={(e) => { setStoreAddress(e.target.value); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Helpline / WhatsApp</span>
                <input value={whatsapp} onChange={(e) => { setWhatsapp(e.target.value); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PERSONAL DELIVERY */}
      {tab === 'personal' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="flex items-center gap-2 font-bold">
              <UserCheck className="w-4 h-4 text-[#831843]" />
              <span>Active Personal Riders: {activeRiders}</span>
            </div>
            <label className="flex items-center gap-2 font-semibold cursor-pointer">
              <input type="checkbox" checked={rules.personalDeliveryEnabled !== false} onChange={(e) => setRule('personalDeliveryEnabled', e.target.checked)} />
              <span>Enable Personal Delivery</span>
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Personal Delivery Service Name</span>
              <input value={rules.personalServiceName || 'ALVINA Express Rider'} onChange={(e) => setRule('personalServiceName', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Delivery Area</span>
              <input value={rules.personalArea || ''} onChange={(e) => setRule('personalArea', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Rider Delivery Charge (৳)</span>
              <input type="number" value={rules.personalCharge ?? 80} onChange={(e) => setRule('personalCharge', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Delivery Schedule</span>
              <input value={rules.personalSchedule || 'Daily 10:00 AM - 08:00 PM'} onChange={(e) => setRule('personalSchedule', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Estimated Delivery Time</span>
              <input value={rules.personalEta || 'Same Day / 6-12 Hours'} onChange={(e) => setRule('personalEta', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Personal Delivery Status</span>
              <select value={rules.personalStatus || 'Active'} onChange={(e) => setRule('personalStatus', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="Active">Active</option>
                <option value="Paused">Paused</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {/* TAB 5: RETURNS & EXCHANGE + COURIER SETTLEMENTS */}
      {tab === 'returns' && (
        <div className="space-y-4 text-xs">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
            <div className="font-bold text-sm flex items-center gap-2"><Undo2 className="w-4 h-4 text-[#831843]" /> Returns &amp; Exchange Delivery Policies</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Return &amp; Exchange Eligibility (Days)</span>
                <input type="number" min={1} value={rules.returnEligibilityDays ?? 7} onChange={(e) => setRule('returnEligibilityDays', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Exchange Delivery Charge (৳)</span>
                <input type="number" min={0} value={rules.exchangeDeliveryCharge ?? 80} onChange={(e) => setRule('exchangeDeliveryCharge', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Replacement Price Rules</span>
                <select value={rules.replacementPriceRule || 'equal_or_higher'} onChange={(e) => setRule('replacementPriceRule', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                  <option value="equal_or_higher">Replacement Must Be Equal or Higher Value</option>
                  <option value="exact_value">Exact Price Exchange Only</option>
                  <option value="any_price">Allow Any Value Adjustment</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Return Charge Rule</span>
                <select value={courierPrefs.returnChargeRule} onChange={(e) => { setCourierPrefs((p) => ({ ...p, returnChargeRule: e.target.value as any })); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                  <option value="flat">Flat Fee (৳)</option>
                  <option value="percent">Percentage (%)</option>
                  <option value="free">Free Return</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Default Return Charge (৳)</span>
                <input type="number" min={0} value={courierPrefs.defaultReturnCharge} onChange={(e) => { setCourierPrefs((p) => ({ ...p, defaultReturnCharge: Number(e.target.value) })); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Tracking Sync Interval (Min)</span>
                <input type="number" min={5} value={courierPrefs.trackingSyncIntervalMin} onChange={(e) => { setCourierPrefs((p) => ({ ...p, trackingSyncIntervalMin: Number(e.target.value) })); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                ['autoSyncTracking', 'Auto-sync Courier Tracking'],
                ['notifyOnException', 'Notify on Delivery Exceptions'],
                ['notifyOnCodMismatch', 'Notify on COD Mismatch'],
              ].map(([k, lbl]) => (
                <label key={k} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                  <span className="font-semibold">{lbl}</span>
                  <input type="checkbox" checked={Boolean((courierPrefs as any)[k])} onChange={(e) => { setCourierPrefs((p) => ({ ...p, [k]: e.target.checked })); setDirty(true); }} />
                </label>
              ))}
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
            <div className="font-bold text-sm">Courier Partner Charges &amp; COD Settlement Timing</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(rules.courierSettlementRules || [
                { courier: 'Steadfast', baseCharge: 80, codSettlementDays: 'Next Working Day (24-48h)', settlementCycle: 'Daily Auto Payout' },
                { courier: 'Pathao', baseCharge: 80, codSettlementDays: '2-3 Working Days', settlementCycle: '3x Weekly Settlement' },
                { courier: 'RedX', baseCharge: 80, codSettlementDays: '2-3 Working Days', settlementCycle: 'Bi-Weekly Bank Settlement' },
              ]).map((c, idx) => (
                <div key={c.courier} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                  <div className="font-bold">{c.courier}</div>
                  <label className="block space-y-1">
                    <span className="text-[10px] text-[var(--admin-text-muted)]">Base Charge (৳)</span>
                    <input
                      type="number"
                      value={c.baseCharge}
                      onChange={(e) => {
                        const list = [...(rules.courierSettlementRules || [])];
                        list[idx] = { ...c, baseCharge: Number(e.target.value) };
                        setRule('courierSettlementRules', list as any);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10px] text-[var(--admin-text-muted)]">COD Payout Arrival</span>
                    <input
                      value={c.codSettlementDays}
                      onChange={(e) => {
                        const list = [...(rules.courierSettlementRules || [])];
                        list[idx] = { ...c, codSettlementDays: e.target.value };
                        setRule('courierSettlementRules', list as any);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                    />
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Delivery Charge Calculator Modal */}
      {calcOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <div className="font-bold text-sm">Delivery Charge Calculator</div>
              <button type="button" onClick={() => setCalcOpen(false)} className="p-1 rounded-lg hover:bg-[var(--admin-surface-alt)] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <label className="block space-y-1">
              <span className="font-semibold">Delivery Zone</span>
              <select value={calcZone} onChange={(e) => setCalcZone(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <option value="dhaka">Inside Dhaka (৳{dhakaFee})</option>
                <option value="sub">Sub-Dhaka (৳{subDhakaFee})</option>
                <option value="outside">Outside Dhaka (৳{outsideFee})</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">Order Subtotal (৳)</span>
              <input type="number" value={calcOrderTotal} onChange={(e) => setCalcOrderTotal(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
              <span className="font-semibold">Calculated Delivery Charge</span>
              <span className="font-mono font-bold text-base text-[#831843]">{calculatedFee === 0 ? 'FREE (৳0)' : `৳${calculatedFee}`}</span>
            </div>
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};
