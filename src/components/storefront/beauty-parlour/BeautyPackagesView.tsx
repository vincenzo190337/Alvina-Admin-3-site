import React from 'react';
import { CalendarPlus, Check, Clock, Sparkles } from 'lucide-react';
import { useAlvinaWebsite } from '../AlvinaWebsiteContext';
import { useBeautyParlour } from './BeautyParlourContext';

export const BeautyPackagesView: React.FC = () => {
  const { language } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const { packages, services, openBookingModal, navigateBeauty } = useBeautyParlour();

  return (
    <section className="space-y-8">
      <div className="border-b border-[#B8A99A]/25 pb-5">
        <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
          {isBn ? 'কিউরেটেড ইন-পার্লার প্যাকেজ' : 'CURATED IN-PARLOUR PACKAGES'}
        </p>
        <h1 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
          {isBn ? 'ব্রাইডাল ও স্পেশাল কেয়ার প্যাকেজসমূহ' : 'Bridal Suites & Restorative Ritual Packages'}
        </h1>
        <p className="text-sm text-[#666666] dark:text-[#BFB8AE] mt-2 max-w-2xl">
          {isBn
            ? 'একক সেবার তুলনায় সাশ্রয়ী মূল্যে সম্পূর্ণ ব্রাইডাল, প্রি-ব্রাইডাল ও হেয়ার-স্কিন রিসেট প্যাকেজ বুক করুন।'
            : 'Reserve seamless multi-treatment sessions at preferential package pricing inside our Banani & Dhanmondi parlours.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {packages.map((pkg) => {
          const included = pkg.includedServiceIds
            .map((sid) => services.find((s) => s.id === sid))
            .filter(Boolean);
          const savings = Math.max(0, pkg.regularPrice - pkg.packagePrice);

          return (
            <article
              key={pkg.id}
              className="rounded-2xl border border-[#B8A99A]/35 bg-white dark:bg-[#1D1B1A] overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/9] bg-[#F5F2EA] relative overflow-hidden">
                <img
                  src={pkg.image}
                  alt={isBn ? pkg.nameBn : pkg.nameEn}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#C86D7E] font-semibold uppercase tracking-wider">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      {pkg.isBridal
                        ? isBn
                          ? 'ব্রাইডাল কিউরেশন'
                          : 'Bridal Curation'
                        : isBn
                          ? 'সিগনেচার কম্বো'
                          : 'Signature Ritual'}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums text-[#8C7E70]">
                      <Clock className="w-3.5 h-3.5" />
                      {pkg.totalDurationMinutes} {isBn ? 'মিনিট' : 'min'}
                    </span>
                  </div>

                  <h2 className="font-serif text-xl sm:text-2xl font-semibold">
                    {isBn ? pkg.nameBn : pkg.nameEn}
                  </h2>
                  <p className="text-xs text-[#55504B] dark:text-[#CFC8BF] leading-relaxed">
                    {isBn ? pkg.descriptionBn : pkg.descriptionEn}
                  </p>

                  <div className="pt-2 border-t border-[#B8A99A]/20">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-[#8C7E70] mb-2">
                      {isBn ? 'প্যাকেজে অন্তর্ভুক্ত সেবা' : 'Included Treatments'}
                    </p>
                    <ul className="space-y-1.5">
                      {included.map((srv) =>
                        srv ? (
                          <li key={srv.id} className="flex items-center justify-between gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                navigateBeauty('service-details', { serviceSlug: srv.slug })
                              }
                              className="inline-flex items-center gap-2 text-left hover:text-[#C86D7E] cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5 text-[#C86D7E] shrink-0" />
                              <span>{isBn ? srv.nameBn : srv.nameEn}</span>
                            </button>
                            <span className="text-[#8C7E70] tabular-nums shrink-0">
                              {srv.durationMinutes}m
                            </span>
                          </li>
                        ) : null,
                      )}
                    </ul>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#B8A99A]/25 flex flex-wrap items-center justify-between gap-3">
                  <div className="tabular-nums">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-semibold text-[#1A1A1A] dark:text-[#F5F2EA]">
                        ৳{pkg.packagePrice.toLocaleString()}
                      </span>
                      <span className="text-xs line-through text-[#8C7E70]">
                        ৳{pkg.regularPrice.toLocaleString()}
                      </span>
                    </div>
                    {savings > 0 && (
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        {isBn
                          ? `প্যাকেজে সাশ্রয় ৳${savings.toLocaleString()}`
                          : `Save ৳${savings.toLocaleString()} vs individual booking`}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      openBookingModal({
                        bookingType: 'package',
                        packageId: pkg.id,
                      })
                    }
                    className="px-5 py-2.5 rounded-full bg-[#C86D7E] text-white text-xs font-semibold tracking-wide inline-flex items-center gap-2 hover:opacity-95 cursor-pointer"
                  >
                    <CalendarPlus className="w-4 h-4" />
                    <span>{isBn ? 'প্যাকেজ বুক করুন' : 'Book This Package'}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
