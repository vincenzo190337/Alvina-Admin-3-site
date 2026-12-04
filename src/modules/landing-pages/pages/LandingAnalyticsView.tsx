import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Download,
  FileSpreadsheet,
  FlaskConical,
  Globe,
  Monitor,
  Pause,
  Play,
  Plus,
  Printer,
  Smartphone,
  Square,
  Tablet,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  AbTestableElement,
  BeautyBooking,
  LandingAbExperiment,
  LandingAnalyticsEvent,
  LandingLeadSubmission,
  LandingPage,
  Language,
  MarketingCampaign,
  Order,
  Product,
  SystemConfig,
} from '../../../types';
import {
  AnalyticsDatePreset,
  computeLandingAnalytics,
  exportLandingAnalyticsCsv,
  exportLandingAnalyticsExcel,
  printLandingAnalyticsPdf,
} from '../services/landingAnalyticsService';
import { permissionService } from '../../../services/permissions/permissionsService';
import { toastManager } from '../../../services/notifications/toastManager';

export interface LandingAnalyticsViewProps {
  landings: LandingPage[];
  analyticsEvents: LandingAnalyticsEvent[];
  orders: Order[];
  products: Product[];
  landingLeads?: LandingLeadSubmission[];
  beautyBookings?: BeautyBooking[];
  landingAbExperiments?: LandingAbExperiment[];
  campaigns?: MarketingCampaign[];
  config?: SystemConfig;
  onSaveLanding: (landing: LandingPage) => void;
  onSaveLandingAbExperiment?: (exp: LandingAbExperiment) => void | Promise<void>;
  onUpdateLandingAbStatus?: (id: string, status: LandingAbExperiment['status']) => void | Promise<void>;
  onSelectLandingAbWinner?: (id: string, winner: 'A' | 'B', applyToPage?: boolean) => void | Promise<void>;
  onOpenBuilder?: (landing: LandingPage) => void;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

type AnalyticsTab = 'overview' | 'pages' | 'traffic' | 'conversions' | 'reports' | 'ab_testing';

const TESTABLE_ELEMENTS: AbTestableElement[] = [
  'Headline',
  'Hero Image',
  'Banner',
  'CTA Button',
  'Colors',
  'Product Arrangement',
  'Offers',
  'Forms',
  'Page Layout',
];

const AUDIENCE_OPTIONS: LandingAbExperiment['targetAudience'][] = [
  'All Visitors',
  'New Visitors',
  'Mobile Users',
  'Desktop Users',
  'Campaign Traffic',
];

const GOAL_OPTIONS: LandingAbExperiment['conversionGoal'][] = [
  'Order Completed',
  'Form Submission',
  'Booking Completed',
  'CTA Click',
];

function mapSectionFromLanding(raw?: string): LandingAbExperiment['websiteSection'] {
  if (raw === 'Dress' || raw === 'Skincare' || raw === 'Beauty Parlour' || raw === 'General') return raw;
  const low = String(raw || '').toLowerCase();
  if (low === 'dress') return 'Dress';
  if (low === 'skincare') return 'Skincare';
  if (low === 'beauty_parlour') return 'Beauty Parlour';
  return 'General';
}

export const LandingAnalyticsView: React.FC<LandingAnalyticsViewProps> = ({
  landings,
  analyticsEvents,
  orders,
  products,
  landingLeads = [],
  beautyBookings = [],
  landingAbExperiments = [],
  campaigns = [],
  config,
  onSaveLandingAbExperiment,
  onUpdateLandingAbStatus,
  onSelectLandingAbWinner,
  userRole = 'Admin',
  userName = 'Admin Staff',
  staffGrantedPermissions,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const canManageAb = permissionService.hasPermission(
    userRole,
    'landing_pages.ab_testing.manage',
    staffGrantedPermissions
  );

  const [activeTab, setActiveTab] = useState<AnalyticsTab>('overview');
  const [datePreset, setDatePreset] = useState<AnalyticsDatePreset>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [filterPageId, setFilterPageId] = useState<number | 'all'>('all');
  const [filterCampaign, setFilterCampaign] = useState<string>('all');
  const [compareIds, setCompareIds] = useState<number[]>([]);

  // Simplified A/B Experiment create/winner state
  const [showCreateExpModal, setShowCreateExpModal] = useState(false);
  const [confirmWinnerExp, setConfirmWinnerExp] = useState<{
    exp: LandingAbExperiment;
    winner: 'A' | 'B';
    applyToPage: boolean;
  } | null>(null);

  const activeLandings = useMemo(() => landings.filter((l) => !l.deletedAt), [landings]);
  const ga4Connected = Boolean(
    (config as any)?.websiteConfig?.ga4MeasurementId ||
      (config as any)?.ga4MeasurementId ||
      (config as any)?.analytics?.ga4MeasurementId
  );

  const [expDraft, setExpDraft] = useState<{
    name: string;
    landingPageId: number;
    testableElement: AbTestableElement;
    versionALabel: string;
    versionBLabel: string;
    versionASummary: string;
    versionBSummary: string;
    trafficSplitPercent: number;
    startDate: string;
    endDate: string;
    targetAudience: LandingAbExperiment['targetAudience'];
    conversionGoal: LandingAbExperiment['conversionGoal'];
  }>(() => ({
    name: '',
    landingPageId: activeLandings[0]?.id || 0,
    testableElement: 'Headline',
    versionALabel: 'Version A (Original)',
    versionBLabel: 'Version B (Variant)',
    versionASummary: '',
    versionBSummary: '',
    trafficSplitPercent: 50,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: '',
    targetAudience: 'All Visitors',
    conversionGoal: 'Order Completed',
  }));

  const campaignNames = useMemo(() => {
    const names = new Set<string>();
    activeLandings.forEach((l) => {
      const c = l.campaignLink?.campaignName || l.campaignLink?.utmCampaign || l.campaign;
      if (c) names.add(c);
    });
    return Array.from(names);
  }, [activeLandings]);

  const snapshot = useMemo(
    () =>
      computeLandingAnalytics({
        landings: activeLandings,
        events: analyticsEvents,
        orders,
        products,
        leads: landingLeads,
        beautyBookings,
        campaigns,
        ga4Connected,
        datePreset,
        customStart,
        customEnd,
        filterPageId,
        filterCampaign,
      }),
    [
      activeLandings,
      analyticsEvents,
      orders,
      products,
      landingLeads,
      beautyBookings,
      campaigns,
      ga4Connected,
      datePreset,
      customStart,
      customEnd,
      filterPageId,
      filterCampaign,
    ]
  );

  const comparedRows = useMemo(
    () => snapshot.pageRows.filter((r) => compareIds.includes(r.landing.id)),
    [snapshot.pageRows, compareIds]
  );

  const toggleCompare = (id: number) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) {
        toastManager.show('info', isBn ? 'সর্বোচ্চ ৪টি পেজ তুলনা করা যাবে।' : 'Compare up to 4 landing pages side by side.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleCreateExperiment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageAb || !onSaveLandingAbExperiment) return;
    const lp = activeLandings.find((l) => Number(l.id) === Number(expDraft.landingPageId));
    if (!expDraft.name.trim() || !lp) {
      toastManager.show('error', isBn ? 'টেস্টের নাম ও ল্যান্ডিং পেজ নির্বাচন করুন।' : 'Experiment name and landing page are required.');
      return;
    }
    const nowIso = new Date().toISOString();
    const record: LandingAbExperiment = {
      id: `ab-${Date.now()}`,
      name: expDraft.name.trim(),
      landingPageId: lp.id,
      landingPageName: lp.name,
      landingPageSlug: lp.slug,
      websiteSection: mapSectionFromLanding(lp.websiteSection),
      testableElement: expDraft.testableElement,
      versionALabel: expDraft.versionALabel.trim() || 'Version A',
      versionBLabel: expDraft.versionBLabel.trim() || 'Version B',
      versionASummary: expDraft.versionASummary.trim(),
      versionBSummary: expDraft.versionBSummary.trim(),
      variantBBlocks: Array.isArray(lp.blocks) ? lp.blocks.map((b: any) => ({ ...b })) : [],
      trafficSplitPercent: Math.min(90, Math.max(10, Number(expDraft.trafficSplitPercent || 50))),
      startDate: expDraft.startDate || nowIso.slice(0, 10),
      endDate: expDraft.endDate || undefined,
      targetAudience: expDraft.targetAudience,
      conversionGoal: expDraft.conversionGoal,
      status: 'Draft',
      winner: null,
      winnerApplied: false,
      metrics: {
        A: { visitors: 0, clicks: 0, formSubmissions: 0, orders: 0, bookings: 0 },
        B: { visitors: 0, clicks: 0, formSubmissions: 0, orders: 0, bookings: 0 },
      },
      createdBy: userName,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await onSaveLandingAbExperiment(record);
    setShowCreateExpModal(false);
    setExpDraft((prev) => ({ ...prev, name: '', versionASummary: '', versionBSummary: '' }));
  };

  const handleConfirmManualWinner = async () => {
    if (!confirmWinnerExp || !canManageAb || !onSelectLandingAbWinner) return;
    await onSelectLandingAbWinner(
      confirmWinnerExp.exp.id,
      confirmWinnerExp.winner,
      confirmWinnerExp.applyToPage
    );
    setConfirmWinnerExp(null);
  };

  const presetLabels: Array<{ id: AnalyticsDatePreset; en: string; bn: string }> = [
    { id: 'today', en: 'Today', bn: 'আজ' },
    { id: 'yesterday', en: 'Yesterday', bn: 'গতকাল' },
    { id: '7d', en: 'Last 7 Days', bn: '৭ দিন' },
    { id: '30d', en: 'Last 30 Days', bn: '৩০ দিন' },
    { id: 'this_month', en: 'This Month', bn: 'এই মাস' },
    { id: 'last_month', en: 'Last Month', bn: 'গত মাস' },
    { id: 'all_time', en: 'All Time', bn: 'সব সময়' },
    { id: 'custom', en: 'Custom', bn: 'কাস্টম' },
  ];

  const tabs: Array<{ id: AnalyticsTab; en: string; bn: string }> = [
    { id: 'overview', en: 'Overview', bn: 'ওভারভিউ' },
    { id: 'pages', en: 'Page Performance', bn: 'পেজ পারফরম্যান্স' },
    { id: 'traffic', en: 'Traffic Sources', bn: 'ট্রাফিক সোর্স' },
    { id: 'conversions', en: 'Conversions', bn: 'কনভার্শন' },
    { id: 'reports', en: 'Reports', bn: 'রিপোর্টস' },
    { id: 'ab_testing', en: 'A/B Testing', bn: 'A/B টেস্টিং' },
  ];

  const calcCvr = (m: LandingAbExperiment['metrics']['A']) => {
    const conv = Number(m.orders || 0) + Number(m.formSubmissions || 0) + Number(m.bookings || 0);
    return m.visitors > 0 ? ((conv / m.visitors) * 100).toFixed(2) : '0.00';
  };

  return (
    <div className="space-y-5">
      {/* Header & Exports */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#A085AB]/15 text-[#A085AB] flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </span>
            <span>{isBn ? 'অ্যানালিটিক্স, রিপোর্ট ও A/B টেস্টিং' : 'Analytics, Reports & A/B Testing'}</span>
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'প্রকৃত ট্র্যাকড ইভেন্ট, লিড, বুকিং ও অর্ডার থেকে গণনাকৃত মেট্রিক্স।'
              : 'Real tracked visitor events, leads, bookings, and non-cancelled ERP orders.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportLandingAnalyticsCsv(snapshot)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#A085AB]" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportLandingAnalyticsExcel(snapshot)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={() =>
              printLandingAnalyticsPdf(
                snapshot,
                presetLabels.find((p) => p.id === datePreset)?.[isBn ? 'bn' : 'en'] || datePreset
              )
            }
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#A085AB] hover:bg-[#C192D6] text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isBn ? 'প্রিন্ট / PDF' : 'Print / PDF'}</span>
          </button>
        </div>
      </div>

      {/* 6 In-Page Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
              activeTab === t.id
                ? 'bg-[#A085AB] hover:bg-[#C192D6] text-white border-[#A085AB]'
                : 'bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border-[var(--admin-border)]'
            }`}
          >
            {isBn ? t.bn : t.en}
          </button>
        ))}
      </div>

      {/* Shared Date & Page Filters */}
      {activeTab !== 'ab_testing' && (
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {presetLabels.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setDatePreset(p.id)}
                className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer ${
                  datePreset === p.id
                    ? 'bg-[#A085AB] text-white border-[#A085AB]'
                    : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
                }`}
              >
                {isBn ? p.bn : p.en}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {datePreset === 'custom' && (
              <>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
                <span>{isBn ? 'থেকে' : 'to'}</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </>
            )}
            <select
              value={filterPageId === 'all' ? 'all' : String(filterPageId)}
              onChange={(e) => setFilterPageId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              <option value="all">{isBn ? 'সকল ল্যান্ডিং পেজ' : 'All Landing Pages'}</option>
              {activeLandings.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <select
              value={filterCampaign}
              onChange={(e) => setFilterCampaign(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              <option value="all">{isBn ? 'সকল ক্যাম্পেইন' : 'All Campaigns'}</option>
              {campaignNames.map((cn) => (
                <option key={cn} value={cn}>
                  {cn}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              {
                label: isBn ? 'পেজ / প্রকাশিত' : 'Pages / Live',
                val: `${snapshot.totalLandingPages} / ${snapshot.publishedCount}`,
              },
              { label: isBn ? 'মোট ভিউ' : 'Total Views', val: snapshot.totalViews.toLocaleString() },
              { label: isBn ? 'ইউনিক ভিজিটর' : 'Unique Visitors', val: snapshot.uniqueVisitors.toLocaleString() },
              { label: isBn ? 'প্রোডাক্ট ক্লিক' : 'Product Clicks', val: snapshot.totalProductClicks.toLocaleString() },
              { label: isBn ? 'লিড জমা' : 'Leads', val: snapshot.totalLeads.toLocaleString() },
              { label: isBn ? 'বুকিং' : 'Bookings', val: snapshot.totalBookings.toLocaleString() },
              { label: isBn ? 'সম্পন্ন অর্ডার' : 'Orders', val: snapshot.completedOrders.toLocaleString() },
              { label: isBn ? 'কনভার্শন হার' : 'Conversion Rate', val: `${snapshot.overallConversionRatePct}%` },
              { label: isBn ? 'ট্র্যাকড আয়' : 'Tracked Revenue', val: `৳${snapshot.trackedRevenue.toLocaleString()}` },
              { label: isBn ? 'ভেরিফায়েড আয়' : 'Verified Paid', val: `৳${snapshot.verifiedPaidRevenue.toLocaleString()}` },
              {
                label: isBn ? 'বাউন্স রেট' : 'Bounce Rate',
                val: snapshot.bounceRateDisplay,
                sub: !snapshot.ga4Connected ? (isBn ? 'GA4 সংযুক্ত নয়' : 'Connect GA4') : undefined,
              },
              {
                label: isBn ? 'গড় সেশন সময়' : 'Avg Session Duration',
                val: snapshot.avgSessionDurationDisplay,
                sub: !snapshot.ga4Connected ? (isBn ? 'GA4 সংযুক্ত নয়' : 'Connect GA4') : undefined,
              },
            ].map((card) => (
              <div
                key={card.label}
                className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              >
                <div className="text-[11px] font-semibold text-[var(--admin-text-muted)]">{card.label}</div>
                <div className="text-lg font-bold text-[var(--admin-text)] mt-1 font-mono tabular-nums">
                  {card.val}
                </div>
                {card.sub && (
                  <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5">{card.sub}</div>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
            <div className="lg:col-span-2 p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
              <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#A085AB]" />
                <span>{isBn ? '৫-ধাপের কনভার্শন ফানেল' : '5-Stage Conversion Funnel'}</span>
              </div>
              <div className="space-y-2.5">
                {snapshot.funnel.map((stage, idx) => (
                  <div key={stage.stage} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--admin-text)]">
                        {idx + 1}. {isBn ? stage.labelBn : stage.labelEn}
                      </span>
                      <div className="font-mono text-[11px] flex items-center gap-3">
                        <span className="font-bold text-[var(--admin-text)]">{stage.count.toLocaleString()}</span>
                        <span className="text-emerald-600">{stage.conversionFromTopPct}%</span>
                        {idx > 0 && <span className="text-rose-500">-{stage.dropOffFromPrevPct}%</span>}
                      </div>
                    </div>
                    <div className="h-2.5 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#A085AB] transition-all"
                        style={{
                          width: `${Math.min(100, Math.max(stage.count > 0 ? 4 : 0, stage.conversionFromTopPct))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
              <div className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'ডিভাইস বিশ্লেষণ' : 'Device Breakdown'}
              </div>
              <div className="space-y-2">
                {snapshot.devices.map((d) => (
                  <div
                    key={d.device}
                    className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2 capitalize font-semibold text-[var(--admin-text)]">
                      {d.device === 'mobile' ? (
                        <Smartphone className="w-4 h-4 text-[#A085AB]" />
                      ) : d.device === 'tablet' ? (
                        <Tablet className="w-4 h-4 text-[#A085AB]" />
                      ) : (
                        <Monitor className="w-4 h-4 text-[#A085AB]" />
                      )}
                      <span>{d.device}</span>
                    </div>
                    <div className="font-mono text-[11px] text-[var(--admin-text)]">
                      <strong>{d.views}</strong> ({d.sharePct}%) · {d.orders}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PAGE PERFORMANCE */}
      {activeTab === 'pages' && (
        <div className="space-y-4 text-xs">
          <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-[var(--admin-text)]">
                {isBn ? 'পেজ পারফরম্যান্স (তুলনা করতে সর্বোচ্চ ৪টি নির্বাচন করুন)' : 'Page Performance (Check up to 4 to compare)'}
              </span>
              {compareIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="text-[#A085AB] hover:underline cursor-pointer font-semibold"
                >
                  {isBn ? `তুলনা মুছুন (${compareIds.length})` : `Clear Comparison (${compareIds.length})`}
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">{isBn ? 'তুলনা' : 'Compare'}</th>
                    <th className="p-3">{isBn ? 'ল্যান্ডিং পেজ' : 'Landing Page'}</th>
                    <th className="p-3 text-right">{isBn ? 'ভিউ' : 'Views'}</th>
                    <th className="p-3 text-right">{isBn ? 'ভিজিটর' : 'Visitors'}</th>
                    <th className="p-3 text-right">{isBn ? 'ক্লিক' : 'Clicks'}</th>
                    <th className="p-3 text-right">{isBn ? 'লিড' : 'Leads'}</th>
                    <th className="p-3 text-right">{isBn ? 'অর্ডার' : 'Orders'}</th>
                    <th className="p-3 text-right">{isBn ? 'CVR %' : 'CVR %'}</th>
                    <th className="p-3 text-right">{isBn ? 'ট্র্যাকড আয়' : 'Tracked Rev'}</th>
                    <th className="p-3 text-right">{isBn ? 'ভেরিফায়েড আয়' : 'Verified Paid'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {snapshot.pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো রেকর্ড পাওয়া যায়নি।' : 'No records yet.'}
                      </td>
                    </tr>
                  ) : (
                    snapshot.pageRows.map((r) => (
                      <tr key={r.landing.id} className="hover:bg-[var(--admin-surface-alt)]/70">
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={compareIds.includes(r.landing.id)}
                            onChange={() => toggleCompare(r.landing.id)}
                            className="accent-[#A085AB] cursor-pointer"
                          />
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-[var(--admin-text)]">{r.landing.name}</div>
                          <div className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                            /landing/{r.landing.slug}
                          </div>
                        </td>
                        <td className="p-3 text-right font-mono">{r.views}</td>
                        <td className="p-3 text-right font-mono">{r.uniqueVisitors}</td>
                        <td className="p-3 text-right font-mono">{r.productClicks}</td>
                        <td className="p-3 text-right font-mono">{r.leadsCount}</td>
                        <td className="p-3 text-right font-mono font-bold text-[#A085AB]">{r.completedOrders}</td>
                        <td className="p-3 text-right font-mono">{r.conversionRatePct}%</td>
                        <td className="p-3 text-right font-mono">৳{r.trackedRevenue.toLocaleString()}</td>
                        <td className="p-3 text-right font-mono text-emerald-600">
                          ৳{r.verifiedPaidRevenue.toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {comparedRows.length >= 2 && (
            <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[#A085AB]/40 space-y-3">
              <div className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'পাশাপাশি পেজ তুলনা' : 'Side-by-Side Comparison'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {comparedRows.map((r) => (
                  <div
                    key={r.landing.id}
                    className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5"
                  >
                    <div className="font-bold text-[var(--admin-text)] truncate">{r.landing.name}</div>
                    <div className="flex justify-between">
                      <span>{isBn ? 'ভিউ:' : 'Views:'}</span>
                      <strong className="font-mono">{r.views}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>{isBn ? 'ক্লিক:' : 'Clicks:'}</span>
                      <strong className="font-mono">{r.productClicks}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>{isBn ? 'লিড:' : 'Leads:'}</span>
                      <strong className="font-mono">{r.leadsCount}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>{isBn ? 'অর্ডার:' : 'Orders:'}</span>
                      <strong className="font-mono text-[#A085AB]">{r.completedOrders}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>{isBn ? 'আয়:' : 'Revenue:'}</span>
                      <strong className="font-mono">৳{r.trackedRevenue.toLocaleString()}</strong>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TRAFFIC SOURCES & UTM */}
      {activeTab === 'traffic' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#A085AB]" />
              <span>{isBn ? 'ট্রাফিক চ্যানেলসমূহ' : 'Traffic Channels'}</span>
            </div>
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">{isBn ? 'চ্যানেল' : 'Source'}</th>
                  <th className="p-3 text-right">{isBn ? 'ভিউ' : 'Views'}</th>
                  <th className="p-3 text-right">{isBn ? 'ভিজিটর' : 'Visitors'}</th>
                  <th className="p-3 text-right">{isBn ? 'অর্ডার' : 'Orders'}</th>
                  <th className="p-3 text-right">{isBn ? 'আয়' : 'Revenue'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {snapshot.trafficSources.map((src) => (
                  <tr key={src.source}>
                    <td className="p-3 font-semibold text-[var(--admin-text)]">{src.source}</td>
                    <td className="p-3 text-right font-mono">{src.views}</td>
                    <td className="p-3 text-right font-mono">{src.visitors}</td>
                    <td className="p-3 text-right font-mono">{src.orders}</td>
                    <td className="p-3 text-right font-mono">৳{src.revenue.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-bold text-[var(--admin-text)]">
              {isBn ? 'UTM প্যারামিটার বিশ্লেষণ' : 'UTM Attribution Breakdown'}
            </div>
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">utm_source</th>
                  <th className="p-3">utm_medium</th>
                  <th className="p-3">utm_campaign</th>
                  <th className="p-3 text-right">{isBn ? 'ভিউ' : 'Views'}</th>
                  <th className="p-3 text-right">{isBn ? 'লিড' : 'Leads'}</th>
                  <th className="p-3 text-right">{isBn ? 'অর্ডার' : 'Orders'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {snapshot.utmRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'এখনো কোনো UTM ট্রাফিক রেকর্ড নেই।' : 'No records yet.'}
                    </td>
                  </tr>
                ) : (
                  snapshot.utmRows.map((u, idx) => (
                    <tr key={idx}>
                      <td className="p-3 font-mono">{u.utmSource}</td>
                      <td className="p-3 font-mono">{u.utmMedium}</td>
                      <td className="p-3 font-mono">{u.utmCampaign}</td>
                      <td className="p-3 text-right font-mono">{u.views}</td>
                      <td className="p-3 text-right font-mono">{u.leads}</td>
                      <td className="p-3 text-right font-mono">{u.orders}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: CONVERSIONS */}
      {activeTab === 'conversions' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-bold text-[var(--admin-text)]">
              {isBn ? 'ল্যান্ডিং পেজ ভিত্তিক প্রোডাক্ট কনভার্শন' : 'Product Performance via Landing Pages'}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">{isBn ? 'প্রোডাক্ট' : 'Product'}</th>
                    <th className="p-3 text-right">{isBn ? 'ক্লিক' : 'Clicks'}</th>
                    <th className="p-3 text-right">{isBn ? 'কার্ট' : 'Cart'}</th>
                    <th className="p-3 text-right">{isBn ? 'অর্ডার' : 'Orders'}</th>
                    <th className="p-3 text-right">{isBn ? 'আয়' : 'Revenue'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {snapshot.productPerformance.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো রেকর্ড পাওয়া যায়নি।' : 'No records yet.'}
                      </td>
                    </tr>
                  ) : (
                    snapshot.productPerformance.slice(0, 20).map((pp) => (
                      <tr key={pp.productId}>
                        <td className="p-3 font-semibold text-[var(--admin-text)]">{pp.name}</td>
                        <td className="p-3 text-right font-mono">{pp.clicks}</td>
                        <td className="p-3 text-right font-mono">{pp.addToCart}</td>
                        <td className="p-3 text-right font-mono">{pp.purchases}</td>
                        <td className="p-3 text-right font-mono">৳{pp.revenue.toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-bold text-[var(--admin-text)]">
              {isBn ? 'ক্যাম্পেইন অ্যাট্রিবিউশন' : 'Campaign Attribution'}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">{isBn ? 'ক্যাম্পেইন' : 'Campaign'}</th>
                    <th className="p-3">{isBn ? 'পেজ' : 'Page'}</th>
                    <th className="p-3 text-right">{isBn ? 'ভিজিটর' : 'Visitors'}</th>
                    <th className="p-3 text-right">{isBn ? 'অর্ডার' : 'Orders'}</th>
                    <th className="p-3 text-right">{isBn ? 'আয়' : 'Revenue'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {snapshot.campaignPerformance.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো রেকর্ড পাওয়া যায়নি।' : 'No records yet.'}
                      </td>
                    </tr>
                  ) : (
                    snapshot.campaignPerformance.map((cp, idx) => (
                      <tr key={idx}>
                        <td className="p-3 font-semibold text-[var(--admin-text)]">
                          {cp.campaignName}
                          <span className="block text-[10px] text-[var(--admin-text-muted)]">
                            {cp.campaignSource}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-[11px]">/landing/{cp.landingSlug}</td>
                        <td className="p-3 text-right font-mono">{cp.visitors}</td>
                        <td className="p-3 text-right font-mono">{cp.orders}</td>
                        <td className="p-3 text-right font-mono">৳{cp.revenue.toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: REPORTS */}
      {activeTab === 'reports' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="text-sm font-bold text-[var(--admin-text)]">
            {isBn ? 'এক্সপোর্টেবল রিপোর্টসমূহ' : 'Downloadable Performance Reports'}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="font-bold text-sm text-[var(--admin-text)]">CSV Export</div>
              <p className="text-[var(--admin-text-muted)]">
                {isBn
                  ? 'সব পেজের ভিউ, লিড, অর্ডার ও আয়ের কাঁচা ডেটা CSV হিসেবে ডাউনলোড করুন।'
                  : 'Raw page performance table including views, leads, bookings, orders, and revenue.'}
              </p>
              <button
                type="button"
                onClick={() => exportLandingAnalyticsCsv(snapshot)}
                className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white font-semibold cursor-pointer inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>{isBn ? 'CSV ডাউনলোড' : 'Download CSV'}</span>
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="font-bold text-sm text-[var(--admin-text)]">Excel (.xlsx) Export</div>
              <p className="text-[var(--admin-text-muted)]">
                {isBn
                  ? 'পেজ পারফরম্যান্স ও কনভার্শন ফানেল সহ মাল্টি-শিট Excel ওয়ার্কবুক।'
                  : 'Multi-sheet Excel workbook with Page Performance and Conversion Funnel tabs.'}
              </p>
              <button
                type="button"
                onClick={() => exportLandingAnalyticsExcel(snapshot)}
                className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white font-semibold cursor-pointer inline-flex items-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>{isBn ? 'Excel ডাউনলোড' : 'Download Excel'}</span>
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="font-bold text-sm text-[var(--admin-text)]">Print / PDF Report</div>
              <p className="text-[var(--admin-text-muted)]">
                {isBn
                  ? 'নির্বাচিত তারিখের জন্য প্রিন্ট-উপযোগী PDF সামারি রিপোর্ট।'
                  : 'Formatted summary report ready to print or save as PDF for the selected range.'}
              </p>
              <button
                type="button"
                onClick={() =>
                  printLandingAnalyticsPdf(
                    snapshot,
                    presetLabels.find((p) => p.id === datePreset)?.[isBn ? 'bn' : 'en'] || datePreset
                  )
                }
                className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white font-semibold cursor-pointer inline-flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>{isBn ? 'PDF প্রিন্ট' : 'Print / PDF'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: SIMPLIFIED A/B TESTING (Manual Winner Selection & Apply Only) */}
      {activeTab === 'ab_testing' && (
        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-[#A085AB]" />
              <span className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'A/B টেস্টিং' : 'A/B Testing'} ({landingAbExperiments.length})
              </span>
            </div>

            {canManageAb && (
              <button
                type="button"
                onClick={() => setShowCreateExpModal(true)}
                className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isBn ? 'নতুন A/B টেস্ট' : 'New A/B Test'}</span>
              </button>
            )}
          </div>

          {landingAbExperiments.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-[var(--admin-text-muted)]">
              {isBn ? 'এখনো কোনো A/B টেস্ট তৈরি হয়নি।' : 'No records yet. Click "New A/B Test" to create an experiment.'}
            </div>
          ) : (
            <div className="space-y-4">
              {landingAbExperiments.map((exp) => (
                <div
                  key={exp.id}
                  className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[var(--admin-text)]">{exp.name}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#A085AB]/15 text-[#A085AB] text-[10px] font-bold">
                          {exp.status}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] font-semibold">
                          {exp.testableElement}
                        </span>
                        {exp.winner && (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 text-[10px] font-bold">
                            {isBn ? `বিজয়ী: ভার্সন ${exp.winner}` : `Winner: Version ${exp.winner}`}
                            {exp.winnerApplied ? (isBn ? ' (প্রয়োগকৃত)' : ' (Applied)') : ''}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                        {exp.landingPageName} (/landing/{exp.landingPageSlug}) · {exp.trafficSplitPercent}% /{' '}
                        {100 - exp.trafficSplitPercent}% · {exp.targetAudience} · {exp.conversionGoal} ·{' '}
                        {exp.startDate}
                        {exp.endDate ? ` → ${exp.endDate}` : ''}
                      </div>
                    </div>

                    {canManageAb && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(exp.status === 'Draft' || exp.status === 'Paused') && (
                          <button
                            type="button"
                            onClick={() => onUpdateLandingAbStatus?.(exp.id, 'Running')}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>{exp.status === 'Paused' ? (isBn ? 'পুনরায় শুরু' : 'Resume') : isBn ? 'শুরু' : 'Start'}</span>
                          </button>
                        )}
                        {exp.status === 'Running' && (
                          <button
                            type="button"
                            onClick={() => onUpdateLandingAbStatus?.(exp.id, 'Paused')}
                            className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-600 font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Pause className="w-3.5 h-3.5" />
                            <span>{isBn ? 'বিরতি' : 'Pause'}</span>
                          </button>
                        )}
                        {exp.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => onUpdateLandingAbStatus?.(exp.id, 'Completed')}
                            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Square className="w-3.5 h-3.5" />
                            <span>{isBn ? 'বন্ধ করুন' : 'Stop'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmWinnerExp({ exp, winner: exp.winner || 'A', applyToPage: true })
                          }
                          className="px-3.5 py-1.5 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>{isBn ? 'বিজয়ী নির্বাচন করুন' : 'Select Winner'}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Side-by-side comparison metrics (No p-value / significance banner) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(['A', 'B'] as const).map((v) => {
                      const m = exp.metrics?.[v] || {
                        visitors: 0,
                        clicks: 0,
                        formSubmissions: 0,
                        orders: 0,
                        bookings: 0,
                      };
                      const label = v === 'A' ? exp.versionALabel : exp.versionBLabel;
                      const summary = v === 'A' ? exp.versionASummary : exp.versionBSummary;
                      return (
                        <div
                          key={v}
                          className={`p-3.5 rounded-xl border space-y-2 ${
                            exp.winner === v
                              ? 'bg-emerald-500/5 border-emerald-500/40'
                              : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[var(--admin-text)]">{label}</span>
                            <span className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                              {v === 'A' ? exp.trafficSplitPercent : 100 - exp.trafficSplitPercent}%
                            </span>
                          </div>
                          {summary && <div className="text-[11px] text-[var(--admin-text-muted)]">{summary}</div>}
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 font-mono text-[11px]">
                            <div>
                              <span className="block text-[10px] text-[var(--admin-text-muted)]">
                                {isBn ? 'ভিজিটর' : 'Visitors'}
                              </span>
                              <strong>{m.visitors}</strong>
                            </div>
                            <div>
                              <span className="block text-[10px] text-[var(--admin-text-muted)]">
                                {isBn ? 'ক্লিক' : 'Clicks'}
                              </span>
                              <strong>{m.clicks}</strong>
                            </div>
                            <div>
                              <span className="block text-[10px] text-[var(--admin-text-muted)]">
                                {isBn ? 'ফর্ম' : 'Forms'}
                              </span>
                              <strong>{m.formSubmissions}</strong>
                            </div>
                            <div>
                              <span className="block text-[10px] text-[var(--admin-text-muted)]">
                                {isBn ? 'অর্ডার' : 'Orders'}
                              </span>
                              <strong>{m.orders}</strong>
                            </div>
                            <div>
                              <span className="block text-[10px] text-[var(--admin-text-muted)]">
                                {isBn ? 'বুকিং' : 'Bookings'}
                              </span>
                              <strong>{m.bookings}</strong>
                            </div>
                            <div>
                              <span className="block text-[10px] text-[var(--admin-text-muted)]">CVR</span>
                              <strong>{calcCvr(m)}%</strong>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create A/B Test Modal */}
      {showCreateExpModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowCreateExpModal(false)}
        >
          <form
            onSubmit={handleCreateExperiment}
            onClick={(e) => e.stopPropagation()}
            className="max-w-xl w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'নতুন A/B টেস্ট তৈরি করুন' : 'Create A/B Test Experiment'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateExpModal(false)}
                className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'টেস্টের নাম' : 'Experiment Name'} *
                </label>
                <input
                  type="text"
                  required
                  value={expDraft.name}
                  onChange={(e) => setExpDraft((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder={isBn ? 'যেমন: হিরো বাটন টেক্সট টেস্ট' : 'e.g. Eid Hero CTA Test'}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'ল্যান্ডিং পেজ' : 'Landing Page'}
                </label>
                <select
                  value={expDraft.landingPageId}
                  onChange={(e) => setExpDraft((prev) => ({ ...prev, landingPageId: Number(e.target.value) }))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {activeLandings.map((lp) => (
                    <option key={lp.id} value={lp.id}>
                      {lp.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'পরীক্ষাযোগ্য এলিমেন্ট' : 'Testable Element'}
                </label>
                <select
                  value={expDraft.testableElement}
                  onChange={(e) =>
                    setExpDraft((prev) => ({ ...prev, testableElement: e.target.value as AbTestableElement }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {TESTABLE_ELEMENTS.map((el) => (
                    <option key={el} value={el}>
                      {el}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'ভার্সন A লেবেল' : 'Version A Label'}
                </label>
                <input
                  type="text"
                  value={expDraft.versionALabel}
                  onChange={(e) => setExpDraft((prev) => ({ ...prev, versionALabel: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'ভার্সন B লেবেল' : 'Version B Label'}
                </label>
                <input
                  type="text"
                  value={expDraft.versionBLabel}
                  onChange={(e) => setExpDraft((prev) => ({ ...prev, versionBLabel: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'ভার্সন A বিবরণ' : 'Version A Summary'}
                </label>
                <input
                  type="text"
                  value={expDraft.versionASummary}
                  onChange={(e) => setExpDraft((prev) => ({ ...prev, versionASummary: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'ভার্সন B বিবরণ' : 'Version B Summary'}
                </label>
                <input
                  type="text"
                  value={expDraft.versionBSummary}
                  onChange={(e) => setExpDraft((prev) => ({ ...prev, versionBSummary: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'ট্রাফিক স্প্লিট (% ভার্সন A)' : 'Traffic Split (% Version A)'}
                </label>
                <input
                  type="number"
                  min={10}
                  max={90}
                  value={expDraft.trafficSplitPercent}
                  onChange={(e) =>
                    setExpDraft((prev) => ({ ...prev, trafficSplitPercent: Number(e.target.value || 50) }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'টার্গেট অডিয়েন্স' : 'Target Audience'}
                </label>
                <select
                  value={expDraft.targetAudience}
                  onChange={(e) =>
                    setExpDraft((prev) => ({
                      ...prev,
                      targetAudience: e.target.value as LandingAbExperiment['targetAudience'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {AUDIENCE_OPTIONS.map((au) => (
                    <option key={au} value={au}>
                      {au}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'কনভার্শন লক্ষ্য' : 'Conversion Goal'}
                </label>
                <select
                  value={expDraft.conversionGoal}
                  onChange={(e) =>
                    setExpDraft((prev) => ({
                      ...prev,
                      conversionGoal: e.target.value as LandingAbExperiment['conversionGoal'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {GOAL_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'শুরুর তারিখ' : 'Start Date'}
                </label>
                <input
                  type="date"
                  value={expDraft.startDate}
                  onChange={(e) => setExpDraft((prev) => ({ ...prev, startDate: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'শেষ তারিখ (ঐচ্ছিক)' : 'End Date (optional)'}
                </label>
                <input
                  type="date"
                  value={expDraft.endDate}
                  onChange={(e) => setExpDraft((prev) => ({ ...prev, endDate: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateExpModal(false)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white font-semibold cursor-pointer"
              >
                {isBn ? 'টেস্ট সংরক্ষণ করুন' : 'Save Experiment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manual Select Winner Modal */}
      {confirmWinnerExp && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmWinnerExp(null)}
        >
          <div
            className="max-w-md w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'ম্যানুয়াল বিজয়ী নির্বাচন করুন' : 'Manual Winner Selection'}
            </h3>
            <div className="space-y-3">
              <div className="flex gap-2">
                {(['A', 'B'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() =>
                      setConfirmWinnerExp((prev) => (prev ? { ...prev, winner: v } : null))
                    }
                    className={`flex-1 py-2 rounded-xl border font-bold cursor-pointer ${
                      confirmWinnerExp.winner === v
                        ? 'bg-[#A085AB] text-white border-[#A085AB]'
                        : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)]'
                    }`}
                  >
                    {v === 'A' ? confirmWinnerExp.exp.versionALabel : confirmWinnerExp.exp.versionBLabel}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 cursor-pointer text-[var(--admin-text)]">
                <input
                  type="checkbox"
                  checked={confirmWinnerExp.applyToPage}
                  onChange={(e) =>
                    setConfirmWinnerExp((prev) =>
                      prev ? { ...prev, applyToPage: e.target.checked } : null
                    )
                  }
                  className="accent-[#A085AB]"
                />
                <span>
                  {isBn
                    ? 'বিজয়ী ভার্সনটি মূল ল্যান্ডিং পেজে প্রয়োগ করুন'
                    : 'Apply winning version to the live landing page'}
                </span>
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmWinnerExp(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmManualWinner}
                className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white font-semibold cursor-pointer"
              >
                {isBn ? 'বিজয়ী নিশ্চিত করুন' : 'Confirm & Apply'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
