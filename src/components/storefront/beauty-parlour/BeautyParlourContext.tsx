import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  BeautyBooking,
  BeautyBranch,
  BeautyGalleryItem,
  BeautyPackage,
  BeautyParlourConfig,
  BeautyService,
  BeautyServiceAddon,
  BeautyServiceCategory,
  BeautySpecialist,
  CustomerReview,
} from '../../../types';
import {
  INITIAL_BEAUTY_ADDONS,
  INITIAL_BEAUTY_BRANCHES,
  INITIAL_BEAUTY_CATEGORIES,
  INITIAL_BEAUTY_GALLERY,
  INITIAL_BEAUTY_PACKAGES,
  INITIAL_BEAUTY_PARLOUR_CONFIG,
  INITIAL_BEAUTY_REVIEWS,
  INITIAL_BEAUTY_SERVICES,
  INITIAL_BEAUTY_SPECIALISTS,
} from '../../../data/beautyParlourSeed';
import {
  BeautyParlourBootstrapPayload,
  fetchBeautyParlourBootstrap,
  fetchMyBeautyBookings,
} from '../../../services/api/backendSyncService';
import { getStoredData } from '../../../utils/storage';
import { useAlvinaWebsite } from '../AlvinaWebsiteContext';

export type BeautySubView =
  | 'home'
  | 'services'
  | 'service-details'
  | 'categories'
  | 'packages'
  | 'book'
  | 'reviews'
  | 'experts'
  | 'gallery'
  | 'contact';

export interface BookingPrefillOptions {
  bookingType?: 'service' | 'package';
  serviceIds?: string[];
  packageId?: string;
  staffId?: string;
  branchId?: string;
  selectedTiers?: Record<string, string>;
}

interface BeautyParlourContextValue {
  loading: boolean;
  config: BeautyParlourConfig;
  branches: BeautyBranch[];
  categories: BeautyServiceCategory[];
  services: BeautyService[];
  addons: BeautyServiceAddon[];
  packages: BeautyPackage[];
  specialists: BeautySpecialist[];
  gallery: BeautyGalleryItem[];
  reviews: CustomerReview[];
  promos: any[];
  campaigns: any[];
  paymentAccounts: BeautyParlourBootstrapPayload['paymentAccounts'];

  activeView: BeautySubView;
  selectedCategorySlug: string;
  selectedSubcategorySlug: string;
  selectedServiceSlug: string;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  navigateBeauty: (
    view: BeautySubView,
    opts?: { categorySlug?: string; subcategorySlug?: string; serviceSlug?: string },
  ) => void;

  favoriteServiceIds: string[];
  toggleFavoriteService: (serviceId: string) => void;
  isFavoriteService: (serviceId: string) => boolean;

  myBookings: BeautyBooking[];
  bookingsLoading: boolean;
  refreshMyBookings: (lookup?: { phone?: string; bookingNumber?: string }) => Promise<BeautyBooking[]>;
  registerLocalBooking: (booking: BeautyBooking) => void;

  isBookingModalOpen: boolean;
  bookingPrefill: BookingPrefillOptions | null;
  openBookingModal: (prefill?: BookingPrefillOptions) => void;
  closeBookingModal: () => void;

  refreshBootstrap: () => Promise<void>;
  parsePathToBeautyState: (pathname: string) => {
    view: BeautySubView;
    serviceSlug?: string;
    categorySlug?: string;
  };
}

const BeautyParlourContext = createContext<BeautyParlourContextValue | null>(null);

const FAVORITES_STORAGE_PREFIX = 'alvina_beauty_favorites_v1_';
const GUEST_PHONES_STORAGE_KEY = 'alvina_beauty_guest_phones_v1';

export function parseBeautyPath(pathname: string): {
  isBeautyPath: boolean;
  view: BeautySubView;
  serviceSlug?: string;
  categorySlug?: string;
} {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (!clean.startsWith('/beauty-parlour')) {
    return { isBeautyPath: false, view: 'home' };
  }
  const rest = clean.slice('/beauty-parlour'.length).replace(/^\/+/, '');
  if (!rest) return { isBeautyPath: true, view: 'home' };
  if (rest.startsWith('services/')) {
    const slug = decodeURIComponent(rest.slice('services/'.length));
    return { isBeautyPath: true, view: 'service-details', serviceSlug: slug };
  }
  if (rest === 'services') return { isBeautyPath: true, view: 'services' };
  if (rest === 'categories') return { isBeautyPath: true, view: 'categories' };
  if (rest === 'packages') return { isBeautyPath: true, view: 'packages' };
  if (rest === 'book') return { isBeautyPath: true, view: 'book' };
  if (rest === 'reviews') return { isBeautyPath: true, view: 'reviews' };
  if (rest === 'experts') return { isBeautyPath: true, view: 'experts' };
  if (rest === 'gallery') return { isBeautyPath: true, view: 'gallery' };
  if (rest === 'contact') return { isBeautyPath: true, view: 'contact' };
  return { isBeautyPath: true, view: 'home' };
}

export const BeautyParlourProvider: React.FC<{
  children: React.ReactNode;
  isSectionActive: boolean;
  initialSubPath?: string;
  onEnterBeautyParlour?: () => void;
}> = ({ children, isSectionActive, initialSubPath, onEnterBeautyParlour }) => {
  const { userProfile, isLoggedIn, language, showToast } = useAlvinaWebsite();

  const [loading, setLoading] = useState<boolean>(true);
  const [config, setConfig] = useState<BeautyParlourConfig>(() => getStoredData('beautyParlourConfig', INITIAL_BEAUTY_PARLOUR_CONFIG));
  const [branches, setBranches] = useState<BeautyBranch[]>(() => getStoredData('beautyBranches', INITIAL_BEAUTY_BRANCHES).filter((b) => b.isActive));
  const [categories, setCategories] = useState<BeautyServiceCategory[]>(() => getStoredData('beautyServiceCategories', INITIAL_BEAUTY_CATEGORIES).filter((c) => c.isActive));
  const [services, setServices] = useState<BeautyService[]>(() => getStoredData('beautyServices', INITIAL_BEAUTY_SERVICES).filter((s) => s.isActive && s.status !== 'Draft' && s.status !== 'Disabled'));
  const [addons, setAddons] = useState<BeautyServiceAddon[]>(() => getStoredData('beautyAddons', INITIAL_BEAUTY_ADDONS).filter((a) => a.isActive));
  const [packages, setPackages] = useState<BeautyPackage[]>(() => getStoredData('beautyPackages', INITIAL_BEAUTY_PACKAGES).filter((p) => p.isActive && p.status !== 'Draft' && p.status !== 'Expired'));
  const [specialists, setSpecialists] = useState<BeautySpecialist[]>(() => getStoredData('beautySpecialists', INITIAL_BEAUTY_SPECIALISTS).filter((sp) => sp.isActive));
  const [gallery, setGallery] = useState<BeautyGalleryItem[]>(() => getStoredData('beautyGallery', INITIAL_BEAUTY_GALLERY).filter((g) => g.isActive));
  const [reviews, setReviews] = useState<CustomerReview[]>(() => {
    const stored = getStoredData<CustomerReview[]>('customerReviews', []);
    const beautyRevs = stored.filter((r) => (r.reviewSource === 'beauty_service' || r.division === 'Beauty Parlour') && r.status === 'Approved');
    return beautyRevs.length > 0 ? beautyRevs : INITIAL_BEAUTY_REVIEWS;
  });
  const [promos, setPromos] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [paymentAccounts, setPaymentAccounts] = useState<BeautyParlourBootstrapPayload['paymentAccounts']>([]);

  const parsedInitial = useMemo(
    () => parseBeautyPath(initialSubPath || (typeof window !== 'undefined' ? window.location.pathname : '/')),
    [initialSubPath],
  );

  const [activeView, setActiveView] = useState<BeautySubView>(parsedInitial.view || 'home');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>(parsedInitial.categorySlug || '');
  const [selectedSubcategorySlug, setSelectedSubcategorySlug] = useState<string>('');
  const [selectedServiceSlug, setSelectedServiceSlug] = useState<string>(parsedInitial.serviceSlug || '');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [isBookingModalOpen, setIsBookingModalOpen] = useState<boolean>(false);
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefillOptions | null>(null);

  const [myBookings, setMyBookings] = useState<BeautyBooking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState<boolean>(false);

  const favoritesStorageKey = `${FAVORITES_STORAGE_PREFIX}${isLoggedIn && userProfile?.uid ? userProfile.uid : 'guest'}`;
  const [favoriteServiceIds, setFavoriteServiceIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(favoritesStorageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(favoritesStorageKey);
      setFavoriteServiceIds(raw ? JSON.parse(raw) : []);
    } catch {
      setFavoriteServiceIds([]);
    }
  }, [favoritesStorageKey]);

  const toggleFavoriteService = useCallback(
    (serviceId: string) => {
      setFavoriteServiceIds((prev) => {
        const exists = prev.includes(serviceId);
        const next = exists ? prev.filter((id) => id !== serviceId) : [...prev, serviceId];
        try {
          localStorage.setItem(favoritesStorageKey, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        showToast(
          exists
            ? language === 'bn'
              ? 'পছন্দের সেবা তালিকা থেকে সরানো হয়েছে'
              : 'Removed from favorite beauty services'
            : language === 'bn'
              ? 'পছন্দের সেবা তালিকায় সংরক্ষিত হয়েছে'
              : 'Saved to favorite beauty services',
        );
        return next;
      });
    },
    [favoritesStorageKey, language, showToast],
  );

  const isFavoriteService = useCallback(
    (serviceId: string) => favoriteServiceIds.includes(serviceId),
    [favoriteServiceIds],
  );

  const refreshBootstrap = useCallback(async () => {
    setLoading(true);
    const res = await fetchBeautyParlourBootstrap();
    if (res.ok && res.data) {
      setConfig(res.data.config || INITIAL_BEAUTY_PARLOUR_CONFIG);
      setBranches(res.data.branches || []);
      setCategories(res.data.categories || []);
      setServices(res.data.services || []);
      setAddons(res.data.addons || []);
      setPackages(res.data.packages || []);
      setSpecialists(res.data.specialists || []);
      setGallery(res.data.gallery || []);
      setReviews(res.data.reviews || []);
      setPromos(res.data.promos || []);
      setCampaigns(res.data.campaigns || []);
      setPaymentAccounts(res.data.paymentAccounts || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  const refreshMyBookings = useCallback(
    async (lookup?: { phone?: string; bookingNumber?: string }): Promise<BeautyBooking[]> => {
      setBookingsLoading(true);
      try {
        if (lookup?.phone || lookup?.bookingNumber) {
          const res = await fetchMyBeautyBookings({
            phone: lookup.phone,
            bookingNumber: lookup.bookingNumber,
          });
          if (res.ok) {
            setMyBookings((prev) => {
              const map = new Map(prev.map((b) => [b.id, b]));
              res.bookings.forEach((b) => map.set(b.id, b));
              return Array.from(map.values()).sort((a, b) =>
                String(b.createdAt).localeCompare(String(a.createdAt)),
              );
            });
            return res.bookings;
          }
          return [];
        }

        const merged = new Map<string, BeautyBooking>();
        if (isLoggedIn && (userProfile?.phone || userProfile?.uid)) {
          const res = await fetchMyBeautyBookings({
            phone: userProfile.phone,
            customerId: userProfile.uid,
          });
          if (res.ok) {
            res.bookings.forEach((b) => merged.set(b.id, b));
          }
        }

        // Also check recent guest phone numbers stored locally on this device
        try {
          const rawPhones = localStorage.getItem(GUEST_PHONES_STORAGE_KEY);
          const guestPhones: string[] = rawPhones ? JSON.parse(rawPhones) : [];
          for (const gPhone of guestPhones.slice(0, 3)) {
            if (gPhone && gPhone !== userProfile?.phone) {
              const gRes = await fetchMyBeautyBookings({ phone: gPhone });
              if (gRes.ok) {
                gRes.bookings.forEach((b) => merged.set(b.id, b));
              }
            }
          }
        } catch {
          // ignore localStorage read issues
        }

        const list = Array.from(merged.values()).sort((a, b) =>
          String(b.createdAt).localeCompare(String(a.createdAt)),
        );
        setMyBookings(list);
        return list;
      } finally {
        setBookingsLoading(false);
      }
    },
    [isLoggedIn, userProfile?.uid, userProfile?.phone],
  );

  useEffect(() => {
    void refreshMyBookings();
  }, [refreshMyBookings]);

  const registerLocalBooking = useCallback((booking: BeautyBooking) => {
    setMyBookings((prev) => {
      const rest = prev.filter((b) => b.id !== booking.id);
      return [booking, ...rest];
    });
    if (booking.customerPhone) {
      try {
        const raw = localStorage.getItem(GUEST_PHONES_STORAGE_KEY);
        const existing: string[] = raw ? JSON.parse(raw) : [];
        const next = [
          booking.customerPhone,
          ...existing.filter((p) => p !== booking.customerPhone),
        ].slice(0, 5);
        localStorage.setItem(GUEST_PHONES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
    }
  }, []);

  const navigateBeauty = useCallback(
    (
      view: BeautySubView,
      opts?: { categorySlug?: string; subcategorySlug?: string; serviceSlug?: string },
    ) => {
      if (!isSectionActive && onEnterBeautyParlour) {
        onEnterBeautyParlour();
      }
      setActiveView(view);
      if (opts?.categorySlug !== undefined) setSelectedCategorySlug(opts.categorySlug);
      else if (view === 'home' || view === 'categories') setSelectedCategorySlug('');
      if (opts?.subcategorySlug !== undefined) setSelectedSubcategorySlug(opts.subcategorySlug);
      else if (view !== 'services') setSelectedSubcategorySlug('');
      if (opts?.serviceSlug !== undefined) setSelectedServiceSlug(opts.serviceSlug);

      let path = '/beauty-parlour';
      if (view === 'service-details' && opts?.serviceSlug) {
        path = `/beauty-parlour/services/${encodeURIComponent(opts.serviceSlug)}`;
      } else if (view !== 'home') {
        path = `/beauty-parlour/${view}`;
      }
      if (typeof window !== 'undefined' && window.location.pathname !== path) {
        window.history.pushState({ beautyView: view }, '', path);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isSectionActive, onEnterBeautyParlour],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPop = () => {
      const parsed = parseBeautyPath(window.location.pathname);
      if (parsed.isBeautyPath) {
        setActiveView(parsed.view);
        if (parsed.serviceSlug) setSelectedServiceSlug(parsed.serviceSlug);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const openBookingModal = useCallback(
    (prefill?: BookingPrefillOptions) => {
      setBookingPrefill(prefill || null);
      setIsBookingModalOpen(true);
    },
    [],
  );

  const closeBookingModal = useCallback(() => {
    setIsBookingModalOpen(false);
  }, []);

  // Inject Beauty Parlour SEO & Schema.org JSON-LD cleanly while section is active
  useEffect(() => {
    if (!isSectionActive || typeof document === 'undefined') return;

    const prevTitle = document.title;
    const metaDescEl = document.querySelector('meta[name="description"]');
    const prevDesc = metaDescEl?.getAttribute('content') || '';

    const activeService =
      activeView === 'service-details'
        ? services.find((s) => s.slug === selectedServiceSlug || s.id === selectedServiceSlug)
        : null;

    const pageTitle = activeService
      ? activeService.seoTitle || `${activeService.nameEn} | ALVINA Beauty Parlour`
      : activeView === 'packages'
        ? 'Bridal & Care Packages | ALVINA Beauty Parlour'
        : activeView === 'experts'
          ? 'Our Beauty Specialists | ALVINA Beauty Parlour'
          : activeView === 'services' || activeView === 'categories'
            ? 'In-Parlour Services Menu | ALVINA Beauty Parlour'
            : 'ALVINA Beauty Parlour — In-Parlour Hair, Skin, Makeup, Nails & Bridal Sanctuary';

    const pageDesc = activeService
      ? activeService.seoDescription || activeService.shortDescEn
      : 'Strictly in-parlour sanctuary treatments across Hair Services, Clinical Facials, Bridal Couture, Nails & Henna inside ALVINA Beauty Parlour.';

    document.title = pageTitle;
    if (metaDescEl) metaDescEl.setAttribute('content', pageDesc);

    const ogTitle = document.querySelector('meta[property="og:title"]');
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogTitle) ogTitle.setAttribute('content', pageTitle);
    if (ogDesc) ogDesc.setAttribute('content', pageDesc);

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `${window.location.origin}${window.location.pathname}`;

    let ldScript = document.getElementById('alvina-beauty-jsonld') as HTMLScriptElement | null;
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = 'alvina-beauty-jsonld';
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }

    const primaryBranch = branches[0];
    const jsonLd: any = {
      '@context': 'https://schema.org',
      '@type': 'BeautySalon',
      name: 'ALVINA Beauty Parlour',
      description: pageDesc,
      url: `${window.location.origin}/beauty-parlour`,
      telephone: primaryBranch?.phone || '+8801711008811',
      address: primaryBranch
        ? {
            '@type': 'PostalAddress',
            streetAddress: primaryBranch.addressEn,
            addressLocality: 'Dhaka',
            addressCountry: 'BD',
          }
        : undefined,
    };
    if (activeService) {
      jsonLd.makesOffer = {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: activeService.nameEn,
          description: activeService.shortDescEn,
          provider: { '@type': 'BeautySalon', name: 'ALVINA Beauty Parlour' },
        },
        priceCurrency: 'BDT',
        price: activeService.price,
      };
    }
    ldScript.textContent = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

    return () => {
      document.title = prevTitle;
      if (metaDescEl && prevDesc) metaDescEl.setAttribute('content', prevDesc);
      const existingLd = document.getElementById('alvina-beauty-jsonld');
      if (existingLd) existingLd.remove();
    };
  }, [isSectionActive, activeView, selectedServiceSlug, services, branches]);

  const value: BeautyParlourContextValue = {
    loading,
    config,
    branches,
    categories,
    services,
    addons,
    packages,
    specialists,
    gallery,
    reviews,
    promos,
    campaigns,
    paymentAccounts,
    activeView,
    selectedCategorySlug,
    selectedSubcategorySlug,
    selectedServiceSlug,
    searchQuery,
    setSearchQuery,
    navigateBeauty,
    favoriteServiceIds,
    toggleFavoriteService,
    isFavoriteService,
    myBookings,
    bookingsLoading,
    refreshMyBookings,
    registerLocalBooking,
    isBookingModalOpen,
    bookingPrefill,
    openBookingModal,
    closeBookingModal,
    refreshBootstrap,
    parsePathToBeautyState: parseBeautyPath,
  };

  return <BeautyParlourContext.Provider value={value}>{children}</BeautyParlourContext.Provider>;
};

export const useBeautyParlour = (): BeautyParlourContextValue => {
  const ctx = useContext(BeautyParlourContext);
  if (!ctx) {
    throw new Error('useBeautyParlour must be used within BeautyParlourProvider');
  }
  return ctx;
};
