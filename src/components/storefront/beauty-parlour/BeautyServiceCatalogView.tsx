import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { useAlvinaWebsite } from '../AlvinaWebsiteContext';
import { useBeautyParlour } from './BeautyParlourContext';
import { BeautyServiceCard } from './BeautyServiceCard';

type SortOption = 'popular' | 'price_asc' | 'price_desc' | 'rating' | 'newest';

export const BeautyServiceCatalogView: React.FC<{ mode: 'services' | 'categories' }> = ({
  mode,
}) => {
  const { language } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const {
    categories,
    services,
    selectedCategorySlug,
    selectedSubcategorySlug,
    searchQuery,
    setSearchQuery,
    navigateBeauty,
  } = useBeautyParlour();

  const [categoryFilter, setCategoryFilter] = useState<string>(selectedCategorySlug || 'all');
  const [subcategoryFilter, setSubcategoryFilter] = useState<string>(
    selectedSubcategorySlug || 'all',
  );
  const [priceBucket, setPriceBucket] = useState<'all' | 'under_2000' | '2000_6000' | 'above_6000'>(
    'all',
  );
  const [durationFilter, setDurationFilter] = useState<'all' | 'quick' | 'medium' | 'long'>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [tagFilter, setTagFilter] = useState<
    'all' | 'popular' | 'featured' | 'new' | 'offers' | 'bridal'
  >('all');
  const [sortBy, setSortBy] = useState<SortOption>('popular');

  useEffect(() => {
    setCategoryFilter(selectedCategorySlug || 'all');
  }, [selectedCategorySlug]);

  useEffect(() => {
    setSubcategoryFilter(selectedSubcategorySlug || 'all');
  }, [selectedSubcategorySlug]);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === categoryFilter),
    [categories, categoryFilter],
  );

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = services.filter((s) => {
      if (categoryFilter !== 'all' && s.categorySlug !== categoryFilter) return false;
      if (subcategoryFilter !== 'all') {
        const subSlugMatch =
          s.subcategoryNameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-') === subcategoryFilter ||
          s.subcategoryId === subcategoryFilter ||
          s.subcategoryNameEn.toLowerCase() === subcategoryFilter.toLowerCase();
        if (!subSlugMatch) {
          // Also allow partial subcategory name matching against category subcategory list
          const matchedCat = categories.find((c) => c.slug === s.categorySlug);
          const matchedSub = matchedCat?.subcategories.find((sc) => sc.slug === subcategoryFilter);
          if (!matchedSub || matchedSub.id !== s.subcategoryId) return false;
        }
      }
      if (priceBucket === 'under_2000' && s.price >= 2000) return false;
      if (priceBucket === '2000_6000' && (s.price < 2000 || s.price > 6000)) return false;
      if (priceBucket === 'above_6000' && s.price <= 6000) return false;

      if (durationFilter === 'quick' && s.durationMinutes > 60) return false;
      if (durationFilter === 'medium' && (s.durationMinutes <= 60 || s.durationMinutes > 120))
        return false;
      if (durationFilter === 'long' && s.durationMinutes <= 120) return false;

      if (minRating > 0 && s.rating < minRating) return false;

      if (tagFilter === 'popular' && !s.isPopular) return false;
      if (tagFilter === 'featured' && !s.isFeatured) return false;
      if (tagFilter === 'new' && !s.isNew) return false;
      if (tagFilter === 'offers' && !s.isOffer) return false;
      if (tagFilter === 'bridal' && !s.isBridal) return false;

      if (q) {
        const hay = `${s.nameEn} ${s.nameBn} ${s.shortDescEn} ${s.shortDescBn} ${s.subcategoryNameEn} ${s.subcategoryNameBn}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'newest') return String(b.createdAt).localeCompare(String(a.createdAt));
      return (b.bookingCount || 0) - (a.bookingCount || 0);
    });
  }, [
    categories,
    categoryFilter,
    durationFilter,
    minRating,
    priceBucket,
    searchQuery,
    services,
    sortBy,
    subcategoryFilter,
    tagFilter,
  ]);

  if (mode === 'categories') {
    const totalSubcategories = categories.reduce((acc, c) => acc + c.subcategories.length, 0);
    return (
      <section className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#B8A99A]/25 pb-5">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
              {isBn ? 'সম্পূর্ণ সেবা ডিরেক্টরি' : 'COMPLETE IN-PARLOUR DIRECTORY'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
              {isBn ? '৮টি বিভাগ ও ৭৭টি বিশেষায়িত সেবা' : '8 Sanctuary Divisions & Treatment Specialties'}
            </h1>
          </div>
          <p className="text-xs text-[#666666] dark:text-[#BFB8AE] tabular-nums">
            {categories.length} {isBn ? 'ক্যাটাগরি' : 'Categories'} • {totalSubcategories}{' '}
            {isBn ? 'সাব-ক্যাটাগরি' : 'Subcategories'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {categories.map((cat) => {
            const srvCount = services.filter((s) => s.categoryId === cat.id).length;
            return (
              <div
                key={cat.id}
                className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] overflow-hidden flex flex-col"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3">
                  <div className="sm:col-span-1 aspect-[4/3] sm:aspect-auto bg-[#F5F2EA]">
                    <img
                      src={cat.image}
                      alt={isBn ? cat.nameBn : cat.nameEn}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="sm:col-span-2 p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-serif text-xl font-semibold">
                          {isBn ? cat.nameBn : cat.nameEn}
                        </h2>
                        <span className="text-xs text-[#8C7E70] tabular-nums whitespace-nowrap">
                          {cat.subcategories.length} {isBn ? 'ধরন' : 'types'}
                        </span>
                      </div>
                      <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-1.5 leading-relaxed">
                        {isBn ? cat.descriptionBn : cat.descriptionEn}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#B8A99A]/20 flex items-center justify-between">
                      <span className="text-xs text-[#8C7E70] tabular-nums">
                        {srvCount} {isBn ? 'সিগনেচার ট্রিটমেন্ট' : 'Signature Treatments'}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigateBeauty('services', { categorySlug: cat.slug })}
                        className="text-xs font-semibold text-[#C86D7E] inline-flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <span>{isBn ? 'সেবা দেখুন' : 'Explore Services'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-[#F5F2EA]/60 dark:bg-[#151413] border-t border-[#B8A99A]/20">
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-[#8C7E70] mb-2">
                    {isBn ? 'সাব-ক্যাটাগরি মেনু' : 'Subcategories'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {cat.subcategories.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() =>
                          navigateBeauty('services', {
                            categorySlug: cat.slug,
                            subcategorySlug: sc.slug,
                          })
                        }
                        className="px-2.5 py-1 rounded-full border border-[#B8A99A]/35 bg-white dark:bg-[#1D1B1A] text-[11px] hover:border-[#C86D7E] hover:text-[#C86D7E] transition-colors cursor-pointer"
                      >
                        {isBn ? sc.nameBn : sc.nameEn}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#B8A99A]/25 pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
            {isBn ? 'ইন-পার্লার সেবা মেনু' : 'IN-PARLOUR TREATMENT MENU'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
            {activeCategoryObj
              ? isBn
                ? activeCategoryObj.nameBn
                : activeCategoryObj.nameEn
              : isBn
                ? 'সকল বিউটি সেবা ও ট্রিটমেন্ট'
                : 'All Beauty & Parlour Services'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C7E70]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isBn ? 'সেবা খুঁজুন...' : 'Search facial, keratin, bridal...'}
              className="w-full pl-10 pr-8 py-2 rounded-full border border-[#B8A99A]/40 bg-white dark:bg-[#1D1B1A] text-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C7E70] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3.5 py-2 rounded-full border border-[#B8A99A]/40 bg-white dark:bg-[#1D1B1A] text-xs font-medium cursor-pointer"
          >
            <option value="popular">{isBn ? 'সর্বাধিক জনপ্রিয়' : 'Most Popular'}</option>
            <option value="price_asc">{isBn ? 'দাম: কম থেকে বেশি' : 'Price: Low to High'}</option>
            <option value="price_desc">{isBn ? 'দাম: বেশি থেকে কম' : 'Price: High to Low'}</option>
            <option value="rating">{isBn ? 'সর্বোচ্চ রেটিং' : 'Top Rated'}</option>
            <option value="newest">{isBn ? 'নতুন সেবা' : 'Newest'}</option>
          </select>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            setCategoryFilter('all');
            setSubcategoryFilter('all');
          }}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-[#C86D7E] text-white'
              : 'border border-[#B8A99A]/40 hover:border-[#C86D7E]'
          }`}
        >
          {isBn ? 'সকল বিভাগ' : 'All Divisions'}
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setCategoryFilter(cat.slug);
              setSubcategoryFilter('all');
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ${
              categoryFilter === cat.slug
                ? 'bg-[#C86D7E] text-white'
                : 'border border-[#B8A99A]/40 hover:border-[#C86D7E]'
            }`}
          >
            {isBn ? cat.nameBn : cat.nameEn}
          </button>
        ))}
      </div>

      {/* Subcategories when category chosen */}
      {activeCategoryObj && activeCategoryObj.subcategories.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap bg-[#F5F2EA]/70 dark:bg-[#151413] p-3 rounded-xl border border-[#B8A99A]/25">
          <button
            type="button"
            onClick={() => setSubcategoryFilter('all')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer ${
              subcategoryFilter === 'all'
                ? 'bg-[#1A1A1A] text-white dark:bg-[#F5F2EA] dark:text-[#121211]'
                : 'bg-white dark:bg-[#1D1B1A] border border-[#B8A99A]/35'
            }`}
          >
            {isBn ? 'সব' : 'All'} ({activeCategoryObj.subcategories.length})
          </button>
          {activeCategoryObj.subcategories.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => setSubcategoryFilter(sc.slug)}
              className={`px-2.5 py-1 rounded-full text-[11px] cursor-pointer ${
                subcategoryFilter === sc.slug
                  ? 'bg-[#1A1A1A] text-white dark:bg-[#F5F2EA] dark:text-[#121211]'
                  : 'bg-white dark:bg-[#1D1B1A] border border-[#B8A99A]/35 hover:border-[#C86D7E]'
              }`}
            >
              {isBn ? sc.nameBn : sc.nameEn}
            </button>
          ))}
        </div>
      )}

      {/* Secondary Filters Row */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1 text-[#8C7E70] font-medium mr-1">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          {isBn ? 'ফিল্টার:' : 'Filter:'}
        </span>

        <select
          value={priceBucket}
          onChange={(e) => setPriceBucket(e.target.value as any)}
          className="px-3 py-1.5 rounded-full border border-[#B8A99A]/40 bg-white dark:bg-[#1D1B1A]"
        >
          <option value="all">{isBn ? 'যেকোনো বাজেট' : 'Any Price'}</option>
          <option value="under_2000">{isBn ? '৳২,০০০ এর নিচে' : 'Under ৳2,000'}</option>
          <option value="2000_6000">{isBn ? '৳২,০০০ – ৳৬,০০০' : '৳2,000 – ৳6,000'}</option>
          <option value="above_6000">{isBn ? '৳৬,০০০+' : '৳6,000+'}</option>
        </select>

        <select
          value={durationFilter}
          onChange={(e) => setDurationFilter(e.target.value as any)}
          className="px-3 py-1.5 rounded-full border border-[#B8A99A]/40 bg-white dark:bg-[#1D1B1A]"
        >
          <option value="all">{isBn ? 'যেকোনো সময়কাল' : 'Any Duration'}</option>
          <option value="quick">{isBn ? '৬০ মিনিট পর্যন্ত' : 'Up to 60 min'}</option>
          <option value="medium">{isBn ? '৬০ – ১২০ মিনিট' : '60 – 120 min'}</option>
          <option value="long">{isBn ? '১২০+ মিনিট' : '120+ min'}</option>
        </select>

        <select
          value={String(minRating)}
          onChange={(e) => setMinRating(Number(e.target.value))}
          className="px-3 py-1.5 rounded-full border border-[#B8A99A]/40 bg-white dark:bg-[#1D1B1A]"
        >
          <option value="0">{isBn ? 'যেকোনো রেটিং' : 'All Ratings'}</option>
          <option value="4.8">4.8★ & above</option>
          <option value="4.9">4.9★ & above</option>
        </select>

        {(
          [
            { key: 'all', labelEn: 'All Tags', labelBn: 'সব' },
            { key: 'popular', labelEn: 'Popular', labelBn: 'জনপ্রিয়' },
            { key: 'featured', labelEn: 'Featured', labelBn: 'বিশেষ' },
            { key: 'new', labelEn: 'New', labelBn: 'নতুন' },
            { key: 'offers', labelEn: 'Offers', labelBn: 'অফার' },
            { key: 'bridal', labelEn: 'Bridal', labelBn: 'ব্রাইডাল' },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTagFilter(t.key)}
            className={`px-3 py-1.5 rounded-full text-xs cursor-pointer ${
              tagFilter === t.key
                ? 'bg-[#1A1A1A] text-white dark:bg-[#F5F2EA] dark:text-[#121211]'
                : 'border border-[#B8A99A]/40'
            }`}
          >
            {isBn ? t.labelBn : t.labelEn}
          </button>
        ))}
      </div>

      {/* Results Grid */}
      {filteredServices.length === 0 ? (
        <div className="rounded-2xl border border-[#B8A99A]/30 bg-[#F5F2EA]/50 dark:bg-[#1D1B1A] p-10 text-center space-y-3">
          <p className="font-serif text-lg">
            {isBn
              ? 'আপনার ফিল্টার অনুযায়ী কোনো সেবা পাওয়া যায়নি'
              : 'No services match these filters yet'}
          </p>
          <p className="text-xs text-[#666666] dark:text-[#BFB8AE]">
            {isBn
              ? 'ফিল্টার রিসেট করে আমাদের সম্পূর্ণ পার্লার মেনু দেখুন।'
              : 'Reset filters to browse our complete in-parlour collection.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('all');
              setSubcategoryFilter('all');
              setPriceBucket('all');
              setDurationFilter('all');
              setMinRating(0);
              setTagFilter('all');
              setSearchQuery('');
            }}
            className="px-5 py-2 rounded-full bg-[#C86D7E] text-white text-xs font-semibold cursor-pointer"
          >
            {isBn ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((srv) => (
            <BeautyServiceCard key={srv.id} service={srv} />
          ))}
        </div>
      )}
    </section>
  );
};
