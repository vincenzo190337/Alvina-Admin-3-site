import React, { useEffect, useMemo, useState } from 'react';
import {
  BankMfsAccount,
  BeautyBooking,
  BeautyBranch,
  BeautyGalleryItem,
  BeautyParlourConfig,
  BeautyService,
  BeautySpecialist,
  PromoCode,
  WebsiteOfferCampaign,
} from '../../../types';
import { BeautyGalleryOffersView } from './BeautyGalleryOffersView';
import { BeautySettingsView } from './BeautySettingsView';
import { BeautyBranchesView } from './BeautyBranchesView';
import { exportRowsToCsv } from '../../../utils/businessCategory';
import { BarChart3, Download, Images, Settings2 } from 'lucide-react';

interface BeautyManagementViewProps {
  gallery: BeautyGalleryItem[];
  services: BeautyService[];
  bookings: BeautyBooking[];
  branches: BeautyBranch[];
  specialists: BeautySpecialist[];
  offerCampaigns: WebsiteOfferCampaign[];
  coupons: PromoCode[];
  beautyConfig: BeautyParlourConfig;
  bankMfsAccounts?: BankMfsAccount[];
  initialTab?: 'gallery' | 'reports' | 'settings';
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onSaveGallery: (next: BeautyGalleryItem[]) => void;
  onSaveOfferCampaigns?: (next: WebsiteOfferCampaign[]) => void;
  onSaveCoupon?: (coupon: PromoCode) => void;
  onSaveCouponsBatch?: (next: PromoCode[]) => void;
  onSaveConfig: (next: BeautyParlourConfig) => void;
  onSaveBranches: (next: BeautyBranch[]) => void;
  onOpenBranchCalendar: (branchId: string) => void;
  onNavigate?: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const BeautyManagementView: React.FC<BeautyManagementViewProps> = ({
  gallery,
  services,
  bookings,
  branches,
  specialists,
  offerCampaigns,
  coupons,
  beautyConfig,
  bankMfsAccounts,
  initialTab = 'gallery',
  userRole,
  staffGrantedPermissions,
  lang,
  onSaveGallery,
  onSaveOfferCampaigns,
  onSaveCoupon,
  onSaveCouponsBatch,
  onSaveConfig,
  onSaveBranches,
  onOpenBranchCalendar,
  onNavigate,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<'gallery' | 'reports' | 'settings'>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const reportStats = useMemo(() => {
    const completed = bookings.filter((b) => b.status === 'Completed');
    const cancelled = bookings.filter((b) => b.status === 'Cancelled');
    const totalRevenue = bookings
      .filter((b) => b.status !== 'Cancelled')
      .reduce((sum, b) => sum + Number(b.paidAmount || b.totalAmount || 0), 0);

    const byArtist = specialists.map((sp) => {
      const spBookings = bookings.filter((b) => b.assignedStaffId === sp.id);
      return {
        name: sp.nameEn,
        bookings: spBookings.length,
        completed: spBookings.filter((b) => b.status === 'Completed').length,
        revenue: spBookings.reduce((sum, b) => sum + Number(b.paidAmount || b.totalAmount || 0), 0),
      };
    });

    return { total: bookings.length, completed: completed.length, cancelled: cancelled.length, totalRevenue, byArtist };
  }, [bookings, specialists]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--admin-text)]">
            {isBn ? 'বিউটি পার্লার ম্যানেজমেন্ট' : 'Parlour Management'}
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'গ্যালারি ও অফার, পারফরম্যান্স রিপোর্ট এবং পার্লার সেটিংস।'
              : 'Internal workspace for Gallery, Beauty Reports & Analytics, and Parlour Settings.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] p-1 rounded-xl">
          {[
            { id: 'gallery' as const, label: isBn ? 'গ্যালারি' : 'Gallery', icon: Images },
            { id: 'reports' as const, label: isBn ? 'রিপোর্টস' : 'Reports', icon: BarChart3 },
            { id: 'settings' as const, label: isBn ? 'সেটিংস' : 'Settings', icon: Settings2 },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === item.id
                    ? 'bg-[var(--admin-accent)] text-white'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'gallery' && (
        <BeautyGalleryOffersView
          gallery={gallery}
          services={services}
          offerCampaigns={offerCampaigns}
          coupons={coupons}
          userRole={userRole}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
          onSaveGallery={onSaveGallery}
          onSaveOfferCampaigns={onSaveOfferCampaigns}
          onSaveCoupon={onSaveCoupon}
          onSaveCouponsBatch={onSaveCouponsBatch}
          onNotify={onNotify}
        />
      )}

      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <div className="text-xs text-[var(--admin-text-muted)]">Total Appointments</div>
              <div className="text-2xl font-extrabold mt-1">{reportStats.total}</div>
            </div>
            <div className="p-4 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <div className="text-xs text-[var(--admin-text-muted)]">Completed</div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1">{reportStats.completed}</div>
            </div>
            <div className="p-4 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <div className="text-xs text-[var(--admin-text-muted)]">Cancelled</div>
              <div className="text-2xl font-extrabold text-rose-600 mt-1">{reportStats.cancelled}</div>
            </div>
            <div className="p-4 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <div className="text-xs text-[var(--admin-text-muted)]">Booking Revenue</div>
              <div className="text-2xl font-extrabold mt-1">৳{reportStats.totalRevenue.toLocaleString()}</div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Artist Performance Summary</h3>
              <button
                type="button"
                onClick={() =>
                  exportRowsToCsv(
                    'beauty-parlour-artist-report.csv',
                    ['Artist', 'Bookings', 'Completed', 'Revenue'],
                    reportStats.byArtist.map((r) => [r.name, r.bookings, r.completed, r.revenue])
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)] uppercase text-[11px]">
                  <th className="py-2 px-2">Artist</th>
                  <th className="py-2 px-2">Bookings</th>
                  <th className="py-2 px-2">Completed</th>
                  <th className="py-2 px-2">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {reportStats.byArtist.map((row) => (
                  <tr key={row.name}>
                    <td className="py-2 px-2 font-semibold">{row.name}</td>
                    <td className="py-2 px-2">{row.bookings}</td>
                    <td className="py-2 px-2">{row.completed}</td>
                    <td className="py-2 px-2 font-bold">৳{row.revenue.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="space-y-6">
          <BeautySettingsView
            config={beautyConfig}
            branches={branches}
            bankMfsAccounts={bankMfsAccounts}
            userRole={userRole}
            staffGrantedPermissions={staffGrantedPermissions}
            lang={lang}
            onSaveConfig={onSaveConfig}
            onNavigate={onNavigate}
            onNotify={onNotify}
          />
          <BeautyBranchesView
            branches={branches}
            services={services}
            specialists={specialists}
            userRole={userRole}
            staffGrantedPermissions={staffGrantedPermissions}
            lang={lang}
            onSaveBranches={onSaveBranches}
            onOpenBranchCalendar={onOpenBranchCalendar}
            onNotify={onNotify}
          />
        </div>
      )}
    </div>
  );
};
