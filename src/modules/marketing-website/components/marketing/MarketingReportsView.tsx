import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AffiliatePartner,
  CrmCustomer,
  CustomerGroupRecord,
  CustomerSegmentRecord,
  DynamicCategory,
  GuestCartSession,
  LandingAnalyticsEvent,
  Language,
  MarketingAudience,
  MarketingAutomation,
  MarketingCampaign,
  MarketingEmailCampaign,
  MarketingForm,
  NewsletterSubscriber,
  Order,
  Product,
  PromoCode,
  ReferralOrderReward,
  RegisteredWebCustomer,
  SavedMarketingReport,
} from '../../../../types';
import { permissionService } from '../../../../services/permissions/permissionsService';
import { BookmarkPlus, Download, FileChartColumn, FileSpreadsheet, Printer, Trash2 } from 'lucide-react';

const REPORT_TYPES = [
  'Campaign Performance Report',
  'Promo Code Usage Report',
  'Email Campaign Report',
  'Referral Program Report',
  'Automation Performance Report',
  'Audience Growth Report',
  'Channel Performance Report',
  'Attribution Report',
  'Conversion Report',
  'Form Submission Report',
  'ROI & Budget Report',
] as const;

type ReportType = typeof REPORT_TYPES[number];

interface MarketingReportsViewProps {
  campaigns: MarketingCampaign[];
  coupons: PromoCode[];
  emailCampaigns: MarketingEmailCampaign[];
  affiliates: AffiliatePartner[];
  referralRewards: ReferralOrderReward[];
  automations: MarketingAutomation[];
  audiences: MarketingAudience[];
  forms: MarketingForm[];
  orders: Order[];
  products: Product[];
  dynamicCategories: DynamicCategory[];
  newsletterSubscribers: NewsletterSubscriber[];
  registeredCustomers: RegisteredWebCustomer[];
  customers: CrmCustomer[];
  customerGroups: CustomerGroupRecord[];
  customerSegments: CustomerSegmentRecord[];
  guestCartSessions: GuestCartSession[];
  landingAnalyticsEvents: LandingAnalyticsEvent[];
  savedMarketingReports: SavedMarketingReport[];
  onSaveMarketingReports: (next: SavedMarketingReport[]) => void;
  userName?: string;
  userRole?: string;
  staffGrantedPermissions?: string[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  lang: Language;
}

export const MarketingReportsView: React.FC<MarketingReportsViewProps> = ({
  campaigns,
  coupons,
  emailCampaigns,
  affiliates,
  referralRewards,
  automations,
  audiences,
  forms,
  orders,
  products,
  dynamicCategories,
  newsletterSubscribers,
  landingAnalyticsEvents,
  savedMarketingReports,
  onSaveMarketingReports,
  userName = 'Admin',
  userRole = 'Admin',
  staffGrantedPermissions,
  onNotify,
  lang,
}) => {
  const isBn = lang === 'bn';
  const [reportType, setReportType] = useState<ReportType>('Campaign Performance Report');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [channelFilter, setChannelFilter] = useState('All');
  const [campaignFilter, setCampaignFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const canExport = permissionService.hasPermission(userRole, 'marketing.reports.export', staffGrantedPermissions);

  const validOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.deletedAt || o.status === 'Cancelled') return false;
      const d = (o.date || '').slice(0, 10);
      if (dateFrom && d && d < dateFrom) return false;
      if (dateTo && d && d > dateTo) return false;
      if (channelFilter !== 'All' && (o.source || 'Direct') !== channelFilter) return false;
      if (categoryFilter !== 'All') {
        const hasCat = (o.items || []).some((it) => {
          const prod = products.find((p) => p.id === it.productId);
          return prod?.category === categoryFilter;
        });
        if (!hasCat) return false;
      }
      return true;
    });
  }, [orders, dateFrom, dateTo, channelFilter, categoryFilter, products]);

  const tableData = useMemo<{ columns: string[]; rows: (string | number)[][] }>(() => {
    switch (reportType) {
      case 'Campaign Performance Report':
        return {
          columns: ['Campaign', 'Type', 'Channel', 'Status', 'Budget (৳)', 'Attributed Orders', 'Gross Revenue (৳)'],
          rows: campaigns
            .filter((c) => campaignFilter === 'All' || c.name === campaignFilter)
            .map((c) => {
              const code = (c.promoCode || '').toUpperCase();
              const matched = code ? validOrders.filter((o) => String(o.couponCode || '').toUpperCase() === code) : [];
              const rev = matched.reduce((s, o) => s + Number(o.total || 0), 0);
              return [c.name, c.campaignType || 'Discount Campaigns', c.channel, c.status, c.budget || 0, matched.length, rev];
            }),
        };

      case 'Promo Code Usage Report':
        return {
          columns: ['Code', 'Type', 'Discount Value', 'Used Count', 'Total Order Discount (৳)', 'Attributed Revenue (৳)', 'Status'],
          rows: coupons.map((cp) => {
            const matched = validOrders.filter((o) => String(o.couponCode || '').toUpperCase() === cp.code.toUpperCase());
            const disc = matched.reduce((s, o) => s + Number(o.discount || 0), 0);
            const rev = matched.reduce((s, o) => s + Number(o.total || 0), 0);
            return [cp.code, cp.discountType, cp.discountValue, Math.max(cp.usedCount, matched.length), disc, rev, cp.status];
          }),
        };

      case 'Email Campaign Report':
        return {
          columns: ['Email Name', 'Type', 'Audience', 'Status', 'Recipients', 'Delivered', 'Opens', 'Clicks'],
          rows: emailCampaigns.map((em) => [
            em.name,
            em.emailType,
            em.audienceLabel,
            em.status,
            em.recipientCount,
            em.deliveredCount,
            em.openCount,
            em.clickCount,
          ]),
        };

      case 'Referral Program Report':
        return {
          columns: ['Partner / Code', 'Orders Referred', 'Total Sales (৳)', 'Payable Balance (৳)', 'Status'],
          rows: affiliates.map((af) => [
            `${af.name} (${af.affiliateCode})`,
            af.referredOrdersCount,
            af.totalSalesGenerated,
            af.earningsBalance,
            af.status,
          ]),
        };

      case 'Automation Performance Report':
        return {
          columns: ['Workflow', 'Trigger', 'Channel', 'Status', 'Entered', 'Completed', 'Failed'],
          rows: automations.map((a) => [a.name, a.triggerType, a.channel, a.status, a.enteredCount, a.completedCount, a.failedCount]),
        };

      case 'Audience Growth Report':
        return {
          columns: ['Audience', 'Kind', 'Type', 'Condition Count', 'Last Updated'],
          rows: [
            ['All Email Subscribers (Shared)', 'Dynamic', 'Newsletter Subscribers', newsletterSubscribers.length, new Date().toISOString().slice(0, 10)],
            ...audiences.map((a) => [a.name, a.kind, a.audienceType, a.conditions.length, a.updatedAt.slice(0, 10)]),
          ],
        };

      case 'Channel Performance Report':
      case 'Attribution Report': {
        const bySrc = new Map<string, { orders: number; rev: number; disc: number }>();
        validOrders.forEach((o) => {
          const ch = o.source || 'Direct';
          const prev = bySrc.get(ch) || { orders: 0, rev: 0, disc: 0 };
          prev.orders += 1;
          prev.rev += Number(o.total || 0);
          prev.disc += Number(o.discount || 0);
          bySrc.set(ch, prev);
        });
        return {
          columns: ['Channel / Source', 'Orders', 'Gross Order Revenue (৳)', 'Total Discounts (৳)', 'Avg Order Value (৳)'],
          rows: Array.from(bySrc.entries()).map(([ch, st]) => [
            ch,
            st.orders,
            st.rev,
            st.disc,
            st.orders > 0 ? Math.round(st.rev / st.orders) : 0,
          ]),
        };
      }

      case 'Conversion Report': {
        const views = landingAnalyticsEvents.filter((e) => e.eventType === 'view').length;
        const carts = landingAnalyticsEvents.filter((e) => e.eventType === 'add_to_cart').length;
        const ordersCount = validOrders.length;
        return {
          columns: ['Funnel Stage', 'Tracked Count', 'Rate Note'],
          rows: [
            ['Page Views', views, 'Tracked storefront & landing views'],
            ['Add to Cart Events', carts, views > 0 ? `${Math.round((carts / views) * 100)}% of views` : '0%'],
            ['Completed Non-Cancelled Orders', ordersCount, 'Verified ERP orders'],
          ],
        };
      }

      case 'Form Submission Report':
        return {
          columns: ['Form Name', 'Type', 'Display Mode', 'Status', 'Views', 'Submissions', 'Conv %'],
          rows: forms.map((f) => [
            f.name,
            f.formType,
            f.displayMode,
            f.status,
            f.viewsCount,
            f.submissionsCount,
            f.viewsCount > 0 ? `${Math.round((f.submissionsCount / f.viewsCount) * 100)}%` : '0%',
          ]),
        };

      case 'ROI & Budget Report':
        return {
          columns: ['Campaign', 'Budget (৳)', 'Recorded Spend (৳)', 'Attributed Orders', 'Attributed Revenue (৳)'],
          rows: campaigns.map((c) => {
            const code = (c.promoCode || '').toUpperCase();
            const matched = code ? validOrders.filter((o) => String(o.couponCode || '').toUpperCase() === code) : [];
            const rev = matched.reduce((s, o) => s + Number(o.total || 0), 0);
            return [c.name, c.budget || 0, c.spend || 0, matched.length, rev];
          }),
        };
    }
  }, [reportType, campaigns, campaignFilter, validOrders, coupons, emailCampaigns, affiliates, automations, audiences, newsletterSubscribers, landingAnalyticsEvents, forms]);

  const exportCsv = () => {
    if (!canExport) return onNotify?.('error', 'Export permission required.');
    const lines = [
      tableData.columns.join(','),
      ...tableData.rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alvina_${reportType.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('success', 'CSV exported.');
  };

  const exportExcel = () => {
    if (!canExport) return onNotify?.('error', 'Export permission required.');
    const ws = XLSX.utils.aoa_to_sheet([tableData.columns, ...tableData.rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Marketing Report');
    XLSX.writeFile(wb, `alvina_${reportType.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.xlsx`);
    onNotify?.('success', 'Excel (.xlsx) exported.');
  };

  const handleSaveReportSnapshot = () => {
    const entry: SavedMarketingReport = {
      id: `mrep-${Date.now()}`,
      title: `${reportType} (${new Date().toISOString().slice(0, 10)})`,
      reportType,
      dateFrom: dateFrom || 'All',
      dateTo: dateTo || 'All',
      channelFilter,
      campaignFilter,
      createdBy: userName,
      createdAt: new Date().toISOString(),
      rowCount: tableData.rows.length,
    };
    onSaveMarketingReports([entry, ...savedMarketingReports]);
    onNotify?.('success', 'Marketing report snapshot saved.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <FileChartColumn className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'মার্কেটিং রিপোর্ট ও এক্সপোর্ট' : 'Marketing Reports'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            Dedicated marketing performance reports across campaigns, promo codes, emails, referrals, automations, forms & ROI.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={handleSaveReportSnapshot}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-[#EC4899]" /> Save Report
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={exportExcel}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" /> Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print / PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Report Type</label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportType)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold"
          >
            {REPORT_TYPES.map((rt) => (
              <option key={rt} value={rt}>
                {rt}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">From Date</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">To Date</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Channel</label>
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="All">All Channels</option>
            {Array.from(new Set(orders.map((o) => o.source || 'Direct'))).map((src) => (
              <option key={src} value={src}>
                {src}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Category</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="All">All Categories</option>
            {dynamicCategories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Live Report Table */}
      <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
        <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
          <h3 className="font-bold text-sm text-[var(--admin-text)]">{reportType}</h3>
          <span className="font-mono text-[var(--admin-text-muted)]">{tableData.rows.length} rows · {referralRewards.length} referral logs</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                {tableData.columns.map((col) => (
                  <th key={col} className="p-3 font-semibold">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {tableData.rows.length === 0 ? (
                <tr>
                  <td colSpan={tableData.columns.length} className="p-6 text-center text-[var(--admin-text-muted)]">
                    No matching records for this report filter yet.
                  </td>
                </tr>
              ) : (
                tableData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[var(--admin-soft-bg)]">
                    {row.map((cell, ci) => (
                      <td key={ci} className={`p-3 ${typeof cell === 'number' ? 'font-mono tabular-nums font-semibold' : ''}`}>
                        {typeof cell === 'number' ? cell.toLocaleString() : cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Saved Reports */}
      {savedMarketingReports.length > 0 && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 text-xs">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">Saved Marketing Report Snapshots ({savedMarketingReports.length})</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedMarketingReports.map((sr) => (
              <div key={sr.id} className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-[var(--admin-text)]">{sr.title}</div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                    {sr.rowCount} rows · By {sr.createdBy}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSaveMarketingReports(savedMarketingReports.filter((x) => x.id !== sr.id))}
                  className="text-rose-500 cursor-pointer p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
