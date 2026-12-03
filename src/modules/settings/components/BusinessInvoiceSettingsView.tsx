import React, { useEffect, useRef, useState } from 'react';
import {
  DocumentFile,
  InvoicePrintSettings,
  Language,
  PrintFormatType,
  Store,
  SystemConfig,
} from '../../../types';
import { SettingsPanelShell } from './SettingsPanelShell';
import { settingsApiService } from '../../../services/api/settingsService';
import {
  AlertTriangle,
  Building2,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Plus,
  Printer,
  ShieldCheck,
  Star,
  Store as StoreIcon,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

export type BusinessInvoiceTab =
  | 'business'
  | 'sections'
  | 'legal'
  | 'hours_social'
  | 'branches'
  | 'documents'
  | 'invoice'
  | 'print'
  | 'tax';

interface BusinessInvoiceSettingsViewProps {
  config: SystemConfig;
  stores?: Store[];
  documents?: DocumentFile[];
  initialTab?: BusinessInvoiceTab;
  onSaveConfig: (updated: SystemConfig, summary?: string) => void;
  onSaveStores?: (next: Store[]) => void;
  onDeleteDocument?: (id: number) => void;
  onUpdateDocument?: (doc: DocumentFile) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  lang?: Language;
}

const TABS: { id: BusinessInvoiceTab; label: string }[] = [
  { id: 'business', label: 'Business Profile' },
  { id: 'sections', label: 'Business Sections' },
  { id: 'legal', label: 'Company & Legal' },
  { id: 'hours_social', label: 'Hours, Social & Stamp' },
  { id: 'branches', label: 'Branches' },
  { id: 'documents', label: 'Documents' },
  { id: 'invoice', label: 'Invoice' },
  { id: 'print', label: 'Print' },
  { id: 'tax', label: 'Tax' },
];

const WEEKDAYS = ['Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];

export const BusinessInvoiceSettingsView: React.FC<BusinessInvoiceSettingsViewProps> = ({
  config,
  stores = [],
  documents = [],
  initialTab = 'business',
  onSaveConfig,
  onSaveStores,
  onDeleteDocument,
  onUpdateDocument,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<BusinessInvoiceTab>(initialTab);
  const [bp, setBp] = useState<NonNullable<SystemConfig['businessProfile']>>(() => ({
    ...(config.businessProfile || {}),
  }));
  const [invExt, setInvExt] = useState<NonNullable<SystemConfig['invoiceSettingsExtended']>>(() => ({
    ...(config.invoiceSettingsExtended || {}),
  }));
  const [printCfg, setPrintCfg] = useState<InvoicePrintSettings>(() => ({
    defaultFormat: '80mm',
    customWidthMm: 80,
    customHeightMm: 120,
    showLogo: true,
    showFooter: true,
    showBarcode: true,
    headerNote: 'Exclusive Boutique & Fashion House',
    footerNote: '7-Day Boutique Exchange with Original Tag',
    ...(config.printSettings || {}),
  }));
  const [taxRate, setTaxRate] = useState<number>(config.taxRate ?? 0);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);

  // Branch creator state
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchType, setBranchType] = useState<Store['type']>('Showroom');
  const [branchPhone, setBranchPhone] = useState('');
  const [branchAddress, setBranchAddress] = useState('');

  // Document Center local uploaded docs & filter
  const [docSearch, setDocSearch] = useState('');
  const [docCatFilter, setDocCatFilter] = useState<string>('All');
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocCategory, setNewDocCategory] = useState<DocumentFile['category']>('Invoice');
  const [localDocs, setLocalDocs] = useState<DocumentFile[]>(documents);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const sigInputRef = useRef<HTMLInputElement | null>(null);
  const stampInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setBp({ ...(config.businessProfile || {}) });
    setInvExt({ ...(config.invoiceSettingsExtended || {}) });
    setPrintCfg({
      defaultFormat: '80mm',
      customWidthMm: 80,
      customHeightMm: 120,
      showLogo: true,
      showFooter: true,
      showBarcode: true,
      headerNote: 'Exclusive Boutique & Fashion House',
      footerNote: '7-Day Boutique Exchange with Original Tag',
      ...(config.printSettings || {}),
    });
    setTaxRate(config.taxRate ?? 0);
    setDirty(false);
  }, [config]);

  useEffect(() => {
    setLocalDocs(documents);
  }, [documents]);

  const setBpField = <K extends keyof typeof bp>(k: K, v: (typeof bp)[K]) => {
    setBp((prev) => ({ ...prev, [k]: v }));
    setDirty(true);
  };

  const setInvField = <K extends keyof typeof invExt>(k: K, v: (typeof invExt)[K]) => {
    setInvExt((prev) => ({ ...prev, [k]: v }));
    setDirty(true);
  };

  const setPrintField = <K extends keyof InvoicePrintSettings>(k: K, v: InvoicePrintSettings[K]) => {
    setPrintCfg((prev) => ({ ...prev, [k]: v }));
    setDirty(true);
  };

  const handleImageUpload = (file: File | undefined, cb: (dataUrl: string) => void) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onNotify?.('error', 'Image must be under 2 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (summary?: string) => {
    setSaving(true);
    try {
      const patch: Partial<SystemConfig> = {
        storeName: bp.legalBusinessName || config.storeName,
        storeAddress: bp.businessAddress || config.storeAddress,
        taxRate,
        businessProfile: bp,
        invoiceSettingsExtended: invExt,
        printSettings: printCfg,
      };
      const res = await settingsApiService.saveSettingsSection(
        patch,
        'business',
        'settings.business.manage',
        summary || 'Updated Business & Invoice Settings'
      );
      onSaveConfig(res.config, summary || 'Updated Business & Invoice Settings');
      setDirty(false);
      onNotify?.('success', isBn ? 'ব্যবসা ও ইনভয়েস সেটিংস সেভ হয়েছে' : 'Business & Invoice settings saved');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to save business settings');
    } finally {
      setSaving(false);
    }
  };

  // Trade license expiry alert calculation
  const tradeExpiryDaysLeft = (() => {
    if (!bp.tradeLicenseExpiryDate) return null;
    const diff = new Date(bp.tradeLicenseExpiryDate).getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  })();
  const reminderWindow = bp.tradeLicenseReminderDays ?? 30;
  const showExpiryAlert = tradeExpiryDaysLeft !== null && tradeExpiryDaysLeft <= reminderWindow;

  const sections = bp.sectionProfiles || {
    dress: {
      sectionName: "ALVINA Dress",
      sectionAddress: 'Mohammadpur, Adabor, Dhaka-1207',
      sectionPhone: '01956591199',
      sectionEmail: 'dress@alvinawomen.com',
      invoiceTitleName: "ALVINA Women's Collection",
      invoiceFooterText: '7-Day Boutique Exchange with Original Tag',
      businessInfoNote: 'Ethnic & Boutique Ready-to-Wear Division',
    },
    skincare: {
      sectionName: 'ALVINA Skincare',
      sectionAddress: 'Mohammadpur, Adabor, Dhaka-1207',
      sectionPhone: '01956591199',
      sectionEmail: 'skincare@alvinawomen.com',
      invoiceTitleName: 'ALVINA Authentic Skincare',
      invoiceFooterText: 'Authentic Batch-Verified Skincare — No Return Once Unsealed',
      businessInfoNote: 'K-Beauty & Clinical Skincare Division',
    },
    beauty_parlour: {
      sectionName: 'ALVINA Beauty Parlour',
      sectionAddress: 'Mohammadpur, Adabor, Dhaka-1207',
      sectionPhone: '01956591199',
      sectionEmail: 'parlour@alvinawomen.com',
      invoiceTitleName: 'ALVINA Beauty Parlour & Bridal Studio',
      invoiceFooterText: 'Thank you for visiting ALVINA Beauty Lounge!',
      businessInfoNote: 'Bridal, Facial & Luxury Salon Services',
    },
  };

  const filteredDocs = localDocs.filter((d) => {
    const matchCat = docCatFilter === 'All' || d.category === docCatFilter;
    const matchQ = !docSearch.trim() || d.title.toLowerCase().includes(docSearch.toLowerCase()) || d.uploadedBy.toLowerCase().includes(docSearch.toLowerCase());
    return matchCat && matchQ;
  });

  const handleAddDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTitle.trim()) return;
    const doc: DocumentFile = {
      id: Date.now(),
      title: newDocTitle.trim(),
      category: newDocCategory,
      date: new Date().toISOString().slice(0, 10),
      fileSize: '1.2 MB',
      uploadedBy: 'Admin',
    };
    setLocalDocs((prev) => [doc, ...prev]);
    onUpdateDocument?.(doc);
    setNewDocTitle('');
    onNotify?.('success', `Document "${doc.title}" registered in Document Center`);
  };

  const handleDownloadDocMetadata = (doc: DocumentFile) => {
    const content = JSON.stringify({ ...doc, business: bp.legalBusinessName || config.storeName }, null, 2);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.title.replace(/[^a-z0-9._-]+/gi, '_')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <SettingsPanelShell
      title={isBn ? 'ব্যবসা, ব্রাঞ্চ, ডকুমেন্ট ও ইনভয়েস সেটিংস' : 'Business & Invoice Settings'}
      subtitle={
        isBn
          ? 'আইনি তথ্য, ট্রেড লাইসেন্স রিমাইন্ডার, স্ট্যাম্প, মাল্টি-ব্রাঞ্চ, ডকুমেন্ট সেন্টার, ইনভয়েস এবং ৮০মিমি প্রিন্ট প্রিভিউ'
          : 'Legal identity, section headers, trade license reminder, branches, document center, invoice rules, and thermal print preview'
      }
      icon={<Building2 className="w-5 h-5 text-[#831843]" />}
      lang={lang}
      tabs={TABS}
      activeTab={tab}
      onTabChange={(id) => setTab(id as BusinessInvoiceTab)}
      hasUnsavedChanges={dirty}
      isSaving={saving}
      onSave={() => handleSave()}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="business"
      headerActions={
        <button
          type="button"
          onClick={() => setPrintPreviewOpen(true)}
          className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-[#831843]" />
          <span>Invoice Preview</span>
        </button>
      }
    >
      {/* Print Preview Modal */}
      {printPreviewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPrintPreviewOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Printer className="w-4 h-4 text-[#831843]" />
                <span>Live Print Preview ({printCfg.defaultFormat.toUpperCase()})</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1 rounded-lg bg-[#831843] text-white keep-white text-xs font-bold cursor-pointer"
                >
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setPrintPreviewOpen(false)}
                  className="p-1 text-[var(--admin-text-muted)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Simulated Receipt / A4 */}
            <div
              className={`mx-auto bg-white text-slate-900 p-5 rounded-xl border border-slate-300 shadow-inner font-sans text-xs space-y-2.5 ${
                printCfg.defaultFormat === '80mm' || printCfg.defaultFormat === 'thermal' ? 'max-w-[320px]' : 'w-full'
              }`}
            >
              <div className="text-center border-b border-dashed border-slate-300 pb-2.5">
                {printCfg.showLogo && <div className="text-base font-extrabold tracking-tight">{bp.legalBusinessName || "ALVINA Women's Collection"}</div>}
                <div className="text-[11px] text-slate-600">{bp.businessAddress || 'Mohammadpur, Adabor, Dhaka-1207'}</div>
                <div className="text-[11px] font-mono text-slate-600">Hotline: {bp.businessPhone || '01956591199'}</div>
                {printCfg.headerNote && <div className="text-[10px] font-semibold italic text-slate-700 mt-1">{printCfg.headerNote}</div>}
              </div>

              <div className="flex justify-between text-[11px] font-mono">
                <span>{invExt.invoicePrefix || 'INV-'}{invExt.startingInvoiceNumber || 1001}</span>
                <span>Format: {printCfg.defaultFormat.toUpperCase()}</span>
              </div>

              <div className="p-2 rounded bg-slate-50 border border-slate-200 text-[11px] space-y-0.5">
                <div className="font-bold">Customer: Tasdika Anam - 01770000000</div>
                {invExt.showAddressOnPrint !== false && <div className="text-slate-600">Mohammadpur, Dhaka-1207</div>}
              </div>

              <div className="border-y border-dashed border-slate-300 py-2 space-y-1 text-[11px]">
                <div className="flex justify-between font-semibold">
                  <span>Royal Anarkali (Size 40) x1</span>
                  <span className="font-mono">৳1,850</span>
                </div>
                {invExt.showDeliveryCharge !== false && (
                  <div className="flex justify-between text-slate-600">
                    <span>Inside Dhaka Delivery</span>
                    <span className="font-mono">৳80</span>
                  </div>
                )}
                {invExt.showTax && (
                  <div className="flex justify-between text-slate-600">
                    <span>VAT ({taxRate}%)</span>
                    <span className="font-mono">৳{Math.round((1850 * taxRate) / 100)}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-between font-extrabold text-sm">
                <span>Grand Total</span>
                <span className="font-mono">৳{1930 + Math.round((1850 * taxRate) / 100)}</span>
              </div>

              {printCfg.showBarcode && (
                <div className="text-center font-mono text-[10px] tracking-[0.3em] bg-slate-100 py-1 rounded">
                  || ||| | |||| ||| INV-1001 ||| ||
                </div>
              )}

              {printCfg.showFooter && (
                <div className="text-center text-[10px] text-slate-600 pt-1 border-t border-dashed border-slate-200">
                  {printCfg.footerNote || '7-Day Boutique Exchange with Original Tag'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Renewal Reminder Alert */}
      {showExpiryAlert && (
        <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-300 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Trade License Renewal Reminder: {tradeExpiryDaysLeft! < 0 ? `Expired ${Math.abs(tradeExpiryDaysLeft!)} days ago` : `Expires in ${tradeExpiryDaysLeft} days`} ({bp.tradeLicenseExpiryDate}).
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTab('legal')}
            className="px-3 py-1 rounded-lg bg-amber-600 text-white keep-white font-bold cursor-pointer"
          >
            Update License
          </button>
        </div>
      )}

      {/* TAB 1: BUSINESS PROFILE */}
      {tab === 'business' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">Primary Business Identity</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Business Name</label>
              <input
                value={bp.legalBusinessName || ''}
                onChange={(e) => setBpField('legalBusinessName', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Business Logo</label>
              <div className="flex gap-2">
                <input
                  value={bp.businessLogoUrl || ''}
                  onChange={(e) => setBpField('businessLogoUrl', e.target.value)}
                  placeholder="Logo URL or upload"
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
                />
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files?.[0], (u) => setBpField('businessLogoUrl', u))}
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                </button>
              </div>
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Business Phone</label>
              <input
                value={bp.businessPhone || ''}
                onChange={(e) => setBpField('businessPhone', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Support Phone</label>
              <input
                value={bp.supportPhone || ''}
                onChange={(e) => setBpField('supportPhone', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Business Email</label>
              <input
                value={bp.businessEmail || ''}
                onChange={(e) => setBpField('businessEmail', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Website</label>
              <input
                value={bp.businessWebsite || ''}
                onChange={(e) => setBpField('businessWebsite', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[var(--admin-text-muted)] mb-1">Business Address</label>
              <textarea
                rows={2}
                value={bp.businessAddress || ''}
                onChange={(e) => setBpField('businessAddress', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BUSINESS SECTIONS */}
      {tab === 'sections' && (
        <div className="space-y-4 text-xs">
          {(['dress', 'skincare', 'beauty_parlour'] as const).map((key) => {
            const sec = sections[key];
            const updateSec = (patch: Partial<typeof sec>) => {
              setBpField('sectionProfiles', {
                ...sections,
                [key]: { ...sec, ...patch },
              });
            };
            return (
              <div key={key} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <div className="font-bold text-sm text-[#831843] uppercase tracking-wide">{sec.sectionName}</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    value={sec.sectionName}
                    onChange={(e) => updateSec({ sectionName: e.target.value })}
                    placeholder="Section Name"
                    className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                  />
                  <input
                    value={sec.sectionPhone}
                    onChange={(e) => updateSec({ sectionPhone: e.target.value })}
                    placeholder="Section Phone"
                    className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
                  />
                  <input
                    value={sec.sectionEmail}
                    onChange={(e) => updateSec({ sectionEmail: e.target.value })}
                    placeholder="Section Email"
                    className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                  />
                  <input
                    value={sec.invoiceTitleName}
                    onChange={(e) => updateSec({ invoiceTitleName: e.target.value })}
                    placeholder="Section Invoice Header Title"
                    className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                  />
                  <input
                    value={sec.sectionAddress}
                    onChange={(e) => updateSec({ sectionAddress: e.target.value })}
                    placeholder="Section Address"
                    className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none md:col-span-2"
                  />
                  <input
                    value={sec.invoiceFooterText}
                    onChange={(e) => updateSec({ invoiceFooterText: e.target.value })}
                    placeholder="Section Invoice Footer Text"
                    className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none md:col-span-3"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: COMPANY & LEGAL */}
      {tab === 'legal' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#831843]" />
            <span>Legal Registration &amp; License Renewal Tracking</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Business Registration No</label>
              <input
                value={bp.businessRegNo || ''}
                onChange={(e) => setBpField('businessRegNo', e.target.value)}
                placeholder="RJSC / Sole Proprietorship Reg No"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Trade License Number</label>
              <input
                value={bp.tradeLicenseNo || ''}
                onChange={(e) => setBpField('tradeLicenseNo', e.target.value)}
                placeholder="DNCC / DSCC Trade License"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Trade License Expiry Date</label>
              <input
                type="date"
                value={bp.tradeLicenseExpiryDate || ''}
                onChange={(e) => setBpField('tradeLicenseExpiryDate', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Renewal Reminder (Days Before)</label>
              <input
                type="number"
                value={bp.tradeLicenseReminderDays ?? 30}
                onChange={(e) => setBpField('tradeLicenseReminderDays', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">BIN / VAT Registration No</label>
              <input
                value={bp.binVatNumber || ''}
                onChange={(e) => setBpField('binVatNumber', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">TIN Number</label>
              <input
                value={bp.tinNumber || ''}
                onChange={(e) => setBpField('tinNumber', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Owner Name</label>
              <input
                value={bp.ownerName || ''}
                onChange={(e) => setBpField('ownerName', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Owner Phone</label>
              <input
                value={bp.ownerPhone || ''}
                onChange={(e) => setBpField('ownerPhone', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Authorized Contact Name</label>
              <input
                value={bp.authorizedContactName || ''}
                onChange={(e) => setBpField('authorizedContactName', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Authorized Contact Phone</label>
              <input
                value={bp.authorizedContactPhone || ''}
                onChange={(e) => setBpField('authorizedContactPhone', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: HOURS, SOCIAL & STAMP */}
      {tab === 'hours_social' && (
        <div className="space-y-5 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Showroom Working Hours &amp; Weekly Off Days</h3>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Operating Hours</label>
              <input
                value={bp.workingHours || '10:00 AM – 09:00 PM'}
                onChange={(e) => setBpField('workingHours', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-2">Weekly Off Days</label>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => {
                  const selected = (bp.weeklyOffDays || []).includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => {
                        const curr = bp.weeklyOffDays || [];
                        setBpField('weeklyOffDays', selected ? curr.filter((d) => d !== day) : [...curr, day]);
                      }}
                      className={`px-3 py-1.5 rounded-xl border font-semibold cursor-pointer ${
                        selected
                          ? 'bg-[#831843] text-white border-[#831843] keep-white'
                          : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text)]'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[var(--admin-border)]">
              <input
                value={bp.facebookUrl || ''}
                onChange={(e) => setBpField('facebookUrl', e.target.value)}
                placeholder="Facebook Page URL"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
              <input
                value={bp.instagramUrl || ''}
                onChange={(e) => setBpField('instagramUrl', e.target.value)}
                placeholder="Instagram URL"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
              <input
                value={bp.tiktokUrl || ''}
                onChange={(e) => setBpField('tiktokUrl', e.target.value)}
                placeholder="TikTok URL"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
              <input
                value={bp.youtubeUrl || ''}
                onChange={(e) => setBpField('youtubeUrl', e.target.value)}
                placeholder="YouTube URL"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
              <input
                value={bp.whatsappBusinessNumber || '01956591199'}
                onChange={(e) => setBpField('whatsappBusinessNumber', e.target.value)}
                placeholder="WhatsApp Business"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#831843]" />
              <span>Authorized Signature &amp; Official Business Stamp</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-[var(--admin-text-muted)]">Signature Label / Upload</label>
                <input
                  value={bp.signatureText || ''}
                  onChange={(e) => setBpField('signatureText', e.target.value)}
                  placeholder="Authorized Signatory"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                />
                <input
                  ref={sigInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files?.[0], (u) => setBpField('signatureImageUrl', u))}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => sigInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
                  >
                    Upload Signature Image
                  </button>
                  {bp.signatureImageUrl && (
                    <img src={bp.signatureImageUrl} alt="Signature Preview" className="h-10 rounded border border-[var(--admin-border)] bg-white p-1" />
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[var(--admin-text-muted)]">Official Stamp Text / Upload</label>
                <input
                  value={bp.stampText || ''}
                  onChange={(e) => setBpField('stampText', e.target.value)}
                  placeholder="ALVINA OFFICIAL SEAL"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                />
                <input
                  ref={stampInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files?.[0], (u) => setBpField('stampImageUrl', u))}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stampInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
                  >
                    Upload Stamp Image
                  </button>
                  {bp.stampImageUrl && (
                    <img src={bp.stampImageUrl} alt="Stamp Preview" className="h-10 rounded border border-[var(--admin-border)] bg-white p-1" />
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bp.showOnInvoice ?? true}
                  onChange={(e) => setBpField('showOnInvoice', e.target.checked)}
                  className="accent-[#831843]"
                />
                <span>Show Signature &amp; Stamp on Invoices</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bp.showOnDocuments ?? true}
                  onChange={(e) => setBpField('showOnDocuments', e.target.checked)}
                  className="accent-[#831843]"
                />
                <span>Show on Business Documents</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: BRANCHES */}
      {tab === 'branches' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <StoreIcon className="w-4 h-4 text-[#831843]" />
            <span>Branches, Showrooms &amp; Outlets</span>
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!branchName.trim()) return;
              const next: Store = {
                id: 'store-' + Date.now(),
                name: branchName.trim(),
                code: branchCode.trim().toUpperCase() || 'BR-' + Math.floor(10 + Math.random() * 89),
                type: branchType,
                phone: branchPhone.trim() || '01956591199',
                address: branchAddress.trim() || 'Dhaka',
                currency: '৳',
                isDefault: stores.length === 0,
                createdAt: new Date().toISOString().slice(0, 10),
              };
              onSaveStores?.([...stores, next]);
              setBranchName('');
              setBranchCode('');
              setBranchPhone('');
              setBranchAddress('');
              onNotify?.('success', `Branch "${next.name}" added`);
            }}
            className="grid grid-cols-1 sm:grid-cols-5 gap-2"
          >
            <input
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              placeholder="Branch Name *"
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
            />
            <input
              value={branchCode}
              onChange={(e) => setBranchCode(e.target.value)}
              placeholder="Code (e.g. DHK-02)"
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
            />
            <select
              value={branchType}
              onChange={(e) => setBranchType(e.target.value as Store['type'])}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
            >
              <option value="Showroom">Showroom</option>
              <option value="Online Boutique">Online Boutique</option>
              <option value="FB Page Store">FB Page Store</option>
              <option value="Warehouse Outlet">Warehouse Outlet</option>
            </select>
            <input
              value={branchAddress}
              onChange={(e) => setBranchAddress(e.target.value)}
              placeholder="Address / Area"
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" />
              <span>Add Branch</span>
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {stores.map((s) => (
              <div key={s.id} className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-bold text-[var(--admin-text)]">{s.name}</div>
                    <div className="text-[11px] font-mono text-[#831843]">{s.code} · {s.type}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSaveStores?.(stores.map((x) => ({ ...x, isDefault: x.id === s.id })))}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                        s.isDefault ? 'bg-emerald-500/20 text-emerald-500' : 'bg-[var(--admin-surface-alt)]'
                      }`}
                    >
                      <Star className="w-3 h-3" />
                      <span>{s.isDefault ? 'Default' : 'Set Default'}</span>
                    </button>
                    {!s.isDefault && stores.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onSaveStores?.(stores.filter((x) => x.id !== s.id))}
                        className="p-1 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="text-[11px] text-[var(--admin-text-muted)]">{s.address} · {s.phone}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: DOCUMENTS */}
      {tab === 'documents' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-[#831843]" />
              <span>Document Center ({filteredDocs.length})</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              <input
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Search title / uploader..."
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
              <select
                value={docCatFilter}
                onChange={(e) => setDocCatFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              >
                <option value="All">All Categories</option>
                <option value="Invoice">Invoice</option>
                <option value="Supplier Receipt">Supplier Receipt</option>
                <option value="Chalan Slip">Chalan Slip</option>
                <option value="Trade License">Trade License</option>
                <option value="Tax Document">Tax Document</option>
              </select>
            </div>
          </div>

          <form onSubmit={handleAddDoc} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              value={newDocTitle}
              onChange={(e) => setNewDocTitle(e.target.value)}
              placeholder="Document file title (e.g. Trade License 2026.pdf)"
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
            />
            <select
              value={newDocCategory}
              onChange={(e) => setNewDocCategory(e.target.value as DocumentFile['category'])}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
            >
              <option value="Invoice">Invoice</option>
              <option value="Supplier Receipt">Supplier Receipt</option>
              <option value="Chalan Slip">Chalan Slip</option>
              <option value="Trade License">Trade License</option>
              <option value="Tax Document">Tax Document</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer">
              + Register Document
            </button>
          </form>

          <div className="divide-y divide-[var(--admin-border)] rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
            {filteredDocs.map((d) => (
              <div key={d.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-[var(--admin-text)] flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-[#831843]" />
                    <span>{d.title}</span>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)]">
                    {d.category} · {d.date} · {d.fileSize} · {d.uploadedBy}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadDocMetadata(d)}
                    className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLocalDocs((prev) => prev.filter((x) => x.id !== d.id));
                      onDeleteDocument?.(d.id);
                    }}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: INVOICE */}
      {tab === 'invoice' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-5 text-xs">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">Invoice Series, Types &amp; Field Visibility (16 Controls)</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Invoice Prefix</label>
              <input
                value={invExt.invoicePrefix || 'INV-'}
                onChange={(e) => setInvField('invoicePrefix', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Number Format</label>
              <input
                value={invExt.invoiceNumberFormat || 'INV-{YYYY}-{0001}'}
                onChange={(e) => setInvField('invoiceNumberFormat', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Starting Number</label>
              <input
                type="number"
                value={invExt.startingInvoiceNumber ?? 1001}
                onChange={(e) => setInvField('startingInvoiceNumber', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Reset Frequency</label>
              <select
                value={invExt.resetFrequency || 'yearly'}
                onChange={(e) => setInvField('resetFrequency', e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              >
                <option value="yearly">Yearly</option>
                <option value="monthly">Monthly</option>
                <option value="never">Never</option>
              </select>
            </div>
          </div>

          <div>
            <div className="font-semibold mb-2">Enabled Document Types (5)</div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              {([
                ['enableOrderInvoice', 'Order Invoice'],
                ['enableShowroomInvoice', 'POS / Showroom Receipt'],
                ['enableExchangeInvoice', 'Exchange Invoice'],
                ['enableRefundReceipt', 'Refund Receipt'],
                ['enablePurchaseDocument', 'Purchase Document'],
              ] as const).map(([k, lbl]) => (
                <label key={k} className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                  <span>{lbl}</span>
                  <input
                    type="checkbox"
                    checked={(invExt[k] as boolean) ?? true}
                    onChange={(e) => setInvField(k, e.target.checked)}
                    className="accent-[#831843]"
                  />
                </label>
              ))}
            </div>
          </div>

          <div>
            <div className="font-semibold mb-2">Invoice Content Field Toggles</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {([
                ['showBusinessDetails', 'Business Details'],
                ['showCustomerDetails', 'Customer Details'],
                ['showOrderInfo', 'Order Info'],
                ['showProductDetails', 'Product Details'],
                ['showSkuBarcode', 'SKU / Code'],
                ['showQty', 'Quantity'],
                ['showPrice', 'Unit Price'],
                ['showSubtotal', 'Subtotal'],
                ['showDiscount', 'Discount'],
                ['showDeliveryCharge', 'Delivery Charge'],
                ['showTax', 'VAT / Tax Line'],
                ['showTotalAmount', 'Grand Total'],
                ['showPaidDueAmount', 'Paid / Due Balance'],
                ['showPaymentInfo', 'Payment Method'],
                ['showTerms', 'Terms & Conditions'],
                ['showSignature', 'Signature & Stamp'],
              ] as const).map(([k, lbl]) => (
                <label key={k} className="p-2 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                  <span>{lbl}</span>
                  <input
                    type="checkbox"
                    checked={(invExt[k] as boolean) ?? (k === 'showTax' ? false : true)}
                    onChange={(e) => setInvField(k, e.target.checked)}
                    className="accent-[#831843]"
                  />
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">Invoice Terms &amp; Footer Note</label>
            <textarea
              rows={2}
              value={invExt.termsText || ''}
              onChange={(e) => setInvField('termsText', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
            />
          </div>
        </div>
      )}

      {/* TAB 8: PRINT */}
      {tab === 'print' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Printer className="w-4 h-4 text-[#831843]" />
              <span>Thermal, A4 &amp; Sticker Print Preferences</span>
            </h3>
            <button
              type="button"
              onClick={() => setPrintPreviewOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-[#831843] text-white keep-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Open INV-1001 Sample Preview</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Default Paper Format</label>
              <select
                value={printCfg.defaultFormat}
                onChange={(e) => setPrintField('defaultFormat', e.target.value as PrintFormatType)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              >
                <option value="80mm">80mm Thermal Roll</option>
                <option value="A4">A4 Full Page</option>
                <option value="thermal">58mm / Compact Thermal</option>
                <option value="sticker">Shipping Sticker + Invoice</option>
                <option value="stickerOnly">Sticker Only</option>
                <option value="custom">Custom Dimensions</option>
              </select>
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Orientation</label>
              <select
                value={invExt.pdfOrientation || 'portrait'}
                onChange={(e) => setInvField('pdfOrientation', e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Font Size (px)</label>
              <input
                type="number"
                value={invExt.fontSizePx ?? 12}
                onChange={(e) => setInvField('fontSizePx', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Header Note</label>
              <input
                value={printCfg.headerNote || ''}
                onChange={(e) => setPrintField('headerNote', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[var(--admin-text-muted)] mb-1">Footer Note</label>
              <input
                value={printCfg.footerNote || ''}
                onChange={(e) => setPrintField('footerNote', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {([
              ['showLogo', 'Show Business Logo'],
              ['showBarcode', 'Show Barcode / QR'],
              ['showFooter', 'Show Policy Footer'],
            ] as const).map(([k, lbl]) => (
              <label key={k} className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                <span>{lbl}</span>
                <input
                  type="checkbox"
                  checked={Boolean(printCfg[k])}
                  onChange={(e) => setPrintField(k, e.target.checked)}
                  className="accent-[#831843]"
                />
              </label>
            ))}
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span>Show Customer Phone</span>
              <input
                type="checkbox"
                checked={invExt.showCustomerPhoneOnPrint ?? true}
                onChange={(e) => setInvField('showCustomerPhoneOnPrint', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span>Show Address on Print</span>
              <input
                type="checkbox"
                checked={invExt.showAddressOnPrint ?? true}
                onChange={(e) => setInvField('showAddressOnPrint', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span>Auto-Print on Complete</span>
              <input
                type="checkbox"
                checked={invExt.autoPrintOnComplete ?? false}
                onChange={(e) => setInvField('autoPrintOnComplete', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
          </div>
        </div>
      )}

      {/* TAB 9: TAX */}
      {tab === 'tax' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">Invoice VAT / Tax Snapshot</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">BIN / VAT Registration No</label>
              <input
                value={bp.binVatNumber || ''}
                onChange={(e) => setBpField('binVatNumber', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Default Invoice VAT Rate (%)</label>
              <input
                type="number"
                step="0.5"
                value={taxRate}
                onChange={(e) => {
                  setTaxRate(Number(e.target.value));
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={invExt.showTax ?? false}
              onChange={(e) => setInvField('showTax', e.target.checked)}
              className="accent-[#831843]"
            />
            <span>Display Tax / VAT breakdown line on Customer Invoices &amp; Thermal Receipts</span>
          </label>
        </div>
      )}
    </SettingsPanelShell>
  );
};
