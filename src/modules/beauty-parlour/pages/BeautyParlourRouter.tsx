import React, { useEffect, useState } from 'react';
import {
  BankMfsAccount,
  BeautyBooking,
  BeautyBranch,
  BeautyGalleryItem,
  BeautyPackage,
  BeautyParlourConfig,
  BeautyService,
  BeautyServiceAddon,
  BeautyServiceCategory,
  BeautySpecialist,
  CrmCustomer,
  CustomerReview,
  Product,
  PromoCode,
  StaffMember,
  WebsiteOfferCampaign,
} from '../../../types';
import { resolveCanonicalPageId } from '../../../app/navigation';
import { BeautyDeepFilter, BeautyOverviewView } from '../components/BeautyOverviewView';
import { BeautyServicesView } from '../components/BeautyServicesView';
import { BeautyCategoriesView } from '../components/BeautyCategoriesView';
import { BeautyPackagesView } from '../components/BeautyPackagesView';
import { BeautyBookingsView } from '../components/BeautyBookingsView';
import { BeautyCalendarView } from '../components/BeautyCalendarView';
import { BeautyStaffView } from '../components/BeautyStaffView';
import { BeautyCustomersView } from '../components/BeautyCustomersView';
import { BeautyBillingView } from '../components/BeautyBillingView';
import { BeautyInventoryView } from '../components/BeautyInventoryView';
import { BeautyManagementView } from '../components/BeautyManagementView';
import { BeautyFacilityCareView } from '../components/BeautyFacilityCareView';
import { BeautyQueuePanels } from '../components/BeautyQueuePanels';

export interface BeautyParlourRouterProps {
  pageId: string;
  onNavigate: (pageId: string) => void;
  lang: 'en' | 'bn';
  userRole: string;
  staffGrantedPermissions?: string[];

  beautyConfig: BeautyParlourConfig;
  beautyBranches: BeautyBranch[];
  beautyCategories: BeautyServiceCategory[];
  beautyServices: BeautyService[];
  beautyAddons: BeautyServiceAddon[];
  beautyPackages: BeautyPackage[];
  beautySpecialists: BeautySpecialist[];
  beautyBookings: BeautyBooking[];
  beautyGallery: BeautyGalleryItem[];

  products?: Product[];
  hrStaff: StaffMember[];
  customers: CrmCustomer[];
  customerReviews: CustomerReview[];
  offerCampaigns: WebsiteOfferCampaign[];
  coupons: PromoCode[];
  bankMfsAccounts?: BankMfsAccount[];

  onSaveBeautyConfig: (next: BeautyParlourConfig) => void;
  onSaveBeautyBranches: (next: BeautyBranch[]) => void;
  onSaveBeautyCategories: (next: BeautyServiceCategory[]) => void;
  onSaveBeautyServices: (next: BeautyService[]) => void;
  onSaveBeautyAddons: (next: BeautyServiceAddon[]) => void;
  onSaveBeautyPackages: (next: BeautyPackage[]) => void;
  onSaveBeautySpecialists: (next: BeautySpecialist[]) => void;
  onSaveBeautyGallery: (next: BeautyGalleryItem[]) => void;

  onCreateBeautyBooking: (payload: Record<string, any>) => Promise<{ ok: boolean; booking?: BeautyBooking; error?: string }>;
  onBeautyBookingAction: (bookingId: string, payload: Record<string, any>) => Promise<{ ok: boolean; booking?: BeautyBooking; error?: string }>;
  onToggleBeautyBlockedSlot: (payload: Record<string, any>) => Promise<{ ok: boolean; error?: string }>;
  onBeautyReviewAction: (
    reviewId: string,
    payload: { action: 'approve' | 'reject' | 'hide' | 'reply' | 'report' | 'delete'; reply?: string }
  ) => Promise<{ ok: boolean; error?: string }>;

  onSaveOfferCampaigns?: (next: WebsiteOfferCampaign[]) => void;
  onSaveCoupon?: (coupon: PromoCode) => void;
  onSaveCouponsBatch?: (next: PromoCode[]) => void;
  onSaveProduct?: (product: Product) => Promise<{ success: boolean; error?: string }>;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const BeautyParlourRouter: React.FC<BeautyParlourRouterProps> = (props) => {
  const canonical = resolveCanonicalPageId(props.pageId);
  const [deepFilter, setDeepFilter] = useState<BeautyDeepFilter | null>(null);
  const [newBookingPrefill, setNewBookingPrefill] = useState<{
    date: string;
    startTime: string;
    branchId: string;
  } | null>(null);

  const [bookingSectionTab, setBookingSectionTab] = useState<'list' | 'calendar' | 'walkin' | 'waitlist'>('list');
  const [serviceSectionTab, setServiceSectionTab] = useState<'services' | 'categories'>('services');
  const [managementInitialTab, setManagementInitialTab] = useState<'gallery' | 'reports' | 'settings'>('gallery');

  useEffect(() => {
    if (props.pageId === 'beauty_calendar') setBookingSectionTab('calendar');
    else if (props.pageId === 'beauty_categories') setServiceSectionTab('categories');
    else if (props.pageId === 'beauty_settings' || props.pageId === 'beauty_branches') setManagementInitialTab('settings');
    else if (props.pageId === 'beauty_gallery_offers') setManagementInitialTab('gallery');
  }, [props.pageId]);

  const handleNavigateBeauty = (targetPageId: string, filter?: BeautyDeepFilter) => {
    setDeepFilter(filter || null);
    setNewBookingPrefill(null);
    if (targetPageId === 'beauty_calendar') {
      setBookingSectionTab('calendar');
      props.onNavigate('beauty_bookings');
      return;
    }
    if (targetPageId === 'beauty_categories') {
      setServiceSectionTab('categories');
      props.onNavigate('beauty_services');
      return;
    }
    if (targetPageId === 'beauty_settings' || targetPageId === 'beauty_branches') {
      setManagementInitialTab('settings');
      props.onNavigate('beauty_management');
      return;
    }
    if (targetPageId === 'beauty_gallery_offers') {
      setManagementInitialTab('gallery');
      props.onNavigate('beauty_management');
      return;
    }
    if (targetPageId === 'beauty_reviews') {
      props.onNavigate('beauty_customers');
      return;
    }
    props.onNavigate(resolveCanonicalPageId(targetPageId));
  };

  const handleOpenBranchCalendar = (branchId: string) => {
    setDeepFilter({ branchId });
    setNewBookingPrefill(null);
    setBookingSectionTab('calendar');
    props.onNavigate('beauty_bookings');
  };

  const handleOpenNewBookingAtSlot = (prefill: { date: string; startTime: string; branchId: string }) => {
    setNewBookingPrefill(prefill);
    setDeepFilter({ branchId: prefill.branchId });
    setBookingSectionTab('list');
    props.onNavigate('beauty_bookings');
  };

  if (canonical === 'beauty_bookings') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] p-1 rounded-xl w-fit">
          {[
            { id: 'list' as const, label: props.lang === 'bn' ? 'বুকিং তালিকা' : 'Bookings List' },
            { id: 'calendar' as const, label: props.lang === 'bn' ? 'ক্যালেন্ডার ও স্লট' : 'Calendar & Slots' },
            { id: 'walkin' as const, label: props.lang === 'bn' ? 'ওয়াক-ইন কিউ' : 'Walk-in Queue' },
            { id: 'waitlist' as const, label: props.lang === 'bn' ? 'ওয়েটিং লিস্ট' : 'Waiting List' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setBookingSectionTab(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                bookingSectionTab === item.id
                  ? 'bg-[var(--admin-accent)] text-white'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {bookingSectionTab === 'list' && (
          <BeautyBookingsView
            bookings={props.beautyBookings}
            branches={props.beautyBranches}
            services={props.beautyServices}
            categories={props.beautyCategories}
            packages={props.beautyPackages}
            addons={props.beautyAddons}
            specialists={props.beautySpecialists}
            customers={props.customers}
            initialTab={deepFilter?.bookingTab}
            initialSelectedBookingId={deepFilter?.selectedBookingId}
            initialBranchId={deepFilter?.branchId}
            initialStaffId={deepFilter?.staffId}
            initialNewBookingPrefill={newBookingPrefill}
            userRole={props.userRole}
            staffGrantedPermissions={props.staffGrantedPermissions}
            lang={props.lang}
            onCreateBooking={props.onCreateBeautyBooking}
            onBookingAction={props.onBeautyBookingAction}
            onNavigate={handleNavigateBeauty}
            onNotify={props.onNotify}
          />
        )}

        {bookingSectionTab === 'calendar' && (
          <BeautyCalendarView
            bookings={props.beautyBookings}
            branches={props.beautyBranches}
            specialists={props.beautySpecialists}
            customers={props.customers}
            initialBranchId={deepFilter?.branchId}
            initialDate={deepFilter?.date}
            userRole={props.userRole}
            staffGrantedPermissions={props.staffGrantedPermissions}
            lang={props.lang}
            onToggleBlockedSlot={props.onToggleBeautyBlockedSlot}
            onBookingAction={props.onBeautyBookingAction}
            onOpenNewBookingAtSlot={handleOpenNewBookingAtSlot}
            onNavigate={handleNavigateBeauty}
          />
        )}

        {bookingSectionTab === 'walkin' && (
          <BeautyQueuePanels
            mode="walkin"
            services={props.beautyServices}
            specialists={props.beautySpecialists}
            onNotify={props.onNotify}
          />
        )}

        {bookingSectionTab === 'waitlist' && (
          <BeautyQueuePanels
            mode="waitlist"
            services={props.beautyServices}
            specialists={props.beautySpecialists}
            onNotify={props.onNotify}
          />
        )}
      </div>
    );
  }

  if (canonical === 'beauty_services') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] p-1 rounded-xl w-fit">
          {[
            { id: 'services' as const, label: props.lang === 'bn' ? 'সার্ভিস ও অ্যাড-অন' : 'Services & Add-ons' },
            { id: 'categories' as const, label: props.lang === 'bn' ? 'ক্যাটাগরি' : 'Categories' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setServiceSectionTab(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                serviceSectionTab === item.id
                  ? 'bg-[var(--admin-accent)] text-white'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {serviceSectionTab === 'services' ? (
          <BeautyServicesView
            services={props.beautyServices}
            categories={props.beautyCategories}
            addons={props.beautyAddons}
            branches={props.beautyBranches}
            specialists={props.beautySpecialists}
            initialTab={deepFilter?.serviceTab}
            userRole={props.userRole}
            staffGrantedPermissions={props.staffGrantedPermissions}
            lang={props.lang}
            onSaveServices={props.onSaveBeautyServices}
            onSaveAddons={props.onSaveBeautyAddons}
            onNotify={props.onNotify}
          />
        ) : (
          <BeautyCategoriesView
            categories={props.beautyCategories}
            services={props.beautyServices}
            userRole={props.userRole}
            staffGrantedPermissions={props.staffGrantedPermissions}
            lang={props.lang}
            onSaveCategories={props.onSaveBeautyCategories}
            onNotify={props.onNotify}
          />
        )}
      </div>
    );
  }

  if (canonical === 'beauty_artists') {
    return (
      <BeautyStaffView
        specialists={props.beautySpecialists}
        hrStaff={props.hrStaff}
        services={props.beautyServices}
        branches={props.beautyBranches}
        bookings={props.beautyBookings}
        userRole={props.userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
        onSaveSpecialists={props.onSaveBeautySpecialists}
        onNavigate={handleNavigateBeauty}
        onNotify={props.onNotify}
      />
    );
  }

  if (canonical === 'beauty_customers') {
    return (
      <BeautyCustomersView
        customers={props.customers}
        bookings={props.beautyBookings}
        services={props.beautyServices}
        reviews={props.customerReviews}
        initialTab={props.pageId === 'beauty_reviews' ? 'reviews' : deepFilter?.reviewTab ? 'reviews' : undefined}
        userRole={props.userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
        onReviewAction={props.onBeautyReviewAction}
        onNotify={props.onNotify}
      />
    );
  }

  if (canonical === 'beauty_packages') {
    return (
      <BeautyPackagesView
        packages={props.beautyPackages}
        services={props.beautyServices}
        addons={props.beautyAddons}
        branches={props.beautyBranches}
        initialTab={deepFilter?.packageTab}
        userRole={props.userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
        onSavePackages={props.onSaveBeautyPackages}
        onNotify={props.onNotify}
      />
    );
  }

  if (canonical === 'beauty_billing') {
    return (
      <BeautyBillingView
        bookings={props.beautyBookings}
        services={props.beautyServices}
        packages={props.beautyPackages}
        products={props.products || []}
        branches={props.beautyBranches}
        customers={props.customers}
        bankMfsAccounts={props.bankMfsAccounts}
        userRole={props.userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
        onNotify={props.onNotify}
      />
    );
  }

  if (canonical === 'beauty_inventory') {
    return (
      <BeautyInventoryView
        products={props.products || []}
        services={props.beautyServices}
        lang={props.lang}
        onSaveProduct={props.onSaveProduct}
        onNotify={props.onNotify}
      />
    );
  }

  if (canonical === 'beauty_management') {
    return (
      <BeautyManagementView
        gallery={props.beautyGallery}
        services={props.beautyServices}
        bookings={props.beautyBookings}
        branches={props.beautyBranches}
        specialists={props.beautySpecialists}
        offerCampaigns={props.offerCampaigns}
        coupons={props.coupons}
        beautyConfig={props.beautyConfig}
        bankMfsAccounts={props.bankMfsAccounts}
        initialTab={managementInitialTab}
        userRole={props.userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
        onSaveGallery={props.onSaveBeautyGallery}
        onSaveOfferCampaigns={props.onSaveOfferCampaigns}
        onSaveCoupon={props.onSaveCoupon}
        onSaveCouponsBatch={props.onSaveCouponsBatch}
        onSaveConfig={props.onSaveBeautyConfig}
        onSaveBranches={props.onSaveBeautyBranches}
        onOpenBranchCalendar={handleOpenBranchCalendar}
        onNavigate={handleNavigateBeauty}
        onNotify={props.onNotify}
      />
    );
  }

  if (canonical === 'beauty_facility_care') {
    return <BeautyFacilityCareView lang={props.lang} onNotify={props.onNotify} />;
  }

  // Default: beauty_dashboard
  return (
    <BeautyOverviewView
      bookings={props.beautyBookings}
      services={props.beautyServices}
      categories={props.beautyCategories}
      packages={props.beautyPackages}
      branches={props.beautyBranches}
      specialists={props.beautySpecialists}
      reviews={props.customerReviews}
      lang={props.lang}
      onNavigateBeauty={handleNavigateBeauty}
    />
  );
};
