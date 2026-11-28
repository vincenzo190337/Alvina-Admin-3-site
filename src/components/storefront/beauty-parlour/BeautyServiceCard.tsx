import React from 'react';
import { CalendarPlus, Heart, Star } from 'lucide-react';
import type { BeautyService } from '../../../types';
import { useAlvinaWebsite } from '../AlvinaWebsiteContext';
import { useBeautyParlour } from './BeautyParlourContext';

export const BeautyServiceCard: React.FC<{ service: BeautyService }> = ({ service }) => {
  const { language } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const { navigateBeauty, openBookingModal, isFavoriteService, toggleFavoriteService } =
    useBeautyParlour();

  const favorited = isFavoriteService(service.id);

  const pricingPrefix =
    service.pricingMode === 'starting_from'
      ? isBn
        ? 'শুরু '
        : 'From '
      : service.pricingMode === 'consultation'
        ? isBn
          ? 'কনসালটেশন থেকে '
          : 'Consult • '
        : '';

  return (
    <article className="group rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] overflow-hidden flex flex-col transition-all duration-300 hover:border-[#C86D7E]/65 hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#F5F2EA] dark:bg-[#141312]">
        <button
          type="button"
          onClick={() => navigateBeauty('service-details', { serviceSlug: service.slug })}
          className="w-full h-full block cursor-pointer"
        >
          <img
            src={service.images[0]}
            alt={isBn ? service.nameBn : service.nameEn}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </button>

        <button
          type="button"
          onClick={() => toggleFavoriteService(service.id)}
          aria-label={favorited ? 'Remove favorite' : 'Save service'}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#FAF8F4]/92 dark:bg-[#121211]/88 border border-[#B8A99A]/35 flex items-center justify-center transition-colors cursor-pointer hover:border-[#C86D7E]"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              favorited ? 'fill-[#C86D7E] text-[#C86D7E]' : 'text-[#4A4540] dark:text-[#CFC8BF]'
            }`}
          />
        </button>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[#8C7E70]">
            {isBn ? service.subcategoryNameBn : service.subcategoryNameEn}
          </p>
          <button
            type="button"
            onClick={() => navigateBeauty('service-details', { serviceSlug: service.slug })}
            className="text-left mt-1 cursor-pointer block w-full"
          >
            <h3 className="font-serif text-lg font-medium leading-snug text-[#1A1A1A] dark:text-[#F5F2EA] group-hover:text-[#C86D7E] transition-colors">
              {isBn ? service.nameBn : service.nameEn}
            </h3>
          </button>
          <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-1.5 line-clamp-2 leading-relaxed">
            {isBn ? service.shortDescBn : service.shortDescEn}
          </p>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#B8A99A]/20">
          <div className="flex items-center justify-between gap-2 text-xs text-[#55504B] dark:text-[#CFC8BF] tabular-nums">
            <span>
              {service.durationMinutes} {isBn ? 'মিনিট' : 'min'}
              {service.offerBadgeEn && (
                <span className="ml-2 text-[#C86D7E] font-medium">
                  • {isBn ? service.offerBadgeBn || service.offerBadgeEn : service.offerBadgeEn}
                </span>
              )}
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[#1A1A1A] dark:text-[#F5F2EA]">
              <Star className="w-3.5 h-3.5 fill-[#C86D7E] text-[#C86D7E]" />
              {service.rating.toFixed(1)} ({service.reviewCount})
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="tabular-nums">
              <span className="text-base font-semibold text-[#1A1A1A] dark:text-[#F5F2EA]">
                {pricingPrefix}৳{service.price.toLocaleString()}
              </span>
              {service.originalPrice && service.originalPrice > service.price && (
                <span className="text-xs line-through text-[#8C7E70] ml-1.5">
                  ৳{service.originalPrice.toLocaleString()}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigateBeauty('service-details', { serviceSlug: service.slug })}
                className="px-3 py-1.5 rounded-full border border-[#B8A99A]/45 text-[11px] font-semibold tracking-wide hover:border-[#C86D7E] transition-colors cursor-pointer whitespace-nowrap"
              >
                {isBn ? 'বিস্তারিত' : 'Details'}
              </button>
              <button
                type="button"
                onClick={() =>
                  openBookingModal({
                    bookingType: 'service',
                    serviceIds: [service.id],
                  })
                }
                className="px-3.5 py-1.5 rounded-full bg-[#C86D7E] text-white text-[11px] font-semibold tracking-wide inline-flex items-center gap-1.5 hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                <span>{isBn ? 'বুক করুন' : 'Book'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
