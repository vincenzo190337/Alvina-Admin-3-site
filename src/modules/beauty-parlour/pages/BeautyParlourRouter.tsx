import React, { useState } from 'react';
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
import { BeautyBranchesView } from '../components/BeautyBranchesView';
import { BeautyReviewsView } from '../components/BeautyReviewsView';
import { BeautyGalleryOffersView } from '../components/BeautyGalleryOffersView';
import { BeautySettingsView } from '../components/BeautySettingsView';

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

  const handleNavigateBeauty = (targetPageId: string, filter?: BeautyDeepFilter) => {
    setDeepFilter(filter || null);
    setNewBookingPrefill(null);
    props.onNavigate(targetPageId);
  };

  const handleOpenBranchCalendar = (branchId: string) => {
    setDeepFilter({ branchId });
    setNewBookingPrefill(null);
    props.onNavigate('beauty_calendar');
  };

  const handleOpenNewBookingAtSlot = (prefill: { date: string; startTime: string; branchId: string }) => {
    setNewBookingPrefill(prefill);
    setDeepFilter({ branchId: prefill.branchId });
    props.onNavigate('beauty_bookings');
  };

  if (canonical === 'beauty_services') {
    return (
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
    );
  }

  if (canonical === 'beauty_categories') {
    return (
      <BeautyCategoriesView
        categories={props.beautyCategories}
        services={props.beautyServices}
        userRole={props.userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
        onSaveCategories={props.onSaveBeautyCategories}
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

  if (canonical === 'beauty_bookings') {
    return (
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
        onNavigate={props.onNavigate}
        onNotify={props.onNotify}
      />
    );
  }

  if (canonical === 'beauty_calendar') {
    return (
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
        onNavigate={props.onNavigate}
      />
    );
  }

  if (canonical === 'beauty_staff') {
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
        onNavigate={props.onNavigate}
        onNotify={props.onNotify}
      />
    );
  }

  if (canonical === 'beauty_branches') {
    return (
      <BeautyBranchesView
        branches={props.beautyBranches}
        services={props.beautyServices}
        specialists={props.beautySpecialists}
        userRole={props.userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
        onSaveBranches={props.onSaveBeautyBranches}
        onOpenBranchCalendar={handleOpenBranchCalendar}
        onNotify={props.onNotify}
      />
    );
  }

  if (canonical === 'beauty_reviews') {
    return (
      <BeautyReviewsView
        reviews={props.customerReviews}
        services={props.beautyServices}
        initialTab={deepFilter?.reviewTab}
        userRole={props.userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
        onReviewAction={props.onBeautyReviewAction}
        onNotify={props.onNotify}
      />
    );
  }

  if (canonical === 'beauty_gallery_offers') {
    return (
      <BeautyGalleryOffersView
        gallery={props.beautyGallery}
        services={props.beautyServices}
        offerCampaigns={props.offerCampaigns}
        coupons={props.coupons}
        userRole={props.userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
        onSaveGallery={props.onSaveBeautyGallery}
        onSaveOfferCampaigns={props.onSaveOfferCampaigns}
        onSaveCoupon={props.onSaveCoupon}
        onSaveCouponsBatch={props.onSaveCouponsBatch}
        onNotify={props.onNotify}
      />
    );
  }

  if (canonical === 'beauty_settings') {
    return (
      <BeautySettingsView
        config={props.beautyConfig}
        branches={props.beautyBranches}
        bankMfsAccounts={props.bankMfsAccounts}
        userRole={props.userRole}
        staffGrantedPermissions={props.staffGrantedPermissions}
        lang={props.lang}
        onSaveConfig={props.onSaveBeautyConfig}
        onNavigate={props.onNavigate}
        onNotify={props.onNotify}
      />
    );
  }

  // Default: beauty_overview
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
