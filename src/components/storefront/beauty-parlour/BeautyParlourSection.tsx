import React from 'react';
import { CalendarPlus } from 'lucide-react';
import { useAlvinaWebsite } from '../AlvinaWebsiteContext';
import { BeautySubView, useBeautyParlour } from './BeautyParlourContext';
import { BeautyParlourHomeView } from './BeautyParlourHomeView';
import { BeautyServiceCatalogView } from './BeautyServiceCatalogView';
import { BeautyServiceDetailsView } from './BeautyServiceDetailsView';
import { BeautyPackagesView } from './BeautyPackagesView';
import {
  BeautyContactView,
  BeautyExpertsView,
  BeautyGalleryView,
  BeautyReviewsView,
} from './BeautyExpertsGalleryReviewsView';
import { BeautyBookingModal } from './BeautyBookingModal';

interface BeautyParlourSectionProps {
  onOpenAccountBookings?: () => void;
}

const SUBNAV_ITEMS: { key: BeautySubView; labelEn: string; labelBn: string }[] = [
  { key: 'home', labelEn: 'Home', labelBn: 'হোম' },
  { key: 'services', labelEn: 'Services', labelBn: 'সেবা সমূহ' },
  { key: 'categories', labelEn: 'Categories', labelBn: 'ক্যাটাগরি' },
  { key: 'packages', labelEn: 'Packages', labelBn: 'প্যাকেজ' },
  { key: 'book', labelEn: 'Book Appointment', labelBn: 'বুকিং' },
  { key: 'reviews', labelEn: 'Reviews', labelBn: 'রিভিউ' },
  { key: 'experts', labelEn: 'Our Experts', labelBn: 'বিশেষজ্ঞ' },
  { key: 'gallery', labelEn: 'Gallery', labelBn: 'গ্যালারি' },
  { key: 'contact', labelEn: 'Contact', labelBn: 'যোগাযোগ' },
];

export const BeautyParlourSection: React.FC<BeautyParlourSectionProps> = ({
  onOpenAccountBookings,
}) => {
  const { language } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const { activeView, navigateBeauty, openBookingModal, loading } = useBeautyParlour();

  const effectiveNavKey: BeautySubView =
    activeView === 'service-details' ? 'services' : activeView;

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-16 space-y-6">
      {/* Dedicated Beauty Parlour Sub-Navigation Bar */}
      <div className="sticky top-[68px] sm:top-[76px] z-20 -mx-4 sm:mx-0 px-4 sm:px-5 py-2.5 bg-[#FAF8F4]/95 dark:bg-[#121211]/95 backdrop-blur-md border-y sm:border sm:rounded-full border-[#B8A99A]/30 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
          {SUBNAV_ITEMS.map((item) => {
            const active = effectiveNavKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => navigateBeauty(item.key)}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#C86D7E] text-white font-semibold'
                    : 'text-[#4A4540] dark:text-[#CFC8BF] hover:text-[#C86D7E]'
                }`}
              >
                {isBn ? item.labelBn : item.labelEn}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => openBookingModal()}
          className="hidden md:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#1A1A1A] dark:bg-[#F5F2EA] text-white dark:text-[#121211] text-xs font-semibold whitespace-nowrap cursor-pointer hover:opacity-90"
        >
          <CalendarPlus className="w-3.5 h-3.5" />
          <span>{isBn ? 'দ্রুত বুকিং' : 'Quick Book'}</span>
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[#666666] dark:text-[#BFB8AE]">
          {isBn
            ? 'অ্যালভিনা বিউটি পার্লার লোড হচ্ছে...'
            : 'Preparing ALVINA Beauty Parlour sanctuary...'}
        </div>
      ) : (
        <>
          {activeView === 'home' && <BeautyParlourHomeView />}
          {activeView === 'services' && <BeautyServiceCatalogView mode="services" />}
          {activeView === 'categories' && <BeautyServiceCatalogView mode="categories" />}
          {activeView === 'service-details' && <BeautyServiceDetailsView />}
          {activeView === 'packages' && <BeautyPackagesView />}
          {activeView === 'book' && (
            <BeautyBookingModal
              mode="page"
              onOpenAccountBookings={onOpenAccountBookings}
            />
          )}
          {activeView === 'reviews' && <BeautyReviewsView />}
          {activeView === 'experts' && <BeautyExpertsView />}
          {activeView === 'gallery' && <BeautyGalleryView />}
          {activeView === 'contact' && <BeautyContactView />}
        </>
      )}
    </div>
  );
};
