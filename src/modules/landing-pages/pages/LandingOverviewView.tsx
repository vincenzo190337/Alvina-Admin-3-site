import React, { useMemo } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  MousePointerClick,
  Plus,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  LandingAbExperiment,
  LandingAnalyticsEvent,
  LandingFormDefinition,
  LandingLeadSubmission,
  LandingPage,
  Language,
} from '../../../types';
import { normalizeWorkflowStatus } from '../../../services/publishing/publishingService';

interface LandingOverviewViewProps {
  landings: LandingPage[];
  analyticsEvents?: LandingAnalyticsEvent[];
  landingForms?: LandingFormDefinition[];
  landingLeads?: LandingLeadSubmission[];
  landingAbExperiments?: LandingAbExperiment[];
  onNavigate: (pageId: string) => void;
  onOpenSection?: (tab: 'all' | 'templates' | 'builder' | 'importer', createNew?: boolean) => void;
  lang?: Language;
}

export const LandingOverviewView: React.FC<LandingOverviewViewProps> = ({
  landings,
  analyticsEvents = [],
  landingForms = [],
  landingLeads = [],
  landingAbExperiments = [],
  onNavigate,
  onOpenSection,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const activePages = useMemo(() => landings.filter((l) => !l.deletedAt), [landings]);

  const summary = useMemo(() => {
    const published = activePages.filter((l) => normalizeWorkflowStatus(l.status) === 'Published').length;
    const drafts = activePages.filter((l) => {
      const s = normalizeWorkflowStatus(l.status);
      return s === 'Draft' || s === 'In Review' || s === 'Scheduled';
    }).length;

    const views = analyticsEvents.filter((e) => e.eventType === 'view' || (e.eventType as string) === 'page_view').length;
    const purchases = analyticsEvents.filter((e) => e.eventType === 'purchase');
    const bookings = analyticsEvents.filter((e) => e.eventType === 'booking_complete');
    const totalConversions = purchases.length + bookings.length;
    const revenue = purchases.reduce((sum, e) => sum + Number(e.revenue || 0), 0);
    const activeTests = landingAbExperiments.filter((e) => e.status === 'Running').length;

    return {
      totalPages: activePages.length,
      published,
      drafts,
      totalLeads: landingLeads.length,
      totalForms: landingForms.length,
      views,
      totalConversions,
      revenue,
      activeTests,
      conversionRate: views > 0 ? `${((totalConversions / views) * 100).toFixed(1)}%` : '—',
    };
  }, [activePages, analyticsEvents, landingLeads.length, landingForms.length, landingAbExperiments]);

  const topPages = useMemo(() => {
    return activePages
      .map((lp) => {
        const evs = analyticsEvents.filter((e) => Number(e.landingPageId) === Number(lp.id));
        const views = evs.filter((e) => e.eventType === 'view' || (e.eventType as string) === 'page_view').length;
        const orders = evs.filter((e) => e.eventType === 'purchase' || e.eventType === 'booking_complete').length;
        const rev = evs.filter((e) => e.eventType === 'purchase').reduce((s, e) => s + Number(e.revenue || 0), 0);
        const leads = landingLeads.filter((ld) => Number(ld.landingPageId) === Number(lp.id)).length;
        return {
          lp,
          views,
          orders,
          leads,
          rev,
          cvr: views > 0 ? ((orders / views) * 100).toFixed(1) : null,
        };
      })
      .sort((a, b) => b.rev - a.rev || b.views - a.views || b.leads - a.leads)
      .slice(0, 6);
  }, [activePages, analyticsEvents, landingLeads]);

  const recentTrend = useMemo(() => {
    const days: { date: string; views: number; conversions: number; leads: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      const dayEvents = analyticsEvents.filter((e) => String(e.timestamp || '').slice(0, 10) === d);
      const dayLeads = landingLeads.filter((l) => String(l.createdAt || '').slice(0, 10) === d);
      days.push({
        date: d,
        views: dayEvents.filter((e) => e.eventType === 'view' || (e.eventType as string) === 'page_view').length,
        conversions: dayEvents.filter((e) => e.eventType === 'purchase' || e.eventType === 'booking_complete').length,
        leads: dayLeads.length,
      });
    }
    return days;
  }, [analyticsEvents, landingLeads]);

  const recentActivity = useMemo(() => {
    const items: { id: string; title: string; meta: string; time: string; kind: 'lead' | 'page' }[] = [];
    landingLeads.slice(0, 5).forEach((ld) => {
      items.push({
        id: `ld-${ld.id}`,
        title: `${ld.name} (${ld.phone})`,
        meta: `${ld.formName} • ${ld.sourcePageTitle} • ${ld.status}`,
        time: ld.createdAt,
        kind: 'lead',
      });
    });
    activePages.forEach((lp) => {
      const firstAudit = (lp.auditTrail || [])[0];
      if (firstAudit) {
        items.push({
          id: `aud-${lp.id}-${firstAudit.id}`,
          title: `${lp.name} — ${firstAudit.action}`,
          meta: `${firstAudit.user} • /${lp.slug}`,
          time: firstAudit.timestamp,
          kind: 'page',
        });
      }
    });
    return items.sort((a, b) => b.time.localeCompare(a.time)).slice(0, 7);
  }, [landingLeads, activePages]);

  const maxTrendViews = Math.max(1, ...recentTrend.map((d) => d.views));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--admin-text)]">
            {isBn ? 'ল্যান্ডিং পেজ ওভারভিউ' : 'Landing Pages Overview'}
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'ড্রেস, স্কিনকেয়ার এবং বিউটি পার্লার ল্যান্ডিং পেজ, লিড ও কনভার্সন সারসংক্ষেপ।'
              : 'Summary of published landing pages, captured leads, orders, bookings, and A/B experiments across Dress, Skincare, and Beauty Parlour.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => (onOpenSection ? onOpenSection('all', true) : onNavigate('all_landing_pages'))}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{isBn ? 'নতুন ল্যান্ডিং পেজ তৈরি' : 'Create Landing Page'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('landing_forms_leads')}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-[#A085AB]" />
            <span>{isBn ? 'ফর্ম ও লিডস' : 'Forms & Leads'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('landing_analytics')}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#A085AB]" />
            <span>{isBn ? 'অ্যানালিটিক্স' : 'Open Analytics'}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            label: isBn ? 'মোট পেজ' : 'Total Pages',
            value: summary.totalPages,
            icon: FileText,
          },
          {
            label: isBn ? 'পাবলিশড' : 'Published',
            value: summary.published,
            icon: CheckCircle2,
          },
          {
            label: isBn ? 'ড্রাফট ও শিডিউলড' : 'Draft & Scheduled',
            value: summary.drafts,
            icon: Clock,
          },
          {
            label: isBn ? 'মোট লিডস' : 'Leads Captured',
            value: summary.totalLeads,
            icon: Users,
          },
          {
            label: isBn ? 'কনভার্সন রেট' : 'Conversion Rate',
            value: summary.conversionRate,
            icon: MousePointerClick,
          },
          {
            label: isBn ? 'মোট রেভিনিউ' : 'Attributed Revenue',
            value: summary.revenue > 0 ? `৳${summary.revenue.toLocaleString()}` : '—',
            icon: ShoppingBag,
          },
        ].map((card) => (
          <div
            key={card.label}
            className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[var(--admin-text-muted)]">{card.label}</span>
              <card.icon className="w-4 h-4 text-[#A085AB]" />
            </div>
            <div className="text-2xl font-bold text-[var(--admin-text)] tabular-nums">{card.value}</div>
          </div>
        ))}
      </div>

      {/* Trend & Quick Section Links */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#A085AB]" />
              <span>{isBn ? 'গত ৭ দিনের ট্রাফিক ও কনভার্সন প্রবণতা' : 'Last 7 Days Traffic & Conversion Trend'}</span>
            </h2>
            <span className="text-[11px] text-[var(--admin-text-muted)]">
              {isBn ? `সক্রিয় এ/বি টেস্ট: ${summary.activeTests}` : `Active A/B Tests: ${summary.activeTests}`}
            </span>
          </div>

          {analyticsEvents.length === 0 && landingLeads.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--admin-text-muted)] bg-[var(--admin-surface-alt)] rounded-xl border border-[var(--admin-border)]">
              {isBn
                ? 'এখনো কোনো ট্রাফিক বা কনভার্সন ইভেন্ট রেকর্ড হয়নি।'
                : 'No records yet — publish a landing page to start capturing visitor and conversion trends.'}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-2 items-end h-40 pt-4">
              {recentTrend.map((d) => {
                const heightPct = Math.max(8, Math.round((d.views / maxTrendViews) * 100));
                return (
                  <div key={d.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{d.views}</div>
                    <div className="w-full max-w-[32px] bg-[var(--admin-surface-alt)] rounded-lg h-24 flex items-end overflow-hidden border border-[var(--admin-border)]">
                      <div
                        className="w-full bg-[#A085AB] rounded-t-md transition-all"
                        style={{ height: `${heightPct}%` }}
                        title={`${d.date}: ${d.views} views, ${d.conversions} conversions, ${d.leads} leads`}
                      />
                    </div>
                    <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{d.date.slice(5)}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
          <h2 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#A085AB]" />
            <span>{isBn ? 'দ্রুত অ্যাকশন' : 'Quick Actions'}</span>
          </h2>
          <div className="space-y-2 text-xs">
            {[
              {
                label: isBn ? 'সকল ল্যান্ডিং পেজ ম্যানেজ করুন' : 'Manage All Landing Pages',
                desc: isBn ? 'পেজ তৈরি, শিডিউল ও এসইও' : `${summary.totalPages} pages (${summary.published} published)`,
                onClick: () => (onOpenSection ? onOpenSection('all') : onNavigate('all_landing_pages')),
              },
              {
                label: isBn ? 'টেমপ্লেট গ্যালারি খুলুন' : 'Browse Page Templates',
                desc: isBn ? 'ফ্যাশন, স্কিনকেয়ার ও পার্লার টেমপ্লেট' : '6 curated business categories',
                onClick: () => (onOpenSection ? onOpenSection('templates') : onNavigate('landing_templates')),
              },
              {
                label: isBn ? 'কোড ইম্পোর্টার ব্যবহার করুন' : 'Open Code Importer',
                desc: isBn ? 'HTML / CSS / JS ও ZIP ইম্পোর্ট' : 'Sandbox-verified custom code importer',
                onClick: () => (onOpenSection ? onOpenSection('importer') : onNavigate('import_landing_page')),
              },
              {
                label: isBn ? 'ফর্ম ও লিড ইনবক্স' : 'Forms & Captured Leads',
                desc: isBn ? `${summary.totalForms} ফর্ম • ${summary.totalLeads} লিড` : `${summary.totalForms} forms • ${summary.totalLeads} leads`,
                onClick: () => onNavigate('landing_forms_leads'),
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="w-full p-3 rounded-xl bg-[var(--admin-surface-alt)] hover:border-[#A085AB] border border-[var(--admin-border)] text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-bold text-[var(--admin-text)] truncate">{item.label}</div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] truncate mt-0.5">{item.desc}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#A085AB] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Top Performing Pages & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--admin-border)] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'শীর্ষ পারফর্মিং পেজসমূহ' : 'Top Performing Pages'}
            </h2>
            <button
              type="button"
              onClick={() => (onOpenSection ? onOpenSection('all') : onNavigate('all_landing_pages'))}
              className="text-xs font-semibold text-[#A085AB] hover:underline cursor-pointer"
            >
              {isBn ? 'সব দেখুন' : 'View All'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">{isBn ? 'পেজের নাম' : 'Page'}</th>
                  <th className="p-3">{isBn ? 'সেকশন' : 'Section'}</th>
                  <th className="p-3 text-right">{isBn ? 'ভিউ' : 'Views'}</th>
                  <th className="p-3 text-right">{isBn ? 'লিড' : 'Leads'}</th>
                  <th className="p-3 text-right">{isBn ? 'রেভিনিউ' : 'Revenue'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {topPages.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'এখনো কোনো ল্যান্ডিং পেজ তৈরি হয়নি।' : 'No records yet.'}
                    </td>
                  </tr>
                ) : (
                  topPages.map(({ lp, views, leads, rev }) => (
                    <tr key={lp.id} className="hover:bg-[var(--admin-surface-alt)]/60">
                      <td className="p-3">
                        <div className="font-bold text-[var(--admin-text)] truncate max-w-[180px]">{lp.name}</div>
                        <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">/landing/{lp.slug}</div>
                      </td>
                      <td className="p-3 text-[var(--admin-text-muted)]">{lp.websiteSection || 'General'}</td>
                      <td className="p-3 text-right font-mono">{views > 0 ? views : '—'}</td>
                      <td className="p-3 text-right font-mono">{leads > 0 ? leads : '—'}</td>
                      <td className="p-3 text-right font-mono font-bold text-[var(--admin-text)]">
                        {rev > 0 ? `৳${rev.toLocaleString()}` : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--admin-border)] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'সাম্প্রতিক কার্যক্রম ও লিড' : 'Recent Activity & Submissions'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('landing_forms_leads')}
              className="text-xs font-semibold text-[#A085AB] hover:underline cursor-pointer"
            >
              {isBn ? 'লিডস দেখুন' : 'Leads Inbox'}
            </button>
          </div>
          <div className="divide-y divide-[var(--admin-border)]">
            {recentActivity.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--admin-text-muted)]">
                {isBn ? 'এখনো কোনো সাম্প্রতিক কার্যক্রম নেই।' : 'No records yet.'}
              </div>
            ) : (
              recentActivity.map((act) => (
                <div key={act.id} className="p-3.5 flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--admin-text)] truncate">{act.title}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)] truncate mt-0.5">{act.meta}</div>
                  </div>
                  <span className="text-[10px] font-mono text-[var(--admin-text-muted)] shrink-0">
                    {new Date(act.time).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
