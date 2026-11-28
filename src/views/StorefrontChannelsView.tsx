import React, { useState, useEffect } from 'react';
import { TrackingPixel, SystemConfig, Language } from '../types';
import {
  Target,
  Palette,
  Plus,
  X,
  Globe,
  Trash2,
  Edit2,
  CheckCircle2,
  Zap,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';
import { testPixelIntegrationOnServer } from '../services/api/backendSyncService';

const MetaLogoSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M6.8 6.5C4.5 6.5 2.5 9.2 2.5 12.6C2.5 15.8 4.2 17.5 6.3 17.5C8.3 17.5 9.6 15.6 11.1 12.8L12 11.1L12.9 12.8C14.4 15.6 15.7 17.5 17.7 17.5C19.8 17.5 21.5 15.8 21.5 12.6C21.5 9.2 19.5 6.5 17.2 6.5C15.3 6.5 13.8 8.1 12 11.1C10.2 8.1 8.7 6.5 6.8 6.5Z"
      stroke="#1877F2"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const GoogleAnalyticsSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <rect x="16" y="3" width="4" height="18" rx="2" fill="#F9AB00" />
    <rect x="10" y="9" width="4" height="12" rx="2" fill="#E37400" />
    <circle cx="6" cy="18.5" r="2.2" fill="#E37400" />
  </svg>
);

const GoogleAdsSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path d="M4 18.5L10.5 5.5C11.2 4.1 12.8 4.1 13.5 5.5L20 18.5" stroke="#4285F4" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M4 18.5L10.5 5.5" stroke="#FBBC04" strokeWidth="3.2" strokeLinecap="round" />
    <circle cx="5" cy="18.5" r="2.3" fill="#34A853" />
  </svg>
);

const TikTokLogoSvg: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M14.5 4V14.8C14.5 17.1 12.7 19 10.4 19C8.1 19 6.3 17.1 6.3 14.8C6.3 12.5 8.1 10.7 10.4 10.7C11 10.7 11.5 10.8 12 11V7.6C11.5 7.5 11 7.4 10.4 7.4C6.3 7.4 3 10.7 3 14.8C3 18.9 6.3 22 10.4 22C14.5 22 17.8 18.9 17.8 14.8V9.4C19 10.3 20.4 10.8 21.8 10.8V7.5C19.5 7.3 17.8 5.6 17.6 3.5H14.5V4Z"
      fill="#25F4EE"
    />
    <path
      d="M14.5 4V14.8C14.5 17.1 12.7 19 10.4 19C8.1 19 6.3 17.1 6.3 14.8C6.3 12.5 8.1 10.7 10.4 10.7"
      stroke="#FE2C55"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

function renderPlatformLogo(platform: string) {
  const lower = platform.toLowerCase();
  if (lower.includes('tiktok')) return <TikTokLogoSvg className="w-5 h-5" />;
  if (lower.includes('google ads')) return <GoogleAdsSvg className="w-5 h-5" />;
  if (lower.includes('google') || lower.includes('ga4') || lower.includes('tag manager')) {
    return <GoogleAnalyticsSvg className="w-5 h-5" />;
  }
  return <MetaLogoSvg className="w-5 h-5" />;
}

function maskToken(token?: string): string {
  if (!token) return 'Not configured';
  if (token.length <= 10) return '••••••••••';
  return `${token.slice(0, 4)}••••••••••••${token.slice(-4)}`;
}

interface StorefrontChannelsViewProps {
  pixels: TrackingPixel[];
  config: SystemConfig;
  onSavePixel: (tp: TrackingPixel) => void;
  onDeletePixel?: (id: number) => void;
  onSaveConfig: (cfg: SystemConfig) => void;
  initialTab?: 'pixels' | 'theme';
  lang?: Language;
}

export const StorefrontChannelsView: React.FC<StorefrontChannelsViewProps> = ({
  pixels,
  config,
  onSavePixel,
  onDeletePixel,
  onSaveConfig,
  initialTab = 'pixels',
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<'pixels' | 'theme'>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // Pixel Form Modal State
  const [isPixelModalOpen, setIsPixelModalOpen] = useState(false);
  const [editingPixelId, setEditingPixelId] = useState<number | null>(null);
  const [pixelPlatform, setPixelPlatform] = useState<string>('Facebook Meta Pixel');
  const [pixelId, setPixelId] = useState('');
  const [fbPageName, setFbPageName] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [channelType, setChannelType] = useState<'Website' | 'Landing Page' | 'Facebook Page' | 'Multiple'>('Website');
  const [conversionsApiToken, setConversionsApiToken] = useState('');
  const [showCapiToken, setShowCapiToken] = useState(false);
  const [testEventCode, setTestEventCode] = useState('');
  const [activeEvents, setActiveEvents] = useState<string[]>([
    'PageView',
    'ViewContent',
    'AddToCart',
    'InitiateCheckout',
    'Purchase',
  ]);
  const [pixelStatus, setPixelStatus] = useState<'Active' | 'Paused'>('Active');
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [isTestingPixel, setIsTestingPixel] = useState(false);
  const [pixelError, setPixelError] = useState<string | null>(null);
  const [confirmDeletePixel, setConfirmDeletePixel] = useState<TrackingPixel | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDeletePixel) setConfirmDeletePixel(null);
        else if (isPixelModalOpen) setIsPixelModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmDeletePixel, isPixelModalOpen]);

  const [currency, setCurrency] = useState(config.currencySymbol || '৳');

  const standardEventsList = [
    'PageView',
    'ViewContent',
    'AddToCart',
    'InitiateCheckout',
    'Purchase',
    'Lead',
    'Contact',
    'Search',
  ];

  const toggleEventSelection = (eventName: string) => {
    setActiveEvents((prev) =>
      prev.includes(eventName) ? prev.filter((e) => e !== eventName) : [...prev, eventName]
    );
  };

  const openAddPixel = () => {
    setEditingPixelId(null);
    setPixelPlatform('Facebook Meta Pixel');
    setPixelId('');
    setFbPageName('ALVINA Official');
    setTargetUrl('https://alvinadress.com');
    setChannelType('Website');
    setConversionsApiToken('');
    setShowCapiToken(false);
    setTestEventCode('');
    setActiveEvents(['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase', 'Lead']);
    setPixelStatus('Active');
    setTestResult(null);
    setPixelError(null);
    setIsPixelModalOpen(true);
  };

  const openEditPixel = (px: TrackingPixel) => {
    setEditingPixelId(px.id);
    setPixelPlatform(px.platform);
    setPixelId(px.pixelId);
    setFbPageName(px.fbPageName || '');
    setTargetUrl(px.targetUrl || '');
    setChannelType(px.channelType || 'Website');
    setConversionsApiToken(px.conversionsApiToken || '');
    setShowCapiToken(false);
    setTestEventCode(px.testEventCode || '');
    setActiveEvents(px.eventTracking ? [...px.eventTracking] : ['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase']);
    setPixelStatus(px.status);
    setTestResult(null);
    setPixelError(null);
    setIsPixelModalOpen(true);
  };

  const handleTestPixelEvent = async () => {
    if (!pixelId.trim()) {
      setTestResult({ ok: false, message: 'Enter a valid Pixel / Measurement ID before dispatching a test event.' });
      return;
    }
    setIsTestingPixel(true);
    setTestResult(null);
    const res = await testPixelIntegrationOnServer({
      platform: pixelPlatform,
      pixelId: pixelId.trim(),
      eventName: 'Purchase',
    });
    setIsTestingPixel(false);
    if (res.ok) {
      sounds.playBeep();
      setTestResult({
        ok: true,
        message: `Verified on Server · Event ID: ${res.eventId || 'evt_ok'} · Deduplication: ${res.deduplicated ? 'Enabled' : 'Standard'}`,
      });
    } else {
      setTestResult({
        ok: false,
        message: 'Server rejected test event payload. Verify Pixel ID and session authentication.',
      });
    }
  };

  const handlePixelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pixelId.trim()) {
      setPixelError('Please provide a valid Pixel or Measurement ID.');
      return;
    }
    setPixelError(null);

    const tp: TrackingPixel = {
      id: editingPixelId ? editingPixelId : Date.now(),
      platform: pixelPlatform,
      pixelId: pixelId.trim(),
      fbPageName: fbPageName.trim(),
      targetUrl: targetUrl.trim(),
      channelType,
      conversionsApiToken: conversionsApiToken.trim(),
      testEventCode: testEventCode.trim(),
      eventTracking: activeEvents,
      status: pixelStatus,
      lastVerified: new Date().toISOString().slice(0, 19).replace('T', ' '),
    };

    sounds.playCashRegister();
    onSavePixel(tp);
    setIsPixelModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-center text-[#60A5FA]">
            {tab === 'pixels' ? <Target className="w-5 h-5" /> : <Palette className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--admin-text)]">
              {tab === 'pixels'
                ? isBn ? 'পিক্সেল ও অ্যানালিটিক্স' : 'Tracking & Analytics'
                : isBn ? 'কারেন্সি ও স্টোর সেটিংস' : 'Currency Settings'}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'pixels' && (
            <button
              type="button"
              onClick={openAddPixel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'নতুন ট্র্যাকিং পিক্সেল' : 'Add Tracking Pixel'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex border-b border-[var(--admin-border)] text-xs font-bold gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setTab('pixels')}
          className={`pb-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            tab === 'pixels'
              ? 'border-[#2563EB] text-[var(--admin-text)]'
              : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
          }`}
        >
          <Target className="w-4 h-4 text-[#60A5FA]" />
          <span>{isBn ? `পিক্সেল ও CAPI ট্র্যাকিং (${pixels.length})` : `Pixels & CAPI (${pixels.length})`}</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('theme')}
          className={`pb-3 px-4 flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            tab === 'theme'
              ? 'border-[#2563EB] text-[var(--admin-text)]'
              : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
          }`}
        >
          <Palette className="w-4 h-4 text-amber-400" />
          <span>{isBn ? 'কারেন্সি ও সেটিংস' : 'Currency Settings'}</span>
        </button>
      </div>

      {/* PIXEL ADD / EDIT MODAL */}
      {isPixelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 alvina-modal-backdrop overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 my-6">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2.5">
                {renderPlatformLogo(pixelPlatform)}
                <h3 className="text-base font-bold text-[var(--admin-text)]">
                  {editingPixelId
                    ? isBn ? 'পিক্সেল ও CAPI কনফিগারেশন এডিট' : 'Edit Pixel & Conversions API'
                    : isBn ? 'নতুন ট্র্যাকিং পিক্সেল কানেক্ট' : 'Connect Marketing Pixel & CAPI'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPixelModalOpen(false)}
                className="p-1 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {pixelError && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs">
                {pixelError}
              </div>
            )}

            <form onSubmit={handlePixelSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1.5 font-medium">Platform *</label>
                  <select
                    value={pixelPlatform}
                    onChange={(e) => setPixelPlatform(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                  >
                    <option value="Facebook Meta Pixel">Meta Pixel & Conversions API (CAPI)</option>
                    <option value="Google Analytics 4">Google Analytics 4 (GA4)</option>
                    <option value="Google Ads">Google Ads Conversion Tracking</option>
                    <option value="TikTok Pixel">TikTok Pixel & Events API</option>
                    <option value="Google Tag Manager">Google Tag Manager (GTM)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                    Pixel / Measurement / Conversion ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={pixelId}
                    onChange={(e) => setPixelId(e.target.value)}
                    placeholder="e.g. 182930491029482 or G-XXXXXXXXXX"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1.5 font-medium">Channel Destination</label>
                  <select
                    value={channelType}
                    onChange={(e) => setChannelType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  >
                    <option value="Website">Website Domain</option>
                    <option value="Landing Page">Landing Page Funnel</option>
                    <option value="Facebook Page">Facebook Page</option>
                    <option value="Multiple">All Storefront Channels</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1.5 font-medium">Account / Page Label</label>
                  <input
                    type="text"
                    value={fbPageName}
                    onChange={(e) => setFbPageName(e.target.value)}
                    placeholder="ALVINA Official"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1.5 font-medium">Domain / Landing URL</label>
                  <input
                    type="text"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="https://alvinadress.com"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
                  />
                </div>
              </div>

              {/* CAPI Token & Server Test */}
              <div className="space-y-3 p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[var(--admin-text)] font-medium">
                      Server-side API / CAPI Access Token (Masked)
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowCapiToken((s) => !s)}
                      className="text-[11px] text-[#60A5FA] flex items-center gap-1 cursor-pointer"
                    >
                      {showCapiToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{showCapiToken ? 'Mask Token' : 'Reveal Token'}</span>
                    </button>
                  </div>
                  <input
                    type={showCapiToken ? 'text' : 'password'}
                    value={conversionsApiToken}
                    onChange={(e) => setConversionsApiToken(e.target.value)}
                    placeholder="Paste Conversions API / Events API token..."
                    autoComplete="off"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono text-[11px]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3">
                  <div className="flex-1">
                    <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                      Test Event Code (Optional)
                    </label>
                    <input
                      type="text"
                      value={testEventCode}
                      onChange={(e) => setTestEventCode(e.target.value)}
                      placeholder="e.g. TEST84201"
                      className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={isTestingPixel}
                    onClick={handleTestPixelEvent}
                    className="px-4 py-2 rounded-xl font-bold bg-[#0F2342] text-white hover:bg-[#173461] border border-[#2563EB]/40 flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Zap className="w-3.5 h-3.5 text-[#60A5FA]" />
                    <span>{isTestingPixel ? 'Dispatching...' : 'Send Server Test Event'}</span>
                  </button>
                </div>

                {testResult && (
                  <div
                    className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                      testResult.ok
                        ? 'bg-[var(--admin-success-bg)] border-emerald-500/40 text-[var(--admin-success-text)]'
                        : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{testResult.message}</span>
                  </div>
                )}
              </div>

              {/* Standard Event Checkboxes */}
              <div>
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                  Active Standard Events & Deduplication:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {standardEventsList.map((ev) => {
                    const checked = activeEvents.includes(ev);
                    return (
                      <label
                        key={ev}
                        className={`p-2 rounded-lg border flex items-center gap-2 cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#0F2342] border-[#2563EB] text-white font-bold'
                            : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleEventSelection(ev)}
                          className="w-4 h-4 rounded accent-[#2563EB] cursor-pointer"
                        />
                        <span>{ev}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Status & Submit */}
              <div className="flex items-center justify-between pt-3 border-t border-[var(--admin-border)]">
                <div className="flex items-center gap-2">
                  <span className="text-[var(--admin-text-muted)]">Status:</span>
                  <select
                    value={pixelStatus}
                    onChange={(e) => setPixelStatus(e.target.value as any)}
                    className="px-2.5 py-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Paused">Paused</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPixelModalOpen(false)}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors shadow-sm cursor-pointer"
                  >
                    {editingPixelId ? 'Save Changes' : 'Connect Pixel'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 1. PIXELS TAB MAIN VIEW */}
      {tab === 'pixels' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pixels.map((px) => (
              <div
                key={px.id}
                className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm space-y-3 flex flex-col justify-between transition-all"
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-center shrink-0">
                        {renderPlatformLogo(px.platform)}
                      </div>
                      <div>
                        <span className="font-bold text-[var(--admin-text)] text-sm block">{px.platform}</span>
                        {px.channelType && (
                          <span className="text-[10px] text-[#60A5FA] font-semibold">{px.channelType}</span>
                        )}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        px.status === 'Active'
                          ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border border-emerald-500/30'
                          : 'bg-[var(--admin-warning-bg)] text-amber-300 border border-amber-600/30'
                      }`}
                    >
                      {px.status}
                    </span>
                  </div>

                  {(px.fbPageName || px.targetUrl) && (
                    <div className="mt-3 p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs space-y-1">
                      {px.fbPageName && (
                        <div className="flex items-center gap-1.5 text-[var(--admin-text)] font-medium">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                          <span className="truncate">{px.fbPageName}</span>
                        </div>
                      )}
                      {px.targetUrl && (
                        <div className="flex items-center gap-1.5 text-[var(--admin-text-muted)] font-mono text-[11px]">
                          <Globe className="w-3 h-3 text-[#60A5FA] shrink-0" />
                          <span className="truncate">{px.targetUrl}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mt-3 space-y-1.5">
                    <div>
                      <span className="text-[11px] text-[var(--admin-text-muted)]">Pixel / Measurement ID:</span>
                      <div className="font-mono text-xs font-bold text-[var(--admin-text)] mt-0.5 select-all">
                        {px.pixelId}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--admin-text-muted)]">
                      <span>CAPI / Server Token:</span>
                      <span className="font-mono">{maskToken(px.conversionsApiToken)}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--admin-border)]/60 mt-3">
                    <span className="text-[11px] text-[var(--admin-text)] block mb-1">Active Events & Dedup:</span>
                    <div className="flex flex-wrap gap-1">
                      {px.eventTracking?.map((ev, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] text-[10px] font-medium">
                          {ev}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--admin-border)] flex items-center justify-between text-xs">
                  <span className="text-[10px] text-[var(--admin-text-muted)] font-mono">
                    {px.lastVerified ? `Verified: ${px.lastVerified.slice(0, 10)}` : 'Event Dedup Active'}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditPixel(px)}
                      className="p-1.5 rounded-lg text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] transition-colors cursor-pointer"
                      title="Edit Pixel"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {onDeletePixel && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeletePixel(px)}
                        className="p-1.5 rounded-lg text-rose-400 hover:text-rose-300 hover:bg-[var(--admin-error-bg)] transition-colors cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. THEME & CURRENCY TAB */}
      {tab === 'theme' && (
        <div className="p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm space-y-5 max-w-xl">
          <h3 className="font-bold text-[var(--admin-text)] text-base pb-3 border-b border-[var(--admin-border)]">
            {isBn ? 'কারেন্সি ও ব্র্যান্ড কনফিগারেশন' : 'Currency & Brand Configuration'}
          </h3>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                {isBn ? 'প্রধান কারেন্সি প্রতীক (Currency Symbol)' : 'Primary Currency Symbol'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['৳ (BDT)', '$ (USD)', '£ (GBP)'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      const sym = c.charAt(0);
                      setCurrency(sym);
                      onSaveConfig({ ...config, currencySymbol: sym });
                    }}
                    className={`py-2 px-3 rounded-xl font-bold border transition-colors cursor-pointer ${
                      currency === c.charAt(0)
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <span className="text-[11px] text-emerald-400">Currency settings saved automatically</span>
            </div>
          </div>
        </div>
      )}

      {confirmDeletePixel && onDeletePixel && (
        <div
          className="fixed inset-0 z-50 alvina-modal-backdrop flex items-center justify-center p-4"
          onClick={() => setConfirmDeletePixel(null)}
        >
          <div
            className="w-full max-w-md p-5 rounded-2xl bg-[var(--admin-surface)] border border-rose-500/40 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Delete Tracking Pixel</h3>
            <p className="text-xs text-[var(--admin-text)]">
              Are you sure you want to remove Pixel #{confirmDeletePixel.pixelId}?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeletePixel(null)}
                className="px-3.5 py-2 rounded-xl text-xs bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeletePixel(confirmDeletePixel.id);
                  setConfirmDeletePixel(null);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
