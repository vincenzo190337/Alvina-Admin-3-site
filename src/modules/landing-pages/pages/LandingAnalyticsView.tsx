import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Download,
  FileSpreadsheet,
  FlaskConical,
  Monitor,
  Pause,
  Play,
  Printer,
  Smartphone,
  Square,
  Tablet,
  TrendingUp,
} from 'lucide-react';
import {
  LandingAnalyticsEvent,
  LandingPage,
  Language,
  MarketingCampaign,
  Order,
  Product,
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

interface LandingAnalyticsViewProps {
  landings: LandingPage[];
  analyticsEvents: LandingAnalyticsEvent[];
  orders: Order[];
  products: Product[];
  campaigns?: MarketingCampaign[];
  onSaveLanding: (landing: LandingPage) => void;
  onOpenBuilder?: (landing: LandingPage) => void;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

export const LandingAnalyticsView: React.FC<LandingAnalyticsViewProps> = ({
  landings,
  analyticsEvents,
  orders,
  products,
  campaigns = [],
  onSaveLanding,
  userRole = 'Admin',
  userName = 'Admin Staff',
  staffGrantedPermissions,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const canManageAb = permissionService.hasPermission(userRole, 'landing_pages.ab_testing.manage', staffGrantedPermissions);

  const [datePreset, setDatePreset] = useState<AnalyticsDatePreset>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [filterPageId, setFilterPageId] = useState<number | 'all'>('all');
  const [filterCampaign, setFilterCampaign] = useState<string>('all');
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [confirmAbWinner, setConfirmAbWinner] = useState<{ landing: LandingPage; winner: 'A' | 'B'; applyToMain: boolean } | null>(null);

  const activeLandings = useMemo(() => landings.filter((l) => !l.deletedAt), [landings]);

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
        campaigns,
        datePreset,
        customStart,
        customEnd,
        filterPageId,
        filterCampaign,
      }),
    [activeLandings, analyticsEvents, orders, products, campaigns, datePreset, customStart, customEnd, filterPageId, filterCampaign]
  );

  const comparedRows = useMemo(
    () => snapshot.pageRows.filter((r) => compareIds.includes(r.landing.id)),
    [snapshot.pageRows, compareIds]
  );

  const toggleCompare = (id: number) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) {
        toastManager.show('info', 'Compare up to 4 landing pages side by side.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleAbStatusChange = (lp: LandingPage, status: 'Running' | 'Paused' | 'Completed') => {
    if (!canManageAb || !lp.abTest) return;
    onSaveLanding({
      ...lp,
      abTest: {
        ...lp.abTest,
        status,
        stoppedAt: status === 'Completed' ? new Date().toISOString() : lp.abTest.stoppedAt,
        history: [
          {
            id: `abh-${Date.now()}`,
            timestamp: new Date().toISOString(),
            action: `Test ${status}`,
            user: userName,
          },
          ...(lp.abTest.history || []),
        ],
      },
      updatedBy: userName,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    toastManager.show('success', `A/B test for "${lp.name}" set to ${status}.`);
  };

  const handleConfirmWinner = () => {
    if (!confirmAbWinner || !canManageAb) return;
    const { landing, winner, applyToMain } = confirmAbWinner;
    if (!landing.abTest) return;
    const nextBlocks =
      applyToMain && winner === 'B' && Array.isArray(landing.abTest.variantBBlocks) && landing.abTest.variantBBlocks.length > 0
        ? landing.abTest.variantBBlocks
        : landing.blocks;

    onSaveLanding({
      ...landing,
      blocks: nextBlocks,
      abTest: {
        ...landing.abTest,
        enabled: false,
        status: 'Completed',
        winner,
        stoppedAt: new Date().toISOString(),
        history: [
          {
            id: `abh-${Date.now()}`,
            timestamp: new Date().toISOString(),
            action: `Declared Variant ${winner} Winner`,
            user: userName,
            note: applyToMain && winner === 'B' ? 'Applied Variant B layout to main page' : 'Main page layout retained',
          },
          ...(landing.abTest.history || []),
        ],
      },
      updatedBy: userName,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    toastManager.show('success', `Variant ${winner} declared winner for "${landing.name}".`);
    setConfirmAbWinner(null);
  };

  const presetLabels: { id: AnalyticsDatePreset; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'yesterday', label: 'Yesterday' },
    { id: '7d', label: 'Last 7 Days' },
    { id: '30d', label: 'Last 30 Days' },
    { id: 'this_month', label: 'This Month' },
    { id: 'last_month', label: 'Last Month' },
    { id: 'all_time', label: 'All Time' },
    { id: 'custom', label: 'Custom' },
  ];

  return (
    <div className="space-y-5">
      {/* Header & Exports */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EC4899]/15 text-[#EC4899] flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </span>
            <span>{isBn ? 'ল্যান্ডিং পেজ অ্যানালিটিক্স ও A/B টেস্টিং' : 'Landing Page Analytics & A/B Insights'}</span>
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'স্টোরফ্রন্ট ইভেন্ট এবং প্রকৃত নন-ক্যানসেলড অর্ডার থেকে সরাসরি হিসাবকৃত রিপোর্ট।'
              : 'Computed strictly from real storefront visitor events and non-cancelled ERP orders. Zero fabricated numbers.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportLandingAnalyticsCsv(snapshot)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#EC4899]" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportLandingAnalyticsExcel(snapshot)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={() => printLandingAnalyticsPdf(snapshot, presetLabels.find((p) => p.id === datePreset)?.label || datePreset)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#EC4899] hover:bg-[#DB2777] text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {presetLabels.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setDatePreset(p.id)}
              className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer ${
                datePreset === p.id
                  ? 'bg-[#EC4899] text-white border-[#EC4899]'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
              }`}
            >
              {p.label}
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
              <span>to</span>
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
            <option value="all">All Landing Pages</option>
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
            <option value="all">All Campaigns</option>
            {campaignNames.map((cn) => (
              <option key={cn} value={cn}>
                {cn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 9 KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Landing Pages / Live', val: `${snapshot.totalLandingPages} / ${snapshot.publishedCount}` },
          { label: 'Total Views', val: snapshot.totalViews.toLocaleString() },
          { label: 'Unique Visitors', val: snapshot.uniqueVisitors.toLocaleString() },
          { label: 'Product Clicks', val: snapshot.totalProductClicks.toLocaleString() },
          { label: 'Add to Cart', val: snapshot.totalAddToCart.toLocaleString() },
          { label: 'Checkout Started', val: snapshot.totalCheckoutStarted.toLocaleString() },
          { label: 'Completed Orders', val: snapshot.completedOrders.toLocaleString() },
          { label: 'Tracked Revenue', val: `৳${snapshot.trackedRevenue.toLocaleString()}` },
          { label: 'Verified Paid Revenue', val: `৳${snapshot.verifiedPaidRevenue.toLocaleString()}` },
          { label: 'Conversion Rate', val: `${snapshot.overallConversionRatePct}%` },
        ].map((card) => (
          <div key={card.label} className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] font-semibold text-[var(--admin-text-muted)]">{card.label}</div>
            <div className="text-xl font-bold text-[var(--admin-text)] mt-1 font-mono tabular-nums">{card.val}</div>
          </div>
        ))}
      </div>

      {/* Conversion Funnel & Traffic Sources + Devices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
        {/* 5-Stage Funnel */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
          <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#EC4899]" />
            <span>5-Stage Conversion Funnel</span>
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
                    <span className="text-emerald-500">{stage.conversionFromTopPct}% of views</span>
                    {idx > 0 && <span className="text-rose-500">-{stage.dropOffFromPrevPct}% drop</span>}
                  </div>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#EC4899] transition-all"
                    style={{ width: `${Math.min(100, Math.max(stage.count > 0 ? 4 : 0, stage.conversionFromTopPct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Device & Source Breakdown */}
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
          <div className="text-sm font-bold text-[var(--admin-text)]">Device Breakdown</div>
          <div className="space-y-2">
            {snapshot.devices.map((d) => (
              <div key={d.device} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
                <div className="flex items-center gap-2 capitalize font-semibold text-[var(--admin-text)]">
                  {d.device === 'mobile' ? <Smartphone className="w-4 h-4 text-[#EC4899]" /> : d.device === 'tablet' ? <Tablet className="w-4 h-4 text-[#EC4899]" /> : <Monitor className="w-4 h-4 text-[#EC4899]" />}
                  <span>{d.device}</span>
                </div>
                <div className="font-mono text-[11px]">
                  <strong>{d.views}</strong> views ({d.sharePct}%) · {d.orders} orders
                </div>
              </div>
            ))}
          </div>

          <div className="text-sm font-bold text-[var(--admin-text)] pt-2 border-t border-[var(--admin-border)]">Traffic Sources</div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {snapshot.trafficSources.map((src) => (
              <div key={src.source} className="flex items-center justify-between text-[11px] py-1 border-b border-[var(--admin-border)]/50 last:border-0">
                <span className="font-semibold text-[var(--admin-text)]">{src.source}</span>
                <span className="font-mono text-[var(--admin-text-muted)]">
                  {src.views} views · {src.orders} ord · ৳{src.revenue.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Page Performance Table + Side-by-Side Comparison */}
      <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden text-xs">
        <div className="px-5 py-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-sm text-[var(--admin-text)]">Page Performance Breakdown (Check up to 4 to compare)</span>
          {compareIds.length > 0 && (
            <button type="button" onClick={() => setCompareIds([])} className="text-[#EC4899] hover:underline cursor-pointer font-semibold">
              Clear Comparison ({compareIds.length})
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3">Compare</th>
                <th className="p-3">Landing Page</th>
                <th className="p-3 text-right">Views</th>
                <th className="p-3 text-right">Visitors</th>
                <th className="p-3 text-right">Clicks</th>
                <th className="p-3 text-right">Cart</th>
                <th className="p-3 text-right">Orders</th>
                <th className="p-3 text-right">CVR %</th>
                <th className="p-3 text-right">Tracked Rev</th>
                <th className="p-3 text-right">Verified Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {snapshot.pageRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-6 text-center text-[var(--admin-text-muted)]">
                    No landing page traffic or orders in selected date range.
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
                        className="accent-[#EC4899] cursor-pointer"
                      />
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-[var(--admin-text)]">{r.landing.name}</div>
                      <div className="font-mono text-[10px] text-[var(--admin-text-muted)]">/landing/{r.landing.slug}</div>
                    </td>
                    <td className="p-3 text-right font-mono">{r.views}</td>
                    <td className="p-3 text-right font-mono">{r.uniqueVisitors}</td>
                    <td className="p-3 text-right font-mono">{r.productClicks}</td>
                    <td className="p-3 text-right font-mono">{r.addToCart}</td>
                    <td className="p-3 text-right font-mono font-bold text-[#EC4899]">{r.completedOrders}</td>
                    <td className="p-3 text-right font-mono">{r.conversionRatePct}%</td>
                    <td className="p-3 text-right font-mono">৳{r.trackedRevenue.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono text-emerald-500">৳{r.verifiedPaidRevenue.toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Multi-Page Comparison Panel */}
      {comparedRows.length >= 2 && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[#EC4899]/40 space-y-3 text-xs">
          <div className="text-sm font-bold text-[var(--admin-text)]">Side-by-Side Page Comparison</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {comparedRows.map((r) => (
              <div key={r.landing.id} className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                <div className="font-bold text-[var(--admin-text)] truncate">{r.landing.name}</div>
                <div className="flex justify-between"><span>Views:</span><strong className="font-mono">{r.views}</strong></div>
                <div className="flex justify-between"><span>Product Clicks:</span><strong className="font-mono">{r.productClicks}</strong></div>
                <div className="flex justify-between"><span>Add to Cart:</span><strong className="font-mono">{r.addToCart}</strong></div>
                <div className="flex justify-between"><span>Orders:</span><strong className="font-mono text-[#EC4899]">{r.completedOrders}</strong></div>
                <div className="flex justify-between"><span>CVR:</span><strong className="font-mono">{r.conversionRatePct}%</strong></div>
                <div className="flex justify-between"><span>Revenue:</span><strong className="font-mono">৳{r.trackedRevenue.toLocaleString()}</strong></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Integrated A/B Testing Panel */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-[#EC4899]" />
            <span>Integrated A/B Testing Results ({snapshot.abTests.length})</span>
          </div>
        </div>

        {snapshot.abTests.length === 0 ? (
          <div className="p-6 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center text-[var(--admin-text-muted)]">
            No A/B tests are active yet. Enable A/B Split on any landing page in <strong>Create Page</strong> or <strong>Page Builder</strong>.
          </div>
        ) : (
          <div className="space-y-3">
            {snapshot.abTests.map((t) => (
              <div key={t.testId} className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-sm text-[var(--admin-text)]">{t.landing.name}</span>
                    <span className="ml-2 px-2 py-0.5 rounded-full bg-[#EC4899]/15 text-[#EC4899] text-[10px] font-bold">
                      {t.status}
                    </span>
                    {t.landing.abTest?.winner && (
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-bold">
                        Winner: Variant {t.landing.abTest.winner}
                      </span>
                    )}
                  </div>

                  {canManageAb && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {t.status !== 'Running' && t.status !== 'Completed' && (
                        <button
                          type="button"
                          onClick={() => handleAbStatusChange(t.landing, 'Running')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3 h-3" /> Start/Resume
                        </button>
                      )}
                      {t.status === 'Running' && (
                        <button
                          type="button"
                          onClick={() => handleAbStatusChange(t.landing, 'Paused')}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-500 font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Pause className="w-3 h-3" /> Pause
                        </button>
                      )}
                      {t.status !== 'Completed' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAbStatusChange(t.landing, 'Completed')}
                            className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Square className="w-3 h-3" /> Stop
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmAbWinner({ landing: t.landing, winner: t.recommendedWinner || 'A', applyToMain: true })}
                            className="px-3 py-1 rounded-lg bg-[#EC4899] text-white font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Award className="w-3 h-3" /> Declare Winner
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {!t.hasSufficientData && (
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300 flex items-center gap-2 text-[11px]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      Insufficient statistical data: Need at least {t.minViewsRequired} combined views and {t.minConversionsRequired} conversions before reliable winner evaluation (current: {t.visitorsA + t.visitorsB} views, {t.conversionsA + t.conversionsB} conversions).
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <div className="font-bold text-[var(--admin-text)]">Variant A (Control)</div>
                    <div className="grid grid-cols-4 gap-2 mt-2 font-mono text-[11px]">
                      <div><span className="text-[var(--admin-text-muted)] block">Visitors</span><strong>{t.visitorsA}</strong></div>
                      <div><span className="text-[var(--admin-text-muted)] block">Orders</span><strong>{t.conversionsA}</strong></div>
                      <div><span className="text-[var(--admin-text-muted)] block">CVR</span><strong>{t.rateA}%</strong></div>
                      <div><span className="text-[var(--admin-text-muted)] block">Rev</span><strong>৳{t.revenueA.toLocaleString()}</strong></div>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <div className="font-bold text-[var(--admin-text)]">Variant B ({t.landing.abTest?.trafficSplitPercent ?? 50}% traffic)</div>
                    <div className="grid grid-cols-4 gap-2 mt-2 font-mono text-[11px]">
                      <div><span className="text-[var(--admin-text-muted)] block">Visitors</span><strong>{t.visitorsB}</strong></div>
                      <div><span className="text-[var(--admin-text-muted)] block">Orders</span><strong>{t.conversionsB}</strong></div>
                      <div><span className="text-[var(--admin-text-muted)] block">CVR</span><strong>{t.rateB}%</strong></div>
                      <div><span className="text-[var(--admin-text-muted)] block">Rev</span><strong>৳{t.revenueB.toLocaleString()}</strong></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Product & Campaign Attribution Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-bold text-[var(--admin-text)]">
            Product Performance via Landing Pages
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3 text-right">Clicks</th>
                  <th className="p-3 text-right">Cart</th>
                  <th className="p-3 text-right">Orders</th>
                  <th className="p-3 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {snapshot.productPerformance.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-5 text-center text-[var(--admin-text-muted)]">No product interactions tracked yet.</td>
                  </tr>
                ) : (
                  snapshot.productPerformance.slice(0, 15).map((pp) => (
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
            Campaign Attribution
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">Campaign</th>
                  <th className="p-3">Page</th>
                  <th className="p-3 text-right">Visitors</th>
                  <th className="p-3 text-right">Orders</th>
                  <th className="p-3 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {snapshot.campaignPerformance.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-5 text-center text-[var(--admin-text-muted)]">No campaigns linked to landing pages yet.</td>
                  </tr>
                ) : (
                  snapshot.campaignPerformance.map((cp, idx) => (
                    <tr key={idx}>
                      <td className="p-3 font-semibold text-[var(--admin-text)]">
                        {cp.campaignName}
                        <span className="block text-[10px] text-[var(--admin-text-muted)]">{cp.campaignSource}</span>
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

      {/* Confirm A/B Winner Modal */}
      {confirmAbWinner && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setConfirmAbWinner(null)}>
          <div className="max-w-md w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Confirm Winning Variant</h3>
            <div className="space-y-2">
              <label className="block font-semibold text-[var(--admin-text)]">Winning Variant</label>
              <div className="flex gap-2">
                {(['A', 'B'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setConfirmAbWinner((prev) => (prev ? { ...prev, winner: v } : null))}
                    className={`flex-1 py-2 rounded-xl border font-bold cursor-pointer ${
                      confirmAbWinner.winner === v
                        ? 'bg-[#EC4899] text-white border-[#EC4899]'
                        : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)]'
                    }`}
                  >
                    Variant {v}
                  </button>
                ))}
              </div>
              {confirmAbWinner.winner === 'B' && (
                <label className="flex items-center gap-2 pt-2 cursor-pointer text-[var(--admin-text)]">
                  <input
                    type="checkbox"
                    checked={confirmAbWinner.applyToMain}
                    onChange={(e) => setConfirmAbWinner((prev) => (prev ? { ...prev, applyToMain: e.target.checked } : null))}
                    className="accent-[#EC4899]"
                  />
                  <span>Apply Variant B blocks directly to Main Page layout</span>
                </label>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAbWinner(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmWinner}
                className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white font-bold cursor-pointer"
              >
                Confirm Winner & Complete Test
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
