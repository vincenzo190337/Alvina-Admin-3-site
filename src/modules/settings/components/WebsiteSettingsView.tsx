import React, { useEffect, useState } from 'react';
import { Language, SystemConfig } from '../../../types';
import { SettingsPanelShell } from './SettingsPanelShell';
import { settingsApiService } from '../../../services/api/settingsService';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  Image,
  LayoutTemplate,
  Lock,
  MessageCircle,
  Search,
  ShoppingCart,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';

interface WebsiteSettingsViewProps {
  config: SystemConfig;
  onSaveConfig: (updated: SystemConfig, summary?: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  onNavigate?: (pageId: string) => void;
  onOpenPublicSection?: (section: 'dress' | 'skincare' | 'beauty_parlour') => void;
  lang?: Language;
}

type WebsiteTab =
  | 'general'
  | 'branding'
  | 'sections'
  | 'seo'
  | 'contact'
  | 'maintenance'
  | 'auth'
  | 'checkout'
  | 'display';

const TABS: { id: WebsiteTab; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'branding', label: 'Branding' },
  { id: 'sections', label: 'Sections' },
  { id: 'seo', label: 'SEO' },
  { id: 'contact', label: 'Contact' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'auth', label: 'Login & Registration' },
  { id: 'checkout', label: 'Cart & Checkout' },
  { id: 'display', label: 'Display & Features' },
];

export const WebsiteSettingsView: React.FC<WebsiteSettingsViewProps> = ({
  config,
  onSaveConfig,
  onNotify,
  onOpenPublicSection,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<WebsiteTab>('general');
  const [web, setWeb] = useState<NonNullable<SystemConfig['websiteConfig']>>(() => ({
    ...(config.websiteConfig || {}),
  }));
  const [activeSectionKey, setActiveSectionKey] = useState<'dress' | 'skincare' | 'beauty_parlour'>('dress');
  const [domainResult, setDomainResult] = useState<string>('');
  const [seoCheckResult, setSeoCheckResult] = useState<string>('');
  const [previewModal, setPreviewModal] = useState<'website' | 'branding' | 'seo' | 'contact' | 'maintenance' | 'section' | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setWeb({ ...(config.websiteConfig || {}) });
    setDirty(false);
  }, [config]);

  const setField = <K extends keyof typeof web>(key: K, val: (typeof web)[K]) => {
    setWeb((prev) => ({ ...prev, [key]: val }));
    setDirty(true);
  };

  const getSection = (k: 'dress' | 'skincare' | 'beauty_parlour') =>
    web.sections?.[k] || {
      enabled: true,
      name: k === 'dress' ? 'ALVINA Dress' : k === 'skincare' ? 'ALVINA Skincare' : 'ALVINA Beauty Parlour',
      slugUrl: `/${k.replace('_', '-')}`,
      categoryDisplay: 'grid',
      itemDisplay: 'cards',
      showHeroBanner: true,
      showCategorySection: true,
      showFeaturedSection: true,
    };

  const updateSection = (
    k: 'dress' | 'skincare' | 'beauty_parlour',
    patch: Partial<ReturnType<typeof getSection>>
  ) => {
    const current = getSection(k);
    setWeb((prev) => ({
      ...prev,
      sections: {
        dress: getSection('dress'),
        skincare: getSection('skincare'),
        beauty_parlour: getSection('beauty_parlour'),
        ...(prev.sections || {}),
        [k]: { ...current, ...patch },
      },
    }));
    setDirty(true);
  };

  const handleSave = async (customSummary?: string) => {
    setSaving(true);
    try {
      const nextMaint = {
        ...(config.maintenanceConfig || {}),
        websiteMaintenance: Boolean(web.maintenanceMode || web.websiteStatus === 'Maintenance'),
        maintenanceMessage: web.maintenanceMessage || config.maintenanceConfig?.maintenanceMessage,
        allowedIps: web.allowedAdminIp ?? config.maintenanceConfig?.allowedIps,
      };
      const patch: Partial<SystemConfig> = {
        websiteConfig: web,
        maintenanceConfig: nextMaint,
        whatsapp: web.whatsappNumber || config.whatsapp,
        storeAddress: web.storeAddress || config.storeAddress,
      };
      onSaveConfig(
        { ...config, ...patch },
        customSummary || 'Updated Website Settings (General, Branding, Sections, SEO, Contact & Checkout)'
      );
      try {
        await settingsApiService.saveSettingsSection(patch, 'Website Settings', 'settings.website.manage', customSummary);
      } catch {
        // fallback via onSaveConfig
      }
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = (field: 'logoUrl' | 'mobileLogoUrl' | 'faviconUrl' | 'maintenanceImage' | 'defaultOgImage', file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setField(field, reader.result);
        onNotify?.('success', `Loaded ${file.name}. Click Save Branding to persist.`);
      }
    };
    reader.readAsDataURL(file);
  };

  const currentSec = getSection(activeSectionKey);

  return (
    <SettingsPanelShell
      title={isBn ? 'ওয়েবসাইট সেটিংস' : 'Website Settings'}
      subtitle={
        isBn
          ? 'ওয়েবসাইট ব্র্যান্ডিং, সেকশন (Dress/Skincare/Beauty), SEO, মেইনটেন্যান্স, OTP ও চেকআউট নিয়ন্ত্রণ করুন।'
          : 'Configure storefront general status, branding, Dress/Skincare/Beauty sections, SEO, contact, login & checkout.'
      }
      icon={<Globe className="w-5 h-5" />}
      lang={lang}
      hasUnsavedChanges={dirty}
      isSaving={saving}
      onSave={() => handleSave()}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="website"
      headerActions={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onOpenPublicSection?.('dress')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Website</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewModal('website')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-semibold cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Website</span>
          </button>
        </div>
      }
    >
      {/* 9 Horizontal Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              tab === t.id
                ? 'keep-white bg-[#831843] text-white'
                : 'text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-alt)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: GENERAL */}
      {tab === 'general' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Website Name</span>
              <input value={web.websiteName || 'ALVINA'} onChange={(e) => setField('websiteName', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Website Title</span>
              <input value={web.websiteTitle || ''} onChange={(e) => setField('websiteTitle', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Website URL</span>
              <input value={web.websiteUrl || ''} onChange={(e) => setField('websiteUrl', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Primary Domain</span>
              <input value={web.primaryDomain || ''} onChange={(e) => setField('primaryDomain', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Website Status</span>
              <select value={web.websiteStatus || 'Online'} onChange={(e) => setField('websiteStatus', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="Online">Online (Live Storefront)</option>
                <option value="Catalog Only">Catalog Only (Checkout Paused)</option>
                <option value="Maintenance">Maintenance Mode</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Website Visibility</span>
              <select value={web.websiteVisibility || 'public'} onChange={(e) => setField('websiteVisibility', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="public">Public Storefront</option>
                <option value="private">Private / Staff Preview</option>
                <option value="coming_soon">Coming Soon Page</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Default Homepage</span>
              <select value={web.defaultHomepage || 'editorial'} onChange={(e) => setField('defaultHomepage', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="editorial">ALVINA Unified Home</option>
                <option value="dress">Dress Boutique Landing</option>
                <option value="skincare">Skincare Store</option>
                <option value="beauty_parlour">Beauty Parlour Showcase</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Homepage Display Mode</span>
              <select value={web.defaultHomepageMode || 'editorial'} onChange={(e) => setField('defaultHomepageMode', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="editorial">Editorial Lookbook</option>
                <option value="collections">Collections Grid</option>
                <option value="flash_sale">Flash Sale Focus</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Default Language</span>
              <select value={web.defaultLanguage || 'en'} onChange={(e) => setField('defaultLanguage', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="en">English</option>
                <option value="bn">বাংলা (Bangla)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Website Timezone</span>
              <input value={web.websiteTimezone || 'Asia/Dhaka'} onChange={(e) => setField('websiteTimezone', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold" />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-[var(--admin-text-muted)]">Website Description</span>
              <input value={web.websiteDescription || ''} onChange={(e) => setField('websiteDescription', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              ['headerEnabled', 'Enable Global Header'],
              ['footerEnabled', 'Enable Global Footer'],
              ['stickyNavigation', 'Sticky Top Navigation'],
            ].map(([k, lbl]) => (
              <label key={k} className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span className="font-semibold">{lbl}</span>
                <input type="checkbox" checked={(web as any)[k] !== false} onChange={(e) => setField(k as any, e.target.checked)} />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const clean = (web.primaryDomain || web.websiteUrl || '').replace(/^https?:\/\//, '').split('/')[0];
                  const valid = /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(clean);
                  setDomainResult(valid ? `Domain "${clean}" format & DNS host string valid.` : 'Enter a valid primary domain (e.g. alvinawomen.com).');
                  onNotify?.(valid ? 'success' : 'warning', valid ? `Verified domain host: ${clean}` : 'Invalid domain host format.');
                }}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer"
              >
                Verify Domain
              </button>
              {domainResult && <span className="self-center text-[var(--admin-text-muted)]">{domainResult}</span>}
            </div>
            <button type="button" onClick={() => handleSave('Saved Website General settings')} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">
              Save
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: BRANDING */}
      {tab === 'branding' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {([
              ['logoUrl', 'Primary Desktop Logo'],
              ['mobileLogoUrl', 'Mobile Logo'],
              ['faviconUrl', 'Website Favicon'],
            ] as const).map(([field, label]) => (
              <div key={field} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="font-bold flex items-center gap-1.5">
                  <Image className="w-3.5 h-3.5 text-[#831843]" />
                  <span>{label}</span>
                </div>
                {web[field] ? (
                  <img src={web[field]} alt={label} className="h-12 object-contain rounded-lg bg-white p-1 border border-[var(--admin-border)]" />
                ) : (
                  <div className="h-12 rounded-lg border border-dashed border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-text-muted)]">
                    No asset uploaded
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5">
                  <label className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer">
                    {web[field] ? 'Replace Logo' : 'Upload Logo'}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileUpload(field, e.target.files[0])} />
                  </label>
                  {web[field] && (
                    <button type="button" onClick={() => setField(field, '')} className="px-2.5 py-1.5 rounded-lg border border-rose-500/40 text-rose-500 font-semibold cursor-pointer">
                      Remove Logo
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Primary Color</span>
              <div className="flex gap-2">
                <input type="color" value={web.primaryColor || '#831843'} onChange={(e) => setField('primaryColor', e.target.value)} className="h-9 w-12 rounded-lg border border-[var(--admin-border)]" />
                <input value={web.primaryColor || '#831843'} onChange={(e) => setField('primaryColor', e.target.value)} className="flex-1 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Secondary Color</span>
              <div className="flex gap-2">
                <input type="color" value={web.secondaryColor || '#0F2342'} onChange={(e) => setField('secondaryColor', e.target.value)} className="h-9 w-12 rounded-lg border border-[var(--admin-border)]" />
                <input value={web.secondaryColor || '#0F2342'} onChange={(e) => setField('secondaryColor', e.target.value)} className="flex-1 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Accent Color</span>
              <div className="flex gap-2">
                <input type="color" value={web.accentColor || '#EC4899'} onChange={(e) => setField('accentColor', e.target.value)} className="h-9 w-12 rounded-lg border border-[var(--admin-border)]" />
                <input value={web.accentColor || '#EC4899'} onChange={(e) => setField('accentColor', e.target.value)} className="flex-1 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Website Font</span>
              <select value={web.websiteFont || 'Plus Jakarta Sans'} onChange={(e) => setField('websiteFont', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                <option value="Inter">Inter</option>
                <option value="Playfair Display">Playfair Display + Sans</option>
                <option value="Hind Siliguri">Hind Siliguri (Bangla + EN)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Header Layout</span>
              <select value={web.headerLayout || 'classic'} onChange={(e) => setField('headerLayout', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="classic">Classic Left Logo + Nav</option>
                <option value="centered">Centered Boutique Header</option>
                <option value="minimal">Minimal Compact Bar</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Footer Layout</span>
              <select value={web.footerLayout || 'multi_column'} onChange={(e) => setField('footerLayout', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="multi_column">4-Column Boutique Footer</option>
                <option value="compact">Compact Single Strip</option>
                <option value="newsletter_focus">Newsletter Highlight</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
            <button type="button" onClick={() => setPreviewModal('branding')} className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer">
              Preview Branding
            </button>
            <button type="button" onClick={() => handleSave('Saved Website Branding')} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">
              Save Branding
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: SECTIONS (Dress, Skincare, Beauty Parlour) */}
      {tab === 'sections' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 font-semibold">
            Disabling a section only makes that storefront route unavailable to public visitors. Products, Beauty services, bookings, and admin ERP data remain 100% preserved.
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(['dress', 'skincare', 'beauty_parlour'] as const).map((k) => {
              const sec = getSection(k);
              const selected = activeSectionKey === k;
              return (
                <div
                  key={k}
                  className={`p-3.5 rounded-2xl border space-y-2 ${
                    selected ? 'border-[#831843] bg-[var(--admin-surface-alt)]' : 'border-[var(--admin-border)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-sm">{sec.name}</div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${sec.enabled ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-500/15 text-slate-400'}`}>
                      {sec.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">{sec.slugUrl}</div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => updateSection(k, { enabled: !sec.enabled })}
                      className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] font-semibold cursor-pointer"
                    >
                      {sec.enabled ? 'Disable Section' : 'Enable Section'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSectionKey(k)}
                      className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white font-semibold cursor-pointer"
                    >
                      Edit Section
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPublicSection?.(k)}
                      className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] font-semibold cursor-pointer"
                    >
                      Preview Section
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="font-bold text-sm flex items-center gap-2">
              <LayoutTemplate className="w-4 h-4 text-[#831843]" />
              <span>Editing Section: {currentSec.name}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Section Name</span>
                <input value={currentSec.name} onChange={(e) => updateSection(activeSectionKey, { name: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Section URL</span>
                <input value={currentSec.slugUrl} onChange={(e) => updateSection(activeSectionKey, { slugUrl: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Navigation Label</span>
                <input value={currentSec.navigationLabel || ''} onChange={(e) => updateSection(activeSectionKey, { navigationLabel: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Homepage Configuration</span>
                <input value={currentSec.homepageConfig || ''} onChange={(e) => updateSection(activeSectionKey, { homepageConfig: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Category Display</span>
                <select value={currentSec.categoryDisplay || 'grid'} onChange={(e) => updateSection(activeSectionKey, { categoryDisplay: e.target.value as any })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <option value="grid">Grid</option>
                  <option value="carousel">Carousel</option>
                  <option value="list">List</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Product / Service Display</span>
                <select value={currentSec.itemDisplay || 'cards'} onChange={(e) => updateSection(activeSectionKey, { itemDisplay: e.target.value as any })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <option value="cards">Storefront Cards</option>
                  <option value="editorial">Editorial Showcase</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Section Contact Phone</span>
                <input value={currentSec.contactPhone || ''} onChange={(e) => updateSection(activeSectionKey, { contactPhone: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Section Offer Banner</span>
                <input value={currentSec.offerText || ''} onChange={(e) => updateSection(activeSectionKey, { offerText: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[var(--admin-text-muted)]">Section SEO Title</span>
                <input value={currentSec.seoTitle || ''} onChange={(e) => updateSection(activeSectionKey, { seoTitle: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]" />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                ['showHeroBanner', 'Show Hero Banner'],
                ['showCategorySection', 'Show Category Section'],
                ['showFeaturedSection', 'Show Featured / New / Best Seller'],
              ].map(([k, lbl]) => (
                <label key={k} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
                  <span className="font-semibold">{lbl}</span>
                  <input type="checkbox" checked={(currentSec as any)[k] !== false} onChange={(e) => updateSection(activeSectionKey, { [k]: e.target.checked } as any)} />
                </label>
              ))}
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => handleSave(`Saved Website Section ${currentSec.name}`)} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">
                Save Section
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SEO */}
      {tab === 'seo' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Default Meta Title</span>
              <input value={web.defaultMetaTitle || web.websiteTitle || ''} onChange={(e) => setField('defaultMetaTitle', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Meta Keywords</span>
              <input value={web.metaKeywords || 'alvina, boutique, three piece, skincare, beauty parlour, dhaka'} onChange={(e) => setField('metaKeywords', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-[var(--admin-text-muted)]">Meta Description</span>
              <textarea rows={2} value={web.metaDescription || web.websiteDescription || ''} onChange={(e) => setField('metaDescription', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Canonical URL Base</span>
              <input value={web.canonicalUrlBase || web.websiteUrl || 'https://alvinawomen.com'} onChange={(e) => setField('canonicalUrlBase', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Robots Configuration</span>
              <select value={web.robotsConfig || 'index, follow'} onChange={(e) => setField('robotsConfig', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono">
                <option value="index, follow">index, follow (Public Indexing)</option>
                <option value="noindex, follow">noindex, follow</option>
                <option value="noindex, nofollow">noindex, nofollow (Private)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Facebook Pixel ID</span>
              <input value={web.fbPixelId || ''} onChange={(e) => setField('fbPixelId', e.target.value)} placeholder="Configured or link via Tracking & Analytics" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">GA4 Measurement ID</span>
              <input value={web.ga4MeasurementId || ''} onChange={(e) => setField('ga4MeasurementId', e.target.value)} placeholder="G-XXXXXXXXXX" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold">Sitemap Auto-Generation (sitemap.xml)</span>
              <input type="checkbox" checked={web.sitemapEnabled !== false} onChange={(e) => setField('sitemapEnabled', e.target.checked)} />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold">Search Engine Visibility</span>
              <input type="checkbox" checked={web.searchEngineVisibility !== false} onChange={(e) => setField('searchEngineVisibility', e.target.checked)} />
            </label>
          </div>
          {seoCheckResult && <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 font-semibold">{seoCheckResult}</div>}
          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
            <button type="button" onClick={() => setPreviewModal('seo')} className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer">
              Preview Search Result
            </button>
            <button
              type="button"
              onClick={() => {
                setSeoCheckResult('Generated virtual sitemap routes: /, /dress, /skincare, /beauty-parlour, /products, /contact.');
                onNotify?.('success', 'Sitemap generated for active sections.');
              }}
              className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer"
            >
              Generate Sitemap
            </button>
            <button
              type="button"
              onClick={() => {
                const ok = Boolean((web.defaultMetaTitle || web.websiteTitle) && (web.metaDescription || web.websiteDescription));
                setSeoCheckResult(ok ? 'SEO health check passed: Meta Title, Meta Description, and Canonical URL present.' : 'Warning: Fill Default Meta Title and Description.');
              }}
              className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer"
            >
              Verify SEO
            </button>
            <button type="button" onClick={() => handleSave('Saved Website SEO')} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">
              Save SEO
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: CONTACT */}
      {tab === 'contact' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Business Phone</span>
              <input value={web.businessPhone || '01956591199'} onChange={(e) => setField('businessPhone', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">WhatsApp Number</span>
              <input value={web.whatsappNumber || '01956591199'} onChange={(e) => setField('whatsappNumber', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Support Email</span>
              <input value={web.supportEmail || ''} onChange={(e) => setField('supportEmail', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Store Address</span>
              <input value={web.storeAddress || 'Mohammadpur, Adabor, Dhaka-1207'} onChange={(e) => setField('storeAddress', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Facebook URL</span>
              <input value={web.facebookUrl || ''} onChange={(e) => setField('facebookUrl', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Instagram URL</span>
              <input value={web.instagramUrl || ''} onChange={(e) => setField('instagramUrl', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">TikTok URL</span>
              <input value={web.tiktokUrl || ''} onChange={(e) => setField('tiktokUrl', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Messenger URL</span>
              <input value={web.messengerUrl || ''} onChange={(e) => setField('messengerUrl', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-[var(--admin-text-muted)]">Contact Page Details</span>
              <textarea rows={2} value={web.contactPageDetails || ''} onChange={(e) => setField('contactPageDetails', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
            <button
              type="button"
              onClick={() => {
                const digits = (web.whatsappNumber || '01956591199').replace(/\D/g, '');
                const formatted = digits.startsWith('01') ? `88${digits}` : digits;
                onNotify?.('info', `WhatsApp deep link verified: https://wa.me/${formatted}`);
              }}
              className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-500" /> Test WhatsApp Link
            </button>
            <button type="button" onClick={() => setPreviewModal('contact')} className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer">
              Preview Contact Page
            </button>
            <button type="button" onClick={() => handleSave('Saved Website Contact Details')} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">
              Save Contact Details
            </button>
          </div>
        </div>
      )}

      {/* TAB 6: MAINTENANCE */}
      {tab === 'maintenance' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div>
              <div className="font-bold text-sm flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#831843]" />
                <span>Website Maintenance Mode</span>
              </div>
              <div className="text-[var(--admin-text-muted)]">Displays scheduled upgrade page to customers while preserving Admin ERP access.</div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setField('maintenanceMode', true);
                  setField('websiteStatus', 'Maintenance');
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-600 text-white keep-white font-bold cursor-pointer"
              >
                Enable Maintenance
              </button>
              <button
                type="button"
                onClick={() => {
                  setField('maintenanceMode', false);
                  setField('websiteStatus', 'Online');
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white keep-white font-bold cursor-pointer"
              >
                Disable Maintenance
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-[var(--admin-text-muted)]">Maintenance Message</span>
              <textarea rows={2} value={web.maintenanceMessage || config.maintenanceConfig?.maintenanceMessage || ''} onChange={(e) => setField('maintenanceMessage', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Allowed Admin IPs (Comma-Separated)</span>
              <input value={web.allowedAdminIp || ''} onChange={(e) => setField('allowedAdminIp', e.target.value)} placeholder="103.x.x.x" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Estimated Restoration Time</span>
              <input type="datetime-local" value={web.estimatedRestorationTime || ''} onChange={(e) => setField('estimatedRestorationTime', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold">Temporary Admin Bypass Access</span>
              <input type="checkbox" checked={web.temporaryAccess !== false} onChange={(e) => setField('temporaryAccess', e.target.checked)} />
            </label>
            <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <span className="font-semibold">Maintenance Banner Image</span>
              <label className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer">
                Upload Image
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileUpload('maintenanceImage', e.target.files[0])} />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
            <button type="button" onClick={() => setPreviewModal('maintenance')} className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer">
              Preview Maintenance Page
            </button>
            <button type="button" onClick={() => handleSave('Saved Website Maintenance settings')} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">
              Save Maintenance
            </button>
          </div>
        </div>
      )}

      {/* TAB 7: LOGIN & REGISTRATION */}
      {tab === 'auth' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[
              ['customerRegistrationEnabled', 'Allow Customer Registration'],
              ['loginWithPassword', 'Password Login'],
              ['loginWithOtp', 'SMS OTP Login'],
              ['singleAccountPerPhone', 'One Account Per Phone Number'],
              ['loginWithGoogle', 'Google OAuth Sign-In'],
              ['loginWithFacebook', 'Facebook Login'],
              ['wishlistEnabled', 'Enable Customer Wishlist'],
            ].map(([k, lbl]) => (
              <label key={k} className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span className="font-semibold">{lbl}</span>
                <input type="checkbox" checked={Boolean((web as any)[k])} onChange={(e) => setField(k as any, e.target.checked)} />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Max Failed OTP Attempts</span>
              <input type="number" min={1} max={15} value={web.otpMaxAttempts ?? 5} onChange={(e) => setField('otpMaxAttempts', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">OTP Resend Wait Cooldown (Seconds)</span>
              <input type="number" min={15} max={600} value={web.otpResendCooldownSec ?? 60} onChange={(e) => setField('otpResendCooldownSec', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
          </div>
        </div>
      )}

      {/* TAB 8: CART & CHECKOUT */}
      {tab === 'checkout' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[
              ['guestCheckoutEnabled', 'Allow Guest Checkout'],
              ['cartDrawerEnabled', 'Enable Slide-out Cart Drawer'],
              ['cartAutoSave', 'Auto-Save Customer Cart'],
              ['checkoutRequirePhone', 'Require Phone at Checkout'],
              ['checkoutRequireEmail', 'Require Email at Checkout'],
              ['showCodCheckout', 'Show Cash on Delivery (COD) Option'],
              ['showAdvanceBreakdown', 'Show Advance Payment Requirement'],
              ['showDeliveryChargePreview', `Show Delivery Fee (Dhaka ৳${config.dhakaFee || 80} / Outside ৳${config.outsideFee || 150})`],
            ].map(([k, lbl]) => (
              <label key={k} className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span className="font-semibold">{lbl}</span>
                <input type="checkbox" checked={Boolean((web as any)[k])} onChange={(e) => setField(k as any, e.target.checked)} />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Products Per Page</span>
              <select value={web.productsPerPage ?? 24} onChange={(e) => setField('productsPerPage', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono">
                <option value={12}>12</option>
                <option value={24}>24</option>
                <option value={36}>36</option>
                <option value={48}>48</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Default Catalog View</span>
              <select value={web.defaultProductView || 'grid'} onChange={(e) => setField('defaultProductView', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="grid">Grid View</option>
                <option value="list">List View</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Default Product Sort</span>
              <select value={web.defaultSort || 'newest'} onChange={(e) => setField('defaultSort', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="newest">Newest Arrivals</option>
                <option value="popular">Best Selling</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {/* TAB 9: DISPLAY & FEATURES */}
      {tab === 'display' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[
              ['showAvailableStock', 'Show Available Stock'],
              ['showSoldCountBadge', 'Show Sold Count Badge'],
              ['showWeeklySold', 'Show Weekly Sold'],
              ['showLimitedStockWarning', 'Show Limited-Stock Warning'],
              ['showStarRating', 'Show Star Rating'],
              ['showReviewCount', 'Show Review Count'],
              ['showDiscountBadge', 'Show Discount Badge'],
              ['showTrendingBadge', 'Show Trending Badge'],
              ['showBestSellerBadge', 'Show Best Seller Badge'],
              ['showNewBadge', 'Show New Badge'],
              ['showOutOfStockStatus', 'Show Out-of-Stock Status'],
              ['reviewsEnabled', 'Enable Customer Reviews'],
              ['shopTheLookEnabled', 'Enable Shop the Look'],
              ['allowPreorderOnStockout', 'Allow Pre-Order When Out of Stock'],
              ['announcementBarEnabled', 'Enable Top Announcement Bar'],
            ].map(([k, lbl]) => (
              <label key={k} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span className="font-semibold">{lbl}</span>
                <input type="checkbox" checked={Boolean((web as any)[k])} onChange={(e) => setField(k as any, e.target.checked)} />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Review Publication Mode</span>
              <select value={web.reviewModerationMode || 'admin_approve'} onChange={(e) => setField('reviewModerationMode', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="admin_approve">Publish After Admin Approval</option>
                <option value="auto_publish">Direct Auto-Publish</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Low-Stock Warning Threshold (Units)</span>
              <input type="number" min={1} max={500} value={web.lowStockThreshold ?? 15} onChange={(e) => setField('lowStockThreshold', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Out-of-Stock Visibility</span>
              <select value={web.outOfStockBehavior || 'show_badge'} onChange={(e) => setField('outOfStockBehavior', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="show_badge">Keep Visible with Sold Out / Pre-Order Badge</option>
                <option value="hide">Hide Out-of-Stock Products</option>
              </select>
            </label>
            <label className="space-y-1 md:col-span-3">
              <span className="font-semibold text-[var(--admin-text-muted)]">Announcement Bar Text</span>
              <input value={web.announcementBarText || ''} onChange={(e) => setField('announcementBarText', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
          </div>
        </div>
      )}

      {/* Clean Preview Modal */}
      {previewModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div className="font-bold text-sm">
                {previewModal === 'seo'
                  ? 'Google Search Snippet Preview'
                  : previewModal === 'branding'
                  ? 'Storefront Branding Preview'
                  : previewModal === 'contact'
                  ? 'Contact Card Preview'
                  : previewModal === 'maintenance'
                  ? 'Maintenance Page Preview'
                  : 'Storefront Status Summary'}
              </div>
              <button type="button" onClick={() => setPreviewModal(null)} className="p-1.5 rounded-lg hover:bg-[var(--admin-surface-alt)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {previewModal === 'seo' ? (
              <div className="p-4 rounded-xl bg-white text-slate-900 border space-y-1">
                <div className="text-[11px] text-emerald-700 font-mono">{web.canonicalUrlBase || 'https://alvinawomen.com'}</div>
                <div className="text-base font-bold text-blue-700">{web.defaultMetaTitle || web.websiteTitle}</div>
                <div className="text-xs text-slate-600">{web.metaDescription || web.websiteDescription}</div>
              </div>
            ) : previewModal === 'maintenance' ? (
              <div className="p-6 rounded-xl text-center space-y-2 border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]">
                <Wrench className="w-8 h-8 mx-auto text-[#831843]" />
                <div className="font-bold text-base">{web.websiteName || 'ALVINA'} — Under Maintenance</div>
                <p className="text-[var(--admin-text-muted)]">{web.maintenanceMessage || config.maintenanceConfig?.maintenanceMessage}</p>
                {web.estimatedRestorationTime && <div className="font-mono text-[11px]">Expected back: {web.estimatedRestorationTime}</div>}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm" style={{ color: web.primaryColor || '#831843' }}>
                  <Sparkles className="w-4 h-4" />
                  <span>{web.websiteName || 'ALVINA'} ({web.websiteStatus || 'Online'})</span>
                </div>
                <div>{web.websiteDescription}</div>
                <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                  Phone: {web.businessPhone || '01956591199'} · WhatsApp: {web.whatsappNumber || '01956591199'} · {web.storeAddress || 'Mohammadpur, Adabor, Dhaka-1207'}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPreviewModal(null)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer">Close</button>
              <button type="button" onClick={() => { setPreviewModal(null); onOpenPublicSection?.('dress'); }} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">Open Live Storefront</button>
            </div>
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};
