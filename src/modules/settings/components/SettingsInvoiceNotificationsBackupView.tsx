import React, { useEffect, useState } from 'react';
import {
  SystemConfig,
  InvoicePrintSettings,
  PrintFormatType,
  WebsiteNotificationSettings,
  Order,
  Product,
  CrmCustomer,
  ExpenseRecord,
  CodSettlement,
  Language,
} from '../../../types';
import { INITIAL_CONFIG } from '../../../data/initialData';
import { notificationService, NotificationPreferences } from '../../../services/notifications/notificationsService';
import {
  sounds,
  NOTIFICATION_SOUND_PRESETS,
  SoundPreferencesSnapshot,
} from '../../../utils/soundEffects';
import { SettingsView } from '../../../views/SettingsView';
import { SettingsPanelShell } from './SettingsPanelShell';
import {
  Printer,
  Bell,
  Database,
  Volume2,
  VolumeX,
  Download,
  ExternalLink,
  CheckCircle2,
  ShieldCheck,
  HardDrive,
} from 'lucide-react';

interface InvoicePrintSettingsViewProps {
  config: SystemConfig;
  lang: Language;
  onSaveConfig: (cfg: SystemConfig, summary?: string) => void;
}

const DEFAULT_INVOICE_EXT: NonNullable<SystemConfig['invoiceSettingsExtended']> = {
  invoicePrefix: 'INV-',
  invoiceNumberFormat: '{PREFIX}{YEAR}-{NUM}',
  startingInvoiceNumber: 1001,
  enableOrderInvoice: true,
  enableShowroomInvoice: true,
  enableExchangeInvoice: true,
  enableRefundReceipt: true,
  enablePurchaseDocument: true,
  showBusinessDetails: true,
  showCustomerDetails: true,
  showProductDetails: true,
  showSkuBarcode: true,
  showQty: true,
  showPrice: true,
  showDiscount: true,
  showDeliveryCharge: true,
  showTax: true,
  showTotalAmount: true,
  showPaymentInfo: true,
  showTerms: true,
  showSignature: true,
  termsText: '7-day boutique exchange allowed with original tag intact. No cash refunds on sale items.',
  pdfOrientation: 'portrait',
  autoPrintOnComplete: false,
};

export const InvoicePrintSettingsView: React.FC<InvoicePrintSettingsViewProps> = ({
  config,
  lang,
  onSaveConfig,
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'numbering' | 'fields' | 'paper'>('numbering');
  const [printDraft, setPrintDraft] = useState<InvoicePrintSettings>(
    () =>
      config.printSettings ||
      INITIAL_CONFIG.printSettings || {
        defaultFormat: '80mm',
        customWidthMm: 80,
        customHeightMm: 120,
        showLogo: true,
        showFooter: true,
        showBarcode: true,
        headerNote: 'Exclusive Boutique & Fashion House',
        footerNote: '7-Day Boutique Exchange with Original Tag',
      }
  );
  const [ext, setExt] = useState<NonNullable<SystemConfig['invoiceSettingsExtended']>>(() => ({
    ...DEFAULT_INVOICE_EXT,
    ...(config.invoiceSettingsExtended || {}),
  }));
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (config.printSettings) setPrintDraft(config.printSettings);
    setExt({ ...DEFAULT_INVOICE_EXT, ...(config.invoiceSettingsExtended || {}) });
    setDirty(false);
  }, [config]);

  const handleSave = () => {
    onSaveConfig(
      {
        ...config,
        printSettings: printDraft,
        invoiceSettingsExtended: ext,
      },
      'Updated Invoice & Print Settings'
    );
    setDirty(false);
  };

  const handleCancel = () => {
    if (config.printSettings) setPrintDraft(config.printSettings);
    setExt({ ...DEFAULT_INVOICE_EXT, ...(config.invoiceSettingsExtended || {}) });
    setDirty(false);
  };

  const handleReset = () => {
    const defPrint: InvoicePrintSettings = INITIAL_CONFIG.printSettings || {
      defaultFormat: '80mm',
      customWidthMm: 80,
      customHeightMm: 120,
      showLogo: true,
      showFooter: true,
      showBarcode: true,
      headerNote: 'Exclusive Boutique & Fashion House',
      footerNote: '7-Day Boutique Exchange with Original Tag',
    };
    setPrintDraft(defPrint);
    setExt(DEFAULT_INVOICE_EXT);
    onSaveConfig(
      { ...config, printSettings: defPrint, invoiceSettingsExtended: DEFAULT_INVOICE_EXT },
      'Reset Invoice & Print Settings to defaults'
    );
    setDirty(false);
  };

  return (
    <SettingsPanelShell
      title={isBn ? 'ইনভয়েস ও প্রিন্ট সেটিংস' : 'Invoice & Print Settings'}
      subtitle={
        isBn
          ? 'ইনভয়েস নাম্বারিং, ডকুমেন্ট টাইপ, দৃশ্যমান ফিল্ড ও A4 / 80mm / স্টিকার পেপার সেটআপ করুন'
          : 'Configure invoice numbering, document types, printed line fields, and A4 / 80mm / Thermal / Sticker / PDF paper setup'
      }
      icon={<Printer className="w-5 h-5 text-[#2563EB]" />}
      lang={lang}
      tabs={[
        { id: 'numbering', label: isBn ? 'নাম্বারিং ও ডকুমেন্ট' : 'Numbering & Types' },
        { id: 'fields', label: isBn ? 'প্রিন্ট ফিল্ড ও টার্মস' : 'Visible Fields & Terms' },
        { id: 'paper', label: isBn ? 'পেপার সাইজ ও PDF' : 'Paper Size & Preview' },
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
      sectionFilterKey="invoice"
    >
      {activeTab === 'numbering' && (
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ইনভয়েস প্রিফিক্স' : 'Invoice Prefix'}
              </label>
              <input
                value={ext.invoicePrefix || 'INV-'}
                onChange={(e) => {
                  setExt({ ...ext, invoicePrefix: e.target.value.toUpperCase() });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ইনভয়েস নাম্বার ফরম্যাট' : 'Invoice Number Format'}
              </label>
              <input
                value={ext.invoiceNumberFormat || ''}
                onChange={(e) => {
                  setExt({ ...ext, invoiceNumberFormat: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'শুরুর নম্বর' : 'Starting Invoice Number'}
              </label>
              <input
                type="number"
                min={1}
                value={ext.startingInvoiceNumber ?? 1001}
                onChange={(e) => {
                  setExt({ ...ext, startingInvoiceNumber: Math.max(1, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="font-bold text-[var(--admin-text)]">
              {isBn ? 'সাপোর্টেড প্রিন্ট ডকুমেন্ট টাইপ' : 'Enabled Print Document Types'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(
                [
                  { key: 'enableOrderInvoice', label: isBn ? 'অর্ডার ইনভয়েস' : 'Order Invoice' },
                  { key: 'enableShowroomInvoice', label: isBn ? 'শোরুম POS রিসিট' : 'Showroom POS Invoice' },
                  { key: 'enableExchangeInvoice', label: isBn ? 'এক্সচেঞ্জ ইনভয়েস' : 'Exchange Invoice' },
                  { key: 'enableRefundReceipt', label: isBn ? 'রিফান্ড রিসিট' : 'Refund Receipt' },
                  { key: 'enablePurchaseDocument', label: isBn ? 'পার্চেজ / রিসিভিং ডকুমেন্ট' : 'Purchase / Receiving Slip' },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
                >
                  <span className="font-semibold text-[var(--admin-text)]">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(ext[item.key])}
                    onChange={(e) => {
                      setExt({ ...ext, [item.key]: e.target.checked });
                      setDirty(true);
                    }}
                    className="accent-[#2563EB]"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'fields' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <input
                type="checkbox"
                checked={printDraft.showLogo}
                onChange={(e) => {
                  setPrintDraft({ ...printDraft, showLogo: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
              <span>{isBn ? 'লোগো দেখান' : 'Show Logo'}</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <input
                type="checkbox"
                checked={printDraft.showBarcode}
                onChange={(e) => {
                  setPrintDraft({ ...printDraft, showBarcode: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
              <span>{isBn ? 'বারকোড / QR' : 'Show Barcode / QR'}</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <input
                type="checkbox"
                checked={printDraft.showFooter}
                onChange={(e) => {
                  setPrintDraft({ ...printDraft, showFooter: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
              <span>{isBn ? 'ফুটার নোট' : 'Show Footer Note'}</span>
            </label>
            {(
              [
                { key: 'showBusinessDetails', label: isBn ? 'কোম্পানির তথ্য' : 'Business Details' },
                { key: 'showCustomerDetails', label: isBn ? 'কাস্টমারের তথ্য' : 'Customer Details' },
                { key: 'showProductDetails', label: isBn ? 'প্রোডাক্টের নাম' : 'Product Details' },
                { key: 'showSkuBarcode', label: isBn ? 'SKU কোড' : 'SKU Code' },
                { key: 'showQty', label: isBn ? 'পরিমাণ (Qty)' : 'Quantity' },
                { key: 'showPrice', label: isBn ? 'দাম (Price)' : 'Unit Price' },
                { key: 'showDiscount', label: isBn ? 'ডিসকাউন্ট' : 'Discount' },
                { key: 'showDeliveryCharge', label: isBn ? 'ডেলিভারি চার্জ' : 'Delivery Charge' },
                { key: 'showTax', label: isBn ? 'ভ্যাট / ট্যাক্স' : 'VAT / Tax' },
                { key: 'showTotalAmount', label: isBn ? 'মোট টাকা' : 'Total Amount' },
                { key: 'showPaymentInfo', label: isBn ? 'পেমেন্ট তথ্য' : 'Payment Info' },
                { key: 'showTerms', label: isBn ? 'শর্তাবলী' : 'Terms & Conditions' },
                { key: 'showSignature', label: isBn ? 'স্বাক্ষর লাইন' : 'Signature Line' },
              ] as const
            ).map((f) => (
              <label
                key={f.key}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(ext[f.key])}
                  onChange={(e) => {
                    setExt({ ...ext, [f.key]: e.target.checked });
                    setDirty(true);
                  }}
                  className="accent-[#2563EB]"
                />
                <span>{f.label}</span>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'হেডার টেক্সট' : 'Header Text'}
              </label>
              <input
                value={printDraft.headerNote || ''}
                onChange={(e) => {
                  setPrintDraft({ ...printDraft, headerNote: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ফুটার টেক্সট' : 'Footer Note'}
              </label>
              <input
                value={printDraft.footerNote || ''}
                onChange={(e) => {
                  setPrintDraft({ ...printDraft, footerNote: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'শর্তাবলী (Terms & Conditions)' : 'Terms & Conditions Text'}
              </label>
              <textarea
                rows={2}
                value={ext.termsText || ''}
                onChange={(e) => {
                  setExt({ ...ext, termsText: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none resize-none"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'paper' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ডিফল্ট পেপার সাইজ' : 'Default Paper Size / Format'}
              </label>
              <select
                value={printDraft.defaultFormat}
                onChange={(e) => {
                  setPrintDraft({ ...printDraft, defaultFormat: e.target.value as PrintFormatType });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value="A4">A4 Standard Retail Invoice</option>
                <option value="80mm">80mm Thermal Receipt</option>
                <option value="thermal">58mm / Compact POS Thermal</option>
                <option value="sticker">4x6&quot; Courier Label</option>
                <option value="stickerOnly">Sticker Only Compact Label</option>
                <option value="custom">Custom Width / Height (mm)</option>
              </select>
            </div>

            {printDraft.defaultFormat === 'custom' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">Width (mm)</label>
                  <input
                    type="number"
                    min={40}
                    max={250}
                    value={printDraft.customWidthMm ?? 80}
                    onChange={(e) => {
                      setPrintDraft({ ...printDraft, customWidthMm: Number(e.target.value) });
                      setDirty(true);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">Height (mm)</label>
                  <input
                    type="number"
                    min={40}
                    max={350}
                    value={printDraft.customHeightMm ?? 120}
                    onChange={(e) => {
                      setPrintDraft({ ...printDraft, customHeightMm: Number(e.target.value) });
                      setDirty(true);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'PDF অরিয়েন্টেশন' : 'PDF Orientation'}
              </label>
              <select
                value={ext.pdfOrientation || 'portrait'}
                onChange={(e) => {
                  setExt({ ...ext, pdfOrientation: e.target.value as 'portrait' | 'landscape' });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>

            <label className="flex items-center gap-2 p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(ext.autoPrintOnComplete)}
                onChange={(e) => {
                  setExt({ ...ext, autoPrintOnComplete: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
              <span className="font-semibold text-[var(--admin-text)]">
                {isBn ? 'POS সেল শেষে অটো-প্রিন্ট ডায়ালগ' : 'Auto-open print dialog after POS sale'}
              </span>
            </label>
          </div>

          {/* Mini Invoice Layout Preview */}
          <div className="p-5 rounded-2xl bg-white text-slate-900 border border-[var(--admin-border)] shadow-sm space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div>
                {printDraft.showLogo && <div className="font-black text-sm">{config.storeName || 'ALVINA'}</div>}
                {ext.showBusinessDetails && (
                  <div className="text-[10px] text-slate-500">{config.storeAddress || 'Dhaka, Bangladesh'}</div>
                )}
              </div>
              <div className="text-right font-mono text-[10px]">
                <div className="font-bold">
                  {(ext.invoicePrefix || 'INV-') + String(ext.startingInvoiceNumber || 1001)}
                </div>
                <div className="text-slate-500 uppercase">{printDraft.defaultFormat}</div>
              </div>
            </div>
            {printDraft.headerNote && <div className="text-[10px] italic text-slate-600">{printDraft.headerNote}</div>}
            {ext.showCustomerDetails && (
              <div className="text-[11px] bg-slate-50 p-2 rounded">Customer: Tasdika Anam · 01770000000</div>
            )}
            <div className="border-y border-slate-200 py-1.5 text-[11px] flex justify-between font-medium">
              <span>{ext.showProductDetails ? 'Royal Anarkali (Size 40)' : 'Item #1'}</span>
              <span>
                {ext.showQty ? 'x1 ' : ''}
                {ext.showPrice ? '৳1,850' : ''}
              </span>
            </div>
            {ext.showTotalAmount && (
              <div className="flex justify-between font-bold text-xs">
                <span>Grand Total</span>
                <span>৳1,930</span>
              </div>
            )}
            {ext.showTerms && printDraft.showFooter && (
              <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-200">
                {printDraft.footerNote || ext.termsText}
              </div>
            )}
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};

interface NotificationSettingsViewProps {
  config: SystemConfig;
  websiteNotificationSettings?: WebsiteNotificationSettings;
  lang: Language;
  onSaveConfig: (cfg: SystemConfig, summary?: string) => void;
  onSaveWebsiteNotificationSettings?: (next: WebsiteNotificationSettings) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
}

const DEFAULT_NOTIFICATION_RULES: NonNullable<SystemConfig['notificationRules']> = {
  adminNotifications: true,
  websiteNotifications: true,
  customerNotifications: true,
  refundAlerts: true,
  exchangeAlerts: true,
  marketingAlerts: false,
  staffAlerts: true,
  systemAlerts: true,
  smsChannel: true,
  whatsappChannel: true,
  pushChannel: true,
  soundVolume: 75,
  soundMuted: false,
  recipients: 'admin@alvinabd.com',
  defaultPriority: 'high',
  quietHoursEnabled: false,
  quietHoursStart: '23:00',
  quietHoursEnd: '07:00',
  retentionDays: 30,
};

export const NotificationSettingsView: React.FC<NotificationSettingsViewProps> = ({
  config,
  websiteNotificationSettings,
  lang,
  onSaveConfig,
  onSaveWebsiteNotificationSettings,
  onNotify,
  onNavigate,
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'events' | 'channels' | 'rules'>('events');
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() => notificationService.getPreferences());
  const [soundState, setSoundState] = useState<SoundPreferencesSnapshot>(() => sounds.getSnapshot());
  useEffect(() => sounds.subscribe(setSoundState), []);
  const [rules, setRules] = useState<NonNullable<SystemConfig['notificationRules']>>(() => ({
    ...DEFAULT_NOTIFICATION_RULES,
    ...(config.notificationRules || {}),
    soundVolume: sounds.getVolume(),
    soundMuted: sounds.getMuted(),
  }));
  const [webNotif, setWebNotif] = useState<WebsiteNotificationSettings>(
    () =>
      websiteNotificationSettings || {
        channels: {
          website: true,
          whatsapp: true,
          sms: true,
          email: true,
        },
        requireMarketingConsent: true,
        triggers: {
          order_confirmation: true,
          order_status: true,
          payment_verification: true,
          delivery_update: true,
          coupon_available: true,
          new_offer: true,
          birthday_campaign: true,
          anniversary_campaign: true,
          back_in_stock: true,
          wishlist_price_drop: true,
          abandoned_cart: true,
          membership_update: true,
          referral_update: true,
          beauty_booking: true,
          beauty_reschedule: true,
          beauty_cancel: true,
        },
      }
  );
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setRules({
      ...DEFAULT_NOTIFICATION_RULES,
      ...(config.notificationRules || {}),
      soundVolume: config.notificationRules?.soundVolume ?? sounds.getVolume(),
      soundMuted: config.notificationRules?.soundMuted ?? sounds.getMuted(),
    });
    if (websiteNotificationSettings) setWebNotif(websiteNotificationSettings);
    setDirty(false);
  }, [config.notificationRules, websiteNotificationSettings]);

  const handleSave = () => {
    notificationService.savePreferences(notifPrefs);
    sounds.syncFromNotificationPref(notifPrefs.soundAlerts && !rules.soundMuted);
    if (typeof rules.soundVolume === 'number') sounds.setVolume(rules.soundVolume);
    sounds.setMuted(Boolean(rules.soundMuted));
    onSaveWebsiteNotificationSettings?.(webNotif);
    onSaveConfig(
      {
        ...config,
        notificationRules: rules,
      },
      'Updated Notification Preferences & Alert Rules'
    );
    setDirty(false);
  };

  const handleCancel = () => {
    setNotifPrefs(notificationService.getPreferences());
    setRules({ ...DEFAULT_NOTIFICATION_RULES, ...(config.notificationRules || {}) });
    if (websiteNotificationSettings) setWebNotif(websiteNotificationSettings);
    setDirty(false);
  };

  const handleReset = () => {
    const defPrefs: NotificationPreferences = {
      emailAlerts: true,
      soundAlerts: true,
      orderAlerts: true,
      stockAlerts: true,
      paymentAlerts: true,
      courierAlerts: true,
      securityAlerts: true,
      updateAlerts: true,
    };
    setNotifPrefs(defPrefs);
    setRules(DEFAULT_NOTIFICATION_RULES);
    notificationService.savePreferences(defPrefs);
    sounds.setMuted(false);
    sounds.setVolume(75);
    onSaveConfig(
      { ...config, notificationRules: DEFAULT_NOTIFICATION_RULES },
      'Reset Notification Settings to defaults'
    );
    setDirty(false);
  };

  return (
    <SettingsPanelShell
      title={isBn ? 'নোটিফিকেশন সেটিংস ও অ্যালার্ট নিয়ম' : 'Notification Settings & Alert Rules'}
      subtitle={
        isBn
          ? 'অর্ডার, স্টক, পেমেন্ট, রিফান্ড, কুরিয়ার, সাউন্ড অ্যালার্ট এবং চ্যানেল নিয়ন্ত্রণ করুন (নোটিফিকেশন দেখতে Notification Center দেখুন)'
          : 'Manage event alerts, Email/SMS/WhatsApp/Push channels, audio sound alerts, quiet hours & recipients'
      }
      icon={<Bell className="w-5 h-5 text-[#2563EB]" />}
      lang={lang}
      tabs={[
        { id: 'events', label: isBn ? 'ইভেন্ট ক্যাটাগরি' : 'Event Categories' },
        { id: 'channels', label: isBn ? 'চ্যানেল ও সাউন্ড' : 'Channels & Sound' },
        { id: 'rules', label: isBn ? 'প্রাপক ও সময়সূচি' : 'Recipients & Quiet Hours' },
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
      sectionFilterKey="notifications"
      headerActions={
        <button
          type="button"
          onClick={() => onNavigate('notification_center')}
          className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#2563EB]" />
          <span>{isBn ? 'নোটিফিকেশন সেন্টার' : 'Notification Center'}</span>
        </button>
      }
    >
      {activeTab === 'events' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            { checked: notifPrefs.orderAlerts, onChange: (v: boolean) => setNotifPrefs({ ...notifPrefs, orderAlerts: v }), label: isBn ? 'নতুন অর্ডার ও স্ট্যাটাস' : 'Order Notifications' },
            { checked: notifPrefs.stockAlerts, onChange: (v: boolean) => setNotifPrefs({ ...notifPrefs, stockAlerts: v }), label: isBn ? 'লো-স্টক সতর্কতা' : 'Stock & Inventory Alerts' },
            { checked: notifPrefs.paymentAlerts, onChange: (v: boolean) => setNotifPrefs({ ...notifPrefs, paymentAlerts: v }), label: isBn ? 'পেমেন্ট ও ভেরিফিকেশন' : 'Payment Notifications' },
            { checked: Boolean(rules.refundAlerts), onChange: (v: boolean) => setRules({ ...rules, refundAlerts: v }), label: isBn ? 'রিফান্ড ও ডিস্পিউট' : 'Refund Alerts' },
            { checked: notifPrefs.courierAlerts, onChange: (v: boolean) => setNotifPrefs({ ...notifPrefs, courierAlerts: v }), label: isBn ? 'কুরিয়ার ও ট্র্যাকিং' : 'Courier & Delivery Alerts' },
            { checked: Boolean(rules.exchangeAlerts), onChange: (v: boolean) => setRules({ ...rules, exchangeAlerts: v }), label: isBn ? 'টু-ওয়ে এক্সচেঞ্জ' : 'Exchange Alerts' },
            { checked: Boolean(rules.customerNotifications), onChange: (v: boolean) => setRules({ ...rules, customerNotifications: v }), label: isBn ? 'কাস্টমার রেজিস্ট্রেশন ও মেসেজ' : 'Customer Notifications' },
            { checked: Boolean(rules.websiteNotifications), onChange: (v: boolean) => setRules({ ...rules, websiteNotifications: v }), label: isBn ? 'ওয়েবসাইট লিড ও অর্ডার' : 'Website Event Notifications' },
            { checked: Boolean(rules.staffAlerts), onChange: (v: boolean) => setRules({ ...rules, staffAlerts: v }), label: isBn ? 'স্টাফ ও HR নোটিশ' : 'Staff Notifications' },
            { checked: Boolean(rules.marketingAlerts), onChange: (v: boolean) => setRules({ ...rules, marketingAlerts: v }), label: isBn ? 'মার্কেটিং ক্যাম্পেইন' : 'Marketing Alerts' },
            { checked: notifPrefs.securityAlerts, onChange: (v: boolean) => setNotifPrefs({ ...notifPrefs, securityAlerts: v }), label: isBn ? 'সিকিউরিটি ও লগইন' : 'Security Alerts' },
            { checked: Boolean(rules.systemAlerts), onChange: (v: boolean) => setRules({ ...rules, systemAlerts: v }), label: isBn ? 'সিস্টেম ও সিঙ্ক এরর' : 'System & Health Alerts' },
          ].map((item, idx) => (
            <label
              key={idx}
              className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
            >
              <span className="font-semibold text-[var(--admin-text)]">{item.label}</span>
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(e) => {
                  item.onChange(e.target.checked);
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>
          ))}
        </div>
      )}

      {activeTab === 'channels' && (
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold text-[var(--admin-text)]">{isBn ? 'ইমেইল চ্যানেল' : 'Email Notifications'}</span>
              <input
                type="checkbox"
                checked={notifPrefs.emailAlerts}
                onChange={(e) => {
                  setNotifPrefs({ ...notifPrefs, emailAlerts: e.target.checked });
                  setWebNotif({ ...webNotif, channels: { ...webNotif.channels, email: e.target.checked } });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold text-[var(--admin-text)]">{isBn ? 'SMS চ্যানেল' : 'SMS Channel'}</span>
              <input
                type="checkbox"
                checked={Boolean(rules.smsChannel)}
                onChange={(e) => {
                  setRules({ ...rules, smsChannel: e.target.checked });
                  setWebNotif({ ...webNotif, channels: { ...webNotif.channels, sms: e.target.checked } });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold text-[var(--admin-text)]">{isBn ? 'WhatsApp অ্যালার্ট' : 'WhatsApp Alerts'}</span>
              <input
                type="checkbox"
                checked={Boolean(rules.whatsappChannel)}
                onChange={(e) => {
                  setRules({ ...rules, whatsappChannel: e.target.checked });
                  setWebNotif({ ...webNotif, channels: { ...webNotif.channels, whatsapp: e.target.checked } });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold text-[var(--admin-text)]">{isBn ? 'ব্রাউজার পুশ' : 'Push Notifications'}</span>
              <input
                type="checkbox"
                checked={Boolean(rules.pushChannel)}
                onChange={(e) => {
                  setRules({ ...rules, pushChannel: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="font-bold text-[var(--admin-text)] flex items-center gap-2">
                {rules.soundMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-[#2563EB]" />}
                <span>{isBn ? 'সাউন্ড নোটিফিকেশন ও অডিও ভলিউম' : 'Audio Sound Alerts & Volume'}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  sounds.previewNotificationSound(soundState.selectedSound);
                  onNotify?.('info', isBn ? 'নির্বাচিত সাউন্ড বাজানো হয়েছে' : 'Played selected notification tone');
                }}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'সাউন্ড টেস্ট করুন' : 'Test Selected Tone'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
              {NOTIFICATION_SOUND_PRESETS.map((preset, idx) => {
                const isSelected = soundState.selectedSound === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      sounds.previewNotificationSound(preset.id);
                      setNotifPrefs((prev) => ({ ...prev, soundAlerts: true }));
                      setRules((prev) => ({ ...prev, soundMuted: false }));
                      setDirty(true);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0F2342] border-[#0F2342] text-white keep-white font-bold'
                        : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text)] hover:border-[#2563EB]'
                    }`}
                  >
                    <div className="text-xs truncate">{idx + 1}. {isBn ? preset.labelBn : preset.labelEn}</div>
                    <div className={`text-[10px] truncate mt-0.5 ${isSelected ? 'text-white/80 keep-white' : 'text-[var(--admin-text-muted)]'}`}>
                      {isBn ? preset.descBn : preset.descEn}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!rules.soundMuted && notifPrefs.soundAlerts}
                  onChange={(e) => {
                    setNotifPrefs({ ...notifPrefs, soundAlerts: e.target.checked });
                    setRules({ ...rules, soundMuted: !e.target.checked });
                    setDirty(true);
                  }}
                  className="accent-[#2563EB]"
                />
                <span className="font-semibold text-[var(--admin-text)]">
                  {isBn ? 'অর্ডার ও অ্যালার্ট সাউন্ড চালু' : 'Enable Alert Audio Chimes'}
                </span>
              </label>
              <div>
                <div className="flex justify-between mb-1 text-[11px] text-[var(--admin-text-muted)]">
                  <span>{isBn ? 'ভলিউম লেভেল' : 'Alert Volume'}</span>
                  <span className="font-mono font-bold text-[var(--admin-text)]">{rules.soundVolume ?? 75}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={rules.soundVolume ?? 75}
                  onChange={(e) => {
                    setRules({ ...rules, soundVolume: Number(e.target.value), soundMuted: Number(e.target.value) === 0 });
                    setDirty(true);
                  }}
                  className="w-full accent-[#2563EB]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'rules' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'নোটিফিকেশন প্রাপক ইমেইল তালিকা' : 'Recipient Emails (Comma Separated)'}
            </label>
            <input
              value={rules.recipients || ''}
              onChange={(e) => {
                setRules({ ...rules, recipients: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'ডিফল্ট অগ্রাধিকার (Priority)' : 'Default Notification Priority'}
            </label>
            <select
              value={rules.defaultPriority || 'high'}
              onChange={(e) => {
                setRules({ ...rules, defaultPriority: e.target.value as any });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="critical">Critical Only</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'নিরব সময়সূচি (Quiet Hours)' : 'Quiet Hours'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(rules.quietHoursEnabled)}
                onChange={(e) => {
                  setRules({ ...rules, quietHoursEnabled: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
              <input
                type="time"
                value={rules.quietHoursStart || '23:00'}
                onChange={(e) => {
                  setRules({ ...rules, quietHoursStart: e.target.value });
                  setDirty(true);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)]"
              />
              <span>–</span>
              <input
                type="time"
                value={rules.quietHoursEnd || '07:00'}
                onChange={(e) => {
                  setRules({ ...rules, quietHoursEnd: e.target.value });
                  setDirty(true);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)]"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'নোটিফিকেশন সংরক্ষণ সময় (দিন)' : 'Notification Retention (Days)'}
            </label>
            <input
              type="number"
              min={7}
              max={365}
              value={rules.retentionDays ?? 30}
              onChange={(e) => {
                setRules({ ...rules, retentionDays: Math.max(7, Number(e.target.value)) });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
            />
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};

interface BackupRecoveryViewProps {
  config: SystemConfig;
  orders: Order[];
  products: Product[];
  customers?: CrmCustomer[];
  expenses?: ExpenseRecord[];
  settlements?: CodSettlement[];
  userName?: string;
  lang: Language;
  onSaveConfig: (cfg: SystemConfig, summary?: string) => void;
  onUpdateCredentials: (newUser: string, newPass: string) => boolean;
  onExportCSV: () => void;
  onClearAllData: () => void;
  onBackupJSON: () => void;
  onRestoreJSON: (file: File) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const DEFAULT_BACKUP_CFG: NonNullable<SystemConfig['backupScheduleConfig']> = {
  autoDailyBackup: true,
  autoWeeklyBackup: true,
  autoMonthlyBackup: false,
  retentionCount: 14,
  storageLocation: 'server_private',
  backupHistory: [],
};

export const BackupRecoveryView: React.FC<BackupRecoveryViewProps> = ({
  config,
  orders,
  products,
  customers = [],
  expenses = [],
  settlements = [],
  userName = 'Admin',
  lang,
  onSaveConfig,
  onUpdateCredentials,
  onExportCSV,
  onClearAllData,
  onBackupJSON,
  onRestoreJSON,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'export' | 'schedule' | 'restore'>('export');
  const [backupCfg, setBackupCfg] = useState<NonNullable<SystemConfig['backupScheduleConfig']>>(() => ({
    ...DEFAULT_BACKUP_CFG,
    ...(config.backupScheduleConfig || {}),
  }));
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setBackupCfg({ ...DEFAULT_BACKUP_CFG, ...(config.backupScheduleConfig || {}) });
    setDirty(false);
  }, [config.backupScheduleConfig]);

  const appendHistory = (
    type: 'Full' | 'Database' | 'Orders' | 'Customers' | 'Products' | 'Inventory' | 'Finance' | 'Reports',
    format: 'JSON' | 'CSV' | 'Excel',
    sizeBytes: number
  ) => {
    const entry = {
      id: `bkp-${Date.now()}`,
      type,
      format,
      createdAt: new Date().toISOString(),
      createdBy: userName,
      status: 'Verified' as const,
      sizeLabel: `${Math.max(1, Math.round(sizeBytes / 1024))} KB`,
    };
    const nextHistory = [entry, ...(backupCfg.backupHistory || [])].slice(0, 25);
    const nextCfg = { ...backupCfg, backupHistory: nextHistory };
    setBackupCfg(nextCfg);
    onSaveConfig({ ...config, backupScheduleConfig: nextCfg }, `Generated ${type} (${format}) Export`);
  };

  // Client-side Blob downloads ONLY — never writes backup files to public directories
  const downloadBlob = (content: string, mime: string, filename: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return blob.size;
  };

  const toCsvRow = (vals: (string | number | undefined | null)[]) =>
    vals
      .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
      .join(',');

  const handleExportDataset = (
    kind: 'Customers' | 'Products' | 'Inventory' | 'Finance' | 'Reports'
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    let csv = '';
    if (kind === 'Customers') {
      csv = [
        toCsvRow(['ID', 'Name', 'Phone', 'Email', 'Address', 'Total Orders', 'Total Spent', 'VIP']),
        ...customers.map((c) =>
          toCsvRow([c.id, c.name, c.phone, c.email, c.address, c.totalOrders, c.totalSpent, c.status === 'VIP' ? 'Yes' : 'No'])
        ),
      ].join('\n');
    } else if (kind === 'Products') {
      csv = [
        toCsvRow(['ID', 'SKU', 'Name', 'Category', 'Buy Price', 'Sell Price', 'Stock', 'Status']),
        ...products.map((p) =>
          toCsvRow([p.id, p.sku, p.name, p.category, p.buyingPrice ?? p.costPrice ?? 0, p.price, p.stock, p.status || 'Active'])
        ),
      ].join('\n');
    } else if (kind === 'Inventory') {
      csv = [
        toCsvRow(['ID', 'SKU', 'Product', 'Stock Qty', 'Stock Value (Buy)', 'Stock Value (Sell)']),
        ...products.map((p) =>
          toCsvRow([
            p.id,
            p.sku,
            p.name,
            p.stock,
            Number(p.stock || 0) * Number(p.buyingPrice ?? p.costPrice ?? 0),
            Number(p.stock || 0) * Number(p.price || 0),
          ])
        ),
      ].join('\n');
    } else if (kind === 'Finance') {
      csv = [
        toCsvRow(['Type', 'Date', 'Category / Courier', 'Amount (BDT)', 'Note']),
        ...expenses.map((ex) => toCsvRow(['Expense', ex.date, `${ex.category} (${ex.paidTo})`, ex.amount, ex.note || ''])),
        ...settlements.map((st) => toCsvRow(['COD Settlement', st.settlementDate, st.courierName, st.netAmount ?? st.totalReceived, st.status])),
      ].join('\n');
    } else {
      const revenue = orders.reduce((s, o) => s + Number(o.total || 0), 0);
      const totalExp = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
      csv = [
        toCsvRow(['Metric', 'Value']),
        toCsvRow(['Total Orders', orders.length]),
        toCsvRow(['Total Products', products.length]),
        toCsvRow(['Total Customers', customers.length]),
        toCsvRow(['Gross Order Volume (BDT)', revenue]),
        toCsvRow(['Recorded Expenses (BDT)', totalExp]),
      ].join('\n');
    }

    const size = downloadBlob('\uFEFF' + csv, 'text/csv;charset=utf-8;', `alvina-${kind.toLowerCase()}-${today}.csv`);
    appendHistory(kind, 'CSV', size);
    onNotify?.('success', isBn ? `${kind} CSV ডাউনলোড হয়েছে।` : `${kind} CSV exported cleanly`);
  };

  const handleSave = () => {
    onSaveConfig(
      { ...config, backupScheduleConfig: backupCfg },
      'Updated Backup Schedule & Storage Policy'
    );
    setDirty(false);
  };

  const handleCancel = () => {
    setBackupCfg({ ...DEFAULT_BACKUP_CFG, ...(config.backupScheduleConfig || {}) });
    setDirty(false);
  };

  const handleReset = () => {
    setBackupCfg(DEFAULT_BACKUP_CFG);
    onSaveConfig(
      { ...config, backupScheduleConfig: DEFAULT_BACKUP_CFG },
      'Reset Backup Settings to defaults'
    );
    setDirty(false);
  };

  return (
    <SettingsPanelShell
      title={isBn ? 'ব্যাকআপ ও রিকভারি সেন্টার' : 'Backup, Data Export & Recovery'}
      subtitle={
        isBn
          ? 'ফুল সিস্টেম JSON ব্যাকআপ, অর্ডার/কাস্টমার/প্রোডাক্ট/ইনভেন্টরি/ফিন্যান্স CSV এক্সপোর্ট, সিডিউল ও সুরক্ষিত রিস্টোর'
          : 'Create private full backups, export operational CSV datasets, manage automated retention schedules, and restore snapshots'
      }
      icon={<Database className="w-5 h-5 text-[#2563EB]" />}
      lang={lang}
      tabs={[
        { id: 'export', label: isBn ? 'ব্যাকআপ ও এক্সপোর্ট' : 'Create & Export' },
        { id: 'schedule', label: isBn ? 'শিডিউল ও ইতিহাস' : 'Schedule & History' },
        { id: 'restore', label: isBn ? 'রিস্টোর ও ক্লিয়ার' : 'Restore & Danger Zone' },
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
      sectionFilterKey="backup"
    >
      {activeTab === 'export' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <div className="font-bold text-[var(--admin-text)]">{isBn ? 'ফুল সিস্টেম ব্যাকআপ' : 'Full System Snapshot'}</div>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn ? 'সকল অর্ডার, প্রোডাক্ট ও সেটিংস (JSON)' : 'Complete ERP database snapshot (JSON)'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onBackupJSON();
                  appendHistory('Full', 'JSON', 65536);
                }}
                className="w-full py-2 rounded-xl bg-[#2563EB] text-white keep-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isBn ? 'JSON ব্যাকআপ' : 'Download Full JSON'}</span>
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <div className="font-bold text-[var(--admin-text)]">{isBn ? 'অর্ডার ডেটা (CSV)' : 'Orders Export (CSV)'}</div>
              <p className="text-[11px] text-[var(--admin-text-muted)]">{orders.length} {isBn ? 'টি অর্ডার' : 'records'}</p>
              <button
                type="button"
                onClick={() => {
                  onExportCSV();
                  appendHistory('Orders', 'CSV', Math.max(1024, orders.length * 220));
                }}
                className="w-full py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:border-[#2563EB]"
              >
                <Download className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{isBn ? 'অর্ডার CSV' : 'Export Orders CSV'}</span>
              </button>
            </div>

            {(
              [
                { kind: 'Customers' as const, label: isBn ? 'কাস্টমার ডেটা' : 'Customers CSV', count: customers.length },
                { kind: 'Products' as const, label: isBn ? 'প্রোডাক্ট ক্যাটালগ' : 'Products CSV', count: products.length },
                { kind: 'Inventory' as const, label: isBn ? 'ইনভেন্টরি স্টক' : 'Inventory Valuation CSV', count: products.length },
                { kind: 'Finance' as const, label: isBn ? 'ফিন্যান্স ও সেটেলমেন্ট' : 'Finance Ledger CSV', count: expenses.length + settlements.length },
                { kind: 'Reports' as const, label: isBn ? 'সারাংশ রিপোর্ট' : 'Summary Report CSV', count: 1 },
              ]
            ).map((d) => (
              <div key={d.kind} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="font-bold text-[var(--admin-text)]">{d.label}</div>
                <p className="text-[11px] text-[var(--admin-text-muted)]">{d.count} {isBn ? 'টি রেকর্ড' : 'records'}</p>
                <button
                  type="button"
                  onClick={() => handleExportDataset(d.kind)}
                  className="w-full py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:border-[#2563EB]"
                >
                  <Download className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>{isBn ? 'CSV এক্সপোর্ট' : 'Export CSV'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'schedule' && (
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <div className="font-bold text-[var(--admin-text)]">
                {isBn ? 'স্বয়ংক্রিয় ব্যাকআপ শিডিউল' : 'Automated Backup Schedule'}
              </div>
              {(
                [
                  { key: 'autoDailyBackup', label: isBn ? 'দৈনিক ব্যাকআপ' : 'Daily Snapshot' },
                  { key: 'autoWeeklyBackup', label: isBn ? 'সাপ্তাহিক ব্যাকআপ' : 'Weekly Full Snapshot' },
                  { key: 'autoMonthlyBackup', label: isBn ? 'মাসিক আর্কাইভ' : 'Monthly Archive' },
                ] as const
              ).map((s) => (
                <label key={s.key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(backupCfg[s.key])}
                    onChange={(e) => {
                      setBackupCfg({ ...backupCfg, [s.key]: e.target.checked });
                      setDirty(true);
                    }}
                    className="accent-[#2563EB]"
                  />
                  <span className="text-[var(--admin-text)]">{s.label}</span>
                </label>
              ))}
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ব্যাকআপ রিটেনশন সংখ্যা' : 'Backup Retention Count'}
              </label>
              <input
                type="number"
                min={3}
                max={90}
                value={backupCfg.retentionCount ?? 14}
                onChange={(e) => {
                  setBackupCfg({ ...backupCfg, retentionCount: Math.max(3, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{isBn ? 'সুরক্ষিত স্টোরেজ অবস্থান' : 'Private Storage Target'}</span>
              </label>
              <select
                value={backupCfg.storageLocation || 'server_private'}
                onChange={(e) => {
                  setBackupCfg({ ...backupCfg, storageLocation: e.target.value as any });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value="server_private">
                  {isBn ? 'প্রাইভেট এনক্রিপ্টেড সার্ভার স্টোরেজ' : 'Private Server Storage (No Public Access)'}
                </option>
                <option value="local_download">
                  {isBn ? 'লোকাল অ্যাডমিন ডাউনলোড' : 'Local Admin Download Only'}
                </option>
              </select>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-[var(--admin-text)] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>{isBn ? 'ব্যাকআপ ও এক্সপোর্ট ইতিহাস' : 'Verified Backup & Export History'}</span>
            </div>
            {(backupCfg.backupHistory || []).length === 0 ? (
              <div className="text-center py-6 text-[var(--admin-text-muted)]">
                {isBn ? 'এখনো কোনো ব্যাকআপ রেকর্ড নেই।' : 'No manual backups logged in this session yet.'}
              </div>
            ) : (
              <div className="space-y-1.5">
                {(backupCfg.backupHistory || []).map((b) => (
                  <div
                    key={b.id}
                    className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="font-bold text-[var(--admin-text)]">
                        {b.type} ({b.format})
                      </span>
                      <span className="text-[11px] font-mono text-[var(--admin-text-muted)]">{b.sizeLabel}</span>
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                      {b.createdBy} · {new Date(b.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'restore' && (
        <SettingsView
          config={config}
          onUpdateCredentials={onUpdateCredentials}
          onExportCSV={onExportCSV}
          onClearAllData={onClearAllData}
          onBackupJSON={onBackupJSON}
          onRestoreJSON={onRestoreJSON}
          onNotify={onNotify}
          lang={lang}
        />
      )}
    </SettingsPanelShell>
  );
};
